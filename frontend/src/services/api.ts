import { Evaluation } from '../types/hpi';
import { loadEvaluations, saveEvaluations } from '../utils/storage';

const API_BASE_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3000/api';

export interface ApiStatus {
  online: boolean;
  message: string;
}

/**
 * Comprueba si el backend Fastify está disponible y en línea.
 */
export async function checkBackendHealth(): Promise<ApiStatus> {
  try {
    const res = await fetch('/api/local/health', {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
      signal: AbortSignal.timeout(2000) // Timeout de 2s para no demorar la UI
    });
    if (res.ok) {
      const data = await res.json();
      return {
        online: true,
        message: data.database==='connected'?'Base local conectada':'Comprobando base local'
      };
    }
  } catch {
    // Si no responde, opera en modo local
  }
  return {
    online: false,
    message: 'BD local sin conexión · Borrador en este navegador'
  };
}

/**
 * Obtiene todas las evaluaciones (con fallback a localStorage si el backend no responde).
 */
export async function getEvaluationsApi(): Promise<{ data: Evaluation[]; isRemote: boolean }> {
  try {
    const res = await fetch(`${API_BASE_URL}/evaluations`, {
      headers: { 'Accept': 'application/json' },
      signal: AbortSignal.timeout(2500)
    });
    if (res.ok) {
      const rows = await res.json();
      if (Array.isArray(rows) && rows.length > 0) {
        // Mapear filas remotas a modelo Evaluation
        return { data: rows, isRemote: true };
      }
    }
  } catch (err) {
    console.warn('[HPI-Client] No se pudo contactar el backend, usando almacenamiento local.', err);
  }
  return { data: loadEvaluations(), isRemote: false };
}

/**
 * Guarda o actualiza un borrador técnico.
 */
export async function saveDraftApi(
  evaluation: Evaluation
): Promise<{ success: boolean; isRemote: boolean; ev?: string }> {
  try {
    const res = await fetch(`${API_BASE_URL}/drafts/${evaluation.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(evaluation),
      signal: AbortSignal.timeout(3000)
    });
    if (res.ok) {
      return { success: true, isRemote: true };
    }
  } catch {
    // Fallback local
  }

  // Guardar en localStorage
  const currentList = loadEvaluations();
  const exists = currentList.some(r => r.id === evaluation.id);
  const updatedList = exists
    ? currentList.map(r => (r.id === evaluation.id ? evaluation : r))
    : [evaluation, ...currentList];
  saveEvaluations(updatedList);

  return { success: true, isRemote: false };
}

/**
 * Envía la evaluación a revisión técnica.
 */
export async function submitToReviewApi(
  id: string,
  payload: Evaluation
): Promise<{ success: boolean; missing?: string[]; error?: string }> {
  try {
    const res = await fetch(`${API_BASE_URL}/drafts/${id}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(3000)
    });
    const data = await res.json();
    if (!res.ok) {
      return { success: false, missing: data.missing, error: data.error };
    }
    return { success: true };
  } catch {
    // Modo local: el componente ejecutará las validaciones locales de hpiRules
    return { success: true };
  }
}

/**
 * Reabre una evaluación con motivo obligatorio.
 */
export async function reopenEvaluationApi(
  id: string,
  reason: string
): Promise<{ success: boolean; newRevision?: number; error?: string }> {
  try {
    const res = await fetch(`${API_BASE_URL}/evaluations/${id}/reopen`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason }),
      signal: AbortSignal.timeout(3000)
    });
    const data = await res.json();
    if (!res.ok) {
      return { success: false, error: data.error };
    }
    return { success: true, newRevision: data.nueva_revision };
  } catch {
    return { success: true };
  }
}

/**
 * Solicita la generación del Word oficial DOCX al backend y lo descarga en el navegador.
 */
