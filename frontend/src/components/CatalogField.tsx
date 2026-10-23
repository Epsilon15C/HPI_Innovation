import {useEffect,useId,useRef,useState} from 'react';
import {ChevronDown} from 'lucide-react';
import {normalizeReference,referenceOptions,type CatalogKind} from '../../../shared/reference-catalog';
import type {useReferenceCatalog} from './useReferenceCatalog';
import './reference-catalog.css';
import {QuickCreateDialog} from './QuickCreateDialog';

type Props={label:string;kind:CatalogKind;brand?:string;value:string;placeholder:string;required:boolean;wide:boolean;onChange:(value:string)=>void;catalog:ReturnType<typeof useReferenceCatalog>};
export function CatalogField({label,kind,brand='',value,placeholder,required,wide,onChange,catalog}:Props){
 const id=useId(),root=useRef<HTMLDivElement>(null),input=useRef<HTMLInputElement>(null),manualInput=useRef<HTMLInputElement>(null);
 const [open,setOpen]=useState(false),[query,setQuery]=useState(''),[active,setActive]=useState(-1),[manual,setManual]=useState(false),[creating,setCreating]=useState(false);
 const restoringFocus=useRef(false);
 useEffect(()=>{if(manual)manualInput.current?.focus();},[manual]);
 useEffect(()=>{if(!open)return;const close=(event:PointerEvent)=>{if(!root.current?.contains(event.target as Node))setOpen(false);};document.addEventListener('pointerdown',close);return()=>document.removeEventListener('pointerdown',close);},[open]);
 const choices=referenceOptions(catalog.entries,kind,query,brand),normalized=normalizeReference(value);
 const choose=(text:string)=>{setManual(false);onChange(text);setOpen(false);restoringFocus.current=true;input.current?.focus();restoringFocus.current=false;};
 const other=()=>{setOpen(false);setManual(true);queueMicrotask(()=>manualInput.current?.focus());};
 const state=value.trim()?'green':required?'red':'yellow';
 return <div ref={root} className={'field catalog-field field-'+state+(wide?' field-wide':'')} onBlur={event=>{if(!root.current?.contains(event.relatedTarget as Node))setOpen(false);}}>
  <label htmlFor={manual?id+'-manual':id}><span>{label}<small className="field-state">{value.trim()?'✓':required?'Obligatorio':'Opcional'}</small></span></label>
  <div className="catalog-input-wrap"><input ref={input} id={id} role="combobox" aria-label={manual?'Elegir '+label.toLocaleLowerCase('es'):undefined} aria-expanded={open} aria-controls={id+'-options'} aria-autocomplete={manual?'none':'list'} aria-required={required} aria-activedescendant={open?(active<0?id+'-other':choices[active]?id+'-option-'+active:undefined):undefined} value={manual?'OTRO':value} readOnly={manual} placeholder={placeholder} onFocus={()=>{if(restoringFocus.current||manual)return;setOpen(true);setQuery('');setActive(-1);}} onChange={event=>{onChange(event.target.value);setQuery(event.target.value);setActive(-1);setOpen(true);}} onKeyDown={event=>{if(event.key==='Escape')setOpen(false);if(event.key==='ArrowDown'){event.preventDefault();setOpen(true);setActive(n=>Math.min(n+1,Math.max(-1,choices.length-1)));}if(event.key==='ArrowUp'){event.preventDefault();setActive(n=>Math.max(-1,n-1));}if(event.key==='Enter'&&open){event.preventDefault();if(active<0)other();else if(choices[active])choose(choices[active].value);}}}/><button type="button" aria-label={'Abrir opciones de '+label.toLocaleLowerCase('es')} onClick={()=>{setOpen(!open);setQuery('');setActive(-1);}}><ChevronDown size={14}/></button></div>
  {manual&&<input ref={manualInput} id={id+'-manual'} aria-label={label+' · OTRO'} aria-required={required} className="catalog-manual-value" placeholder="Escribe el valor" value={value} onChange={event=>onChange(event.target.value)}/>}
  {open&&<div className="catalog-popover" id={id+'-options'} role="listbox" aria-label={'Opciones de '+label.toLocaleLowerCase('es')}><button type="button" role="option" id={id+'-other'} aria-selected={manual} className={'catalog-other'+(active<0?' active':'')} onClick={other}>OTRO</button><div className="catalog-options">{catalog.loading?<p>Cargando…</p>:catalog.error?<p>No se pudo cargar. <button type="button" onClick={catalog.retry}>Reintentar</button></p>:choices.length?choices.map((entry,index)=><button type="button" role="option" key={entry.id} id={id+'-option-'+index} aria-selected={!manual&&entry.normalized===normalized} className={index===active?'active':''} onClick={()=>choose(entry.value)}><span>{entry.value}</span>{kind.startsWith('modelo_')&&!brand&&entry.brand&&<small>{entry.brand}</small>}</button>):<p>Sin coincidencias.</p>}</div><div className="reference-actions"><button type="button" onClick={()=>{setOpen(false);setCreating(true);}}>Agregar al catálogo</button></div></div>}
  {creating&&<QuickCreateDialog title={'Agregar '+label.toLocaleLowerCase('es')} fields={[{key:'value',label,required:true,value}]} onClose={()=>{setCreating(false);setOpen(false);}} onSave={async values=>{const row=await catalog.add(kind,values.value,brand);choose(row.value);}} onUseLocal={values=>{onChange(values.value);setManual(true);setOpen(false);}}/>}
 </div>;
}
