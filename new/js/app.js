/* Arbëria Heights, one page: the tower is the first screen. Floors, homes and rooms open over the same page, the sections stand below it.
   Three rules: a tap moves in the same frame, nothing waits for a download, no messages while something loads. */
import '../config.js';import './plans.js';
import {makeTower,pose,mod,gap} from './tower.js';import {makePlan,layout} from './plan.js';import {NET,grab,gate,hold,again,stuck,begin,cancel} from './net.js';
const $=q=>document.querySelector(q),B=document.body,HTML=document.documentElement,S=window.SITE,BIG=new URL(window.BIG??'../3d/',location.href).href,TOP=$('#top'),LAY=$('#layer'),T=$('#tower'),C=$('#c'),HERO=$('#hero'),TIME=$('#time'),QS=new URLSearchParams(location.search);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,touch=matchMedia('(pointer:coarse)').matches,LITE=touch||Math.min(innerWidth,innerHeight)<600,big=(navigator.deviceMemory??8)>=8;
const wait=ms=>new Promise(r=>setTimeout(r,ms)),euro=n=>'€'+n.toLocaleString('en-US'),cap=s=>s[0].toUpperCase()+s.slice(1),turn180=d=>((d+540)%360+360)%360-180,near=(s,a)=>mod(Math.round(a/s)*s),pad=(a,n=3)=>String(Math.round(a)).padStart(n,'0');
const FLATS=[];let HOME='A-14-01',FLOOR=14;const flat=id=>FLATS.find(q=>q.id==id),keyOf=id=>{const f=flat(id);return layout(f.floor).id[0]+f.unit},onFloor=n=>FLATS.filter(f=>f.floor==n),status=L=>L.some(f=>f.status=='available')?'available':L.some(f=>f.status=='reserved')?'reserved':'sold';
const DATA=grab(new URL('apartments.json',location.href).href).then(async b=>{FLATS.push(...JSON.parse(await b.text()).apartments);return FLATS});

/* ---- time of day: 0 day, 1 golden hour, 2 blue hour, 3 night. Between two steps both are mixed ---- */
const TIMES=['day','gold','blue','night'],HOURS=[13,19,20.5,22],WORDS=['Day','Golden hour','Blue hour','Night'],mixOf=v=>{const i=Math.min(2,Math.floor(v)),k=v-i,a=TIMES[k>.995?i+1:i],b=TIMES[k<.005?i:i+1];return{a,b,k:a==b?0:k}},NOW=()=>TIMES[Math.round(tv)];
let tv=2,Q=mixOf(2),glide=0,slid=0;

/* ---- the tower ---- */
const TW=()=>TOP.clientWidth,TH=()=>TOP.clientHeight,dir=n=>n=='blue'?'tower/':`tower/${n}/`;
/* which set of pictures this screen gets */
function kind(){const up=TW()/TH()<=.68,wide={crop:[0,1],tile:[480,270],mini:n=>`up/${n}/mini-w.webp`,sheet:n=>`up/${n}/wide.webp`,d0:['up/depth-wide.bin',10]};
 if(up)return{id:'up',crop:[1547/3840,2931/3840],tile:[272,424],mini:n=>`up/${n}/mini-t.webp`,step:4.5,wide:9,rest:4.5,keep:9,other:1,mid:true,url:(n,a)=>n.endsWith('~')?`up/${n.slice(0,-1)}/m${pad(a*10,4)}.webp`:`up/${n}/${pad(a*10,4)}.webp`,sheet:n=>`up/${n}/all.webp`,d0:['up/depth-up0.bin',10],d1:['up/depth-up.bin',10]};
 if(LITE)return Math.min(innerWidth,innerHeight)<600?{...wide,id:'land',step:6,wide:12,rest:6,keep:14,other:1,url:(n,a)=>`phone/t/${n}/${pad(a)}.webp`,d1:['phone/depth.bin',1]}:{...wide,id:'tab',step:6,wide:12,rest:6,keep:9,other:1,url:(n,a)=>`${dir(n)}m/${pad(a)}.webp`,d1:['phone/depth.bin',1]};
 return{...wide,id:'pc',step:3,wide:9,rest:9,keep:big?120:60,other:big&&navigator.hardwareConcurrency>=8?40:6,pack:true,plain:(n,a)=>`${dir(n)}m/${pad(a)}.webp`,url:(n,a)=>a%9?`${dir(n)}m/${pad(a)}.webp`:`up/${n}/w${pad(a*10,4)}.avif`,still:(n,a)=>`${dir(n)}s/${pad(a)}.webp`,d1:['tower/depth.bin',1]}}
let TOW=null,cfg=null,ang=0,sh=0,free=false,vel=0,aim=null,down=null,still=0,shown='',fade=0,last=0,zoom=null,seen=true,raf=0,heading=0,turned=false,DPR=Math.min(devicePixelRatio,LITE?3:2),slow=[];
const fit=(w,h)=>{const [a,b]=cfg.crop,c=b-a;if(c<1){const s=Math.max(h/9,w/(c*16)),W=16*s,H=9*s;return{W,H,x:w/2-(a+c/2)*W,y:(h-H)*.8}}const s=Math.max(w/16,h/9),W=16*s,H=9*s;return{W,H,x:(w-W)/2-(w<h?W*.083:0),y:(h-H)*.8}};
function lens(p){const g=fit(TW(),TH()),s=g.W/4096;return{A:p.f*s,bx:g.x+2048*s,by:g.y+(p.hy-245)*s}}      // focal length and middle point in screen pixels
const see=(p,l,X,Y,Z)=>{const dx=X-p.x,dy=Y-p.y,c=Math.cos(p.t),s=Math.sin(p.t),lat=dx*c+dy*s,fw=dy*c-dx*s;return[l.bx+l.A*lat/fw,l.by-l.A*(Z-p.z)/fw]},STEP=3.76,base=n=>60.59+STEP*(n-14);
/* outline of the walls of one floor that face the camera */
function band(n){const p=pose(mod(sh)),l=lens(p),X=16.4,Y=9.9,K=[[-X,-Y],[X,-Y],[X,Y],[-X,Y]],face=[p.y<-Y,p.x>X,p.y>Y,p.x<-X],i0=[0,1,2,3].find(i=>face[i]&&!face[(i+3)%4]),c=[K[i0]];for(let i=i0;face[i%4]&&c.length<4;i++)c.push(K[(i+1)%4]);const row=z=>c.map(([a,b])=>see(p,l,a,b,z));return[...row(base(n)-.1),...row(base(n)+STEP-.1).reverse()]}
const within=(P,a,b)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++)if((P[i][1]>b)!=(P[j][1]>b)&&a<(P[j][0]-P[i][0])*(b-P[i][1])/(P[j][1]-P[i][1])+P[i][0])c=!c;return c};
let lit=0;function light(n){lit=n;const e=$('#lit');if(!n||B.dataset.at!='tower'){e.classList.remove('on');return}e.setAttribute('points',band(n).map(p=>p.map(v=>v.toFixed(1)).join()).join(' '));e.classList.add('on')}
const under=(a,b)=>{for(let n=S.project.floors;n>0;n--)if(within(band(n),a,b))return n;return 0};
function fitScreen(){if(!cfg)return;T.width=Math.round(TW()*DPR);T.height=Math.round(TH()*DPR);shown='';light(lit)}
/* the engine for this screen; a phone that is turned gets the other pictures */
function build(){const id=(cfg=null,kind()).id;if(TOW&&TOW.id==id){cfg=TOW.cfg;return}TOW?.dispose();TOW=null;GOT.clear();cfg=kind();try{if(QS.has('no3d'))throw Error('test');TOW=makeTower(T,cfg);TOW.id=id}catch(e){console.warn('no WebGL 2',e.message);TOW=null}free=false;turned=false;T.classList.remove('on');fitScreen()}

