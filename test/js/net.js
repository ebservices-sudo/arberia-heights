/*! © 2026 EB Services. All rights reserved. No copying or reuse without written permission. See LICENSE. */
/* All big files come through here: real progress, three quiet new tries, a stop button for pictures that can wait, and never an endless wait.
   low: this file can wait. It stops the moment something important is asked for (hold) and goes on afterwards */
export const NET={last:performance.now(),failed:0,module:false};
const live=new Set,parked=[],line=[],wait=ms=>new Promise(r=>setTimeout(r,ms));let held=false,got=0,all=0,want=0,top=0;
export const gate=async()=>{while(held)await new Promise(r=>line.push(r))};
export function hold(on){if(on==held)return;held=on;if(on)for(const j of live){if(j.low)j.stop('hold')}else line.splice(0).forEach(r=>r())}
export const cancel=tag=>{for(const j of live)if(j.tag==tag)j.stop('cancel')};
export const important=()=>[...live].some(j=>!j.low);
/* the button "Try again" */
export function again(){NET.last=performance.now();for(const j of live)if(!j.low)j.stop('again');parked.splice(0).forEach(r=>r())}
export const stuck=()=>NET.failed>0||(NET.module||important())&&performance.now()-NET.last>15000;
/* a new wait begins; expect: how many bytes will come, if known */
export function begin(expect){if(!important()&&!expect){got=all=0}want=expect||0;top=0;NET.last=performance.now()}
export function part(){let g=got,a=all;for(const j of live)if(!j.low){g+=j.got;a+=Math.max(j.all,j.got)}a=Math.max(a,want);return top=Math.max(top,a?Math.min(.99,g/a):0)}
export async function grab(u,o={}){for(let k=0;;k++){if(o.low)await gate();const c=new AbortController,j={...o,got:0,all:0,why:'',stop(w){j.why=w;c.abort()}};live.add(j);if(!o.low)NET.last=performance.now();
 try{/* index.html has asked for a few files already */const h=window.FIRST?.size?new URL(u,location.href).href:'',f=h&&FIRST.get(h);if(f)FIRST.delete(h);const r=await(f||fetch(u,{signal:c.signal}));if(!r.ok)throw Error(r.status+' '+u);if(!r.headers.get('content-encoding'))j.all=+r.headers.get('content-length')||0;const d=r.body.getReader(),L=[];for(;;){const q=await d.read();if(q.done)break;L.push(q.value);j.got+=q.value.length;if(!o.low)NET.last=performance.now()}
  live.delete(j);if(!o.low){got+=j.got;all+=j.got}return new Blob(L,{type:r.headers.get('content-type')??''})}
 catch(e){live.delete(j);/* soft: the page has another way when this file fails, so no message */if(j.why=='cancel')throw e;if(j.why){k=-1;continue}if(k<2){await wait(400*3**k);continue}if(o.low||o.soft)throw e;NET.failed++;await new Promise(r=>parked.push(r));NET.failed--;k=-1}}}
