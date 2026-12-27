// node tools/test.mjs TARGET : makes the test address TARGET/test/ from this folder. TARGET = a copy of the live page (branch main).
// The page gets its own code (index, js, css, texts), the big files (3d, img, assets) are shared with the live page. New picture sets must be in TARGET/3d already.
// Nothing outside TARGET/test/ is written. The page is not indexed.
import {readFileSync as rd,writeFileSync as wr,mkdirSync,readdirSync,rmSync,existsSync,statSync} from 'node:fs';import {join,dirname} from 'node:path';import {fileURLToPath} from 'node:url';
const HERE=join(dirname(fileURLToPath(import.meta.url)),'..'),TO=process.argv[2];if(!TO||!existsSync(join(TO,'index.html'))){console.error('TARGET must be a copy of the live page');process.exit(1)}
const OUT=join(TO,'test');rmSync(OUT,{recursive:true,force:true});for(const d of['','js','css'])mkdirSync(join(OUT,d),{recursive:true});
const t=f=>rd(join(HERE,f),'utf8'),put=(f,s)=>wr(join(OUT,f),s);
// 3d/..., img/..., assets/... at the start of a path: one folder up
const up=s=>s.replace(/(["'`(,\s=])(?:\.\/)?((?:3d|img|assets)\/)/g,'$1../$2');
let h=up(t('index.html'));
if(!/<meta name="robots"/.test(h))h=h.replace('<title>','<meta name="robots" content="noindex,nofollow">\n<title>');
put('index.html',h);
for(const f of readdirSync(join(HERE,'css')))put('css/'+f,t('css/'+f).replace(/url\((["']?)\.\.\//g,'url($1../../'));
for(const f of readdirSync(join(HERE,'js'))){let s=t('js/'+f);if(f=='site.js')s=up(s);if(f=='pdf.js')s=s.replace("'../assets/","'../../assets/");put('js/'+f,s)}
for(const f of['config.js','apartments.json'])put(f,t(f));
// every file the page and the styles name must exist
const miss=new Set;const see=(s,base)=>{for(const m of s.matchAll(/(?:\.\.\/)+(?:3d|img|assets)\/[\w./-]+\.\w+/g))if(!existsSync(join(OUT,base,m[0])))miss.add(m[0])};
see(h,'');for(const f of readdirSync(join(OUT,'css')))see(rd(join(OUT,'css',f),'utf8'),'css');see(rd(join(OUT,'js/site.js'),'utf8'),'');
const sum=d=>readdirSync(d,{withFileTypes:true}).reduce((a,e)=>a+(e.name=='.git'?0:e.isDirectory()?sum(join(d,e.name)):statSync(join(d,e.name)).size),0);
console.log('test page',(sum(OUT)/1048576).toFixed(2),'MB, everything',(sum(TO)/1048576).toFixed(1),'MB (limit 950)',miss.size?'MISSING '+[...miss].slice(0,12).join(' '):'no file missing',/noindex/.test(h)?'noindex':'INDEXED!');
