from contextlib import asynccontextmanager
from typing import Literal
import csv,io,json,math,pathlib,secrets,tempfile,time,zipfile,threading,os
from collections import defaultdict
from datetime import date
from fastapi import Depends,FastAPI,Header,HTTPException,Request,UploadFile,File,Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response,FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel,Field,ConfigDict
from .data import dataset,FEATURES,DATA
from .engine import simulate,optimize,recommendations,OPTIONS
from .ward_intelligence import analyze_ward,compute_distribution_benchmarks
from . import store
LOCK=threading.Lock()
@asynccontextmanager
async def lifespan(app):
 store.initialize(FEATURES)
 yield
app=FastAPI(title='NIZHAL – Urban Heat Intelligence Platform',version='1.0.0',lifespan=lifespan)
_cors_origins=[o.strip() for o in os.getenv('CORS_ORIGINS','').split(',') if o.strip()]
_cors_regex=os.getenv('CORS_ORIGIN_REGEX','').strip() or None
if _cors_origins or _cors_regex:
 app.add_middleware(CORSMiddleware,allow_origins=_cors_origins,allow_origin_regex=_cors_regex,allow_credentials=False,allow_methods=['*'],allow_headers=['*'],expose_headers=['Content-Disposition'])
Mode=Literal['demo','observed']
class Allocation(BaseModel):
 model_config=ConfigDict(extra='forbid')
 ward_id:str
 trees:int=Field(0,ge=0,le=12)
 roofs:int=Field(0,ge=0,le=12)
 parks:int=Field(0,ge=0,le=12)
 corridors:int=Field(0,ge=0,le=12)
class Scenario(BaseModel):
 mode:Mode='demo'
 allocations:list[Allocation]=Field(default_factory=list,max_length=200)
class Optimization(BaseModel):
 mode:Mode='demo'
 budget_lakh:float=Field(100,ge=0,le=100000,allow_inf_nan=False)
 kinds:list[Literal['trees','roofs','parks','corridors']]=Field(default_factory=lambda:list(OPTIONS),min_length=1,max_length=4)
 ward_ids:list[str]|None=None
 equity:bool=False
class WardOptimization(BaseModel):
 mode:Mode='demo'
 budget_lakh:float=Field(50,ge=0,le=100000,allow_inf_nan=False)
 kinds:list[Literal['trees','roofs','parks','corridors']]=Field(default_factory=lambda:list(OPTIONS),min_length=1,max_length=4)
 equity:bool=False
class OptimizationSweep(BaseModel):
 mode:Mode='demo'
 budgets_lakh:list[float]=Field(default_factory=lambda:[25,50,100,200,400],min_length=1,max_length=10)
 kinds:list[Literal['trees','roofs','parks','corridors']]=Field(default_factory=lambda:list(OPTIONS),min_length=1,max_length=4)
 ward_ids:list[str]|None=None
 equity:bool=False
 time_limit_sec:float=Field(2.0,gt=0,le=10.0,allow_inf_nan=False)
class Save(Scenario):
 name:str=Field(min_length=1,max_length=80)
def get(mode):
 try:return dataset(mode)
 except ValueError as e:raise HTTPException(400,str(e))
def props(mode):return [f['properties'] for f in get(mode)['features']]
def run(s):
 try:return simulate(props(s.mode),[a.model_dump() for a in s.allocations])
 except ValueError as e:raise HTTPException(422,str(e))
@app.get('/api/health')
def health():return {'status':'ok','database':'PostgreSQL/PostGIS' if os.getenv('DATABASE_URL') else 'SQLite local demo','observed_available':(DATA/'observed.json').exists()}
@app.get('/api/wards')
def wards(mode:Mode='demo'):return get(mode)
@app.get('/api/options')
def options():return OPTIONS
@app.get('/api/wards/{ward_id}/recommendations')
def recommend(ward_id:str,mode:Mode='demo'):
 p=next((p for p in props(mode) if p['id']==ward_id),None)
 if p is None:raise HTTPException(404,'Ward not found')
 if p['lst'] is None:raise HTTPException(422,'Insufficient satellite coverage for this ward')
 return {'method':'Explainable rule-based decision support; no trained ML performance claim','recommendations':recommendations(p)}
