// One command for both websites:  node tools/publish.mjs
//   node tools/publish.mjs build        only puts them together in dist/web and dist/tour
//   node tools/publish.mjs web|tour     publishes one of them
// The texts, prices and addresses come from shared/config.js and shared/apartments.json.
import {createRequire} from 'node:module';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import vm from 'node:vm';import {spawn} from 'node:child_process';import {fileURLToPath,pathToFileURL} from 'node:url';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),at=(...p)=>path.join(ROOT,...p),arg=process.argv[2]??'all';
const box={window:{}};vm.runInNewContext(fs.readFileSync(at('shared/config.js'),'utf8'),box);const S=box.window.SITE,FLATS=JSON.parse(fs.readFileSync(at('shared/apartments.json'),'utf8')).apartments;
/* names on Cloudflare: the first part of the workers.dev address, or what stands in tools/names.json (needed for a client's own domain) */
const NAMES=JSON.parse(fs.readFileSync(at('tools/names.json'),'utf8'));
/* safety: the page that was there before belongs to nobody here. The owner's order of 28 Dec 2026 */
for(const n of[NAMES.site,NAMES.tour])if(NAMES.never.includes(n)){console.error(`"${n}" may not be published from here (tools/names.json, "never")`);process.exit(1)}
const fill=s=>s.replaceAll('{{site}}',S.links.site).replaceAll('{{tour}}',S.links.tour),TEXT=/\.(html|txt|xml)$|^_(headers|redirects)$/;
/* big files are linked, not copied: fast and without a second 800 MB on the disk */
function lay(from,to,skip=()=>false){for(const f of fs.readdirSync(from,{withFileTypes:true})){const a=path.join(from,f.name),b=path.join(to,f.name);if(skip(a))continue;if(f.isDirectory()){fs.mkdirSync(b,{recursive:true});lay(a,b,skip)}else if(TEXT.test(f.name))fs.writeFileSync(b,fill(fs.readFileSync(a,'utf8')));else{try{fs.linkSync(a,b)}catch{fs.copyFileSync(a,b)}}}}
async function build(parts){const D=at('dist');for(const k of parts){const d=path.join(D,k);if(path.dirname(d)!=D)throw Error('path');fs.rmSync(d,{recursive:true,force:true});fs.mkdirSync(d,{recursive:true});lay(at('shared'),d);lay(at(k),d,a=>k=='web'&&/[\\/](page\.mjs|page\.css)$/.test(a))}
 if(parts.includes('web')){const {page}=await import(pathToFileURL(at('web/page.mjs')).href);fs.writeFileSync(path.join(D,'web/index.html'),fill(page(S,FLATS,fs.readFileSync(at('web/page.css'),'utf8'))))}
 /* the code of the 3D without comments and spaces. A new file, never into the linked one */
 if(parts.includes('tour')){const esb=createRequire(path.join(os.homedir(),'.cloudflare-tool/node_modules/wrangler/package.json'))('esbuild'),J=path.join(D,'tour/js');for(const f of fs.readdirSync(J))if(f.endsWith('.js')){const p=path.join(J,f),{code}=await esb.transform(fs.readFileSync(p,'utf8'),{minify:true,legalComments:'inline',charset:'utf8'});fs.unlinkSync(p);fs.writeFileSync(p,code)}}
 for(const k of parts){const u=S.links[k=='web'?'site':'tour'];fs.writeFileSync(path.join(D,k,'robots.txt'),`User-agent: *\nAllow: /\nSitemap: ${u}/sitemap.xml\n`);fs.writeFileSync(path.join(D,k,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${u}/</loc></url></urlset>\n`);
  fs.writeFileSync(path.join(D,`wrangler.${k}.jsonc`),JSON.stringify({name:NAMES[k=='web'?'site':'tour'],account_id:NAMES.account,compatibility_date:'2026-12-01',/* a client's own address (not workers.dev) is connected to the website by Cloudflare itself */...(u.endsWith('.workers.dev')?{workers_dev:true}:{workers_dev:false,routes:[{pattern:new URL(u).host,custom_domain:true}]}),preview_urls:false,assets:{directory:'./'+k}},null,1))}
 console.log('put together:',parts.join(', '))}
const deploy=k=>new Promise(async ok=>{const w=path.join(os.homedir(),'.cloudflare-tool/node_modules/wrangler/bin/wrangler.js');for(let i=1;i<=6;i++){const r=await new Promise(done=>{let t='';const p=spawn(process.execPath,[w,'deploy','-c',`wrangler.${k}.jsonc`],{cwd:at('dist'),env:{...process.env,WRANGLER_HIDE_BANNER:'true'}});p.stdout.on('data',d=>t+=d);p.stderr.on('data',d=>t+=d);p.on('close',c=>done({c,t}))});if(!r.c){console.log(k,'online after try',i,r.t.match(/https:\/\/\S+/)?.[0]??'');return ok(true)}console.log(k,'try',i,'failed:',r.t.replace(/\s+/g,' ').slice(-400));await new Promise(s=>setTimeout(s,4000))}ok(false)});
/* only the part that is published is put together again, so an upload of the other one is never disturbed */
await build(arg=='web'||arg=='tour'?[arg]:['web','tour']);if(arg!='build'){const L=arg=='all'?['tour','web']:[arg],R=await Promise.all(L.map(deploy));process.exit(R.every(Boolean)?0:1)}
