import {useEffect,useRef,useState} from 'react';
import type {Evaluation} from '../types/hpi';
import {saveEvaluations} from '../utils/storage';
export function useDraftStorage(records:Evaluation[],initialError=''){
 const latest=useRef(records),saved=useRef<Evaluation[]|null>(initialError?null:records),mounted=useRef(true);latest.current=records;
 const [status,setStatus]=useState<'saving'|'saved'|'error'>(initialError?'error':'saved'),[error,setError]=useState(initialError);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
 async function flush(){
  if(mounted.current){setStatus('saving');setError('');}
  try{for(let attempt=0;attempt<3;attempt++){const snapshot=latest.current;await saveEvaluations(snapshot);saved.current=snapshot;if(snapshot===latest.current){if(mounted.current)setStatus('saved');return;}}throw Error('Hay cambios nuevos pendientes. Reintenta conservar el borrador.');}
  catch(e){if(mounted.current){setStatus('error');setError((e as Error).message);}throw e;}
 }
 useEffect(()=>{if(saved.current===records)return;setStatus('saving');const timer=window.setTimeout(()=>{void flush().catch(()=>{});},350);return()=>window.clearTimeout(timer);},[records]);
 return {status,error,flush,isDurable:()=>saved.current===latest.current};
}