@app.get('/api/wards/{ward_id}/intelligence')
def ward_intelligence(ward_id:str,mode:Mode='demo'):
 d=get(mode);all_props=[f['properties'] for f in d['features']]
 p=next((x for x in all_props if x['id']==ward_id),None)
 if p is None:raise HTTPException(404,'Ward not found')
 bm=compute_distribution_benchmarks(all_props)
 result=analyze_ward(p,bm,d['metadata']['population_status'],d['metadata']['source'])
 result['mode']=mode
 return result
@app.post('/api/simulate')
def scenario(s:Scenario):return run(s)
@app.post('/api/optimize')
def optimizer(s:Optimization):
 p=props(s.mode)
 if len(set(s.kinds))!=len(s.kinds):raise HTTPException(422,'Intervention types must be unique')
 if s.ward_ids is not None and (not s.ward_ids or not set(s.ward_ids).issubset({x['id'] for x in p})):raise HTTPException(422,'Select valid wards')
 return optimize(p,s.budget_lakh,s.kinds,s.ward_ids,s.equity)
def _pop_disclosure(d):
 return d['metadata']['population_source'] if d['metadata']['population_status']=='User-imported ward totals' else 'Population values are modeled/synthetic estimates, not verified Census population counts.'
@app.post('/api/wards/{ward_id}/optimize')
def ward_optimizer(ward_id:str,s:WardOptimization):
 d=get(s.mode);p=[f['properties'] for f in d['features']]
 ward=next((x for x in p if x['id']==ward_id),None)
 if ward is None:raise HTTPException(404,'Ward not found')
 if ward['lst'] is None:raise HTTPException(422,'Insufficient satellite coverage for this ward')
 if len(set(s.kinds))!=len(s.kinds):raise HTTPException(422,'Intervention types must be unique')
 res=optimize(p,s.budget_lakh,s.kinds,[ward_id],s.equity)
 return {
  **res,
  'ward_id':ward_id,
  'mode':s.mode,
  'capacity_note':'Intervention quantities are bounded by area-based planning capacity proxies (1-12 units), not verified physical site availability.',
  'screening_note':'Provisional candidate screening does not silently exclude intervention kinds; corridors lack street-network data and parks lack vacant-land verification.',
  'impact_note':'Modeled surface-temperature estimates only; not measured cooling or ambient air temperature.',
  'population_disclosure':_pop_disclosure(d),
 }
@app.post('/api/optimize/sweep')
def optimize_sweep(s:OptimizationSweep):
 d=get(s.mode);p=[f['properties'] for f in d['features']]
 if len(set(s.kinds))!=len(s.kinds):raise HTTPException(422,'Intervention types must be unique')
 if s.ward_ids is not None and (not s.ward_ids or not set(s.ward_ids).issubset({x['id'] for x in p})):raise HTTPException(422,'Select valid wards')
 if any((not math.isfinite(b)) or b<0 or b>100000 for b in s.budgets_lakh):raise HTTPException(422,'Budgets must be finite values between 0 and 100000 lakh')
 points=[]
 for b in s.budgets_lakh:
  res=optimize(p,b,s.kinds,s.ward_ids,s.equity,time_limit=s.time_limit_sec)
  r=res.get('result')
  points.append({
   'budget_lakh':b,
   'status':res['status'],
   'feasible':res['status'] in ('OPTIMAL','FEASIBLE') and r is not None,
   'cost_lakh':r['cost_lakh'] if r is not None else None,
   'unspent_lakh':res.get('unspent_lakh'),
   'wards_covered':len(res['allocations']),
   'city_population_weighted_cooling_c':r['city_population_weighted_cooling_c'] if r is not None else None,
   'selected_wards_population_weighted_cooling_c':r['selected_wards_population_weighted_cooling_c'] if r is not None else None,
   'objective_value':res.get('objective_value'),
   'allocations':res['allocations'],
   'result':r,
  })
 return {
  'mode':s.mode,
  'equity':s.equity,
  'kinds':s.kinds,
  'ward_ids':s.ward_ids,
  'time_limit_per_run_sec':s.time_limit_sec,
  'points':points,
  'impact_note':'Modeled surface-temperature estimates only; not measured cooling or ambient air temperature.',
  'population_disclosure':_pop_disclosure(d),
 }