/* ---- what to load next. Several loaders ask again and again for the most useful file that is still missing ---- */
const GOT=new Map,once=(id,f)=>{if(GOT.has(id))return null;return()=>{const p=f();GOT.set(id,p);return p.catch(e=>{GOT.delete(id);throw e})}},low=(u,tag)=>grab(BIG+u,{low:true,tag});
function one(n,a){if(!TOW||TOW.has(n,a)||TOW.blob(n,a))return null;if(TOW.packed&&TOW.waiting()>=TOW.lanes+2)return null;return once(`t:${n}:${a}`,async()=>{const t=TOW;if(t.packed){t.fetch(n,a,BIG+cfg.url(n,a));for(let i=0;i<400&&t.coming(n,a)&&t.packed;i++)await wait(16);GOT.delete(`t:${n}:${a}`)}else t.add(n,a,await low(cfg.url(n,a),'tw'))})}
const sheet=n=>TOW&&once('s:'+n,async()=>{const t=TOW;await t.sheet(n,await low(cfg.sheet(n),'tw'));shown=''}),mini=n=>TOW&&!GOT.has('s:'+n)&&once('m:'+n,async()=>{const t=TOW;await t.sheet(n,await low(cfg.mini(n),'tw'),true);shown=''}),deep=(k,over)=>TOW&&once(k,async()=>{const t=TOW,[u,d]=cfg[k];await t.depth(await low(u,'tw'),d,over);shown=''});
function around(n,r,s=cfg.step){const a=near(s,sh);for(let d=0;d<=r;d+=s)for(const q of heading<0?[-d,d]:[d,-d]){const j=one(n,mod(a+q));if(j)return j}return null}
const byTime=()=>{const i=TIMES.indexOf(Q.k>.5?Q.b:Q.a);return TIMES.filter((n,j)=>j!=i).sort((p,q)=>Math.abs(TIMES.indexOf(p)-i)-Math.abs(TIMES.indexOf(q)-i))};
let boot3d=false;const idle=()=>!down&&aim===ang&&still>500&&!glide&&!moving;
function next(){const n=Q.k>.5?Q.b:Q.a,O=byTime(),a=near(cfg?.rest??9,sh),at=B.dataset.at,tower=at=='tower'&&seen,first=()=>V?.can(FLOOR,tv);
 if(tower&&TOW){
  /* 1: the hand and the slider: all angles very small, this angle sharp, this angle at the other times. The next step waits for the one before, so nothing fights for the line */
  const j=mini(n)||deep('d0')||(Q.k?mini(Q.a)||mini(Q.b):null)||(cfg.mid&&(down?.go||Math.abs(aim-ang)>9)?around(n+'~',27,9):one(n,a));if(j)return j;if(!TOW.hasSheet(n))return null;
  const m0=smallJob(FLOOR,NOW())||O.map(mini).find(Boolean);if(m0)return m0;/* phone: nothing bigger starts before the slider works for all four times */if(cfg.id!='pc'&&O.some(t=>!TOW.hasSheet(t)))return null;
  const k=O.map(t=>one(t,a)).find(Boolean)||smallJob(FLOOR,NOW(),1)||(cfg.mid?around(n+'~',27,9):null)||around(n,cfg.wide*(cfg.id=='pc'?2:cfg.mid?0:1),cfg.wide)||picJob(FLOOR,NOW())||(cfg.mid?around(n+'~',72,9):null)||around(n,cfg.wide*(cfg.id=='pc'?20:cfg.mid?1:3),cfg.wide);if(k)return k}
 else{const p=picJob(FLOOR,NOW());if(p)return p}
 if(!boot3d&&(idle()||at!='tower')&&G3){boot3d=true;return()=>load3d()}
 /* 2: a floor or a home is open: first everything for what is on the screen */
 if(!tower&&G3&&seen){if(!V)return null;if(!first())return ready3d(FLOOR);const y=O.find(t=>!V.can(FLOOR,TIMES.indexOf(t)));if(y){const j=once('y:'+y,()=>V.prepare(FLOOR,TIMES.indexOf(y),false).finally(()=>GOT.delete('y:'+y)));if(j)return j}if(!V.fine(FLOOR,tv)&&performance.now()-since<2e4)return null;if(at=='home'&&!V.detail&&performance.now()-since<4e4)return null}
 if(tower&&TOW){const j=around(n,cfg.wide)||(cfg.mid?around(n+'~',180,9):null)||around(n,cfg.id=='pc'?180:90,cfg.wide)||around(n,cfg.wide*2)||deep('d1')||(V&&!first()?ready3d(FLOOR):null)||sheet(n)||O.map(t=>cfg.mid?around(t+'~',180,9):around(t,cfg.step)).find(Boolean)||around(n,cfg.id=='pc'?90:27);if(j)return j}
 if(V)for(const f of[FLOOR,12,8,3,16])if(!V.can(f,tv)){const j=ready3d(f);if(j)return j}
 for(const t of O){const q=picJob(FLOOR,t);if(q)return q}
 for(let d=1;d<16;d++)for(const f of[FLOOR-d,FLOOR+d])if(f>0&&f<17){const q=picJob(f,NOW());if(q)return q}
 if(tower&&TOW){const j=around(n,180)||O.map(sheet).find(Boolean);if(j)return j;if(cfg.id=='pc'||big)for(const t of O){const q=around(t,cfg.id=='pc'&&cfg.other>9?180:18,cfg.wide);if(q)return q}}
 return null}
