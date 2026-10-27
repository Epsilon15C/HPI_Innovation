import {readdir,readFile,writeFile,stat,utimes} from 'node:fs/promises';
import {join} from 'node:path';
import {gzipSync,gunzipSync} from 'node:zlib';
let count=0,originalBytes=0,gzipBytes=0;
async function visit(directory){for(const entry of await readdir(directory,{withFileTypes:true})){
 const file=join(directory,entry.name);if(entry.isDirectory()){await visit(file);continue;}if(!entry.isFile()||! /\.(js|css|svg)$/u.test(entry.name))continue;
 const bytes=await readFile(file),compressed=gzipSync(bytes);if(!gunzipSync(compressed).equals(bytes))throw Error('La compresión no conserva el archivo');const info=await stat(file);await writeFile(file+'.gz',compressed);await utimes(file+'.gz',info.atime,info.mtime);count++;originalBytes+=bytes.length;gzipBytes+=compressed.length;
}}
for(const directory of ['dist/assets','dist-client/assets'])await visit(directory);
console.log(JSON.stringify({precompressedAssets:count,originalBytes,gzipBytes,verified:true}));
