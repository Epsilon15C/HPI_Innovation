export const pilotLimits=Object.freeze({projectMicroUsd:20_000_000,runMicroUsd:250_000,reservationMicroUsd:20_000,model:'gpt-6-luna'});
const bad=code=>{throw Error(code);};
export function reservePilot(ledger,projectId,runReserved,id){
 if(ledger.projectId!==projectId)bad('project_identity');
 if(!Number.isSafeInteger(ledger.reservedMicroUsd)||ledger.reservedMicroUsd<0||!Array.isArray(ledger.requests)||!Number.isSafeInteger(runReserved)||runReserved<0||!id||ledger.requests.some(row=>row.id===id))bad('invalid_ledger');
 const accounted=ledger.requests.reduce((sum,row)=>sum+(Number.isSafeInteger(row.reservedMicroUsd)&&row.reservedMicroUsd>0?row.reservedMicroUsd:NaN),0);
 if(!Number.isSafeInteger(accounted)||accounted>ledger.reservedMicroUsd)bad('invalid_ledger');
 if(runReserved+pilotLimits.reservationMicroUsd>pilotLimits.runMicroUsd)bad('run_budget');
 if(ledger.reservedMicroUsd+pilotLimits.reservationMicroUsd>pilotLimits.projectMicroUsd)bad('project_budget');
 return {...ledger,reservedMicroUsd:ledger.reservedMicroUsd+pilotLimits.reservationMicroUsd,requests:[...ledger.requests,{id,reservedMicroUsd:pilotLimits.reservationMicroUsd,status:'reserved'}]};
}
export function validatePilotRequest(url,body){
 if(!['https://api.openai.com/v1/decisions','https://api.openai.com/v1/responses'].includes(url)||body?.model!==pilotLimits.model)bad('endpoint_or_model');
 const images=(body.input||[]).flatMap?.(message=>message?.content||[]).filter(part=>part.type==='input_image')||[];
 if(images.length>1||images.some(image=>!/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(image.image_url)||image.image_url.length>175000))bad('image_limit');
 if(Buffer.byteLength(JSON.stringify(body))>(images.length?196608:48000))bad('request_limit');
 if(url.endsWith('/decisions')){if(!Array.isArray(body.questions)||body.questions.length<1||body.questions.length>32||Object.keys(body).some(k=>!['model','input','questions'].includes(k)))bad('decision_limit');}
 else if(body.store!==false||!Number.isInteger(body.max_output_tokens)||body.max_output_tokens<1||body.max_output_tokens>800||!Array.isArray(body.tools)||body.tools.length||body.tool_choice!=='none')bad('response_limit');
}
/** Upper estimate at current 12-hour cache-write input and standard output rates. Not billing. */
export function estimateUsageMicroUsd(path,usage){
 if(!Number.isSafeInteger(usage?.input_tokens)||usage.input_tokens<0)return null;
 if(path==='/v1/decisions')return Math.ceil(usage.input_tokens*.25);
 if(path!=='/v1/responses'||!Number.isSafeInteger(usage.output_tokens)||usage.output_tokens<0)return null;
 return Math.ceil(usage.input_tokens*.25+usage.output_tokens*.5);
}
export function referenceIsUsable(answer){return answer?.type==='predicate'&&typeof answer.probability==='number'&&Number.isFinite(answer.probability)&&answer.probability>=.8&&answer.probability<=1;}
