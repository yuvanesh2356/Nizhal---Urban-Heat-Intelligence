"""Run the built full stack over real HTTP in a subprocess, then stop it."""
import subprocess,sys,time,json,urllib.request,pathlib,socket
ROOT=pathlib.Path(__file__).resolve().parents[1]
with socket.socket() as sock:
 sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
proc=subprocess.Popen([sys.executable,'-m','uvicorn','app.main:app','--app-dir',str(ROOT/'backend'),'--host','127.0.0.1','--port',str(port)],stdout=subprocess.DEVNULL)
base=f'http://127.0.0.1:{port}'
try:
 for attempt in range(60):
  try:
   urllib.request.urlopen(base+'/api/health',timeout=1);break
  except OSError:time.sleep(.2)
 else:raise RuntimeError('Server failed to start')
 for path in ['/api/health','/api/wards?mode=observed','/','/api/report.csv?mode=observed']:
  with urllib.request.urlopen(base+path) as r:
   b=r.read();assert r.status==200;print(path,r.status,len(b),r.headers.get_content_type())
   if path.startswith('/api/wards'):print('Observed summary:',json.loads(b)['summary'])
 payload={'mode':'observed','budget_lakh':100,'kinds':['trees','roofs','parks','corridors'],'equity':True}
 req=urllib.request.Request(base+'/api/optimize',data=json.dumps(payload).encode(),headers={'Content-Type':'application/json'})
 r=json.load(urllib.request.urlopen(req));assert r['result']['cost_lakh']<=100
 print('OPTIMIZER',r['status'],'cost',r['result']['cost_lakh'],'wards',len(r['allocations']),'cooling',r['result']['city_population_weighted_cooling_c'])
 req=urllib.request.Request(base+'/api/report.pdf',data=json.dumps({'mode':'observed','allocations':r['allocations']}).encode(),headers={'Content-Type':'application/json'})
 pdf=urllib.request.urlopen(req).read();assert pdf.startswith(b'%PDF');print('PDF bytes:',len(pdf))
 print('LIVE HTTP SMOKE TEST PASSED')
finally:
 proc.terminate();proc.wait(timeout=10)
