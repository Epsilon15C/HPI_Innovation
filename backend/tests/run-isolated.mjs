import {readdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';

// Fixed disposable destination; never inherit the working database target.
const database=new URL(process.env.DATABASE_URL);
database.hostname='test-db';database.port='5432';database.pathname='/hpi_test';database.search='';
const files=readdirSync('tests').filter(name=>name.endsWith('.test.ts')).sort().map(name=>'tests/'+name);
const result=spawnSync(process.execPath,['--import','tsx','--test','--test-concurrency=1',...files],{stdio:'inherit',env:{...process.env,DATABASE_URL:database.href,PGAPPNAME:'hpi-tests',DATA_DIR:'/tmp/hpi-test-data'}});
if(result.error){console.error('No se pudo iniciar la suite aislada.');process.exit(1);}
process.exit(result.status??1);
