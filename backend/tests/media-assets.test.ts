import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { buildApp } from '../src/local/app.js';
import { migrate, pool } from '../src/local/store.js';
import { passwordHash } from '../src/local/worker-auth.js';

const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l+0AAAAASUVORK5CYII=',
  'base64',
);

const PNG_ALT = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

function makeMinimalGlb(label: string): Buffer {
  const jsonText = JSON.stringify({ asset: { version: '2.0', generator: label } });
  const pad = (4 - (Buffer.byteLength(jsonText) % 4)) % 4;
  const jsonBuf = Buffer.from(jsonText + ' '.repeat(pad), 'utf8');
  const totalLength = 12 + 8 + jsonBuf.length;
  const header = Buffer.alloc(12);
  header.write('glTF', 0, 4, 'ascii');
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLength, 8);
  const chunkHeader = Buffer.alloc(8);
  chunkHeader.writeUInt32LE(jsonBuf.length, 0);
  chunkHeader.writeUInt32LE(0x4e4f534a, 4); // JSON
  return Buffer.concat([header, chunkHeader, jsonBuf]);
}

function buildMultipart(
  filename: string,
  contentType: string,
  bytes: Buffer,
  kind?: string,
): { payload: Buffer; boundary: string } {
  const boundary = '----HpiMediaBoundary' + randomBytes(6).toString('hex');
  const parts: Buffer[] = [];
  if (kind) {
    parts.push(
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="kind"\r\n\r\n${kind}\r\n`,
      ),
    );
  }
  parts.push(
    Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: ${contentType}\r\n\r\n`,
    ),
  );
  parts.push(bytes);
  parts.push(Buffer.from(`\r\n--${boundary}--\r\n`));
  return { payload: Buffer.concat(parts), boundary };
}

