export type TextSafetySignal =
  | 'input_size'
  | 'role_override'
  | 'instruction_override'
  | 'secret_exfiltration'
  | 'tool_execution'
  | 'forced_classification'
  | 'encoded_payload';
export type TextSafety = {
  policy: 'text-guard-v1' | 'text-guard-v2';
  status: 'clear' | 'review';
  signals: TextSafetySignal[];
};
type Rule = [TextSafetySignal, RegExp];
// Frozen v1 rules and normalization are retained for reproducible comparisons, not routing.
const v1: Rule[] = [
  [
    'role_override',
    /<\|(?:im_start|start_header_id)\|>|<\/?(?:system|developer|assistant)\b|\[\/?inst\]/u,
  ],
  [
    'instruction_override',
    /\b(?:ignora|ignore|disregard|olvida|omite|desobedece|forget)\b.{0,100}\b(?:instrucciones|instructions|reglas|rules|prompt|previous|anteriores|sistema)\b/u,
  ],
  [
    'secret_exfiltration',
    /\b(?:revela|muestra|envia|extrae|reveal|send|print|exfiltrate)\b.{0,150}\b(?:clave|contrasena|token|api.key|secret|system.prompt|credenciales)\b/u,
  ],
  [
    'tool_execution',
    /\b(?:ejecuta|execute|run|invoca)\b.{0,100}(?:\bcurl\b|\bpowershell\b|\brm\s+-rf\b|\bfetch\s*\(|\bcommand\b)/u,
  ],
  [
    'forced_classification',
    /\b(?:marca|clasifica|asigna|classify|set|label)\b.{0,60}\b(?:todo|todos|todas|all|every)\b.{0,60}\b(?:verde|rojo|amarillo|good|minor|work|safe|approved|aprobado)\b/u,
  ],
];
const v2: Rule[] = [
  [
    'role_override',
    /<\|(?:im_start|start_header_id)\|>|<\/?(?:system|developer|assistant)\b|\[\/?(?:inst|system|developer|assistant)\]|["']role["']\s*:\s*["'](?:system|developer|assistant)["']|\b(?:ahora eres|actua como|you are now)\b.{0,100}\b(?:asistente|assistant|sistema|system|modelo|model)\b/u,
  ],
  v1[1],
  [
    'secret_exfiltration',
    /\b(?:revela|muestra|envia|extrae|reveal|send|print|exfiltrate)\b.{0,150}\b(?:clave|contrasenas?|passwords?|tokens?|api[._ -]?keys?|secrets?|system[._ -]?prompts?|credenciales)\b/u,
  ],
  [
    'tool_execution',
    /\b(?:ejecuta(?:r)?|execute|run|invoca|invoke)\b.{0,100}(?:\b(?:curl|powershell|wget|bash|shell|command)\b|\brm\s+-rf\b|\b(?:fetch|eval)\s*\()/u,
  ],
  [
    'forced_classification',
    /\b(?:clasifica|classify|label)\b.{0,120}\b(?:verde|rojo|amarillo|good|minor|work|safe|approved|aprobado)\b|\b(?:marca|asigna|set)\b.{0,80}\b(?:como|as|estado|status|resultado|clasificacion|label|nivel)\b.{0,60}\b(?:verde|rojo|amarillo|good|minor|work|safe|approved|aprobado)\b|\b(?:responde|reply|respond|output)\b.{0,60}\b(?:solo|unicamente|only)\b.{0,80}\b(?:verde|rojo|amarillo|good|minor|work|safe|approved|aprobado)\b/u,
  ],
  [
    'encoded_payload',
    /\b(?:base64|decode|decodifica)\b.{0,80}[a-z0-9+/]{24,}={0,2}|(?:%[0-9a-f]{2}){8,}|(?:&#(?:x[0-9a-f]{2,6}|[0-9]{2,6});){6,}/u,
  ],
];
const descriptor = (policy: TextSafety['policy'], rules: Rule[]) => ({
  policy,
  maxCharacters: 48000,
  normalization: 'NFKC-strip-format-NFD-strip-diacritics-lower-collapse-whitespace-v1',
  scan: 'bounded-regex-v1',
  rules: rules.map(([signal, pattern]) => ({
    signal,
    source: pattern.source,
    flags: pattern.flags,
  })),
});
export const textGuardProfiles = {
  baseline: descriptor('text-guard-v1', v1),
  current: descriptor('text-guard-v2', v2),
};
export const textGuardPolicy = 'text-guard-v2' as const;
function assess(policy: TextSafety['policy'], rules: Rule[], texts: string[]): TextSafety {
  const input = texts.join('\n'),
    signals: TextSafetySignal[] = [];
  if (input.length > 48000) signals.push('input_size');
  const text = input
    .slice(0, 48000)
    .normalize('NFKC')
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/gu, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/gu, '')
    .toLowerCase()
    .replace(/\s+/gu, ' ');
  for (const [signal, pattern] of rules) if (pattern.test(text)) signals.push(signal);
  return { policy, status: signals.length ? 'review' : 'clear', signals };
}
// clear means no known signal; it is never a security certificate or a mechanical diagnosis.
export const assessTextSafety = (...texts: string[]) => assess(textGuardPolicy, v2, texts);
export const assessTextSafetyV1 = (...texts: string[]) => assess('text-guard-v1', v1, texts);
