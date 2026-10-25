import {test} from 'node:test';
import assert from 'node:assert/strict';
import {snapshotHash} from '../src/local/domain.js';
import {buildRagContext,contextScopeAllows} from '../src/local/rag-context.js';

const config={schemaVersion:1,families:[{id:'piston',role:'structural',aliases:['pistón','émbolo']},{id:'tapa',role:'structural',aliases:['tapa']}]};
const profile={policy:'piece-scope-v3',version:'1',config,sha256:snapshotHash(config)};
const input:any={reportId:'report',componentId:'p',component:'Pistón',observation:'Marcas visibles.',currentText:'',section:'trabajo',excludeComponents:['Tapa principal'],workBase:{items:[],recommendation:'Pulido del pistón.'},pieceScope:profile};
const candidate=(id:string,text:string,component=''):any=>({id,kind:'trabajo',text,component,sourceId:'source',sourceVersion:'a'.repeat(64),sourceTitle:'Documento',modelKey:'local',citation:'rag:'+id,reference:{pages:[2]},score:.9});

test('R157: etapa específica no se atribuye a una pieza cuya etapa no está identificada',()=>{
 const result=buildRagContext(input,[candidate('stage','Recuperar alojamiento de sellos del pistón de segunda etapa.'),candidate('metadata','Pulido general.','Pistón etapa 2'),candidate('generic','Pulido general del pistón.')]);
 assert.deepEqual(result.package.references.map(r=>r.id),['generic']);assert.equal(result.selection.scope,2);assert.equal(result.package.policy,'section-context-work-v3');assert.ok(result.budget.usedBytes<=6000);
 for(const text of ['Pulir pistón de primera etapa.','Pulir pistón de 2da etapa.','Pulir pistón etapa III.','Pulir pistón de etapa superior.','Pulir pistón de etapa final.'])assert.equal(contextScopeAllows(input,text),false,text);
 for(const text of ['Pulido general del pistón.','Pulir pistón de diámetro 2 mm.','Equipo multietapa.','Cilindro de 3 etapas.'])assert.equal(contextScopeAllows(input,text),true,text);
 assert.equal(contextScopeAllows({...input,observation:'Pistón de etapa 2 con rayaduras.'},'Pulir pistón etapa 2.'),false,'la observación no cambia la identidad');
});

test('R157: equivalencia numérica explícita, sin confundir cantidad total ni etapas combinadas',()=>{
 for(const component of ['Pistón etapa 2','Pistón de segunda etapa','Pistón 2.ª etapa','Émbolo etapa II']){
  const own={...input,component};
  for(const text of ['Pulir pistón de segunda etapa.','Pulir pistón de 2da etapa.','Pulir pistón etapa II.','Pulido general.'])assert.equal(contextScopeAllows(own,text),true,component+' / '+text);
  for(const text of ['Pulir pistón de primera etapa.','Pulir pistón etapa III.','Pulir pistones etapa 1 y etapa 2.','Pulir pistones de primera y segunda etapa.','Pulir pistón etapa final.','Pulir pistón etapa 2.2.','Pulir pistón 2,2 etapa.'])assert.equal(contextScopeAllows(own,text),false,component+' / '+text);
 }
 assert.equal(contextScopeAllows({...input,component:'Pistón (3 etapas)'},'Pulir pistón etapa 3.'),false);
});

test('R157: repeticiones de forma no consumen contexto ni repiten lo escrito',()=>{
 const rows=[candidate('first','Pulido general del pistón.'),candidate('surface','  PULIDO GENERAL DEL PISTON  '),candidate('different','Pulido de alojamientos del pistón.')];
 const result=buildRagContext(input,rows);assert.deepEqual(result.package.references.map(r=>r.id),['first','different']);assert.equal(result.selection.duplicates,1);assert.equal(result.package.references[0].text,rows[0].text);
 const existing=buildRagContext({...input,workBase:{...input.workBase,items:['Pulido general del piston']}},rows);assert.deepEqual(existing.package.references.map(r=>r.id),['different']);assert.equal(existing.selection.alreadyPresent,2);
 const comments=buildRagContext({...input,workBase:undefined,section:'recomendacion',currentText:'Pulido del piston.'},[{...candidate('already','Pulido del pistón'),kind:'recomendacion'}]);assert.equal(comments.package.references.length,0);assert.equal(comments.selection.alreadyPresent,1);
});

test('R157: negación, cifras, unidades, signo y separador decimal mantienen diferencias',()=>{
 const rows=['Pulir pistón.','No pulir pistón.','Pulir a 1.5 mm.','Pulir a 1,5 mm.','Pulir a 15 mm.','Pulir a -1.5 mm.','Pulir a 1.5 pulg.'].map((text,i)=>candidate(String(i),text));
 const result=buildRagContext(input,rows);assert.equal(result.selection.duplicates,0);assert.equal(result.selection.alreadyPresent,0);assert.equal(result.selection.overflow,4);
 const enye=buildRagContext(input,[candidate('a','Revisar caña.'),candidate('b','Revisar cana.')]);assert.equal(enye.selection.duplicates,0);assert.equal(enye.package.references.length,2);
});

test('R157: motor v2 conserva etapa y claves previas; v3 cambia huella y no acepta motor inventado',()=>{
 const old={...input,pieceScope:{...profile,policy:'piece-scope-v2'}};const rows=[candidate('first','Pulido del pistón.'),candidate('surface','Pulido del piston'),candidate('stage','Pulir pistón etapa 2.')];
 const result=buildRagContext(old,rows);assert.equal(result.package.policy,'section-context-work-v2');assert.equal(result.package.references.length,3);assert.equal(result.selection.scope,0);assert.equal(result.selection.duplicates,0);
 assert.notEqual(buildRagContext(input,[]).package.focus.scopeSha256,buildRagContext(old,[]).package.focus.scopeSha256);
 assert.throws(()=>buildRagContext({...input,pieceScope:{...profile,policy:'piece-scope-v999'}},[]));
});
