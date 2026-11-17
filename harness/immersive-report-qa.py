"""Owned, guarded UI build/loopback preview. Never run concurrent heavy work."""
import argparse,http.server,json,os,pathlib,subprocess,time,urllib.parse
ROOT=pathlib.Path(__file__).resolve().parents[1];OUT=ROOT/'.local/exportaciones/2026-11-02/informe-inmersivo';p=argparse.ArgumentParser();p.add_argument('mode',choices=['build','serve','test']);p.add_argument('--stage',choices=['before','after','red','green','after-v2','after-v3','regression','integrated'],required=True);a=p.parse_args();bundle=OUT/(a.stage+'-bundle')
if a.mode in ['build','test']:
 flags=['--max-old-space-size=192','--max-semi-space-size=4'];env=dict(os.environ,NODE_OPTIONS=' '.join(flags),UV_THREADPOOL_SIZE='1',GOMAXPROCS='1',GOMEMLIMIT='96MiB');r=subprocess.run([r'E:\nodejs\node.exe',*flags,'harness/immersive-report-bundle.mjs' if a.mode=='build' else 'harness/test-immersive-report.mjs',a.stage],cwd=ROOT,env=env,timeout=160);raise SystemExit(r.returncode)
stop=OUT/(a.stage+'-server.stop');identity=OUT/(a.stage+'-server.json')
if stop.exists() or identity.exists():raise SystemExit('Preview evidence already exists')
class Handler(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(bundle),**kwargs)
 def do_GET(self):
  path=urllib.parse.unquote(self.path.split('?')[0])
  if path=='/favicon.ico':self.send_response(204);self.end_headers();return
  if path=='/cliente/brand/hpi-logo.png':self.send_response(200);self.send_header('Content-Type','image/png');self.end_headers();self.wfile.write((ROOT/'brand/hpi-logo.png').read_bytes());return
  if path.startswith('/qa-assets/'):
   self.send_response(200);self.send_header('Content-Type','image/svg+xml');self.end_headers();self.wfile.write(b'<svg xmlns="http://www.w3.org/2000/svg" width="595" height="842"><rect width="595" height="842" fill="white"/><text x="20" y="28">QA synthetic template</text></svg>');return
  if not(path=='/scene-qa.html' or path.startswith('/assets/')) or '..' in path:self.send_error(405,'QA route only');return
  super().do_GET()
 def do_POST(self):self.send_error(405,'No API')
 def end_headers(self):self.send_header('Cache-Control','no-store');super().end_headers()
server=http.server.HTTPServer(('127.0.0.1',5188),Handler);server.timeout=.2;record=dict(pid=os.getpid(),bind='127.0.0.1:5188',bundle=str(bundle),started=time.time());identity.write_text(json.dumps(record),encoding='utf-8');print('Owned QA ready',flush=True)
try:
 deadline=time.monotonic()+150
 while not stop.exists() and time.monotonic()<deadline:server.handle_request()
finally:server.server_close();record.update(stopped=time.time(),reason='marker' if stop.exists() else 'deadline');identity.write_text(json.dumps(record),encoding='utf-8');print('Owned QA closed',flush=True)