export async function downloadGeneratedDocxApi(
  evaluation: Evaluation
): Promise<{ success: boolean; message: string }> {
  try {
    const res = await fetch(`${API_BASE_URL}/evaluations/${evaluation.id}/generate-docx`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(evaluation),
      signal: AbortSignal.timeout(15000)
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      return { 
        success: false, 
        message: errData.error || 'Error al generar el documento en el servidor' 
      };
    }

    const blob = await res.blob();
    const downloadUrl = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = downloadUrl;
    const safeOt = (evaluation.ot || 'HPI').replace(/[^a-zA-Z0-9_-]/g, '_');
    a.download = `Informe_${safeOt}_R${String(evaluation.revision || 1).padStart(2, '0')}.docx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(downloadUrl);

    return { 
      success: true, 
      message: 'Documento Word oficial generado y descargado exitosamente.' 
    };
  } catch (err: any) {
    return {
      success: false,
      message: 'El backend Fastify no está activo. Inicia el servidor backend para generar el DOCX.'
    };
  }
}

export interface AiHallazgoDetectado {
  textoOriginal: string;
  idHallazgo?: string;
  zona?: string;
  severidad?: string;
  descripcionNormalizada?: string;
}

export interface AiRecomendacionSugerida {
  idRec: string;
  texto: string;
  prioridad: 'Principal' | 'Alternativa' | 'Condicional';
  justificacion?: string;
  aplicaTaller: boolean;
}

export interface AiSuggestionResponse {
  success: boolean;
  data: {
    hallazgosDetectados: AiHallazgoDetectado[];
    comentarioNormalizado: string;
    recomendacionesSugeridas: AiRecomendacionSugerida[];
    trabajosTallerSugeridos: string[];
  };
  source: 'gemini-3.8-flash' | 'gemini-3.7-flash' | 'gemini-3.6-flash' | 'fallback_matrix';
  note?: string;
}

export interface ContextoCilindro {
  // 2. Datos del componente hidráulico
  descripcion?: string;
  tipoCilindro?: string;
  numeroEtapas?: number;
  aplicacion?: string;
  marca?: string;
  modelo?: string;
  serie?: string;
  parte?: string;
  horas?: string | number;

  // 3. Datos de la máquina / equipo
  maquinaDescripcion?: string;
  maquinaMarca?: string;
  maquinaModelo?: string;
  maquinaSerie?: string;
  horometro?: string | number;
}

export async function suggestAiRecommendationsApi(
  componente: string,
  textoHallazgos: string,
  posicion?: string,
  contextoCilindro?: ContextoCilindro
): Promise<AiSuggestionResponse> {
  const res = await fetch(`${API_BASE_URL}/ai/suggest-recommendations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ componente, textoHallazgos, posicion, contextoCilindro })
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Error en la solicitud al asistente de IA');
  }

  return await res.json();
}

export interface ClassifyPhotosRequestItem {
  id: string;
  nombre: string;
  dataUrl: string;
}

export interface ClassifyPhotosComponentContext {
  id: string;
  tipo: string;
  comentario?: string;
}

export interface ClassifyPhotosResponse {
  success: boolean;
  data: Array<{
    id: string;
    nombre?: string;
    componenteDetectado: string;
    zona: string;
    hallazgosVisuales: string[];
    descripcionVisual: string;
    esCaratulaRecepcion: boolean;
    confianza: 'alta' | 'media' | 'baja';
    componenteCoincidenteId?: string | null;
    esEvidenciaDeHallazgo?: boolean;
  }>;
  source: string;
  note?: string;
}

export async function classifyPhotosApi(
  photos: ClassifyPhotosRequestItem[],
  componentes?: ClassifyPhotosComponentContext[],
  contextoCilindro?: ContextoCilindro
): Promise<ClassifyPhotosResponse> {
  const res = await fetch(`${API_BASE_URL}/ai/classify-photos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ photos, componentes, contextoCilindro })
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Error al clasificar fotografías con Gemini');
  }

  return await res.json();
}

