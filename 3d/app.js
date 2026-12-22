/* Arbëria Heights, one path: tower, floor 14, home A-14-01, its rooms, and back.
   The tower is 120 rendered pictures. The floor and the home are live 3D (home/viewer.js).
   Both use the same camera numbers, so the flight between them is one camera move. */
import {makeTower,pose} from './tower.js';import {makePlan,layout} from './plan.js';import {NET,grab,gate,hold,again,stuck,begin,part,important} from './net.js';
if(!window.SITE||!window.Plans)throw Error('a start file is missing');   /* index.html tells the visitor */
const $=q=>document.querySelector(q),B=document.body,S=window.SITE,file=async u=>JSON.parse(await (await grab(u)).text()),[{apartments:FLATS},REG,SIZE,F]=await Promise.all(['data/apartments.json','homes/ready.json','homes/sizes.json','tower/frames.json'].map(file));
let HOME='A-14-01',FLOOR=14,PIC=null;const READY=REG.homes??{},flat=id=>FLATS.find(q=>q.id==id),keyOf=id=>{const f=flat(id);return layout(f.floor).id+f.unit},homeReady=id=>!!READY[keyOf(id)];
/* which home stands furnished in the view of a floor: the chosen one, or the first that is ready */
const floorKey=n=>{const f=flat(HOME);if(f.floor==n&&homeReady(HOME))return keyOf(HOME);const c=layout(n).id;return Object.keys(READY).sort().find(k=>k[0]==c[0])},floorReady=n=>!!floorKey(n);
/* the slider shows only where all four times of day are ready: the light of the home and the town at that height */
const tier=n=>n<=5?'A':n<=10?'B':'C',allTimes=(k,n)=>READY[k]?.times.length==4&&REG.town?.[tier(n)]==4,slider=()=>{const s=B.dataset.at;$('#time').hidden=PIC&&s!='tower'&&s!='plan'||s!='tower'&&s!='plan'&&!allTimes(V?.home,V?.floor)};
/* going to a home that has only the evening light yet: the page goes back to the evening first */
async function evening(k,n){if(tv==2||allTimes(k,n))return;cancelAnimationFrame(glide);glide=0;setTime(2);if(B.dataset.at=='tower')await ensure();else await V?.time(2)}
/* phone, first screen: the slider stands beside the button, so the tower stays free */
const placeTime=()=>{const r=$('#start').getBoundingClientRect(),e=$('#time');if(innerWidth>700||!r.width)return;e.style.setProperty('--tl',Math.round(r.right+10)+'px');e.style.setProperty('--tt',Math.round(r.top+r.height/2-24)+'px')};addEventListener('resize',placeTime);
const calmMotion=matchMedia('(prefers-reduced-motion:reduce)').matches,euro=n=>'€'+n.toLocaleString('en-US'),cap=s=>s[0].toUpperCase()+s.slice(1),mod=a=>((a%360)+360)%360,gap=(p,q)=>Math.abs(((p-q+540)%360)-180),ease=t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2,wait=ms=>new Promise(r=>setTimeout(r,ms));
/* the back button of the browser or phone goes one step up: room, home, floor, tower. STEPS holds the levels that are in the history now */
const LV={tower:0,floor:1,home:2,room:3,plan:4},st0=history.state?.st;let STEPS=null,own=false,urlUp=null,urlNew=null,upping=false;
function route(s,url){urlNew={l:LV[s],url};if(!STEPS)return history.replaceState({st:st0||[0]},'',url);if(!own&&!upping)flush()}
function flush(){if(!urlNew)return;const{l,url}=urlNew,N=[...STEPS.filter(x=>x<l),l],d=N.length-STEPS.length;urlNew=null;STEPS=N;if(d<0){own=true;urlUp=url;history.go(d)}else history[d?'pushState':'replaceState']({st:N},'',url)}
addEventListener('popstate',e=>{const st=e.state?.st;if(own){own=false;if(urlUp!=null)history.replaceState({st:STEPS},'',urlUp);urlUp=null;flush();return}
 if(!st)return location.reload();   /* another link typed into this tab */
 if(!STEPS)return;if(st.length>=STEPS.length){own=true;urlUp=null;return history.go(STEPS.length-st.length)}   /* forward: stay here */
 STEPS=st;if(!upping)stepUp()});
