export type PageReview = { checked: boolean; fingerprint: string; notApplicable?: boolean };
export type PageState = 'red' | 'yellow' | 'green';
function canonical(value: any): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null';
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  return (
    '{' +
    Object.keys(value)
      .sort()
      .map((k) => JSON.stringify(k) + ':' + canonical(value[k]))
      .join(',') +
    '}'
  );
}
/** UI change detector only; not a signature, approval token or artifact integrity hash. */
export function pageFingerprint(payload: unknown): string {
  const s = canonical(payload);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16) + ':' + s.length;
}
export function pageState(
  requiredMissing: string[],
  payload: unknown,
  review?: PageReview,
  optionalPending = false,
): PageState {
  if (requiredMissing.length) return 'red';
  if (optionalPending && !review?.notApplicable) return 'yellow';
  return review?.checked && review.fingerprint === pageFingerprint(payload) ? 'green' : 'yellow';
}
