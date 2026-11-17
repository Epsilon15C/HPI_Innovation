import {motionEase,sceneTransitionPolicy} from './report-motion.js';
import {assemblyStepProgress} from './inspection-journey.js';
import {studioEntryDuration,studioEntrySeparation} from './studio-playback.js';
export type ChapterMotion={id:string;partId:string;assembly:boolean};
export const chapterNavigationDuration=sceneTransitionPolicy({first:false,reduced:false,active:true,hidden:false}).duration;
export function chapterPartState(partId:string,chapter:ChapterMotion){const active=chapter.assembly||partId===chapter.partId;return {alpha:active?1:0,separation:active?0:studioEntrySeparation};}
export function chapterTotalDuration(assembly:boolean){return chapterNavigationDuration+(assembly?studioEntryDuration:0);}
export function chapterFrame(elapsed:number,index:number,count:number,assembly:boolean,instant=false){
 if(instant)return {open:1,close:1,alpha:1,complete:true};
 const open=motionEase(elapsed,chapterNavigationDuration),close=assembly?assemblyStepProgress(elapsed-chapterNavigationDuration,index,count):open;
 return {open,close,alpha:open,complete:elapsed>=chapterTotalDuration(assembly)};
}
/** Evaluate from the captured current pose; retargeting never restarts at an old chapter origin. */
export function chapterPosition(from:number[],spread:number[],to:number[],frame:ReturnType<typeof chapterFrame>,assembly:boolean){
 return from.map((value,i)=>assembly?(value+(spread[i]-value)*frame.open)*(1-frame.close)+to[i]*frame.close:value+(to[i]-value)*frame.close);
}