@app.post('/api/optimize/equity-compare')
def optimize_equity_compare(s:Optimization):
 d=get(s.mode);p=[f['properties'] for f in d['features']]
 if len(set(s.kinds))!=len(s.kinds):raise HTTPException(422,'Intervention types must be unique')
 if s.ward_ids is not None and (not s.ward_ids or not set(s.ward_ids).issubset({x['id'] for x in p})):raise HTTPException(422,'Select valid wards')
 without_eq=optimize(p,s.budget_lakh,s.kinds,s.ward_ids,equity=False)
 with_eq=optimize(p,s.budget_lakh,s.kinds,s.ward_ids,equity=True)
 r0=without_eq.get('result');r1=with_eq.get('result')
 w0={a['ward_id'] for a in without_eq['allocations']};w1={a['ward_id'] for a in with_eq['allocations']}
 return {
  'mode':s.mode,
  'budget_lakh':s.budget_lakh,
  'without_equity':without_eq,
  'with_equity':with_eq,
  'comparison':{
   'cost_lakh':{
    'without_equity':r0['cost_lakh'] if r0 else None,
    'with_equity':r1['cost_lakh'] if r1 else None,
    'delta':round(r1['cost_lakh']-r0['cost_lakh'],2) if (r0 and r1) else None,
   },
   'wards_covered':{
    'without_equity':len(w0),
    'with_equity':len(w1),
    'common_wards':sorted(w0&w1,key=int),
    'only_without_equity':sorted(w0-w1,key=int),
    'only_with_equity':sorted(w1-w0,key=int),
   },
   'city_population_weighted_cooling_c':{
    'without_equity':r0['city_population_weighted_cooling_c'] if r0 else None,
    'with_equity':r1['city_population_weighted_cooling_c'] if r1 else None,
    'delta':round(r1['city_population_weighted_cooling_c']-r0['city_population_weighted_cooling_c'],4) if (r0 and r1) else None,
   },
   'selected_wards_population_weighted_cooling_c':{
    'without_equity':r0['selected_wards_population_weighted_cooling_c'] if r0 else None,
    'with_equity':r1['selected_wards_population_weighted_cooling_c'] if r1 else None,
    'delta':round(r1['selected_wards_population_weighted_cooling_c']-r0['selected_wards_population_weighted_cooling_c'],4) if (r0 and r1) else None,
   },
   'population_in_selected_wards':{
    'without_equity':r0['population_in_selected_wards'] if r0 else None,
    'with_equity':r1['population_in_selected_wards'] if r1 else None,
   },
  },
  'equity_note':'Equity mode multiplies each ward objective contribution by (1 + risk/100) using the existing composite risk index and population proxy.',
  'impact_note':'Modeled surface-temperature estimates only; not measured cooling or ambient air temperature.',
  'population_disclosure':_pop_disclosure(d),
 }
_SCENARIO_RATE:dict[str,list[float]]=defaultdict(list)
SCENARIO_MAX_RECORDS=50
SCENARIO_RATE_LIMIT=10
SCENARIO_RATE_WINDOW_SEC=60.0
def _require_admin(x_admin_token:str|None=Header(default=None,alias='X-Admin-Token')):
 expected=os.getenv('ADMIN_TOKEN','').strip()
 if not expected or not x_admin_token or not secrets.compare_digest(x_admin_token,expected):
  raise HTTPException(403,'Admin authorization required (valid X-Admin-Token header).')
def _check_scenario_rate_and_limit(request:Request):
 ip=(request.headers.get('x-forwarded-for') or '').split(',')[0].strip() or (request.client.host if request.client else 'unknown')
 now=time.monotonic()
 with LOCK:
  recent=[t for t in _SCENARIO_RATE[ip] if now-t<SCENARIO_RATE_WINDOW_SEC]
  if len(recent)>=SCENARIO_RATE_LIMIT:
   _SCENARIO_RATE[ip]=recent
   raise HTTPException(429,'Rate limit exceeded for saving scenarios; please wait before trying again.')
  recent.append(now)
  _SCENARIO_RATE[ip]=recent
  if len(store.list_saved())>=SCENARIO_MAX_RECORDS:
   raise HTTPException(429,f'Public scenario limit ({SCENARIO_MAX_RECORDS} records) reached.')
