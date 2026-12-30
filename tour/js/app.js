/*! © 2026 EB Services. All rights reserved. No copying or reuse without written permission. See LICENSE. */
/* Arbëria Heights, one page: the tower is the first screen. Floors, homes and rooms open over the same page, the sections stand below it.
   Three rules: a tap moves in the same frame, nothing waits for a download, no messages while something loads. */
import '../config.js';import './plans.js';
import {makeTower,pose,mod,gap} from './tower.js';import {makePlan,layout} from './plan.js';import {NET,grab,gate,hold,again,stuck,begin,cancel} from './net.js';
const $=q=>document.querySelector(q),B=document.body,HTML=document.documentElement,S=window.SITE,BIG=new URL(window.BIG??'3d/',location.href).href,TOP=$('#top'),LAY=$('#layer'),T=$('#tower'),C=$('#c'),HERO=$('#hero'),TIME=$('#time'),QS=new URLSearchParams(location.search);
const G30=()=>!!window.WebGL2RenderingContext&&!QS.has('no3d');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,touch=matchMedia('(pointer:coarse)').matches,LITE=touch||Math.min(innerWidth,innerHeight)<600,big=(navigator.deviceMemory??8)>=8;
const wait=ms=>new Promise(r=>setTimeout(r,ms)),euro=n=>'€'+n.toLocaleString('en-US'),cap=s=>s[0].toUpperCase()+s.slice(1),turn180=d=>((d+540)%360+360)%360-180,near=(s,a)=>mod(Math.round(a/s)*s),pad=(a,n=3)=>String(Math.round(a)).padStart(n,'0');
const FLATS=[];let HOME='A-14-01',FLOOR=14;const flat=id=>FLATS.find(q=>q.id==id),keyOf=id=>{const f=flat(id);return layout(f.floor).id[0]+f.unit},onFloor=n=>FLATS.filter(f=>f.floor==n),status=L=>L.some(f=>f.status=='available')?'available':L.some(f=>f.status=='reserved')?'reserved':'sold';
const DATA=grab(new URL('apartments.json',location.href).href).then(async b=>{FLATS.push(...JSON.parse(await b.text()).apartments);return FLATS});

/* ---- time of day: 0 day, 1 golden hour, 2 blue hour, 3 night. Between two steps both are mixed ---- */
const TIMES=['day','gold','blue','night'],HOURS=[13,19,20.5,22],WORDS=['Day','Golden hour','Blue hour','Night'],mixOf=v=>{const i=Math.min(2,Math.floor(v)),k=v-i,a=TIMES[k>.995?i+1:i],b=TIMES[k<.005?i:i+1];return{a,b,k:a==b?0:k}},NOW=()=>TIMES[Math.round(tv)];
let tv=2,Q=mixOf(2),glide=0,slid=0;

/* ---- the tower ---- */
const TW=()=>T.clientWidth,TH=()=>T.clientHeight,UPM=matchMedia('(max-aspect-ratio:72/100)'),dir=n=>n=='blue'?'tower/':`tower/${n}/`;
/* which set of pictures this screen gets */
function kind(){const up=UPM.matches,wide={crop:[0,1],mini:n=>`up/${n}/mini-w.webp`,d0:['up/depth-wide.bin',10],grid:[9,18,36],rest:9,keep:40,pack:true,astc:QS.has('astc')},ph={phone:true,saveDraw:true,lanes:2,steps:3,spare:24,stills:2};
 if(QS.has('nopack'))wide.pack=false;
 if(up)return{...wide,...ph,id:'up',free:true,crop:[1159/3840,3319/3840],mini:n=>`sq/${n}/mini.webp`,url:(n,a)=>`sq/${n}/m${pad(a*10,4)}.webp`,still:(n,a)=>`sq/${n}/s${pad(a*10,4)}.webp`,d0:['sq/depth.bin',10]};
 if(LITE)return{...wide,...ph,id:Math.min(innerWidth,innerHeight)<600?'land':'tab',grid:[6,12,18,36],rest:6,keep:60,url:(n,a)=>`phone/t/${n}/${pad(a)}.webp`,still:(n,a)=>`${dir(n)}m/${pad(a)}.webp`,d1:['phone/depth.bin',1]};
 return{...wide,id:'pc',kit:1,spare:big&&navigator.hardwareConcurrency>=8?120:30,lanes:Math.max(1,Math.min(4,(navigator.hardwareConcurrency??4)>>1)),plain:(n,a)=>`${dir(n)}m/${pad(a)}.webp`,url:(n,a)=>`up/${n}/w${pad(a*10,4)}.avif`,still:(n,a)=>`${dir(n)}s/${pad(a)}.webp`}}