async function stepUp(){upping=true;try{for(let n=0;n<8;n++){for(let i=0;i<80&&moving;i++)await wait(100);const s=B.dataset.at;if(LV[s]<=STEPS[STEPS.length-1])break;if(s=='plan')closePlan();else if(s=='room')await leave();else if(s=='home'){toFloor();if(STEPS[STEPS.length-1]<1)await wait(1550)}else await fly(true)}}finally{upping=false;flush()}}
const at=s=>{B.dataset.at=s;slider();if(V)V.card=s=='home'||s=='room'?1:0;{const h=s=='home'||s=='room'?HOME:s=='plan'?SHEET.home:'';$('#book').href=`../index.html?from=3d${h?'&home='+h:''}#contact`}const pl=s=='plan'&&SHEET.home;$('#where').textContent={tower:S.project.place,floor:`Floor ${FLOOR}`,plan:pl?`Floor ${FLOOR}, ${pl}`:`Floor ${FLOOR}`,home:`Floor ${FLOOR}, ${HOME}`,room:`Floor ${FLOOR}, ${HOME}`}[s];$('#backText').textContent=s=='home'||pl?`Floor ${FLOOR}`:'Tower';route(s,s=='tower'?location.pathname+location.search:s=='floor'||s=='plan'&&!pl?`#floor/${FLOOR}`:`#apartment/${pl?pl+'/plan':HOME}`);$('#floors').hidden=true;$('#floorsBtn').setAttribute('aria-expanded','false');$('#tag').hidden=true;$('#lit').classList.remove('on');$('#tower').tabIndex=s=='tower'?0:-1;$('#c').tabIndex=s=='tower'?-1:0;for(const t of[400,1200,2400])setTimeout(()=>keepFocus(s),t)};
/* when a screen changes, the keyboard continues at its main button */
let keys=false;addEventListener('keydown',()=>keys=true,true);addEventListener('pointerdown',()=>keys=false,true);
const keepFocus=s=>{const a=document.activeElement;if(!keys||B.dataset.at!=s||(a&&a!=B&&a.id!='in'&&a.tabIndex>=0&&a.getClientRects().length&&getComputedStyle(a).visibility!='hidden'))return;$({tower:'#start',floor:'.pin.main',home:'#enter',room:'#close',plan:'#back'}[s])?.focus({preventScroll:true})};
const say=t=>{const n=$('#note');n.textContent=t;n.classList.add('on');clearTimeout(say.t);say.t=setTimeout(()=>n.classList.remove('on'),2600)};
if(new URLSearchParams(location.search).has('test'))B.classList.add('test');
/* while you wait: what opens, how far it is, and "Try again" when nothing arrives for 15 seconds. The tower pictures stop as long as this waits */
const WAITS=[];let waitT=0;
function busy(text,p,expect=0){const w={text,t:performance.now()};if(!WAITS.length)begin(expect);WAITS.push(w);hold(true);clearInterval(waitT);waitT=setInterval(tellWait,150);return Promise.resolve(p).finally(()=>{WAITS.splice(WAITS.indexOf(w),1);if(!WAITS.length){clearInterval(waitT);hold(false);$('#wait').hidden=true}})}
function tellWait(){const w=WAITS[WAITS.length-1],e=$('#wait');if(!w||performance.now()-WAITS[0].t<250)return;const bad=stuck(),k=part(),t=bad?'The connection is slow or was lost.':typeof w.text=='function'?w.text():w.text;e.hidden=false;e.classList.toggle('bad',bad);if($('#waitText').textContent!=t)$('#waitText').textContent=t;$('#waitNum').textContent=k?Math.round(k*100)+'%':'';e.style.setProperty('--p',k)}
$('#again').onclick=()=>{if(NET.module)location.reload();else again()};
const expects=k=>{const q=SIZE[LITE?'phone':'full'];return q?.[k]?q.boot+q.town+q[k]:0};

/* ---- words and numbers, all from config.js and apartments.json ---- */
const onFloor=n=>FLATS.filter(f=>f.floor==n),status=L=>L.some(f=>f.status=='available')?'available':L.some(f=>f.status=='reserved')?'reserved':'sold';
$('.brand b').textContent=S.project.name;$('#intro h1').textContent=S.copy.heroH1;$('#intro p').textContent=`A ${S.project.floors}-floor residential tower in ${S.project.place}.`;$('#legal').textContent=S.project.disclaimer;
$('#facts').innerHTML=[['floors',S.project.floors],['apartments',S.project.apartments],['available',FLATS.filter(f=>f.status=='available').length]].map(([l,n])=>`<div><dt>${l}</dt><dd>${n}</dd></div>`).join('');
function card(){const f=FLATS.find(q=>q.id==HOME);$('#card h2').textContent=f.id;$('#what').innerHTML=`${cap(f.typeLabel)}, ${f.net} m²<br><i class="dot ${f.status}"></i> ${cap(f.status)}`;$('#price').textContent=f.status=='sold'?'':euro(f.price);$('#plan').onclick=()=>openPlan(FLOOR,HOME)}card();
const list=$('#floors');for(const [name,a,b] of[['Penthouses',16,15],['High floors',14,11],['Middle floors',10,6],['Low floors',5,1]]){const h=document.createElement('h3');h.textContent=name;list.append(h);for(let n=a;n>=b;n--){const L=onFloor(n),free=L.filter(f=>f.status=='available').length,q=document.createElement('button');q.innerHTML=`<b>${n}</b><span>${free?free+' available':cap(status(L))}</span><i class="${status(L)}"></i>`;q.onclick=()=>pick(n);q.onpointerenter=()=>light(n);q.onpointerleave=()=>light(0);list.append(q)}}
const showList=on=>{list.hidden=!on;$('#floorsBtn').setAttribute('aria-expanded',on);if(on){[...list.querySelectorAll('button')].forEach(q=>q.toggleAttribute('aria-current',+q.firstChild.textContent==FLOOR));list.querySelector('[aria-current]').scrollIntoView({block:'center'})}};
$('#floorsBtn').onclick=()=>showList(list.hidden);$('#start').onclick=()=>showList(true);addEventListener('pointerdown',e=>{if(!list.hidden&&!e.target.closest('#floors,#floorsBtn,#start'))showList(false)});

/* ---- time of day: 0 day, 1 golden hour, 2 blue hour, 3 night. Between two steps both are mixed ---- */
const TIMES=['day','gold','blue','night'],HOURS=[13,19,20.5,22],WORDS=['Day','Golden hour','Blue hour','Night'],TW=Object.fromEntries(TIMES.map(n=>[n,{p:null}])),dir=n=>n=='blue'?'tower/':`tower/${n}/`;
const mixOf=v=>{const i=Math.min(2,Math.floor(v)),k=v-i,a=TIMES[k>.995?i+1:i],b=TIMES[k<.005?i:i+1];return{a,b,k:a==b?0:k}};
let slid=0,later=0,tv=Math.max(0,TIMES.indexOf(new URLSearchParams(location.search).get('time')));if(!new URLSearchParams(location.search).has('time'))tv=2;let Q=mixOf(2),D=Q,cur=-1,glide=0,rest=0;   // Q: the time you asked for, D: the time on the screen

/* ---- tower: pictures around the building ---- */
const T=$('#tower'),mob=Math.min(innerWidth,innerHeight)<600,LITE=mob||matchMedia('(pointer:coarse)').matches,pad=a=>String(a).padStart(3,'0'),
 get=(u,low=true)=>grab(u,{low}),towerPic=(n,a)=>mob?`phone/t/${n}/${pad(a)}.webp`:`${dir(n)}p/${pad(a)}.webp`,stillPic=(n,a)=>`${dir(n)}${mob?'m':'s'}/${pad(a)}.webp`,near=(L,a)=>L.reduce((b,q)=>gap(q,a)<gap(b,a)?q:b);