/* a floor opens: the pictures of the tower stop, the line is free */
let since=0;new MutationObserver(()=>{since=performance.now();if(B.dataset.at!='tower')cancel('tw')}).observe(B,{attributes:true,attributeFilter:['data-at']});
const ready3d=f=>GOT.has('v:'+f)?null:once('v:'+f,()=>V.prepare(f,tv,false).finally(()=>GOT.delete('v:'+f)));
async function loader(){for(;;){await gate();if(document.hidden){await wait(500);continue}let j=null;try{j=next()}catch(e){console.warn(e)}if(!j){await wait(150);continue}try{await j()}catch(e){await wait(/abort/i.test(e?.name)?30:900)}}}

/* ---- turning ---- */
T.onpointerdown=e=>{if(B.dataset.at!='tower'||moving)return;aim=null;down={x:e.clientX,x0:e.clientX,y0:e.clientY,t:performance.now(),n:under(e.clientX,e.clientY-topY())};vel=0;if(e.pointerType=='mouse')T.setPointerCapture(e.pointerId);if(down.n)want(down.n)};
const topY=()=>TOP.getBoundingClientRect().top;
T.onpointermove=e=>{if(!down){if(e.pointerType=='mouse')hover(e);return}if(Math.abs(e.clientX-down.x0)>5&&!down.go){down.go=true;down.x=e.clientX;turned=true;light(0);$('#tag').hidden=true;try{T.setPointerCapture(e.pointerId)}catch{}}if(!down.go)return;const d=(e.clientX-down.x)*-.22*Math.min(1.8,1300/innerWidth),n=performance.now();down.x=e.clientX;ang+=d;heading=d||heading;vel=Math.max(-4,Math.min(4,vel*.5+d/Math.max(1,(n-down.t)/16.7)*.5));down.t=n;still=0;if(!TOW)flatTurn()};
T.onpointerup=e=>{if(!down)return;const d=down;down=null;if(!d.go){if(d.n&&Math.abs(e.clientY-d.y0)<9)pick(d.n)}else if(performance.now()-d.t>90)vel=0};T.onpointercancel=()=>{if(down&&!down.go)vel=0;down=null};T.onpointerleave=()=>{if(down)return;light(0);$('#tag').hidden=true;T.style.cursor=''};
T.onkeydown=e=>{const s={ArrowLeft:-1,ArrowRight:1}[e.key];if(s){vel=s*2.2;aim=null;still=0;turned=true;heading=s;e.preventDefault()}};
function hover(e){if(B.dataset.at!='tower'||!FLATS.length)return;const n=under(e.clientX,e.clientY-topY()),t=$('#tag');T.style.cursor=n?'pointer':'';if(n!=lit){light(n);if(n)want(n)}t.hidden=!n;if(!n)return;const L=onFloor(n),f=L.filter(f=>f.status=='available');t.innerHTML=`<b>Floor ${n}</b>${f.length?`${f.length} available, from ${euro(Math.min(...f.map(f=>f.price)))}`:cap(status(L))}`;const w=t.offsetWidth;t.style.transform=`translate(${Math.min(innerWidth-w-12,e.clientX+18)}px,${Math.max(8,e.clientY-62)}px)`}
/* the floor under the finger is the next thing to load */
function want(n){if(!FLATS.length)return;const j=picJob(n,NOW(),false);j?.().catch(()=>{});if(V&&!V.can(n,tv))V.prepare(n,tv,false).catch(()=>{})}
/* devices without WebGL 2: one picture every 9 degrees */
let flatT=0;function flatTurn(){const a=near(9,ang),i=new Image;i.src=BIG+(cfg.id=='up'?cfg.url(NOW(),a):`${dir(NOW())}m/${pad(a)}.webp`);const k=++flatT;i.decode().then(()=>{if(k==flatT){HERO.innerHTML='';HERO.append(i)}}).catch(()=>{});sh=a}
/* what the slider can show in this frame: both times, or the nearer one that is here */
function light2(a){const x=TOW.can(Q.a,a),y=Q.k&&TOW.can(Q.b,a);if(x&&(!Q.k||y))return Q;if(x&&(Q.k<=.5||!y))return{a:Q.a,b:Q.a,k:0};if(y)return{a:Q.b,b:Q.b,k:0};return null}
let D=Q;
function loop(t){raf=0;if(seen||zoom)raf=requestAnimationFrame(loop);const dt=Math.min(250,t-last)/16.7,ms=t-last;last=t;if(!TOW||!cfg||B.dataset.at!='tower'&&!zoom)return;
 if(!down&&!zoom){if(aim===null){const e=ang+vel/.0726;aim=e+turn180(near(cfg.rest,e)-mod(e));vel=0;if(cfg.still&&!Q.k)getStill(near(cfg.rest,aim))}
  const d=aim-ang;if(Math.abs(d)>.05){ang+=Math.sign(d)*Math.min(Math.abs(d),Math.max(Math.abs(d)*(1-Math.pow(.93,dt)),.05*dt));still=0}else{ang=aim;still+=dt*16.7}}
 const moves=down?.go||aim!==ang||!!zoom;TOW.upload(moves||t-slid<700?1:3);
 const q=light2(mod(ang));if(q){const d=turn180(ang-sh);if(free||Math.abs(d)<.4){free=true;sh=ang}else sh+=d*Math.min(1,.22*dt);D=q}else free=false;
 const a=mod(sh);TOW.tend(D.k?[D.a,D.b]:[D.a],a,heading*(moves?1:0));$('#angle').textContent=Math.round(a)%360+'°';
 const g=near(cfg.rest,a),rest=!moves&&!D.k&&Math.abs(turn180(g-a))<.01,id=D.a+':'+g;if(rest&&cfg.still)getStill(g);const hi=rest&&TOW.hasStill(id);fade=hi?Math.min(1,fade+.14*dt):0;
 const key=a.toFixed(3)+D.a+D.b+D.k.toFixed(3)+(hi?id:'')+fade.toFixed(2)+'/'+TOW.stat.big+(TOW.settled?'':t);if(key==shown&&!zoom)return;const d=T.width/TW();
 if(TOW.draw(a,D.a,D.b,D.k,hi?id:null,fade,fit(T.width,T.height),zoom&&{k:zoom.k,x:zoom.x*d,y:zoom.y*d},dt)){shown=key;/* the canvas takes over from the first picture only when nobody can see it */if(!T.classList.contains('on')&&(TOW.settled||moves||D.a!='blue'||D.k))T.classList.add('on')}if(lit)light(lit);
 /* phones: all points of the screen as long as it stays smooth */
 if(LITE&&moves&&DPR>2&&ms<200){slow.push(ms);if(slow.length>40){slow.sort((p,q)=>p-q);if(slow[24]>21){DPR=2;fitScreen()}slow=[]}}}
