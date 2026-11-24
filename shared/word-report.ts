import { originalReportPages } from './original-report-layout';
import { wordDimensionBlocks } from './word-dimensions';
export function wordReportPlan(report: Parameters<typeof originalReportPages>[0]) {
  const pages = originalReportPages(report),
    arrivalContinues = pages.some(
      (page) =>
        page.kind === 'cover' && page.blocks.some((block) => block.key === 'recepcionComentario'),
    );
  return pages.map((page) => ({
    ...page,
    photos:
      page.kind === 'cover' && !page.continuation && page.showArrival && report.recepcionFoto
        ? [report.recepcionFoto]
        : page.photos,
    arrivalCaption:
      page.kind === 'cover' && !page.continuation && page.showArrival
        ? arrivalContinues
          ? 'Ver continuación'
          : report.recepcionComentario
        : undefined,
    ...(page.kind === 'dimensions' && !page.continuation && !page.dimensionTable
      ? { wordDimensions: wordDimensionBlocks(report) }
      : {}),
  }));
}