let TOW=null,cfg=null,ang=0,sh=0,free=false,vel=0,aim=null,down=null,still=0,shown='',fade=0,last=0,zoom=null,seen=true,raf=0,heading=0,turned=false,DPR=Math.min(devicePixelRatio,LITE?3:2),slow=[],RS=LITE?Math.min(1,2/DPR):1,drawn=0;/* RS: size of the drawing while something moves. At rest always all points of the screen */
/* upright phones: the whole tower stands free between the headline and the buttons, see #hero in app.css */
const fit=(w,h)=>{const [a,b]=cfg.crop,c=b-a;if(cfg.free){const d=h/TH(),H=Math.min(Math.max(h-180*d,w),1.65*w),W=H*16/9;return{W,H,x:w/2-(a+c/2)*W,y:h-96*d-H}}if(c<1){const s=Math.max(h/9,w/(c*16)),W=16*s,H=9*s;return{W,H,x:w/2-(a+c/2)*W,y:(h-H)*.8}}const s=Math.max(w/16,h/9),W=16*s,H=9*s;return{W,H,x:(w-W)/2-(w<h?W*.083:0),y:(h-H)*.8}};
function lens(p){const g=fit(TW(),TH()),s=g.W/4096;return{A:p.f*s,bx:g.x+2048*s,by:g.y+(p.hy-245)*s}}      // focal length and middle point in screen pixels
const see=(p,l,X,Y,Z)=>{const dx=X-p.x,dy=Y-p.y,c=Math.cos(p.t),s=Math.sin(p.t),lat=dx*c+dy*s,fw=dy*c-dx*s;return[l.bx+l.A*lat/fw,l.by-l.A*(Z-p.z)/fw]},STEP=3.76,base=n=>60.59+STEP*(n-14);
/* outline of the walls of one floor that face the camera */
function band(n){const p=pose(mod(sh)),l=lens(p),X=16.4,Y=9.9,K=[[-X,-Y],[X,-Y],[X,Y],[-X,Y]],face=[p.y<-Y,p.x>X,p.y>Y,p.x<-X],i0=[0,1,2,3].find(i=>face[i]&&!face[(i+3)%4]),c=[K[i0]];for(let i=i0;face[i%4]&&c.length<4;i++)c.push(K[(i+1)%4]);const row=z=>c.map(([a,b])=>see(p,l,a,b,z));return[...row(base(n)-.1),...row(base(n)+STEP-.1).reverse()]}
const within=(P,a,b)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++)if((P[i][1]>b)!=(P[j][1]>b)&&a<(P[j][0]-P[i][0])*(b-P[i][1])/(P[j][1]-P[i][1])+P[i][0])c=!c;return c};
let lit=0;function light(n){lit=n;const e=$('#lit');if(!n||B.dataset.at!='tower'){e.classList.remove('on');return}e.setAttribute('points',band(n).map(p=>p.map(v=>v.toFixed(1)).join()).join(' '));e.classList.add('on')}
const under=(a,b)=>{for(let n=S.project.floors;n>0;n--)if(within(band(n),a,b))return n;return 0};
function fitScreen(){if(!cfg)return;const w=Math.round(TW()*DPR),h=Math.round(TH()*DPR);/* a new size empties the canvas: only when it is really new (Safari's bars send this all the time) */if(T.width!=w)T.width=w;if(T.height!=h)T.height=h;shown='';light(lit)}
/* the first picture stands in front of the canvas. It goes only when the canvas showed several checked pictures in a row */
let over=0,since0=0;function handOver(moves){if(TOW.good<3&&drawn<90){shown='';return}if(!T.classList.contains('on')){T.classList.add('on');over=0;since0=performance.now()}if(++over<4){shown='';return}TOW.check=false;/* nobody touches it: both pictures are the same, so the first one stays until the screen has surely shown the canvas */if(!moves&&!window.HAND&&D.a=='blue'&&!D.k&&performance.now()-since0<2000){shown='';return}HERO.className=moves?'gone now':'gone';mark('canvas');for(const w of[60,500,1000,3000])setTimeout(()=>{shown='';wake()},w)}
/* a device without a graphics card draws the 3D with its processor and stands still while it does: there the finished picture stays until somebody really touches the page */
let sleeps=false;const WAKE=['pointerdown','pointermove','touchstart','wheel','keydown'],rouse=()=>{if(!sleeps)return;sleeps=false;for(const k of WAKE)removeEventListener(k,rouse,true);build();shown='';wake()};
if(G30()&&!/^#(floor|apartment)\//.test(location.hash)&&!T.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:!!kind().saveDraw,failIfMajorPerformanceCaveat:true})){sleeps=true;for(const k of WAKE)addEventListener(k,rouse,{capture:true,passive:true})}
/* the engine for this screen; a phone that is turned gets the other pictures */
function build(){if(sleeps){cfg=kind();fitScreen();return}const id=(cfg=null,kind()).id;if(TOW&&TOW.id==id){cfg=TOW.cfg;return}TOW?.dispose();TOW=null;GOT.clear();cfg=kind();try{if(QS.has('no3d'))throw Error('test');TOW=makeTower(T,cfg);TOW.id=id}catch(e){console.warn('no WebGL 2',e.message);TOW=null}free=false;turned=false;drawn=0;over=0;if(TOW)TOW.check=true;T.classList.remove('on');HERO.className='';fitScreen()}

/* ---- what to load next. Several loaders ask again and again for the most useful file that is still missing ---- */
const GOT=new Map,once=(id,f)=>{if(GOT.has(id))return null;return()=>{const p=f();GOT.set(id,p);return p.catch(e=>{GOT.delete(id);throw e})}},low=(u,tag)=>grab(BIG+u,{low:true,tag});
function one(n,a){if(!TOW||TOW.has(n,a)||TOW.blob(n,a)||TOW.coming(n,a))return null;if(TOW.packed&&TOW.waiting()>=TOW.lanes*2+2)return null;const k=`t:${n}:${a}`;return once(k,async()=>{const t=TOW;if(t.packed)try{await t.fetch(n,a,BIG+cfg.url(n,a))}finally{GOT.delete(k)}else t.add(n,a,await low(cfg.url(n,a),'tw'))})}
/* the real shape of the tower and the city, with the skies: then nothing flickers beside the tower while it turns. The page starts without it; when it cannot come, the old way stays */
let noShape=false;const shape=()=>TOW?.shaped()&&!TOW.solidReady()&&!noShape&&once('shape',async()=>{const t=TOW,n=NOW();try{const [s,k]=await Promise.all([low('ring/shape.bin','tw'),low(`ring/sky-${n}.webp`,'tw')]);await t.solid(s,{[n]:k})}catch(e){if(!/abort/i.test(e?.name))noShape=true;throw e}shown=''});
/* while it comes it has the line for itself, after the pictures of the first turn */
const shapeComes=()=>TOW.shaped()&&!TOW.solidReady()&&!noShape&&GOT.has('shape');
const sky=n=>TOW?.solidReady()&&!TOW.hasSky(n)&&once('sky:'+n,async()=>{const t=TOW;await t.sky(n,await low(`ring/sky-${n}.webp`,'tw'));shown=''});
const mini=n=>TOW&&!TIMES.some(roundHere)&&once('m:'+n,async()=>{const t=TOW;await t.sheet(n,BIG+cfg.mini(n),u=>grab(u,{low:true,tag:'tw'}));shown=''}),deep=k=>TOW&&cfg[k]&&once(k,async()=>{const t=TOW,[u,d]=cfg[k];await t.depth(await low(u,'tw'),d);shown=''});
/* the whole round of one time: first every 36 degrees, so soon every angle has the same quality, then beside the finger, then the rest */
function round(n){const g=cfg.grid[0],a=near(g,sh),L=[];for(let k=0;k<360;k+=g)L.push(k);const w=k=>{const d=gap(k,a);return k%36==0?d:d<=2*g?200+d:k%18==0?300+d:500+d};for(const k of L.sort((p,q)=>w(p)-w(q)-(heading?Math.sign(turn180(p-a)*heading)-Math.sign(turn180(q-a)*heading):0)*.5)){const j=one(n,k);if(j)return j}return null}
const roundHere=n=>!TOW||TOW.count(n)>=360/cfg.grid[0];
/* the tower turns and the slider answers: only then anything else may load */
const towerReady=()=>!TOW||roundHere(NOW());
const byTime=()=>{const i=TIMES.indexOf(Q.k>.5?Q.b:Q.a);return TIMES.filter((n,j)=>j!=i).sort((p,q)=>Math.abs(TIMES.indexOf(p)-i)-Math.abs(TIMES.indexOf(q)-i))};
let boot3d=false,hold3=false;const idle=()=>!down&&aim===ang&&still>500&&!glide&&!moving;
/* the tower is moving under a hand: the 3D in the background waits with everything */
let anim=0;const plays=ms=>anim=Math.max(anim,performance.now()+ms);
window.BUSY=()=>!window.RUSH&&(performance.now()<anim||B.dataset.at=='tower'&&seen&&!document.hidden&&(!!down||aim!==ang||!!nudge||performance.now()-slid<300)||B.dataset.at=='flight');
/* heavy work of the page starts only while nothing moves and no finger is on the glass */
const quiet=async(ms=400)=>{for(let n=0;n<ms;n+=60){await wait(60);if(B.dataset.at=='tower'&&seen&&(window.HAND||!idle()||performance.now()-slid<700))n=0}};
function next(){const n=Q.k>.5?Q.b:Q.a,O=byTime(),a=near(cfg?.rest??9,sh),at=B.dataset.at,tower=at=='tower'&&seen,first=()=>V?.can(FLOOR,tv);
 if(tower&&TOW){
  /* the ready picture of the floors is small and comes before the large files of the 3D: so a click never waits */
  if(!LITE&&G3&&TOW.count(n)>=5){const p=picJob(FLOOR,n);if(p)return p}
  if(!LITE&&!boot3d&&G3&&!hold3&&TOW.count(n)>=10&&(picHere(FLOOR,sideOf(sh),n)||TOW.count(n)>=20)){boot3d=true;return load3d}
  /* 1: this angle, the whole round in one quality, this angle at the other times. Nothing else until that is here */
  const hot=down?.go||aim!==ang,g=near(cfg.rest,sh),j=one(n,g)||mini(n)||deep('d0')||shape()||sky(n)||(Q.k?sky(Q.a)||sky(Q.b):null)||(Q.k?one(Q.a,g)||one(Q.b,g):null)||(TOW.shaped()&&!noShape?null:deep('d1'))||(shapeComes()&&TOW.count(n)+TOW.waiting()>2?null:(hot?null:O.map(t=>one(t,g)).find(Boolean))||round(n));if(j)return j;if(!roundHere(n))return null;
  /* computer: now the floors, in full sharpness, homes and town. Nothing else has the line until the first one is complete */
  if(!LITE&&G3&&!hold3){const p=picJob(FLOOR,n);if(p)return p;if(V&&!glide&&!down&&Math.abs(tv-Math.round(tv))<.01){const f=[FLOOR,9,3,16].find(f=>!V.fine(f,tv));if(f){const j=once('f:'+f,()=>V.prepare(f,tv,true).finally(()=>GOT.delete('f:'+f)));if(j)return j;if(!V.fine(FLOOR,tv))return null}}}
  for(const t of O){const q=sky(t);if(q)return q}
  const k=smallJob(FLOOR,NOW())||picJob(FLOOR,NOW())||smallJob(FLOOR,NOW(),1);if(k)return k}
 else{/* phone, he reads the list: the small pictures of both kinds of floors, from both sides */if(at=='tower'&&tall()&&G3)for(const f of[14,16])for(const s of[270,90]){const i=smallId(f,s,NOW());if(!PICS.has(i)&&!PICS.get(frontId(f,s,NOW()))?.img)return()=>picLoad(i,true)}const p=picJob(FLOOR,NOW());if(p)return p}
 if(tower&&(hold3||LITE&&!idle()))return null;
 if(!boot3d&&(idle()||at!='tower')&&G3){boot3d=true;return async()=>{if(at=='tower')await quiet(350);return load3d()}}
 /* he looks at a home: first the small sharp pictures of its rooms */
 if((at=='home'||at=='room')&&V&&V.home){const j=once('p:'+V.home+Math.round(tv),()=>V.pans());if(j)return j}
 /* he is in the picture of a room: the line is free for the real one */
 if(at=='room'&&V&&!V.inside)return null;
 /* 2: a floor or a home is open: first everything for what is on the screen */
 if(!tower&&G3&&seen){if(!V)return null;if(!first())return ready3d(FLOOR);/* the picture is still there: only what the 3D needs to take over */if(PIC&&!LITE)return null;const y=O.find(t=>!V.can(FLOOR,TIMES.indexOf(t)));if(y){const j=once('y:'+y,()=>V.prepare(FLOOR,TIMES.indexOf(y),false).finally(()=>GOT.delete('y:'+y)));if(j)return j}if(!V.fine(FLOOR,tv)&&performance.now()-since<2e4)return null;if(at=='home'&&!V.detail&&performance.now()-since<4e4)return null}
 /* then their real light */
 if(at=='home'&&V&&V.detail){const j=once('i:'+V.home+Math.round(tv),()=>V.inner());if(j)return j}
 /* he looks at a floor: the home he will most likely open comes already */
 if(at=='floor'&&V&&!V.home&&performance.now()-since>1200){const k=likely();if(k){const j=once('a:'+k,()=>(V.panFile(k,1).catch(()=>{}),V.ahead(k)));if(j)return j}}
 if(tower&&V&&!first()){const j=ready3d(FLOOR);if(j)return j}
 if(V)for(const f of[FLOOR,12,8,3,16])if(!V.can(f,tv)){const j=ready3d(f);if(j)return j}
 for(const t of O){const q=picJob(FLOOR,t);if(q)return q}
 for(let d=1;d<16;d++)for(const f of[FLOOR-d,FLOOR+d])if(f>0&&f<17){const q=picJob(f,NOW());if(q)return q}
 if(tower&&TOW&&(cfg.id=='pc'&&cfg.spare>100))for(const t of O){const q=sky(t)||round(t);if(q)return q}
 return null}
/* a floor opens: the pictures of the tower stop, the line is free */
let since=0;new MutationObserver(()=>{since=performance.now();if(B.dataset.at!='tower'){cancel('tw');TOW?.stop()}}).observe(B,{attributes:true,attributeFilter:['data-at']});
/* free, and nearest to the middle of the screen */
function likely(){let m=null,d=1e9;for(const f of onFloor(FLOOR))if(f.status=='available'){const p=P[onFloor(FLOOR).indexOf(f)]?.[1];if(!p)continue;let a,b;if(PIC)[a,b]=shotSee(p);else{const v=new V.THREE.Vector3().copy(p).project(V.cam);a=(v.x+1)/2*innerWidth;b=(1-v.y)/2*innerHeight}const q=Math.hypot(a-innerWidth/2,b-innerHeight*.55);if(q<d){d=q;m=f}}return m&&keyOf(m.id)}
const ready3d=f=>GOT.has('v:'+f)?null:once('v:'+f,()=>V.prepare(f,tv,false).finally(()=>GOT.delete('v:'+f)));
async function loader(){for(;;){await gate();if(document.hidden||sleeps){await wait(500);continue}let j=null;try{j=next()}catch(e){console.warn(e)}if(!j){await wait(150);continue}try{await j()}catch(e){await wait(/abort/i.test(e?.name)?30:900)}}}

/* ---- turning ---- */
T.onpointerdown=e=>{if(B.dataset.at!='tower'||moving)return;aim=null;down={x:e.clientX,x0:e.clientX,y0:e.clientY,t:performance.now(),n:under(e.clientX,e.clientY-topY())};vel=0;window.HAND=true;if(e.pointerType=='mouse'){T.setPointerCapture(e.pointerId);if(down.n)want(down.n)}};
const topY=()=>TOP.getBoundingClientRect().top;
T.onpointermove=e=>{if(!down){if(e.pointerType=='mouse')hover(e);return}if(Math.abs(e.clientX-down.x0)>5&&!down.go){down.go=true;down.x=e.clientX;turned=true;light(0);$('#tag').hidden=true;try{T.setPointerCapture(e.pointerId)}catch{}}if(!down.go)return;if(sel)choose(0);B.classList.add('turned');const d=(e.clientX-down.x)*(down.k??-.22*Math.min(1.8,1300/innerWidth)),n=performance.now();down.x=e.clientX;ang+=d;heading=d||heading;vel=Math.max(-4,Math.min(4,vel*.5+d/Math.max(1,(n-down.t)/16.7)*.5));down.t=n;still=0;if(!TOW)flatTurn()};
T.onpointerup=e=>{window.HAND=false;if(!down)return;const d=down;down=null;if(!d.go){if(Math.abs(e.clientY-d.y0)<9&&!d.k){if(e.pointerType=='mouse'){if(d.n)pick(d.n)}else{const n=nearFloor(e.clientX,e.clientY-topY());n&&n==sel?pick(n):choose(n,true)}}}else if(performance.now()-d.t>90)vel=0};T.onpointercancel=()=>{window.HAND=false;if(down&&!down.go)vel=0;down=null};T.onpointerleave=()=>{if(down)return;light(0);$('#tag').hidden=true;T.style.cursor=''};
T.onkeydown=e=>{const s={ArrowLeft:-1,ArrowRight:1}[e.key];if(s){vel=s*2.2;aim=null;still=0;turned=true;heading=s;e.preventDefault()}};
/* the curved line under the tower: its handle moves with the tower, and the tower with the handle */
const TURN=$('#turn'),KNOB=$('#turn i');let knobAt='';function knob(){if(!cfg?.free)return;const p=.5-turn180(sh)/360,w=TURN.clientWidth-44,k=`translate(${(p*w).toFixed(1)}px,${(4*18*p*(1-p)).toFixed(1)}px)`;if(k!=knobAt)KNOB.style.transform=knobAt=k}
TURN.onpointerdown=e=>{T.onpointerdown(e);if(!down)return;down.k=-360/(TURN.clientWidth-44);down.n=0;TURN.setPointerCapture(e.pointerId)};TURN.onpointermove=e=>{if(down)T.onpointermove(e)};TURN.onpointerup=T.onpointerup;TURN.onpointercancel=T.onpointercancel;
/* choosing a floor with the finger. The scale beside the tower: slide, the floor lights up, let go and it opens. A tap on the tower: the nearest floor, with a button */
const SCALE=$('#scale'),PF=$('#pickf');let sel=0,ahead=0;const rowOf=n=>{const P=band(n);return P.reduce((s,p)=>s+p[1],0)/P.length};
function nearFloor(a,b){const n=under(a,b);if(n)return n;const X=[...band(8),...band(1),...band(15)].map(p=>p[0]);if(a<Math.min(...X)-34||a>Math.max(...X)+34)return 0;const N=S.project.floors,t=rowOf(N),u=rowOf(1);if(b<t-120||b>u+90)return 0;return Math.max(1,Math.min(N,Math.round(1+(u-b)/(u-t)*(N-1))))}
function choose(n,ask){sel=n;light(n);clearTimeout(ahead);PF.classList.toggle('on',!!n);SCALE.setAttribute('aria-valuenow',n||1);for(const e of SCALE.children)e.classList.toggle('on',+e.dataset.n==n);if(!n)return;ahead=setTimeout(()=>{if(sel==n)want(n)},140);
 const L=onFloor(n),k=L.filter(f=>f.status=='available').length;PF.firstChild.innerHTML=`<b>Floor ${n}</b>${n>=15?'Penthouses, ':''}${k?k+' available':status(L)}`;SCALE.setAttribute('aria-valuetext',PF.firstChild.textContent);PF.lastChild.hidden=!ask;
 const P=band(n).map(p=>p[1]),lo=Math.min(...P),hi=Math.max(...P),h=PF.offsetHeight,w=PF.offsetWidth,W=TW()-56;PF.style.transform=`translate(${Math.max(12,(W-w)/2+10).toFixed()}px,${(lo-h-14>64?lo-h-14:hi+14).toFixed()}px)`}
PF.lastChild.onclick=()=>{const n=sel;choose(0);if(n)pick(n)};
function placeScale(){if(!cfg?.free||!cfg)return;const N=S.project.floors,t=rowOf(N),u=rowOf(1);SCALE.style.top=t-24+'px';SCALE.style.height=u-t+48+'px';if(!SCALE.children.length)for(let n=N;n>0;n--){const e=document.createElement('span');e.dataset.n=n;e.textContent=[16,10,5,1].includes(n)?n:'';SCALE.append(e)}for(const e of SCALE.children)e.style.top=(24+(N-e.dataset.n)/(N-1)*(u-t)).toFixed(1)+'px'}
{let on=false;const to=e=>{const r=SCALE.getBoundingClientRect(),N=S.project.floors,n=Math.max(1,Math.min(N,Math.round(N-(e.clientY-r.top-24)/(r.height-48)*(N-1))));if(n!=sel)choose(n)};
 SCALE.onpointerdown=e=>{if(B.dataset.at!='tower'||moving||!FLATS.length)return;on=true;window.HAND=true;SCALE.setPointerCapture(e.pointerId);sel=0;to(e);e.preventDefault()};SCALE.onpointermove=e=>{if(on)to(e)};SCALE.onpointerup=()=>{if(!on)return;on=false;window.HAND=false;const n=sel;choose(0);if(n)pick(n)};SCALE.onpointercancel=()=>{on=false;window.HAND=false;choose(0)};
 SCALE.onkeydown=e=>{const d={ArrowUp:1,ArrowDown:-1}[e.key];if(d){choose(Math.max(1,Math.min(S.project.floors,(sel||8)+d)),true);e.preventDefault()}else if(e.key=='Enter'&&sel)PF.lastChild.onclick()}}
function hover(e){if(B.dataset.at!='tower'||!FLATS.length)return;const n=under(e.clientX,e.clientY-topY()),t=$('#tag');T.style.cursor=n?'pointer':'';if(n!=lit){light(n);if(n)want(n)}t.hidden=!n;if(!n)return;const L=onFloor(n),f=L.filter(f=>f.status=='available');t.innerHTML=`<b>Floor ${n}</b>${f.length?`${f.length} available, from ${euro(Math.min(...f.map(f=>f.price)))}`:cap(status(L))}`;const w=t.offsetWidth;t.style.transform=`translate(${Math.min(innerWidth-w-12,e.clientX+18)}px,${Math.max(8,e.clientY-62)}px)`}
/* the floor under the finger is the next thing to load */
function want(n){if(!FLATS.length)return;const j=picJob(n,NOW(),false);j?.().catch(()=>{});if(V&&!(LITE?V.can(n,tv):V.fine(n,tv)))V.prepare(n,tv,!LITE).catch(()=>{})}
/* devices without WebGL 2: one picture every 9 degrees */
let flatT=0;function flatTurn(){const a=near(9,ang),i=new Image;i.alt=HERO.querySelector('img')?.alt??'';i.src=BIG+(cfg.id=='up'?cfg.url(NOW(),a):`${dir(NOW())}m/${pad(a)}.webp`);const k=++flatT;i.decode().then(()=>{if(k==flatT){HERO.innerHTML='';HERO.append(i)}}).catch(()=>{});sh=a}
let D=Q;
/* numbers of the last turn, for the panel of ?perf */
const PERF={marks:{},turn:null,last:null},mark=k=>{PERF.marks[k]??=Math.round(performance.now())};
/* once the tower is ready it turns by itself a little, one time, and settles: everybody sees that it can be turned */
let nudge=0,nudged=false;const greet=async()=>{while(sleeps)await wait(500);if(!cfg?.free||calm||location.hash)return;for(let i=0;i<120&&!nudged;i++){await wait(150);if(turned||scrollY>40||B.dataset.at!='tower'||window.HAND||lit){nudged=true;return}if(HERO.className&&(roundHere(NOW())&&TOW.count(NOW())>=40||i>60&&roundHere(NOW()))&&(LITE||!G3||V?.can(FLOOR,tv)||i>60)&&idle()){nudged=true;await wait(350);if(!turned&&!window.HAND&&idle()){nudge=performance.now();wake()}}}};
/* until the canvas has taken over, the first picture lies on top: it has to make the same movement, otherwise the tower stands still and the floor just appears */
let heroZ=false;const heroMove=()=>{const s=HERO.style;if(zoom){s.willChange='transform';s.transformOrigin='0 0';s.transform=`translate(${zoom.x}px,${zoom.y}px) scale(${zoom.k})`;heroZ=true}else if(heroZ&&B.dataset.at=='tower'){s.transform=s.transformOrigin=s.willChange='';heroZ=false}};
let weak=false;function loop(t){raf=0;if(seen||zoom)raf=requestAnimationFrame(loop);heroMove();const dt=Math.min(250,t-last)/16.7,ms=t-last;last=t;if(!TOW||!cfg||B.dataset.at!='tower'&&!zoom)return;
 if(nudge&&(down||zoom||turned||B.dataset.at!='tower')){nudge=0;aim=null}if(nudge){const u=Math.max(0,Math.min(1,(t-nudge)/3600));ang=18*u*u*u*(u*(u*6-15)+10);aim=null;still=0;if(u==1){nudge=0;ang=aim=18}}
 else if(!down&&!zoom){if(aim===null){const e=ang+vel/.0726;aim=e+turn180(near(cfg.rest,e)-mod(e));vel=0}
  const d=aim-ang;if(Math.abs(d)>.05){ang+=Math.sign(d)*Math.min(Math.abs(d),Math.max(Math.abs(d)*(1-Math.pow(.93,dt)),.05*dt));still=0}else{ang=aim;still+=dt*16.7}}
 const moves=!!down?.go||aim!==ang||!!zoom||!!nudge,hand=(moves||!!down||t-slid<250)&&!window.RUSH;TOW.upload(hand?1:2,hand,Q.k?[Q.a,Q.b]:[Q.a],ang);
 const can=TIMES.some(n=>TOW.can(n,ang));if(can){const d=turn180(ang-sh);if(free||Math.abs(d)<.4){free=true;sh=ang}else sh+=d*Math.min(1,.22*dt);D=Q}else free=false;
 const a=mod(sh);TOW.tend(D.k?[D.a,D.b]:[D.a],a,hand);
 /* the full picture: comes when the tower stands, goes softly in the first degrees of a turn */
 const g=near(cfg.rest,a),off=Math.abs(turn180(g-a)),rest=!moves&&off<.01,id=[D.a,D.b].map(n=>n+':'+g).find(i=>TOW.hasStill(i));if(rest&&!hand&&still>180&&roundHere(NOW())||window.RUSH&&off<2.5)getStill(g);
 fade=!id||off>2.5?0:rest||window.RUSH&&off<.01?Math.min(1,fade+.12*dt):fade;const hk=fade*Math.max(0,1-off/2.5),hi=hk>0?id:null;
 if(moves&&!zoom){const p=PERF.turn??={n:0,ms:[],lv:[0,0,0]};if(p.n++)p.ms.push(ms)}else if(PERF.turn){if(PERF.turn.n>12)PERF.last=PERF.turn;PERF.turn=null}
 const key=a.toFixed(3)+D.a+D.b+D.k.toFixed(3)+(hi??'')+hk.toFixed(2)+(moves?'m':'')+'/'+TOW.stat.big+(TOW.settled?'':t);if(key==shown&&!zoom)return;const d=T.width/TW();
 if(TOW.draw(a,D,hi,hk,fit(T.width,T.height),zoom&&{k:zoom.k,x:zoom.x*d,y:zoom.y*d},dt,moves?RS:1)){shown=key;drawn++;knob();if(PERF.turn)PERF.turn.lv[Math.round(TOW.stat.level)]++;
  if(!HERO.className&&(over||TOW.settled||moves||D.a!='blue'||D.k))handOver(moves)}if(lit)light(lit);
 /* a slow graphics card: fewer points while it moves */
 if(moves&&ms<200){slow.push(ms);if(slow.length>40){slow.sort((p,q)=>p-q);if(slow[24]>21&&RS*DPR>1.1){RS=Math.max(1.1/DPR,RS*.78);weak=true}slow=[]}}}
const wake=()=>{if(!raf){last=performance.now();raf=requestAnimationFrame(loop)}};
function getStill(a){if(!cfg.still)return;const n=NOW(),id=n+':'+a;if(TOW.hasStill(id)||getStill.id==id)return;getStill.id=id;TOW.still(id,BIG+cfg.still(n,a),u=>grab(u,{low:true})).catch(()=>{}).finally(()=>{if(getStill.id==id)getStill.id=''})}

/* ---- the light: one slider for the tower, the floors and the homes ---- */
const R=$('#hour'),clock=v=>{const i=Math.min(2,Math.floor(v)),h=HOURS[i]+(HOURS[i+1]-HOURS[i])*(v-i),m=Math.round(h*12)*5;return`${Math.floor(m/60)}:${String(m%60).padStart(2,'0')}`};
/* in a room: until the light of the new time is here, the picture takes its brightness in the same frame */
const RM=[.61,.545,.483,.443],rmOf=v=>{const i=Math.min(2,Math.floor(v));return RM[i]+(RM[i+1]-RM[i])*(v-i)};
function roomLight(){const f=V&&B.dataset.at=='room'&&V.now?rmOf(tv)/rmOf(V.now.v):1;C.style.filter=Math.abs(f-1)<.004?'':`brightness(${f.toFixed(3)})`}
function setTime(v){tv=Math.max(0,Math.min(3,v));const n=Math.round(tv);R.value=tv;TIME.style.setProperty('--v',tv/3);$('#clock').textContent=clock(tv);R.setAttribute('aria-valuetext',`${clock(tv)}, ${WORDS[n]}`);B.dataset.time=TIMES[n];Q=mixOf(tv);slid=performance.now();shown='';if(PIC)picLight();if(V){V.time(tv);roomLight()}if(!TOW&&!sleeps&&B.dataset.at=='tower')flatTurn()}
/* on release the handle glides to the nearest of the four times */
function glideTo(n){cancelAnimationFrame(glide);const a=tv,t0=performance.now(),ms=calm?1:Math.max(260,520*Math.abs(n-a));const f=t=>{const k=Math.min(1,Math.max(0,(t-t0)/ms));setTime(a+(n-a)*(k<.5?2*k*k:1-(-2*k+2)**2/2));glide=k<1?requestAnimationFrame(f):0};glide=requestAnimationFrame(f)}
/* touch: the finger may land anywhere on the bar, the light follows in the same frame */
const BAR=$('#time .track');let bar=null;if(touch){R.style.pointerEvents='none';BAR.style.touchAction='none'}
BAR.onpointerdown=e=>{if(e.pointerType=='mouse')return;const r=BAR.getBoundingClientRect();bar=x=>setTime((x-r.left)/r.width*3);BAR.setPointerCapture(e.pointerId);cancelAnimationFrame(glide);glide=0;window.HAND=true;bar(e.clientX);e.preventDefault()};BAR.onpointermove=e=>bar?.(e.clientX);BAR.onpointerup=BAR.onpointercancel=()=>{if(!bar)return;bar=null;window.HAND=false;glideTo(Math.round(tv))};
R.oninput=()=>{cancelAnimationFrame(glide);glide=0;setTime(+R.value)};R.onchange=()=>glideTo(Math.round(tv));R.onkeydown=e=>{const d={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1,PageUp:1,PageDown:-1}[e.key],to=e.key=='Home'?0:e.key=='End'?3:d?Math.round(tv)+d:null;if(to===null)return;e.preventDefault();e.stopPropagation();glideTo(Math.max(0,Math.min(3,to)))};
$('#sun').onclick=()=>glideTo(Math.max(0,Math.ceil(tv-.01)-1));$('#moon').onclick=()=>glideTo(Math.min(3,Math.floor(tv+.01)+1));
const placeTime=()=>{const r=$('#start').getBoundingClientRect(),y=topY();if(innerWidth>700||!r.width)return;TIME.style.setProperty('--tl',Math.round(r.right+10)+'px');TIME.style.setProperty('--tt',Math.round(r.top-y+r.height/2-24)+'px')};

/* ---- only when nothing arrives for 15 seconds: a short message with "Try again" ---- */
const WAITS=[];let waitT=0;
function must(p){const w={t:performance.now()};if(!WAITS.length)begin();WAITS.push(w);hold(true);clearInterval(waitT);waitT=setInterval(()=>{$('#wait').hidden=!stuck()},400);return Promise.resolve(p).finally(()=>{WAITS.splice(WAITS.indexOf(w),1);if(!WAITS.length){clearInterval(waitT);hold(false);$('#wait').hidden=true}})}
$('#again').onclick=()=>{$('#wait').hidden=true;if(NET.module)location.reload();else again()};

/* ---- the back button of the browser or phone goes one step up: room, home, floor, page. STEPS holds the levels that are in the history now ---- */
const LV={tower:0,floor:1,home:2,room:3,plan:4};let STEPS=[0],own=false,urlUp=null,urlNew=null,upping=false,pageUrl=location.pathname+location.search;
function route(s,url){urlNew={l:LV[s],url};if(!own&&!upping)flush()}
function flush(){if(!urlNew)return;const{l,url}=urlNew,N=[...STEPS.filter(x=>x<l),l],d=N.length-STEPS.length;urlNew=null;STEPS=N;if(d<0){own=true;urlUp=url;history.go(d)}else history[d?'pushState':'replaceState']({st:N},'',url)}
addEventListener('popstate',e=>{const st=e.state?.st;if(own){own=false;if(urlUp!=null)history.replaceState({st:STEPS},'',urlUp);urlUp=null;flush();return}
 if(!st){/* a link inside the page, or an address typed by hand */STEPS=[0];history.replaceState({st:[0]},'',location.href);if(!follow(location.hash)&&B.dataset.at!='tower')shut();return}
 if(st.length>=STEPS.length){if(st.length==STEPS.length)return;own=true;urlUp=null;return history.go(STEPS.length-st.length)}   /* forward: stay here */
 STEPS=st;if(!upping)stepUp()});
/* from a home to its floor, also while the 3D of the home is still on its way */
const homeUp=()=>PIC?(PIC.home=null,V?.select(null),SHOT.style.transform='',at('floor'),setPins()):toFloor();
async function stepUp(){upping=true;try{for(let n=0;n<8;n++){for(let i=0;i<80&&moving;i++)await wait(50);const s=B.dataset.at;if(LV[s]<=STEPS[STEPS.length-1])break;if(s=='plan')closePlan();else if(s=='room')await leave();else if(s=='home'&&STEPS[STEPS.length-1]>0)homeUp();else await out()}}finally{upping=false;flush()}}

/* ---- which screen is open ---- */
let backY=null;   // where on the page the visitor was when a home was opened from further down
function at(s){const was=B.dataset.at,up=s=='tower';/* while the 3D is open the page keeps its own place, the browser must not scroll */if(!up)history.scrollRestoration='manual';else setTimeout(()=>{if(B.dataset.at=='tower')history.scrollRestoration='auto'},600);if(was=='tower'&&!up&&!STEPS[1])pageUrl=location.pathname+location.search+(/^#(floor|apartment)\//.test(location.hash)?'':location.hash);B.dataset.at=s;LAY.hidden=up;HTML.classList.toggle('lock',!up);const home=up?TOP:LAY;if(TIME.parentNode!=home)home.append(TIME);if(V){V.card=s=='home'||s=='room'?1:0;if(up)V.off=true}
 const pl=s=='plan'&&SHEET.home;$('#where').textContent=up?S.project.place:pl?`Floor ${FLOOR}, ${pl}`:s=='home'||s=='room'?`Floor ${FLOOR}, ${HOME}`:`Floor ${FLOOR}`;$('#backText').textContent=s=='home'||pl?`Floor ${FLOOR}`:backY===null?'Tower':'Back';route(s,up?pageUrl:s=='floor'||s=='plan'&&!pl?`#floor/${FLOOR}`:`#apartment/${pl?pl+'/plan':HOME}`);showList(false);$('#tag').hidden=true;$('#lit').classList.remove('on');T.tabIndex=up?0:-1;C.tabIndex=up?-1:0;if(up){shown='';wake()}for(const t of[400,1200,2400])setTimeout(()=>keepFocus(s),t)}
/* when a screen changes, the keyboard continues at its main button */
let keys=false;addEventListener('keydown',()=>keys=true,true);addEventListener('pointerdown',()=>keys=false,true);
const keepFocus=s=>{const a=document.activeElement;if(!keys||B.dataset.at!=s||backY!==null&&s=='tower'||(a&&a!=B&&a.tabIndex>=0&&a.getClientRects().length&&getComputedStyle(a).visibility!='hidden'))return;$({tower:'#start',floor:'.pin.main',home:'#enter',room:'#close',plan:'#back'}[s])?.focus({preventScroll:true})};
const say=t=>{const n=$('#note');n.textContent=t;n.classList.add('on');clearTimeout(say.t);say.t=setTimeout(()=>n.classList.remove('on'),2600)};
const list=$('#floors');function showList(on){if(on==!list.hidden)return;list.hidden=!on;$('#floorsBtn').setAttribute('aria-expanded',on);if(on){[...list.querySelectorAll('button')].forEach(q=>q.toggleAttribute('aria-current',+q.firstChild.textContent==FLOOR));list.querySelector('[aria-current]')?.scrollIntoView({block:'center'})}}
$('#floorsBtn').onclick=()=>showList(list.hidden);$('#start').onclick=()=>showList(true);addEventListener('pointerdown',e=>{if(!list.hidden&&!e.target.closest('#floors,#floorsBtn,#start'))showList(false)});
function card(){const f=flat(HOME);if(!f)return;$('#card h2').textContent=f.id;$('#what').innerHTML=`${cap(f.typeLabel)}, ${f.net} m²<br><i class="dot ${f.status}"></i> ${cap(f.status)}`;$('#price').textContent=f.status=='sold'?'':euro(f.price);$('#plan').onclick=()=>openPlan(FLOOR,HOME)}

/* ---- the ready picture of a floor: here before the first tap, exactly where the 3D floor will be ----
   front: all homes of the floor, the same for floors 1 to 14. back: the floors below and the town, small and soft */
const SHOT=$('#shot'),PICS=new Map;let PIC=null,V=null,G3=!!window.WebGL2RenderingContext&&!QS.has('no3d'),moving=false;
const tall=()=>innerWidth<innerHeight,sideOf=a=>tall()?(mod(a)<180?90:270):near(90,a),frontId=(n,s,t)=>`fl/shot/${tall()?'t':'w'}/${layout(n).id[0]}${s}_${t}.webp`,backId=(n,s,t)=>`fl/shot/${tall()?'t':'w'}/${n}-${s}_${t}.webp`;
function picLoad(id,lowly){const p=PICS.get(id);if(p&&(lowly||p.img||!p.low))return p.p;const e={low:lowly};PICS.set(id,e);return e.p=grab(BIG+id,{low:lowly}).then(async b=>{const i=new Image;i.alt='';i.src=URL.createObjectURL(b);await i.decode().catch(()=>{});e.img=i;return i}).catch(x=>{if(PICS.get(id)===e)PICS.delete(id);throw x})}
function picJob(n,t,lowly=true){if(!G3)return null;const s=PIC?.side??sideOf(sh);for(const id of[frontId(n,s,t),backId(n,s,t)])if(!PICS.has(id)||!lowly&&!PICS.get(id).img)return()=>picLoad(id,lowly);return null}
/* phones: a small picture of the floor comes first, so a tap never waits; the sharp one takes its place */
const smallId=(n,s,t)=>frontId(n,s,t).replace('/t/','/s/');
function smallJob(n,t,both){if(!G3||!tall())return null;const s=sideOf(sh);for(const q of both?[s,360-s]:[s]){const id=smallId(n,q,t);if(!PICS.has(id)&&!PICS.get(frontId(n,q,t))?.img)return()=>picLoad(id,true)}return null}
const picHere=(n,s,t)=>PICS.get(frontId(n,s,t))?.img??(tall()?PICS.get(smallId(n,s,t))?.img:undefined);
/* the pictures for the time on the slider; between two times both are shown */
function picLight(){const q=PIC;if(!q)return;const L=TIMES.filter(t=>picHere(FLOOR,q.side,t)),m=mixOf(tv);for(const t of[m.a,m.b])for(const id of[frontId(FLOOR,q.side,t),backId(FLOOR,q.side,t)])if(!PICS.get(id)?.img)picLoad(id,false).then(()=>{if(PIC==q)picLight()}).catch(()=>{});
 let a=m.a,b=m.b,k=m.k;if(!L.includes(a)){const i=TIMES.indexOf(a);a=L.includes(b)?b:L.sort((x,y)=>Math.abs(TIMES.indexOf(x)-i)-Math.abs(TIMES.indexOf(y)-i))[0];k=0}if(k&&!L.includes(b)){b=a;k=0}if(!a)return;
 /* a time whose picture is still on the way: the picture that is here takes its brightness in this frame */
 const goal=j=>SUN[m.a][j]*(1-m.k)+SUN[m.b][j]*m.k,here=j=>SUN[a][j]*(1-k)+SUN[b][j]*k;[0,1].forEach(j=>{const f=goal(j)/here(j);SHOT.style.setProperty(j?'--lb':'--lf',Math.abs(f-1)<.012?'none':`brightness(${f.toFixed(3)})`)});
 for(const t of TIMES){let e=q.el[t];const on=t==a||k&&t==b;if(on&&!e){e=q.el[t]=document.createElement('div');SHOT.append(e)}if(!e)continue;if(on){const f=picHere(FLOOR,q.side,t),bk=PICS.get(backId(FLOOR,q.side,t))?.img??nearBack(q.side,t);if(e.f!=f||e.b!=bk){const was=e.f==f&&e.b&&bk&&e.lastChild;e.f=f;e.b=bk;if(was){const c=bk.cloneNode();c.className='back';was.before(c);c.animate([{opacity:0},{opacity:1}],{duration:calm?1:380,easing:'ease'}).finished.then(()=>{while(c.previousSibling)c.previousSibling.remove()}).catch(()=>{})}else{e.textContent='';for(const i of[bk,f])if(i){const c=i.cloneNode();c.className=i==f?'front':'back';e.append(c)}}}}e.style.opacity=t==a?1:t==b&&k?k:0;e.style.zIndex=t==b&&k?2:1}}
const SUN={day:[.543,.312],gold:[.547,.29],blue:[.488,.358],night:[.378,.416]};      // mean brightness of the ready pictures: floor, town
const nearBack=(s,t)=>{for(let d=1;d<16;d++)for(const n of[FLOOR-d,FLOOR+d]){const i=n>0&&PICS.get(backId(n,s,t))?.img;if(i)return i}return null};
function picOpen(side){SHOT.textContent='';SHOT.className=tall()?'tall':'';PIC={side,home:null,el:{}};picLight();const i=SHOT.querySelector('.back,.front');if(i){/* behind it the same picture, larger and very soft: while it comes closer its edges cannot be seen */const c=document.createElement('canvas');c.width=48;c.height=27;c.className='far';try{c.getContext('2d').drawImage(i,0,0,48,27)}catch{}SHOT.prepend(c)}}
/* the pictures of the open floor, unpacked: only then the movement shows them, so no phone blinks */
const shotReady=()=>Promise.race([wait(400),Promise.all([...SHOT.querySelectorAll('img')].map(i=>i.decode().catch(()=>{})))]);
function picShut(){PIC=null;SHOT.classList.remove('on');P=[];$('#pins').textContent='';SHOT.style.transform=''}
/* the same camera as endView, for the markers on the picture */
function shotSee(p){const t=PIC.side*Math.PI/180,w=tall()?2.1:1.12,H=innerHeight,A=H/2/(18/38*9/16),L=w*Math.hypot(24,36),c=24*w/L,d=36*w/L,x0=p.x-10.45,z0=p.z-4.142,f0=x0*Math.sin(t)+z0*Math.cos(t),r=x0*Math.cos(t)-z0*Math.sin(t),f=L-f0*c-p.y*d;return[innerWidth/2+A*r/f,H/2-A*(p.y*c-f0*d)/f,f/A]}

/* tap on a floor, the 3D is not here yet: the tower comes closer at once and the ready picture fades in over it */
const either=(n,side)=>Promise.race([picLoad(frontId(n,side,NOW()),false),tall()?picLoad(smallId(n,side,NOW()),false).catch(()=>new Promise(()=>{})):new Promise(()=>{}),(async()=>{while(!(LITE?V?.can(n,tv):V?.fine(n,tv)))await wait(60)})()]);
/* the side of the building where a home has its windows */
const ownSide=id=>{const f=flat(id),k=layout(f.floor).id[0]+f.unit;return tall()?(({C1:270,C6:270,C3:90,C4:90,P1:270,P2:90})[k]??(mod(ang)<180?90:270)):({C1:180,C2:180,C3:180,P2:180,P1:270})[k]??0};
async function flyPic(direct,from,zs,id){moving=true;const n=FLOOR,side=from??sideOf(ang);light(0);$('#tag').hidden=true;
 const ask=PICS.get(frontId(n,side,NOW()))?.img?null:must(either(n,side)),got=picHere(n,side,NOW())?Promise.resolve():ask??Promise.resolve();ask?.catch(()=>{});picLoad(backId(n,side,NOW()),false).catch(()=>{});
 LAY.hidden=false;HTML.classList.add('lock');let here=false,street=false,open=0;got.then(()=>here=true);picLoad(backId(n,side,NOW()),false).then(()=>street=true).catch(()=>{});
 if(!direct&&!calm){const a0=ang,da=HERO.className?Math.max(-40,Math.min(40,turn180(side-ang))):0;vel=0;aim=null;B.dataset.at='flight';const k0=zs?.k??1,pz=pose(mod(ang)),mz=see(pz,lens(pz),0,0,base(n)+1.6),sz=zs&&[k0*mz[0]+zs.x,k0*mz[1]+zs.y],D=LITE?1.35:1.6,K1=cfg.free?2.6:1.85,m0=Math.min(3,(zs?.v??0)*D/Math.max(.05,Math.log(K1/k0)));let c0=0,tp=0,tIn=0,rest=0;await new Promise(done=>{const f=t0=>{c0+=Math.min(50,t0-(tp||t0));tp=t0;const t=c0+1,s=c0/1000,u=Math.min(1,s/D),z=u*u*(3-2*u)+m0*u*(1-u)*(1-u),k=k0*(K1/k0)**z*(1+Math.max(0,s-D)*.03);ang=sh=a0+da*u*u*(3-2*u);const p=pose(mod(ang)),m=see(p,lens(p),0,0,base(n)+1.6),g=[innerWidth/2,innerHeight*.46];const s0=sz??m;zoom={k,x:s0[0]+(g[0]-s0[0])*z-k*m[0],y:s0[1]+(g[1]-s0[1])*z-k*m[1]};if(here&&(street||s>D*.6)&&!open){open=1;picOpen(side);const S=SHOT.style;S.transition='none';if(id){S.transformOrigin='0 0';S.transform=`translate(${innerWidth*.07}px,${innerHeight*.0644}px) scale(.86)`}else{S.transformOrigin='';S.transform='scale(.86)'}SHOT.getBoundingClientRect();S.transition=id?'opacity .5s var(--go),transform 1.35s var(--go)':'opacity .5s var(--go),transform .95s var(--go)';shotReady().then(()=>open=2)}if(open==2&&s>D*.42&&!tIn){tIn=t0;/* from here the picture covers the tower: what is left goes by the clock, also on a slow phone */rest=Math.max(540,(D-s)*1000);SHOT.getBoundingClientRect();SHOT.classList.add('on');SHOT.style.transform=id?homeZ(id).css:'';plays(id?1400:950)}tIn&&t0-tIn>rest?done():requestAnimationFrame(f)};requestAnimationFrame(f);wake()});SHOT.style.transition='';zoom=null;aim=ang=sh=near(cfg.rest,a0)}
 else{await got;picOpen(side);await shotReady();SHOT.classList.add('on');await wait(calm?1:300)}
 moving=false;if(id)return picHome(id);at('floor');setPins();finish3d()}
/* what is on the screen now, as one small still picture: it moves and fades while the page changes below it */
const HOLD=$('#hold');function snap(){const k=Math.min(1.5,DPR),w=Math.round(innerWidth*k),h=Math.round(innerHeight*k);HOLD.width=w;HOLD.height=h;const g=HOLD.getContext('2d'),r=C.getBoundingClientRect();
 try{if(PIC){const m=PIC.home?PIC.z:[0,0,1];for(const t of TIMES){const e=PIC.el[t];if(!e||+e.style.opacity<.5)continue;for(const i of e.children)if(i.naturalWidth){const H=innerHeight,W=H*i.naturalWidth/i.naturalHeight;g.drawImage(i,(m[0]+(innerWidth-W)/2*m[2])*k,m[1]*k,W*m[2]*k,H*m[2]*k)}}}else{V.paintNow();g.drawImage(C,r.left*k,r.top*k,r.width*k,r.height*k)}}catch{}}
const slide=(from,to,ms)=>{plays(ms);HOLD.style.transition='none';HOLD.style.opacity=1;const a=HOLD.animate([from,to],{duration:calm?1:ms,easing:'cubic-bezier(.4,0,.3,1)',fill:'forwards'});return a.finished.catch(()=>{}).then(()=>{HOLD.style.opacity=to.opacity?1:'';HOLD.style.transform=to.opacity?to.transform:'';if(!to.opacity)HOLD.style.transition='';a.cancel()})};
/* phones, the way back: the floor gets smaller and fades, the tower stands behind it and moves away */
async function flyHome(){moving=true;const n=FLOOR;snap();C.style.opacity=0;if(PIC)picShut();SHOT.classList.remove('on');$('#pins').textContent='';P=[];if(V){V.off=true;V.select(null)}B.dataset.at='flight';HOLD.style.transformOrigin='50% 46%';
 const a0=ang,off=slide({transform:'none',opacity:1},{transform:'scale(.8)',opacity:0},520);let c0=0,tp=0;await new Promise(done=>{const f=t=>{c0+=Math.min(50,t-(tp||t));tp=t;const u=Math.min(1,c0/(calm?1:900)),z=(1-u)**2*(1+2*u),k=(cfg.free?2.6:1.85)**z,p=pose(mod(ang)),m=see(p,lens(p),0,0,base(n)+1.6),g=[innerWidth/2,innerHeight*.46];zoom={k,x:m[0]+(g[0]-m[0])*z-k*m[0],y:m[1]+(g[1]-m[1])*z-k*m[1]};u==1?done():requestAnimationFrame(f)};requestAnimationFrame(f);wake()});await off;zoom=null;aim=ang=sh=near(cfg.rest,a0);shown='';moving=false;at('tower')}
/* another floor while the picture is still there */
async function swapPic(n){FLOOR=n;const q=PIC;q.home=null;$('#pins').textContent='';P=[];SHOT.style.transform='';if(!picHere(n,q.side,NOW()))await must(either(n,q.side));if(PIC==q&&FLOOR==n){picLight();at('floor');setPins()}}
/* a home was chosen on the picture: the picture moves to it at once, the 3D takes over at the same place */
/* where the picture of the floor has to lie so that this home fills the screen */
function homeZ(id){const[x,y]=shotSee(PP(...midOf(id),0)),k=fill(id,shotSee),wide=innerWidth>1000,px=innerWidth/2-(wide?Math.min(170,innerWidth*.12):0),py=innerHeight*(tall()?.44:.488),k1=Math.max(k,1.06),e=SHOT.querySelector('.back,.front'),W=e?.naturalWidth?innerHeight*e.naturalWidth/e.naturalHeight:innerWidth,L=(innerWidth-W)/2,hold=(v,a,b)=>a>b?(a+b)/2:Math.max(a,Math.min(b,v)),/* the picture always covers the whole screen, no edge of it may be seen */z=[hold(px-x*k1,innerWidth-(L+W)*k1,-L*k1),hold(py-y*k1,innerHeight*(1-k1),0),k1];return{z,css:`translate(${z[0]}px,${z[1]}px) scale(${k1})`}}
async function picHome(id){const f=flat(id),q=PIC;if(f.floor!=FLOOR){await swapPic(f.floor);if(PIC!=q)return}HOME=id;card();q.home=id;q.t=performance.now();at('home');firstImg=new Image;firstImg.fetchPriority='low';firstImg.src=frontPic(1);if(V?.crisp(FLOOR,keyOf(id),tv))V.select(keyOf(id));$('#pins').textContent='';P=[];const go=homeZ(id);q.z=go.z;SHOT.style.transformOrigin='0 0';plays(980);SHOT.style.transform=go.css;finish3d()}
/* the outer walls of every home on the plan; a home fills the same part of the screen on the picture and in the 3D */
const BOX={"C1":[-1,-1,12.2,11.8],"C2":[10.1,-1,21.9,7.0],"C3":[19.9,-1,33.0,12.38],"C4":[19.9,10.38,33.0,20.0],"C5":[10.1,12,21.9,20.0],"C6":[-1,9.72,12.1,20.0],"P1":[-1,-1,12.8,15.72],"P2":[10.8,-1,33.0,11.45],"P3":[-1,9.45,33,20.0]},fill=(id,see)=>{const f=flat(id),b=BOX[layout(f.floor).id[0]+f.unit],X=[],Y=[];for(const x of[b[0],b[2]])for(const y of[b[1],b[3]])for(const z of[0,1.6]){const s=see(PP(x,y,z));X.push(s[0]);Y.push(s[1])}const wide=innerWidth>1000;return Math.min(innerWidth*(tall()?.9:wide?.68:.8)/(Math.max(...X)-Math.min(...X)),innerHeight*(tall()?.5:.7)/(Math.max(...Y)-Math.min(...Y)))},midOf=id=>{const f=flat(id),b=BOX[layout(f.floor).id[0]+f.unit];return[(b[0]+b[2])/2,(b[1]+b[3])/2]};
/* how the 3D will show the chosen home, seen from the same side as the picture */
function homeView(side){const c=V.cam,q0=c.quaternion.clone(),p0=c.position.clone(),t0=V.ctl.target.clone(),dim=V.U.dim.value,E=endView(side);V.wide=false;V.card=true;V.size();V.besideNow();V.at0();const t=V.P(...midOf(HOME),0),e=E.e.clone().sub(E.t).setLength(c.position.distanceTo(V.ctl.target)).add(t),v=new V.THREE.Vector3,m=c.projectionMatrix.elements;/* two steps are enough: nearer or further until the home fills its part of the screen */for(let i=0;i<4;i++){c.position.copy(e);c.lookAt(t);c.updateMatrixWorld();c.updateProjectionMatrix();const s=fill(HOME,p=>{v.copy(p).project(c);return[(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]});e.sub(t).multiplyScalar(1/s).clampLength(V.ctl.minDistance,V.ctl.maxDistance).add(t)}const d=e.distanceTo(t),w=innerWidth,h=innerHeight,A=m[5]*h/2,bx=(1-m[8])*w/2,by=(1+m[9])*h/2;V.U.dim.value=dim;return{E,t,e,d,A,bx,by,scale:A/d,x:bx,y:by}}
/* the 3D is here: it starts exactly as the picture stands and only its lens changes, the home stays where it is */
function takeHome(q){const{THREE}=V,c=V.cam,w=innerWidth,h=innerHeight,G=homeView(q.side),[tx,ty,z]=q.z,A0=h/2/Math.tan(c.fov*Math.PI/360)*z,b0=[tx+z*w/2,ty+z*h/2],up=new THREE.Vector3(0,1,0),turn=(e,t)=>new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(e,t,up)),q0=turn(G.E.e,G.E.t),q1=turn(G.e,G.t),c0=G.E.e.clone().sub(G.t),c1=G.e.clone().sub(G.t),l0=c0.length(),l1=c1.length(),v=new THREE.Vector3;
 const see=(A,b,Q,p)=>{v.copy(G.t).sub(p).applyQuaternion(Q.clone().invert());return[b[0]+A*v.x/-v.z,b[1]-A*v.y/-v.z,A/-v.z]},s0=see(A0,b0,q0,G.E.e),s1=see(G.A,[G.bx,G.by],q1,G.e);
 const put=u=>{const k=u*u*(3-2*u),mix=(a,b)=>a+(b-a)*k;c.position.copy(c0).normalize().lerp(v.copy(c1).normalize(),k).setLength(Math.exp(mix(Math.log(l0),Math.log(l1)))).add(G.t);c.quaternion.copy(q0).slerp(q1,k);v.copy(G.t).sub(c.position).applyQuaternion(c.quaternion.clone().invert());const S=Math.exp(mix(Math.log(s0[2]),Math.log(s1[2]))),A=S*-v.z,bx=mix(s0[0],s1[0])-S*v.x,by=mix(s0[1],s1[1])+S*v.y,n=c.near=Math.max(.15,(c.position.y-3.4)*.6),f=c.far,m=c.projectionMatrix;m.set(2*A/w,0,1-2*bx/w,0, 0,2*A/h,2*by/h-1,0, 0,0,-(f+n)/(f-n),-2*f*n/(f-n), 0,0,-1,0);c.projectionMatrixInverse.copy(m).invert();V.U.dim.value=k};
 let T0=0,run=false,over=false;const end=()=>{if(over)return;over=true;V.drive=null;removeEventListener('pointerdown',end,true);removeEventListener('wheel',end,true);put(1);c.position.copy(G.e);V.ctl.target.copy(G.t);c.updateProjectionMatrix();V.ctl.enabled=true;V.ctl.update();V.U.dim.value=1;V.draw()};
 V.ctl.enabled=false;put(0);V.drive=now=>{if(!run){put(0);return}if(HOME==null||PIC||V.off){end();return}T0||=now;const u=Math.min(1,(now-T0)/(calm?1:1100));put(u);if(u==1)end()};return()=>{run=true;addEventListener('pointerdown',end,true);addEventListener('wheel',end,true)}}

/* the live 3D takes the place of the picture when it is as sharp as the picture */
/* the 3D stays hidden until it draws several quick frames in a row */
const steady=async(n=4,max=1500)=>{let ok=0,p=0;const t0=performance.now();while(ok<n&&performance.now()-t0<max){const t=await new Promise(r=>requestAnimationFrame(r));V?.draw();ok=p&&t-p<26?ok+1:0;p=t}};
let warmPic='';let fin=null;function finish3d(){return fin??=(async()=>{let job=null;try{await load3d();while(PIC){const n=FLOOR,h=PIC.home;if(h?!V.crisp(n,keyOf(h),tv):!V.fine(n,tv)){const v=V;job??=(h?v.prepareOne(n,keyOf(h),tv):v.prepare(n,tv,true)).catch(()=>wait(900)).finally(()=>job=null);await wait(20);continue}if(moving||glide||h&&performance.now()-PIC.t<(LITE?1000:650)){await wait(40);continue}
   V.floor(n);await V.time(tv);if(!PIC||FLOOR!=n||PIC.home!=h||V.now.v!=tv)continue;const E=endView(PIC.side);let glideOn=null;V.wide=!h;V.size();if(h){V.select(keyOf(h));glideOn=takeHome(PIC)}else{V.U.dim.value=0;V.select(null);V.cam.position.copy(E.e);V.ctl.target.copy(E.t);V.ctl.enabled=true;V.ctl.update()}V.off=false;V.draw();await steady();if(!PIC)break;if(B.dataset.at=='room')continue;C.style.transition='opacity .4s';C.style.opacity=1;await wait(430);if(!PIC)break;C.style.transition='';picShut();setPins();glideOn?.();break}}catch(e){console.warn(e)}finally{fin=null}})()}

/* ---- live 3D ---- */
/* computer: the graphics part of the 3D starts in a calm moment, not in the middle of the flight. Same settings as in viewer.js */
if(!LITE&&G3)(async()=>{while(!TOW)await wait(30);await wait(60);if(ready3)return;const g=C.getContext('webgl2',{alpha:true,depth:true,stencil:false,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:false,powerPreference:'high-performance',failIfMajorPerformanceCaveat:false});if(!g)return;await wait(30);g.getExtension('EXT_color_buffer_float')})();
let ready3=null;function load3d(){return ready3??=!G3?new Promise(()=>{}):new Promise((ok,no)=>{boot3d=true;window.APT_OPT={canvas:C,box:LAY,big:BIG,lite:LITE,weak,time:tv,floor:FLOOR,onready(){V=window.APT;V.tick=pins;V.onroom=name;V.off=true;V.time(tv);ok(V)},onfail(e){ready3=null;boot3d=false;no(e)}};const go=k=>import('./viewer.js'+(k?'?'+k:'')).catch(e=>k>2?(ready3=null,boot3d=false,no(e)):setTimeout(()=>go(k+1),400*3**k));go(0)})}
/* where the camera stands above a floor; upright screens see it along its long side */
function endView(a){const up=tall();if(up)a=mod(a)<180?90:270;const t=V.P(16,9.5,0),r=a*Math.PI/180,w=up?2.1:1.12+.2*Math.abs(Math.sin(2*r));return{e:V.P(16,9.5,0).add({x:Math.sin(r)*24*w,y:36*w,z:Math.cos(r)*24*w}),t}}
/* one flight. u 0..1: first the picture of the tower and the 3D come closer together and the floors above fade, then the camera moves in and rises */
/* a click before even the small pictures of this floor are here: the camera sets off at once, slowly, and hands its place AND its speed to flyPic. So it is one movement and never stops in between */
async function approach(to){moving=true;const n=FLOOR,a=mod(ang),p=pose(a),mid=see(p,lens(p),0,0,base(n)+1.6),go=[innerWidth/2,innerHeight*.46],K=Math.log(cfg.free?2.6:1.85),side=to??sideOf(ang);vel=0;aim=null;light(0);$('#tag').hidden=true;LAY.hidden=false;HTML.classList.add('lock');B.dataset.at='flight';C.style.opacity=0;
 must(picLoad(frontId(n,side,NOW()),false))?.catch?.(()=>{});picLoad(backId(n,side,NOW()),false).catch(()=>{});wake();let c0=0,tp=0,v=0;
 await new Promise(done=>{const f=t=>{c0+=Math.min(50,t-(tp||t));tp=t;const s=c0/1000,w=.2*(s-.4*(1-Math.exp(-s/.4))),L=.5*Math.tanh(w/.5);v=.2*(1-Math.exp(-s/.4))*(1-(L/.5)**2);const k=Math.exp(L),g=L/K;zoom={k,x:mid[0]+(go[0]-mid[0])*g-k*mid[0],y:mid[1]+(go[1]-mid[1])*g-k*mid[1]};picHere(n,side,NOW())||s>8?done():requestAnimationFrame(f)};requestAnimationFrame(f)});
 moving=false;return{...zoom,v}}
async function fly(back,id){if(moving)return;if(PIC){return out()}if(back&&LITE)return flyHome();if(!back&&(LITE||!(V&&V.fine(FLOOR,tv)&&seen))){const far=!seen||scrollY>TH()*.6;if(!G3||far||calm||picHere(FLOOR,sideOf(ang),NOW()))return flyPic(far);return flyPic(false,undefined,await approach())}
 moving=true;if(!back){V.select(null);V.floor(FLOOR);await V.time(tv);if(id){B.dataset.at='flight';V.select(keyOf(id))}}V.off=false;
 const a=near(cfg.rest,back?ang:sh),{THREE}=V,cam=V.cam,p=pose(a),l=lens(p),w=innerWidth,h=innerHeight,end=endView(a),z0=base(FLOOR),mid=see(p,l,0,0,z0+1.6),K=innerWidth<600?1.7:2.1,ZM=.36,a0=sh,da=turn180(a-sh),f0=.4;
 vel=0;aim=null;light(0);$('#tag').hidden=true;LAY.hidden=false;HTML.classList.add('lock');V.wide=true;V.size();if(!back){V.U.dim.value=0;C.style.opacity=0}
 /* straight to a home: the way ends where the home fills the screen, seen from its windows when that side is near */
 const own=id&&ownSide(id),G=id?homeView(Math.abs(turn180(own-a))<=91?own:near(90,a)):null;if(G){end.e=G.e;end.t=G.t}
 const p0=new THREE.Vector3(p.x+10.45,p.z-z0,4.142-p.y),q0=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),p.t),q1=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(end.e,end.t,new THREE.Vector3(0,1,0))),A1=G?G.A:h/2/Math.tan(cam.fov*Math.PI/360),W1=G?G.bx:w/2,H1=G?G.by:h/2,axis=new THREE.Vector3(10.45,0,4.142),target=axis.clone().setY(1.6),v=new THREE.Vector3;
 const c0=p0.clone().sub(axis),c1=end.e.clone().sub(axis),r0=Math.hypot(c0.x,c0.z),r1=Math.hypot(c1.x,c1.z),t0=Math.atan2(c0.x,c0.z),dt=turn180((Math.atan2(c1.x,c1.z)-t0)*180/Math.PI)*Math.PI/180;
 const lensTo=(A,bx,by)=>{const n=cam.near=Math.max(.15,(cam.position.y-3.4)*.6),f=cam.far,m=cam.projectionMatrix;m.set(2*A/w,0,1-2*bx/w,0, 0,2*A/h,2*by/h-1,0, 0,0,-(f+n)/(f-n),-2*f*n/(f-n), 0,0,-1,0);cam.projectionMatrixInverse.copy(m).invert()};
 const place=(A,q,c)=>{v.copy(target).sub(c).applyQuaternion(q.clone().invert());return[A*v.x/-v.z,-A*v.y/-v.z]},goal=[w/2,h*.46],end2=place(A1,q1,end.e),q=new THREE.Quaternion;
 /* m never above 1: rounding gave 1.0000000000000002 now and then, the camera lost its place and the floor stayed black */
 const frame=u=>{const z=Math.min(1,u/ZM),m=Math.max(0,Math.min(1,(u-ZM)/(1-ZM))),kz=Math.pow(K,z*z*(1.6-.6*z)),g=z*z*(3-2*z),me=1-(1-m)**3;ang=sh=a0+da*Math.min(1,z*2);
  const sx=mid[0]+(goal[0]-mid[0])*g,sy=mid[1]+(goal[1]-mid[1])*g;zoom={k:kz,x:sx-kz*mid[0],y:sy-kz*mid[1]};C.style.opacity=Math.max(0,Math.min(1,(z-f0)/(.95-f0)));
  if(m==0){cam.position.copy(p0);cam.quaternion.copy(q0);lensTo(l.A*kz,zoom.x+kz*l.bx,zoom.y+kz*l.by);return}
  const th=t0+dt*me,r=r0+(r1-r0)*me;cam.position.set(axis.x+Math.sin(th)*r,c0.y+(c1.y-c0.y)*(1-(1-m)**2.4),axis.z+Math.cos(th)*r);q.copy(q0).slerp(q1,me);cam.quaternion.copy(q);const A=Math.exp(Math.log(l.A*K)*(1-me)+Math.log(A1)*me),o=place(A,q,cam.position);
  lensTo(A,goal[0]*(1-me)+(W1+end2[0])*me-o[0],goal[1]*(1-me)+(H1+end2[1])*me-o[1]);if(G)V.U.dim.value=me};
 V.ctl.enabled=false;B.dataset.at='flight';const ms=calm?1:back?1500:G?2200:1900;let T0=0;wake();if(back)frame(1);await new Promise(done=>{V.drive=now=>{T0||=now;const s=Math.min(1,(now-T0)/ms);frame(back?1-s:s);if(s==1){V.drive=null;done()}}});
 aim=ang=sh=a;if(back){C.style.opacity=0;V.off=true;zoom=null;at('tower')}else{zoom=null;C.style.opacity=1;V.ctl.target.copy(end.t);cam.position.copy(end.e);cam.updateProjectionMatrix();V.ctl.enabled=true;V.ctl.update();V.draw();if(G)V.U.dim.value=1;at(G?'home':'floor');setPins()}
 V.cam.updateProjectionMatrix();moving=false}
