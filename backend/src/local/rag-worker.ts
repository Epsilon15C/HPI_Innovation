import {pool} from './store.js';
import {processNextRagJob} from './rag-jobs.js';
let running=true;for(const signal of ['SIGTERM','SIGINT'])process.on(signal,()=>{running=false;});
while(running){try{if(await processNextRagJob())continue;}catch{console.error('El worker RAG no pudo consultar la cola; reintentará.');}await new Promise(resolve=>setTimeout(resolve,1500));}
await pool.end();
