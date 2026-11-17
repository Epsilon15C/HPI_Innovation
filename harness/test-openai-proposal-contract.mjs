import {build} from '../frontend/node_modules/esbuild/lib/main.js';import {mkdir} from 'node:fs/promises';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';import test from 'node:test';import assert from 'node:assert/strict';
const output=resolve('.local/exportaciones/2026-10-29/openai-brunido/contracts');await mkdir(output,{recursive:true});const target=resolve(output,'proposal-engine.mjs');
await build({entryPoints:['backend/src/local/rag-proposal-engine.ts'],outfile:target,bundle:true,platform:'node',format:'esm',logLevel:'silent',plugins:[{name:'no-db',setup(b){b.onResolve({filter:/^\.\/store\.js$/},()=>({path:'blocked',namespace:'test'}));b.onLoad({filter:/.*/,namespace:'test'},()=>({contents:'export const pool={query(){throw Error("database_disabled")}};export const transaction=()=>{throw Error("database_disabled")};',loader:'js'}));}}]});
const {proposalSchema,proposalSchemaFor,validateProposal}=await import(pathToFileURL(target).href+'?'+Date.now());
const packet={focus:{component:'Vástago',observation:'Rayas',currentText:'Fabricar vástago.',section:'recomendacion'},references:[{id:'r1',text:'Fabricar vástago.'}]};
test('una fuente sólo permite su alias y una cita en el esquema remoto',()=>{
 const schema=proposalSchemaFor(packet),citations=schema.properties.paragraphs.items.properties.citations;
 assert.equal(citations.maxItems,1);assert.deepEqual(citations.items.properties.reference.enum,['r1']);
 assert.equal(proposalSchema.properties.paragraphs.items.properties.citations.maxItems,3,'No mutar esquema base compartido');
 const two=proposalSchemaFor({...packet,references:[...packet.references,{id:'r2',text:'Pulir.'}]}).properties.paragraphs.items.properties.citations;
 assert.equal(two.maxItems,2);assert.deepEqual(two.items.properties.reference.enum,['r1','r2']);
});
test('se conserva el rechazo de citas duplicadas y se acepta una cita literal válida',()=>{
 const citation={reference:'r1',quote:'Fabricar vástago.'};
 assert.throws(()=>validateProposal({status:'proposal',paragraphs:[{text:'Fabricar vástago.',citations:[citation,citation]}]},packet),/invalid_proposal/);
 assert.equal(validateProposal({status:'proposal',paragraphs:[{text:'Fabricar vástago.',citations:[citation]}]},packet).status,'proposal');
});
