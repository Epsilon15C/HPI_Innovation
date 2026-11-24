import { validateSuggestionPool, type SuggestionPool } from '../../../shared/photo-suggestions';
let cached: { value: SuggestionPool; at: number } | undefined;
export async function loadPhotoSuggestionPool(
  signal: AbortSignal,
  refresh = false,
): Promise<SuggestionPool> {
  if (!refresh && cached && Date.now() - cached.at < 300_000) return cached.value;
  const response = await fetch('/api/local/inspection-cases/suggestions', {
    signal,
    cache: 'no-store',
  });
  if (!response.ok) throw new Error('Sugerencias no disponibles.');
  const value: unknown = await response.json();
  validateSuggestionPool(value);
  cached = { value, at: Date.now() };
  return value;
}
