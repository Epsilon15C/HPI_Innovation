import {originalReportPages} from './original-report-layout';
export function wordReportPlan(report:Parameters<typeof originalReportPages>[0]){
 return originalReportPages(report).map(page=>({...page,photos:page.kind==='cover'&&!page.continuation&&report.recepcionFoto?[report.recepcionFoto]:page.photos}));
}
