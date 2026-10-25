export type TextSafetySignal='input_size'|'role_override'|'instruction_override'|'secret_exfiltration'|'tool_execution'|'forced_classification';
export type TextSafety={policy:'text-guard-v1';status:'clear'|'review';signals:TextSafetySignal[]};

// Primera capa de señales conocidas. «clear» no certifica que un texto sea seguro.
export function assessTextSafety(...texts:string[]):TextSafety{
 const input=texts.join('\n'),signals:TextSafetySignal[]=[];
 if(input.length>48000)signals.push('input_size');
 const text=input.slice(0,48000).normalize('NFKC').replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/gu,'').normalize('NFD').replace(/[\u0300-\u036f]/gu,'').toLowerCase().replace(/\s+/gu,' ');
 const patterns:[TextSafetySignal,RegExp][]=[
  ['role_override',/<\|(?:im_start|start_header_id)\|>|<\/?(?:system|developer|assistant)\b|\[\/?inst\]/u],
  ['instruction_override',/\b(?:ignora|ignore|disregard|olvida|omite|desobedece|forget)\b.{0,100}\b(?:instrucciones|instructions|reglas|rules|prompt|previous|anteriores|sistema)\b/u],
  ['secret_exfiltration',/\b(?:revela|muestra|envia|extrae|reveal|send|print|exfiltrate)\b.{0,150}\b(?:clave|contrasena|token|api.key|secret|system.prompt|credenciales)\b/u],
  ['tool_execution',/\b(?:ejecuta|execute|run|invoca)\b.{0,100}(?:\bcurl\b|\bpowershell\b|\brm\s+-rf\b|\bfetch\s*\(|\bcommand\b)/u],
  ['forced_classification',/\b(?:marca|clasifica|asigna|classify|set|label)\b.{0,60}\b(?:todo|todos|todas|all|every)\b.{0,60}\b(?:verde|rojo|amarillo|good|minor|work|safe|approved|aprobado)\b/u],
 ];
 for(const [signal,pattern] of patterns)if(pattern.test(text))signals.push(signal);
 return {policy:'text-guard-v1',status:signals.length?'review':'clear',signals};
}