test('051 · Activos binarios deduplicados en local_hpi.media_assets (taller, entregas y portal)', async (t) => {
  assert.ok(
    process.env.DATABASE_URL?.endsWith('/hpi_test'),
    'Usar únicamente la base aislada hpi_test',
  );
  await migrate();

  const salt = 'b'.repeat(64);
  const config = {
    username: 'worker-media',
    salt,
    hash: (await passwordHash('secret-media-test', salt)).toString('hex'),
    publicBaseUrl: 'http://127.0.0.1:5183',
  };
  const app = buildApp({ auth: config } as any);

  try {
    const req = (method: string, url: string, payload?: any, cookie?: string) =>
      app.inject({ method: method as any, url, payload, headers: cookie ? { cookie } : {} });

    const login = await req('POST', '/api/auth/login', {
      username: config.username,
      password: 'secret-media-test',
    });
    assert.equal(login.statusCode, 200);
    const workerCookie = String(login.headers['set-cookie']).split(';')[0];

    const uploadMedia = (filename: string, contentType: string, bytes: Buffer, kind?: string) => {
      const { payload, boundary } = buildMultipart(filename, contentType, bytes, kind);
      return app.inject({
        method: 'POST',
        url: '/api/local/media',
        payload,
        headers: {
          cookie: workerCookie,
          'content-type': `multipart/form-data; boundary=${boundary}`,
        },
      });
    };

    const glbA = makeMinimalGlb('cilindro-A-' + randomUUID());
    const glbB = makeMinimalGlb('cilindro-B-' + randomUUID());

    await t.test('1. Subida deduplicada por sha256 y validación por magic bytes', async () => {
      // Unauthenticated upload must fail with 401
      const { payload, boundary } = buildMultipart('foto.png', 'image/png', PNG_1X1, 'photo');
      const unauth = await app.inject({
        method: 'POST',
        url: '/api/local/media',
        payload,
        headers: { 'content-type': `multipart/form-data; boundary=${boundary}` },
      });
      assert.equal(unauth.statusCode, 401);

      // Invalid magic bytes rejected
      const fakeGlb = await uploadMedia(
        'fake.glb',
        'model/gltf-binary',
        Buffer.from('NOT-A-GLB-FILE'),
        'cad_glb',
      );
      assert.equal(fakeGlb.statusCode, 400);

      const fakePng = await uploadMedia(
        'fake.png',
        'image/png',
        Buffer.from('<html>not-an-image</html>'),
        'photo',
      );
      assert.equal(fakePng.statusCode, 400);

      // Upload GLB first time -> 201, second time -> 200 with same assetId
      const glbRes1 = await uploadMedia('cilindro.glb', 'model/gltf-binary', glbA, 'cad_glb');
      assert.equal(glbRes1.statusCode, 201, glbRes1.body);
      const glbMeta1 = glbRes1.json();
      assert.equal(glbMeta1.sha256, createHash('sha256').update(glbA).digest('hex'));
      assert.equal(glbMeta1.kind, 'cad_glb');
      assert.equal(glbMeta1.mimeType, 'model/gltf-binary');
      assert.equal(glbMeta1.size, glbA.length);
      assert.equal(glbMeta1.url, `/api/local/media/${glbMeta1.assetId}`);

      const glbRes2 = await uploadMedia('copia.glb', 'model/gltf-binary', glbA, 'cad_glb');
      assert.equal(glbRes2.statusCode, 200, glbRes2.body);
      assert.equal(glbRes2.json().assetId, glbMeta1.assetId);

      const countRow = (
        await pool.query('SELECT count(*)::int AS n FROM local_hpi.media_assets WHERE sha256=$1', [
          glbMeta1.sha256,
        ])
      ).rows[0];
      assert.equal(countRow.n, 1);

      // Worker download returns exact bytes; unauthenticated returns 401
      const dlUnauth = await req('GET', glbMeta1.url);
      assert.equal(dlUnauth.statusCode, 401);

      const dlWorker = await req('GET', glbMeta1.url, undefined, workerCookie);
      assert.equal(dlWorker.statusCode, 200);
      assert.equal(dlWorker.headers['content-type'], 'model/gltf-binary');
      assert.equal(dlWorker.headers['etag'], `"${glbMeta1.sha256}"`);
      assert.deepEqual(dlWorker.rawPayload, glbA);

      // Immutability trigger blocks UPDATE and DELETE
      await assert.rejects(
        pool.query("UPDATE local_hpi.media_assets SET filename='hack.glb' WHERE id=$1", [
          glbMeta1.assetId,
        ]),
        /inmutables/i,
      );
      await assert.rejects(
        pool.query('DELETE FROM local_hpi.media_assets WHERE id=$1', [glbMeta1.assetId]),
        /inmutables/i,
      );
    });

    await t.test(
      '2. Persistencia sin Base64 en JSONB, aislamiento en entregas y portal de cliente',
      async () => {
        const photoUploadA = (
          await uploadMedia('recepcion-a.png', 'image/png', PNG_1X1, 'photo')
        ).json();
        const glbUploadA = (
          await uploadMedia('ensamble-a.glb', 'model/gltf-binary', glbA, 'cad_glb')
        ).json();
        const glbUploadB = (
          await uploadMedia('ensamble-b.glb', 'model/gltf-binary', glbB, 'cad_glb')
        ).json();

        const reportAId = 'media-rep-a-' + randomUUID();
        const reportBId = 'media-rep-b-' + randomUUID();
        const inlinePngDataUrl = `data:image/png;base64,${PNG_ALT.toString('base64')}`;

        // Report A: mix of pre-uploaded asset references AND one inline base64 component photo
        const contentA = {
          id: reportAId,
          ot: 'OT-MEDIA-A',
          cliente: 'Cliente Media A',
          fecha: '2026-11-24',
          recepcionFoto: {
            id: 'rec-a',
            nombre: 'recepcion-a.png',
            assetId: photoUploadA.assetId,
            sha256: photoUploadA.sha256,
            mimeType: 'image/png',
            size: photoUploadA.size,
            dataUrl: photoUploadA.url,
          },
          componentesEvaluados: [
            {
              id: 'comp-1',
              tipo: 'Cilindro / camisa',
              fotos: [
                {
                  id: 'f-inline',
                  nombre: 'inline.png',
                  dataUrl: inlinePngDataUrl,
                },
              ],
              comentario: 'Desgaste superficial',
              recomendacion: 'Bruñido interior',
            },
          ],
          cadModel: {
            assetId: glbUploadA.assetId,
            filename: 'ensamble-a.glb',
            sha256: glbUploadA.sha256,
            size: glbUploadA.size,
            mimeType: 'model/gltf-binary',
            fileUrl: glbUploadA.url,
            software: 'Autodesk Inventor',
          },
          repuestos: [],
          trabajos: ['Bruñido'],
          conclusiones: ['Apto tras recuperación'],
        };

        const putA = await req(
          'PUT',
          `/api/local/saved-evaluations/${reportAId}`,
          { expectedRevision: 0, content: contentA },
          workerCookie,
        );
        assert.equal(putA.statusCode, 200, putA.body);

        // Save revision 2 -> still zero Base64 in saved_evaluations AND saved_evaluation_versions
        const putA2 = await req(
          'PUT',
          `/api/local/saved-evaluations/${reportAId}`,
          { expectedRevision: 1, content: { ...contentA, conclusiones: ['Conclusión v2'] } },
          workerCookie,
        );
        assert.equal(putA2.statusCode, 200, putA2.body);

        const storedRow = (
          await pool.query('SELECT content FROM local_hpi.saved_evaluations WHERE id=$1', [
            reportAId,
          ])
        ).rows[0];
        const rawJson = JSON.stringify(storedRow.content);
        assert.ok(!rawJson.includes('data:image/'), 'saved_evaluations no debe guardar Base64');
        assert.ok(
          !rawJson.includes('data:model/'),
          'saved_evaluations no debe guardar .glb Base64',
        );
        assert.equal(storedRow.content.cadModel.assetId, glbUploadA.assetId);
        assert.equal(storedRow.content.cadModel.dataUrl, undefined);

        const inlinePhotoAssetId = storedRow.content.componentesEvaluados[0].fotos[0].assetId;
        assert.match(inlinePhotoAssetId, /^[0-9a-f-]{36}$/);
        assert.equal(
          storedRow.content.componentesEvaluados[0].fotos[0].dataUrl,
          `/api/local/media/${inlinePhotoAssetId}`,
        );

        const versions = (
          await pool.query(
            'SELECT content FROM local_hpi.saved_evaluation_versions WHERE id=$1 ORDER BY revision',
            [reportAId],
          )
        ).rows;
        assert.equal(versions.length, 2);
        for (const v of versions) {
          assert.ok(!JSON.stringify(v.content).includes('data:image/'));
        }

        // Report B with glbB (must remain isolated from Delivery A)
        const contentB = {
          id: reportBId,
          ot: 'OT-MEDIA-B',
          cliente: 'Cliente Media B',
          fecha: '2026-11-24',
          recepcionFoto: null,
          componentesEvaluados: [],
          cadModel: {
            assetId: glbUploadB.assetId,
            filename: 'ensamble-b.glb',
            sha256: glbUploadB.sha256,
            size: glbUploadB.size,
            mimeType: 'model/gltf-binary',
            fileUrl: glbUploadB.url,
          },
          repuestos: [],
          trabajos: [],
          conclusiones: ['Solo B'],
        };
        assert.equal(
          (
            await req(
              'PUT',
              `/api/local/saved-evaluations/${reportBId}`,
              { expectedRevision: 0, content: contentB },
              workerCookie,
            )
          ).statusCode,
          200,
        );

        // Finalize A, attach PDF, create delivery A
        const finA = (
          await req(
            'POST',
            `/api/local/saved-evaluations/${reportAId}/finalize`,
            { expectedRevision: 2 },
            workerCookie,
          )
        ).json();
        const pdfBytes = Buffer.from('%PDF-1.4\nMedia Assets QA');
        const pdfA = (
          await req(
            'POST',
            `/api/local/saved-evaluations/${reportAId}/files`,
            { expectedRevision: finA.revision, format: 'pdf', base64: pdfBytes.toString('base64') },
            workerCookie,
          )
        ).json();
        const tokenA = randomBytes(32).toString('base64url');
        const deliveryA = (
          await req(
            'POST',
            `/api/local/saved-evaluations/${reportAId}/deliveries`,
            {
              expectedRevision: finA.revision,
              pdfId: pdfA.id,
              token: tokenA,
              requestKey: randomUUID(),
              expiresDays: 7,
            },
            workerCookie,
          )
        ).json();

        // Projection stored in client_deliveries must contain NO Base64
        const storedDelivery = (
          await pool.query('SELECT projection FROM local_hpi.client_deliveries WHERE id=$1', [
            deliveryA.id,
          ])
        ).rows[0];
        assert.ok(!JSON.stringify(storedDelivery.projection).includes('data:image/'));
        assert.ok(!JSON.stringify(storedDelivery.projection).includes('data:model/'));

        // Exchange client session for Delivery A
        const sessionA = await req('POST', '/api/client/session', { token: tokenA });
        assert.equal(sessionA.statusCode, 200);
        const clientCookieA = String(sessionA.headers['set-cookie']).split(';')[0];

        const clientReport = (
          await req('GET', `/api/client/${deliveryA.id}/report`, undefined, clientCookieA)
        ).json();
        assert.equal(
          clientReport.report.recepcionFoto.dataUrl,
          `/api/client/${deliveryA.id}/media/${photoUploadA.assetId}`,
        );
        assert.equal(
          clientReport.report.componentesEvaluados[0].fotos[0].dataUrl,
          `/api/client/${deliveryA.id}/media/${inlinePhotoAssetId}`,
        );
        assert.equal(
          clientReport.report.cadModel.fileUrl,
          `/api/client/${deliveryA.id}/media/${glbUploadA.assetId}`,
        );

        // Client A can download its own photo and .glb
        const cPhoto = await req(
          'GET',
          clientReport.report.recepcionFoto.dataUrl,
          undefined,
          clientCookieA,
        );
        assert.equal(cPhoto.statusCode, 200);
        assert.deepEqual(cPhoto.rawPayload, PNG_1X1);

        const cGlb = await req(
          'GET',
          clientReport.report.cadModel.fileUrl,
          undefined,
          clientCookieA,
        );
        assert.equal(cGlb.statusCode, 200);
        assert.equal(cGlb.headers['content-type'], 'model/gltf-binary');
        assert.deepEqual(cGlb.rawPayload, glbA);

        // Client A CANNOT download glbB belonging to Report B -> 404
        const cForeign = await req(
          'GET',
          `/api/client/${deliveryA.id}/media/${glbUploadB.assetId}`,
          undefined,
          clientCookieA,
        );
        assert.equal(cForeign.statusCode, 404);

        // Attach Delivery A to a customer portal and test portal media route + isolation
        const customerId = randomUUID();
        await pool.query('INSERT INTO local_hpi.customers(id,data) VALUES($1,$2)', [
          customerId,
          { name: 'Cliente Portal Media', ruc: '', address: '', contacts: [] },
        ]);
        const portalLinkBind = (
          await req(
            'POST',
            `/api/local/deliveries/${deliveryA.id}/portal`,
            { customerId },
            workerCookie,
          )
        ).json();
        const portalToken = randomBytes(32).toString('base64url');
        assert.equal(
          (
            await req(
              'POST',
              `/api/local/client-portals/${portalLinkBind.portalId}/links`,
              { token: portalToken, requestKey: randomUUID(), expiresDays: 7 },
              workerCookie,
            )
          ).statusCode,
          201,
        );
        const portalSession = await req('POST', '/api/client-portal/session', {
          token: portalToken,
        });
        assert.equal(portalSession.statusCode, 200);
        const portalCookie = String(portalSession.headers['set-cookie']).split(';')[0];

        const portalReport = (
          await req(
            'GET',
            `/api/client-portal/${portalLinkBind.portalId}/deliveries/${deliveryA.id}/report`,
            undefined,
            portalCookie,
          )
        ).json();
        assert.equal(
          portalReport.report.cadModel.fileUrl,
          `/api/client-portal/${portalLinkBind.portalId}/deliveries/${deliveryA.id}/media/${glbUploadA.assetId}`,
        );
        const pGlb = await req(
          'GET',
          portalReport.report.cadModel.fileUrl,
          undefined,
          portalCookie,
        );
        assert.equal(pGlb.statusCode, 200);
        assert.deepEqual(pGlb.rawPayload, glbA);

        const pForeign = await req(
          'GET',
          `/api/client-portal/${portalLinkBind.portalId}/deliveries/${deliveryA.id}/media/${glbUploadB.assetId}`,
          undefined,
          portalCookie,
        );
        assert.equal(pForeign.statusCode, 404);

        // Revoking Delivery A immediately blocks direct & portal media access
        assert.equal(
          (
            await req(
              'POST',
              `/api/local/deliveries/${deliveryA.id}/revoke`,
              undefined,
              workerCookie,
            )
          ).statusCode,
          200,
        );
        assert.equal(
          (await req('GET', clientReport.report.cadModel.fileUrl, undefined, clientCookieA))
            .statusCode,
          404,
        );
        assert.equal(
          (await req('GET', portalReport.report.cadModel.fileUrl, undefined, portalCookie))
            .statusCode,
          404,
        );
      },
    );
  } finally {
    await app.close();
    await pool.end();
  }
});
