// SELECT-only audit of immutable proposal subsets and their citation aliases. No models or network.
import pg from 'pg';
import {storedProposalReferences} from './dist/local/rag-proposal-selection.js';
import {validateProposal} from './dist/local/rag-proposal-engine.js';
const client=new pg.Client({connectionString:process.env.DATABASE_URL});await client.connect();
try{
 await client.query('BEGIN READ ONLY');
 const rows=(await client.query('SELECT p.id,p.data,c.package_sha256,c.data AS context_data FROM local_hpi.rag_proposals p JOIN local_hpi.rag_contexts c ON c.id=p.context_id ORDER BY p.id')).rows,failures=[];let subsets=0,paragraphs=0;
 for(const row of rows){try{const refs=storedProposalReferences(row.data,{package_sha256:row.package_sha256,data:row.context_data});if(row.data.referenceSelection)subsets++;if(row.data.status==='proposal'){validateProposal({status:'proposal',paragraphs:row.data.paragraphs},row.data.packet);for(const paragraph of row.data.paragraphs){paragraphs++;for(const citation of paragraph.citations){const position=Number(citation.reference.slice(1))-1;if(!refs[position]||!refs[position].text.includes(citation.quote))throw Error('citation_mapping');}}}}catch{failures.push(row.id);}}
 await client.query('ROLLBACK');console.log(JSON.stringify({proposals:rows.length,subsets,paragraphs,failures}));if(failures.length)process.exitCode=1;
}finally{await client.end();}