let ang=0,vel=0,aim=null,down=null,still=0,shown='',fade=0,last=0,zoom=null;let G3=true;const TOW=await(async()=>{try{if(new URLSearchParams(location.search).has('no3d'))throw Error('test');return makeTower(T,{F,mob})}catch(e){console.warn('no WebGL 2',e.message);G3=false;for(const k in READY)delete READY[k];return(await import('./flat.js')).makeFlat(T,{F})}})();
/* phones take the graphics card away from pages in the background: open the page again at the same place */
for(const c of[T,$('#c')])c.addEventListener('webglcontextlost',()=>{const t=+(sessionStorage.lost??0);if(Date.now()-t>20000){sessionStorage.lost=Date.now();location.reload()}});
/* load all pictures of one time, first the one you look at, then every 9 degrees, then the rest */
function pull(n,each){return TW[n].p??=(async()=>{const c=near(F.s,mod(ang)),L=TOW.LIST,first=[near(L,c-1.4),near(L,c+1.4)],o=[...new Set([...first,...(mob?[...L].sort((p,q)=>gap(p,c)-gap(q,c)):[...L.filter(a=>a%36==0),...L.filter(a=>a%9==0),...L])])];let k=0,g=0;await Promise.all(Array.from({length:6},async()=>{while(k<o.length){const i=k++,a=o[i];TOW.add(n,a,await get(towerPic(n,a),i>1));if(n==Q.a||n==Q.b)TOW.want(n,mod(ang));each?.(++g)}}));
 /* then the sharp set, first around the angle you look at */
 sharpen(n)})().catch(e=>{TW[n].p=null;console.warn(e)})}
async function sharpen(n){if(TW[n].s)return;TW[n].s=true;try{while(TOW.sharp){await gate();if(!TOW.TX[n].full)break;if(TOW.waiting()>3){await wait(40);continue}const a=TOW.next(n,mod(ang));if(a==null)break;TOW.fetchSharp(n,a,`${dir(n)}m/${pad(a)}.webp`)}}finally{TW[n].s=false}}
/* show the wanted time as soon as both pictures for this angle are here */
function swap(a){if(D===Q)return;const p=TOW.pair(Q.a,a),q=TOW.pair(Q.b,a);if(!TOW.can(Q.a,a)||Q.k&&(!q||q[0]!=p[0]||q[1]!=p[1])){TOW.want(Q.a,a);TOW.want(Q.b,a);return}D=Q;shown='';$('#time').classList.remove('wait')}
const fit=(w,h)=>{const s=Math.max(w/16,h/9),W=16*s,H=9*s;return{W,x:(w-W)/2-(w<h?W*.083:0),y:(h-H)*.8,H}};   // how a 16:9 picture covers the screen
function fitScreen(){const d=Math.min(devicePixelRatio,2);T.width=innerWidth*d;T.height=innerHeight*d;shown='';light(lit)}
const ST=new Set;async function getStill(a){const n=D.a,id=n+a;if(TOW.hasStill(id)||ST.has(id))return;if(TOW.sharp){TOW.fetchStill(id,stillPic(n,a));return}ST.add(id);try{const i=await createImageBitmap(await get(stillPic(n,a)));TOW.still(id,i);shown=''}finally{ST.delete(id)}}

function lens(p){const g=fit(innerWidth,innerHeight),s=g.W/4096;return{A:p.f*s,bx:g.x+2048*s,by:g.y+(p.hy-245)*s}}      // focal length and middle point in screen pixels
const see=(p,l,X,Y,Z)=>{const dx=X-p.x,dy=Y-p.y,c=Math.cos(p.t),s=Math.sin(p.t),lat=dx*c+dy*s,fw=dy*c-dx*s;return[l.bx+l.A*lat/fw,l.by-l.A*(Z-p.z)/fw]};
const STEP=3.76,base=n=>60.59+STEP*(n-14);
/* outline of the walls of one floor that face the camera */
function band(n){const p=pose(mod(ang)),l=lens(p),X=16.4,Y=9.9,K=[[-X,-Y],[X,-Y],[X,Y],[-X,Y]],face=[p.y<-Y,p.x>X,p.y>Y,p.x<-X],i0=[0,1,2,3].find(i=>face[i]&&!face[(i+3)%4]),c=[K[i0]];for(let i=i0;face[i%4]&&c.length<4;i++)c.push(K[(i+1)%4]);const row=z=>c.map(([a,b])=>see(p,l,a,b,z));return[...row(base(n)-.1),...row(base(n)+STEP-.1).reverse()]}
const inside=(P,a,b)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++)if((P[i][1]>b)!=(P[j][1]>b)&&a<(P[j][0]-P[i][0])*(b-P[i][1])/(P[j][1]-P[i][1])+P[i][0])c=!c;return c};
let lit=0;function light(n){lit=n;const e=$('#lit');if(!n||B.dataset.at!='tower'){e.classList.remove('on');return}e.setAttribute('points',band(n).map(p=>p.map(v=>v.toFixed(1)).join()).join(' '));e.classList.add('on')}
const under=(a,b)=>{for(let n=S.project.floors;n>0;n--)if(inside(band(n),a,b))return n;return 0};

