// Synthetic UI fixture only. No API, credentials, DB or host volumes; container is disposable.
import {build} from 'vite';
import react from '@vitejs/plugin-react';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
const root='/tmp/hpi-loading-fixture';
await build({configFile:false,plugins:[react()],logLevel:'silent',build:{outDir:root,emptyOutDir:true,sourcemap:false,rollupOptions:{input:'testing/loading.html'}}});
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css'};
createServer(async(req,res)=>{try{
 const pathname=new URL(req.url,'http://fixture').pathname,file=resolve(root,'.'+(pathname==='/'?'/testing/loading.html':decodeURIComponent(pathname))),type=types[extname(file)];
 if(!file.startsWith(root+'/')||!type||!(await stat(file)).isFile()){res.writeHead(404).end();return;}
 const bytes=await readFile(file);res.writeHead(200,{'content-type':type,'cache-control':'no-store','x-content-type-options':'nosniff'});res.end(bytes);
}catch{res.writeHead(404).end();}}).listen(8080,'0.0.0.0',()=>console.log('Fixture sintética lista; sin datos HPI.'));
