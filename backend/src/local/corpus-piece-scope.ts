import {createHash} from 'node:crypto';
import {extractTextLibraryParts,textKind,type TextLibraryChunk} from './text-library.js';
import {normalizeCatalog} from './catalog.js';
import {validatePieceScopeProfile,type PieceScopeProfile} from './rag-piece-scope.js';
import {assessTextSafety} from './text-safety.js';
export type SourcePage={source_id:string;page:number;text:string};
type Header={text:string;page:number;startOffset:number;endOffset:number};
const words=(s:string)=>normalizeCatalog(s).match(/[\p{L}\p{N}]+/gu)||[];
const same=(a:string,b:string)=>a===b||a===b+'s'||a===b+'es'||b===a+'s'||b===a+'es';
const partKey=(kind:string,text:string,component:string)=>createHash('sha256').update(JSON.stringify([kind,normalizeCatalog(text),component])).digest('hex').slice(0,24);
// Document structure, not a mechanical or damage classifier. All assigned text is literal.
export function scopedTextLibrary(chunks:TextLibraryChunk[],pages:SourcePage[],sha256:string,profile:PieceScopeProfile){
 validatePieceScopeProfile(profile);
 const terms=profile.config.families.flatMap(f=>f.aliases.map(alias=>({family:f.id,tokens:words(alias)}))),events=new Map<string,{at:number;header:Header|null}[]>();
 for(const sourceId of new Set(chunks.map(c=>c.source_id))){let current:Header|null=null,last=0;for(const page of pages.filter(p=>p.source_id===sourceId).sort((a,b)=>a.page-b.page)){
  if(page.page!==last+1)current=null;last=page.page;const list=[{at:0,header:current}];
  for(const match of page.text.matchAll(/[^\r\n]+/gu)){
   const line=match[0].trim();if(['trabajo','conclusion'].includes(textKind(line))||/^(?:control dimensional|listado de repuestos)/u.test(normalizeCatalog(line))){current=null;list.push({at:match.index,header:null});continue;}const m=line.match(/^(.{2,150}):(?:\s*(.*))?$/u);if(!m)continue;if(m[1]!==m[1].toLocaleUpperCase('es')){if(!m[2]?.trim()&&!textKind(line)&&!/^[•●▪–-]/u.test(line)){current=null;list.push({at:match.index,header:null});}continue;}
   const label=m[1].replace(/^\d+[.)]?\s*/u,'').replace(/\s+N[°ºO.]?\s*(?:DE\s+)?PARTE.*$/iu,'').trim(),tokens=words(label);
   if(/^(?:comentarios?|recomendaciones?)$/u.test(normalizeCatalog(label)))continue;
   if(/^(?:phone|telefono|codigo|fecha|revision)$/u.test(normalizeCatalog(label))||/^n[°ºo.]?\s*(?:de\s*)?parte$/iu.test(label))continue;
   const own=terms.filter(t=>t.tokens.every((w,i)=>tokens[i]!==undefined&&same(w,tokens[i])));
   if(own.length&&new Set(own.map(t=>t.family)).size===1&&assessTextSafety(label).status==='clear')current={text:label,page:page.page,startOffset:[...page.text.slice(0,match.index)].length,endOffset:[...page.text.slice(0,match.index+match[0].length)].length};
   else if(!m[2]?.trim())current=null;else continue;
   list.push({at:match.index,header:current});
  }events.set(sourceId+':'+page.page,list);
 }}
 const entries=new Map<string,{id:string;kind:string;text:string;component:string;sources:any[]}>();
 for(const chunk of chunks){const p=chunk.payload,page=pages.find(page=>page.source_id===chunk.source_id&&page.page===chunk.page),characters=page?[...page.text]:[],valid=!!page&&p.sourceSha256===sha256&&Number.isSafeInteger(p.startOffset)&&Number.isSafeInteger(p.endOffset)&&p.startOffset!>=0&&p.endOffset!>=p.startOffset!&&p.endOffset!<=characters.length&&characters.slice(p.startOffset,p.endOffset).join('')===p.text,prefix=valid?characters.slice(0,p.startOffset).join('').length:0;
  for(const part of extractTextLibraryParts(p.text)){
   if(part.text.length<4||part.text.length>500||/HPI-OP-|SISTEMA INTEGRADO|PHONE:|www\.|@|\bIng\.\s/i.test(part.text))continue;
   const at=prefix+part.start,event=valid?(events.get(chunk.source_id+':'+chunk.page)||[]).filter(e=>e.at<=at).at(-1):undefined,header=['comentario','recomendacion'].includes(part.kind)?event?.header:null,component=header?.text||'',id=partKey(part.kind,part.text,component),entry=entries.get(id)||{id,kind:part.kind,text:part.text,component,sources:[]};
   const scope={policy:'historical-piece-header-v1',status:component?'explicit':'unknown',vocabularySha256:profile.sha256,offsetUnit:'unicode_codepoints',...(header?{header}:{}),reason:component?'literal_header':!valid?'unverified_block':'no_explicit_piece',...(valid?{page:chunk.page,startOffset:[...page!.text.slice(0,at)].length,endOffset:[...page!.text.slice(0,prefix+part.end)].length}:{})};
   entry.sources.push({chunkId:chunk.id,sourceId:chunk.source_id,page:chunk.page,sourceSha256:p.sourceSha256,startOffset:p.startOffset,endOffset:p.endOffset,componentScope:scope});entries.set(id,entry);
  }
 }
 return [...entries.values()];
}
