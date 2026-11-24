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
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(2000), // Timeout de 2s para no demorar la UI
    });
    if (res.ok) {
      const data = await res.json();
      return {
        online: true,
        message: data.database === 'connected' ? 'Base local conectada' : 'Comprobando base local',
      };
    }
  } catch {
    // Si no responde, opera en modo local
  }
  return {
    online: false,
    message: 'BD local sin conexión · Borrador en este navegador',
  };
}

/**
 * Obtiene todas las evaluaciones (con fallback a localStorage si el backend no responde).
 */
export async function getEvaluationsApi(): Promise<{ data: Evaluation[]; isRemote: boolean }> {
  try {
    const res = await fetch(`${API_BASE_URL}/evaluations`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(2500),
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
  return { data: await loadEvaluations(), isRemote: false };
}

/**
 * Guarda o actualiza un borrador técnico.
 */
export async function saveDraftApi(
  evaluation: Evaluation,
): Promise<{ success: boolean; isRemote: boolean; ev?: string }> {
  try {
    const res = await fetch(`${API_BASE_URL}/drafts/${evaluation.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(evaluation),
      signal: AbortSignal.timeout(3000),
    });
    if (res.ok) {
      return { success: true, isRemote: true };
    }
  } catch {
    // Fallback local
  }

  // Guardar en localStorage
  const currentList = await loadEvaluations();
  const exists = currentList.some((r) => r.id === evaluation.id);
  const updatedList = exists
    ? currentList.map((r) => (r.id === evaluation.id ? evaluation : r))
    : [evaluation, ...currentList];
  await saveEvaluations(updatedList);

  return { success: true, isRemote: false };
}

/**
 * Envía la evaluación a revisión técnica.
 */
export async function submitToReviewApi(
  id: string,
  payload: Evaluation,
): Promise<{ success: boolean; missing?: string[]; error?: string }> {
  try {
    const res = await fetch(`${API_BASE_URL}/drafts/${id}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(3000),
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
  reason: string,
): Promise<{ success: boolean; newRevision?: number; error?: string }> {
  try {
    const res = await fetch(`${API_BASE_URL}/evaluations/${id}/reopen`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason }),
      signal: AbortSignal.timeout(3000),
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