const wake=()=>{if(!raf){last=performance.now();raf=requestAnimationFrame(loop)}};
function getStill(a){const n=Q.a,id=n+':'+a;if(TOW.hasStill(id))return;TOW.still(id,BIG+cfg.still(n,a),u=>grab(u,{low:true}))}

/* ---- the light: one slider for the tower, the floors and the homes ---- */
const R=$('#hour'),clock=v=>{const i=Math.min(2,Math.floor(v)),h=HOURS[i]+(HOURS[i+1]-HOURS[i])*(v-i),m=Math.round(h*12)*5;return`${Math.floor(m/60)}:${String(m%60).padStart(2,'0')}`};
/* in a room: until the light of the new time is here, the picture takes its brightness in the same frame */
const RM=[.61,.545,.483,.443],rmOf=v=>{const i=Math.min(2,Math.floor(v));return RM[i]+(RM[i+1]-RM[i])*(v-i)};
function roomLight(){const f=V&&B.dataset.at=='room'&&V.now?rmOf(tv)/rmOf(V.now.v):1;C.style.filter=Math.abs(f-1)<.004?'':`brightness(${f.toFixed(3)})`}
function setTime(v){tv=Math.max(0,Math.min(3,v));const n=Math.round(tv);R.value=tv;TIME.style.setProperty('--v',tv/3);$('#clock').textContent=clock(tv);R.setAttribute('aria-valuetext',`${clock(tv)}, ${WORDS[n]}`);B.dataset.time=TIMES[n];Q=mixOf(tv);slid=performance.now();shown='';if(PIC)picLight();if(V){V.time(tv);roomLight()}if(!TOW&&B.dataset.at=='tower')flatTurn()}
/* on release the handle glides to the nearest of the four times */
function glideTo(n){cancelAnimationFrame(glide);const a=tv,t0=performance.now(),ms=calm?1:Math.max(260,520*Math.abs(n-a));const f=t=>{const k=Math.min(1,Math.max(0,(t-t0)/ms));setTime(a+(n-a)*(k<.5?2*k*k:1-(-2*k+2)**2/2));glide=k<1?requestAnimationFrame(f):0};glide=requestAnimationFrame(f)}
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
async function stepUp(){upping=true;try{for(let n=0;n<8;n++){for(let i=0;i<80&&moving;i++)await wait(50);const s=B.dataset.at;if(LV[s]<=STEPS[STEPS.length-1])break;if(s=='plan')closePlan();else if(s=='room')await leave();else if(s=='home'&&STEPS[STEPS.length-1]>0)toFloor();else await out()}}finally{upping=false;flush()}}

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
function picLoad(id,lowly){const p=PICS.get(id);if(p&&(lowly||p.img||!p.low))return p.p;const e={low:lowly};PICS.set(id,e);return e.p=grab(BIG+id,{low:lowly}).then(async b=>{const i=new Image;i.src=URL.createObjectURL(b);await i.decode().catch(()=>{});e.img=i;return i}).catch(x=>{if(PICS.get(id)===e)PICS.delete(id);throw x})}
function picJob(n,t,lowly=true){if(!G3)return null;const s=PIC?.side??sideOf(sh);for(const id of[frontId(n,s,t),backId(n,s,t)])if(!PICS.has(id)||!lowly&&!PICS.get(id).img)return()=>picLoad(id,lowly);return null}
/* phones: a small picture of the floor comes first, so a tap never waits; the sharp one takes its place */
const smallId=(n,s,t)=>frontId(n,s,t).replace('/t/','/s/');
function smallJob(n,t,both){if(!G3||!tall())return null;const s=sideOf(sh);for(const q of both?[s,360-s]:[s]){const id=smallId(n,q,t);if(!PICS.has(id)&&!PICS.get(frontId(n,q,t))?.img)return()=>picLoad(id,true)}return null}
const picHere=(n,s,t)=>PICS.get(frontId(n,s,t))?.img??(tall()?PICS.get(smallId(n,s,t))?.img:undefined);
/* the pictures for the time on the slider; between two times both are shown */
function picLight(){const q=PIC;if(!q)return;const L=TIMES.filter(t=>picHere(FLOOR,q.side,t)),m=mixOf(tv);for(const t of[m.a,m.b])for(const id of[frontId(FLOOR,q.side,t),backId(FLOOR,q.side,t)])if(!PICS.get(id)?.img)picLoad(id,false).then(()=>{if(PIC==q)picLight()}).catch(()=>{});
 let a=m.a,b=m.b,k=m.k;if(!L.includes(a)){const i=TIMES.indexOf(a);a=L.includes(b)?b:L.sort((x,y)=>Math.abs(TIMES.indexOf(x)-i)-Math.abs(TIMES.indexOf(y)-i))[0];k=0}if(k&&!L.includes(b)){b=a;k=0}if(!a)return;
 /* a time whose picture is still on the way: the picture that is here takes its brightness in this frame */
 const goal=j=>SUN[m.a][j]*(1-m.k)+SUN[m.b][j]*m.k,here=j=>SUN[a][j]*(1-k)+SUN[b][j]*k;[0,1].forEach(j=>{const f=goal(j)/here(j);SHOT.style.setProperty(j?'--lb':'--lf',f.toFixed(3))});
 for(const t of TIMES){let e=q.el[t];const on=t==a||k&&t==b;if(on&&!e){e=q.el[t]=document.createElement('div');SHOT.append(e)}if(!e)continue;if(on){const f=picHere(FLOOR,q.side,t),bk=PICS.get(backId(FLOOR,q.side,t))?.img??nearBack(q.side,t);if(e.f!=f||e.b!=bk){const was=e.f==f&&e.b&&bk&&e.lastChild;e.f=f;e.b=bk;if(was){const c=bk.cloneNode();c.className='back';was.before(c);c.animate([{opacity:0},{opacity:1}],{duration:calm?1:380,easing:'ease'}).finished.then(()=>{while(c.previousSibling)c.previousSibling.remove()}).catch(()=>{})}else{e.textContent='';for(const i of[bk,f])if(i){const c=i.cloneNode();c.className=i==f?'front':'back';e.append(c)}}}}e.style.opacity=t==a?1:t==b&&k?k:0;e.style.zIndex=t==b&&k?2:1}}
