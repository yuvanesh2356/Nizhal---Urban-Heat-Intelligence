import os, pathlib, tempfile, io, zipfile, json, itertools
os.environ['STATE_DIR']=tempfile.mkdtemp()
import numpy as np
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.data import dataset,FEATURES
from app.raster import derive
from app.engine import simulate,optimize,capacity,OPTIONS
@pytest.fixture
def client():
 with TestClient(app) as c:yield c

def test_real_boundaries_and_provenance(client):
 d=client.get('/api/wards').json();assert len(d['features'])==200
 assert {f['properties']['id'] for f in d['features']}=={str(n) for n in range(1,201)}
 assert d['metadata']['mode']=='demo';assert 'Simulated' in d['metadata']['population_status']
 observed=client.get('/api/wards?mode=observed').json();assert observed['metadata']['scene_id']=='LC08_L2SP_142051_20250315_02_T1'
 assert observed['summary']['valid_wards']==200

def test_landsat_scaling_and_qa_mask():
 # Physical values: red=.1, NIR=.3, SWIR=.2; ST=~35 C.
 a=np.ones((2,2));st=a*46615;red=a*(.3/.0000275);nir=a*(.5/.0000275);swir=a*(.4/.0000275)
 qa=np.array([[0,8],[16,0]],dtype=np.uint16);sat=np.array([[0,0],[0,1]])
 vals,valid=derive(st,red,nir,swir,qa,sat)
 assert valid.sum()==1
 assert vals[0][0,0]==pytest.approx(46615*.00341802+149-273.15)
 assert vals[1][0,0]==pytest.approx(.5);assert vals[2][0,0]==pytest.approx(-.2)
 assert np.isnan(vals[0][0,1])

@pytest.mark.parametrize('budget',[0,5,25,100,250])
def test_optimizer_budget_and_capacities(budget):
 wards=[f['properties'] for f in dataset()['features']][:8]
 r=optimize(wards,budget,list(OPTIONS));assert r['status'] in ('OPTIMAL','FEASIBLE')
 assert r['result']['cost_lakh']<=budget
 for a in r['allocations']:
  p=next(p for p in wards if p['id']==a['ward_id'])
  assert all(a[k]<=capacity(p,k) for k in OPTIONS)
 assert all(0<=row['cooling_c']<=2 for row in r['result']['rows'])
 assert r['result']==simulate(wards,r['allocations'])

def test_small_optimizer_matches_enumeration():
 p=dataset()['features'][0]['properties'];budget=24
 r=optimize([p],budget,['trees','roofs'])
 best=0
 for t,rn in itertools.product(range(capacity(p,'trees')+1),range(capacity(p,'roofs')+1)):
  if 6*t+8*rn>budget:continue
  s=simulate([p],[{'ward_id':p['id'],'trees':t,'roofs':rn}]);best=max(best,s['city_population_weighted_cooling_c'])
 assert r['result']['city_population_weighted_cooling_c']==pytest.approx(best,abs=.0001)

def test_simulation_zero_monotonic_and_invalid(client):
 a={'ward_id':'119','trees':0};z=client.post('/api/simulate',json={'allocations':[a]}).json();assert z['cost_lakh']==0
 assert z['rows'][0]['before']==z['rows'][0]['after']
 a['trees']=1;s=client.post('/api/simulate',json={'allocations':[a]}).json();assert s['rows'][0]['after']<s['rows'][0]['before']
 for allocations in [[{'ward_id':'999'}],[{'ward_id':'119','trees':-1}],[a,a],[{'ward_id':'119','trees':13}]]:
  assert client.post('/api/simulate',json={'allocations':allocations}).status_code==422
 assert client.post('/api/optimize',json={'kinds':['trees','trees']}).status_code==422
 assert client.post('/api/optimize',json={'budget_lakh':-1}).status_code==422
 assert client.post('/api/optimize',json={'ward_ids':[]}).status_code==422

def test_saving_exports_and_recommendations(client,monkeypatch):
 monkeypatch.setenv('ADMIN_TOKEN','test-admin-secret')
 payload={'mode':'observed','allocations':[{'ward_id':'119','roofs':1}]}
 r=client.post('/api/scenarios',json={**payload,'name':'Integration test'});assert r.status_code==201
 scenario_id=r.json()['id']
 assert any(s['id']==scenario_id for s in client.get('/api/scenarios').json())
 assert client.delete(f'/api/scenarios/{scenario_id}').status_code==403
 del_res=client.delete(f'/api/scenarios/{scenario_id}',headers={'X-Admin-Token':'test-admin-secret'});assert del_res.status_code==200
 assert not any(s['id']==scenario_id for s in client.get('/api/scenarios').json())
 pdf=client.post('/api/report.pdf',json=payload);assert pdf.status_code==200 and pdf.content.startswith(b'%PDF')
 csv=client.get('/api/report.csv?mode=observed');assert len(csv.text.splitlines())==201;assert 'observed' in csv.text and 'Synthetic' in csv.text
 assert len(client.get('/api/wards/119/recommendations').json()['recommendations'])==4
 assert client.get('/api/wards/999/recommendations').status_code==404

def test_reject_bad_imports(client,monkeypatch):
 monkeypatch.setenv('ADMIN_TOKEN','test-admin-secret')
 hdr={'X-Admin-Token':'test-admin-secret'}
 assert client.post('/api/import/landsat',headers=hdr,files={'file':('bad.zip',b'not zip')}).status_code==422
 assert client.post('/api/import/population',headers=hdr,data={'source':'Invalid incomplete source'},files={'file':('p.csv',b'ward_id,population\n1,-3')}).status_code==422

