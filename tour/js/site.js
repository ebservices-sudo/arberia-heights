/*! © 2026 EB Services. All rights reserved. No copying or reuse without written permission. See LICENSE. */
/* Below the tower: the list of apartments and the footer. Text and numbers from config.js and apartments.json, the same files as on the website */
const S=window.SITE,$=(q,r=document)=>r.querySelector(q),$$=(q,r=document)=>[...r.querySelectorAll(q)],esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]),eur=n=>'€'+n.toLocaleString('en-US'),cap=s=>s[0].toUpperCase()+s.slice(1);
let api=null;
export function start({FLATS,seeAhead}){if(api)return api;const root=document.documentElement;root.classList.add('js');
 for(const k in S.colors)root.style.setProperty('--'+k,S.colors[k]);
 for(const e of $$('main [data-c],footer [data-c]')){const v=e.dataset.c.split('.').reduce((o,k)=>o?.[k],S);if(v!=null)e.textContent=v}
 /* menu on phones */
 const menu=$('#menu'),mm=$('#mmenu'),open=on=>{mm.hidden=!on;menu.setAttribute('aria-expanded',on);menu.setAttribute('aria-label',on?'Close menu':'Open menu');document.body.classList.toggle('menu',on);root.classList.toggle('lock',on);menu.firstElementChild.innerHTML=on?'<path d="M4 4l12 12M16 4L4 16"/>':'<path d="M3 6.5h14M3 13.5h14"/>'};menu.onclick=()=>open(mm.hidden);$$('#mmenu a').forEach(a=>a.addEventListener('click',()=>open(false)));addEventListener('keydown',e=>{if(e.key=='Escape'&&!mm.hidden){open(false);menu.focus()}});
 /* the list of apartments */
 const T=S.types,keys=Object.keys(T),free=FLATS.filter(f=>f.status=='available'),st={type:'',free:true,sort:'floor',n:0},first=()=>innerWidth<680?6:12;st.n=first();
 $('#ap-types').innerHTML=`<button data-t="" aria-pressed="true">All</button>`+keys.map(k=>`<button data-t="${k}" aria-pressed="false">${esc(T[k].label)}</button>`).join('');
 const SORT={floor:(a,b)=>b.floor-a.floor||a.unit-b.unit,price:(a,b)=>a.price-b.price||a.floor-b.floor,area:(a,b)=>b.net-a.net||b.floor-a.floor};
 function rows(){const L=FLATS.filter(f=>(!st.type||f.type==st.type)&&(!st.free||f.status=='available')).sort(SORT[st.sort]);$('#ap-list').innerHTML=L.slice(0,st.n).map(f=>`<li><a class="${f.status}" href="#apartment/${f.id}" data-id="${f.id}"><b>${f.id}</b><strong>${f.status=='sold'?'':eur(f.price)}</strong><span>${esc(cap(f.typeLabel))}, ${f.net} m², floor ${f.floor}</span><span class="st"><i class="dot ${f.status}"></i>${cap(f.status)}</span><span class="go">See in 3D</span></a></li>`).join('')||'<li>No apartment of this type is free at the moment.</li>';const m=$('#ap-more'),r=L.length-st.n;m.hidden=r<=0;m.textContent=`Show ${r} more`;$$('#ap-types button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t==st.type))}
 $('#ap-types').onclick=e=>{const b=e.target.closest('button');if(b){st.type=b.dataset.t;st.n=first();rows()}};$('#ap-free').onchange=e=>{st.free=e.target.checked;st.n=first();rows()};$('#ap-sort').onchange=e=>{st.sort=e.target.value;rows()};$('#ap-more').onclick=()=>{st.n=999;rows()};rows();
 /* the home under the finger is loaded first */
 for(const ev of['pointerover','pointerdown'])$('#ap-list').addEventListener(ev,e=>{const a=e.target.closest('a');if(a)seeAhead(a.dataset.id)},{passive:true});
 /* the heading rises as it comes into view */
 const io=new IntersectionObserver(L=>{for(const x of L)if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}},{rootMargin:'0px 0px -8% 0px',threshold:.08});$$('.reveal').forEach(e=>io.observe(e));
 return api={}}
