"""Reproducible public Landsat C2 L2 retrieval. No credentials required.
Fetches a cloud-screened historical scene, clips all bands to Chennai.
"""
import json, urllib.request, urllib.parse, pathlib, os
os.environ['GDAL_DISABLE_READDIR_ON_OPEN']='EMPTY_DIR'
os.environ['GDAL_HTTP_TIMEOUT']='45'
import ssl
cert=ssl.get_default_verify_paths().cafile
if cert:
 os.environ.setdefault('CURL_CA_BUNDLE',cert)
 os.environ.setdefault('GDAL_CURL_CA_BUNDLE',cert)
import rasterio
from rasterio.windows import from_bounds
from rasterio.warp import transform_bounds
ROOT=pathlib.Path(__file__).resolve().parents[1]
def get(url):
 with urllib.request.urlopen(url,timeout=60) as r:return json.load(r)
def main():
 params=urllib.parse.urlencode({'collections':'landsat-c2-l2','bbox':'80.08,12.82,80.34,13.28','datetime':'2025-01-01/2025-06-01','limit':100})
 items=get('https://planetarycomputer.microsoft.com/api/stac/v1/search?'+params)['features']
 items=[i for i in items if i['properties'].get('eo:cloud_cover',100)<20 and '_L2SP_' in i['id']]
 items.sort(key=lambda i:(i['properties']['eo:cloud_cover']))
 if not items:raise RuntimeError('No low-cloud scene in search. Demo remains available.')
 item=items[0];print('Selected',item['id'],item['properties']['eo:cloud_cover'],flush=True)
 out=ROOT/'data'/'satellite';out.mkdir(exist_ok=True)
 for key,name in [('lwir11','ST_B10'),('red','SR_B4'),('nir08','SR_B5'),('swir16','SR_B6'),('qa_pixel','QA_PIXEL'),('qa_radsat','QA_RADSAT')]:
  path=out/(name+'.tif')
  signed=get('https://planetarycomputer.microsoft.com/api/sas/v1/sign?href='+urllib.parse.quote(item['assets'][key]['href'],safe=''))['href']
  with rasterio.open(signed) as src:
   bounds=transform_bounds('EPSG:4326',src.crs,80.08,12.82,80.34,13.28)
   window=from_bounds(*bounds,transform=src.transform).round_offsets().round_lengths()
   arr=src.read(1,window=window);profile=src.profile.copy();profile.update(width=arr.shape[1],height=arr.shape[0],transform=src.window_transform(window),compress='deflate')
   with rasterio.open(path,'w',**profile) as dest:dest.write(arr,1)
  print('Saved',name,flush=True)
 meta={'source':'USGS Landsat Collection 2 Level-2 via Microsoft Planetary Computer','scene_id':item['id'],'date':item['properties']['datetime'][:10],'scene_cloud_cover':item['properties']['eo:cloud_cover'],'source_url':'https://planetarycomputer.microsoft.com/dataset/landsat-c2-l2','mode':'observed'}
 (out/'metadata.json').write_text(json.dumps(meta,indent=2))
 (ROOT/'data'/'landsat-item.json').write_text(json.dumps(item,indent=2))
 print('Done',flush=True)
if __name__=='__main__':main()
