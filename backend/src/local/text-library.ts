import { createHash } from 'node:crypto';
import { normalizeCatalog } from './catalog.js';
export type TextLibraryChunk = {
  id: string;
  source_id: string;
  page: number;
  payload: {
    heading: string;
    text: string;
    sourceSha256?: string;
    startOffset?: number;
    endOffset?: number;
  };
};
export function textKind(heading: string) {
  const value = normalizeCatalog(heading)
    .replace(/^\d+[.)]?\s*/, '')
    .replace(/:$/, '')
    .trim();
  return /^recomendaciones?$/.test(value)
    ? 'recomendacion'
    : /^comentarios?$/.test(value)
      ? 'comentario'
      : /^conclu[sc]iones?$/.test(value)
        ? 'conclusion'
        : /^maquinados?\s*(?:y|\/)\s*recuperaciones?$/.test(value)
          ? 'trabajo'
          : '';
}
export function extractTextLibraryParts(text: string) {
  const p = { text },
    parts: { kind: string; text: string; start: number; end: number }[] = [];
  let current = '',
    kind = '',
    start = 0,
    end = 0;
  const flush = () => {
    if (current.trim() && kind) parts.push({ kind, text: current.trim(), start, end });
    current = '';
  };
  for (const match of p.text.matchAll(/[^\n]+/gu)) {
    const raw = match[0],
      line = raw.trim();
    if (!line) continue;
    const heading = textKind(line);
    if (heading) {
      flush();
      kind = heading;
      continue;
    }
    if (/^[A-ZÁÉÍÓÚÑ0-9/ .()°º#-]{3,}:$/.test(line)) {
      flush();
      if (/N[°º]?\s*PARTE/.test(line)) kind = '';
      continue;
    }
    if (/^\d+[.)]\s*[A-ZÁÉÍÓÚÑ ]+$/.test(line)) {
      flush();
      kind = '';
      continue;
    }
    if (/^(?:Ing\.?\s|Jefe de Operaciones|PHONE:|CALLE OMICRON|www\.)/i.test(line)) {
      flush();
      kind = '';
      continue;
    }
    if (!kind) continue;
    const bullet = /^(?:[•●▪]\s*|[\-–]\s+)/.test(line);
    if (bullet) flush();
    const value = line.replace(/^(?:[•●▪]\s*|[\-–]\s+)/, '');
    if (!current) start = match.index + raw.indexOf(value);
    end = match.index + raw.trimEnd().length;
    current += (current ? ' ' : '') + value;
  }
  flush();
  return parts;
}
export function buildTextLibrary(chunks: TextLibraryChunk[]) {
  const entries = new Map<
    string,
    {
      id: string;
      kind: string;
      text: string;
      occurrences: number;
      sources: {
        chunkId: string;
        sourceId: string;
        page: number;
        sourceSha256?: string;
        startOffset?: number;
        endOffset?: number;
      }[];
    }
  >();
  for (const chunk of chunks) {
    const p = chunk.payload,
      parts = extractTextLibraryParts(p.text);
    for (const { kind, text } of parts) {
      if (
        text.length < 4 ||
        text.length > 500 ||
        /HPI-OP-|SISTEMA INTEGRADO|PHONE:|www\.|@|\bIng\.\s/i.test(text)
      )
        continue;
      const key = kind + '\0' + normalizeCatalog(text);
      let entry = entries.get(key);
      if (!entry) {
        entry = {
          id: createHash('sha256').update(key).digest('hex').slice(0, 24),
          kind,
          text,
          occurrences: 0,
          sources: [],
        };
        entries.set(key, entry);
      }
      if (entry.sources.some((source) => source.chunkId === chunk.id)) continue;
      entry.sources.push({
        chunkId: chunk.id,
        sourceId: chunk.source_id,
        page: chunk.page,
        sourceSha256: p.sourceSha256,
        startOffset: p.startOffset,
        endOffset: p.endOffset,
      });
      entry.occurrences = entry.sources.length;
    }
  }
  return [...entries.values()].sort(
    (a, b) => b.occurrences - a.occurrences || a.text.localeCompare(b.text, 'es'),
  );
}
