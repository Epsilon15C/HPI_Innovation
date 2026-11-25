import type { Evaluation } from '../types/hpi';

export interface ReportFile {
  id: string;
  code: string;
  reportId: string;
  revision: number;
  format: 'docx' | 'pdf';
  filename: string;
  sha256: string;
  size: number;
  createdAt: string;
}

export const reportFileUrl = (id: string) => '/api/local/files/' + encodeURIComponent(id);

export async function listReportFiles(id: string): Promise<ReportFile[]> {
  const response = await fetch('/api/local/saved-evaluations/' + encodeURIComponent(id) + '/files');
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'No se pudieron cargar los archivos');
  return data;
}

export async function prepareReportDownload(
  report: Evaluation,
  blob: Blob,
  format: 'docx' | 'pdf',
): Promise<{ url: string; name: string; code: string; archived: boolean }> {
  if (blob.size > 30 * 1024 * 1024) {
    throw new Error('El archivo supera 30 MiB. Reduce el tamaño antes de subirlo.');
  }

  let revision = report.savedRevision;
  if (!revision && report.id) {
    try {
      const res = await fetch('/api/local/saved-evaluations/' + encodeURIComponent(report.id));
      if (res.ok) {
        const row = await res.json();
        if (row && typeof row.revision === 'number') {
          revision = row.revision;
        }
      }
    } catch {}
  }

  if (report.id && revision) {
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const res = String(reader.result || '');
        const commaIdx = res.indexOf(',');
        resolve(commaIdx >= 0 ? res.slice(commaIdx + 1) : res);
      };
      reader.onerror = () => reject(new Error('No se pudo preparar el archivo'));
      reader.readAsDataURL(blob);
    });

    const response = await fetch(
      '/api/local/saved-evaluations/' + encodeURIComponent(report.id) + '/files',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ expectedRevision: revision, format, base64 }),
        signal: AbortSignal.timeout(120000),
      },
    );

    const file = (await response.json()) as ReportFile & { error?: string };
    if (!response.ok) {
      throw new Error(file.error || 'No se confirmó el archivo en el servidor. Puedes reintentar.');
    }
    return { url: reportFileUrl(file.id), name: file.filename, code: file.code, archived: true };
  }

  const slug = (value: string) =>
    value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 40) || 'pendiente';
  return {
    url: URL.createObjectURL(blob),
    name: `Informe_OT-${slug(report.ot)}_${slug(report.documentCode || report.id)}_sin-guardar.${format}`,
    code: '',
    archived: false,
  };
}

export function triggerReportDownload(url: string, name: string) {
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
}
