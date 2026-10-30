"""R188 bounded child. Invoke only through the coordinator resource guard."""
import argparse, hashlib, http.server, json, os, pathlib, subprocess, time
ROOT=pathlib.Path(__file__).resolve().parents[1]
OUT=ROOT/'.local/exportaciones/2026-10-29/lectura-estable-ui'
p=argparse.ArgumentParser();p.add_argument('mode',choices=['build','serve','typecheck']);p.add_argument('--stage',choices=['red','green'],default='red');p.add_argument('--attempt',choices=['01','02'],default='01');a=p.parse_args()
NODE=pathlib.Path(r'E:\nodejs\node.exe')
env=dict(os.environ, NODE_OPTIONS='--max-old-space-size=192', UV_THREADPOOL_SIZE='1', GOMAXPROCS='1')
bundle=OUT/(a.stage+'-bundle')
if a.mode=='build':
 result=subprocess.run([str(NODE),'--max-old-space-size=192','harness/reading-motion-bundle.mjs',a.stage],cwd=ROOT,env=env)
 raise SystemExit(result.returncode)
if a.mode=='typecheck':
 result=subprocess.run([str(NODE),'--max-old-space-size=192','node_modules/typescript/bin/tsc','--noEmit','--incremental','false'],cwd=ROOT/'frontend',env=env)
 raise SystemExit(result.returncode)
stop=OUT/(a.stage+'-'+a.attempt+'-server.stop')
if stop.exists():raise SystemExit('Stop marker already exists; preserve evidence and choose a new reviewed stage')
class Handler(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(bundle),**kwargs)
 def do_GET(self):
  path=self.path.split('?')[0]
  if path=='/':self.send_response(302);self.send_header('Location','/reading-qa.html');self.end_headers();return
  if path=='/cliente/brand/hpi-logo.png':
   self.send_response(200);self.send_header('Content-Type','image/png');self.send_header('Cache-Control','no-store');self.end_headers();self.wfile.write((ROOT/'brand/hpi-logo.png').read_bytes());return
  if path.startswith('/qa-reading-assets/'):
   data=b'<svg xmlns="http://www.w3.org/2000/svg" width="595" height="842"><rect width="595" height="842" fill="white"/><text x="25" y="28" font-size="12">QA synthetic template</text></svg>'
   self.send_response(200);self.send_header('Content-Type','image/svg+xml');self.end_headers();self.wfile.write(data);return
  if not (path=='/reading-qa.html' or path.startswith('/assets/')) or '..' in path:
   self.send_error(405,'QA route unavailable');return
  super().do_GET()
 def end_headers(self):self.send_header('Cache-Control','no-store');super().end_headers()
 def do_POST(self):self.send_error(405,'No API in QA')
server=http.server.HTTPServer(('127.0.0.1',5188),Handler);server.timeout=.2
identity={'stage':a.stage,'pid':os.getpid(),'bind':'127.0.0.1:5188','root':str(bundle),'fixture':'synthetic','api':False,'webgl':False,'started':time.time()}
identity_path=OUT/(a.stage+'-'+a.attempt+'-server.json')
if identity_path.exists():raise SystemExit('Server identity already recorded; no overwrite')
identity_path.write_text(json.dumps(identity,indent=2),encoding='utf-8')
print('R188 '+a.stage+' local server ready on 127.0.0.1:5188',flush=True)
try:
 deadline=time.monotonic()+150
 while not stop.exists() and time.monotonic()<deadline:server.handle_request()
finally:
 server.server_close();identity.update(stopped=time.time(),reason='owned-stop-marker' if stop.exists() else 'bounded-deadline');identity_path.write_text(json.dumps(identity,indent=2),encoding='utf-8');print('R188 owned server closed',flush=True)