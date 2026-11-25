import { afterEach, describe, expect, it, vi } from 'vitest';
import { saveReport } from './savedReports';
import { makeEvaluation } from '../test/fixtures';

describe('saveReport con referencias /api/local/media/:id (SDD 051)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('conserva /api/local/media/:id sin descargarlo ni convertirlo a Base64', async () => {
    const assetId = '23fad5f8-72f8-45c8-b10d-82fd5da61056';
    const mediaUrl = `/api/local/media/${assetId}`;
    const report = makeEvaluation({
      id: 'ev-media-ref',
      componentesEvaluados: [
        {
          id: 'comp-1',
          tipo: 'Camisa',
          categoria: 'Principales',
          fotos: [
            {
              id: 'gal-1',
              nombre: 'cap17.png',
              assetId,
              dataUrl: mediaUrl,
              rotation: 0,
              orientationMode: 'auto',
            },
          ],
          comentario: '',
          recomendacion: '',
        },
      ],
    });

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        id: 'ev-media-ref',
        documentCode: 'INF-000001',
        revision: 1,
        savedAt: '2026-11-25T11:50:00Z',
        sha256: 'a'.repeat(64),
        editingStatus: 'borrador',
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await saveReport(report);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/local/saved-evaluations/ev-media-ref');
    const sent = JSON.parse(init.body as string);
    expect(sent.content.componentesEvaluados[0].fotos[0].assetId).toBe(assetId);
    expect(sent.content.componentesEvaluados[0].fotos[0].dataUrl).toBe(mediaUrl);
  });
});