/* leave the 3D: back to the tower, or to the place on the page where the visitor came from */
async function shut(y=backY){const go=()=>{V&&(V.off=true);C.style.opacity=0;if(PIC)picShut();SHOT.classList.remove('on');zoom=null;P=[];$('#pins').textContent='';V?.select(null)};LAY.classList.add('bye');await wait(calm?1:260);go();backY=null;at('tower');LAY.classList.remove('bye');if(y!==null)scrollTo({top:y,behavior:'instant'})}
async function out(){if(moving)return;if(backY!==null||(PIC||!V)&&!LITE||V?.inside||calm){moving=true;await shut();moving=false;return}scrollTo({top:0,behavior:'instant'});$('#pins').textContent='';P=[];if(V?.home&&!LITE){V.select(null)}return LITE?flyHome():fly(true)}
/* the flat plan of a floor or a home, in the same design */
let from3d=null;const SHEET=makePlan({S,flats:FLATS,ready:()=>G3,onHome:id=>openPlan(FLOOR,id),onInside:id=>openHome(id)});
function openPlan(n,id=null){if(moving)return;showList(false);if(B.dataset.at=='tower'&&scrollY>TH()*.6)backY=scrollY;if(B.dataset.at!='plan')from3d=B.dataset.at;FLOOR=n;zoom=null;vel=0;id?SHEET.showHome(id):SHEET.showFloor(n);at('plan')}
function closePlan(){const s=from3d;from3d=null;if(s=='home'||s=='floor'){at(s);setPins()}else{const y=backY;backY=null;at('tower');if(y!==null)scrollTo({top:y,behavior:'instant'})}}
/* another floor while the 3D is open: the old picture stays and fades into the new one */
async function change(n){if(V.floorNow==n)return;const h=$('#hold'),g=C;V.paintNow();h.width=g.width;h.height=g.height;h.getContext('2d').drawImage(g,0,0);h.classList.add('on');try{if(!V.fine(n,tv))await must(Promise.race([V.prepare(n,tv,true),wait(2500)]));if(!V.can(n,tv))await must(V.prepare(n,tv,false));V.floor(n);await V.time(tv);V.paintNow()}finally{h.classList.remove('on')}V.sharp(NOW()).then(()=>V.time(tv)).catch(()=>{})}
/* he is further down in the list: the tower first, so that the flight can be seen. Closing brings him back to his place */
const comeUp=async()=>{moving=true;backY=scrollY;scrollTo({top:0,behavior:'instant'});seen=true;shown='';wake();if(!calm)TOP.animate([{opacity:0},{opacity:1}],{duration:280,easing:'ease'});await wait(40);moving=false};
/* open a home from anywhere: one movement, straight to it */
/* the small pictures of the rooms (all together 80 KB) come before the large files of a home, so they are there when the hand reaches a marker */
const THUMB=new Map;let META0=null;const thumbs=async k=>{if(THUMB.has(k))return;THUMB.set(k,[]);try{const m=V?.metas??await(META0??=fetch(BIG+'fl/meta.json').then(r=>r.json()));THUMB.set(k,m[k].pins.map(([i])=>{const e=new Image;e.fetchPriority='high';e.src=`${BIG}homes/${k}/room${i}.webp`;return e}))}catch{THUMB.delete(k);META0=null}};
async function openHome(id){await DATA;const f=flat(id);if(!f||moving)return;if(G3)thumbs(keyOf(id));if(!G3)return openPlan(f.floor,id);const s=B.dataset.at;if(s=='plan')closePlan();if(B.dataset.at=='room')await leave();HOME=id;card();
 if(PIC)return picHome(id);
 if(B.dataset.at=='tower'){FLOOR=f.floor;if(scrollY>TH()*.6)await comeUp();else if(scrollY>0)scrollTo({top:0,behavior:'smooth'});if(!LITE&&V?.fine(FLOOR,tv))return fly(false,id);
  /* the side with its own windows; when only the picture of the side in front is here, that one: nobody waits */const own=ownSide(id),face=sideOf(ang),side=picHere(FLOOR,own,NOW())||!picHere(FLOOR,face,NOW())?own:face,zs=calm||picHere(FLOOR,side,NOW())?undefined:await approach(side);return flyPic(calm,side,zs,id)}
 if(f.floor!=V.floorNow){moving=true;FLOOR=f.floor;$('#pins').textContent='';P=[];await change(FLOOR);moving=false}toHome()}
