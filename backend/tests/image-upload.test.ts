import {test} from 'node:test';
import assert from 'node:assert/strict';
import {processImageFile} from '../../frontend/src/utils/imageUtils.js';

function browser(mode:'ok'|'canvas-error'|'abort'|'stalled',mime='image/jpeg'){
 const names=['FileReader','Image','document'] as const,previous=names.map(name=>Object.getOwnPropertyDescriptor(globalThis,name));
 const callbackErrors:unknown[]=[];
 const invoke=(fn:()=>void)=>queueMicrotask(()=>{try{fn();}catch(e){callbackErrors.push(e);}});
 class Reader{onload:any;onerror:any;onabort:any;readyState=0;result=`data:${mime};base64,AAA`;readAsDataURL(){this.readyState=1;if(mode==='stalled')return;invoke(()=>{this.readyState=2;if(mode==='abort')this.onabort?.();else this.onload?.({target:this});});}abort(){this.readyState=2;this.onabort?.();}}
 class Picture{onload:any;onerror:any;width=1200;height=600;naturalWidth=1200;naturalHeight=600;set src(value:string){if(value)invoke(()=>this.onload?.());}}
 Object.assign(globalThis,{FileReader:Reader,Image:Picture,document:{createElement:()=>({width:0,height:0,getContext:()=>({drawImage(){}}),toDataURL(){if(mode==='canvas-error')throw new Error('Canvas no disponible');return 'data:image/jpeg;base64,BBB';}})}});
 return {callbackErrors,restore(){names.forEach((name,index)=>{const descriptor=previous[index];if(descriptor)Object.defineProperty(globalThis,name,descriptor);else delete (globalThis as any)[name];});}};
}
const file={name:'foto-real.jpg',type:'image/jpeg'} as File;
test('R111: JPEG pequeño conserva bytes y resolución nativa, sin recomprimir evidencia',async()=>{const scope=browser('canvas-error');try{const image=await processImageFile({...file,size:50000} as File);assert.equal(image.dataUrl,'data:image/jpeg;base64,AAA');assert.equal(image.naturalWidth,1200);assert.equal(image.naturalHeight,600);assert.equal(image.nombre,file.name);}finally{scope.restore();}});
test('R111: PNG pequeño conserva el mismo archivo, sin conversión JPEG ni pérdida de transparencia',async()=>{const scope=browser('canvas-error','image/png');try{const image=await processImageFile({name:'transparente.png',type:'image/png',size:40000} as File);assert.equal(image.dataUrl,'data:image/png;base64,AAA');assert.equal(image.naturalWidth,1200);}finally{scope.restore();}});
async function outcome(promise:ReturnType<typeof processImageFile>){let timer:ReturnType<typeof setTimeout>;try{return await Promise.race([promise.then(value=>({status:'ok',value}),error=>({status:'error',error})),new Promise<{status:string}>(resolve=>{timer=setTimeout(()=>resolve({status:'pending'}),30);})]);}finally{clearTimeout(timer!);}}

test('R77: una excepción al comprimir o una lectura cancelada libera la carga, sin promesa pendiente',async()=>{
 for(const mode of ['canvas-error','abort'] as const){const scope=browser(mode);try{const result=await outcome(processImageFile(file));assert.equal(result.status,'error',mode+' no debe quedar procesando');assert.equal(scope.callbackErrors.length,0,'El callback convierte su excepción en rechazo');}finally{scope.restore();}}
});

test('R77: imagen válida mantiene nombre, proporción y orientación; un archivo ajeno se rechaza',async()=>{
 const scope=browser('ok');try{const image=await processImageFile(file);assert.equal(image.nombre,file.name);assert.equal(image.naturalWidth,900);assert.equal(image.naturalHeight,450);assert.equal(image.orientationMode,'auto');assert.ok(image.dataUrl.startsWith('data:image/jpeg;'));await assert.rejects(processImageFile({name:'indice-imagenes.json',type:'application/json'} as File),/imagen/i);}finally{scope.restore();}
});

test('R77: una lectura sin respuesta termina al alcanzar el tiempo máximo',async t=>{
 const scope=browser('stalled');t.mock.timers.enable({apis:['setTimeout']});try{const pending=processImageFile(file);const rejected=assert.rejects(pending,/tiempo|tardó/i);t.mock.timers.tick(20001);await rejected;}finally{t.mock.timers.reset();scope.restore();}
});
