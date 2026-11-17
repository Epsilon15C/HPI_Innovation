import type {BasicPiece,AssemblyVector} from './cylinder-viewer.js';
export type InspectionPlayback={active:boolean;playing:boolean;progress:number;direction:1|-1};
export function previewTranslation(family:BasicPiece,progress:number):AssemblyVector{return ['vastago','piston'].includes(family)?[1.75*Math.max(0,Math.min(100,Number.isFinite(progress)?progress:0))/100,0,0]:[0,0,0];}
export function dragVisualOffset(from:AssemblyVector,delta:AssemblyVector):AssemblyVector{
 if([...from,...delta].some(v=>!Number.isFinite(v)))throw new Error('Desplazamiento visual inválido');
 return from.map((v,i)=>Math.max(-20,Math.min(20,v+delta[i]))) as AssemblyVector;
}
export function advancePreview(state:InspectionPlayback,seconds:number,canAnimate:boolean):InspectionPlayback{
 if(!state.active||!canAnimate)return {...state,playing:false};if(!state.playing)return {...state};
 const distance=Math.max(0,Number.isFinite(seconds)?seconds:0)*100/3;
 if(state.direction===1){const next=state.progress+distance;if(next<=100)return {...state,progress:next};const back=200-next;return {...state,progress:Math.max(0,back),direction:-1,playing:back>0};}
 const next=state.progress-distance;return {...state,progress:Math.max(0,next),playing:next>0};
}
