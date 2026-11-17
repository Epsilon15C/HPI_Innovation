import {defineConfig} from 'vite';import react from '@vitejs/plugin-react';import {readFileSync,existsSync} from 'node:fs';import {resolve} from 'node:path';
const key='057d2192-6ed1-4676-a744-444fc84a546f',delivery='11111111-1111-4111-8111-111111111111';
export default defineConfig({plugins:[react(),{name:'delivery-qa-fixtures',configureServer(server){
 const pack=JSON.parse(readFileSync(resolve('../.local/validation/r178/'+key+'.json'),'utf8')),report=pack.report;let code='';const sessions=new Set<string>();
 const row={id:key,documentCode:report.documentCode,revision:report.savedRevision,savedAt:'2026-10-28T12:00:00-05:00',sha256:'fixture',editingStatus:'finalizado',ev:report.ev,ot:report.ot,cliente:report.cliente,nombreOt:report.nombreOt,descripcion:report.descripcion};
 server.middlewares.use(async(req,res,next)=>{
  const url=(req.url||'').split('?')[0];
  if(url.startsWith('/cliente/')&&!url.startsWith('/cliente/brand/')){req.url='/cliente.html';return next();}
  const asset=url.match(/^(?:\/original-assets\/|\/api\/local\/client-assets\/|\/cliente\/brand\/)([a-z0-9.-]+)$/);
  if(asset){const file=resolve('..',url.includes('/brand/')?'brand':'.local/data/original-preview',asset[1]);if(existsSync(file)){res.setHeader('Content-Type',asset[1].endsWith('.png')?'image/png':'image/jpeg');res.end(readFileSync(file));return;}}
  if(!url.startsWith('/api/'))return next();let body:any={};if(req.method==='POST'){let raw='';for await(const chunk of req)raw+=chunk;try{body=JSON.parse(raw);}catch{res.statusCode=400;res.end('{}');return;}}
  res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');const send=(value:any,status=200)=>{res.statusCode=status;res.end(JSON.stringify(value));};
  if(url==='/api/local/saved-evaluations')return send([row,{...row,id:'22222222-2222-4222-8222-222222222222',editingStatus:'borrador',nombreOt:'Etiqueta larga para comprobar el ajuste de acciones'}]);
  if(url==='/api/local/saved-evaluations/'+key)return send({content:report,...row});
  if(url==='/api/local/report-template/ot2321')return send({schemaVersion:1,template:'hpi-original',sourceSha256:'fixture',content:report,assetsBase:'/api/local/client-assets/'});
  if(url==='/api/local/customers')return send([]);
  if(url.endsWith('/deliveries')&&req.method!=='POST')return send([]);
  if(url.endsWith('/files')&&req.method==='POST')return send({id:'33333333-3333-4333-8333-333333333333'});
  if(url.endsWith('/deliveries')&&req.method==='POST'){code=body.token;return send({id:delivery,revision:report.savedRevision,clientBaseUrl:'http://127.0.0.1:5188/cliente/',expiresAt:'2026-11-29T12:00:00Z'},201);}
  if(url==='/api/client/session'&&req.method==='POST'){if(!code||body.token!==code)return send({error:'La clave no es válida o el acceso ha vencido.'},404);const session=crypto.randomUUID();sessions.add(session);res.setHeader('Set-Cookie','hpi_qa='+session+'; HttpOnly; SameSite=Strict; Path=/api/client/');return send({deliveryId:delivery,available:true});}
  if(url==='/api/client/'+delivery+'/report'){const session=(req.headers.cookie||'').match(/hpi_qa=([^;]+)/)?.[1];if(!session||!sessions.has(session))return send({error:'Ingresa la clave para abrir el informe.'},401);return send({...pack,preview:false,assetBase:'/original-assets/',pdfUrl:null});}
  return send({error:'Ruta no disponible en QA aislada'},404);
 });
 }}],server:{host:'127.0.0.1',port:5188,strictPort:true},build:{outDir:'../.local/exportaciones/2026-10-29/entrega-privada/dist',rollupOptions:{input:['delivery-qa.html','cliente.html']}}});
