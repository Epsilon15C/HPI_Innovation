import type { Evaluation } from '../types/hpi';
import { prepareReportPhotos } from '../utils/photoOrientation';
export type SavedReportRow = {
  id: string;
  documentCode: string;
  revision: number;
  savedAt: string;
  sha256: string;
  editingStatus: 'borrador' | 'finalizado';
  ot: string;
  cliente: string;
  descripcion: string;
};
export type SaveReceipt = {
  id: string;
  documentCode: string;
  revision: number;
  savedAt: string;
  sha256: string;
  editingStatus: 'borrador' | 'finalizado';
};
const base = '/api/local/saved-evaluations';
export class SavedReportApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}
export type DeleteSavedReportReceipt = {
  id: string;
  documentCode: string;
  revision: number;
  deletedAt?: string;
};
async function responseJson(response: Response) {
  const body = await response.json().catch(() => null);
  if (!response.ok)
    throw new SavedReportApiError(
      body?.error || 'No se pudo completar la operación',
      response.status,
    );
  return body;
}
export async function deleteSavedReport(item: {
  id: string;
  revision: number;
}): Promise<DeleteSavedReportReceipt> {
  return responseJson(
    await fetch(base + '/' + encodeURIComponent(item.id), {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ expectedRevision: item.revision }),
      signal: AbortSignal.timeout(20000),
    }),
  );
}
export async function listSavedReports(): Promise<SavedReportRow[]> {
  return responseJson(await fetch(base, { signal: AbortSignal.timeout(10000) }));
}
export async function fetchNextDocumentCode(): Promise<string> {
  const data = await responseJson(
    await fetch(`${base}/next-code`, { signal: AbortSignal.timeout(10000) }),
  );
  return data.nextCode;
}
export async function readSavedReport(id: string): Promise<Evaluation> {
  const row = await responseJson(
    await fetch(base + '/' + encodeURIComponent(id), { signal: AbortSignal.timeout(20000) }),
  );
  return prepareReportPhotos({
    ...row.content,
    documentCode: row.documentCode,
    savedRevision: row.revision,
    savedAt: row.savedAt,
    savedEditingStatus: row.editingStatus,
  });
}
export async function changeSavedReportState(
  item: { id: string; revision: number },
  state: 'borrador' | 'finalizado',
): Promise<SaveReceipt> {
  return responseJson(
    await fetch(
      base + '/' + encodeURIComponent(item.id) + (state === 'finalizado' ? '/finalize' : '/reopen'),
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ expectedRevision: item.revision }),
        signal: AbortSignal.timeout(20000),
      },
    ),
  );
}
export async function saveReport(report: Evaluation): Promise<SaveReceipt> {
  const content = JSON.parse(JSON.stringify(report));
  delete content.savedRevision;
  delete content.savedAt;
  delete content.savedEditingStatus;
  delete content.documentCode;
  delete content.componentes;
  delete content.formatCode;
  delete content.formatDate;
  delete content.nombreOt;
  delete content.workOrderNameGenerated;
  delete content.ev;
  const photos = [
    content.recepcionFoto,
    ...content.componentesEvaluados.flatMap((component: any) => component.fotos),
    ...(content.galeriaFotos || []),
  ].filter(Boolean);
  for (const photo of photos) {
    if (
      photo.dataUrl.startsWith('data:image/') ||
      /^\/api\/local\/media\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        photo.dataUrl,
      )
    )
      continue;
    const url = new URL(photo.dataUrl, location.origin);
    if (url.origin !== location.origin || !url.pathname.startsWith('/api/local/'))
      throw new Error('La fotografía debe pertenecer al informe local');
    const response = await fetch(url);
    if (!response.ok) throw new Error('No se pudo guardar una fotografía');
    const blob = await response.blob();
    photo.dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('No se pudo leer una fotografía'));
      reader.readAsDataURL(blob);
    });
  }
  return responseJson(
    await fetch(base + '/' + encodeURIComponent(report.id), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ expectedRevision: report.savedRevision || 0, content }),
      signal: AbortSignal.timeout(30000),
    }),
  );
}
