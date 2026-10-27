// Offline renderer: the exact same kernel as PhotoInspection's worker, no DB/model/network.
import {readFile,writeFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {applyPhotoRecipe,type PhotoRecipe} from '../shared/photo-inspection.js';
import {describePhoto} from '../shared/photo-suggestions.js';
async function main(){
const jobPath=resolve(process.argv[2]||''),root=dirname(jobPath);
const jobs=JSON.parse(await readFile(jobPath,'utf8')) as {id:string;width:number;height:number;recipe:PhotoRecipe}[];
const results=[];
for(const job of jobs){
 if(!/^CASO-\d{3}$/.test(job.id))throw new Error('ID de caso inválido');
 const buffer=await readFile(resolve(root,job.id,'input.rgba'));
 const source={width:job.width,height:job.height,data:new Uint8ClampedArray(buffer)};
 const zone=applyPhotoRecipe(source,{...job.recipe,steps:[],edgeStyle:undefined}),detail=applyPhotoRecipe(source,job.recipe);
 const pixels={zone,detail},hashes:Record<string,string>={};
 for(const [name,p] of Object.entries(pixels)){await writeFile(resolve(root,job.id,name+'.rgba'),p.data);hashes[name]=createHash('sha256').update(p.data).digest('hex');}
 results.push({id:job.id,width:detail.width,height:detail.height,pixelSha256:hashes,features:{whole:describePhoto(source),zone:describePhoto(zone)}});
}
await writeFile(resolve(root,'rendered.json'),JSON.stringify(results,null,2)+'\n');
process.stdout.write(JSON.stringify({cases:results.length,kernel:'shared/photo-inspection.ts'})+'\n');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