T.onpointerdown=e=>{aim=null;down={x:e.clientX,x0:e.clientX,y0:e.clientY,t:performance.now()};vel=0;T.setPointerCapture(e.pointerId)};
T.onpointermove=e=>{if(!down){if(e.pointerType=='mouse')hover(e);return}if(Math.abs(e.clientX-down.x0)>5&&!down.go){down.go=true;light(0);$('#tag').hidden=true}if(!down.go)return;const d=(e.clientX-down.x)*-.22*Math.min(1.8,1300/innerWidth),n=performance.now();down.x=e.clientX;if(!TOW.can(D.a,mod(ang+d))){vel=0;return}ang+=d;vel=Math.max(-4,Math.min(4,vel*.5+d/Math.max(1,(n-down.t)/16.7)*.5));down.t=n;still=0};
T.onpointerup=e=>{if(!down)return;if(!down.go){const n=under(e.clientX,e.clientY);if(n)pick(n)}else if(performance.now()-down.t>90)vel=0;down=null};T.onpointercancel=()=>down=null;T.onpointerleave=()=>{light(0);$('#tag').hidden=true;T.style.cursor=''};
T.onkeydown=e=>{const s={ArrowLeft:-1,ArrowRight:1}[e.key];if(s){vel=s*2.2;aim=null;still=0;e.preventDefault()}};
function hover(e){const n=under(e.clientX,e.clientY),t=$('#tag');T.style.cursor=n?'pointer':'';if(n!=lit)light(n);t.hidden=!n;if(!n)return;const L=onFloor(n),free=L.filter(f=>f.status=='available');t.innerHTML=`<b>Floor ${n}</b>${free.length?`${free.length} available, from ${euro(Math.min(...free.map(f=>f.price)))}`:cap(status(L))}`;const w=t.offsetWidth;t.style.transform=`translate(${Math.min(innerWidth-w-12,e.clientX+18)}px,${Math.max(8,e.clientY-62)}px)`}
function loop(t){requestAnimationFrame(loop);const dt=Math.min(250,t-last)/16.7;last=t;if(B.dataset.at!='tower'&&B.dataset.at!='plan'&&!zoom)return;
 if(!down&&!zoom){/* slowing down: it stops exactly at an angle that has a 4K picture, and that picture is loaded on the way */
  if(aim===null){const e=ang+vel/.0726,g=near(F.s,mod(e));aim=e+mod(g-mod(e)+180)-180;vel=0;if(!D.k)getStill(g).catch(()=>{})}
  const d=aim-ang;if(Math.abs(d)>.05){ang+=Math.sign(d)*Math.min(Math.abs(d),Math.max(Math.abs(d)*(1-Math.pow(.93,dt)),.05*dt));still=0}else{ang=aim;still+=dt*16.7}}
 const a=mod(ang),moves=down?.go||aim!==null&&aim!=ang;TOW.upload(moves||t-slid<700?1:4);swap(a);$('#angle').textContent=Math.round(a)%360+'°';
 const g=near(F.s,a),rest=still>0&&!D.k&&D===Q;if(rest&&!zoom)getStill(g);const id=D.a+g,hi=still>0&&!D.k&&TOW.hasStill(id);fade=hi?Math.min(1,fade+.14*dt):0;
 const p=TOW.pair(D.a,a),key=a.toFixed(3)+D.a+D.b+D.k.toFixed(3)+(hi?id:'')+fade.toFixed(2)+(p?p[0]+'/'+p[1]:'');if(key==shown&&!zoom)return;const d=T.width/T.clientWidth||1;
 if(TOW.draw(a,D.a,D.b,D.k,hi?id:null,fade,fit(T.width,T.height),zoom&&{k:zoom.k,x:zoom.x*d,y:zoom.y*d}))shown=key;if(lit)light(lit)}
addEventListener('resize',()=>{fitScreen();V?.size();if(PIC)pins()});fitScreen();requestAnimationFrame(loop);
TOW.full('blue');const frames=pull('blue',n=>{if(n==(mob?26:44))load3d()});pull.d=TOW.depth(get(mob?'phone/depth.bin':'tower/depth.bin')).then(()=>shown='').catch(e=>console.warn(e));

/* ---- live 3D ---- */
let V=null,ready=null;function load3d(){return ready??=!G3?new Promise(()=>{}):new Promise((ok,no)=>{window.APT_OPT={hold:true,lite:LITE,home:[floorKey(FLOOR)??'C1',FLOOR],onready(){V=window.APT;V.card=/home|room/.test(B.dataset.at)?1:0;V.tick=pins;V.onroom=name;V.off=true;if(tv!=2)V.time(tv);ok(V)}};NET.module=true;NET.last=performance.now();const go=k=>import('./home/viewer.js'+(k?'?'+k:'')).then(()=>{NET.module=false}).catch(e=>k>2?no(e):setTimeout(()=>go(k+1),400*3**k));go(0)})}
const C=$('#c'),DIM=.38;let moving=false;   // DIM: how much the other homes step back in the floor view
/* one flight. u 0..1: first the picture and the 3D zoom together on floor 14 and the floors above fade, then the camera moves in and rises */
function endView(a){const tall=innerWidth<innerHeight;if(tall)a=mod(a)<180?90:270;/* narrow screens see the floor along its long side */const t=V.P(16,9.5,0),r=a*Math.PI/180,w=tall?2.1:1.12+.2*Math.abs(Math.sin(2*r));return{e:V.P(16,9.5,0).add({x:Math.sin(r)*24*w,y:36*w,z:Math.cos(r)*24*w}),t}}
/* ---- phones: a ready picture of the floor is there at once, the 3D loads behind it and takes its place ---- */
const SHOT=$('#shot'),opening=()=>PIC?PIC.home?`Opening ${PIC.home}`:'Loading the 3D view':`Opening floor ${FLOOR}`,want3d=(k,n)=>{load3d();if(!V){if(window.APT?.want)APT.want(k,n);else APT_OPT.home=[k,n]}};
const usePic=()=>LITE&&G3&&REG.shots&&innerWidth<.8*innerHeight&&!(V&&V.floor==FLOOR&&V.home==floorKey(FLOOR));
async function loadShot(n,side){const u=URL.createObjectURL(await get(`phone/floors/${TIMES[Math.round(tv)]}/${n}-${side}.webp`,false));SHOT.src=u;await SHOT.decode().catch(()=>{});URL.revokeObjectURL(u)}
async function flyPic(direct){moving=true;const n=FLOOR,a=near(F.s,mod(ang)),side=mod(a)<180?90:270,p=pose(a),mid=see(p,lens(p),0,0,base(n)+1.6),goal=[innerWidth/2,innerHeight*.46];ang=a;vel=0;aim=null;light(0);$('#tag').hidden=true;B.dataset.at='flight';SHOT.style.transform='';
 const pic=busy(opening(),loadShot(n,side));want3d(floorKey(n),n);
 if(!direct&&!calmMotion)await new Promise(done=>{const t0=performance.now(),f=t=>{const u=Math.min(1,Math.max(0,(t-t0)/800)),z=u*u*(3-2*u),k=1.8**z;zoom={k,x:mid[0]+(goal[0]-mid[0])*z-k*mid[0],y:mid[1]+(goal[1]-mid[1])*z-k*mid[1]};u<1?requestAnimationFrame(f):done()};requestAnimationFrame(f)});
 await pic;SHOT.classList.add('on');await wait(calmMotion?1:380);zoom=null;PIC={side,home:null};moving=false;at('floor');setPins();finish3d()}