async function pick(n){await DATA;choose(0);showList(false);if(moving)return;if(!G3)return openPlan(n);if(B.dataset.at=='plan')closePlan();if(PIC)return swapPic(n);if(B.dataset.at=='tower'){FLOOR=n;if(scrollY>TH()*.6)await comeUp();else if(scrollY>0)scrollTo({top:0,behavior:'smooth'});return fly()}if(B.dataset.at=='room')await leave();FLOOR=n;if(n!=V.floorNow){moving=true;$('#pins').textContent='';P=[];await change(n);moving=false}toFloor()}
function toFloor(){V.select(null);V.wide=true;V.size();const v=V.cam.position.clone().sub(V.ctl.target),s=near(9,Math.atan2(v.x,v.z)*180/Math.PI),E=endView(s);if(!tall()&&cfg.rest==9)ang=sh=aim=s;V.to(E.e,E.t,1400,0);at('floor');setPins()}
function toHome(){V.wide=false;at('home');$('#pins').textContent='';P=[];V.select(keyOf(HOME));V.go(0,1500);setTimeout(()=>{if(B.dataset.at=='home')V.size()},1550);setPins()}

/* ---- markers ---- */
const UNIT={C:[[5.55,5.36],[16,3],[26.4,5.7],[26.4,15.2],[16,16],[5.55,14.9]],P:[[5.9,7.9],[22.4,5.2],[16,15.2]]},spot=f=>UNIT[layout(f.floor).id[0]][f.unit-1];let P=[];
const PP=(x,y,h=0)=>V?V.P(x,y,h):{x:x-5.55,y:h,z:y-5.358};
function setPins(){WALLS=null;setTimeout(()=>{WALLS=null;pins()},520);const box=$('#pins');box.textContent='';P=[];const s=B.dataset.at;if(s=='floor')for(const f of onFloor(FLOOR)){const e=document.createElement('button'),[a,b]=spot(f),mine=f.id==HOME;e.className='pin unit'+(mine?' main':'');e.innerHTML=`<span><b>${f.id}</b>${cap(f.typeLabel)}, ${f.net} m²<br>${f.status=='available'?euro(f.price):cap(f.status)}</span>`;e.onclick=()=>openHome(f.id);e.onpointerenter=e.onpointerdown=()=>{thumbs(keyOf(f.id));if(V&&!PIC)V.ahead(keyOf(f.id))?.catch?.(()=>{})};box.append(e);P.push([e,PP(a,b,1.4)]);const q=e.firstChild;q.w=q.offsetWidth;q.h=q.offsetHeight}
 if(s=='home'&&V&&!PIC)for(const [i,n,a,b] of V.meta.pins){const e=document.createElement('button');e.className='pin';e.setAttribute('aria-label',n);e.innerHTML=`<span>${String(i).padStart(2,'0')}</span><figure class="glass"><img src="${roomPic(i)}" alt="" fetchpriority="high"><figcaption>${n}</figcaption></figure>`;e.onclick=()=>enter(i);e.onpointerenter=e.onpointerdown=()=>V.room1(i);box.append(e);P.push([e,V.P(a,b,.7)])}pins()}
