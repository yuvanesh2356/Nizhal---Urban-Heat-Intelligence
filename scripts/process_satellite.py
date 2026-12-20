import sys,json,pathlib
ROOT=pathlib.Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'backend'))
from app.data import FEATURES,DATA
from app.raster import zonal
folder=DATA/'satellite'
stats=zonal(folder,FEATURES)
(DATA/'observed.json').write_text(json.dumps({'metadata':json.loads((folder/'metadata.json').read_text()),'stats':stats},indent=2))
print('Wards processed:',len(stats),'valid:',sum(s['lst'] is not None for s in stats.values()))
