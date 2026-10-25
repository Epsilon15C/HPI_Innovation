// Pure projection contract shared with the worker UI; no PostgreSQL or browser dependencies.
export type OverviewReason='components'|'photos'|'observation'|'recommendation'|'classification';
export const overviewReasonLabels:Record<OverviewReason,string>={components:'Sin piezas',photos:'Sin fotos',observation:'Sin observación',recommendation:'Sin recomendación',classification:'Sin clasificación vigente'};
export type OverviewComponent={id:string;label:string;photoCount:number;hasObservation:boolean;hasRecommendation:boolean;assessment?:string;levels?:string[];stale:boolean};
export type OverviewReport={id:string;documentCode:string;revision:number;savedAt:string;editingStatus:'borrador'|'finalizado';ev:string;ot:string;cliente:string;title:string};
export type OverviewProjection=OverviewReport&{components:OverviewComponent[];arrivalPhotos:number;points:number};
export type OverviewPending=OverviewReport&{componentId:string|null;label:string;reasons:OverviewReason[];photoCount:number};
export type ReportOverview={asOf:string;counts:{reports:number;drafts:number;finalized:number;components:number;photos:number;points:number;pendingComponents:number;withoutComponents:number};recent:OverviewReport[];pending:OverviewPending[];pendingTotal:number;pendingMatching:number;pendingPage:number;pendingPages:number;limits:{recent:number;pending:number}};
export function buildReportOverview(rows:OverviewProjection[],asOf:string,query='',reason:OverviewReason|''='',page=1):ReportOverview{
 const counts={reports:rows.length,drafts:0,finalized:0,components:0,photos:0,points:0,pendingComponents:0,withoutComponents:0};
 const pending:OverviewPending[]=[],reports:OverviewReport[]=[];
 const ordered=[...rows].sort((a,b)=>b.savedAt.localeCompare(a.savedAt)||a.id.localeCompare(b.id));
 for(const row of ordered){
  const {components,arrivalPhotos,points,...report}=row;reports.push(report);counts[row.editingStatus==='finalizado'?'finalized':'drafts']++;counts.components+=components.length;counts.photos+=arrivalPhotos;counts.points+=points;
  if(!components.length){counts.withoutComponents++;pending.push({...report,componentId:null,label:'Informe',reasons:['components'],photoCount:0});}
  for(const c of components){counts.photos+=c.photoCount;const reasons:OverviewReason[]=[];
   if(!c.photoCount)reasons.push('photos');if(!c.hasObservation)reasons.push('observation');if(!c.hasRecommendation)reasons.push('recommendation');
   if(c.stale||!['good','minor','work'].includes(c.assessment||''))reasons.push('classification');
   if(reasons.length){counts.pendingComponents++;pending.push({...report,componentId:c.id,label:c.label,reasons,photoCount:c.photoCount});}
  }
 }
 const normalize=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('es');const needle=normalize(query.trim());
 const matches=(r:OverviewReport,label='')=>normalize([r.documentCode,r.ot,r.cliente,r.title,label].join(' ')).includes(needle);
 const matching=pending.filter(r=>matches(r,r.label)&&(!reason||r.reasons.includes(reason)));
 const matchedReports=new Set(ordered.filter(r=>matches(r,r.components.map(c=>c.label).join(' '))).map(r=>r.id));
 const pendingPages=Math.max(1,Math.ceil(matching.length/8)),pendingPage=Math.min(pendingPages,Number.isSafeInteger(page)&&page>0?page:1),start=(pendingPage-1)*8;
 return {asOf,counts,recent:reports.filter(r=>matchedReports.has(r.id)).slice(0,8),pending:matching.slice(start,start+8),pendingTotal:pending.length,pendingMatching:matching.length,pendingPage,pendingPages,limits:{recent:8,pending:8}};
}