const roomPic=i=>`${BIG}homes/${keyOf(HOME)}/room${i}.webp`,pv={v:null};
/* labels never lie on top of each other: two that touch move apart, inside the screen */
let WALLS=null;/* the slider, the buttons and the header: no label may lie under them */const walls=()=>WALLS??=['#time','#back','#nav .brand','#nav .right'].map(q=>$(q)).filter(e=>e.offsetWidth).map(e=>{const r=e.getBoundingClientRect(),c=e.id=='time'?30:0;return{a:r.left+r.width/2,b:r.top+(r.height-c)/2,w:r.width,h:r.height+c}});
function apart(U){const W=walls();for(let r=0;r<18;r++){let hit=false;for(const p of U)for(const q of W){const ox=(p.w+q.w)/2+8-Math.abs(p.a-q.a),oy=(p.h+q.h)/2+8-Math.abs(p.b-q.b);if(ox<=.5||oy<=.5)continue;hit=true;p.b+=p.b<=q.b&&q.b>innerHeight/2||p.b<q.b-q.h/2?-oy:oy}for(let i=0;i<U.length;i++)for(let j=i+1;j<U.length;j++){const p=U[i],q=U[j],ox=(p.w+q.w)/2+8-Math.abs(p.a-q.a),oy=(p.h+q.h)/2+8-Math.abs(p.b-q.b);if(ox<=.5||oy<=.5)continue;hit=true;const side=p.w+q.w+32<=innerWidth&&ox<oy*1.6,k=side?'a':'b',d=(side?ox:oy)/2*(p[k]<=q[k]?1:-1);p[k]-=d;q[k]+=d}
  for(const p of U)p.a=Math.max(p.w/2+10,Math.min(innerWidth-p.w/2-10,p.a));if(!hit)break}}
