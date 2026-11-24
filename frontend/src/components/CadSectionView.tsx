import React, { useState, useRef, useMemo } from 'react';
import type { Evaluation, CadModelInfo } from '../types/hpi';
import { CadModelViewer, type CadModelStats, familyDisplayNames } from './CadModelViewer';
import {
  Box,
  Upload,
  CheckCircle2,
  Trash2,
  FileCode,
  Layers,
  RefreshCw,
  Cpu,
  User,
  FileText,
} from 'lucide-react';
import { peruDateTime } from '../../../shared/calendar-date';
import { workAssessmentColors, workAssessmentLabels } from '../../../shared/cylinder-viewer';

interface CadSectionViewProps {
  current: Evaluation;
  onUpdate: (patch: Partial<Evaluation>) => void;
  onNotify?: (message: string) => void;
}

export const CadSectionView: React.FC<CadSectionViewProps> = ({ current, onUpdate, onNotify }) => {
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<CadModelStats | null>(null);
  const [localBlobUrl, setLocalBlobUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const cadModel = current.cadModel;

  // Build component assessments mapping
  const componentAssessments = useMemo(() => {
    const map: Record<string, 'good' | 'minor' | 'work' | 'pending'> = {};
    (current.componentesEvaluados || []).forEach((c) => {
      const norm = c.tipo
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
      let key = '';
      if (norm.includes('camisa') || norm.includes('cilindro') || norm.includes('tubo'))
        key = 'camisa';
      else if (norm.includes('vastago') || norm.includes('vástago')) key = 'vastago';
      else if (
        norm.includes('tapa posterior') ||
        norm.includes('tapa fondo') ||
        norm.includes('culata')
      )
        key = 'tapa_posterior';
      else if (norm.includes('tapa') || norm.includes('cabezal') || norm.includes('delantera'))
        key = 'tapa';
      else if (norm.includes('piston') || norm.includes('pistón') || norm.includes('embolo'))
        key = 'piston';
      else if (norm.includes('sobretapa') || norm.includes('sobre-tapa')) key = 'sobretapa';
      else if (norm.includes('intermedio')) key = 'intermedio';

      if (key) {
        map[key] = (c.workAssessment as any) || 'pending';
      }
    });
    return map;
  }, [current.componentesEvaluados]);

  const handleProcessFile = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.glb')) {
      setError('El archivo seleccionado debe ser un ensamble 3D en formato binario glTF (.glb).');
      return;
    }
    if (file.size > 35 * 1024 * 1024) {
      setError(
        'El archivo excede el tamaño máximo permitido (35 MiB). En Inventor, procura exportar sin modelar roscas microscópicas.',
      );
      return;
    }

    setError(null);

    // Instant local preview
    if (localBlobUrl) {
      URL.revokeObjectURL(localBlobUrl);
    }
    const blobUrl = URL.createObjectURL(file);
    setLocalBlobUrl(blobUrl);

    try {
      // Compute SHA-256 hash
      const arrayBuffer = await file.arrayBuffer();
      const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const sha256 = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');

      // Create base64 Data URL for persistent offline storage in evaluation JSONB
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Error al procesar el archivo'));
        reader.readAsDataURL(file);
      });

      const updatedModel: CadModelInfo = {
        filename: file.name,
        size: file.size,
        sha256,
        dataUrl: base64,
        uploadedAt: new Date().toISOString(),
        software: cadModel?.software || 'Autodesk Inventor',
        designer: cadModel?.designer || '',
        drawingCode: cadModel?.drawingCode || '',
        notes: cadModel?.notes || '',
      };

      onUpdate({ cadModel: updatedModel });
      onNotify?.(`Ensamble 3D de Inventor cargado correctamente: ${file.name}`);
    } catch (e: any) {
      setError(e.message || 'Error al cargar el archivo 3D');
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleProcessFile(e.dataTransfer.files[0]);
    }
  };

  const handleRemove = () => {
    if (
      window.confirm(
        '¿Deseas quitar este modelo 3D? El sistema volverá a utilizar el esquema 3D de taller.',
      )
    ) {
      if (localBlobUrl) {
        URL.revokeObjectURL(localBlobUrl);
        setLocalBlobUrl(null);
      }
      onUpdate({ cadModel: undefined });
      setStats(null);
      onNotify?.('Modelo 3D desvinculado. El visor usará el esquema de taller.');
    }
  };

  const handleMetadataChange = (field: keyof CadModelInfo, value: string) => {
    if (!cadModel) return;
    onUpdate({
      cadModel: {
        ...cadModel,
        [field]: value,
      },
    });
  };

  return (
    <div
      className="cad-section-view"
      style={{ maxWidth: '1200px', margin: '0 auto', padding: '16px 0' }}
    >
      {/* Encabezado de la sección */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: '8px',
          border: '1px solid #e2e8f0',
          padding: '20px 24px',
          marginBottom: '20px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '8px',
              background: '#e0f2f1',
              color: '#007e91',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Box size={24} />
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: '18px', color: '#0f172a', fontWeight: 700 }}>
              Modelo 3D / Gemelo CAD (Autodesk Inventor)
            </h2>
            <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>
              Ensamble tridimensional de fabricación levantado por el departamento de ingeniería de
              HPI.
            </p>
          </div>
        </div>

        {/* Guía contraíble de exportación desde Autodesk Inventor */}
        <details
          style={{
            marginTop: '12px',
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '6px',
            padding: '10px 14px',
            fontSize: '12.5px',
          }}
        >
          <summary
            style={{
              cursor: 'pointer',
              fontWeight: 600,
              color: '#0f172a',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              userSelect: 'none',
            }}
          >
            <Layers size={16} style={{ color: '#007e91', flexShrink: 0 }} />
            <span>¿Cómo exportar tu ensamble de Autodesk Inventor a formato .glb?</span>
          </summary>
          <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px solid #e2e8f0' }}>
            <ol
              style={{
                margin: 0,
                paddingLeft: '20px',
                fontSize: '12.5px',
                color: '#475569',
                lineHeight: 1.6,
              }}
            >
              <li>
                En Autodesk Inventor, abre el ensamble final del cilindro (<code>.iam</code>).
              </li>
              <li>
                Verifica que los componentes principales tengan nombres identificables (ej:{' '}
                <em>Camisa</em>, <em>Vastago</em>, <em>Tapa_Principal</em>, <em>Piston</em>).
              </li>
              <li>
                Selecciona <strong>Archivo &gt; Exportar &gt; Formato CAD</strong> o utiliza el
                complemento oficial <strong>glTF / GLB Exporter</strong>.
              </li>
              <li>
                Elige la extensión <strong>.glb (Binary glTF)</strong> con calidad estándar o media
                (sin modelar roscas helicoidales para mantener un peso menor a 15 MiB).
              </li>
              <li>
                Carga el archivo obtenido en esta sección para que esté disponible instantáneamente
                en la vista del cliente.
              </li>
            </ol>
          </div>
        </details>
      </div>

      {/* Zona de error */}
      {error && (
        <div
          style={{
            background: '#fef2f2',
            border: '1px solid #f87171',
            borderRadius: '6px',
            padding: '12px 16px',
            color: '#991b1b',
            fontSize: '13px',
            marginBottom: '16px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            style={{
              background: 'none',
              border: 'none',
              color: '#991b1b',
              cursor: 'pointer',
              fontWeight: 700,
            }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Grid principal: Carga + Metadatos */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: cadModel ? '1fr 340px' : '1fr',
          gap: '20px',
          marginBottom: '20px',
        }}
      >
        {/* Lado izquierdo: Visor o Zona de carga */}
        {cadModel ? (
          <div
            style={{
              background: '#ffffff',
              borderRadius: '8px',
              border: '1px solid #e2e8f0',
              padding: '16px',
              boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <CheckCircle2 size={18} style={{ color: '#16a34a' }} />
                <span style={{ fontSize: '14px', fontWeight: 600, color: '#0f172a' }}>
                  Vista previa interactiva del ensamble real
                </span>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  className="outline"
                  style={{ fontSize: '12px', padding: '6px 12px', gap: '6px' }}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <RefreshCw size={13} /> Reemplazar .glb
                </button>
                <button
                  type="button"
                  className="outline"
                  style={{
                    fontSize: '12px',
                    padding: '6px 12px',
                    color: '#ef4444',
                    borderColor: '#fca5a5',
                    gap: '6px',
                  }}
                  onClick={handleRemove}
                >
                  <Trash2 size={13} /> Quitar
                </button>
              </div>
            </div>

            {/* Visor 3D real */}
            <CadModelViewer
              src={localBlobUrl || cadModel.dataUrl || cadModel.fileUrl || ''}
              filename={cadModel.filename}
              assessments={componentAssessments}
              components={current.componentesEvaluados}
              height="520px"
              onLoaded={setStats}
            />

            {/* Chips con estadísticas técnicas del modelo */}
            {stats && (
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '12px',
                  marginTop: '12px',
                  padding: '10px 14px',
                  background: '#f8fafc',
                  borderRadius: '6px',
                  border: '1px solid #e2e8f0',
                  fontSize: '12px',
                }}
              >
                <div>
                  <span style={{ color: '#64748b' }}>Mallas sólidas:</span>{' '}
                  <strong style={{ color: '#0f172a' }}>{stats.meshCount} piezas</strong>
                </div>
                <div>
                  <span style={{ color: '#64748b' }}>Complejidad:</span>{' '}
                  <strong style={{ color: '#0f172a' }}>
                    {stats.vertexCount.toLocaleString()} vértices
                  </strong>
                </div>
                <div>
                  <span style={{ color: '#64748b' }}>Envolvente:</span>{' '}
                  <strong style={{ color: '#0f172a' }}>
                    {stats.dimensions.x} × {stats.dimensions.y} × {stats.dimensions.z} u
                  </strong>
                </div>
                {stats.detectedParts.length > 0 && (
                  <div
                    style={{
                      width: '100%',
                      marginTop: '4px',
                      paddingTop: '8px',
                      borderTop: '1px solid #e2e8f0',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <span style={{ color: '#475569', fontWeight: 600 }}>
                      Mapeo automático de piezas e informe:
                    </span>
                    {stats.detectedParts.map((fam) => {
                      const st = componentAssessments[fam] || 'pending';
                      const color = workAssessmentColors[st] || '#94a3b8';
                      const label = workAssessmentLabels[st] || 'Sin clasificar';
                      const displayName = familyDisplayNames[fam] || fam;
                      return (
                        <span
                          key={fam}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            background: '#ffffff',
                            border: `1px solid ${color}`,
                            padding: '2px 8px',
                            borderRadius: '12px',
                            fontSize: '11px',
                          }}
                        >
                          <span
                            style={{
                              width: '7px',
                              height: '7px',
                              borderRadius: '50%',
                              background: color,
                            }}
                          />
                          <strong style={{ color: '#0f172a' }}>{displayName}:</strong>
                          <span style={{ color, fontWeight: 600 }}>{label}</span>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          /* Dropzone cuando no hay modelo cargado */
          <div
            className={`cad-dropzone ${dragActive ? 'active' : ''}`}
            onDragEnter={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            style={{
              background: dragActive ? '#f0fdf4' : '#ffffff',
              border: dragActive ? '2px dashed #16a34a' : '2px dashed #cbd5e1',
              borderRadius: '8px',
              padding: '48px 24px',
              textAlign: 'center',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                background: '#f1f5f9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#007e91',
                marginBottom: '16px',
              }}
            >
              <Upload size={32} />
            </div>
            <b style={{ fontSize: '16px', color: '#0f172a', marginBottom: '6px' }}>
              Subir ensamble 3D de Autodesk Inventor (.glb)
            </b>
            <p
              style={{
                margin: 0,
                fontSize: '13px',
                color: '#64748b',
                maxWidth: '420px',
                lineHeight: 1.5,
              }}
            >
              Arrastra tu archivo aquí o haz clic para explorar. Formato admitido:{' '}
              <strong>.glb</strong> (Binary glTF, máximo 35 MiB).
            </p>
            <div style={{ marginTop: '16px' }}>
              <button
                type="button"
                className="primary"
                style={{ fontSize: '13px', padding: '10px 22px' }}
              >
                Seleccionar archivo .glb
              </button>
            </div>
          </div>
        )}

        {/* Input file invisible */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".glb"
          style={{ display: 'none' }}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleProcessFile(f);
            e.target.value = '';
          }}
        />

        {/* Panel lateral de Metadatos de Ingeniería (Visible cuando hay modelo) */}
        {cadModel && (
          <div
            style={{
              background: '#ffffff',
              borderRadius: '8px',
              border: '1px solid #e2e8f0',
              padding: '18px 20px',
              boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
          >
            <div style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '10px' }}>
              <b style={{ fontSize: '14px', color: '#0f172a' }}>Ficha técnica del modelo CAD</b>
              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                Datos de trazabilidad del plano de fabricación
              </div>
            </div>

            {/* Código de plano */}
            <div>
              <label
                style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  color: '#334155',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  marginBottom: '4px',
                }}
              >
                <FileCode size={13} style={{ color: '#007e91' }} /> Código de plano / ensamble:
              </label>
              <input
                type="text"
                value={cadModel.drawingCode || ''}
                placeholder="Ej: PL-HPI-4022"
                onChange={(e) => handleMetadataChange('drawingCode', e.target.value)}
                style={{ width: '100%', fontSize: '13px' }}
              />
            </div>

            {/* Proyectista / Diseñador */}
            <div>
              <label
                style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  color: '#334155',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  marginBottom: '4px',
                }}
              >
                <User size={13} style={{ color: '#007e91' }} /> Proyectista / Diseñador CAD:
              </label>
              <input
                type="text"
                value={cadModel.designer || ''}
                placeholder="Ej: Ing. Bryan C."
                onChange={(e) => handleMetadataChange('designer', e.target.value)}
                style={{ width: '100%', fontSize: '13px' }}
              />
            </div>

            {/* Software CAD */}
            <div>
              <label
                style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  color: '#334155',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  marginBottom: '4px',
                }}
              >
                <Cpu size={13} style={{ color: '#007e91' }} /> Software de modelado:
              </label>
              <select
                value={cadModel.software || 'Autodesk Inventor'}
                onChange={(e) => handleMetadataChange('software', e.target.value)}
                style={{ width: '100%', fontSize: '13px' }}
              >
                <option value="Autodesk Inventor">Autodesk Inventor</option>
                <option value="SolidWorks">SolidWorks</option>
                <option value="Fusion 360">Fusion 360</option>
                <option value="AutoCAD 3D">AutoCAD 3D</option>
                <option value="Otro">Otro software CAD</option>
              </select>
            </div>

            {/* Notas técnicas */}
            <div>
              <label
                style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  color: '#334155',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  marginBottom: '4px',
                }}
              >
                <FileText size={13} style={{ color: '#007e91' }} /> Observaciones de modelado:
              </label>
              <textarea
                rows={3}
                value={cadModel.notes || ''}
                placeholder="Detalles sobre roscas, tolerancias, modificaciones de ingeniería..."
                onChange={(e) => handleMetadataChange('notes', e.target.value)}
                style={{ width: '100%', fontSize: '12px' }}
              />
            </div>

            {/* Datos de archivo */}
            <div
              style={{
                marginTop: 'auto',
                paddingTop: '12px',
                borderTop: '1px solid #f1f5f9',
                fontSize: '11px',
                color: '#64748b',
                lineHeight: 1.4,
              }}
            >
              <div>
                <strong>Archivo:</strong> {cadModel.filename}
              </div>
              <div>
                <strong>Tamaño:</strong>{' '}
                {cadModel.size ? (cadModel.size / 1024 / 1024).toFixed(2) : '0'} MiB
              </div>
              {cadModel.uploadedAt && (
                <div>
                  <strong>Cargado:</strong> {peruDateTime(new Date(cadModel.uploadedAt))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
export default CadSectionView;
