/*! © 2026 EB Services. All rights reserved. No copying or reuse without written permission. See LICENSE. */
/* Worker: unpacks and decodes the shapes away from the page, so the picture never stops while a home loads */
const unzip=async b=>{const h=new Uint8Array(await b.slice(0,2).arrayBuffer());return h[0]==31&&h[1]==139?new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():b.arrayBuffer()};
/* every number is the difference to the one before, low bytes first (scripts/phone_geo.py, scripts/fl_pack.py) */
const reader=(b,n,o)=>({get o(){return o},two(c,s,put){const m=n*c;for(let k=0;k<c;k++){let v=0;for(let i=0,q=o+k*n;i<n;i++,q++){const z=b[q]|b[q+m]<<8;v=(v+(z&1?-(z+1>>1):z>>1))&65535;put(i,k,(v<<s)+(s?1<<s-1:0))}}o+=2*m},one(c,s,put){for(let k=0;k<c;k++){let v=0;for(let i=0,q=o+k*n;i<n;i++,q++){const z=b[q];v=(v+(z&1?-(z+1>>1):z>>1))&255;put(i,k,(v<<s)+(s?1<<s-1:0))}}o+=c*n},
 index(m){const ix=n<65536?new Uint16Array(m):new Uint32Array(m);for(let i=0,h=0;i<m;i++){const v=h-(b[o+i]|b[o+m+i]<<8|b[o+2*m+i]<<16);ix[i]=v;if(v==h)h++}return ix}});
function thin(p,g,B){const n=p.n,[sp,sn,su,sl,sc]=p.s,r=reader(new Uint8Array(B),n,p.z),pos=new Float32Array(n*3),nor=new Int8Array(n*4),uv=new Float32Array(n*2),a={position:[pos,3],normal:[nor,4,true],uv:[uv,2]};
 r.two(3,sp,(i,k,v)=>pos[i*3+k]=v/65535*g.sc+g.lo[k]);r.one(3,sn,(i,k,v)=>nor[i*4+k]=Math.max(-127,v-128));r.two(2,su,(i,k,v)=>uv[i*2+k]=v/65535*p.us+p.uo[k]);
 if(p.l){const l=new Uint16Array(n*2);r.two(2,sl,(i,k,v)=>l[i*2+k]=v);a.uv1=[l,2,true]}
 if(p.c){const x=new Uint8Array(n*4).fill(255),y=new Uint8Array(n*4).fill(255);r.one(6,sc,(i,k,v)=>{(k<3?x:y)[i*4+k%3]=v});a.color=[x,4,true];a.col2=[y,4,true]}
 return{a,ix:r.index(p.i)}}
function full(p,g,B){const f=(a,T)=>new T(B,a[0],a[1]),u16=f(p.pos,Uint16Array),n=p.n,pos=new Float32Array(n*3),nor=new Int8Array(n*4),uv=new Float32Array(n*2),q=f(p.uv,Uint16Array),s=f(p.nor,Int8Array);
 for(let i=0;i<n;i++){for(let k=0;k<3;k++){pos[i*3+k]=u16[i*4+k]/65535*g.sc+g.lo[k];nor[i*4+k]=s[i*4+k]}for(let k=0;k<2;k++)uv[i*2+k]=q[i*2+k]/65535*p.us+p.uo[k]}
 const a={position:[pos,3],normal:[nor,4,true],uv:[uv,2]};if(p.uv1)a.uv1=[f(p.uv1,Uint16Array).slice(),2,true];if(p.col)a.color=[f(p.col,Uint8Array).slice(),4,true];if(p.col2)a.col2=[f(p.col2,Uint8Array).slice(),4,true];const ix=f(p.idx,Uint32Array);return{a,ix:n<65536?new Uint16Array(ix):ix.slice()}}
/* a home of the light floor: positions, place in its picture, and its panes with flat normals */
function light(d,B){const b=new Uint8Array(B),one=(p,withUv)=>{const n=p.n,r=reader(b,n,p.z),pos=new Float32Array(n*3),uv=withUv?new Uint16Array(n*2):null;r.two(3,p.s[0],(i,k,v)=>pos[i*3+k]=v/65535*d.sc+d.lo[k]);if(uv)r.two(2,p.s[1],(i,k,v)=>uv[i*2+k]=v);return{pos,uv,ix:r.index(p.i)}},m=one(d.m,true),out={m:{a:{position:[m.pos,3],uv:[m.uv,2,true]},ix:m.ix}};
 if(d.g){const g=one(d.g,false),n=g.ix.length,P=new Float32Array(n*3),N=new Float32Array(n*3);for(let i=0;i<n;i++)for(let k=0;k<3;k++)P[i*3+k]=g.pos[g.ix[i]*3+k];for(let i=0;i<n*3;i+=9){const ax=P[i+3]-P[i],ay=P[i+4]-P[i+1],az=P[i+5]-P[i+2],bx=P[i+6]-P[i],by=P[i+7]-P[i+1],bz=P[i+8]-P[i+2],x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,l=Math.hypot(x,y,z)||1;for(let j=0;j<9;j+=3){N[i+j]=x/l;N[i+j+1]=y/l;N[i+j+2]=z/l}}out.g={a:{position:[P,3],normal:[N,3]},ix:null}}
 return out}
/* the ball around a shape (is it on the screen?): measured here, on the page it is one stop */
const ball=q=>{const p=q.a.position[0],l=[1e9,1e9,1e9],h=[-1e9,-1e9,-1e9];for(let i=0;i<p.length;i++){const k=i%3,v=p[i];if(v<l[k])l[k]=v;if(v>h[k])h[k]=v}const c=l.map((v,k)=>(v+h[k])/2);let r=0;for(let i=0;i<p.length;i+=3)r=Math.max(r,(p[i]-c[0])**2+(p[i+1]-c[1])**2+(p[i+2]-c[2])**2);q.ball=[...c,Math.sqrt(r)+.02]};
onmessage=async({data:{id,blob,J,d}})=>{try{const B=await unzip(blob),r=d?light(d,B):J.groups.map(g=>({g:g.g,parts:g.parts.map(p=>({m:p.m,...(p.z!=null?thin:full)(p,g,B)}))})),T=new Set,see=q=>{ball(q);if(q.ix)T.add(q.ix.buffer);for(const k in q.a)T.add(q.a[k][0].buffer)};d?Object.values(r).forEach(see):r.forEach(g=>g.parts.forEach(see));postMessage({id,r},[...T])}catch(e){postMessage({id,err:String(e?.message??e)})}};
