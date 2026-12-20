import json, pathlib, random
import geopandas as gpd
from .engine import risk
ROOT=pathlib.Path(__file__).resolve().parents[2]
DATA=ROOT/'data'
def load_boundaries():
 raw=json.loads((DATA/'wards-source.geojson').read_text());gdf=gpd.GeoDataFrame.from_features(raw['features'],crs='EPSG:4326')
 gdf.geometry=gdf.geometry.make_valid();areas=gdf.to_crs(32644).area/1e6
 features=[]
 for i,row in gdf.iterrows():
  if not 1 <= int(row['Ward_No']) <= 200: continue  # Exclude source's Ward 0 (St Thomas Mount, outside GCC wards).
  wid=str(int(row['Ward_No']));geometry=row.geometry.simplify(.00004,preserve_topology=True)
  features.append({'type':'Feature','geometry':geometry.__geo_interface__,'properties':{'id':wid,'name':f'Ward {wid}','zone':str(row.get('Zone_Name','Chennai')).title(),'area_km2':round(float(areas.iloc[i]),3)}})
 return features
FEATURES=load_boundaries()
def dataset(mode='demo'):
 stats={};meta={'mode':'demo','source':'Deterministic synthetic demonstration; not satellite observations','date':None}
 if mode=='observed':
  path=DATA/'observed.json'
  if not path.exists():raise ValueError('No processed satellite scene is available. Import a Landsat bundle in Data & methods.')
  obj=json.loads(path.read_text());stats=obj['stats'];meta=obj['metadata']
 population_path=DATA/'population.json';pop=json.loads(population_path.read_text()) if population_path.exists() else None
 features=[]
 for f in FEATURES:
  p=dict(f['properties']);rng=random.Random(int(p['id'])*73)
  p['population']=int(pop['values'].get(p['id'],0)) if pop else int(p['area_km2']*rng.uniform(12000,26000))
  p['population_source']=pop['source'] if pop else 'Synthetic density × real ward area; Population values are modeled/synthetic estimates, not verified Census population counts.'
  if mode=='demo':
   ndvi=rng.uniform(.08,.62);ndbi=rng.uniform(-.12,.46);lst=36+5*ndbi-4*ndvi+rng.uniform(0,3.5)
   p.update(lst=round(lst,2),ndvi=round(ndvi,3),ndbi=round(ndbi,3),coverage=1,valid_pixels=None)
  else:p.update(stats.get(p['id'],{'lst':None,'ndvi':None,'ndbi':None,'coverage':0,'valid_pixels':0}))
  p['risk']=risk(p);p['risk_level']='No data' if p['risk'] is None else ('High' if p['risk']>=65 else 'Elevated' if p['risk']>=45 else 'Moderate')
  features.append({**f,'properties':p})
 props=[f['properties'] for f in features];valid=[p for p in props if p['lst'] is not None]
 area=sum(p['area_km2'] for p in valid)
 summary={'wards':len(props),'valid_wards':len(valid),'mean_lst':round(sum(p['lst']*p['area_km2'] for p in valid)/max(area,.001),2),'mean_ndvi':round(sum(p['ndvi']*p['area_km2'] for p in valid)/max(area,.001),3),'high_risk_wards':sum(p['risk']>=65 for p in valid),'exposed_population':sum(p['population'] for p in valid if p['lst']>=38),'population':sum(p['population'] for p in props)}
 return {'type':'FeatureCollection','features':features,'metadata':{**meta,'population_status':'User-imported ward totals' if pop else 'Simulated population','population_source':pop['source'] if pop else 'Synthetic density × real ward area; Population values are modeled/synthetic estimates, not verified Census population counts.','boundary_source':'DataMeet Municipal Spatial Data, Chennai; historical ward boundaries, current validity unverified','boundary_url':'https://github.com/datameet/Municipal_Spatial_Data/tree/master/Chennai'},'summary':summary}
