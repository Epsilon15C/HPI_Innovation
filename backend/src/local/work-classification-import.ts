import {readFile} from 'node:fs/promises';
import {pool} from './store.js';
import {activateClassificationExamples} from './work-classification-config.js';

try{
 if(process.argv.length!==3)throw new Error('Uso: node dist/local/work-classification-import.js /data/ampliacion.json');
 console.log(JSON.stringify(await activateClassificationExamples(pool,JSON.parse(await readFile(process.argv[2],'utf8')))));
}catch(error){console.error((error as Error).message);process.exitCode=1;}finally{await pool.end();}
