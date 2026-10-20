import {useState} from 'react';
import {Sparkles} from 'lucide-react';
import type {ComponenteEvaluado} from '../types/hpi';
export function AiSuggestions({component,onChange}:{component:ComponenteEvaluado;onChange:(patch:Partial<ComponenteEvaluado>)=>void}){
 const [undo,setUndo]=useState<Partial<ComponenteEvaluado>|null>(null);
 const suggestions=(component.aiSuggestions||[]).filter(s=>(s.target==='comentario'||s.target==='recomendacion')&&s.text.trim());
 return <details className="ai-suggestions"><summary><Sparkles size={14}/>Sugerencias IA{suggestions.length?` · ${suggestions.length}`:''}</summary>
   {suggestions.length?suggestions.map(suggestion=><div key={suggestion.id}><p>{suggestion.text}</p><button type="button" className="outline" onClick={()=>{setUndo({[suggestion.target]:component[suggestion.target],appliedAiSuggestions:component.appliedAiSuggestions||[]});onChange({[suggestion.target]:suggestion.text,appliedAiSuggestions:[...(component.appliedAiSuggestions||[]),{...suggestion,appliedAt:new Date().toISOString()}]});}}>Usar {suggestion.target==='comentario'?'comentario':'recomendación'}</button></div>):<p>Aún no hay sugerencias. IA desactivada.</p>}
   {undo&&<button type="button" className="work-order-undo" onClick={()=>{onChange(undo);setUndo(null);}}>Deshacer sugerencia</button>}
 </details>;
}
