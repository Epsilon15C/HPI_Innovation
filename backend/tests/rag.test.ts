import {test} from 'node:test';
import assert from 'node:assert/strict';
import {splitText,catalogSources} from '../src/local/rag-data.js';
import {validateVector} from '../src/local/rag-embeddings.js';
import {applyRagResult,undoRagResult} from '../../frontend/src/utils/ragSuggestions.js';
import {buildTextLibrary} from '../src/local/text-library.js';
test('R59: no mezcla encabezado de la siguiente pieza con recomendación',()=>{
 const entries=buildTextLibrary([{id:'c',source_id:'s',page:3,payload:{heading:'RECOMENDACIONES',text:'RECOMENDACIONES\nSe requiere fabricación de vástago nuevo en barra cromada\nTAPA N° PARTE:\nSin referencia\nCOMENTARIOS\nNo presenta fisuras.'}}]);
 assert.equal(entries.find(e=>e.kind==='recomendacion')?.text,'Se requiere fabricación de vástago nuevo en barra cromada');assert.ok(!entries.some(e=>e.text.includes('Sin referencia')));
});
test('R59: segmentos literales conservan offsets, negación y condiciones',()=>{
 const text=('No presenta corrosión. Reparar sólo si la medición supera el límite.\n').repeat(55);const parts=splitText(text);assert.ok(parts.length>2);for(const part of parts){assert.equal(text.slice(part.start,part.end),part.text);assert.ok(part.text.length<=1000);}assert.equal(parts.map(p=>p.text).join(' ').replace(/\s/g,''),text.replace(/\s/g,''));
});
test('R59: no interpreta instrucciones; catálogos faltantes e IDs inválidos en cuarentena',()=>{
 assert.ok(catalogSources({}).every(s=>!s.valid&&!s.chunks.length));
 assert.ok(catalogSources({'01_catalogo_recomendaciones_hpi.json':{sha256:'x',data:null}}).every(s=>!s.valid));
 assert.ok(catalogSources({'01_catalogo_recomendaciones_hpi.json':{sha256:'x',data:{recomendaciones:[null]}}}).every(s=>!s.valid));
 const data={'01_catalogo_recomendaciones_hpi.json':{sha256:'a',data:{totalRegistros:1,recomendaciones:[{id:'REC1',recomendacion:'Medir',criterio:'Si aplica',objeto:'Vástago'}]}},'02_catalogo_hallazgos_y_zonas.json':{sha256:'b',data:{totalHallazgos:1,totalZonas:1,hallazgos:[{id:'DS1',hallazgo:'Rayadura',redaccionBase:'Verificar {medicion}',componente:'Vástago'}],zonasPorComponente:[{idZona:'Z1',zona:'Interior',componente:'Vástago',requiereMedicion:true}]}},'03_matriz_reglas_causa_efecto.json':{sha256:'c',data:{totalReglas:1,reglas:[{idRegla:'MR1',idHallazgo:'NO_EXISTE',idRecomendacion:'REC1',condicion:'Si aplica',contexto:'Medición',prioridad:'Principal'}]}}};
 assert.equal(catalogSources(data)[2].valid,false);assert.equal(catalogSources(data)[2].chunks.length,0);data['03_matriz_reglas_causa_efecto.json'].data.reglas[0].idHallazgo='DS1';assert.ok(catalogSources(data).every(source=>source.valid));assert.ok(catalogSources(data)[2].chunks[0].text.includes('Si aplica'));
});
test('R60: rechaza dimensión, NaN, infinito, norma y vector cero',()=>{
 const vector=Array(384).fill(0);vector[0]=1;validateVector(vector,384);for(const bad of [[1],Array(384).fill(0),[NaN,...vector.slice(1)],[Infinity,...vector.slice(1)],[2,...vector.slice(1)]])assert.throws(()=>validateVector(bad,384));
});
test('R62: aplicar conserva escritura reciente y procedencia; deshacer no pisa edición posterior',()=>{
 const component:any={id:'c',comentario:'Manual reciente',recomendacion:'',appliedAiSuggestions:[]};const result:any={id:'r',kind:'comentario',text:'No presenta corrosión.',modelKey:'modelo',citation:'rag:source:version:chunk',sourceVersion:'version',sourceTitle:'Informe',sourceId:'source',reference:{pages:[3]},score:.9};
 const applied={...component,...applyRagResult(component,result)};assert.equal(applied.comentario,'Manual reciente\n\nNo presenta corrosión.');assert.deepEqual(applyRagResult(applied,result),{});assert.equal(applied.appliedAiSuggestions[0].citation.reference.pages[0],3);assert.equal(undoRagResult(applied,'r').comentario,'Manual reciente');assert.deepEqual(undoRagResult({...applied,comentario:'Edición posterior'},'r'),{});assert.deepEqual(applyRagResult(component,{...result,text:'Dato {pendiente}'}),{});
});
