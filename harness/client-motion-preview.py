"""Read-only loopback QA API for exported client projections; never a production server.
Run only behind the isolated preview compose (no database, tokens or worker auth).
"""
import argparse
import json
import re
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path

ASSETS={'header.png','footer.png','cover.png','dimensions.png','diagram-camisa.png','diagram-vastago.png','diagram-tapa.png','diagram-piston.png','diagram-intermedio.jpeg'}
def serve(fixtures,assets):
    examples=json.loads((fixtures/'examples.json').read_text(encoding='utf-8'))
    allowed={item['id'] for item in examples}
    assert all(re.fullmatch('[a-f0-9-]{36}',item) for item in allowed)
    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            path=self.path.split('?',1)[0]
            match=re.fullmatch(r'/api/client/([a-f0-9-]{36})/(report|pdf|assets/([a-z-]+\.(?:png|jpeg)))',path)
            if not match or match[1] not in allowed:
                self.send_error(404);return
            if match[2]=='report':
                filename=fixtures/(match[1]+'.json');mime='application/json'
            elif match[2]=='pdf':filename=fixtures/(match[1]+'.pdf');mime='application/pdf'
            elif match[3] in ASSETS:filename=assets/match[3];mime='image/jpeg' if filename.suffix=='.jpeg' else 'image/png'
            else:self.send_error(404);return
            if not filename.is_file():self.send_error(404);return
            data=filename.read_bytes();self.send_response(200)
            self.send_header('Content-Type',mime);self.send_header('Cache-Control','no-store')
            self.send_header('X-Content-Type-Options','nosniff')
            if mime=='application/pdf':self.send_header('Content-Disposition','attachment; filename="informe-local.pdf"')
            self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
        def log_message(self,*args):pass
    ThreadingHTTPServer(('0.0.0.0',3000),Handler).serve_forever()
if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('fixtures',type=Path);parser.add_argument('assets',type=Path)
    args=parser.parse_args();serve(args.fixtures,args.assets)