@app.get('/api/scenarios')
def saved():return store.list_saved()
@app.post('/api/scenarios',status_code=201)
def save(s:Save,request:Request):
 _check_scenario_rate_and_limit(request)
 result=run(s);payload={**s.model_dump(),'result':result,'metadata':get(s.mode)['metadata']}
 return {'id':store.save(s.name,payload),'result':result}
@app.delete('/api/scenarios/{scenario_id}',dependencies=[Depends(_require_admin)])
def delete_scenario(scenario_id:str):
 store.delete_saved(scenario_id)
 return {'status':'deleted','id':scenario_id}

@app.get('/api/report.csv')
def report_csv(mode:Mode='demo'):
 data=get(mode);s=io.StringIO();keys=['id','zone','area_km2','lst','ndvi','ndbi','risk','risk_level','population','population_source','coverage']
 w=csv.writer(s);w.writerow(keys+['data_mode','scene_date','source'])
 for f in data['features']:w.writerow([f['properties'][k] for k in keys]+[mode,data['metadata'].get('date'),data['metadata']['source']])
 return Response(s.getvalue(),media_type='text/csv',headers={'Content-Disposition':'attachment; filename=chennai-ward-analysis.csv'})
@app.post('/api/report.pdf')
def report_pdf(s:Scenario):
 from reportlab.pdfgen import canvas
 from reportlab.lib.pagesizes import A4
 from reportlab.lib.utils import simpleSplit
 result=run(s);data=get(s.mode);buf=io.BytesIO();c=canvas.Canvas(buf,pagesize=A4);y=795
 def line(text,size=10):
  nonlocal y
  for textline in simpleSplit(str(text),'Helvetica',size,500):
   if y<55:c.showPage();y=795
   c.setFont('Helvetica',size);c.drawString(44,y,textline);y-=size+6
 line('NIZHAL | Chennai Cooling Plan',20);line('Urban Heat Intelligence Platform',11);line('Generated '+date.today().isoformat());line('Data mode: '+s.mode.upper());line('Satellite / demo source: '+data['metadata']['source']);line('Scene date: '+str(data['metadata'].get('date') or 'not applicable'));line(data['metadata']['population_status']+': '+data['metadata']['population_source']);line(data['metadata']['boundary_source']);line('Mean LST is area-weighted over wards with sufficient data; it is not air temperature.');line('Selected intervention cost: INR '+str(result['cost_lakh'])+' lakh',13);line('City population-weighted modeled cooling: '+str(result['city_population_weighted_cooling_c'])+' C');line(result['disclaimer']);line('Assumptions: mature effects after 1-5 years; cap 2 C per ward; no land acquisition cost. Capacity is an area-based proxy, requiring site verification.');line('Ward | before -> after LST | cost (lakh)',12)
 for r in result['rows']:line(f"Ward {r['ward_id']} | {r['before']:.2f} -> {r['after']:.2f} C | {r['cost_lakh']} lakh; allocation: {r['allocation']}")
 if not result['rows']:line('Baseline report: no interventions selected.')
 line('Risk index = 100 x (0.65 normalized LST + 0.20 vegetation deficit + 0.15 built-up index). Planning index, not a health-risk forecast.');line('Sources: https://github.com/datameet/Municipal_Spatial_Data/tree/master/Chennai');line('https://www.usgs.gov/landsat-missions/landsat-collection-2-surface-temperature');c.save()
 return Response(buf.getvalue(),media_type='application/pdf',headers={'Content-Disposition':'attachment; filename=chennai-cooling-report.pdf'})
