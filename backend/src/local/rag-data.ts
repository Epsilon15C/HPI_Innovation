import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import type {PoolClient} from 'pg';
import {snapshotHash} from './domain.js';
import {normalizeCatalog} from './catalog.js';
import {scopedTextLibrary} from './corpus-piece-scope.js';
import {activePieceScope} from './rag-piece-scope-config.js';
import {assessTextSafety,textGuardPolicy} from './text-safety.js';

export type RagKind='comentario'|'recomendacion'|'conclusion'|'trabajo'|'hallazgo'|'referencia';
export type ChunkInput={key:string;kind:RagKind;text:string;component?:string;reportId?:string;reference:Record<string,unknown>};
export type SourceInput={originKey:string;title:string;kind:'corpus'|'catalogo'|'learning'|'manual'|'excluido';sha256:string;valid:boolean;issue?:string;enabled?:boolean;chunks:ChunkInput[]};
export const textHash=(text:string)=>createHash('sha256').update(text).digest('hex');
export function splitText(text:string,max=1000){
 const result:{text:string;start:number;end:number}[]=[];let start=0;
 while(start<text.length){let end=Math.min(start+max,text.length);if(end<text.length){const boundary=Math.max(text.lastIndexOf('\n',end),text.lastIndexOf('. ',end),text.lastIndexOf(' ',end));if(boundary>start+max/2)end=boundary+1;}
  let a=start,b=end;while(a<b&&/\s/.test(text[a]))a++;while(b>a&&/\s/.test(text[b-1]))b--;if(b>a)result.push({text:text.slice(a,b),start:a,end:b});if(end===text.length)break;start=end;
 }return result;
}
export async function storeSource(c:PoolClient,input:SourceInput){
 if(assessTextSafety(input.title).status==='review'||input.chunks.some(chunk=>assessTextSafety(chunk.text,chunk.component||'').status==='review'))input={...input,valid:false,enabled:false,issue:textGuardPolicy+': posibles instrucciones dentro de los datos; revisar la fuente original.'};
 const manifest={pipelineVersion:1,title:input.title,kind:input.kind,valid:input.valid,issue:input.issue||'',originalSha256:input.sha256,chunks:input.chunks},hash=snapshotHash(manifest),old=(await c.query('SELECT id,content_sha256 FROM local_hpi.rag_sources WHERE origin_key=$1 FOR UPDATE',[input.originKey])).rows[0];
 if(old?.content_sha256===hash)return {id:old.id,changed:false,chunks:input.chunks.length};
 const source=(await c.query(`INSERT INTO local_hpi.rag_sources(origin_key,title,kind,original_sha256,content_sha256,validation_status,issue,enabled) VALUES($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT(origin_key) DO UPDATE SET title=EXCLUDED.title,original_sha256=EXCLUDED.original_sha256,content_sha256=EXCLUDED.content_sha256,validation_status=EXCLUDED.validation_status,issue=EXCLUDED.issue,enabled=false,review_note='',revision=rag_sources.revision+1,updated_at=now() RETURNING id`,[input.originKey,input.title,input.kind,input.sha256,hash,input.valid?'valid':'quarantine',input.issue||'',!old&&input.valid&&!!input.enabled])).rows[0];
 await c.query('INSERT INTO local_hpi.rag_source_versions(source_id,content_sha256,manifest) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',[source.id,hash,manifest]);
 for(const chunk of input.chunks){for(const [index,part] of splitText(chunk.text).entries()){
  const embeddingText=[input.title.slice(0,200),chunk.component||'',chunk.kind,part.text].filter(Boolean).join('\n');
  await c.query('INSERT INTO local_hpi.rag_chunks(source_id,source_version,chunk_key,kind,component,component_key,report_id,text,embedding_text,embedding_sha256,reference) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT DO NOTHING',[source.id,hash,chunk.key+':'+index,chunk.kind,chunk.component||'',normalizeCatalog(chunk.component||''),chunk.reportId||null,part.text,embeddingText,textHash(embeddingText),{...chunk.reference,fragmentStart:part.start,fragmentEnd:part.end}]);
 }}return {id:source.id,changed:true,chunks:input.chunks.length};
}
export function catalogSources(files:Record<string,{sha256:string;data:any}>):SourceInput[]{
 const names=['01_catalogo_recomendaciones_hpi.json','02_catalogo_hallazgos_y_zonas.json','03_matriz_reglas_causa_efecto.json'],r=files[names[0]],h=files[names[1]],m=files[names[2]];
 const recs=Array.isArray(r?.data?.recomendaciones)?r.data.recomendaciones:[],findings=Array.isArray(h?.data?.hallazgos)?h.data.hallazgos:[],zones=Array.isArray(h?.data?.zonasPorComponente)?h.data.zonasPorComponente:[],rules=Array.isArray(m?.data?.reglas)?m.data.reglas:[];
 const unique=(rows:any[],key:string)=>rows.length>0&&rows.every(x=>x&&typeof x[key]==='string'&&x[key])&&new Set(rows.map(x=>x[key])).size===rows.length;
 const strings=(row:any,keys:string[])=>keys.every(key=>typeof row?.[key]==='string'&&row[key].trim());
 const recIds=new Set(recs.map((x:any)=>x?.id)),hallIds=new Set(findings.map((x:any)=>x?.id));
 const validRecs=unique(recs,'id')&&r?.data.totalRegistros===recs.length&&recs.every((x:any)=>strings(x,['recomendacion','criterio','objeto']));
 const validFindings=unique(findings,'id')&&unique(zones,'idZona')&&h?.data.totalHallazgos===findings.length&&h?.data.totalZonas===zones.length&&findings.every((x:any)=>strings(x,['hallazgo','redaccionBase','componente']))&&zones.every((x:any)=>strings(x,['zona','componente'])&&(typeof x.requiereMedicion==='boolean'||typeof x.requiereMedicion==='string'&&['si','no','segun hallazgo'].includes(normalizeCatalog(x.requiereMedicion))));
 const valid=[validRecs,validFindings,validRecs&&validFindings&&unique(rules,'idRegla')&&m?.data.totalReglas===rules.length&&rules.every((x:any)=>hallIds.has(x.idHallazgo)&&recIds.has(x.idRecomendacion)&&strings(x,['condicion','contexto','prioridad']))];
 const ref=(file:string,pointer:string)=>({type:'catalogo_recibido',file,sha256:files[file]?.sha256,jsonPointer:pointer,reviewStatus:'pendiente_revision',technicalSourceVerified:false});
 return names.map((file,index):SourceInput=>({originKey:'darwin:'+file,title:file,kind:'catalogo',sha256:files[file]?.sha256||'missing',valid:!!valid[index],enabled:false,issue:valid[index]?'Procedencia de archivo; origen técnico por entrada pendiente.':'Archivo ausente o catálogo/códigos inválidos.',chunks:!valid[index]?[]:index===0?recs.map((x:any,i:number)=>({key:x.id,kind:'recomendacion',text:x.recomendacion+'. '+x.criterio,component:x.objeto==='General'?'':x.objeto,reference:ref(file,'/recomendaciones/'+i)})):index===1?[...findings.map((x:any,i:number)=>({key:x.id,kind:'hallazgo',text:x.hallazgo+'. '+x.redaccionBase,component:x.componente,reference:ref(file,'/hallazgos/'+i)})),...zones.map((x:any,i:number)=>({key:x.idZona,kind:'referencia',text:x.zona+'. Requiere medición: '+x.requiereMedicion,component:x.componente,reference:ref(file,'/zonasPorComponente/'+i)}))]:rules.map((x:any,i:number)=>{const recommendation=recs.find((r:any)=>r.id===x.idRecomendacion),finding=findings.find((r:any)=>r.id===x.idHallazgo);return {key:x.idRegla,kind:'referencia',text:[x.contexto,'Prioridad: '+x.prioridad,'Condición: '+x.condicion,'Recomendación de catálogo: '+recommendation.recomendacion].join('. '),component:finding.componente,reference:{...ref(file,'/reglas/'+i),findingCode:x.idHallazgo,recommendationCode:x.idRecomendacion}};})}));
}
export async function gatherSources(c:PoolClient,importsDir:string):Promise<SourceInput[]>{
 const results:SourceInput[]=[],sources=(await c.query('SELECT id,filename,sha256 FROM local_hpi.sources ORDER BY id')).rows;
 const corpus=(await c.query('SELECT id,source_id,page,payload FROM local_hpi.corpus_chunks ORDER BY source_id,page,id')).rows;
 const pages=(await c.query('SELECT source_id,page,text FROM local_hpi.source_pages ORDER BY source_id,page')).rows,scope=await activePieceScope(c);
 for(const source of sources)results.push(corpusSourceInput(source,corpus.filter(row=>row.source_id===source.id),pages.filter(row=>row.source_id===source.id),scope));
 const files:Record<string,{sha256:string;data:any}>={};
 const names=['01_catalogo_recomendaciones_hpi.json','02_catalogo_hallazgos_y_zonas.json','03_matriz_reglas_causa_efecto.json'];
 for(const name of names){try{const bytes=await readFile(join(importsDir,name));if(bytes.length>4*1024*1024)throw Error('Archivo demasiado grande');files[name]={sha256:createHash('sha256').update(bytes).digest('hex'),data:JSON.parse(bytes.toString())};}catch{/* Shown as quarantine rather than inventing a catalog. */}}
 results.push(...catalogSources(files));
 for(const name of ['04_instruccion_sistema_gemini.json','05_ejemplo_payload_in_context.json','06_modulo_vision_fotografica.json','RESUMEN_GROUNDING.md']){
  let hash='missing';try{hash=createHash('sha256').update(await readFile(join(importsDir,name))).digest('hex');}catch{}
  results.push({originKey:'darwin:'+name,title:name,kind:'excluido',sha256:hash,valid:false,issue:name.startsWith('05')?'Ejemplo con códigos inconsistentes (D01); corregir el origen.':'Configuración/instrucciones; no es evidencia para recuperar.',chunks:[]});
 }
 const samples=(await c.query('SELECT DISTINCT ON(report_id) * FROM local_hpi.report_learning_samples ORDER BY report_id,revision DESC')).rows;
 for(const sample of samples){const v=sample.values_json,chunks:ChunkInput[]=[],base={type:'informe_guardado',reportId:sample.report_id,revision:sample.revision,sha256:sample.source_sha256,documentCode:sample.document_code,ot:sample.ot,ev:sample.ev,reviewStatus:sample.review_status};
  for(const [i,component] of (v.componentesEvaluados||[]).entries())for(const [field,kind] of [['comentario','comentario'],['recomendacion','recomendacion']] as const)if(typeof component[field]==='string'&&component[field].trim())chunks.push({key:`component-${i}-${field}`,kind,text:component[field],component:component.tipo,reportId:sample.report_id,reference:{...base,jsonPointer:`/componentesEvaluados/${i}/${field}`}});
  for(const [field,kind] of [['trabajos','trabajo'],['conclusiones','conclusion']] as const)for(const [i,text] of (v[field]||[]).entries())if(typeof text==='string'&&text.trim())chunks.push({key:field+'-'+i,kind,text,reportId:sample.report_id,reference:{...base,jsonPointer:`/${field}/${i}`}});
  results.push({originKey:'learning:'+sample.report_id,title:`${sample.document_code} · ${sample.ev} · OT ${sample.ot} · V${sample.revision}`,kind:'learning',sha256:sample.source_sha256,valid:true,enabled:false,issue:'Valores ingresados; revisión pendiente, no aprobados para entrenamiento.',chunks});
 }return results;
}

export function corpusSourceInput(source:{id:string;filename:string;sha256:string},corpus:Parameters<typeof scopedTextLibrary>[0],pages:Parameters<typeof scopedTextLibrary>[1],profile:Parameters<typeof scopedTextLibrary>[3]):SourceInput{
 const entries=scopedTextLibrary(corpus,pages,source.sha256,profile);
 return {originKey:'corpus:'+source.id,title:source.filename,kind:'corpus',sha256:source.sha256,valid:true,enabled:true,chunks:entries.map(entry=>({key:entry.id,kind:entry.kind as RagKind,text:entry.text,component:entry.component,reference:{type:'informe_historico',sourceId:source.id,file:source.filename,sha256:source.sha256,pages:[...new Set(entry.sources.map(r=>r.page))],blocks:entry.sources,componentScopePolicy:'historical-piece-header-v1',reviewStatus:'pendiente_revision'}}))};
}
