"""PostGIS in Docker; persistent SQLite for zero-configuration local demo."""
import os,json,sqlite3,pathlib,uuid
DB=pathlib.Path(os.getenv('STATE_DIR',str(pathlib.Path(__file__).resolve().parents[2]/'data'/'state')))
DB.mkdir(parents=True,exist_ok=True)
def connection():
 if os.getenv('DATABASE_URL'):
  import psycopg
  return psycopg.connect(os.environ['DATABASE_URL'])
 return sqlite3.connect(DB/'scenarios.db')
def initialize(features):
 with connection() as c:
  c.execute('CREATE TABLE IF NOT EXISTS scenarios (id TEXT PRIMARY KEY, name TEXT NOT NULL, payload TEXT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)')
  if os.getenv('DATABASE_URL'):
   c.execute('CREATE EXTENSION IF NOT EXISTS postgis')
   c.execute('CREATE TABLE IF NOT EXISTS wards (id TEXT PRIMARY KEY, properties JSONB NOT NULL, geom geometry(Geometry,4326) NOT NULL)')
   for f in features:c.execute('INSERT INTO wards VALUES (%s,%s,ST_SetSRID(ST_GeomFromGeoJSON(%s),4326)) ON CONFLICT(id) DO UPDATE SET properties=EXCLUDED.properties, geom=EXCLUDED.geom',(f['properties']['id'],json.dumps(f['properties']),json.dumps(f['geometry'])))
   c.execute('CREATE INDEX IF NOT EXISTS wards_geom_idx ON wards USING GIST(geom)')
  c.commit()
def save(name,payload):
 ident=str(uuid.uuid4());ph='%s' if os.getenv('DATABASE_URL') else '?'
 with connection() as c:
  c.execute(f'INSERT INTO scenarios (id,name,payload) VALUES ({ph},{ph},{ph})',(ident,name,json.dumps(payload)));c.commit()
 return ident
def list_saved():
 with connection() as c:rows=c.execute('SELECT id,name,payload,created_at FROM scenarios ORDER BY created_at DESC').fetchall()
 return [{'id':r[0],'name':r[1],'payload':json.loads(r[2]),'created_at':str(r[3])} for r in rows]
def delete_saved(ident):
 ph='%s' if os.getenv('DATABASE_URL') else '?'
 with connection() as c:
  c.execute(f'DELETE FROM scenarios WHERE id={ph}',(ident,))
  c.commit()