@app.post('/api/import/population',dependencies=[Depends(_require_admin)])
def import_population(file:UploadFile=File(...),source:str=Form(...,min_length=3,max_length=250)):
 raw=file.file.read(2_000_001)
 if len(raw)>2_000_000:raise HTTPException(413,'CSV limit is 2 MB')
 try:
  rows=list(csv.DictReader(io.StringIO(raw.decode('utf-8-sig'))));values={}
  for r in rows:
   wid=str(int(r['ward_id']));n=int(r['population'])
   if n<0 or n>10_000_000 or wid in values:raise ValueError('Invalid or duplicate population record')
   values[wid]=n
  if set(values)!={f['properties']['id'] for f in FEATURES}:raise ValueError('CSV must contain every ward exactly once: ward_id,population')
  payload={'source':source,'values':values}
  with LOCK:
   temp=DATA/'population.tmp';temp.write_text(json.dumps(payload));temp.replace(DATA/'population.json')
 except (ValueError,KeyError,UnicodeError) as e:raise HTTPException(422,str(e))
 return {'imported':len(values),'source':source}
@app.post('/api/import/landsat',dependencies=[Depends(_require_admin)])
def import_landsat(file:UploadFile=File(...)):
 from .raster import zonal,BANDS
 # Read bounded compressed archive; never extract user paths.
 raw=file.file.read(100_000_001)
 if len(raw)>100_000_000:raise HTTPException(413,'ZIP must be under 100 MB; clip bands to Chennai first')
 try:
  with zipfile.ZipFile(io.BytesIO(raw)) as z, tempfile.TemporaryDirectory() as tmp:
   required=[b+'.tif' for b in BANDS]+['metadata.json']
   if any(n not in z.namelist() for n in required):raise ValueError('ZIP root needs '+', '.join(required))
   if sum(i.file_size for i in z.infolist())>300_000_000:raise ValueError('Uncompressed archive exceeds 300 MB')
   root=pathlib.Path(tmp)
   for n in required:(root/n).write_bytes(z.read(n))
   meta=json.loads((root/'metadata.json').read_text())
   for k in ['source','scene_id','date']:
    if not isinstance(meta.get(k),str) or not meta[k].strip():raise ValueError('metadata.json requires source, scene_id and date strings')
   date.fromisoformat(meta['date']);meta['mode']='observed'
   stats=zonal(root,FEATURES)
   if not any(s.get('lst') is not None for s in stats.values()):raise ValueError('No ward has enough valid pixels (minimum 10 pixels and 20% coverage)')
   with LOCK:
    target=DATA/'observed.tmp';target.write_text(json.dumps({'metadata':meta,'stats':stats}));target.replace(DATA/'observed.json')
  return {'wards_processed':len(stats),'metadata':meta}
 except (ValueError,KeyError,zipfile.BadZipFile,RuntimeError,OSError) as e:raise HTTPException(422,str(e))
@app.get('/api/clusters')
def clusters(mode:Mode='demo'):
 from sklearn.cluster import KMeans
 from sklearn.preprocessing import StandardScaler
 p=[x for x in props(mode) if x['lst'] is not None]
 if len(p)<3:raise HTTPException(422,'At least 3 valid wards required')
 x=StandardScaler().fit_transform([[w['lst'],w['ndvi'],w['ndbi']] for w in p]);labels=KMeans(n_clusters=3,random_state=42,n_init=10).fit_predict(x)
 # Order cluster IDs by descending mean LST so 0=Hotspot, 1=Moderate Urban, 2=Vegetated / Coastal.
 means={c:sum(w['lst'] for w,l in zip(p,labels) if l==c)/sum(1 for l in labels if l==c) for c in set(labels)}
 order={c:i for i,c in enumerate(sorted(means,key=means.get,reverse=True))}
 return {'method':'Unsupervised K-means on standardized LST, NDVI, NDBI. Descriptive clusters only; not predictive accuracy.','wards':{w['id']:order[int(l)] for w,l in zip(p,labels)}}
# Production serves compiled React from the same origin.
DIST=pathlib.Path(__file__).resolve().parents[2]/'frontend'/'dist'
if DIST.exists():
 app.mount('/assets',StaticFiles(directory=DIST/'assets'),name='assets')
 @app.get('/{path:path}',include_in_schema=False)
 def frontend(path:str):
  if path.startswith('api/'):raise HTTPException(404,'API route not found')
  return FileResponse(DIST/'index.html')
else:
 @app.get('/',include_in_schema=False)
 def api_root():
  return {'service':'NIZHAL (நிழல்) API','status':'ok','health':'/api/health','docs':'/docs'}
