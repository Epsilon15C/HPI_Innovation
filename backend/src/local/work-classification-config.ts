import type {Pool} from 'pg';
import {isDeepStrictEqual} from 'node:util';
import {validateConfig} from './work-classification.js';

const normalize=(value:string)=>value.normalize('NFC').replace(/\s+/gu,' ').trim();
const fail=(message:string):never=>{throw new Error(message);};

// Herramienta local de ampliación: las citas son procedencia, nunca condiciones de asignación.
export async function activateClassificationExamples(database:Pool,request:{expectedVersion:string;config:any}){
 const config=request.config;validateConfig(config);
 const c=await database.connect();
 try{
  await c.query('BEGIN');
  await c.query('LOCK TABLE local_hpi.work_classification_configs IN EXCLUSIVE MODE');
  const previous=(await c.query('SELECT version,data FROM local_hpi.work_classification_configs WHERE active')).rows[0];
  if(!previous||String(previous.version)!==String(request.expectedVersion))fail('Cambió la versión activa. Revisa la ampliación.');
  if(['engine','minScore','minMargin'].some(key=>config[key]!==previous.data[key]))fail('Esta ampliación debe conservar motor y umbrales.');
  for(const example of previous.data.examples){
   if(!isDeepStrictEqual(config.examples.find((e:any)=>e.id===example.id),example))fail('Conserva los ejemplos anteriores sin cambios.');
  }
  const additions=config.examples.filter((e:any)=>!previous.data.examples.some((old:any)=>old.id===e.id));
  if(!additions.length)fail('No hay ejemplos nuevos.');
  for(const example of additions){
   const source=example.source;
   if(example.reviewStatus!=='pendiente_revision'||!source||!Number.isInteger(source.page)||source.page<1||!/^[a-f0-9]{64}$/.test(source.sha256||'')||!/^[a-f0-9-]{36}$/.test(source.id||''))fail('Falta procedencia y revisión pendiente del ejemplo.');
   const row=(await c.query('SELECT s.sha256,p.text FROM local_hpi.sources s JOIN local_hpi.source_pages p ON p.source_id=s.id WHERE s.id=$1 AND p.page=$2',[source.id,source.page])).rows[0];
   if(!row||row.sha256!==source.sha256)fail('La fuente o su SHA-256 no coinciden.');
   if(!normalize(row.text).includes(normalize(example.text)))fail('La cita no pertenece a la página original.');
  }
  await c.query('UPDATE local_hpi.work_classification_configs SET active=false WHERE active');
  const result=(await c.query('INSERT INTO local_hpi.work_classification_configs(active,data) VALUES(true,$1) RETURNING version,created_at',[config])).rows[0];
  await c.query('COMMIT');return {...result,added:additions.length,total:config.examples.length};
 }catch(error){await c.query('ROLLBACK');throw error;}finally{c.release();}
}
