import {buildTextLibrary} from '../src/local/text-library.js';
import {test} from 'node:test';import assert from 'node:assert/strict';
import {scopedTextLibrary} from '../src/local/corpus-piece-scope.js';import {snapshotHash} from '../src/local/domain.js';
const config={schemaVersion:1 as const,families:[{id:'vastago',role:'structural' as const,aliases:['vástago']},{id:'tapa',role:'structural' as const,aliases:['tapa']},{id:'piston',role:'structural' as const,aliases:['pistón']}]},profile={policy:'piece-scope-v3' as const,version:'1',sha256:snapshotHash(config),config},sha='a'.repeat(64);
const page=(text:string,n=1,source='s')=>({source_id:source,page:n,text});
const chunk=(p:ReturnType<typeof page>,start=0,end=[...p.text].length)=>({id:p.source_id+':'+p.page+':'+start,source_id:p.source_id,page:p.page,payload:{heading:'RECOMENDACIONES',text:[...p.text].slice(start,end).join(''),sourceSha256:sha,startOffset:start,endOffset:end}});
test('R162: misma recomendación en piezas distintas conserva asociación y rangos literales',()=>{
 const p=page('VÁSTAGO N° PARTE: ABC\nRECOMENDACIONES:\n• Pulido general.\nTAPA PRINCIPAL:\nRECOMENDACIONES:\n• Pulido general.\n'),items=scopedTextLibrary([chunk(p)],[p],sha,profile);assert.equal(items.length,2);assert.deepEqual(items.map(i=>i.component),['VÁSTAGO','TAPA PRINCIPAL']);assert.notEqual(items[0].id,items[1].id);for(const item of items){const proof=item.sources[0].componentScope;assert.equal(proof.status,'explicit');assert.equal([...p.text].slice(proof.startOffset,proof.endOffset).join(''),item.text);assert.ok([...p.text].slice(proof.header.startOffset,proof.header.endOffset).join('').includes(proof.header.text));}
});
test('R162: continúa sólo páginas consecutivas, no mezcla documentos ni secciones globales',()=>{
 const p3=page('VÁSTAGO:\nN° PARTE:\nPHONE: +51 000\n',3),p4=page('COMENTARIOS:\n• Daño literal.\nRECOMENDACIONES:\n• Pulido general.\n',4),items=scopedTextLibrary([chunk(p4)],[p3,p4],sha,profile);assert.ok(items.every(i=>i.component==='VÁSTAGO'));assert.ok(items.every(i=>i.sources[0].componentScope.header.page===3));
 assert.ok(scopedTextLibrary([chunk({...p4,page:5})],[p3,{...p4,page:5}],sha,profile).every(i=>!i.component));assert.ok(scopedTextLibrary([chunk(p4)],[{...p3,source_id:'other'},p4],sha,profile).every(i=>!i.component));
 for(const stop of ['ZONA DESCONOCIDA:','Tapa principal:','Zona desconocida:','8. MAQUINADOS Y RECUPERACIONES','9. CONCLUSIONES','CONTROL DIMENSIONAL:']){const p=page('VÁSTAGO:\n'+stop+'\nRECOMENDACIONES:\n• Pulido general.\n');assert.ok(scopedTextLibrary([chunk(p)],[p],sha,profile).every(i=>!i.component),stop);}
 const global=page('VÁSTAGO:\nMAQUINADOS Y RECUPERACIONES\n• Pulido general.\nCONCLUSIONES\n• Revisión necesaria.');assert.ok(scopedTextLibrary([chunk(global)],[global],sha,profile).every(i=>!i.component));
});
test('R162: discrepancias de offsets/página/hash se quedan sin pieza; Unicode y etapa explícita conservados',()=>{
 const p=page('😀\nTAPA DE SEGUNDA ETAPA:\nRECOMENDACIONES:\n• No reparar sin medir 0 mm.\n'),c=chunk(p,2),item=scopedTextLibrary([c],[p],sha,profile)[0];assert.equal(item.component,'TAPA DE SEGUNDA ETAPA');assert.equal(item.text,'No reparar sin medir 0 mm.');assert.equal([...p.text].slice(item.sources[0].componentScope.startOffset,item.sources[0].componentScope.endOffset).join(''),item.text);
 for(const bad of [{...c,payload:{...c.payload,sourceSha256:'wrong'}},{...c,payload:{...c.payload,startOffset:1}},{...c,payload:{...c.payload,endOffset:999}}])assert.ok(scopedTextLibrary([bad],[p],sha,profile).every(i=>!i.component));assert.ok(scopedTextLibrary([c],[],sha,profile).every(i=>!i.component));
 const ambiguous={...config,families:[...config.families,{id:'segunda',role:'structural' as const,aliases:['tapa de segunda etapa']}]};assert.ok(scopedTextLibrary([c],[p],sha,{...profile,config:ambiguous,sha256:snapshotHash(ambiguous)}).every(i=>!i.component));
});

test('R162: refactor conserva retornos de carro interiores de la biblioteca anterior',()=>{const text='RECOMENDACIONES\nNo reparar\rsi falta medir.';const result=buildTextLibrary([{id:'cr',source_id:'s',page:1,payload:{heading:'RECOMENDACIONES',text}}]);assert.equal(result[0].text,'No reparar\rsi falta medir.');});
