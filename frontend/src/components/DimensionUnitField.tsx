import {useState} from 'react';
const units=['mm','pulg','cm','m','µm','°','HRC','HB'];
export function DimensionUnitField({label,value,onChange,onFocus,invalid,describedBy}:{label:string;invalid?:boolean;describedBy?:string;value:string;onChange:(value:string)=>void;onFocus:()=>void}){
 const [manual,setManual]=useState(false),other=manual||!!value&&!units.includes(value);
 return <div className="dimension-unit-choice"><select aria-label={label} aria-invalid={invalid} aria-describedby={describedBy} value={other?'__other__':value} onFocus={onFocus} onChange={event=>{if(event.target.value==='__other__')setManual(true);else {setManual(false);onChange(event.target.value);}}}><option value="">Sin especificar</option>{units.map(unit=><option key={unit} value={unit}>{unit}</option>)}<option value="__other__">OTRO</option></select>{other&&<input autoFocus={manual} aria-label={label+' · OTRO'} aria-invalid={invalid} aria-describedby={describedBy} placeholder="Unidad" value={value} onFocus={onFocus} onChange={event=>onChange(event.target.value)}/>}</div>;
}
