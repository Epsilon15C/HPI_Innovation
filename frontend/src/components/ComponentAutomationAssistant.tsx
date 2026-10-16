import React, { useState, useMemo } from 'react';
import { Sparkles, Check, ShieldCheck, Wrench, ListFilter, AlertCircle, Loader2 } from 'lucide-react';
import { 
  getZonasParaComponente, 
  getHallazgosParaComponente, 
  redactarComentario, 
  getRecomendacionesParaHallazgo,
  OPCIONES_SEVERIDAD,
  OPCIONES_EXTENSION,
  RecomendacionSugerida
} from '../utils/automationEngine';
import { HallazgoCatalogo } from '../data/hpiMasterMatrix';
import { suggestAiRecommendationsApi, AiSuggestionResponse, ContextoCilindro } from '../services/api';

interface ComponentAutomationAssistantProps {
  componentName: string;
  posicion?: string;
  currentComentario: string;
  currentRecomendacion: string;
  contextoCilindro?: ContextoCilindro;
  onApply: (nuevoComentario: string, nuevaRecomendacion: string, idRecomendaciones: string[]) => void;
}

export const ComponentAutomationAssistant: React.FC<ComponentAutomationAssistantProps> = ({
  componentName,
  posicion,
  currentComentario,
  currentRecomendacion,
  contextoCilindro,
  onApply
}) => {
  const [isOpen, setIsOpen] = useState(true);
  const [activeMode, setActiveMode] = useState<'ai' | 'manual'>('ai');
  
  // ==========================================
  // ESTADO MODO IA (GEMINI 3.6 FLASH)
  // ==========================================
  const [aiInputText, setAiInputText] = useState<string>(currentComentario || '');
  const [loadingAi, setLoadingAi] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<AiSuggestionResponse | null>(null);
  const [selectedAiRecIds, setSelectedAiRecIds] = useState<string[]>([]);
  const [includeNormalizedComment, setIncludeNormalizedComment] = useState<boolean>(true);

  // ==========================================
  // ESTADO MODO MANUAL POR CATÁLOGO
  // ==========================================
  const zonas = useMemo(() => getZonasParaComponente(componentName), [componentName]);
  const hallazgos = useMemo(() => getHallazgosParaComponente(componentName), [componentName]);

  const [selectedZona, setSelectedZona] = useState<string>(zonas[0]?.zona || '');
  const [selectedHallazgoId, setSelectedHallazgoId] = useState<string>(hallazgos[0]?.id || '');
  const [severidad, setSeveridad] = useState<string>('leve');
  const [extension, setExtension] = useState<string>('zona aislada');
  const [medicion, setMedicion] = useState<string>('');

  const [recomendacionesDisponibles, setRecomendacionesDisponibles] = useState<RecomendacionSugerida[]>([]);
  const [selectedRecIds, setSelectedRecIds] = useState<string[]>([]);
  const [redaccionPreview, setRedaccionPreview] = useState<string>('');
  const [aplicadoExitosamente, setAplicadoExitosamente] = useState(false);

  // Sincronizar input de IA si cambia currentComentario y el input está vacío
  React.useEffect(() => {
    if (!aiInputText && currentComentario) {
      setAiInputText(currentComentario);
    }
  }, [currentComentario]);

  // Actualizar redacción manual previa cuando cambian parámetros
  const hallazgoActual: HallazgoCatalogo | undefined = useMemo(() => {
    return hallazgos.find(h => h.id === selectedHallazgoId);
  }, [hallazgos, selectedHallazgoId]);

  React.useEffect(() => {
    if (!hallazgoActual) return;

    const texto = redactarComentario(
      hallazgoActual,
      selectedZona,
      severidad,
      extension,
      medicion
    );
    setRedaccionPreview(texto);

    const recs = getRecomendacionesParaHallazgo(hallazgoActual.id);
    setRecomendacionesDisponibles(recs);

    const principales = recs.filter(r => r.esPrincipal).map(r => r.recomendacion.id);
    setSelectedRecIds(principales.length > 0 ? principales : recs.slice(0, 1).map(r => r.recomendacion.id));
  }, [hallazgoActual, selectedZona, severidad, extension, medicion]);

  // ==========================================
  // HANDLERS IA
  // ==========================================
  const handleAnalyzeWithAi = async () => {
    if (!aiInputText.trim()) {
      setAiError('Por favor redacta o pega las observaciones técnicas del componente.');
      return;
    }
    setLoadingAi(true);
    setAiError(null);
    try {
      const response = await suggestAiRecommendationsApi(
        componentName, 
        aiInputText.trim(), 
        posicion,
        contextoCilindro
      );
      setAiResult(response);
      // Preseleccionar todas las recomendaciones principales
      const recs = response.data?.recomendacionesSugeridas || [];
      setSelectedAiRecIds(recs.map(r => r.idRec));
    } catch (err: any) {
      console.error('Error llamando a la IA:', err);
      setAiError(err?.message || 'No se pudo conectar con el servicio de IA. Verifica que el backend esté activo.');
    } finally {
      setLoadingAi(false);
    }
  };

  const toggleAiRec = (idRec: string) => {
    setSelectedAiRecIds(prev => 
      prev.includes(idRec) ? prev.filter(x => x !== idRec) : [...prev, idRec]
    );
  };

  const handleApplyAi = () => {
    if (!aiResult) return;

    // 1. Determinar nuevo comentario
    let nuevoComentario = currentComentario;
    if (includeNormalizedComment && aiResult.data.comentarioNormalizado) {
      nuevoComentario = aiResult.data.comentarioNormalizado;
    } else if (!currentComentario.trim() && aiInputText.trim()) {
      nuevoComentario = aiInputText.trim();
    }

    // 2. Recomendaciones aprobadas
    const aprobadas = aiResult.data.recomendacionesSugeridas
      .filter(r => selectedAiRecIds.includes(r.idRec))
      .map(r => r.texto);

    const nuevaRecomendacion = aprobadas.join('; ');

    onApply(nuevoComentario, nuevaRecomendacion, selectedAiRecIds);
    setAplicadoExitosamente(true);
    setTimeout(() => setAplicadoExitosamente(false), 3000);
  };

  // ==========================================
  // HANDLERS MODO MANUAL
  // ==========================================
  const toggleRec = (id: string) => {
    setSelectedRecIds(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleAplicarManual = () => {
    if (!redaccionPreview) return;

    let nuevoComentario = redaccionPreview;
    if (currentComentario.trim()) {
      nuevoComentario = `${currentComentario.trim()}\n• ${redaccionPreview}`;
    }

    const textosRecs = recomendacionesDisponibles
      .filter(r => selectedRecIds.includes(r.recomendacion.id))
      .map(r => r.recomendacion.recomendacion);

    let nuevaRecomendacion = textosRecs.join('; ');
    if (currentRecomendacion.trim()) {
      nuevaRecomendacion = `${currentRecomendacion.trim()}; ${nuevaRecomendacion}`;
    }

    onApply(nuevoComentario, nuevaRecomendacion, selectedRecIds);
    setAplicadoExitosamente(true);
    setTimeout(() => setAplicadoExitosamente(false), 2500);
  };

  return (
    <div className="automation-card" style={{
      background: 'linear-gradient(135deg, rgba(14, 165, 233, 0.05) 0%, rgba(2, 132, 199, 0.08) 100%)',
      border: '1px solid #38bdf8',
      borderRadius: '8px',
      padding: '16px',
      marginBottom: '20px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
    }}>
      {/* Header del Asistente */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: isOpen ? '12px' : '0' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <Sparkles size={20} color="#0284c7" />
          <strong style={{ color: '#0369a1', fontSize: '15px' }}>
            Asistente Inteligente HPI — {componentName}{posicion ? ` (${posicion})` : ''}
          </strong>
          <span style={{ 
            fontSize: '11px', 
            background: '#e0f2fe', 
            color: '#0369a1', 
            padding: '2px 8px', 
            borderRadius: '12px',
            fontWeight: 700
          }}>
            Gemini 3.8 Flash + Matriz V2
          </span>
        </div>
        <button 
          type="button"
          className="outline" 
          style={{ fontSize: '12px', padding: '4px 10px' }}
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? 'Ocultar Asistente' : 'Abrir Asistente'}
        </button>
      </div>

      {isOpen && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* Selector de modo: IA vs Manual */}
          <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid #bae6fd', paddingBottom: '8px' }}>
            <button
              type="button"
              onClick={() => setActiveMode('ai')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                fontSize: '12px',
                fontWeight: 600,
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                background: activeMode === 'ai' ? '#0284c7' : '#f1f5f9',
                color: activeMode === 'ai' ? '#ffffff' : '#475569'
              }}
            >
              <Sparkles size={14} /> Asistente IA (Redacción Libre)
            </button>
            <button
              type="button"
              onClick={() => setActiveMode('manual')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                fontSize: '12px',
                fontWeight: 600,
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                background: activeMode === 'manual' ? '#0284c7' : '#f1f5f9',
                color: activeMode === 'manual' ? '#ffffff' : '#475569'
              }}
            >
              <ListFilter size={14} /> Selector Manual por Catálogo
            </button>
          </div>

          {/* ======================================================== */}
          {/* MODO 1: ASISTENTE IA (GEMINI 3.6 FLASH)                  */}
          {/* ======================================================== */}
          {activeMode === 'ai' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {/* Chip informativo de Contexto Operativo del Cilindro */}
              {/* Chip informativo de Contexto Operativo del Cilindro */}
              {contextoCilindro && (
                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '6px',
                  padding: '8px 12px',
                  fontSize: '11px',
                  color: '#475569'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <strong style={{ color: '#0369a1' }}>Contexto Operativo (Sec. 2 y 3):</strong>
                    <span style={{ color: '#64748b' }}>
                      (La IA analiza esta ficha técnica para interpretar cinemática, arquitectura y severidad)
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '2px' }}>
                    {contextoCilindro.descripcion && (
                      <span style={{ background: '#e0f2fe', color: '#0369a1', padding: '2px 6px', borderRadius: '4px' }}>
                        Cilindro: {contextoCilindro.descripcion}
                      </span>
                    )}
                    {contextoCilindro.tipoCilindro && (
                      <span style={{ background: '#f1f5f9', color: '#334155', padding: '2px 6px', borderRadius: '4px' }}>
                        {contextoCilindro.tipoCilindro}{contextoCilindro.numeroEtapas && contextoCilindro.numeroEtapas > 1 ? ` (${contextoCilindro.numeroEtapas} etapas)` : ''}
                      </span>
                    )}
                    {contextoCilindro.aplicacion && (
                      <span style={{ background: '#f1f5f9', color: '#334155', padding: '2px 6px', borderRadius: '4px' }}>
                        Función: {contextoCilindro.aplicacion}
                      </span>
                    )}
                    {(contextoCilindro.maquinaDescripcion || contextoCilindro.maquinaModelo) && (
                      <span style={{ background: '#fef3c7', color: '#92400e', padding: '2px 6px', borderRadius: '4px' }}>
                        Equipo: {[contextoCilindro.maquinaDescripcion, contextoCilindro.maquinaMarca, contextoCilindro.maquinaModelo].filter(Boolean).join(' ')}
                      </span>
                    )}
                    {(contextoCilindro.marca || contextoCilindro.modelo) && (
                      <span style={{ background: '#f1f5f9', color: '#334155', padding: '2px 6px', borderRadius: '4px' }}>
                        Marca/Mod: {[contextoCilindro.marca, contextoCilindro.modelo].filter(Boolean).join(' ')}
                      </span>
                    )}
                    {contextoCilindro.horas && (
                      <span style={{ background: '#f1f5f9', color: '#334155', padding: '2px 6px', borderRadius: '4px' }}>
                        Horas Comp: {contextoCilindro.horas}h
                      </span>
                    )}
                    {contextoCilindro.horometro && (
                      <span style={{ background: '#f1f5f9', color: '#334155', padding: '2px 6px', borderRadius: '4px' }}>
                        Horómetro Eq: {contextoCilindro.horometro}h
                      </span>
                    )}
                    {!contextoCilindro.descripcion && !contextoCilindro.aplicacion && !contextoCilindro.maquinaDescripcion && (
                      <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>
                        Sin datos específicos en Pestaña 1 (se asume cilindro estándar)
                      </span>
                    )}
                  </div>
                </div>
              )}

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <span style={{ fontSize: '13px', fontWeight: 600, color: '#334155' }}>
                    Redacta tus hallazgos en lenguaje natural libre:
                  </span>
                  {currentComentario && (
                    <button
                      type="button"
                      className="outline"
                      style={{ fontSize: '11px', padding: '2px 8px' }}
                      onClick={() => setAiInputText(currentComentario)}
                    >
                      Copiar desde comentarios actuales
                    </button>
                  )}
                </div>
                <textarea
                  value={aiInputText}
                  onChange={e => setAiInputText(e.target.value)}
                  placeholder="Ej: Superficie interna presenta rayas longitudinales. Bocinas presentan desgaste y corrosión. Alojamientos de limpiadores dañados. Cara interna de cáncamo con desgaste. Cara de toma con corrosión..."
                  rows={3}
                  style={{
                    width: '100%',
                    fontSize: '13px',
                    padding: '8px 10px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                <span style={{ fontSize: '12px', color: '#64748b' }}>
                  La IA analizará el texto contra las 142 reglas causa-efecto y 38 recomendaciones oficiales de HPI.
                </span>
                <button
                  type="button"
                  onClick={handleAnalyzeWithAi}
                  disabled={loadingAi}
                  style={{
                    background: '#0284c7',
                    color: '#ffffff',
                    border: 'none',
                    padding: '8px 16px',
                    borderRadius: '6px',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: loadingAi ? 'wait' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                  }}
                >
                  {loadingAi ? (
                    <>
                      <Loader2 size={16} className="animate-spin" /> Analizando con Gemini 3.8 Flash...
                    </>
                  ) : (
                    <>
                      <Sparkles size={16} /> ✨ Sugerir Recomendaciones con IA
                    </>
                  )}
                </button>
              </div>

              {aiError && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#fef2f2', border: '1px solid #fecaca', padding: '8px 12px', borderRadius: '6px', color: '#b91c1c', fontSize: '13px' }}>
                  <AlertCircle size={16} />
                  <span>{aiError}</span>
                </div>
              )}

              {/* RESULTADOS DE LA IA */}
              {aiResult && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '6px', background: '#ffffff', padding: '14px', borderRadius: '8px', border: '1px solid #bae6fd' }}>
                  {/* Badge de fuente */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#0369a1' }}>
                       Resultados del Análisis Técnico:
                    </span>
                    <span style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      padding: '2px 8px',
                      borderRadius: '12px',
                      background: aiResult.source.startsWith('gemini') ? '#dcfce7' : '#fef3c7',
                      color: aiResult.source.startsWith('gemini') ? '#15803d' : '#b45309'
                    }}>
                      Motor: {
                        aiResult.source === 'gemini-3.8-flash' ? 'Google Gemini 3.8 Flash' :
                        aiResult.source === 'gemini-3.7-flash' ? 'Google Gemini 3.7 Flash' :
                        aiResult.source === 'gemini-3.6-flash' ? 'Google Gemini 3.6 Flash' :
                        'Matriz HPI V2 (Modo Determinístico)'
                      }
                    </span>
                  </div>

                  {/* Hallazgos Detectados */}
                  {aiResult.data.hallazgosDetectados?.length > 0 && (
                    <div>
                      <span style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>
                        Hallazgos identificados ({aiResult.data.hallazgosDetectados.length}):
                      </span>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '4px' }}>
                        {aiResult.data.hallazgosDetectados.map((h, idx) => (
                          <span
                            key={idx}
                            style={{
                              fontSize: '11px',
                              padding: '3px 8px',
                              background: '#f1f5f9',
                              border: '1px solid #cbd5e1',
                              borderRadius: '4px',
                              color: '#334155'
                            }}
                          >
                            <strong>{h.idHallazgo ? `[${h.idHallazgo}] ` : ''}</strong>
                            {h.textoOriginal} {h.zona ? `· ${h.zona}` : ''}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Comentario Técnico Normalizado */}
                  {aiResult.data.comentarioNormalizado && (
                    <div style={{ background: '#f8fafc', padding: '10px 12px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', marginBottom: '6px' }}>
                        <input
                          type="checkbox"
                          checked={includeNormalizedComment}
                          onChange={e => setIncludeNormalizedComment(e.target.checked)}
                        />
                        <span style={{ fontSize: '12px', fontWeight: 700, color: '#0369a1' }}>
                          Actualizar campo "Comentarios técnicos" con la redacción estandarizada:
                        </span>
                      </label>
                      <pre style={{ margin: 0, fontSize: '12px', color: '#0f172a', whiteSpace: 'pre-wrap', fontFamily: 'inherit' }}>
                        {aiResult.data.comentarioNormalizado}
                      </pre>
                    </div>
                  )}

                  {/* Recomendaciones Sugeridas */}
                  {aiResult.data.recomendacionesSugeridas?.length > 0 && (
                    <div style={{ background: '#f0fdf4', padding: '12px', borderRadius: '6px', border: '1px solid #86efac' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                        <ShieldCheck size={16} color="#15803d" />
                        <span style={{ fontSize: '12px', fontWeight: 700, color: '#166534' }}>
                          Recomendaciones Oficiales Seleccionadas (marca las que deseas aplicar):
                        </span>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        {aiResult.data.recomendacionesSugeridas.map((rec) => {
                          const isChecked = selectedAiRecIds.includes(rec.idRec);
                          return (
                            <label
                              key={rec.idRec}
                              style={{
                                display: 'flex',
                                alignItems: 'flex-start',
                                gap: '8px',
                                fontSize: '12px',
                                cursor: 'pointer',
                                padding: '6px 8px',
                                borderRadius: '4px',
                                background: isChecked ? 'rgba(34, 197, 94, 0.12)' : 'transparent',
                                border: isChecked ? '1px solid #86efac' : '1px solid transparent'
                              }}
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleAiRec(rec.idRec)}
                                style={{ marginTop: '2px' }}
                              />
                              <div style={{ flex: 1 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                  <strong style={{ color: '#15803d' }}>
                                    [{rec.idRec}] {rec.texto}
                                  </strong>
                                  <span style={{
                                    fontSize: '10px',
                                    fontWeight: 700,
                                    padding: '1px 6px',
                                    borderRadius: '10px',
                                    background: rec.prioridad === 'Principal' ? '#bbf7d0' : '#e0f2fe',
                                    color: rec.prioridad === 'Principal' ? '#166534' : '#0369a1'
                                  }}>
                                    {rec.prioridad}
                                  </span>
                                  {rec.aplicaTaller && (
                                    <span style={{
                                      fontSize: '10px',
                                      fontWeight: 700,
                                      padding: '1px 6px',
                                      borderRadius: '10px',
                                      background: '#fef3c7',
                                      color: '#92400e',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '3px'
                                    }}>
                                      <Wrench size={10} /> Taller (Sec. 8)
                                    </span>
                                  )}
                                </div>
                                {rec.justificacion && (
                                  <div style={{ color: '#475569', fontSize: '11px', marginTop: '2px' }}>
                                    <em>Criterio: {rec.justificacion}</em>
                                  </div>
                                )}
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Trabajos de taller sugeridos para consolidación */}
                  {aiResult.data.trabajosTallerSugeridos?.length > 0 && (
                    <div style={{ background: '#fffbeb', padding: '10px 12px', borderRadius: '6px', border: '1px solid #fde68a' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                        <Wrench size={14} color="#b45309" />
                        <span style={{ fontSize: '12px', fontWeight: 700, color: '#92400e' }}>
                          Trabajos para la Sección 8 (Maquinados y recuperaciones):
                        </span>
                      </div>
                      <div style={{ fontSize: '12px', color: '#78350f' }}>
                        {aiResult.data.trabajosTallerSugeridos.join(' • ')}
                      </div>
                    </div>
                  )}

                  {/* Botón de Aplicar IA */}
                  <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '10px', marginTop: '4px' }}>
                    {aplicadoExitosamente && (
                      <span style={{ color: '#16a34a', fontSize: '12px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Check size={14} /> ¡Recomendaciones aplicadas al componente!
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={handleApplyAi}
                      style={{
                        background: '#16a34a',
                        color: '#ffffff',
                        border: 'none',
                        padding: '8px 16px',
                        borderRadius: '6px',
                        fontSize: '13px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                      }}
                    >
                      <Check size={15} /> Aplicar a Componente
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ======================================================== */}
          {/* MODO 2: SELECTOR MANUAL POR CATÁLOGO                     */}
          {/* ======================================================== */}
          {activeMode === 'manual' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <p style={{ margin: 0, fontSize: '13px', color: '#475569' }}>
                Selecciona la zona y el hallazgo para cargar las recomendaciones oficiales:
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
                {/* Selector de Zona */}
                <label className="field" style={{ margin: 0 }}>
                  <span style={{ fontSize: '12px', fontWeight: 600 }}>Zona inspeccionada:</span>
                  <select 
                    value={selectedZona} 
                    onChange={e => setSelectedZona(e.target.value)}
                    style={{ fontSize: '13px', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                  >
                    {zonas.map(z => (
                      <option key={z.idZona} value={z.zona}>
                        {z.zona} ({z.idZona})
                      </option>
                    ))}
                  </select>
                </label>

                {/* Selector de Hallazgo */}
                <label className="field" style={{ margin: 0 }}>
                  <span style={{ fontSize: '12px', fontWeight: 600 }}>Hallazgo normalizado:</span>
                  <select 
                    value={selectedHallazgoId} 
                    onChange={e => setSelectedHallazgoId(e.target.value)}
                    style={{ fontSize: '13px', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                  >
                    {hallazgos.map(h => (
                      <option key={h.id} value={h.id}>
                        [{h.id}] {h.hallazgo} ({h.familia})
                      </option>
                    ))}
                  </select>
                </label>

                {/* Severidad */}
                <label className="field" style={{ margin: 0 }}>
                  <span style={{ fontSize: '12px', fontWeight: 600 }}>Severidad:</span>
                  <select 
                    value={severidad} 
                    onChange={e => setSeveridad(e.target.value)}
                    style={{ fontSize: '13px', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                  >
                    {OPCIONES_SEVERIDAD.map(s => (
                      <option key={s.value} value={s.value}>{s.label}</option>
                    ))}
                  </select>
                </label>

                {/* Extensión */}
                <label className="field" style={{ margin: 0 }}>
                  <span style={{ fontSize: '12px', fontWeight: 600 }}>Extensión / Ubicación:</span>
                  <select 
                    value={extension} 
                    onChange={e => setExtension(e.target.value)}
                    style={{ fontSize: '13px', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                  >
                    {OPCIONES_EXTENSION.map(x => (
                      <option key={x.value} value={x.value}>{x.label}</option>
                    ))}
                  </select>
                </label>
              </div>

              {/* Medición opcional si el hallazgo o zona lo sugiere */}
              {(hallazgoActual?.requiereMedicion || selectedZona.toLowerCase().includes('diámetro')) && (
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', background: '#f8fafc', padding: '8px 12px', borderRadius: '6px', border: '1px dashed #cbd5e1' }}>
                  <span style={{ fontSize: '12px', fontWeight: 600, color: '#334155' }}>
                    Medición / Valor cuantitativo (opcional):
                  </span>
                  <input
                    type="text"
                    placeholder="Ej: profundidad 0.12 mm / desv. 0.05 mm"
                    value={medicion}
                    onChange={e => setMedicion(e.target.value)}
                    style={{ flex: 1, fontSize: '12px', padding: '4px 8px' }}
                  />
                </div>
              )}

              {/* Redacción previa */}
              <div style={{ background: '#ffffff', padding: '10px 12px', borderRadius: '6px', border: '1px solid #bae6fd' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, color: '#0369a1', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Redacción Técnica Autogenerada:
                </span>
                <div style={{ fontSize: '13px', color: '#0f172a', marginTop: '4px', fontStyle: 'italic' }}>
                  "{redaccionPreview}"
                </div>
              </div>

              {/* Recomendaciones sugeridas por la matriz */}
              {recomendacionesDisponibles.length > 0 && (
                <div style={{ background: '#f0fdf4', padding: '10px 12px', borderRadius: '6px', border: '1px solid #86efac' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                    <ShieldCheck size={16} color="#15803d" />
                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#166534' }}>
                      Recomendaciones sugeridas por la Matriz Maestra ({recomendacionesDisponibles.length}):
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {recomendacionesDisponibles.map(({ regla, recomendacion, esPrincipal }) => {
                      const isChecked = selectedRecIds.includes(recomendacion.id);
                      return (
                        <label 
                          key={regla.idRegla}
                          style={{ 
                            display: 'flex', 
                            alignItems: 'flex-start', 
                            gap: '8px', 
                            fontSize: '12px', 
                            cursor: 'pointer',
                            padding: '4px 6px',
                            borderRadius: '4px',
                            background: isChecked ? 'rgba(34, 197, 94, 0.1)' : 'transparent'
                          }}
                        >
                          <input 
                            type="checkbox" 
                            checked={isChecked}
                            onChange={() => toggleRec(recomendacion.id)}
                            style={{ marginTop: '2px' }}
                          />
                          <div style={{ flex: 1 }}>
                            <strong style={{ color: esPrincipal ? '#15803d' : '#334155' }}>
                              [{esPrincipal ? 'Principal' : 'Alternativa'}] {recomendacion.recomendacion}
                            </strong>
                            <span style={{ color: '#64748b', marginLeft: '6px' }}>
                              ({recomendacion.familia})
                            </span>
                            {regla.condicion && (
                              <div style={{ color: '#475569', fontSize: '11px', marginTop: '1px' }}>
                                <em>Criterio: {regla.condicion}</em>
                              </div>
                            )}
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Botón de acción para aplicar al componente */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '10px', marginTop: '4px' }}>
                {aplicadoExitosamente && (
                  <span style={{ color: '#16a34a', fontSize: '12px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Check size={14} /> ¡Redacción y recomendaciones incorporadas!
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleAplicarManual}
                  style={{
                    background: '#0284c7',
                    color: '#ffffff',
                    border: 'none',
                    padding: '8px 14px',
                    borderRadius: '6px',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <Sparkles size={15} /> Aplicar redacción al componente
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
