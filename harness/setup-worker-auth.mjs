import {existsSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs';import {randomBytes,scryptSync} from 'node:crypto';
const root=process.argv[2]||'/auth';mkdirSync(root,{recursive:true});
if(existsSync(root+'/worker.json')){const value=JSON.parse(readFileSync(root+'/worker.json','utf8'));if(!value.jwtKey){value.jwtKey=randomBytes(32).toString('hex');writeFileSync(root+'/worker.json',JSON.stringify(value,null,2)+'\n',{mode:0o600});}process.stdout.write('Se conserva el acceso existente.\n');process.exit(0);}
const username=process.env.HPI_WORKER_USERNAME||'admin@hpimanufacturing';if(!/^[a-zA-Z0-9_.@-]{3,80}$/.test(username))throw new Error('Usuario inválido');
const password=randomBytes(24).toString('base64url'),salt=randomBytes(32).toString('hex'),hash=scryptSync(password,salt,64,{N:32768,r:8,p:1,maxmem:64*1024*1024}).toString('hex');
writeFileSync(root+'/worker.json',JSON.stringify({schemaVersion:1,username,salt,hash,role:'admin',jwtKey:randomBytes(32).toString('hex')},null,2)+'\n',{mode:0o600,flag:'wx'});
writeFileSync(root+'/acceso-local.txt',`HPI · acceso de trabajador\nURL: ${process.env.PUBLIC_BASE_URL||'http://127.0.0.1:5183'}/\nUsuario: ${username}\nContraseña: ${password}\n\nPrivado. No incluir en Git ni entregar al cliente.\n`,{mode:0o600,flag:'wx'});
process.stdout.write('Acceso creado. Credenciales privadas en .local/auth/acceso-local.txt\n');
