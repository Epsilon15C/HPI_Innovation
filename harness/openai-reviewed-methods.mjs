import {createHash} from 'node:crypto';
const sha=value=>createHash('sha256').update(value).digest('hex');
const methods={repasado_con_macho:'repasado con macho',mecanizado_recuperacion:'mecanizado o recuperación de la rosca'};
export function applyReviewedMethods(item,reviews){
 const clauses=item.recommendation.split('\n').map(t=>t.trim()),baseId=item.probeOf||item.id;
 const matches=reviews.filter(review=>review.status==='confirmed_method'&&Object.hasOwn(methods,review.method)&&review.blockId===baseId&&review.sourceSha256===item.source.sha256&&review.page===item.source.page&&review.scopeKey===item.scopeKey&&clauses.some(text=>text===review.clauseText&&sha(text)===review.clauseSha256));
 if(!matches.length)return {...item};
 const sourceObservation=item.sourceObservation||item.observation,context=matches.map(review=>'Método confirmado para «'+review.clauseText+'»: '+methods[review.method]+'.').join('\n');
 const classificationRecommendation=clauses.map(text=>{const review=matches.find(review=>review.clauseText===text);return review?text.replace(/[.!?]+$/u,'')+' (método confirmado: '+methods[review.method]+').':text;}).join('\n');
 return {...item,sourceObservation,classificationRecommendation,observation:sourceObservation+'\n'+context,methodEvidence:matches};
}
