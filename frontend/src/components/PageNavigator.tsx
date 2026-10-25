import {ChevronLeft,ChevronRight} from 'lucide-react';
import './page-navigator.css';

type Page={id:string;title:string;continuation?:number};
export function PageNavigator({pages,selectedId,onSelect,label='Página del informe'}:{pages:Page[];selectedId:string;onSelect:(id:string)=>void;label?:string}){
 if(!pages.length)return null;
 const index=Math.max(0,pages.findIndex(page=>page.id===selectedId)),page=pages[index];
 return <nav className="report-pagination" aria-label={'Navegación · '+label}>
  <button type="button" className="report-pagination-arrow" aria-label="Página anterior" title="Página anterior" disabled={!index} onClick={()=>onSelect(pages[index-1].id)}><ChevronLeft size={18}/></button>
  <span className="report-pagination-count" aria-label={`Página ${index+1} de ${pages.length}`}>{index+1}<span> / {pages.length}</span></span>
  <div className="report-pagination-selection"><select aria-label={label} value={page.id} title={page.title} onChange={event=>onSelect(event.target.value)}>{pages.map((item,i)=><option key={item.id} value={item.id}>{i+1}. {item.title}{item.continuation?(/continuación/i.test(item.title)?' ':' · continuación ')+item.continuation:''}</option>)}</select></div>
  <button type="button" className="report-pagination-arrow" aria-label="Página siguiente" title="Página siguiente" disabled={index===pages.length-1} onClick={()=>onSelect(pages[index+1].id)}><ChevronRight size={18}/></button>
 </nav>;
}
