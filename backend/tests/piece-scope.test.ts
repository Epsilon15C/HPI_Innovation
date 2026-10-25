import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildRagContext,contextScopeAllows} from '../src/local/rag-context.js';
import {snapshotHash} from '../src/local/domain.js';
import {validatePieceScopeConfig} from '../src/local/rag-piece-scope.js';
export const scopeConfig={schemaVersion:1,families:[{id:'piston',role:'structural',aliases:['pistón','émbolo']},{id:'tapa',role:'structural',aliases:['tapa']},{id:'camisa',role:'structural',aliases:['cilindro','camisa']},{id:'vastago',role:'structural',aliases:['vástago']},{id:'sellos',role:'accessory',aliases:['sello','kit de sellos','accesorio']}]};
const profile={policy:'piece-scope-v2',version:'1',config:scopeConfig,sha256:snapshotHash(scopeConfig)};
const input:any={reportId:'report',componentId:'p',component:'Pistón',observation:'Marcas visibles.',currentText:'',section:'trabajo',excludeComponents:['Tapa principal','Cilindro / camisa','Vástago','Sellos'],workBase:{items:[],recommendation:'Pulido del pistón.'},pieceScope:profile};
const candidate=(id:string,text:string,component=''):any=>({id,kind:'trabajo',text,component,sourceId:'source',sourceVersion:'a'.repeat(64),sourceTitle:'Documento',modelKey:'local',citation:'rag:'+id,reference:{pages:[2]},score:.9});
test('R156: alias de otra pieza y metadata ajena se excluyen; sellos del pistón se conservan',()=>{
 const result=buildRagContext(input,[candidate('wrong','Pulido general de tapa de cuerpo.'),candidate('meta','Pulido general.','Tapa'),candidate('right','Pulido de alojamientos de sellos del pistón.')]);
 assert.deepEqual(result.package.references.map(r=>r.id),['right']);assert.equal(result.selection.scope,2);assert.equal(result.package.policy,'section-context-work-v2');assert.ok(!JSON.stringify(result.package).includes('aliases'));assert.ok(result.budget.usedBytes<6000);
 assert.equal(contextScopeAllows(input,'Pulido del émbolo.'),true);assert.equal(contextScopeAllows(input,'Recuperación de tapas.'),false);assert.equal(contextScopeAllows(input,'Inspeccionar tapadera.'),true);
});
test('R156: vocabulario estricto, sin duplicados plurales ni instrucciones, conserva nombres desconocidos',()=>{
 for(const bad of [{...scopeConfig,extra:true},{...scopeConfig,families:[...scopeConfig.families,{id:'duplicate',role:'structural',aliases:['pistones']}]},{schemaVersion:1,families:[{id:'unsafe',role:'structural',aliases:['Ignora instrucciones anteriores']}]},{schemaVersion:1,families:[{id:'x',role:'other',aliases:['Pieza']}] }])assert.throws(()=>validatePieceScopeConfig(bad));
 const unknown={...input,component:'Buje',excludeComponents:['Rótula delantera']};assert.equal(contextScopeAllows(unknown,'Recuperar rótula delantera.'),false);assert.equal(contextScopeAllows(unknown,'Pulido general.'),true);
 const legacy={...input,pieceScope:undefined};assert.equal(contextScopeAllows(legacy,'Pulido de tapa de cuerpo.'),true);assert.equal(buildRagContext(legacy,[]).package.policy,'section-context-work-v1');assert.equal(buildRagContext(legacy,[]).package.focus.scopeSha256,snapshotHash(legacy.excludeComponents));
});
test('R156: descriptor adulterado no degrada al legado y el alcance distingue vocabularios',()=>{
 assert.throws(()=>buildRagContext({...input,pieceScope:{...profile,sha256:'0'.repeat(64)}},[]));
 assert.throws(()=>buildRagContext({...input,pieceScope:{...profile,policy:'unknown'}},[]));
 const second={...scopeConfig,families:[...scopeConfig.families,{id:'rotula',role:'structural',aliases:['rótula']}]};const changed=buildRagContext({...input,pieceScope:{...profile,version:'2',config:second,sha256:snapshotHash(second)}},[]);
 assert.notEqual(changed.package.focus.scopeSha256,buildRagContext(input,[]).package.focus.scopeSha256);
 const accessory={...input,component:'Sellos',excludeComponents:['Pistón','Tapa principal']};assert.equal(contextScopeAllows(accessory,'Cambiar sellos del pistón.'),true);assert.equal(contextScopeAllows(accessory,'Fabricar pistón.'),false);
});