/* another floor while the picture is still there */
async function swapPic(n){FLOOR=n;const q=PIC;q.home=null;want3d(floorKey(n),n);$('#pins').textContent='';P=[];SHOT.style.transform='';await busy(opening(),loadShot(n,q.side));if(PIC==q&&FLOOR==n){at('floor');setPins()}}
/* a home was chosen on the picture: its 3D is loaded first, and the picture moves towards it */
async function picHome(id){const f=flat(id),q=PIC;if(f.floor!=FLOOR){await swapPic(f.floor);if(PIC!=q)return}HOME=id;card();q.home=id;at('floor');want3d(keyOf(id),FLOOR);const [x,y]=shotSee(PP(...spot(f),0));$('#pins').textContent='';P=[];SHOT.style.transformOrigin=`${x}px ${y}px`;SHOT.style.transform=`translate(${(innerWidth/2-x)*.7}px,${(innerHeight*.45-y)*.7}px) scale(1.7)`;finish3d()}
let fin=null;function finish3d(){return fin??=busy(opening,(async()=>{const ok=()=>PIC;let gone;const shut=new Promise(r=>gone=r),t=setInterval(()=>{if(!ok())gone()},150);/* back to the tower: nothing waits any more */try{await Promise.race([load3d(),shut]);
  while(ok()){const k=PIC.home?keyOf(PIC.home):floorKey(FLOOR),n=FLOOR;if(V.home!=k||V.floor!=n){await Promise.race([V.open(k,n),shut]);continue}if(V.now.v!=tv){await V.time(tv);continue}if(moving){await wait(50);continue}break}
  if(!PIC)return;moving=true;const E=endView(PIC.side),h=PIC.home;V.wide=true;V.size();V.U.calm.value=DIM;V.cam.position.copy(E.e);V.ctl.target.copy(E.t);V.ctl.enabled=true;V.ctl.update();V.off=false;V.draw();C.style.opacity=1;await wait(120);PIC=null;SHOT.classList.remove('on');moving=false;if(h)toHome();else{at('floor');setPins()}}finally{clearInterval(t);fin=null}})(),V?0:expects(floorKey(FLOOR)))}
function closePic(){PIC=null;SHOT.classList.remove('on');P=[];$('#pins').textContent='';zoom=null;shown='';at('tower')}
/* the same camera as endView, for the markers on the picture */
function shotSee(p){const s=PIC.side==90?1:-1,A=innerHeight/2/(18/38*9/16),L=Math.hypot(50.4,75.6),c=50.4/L,d=75.6/L,x=(p.x-10.45)*s,z=(p.z-4.142)*s,f=L-x*c-p.y*d;return[innerWidth/2-A*z/f,innerHeight/2-A*(p.y*c-x*d)/f]}
async function fly(out){if(moving)return;if(PIC)return out?closePic():0;if(!out&&usePic())return flyPic();moving=true;if(!out)await evening(floorKey(FLOOR),FLOOR);await busy(opening(),load3d(),V?0:expects(floorKey(FLOOR)));if(!out&&(V.floor!=FLOOR||V.home!=floorKey(FLOOR)))await busy(opening(),V.open(floorKey(FLOOR),FLOOR));if(glide)await wait(420);if(V.now.v!=tv||out&&D!==Q){$('#time').classList.add('wait');if(out)await ensure();await V.time(tv);$('#time').classList.remove('wait')}
 const a=near(F.s,mod(ang)),{THREE}=V,cam=V.cam,p=pose(a),l=lens(p),w=innerWidth,h=innerHeight,end=endView(a),z0=base(FLOOR),mid=see(p,l,0,0,z0+1.6),K=mob?1.7:2.1,ZM=.36;
 ang=a;vel=0;aim=null;light(0);$('#tag').hidden=true;V.wide=true;V.size();V.U.calm.value=0;
 const p0=new THREE.Vector3(p.x+10.45,p.z-z0,4.142-p.y),q0=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),p.t),q1=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(end.e,end.t,new THREE.Vector3(0,1,0))),A1=h/2/Math.tan(cam.fov*Math.PI/360),axis=new THREE.Vector3(10.45,0,4.142),target=axis.clone().setY(1.6),v=new THREE.Vector3;
 const c0=p0.clone().sub(axis),c1=end.e.clone().sub(axis),r0=Math.hypot(c0.x,c0.z),r1=Math.hypot(c1.x,c1.z),t0=Math.atan2(c0.x,c0.z),dt=mod((Math.atan2(c1.x,c1.z)-t0)*180/Math.PI+180)*Math.PI/180-Math.PI;
 const lensTo=(A,bx,by)=>{const n=cam.near,f=cam.far,m=cam.projectionMatrix;m.set(2*A/w,0,1-2*bx/w,0, 0,2*A/h,2*by/h-1,0, 0,0,-(f+n)/(f-n),-2*f*n/(f-n), 0,0,-1,0);cam.projectionMatrixInverse.copy(m).invert()};
 const where=(A,q,c)=>{v.copy(target).sub(c).applyQuaternion(q.clone().invert());return[A*v.x/-v.z,-A*v.y/-v.z]},goal=[w/2,h*.46],last=where(A1,q1,end.e),q=new THREE.Quaternion;
 const frame=u=>{const z=Math.min(1,u/ZM),m=Math.max(0,(u-ZM)/(1-ZM)),kz=Math.pow(K,z*z*(1.6-.6*z)),g=z*z*(3-2*z),me=1-(1-m)**3;
  const sx=mid[0]+(goal[0]-mid[0])*g,sy=mid[1]+(goal[1]-mid[1])*g;zoom={k:kz,x:sx-kz*mid[0],y:sy-kz*mid[1]};C.style.opacity=Math.max(0,Math.min(1,(z-.35)/.6));
  V.U.calm.value=DIM*m;if(m==0){cam.position.copy(p0);cam.quaternion.copy(q0);lensTo(l.A*kz,zoom.x+kz*l.bx,zoom.y+kz*l.by);return}
  const th=t0+dt*me,r=r0+(r1-r0)*me;cam.position.set(axis.x+Math.sin(th)*r,c0.y+(c1.y-c0.y)*(1-(1-m)**2.4),axis.z+Math.cos(th)*r);q.copy(q0).slerp(q1,me);cam.quaternion.copy(q);const A=Math.exp(Math.log(l.A*K)*(1-me)+Math.log(A1)*me),o=where(A,q,cam.position);
  lensTo(A,goal[0]*(1-me)+(w/2+last[0])*me-o[0],goal[1]*(1-me)+(h/2+last[1])*me-o[1])};
 V.off=false;V.ctl.enabled=false;B.dataset.at='flight';const ms=calmMotion?1:2500;let T0=0;
 if(out)frame(1);await new Promise(done=>{V.drive=now=>{T0||=now;const s=Math.min(1,(now-T0)/ms);frame(out?1-s:s);if(s==1){V.drive=null;done()}}});
 if(out){C.style.opacity=0;V.off=true;zoom=null;shown='';at('tower')}else{zoom=null;C.style.opacity=1;V.ctl.target.copy(end.t);cam.position.copy(end.e);cam.updateProjectionMatrix();V.ctl.enabled=true;V.ctl.update();V.draw();at('floor');setPins()}
 V.cam.updateProjectionMatrix();moving=false}
