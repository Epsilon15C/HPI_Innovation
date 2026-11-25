import { afterEach, describe, expect, it, vi } from 'vitest';
import { dataUrlToBlob, uploadMediaAsset } from './mediaAssets';

describe('mediaAssets service', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('converts a base64 data URL into a Blob preserving MIME type and bytes', async () => {
    const pngBase64 =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l+0AAAAASUVORK5CYII=';
    const blob = dataUrlToBlob(pngBase64);
    expect(blob.type).toBe('image/png');
    expect(blob.size).toBe(68);
  });

  it('uploads a binary asset with multipart FormData and same-origin credentials', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          assetId: '11111111-1111-4111-8111-111111111111',
          sha256: 'a'.repeat(64),
          kind: 'cad_glb',
          mimeType: 'model/gltf-binary',
          filename: 'cilindro.glb',
          size: 16,
          url: '/api/local/media/11111111-1111-4111-8111-111111111111',
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const blob = new Blob([new Uint8Array([0x67, 0x6c, 0x54, 0x46])], {
      type: 'model/gltf-binary',
    });
    const uploaded = await uploadMediaAsset(blob, 'cilindro.glb', 'cad_glb');

    expect(uploaded.assetId).toBe('11111111-1111-4111-8111-111111111111');
    expect(uploaded.url).toBe('/api/local/media/11111111-1111-4111-8111-111111111111');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/local/media');
    expect(init?.method).toBe('POST');
    expect(init?.credentials).toBe('same-origin');
    expect(init?.body).toBeInstanceOf(FormData);
    expect((init?.body as FormData).get('kind')).toBe('cad_glb');
  });

  it('propagates API error message when upload fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ error: 'Formato inválido' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    await expect(uploadMediaAsset(new Blob(['bad']), 'bad.glb', 'cad_glb')).rejects.toThrow(
      'Formato inválido',
    );
  });
});
