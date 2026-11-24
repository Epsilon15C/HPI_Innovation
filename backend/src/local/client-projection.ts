import { extractAssetIdFromRef, LOCAL_MEDIA_URL_REGEX } from './media-assets.js';

const pick = (value: any, keys: string[]) =>
  Object.fromEntries(
    keys.filter((k) => value?.[k] !== undefined).map((k) => [k, structuredClone(value[k])]),
  );
function photo(value: any) {
  if (!value) return null;
  const assetId = extractAssetIdFromRef(value);
  if (assetId) {
    if (value.mimeType === 'image/svg+xml') {
      throw Object.assign(new Error('Guarda fotografías JPEG/PNG antes de compartir'), {
        statusCode: 400,
      });
    }
    if (
      value.dataUrl !== undefined &&
      (typeof value.dataUrl !== 'string' || !LOCAL_MEDIA_URL_REGEX.test(value.dataUrl))
    ) {
      throw Object.assign(new Error('Guarda fotografías JPEG/PNG antes de compartir'), {
        statusCode: 400,
      });
    }
    return {
      ...pick(value, [
        'id',
        'nombre',
        'assetId',
        'sha256',
        'mimeType',
        'size',
        'rotation',
        'orientationMode',
        'naturalWidth',
        'naturalHeight',
      ]),
      assetId,
      dataUrl: `/api/local/media/${assetId}`,
    };
  }
  if (
    typeof value.dataUrl !== 'string' ||
    !/^data:image\/(png|jpeg);base64,[a-zA-Z0-9+/=\r\n]+$/.test(value.dataUrl)
  )
    throw Object.assign(new Error('Guarda fotografías JPEG/PNG antes de compartir'), {
      statusCode: 400,
    });
  return pick(value, [
    'id',
    'nombre',
    'dataUrl',
    'rotation',
    'orientationMode',
    'naturalWidth',
    'naturalHeight',
  ]);
}
export function clientProjection(
  content: any,
  metadata: { documentCode: string; revision: number },
): any {
  const out = pick(content, [
    'ot',
    'cil',
    'cliente',
    'fecha',
    'atencion',
    'referencia',
    'guia',
    'descripcion',
    'modelo',
    'marca',
    'aplicacion',
    'serie',
    'parte',
    'horas',
    'tipoCilindro',
    'numeroEtapas',
    'maquinaDescripcion',
    'maquinaModelo',
    'maquinaMarca',
    'maquinaSerie',
    'maquinaReferencia',
    'horometro',
    'recepcionComentario',
    'dimensiones',
    'dimensionUnits',
  ]);
  Object.assign(out, {
    id: 'entrega',
    documentCode: metadata.documentCode,
    savedRevision: metadata.revision,
    savedEditingStatus: 'finalizado',
    estado: content.estado || 'Borrador',
    revision: content.revision || 1,
    docx: '',
    pdf: '',
    motivo: '',
    emitidos: [],
    recepcionFoto: photo(content.recepcionFoto),
    componentesEvaluados: (content.componentesEvaluados || []).map((c: any) => ({
      ...pick(c, [
        'id',
        'tipo',
        'categoria',
        'posicion',
        'comentario',
        'recomendacion',
        'numeroParte',
        'material',
        'cantidad',
        'estadoGeneral',
        'workAssessment',
        'workAssessments',
        'mediciones',
      ]),
      fotos: (c.fotos || []).map(photo),
    })),
    repuestos: (content.repuestos || []).map((s: any) =>
      pick(s, ['item', 'np', 'descripcion', 'cantidad']),
    ),
    trabajos: [...(content.trabajos || [])],
    conclusiones: [...(content.conclusiones || [])],
  });
  if (content.assemblyView)
    out.assemblyView = {
      ...pick(content.assemblyView, ['schemaVersion', 'modelVersion']),
      parts: content.assemblyView.parts.map((p: any) =>
        pick(p, ['id', 'componentId', 'family', 'label', 'offset']),
      ),
      points: content.assemblyView.points.map((p: any) => ({
        ...pick(p, [
          'id',
          'partId',
          'position',
          'photoIds',
          'observation',
          'workAssessment',
          'workAssessments',
        ]),
        ...(p.photoViews
          ? {
              photoViews: p.photoViews.map((v: any) => ({
                photoId: v.photoId,
                recipe: {
                  version: 1,
                  ...(v.recipe.source
                    ? { source: pick(v.recipe.source, ['id', 'name', 'rotation']) }
                    : {}),
                  ...(v.recipe.roi
                    ? { roi: pick(v.recipe.roi, ['x', 'y', 'width', 'height']) }
                    : {}),
                  steps: v.recipe.steps.map((s: any) =>
                    pick(s, ['tool', 'amount', 'radius', 'minArea', 'direction']),
                  ),
                  ...(v.recipe.edgeStyle
                    ? {
                        edgeStyle: pick(v.recipe.edgeStyle, [
                          'mode',
                          'color',
                          'background',
                          'threshold',
                        ]),
                      }
                    : {}),
                },
              })),
            }
          : {}),
      })),
    };
  if (out.assemblyView)
    out.assemblyView.points.forEach((point: any, index: number) => {
      const value = content.assemblyView.points[index].workAssessmentIndependent;
      if (typeof value === 'boolean') point.workAssessmentIndependent = value;
    });
  if (content.cadModel) {
    const cadAssetId = extractAssetIdFromRef(content.cadModel);
    out.cadModel = pick(content.cadModel, [
      'assetId',
      'filename',
      'sha256',
      'size',
      'mimeType',
      'fileUrl',
      ...(cadAssetId ? [] : ['dataUrl']),
      'uploadedAt',
      'designer',
      'drawingCode',
      'software',
      'notes',
    ]);
    if (cadAssetId) {
      out.cadModel.assetId = cadAssetId;
      out.cadModel.fileUrl = `/api/local/media/${cadAssetId}`;
    }
  }
  return out;
}