/* the flat plan of a floor or a home, in the same design. Floors and homes that are not in 3D yet open here */
let from3d=null;const SHEET=makePlan({S,flats:FLATS,ready:homeReady,onHome:id=>openPlan(FLOOR,id),onInside:id=>openHome(id)});
function openPlan(n,id=null){if(moving)return;showList(false);if(B.dataset.at!='plan')from3d=B.dataset.at;FLOOR=n;zoom=null;vel=0;id?SHEET.showHome(id):SHEET.showFloor(n);at('plan')}
function closePlan(){const s=from3d;from3d=null;if((s=='home'||s=='floor')&&(V||PIC)){at(s);setPins()}else{shown='';at('tower')}}
/* change home or floor while the 3D view is open: the old picture stays and fades into the new one */
async function change(key,n){if(V.home==key&&V.floor==n)return;await evening(key,n);const h=$('#hold'),g=V.canvas;V.R.render(V.scene,V.cam);h.width=g.width;h.height=g.height;h.getContext('2d').drawImage(g,0,0);h.classList.add('on');try{await busy(B.dataset.at=='home'?`Opening ${HOME}`:`Opening floor ${n}`,V.open(key,n));V.R.render(V.scene,V.cam)}finally{h.classList.remove('on');slider()}}
async function openHome(id){if(moving)return;const f=flat(id);if(!homeReady(id))return openPlan(f.floor,id);if(B.dataset.at=='plan')closePlan();if(PIC)return picHome(id);if(B.dataset.at=='room')await leave();const other=f.floor!=V?.floor;HOME=id;FLOOR=f.floor;card();if(B.dataset.at=='tower'){if(V)V.ahead(keyOf(id)).catch(()=>{});await fly();if(PIC)return picHome(id)}else if(other){moving=true;$('#pins').textContent='';P=[];await change(keyOf(id),FLOOR);moving=false}await toHome()}
async function pick(n){showList(false);if(moving)return;if(!floorReady(n))return B.dataset.at=='room'?leave().then(()=>openPlan(n)):openPlan(n);if(B.dataset.at=='plan')closePlan();if(PIC)return swapPic(n);if(B.dataset.at=='tower'){FLOOR=n;return fly()}if(B.dataset.at=='room')await leave();const other=n!=V.floor;FLOOR=n;if(other){moving=true;$('#pins').textContent='';P=[];await change(V.home[0]==layout(n).id[0]?V.home:floorKey(n),n);moving=false}toFloor()}
function toFloor(){V.wide=true;V.size();const v=V.cam.position.clone().sub(V.ctl.target),a=Math.atan2(v.x,v.z)*180/Math.PI,s=near(F.s,mod(a)),E=endView(s);if(innerWidth>=innerHeight){ang=s;aim=null}V.to(E.e,E.t,1500,DIM);at('floor');setPins()}
async function toHome(){const k=keyOf(HOME);V.wide=false;at('home');$('#pins').textContent='';P=[];if(V.home!=k){moving=true;V.ahead(k).catch(()=>{});const [e,t]=READY[k].view;V.to(V.tall(V.P(...e),V.P(...t),READY[k].wide),V.P(...t),1700);await wait(1720);await change(k,FLOOR);moving=false}V.go(0,V.home==k&&V.flying?1:1200);setTimeout(()=>V.size(),1250);setPins()}

