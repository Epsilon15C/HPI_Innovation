export function appendQuickText(value: string, text: string) {
  const chosen = text.trim();
  if (!chosen || value.split('\n').some((line) => line.trim() === chosen)) return value;
  return value + (value && !value.endsWith('\n') ? '\n' : '') + chosen;
}
export function appendQuickList(value: string[], text: string) {
  const chosen = text.trim();
  return !chosen || value.some((item) => item.trim() === chosen) ? value : [...value, chosen];
}
