export function workOrderName(input: {
  name?: string | null;
  ot: string;
  component?: string | null;
  model?: string | null;
  fileName?: string | null;
}): { value: string; generated: boolean } {
  if (input.name?.trim()) return { value: input.name.trim(), generated: false };
  const ot = input.ot.replace(/^OT[\s:-]*/i, '').trim();
  const description =
    input.component?.trim() ||
    input.fileName?.replace(/\.pdf$/i, '').trim() ||
    'Informe por identificar';
  return {
    value: [`OT ${ot || 'sin número'}`, description, input.model?.trim()]
      .filter(Boolean)
      .join(' · '),
    generated: true,
  };
}
