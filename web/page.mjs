/*! © 2026 EB Services. All rights reserved. No copying or reuse without written permission. See LICENSE. */
/* The website as one finished page: everything is in the HTML, the code (js/app.js) only adds the filters, the details and the form. tools/publish.mjs calls this */
import fs from 'node:fs';import {eur,cap,row,choose} from './js/list.js';
const P=JSON.parse(fs.readFileSync(new URL('./img/pics.json',import.meta.url),'utf8')),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const set=(n,x)=>P[n][x=='avif'?'w':'webp'].map(w=>`${P[n].dir??'img/'}${n}-${w}.${x} ${w}w`).join(', ');
/* one picture: its place is reserved by width and height, its mean colour stands there until it comes */
export const pic=(n,sizes,alt,{phone,lazy=true,cls=''}={})=>{const src=(m,k,s)=>`<source${m?` media="${m}"`:''} type="image/avif" srcset="${set(k,'avif')}" sizes="${s}"${m?` width="${P[k].r[0]}" height="${P[k].r[1]}"`:''}><source${m?` media="${m}"`:''} type="image/webp" srcset="${set(k,'webp')}" sizes="${s}"${m?` width="${P[k].r[0]}" height="${P[k].r[1]}"`:''}>`;
 return`<picture${cls?` class="${cls}"`:''} style="background:${P[n].c}">${phone?src(phone[2]??'(max-width:760px)',phone[0],phone[1]):''}${src('',n,sizes)}<img src="${P[n].dir??'img/'}${n}-${P[n].webp.at(-1)}.webp" width="${P[n].r[0]}" height="${P[n].r[1]}" alt="${esc(alt)}"${lazy?' loading="lazy" decoding="async"':' fetchpriority="high"'} draggable="false"></picture>`};
