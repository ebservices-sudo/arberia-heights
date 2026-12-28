/*! © 2026 EB Services. All rights reserved. No copying or reuse without written permission. See LICENSE. */
/* The website: menu, filters of the list, the details of an apartment, large pictures, form, map. The page itself is finished without this file */
import {row,choose,eur,cap} from './list.js';
const S=window.SITE,$=(q,r=document)=>r.querySelector(q),$$=(q,r=document)=>[...r.querySelectorAll(q)],root=document.documentElement,B=document.body,esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const once=f=>{let p;return()=>p??=f().catch(e=>{p=null;throw e})},script=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.append(s)});
const flats=once(async()=>(await(await fetch('apartments.json')).json()).apartments),plans=once(async()=>{if(!window.Plans)await script('js/plans.js');return window.Plans}),near=(e,f,m='600px')=>new IntersectionObserver((L,o)=>{if(L.some(x=>x.isIntersecting)){o.disconnect();f()}},{rootMargin:m}).observe(e);

/* the header is clear over the first picture and white below it */
new IntersectionObserver(([e])=>B.classList.toggle('down',!e.isIntersecting),{rootMargin:'-80px 0px 0px 0px'}).observe($('#top'));
const menu=$('#menu'),mm=$('#mmenu'),open=on=>{mm.hidden=!on;menu.setAttribute('aria-expanded',on);menu.setAttribute('aria-label',on?'Close menu':'Open menu');B.classList.toggle('menu',on);root.classList.toggle('lock',on);$('path',menu).setAttribute('d',on?'M4 4l12 12M16 4L4 16':'M3 6.5h14M3 13.5h14')};
menu.onclick=()=>open(mm.hidden);mm.onclick=e=>{if(e.target.closest('a'))open(false)};addEventListener('keydown',e=>{if(e.key=='Escape'&&!mm.hidden){open(false);menu.focus()}});matchMedia('(min-width:1101px)').addEventListener('change',()=>open(false));
/* a hand on a 3D button: only the connection is opened, nothing is loaded from there */
let ready=false;for(const ev of['pointerover','pointerdown','focusin'])addEventListener(ev,e=>{if(ready||!e.target.closest?.(`a[href^="${S.links.tour}"]`))return;ready=true;for(const x of[0,1]){const l=document.createElement('link');l.rel='preconnect';l.href=S.links.tour;if(x)l.crossOrigin='';document.head.append(l)}},{passive:true});
/* as soon as somebody scrolls, the pictures of the next screens are fetched ahead, so nobody meets an empty box on a slow line */
addEventListener('scroll',()=>{const io=new IntersectionObserver(L=>{for(const x of L)if(x.isIntersecting){x.target.loading='eager';io.unobserve(x.target)}},{rootMargin:'0px 0px 320% 0px'});$$('main img[loading=lazy]').forEach(i=>io.observe(i))},{once:true,passive:true});
/* pictures settle softly as they come into view. Texts never move */
{const io=new IntersectionObserver(L=>{for(const x of L)if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}},{threshold:.12});$$('.rv').forEach(e=>io.observe(e))}

