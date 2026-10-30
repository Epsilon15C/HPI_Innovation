import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import {ClientReport} from '../src/client/ClientPortal';
import type {Evaluation} from '../src/types/hpi';

// Hand-authored synthetic fixture. No report corpus, key, account or real API.
const image='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="180" height="120"><rect width="180" height="120" fill="#eaf4f5"/><text x="15" y="60" fill="#145b68">QA sintético</text></svg>');
const report:Evaluation={id:'qa-reading',ev:'QA',ot:'QA-LECTURA',documentCode:'QA-LECTURA',cliente:'Cliente sintético',fecha:'2026-10-29',
 atencion:'',referencia:'',guia:'',descripcion:'Informe sintético para navegación',modelo:'',marca:'',aplicacion:'',serie:'',parte:'',horas:'',
 tipoCilindro:'Cilindro hidráulico simple',numeroEtapas:1,maquinaDescripcion:'',maquinaModelo:'',maquinaMarca:'',maquinaSerie:'',horometro:'',
 estado:'Borrador',revision:1,recepcionFoto:null,repuestos:[],trabajos:[],conclusiones:[],docx:'',pdf:'',
 componentesEvaluados:[{id:'qa-camisa',tipo:'Camisa',categoria:'Principales',fotos:[{id:'qa-photo-1',nombre:'Imagen sintética',dataUrl:image,naturalWidth:180,naturalHeight:120}],comentario:'Contenido sintético de la segunda hoja.',recomendacion:'Texto de QA; no es una recomendación técnica.'}],
};
const expected='/api/client-portal/qa-reading/deliveries/qa-report/report';
window.fetch=async(input)=>{const url=typeof input==='string'?input:input instanceof URL?input.href:input.url;
 if(url!==expected)throw Error('QA blocked an unexpected request');
 return new Response(JSON.stringify({preview:true,assetBase:'/qa-reading-assets/',report,delivery:{revision:1,clientName:'Cliente sintético'},pdfUrl:null}),{status:200,headers:{'Content-Type':'application/json'}});
};
type Check={name:string;passed:boolean;detail:string};
const frame=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
const tabs=()=>Array.from(document.querySelectorAll<HTMLButtonElement>('.client-tabs button'));
const tab=(prefix:string)=>{const button=tabs().find(b=>b.textContent?.startsWith(prefix));if(!button)throw Error('Missing tab '+prefix);return button;};
const ensure=(condition:unknown,detail:string)=>{if(!condition)throw Error(detail);};

async function runChecks(){
 const checks:Check[]=[];
 async function check(name:string,run:()=>void|Promise<void>){try{await run();checks.push({name,passed:true,detail:'OK'});}catch(error){checks.push({name,passed:false,detail:(error as Error).message});}}
 await check('four usable report views',()=>{ensure(tabs().length===4,'Expected four report views');ensure(tabs().every(b=>b.getBoundingClientRect().width>0),'A view is not visible');});
 for(const name of ['Resumen','Fotos','Informe','Inspección'])await check('selected underline: '+name,async()=>{
  tab(name).click();await frame();const selected=tabs().filter(b=>b.getAttribute('aria-pressed')==='true');ensure(selected.length===1&&selected[0]===tab(name),'Selection is not exclusive');
  const style=getComputedStyle(selected[0]);ensure(parseFloat(style.borderBottomWidth)>0&&style.borderBottomColor!=='transparent'&&style.borderBottomColor!=='rgba(0, 0, 0, 0)','Selected button has no immediate underline of its own');
 });
 tab('Informe').click();await frame();
 const flights:{kind:string;duration:unknown}[]=[],animate=Element.prototype.animate;
 Element.prototype.animate=function(keyframes,options){if(this.matches('.client-paper'))flights.push({kind:'paper',duration:typeof options==='number'?options:options?.duration});return animate.call(this,keyframes,options);};
 try{
  await check('next page retains full-opacity stationary paper',async()=>{
   const paper=document.querySelector<HTMLElement>('.client-paper');ensure(paper,'Paper missing');paper!.scrollIntoView({block:'center',behavior:'instant'});await frame();
   const before=paper!.querySelector('svg')?.getAttribute('data-page-id'),next=document.querySelector<HTMLButtonElement>('.report-pagination [aria-label="Página siguiente"]');ensure(next&&!next.disabled,'Fixture must have a second page');
   flights.length=0;next!.click();await frame();
   ensure(paper!.querySelector('svg')?.getAttribute('data-page-id')!==before,'Next did not change the page');
   ensure(flights.length===0,'Paper started a navigation animation');const style=getComputedStyle(paper!);ensure(style.opacity==='1'&&style.transform==='none','Paper is dimmed or displaced');
  });
  await check('page selector updates content without moving paper',async()=>{
   const select=document.querySelector<HTMLSelectElement>('.report-pagination select');ensure(select&&select.options.length>1,'Page selector missing');
   flights.length=0;select!.value=select!.options[0].value;select!.dispatchEvent(new Event('change',{bubbles:true}));await frame();
   ensure(document.querySelector('.client-paper svg')?.getAttribute('data-page-id')===select!.value,'Selector and paper disagree');ensure(flights.length===0,'Selector restarted paper animation');
   ensure(document.querySelector<HTMLButtonElement>('[aria-label="Página anterior"]')?.disabled,'First page must disable previous');
  });
 }finally{Element.prototype.animate=animate;}
 await check('navigation button retains programmatic focus',()=>{const selected=tab('Informe');selected.focus();ensure(document.activeElement===selected&&!selected.disabled,'Focus lost or navigation disabled');});
 const width=document.documentElement.clientWidth;
 await check('no horizontal page overflow',()=>ensure(document.documentElement.scrollWidth<=width+1,'Page overflows horizontally'));
 return {scope:'synthetic DOM and programmatic activation; not native keyboard/touch, WebGL, PDF download or persistence',viewport:{width,height:innerHeight},reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches,checks,passed:checks.every(c=>c.passed)};
}
function QA(){const [result,setResult]=useState<object|null>(null),[busy,setBusy]=useState(false);return <><aside style={{padding:'8px 14px',background:'#fff2cc',fontSize:12}}><strong>QA DOM · datos sintéticos · 3D excluido · sin API/BD</strong><button disabled={busy} onClick={async()=>{setBusy(true);try{setResult(await runChecks());}catch(error){setResult({fatal:(error as Error).message});}finally{setBusy(false);}}}>Ejecutar prueba focal</button><details><summary>Resultado de la prueba</summary><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{result?JSON.stringify(result,null,2):'Pendiente; no se ejecuta automáticamente.'}</pre></details></aside><ClientReport portalId="qa-reading" deliveryId="qa-report"/></>;}
createRoot(document.getElementById('root')!).render(<QA/>);