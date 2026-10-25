// Sólo revisión UI del build local contra QA desechable 5184; no usar con trabajo.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://127.0.0.1').pathname;
 if(pathname==='/__frame'){res.setHeader('Content-Type','text/html;charset=utf-8');return res.end('<!doctype html><html lang="es"><title>QA Entradas · 391 px</title><style>body{margin:0;background:#dbe6e9;font:14px Segoe UI;display:flex;gap:24px}iframe{width:391px;height:850px;border:0;flex:0 0 391px;background:white}aside{padding:24px;max-width:340px;color:#234d59}</style><iframe title="Entradas HPI a 391 px" src="/"></iframe><aside><h1>Revisión de Entradas a 391 px</h1><p>Build real con API de QA y usuarios de pruebas. No es teléfono físico. Los controles de sesión y permisos de la API siguen activos.</p></aside></html>');}
 if(pathname.startsWith('/api/')){
  const upstream=http.request({hostname:'127.0.0.1',port:5184,path:req.url,method:req.method,headers:{...req.headers,host:req.headers.host}},reply=>{res.writeHead(reply.statusCode,reply.headers);reply.pipe(res)});
  upstream.on('error',()=>{res.writeHead(502);res.end('QA no disponible')});req.pipe(upstream);return;
 }
 let file;if(/^\/assets\/[a-zA-Z0-9_-]+\.(js|css)$/.test(pathname))file=path.join(root,'dist',pathname);else if(pathname==='/hpi-logo.png')file=path.join(root,'public','hpi-logo.png');else if(pathname==='/')file=path.join(root,'dist','index.html');else{res.writeHead(404);return res.end()}
 try{const bytes=fs.readFileSync(file);res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.png')?'image/png':'text/html;charset=utf-8');res.end(bytes)}catch{res.writeHead(404);res.end()}
}).listen(5189,'127.0.0.1',()=>console.log('QA móvil: http://127.0.0.1:5189/__frame · API exclusivamente 5184'));
