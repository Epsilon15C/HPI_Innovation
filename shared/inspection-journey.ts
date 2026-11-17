import {motionEase} from './report-motion.js';
import {studioEntryDuration} from './studio-playback.js';
export type JourneyPart={id:string;label:string};
export function inspectionJourney(parts:JourneyPart[]){return parts.length?[...parts.map(p=>({id:'part:'+p.id,partId:p.id,label:p.label,final:false})),{id:'assembly',partId:'',label:'Montaje final',final:true}]:[];}
export function cameraScope(visible:string[],selected:string,focus:boolean,dimensions:boolean){return (focus||dimensions)&&visible.includes(selected)?visible.filter(id=>id===selected):visible;}
export function assemblyStepProgress(elapsed:number,index:number,count:number,reduced=false){const delay=count>1?Math.max(0,Math.min(count-1,index))/(count-1)*500:0;return motionEase(elapsed-delay,studioEntryDuration-500,reduced);}
