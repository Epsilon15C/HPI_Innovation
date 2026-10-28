/** Playback identity uses the actual delivered document, never its generic projection id. */
export const studioEntryDuration=1800;
export const studioEntrySeparation=42;
type StudioReport={id?:string;documentCode?:string;savedRevision?:number;revision?:number;ot?:string};
export function studioEntryKey(report:StudioReport){
 return JSON.stringify([report.documentCode||report.id||'',report.savedRevision??report.revision??0,report.ot||'']);
}
/** Client exploration belongs to one delivered version; editing must keep its session. */
export function studioViewerSessionKey(presentation:'client'|undefined,report:StudioReport){
 return presentation==='client'?'client:'+studioEntryKey(report):'worker';
}
export function studioSeparationLabel(value:number){
 return value===0?'Ensamblado':value===100?'Separado':`Separación ${value} %`;
}
export function studioEntryPolicy({seen,replay,reduced,active}:{seen:boolean;replay:number;reduced:boolean;active:boolean}){
 return !reduced&&active&&(!seen||replay>0);
}
