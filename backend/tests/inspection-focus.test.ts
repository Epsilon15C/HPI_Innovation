import test from 'node:test';
import assert from 'node:assert/strict';
import {focusInspectionTarget} from '../../frontend/src/components/inspectionFocus.js';

function targetRecorder(){
 const events:unknown[]=[];
 return {events,target:{
  focus:(options:{preventScroll?:boolean})=>{events.push(['focus',options]);},
  scrollIntoView:(options:{behavior?:string;block?:string})=>{events.push(['scroll',options]);},
 }};
}

test('R182 el salto al destino lleva el foco antes del desplazamiento suave',()=>{
 const {target,events}=targetRecorder();
 focusInspectionTarget(target,false);
 assert.deepEqual(events,[['focus',{preventScroll:true}],['scroll',{behavior:'smooth',block:'start'}]]);
});

test('R182 movimiento reducido conserva foco y evita el desplazamiento animado',()=>{
 const {target,events}=targetRecorder();
 focusInspectionTarget(target,true);
 assert.deepEqual(events,[['focus',{preventScroll:true}],['scroll',{behavior:'auto',block:'start'}]]);
});

test('R182 un destino desmontado no produce un error',()=>{
 assert.doesNotThrow(()=>focusInspectionTarget(null,false));
 assert.doesNotThrow(()=>focusInspectionTarget(null,true));
});
