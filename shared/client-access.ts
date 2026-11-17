/** Same high-entropy credential accepted by the existing delivery session API. */
export function clientAccessCode(value:string):string|null {
 const code=value.trim();return /^[A-Za-z0-9_-]{43}$/.test(code)?code:null;
}
export function privateDeliveryAccess(base:string,token:string){
 const url=new URL(base),code=clientAccessCode(token);
 if(!code||!['http:','https:'].includes(url.protocol)||url.hash||url.search||url.username||url.password)throw new Error('Acceso privado no válido');
 return {url:url.href,code};
}