function pins(){if(!V&&!PIC)return;if(C.style.filter||B.dataset.at=='room')roomLight();if(B.dataset.at=='room'){if(!V)return;const d=mod(-V.yaw*180/Math.PI);$('#compass span').textContent=Math.round(d)%360+'°';$('#compass svg').style.transform=`rotate(${-d}deg)`;return}const v=PIC?null:pv.v??=new V.THREE.Vector3,L=[];for(const [e,p] of P){let a,b,off=false;if(PIC)[a,b]=shotSee(p);else{v.copy(p).project(V.cam);a=(v.x+1)/2*innerWidth;b=(1-v.y)/2*innerHeight;off=v.z>1}off||=a<-60||b<-40||a>innerWidth+60||b>innerHeight+40;L.push({e,a,b,off,w:e.firstChild.w,h:e.firstChild.h})}if(B.dataset.at=='floor')apart(L.filter(q=>!q.off&&q.w));for(const {e,a,b,off} of L){e.style.visibility=off?'hidden':'';e.style.transform=`translate(${a.toFixed(1)}px,${b.toFixed(1)}px)`;e.classList.toggle('down',b<230)}}

/* ---- rooms ---- */
const name=i=>{const r=V.meta.pins[i-1];if(r)$('#roomName').textContent=r[1]};
/* close was pressed while the room was still coming: it is done as soon as it can be */
let wantOut=false,outNow=null,goal=1;
/* the first room as a sharp still picture, for the moment when not even the 3D is here */
/* the sharp first view of a room */const frontPic=i=>`${BIG}front/${keyOf(HOME)}/${i}_${TIMES[Math.round(tv)]}.webp`,sharpPic=(e,i)=>{e.onerror=()=>{e.onerror=null;e.src=roomPic(i)};e.src=frontPic(i)};let firstImg=null;
/* the home is still a picture: the 3D takes this home over without showing it from above first */
function adopt(){V.drive=null;V.time(tv);V.floor(FLOOR);V.select(keyOf(HOME));V.wide=false;V.off=false;picShut()}
async function enter(i=1){wantOut=false;if(moving||!V&&!PIC||B.dataset.at!='home')return;moving=true;const pic=$('#roomPic'),pin=V&&!PIC?V.meta.pins[i-1]:null;let ox=innerWidth/2,oy=innerHeight*.45;if(pin&&!V.inside){const v=V.P(pin[2],pin[3],.7),w=new V.THREE.Vector3().copy(v).project(V.cam);if(w.z<1&&Math.abs(w.x)<1&&Math.abs(w.y)<1){ox=(w.x+1)/2*innerWidth;oy=(1-w.y)/2*innerHeight}}snap();/* the soft background: the same picture *//* made small and large again on the graphics card, nothing is read back */{const b=$('#blur'),w=b.width=320,h=b.height=Math.round(320*Math.max(.6,innerHeight/innerWidth)),g=b.getContext('2d');let a=w/2,c=h/2;g.drawImage(HOLD,0,0,a,c);while(a>24){g.drawImage(b,0,0,a,c,0,0,a/2,c/2);a/=2;c/=2}while(a<w){g.drawImage(b,0,0,a-1,c-1,0,0,a*2,c*2);a*=2;c*=2}}P=[];$('#pins').textContent='';C.style.opacity=0;HOLD.style.transformOrigin=`${ox}px ${oy}px`;slide({transform:'none',opacity:1},{transform:'scale(2.1)',opacity:0},620);
 /* the light of the rooms is not here yet: a picture of this room stands in the window until it is */
 const move=[{transform:'scale(.72)',opacity:0},{opacity:1,offset:.3},{transform:'none',opacity:1}],how={duration:480,easing:'cubic-bezier(.3,.6,.2,1)'};goal=i;if(V&&!PIC)name(i);else $('#roomName').textContent='Living and dining';at('room');
 /* the sharp all-round picture: one can look around in it at once. The real room takes over by itself */
 if(PIC&&V)adopt();const got=V&&!PIC?V.peek(i):load3d().then(()=>{if(wantOut||B.dataset.at!='room')return false;adopt();return V.peek(goal)}),stand=()=>{C.style.transition='none';C.style.opacity=1;if(!calm)C.animate(move,how);setTimeout(()=>C.style.transition='',60);pins()};if(got===true)stand();else{sharpPic(pic,i);pic.classList.add('on');if(!calm)pic.animate(move,how)}
 const seen1=got===true||await Promise.race([got.catch(()=>false),new Promise(r=>outNow=()=>r(false))]);outNow=null;$('#roomHint').textContent=touch?'Drag to look. Tap the floor to walk.':'Drag to look. Click the floor to walk.';
 if(seen1&&!wantOut){if(got!==true){C.style.opacity=1;setTimeout(()=>pic.classList.remove('on'),240);pins()}if(goal!=i)V.choose(goal);V.soon();if(keys)$('#close').focus({preventScroll:true});moving=false;await wait(calm?1:600);while(B.dataset.at=='room'&&V.peeking)try{await V.walk(true,V.room);break}catch{await wait(900)}return}
 if(PIC||!V){/* closed before the 3D came */wantOut=false;pic.classList.remove('on');at('home');moving=false;if(PIC)finish3d();return}
 if(!pic.classList.contains('on')){sharpPic(pic,goal);pic.classList.add('on')}const seenRoom=wait(calm||wantOut?1:560);/* first the movement, then the heavy work behind the picture that stands there */V.soon();await seenRoom;if(!wantOut)await Promise.race([must(V.walk(true,i)),new Promise(r=>outNow=r)]);outNow=null;if(wantOut){wantOut=false;if(V.inside){moving=false;return leave()}/* not inside yet: straight back to the home */V.stay();pic.classList.remove('on');at('home');V.size();V.draw();C.style.opacity=1;setPins();moving=false;return}if(goal!=i)V.choose(goal);V.size();await steady();C.style.opacity=1;setTimeout(()=>pic.classList.remove('on'),240);pins();if(keys)$('#close').focus({preventScroll:true});moving=false;if(wantOut)leave()}
