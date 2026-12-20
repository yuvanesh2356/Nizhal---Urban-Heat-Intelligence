"""Landsat 8/9 C2 L2 processing with aligned grids and QA masks."""
import numpy as np
import rasterio
from rasterio.features import geometry_mask
from rasterio.warp import transform_geom
from rasterio.windows import from_bounds, Window
from shapely.geometry import shape, box
BANDS=['ST_B10','SR_B4','SR_B5','SR_B6','QA_PIXEL','QA_RADSAT']
def derive(st,red,nir,swir,qa,saturation):
 valid=((qa.astype('uint16') & 63)==0)&(saturation==0)&(st>0)&(red>0)&(nir>0)&(swir>0)
 r=red.astype(float)*.0000275-.2;n=nir.astype(float)*.0000275-.2;s=swir.astype(float)*.0000275-.2
 with np.errstate(divide='ignore',invalid='ignore'):
  ndvi=(n-r)/(n+r);ndbi=(s-n)/(s+n)
 lst=st.astype(float)*.00341802+149-273.15
 valid &= np.isfinite(ndvi)&np.isfinite(ndbi)&(abs(ndvi)<=1)&(abs(ndbi)<=1)
 return [np.where(valid,a,np.nan) for a in (lst,ndvi,ndbi)],valid

def zonal(folder,features):
 paths=[folder/(b+'.tif') for b in BANDS]
 datasets=[rasterio.open(p) for p in paths]
 try:
  ref=datasets[0]
  if not ref.crs:raise ValueError('Raster CRS is required')
  if ref.width*ref.height>20_000_000:raise ValueError('Clip inputs to Chennai; maximum 20 million pixels per band')
  for d in datasets:
   if d.crs!=ref.crs or d.transform!=ref.transform or d.shape!=ref.shape:raise ValueError('All bands must share a CRS, transform and dimensions')
  results={}
  for f in features:
   geom=transform_geom('EPSG:4326',ref.crs,f['geometry']);bounds=shape(geom).bounds
   try:win=from_bounds(*bounds,transform=ref.transform).round_offsets().round_lengths().intersection(Window(0,0,ref.width,ref.height))
   except rasterio.errors.WindowError:continue
   if win.width<1 or win.height<1:continue
   arrays=[d.read(1,window=win) for d in datasets]
   values,valid=derive(*arrays)
   inside=geometry_mask([geom],out_shape=arrays[0].shape,transform=ref.window_transform(win),invert=True)
   count=int((valid&inside).sum());total=int(inside.sum());coverage=count/max(1,total)
   # Account for ward area outside the uploaded raster, not just its clipped window.
   ward_shape=shape(geom)
   raster_footprint=box(*ref.bounds)
   coverage*=ward_shape.intersection(raster_footprint).area/max(ward_shape.area,1e-12)
   stats={'valid_pixels':count,'coverage':round(coverage,3)}
   # Sparse support is excluded from planning.
   for name,a in zip(['lst','ndvi','ndbi'],values):stats[name]=round(float(np.nanmean(a[inside])),3) if count>=10 and coverage>=.2 else None
   results[f['properties']['id']]=stats
  return results
 finally:
  for d in datasets:d.close()
