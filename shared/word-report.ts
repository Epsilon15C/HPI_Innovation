import {originalReportPages} from './original-report-layout';
import {wordDimensionBlocks} from './word-dimensions';
export function wordReportPlan(report:Parameters<typeof originalReportPages>[0]){
 return originalReportPages(report).map(page=>({...page,photos:page.kind==='cover'&&!page.continuation&&report.recepcionFoto?[report.recepcionFoto]:page.photos,...(page.kind==='dimensions'&&!page.continuation&&!page.dimensionTable?{wordDimensions:wordDimensionBlocks(report)}:{})}));
}