async function leave(){if(moving){if(B.dataset.at=='room'){wantOut=true;outNow?.()}return}wantOut=false;moving=true;snap();C.style.opacity=0;HOLD.style.transformOrigin='50% 46%';const first=slide({transform:'none',opacity:1},{transform:'scale(.93)',opacity:1},360);B.classList.remove('full');$('#roomPic').classList.remove('on');await V.walk(false).catch(e=>console.warn(e));at('home');V.size();V.go(0,1);await steady(3,500);C.style.opacity=1;await first;await slide({transform:'scale(.93)',opacity:1},{transform:'scale(.62)',opacity:0},420);setPins();moving=false}
const step=d=>{if(!V||PIC)return;const n=V.meta.pins.length,go=i=>(i-1+d+n)%n+1;if(V.inside||V.peeking)return V.choose(go(V.room));/* the first room is still coming: the picture of the wished room at once, the 3D goes there when it is ready */if(moving&&B.dataset.at=='room'){goal=go(goal);sharpPic($('#roomPic'),goal);name(goal)}};
$('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1);$('#close').onclick=leave;$('#full').onclick=()=>{B.classList.toggle('full');V.size()};$('#enter').onclick=()=>enter(1);
$('#back').onclick=()=>{const s=B.dataset.at;if(moving)return;if(s=='home')return homeUp();if(s!='plan')return out();if(SHEET.home&&from3d!='home')openPlan(FLOOR);else closePlan()};
/* the name at the top: always the start of the page */
$('#home').onclick=async e=>{e.preventDefault();if(moving)return;if(B.dataset.at=='tower')return scrollTo({top:0,behavior:calm?'instant':'smooth'});if(B.dataset.at=='room')await leave();await shut(0)};
addEventListener('keydown',e=>{if(e.key!='Escape')return;if(!list.hidden)showList(false);else if(B.dataset.at=='room')B.classList.contains('full')?$('#full').click():leave();else if(B.dataset.at!='tower')$('#back').click()});
/* "Book a viewing" goes to the form on the website and brings the home along */
$('#book').onclick=e=>{if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();const s=B.dataset.at,id=s=='home'||s=='room'?HOME:s=='plan'?SHEET.home:'';location.href=S.links.site+(id?`/?apartment=${id}#contact`:'/#contact')};

/* ---- the list below the tower: loaded after the tower, or as soon as somebody scrolls ---- */
let secP=null;const sections=()=>secP??=Promise.all([import('./site.js'),DATA,window.CSS_OK]).then(([m])=>m.start({FLATS,openHome,seeAhead(id){const f=flat(id);if(!f)return;want(f.floor);V?.ahead(keyOf(id))?.catch?.(()=>{})}}));
addEventListener('scroll',()=>{B.classList.toggle('down',scrollY>TH()*(LITE?.42:.52));if(scrollY>10){sections();if(sel)choose(0)}},{passive:true});
new IntersectionObserver(e=>{seen=e[e.length-1].isIntersecting;if(seen)wake()}).observe(TOP);
addEventListener('click',e=>{const a=e.target.closest?.('a[href^="#"]');if(!a||e.ctrlKey||e.metaKey)return;const h=a.getAttribute('href');if(/^#(floor|apartment)\//.test(h)){e.preventDefault();follow(h)}else if(B.dataset.at!='tower'){e.preventDefault();shut(null).then(()=>document.querySelector(h)?.scrollIntoView())}});
/* links such as #apartment/A-14-01 and #floor/14 open directly */
function follow(h){const m=h.match(/^#floor\/(\d+)/),q=h.match(/^#apartment\/([\w-]+)(\/plan)?/);if(m){const n=+m[1];if(n<1||n>S.project.floors)return false;pick(n);return true}if(q){DATA.then(()=>{const f=flat(q[1]);if(f)q[2]?openPlan(f.floor,f.id):openHome(f.id)});return true}return false}

/* ---- start ---- */
build();setTime(2);placeTime();
/* somebody comes back from the form on the website, or reloads: the steps that are in the history already are kept, so "back" leads up and out as before */
{const s=history.state?.st;if(s?.length>1&&/^#(floor|apartment)\//.test(location.hash)){STEPS=s;pageUrl=location.pathname+location.search}else history.replaceState({st:[0]},'',location.href)}
placeScale();knob();greet();requestAnimationFrame(loop);
/* the first picture is already on the screen; the same file becomes the first sharp one of the tower */
for(let i=0;i<(LITE?4:6);i++)loader();
addEventListener('resize',()=>{WALLS=null;build();fitScreen();placeTime();placeScale();knobAt='';knob();choose(0);V?.size();if(PIC){const q=PIC;if(q.up!==undefined&&q.up!=tall())picOpen(sideOf(q.side));pins()}});
document.fonts?.ready.then(placeTime);new ResizeObserver(placeTime).observe($('#intro'));
for(const c of[T,C])c.addEventListener('webglcontextlost',()=>{const t=+(sessionStorage.lost??0);if(Date.now()-t>20000){sessionStorage.lost=Date.now();location.reload()}});
DATA.then(()=>{card();$('#facts').innerHTML=[['floors',S.project.floors],['apartments',S.project.apartments],['available',FLATS.filter(f=>f.status=='available').length]].map(([l,n])=>`<div><dt>${l}</dt><dd>${n}</dd></div>`).join('');
 for(const [t,a,b] of[['Penthouses',16,15],['High floors',14,11],['Middle floors',10,6],['Low floors',5,1]]){const h=document.createElement('h3');h.textContent=t;list.append(h);for(let n=a;n>=b;n--){const L=onFloor(n),k=L.filter(f=>f.status=='available').length,q=document.createElement('button');q.innerHTML=`<b>${n}</b><span>${k?k+' available':cap(status(L))}</span><i class="${status(L)}"></i>`;q.onclick=()=>pick(n);q.onpointerenter=()=>{light(n);want(n)};q.onpointerleave=()=>light(0);list.append(q)}}
 if(location.hash)follow(location.hash)||(sections(),toSection(location.hash))});
/* a link to a section: the sections above it still grow while they load, so the place is corrected until all stands still. A hand stops it */
async function toSection(h){const e=/^#[\w-]+$/.test(h)&&document.getElementById(h.slice(1));if(!e||e==TOP||!e.matches('main>section'))return;let stop=false;const s=()=>stop=true,E=['wheel','touchmove','keydown','pointerdown'];await wait(30);for(const k of E)addEventListener(k,s,{passive:true,once:true});await sections().catch(()=>{});
 for(let t=performance.now(),y=-1;!stop&&performance.now()-t<2500;){await wait(60);if(B.dataset.at!='tower')break;const now=scrollY;if(now==y&&Math.abs(e.getBoundingClientRect().top-(parseFloat(getComputedStyle(e).scrollMarginTop)||0))>3&&innerHeight+now<document.documentElement.scrollHeight-3)e.scrollIntoView({behavior:'instant',block:'start'});y=now}for(const k of E)removeEventListener(k,s)}
addEventListener('click',e=>{const a=e.target.closest?.('a[href^="#"]');if(a&&!e.defaultPrevented)toSection(a.hash)});
const lazy=()=>sections().catch(e=>{secP=null;console.warn(e)});(async()=>{for(let i=0;i<60&&!(towerReady()&&performance.now()>1800);i++)await wait(250);await quiet();lazy()})();if(scrollY>10)lazy();
/* quiet time: the 3D prepares the light of the other times and the rooms */
setInterval(()=>{if(WAITS.length||!V||PIC||moving||glide||performance.now()-slid<900||document.hidden)return;if(B.dataset.at=='home'&&V.detail&&warmPic!=HOME){warmPic=HOME;const p=$('#roomPic');p.src=frontPic(1);p.decode().then(()=>{if(B.dataset.at!='home')return;p.style.opacity=.004;setTimeout(()=>p.style.opacity='',200)}).catch(()=>{})}if(B.dataset.at=='home'&&V.soon())return;if(B.dataset.at!='tower'||idle()&&PICS.size>7)V.warm()},400);
if(QS.has('perf'))import('./perf.js').catch(()=>{});
window.TOUR={get PIC(){return PIC},get V(){return V},get TOW(){return TOW},get cfg(){return cfg},get at(){return B.dataset.at},get ang(){return ang},set ang(v){ang=v;aim=null;vel=0;still=0},get sh(){return sh},get tv(){return tv},get D(){return D},GOT,PICS,PERF,get RS(){return RS},get ZOOM(){return zoom?.k},setTime,glideTo,pick,openHome,openPlan,out,shut,toHome,toFloor,enter,leave,under,band,endView,load3d,sections,get moving(){return moving}};
