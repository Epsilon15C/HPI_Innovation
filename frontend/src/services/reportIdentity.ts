export type IdentitySource={id:string;ev:string;documentCode?:string;savedRevision?:number;editingStatus?:'borrador'|'finalizado';savedEditingStatus?:'borrador'|'finalizado'};
export type ReportIdentity={primary:string;secondary:string;persisted:boolean;editingStatus?:'borrador'|'finalizado'};
export function reportIdentity(report:IdentitySource,saved:readonly IdentitySource[]=[],peers:readonly IdentitySource[]=[]):ReportIdentity{
 const found=saved.find(row=>row.id===report.id),code=found?.documentCode||report.documentCode,editingStatus=found?.editingStatus||report.savedEditingStatus;
 const state=editingStatus?{editingStatus}:{};
 if(code)return {primary:code,secondary:report.ev===code?'':report.ev,persisted:true,...state};
 const collision=[...saved,...peers].some(row=>row.id!==report.id&&row.ev===report.ev);
 return {primary:report.ev||'Borrador',secondary:(report.savedRevision?'Código pendiente':'Sin guardar')+(collision?' · '+report.id.slice(0,8):''),persisted:false,...state};
}
export function reportListStatus(report:{estado:string;savedEditingStatus?:'borrador'|'finalizado'},identity?:ReportIdentity):string{return (identity?.editingStatus||report.savedEditingStatus)==='finalizado'?'Finalizado':report.estado;}
