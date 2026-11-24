import { useState } from 'react';
import { DialogFrame } from './DialogFrame';
import { materializeClassification } from '../services/classificationState';
import { compactPieceLabel } from '../../../backend/src/local/report-overview';
import type { Evaluation, PhotoItem } from '../types/hpi';
import { photoDisplayRotation, photoImageFrame } from '../../../shared/photo-presentation';
import { assessmentLevels, assessmentLabel, assessmentFill } from '../../../shared/cylinder-viewer';
import { CadModelViewer } from './CadModelViewer';
import { DeferredPhotoInspection as Inspection } from './DeferredPhotoInspection';

function Photo({ photo }: { photo: PhotoItem }) {
  const frame = photoImageFrame(
    { x: 0, y: 0, width: 400, height: 270 },
    photoDisplayRotation(photo),
  );
  return (
    <svg
      viewBox="0 0 400 270"
      role="img"
      aria-label={photo.nombre}
      style={{ width: '100%', height: '100%' }}
    >
      <image
        href={photo.dataUrl}
        x={frame.x}
        y={frame.y}
        width={frame.width}
        height={frame.height}
        transform={'rotate(' + frame.rotation + ' 200 135)'}
        preserveAspectRatio="xMidYMid meet"
      />
    </svg>
  );
}

export function OverviewEvidence({
  report,
  componentId,
  initialPointId: _initialPointId,
  onClose,
  onView,
  onEdit,
}: {
  report: Evaluation;
  componentId: string;
  initialPointId?: string;
  onClose: () => void;
  onView: () => void;
  onEdit: () => void;
}) {
  const working = materializeClassification(report),
    component = working.componentesEvaluados.find((c) => c.id === componentId);
  const target = component;
  const [photoId, setPhotoId] = useState(component?.fotos[0]?.id || '');
  const [showCadViewer, setShowCadViewer] = useState(false);
  const [inspection, setInspection] = useState(false);
  const photo = component?.fotos.find((p) => p.id === photoId);
  const label = component
    ? compactPieceLabel([component.tipo, component.posicion].filter(Boolean).join(' · '))
    : 'Pieza no disponible';

  return (
    <DialogFrame label="Evidencia guardada" onClose={onClose}>
      <section className="integrated-modal overview-detail">
        <header>
          <div>
            <h2>{label}</h2>
            <p>
              {report.documentCode} · OT {report.ot || 'pendiente'} · V{report.savedRevision}
            </p>
          </div>
          <button className="outline" onClick={onClose}>
            Cerrar
          </button>
        </header>
        <div className="modal-content">
          {!component ? (
            <p role="status">
              La pieza ya no aparece en esta versión. Abre el informe para revisarlo.
            </p>
          ) : (
            <>
              <div className="overview-detail-actions">
                {report.cadModel && (
                  <button className="primary" onClick={() => setShowCadViewer(true)}>
                    Ver modelo 3D (CAD)
                  </button>
                )}
                <span className="overview-level">
                  <i style={{ background: assessmentFill(assessmentLevels(target)) }} />
                  {target?.workAssessmentSource?.type === 'classification' &&
                  target.workAssessmentSource.status === 'stale'
                    ? 'Clasificación por actualizar'
                    : assessmentLabel(assessmentLevels(target))}
                </span>
              </div>
              <div className="overview-detail-grid">
                <div>
                  {photo ? (
                    <>
                      <button
                        className="overview-photo"
                        aria-label="Ampliar fotografía"
                        onClick={() => setInspection(true)}
                      >
                        <Photo photo={photo} />
                      </button>
                      <div className="overview-thumbnails" aria-label="Fotografías de la pieza">
                        {component.fotos.map((p, i) => (
                          <button
                            key={p.id}
                            aria-label={'Fotografía ' + (i + 1)}
                            aria-pressed={photoId === p.id}
                            onClick={() => setPhotoId(p.id)}
                          >
                            <Photo photo={p} />
                          </button>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className="overview-empty">Sin fotos guardadas.</p>
                  )}
                </div>
                <div className="overview-detail-text">
                  <h3>Observación</h3>
                  <p>{component.comentario || 'Sin observación guardada.'}</p>
                  <h3>Recomendación</h3>
                  <p>{component.recomendacion || 'Sin recomendación guardada.'}</p>
                </div>
              </div>
            </>
          )}
          <div className="overview-detail-actions">
            <button className="outline" onClick={onView}>
              Ver informe completo
            </button>
            {report.savedEditingStatus !== 'finalizado' && (
              <button className="outline" onClick={onEdit}>
                Continuar edición
              </button>
            )}
          </div>
        </div>
      </section>
      {showCadViewer && report.cadModel && (
        <DialogFrame label="Modelo 3D CAD (Inventor)" onClose={() => setShowCadViewer(false)}>
          <div
            className="modal-content"
            style={{ padding: '16px', background: '#0f172a', minWidth: '680px' }}
          >
            <CadModelViewer
              src={report.cadModel.dataUrl || report.cadModel.fileUrl || ''}
              filename={report.cadModel.filename}
              components={report.componentesEvaluados}
              renderMode="assessment"
              height="520px"
              showControls
            />
          </div>
        </DialogFrame>
      )}
      {inspection && photo && <Inspection photo={photo} onClose={() => setInspection(false)} />}
    </DialogFrame>
  );
}