/* ---- the slider from sun to moon ---- */
/* while you look at the tower: one picture of every other time for this angle, the nearest time first */
let warming=false;async function warm(){if(warming||$('#time').hidden)return;warming=true;try{const a=mod(ang),ok=()=>B.dataset.at=='tower'&&still>400&&mod(ang)==a&&!glide,i=TIMES.indexOf(D.a);for(const n of TIMES.filter(n=>n!=D.a).sort((p,q)=>Math.abs(TIMES.indexOf(p)-i)-Math.abs(TIMES.indexOf(q)-i))){if(!ok())return;if(TOW.has(n,a))continue;const b=await get(mob?towerPic(n,a):`${dir(n)}m/${pad(a)}.webp`);if(!ok())return;for(const k of [...(TOW.TX[n]?.T.keys()??[])])if(k!=a){TOW.drop(n,a);break}await TOW.warm(n,a,b);await wait(60)}}catch{}finally{warming=false}}
setInterval(()=>{if(PIC||WAITS.length)return;if(LITE&&/floor|home/.test(B.dataset.at)&&V&&!moving&&(important()||B.dataset.at=='home'&&V.soon()))return;if(/floor|home|room/.test(B.dataset.at)&&V&&!moving&&!glide&&performance.now()-slid>900&&allTimes(V.home,V.floor))V.warm?.();if(B.dataset.at=='tower'&&still>400&&!D.k&&D===Q&&TOW.TX[D.a]?.T.size>=(mob?60:120)&&TOW.LIST.includes(mod(ang)))warm()},400);
const R=$('#hour');async function ensure(){pull(Q.a);pull(Q.b);const a=near(F.s,mod(ang));for(let i=0;i<400&&D!==Q;i++){TOW.upload(4);swap(a);await wait(25)}}
const clock=v=>{const i=Math.min(2,Math.floor(v)),h=HOURS[i]+(HOURS[i+1]-HOURS[i])*(v-i),m=Math.round(h*12)*5;return`${Math.floor(m/60)}:${String(m%60).padStart(2,'0')}`};
function setTime(v){tv=Math.max(0,Math.min(3,v));const e=$('#time'),n=Math.round(tv);R.value=tv;e.style.setProperty('--v',tv/3);$('#clock').textContent=clock(tv);R.setAttribute('aria-valuetext',`${clock(tv)}, ${WORDS[n]}`);B.dataset.time=TIMES[n];const q=mixOf(tv);if(q.a!=Q.a||q.b!=Q.b||q.k!=Q.k)Q=q;const tower=B.dataset.at=='tower';if(tower){for(const n of[Q.a,Q.b])if(!TOW.can(n,mod(ang)))pull(n);if(Q.a!=D.a||Q.b!=D.b)e.classList.add('wait');swap(mod(ang))}else if(V&&B.dataset.at!='flight'){if(V.now.a!=Q.a||V.now.b!=Q.b)e.classList.add('wait');V.time(tv).then(()=>{if(V.now.v==tv)e.classList.remove('wait')})}
 slid=performance.now();clearTimeout(rest);rest=setTimeout(()=>{if(B.dataset.at=='tower'){clearTimeout(later);later=setTimeout(()=>{if(B.dataset.at=='tower'&&!glide&&!down)V?.time(tv)},2600);if(D===Q&&!Q.k){for(const n of TIMES)if(n!=Q.a)TOW.drop(n,mod(ang));TOW.full(Q.a);pull(Q.a);sharpen(Q.a)}}},900)}
/* on release the handle glides to the nearest of the four times */
function glideTo(n){cancelAnimationFrame(glide);const a=tv,t0=performance.now(),ms=calmMotion?1:Math.max(260,520*Math.abs(n-a));const f=t=>{const k=Math.min(1,Math.max(0,(t-t0)/ms));setTime(a+(n-a)*(k<.5?2*k*k:1-(-2*k+2)**2/2));glide=k<1?requestAnimationFrame(f):0};glide=requestAnimationFrame(f)}
R.oninput=()=>{cancelAnimationFrame(glide);glide=0;setTime(+R.value)};R.onchange=()=>glideTo(Math.round(tv));R.onkeydown=e=>{const d={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1,PageUp:1,PageDown:-1}[e.key],to=e.key=='Home'?0:e.key=='End'?3:d?Math.round(tv)+d:null;if(to===null)return;e.preventDefault();e.stopPropagation();glideTo(Math.max(0,Math.min(3,to)))};
$('#sun').onclick=()=>glideTo(Math.max(0,Math.ceil(tv-.01)-1));$('#moon').onclick=()=>glideTo(Math.min(3,Math.floor(tv+.01)+1));

/* ---- markers ---- */
const UNIT={C:[[5.55,5.36],[16,3],[26.4,5.7],[26.4,15.2],[16,16],[5.55,14.9]],P:[[5.9,7.9],[22.4,5.2],[16,15.2]]},spot=f=>{const c=layout(f.floor).id[0];return UNIT[c]?.[f.unit-1]??(READY[keyOf(f.id)]?.mid??[16,9.5])};let P=[];
const PP=(x,y,h=0)=>V?V.P(x,y,h):{x:x-5.55,y:h,z:y-5.358};
function setPins(){const box=$('#pins');box.textContent='';P=[];const s=B.dataset.at;if(s=='floor')for(const f of onFloor(FLOOR)){const e=document.createElement('button'),[a,b]=spot(f),mine=f.id==HOME;e.className='pin unit'+(mine?' main':'');e.innerHTML=`<span><b>${f.id}</b>${cap(f.typeLabel)}, ${f.net} m²<br>${f.status=='available'?euro(f.price):cap(f.status)}</span>`;e.onclick=()=>openHome(f.id);box.append(e);P.push([e,PP(a,b,1.4)]);const q=e.firstChild;q.w=q.offsetWidth;q.h=q.offsetHeight}
 if(s=='home')for(const [i,n,a,b] of V.meta.pins){const e=document.createElement('button');e.className='pin';e.setAttribute('aria-label',n);e.innerHTML=`<span>${String(i).padStart(2,'0')}</span><figure class="glass"><img src="homes/${V.home}/room${i}.webp" alt=""><figcaption>${n}</figcaption></figure>`;e.onclick=()=>enter(i);box.append(e);P.push([e,V.P(a,b,.7)])}pins()}
