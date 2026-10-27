import {test} from 'node:test';
import assert from 'node:assert/strict';
import {editVocabulary,removeVocabulary,vocabularyDraft,vocabularyDirty,refreshVocabulary,completeVocabularySave,vocabularyEqual,editReviewTerms} from '../../frontend/src/utils/vocabularyDraft.js';
const config:any={schemaVersion:1,actions:[{id:'pulido',role:'main',aliases:['pulido','pulir']}],reviewTerms:['no']};
const profile=(version:string,c=config):any=>({version,config:structuredClone(c),sha256:'a'.repeat(64),policy:'work-intent-v1'});
test('R159: edición local conserva IDs, señales y original; nombre nuevo no colisiona',()=>{
 const original=structuredClone(config),added:any=editVocabulary('works',config,null,'Pulido general\npulimento','main');assert.deepEqual(config,original);assert.equal(added.actions[1].id,'pulido_general');assert.deepEqual(added.reviewTerms,['no']);
 const changed:any=editVocabulary('works',added,'pulido_general','Acabado final','auxiliary');assert.equal(changed.actions[1].id,'pulido_general');assert.equal(changed.actions[1].aliases[0],'Acabado final');
 const collision:any=editVocabulary('works',added,null,'Pulido general','main');assert.equal(collision.actions[2].id,'pulido_general_2');assert.ok(!vocabularyEqual(added,changed));
});
test('R159: límites/rol/campo vacío y retiro local sin vaciar vocabulario',()=>{
 for(const raw of ['', 'a',Array.from({length:17},(_,i)=>'termino '+i).join('\n'),'pulido\nPULIDO'])assert.throws(()=>editVocabulary('works',config,null,raw,'main'));
 assert.throws(()=>editVocabulary('works',config,null,'Pieza','structural'));assert.throws(()=>editVocabulary('works',config,'missing','Pulido','main'));assert.throws(()=>removeVocabulary('works',config,'pulido'));
 const added:any=editVocabulary('works',config,null,'Fabricación','main'),removed=removeVocabulary('works',added,'fabricacion');assert.deepEqual(removed,config);assert.equal(added.actions.length,2);(removed as any).actions[0].aliases.push('solo en copia');assert.deepEqual(added.actions[0].aliases,['pulido','pulir']);assert.deepEqual((editReviewTerms(config,'no\nsin') as any).reviewTerms,['no','sin']);
});
test('R159: refresco preserva borrador ante versión nueva y confirma estado ya publicado',()=>{
 const draft=vocabularyDraft(profile('1'));draft.config=editVocabulary('works',draft.config,null,'Fabricación','main');const remote=profile('2',{...config,reviewTerms:['no','sin']});const next=refreshVocabulary(draft,remote);assert.equal(next.base.version,'1');assert.equal(next.latest?.version,'2');assert.deepEqual(next.config,draft.config);assert.equal(vocabularyDirty(next),true);
 const confirmed=refreshVocabulary(draft,profile('3',draft.config));assert.equal(confirmed.base.version,'3');assert.equal(vocabularyDirty(confirmed),false);
});
test('R159: respuesta de guardado tardía no borra edición posterior; orden de claves no crea cambio',()=>{
 const draft=vocabularyDraft(profile('1'));draft.config=editVocabulary('works',draft.config,null,'Fabricación','main');const next=completeVocabularySave(draft,profile('2'));assert.deepEqual(next.config,draft.config);assert.equal(next.base.version,'2');assert.equal(vocabularyDirty(next),true);
 assert.equal(vocabularyEqual({b:2,a:1},{a:1,b:2}),true);assert.equal(vocabularyEqual(['a','b'],['b','a']),false);
});