const SUN={day:[.543,.312],gold:[.547,.29],blue:[.488,.358],night:[.378,.416]};      // mean brightness of the ready pictures: floor, town
const nearBack=(s,t)=>{for(let d=1;d<16;d++)for(const n of[FLOOR-d,FLOOR+d]){const i=n>0&&PICS.get(backId(n,s,t))?.img;if(i)return i}return null};
function picOpen(side){SHOT.textContent='';SHOT.className=tall()?'tall':'';PIC={side,home:null,el:{}};picLight()}
function picShut(){PIC=null;SHOT.classList.remove('on');P=[];$('#pins').textContent='';SHOT.style.transform=''}
/* the same camera as endView, for the markers on the picture */
function shotSee(p){const t=PIC.side*Math.PI/180,w=tall()?2.1:1.12,H=innerHeight,A=H/2/(18/38*9/16),L=w*Math.hypot(24,36),c=24*w/L,d=36*w/L,x0=p.x-10.45,z0=p.z-4.142,f0=x0*Math.sin(t)+z0*Math.cos(t),r=x0*Math.cos(t)-z0*Math.sin(t),f=L-f0*c-p.y*d;return[innerWidth/2+A*r/f,H/2-A*(p.y*c-f0*d)/f,f/A]}

/* tap on a floor, the 3D is not here yet: the tower comes closer at once and the ready picture fades in over it */
const either=(n,side)=>Promise.race([picLoad(frontId(n,side,NOW()),false),(async()=>{while(!V?.can(n,tv))await wait(60)})()]);
/* the side of the building where a home has its windows */
const ownSide=id=>{const f=flat(id),k=layout(f.floor).id[0]+f.unit;return tall()?(({C1:270,C6:270,C3:90,C4:90,P1:270,P2:90})[k]??(mod(ang)<180?90:270)):({C1:180,C2:180,C3:180,P2:180,P1:270})[k]??0};
async function flyPic(direct,from){moving=true;const n=FLOOR,side=from??sideOf(ang);light(0);$('#tag').hidden=true;
 const ask=PICS.get(frontId(n,side,NOW()))?.img?null:must(either(n,side)),got=picHere(n,side,NOW())?Promise.resolve():ask??Promise.resolve();ask?.catch(()=>{});picLoad(backId(n,side,NOW()),false).catch(()=>{});
 LAY.hidden=false;HTML.classList.add('lock');let here=false,street=false;got.then(()=>here=true);picLoad(backId(n,side,NOW()),false).then(()=>street=true).catch(()=>{});
 if(!direct&&!calm){const a0=ang,da=Math.max(-40,Math.min(40,turn180(side-ang)));vel=0;aim=null;B.dataset.at='flight';let t0=0,tIn=0;await new Promise(done=>{const f=t=>{t0||=t;const s=(t-t0)/1000,u=Math.min(1,s/.85),z=u*u*(3-2*u),k=1.85**(z*1)*(1+Math.max(0,s-.85)*.03);ang=sh=a0+da*z;const p=pose(mod(ang)),m=see(p,lens(p),0,0,base(n)+1.6),g=[innerWidth/2,innerHeight*.46];zoom={k,x:m[0]+(g[0]-m[0])*z-k*m[0],y:m[1]+(g[1]-m[1])*z-k*m[1]};if(here&&s>.32&&(street||s>.8)&&!tIn){tIn=t;picOpen(side);SHOT.style.transform='scale(.9)';SHOT.getBoundingClientRect();SHOT.classList.add('on');SHOT.style.transform=''}tIn&&t-tIn>480&&u==1?done():requestAnimationFrame(f)};requestAnimationFrame(f);wake()});zoom=null;aim=ang=sh=near(cfg.rest,a0)}
 else{await got;picOpen(side);SHOT.classList.add('on');await wait(calm?1:300)}
 moving=false;at('floor');setPins();finish3d()}
/* another floor while the picture is still there */
async function swapPic(n){FLOOR=n;const q=PIC;q.home=null;$('#pins').textContent='';P=[];SHOT.style.transform='';if(!picHere(n,q.side,NOW()))await must(either(n,q.side));if(PIC==q&&FLOOR==n){picLight();at('floor');setPins()}}
/* a home was chosen on the picture: the picture moves to it at once, the 3D takes over at the same place */
async function picHome(id){const f=flat(id),q=PIC;if(f.floor!=FLOOR){await swapPic(f.floor);if(PIC!=q)return}HOME=id;card();q.home=id;q.t=performance.now();at('home');V?.select(keyOf(id));$('#pins').textContent='';P=[];const[x,y]=shotSee(PP(...midOf(id),0)),k=fill(id,shotSee),wide=innerWidth>1000,px=innerWidth/2-(wide?Math.min(170,innerWidth*.12):0),py=innerHeight*(tall()?.44:.488);q.z=[px-x*k,py-y*k,k];SHOT.style.transformOrigin='0 0';SHOT.style.transform=`translate(${q.z[0]}px,${q.z[1]}px) scale(${k})`;finish3d()}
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
let fin=null;function finish3d(){return fin??=(async()=>{let job=null;try{await load3d();while(PIC){const n=FLOOR,h=PIC.home;if(!V.can(n,tv)||!h&&!V.fine(n,tv)){const v=V;job??=v.prepare(n,tv,!h).catch(()=>wait(900)).finally(()=>job=null);await wait(20);continue}if(moving||glide||h&&performance.now()-PIC.t<650){await wait(40);continue}
   V.floor(n);await V.time(tv);if(!PIC||FLOOR!=n||PIC.home!=h||V.now.v!=tv)continue;const E=endView(PIC.side);let glideOn=null;V.wide=!h;V.size();if(h){V.select(keyOf(h));glideOn=takeHome(PIC)}else{V.U.dim.value=0;V.select(null);V.cam.position.copy(E.e);V.ctl.target.copy(E.t);V.ctl.enabled=true;V.ctl.update()}V.off=false;V.draw();await wait(60);C.style.transition='opacity .4s';C.style.opacity=1;await wait(430);C.style.transition='';picShut();setPins();glideOn?.();break}}catch(e){console.warn(e)}finally{fin=null}})()}

