import { Pool } from 'pg';
import { buildApp } from '../src/server/app.js';
const url=process.env.TEST_DATABASE_URL;
if(!url||new URL(url).pathname!=='/hpi_quotes_test')throw Error('QA sólo puede usar hpi_quotes_test');
const pool=new Pool({connectionString:url,max:5});
const app=await buildApp(pool,{staticDir:'/app/dist'});
await app.listen({host:'0.0.0.0',port:4310});
console.log('QA privada de ingesta · hpi_quotes_test · sin bootstrap ni cuentas de trabajo');
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,async()=>{await app.close();await pool.end();process.exit(0);});
