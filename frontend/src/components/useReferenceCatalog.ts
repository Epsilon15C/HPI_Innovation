import {useEffect,useState} from 'react';
import type {CatalogEntry,CatalogKind} from '../../../shared/reference-catalog';
export function useReferenceCatalog(){
 const [entries,setEntries]=useState<CatalogEntry[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(false),[reload,setReload]=useState(0);
 useEffect(()=>{const abort=new AbortController();setLoading(true);setError(false);fetch('/api/local/catalog',{signal:abort.signal}).then(async response=>{if(!response.ok)throw new Error('Catálogo no disponible');const rows=await response.json();if(!Array.isArray(rows))throw new Error('Catálogo inválido');return rows;}).then(setEntries).catch(e=>{if(e.name!=='AbortError')setError(true);}).finally(()=>{if(!abort.signal.aborted)setLoading(false);});return()=>abort.abort();},[reload]);
 const add=async(kind:CatalogKind,value:string,brand:string)=>{const response=await fetch('/api/local/catalog',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind,value,brand})});if(!response.ok)throw new Error('No se pudo guardar en el catálogo');const row=await response.json() as CatalogEntry;setEntries(previous=>[...previous.filter(entry=>entry.id!==row.id),row]);return row;};
 return {entries,loading,error,retry:()=>setReload(n=>n+1),add};
}
