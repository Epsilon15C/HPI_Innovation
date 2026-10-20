import {useEffect,useRef,useState} from 'react';
import {CalendarDays,ChevronLeft,ChevronRight} from 'lucide-react';
import {localDateISO,monthCalendar,calendarDayISO,currentPeruMonth,HPI_TIME_ZONE} from '../../../shared/calendar-date';
import './date-picker.css';
export function DatePickerField({value,onChange}:{value:string;onChange:(value:string)=>void}){
 const [open,setOpen]=useState(false),[month,setMonth]=useState(currentPeruMonth);const root=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null);
 useEffect(()=>{if(!open)return;const outside=(event:PointerEvent)=>{if(!root.current?.contains(event.target as Node))setOpen(false);};const key=(event:KeyboardEvent)=>{if(event.key==='Escape'){setOpen(false);trigger.current?.focus();}};document.addEventListener('pointerdown',outside);document.addEventListener('keydown',key);return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',key);};},[open]);
 const year=month.getUTCFullYear(),index=month.getUTCMonth(),grid=monthCalendar(year,index),today=localDateISO();
 const select=(date:string)=>{onChange(date);setOpen(false);trigger.current?.focus();};
 const label=new Intl.DateTimeFormat('es-PE',{timeZone:HPI_TIME_ZONE,month:'long',year:'numeric'}).format(month);
 return <div ref={root} className={'field date-picker field-'+(value?'green':'red')}><span>Fecha de evaluación<small className="field-state">{value?'✓':'Obligatorio'}</small></span>
   <button ref={trigger} type="button" className="date-trigger" aria-label="Seleccionar fecha de evaluación" aria-expanded={open} onClick={()=>{setMonth(currentPeruMonth());setOpen(!open);}}><span>{value?value.split('-').reverse().join('/'):'Seleccionar fecha'}</span><CalendarDays size={16}/></button>
   {open&&<div className="date-popover" role="group" aria-label="Calendario de fecha de evaluación"><div className="date-month"><button type="button" aria-label="Mes anterior" onClick={()=>setMonth(new Date(Date.UTC(year,index-1,1,12)))}><ChevronLeft size={16}/></button><strong>{label}</strong><button type="button" aria-label="Mes siguiente" onClick={()=>setMonth(new Date(Date.UTC(year,index+1,1,12)))}><ChevronRight size={16}/></button></div><div className="date-days">{['L','M','X','J','V','S','D'].map((day,i)=><small key={i}>{day}</small>)}{Array.from({length:grid.offset},(_,i)=><span key={'empty'+i}/>)}{Array.from({length:grid.days},(_,i)=>{const date=calendarDayISO(year,index,i+1);return <button type="button" key={date} aria-label={new Intl.DateTimeFormat('es-PE',{timeZone:HPI_TIME_ZONE,day:'numeric',month:'long',year:'numeric'}).format(new Date(Date.UTC(year,index,i+1,12)))} aria-pressed={date===value} className={(date===today?'today ':'')+(date===value?'selected':'')} onClick={()=>select(date)}>{i+1}</button>;})}</div><button type="button" className="date-today" onClick={()=>select(today)}>Hoy</button><small className="date-time-zone">Hora de Perú · UTC−05:00</small></div>}
 </div>;
}
