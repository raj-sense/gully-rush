// Build just the former origin's migration page. No game backend or dependencies.
import {readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync} from 'node:fs';
import {Script} from 'node:vm';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const out='legacy-public';
const copy=(file, name=file.split('/').pop())=>copyFileSync(file,out+'/'+name);
const template=readFileSync('legacy/index.html','utf8');
for(const name of ['src/transfer.js','legacy/sw.js'])new Script(readFileSync(name,'utf8'));
for(const route of ['', 'race/', 'blr/', 'kol/', 'mum/', 'del/']){
  mkdirSync(out+'/'+route,{recursive:true});
  const art='rush-'+(route&&route!=='race/'?route.slice(0,-1):'india')+'.jpg';
  writeFileSync(out+'/'+route+'index.html',template.replace('rush-india.jpg',art));
  copy('src/'+art);
}
for(const file of ['legacy/_headers','legacy/sw.js','legacy/move.css','src/transfer.js','src/app-icons/favicon.ico'])copy(file);
if(existsSync('legacy/_redirects'))copy('legacy/_redirects');
console.log('Built the Gully Rush transfer page and all five deep links in '+out);