const UP='(max-aspect-ratio:72/100)',HQ='min(max(100svh - 180px, 100vw), 165vw)',HW='max(100vw, 177.8svh)';
export function page(S,F,css){const p=S.project,c=S.copy,T=S.types,K=Object.keys(T),free=F.filter(f=>f.status=='available'),L=choose(F,{type:'',free:true,sort:'floor'}),C=S.contact,tour=S.links.tour,wa=`https://wa.me/${C.whatsapp}?text=${encodeURIComponent(`Hello, I would like to visit the ${p.name} sales office.`)}`,m2=t=>t.area[0]==t.area[1]?t.area[0]:t.area.join('–');
 const TP={'1+1':'type-1','2+1':'type-2','3+1':'type-3',PH:'type-4'},IN={living:'in-living',kitchen:'in-kitchen',bedroom:'in-bedroom'},inside=(i,sizes,cls)=>{const g=S.interiors[i];return`<button class="${cls} rv" data-i="${i}" aria-label="Open picture: ${esc(g.alt)}">${pic(IN[g.img]??g.img,sizes,g.alt)}</button>`};
 const nav=[['#apartments','Apartments'],['#building','The building'],['#location','Location'],['#payment','Payment'],['#contact','Contact']].map(([h,t])=>`<a href="${h}">${t}</a>`).join('');
 return`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<script>/* old links to a home or a floor belong to the 3D website: go there before anything is drawn */if(/^#(apartment|floor)\\//.test(location.hash))location.replace('${tour}/'+location.hash);document.documentElement.className='js'</script>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}">
<link rel="canonical" href="{{site}}/">
<meta name="copyright" content="© ${p.year} EB Services. All rights reserved.">
<meta name="theme-color" content="#0E1A2F">
<meta property="og:type" content="website"><meta property="og:url" content="{{site}}/"><meta property="og:title" content="${esc(p.title)}"><meta property="og:description" content="${esc(p.description)}"><meta property="og:image" content="{{site}}/img/share.jpg"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%23111'/%3E%3Cpath d='M9 24V9h3v15zm5.5 0V13h3v11zm5.5 0V6h3v18z' fill='%23F6F6F4'/%3E%3C/svg%3E">
<link rel="preload" as="image" type="image/avif" media="(max-aspect-ratio:72/100)" imagesrcset="${set('hero-q','avif')}" imagesizes="${HQ}" fetchpriority="high">
<link rel="preload" as="image" type="image/avif" media="(min-aspect-ratio:73/100)" imagesrcset="${set('hero-w','avif')}" imagesizes="${HW}" fetchpriority="high">
<link rel="preload" as="font" type="font/woff2" crossorigin href="assets/fonts/inter-tight-latin-500-normal.woff2"><link rel="preload" as="font" type="font/woff2" crossorigin href="assets/fonts/inter-latin-400-normal.woff2">
<style>${css.replace(/\/\*[^]*?\*\//g,'').replace(/\n\s*/g,'').trim()}</style>
</head>
<body>
<a class="skip" href="#main">To the content</a>
<header id="nav">
 <a class="brand" href="#top" aria-label="${esc(p.name)}, to the start"><b>${esc(p.name)}</b><span>${esc(p.place)}</span></a>
 <nav class="links" aria-label="Main">${nav}</nav>
 <div class="right"><a class="pill x3" href="${tour}/">Explore in 3D</a><a class="pill warm bk" href="#contact">Book a viewing</a><button id="menu" class="pill round" aria-expanded="false" aria-controls="mmenu" aria-label="Open menu"><svg viewBox="0 0 20 20" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 6.5h14M3 13.5h14"/></svg></button></div>
</header>
<nav id="mmenu" aria-label="Menu" hidden>${nav}<a href="${tour}/">Explore in 3D</a></nav>
<main id="main" tabindex="-1">

<section id="top" aria-label="Start">
 <div id="hero">${pic('hero-w',HW,`${p.name}, a ${p.floors}-floor residential tower in ${p.place}, in the evening`,{lazy:false,phone:['hero-q',HQ,UP]})}</div>
 <div class="intro"><h1>${esc(c.heroH1).replace(', ',',<br> ')}</h1><p>A ${p.floors}-floor residential tower in ${esc(p.place)}.</p><div class="btns"><a class="pill warm big" href="#list">See the apartments</a><a class="pill big" href="${tour}/">Explore in 3D</a></div></div>
</section>
<dl class="facts"><div><dt>floors</dt><dd>${p.floors}</dd></div><div><dt>apartments</dt><dd>${p.apartments}</dd></div><div><dt>available now</dt><dd id="nfree">${free.length}</dd></div><div><dt>ready in</dt><dd>${p.completionYear}</dd></div></dl>

<section id="explore" aria-labelledby="ex-h">
 <div class="ex-main">${pic('night-w','max(100vw, 160svh)','The tower at night with warm lights in the windows',{phone:['night-q','100vw'],cls:'fillp'})}
  <div class="ex-text"><h2 id="ex-h">${esc(c.exploreH)}</h2><p>${esc(c.exploreP)}</p><a class="pill warm big" href="${tour}/">Explore in 3D</a></div></div>
 <div class="ex-two">
  <a class="ex-a" href="${tour}/#floor/14">${pic('floor','(max-width:760px) 125vw, 66vw','One floor from above: six apartments with their rooms and furniture',{cls:'rv'})}<span>Every floor from above</span></a>
  <a class="ex-b" href="${tour}/#apartment/A-14-01">${pic('room','(max-width:760px) 62vw, 30vw','A living room in the evening, as you see it in the 3D',{cls:'rv'})}<span>Every room from inside</span></a>
 </div>
</section>

<section id="apartments" aria-labelledby="ty-h">
 <div class="lead-in"><h2 id="ty-h">${esc(c.typesH)}</h2><p>${esc(c.typesP)}</p></div>
 <ul class="types">${K.map(k=>{const t=T[k];return`<li><a href="#list" data-t="${k}">${pic(TP[k]??t.img,'(max-width:760px) 66vw, 25vw',`${t.label}: ${t.line}`,{cls:'rv'})}<h3>${esc(t.label)}</h3><p class="t1">${m2(t)} m²</p><p class="t2">from ${eur(t.from)}</p><p class="t3">${esc(t.line)}</p></a></li>`}).join('')}</ul>
</section>

<section id="list" aria-labelledby="li-h">
 <div class="li-l">
  <h2 id="li-h">${esc(c.listH)}</h2>
  <div class="bar"><div class="kinds" role="group" aria-label="Type"><button data-t="" aria-pressed="true">All</button>${K.map(k=>`<button data-t="${k}" aria-pressed="false">${esc(T[k].label)}</button>`).join('')}</div><label class="free"><input type="checkbox" id="free" checked><span>Available only</span></label><label class="sort">Sort by <select id="sort"><option value="floor">highest floor</option><option value="price">lowest price</option><option value="area">largest first</option></select></label></div>
  <ul id="rows" class="first">${L.slice(0,12).map(row).join('')}</ul>
  <button class="line-btn" id="more">Show <span class="lg">${L.length-12}</span><span class="sm">${L.length-6}</span> more</button>
 </div>
 <aside class="peek" aria-hidden="true"><div id="peek"></div></aside>
</section>

<section id="inside" aria-labelledby="in-h">
 <div class="in-t"><h2 id="in-h">${esc(c.interiorsH)}</h2><p>${esc(c.interiorsP)}</p></div>
 ${inside(0,'(max-width:760px) 178vw, 73vw','g0')}${inside(1,'(max-width:760px) 134vw, 68vw','g1')}${inside(3,'(max-width:760px) 94vw, 56vw','g2')}${inside(2,'(max-width:760px) 112vw, 100vw','g3')}${inside(4,'(max-width:760px) 114vw, 84vw','g4')}
</section>

<section id="building" aria-labelledby="bu-h">
 <figure>${pic('lobby','(max-width:760px) 100vw, 62vw','The lobby entrance under its slim steel canopy, with stone cladding and a warm lobby behind the glass',{cls:'rv fillp'})}<figcaption>The lobby entrance on the street side</figcaption></figure>
 <div class="bu-t"><h2 id="bu-h">${esc(c.buildingH)}</h2><p class="lead">${esc(c.buildingP)}</p><ul>${S.specs.map(s=>`<li>${esc(s)}</li>`).join('')}</ul></div>
</section>

<section id="location" aria-labelledby="lo-h">
 <h2 id="lo-h">${esc(c.locationH)}</h2>
 <p class="by">By car from ${esc(p.name)}</p>
 <ul class="mins">${S.distances.map(d=>`<li><b>${d[1]}<small> min</small></b>${esc(d[0])}</li>`).join('')}</ul>
 <div id="map" role="region" aria-label="Map of the location"><p>${esc(C.office)}</p></div>
 <div class="lo-b"><p>${esc(c.locationP)}</p><p>${esc(C.office)}<br><a class="under" href="https://www.google.com/maps/dir/?api=1&amp;destination=${C.map.lat},${C.map.lng}" target="_blank" rel="noopener">Directions in Google Maps</a></p></div>
</section>

<section id="payment" aria-labelledby="pa-h">
 <h2 id="pa-h">${esc(c.processH)}</h2><p class="lead">${esc(c.processP)}</p>
 <ol class="steps">${S.process.map(s=>`<li><h3>${esc(s.t)}</h3><p>${esc(s.p)}</p></li>`).join('')}</ol>
 <h3 class="plan-h">The payment plan</h3>
 <ol class="split">${S.payment.map(([n,t])=>`<li style="flex-grow:${n}"><b>${n}%</b><span>${esc(t)}</span></li>`).join('')}</ol>
</section>

<section id="progress" aria-labelledby="pr-h">
 <div class="pr-t"><h2 id="pr-h">${esc(c.progressH)}</h2><p class="lead">${esc(c.progressP)}</p>
  <ol>${S.progress.steps.map(s=>`<li class="${s.state??'todo'}"><span>${esc(s.t)}</span><em>${s.state=='done'?'Done':s.state=='current'?`Now, ${esc(s.note??'')}`:esc(s.note??'')}</em></li>`).join('')}</ol></div>
 <div class="tower" role="img" aria-label="The structure has reached floor ${S.progress.floor} of ${p.floors}">${Array.from({length:p.floors},(_,i)=>p.floors-i).map(n=>`<i class="${n<=S.progress.floor?'up':''}">${n==S.progress.floor?`<span>Floor ${n}</span>`:n==p.floors?`<span>Floor ${n}</span>`:''}</i>`).join('')}</div>
</section>

<section id="developer" aria-labelledby="de-h">
 <div class="de-t"><h2 id="de-h">${esc(c.developerH)}</h2><div><p class="lead">${esc(S.developer.about)}</p><dl>${S.developer.stats.map(s=>`<div><dt>${esc(s[1])}</dt><dd>${esc(s[0])}</dd></div>`).join('')}</dl></div></div>
 <ul class="built">${S.developer.projects.map((q,i)=>`<li>${pic(q.img,`(max-width:760px) 70vw, ${[42,32,24][i]}vw`,`${q.name}, a completed residential building in ${q.place}`,{cls:'rv'})}<h3>${esc(q.name)}</h3><p>${esc(q.place)}. ${q.apartments} apartments, completed ${q.year}</p></li>`).join('')}</ul>
</section>

<section id="contact" aria-labelledby="co-h">
 <div class="co-l"><h2 id="co-h">${esc(c.contactH)}</h2><p>${esc(c.contactP)}</p><a class="tel" href="tel:${C.phoneHref}">${esc(C.phone)}</a>
  <dl><div><dt>Address</dt><dd>${esc(C.office)}</dd></div><div><dt>Hours</dt><dd>${esc(C.hours)}</dd></div><div><dt>Email</dt><dd><a href="mailto:${C.email}">${esc(C.email)}</a></dd></div></dl>
  <a class="pill big wa" href="${wa}" target="_blank" rel="noopener">Message us on WhatsApp</a></div>
 <form id="form" novalidate><h3>Book a viewing</h3><p id="for" hidden></p>
  <label>Name<input name="name" autocomplete="name" required></label><label>Phone<input name="phone" type="tel" autocomplete="tel" required></label><label>Email<input name="email" type="email" autocomplete="email"></label>
  <label>Apartment type<select name="type"><option value="">Not sure yet</option>${K.map(k=>`<option value="${k}">${esc(T[k].label)}</option>`).join('')}</select></label><label>Preferred date<input name="date" type="date"></label><label>Apartment (optional)<input name="apartment" placeholder="For example A-07-03"></label>
  <p id="ferr" role="alert" hidden>Please add your name and a phone number so we can confirm the time.</p>
  <button class="pill warm big" type="submit">Book a viewing</button><p class="demo">This form is a demo. No message is sent.</p>
  <div id="fok" hidden tabindex="-1"><p><strong>Thank you.</strong> This is a demo, so no message was sent.</p></div></form>
</section>
</main>
<footer>
 <div class="fo-t"><a class="fo-n" href="#top">${esc(p.name)}</a><nav aria-label="Footer">${nav}<a href="#progress">Progress</a><a href="#developer">Developer</a><a href="${tour}/">Explore in 3D</a></nav></div>
 <div class="fo-b"><p>${esc(p.disclaimer)}</p><p>${esc(p.copyright)}</p></div>
</footer>
<dialog id="home" aria-labelledby="ho-h" tabindex="-1"></dialog>
<dialog id="lb" aria-label="Pictures"><button class="lb-x" aria-label="Close">✕</button><button class="lb-p" aria-label="Previous picture">←</button><figure><div></div><figcaption></figcaption></figure><button class="lb-n" aria-label="Next picture">→</button></dialog>
<script src="config.js" defer></script><script type="module" src="js/app.js"></script>
</body>
</html>
`}
