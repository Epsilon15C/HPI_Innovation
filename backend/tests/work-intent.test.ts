import {test} from 'node:test';
import assert from 'node:assert/strict';
import {snapshotHash} from '../src/local/domain.js';
import {buildRagContext,contextScopeAllows} from '../src/local/rag-context.js';
const config={schemaVersion:1,actions:[{id:'pulido',role:'main',aliases:['pulido','pulir']},{id:'fabricacion',role:'main',aliases:['fabricación','fabricar']},{id:'maquinado',role:'main',aliases:['maquinado','maquinar']},{id:'limpieza',role:'auxiliary',aliases:['limpieza','limpiar']}],reviewTerms:['no','sin','si','en caso']};
const profile={policy:'work-intent-v1',version:'1',config,sha256:snapshotHash(config)};
const families={schemaVersion:1,families:[{id:'piston',role:'structural',aliases:['pistón','émbolo']}]};
const input:any={reportId:'report',componentId:'p',component:'Pistón',observation:'Marcas visibles.',currentText:'',section:'trabajo',workBase:{items:[],recommendation:'Pulido general del pistón.'},pieceScope:{policy:'piece-scope-v3',version:'1',config:families,sha256:snapshotHash(families)},workIntent:profile};
const candidate=(id:string,text:string):any=>({id,kind:'trabajo',text,component:'',sourceId:'source',sourceVersion:'a'.repeat(64),sourceTitle:'Documento',modelKey:'local',citation:'rag:'+id,reference:{pages:[2]},score:.9});

test('R158: pulido no se rellena con fabricación; la recomendación define el trabajo',()=>{
 const rows=[candidate('wrong','Fabricación de pistón.'),candidate('right','Pulido de alojamientos del pistón.'),candidate('aux','Limpieza y pulido del pistón.')];
 const result:any=buildRagContext(input,rows);assert.deepEqual(result.package.references.map((r:any)=>r.id),['right','aux']);assert.equal(result.selection.intent,1);assert.equal(result.package.policy,'section-context-work-v4');assert.equal(result.intent.status,'matched');assert.deepEqual(result.intent.actions,['pulido']);assert.ok(!JSON.stringify(result.package).includes('reviewTerms'));assert.ok(result.budget.usedBytes<=6000);
 const known:any=buildRagContext({...input,workBase:{...input.workBase,items:['Trabajo manual.']}},[candidate('existing','Trabajo manual.')]);assert.equal(known.selection.alreadyPresent,1);assert.equal(known.selection.intent,0);
 assert.equal(contextScopeAllows(input,'Fabricar pistón.'),false);assert.equal(contextScopeAllows({...input,observation:'Fabricación de pistón.',workBase:{...input.workBase,items:['Fabricar pistón.']}},'Fabricar pistón.'),false);
});
test('R158: acciones combinadas y auxiliares no incorporan trabajos principales ajenos',()=>{
 const own={...input,workBase:{items:[],recommendation:'Maquinar y pulir el pistón.'}};
 const result:any=buildRagContext(own,[candidate('a','Maquinado del pistón.'),candidate('b','Limpieza y pulido del pistón.'),candidate('wrong','Pulido y fabricación del pistón.'),candidate('onlyAux','Limpieza general.'),candidate('unknown','Calibración del pistón.')]);
 assert.deepEqual(result.package.references.map((r:any)=>r.id),['a','b']);assert.equal(result.selection.intent,3);
 assert.equal(contextScopeAllows({...input,workBase:{items:[],recommendation:'Limpieza del pistón.'}},'Limpiar el pistón.'),true);
});
test('R158: negaciones/condiciones y acción desconocida abstienen sin tomar la observación como orden',()=>{
 for(const recommendation of ['No pulir el pistón.','Pulido sin modificar altura.','Pulir si hace falta.','En caso necesario fabricar.']){
  const result:any=buildRagContext({...input,workBase:{items:[],recommendation}},[candidate('a','Pulir el pistón.'),candidate('b','Fabricar pistón.')]);assert.equal(result.package.references.length,0,recommendation);assert.equal(result.intent.status,'review');
 }
 const unknown:any=buildRagContext({...input,observation:'Pulido requerido.',workBase:{items:[],recommendation:'Atender el equipo.'}},[candidate('a','Pulir el pistón.')]);assert.equal(unknown.package.references.length,0);assert.equal(unknown.intent.status,'unrecognized');
 assert.equal(contextScopeAllows(input,'No pulir el pistón.'),false);assert.equal(contextScopeAllows(input,'Pulido si corresponde.'),false);
});
test('R158: palabras completas/plural/tildes, sin sustituir números/unidades ni extender vocabulario',()=>{
 assert.equal(contextScopeAllows({...input,workBase:{items:[],recommendation:'Pulir el pistón.'}},'Pulidos de alojamientos a 10 mm.'),true);assert.equal(contextScopeAllows(input,'Repulido del pistón.'),false);assert.equal(contextScopeAllows(input,'Fabricacion del piston.'),false);
 const row=candidate('a','Pulido a 10 mm.');const result=buildRagContext(input,[row]);assert.equal(result.package.references[0].text,row.text);
});
test('R158: configuración estricta, perfil no adulterable y sección correcta',()=>{
 for(const change of [{...profile,sha256:'0'.repeat(64)},{...profile,policy:'unknown'},{...profile,config:{...config,extra:true}},{...profile,config:{...config,actions:[...config.actions,{id:'other',role:'main',aliases:['pulidos']}]}}])assert.throws(()=>buildRagContext({...input,workIntent:change},[]));
 assert.throws(()=>buildRagContext({...input,section:'conclusion',workBase:undefined,conclusionBase:input.workBase},[]));
});
test('R158: perfil ausente mantiene trabajo v3 y huella exacta anterior',()=>{
 const old={...input,workIntent:undefined},rows=[candidate('wrong','Fabricar pistón.'),candidate('right','Pulido del pistón.')];const result=buildRagContext(old,rows);
 assert.equal(result.package.policy,'section-context-work-v3');assert.equal(result.package.references.length,2);assert.ok(!Object.hasOwn(result.selection,'intent'));assert.ok(!Object.hasOwn(result,'intent'));assert.notEqual(buildRagContext(input,[]).package.focus.scopeSha256,result.package.focus.scopeSha256);
});