const pv={v:null};/* labels never lie on top of each other: two that touch move apart, inside the screen */
function apart(U){for(let r=0;r<14;r++){let hit=false;for(let i=0;i<U.length;i++)for(let j=i+1;j<U.length;j++){const p=U[i],q=U[j],ox=(p.w+q.w)/2+8-Math.abs(p.a-q.a),oy=(p.h+q.h)/2+8-Math.abs(p.b-q.b);if(ox<=.5||oy<=.5)continue;hit=true;const side=p.w+q.w+32<=innerWidth&&ox<oy*1.6,k=side?'a':'b',d=(side?ox:oy)/2*(p[k]<=q[k]?1:-1);p[k]-=d;q[k]+=d}
  for(const p of U)p.a=Math.max(p.w/2+10,Math.min(innerWidth-p.w/2-10,p.a));if(!hit)break}}
function pins(){if(!V&&!PIC)return;if(B.dataset.at=='room'){const d=mod(-V.yaw*180/Math.PI);$('#compass span').textContent=Math.round(d)%360+'°';$('#compass svg').style.transform=`rotate(${-d}deg)`;return}const v=PIC?null:pv.v??=new V.THREE.Vector3,L=[];for(const [e,p] of P){let a,b,off=false;if(PIC)[a,b]=shotSee(p);else{v.copy(p).project(V.cam);a=(v.x+1)/2*innerWidth;b=(1-v.y)/2*innerHeight;off=v.z>1}off||=a<-60||b<-40||a>innerWidth+60||b>innerHeight+40;L.push({e,a,b,off,w:e.firstChild.w,h:e.firstChild.h})}if(B.dataset.at=='floor')apart(L.filter(q=>!q.off&&q.w));for(const {e,a,b,off} of L){e.style.visibility=off?'hidden':'';e.style.transform=`translate(${a.toFixed(1)}px,${b.toFixed(1)}px)`;e.classList.toggle('down',b<230)}}

/* ---- rooms ---- */
const name=i=>{const r=V.meta.pins[i-1];if(r)$('#roomName').textContent=r[1]};
async function enter(i){if(moving)return;moving=true;V.R.render(V.scene,V.cam);$('#blur').src=V.canvas.toDataURL('image/jpeg',.7);await $('#blur').decode().catch(()=>{});P=[];$('#pins').textContent='';C.style.opacity=0;$('#roomHint').textContent=matchMedia('(pointer:coarse)').matches?'Drag to look. Tap the floor to walk.':'Drag to look. Click the floor to walk.';name(i);at('room');await busy('Opening the room',V.walk(true,i));V.size();C.style.opacity=1;pins();if(keys)$('#close').focus({preventScroll:true});moving=false}
async function leave(){if(moving)return;moving=true;C.style.opacity=0;await wait(200);B.classList.remove('full');await V.walk(false);at('home');V.size();V.go(0,1);await wait(60);C.style.opacity=1;setPins();moving=false}
const turn=d=>{const i=(V.room-1+d+V.meta.pins.length)%V.meta.pins.length+1;V.choose(i)};
$('#prev').onclick=()=>turn(-1);$('#next').onclick=()=>turn(1);$('#close').onclick=leave;$('#full').onclick=()=>{B.classList.toggle('full');V.size()};$('#enter').onclick=()=>enter(1);
$('#back').onclick=()=>{const s=B.dataset.at;if(s!='plan')return s=='home'?toFloor():fly(true);if(SHEET.home&&from3d!='home')openPlan(FLOOR);else closePlan()};$('#home').onclick=async()=>{const s=B.dataset.at;if(moving||s=='tower')return;if(s=='plan'){from3d=from3d=='tower'?null:from3d;closePlan();if(B.dataset.at=='tower')return}if(s=='room')await leave();if(B.dataset.at=='home'){toFloor();await wait(1550)}fly(true)};
addEventListener('keydown',e=>{if(e.key!='Escape')return;if(!list.hidden)showList(false);else if(B.dataset.at=='room')B.classList.contains('full')?$('#full').click():leave();else if(B.dataset.at=='plan')$('#back').click();else if(B.dataset.at=='home')toFloor();else if(B.dataset.at=='floor')fly(true)});

/* links such as #apartment/A-14-01 and #floor/14 open directly */
new ResizeObserver(placeTime).observe($('#intro'));document.fonts?.ready.then(placeTime);const hash=location.hash;at('tower');STEPS=st0||[0];urlNew=null;placeTime();setTime(tv);/* the slider shows only when the pictures of all four times are there */if(!B.classList.contains('test')&&!(await fetch('tower/times.json').catch(()=>({}))).ok)$('#time').hidden=true;{const m=hash.match(/^#floor\/(\d+)/),h=hash.match(/^#apartment\/([\w-]+)(\/plan)?/),f=h&&flat(h[1]),n=f?f.floor:m?+m[1]:0;if(f)HOME=f.id,card();
 if(n>0&&n<=S.project.floors){FLOOR=n;if(h?.[2]||!floorReady(n)||f&&!homeReady(f.id))openPlan(n,f?.id);else if(ang=180,usePic()){await flyPic(true);if(f)picHome(f.id)}else{await evening(floorKey(n),n);await busy(opening(),load3d(),expects(floorKey(n)));if(V.floor!=n||V.home!=floorKey(n))await V.open(floorKey(n),n);await V.time(tv);V.off=false;V.wide=true;V.size();const E=endView(180);ang=180;V.U.calm.value=DIM;V.cam.position.copy(E.e);V.ctl.target.copy(E.t);V.ctl.update();C.style.opacity=1;V.draw();at('floor');if(f)toHome();else setPins()}}}
try{delete sessionStorage.boot}catch{}
window.TOUR={get PIC(){return PIC},get V(){return V},endView,DIM,SHEET,setTime,glideTo,TW,TOW,get time(){return{tv,Q,D}},get ang(){return ang},set ang(v){ang=v;aim=null;vel=0;still=0},pick,openPlan,openHome,fly,toHome,toFloor,enter,leave,under,frames,load3d,band,light,get moving(){return moving}};