def test_clustering(client):
 r=client.get('/api/clusters?mode=observed');assert r.status_code==200;assert len(r.json()['wards'])==200
 clusters=r.json()['wards']
 assert set(clusters.values())=={0,1,2}
 obs={f['properties']['id']:f['properties']['lst'] for f in dataset('observed')['features']}
 means={c:sum(obs[wid] for wid,cid in clusters.items() if cid==c)/sum(1 for cid in clusters.values() if cid==c) for c in (0,1,2)}
 assert means[0]>means[1]>means[2]

def test_raster_grid_mismatch():
 import rasterio
 from rasterio.transform import from_origin
 from app.raster import zonal,BANDS
 with tempfile.TemporaryDirectory() as tmp:
  root=pathlib.Path(tmp)
  for i,b in enumerate(BANDS):
   with rasterio.open(root/(b+'.tif'),'w',driver='GTiff',height=2,width=2,count=1,dtype='uint16',crs='EPSG:4326',transform=from_origin(80,13,.01 if i else .02,.01)) as d:d.write(np.ones((2,2),dtype='uint16'),1)
  with pytest.raises(ValueError,match='share a CRS'):zonal(root,FEATURES[:1])

def test_population_import_atomic(client,monkeypatch,tmp_path):
 import app.main as main
 monkeypatch.setattr(main,'DATA',tmp_path)
 monkeypatch.setenv('ADMIN_TOKEN','test-admin-secret')
 rows='ward_id,population\n'+'\n'.join(f'{i},12345' for i in range(1,201))
 r=client.post('/api/import/population',headers={'X-Admin-Token':'test-admin-secret'},data={'source':'Test synthetic source'},files={'file':('p.csv',rows.encode())});assert r.status_code==200
 assert len(json.loads((tmp_path/'population.json').read_text())['values'])==200

def test_valid_landsat_import(client,monkeypatch,tmp_path):
 import app.main as main
 from app.data import DATA
 monkeypatch.setattr(main,'DATA',tmp_path)
 monkeypatch.setenv('ADMIN_TOKEN','test-admin-secret')
 buf=io.BytesIO()
 with zipfile.ZipFile(buf,'w',zipfile.ZIP_DEFLATED) as z:
  for p in (DATA/'satellite').iterdir():z.write(p,p.name)
 r=client.post('/api/import/landsat',headers={'X-Admin-Token':'test-admin-secret'},files={'file':('scene.zip',buf.getvalue())})
 assert r.status_code==200
 j=json.loads((tmp_path/'observed.json').read_text())
 assert len(j['stats'])==200 and all(s['lst'] is not None for s in j['stats'].values())
 assert j['metadata']['mode']=='observed'

def test_admin_protected_endpoints_require_token(client,monkeypatch):
 monkeypatch.delenv('ADMIN_TOKEN',raising=False)
 assert client.delete('/api/scenarios/nonexistent').status_code==403
 assert client.post('/api/import/population',data={'source':'Test source'},files={'file':('p.csv',b'ward_id,population\n1,100')}).status_code==403
 assert client.post('/api/import/landsat',files={'file':('bad.zip',b'x')}).status_code==403
 monkeypatch.setenv('ADMIN_TOKEN','server-secret')
 assert client.delete('/api/scenarios/nonexistent',headers={'X-Admin-Token':'wrong'}).status_code==403
 assert client.post('/api/import/population',headers={'X-Admin-Token':'wrong'},data={'source':'Test source'},files={'file':('p.csv',b'ward_id,population\n1,100')}).status_code==403
 assert client.post('/api/import/landsat',headers={'X-Admin-Token':'wrong'},files={'file':('bad.zip',b'x')}).status_code==403

def test_public_scenario_limit_and_rate_limit(client,monkeypatch):
 import app.main as main
 main._SCENARIO_RATE.clear()
 monkeypatch.setattr(main,'SCENARIO_RATE_LIMIT',2)
 payload={'mode':'demo','allocations':[{'ward_id':'119','trees':1}]}
 assert client.post('/api/scenarios',json={**payload,'name':'S1'}).status_code==201
 assert client.post('/api/scenarios',json={**payload,'name':'S2'}).status_code==201
 assert client.post('/api/scenarios',json={**payload,'name':'S3'}).status_code==429
 main._SCENARIO_RATE.clear()
 monkeypatch.setattr(main,'SCENARIO_RATE_LIMIT',10)
 monkeypatch.setattr(main,'SCENARIO_MAX_RECORDS',1)
 assert client.post('/api/scenarios',json={**payload,'name':'S4'}).status_code==429
 assert client.get('/api/scenarios').status_code==200
 assert client.get('/api/health').status_code==200


def test_partial_raster_coverage_not_overstated():
 import rasterio
 from rasterio.transform import from_origin
 from shapely.geometry import box,mapping
 from app.raster import zonal,BANDS
 with tempfile.TemporaryDirectory() as tmp:
  root=pathlib.Path(tmp)
  for b in BANDS:
   dn={'ST_B10':46615,'SR_B4':11000,'SR_B5':16000,'SR_B6':13000,'QA_PIXEL':0,'QA_RADSAT':0}[b]
   with rasterio.open(root/(b+'.tif'),'w',driver='GTiff',height=10,width=10,count=1,dtype='uint16',crs='EPSG:4326',transform=from_origin(80,13,.01,.01)) as d:d.write(np.full((10,10),dn,dtype='uint16'),1)
  f={'properties':{'id':'1'},'geometry':mapping(box(80,12.9,81,13))}
  r=zonal(root,[f])['1'];assert r['coverage']==pytest.approx(.1,abs=.01);assert r['lst'] is None
