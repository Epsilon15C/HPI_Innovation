import {useState,type FormEvent} from 'react';
import {LockKeyhole,ArrowRight} from 'lucide-react';
import {clientAccessCode} from '../../../shared/client-access';
export function ClientAccessGate({busy,error,onAccess}:{busy:boolean;error:string;onAccess:(code:string)=>void}){
 const [code,setCode]=useState(''),[invalid,setInvalid]=useState('');
 function submit(event:FormEvent){event.preventDefault();const value=clientAccessCode(code);if(!value){setInvalid('Pega la clave completa que te envió HPI.');return;}setInvalid('');setCode('');onAccess(value);}
 return <main className="client-access"><div className="client-access-icon"><LockKeyhole size={25} aria-hidden="true"/></div><h1>Tu informe, en privado</h1><p>Ingresa la clave que recibiste de HPI.</p><form onSubmit={submit}><label htmlFor="delivery-access-code">Clave de acceso</label><input id="delivery-access-code" type="password" autoComplete="off" spellCheck={false} value={code} disabled={busy} onChange={event=>{setCode(event.target.value);setInvalid('');}} aria-describedby={invalid||error?'delivery-access-error':undefined} aria-invalid={!!invalid} placeholder="Pega tu clave aquí" required/>{(invalid||error)&&<p id="delivery-access-error" role="alert">{invalid||error}</p>}<button type="submit" className="primary" disabled={busy}>{busy?'Abriendo informe…':'Ver mi informe'}<ArrowRight size={17} aria-hidden="true"/></button></form><small>Podrás explorar las piezas, ver las fotos y descargar el PDF.</small></main>;
}