/* ---- the list ---- */
const st={type:'',free:true,sort:'floor',n:0},first=()=>innerWidth<=760?6:12,UL=$('#rows'),MORE=$('#more');st.n=first();
async function draw(){const F=await flats(),L=choose(F,st);UL.className='';UL.innerHTML=L.slice(0,st.n).map(row).join('')||'<li class="none">No apartment of this type is free at the moment.</li>';const r=L.length-st.n;MORE.hidden=r<=0;MORE.textContent=`Show ${r} more`;$$('.kinds button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t==st.type));peek(L[0])}
const kind=t=>{st.type=t;st.n=first();draw()};
$('.kinds').onclick=e=>{const b=e.target.closest('button');if(b)kind(b.dataset.t)};$('#free').onchange=e=>{st.free=e.target.checked;st.n=first();draw()};$('#sort').onchange=e=>{st.sort=e.target.value;draw()};MORE.onclick=()=>{const k=st.n;st.n=999;draw().then(()=>UL.children[k]?.firstChild.focus({preventScroll:true}))};
$('.types').onclick=e=>{const a=e.target.closest('a');if(a)kind(a.dataset.t)};
/* the browser may bring back the filters somebody had set */
addEventListener('pageshow',()=>{const f=$('#free').checked,s=$('#sort').value;if(f!=st.free||s!=st.sort){st.free=f;st.sort=s;draw()}});
/* computer: the plan of the row under the mouse stands beside the list */
const wide=matchMedia('(min-width:1101px)'),planOf=async(f,title)=>{const P=await plans();return P.renderUnit(P.layoutForFloor(f.floor),f.unit,{title})};let shown='';
async function peek(f){if(!f||!wide.matches||shown==f.id)return;shown=f.id;const s=await planOf(f,'').catch(()=>'');if(shown!=f.id||!s)return;$('#peek').innerHTML=`${s}<p><b>${f.id}</b><span>${cap(f.typeLabel)}, ${f.net} m², facing ${f.orientation.toLowerCase()}</span></p>`}
for(const ev of['pointerover','focusin'])UL.addEventListener(ev,async e=>{const a=e.target.closest('a');if(a)peek((await flats()).find(f=>f.id==a.dataset.id))},{passive:true});
near($('#list'),async()=>{const F=await flats();plans();peek(choose(F,st)[0])});

/* ---- one apartment: #home/A-14-01. A real address, so it can be sent, and the back button closes it ---- */
const HO=$('#home'),idOf=h=>h.match(/^#home\/([\w-]+)/)?.[1];let cameFrom=false,last=null,now=null;
const W={lobby:1,balcony:1},gpic=(n,alt)=>`<button data-g="${n}" aria-label="Open picture: ${esc(alt)}"><picture><source type="image/avif" srcset="img/${n}-640.avif 640w, img/${n}-1024.avif 1024w, img/${n}-1600.avif 1600w" sizes="(max-width:760px) 78vw, 32vw"><img src="img/${n}-1024.webp" width="1600" height="1067" alt="${esc(alt)}" loading="lazy" decoding="async"></picture></button>`;
const NAME={living:'Living room',living2:'Living room',living3:'Living room and kitchen',kitchen:'Kitchen',bedroom:'Main bedroom',bedroom2:'Bedroom',bathroom:'Bathroom',bathroom2:'Bathroom',penthouse:'Living room and kitchen',penthouse2:'Kitchen',balcony:'Living room with doors to the terrace'};
async function show(id){const F=await flats(),f=F.find(q=>q.id==id);if(!f||idOf(location.hash)!=id)return;now=f;const sold=f.status=='sold',G=S.types[f.type].gallery.slice(0,3),svg=await planOf(f,`Floor plan of ${id}`).catch(()=>'');if(idOf(location.hash)!=id)return;
 HO.innerHTML=`<div class="ho"><header><p>${esc(S.project.name)}, floor ${f.floor}</p><button class="ho-x">Close <span aria-hidden="true">✕</span></button></header>
 <div class="ho-g"><div class="ho-p">${svg}</div><div class="ho-i"><h2 id="ho-h">${id}</h2><p class="ho-s"><i class="dot ${f.status}"></i>${cap(f.status)}</p>${sold?'':`<p class="ho-e">${eur(f.price)}</p>`}
 <dl>${[['Type',cap(f.typeLabel)],['Floor',f.floor],['Net area',f.net+' m²'],['Gross area',f.gross+' m²'],[f.type=='PH'?'Terrace':'Balcony',f.balcony+' m²'],['Bedrooms',f.bedrooms],['Bathrooms',f.bathrooms],['Direction',f.orientation],['View',f.view]].map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
 <div class="btns"><a class="pill dark big" href="${S.links.tour}/#apartment/${id}">See this apartment in 3D</a><a class="pill line big" data-book href="#contact">Book a viewing</a><button class="under" data-pdf>Download the plan as PDF</button><button class="under" data-link>Copy the link</button></div></div></div>
 <div class="ho-r">${G.map(n=>gpic(n,NAME[n])).join('')}</div><p class="ho-n">The pictures show an apartment of this type.</p></div>`;
 HO.scrollTop=0;if(!HO.open){last=document.activeElement;HO.showModal();root.classList.add('lock')}$('.ho-x').focus({preventScroll:true})}
const shut=()=>{if(!HO.open)return;HO.close();root.classList.remove('lock');now=null;const id=last?.dataset?.id;(id?$(`[data-id="${id}"]`):last)?.focus?.({preventScroll:true})};
const leave=()=>{if(cameFrom)history.back();else{history.replaceState(null,'',location.pathname+location.search);shut();$('#list').scrollIntoView()}};
function sync(e){const id=idOf(location.hash);if(id){if(e&&!idOf(new URL(e.oldURL).hash))cameFrom=true;show(id)}else{shut();cameFrom=false}if(/^#(apartment|floor)\//.test(location.hash))location.replace(S.links.tour+'/'+location.hash)}
addEventListener('hashchange',sync);HO.addEventListener('cancel',e=>{e.preventDefault();leave()});
HO.onclick=async e=>{const q=s=>e.target.closest(s);if(q('.ho-x'))return leave();if(q('[data-g]')){const L=$$('[data-g]',HO).map(b=>[b.dataset.g,NAME[b.dataset.g]]);return light(L,L.findIndex(x=>x[0]==q('[data-g]').dataset.g))}
 if(q('[data-book]')){e.preventDefault();fill(now);shut();location.hash='contact';return}
 const l=q('[data-link]');if(l){try{await navigator.clipboard.writeText(location.origin+location.pathname+'#home/'+now.id);l.textContent='Link copied'}catch{l.textContent=location.origin+location.pathname+'#home/'+now.id}return}
 const p=q('[data-pdf]');if(p){const f=now;p.textContent='Preparing the PDF';try{const {planPdf}=await import('./pdf.js');(await planPdf(f,await planOf(f,''),S,`img/${S.types[f.type].gallery[0]}-1024.webp`)).save();p.textContent='Download the plan as PDF'}catch(x){console.warn(x);p.textContent='Try the PDF again'}}};

/* ---- large pictures ---- */
const LB=$('#lb');let G=[],gi=0;const IN=S.interiors.map(g=>[({living:'in-living',kitchen:'in-kitchen',bedroom:'in-bedroom'})[g.img]??g.img,g.alt]),MAX={'in-living':[1280,1920,2560,3840],'in-kitchen':[1024,1600,2400],'in-bedroom':[1024,1600,2400],balcony:[1024,1600,2048]};
const step=d=>{gi=(gi+d+G.length)%G.length;const [n,alt]=G[gi],w=MAX[n]??[1024,1600];$('figure div',LB).innerHTML=`<picture><source type="image/avif" srcset="${w.map(k=>`img/${n}-${k}.avif ${k}w`).join(', ')}" sizes="min(94vw,150vh)"><img src="img/${n}-1024.webp" onerror="this.onerror=null;this.src='img/${n}-1280.webp'" alt="${esc(alt)}"></picture>`;$('figcaption',LB).textContent=`${alt} (${gi+1} of ${G.length})`};
function light(L,i){G=L;gi=i;step(0);LB.showModal();root.classList.add('lock')}LB.addEventListener('close',()=>{if(!HO.open)root.classList.remove('lock')});
$('#inside').onclick=e=>{const b=e.target.closest('[data-i]');if(b)light(IN,+b.dataset.i)};LB.onclick=e=>{if(e.target.closest('.lb-p'))step(-1);else if(e.target.closest('.lb-n'))step(1);else if(e.target.tagName!='IMG')LB.close()};LB.onkeydown=e=>{if(e.key=='ArrowLeft')step(-1);if(e.key=='ArrowRight')step(1)};let tx=0;LB.addEventListener('touchstart',e=>tx=e.touches[0].clientX,{passive:true});LB.addEventListener('touchend',e=>{const d=e.changedTouches[0].clientX-tx;if(Math.abs(d)>40)step(d<0?1:-1)});

/* ---- the form. A demo: nothing is sent ---- */
const FO=$('#form'),el=FO.elements;el.date.min=new Date(Date.now()+864e5).toISOString().slice(0,10);
function fill(f){if(!f)return;el.apartment.value=f.id;el.type.value=f.type;const p=$('#for');p.hidden=false;p.innerHTML=`For ${f.id}, floor ${f.floor}, ${f.net} m². <a class="under" href="${S.links.tour}/#apartment/${f.id}">See it in 3D again</a>`;$('#fok').hidden=true}
FO.onsubmit=e=>{e.preventDefault();let ok=true;for(const n of['name','phone']){const bad=!el[n].value.trim();el[n].setAttribute('aria-invalid',bad);if(bad)ok=false}$('#ferr').hidden=ok;if(!ok)return $('[aria-invalid=true]',FO).focus();$('#fok').hidden=false;$('#fok').focus()};
{const id=new URLSearchParams(location.search).get('apartment');if(id)flats().then(F=>fill(F.find(f=>f.id==id)))}

/* ---- the map comes only when somebody comes near it ---- */
near($('#map'),async()=>{const box=$('#map');try{const c=document.createElement('link');c.rel='stylesheet';c.href='assets/vendor/leaflet.css';document.head.append(c);await script('assets/vendor/leaflet.js');const L=window.L,q=S.contact.map;box.textContent='';const m=L.map(box,{scrollWheelZoom:false,dragging:!matchMedia('(pointer:coarse)').matches}).setView([q.lat,q.lng],q.zoom);L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(m);L.marker([q.lat,q.lng],{icon:L.divIcon({className:'',html:'<div class="mpin"></div>',iconSize:[18,18],iconAnchor:[9,9]}),keyboard:false,title:S.project.name}).addTo(m).bindTooltip(S.project.name,{permanent:true,direction:'right',offset:[12,0],className:'mpin-l'})}catch{box.innerHTML=`<p>The map could not load. ${esc(S.contact.office)}</p>`}},'1400px');
sync();
