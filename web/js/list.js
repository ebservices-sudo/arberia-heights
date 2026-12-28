/*! © 2026 EB Services. All rights reserved. No copying or reuse without written permission. See LICENSE. */
/* The rows of "Choose your apartment". Used twice: when the page is put together (tools/publish.mjs) and in the browser */
export const eur=n=>'€'+n.toLocaleString('en-US'),cap=s=>s[0].toUpperCase()+s.slice(1);
export const SORT={floor:(a,b)=>b.floor-a.floor||a.unit-b.unit,price:(a,b)=>a.price-b.price||a.floor-b.floor,area:(a,b)=>b.net-a.net||b.floor-a.floor};
export const choose=(F,st)=>F.filter(f=>(!st.type||f.type==st.type)&&(!st.free||f.status=='available')).sort(SORT[st.sort]);
export const row=f=>`<li><a class="${f.status}" href="#home/${f.id}" data-id="${f.id}"><b>${f.id}</b><span class="ty">${cap(f.typeLabel)}</span><span class="m2">${f.net} m²</span><span class="fl">Floor ${f.floor}</span><span class="vw">${f.view}</span><span class="st"><i class="dot ${f.status}"></i>${cap(f.status)}</span><strong>${f.status=='sold'?'':eur(f.price)}</strong></a></li>`;