/* ---- live 3D ---- */
let ready3=null;function load3d(){return ready3??=!G3?new Promise(()=>{}):new Promise((ok,no)=>{boot3d=true;window.APT_OPT={canvas:C,box:LAY,big:BIG,lite:LITE,time:tv,floor:FLOOR,onready(){V=window.APT;V.tick=pins;V.onroom=name;V.off=true;V.time(tv);ok(V)},onfail(e){ready3=null;boot3d=false;no(e)}};const go=k=>import('./viewer.js'+(k?'?'+k:'')).catch(e=>k>2?(ready3=null,boot3d=false,no(e)):setTimeout(()=>go(k+1),400*3**k));go(0)})}
/* where the camera stands above a floor; upright screens see it along its long side */
function endView(a){const up=tall();if(up)a=mod(a)<180?90:270;const t=V.P(16,9.5,0),r=a*Math.PI/180,w=up?2.1:1.12+.2*Math.abs(Math.sin(2*r));return{e:V.P(16,9.5,0).add({x:Math.sin(r)*24*w,y:36*w,z:Math.cos(r)*24*w}),t}}
/* one flight. u 0..1: first the picture of the tower and the 3D come closer together and the floors above fade, then the camera moves in and rises */
async function fly(back){if(moving)return;if(PIC){return out()}if(!back&&!(V&&V.can(FLOOR,tv)&&seen))return flyPic(!seen||scrollY>TH()*.6);
 moving=true;if(!back){V.select(null);V.floor(FLOOR);await V.time(tv)}V.off=false;
 const a=near(cfg.rest,back?ang:sh),{THREE}=V,cam=V.cam,p=pose(a),l=lens(p),w=innerWidth,h=innerHeight,end=endView(a),z0=base(FLOOR),mid=see(p,l,0,0,z0+1.6),K=innerWidth<600?1.7:2.1,ZM=.36,a0=sh,da=turn180(a-sh);
 vel=0;aim=null;light(0);$('#tag').hidden=true;LAY.hidden=false;HTML.classList.add('lock');V.wide=true;V.size();if(!back){V.U.dim.value=0;C.style.opacity=0}
 const p0=new THREE.Vector3(p.x+10.45,p.z-z0,4.142-p.y),q0=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),p.t),q1=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(end.e,end.t,new THREE.Vector3(0,1,0))),A1=h/2/Math.tan(cam.fov*Math.PI/360),axis=new THREE.Vector3(10.45,0,4.142),target=axis.clone().setY(1.6),v=new THREE.Vector3;
 const c0=p0.clone().sub(axis),c1=end.e.clone().sub(axis),r0=Math.hypot(c0.x,c0.z),r1=Math.hypot(c1.x,c1.z),t0=Math.atan2(c0.x,c0.z),dt=turn180((Math.atan2(c1.x,c1.z)-t0)*180/Math.PI)*Math.PI/180;
 const lensTo=(A,bx,by)=>{const n=cam.near=Math.max(.15,(cam.position.y-3.4)*.6),f=cam.far,m=cam.projectionMatrix;m.set(2*A/w,0,1-2*bx/w,0, 0,2*A/h,2*by/h-1,0, 0,0,-(f+n)/(f-n),-2*f*n/(f-n), 0,0,-1,0);cam.projectionMatrixInverse.copy(m).invert()};
 const place=(A,q,c)=>{v.copy(target).sub(c).applyQuaternion(q.clone().invert());return[A*v.x/-v.z,-A*v.y/-v.z]},goal=[w/2,h*.46],end2=place(A1,q1,end.e),q=new THREE.Quaternion;
 const frame=u=>{const z=Math.min(1,u/ZM),m=Math.max(0,(u-ZM)/(1-ZM)),kz=Math.pow(K,z*z*(1.6-.6*z)),g=z*z*(3-2*z),me=1-(1-m)**3;ang=sh=a0+da*Math.min(1,z*2);
  const sx=mid[0]+(goal[0]-mid[0])*g,sy=mid[1]+(goal[1]-mid[1])*g;zoom={k:kz,x:sx-kz*mid[0],y:sy-kz*mid[1]};C.style.opacity=Math.max(0,Math.min(1,(z-.4)/.55));
  if(m==0){cam.position.copy(p0);cam.quaternion.copy(q0);lensTo(l.A*kz,zoom.x+kz*l.bx,zoom.y+kz*l.by);return}
  const th=t0+dt*me,r=r0+(r1-r0)*me;cam.position.set(axis.x+Math.sin(th)*r,c0.y+(c1.y-c0.y)*(1-(1-m)**2.4),axis.z+Math.cos(th)*r);q.copy(q0).slerp(q1,me);cam.quaternion.copy(q);const A=Math.exp(Math.log(l.A*K)*(1-me)+Math.log(A1)*me),o=place(A,q,cam.position);
  lensTo(A,goal[0]*(1-me)+(w/2+end2[0])*me-o[0],goal[1]*(1-me)+(h/2+end2[1])*me-o[1])};
 V.ctl.enabled=false;B.dataset.at='flight';const ms=calm?1:back?1500:1900;let T0=0;wake();if(back)frame(1);await new Promise(done=>{V.drive=now=>{T0||=now;const s=Math.min(1,(now-T0)/ms);frame(back?1-s:s);if(s==1){V.drive=null;done()}}});
 aim=ang=sh=a;if(back){C.style.opacity=0;V.off=true;zoom=null;at('tower')}else{zoom=null;C.style.opacity=1;V.ctl.target.copy(end.t);cam.position.copy(end.e);cam.updateProjectionMatrix();V.ctl.enabled=true;V.ctl.update();V.draw();at('floor');setPins()}
 V.cam.updateProjectionMatrix();moving=false}
/* leave the 3D: back to the tower, or to the place on the page where the visitor came from */
async function shut(y=backY){const go=()=>{V&&(V.off=true);C.style.opacity=0;if(PIC)picShut();SHOT.classList.remove('on');zoom=null;P=[];$('#pins').textContent='';V?.select(null)};LAY.classList.add('bye');await wait(calm?1:260);go();backY=null;at('tower');LAY.classList.remove('bye');if(y!==null)scrollTo({top:y,behavior:'instant'})}
async function out(){if(moving)return;if(backY!==null||PIC||!V||V.inside||calm){moving=true;await shut();moving=false;return}scrollTo({top:0,behavior:'instant'});$('#pins').textContent='';P=[];if(V.home){V.select(null)}return fly(true)}
/* the flat plan of a floor or a home, in the same design */
let from3d=null;const SHEET=makePlan({S,flats:FLATS,ready:()=>G3,onHome:id=>openPlan(FLOOR,id),onInside:id=>openHome(id)});
function openPlan(n,id=null){if(moving)return;showList(false);if(B.dataset.at=='tower'&&scrollY>TH()*.6)backY=scrollY;if(B.dataset.at!='plan')from3d=B.dataset.at;FLOOR=n;zoom=null;vel=0;id?SHEET.showHome(id):SHEET.showFloor(n);at('plan')}
function closePlan(){const s=from3d;from3d=null;if(s=='home'||s=='floor'){at(s);setPins()}else{const y=backY;backY=null;at('tower');if(y!==null)scrollTo({top:y,behavior:'instant'})}}
/* another floor while the 3D is open: the old picture stays and fades into the new one */
async function change(n){if(V.floorNow==n)return;const h=$('#hold'),g=C;V.paintNow();h.width=g.width;h.height=g.height;h.getContext('2d').drawImage(g,0,0);h.classList.add('on');try{if(!V.can(n,tv))await must(V.prepare(n,tv,false));V.floor(n);await V.time(tv);V.paintNow()}finally{h.classList.remove('on')}V.sharp(NOW()).then(()=>V.time(tv)).catch(()=>{})}
/* open a home from anywhere: one movement, straight to it */
async function openHome(id){await DATA;const f=flat(id);if(!f||moving)return;if(!G3)return openPlan(f.floor,id);const s=B.dataset.at;if(s=='plan')closePlan();if(B.dataset.at=='room')await leave();HOME=id;card();
 if(PIC)return picHome(id);
 if(B.dataset.at=='tower'){FLOOR=f.floor;const far=scrollY>TH()*.6;if(far)backY=scrollY;if(V?.can(FLOOR,tv)){moving=true;V.floor(FLOOR);await V.time(tv);V.select(keyOf(id));LAY.hidden=false;V.wide=false;V.size();V.at0(1.35);V.off=false;V.draw();await wait(50);C.style.transition='opacity .35s';C.style.opacity=1;moving=false;at('home');V.go(0,1300);setTimeout(()=>C.style.transition='',400);setPins();return}await flyPic(true,ownSide(id));return picHome(id)}
 if(f.floor!=V.floorNow){moving=true;FLOOR=f.floor;$('#pins').textContent='';P=[];await change(FLOOR);moving=false}toHome()}
