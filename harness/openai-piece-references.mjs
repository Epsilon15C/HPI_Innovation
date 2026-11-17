const normalize=value=>String(value||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
export function selectPieceReferences(records,query,limit=3){
 if(!query.scopeKey||!query.sourceSha256)return [];
 const terms=new Set(normalize(query.observation+' '+query.currentText).split(' ').filter(t=>t.length>2)),candidates=[];
 for(const row of records){
  if(row.scopeKey!==query.scopeKey||!row.source?.sha256||row.source.sha256===query.sourceSha256)continue;
  for(const text of row.recommendations){
   const words=normalize(text).split(' '),overlap=words.filter(t=>terms.has(t)).length,exact=normalize(text)===normalize(query.currentText),score=(exact?2:0)+overlap/Math.max(words.length,1);
   if(!overlap)continue;
   candidates.push({id:row.id+':'+row.recommendations.indexOf(text),kind:'recomendacion',text,component:row.heading,sourceId:row.source.id,sourceVersion:row.source.sha256,sourceTitle:'Informe histórico',sourceSha256:row.source.sha256,modelKey:'heading-bounded-lexical-v1',citation:'Página '+row.source.page,reference:{page:row.source.page,heading:row.heading,scopeKey:row.scopeKey,blockId:row.id,observations:row.observations,ot:row.source.ot},score});
  }
 }
 candidates.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));const seen=new Set();return candidates.filter(row=>{const value=normalize(row.text);if(seen.has(value))return false;seen.add(value);return true;}).slice(0,limit);
}
/** Supplemental explanations; never replaces the backend validator or accepts a rejected value. */
export function proposalDiagnostics(value,packet){
 const issues=[];if(!value||!Array.isArray(value.paragraphs))return ['shape'];
 if((value.status==='proposal')!==(value.paragraphs.length>0))issues.push('status_paragraph_mismatch');
 const numbers=text=>[...String(text).matchAll(/[-+]?\d+(?:[.,]\d+)?/gu)].map(m=>m[0].replace(',','.'));
 const allowed=new Set(numbers(packet.focus.observation+' '+packet.focus.currentText+' '+(packet.focus.recommendation||'')));
 for(const paragraph of value.paragraphs){
  if(numbers(paragraph.text).some(n=>!allowed.has(n)))issues.push('new_number');
  if(!Array.isArray(paragraph.citations)||!paragraph.citations.length){issues.push('missing_citation');continue;}
  if(new Set(paragraph.citations.map(citation=>citation.reference)).size!==paragraph.citations.length)issues.push('duplicate_reference');
  for(const citation of paragraph.citations){const ref=packet.references.find(r=>r.id===citation.reference);if(!ref)issues.push('unknown_reference');else if(typeof citation.quote!=='string'||!ref.text.includes(citation.quote))issues.push('non_literal_citation');}
 }
 return [...new Set(issues)];
}
