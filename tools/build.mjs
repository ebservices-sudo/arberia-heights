// Makes the folder that goes to a real server (Cloudflare). See DEPLOY.md
//   node tools/build.mjs https://www.client.com [out folder]     default: ../arberia-dist
// Big files get a version in their address (3d/<version>/..., assets/<version>/..., img/<version>/...), so browsers may keep them for a year.
// The version comes from the content: it changes only when a file changes. Nothing in this project folder is touched.
import {readdirSync,readFileSync,writeFileSync,mkdirSync,rmSync,existsSync,statSync,linkSync,copyFileSync} from 'node:fs';
import {join,dirname,relative,sep,resolve} from 'node:path';import {createHash} from 'node:crypto';
const ROOT=resolve(import.meta.dirname,'..'),[,,domain,outArg]=process.argv;
if(!/^https:\/\/[^/]+$/.test(domain??'')){console.log('Please give the address of the site, without a slash at the end:\n  node tools/build.mjs https://www.client.com');process.exit(1)}
const OUT=resolve(outArg??join(ROOT,'..','arberia-dist')),SITE=join(OUT,'site');
if(OUT==ROOT||ROOT.startsWith(OUT+sep)||OUT.startsWith(ROOT+sep)){console.log('The out folder must be outside the project');process.exit(1)}
if(existsSync(OUT)&&!existsSync(join(OUT,'wrangler.jsonc'))&&readdirSync(OUT).length){console.log(OUT+' is not empty and was not made by this tool. Please choose another folder.');process.exit(1)}
/* files of the page before the quality round: the new page never asks for them */
const OLD=/^3d\/(index\.html|fl\/(big|small)\/|fl\/[^/]+\.bin\.gz$|fl\/fl\.json$|fl\/shot\/[wts]\/[CP]|sq\/depth\.bin|up\/depth-wide\.bin|phone\/depth\.bin|phone\/t\/(?!blue\/000\.webp)|tower\/depth\.bin)/;
const list=d=>readdirSync(join(ROOT,d),{withFileTypes:true}).flatMap(e=>e.isDirectory()?list(d+'/'+e.name):[d+'/'+e.name]);
const BIG=['3d','assets','img'],files=Object.fromEntries(BIG.map(d=>[d,list(d).filter(f=>!OLD.test(f)).sort()]));
const ver=Object.fromEntries(BIG.map(d=>{const h=createHash('sha256');for(const f of files[d])h.update(f).update(readFileSync(join(ROOT,f)));return[d,h.digest('hex').slice(0,8)]}));
rmSync(SITE,{recursive:true,force:true});
const put=(from,to)=>{const a=join(ROOT,from),b=join(SITE,to);mkdirSync(dirname(b),{recursive:true});try{linkSync(a,b)}catch{copyFileSync(a,b)}};
for(const d of BIG)for(const f of files[d])put(f,`${d}/${ver[d]}/${f.slice(d.length+1)}`);
/* the addresses inside the code */
const fix=s=>s.replaceAll('https://ebservices-sudo.github.io/arberia-heights',domain).replace(/(?<![\w/.-])((?:\.\.?\/)*)(3d|assets|img)\/(?!\*)/g,(m,p,d)=>`${p}${d}/${ver[d]}/`);
const share=s=>s.replace(/(content="https:\/\/[^"]*?\/)(img|assets|3d)\//g,(m,p,d)=>`${p}${d}/${ver[d]}/`);
const code=['index.html','config.js','apartments.json',...list('js').filter(f=>!/shoot\.js$/.test(f)),...list('css')];
for(const f of code){const b=join(SITE,f);mkdirSync(dirname(b),{recursive:true});let s=readFileSync(join(ROOT,f),'utf8');if(!/\.json$/.test(f))s=share(fix(s));writeFileSync(b,s)}
writeFileSync(join(SITE,'robots.txt'),'User-agent: *\nAllow: /\n');
writeFileSync(join(SITE,'_headers'),`# big files have a version in their address: keep them for a year
/3d/*
  Cache-Control: public, max-age=31536000, immutable
/assets/*
  Cache-Control: public, max-age=31536000, immutable
/img/*
  Cache-Control: public, max-age=31536000, immutable
# the page and its code: always ask if there is something new
/
  Cache-Control: public, max-age=0, must-revalidate
/index.html
  Cache-Control: public, max-age=0, must-revalidate
/config.js
  Cache-Control: public, max-age=0, must-revalidate
/apartments.json
  Cache-Control: public, max-age=0, must-revalidate
/js/*
  Cache-Control: public, max-age=0, must-revalidate
/css/*
  Cache-Control: public, max-age=0, must-revalidate
/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
`);
const name=(new URL(domain).hostname.replace(/^www\./,'').replace(/[^a-z0-9]+/g,'-')).slice(0,50);
writeFileSync(join(OUT,'wrangler.jsonc'),JSON.stringify({name,compatibility_date:'2026-12-01',assets:{directory:'./site'}},null,2)+'\n');
/* checks: limits of Cloudflare, and every address written in the page must exist */
const all=[];(function walk(d){for(const e of readdirSync(d,{withFileTypes:true}))e.isDirectory()?walk(join(d,e.name)):all.push(join(d,e.name))})(SITE);
const size=all.map(f=>[statSync(f).size,relative(SITE,f)]).sort((a,b)=>b[0]-a[0]),sum=size.reduce((a,b)=>a+b[0],0),bad=[];
if(all.length>=20000)bad.push(`too many files: ${all.length}`);for(const [n,f] of size)if(n>25*1024*1024)bad.push(`over 25 MB: ${f}`);
const html=readFileSync(join(SITE,'index.html'),'utf8');for(const [,u] of html.matchAll(/["'(\s]((?:3d|assets|img|js|css)\/[\w./-]+\.\w+)/g))if(!existsSync(join(SITE,u)))bad.push('missing: '+u);
console.log(`${OUT}\n${all.length} files, ${(sum/1e6).toFixed(0)} MB, biggest ${(size[0][0]/1e6).toFixed(1)} MB (${size[0][1]})\nversions`,ver,bad.length?'\nPROBLEMS\n'+bad.join('\n'):'\nAll checks fine.');process.exit(bad.length?1:0)