async function pick(n){await DATA;showList(false);if(moving)return;if(!G3)return openPlan(n);if(B.dataset.at=='plan')closePlan();if(PIC)return swapPic(n);if(B.dataset.at=='tower'){FLOOR=n;if(scrollY>TH()*.6)backY=scrollY;else if(scrollY>0)scrollTo({top:0,behavior:'smooth'});return fly()}if(B.dataset.at=='room')await leave();FLOOR=n;if(n!=V.floorNow){moving=true;$('#pins').textContent='';P=[];await change(n);moving=false}toFloor()}
function toFloor(){V.select(null);V.wide=true;V.size();const v=V.cam.position.clone().sub(V.ctl.target),s=near(9,Math.atan2(v.x,v.z)*180/Math.PI),E=endView(s);if(!tall()&&cfg.rest==9)ang=sh=aim=s;V.to(E.e,E.t,1400,0);at('floor');setPins()}
function toHome(){V.wide=false;at('home');$('#pins').textContent='';P=[];V.select(keyOf(HOME));V.go(0,1500);setTimeout(()=>{if(B.dataset.at=='home')V.size()},1550);setPins()}

/* ---- markers ---- */
const UNIT={C:[[5.55,5.36],[16,3],[26.4,5.7],[26.4,15.2],[16,16],[5.55,14.9]],P:[[5.9,7.9],[22.4,5.2],[16,15.2]]},spot=f=>UNIT[layout(f.floor).id[0]][f.unit-1];let P=[];
const PP=(x,y,h=0)=>V?V.P(x,y,h):{x:x-5.55,y:h,z:y-5.358};
function setPins(){const box=$('#pins');box.textContent='';P=[];const s=B.dataset.at;if(s=='floor')for(const f of onFloor(FLOOR)){const e=document.createElement('button'),[a,b]=spot(f),mine=f.id==HOME;e.className='pin unit'+(mine?' main':'');e.innerHTML=`<span><b>${f.id}</b>${cap(f.typeLabel)}, ${f.net} m²<br>${f.status=='available'?euro(f.price):cap(f.status)}</span>`;e.onclick=()=>openHome(f.id);e.onpointerenter=e.onpointerdown=()=>{if(V)V.ahead(keyOf(f.id))?.catch?.(()=>{})};box.append(e);P.push([e,PP(a,b,1.4)]);const q=e.firstChild;q.w=q.offsetWidth;q.h=q.offsetHeight}
 if(s=='home'&&V&&!PIC)for(const [i,n,a,b] of V.meta.pins){const e=document.createElement('button');e.className='pin';e.setAttribute('aria-label',n);e.innerHTML=`<span>${String(i).padStart(2,'0')}</span><figure class="glass"><img src="${roomPic(i)}" alt="" loading="lazy"><figcaption>${n}</figcaption></figure>`;e.onclick=()=>enter(i);box.append(e);P.push([e,V.P(a,b,.7)])}pins()}
const roomPic=i=>`${BIG}homes/${keyOf(HOME)}/room${i}.webp`,pv={v:null};
/* labels never lie on top of each other: two that touch move apart, inside the screen */
function apart(U){for(let r=0;r<14;r++){let hit=false;for(let i=0;i<U.length;i++)for(let j=i+1;j<U.length;j++){const p=U[i],q=U[j],ox=(p.w+q.w)/2+8-Math.abs(p.a-q.a),oy=(p.h+q.h)/2+8-Math.abs(p.b-q.b);if(ox<=.5||oy<=.5)continue;hit=true;const side=p.w+q.w+32<=innerWidth&&ox<oy*1.6,k=side?'a':'b',d=(side?ox:oy)/2*(p[k]<=q[k]?1:-1);p[k]-=d;q[k]+=d}
  for(const p of U)p.a=Math.max(p.w/2+10,Math.min(innerWidth-p.w/2-10,p.a));if(!hit)break}}
function pins(){if(!V&&!PIC)return;if(C.style.filter||B.dataset.at=='room')roomLight();if(B.dataset.at=='room'){const d=mod(-V.yaw*180/Math.PI);$('#compass span').textContent=Math.round(d)%360+'°';$('#compass svg').style.transform=`rotate(${-d}deg)`;return}const v=PIC?null:pv.v??=new V.THREE.Vector3,L=[];for(const [e,p] of P){let a,b,off=false;if(PIC)[a,b]=shotSee(p);else{v.copy(p).project(V.cam);a=(v.x+1)/2*innerWidth;b=(1-v.y)/2*innerHeight;off=v.z>1}off||=a<-60||b<-40||a>innerWidth+60||b>innerHeight+40;L.push({e,a,b,off,w:e.firstChild.w,h:e.firstChild.h})}if(B.dataset.at=='floor')apart(L.filter(q=>!q.off&&q.w));for(const {e,a,b,off} of L){e.style.visibility=off?'hidden':'';e.style.transform=`translate(${a.toFixed(1)}px,${b.toFixed(1)}px)`;e.classList.toggle('down',b<230)}}

/* ---- rooms ---- */
const name=i=>{const r=V.meta.pins[i-1];if(r)$('#roomName').textContent=r[1]};
async function enter(i=1){if(moving||!V||PIC){if(PIC&&!moving){await load3d();for(let k=0;k<100&&PIC;k++)await wait(100);if(!PIC&&B.dataset.at=='home')enter(i)}return}moving=true;const slowly=!V.canWalk(),pic=$('#roomPic');V.paintNow();$('#blur').src=C.toDataURL('image/jpeg',.7);await $('#blur').decode().catch(()=>{});P=[];$('#pins').textContent='';C.style.opacity=0;
 /* the light of the rooms is not here yet: a picture of this room stands in the window until it is */
 if(slowly){pic.src=roomPic(i);pic.classList.add('on')}$('#roomHint').textContent=touch?'Drag to look. Tap the floor to walk.':'Drag to look. Click the floor to walk.';name(i);at('room');await must(V.walk(true,i));V.size();C.style.opacity=1;pic.classList.remove('on');pins();if(keys)$('#close').focus({preventScroll:true});moving=false}
