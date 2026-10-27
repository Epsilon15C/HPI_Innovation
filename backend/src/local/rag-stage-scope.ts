// v3 grammar: an explicit stage is an identity qualifier, never a total stage count.
// Keep this module immutable when a future policy changes these rules.
const ordinalNames=[['primer','primero','primera'],['segundo','segunda'],['tercer','tercero','tercera'],['cuarto','cuarta'],['quinto','quinta'],['sexto','sexta'],['septimo','septima'],['octavo','octava'],['noveno','novena'],['decimo','decima'],['undecimo','undecima'],['duodecimo','duodecima']];
const named=new Map(ordinalNames.flatMap((names,i)=>names.map(name=>[name,i+1] as const)));
const roman=['i','ii','iii','iv','v','vi','vii','viii','ix','x','xi','xii','xiii','xiv','xv','xvi','xvii','xviii','xix','xx'];
const numeric=(token:string)=>{const m=token?.match(/^([1-9]|1[0-9]|20)(?:a|o|da|do|ra|ro|ta|to|ma|mo)?$/);return m?Number(m[1]):named.get(token)||((roman.indexOf(token)+1)||undefined);};
type Stages={numbers:Set<number>;unknown:boolean};
function stages(value:string):Stages{
 const decimal=/\betapas?\s+\d+[.,]\d+\b|\b\d+[.,]\d+\s+etapas?\b/iu.test(value);
 const tokens=value.normalize('NFKD').replace(/\p{M}/gu,'').toLocaleLowerCase('es').match(/[\p{L}\p{N}]+/gu)||[],numbers=new Set<number>();let unknown=false;
 for(let i=0;i<tokens.length;i++){
  if(tokens[i]!=='etapa'&&tokens[i]!=='etapas')continue;
  // A numeric count before plural etapas describes the whole cylinder.
  if(tokens[i]==='etapas'&&/^\d+$/.test(tokens[i-1]||'')&&tokens[i-2]!=='y')continue;
  let found=false;
  for(const direction of [-1,1]){
   let at=i+direction;
   if(direction===-1&&['a','o'].includes(tokens[at])&&/^\d+$/.test(tokens[at-1]||''))at--;
   while(at>=0&&at<tokens.length){
    const n=numeric(tokens[at]);if(!n)break;found=true;numbers.add(n);at+=direction;
    if(tokens[at]==='y')at+=direction;
   }
  }
  if(!found)unknown=true;
 }
 return {numbers,unknown:unknown||decimal};
}
export function stageScopeMatcher(component:string){
 const own=stages(component),identity=!own.unknown&&own.numbers.size===1?[...own.numbers][0]:undefined;
 return (text:string,metadata='')=>{
  const mentions=[stages(text),stages(metadata)];
  if(mentions.some(m=>m.unknown))return false;
  return mentions.every(m=>!m.numbers.size||(identity!==undefined&&[...m.numbers].every(n=>n===identity)));
 };
}
