/*! © 2026 EB Services. All rights reserved. No copying or reuse without written permission. See LICENSE. */
/* The turning tower, made of finished pictures. For any angle in between, the two neighbours are moved to the exact camera
   with the real distances of the scene, so there are no steps. Three sets of pictures per time of day:
   small: all 40 angles in one file, only for the first moment
   sharp: 40 single pictures that stay on the graphics card. While the tower moves always this set, so the quality never jumps
   still: one picture in full size, fades in when the tower stands
   While something moves, nothing is unpacked or sent to the graphics card, except the picture that is needed next. */
import {makeSolid,pose,RINGS,ringOf} from './solid.js';export {pose};
export const mod=a=>((a%360)+360)%360,gap=(p,q)=>Math.abs(((p-q+540)%360)-180);
/* cfg: crop (left and right edge of the pictures in the 16:9 frame), keep (sharp pictures on the graphics card), pack (packed in a worker), lanes, saveDraw (phones: the drawn picture stays) */
const TN=['day','gold','blue','night'];
/* mean colours of the four times: sky, building, ground. A time whose picture is still on the way is shown by tinting the one that is here */
const TONE={day:[[.454,.587,.73],[.464,.519,.573],[.425,.423,.413]],gold:[[.455,.58,.727],[.526,.533,.548],[.297,.276,.272]],blue:[[.175,.426,.673],[.43,.439,.499],[.433,.354,.3]],night:[[.049,.174,.326],[.183,.203,.26],[.437,.316,.215]]};
export function makeTower(cv,cfg){
 const gl=cv.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:!!cfg.saveDraw});if(!gl)throw Error('WebGL2');
 const bc=cfg.pack&&!cfg.astc&&gl.getExtension('EXT_texture_compression_bptc'),as=cfg.pack&&!bc&&gl.getExtension('WEBGL_compressed_texture_astc'),FMT=bc?{n:'bc7',e:bc.COMPRESSED_RGBA_BPTC_UNORM_EXT}:as?{n:'astc',e:as.COMPRESSED_RGBA_ASTC_4x4_KHR}:null;
 let SOL=null;try{if(!cfg.flat&&window.DecompressionStream)SOL=makeSolid(gl,cfg)}catch(e){console.warn('tower: no shape',e)}
 const TX={},DP=new Map,ST=new Map,RC=new WeakMap,[c0,c1]=cfg.crop,cw=c1-c0,STEPS=cfg.grid??[9,18,36],G=STEPS[0];
 const VS='#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}';
 const FS=`#version 300 es
 precision highp float;out vec4 o;uniform vec2 res;uniform vec4 fit,zoom;uniform vec3 e0,eA,eB,l0,lA,lB;/* fit: x,y,W,H of the 16:9 frame on the screen; l: focal length, horizon row, heading */
 uniform sampler2D a1,b1,dA,dB;uniform vec4 rA,rB;/* place of the picture in its texture */uniform vec2 px;uniform float w,op;uniform int mode,steps;uniform vec3 t0,t1,t2;/* mode 0: the picture as it is, 1: between two pictures, 2: one picture moved to the camera */
 vec3 ray(vec2 u,vec3 l){float c=cos(l.z),s=sin(l.z),x=(u.x*4096.-2048.)/l.x,z=(l.y-245.-u.y*2304.)/l.x;return vec3(x*c-s,x*s+c,z);}
 vec2 see(vec3 P,vec3 e,vec3 l){vec3 d=P-e;float c=cos(l.z),s=sin(l.z),f=max(.5,d.y*c-d.x*s);return vec2((2048.+l.x*(d.x*c+d.y*s)/f)/4096.,(l.y-l.x*d.z/f-245.)/2304.);}
 vec2 cut(vec2 u){return vec2((u.x-${c0.toFixed(6)})/${cw.toFixed(6)},u.y);}
 float far(sampler2D t,vec2 u){return 20./max(texture(t,cut(u)).r,.025);}
 vec2 find(sampler2D t,vec2 u,vec3 e,vec3 l,out float bad){vec3 r=ray(u,l0);vec2 q=u;float c=cos(l0.z),s=sin(l0.z),z=0.;for(int i=0;i<steps;i++){float d=far(t,q);vec3 P=e+ray(q,l)*d-e0;z=max(4.,P.y*c-P.x*s);q=see(e0+r*z,e,l);}
  vec3 P=e+ray(q,l)*far(t,q);vec2 v=see(P,e0,l0);bad=length((v-u)*vec2(16.,9.))*90.;return q;}
 vec3 pic(sampler2D t,vec2 u,vec4 r){return texture(t,r.xy+clamp(cut(u),px,1.-px)*r.zw).rgb;}
 float out1(vec2 u){vec2 q=cut(u);return any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(1.)))?.01:1.;}
 void main(){vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);p=(p-zoom.yz)/zoom.x;vec2 u=(p-fit.xy)/fit.zw;vec3 c;
  if(mode==1){float ba,bb;vec2 qa=find(dA,u,eA,lA,ba),qb=find(dB,u,eB,lB,bb);float ka=((1.-w)/(1.+ba*ba*.35)+1e-4)*out1(qa),kb=(w/(1.+bb*bb*.35)+1e-4)*out1(qb);c=mix(pic(a1,qa,rA),pic(b1,qb,rB),kb/(ka+kb));}
  else if(mode==2){float ba;c=pic(a1,find(dA,u,eA,lA,ba),rA);}else c=pic(a1,u,rA);
  if(${cfg.free?'true':'false'}){/* the tower stands free: the sky goes on above the picture, the street ends in the dark of the page */if(u.y<.06){vec3 s=vec3(0.);for(int i=0;i<6;i++){vec2 q=vec2(${c0.toFixed(6)}+${cw.toFixed(6)}*(.1+.16*float(i)),.012);s+=mode==1?mix(pic(a1,q,rA),pic(b1,q,rB),w):pic(a1,q,rA);}c=mix(s/6.,c,smoothstep(0.,.06,u.y));}if(u.y>1.)c=vec3(.047,.071,.114);}
  c*=mix(mix(t0,t1,smoothstep(.06,.34,u.y)),t2,smoothstep(.8,.95,u.y));o=vec4(c,op);}`;
 const sh=(t,s)=>{const q=gl.createShader(t);gl.shaderSource(q,s);gl.compileShader(q);return q},pr=gl.createProgram(),vs=sh(gl.VERTEX_SHADER,VS),fs=sh(gl.FRAGMENT_SHADER,FS);gl.attachShader(pr,vs);gl.attachShader(pr,fs);gl.linkProgram(pr);
 let L=null,VAO=null;const start=()=>{if(L)return;if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getShaderInfoLog(fs)||gl.getProgramInfoLog(pr));gl.useProgram(pr);L={};for(let i=0,n=gl.getProgramParameter(pr,gl.ACTIVE_UNIFORMS);i<n;i++){const q=gl.getActiveUniform(pr,i).name;L[q]=gl.getUniformLocation(pr,q)}['a1','b1','dA','dB'].forEach((n,i)=>gl.uniform1i(L[n],i));gl.bindVertexArray(VAO=gl.createVertexArray());if(SOL)SOL.back=VAO;gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)};
 const par=(near,mip)=>{for(const [k,v] of[[gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:near?gl.NEAREST:gl.LINEAR],[gl.TEXTURE_MAG_FILTER,near?gl.NEAREST:gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v)};
 const tex=(i,o={})=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);if(o.data)gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,1,1,0,gl.RED,gl.UNSIGNED_BYTE,o.data);else if(o.r)gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,gl.RED,gl.UNSIGNED_BYTE,i);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,gl.RGB,gl.UNSIGNED_BYTE,i);if(o.mip)gl.generateMipmap(gl.TEXTURE_2D);par(o.r||o.data,o.mip);return t};
 const noDepth=tex(null,{data:new Uint8Array([66])}),bind=(i,t)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t)},FULL=[0,0,1,1],ONE=[[1,1,1],[1,1,1],[1,1,1]];
 const set=n=>TX[n]??={all:null,T:new Map,V:new Map,B:new Map,wait:new Set,sharp:0,real:0};
 const up=[];   // finished work for the graphics card: {k: time, a: angle, f: does it}
 const packed=d=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,t);gl.compressedTexImage2D(gl.TEXTURE_2D,0,FMT.e,d.W,d.H,0,new Uint8Array(d.data));par();RC.set(t,[0,0,d.w/d.W,d.h/d.H]);return t};
 const keepStill=(id,t)=>{ST.set(id,t);for(const [q,o] of ST)if(ST.size>(cfg.stills??3)){gl.deleteTexture(o);ST.delete(q)}};
 const put=(n,a,t)=>{const S=set(n);S.wait.delete(a);const o=S.T.get(a);if(o)gl.deleteTexture(o);S.T.set(a,t);S.V.set(a,S.T.size>1?0:1)},putAll=(n,t,w,h)=>{const S=set(n);if(S.all)gl.deleteTexture(S.all);S.all=t;S.tw=w/8;S.th=h/5};
 /* the workers. J: what is on the way, by name */
 let KIT=null,lane=0;const LANES=cfg.lanes??2,J=new Map;
 const packOff=e=>{if(!KIT)return;KIT.forEach(k=>k.terminate());KIT=null;me.packed=false;me.format='none';plain();console.warn('tower: no packed pictures',e);for(const j of J.values())j.no(Error('get'));J.clear();for(const n in TX)TX[n].wait.clear()};
 /* without packing a picture needs four times the memory: fewer of them stay ready */
 const plain=()=>{if(cfg.pack){cfg.keep=Math.min(cfg.keep,cfg.id=='pc'?9:14);if(cfg.plain)cfg.url=cfg.plain}};
 const ask=(k,u,f)=>{if(J.has(k))return J.get(k).p;const j={};j.p=new Promise((ok,no)=>{j.ok=ok;j.no=no});j.f=f;J.set(k,j);KIT[lane++%KIT.length].postMessage({k,url:new URL(u,location.href).href});return j.p};
 const start9=()=>{if(!FMT||!window.OffscreenCanvas||!window.Worker){plain();return}KIT=Array.from({length:cfg.kit??LANES},()=>new Worker(new URL('./pack.js',import.meta.url),{type:'module'}));let ups=0;const guard=setTimeout(()=>{if(!ups)packOff('no answer')},7000);
  const heard=({data:d})=>{if('up' in d){if(!d.up){clearTimeout(guard);packOff(d.err)}else{ups++;clearTimeout(guard);me.format=FMT.n+(d.up=='cpu'?' cpu':'')}return}const j=J.get(d.k);if(!j)return;J.delete(d.k);if(d.err){if(d.err!='get'&&d.err!='stop')packOff(d.err);j.no(Error(d.err));return}const[n,a]=d.k.split(':');up.push({n,a:a=='all'||a[0]=='s'?null:+a,all:a=='all',f:()=>j.f(d)});j.ok()/* the next file may come, also while this one waits for the finger */};
  KIT.forEach(k=>{k.onmessage=heard;k.onerror=e=>packOff(e.message);k.postMessage({fmt:FMT.n})})};
 const setP=(e,l,p)=>{gl.uniform3f(e,p.x,p.y,p.z);gl.uniform3f(l,p.f,p.hy,p.t)};
 const around=(a,s)=>{const i=Math.floor(a/s+1e-6),p=mod(i*s),w=a/s-i;return w<.004?[p,p,0]:w>.996?[mod(p+s),mod(p+s),0]:[p,mod((i+1)*s),w]};
 /* the two sharp neighbours. While the set is loading: a wider pair, in the same quality */
 const sharpPair=(n,a)=>{const S=TX[n];if(S)for(const s of STEPS){const p=around(a,s);if(S.T.has(p[0])&&S.T.has(p[1]))return p}return null};
 const ok=(n,a)=>!!TX[n]&&(!!TX[n].all||!!sharpPair(n,a));
 function pass(p,ta,tb,ra,rb,op,small,tint,one){const both=p[0]!=p[1];if(op<.999){gl.enable(gl.BLEND)}else gl.disable(gl.BLEND);setP(L.eA,L.lA,pose(p[0]));if(both)setP(L.eB,L.lB,pose(p[1]));const s=p[2],T=tint??ONE;gl.uniform1f(L.w,s*s*(3-2*s));gl.uniform1i(L.mode,both?1:one?2:0);gl.uniform1i(L.steps,both&&mod(p[1]-p[0])>9?5:cfg.steps??5);gl.uniform1f(L.op,op);gl.uniform4f(L.rA,...ra);gl.uniform4f(L.rB,...rb);gl.uniform2f(L.px,small?.5/small[0]:.0006,small?.5/small[1]:.0006);gl.uniform3f(L.t0,...T[0]);gl.uniform3f(L.t1,...T[1]);gl.uniform3f(L.t2,...T[2]);bind(0,ta);bind(1,tb);bind(2,DP.get(p[0])??noDepth);bind(3,DP.get(p[1])??noDepth);gl.drawArrays(gl.TRIANGLES,0,3)}
 const tile=(a,S)=>{const k=Math.round(a/9)%40,r=RC.get(S.all)??FULL;return[(k%8)/8*r[2],Math.floor(k/8)/5*r[3],r[2]/8,r[3]/5]},rect=t=>RC.get(t)??FULL;
 const tone=(from,to)=>TONE[from].map((c,i)=>c.map((v,j)=>Math.min(1.8,TONE[to][i][j]/v)));
 /* everything that shows one time of day, with its share of the picture */
 function shares(out,n,a,w,dt,tint){const S=set(n),p=sharpPair(n,a);if(!tint){S.sharp=p?S.all&&S.seen?Math.min(1,S.sharp+.12*dt):1:0;S.seen=true}const s=p?tint?1:S.sharp:0;if(s<1&&S.all){const q=around(a,9);out.push({w:w*(1-s),v:0,go:op=>pass(q,S.all,S.all,tile(q[0],S),tile(q[1],S),op,[S.tw,S.th],tint)})}if(s>0)out.push({w:w*s,v:1,go:op=>{const A=S.T.get(p[0]),B=S.T.get(p[1]);pass(p,A,B,rect(A),rect(B),op,null,tint)}})}
 const solid=()=>!!SOL&&SOL.ready();
 let FB=null;const half=(w,h)=>{if(FB&&FB.w==w&&FB.h==h)return FB;if(FB){gl.deleteFramebuffer(FB.f);gl.deleteRenderbuffer(FB.r)}const r=gl.createRenderbuffer(),f=gl.createFramebuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorage(gl.RENDERBUFFER,gl.RGBA8,w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,r);return FB={f,r,w,h}};
 /* the shape, painted with the pictures around the camera. Over it, when the tower stands, the picture in full size */
 function drawSolid(a,u,q,hi,hk,f,z,dt,scale){const out=[],h=hi&&u<.003&&ST.get(hi);let soft=false;const has=n=>!!TX[n]&&SOL.hasSky(n)&&SOL.covers(TX[n].T,a,u);
  const give=(n,w,to)=>{const S=set(n),T=new Map;for(const [k,t] of S.T){let v=S.V.get(k)??1;if(v<1){v=Math.min(1,v+.1*dt);S.V.set(k,v);soft=true}T.set(k,{t,r:rect(t),v:v*v*(3-2*v)+1e-4})}const own=!to||SOL.hasSky(to);out.push({T,n:own?to??n:n,w,tone:to?tone(n,to):null,skyTone:own?null:tone(n,to)[0]})};
  for(const [n,w] of q.k>0?[[q.a,1-q.k],[q.b,q.k]]:[[q.a,1]]){const S=set(n),i=TN.indexOf(n),mine=has(n),b=mine&&S.real>=1?null:TN.filter(t=>t!=n&&has(t)).sort((x,y)=>Math.abs(TN.indexOf(x)-i)-Math.abs(TN.indexOf(y)-i))[0];
   S.real=mine?b&&S.real<1?Math.min(1,S.real+.1*dt):1:0;if(b&&S.real<1){give(b,w*(1-S.real),n);soft=true}if(S.real>0)give(n,w*S.real)}
  const L0=out.filter(x=>x.w>.004);if(!L0.length)return false;const W=cv.width,H=cv.height;if(!SOL.draw(L0,a,u,f,z,W,H,scale<.98?scale:1))return false;
  gl.useProgram(pr);gl.bindVertexArray(VAO);gl.viewport(0,0,W,H);if(h&&hk>0){gl.uniform2f(L.res,W,H);gl.uniform4f(L.fit,f.x,f.y,f.W,f.H);gl.uniform4f(L.zoom,z?z.k:1,z?z.x:0,z?z.y:0,0);const g=+hi.split(':')[1];setP(L.e0,L.l0,pose(a));if(gap(a,g)<.02)pass([g,g,0],h,h,rect(h),rect(h),hk)}
  me.stat.level=h&&hk>.5?2:1;return done(W,H,!soft&&(!hi||hk>=1))}
 function done(W,H,calm){me.stat.draws++;if(me.check){let m=0;const px=new Uint8Array(4);for(const [x,y] of[[.5,.5],[.4,.6],[.6,.6],[.5,.7],[.1,.9]]){gl.readPixels(Math.round(W*x),Math.round(H*y),1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);m+=px[0]+px[1]+px[2]>36?1:0}me.good=m>=3?me.good+1:0}me.settled=calm;return true}
 const me={cfg,TX,packed:false,format:'none',stat:{draws:0,big:0,level:0},pose,
  /* the small set of one time */
  async sheet(n,u,get){if(set(n).all)return;if(KIT)return ask(n+':all',u,d=>putAll(n,packed(d),d.w,d.h));const i=await createImageBitmap(await get(u));up.push({n,a:null,all:true,f:()=>{putAll(n,tex(i),i.width,i.height);i.close()}})},hasSheet:n=>!!TX[n]?.all,
  add(n,a,b){set(n).B.set(a,b)},blob:(n,a)=>!!TX[n]?.B.has(a),has:(n,a)=>!!TX[n]?.T.has(a),
  async depth(b,deg=1){const v=new DataView(b=await b.arrayBuffer()),n=v.getUint32(0,true);let o=4+n*8;for(let i=0;i<n;i++){const a=v.getUint32(4+i*8,true),l=v.getUint32(8+i*8,true),k=a/deg,q=await createImageBitmap(new Blob([new Uint8Array(b,o,l)],{type:'image/webp'}),{colorSpaceConversion:'none',premultiplyAlpha:'none'});o+=l;if(DP.has(k)){q.close();continue}DP.set(k,tex(q,{r:1}));q.close();if(i%8==7)await new Promise(r=>setTimeout(r,0))}me.deep=true},
  can:(n,a)=>ok(n,mod(a)),
  /* the real shape of everything, and the four skies. Until it is here the old way turns the tower */
  async solid(shape,skies){try{await SOL.load(shape,skies)}catch(e){console.warn('tower: old way',e);SOL=null}},async sky(n,b){await SOL?.sky(n,b)},hasSky:n=>!SOL||SOL.hasSky(n),shaped:()=>!!SOL,solidReady:()=>solid(),
  sharp:(n,a)=>!!sharpPair(n,mod(a)),near:(n,a)=>{const S=TX[n],p=S&&around(mod(a),G);return!!p&&S.T.has(p[0])&&S.T.has(p[1])},count:n=>(me.packed?[...TX[n]?.T.keys()??[]].filter(k=>k<360).length+up.filter(q=>q.n==n&&q.a!==null&&q.a<360).length:[...TX[n]?.B.keys()??[]].filter(k=>k<360).length)??0,
  /* memory: the set of the time on the slider stays whole, of the other times the pictures nearest to this angle */
  tend(times,a,hand,u=0){a=mod(a);const gap=(k,a)=>Math.abs(((k-a+540)%360)-180)+Math.abs(RINGS[ringOf(k)]-u)*54;if(hand&&me.packed)return;let all=0;for(const n in TX)all+=TX[n].T.size;const top=me.packed?cfg.keep+(cfg.spare??20):cfg.keep+6;
   while(all>top){let w=-1,x=null;for(const n in TX)for(const k of TX[n].T.keys()){const g=gap(k,a),s=g<5?-1:g+(times.includes(n)?0:200);if(s>w){w=s;x=[n,k]}}if(!x)break;const S=TX[x[0]];gl.deleteTexture(S.T.get(x[1]));S.T.delete(x[1]);S.V.delete(x[1]);all--}
   if(me.packed)return;let open=0;for(const n in TX)open+=TX[n].wait.size;for(const n in TX){const S=TX[n],main=times.includes(n),room=main?cfg.keep:2,L=[...S.B.keys()].filter(k=>!S.T.has(k)&&!S.wait.has(k)).sort((p,q)=>gap(p,a)-gap(q,a));for(const k of L){const g=gap(k,a);if(open>=(hand?1:2)||g>(hand?ringOf(k)?20:10:main?room*4.5:5))break;S.wait.add(k);open++;createImageBitmap(S.B.get(k)).then(i=>up.push({n,a:k,f:()=>{put(n,k,tex(i));i.close()}})).catch(()=>S.wait.delete(k))}}},
  fetch(n,a,u){const S=set(n);S.wait.add(a);return ask(n+':'+a,u,d=>put(n,a,packed(d))).catch(e=>{S.wait.delete(a);throw e})},coming:(n,a)=>!!TX[n]?.wait.has(a),waiting:()=>J.size,stop(){KIT?.forEach(k=>k.postMessage({stop:1}))},lanes:LANES,
  still(id,u,get){const[n,g]=id.split(':');if(ST.has(id))return Promise.resolve();if(KIT)return ask(n+':s'+g,u,d=>keepStill(id,packed(d)));return get(u).then(b=>createImageBitmap(b)).then(i=>up.push({n,a:null,f:()=>{keepStill(id,tex(i));i.close()}}))},hasStill:id=>ST.has(id),
  /* hand: something moves. Then only the picture that is needed next */
  upload(max,hand,times,a){start();me.hand=hand;let c=0;while(up.length&&c<max){let i=0;if(hand){i=up.findIndex(q=>times.includes(q.n)&&(q.all?!ok(q.n,mod(a)):q.a!==null&&(q.a%36==0||gap(q.a,mod(a))<=(me.near(q.n,a)?0:2*G))));if(i<0)break}up.splice(i,1)[0].f();c++;me.stat.big++}return c},pending:()=>up.length,
  /* a: angle, q: two times and the mix, hi and hk: standing picture and its strength, f: place of the 16:9 frame, z: zoom, dt: for soft changes, scale: size of the drawing while it moves */
  draw(a,q,hi,hk,f,z,dt=1,scale=1,u=0){start();a=mod(a);/* the change to the new drawing: never under a moving hand */if(solid()&&(me.on||!me.hand)){if(!me.on)for(const n in TX)for(const k of TX[n].V.keys())TX[n].V.set(k,1);if(drawSolid(a,u,q,hi,hk,f,z,dt,scale))return me.on=true}
   gl.useProgram(pr);gl.bindVertexArray(VAO);const out=[],h=hi&&ST.get(hi),hn=h&&hi.split(':')[0],hg=h&&+hi.split(':')[1];let soft=false;
   for(const [n,w] of q.k>0?[[q.a,1-q.k],[q.b,q.k]]:[[q.a,1]]){const S=set(n),i=TN.indexOf(n),mine=!!sharpPair(n,a),others=mine&&S.real>=1?[]:TN.filter(t=>t!=n&&sharpPair(t,a)),here=mine||ok(n,a)&&!others.length,b=S.real<1||!here?(others.length?others:TN.filter(t=>t!=n&&ok(t,a))).sort((x,y)=>Math.abs(TN.indexOf(x)-i)-Math.abs(TN.indexOf(y)-i))[0]:null;
    S.real=here?b&&S.real<1?Math.min(1,S.real+.1*dt):1:0;let v=w*S.real,still=h&&hn==n?hk:0;if(S.real<1&&b){shares(out,b,a,w*(1-S.real),dt,tone(b,n));soft=true}if(here){if(still<1)shares(out,n,a,v*(1-still),dt);if(S.sharp<1&&sharpPair(n,a))soft=true}if(still>0){v=here?v:w;out.push({w:v*still,v:2,go:op=>pass([hg,hg,0],h,h,rect(h),rect(h),op,null,null,Math.abs(((a-hg+540)%360)-180)>.02)})}}
   if(!out.length)return false;const W=cv.width,H=cv.height,s=scale<.98?scale:1,w=Math.round(W*s),e=Math.round(H*s);if(s<1){const F=half(w,e);gl.bindFramebuffer(gl.FRAMEBUFFER,F.f)}
   gl.viewport(0,0,w,e);gl.uniform2f(L.res,w,e);gl.uniform4f(L.fit,f.x*s,f.y*s,f.W*s,f.H*s);gl.uniform4f(L.zoom,z?z.k:1,z?z.x*s:0,z?z.y*s:0,0);setP(L.e0,L.l0,pose(a));
   let sum=0,lv=0;for(const x of out){sum+=x.w;if(x.w>.004){x.go(sum>0?x.w/sum:1);lv+=x.v*x.w}}me.stat.level=lv/(sum||1);
   if(s<1){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,FB.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null);gl.blitFramebuffer(0,0,w,e,0,0,W,H,gl.COLOR_BUFFER_BIT,gl.LINEAR);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
   me.stat.draws++;/* only until the canvas has taken over: is there really a picture on it? */if(me.check){let m=0;const px=new Uint8Array(4);for(const [x,y] of[[.5,.5],[.4,.6],[.6,.6],[.5,.7],[.1,.9]]){gl.readPixels(Math.round(W*x),Math.round(H*y),1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);m+=px[0]+px[1]+px[2]>36?1:0}me.good=m>=3?me.good+1:0}me.settled=!soft&&(!hi||hk>=1);return true},
  dispose(){KIT?.forEach(k=>k.terminate());for(const n in TX){for(const t of TX[n].T.values())gl.deleteTexture(t);if(TX[n].all)gl.deleteTexture(TX[n].all);delete TX[n]}for(const t of [...DP.values(),...ST.values()])gl.deleteTexture(t);DP.clear();ST.clear();SOL?.dispose();gl.deleteProgram(pr)}};
 me.check=false;me.good=0;start9();me.packed=!!KIT;return me}