async function leave(){if(moving)return;moving=true;C.style.opacity=0;await wait(200);B.classList.remove('full');await V.walk(false);at('home');V.size();V.go(0,1);await wait(60);C.style.opacity=1;setPins();moving=false}
const step=d=>{const i=(V.room-1+d+V.meta.pins.length)%V.meta.pins.length+1;V.choose(i)};
$('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1);$('#close').onclick=leave;$('#full').onclick=()=>{B.classList.toggle('full');V.size()};$('#enter').onclick=()=>enter(1);
$('#back').onclick=()=>{const s=B.dataset.at;if(moving)return;if(s=='home')return PIC?(PIC.home=null,V?.select(null),SHOT.style.transform='',at('floor'),setPins()):toFloor();if(s!='plan')return out();if(SHEET.home&&from3d!='home')openPlan(FLOOR);else closePlan()};
/* the name at the top: always the start of the page */
$('#home').onclick=async e=>{e.preventDefault();if(moving)return;if(B.dataset.at=='tower')return scrollTo({top:0,behavior:calm?'instant':'smooth'});if(B.dataset.at=='room')await leave();await shut(0)};
addEventListener('keydown',e=>{if(e.key!='Escape')return;if(!list.hidden)showList(false);else if(B.dataset.at=='room')B.classList.contains('full')?$('#full').click():leave();else if(B.dataset.at!='tower')$('#back').click()});
/* "Book a viewing" closes the 3D, goes to the form and fills in the home */
async function book(id){if(B.dataset.at=='room')await leave();if(B.dataset.at!='tower')await shut(null);const {fill}=await sections();fill(id&&flat(id));document.getElementById('contact').scrollIntoView({behavior:'instant',block:'start'})}
$('#book').onclick=e=>{e.preventDefault();const s=B.dataset.at;book(s=='home'||s=='room'?HOME:s=='plan'?SHEET.home:'')};

/* ---- the sections below the tower: loaded after the tower, or as soon as somebody scrolls ---- */
let secP=null;const sections=()=>secP??=Promise.all([import('./site.js'),DATA,window.CSS_OK]).then(([m])=>m.start({FLATS,openHome,pick,book,seeAhead(id){const f=flat(id);if(!f)return;want(f.floor);V?.ahead(keyOf(id))?.catch?.(()=>{})}}));
addEventListener('scroll',()=>{B.classList.toggle('down',scrollY>TH()*(LITE?.42:.52));if(scrollY>10)sections()},{passive:true});
new IntersectionObserver(e=>{seen=e[e.length-1].isIntersecting;if(seen)wake()}).observe(TOP);
addEventListener('click',e=>{const a=e.target.closest?.('a[href^="#"]');if(!a||e.ctrlKey||e.metaKey)return;const h=a.getAttribute('href');if(/^#(floor|apartment)\//.test(h)){e.preventDefault();follow(h)}else if(B.dataset.at!='tower'){e.preventDefault();shut(null).then(()=>document.querySelector(h)?.scrollIntoView())}});
/* links such as #apartment/A-14-01 and #floor/14 open directly */
function follow(h){const m=h.match(/^#floor\/(\d+)/),q=h.match(/^#apartment\/([\w-]+)(\/plan)?/);if(m){const n=+m[1];if(n<1||n>S.project.floors)return false;pick(n);return true}if(q){DATA.then(()=>{const f=flat(q[1]);if(f)q[2]?openPlan(f.floor,f.id):openHome(f.id)});return true}return false}

/* ---- start ---- */
build();setTime(2);placeTime();history.replaceState({st:[0]},'',location.href);
requestAnimationFrame(loop);
/* the first picture is already on the screen; the same file becomes the first sharp one of the tower */
if(TOW&&cfg.id!='pc')once('t:blue:0',async()=>TOW.add('blue',0,await grab(BIG+cfg.url('blue',0))))?.();
for(let i=0;i<(LITE?4:6);i++)loader();
addEventListener('resize',()=>{build();fitScreen();placeTime();V?.size();if(PIC){const q=PIC;if(q.up!==undefined&&q.up!=tall())picOpen(sideOf(q.side));pins()}});
document.fonts?.ready.then(placeTime);new ResizeObserver(placeTime).observe($('#intro'));
for(const c of[T,C])c.addEventListener('webglcontextlost',()=>{const t=+(sessionStorage.lost??0);if(Date.now()-t>20000){sessionStorage.lost=Date.now();location.reload()}});
DATA.then(()=>{card();$('#facts').innerHTML=[['floors',S.project.floors],['apartments',S.project.apartments],['available',FLATS.filter(f=>f.status=='available').length]].map(([l,n])=>`<div><dt>${l}</dt><dd>${n}</dd></div>`).join('');
 for(const [t,a,b] of[['Penthouses',16,15],['High floors',14,11],['Middle floors',10,6],['Low floors',5,1]]){const h=document.createElement('h3');h.textContent=t;list.append(h);for(let n=a;n>=b;n--){const L=onFloor(n),k=L.filter(f=>f.status=='available').length,q=document.createElement('button');q.innerHTML=`<b>${n}</b><span>${k?k+' available':cap(status(L))}</span><i class="${status(L)}"></i>`;q.onclick=()=>pick(n);q.onpointerenter=()=>{light(n);want(n)};q.onpointerleave=()=>light(0);list.append(q)}}
 if(location.hash)follow(location.hash)||sections()});
const lazy=()=>sections().catch(e=>{secP=null;console.warn(e)});setTimeout(lazy,LITE?3500:1800);if(scrollY>10)lazy();
/* quiet time: the 3D prepares the light of the other times and the rooms */
setInterval(()=>{if(WAITS.length||!V||moving||glide||performance.now()-slid<900||document.hidden)return;if(B.dataset.at=='home'&&V.soon())return;if(B.dataset.at!='tower'||idle()&&PICS.size>7)V.warm()},400);
window.TOUR={get PIC(){return PIC},get V(){return V},get TOW(){return TOW},get cfg(){return cfg},get at(){return B.dataset.at},get ang(){return ang},set ang(v){ang=v;aim=null;vel=0;still=0},get sh(){return sh},get tv(){return tv},get D(){return D},GOT,PICS,setTime,glideTo,pick,openHome,openPlan,out,shut,toHome,toFloor,enter,leave,under,band,endView,load3d,sections,get moving(){return moving}};
