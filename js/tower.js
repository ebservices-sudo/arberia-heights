/*! © 2026 EB Services. All rights reserved. No copying or reuse without written permission. See LICENSE. */
/* The turning tower, made of finished pictures. For any angle in between, the two neighbours are moved to the exact camera
   with the real distances of the scene, so there are no steps. Three sets of pictures per time of day:
   small: 40 angles in one file, only for the first moment
   sharp: one picture every 9 degrees stays on the graphics card, and around the angle on the screen one every 3 degrees
   still: only for very large screens, one picture in full size, fades in when the tower stands
   While something moves, nothing is unpacked or sent to the graphics card, except the picture that is needed next. */
export function pose(angle){const a=(((angle+180)%360)+360)%360-180,u=Math.min(1,Math.abs(a)/95),s=u*u*(3-2*u),t=angle*Math.PI/180,c=Math.cos(t),n=Math.sin(t),X=-13.9,Y=-75.5;return{x:X*c-Y*n,y:X*n+Y*c,z:3.05+16.95*s,f:1760-270*s,hy:2402-612*s,t}}
export const mod=a=>((a%360)+360)%360,gap=(p,q)=>Math.abs(((p-q+540)%360)-180);
/* cfg: crop (left and right edge of the pictures in the 16:9 frame), keep (sharp pictures on the graphics card), pack (packed in a worker), lanes, saveDraw (phones: the drawn picture stays) */
const TN=['day','gold','blue','night'];
/* mean colours of the four times: sky, building, ground. A time whose picture is still on the way is shown by tinting the one that is here */
const TONE={day:[[.454,.587,.73],[.464,.519,.573],[.425,.423,.413]],gold:[[.455,.58,.727],[.526,.533,.548],[.297,.276,.272]],blue:[[.175,.426,.673],[.43,.439,.499],[.433,.354,.3]],night:[[.049,.174,.326],[.183,.203,.26],[.437,.316,.215]]};
export function makeTower(cv,cfg){
 const gl=cv.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:!!cfg.saveDraw});if(!gl)throw Error('WebGL2');
 const bc=cfg.pack&&!cfg.astc&&gl.getExtension('EXT_texture_compression_bptc'),as=cfg.pack&&!bc&&gl.getExtension('WEBGL_compressed_texture_astc'),FMT=bc?{n:'bc7',e:bc.COMPRESSED_RGBA_BPTC_UNORM_EXT}:as?{n:'astc',e:as.COMPRESSED_RGBA_ASTC_4x4_KHR}:null;
 const TX={},DP=new Map,DB=new Map,DW=new Set,RG=[new Map,new Map],ST=new Map,RC=new WeakMap,[c0,c1]=cfg.crop,cw=c1-c0,G=cfg.grid??9,F=cfg.fine??3;
 const VS='#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}';
 const FS=`#version 300 es
 precision highp float;precision highp int;out vec4 o;uniform vec2 res;uniform vec4 fit,zoom;uniform vec3 e0,eA,eB,l0,lA,lB;/* fit: x,y,W,H of the 16:9 frame on the screen; l: focal length, horizon row, heading */
 uniform sampler2D a1,b1,dA,dB,gA,gB;uniform vec4 rA,rB,sA,sB;/* place of the picture in its texture, and of its range tile */uniform vec2 px,ds,lod;uniform float w,op;uniform int mode,steps;uniform vec3 t0,t1,t2;/* mode 0: the picture as it is, 1: between two pictures, 2: one picture moved to the camera */
 vec3 ray(vec2 u,vec3 l){float c=cos(l.z),s=sin(l.z),x=(u.x*4096.-2048.)/l.x,z=(l.y-245.-u.y*2304.)/l.x;return vec3(x*c-s,x*s+c,z);}
 vec2 cut(vec2 u){return vec2((u.x-${c0.toFixed(6)})/${cw.toFixed(6)},u.y);}
 /* Follows the line of sight through one picture, from near to far, until it meets a surface that this picture really shows. V: 20 m / distance.
    Back: place in the picture and V. sure: 1 seen, 0 hidden here (then the place that lies furthest back) */
 vec3 look(sampler2D t,sampler2D g,vec2 u,vec3 r,vec3 e,vec3 l,vec4 tile,out float sure){
  float c=cos(l.z),s=sin(l.z);vec3 d=(e0-e)/20.,O=vec3(r.x*c+r.y*s,r.y*c-r.x*s,r.z),K=vec3(d.x*c+d.y*s,d.y*c-d.x*s,d.z);
  #define PUT(V) float f=O.y+K.y*(V);vec2 q=vec2(.5+l.x*(O.x+K.x*(V))/(4096.*f),(l.y-245.-l.x*(O.z+K.z*(V))/f)/2304.);float h=textureLod(t,cut(q),0.).r,G=(V)/f-h;
  vec2 R=textureLod(g,tile.xy+clamp(cut(u),.001,.999)*tile.zw,0.).rg;float hi=(R.r*1.03+.006)*(O.y+K.y*R.r),lo=max(0.,R.g*.97-.006),P=hi,g0=1.,V=lo;vec3 back=vec3(u,9.);sure=0.;
  vec2 q1,q2;{PUT(hi) q1=cut(q);}{PUT(lo) q2=cut(q);}float n=clamp(ceil(length((q1-q2)*ds)*.8),1.,float(steps));
  for(float i=1.;i<=n;i+=1.){V=mix(hi,lo,i/n);PUT(V) if(h<back.z)back=vec3(q,h);
   if(G<=.002&&g0>0.){float x=P,y=V;vec3 z=vec3(q,V);float m=abs(G);for(int k=0;k<4;k++){float a=(x+y)*.5;PUT(a) if(G>0.)x=a;else y=a;if(abs(G)<=m){m=abs(G);z=vec3(q,a);}}
    if(m<.007*V+.004){vec2 k=cut(z.xy);sure=k.x>=0.&&k.x<=1.&&k.y<=1.?1.:0.;return z;}}
   g0=G;P=V;}
  return back;}
 vec3 pic(sampler2D t,vec2 u,vec4 r,float L){return textureLod(t,r.xy+clamp(cut(u),px,1.-px)*r.zw,L).rgb;}
 void main(){vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);p=(p-zoom.yz)/zoom.x;vec2 u=(p-fit.xy)/fit.zw;vec3 c;
  if(mode>0){vec3 r=ray(u,l0);float sa,sb=0.,k;vec3 A=look(dA,gA,u,r,eA,lA,sA,sa),B=vec3(u,9.);if(mode==1)B=look(dB,gB,u,r,eB,lB,sB,sb);else sa=1.;
   if(sa>.5&&sb>.5){float d=(B.z-A.z)/(.035*max(A.z,B.z)+.012);k=mix(w,step(0.,d),smoothstep(1.,1.6,abs(d)));}/* both see it: mixed. They see different things: the nearer one stands in front */
   else if(sa>.5)k=0.;else if(sb>.5)k=1.;else k=step(B.z,A.z);
   vec3 ca=k<1.?pic(a1,A.xy,rA,lod.x):vec3(0.),cb=k>0.?pic(b1,B.xy,rB,lod.y):vec3(0.);c=mix(ca,cb,k);
   if(sa<.5&&sb<.5){c=vec3(0.);for(int i=0;i<8;i++){float t=float(i)*.785,m=i%2==0?.0016:.0034;vec2 q=vec2(cos(t),sin(t)*1.78)*m;c+=mix(pic(a1,A.xy+q,rA,1.),pic(b1,B.xy+q,rB,1.),k)*.125;}}}
  else c=pic(a1,u,rA,lod.x);
  if(${cfg.free?'true':'false'}){/* the tower stands free: the sky goes on above the picture, the street ends in the dark of the page */if(u.y<.06){vec3 s=vec3(0.);for(int i=0;i<6;i++){vec2 q=vec2(${c0.toFixed(6)}+${cw.toFixed(6)}*(.1+.16*float(i)),.012);s+=mode==1?mix(pic(a1,q,rA,0.),pic(b1,q,rB,0.),w):pic(a1,q,rA,0.);}c=mix(s/6.,c,smoothstep(0.,.06,u.y));}if(u.y>1.)c=vec3(.047,.071,.114);}
  c*=mix(mix(t0,t1,smoothstep(.06,.34,u.y)),t2,smoothstep(.8,.95,u.y));o=vec4(c,op);}`;
 const sh=(t,s)=>{const q=gl.createShader(t);gl.shaderSource(q,s);gl.compileShader(q);return q},pr=gl.createProgram(),vs=sh(gl.VERTEX_SHADER,VS),fs=sh(gl.FRAGMENT_SHADER,FS);gl.attachShader(pr,vs);gl.attachShader(pr,fs);gl.linkProgram(pr);
 let L=null;const start=()=>{if(L)return;if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getShaderInfoLog(fs)||gl.getProgramInfoLog(pr));gl.useProgram(pr);L={};for(let i=0,n=gl.getProgramParameter(pr,gl.ACTIVE_UNIFORMS);i<n;i++){const q=gl.getActiveUniform(pr,i).name;L[q]=gl.getUniformLocation(pr,q)}['a1','b1','dA','dB','gA','gB'].forEach((n,i)=>gl.uniform1i(L[n],i));gl.bindVertexArray(gl.createVertexArray());gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)};
 const par=(near,mip)=>{for(const [k,v] of[[gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:near?gl.NEAREST:gl.LINEAR],[gl.TEXTURE_MAG_FILTER,near?gl.NEAREST:gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v)};
 const tex=(i,o={})=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);if(o.data)gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,1,1,0,gl.RED,gl.UNSIGNED_BYTE,o.data);else if(o.data2)gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,1,1,0,gl.RG,gl.UNSIGNED_BYTE,o.data2);else if(o.rg)gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,gl.RG,gl.UNSIGNED_BYTE,i);else if(o.r)gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,gl.RED,gl.UNSIGNED_BYTE,i);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,gl.RGB,gl.UNSIGNED_BYTE,i);if(o.mip)gl.generateMipmap(gl.TEXTURE_2D);par(o.r||o.rg||o.data||o.data2,o.mip);return t};
 const noDepth=tex(null,{data:new Uint8Array([66])}),noRange={t:tex(null,{data2:new Uint8Array([90,40])}),r:[0,0,1,1]},bind=(i,t)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t)},FULL=[0,0,1,1],ONE=[[1,1,1],[1,1,1],[1,1,1]];
 const set=n=>TX[n]??={all:null,T:new Map,B:new Map,wait:new Set,sharp:0,real:0};
 const up=[];   // finished work for the graphics card: {k: time, a: angle, f: does it}
 const packed=d=>{const t=gl.createTexture(),M=d.L.length;gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,t);d.L.forEach(([w,h,o,n],l)=>gl.compressedTexImage2D(gl.TEXTURE_2D,l,FMT.e,w,h,0,new Uint8Array(d.data,o,n)));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,M-1);par(false,M>1);RC.set(t,[0,0,d.w/d.W,d.h/d.H]);HT.set(t,d.h);return t};
 const keepStill=(id,t)=>{ST.set(id,t);for(const [q,o] of ST)if(ST.size>(cfg.stills??3)){gl.deleteTexture(o);ST.delete(q)}};
 const put=(n,a,t)=>{const S=set(n);S.wait.delete(a);const o=S.T.get(a);if(o)gl.deleteTexture(o);S.T.set(a,t)},putAll=(n,t,w,h)=>{const S=set(n);if(S.all)gl.deleteTexture(S.all);S.all=t;S.tw=w/8;S.th=h/5};
 /* the workers. J: what is on the way, by name */
 let KIT=null,lane=0;const LANES=cfg.lanes??2,J=new Map;
 const packOff=e=>{if(!KIT)return;KIT.forEach(k=>k.terminate());KIT=null;me.packed=false;me.format='none';plain();console.warn('tower: no packed pictures',e);for(const j of J.values())j.no(Error('get'));J.clear();for(const n in TX)TX[n].wait.clear()};
 /* without packing a picture needs four times the memory: fewer of them stay ready */
 const plain=()=>{if(cfg.pack){cfg.keep=Math.min(cfg.keep,cfg.id=='up'?14:9);if(cfg.plain)cfg.url=cfg.plain}};
 const ask=(k,u,f,o)=>{if(J.has(k))return J.get(k).p;const j={};j.p=new Promise((ok,no)=>{j.ok=ok;j.no=no});j.f=f;J.set(k,j);const q=/:(\d+)$/.exec(k);KIT[(q?q[1]/3:lane++)%KIT.length].postMessage({k,url:new URL(u,location.href).href,...o});return j.p};
 const start9=()=>{if(!FMT||!window.OffscreenCanvas||!window.Worker){plain();return}KIT=Array.from({length:cfg.kit??LANES},()=>new Worker(new URL('./pack.js',import.meta.url),{type:'module'}));let ups=0;const guard=setTimeout(()=>{if(!ups)packOff('no answer')},7000);
  const heard=({data:d})=>{if('up' in d){if(!d.up){clearTimeout(guard);packOff(d.err)}else{ups++;clearTimeout(guard);me.format=FMT.n+(d.up=='cpu'?' cpu':'')}return}const j=J.get(d.k);if(!j)return;J.delete(d.k);if(d.primed){j.ok();return}if(d.err){if(d.err=='dec'&&cfg.plain)cfg.url=cfg.plain;/* this browser does not know the small format */if(d.err!='get'&&d.err!='stop'&&d.err!='dec')packOff(d.err);j.no(Error(d.err));return}const[n,a]=d.k.split(':');up.push({n,a:a=='all'||a[0]=='s'?null:+a,all:a=='all',f:()=>j.f(d)});j.ok()/* the next file may come, also while this one waits for the finger */};
  KIT.forEach(k=>{k.onmessage=heard;k.onerror=e=>packOff(e.message);k.postMessage({fmt:FMT.n})})};
 const setP=(e,l,p)=>{gl.uniform3f(e,p.x,p.y,p.z);gl.uniform3f(l,p.f,p.hy,p.t)};
 const around=(a,s)=>{const i=Math.floor(a/s+1e-6),p=mod(i*s),w=a/s-i;return w<.004?[p,p,0]:w>.996?[mod(p+s),mod(p+s),0]:[p,mod((i+1)*s),w]};
 /* the two sharp neighbours: 3 degrees apart, or 9 where those are not here yet. Wider pairs would tear the building: then rather the small set */
 const dep=a=>!DB.size||DP.has(a),sharpPair=(n,a)=>{const S=TX[n];if(S)for(const s of S.all?[F,G]:[F,G,18,36]){const p=around(a,s);if(S.T.has(p[0])&&S.T.has(p[1])&&(p[0]==p[1]||dep(p[0])&&dep(p[1])))return p}return null};
 /* the distances of one angle, unpacked only when a picture of that angle is used */
 const deepen=a=>{const b=DB.get(a);if(!b||DW.has(a)||DP.get(a)?.of==b)return;DW.add(a);createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'}).then(q=>up.push({n:'*',a,deep:true,f:()=>{DW.delete(a);const t=tex(q,{r:1});t.of=b;DS=[q.width,q.height];if(DP.has(a))gl.deleteTexture(DP.get(a));DP.set(a,t);q.close();if(DB.get(a)!=b)deepen(a)}})).catch(()=>DW.delete(a))};
 const ok=(n,a)=>!!TX[n]&&(!!TX[n].all||!!sharpPair(n,a));
 function pass(p,ta,tb,ra,rb,op,small,tint,one){const both=p[0]!=p[1];if(op<.999){gl.enable(gl.BLEND)}else gl.disable(gl.BLEND);setP(L.eA,L.lA,pose(p[0]));if(both)setP(L.eB,L.lB,pose(p[1]));const s=p[2],T=tint??ONE;gl.uniform1f(L.w,s*s*(3-2*s));gl.uniform1i(L.mode,both?1:one?2:0);gl.uniform1i(L.steps,cfg.steps??28);{const m=RG[both&&mod(p[1]-p[0])>F?0:1],x=m.get(p[0])??RG[0].get(p[0])??noRange,y=m.get(p[1])??RG[0].get(p[1])??noRange,q=DP.size?DS:[1,1];gl.uniform4f(L.sA,...x.r);gl.uniform4f(L.sB,...y.r);gl.uniform2f(L.ds,...q);bind(4,x.t);bind(5,y.t)}gl.uniform2f(L.lod,lodOf(ta,small),lodOf(tb,small));gl.uniform1f(L.op,op);gl.uniform4f(L.rA,...ra);gl.uniform4f(L.rB,...rb);gl.uniform2f(L.px,small?.5/small[0]:.0006,small?.5/small[1]:.0006);gl.uniform3f(L.t0,...T[0]);gl.uniform3f(L.t1,...T[1]);gl.uniform3f(L.t2,...T[2]);bind(0,ta);bind(1,tb);bind(2,DP.get(p[0])??noDepth);bind(3,DP.get(p[1])??noDepth);gl.drawArrays(gl.TRIANGLES,0,3)}
 const tile=(a,S)=>{const k=Math.round(a/9)%40,r=RC.get(S.all)??FULL;return[(k%8)/8*r[2],Math.floor(k/8)/5*r[3],r[2]/8,r[3]/5]},rect=t=>RC.get(t)??FULL;
 const tone=(from,to)=>TONE[from].map((c,i)=>c.map((v,j)=>Math.min(1.8,TONE[to][i][j]/v)));
 /* everything that shows one time of day, with its share of the picture */
 function shares(out,n,a,w,dt,tint){const S=set(n),p=sharpPair(n,a);if(!tint){S.sharp=p?S.all&&S.seen?Math.min(1,S.sharp+.12*dt):1:0;S.seen=true}const s=p?tint?1:S.sharp:0;if(s<1&&S.all){const q=around(a,9);out.push({w:w*(1-s),v:0,go:op=>pass(q,S.all,S.all,tile(q[0],S),tile(q[1],S),op,[S.tw,S.th],tint)})}if(s>0)out.push({w:w*s,v:1,go:op=>{const A=S.T.get(p[0]),B=S.T.get(p[1]);pass(p,A,B,rect(A),rect(B),op,null,tint)}})}
 let DS=[1,1],FW=1;const HT=new WeakMap,lodOf=(t,small)=>small?0:Math.max(0,Math.log2((HT.get(t)??1)/FW)-.15);
 let FB=null;const half=(w,h)=>{if(FB&&FB.w==w&&FB.h==h)return FB;if(FB){gl.deleteFramebuffer(FB.f);gl.deleteRenderbuffer(FB.r)}const r=gl.createRenderbuffer(),f=gl.createFramebuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorage(gl.RENDERBUFFER,gl.RGBA8,w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,r);return FB={f,r,w,h}};
 const me={cfg,TX,packed:false,format:'none',stat:{draws:0,big:0,level:0},pose,
  /* the small set of one time */
  async sheet(n,u,get){if(set(n).all)return;if(KIT)return ask(n+':all',u,d=>putAll(n,packed(d),d.w,d.h),window.FIRST?.has(new URL(u,location.href).href)?{file:await get(u)}:{});const i=await createImageBitmap(await get(u));up.push({n,a:null,all:true,f:()=>{putAll(n,tex(i),i.width,i.height);i.close()}})},hasSheet:n=>!!TX[n]?.all,
  add(n,a,b){set(n).B.set(a,b)},blob:(n,a)=>!!TX[n]?.B.has(a),has:(n,a)=>!!TX[n]?.T.has(a),
  /* wide: distances for pictures 9 degrees apart, comes first. The second file is finer and has all angles */
  async depth(b,wide){const B=b,v=new DataView(b=await b.arrayBuffer()),n=v.getUint32(0,true);let o=4+n*8;for(let i=0;i<n;i++){/* a few at a time, the tower may be turning */if(i%6==5)await new Promise(r=>setTimeout(r,8));const a=v.getUint32(4+i*8,true),l=v.getUint32(8+i*8,true),q=B.slice(o,o+l,'image/webp');o+=l;if(a==9999){const i=await createImageBitmap(q,{colorSpaceConversion:'none',premultiplyAlpha:'none'});up.push({n:'*',a:null,deep:true,f:()=>{const t=tex(i,{rg:1}),R=Math.ceil((n-1)/12);for(let j=0;j<n-1;j++)RG[wide?0:1].set(v.getUint32(4+j*8,true),{t,r:[(j%12)/12,Math.floor(j/12)/R,1/12,1/R]});i.close()}});continue}DB.set(a,q);if(a%G==0||DP.has(a)||Object.values(TX).some(s=>s.T.has(a)||s.wait.has(a)))deepen(a)}me.deep=true;if(!wide)me.fine=true},
  can:(n,a)=>ok(n,mod(a)),sharp:(n,a)=>!!sharpPair(n,mod(a)),near:(n,a)=>{const S=TX[n],p=S&&around(mod(a),G);return!!p&&S.T.has(p[0])&&S.T.has(p[1])},count:n=>{const S=TX[n];if(!S)return 0;if(!me.packed)return S.B.size;let c=0;for(const k of S.T.keys())if(k%G==0)c++;for(const q of up)if(q.n==n&&q.a!==null&&q.a%G==0&&!S.T.has(q.a))c++;return c},
  /* memory: the round of the time on the slider stays whole. Of everything else the pictures nearest to this angle */
  tend(times,a,hand){a=mod(a);let all=0;for(const n in TX)all+=TX[n].T.size;const top=me.packed?360/G+(cfg.win??16)+(cfg.spare??20)+(hand?8:0):cfg.keep+6;
   while(all>top){let w=-1,x=null;for(const n in TX)for(const k of TX[n].T.keys()){const g=gap(k,a),mine=times.includes(n),s=g<5||me.packed&&mine&&k%G==0?-1:g+(mine||k%G?0:200);if(s>w){w=s;x=[n,k]}}if(!x)break;const S=TX[x[0]];gl.deleteTexture(S.T.get(x[1]));S.T.delete(x[1]);all--;if(x[1]%G&&DP.has(x[1])&&!Object.values(TX).some(q=>q.T.has(x[1]))){gl.deleteTexture(DP.get(x[1]));DP.delete(x[1])}}
   if(me.packed)return;let open=0;for(const n in TX)open+=TX[n].wait.size;for(const n in TX){const S=TX[n],main=times.includes(n),room=main?cfg.keep:2,L=[...S.B.keys()].filter(k=>!S.T.has(k)&&!S.wait.has(k)).sort((p,q)=>gap(p,a)-gap(q,a));for(const k of L){const g=gap(k,a);if(open>=(hand?1:2)||g>(hand?10:main?room*4.5:5))break;S.wait.add(k);open++;createImageBitmap(S.B.get(k)).then(i=>up.push({n,a:k,f:()=>{put(n,k,tex(i));i.close()}})).catch(()=>S.wait.delete(k))}}},
  fetch(n,a,u){const S=set(n);S.wait.add(a);deepen(a);return ask(n+':'+a,u,d=>put(n,a,packed(d)),{mip:cfg.mip,size:cfg.size}).catch(e=>{S.wait.delete(a);throw e})},/* a file for later: only loaded, not unpacked */prime:(n,a,u)=>KIT?ask('p'+n+':'+a,u,null,{prime:1}):Promise.resolve(),coming:(n,a)=>!!TX[n]?.wait.has(a),waiting:()=>J.size,stop(){KIT?.forEach(k=>k.postMessage({stop:1}))},lanes:LANES,
  still(id,u,get){const[n,g]=id.split(':');if(ST.has(id))return Promise.resolve();if(KIT)return ask(n+':s'+g,u,d=>keepStill(id,packed(d)),{mip:2});return get(u).then(b=>createImageBitmap(b)).then(i=>up.push({n,a:null,f:()=>{keepStill(id,tex(i));i.close()}}))},hasStill:id=>ST.has(id),
  /* hand: something moves. Then only the picture that is needed next */
  upload(max,hand,times,a){start();let c=0;while(up.length&&c<max){let i=0;if(hand){i=up.findIndex(q=>q.deep||times.includes(q.n)&&(q.all?!ok(q.n,mod(a)):q.a!==null&&gap(q.a,mod(a))<=(q.a%G?2*F+1:me.near(q.n,a)?G:2*G)));if(i<0)break}up.splice(i,1)[0].f();c++;me.stat.big++}return c},pending:()=>up.length,
  /* a: angle, q: two times and the mix, hi and hk: standing picture and its strength, f: place of the 16:9 frame, z: zoom, dt: for soft changes, scale: size of the drawing while it moves */
  draw(a,q,hi,hk,f,z,dt=1,scale=1){start();a=mod(a);const out=[],h=hi&&ST.get(hi),hn=h&&hi.split(':')[0],hg=h&&+hi.split(':')[1];let soft=false;
   for(const [n,w] of q.k>0?[[q.a,1-q.k],[q.b,q.k]]:[[q.a,1]]){const S=set(n),i=TN.indexOf(n),mine=!!sharpPair(n,a),others=mine&&S.real>=1?[]:TN.filter(t=>t!=n&&sharpPair(t,a)),here=mine||ok(n,a)&&!others.length,b=S.real<1||!here?(others.length?others:TN.filter(t=>t!=n&&ok(t,a))).sort((x,y)=>Math.abs(TN.indexOf(x)-i)-Math.abs(TN.indexOf(y)-i))[0]:null;
    S.real=here?b&&S.real<1?Math.min(1,S.real+.1*dt):1:0;let v=w*S.real,still=h&&hn==n?hk:0;if(S.real<1&&b){shares(out,b,a,w*(1-S.real),dt,tone(b,n));soft=true}if(here){if(still<1)shares(out,n,a,v*(1-still),dt);if(S.sharp<1&&sharpPair(n,a))soft=true}if(still>0){v=here?v:w;out.push({w:v*still,v:2,go:op=>pass([hg,hg,0],h,h,rect(h),rect(h),op,null,null,Math.abs(((a-hg+540)%360)-180)>.02)})}}
   if(!out.length)return false;const W=cv.width,H=cv.height,s=scale<.98?scale:1,w=Math.round(W*s),e=Math.round(H*s);if(s<1){const F=half(w,e);gl.bindFramebuffer(gl.FRAMEBUFFER,F.f)}
   gl.viewport(0,0,w,e);gl.uniform2f(L.res,w,e);FW=f.H*s;gl.uniform4f(L.fit,f.x*s,f.y*s,f.W*s,f.H*s);gl.uniform4f(L.zoom,z?z.k:1,z?z.x*s:0,z?z.y*s:0,0);setP(L.e0,L.l0,pose(a));
   let sum=0,lv=0;for(const x of out){sum+=x.w;if(x.w>.004){x.go(sum>0?x.w/sum:1);lv+=x.v*x.w}}me.stat.level=lv/(sum||1);
   if(s<1){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,FB.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null);gl.blitFramebuffer(0,0,w,e,0,0,W,H,gl.COLOR_BUFFER_BIT,gl.LINEAR);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
   me.stat.draws++;/* only until the canvas has taken over: is there really a picture on it? */if(me.check)probe(W,H);me.settled=!soft&&(!hi||hk>=1);return true},
  dispose(){KIT?.forEach(k=>k.terminate());for(const n in TX){for(const t of TX[n].T.values())gl.deleteTexture(t);if(TX[n].all)gl.deleteTexture(TX[n].all);delete TX[n]}for(const t of [...DP.values(),...ST.values()])gl.deleteTexture(t);DP.clear();ST.clear();gl.deleteProgram(pr)}};
 /* the check reads a few points of the picture, but never waits for the graphics card: the answer is collected some frames later */
 let PB=null;function probe(W,H){if(PB?.s){const r=gl.clientWaitSync(PB.s,0,0);if(r==gl.TIMEOUT_EXPIRED)return;gl.deleteSync(PB.s);PB.s=null;const d=new Uint8Array(20);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,PB.b);gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,d);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);let m=0;for(let i=0;i<20;i+=4)m+=d[i]+d[i+1]+d[i+2]>36?1:0;me.good=m>=3?me.good+1:0}
  if(!PB){PB={b:gl.createBuffer(),s:null};gl.bindBuffer(gl.PIXEL_PACK_BUFFER,PB.b);gl.bufferData(gl.PIXEL_PACK_BUFFER,20,gl.STREAM_READ)}else gl.bindBuffer(gl.PIXEL_PACK_BUFFER,PB.b);[[.5,.5],[.4,.6],[.6,.6],[.5,.7],[.1,.9]].forEach(([x,y],i)=>gl.readPixels(Math.round(W*x),Math.round(H*y),1,1,gl.RGBA,gl.UNSIGNED_BYTE,i*4));gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);PB.s=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush()}
 me.check=false;me.good=0;start9();me.packed=!!KIT;return me}
