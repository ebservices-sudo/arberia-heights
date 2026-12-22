/* The turning tower, made of finished pictures. For any angle in between, the two neighbours are moved to the exact camera
   with the real distances of the scene, so there are no steps. Two sets of pictures per time of day:
   small: all 40 angles in one file, here within a second or two, so the tower always turns and the slider always answers
   sharp: single pictures, nearest to the finger first. They fade in over the small ones. Nothing ever waits for a download. */
export function pose(angle){const a=(((angle+180)%360)+360)%360-180,u=Math.min(1,Math.abs(a)/95),s=u*u*(3-2*u),t=angle*Math.PI/180,c=Math.cos(t),n=Math.sin(t),X=-13.9,Y=-75.5;return{x:X*c-Y*n,y:X*n+Y*c,z:3.05+16.95*s,f:1760-270*s,hy:2402-612*s,t}}
export const mod=a=>((a%360)+360)%360,gap=(p,q)=>Math.abs(((p-q+540)%360)-180);
/* cfg: crop (left and right edge of the pictures in the 16:9 frame), step (degrees between sharp pictures), keep (how many stay on the graphics card), size (decoded size or null), pack (BC7 on computers) */
export function makeTower(cv,cfg){
 const gl=cv.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});if(!gl)throw Error('WebGL2');
 const BC=cfg.pack&&gl.getExtension('EXT_texture_compression_bptc'),TX={},DP=new Map,ST=new Map,[c0,c1]=cfg.crop,cw=c1-c0,BIG=gl.getParameter(gl.MAX_TEXTURE_SIZE);
 const VS='#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}';
 const FS=`#version 300 es
 precision highp float;out vec4 o;uniform vec2 res;uniform vec4 fit,zoom;uniform vec3 e0,eA,eB,l0,lA,lB;/* fit: x,y,W,H of the 16:9 frame on the screen; l: focal length, horizon row, heading */
 uniform sampler2D a1,b1,dA,dB;uniform vec4 rA,rB;/* place of the picture in its texture */uniform vec2 px;uniform float w,op;uniform bool both;
 vec3 ray(vec2 u,vec3 l){float c=cos(l.z),s=sin(l.z),x=(u.x*4096.-2048.)/l.x,z=(l.y-245.-u.y*2304.)/l.x;return vec3(x*c-s,x*s+c,z);}
 vec2 see(vec3 P,vec3 e,vec3 l){vec3 d=P-e;float c=cos(l.z),s=sin(l.z),f=max(.5,d.y*c-d.x*s);return vec2((2048.+l.x*(d.x*c+d.y*s)/f)/4096.,(l.y-l.x*d.z/f-245.)/2304.);}
 vec2 cut(vec2 u){return vec2((u.x-${c0.toFixed(6)})/${cw.toFixed(6)},u.y);}
 float far(sampler2D t,vec2 u){return 20./max(texture(t,cut(u)).r,.025);}
 vec2 find(sampler2D t,vec2 u,vec3 e,vec3 l,out float bad){vec3 r=ray(u,l0);vec2 q=u;float c=cos(l0.z),s=sin(l0.z),z=0.;for(int i=0;i<5;i++){float d=far(t,q);vec3 P=e+ray(q,l)*d-e0;z=max(4.,P.y*c-P.x*s);q=see(e0+r*z,e,l);}
  vec3 P=e+ray(q,l)*far(t,q);vec2 v=see(P,e0,l0);bad=length((v-u)*vec2(16.,9.))*90.;return q;}
 vec3 pic(sampler2D t,vec2 u,vec4 r){return texture(t,r.xy+clamp(cut(u),px,1.-px)*r.zw).rgb;}
 float out1(vec2 u){vec2 q=cut(u);return any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(1.)))?.01:1.;}
 void main(){vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);p=(p-zoom.yz)/zoom.x;vec2 u=(p-fit.xy)/fit.zw;vec3 c;
  if(both){float ba,bb;vec2 qa=find(dA,u,eA,lA,ba),qb=find(dB,u,eB,lB,bb);float ka=((1.-w)/(1.+ba*ba*.35)+1e-4)*out1(qa),kb=(w/(1.+bb*bb*.35)+1e-4)*out1(qb);c=mix(pic(a1,qa,rA),pic(b1,qb,rB),kb/(ka+kb));}
  else c=pic(a1,u,rA);o=vec4(c,op);}`;
 const sh=(t,s)=>{const q=gl.createShader(t);gl.shaderSource(q,s);gl.compileShader(q);return q},pr=gl.createProgram(),vs=sh(gl.VERTEX_SHADER,VS),fs=sh(gl.FRAGMENT_SHADER,FS);gl.attachShader(pr,vs);gl.attachShader(pr,fs);gl.linkProgram(pr);
 let L=null;const start=()=>{if(L)return;if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getShaderInfoLog(fs)||gl.getProgramInfoLog(pr));gl.useProgram(pr);L={};for(let i=0,n=gl.getProgramParameter(pr,gl.ACTIVE_UNIFORMS);i<n;i++){const q=gl.getActiveUniform(pr,i).name;L[q]=gl.getUniformLocation(pr,q)}['a1','b1','dA','dB'].forEach((n,i)=>gl.uniform1i(L[n],i));gl.bindVertexArray(gl.createVertexArray());gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)};
 const par=(near,mip)=>{for(const [k,v] of[[gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:near?gl.NEAREST:gl.LINEAR],[gl.TEXTURE_MAG_FILTER,near?gl.NEAREST:gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v)};
 const tex=(i,o={})=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);if(o.data)gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,1,1,0,gl.RED,gl.UNSIGNED_BYTE,o.data);else if(o.r)gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,gl.RED,gl.UNSIGNED_BYTE,i);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,gl.RGB,gl.UNSIGNED_BYTE,i);if(o.mip)gl.generateMipmap(gl.TEXTURE_2D);par(o.r||o.data,o.mip);return t};
 const noDepth=tex(null,{data:new Uint8Array([66])}),bind=(i,t)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t)},FULL=[0,0,1,1];
 const set=n=>TX[n]??={all:null,T:new Map,B:new Map,wait:new Set,fade:0,pk:''};
 const bits=b=>createImageBitmap(b,cfg.size?{resizeWidth:cfg.size[0],resizeHeight:cfg.size[1],resizeQuality:'medium'}:{});
 const up=[];   // finished work for the graphics card: at most one big picture per frame
 /* computers: pictures are packed (BC7, a quarter of the memory) in a worker, so all angles can stay sharp */
 let KIT=null,busy=0,lane=0;const LANES=cfg.pack?Math.max(1,Math.min(4,(navigator.hardwareConcurrency??4)>>1)):1,send=m=>KIT[lane++%LANES].postMessage(m);const LATE=new Set;
 const packOff=e=>{KIT?.forEach(k=>k.terminate());KIT=null;me.packed=false;plain();console.warn('tower: no packed pictures',e);for(const n in TX)TX[n].wait.clear()};
 /* without packing a picture needs four times the memory: fewer of them stay ready, and as webp, which every browser knows */
 const plain=()=>{if(!cfg.pack)return;cfg.keep=9;cfg.other=2;if(cfg.plain)cfg.url=cfg.plain};
 if(!BC||!window.OffscreenCanvas)plain();else{KIT=Array.from({length:LANES},()=>new Worker(new URL('../../3d/pack.js',import.meta.url),{type:'module'}));const heard=({data:d})=>{if(d.id){LATE.delete(d.id)}else busy--;if(d.err){if(d.err!='get')packOff(d.err);else if(!d.id)set(d.n).wait.delete(d.a);return}up.push(()=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,t);gl.compressedTexImage2D(gl.TEXTURE_2D,0,BC.COMPRESSED_RGBA_BPTC_UNORM_EXT,d.W,d.H,0,new Uint8Array(d.data));par();if(d.id)keepStill(d.id,t);else put(d.n,d.a,t)})};KIT.forEach(k=>{k.onmessage=heard;k.onerror=e=>packOff(e.message)})}
 const keepStill=(id,t)=>{ST.set(id,t);for(const [q,o] of ST)if(ST.size>3){gl.deleteTexture(o);ST.delete(q)}};
 function put(n,a,t){const S=set(n);S.wait.delete(a);const o=S.T.get(a);if(o)gl.deleteTexture(o);S.T.set(a,t)}
 const setP=(e,l,p)=>{gl.uniform3f(e,p.x,p.y,p.z);gl.uniform3f(l,p.f,p.hy,p.t)};
 /* the two sharp neighbours, only if both are there; the two small ones */
 const around=(a,s)=>{const i=Math.floor(a/s+1e-6),p=mod(i*s),w=a/s-i;return w<.004?[p,p,0]:[p,mod((i+1)*s),w]};
 const sharpPair=(n,a)=>{const S=TX[n];if(!S)return null;const p=around(a,cfg.step);if(S.T.has(p[0])&&S.T.has(p[1]))return p;/* while it loads: a wider pair */const q=around(a,cfg.wide);return S.T.has(q[0])&&S.T.has(q[1])?q:null};
 /* phones: a light middle step, every 9 degrees. Its set has the name of the time with ~ */
 const midPair=(n,a)=>{const S=TX[n+'~'];if(!S)return null;const q=around(a,9);return S.T.has(q[0])&&S.T.has(q[1])?q:null};
 function pass(p,ta,tb,ra,rb,op,small){const both=p[0]!=p[1];if(op<1)gl.enable(gl.BLEND);else gl.disable(gl.BLEND);setP(L.eA,L.lA,pose(p[0]));if(both)setP(L.eB,L.lB,pose(p[1]));const s=p[2];gl.uniform1f(L.w,s*s*(3-2*s));gl.uniform1i(L.both,both?1:0);gl.uniform1f(L.op,op);gl.uniform4f(L.rA,...ra);gl.uniform4f(L.rB,...rb);gl.uniform2f(L.px,small?.5/small[0]:0,small?.5/small[1]:0);bind(0,ta);bind(1,tb);bind(2,DP.get(p[0])??noDepth);bind(3,DP.get(p[1])??noDepth);gl.drawArrays(gl.TRIANGLES,0,3)}
 const tile=a=>{const k=Math.round(a/9)%40;return[(k%8)/8,Math.floor(k/8)/5,1/8,1/5]};
 function level(n,a,op1,op2){const S=set(n);if(op1>0){const p=around(a,9),m=midPair(n,a),M=m&&TX[n+'~'].T,full=m&&(S.fm>=1||op1<1||!S.all);if(!full&&S.all)pass(p,S.all,S.all,tile(p[0]),tile(p[1]),op1,[S.tw,S.th]);if(m)pass(m,M.get(m[0]),M.get(m[1]),FULL,FULL,full?op1:S.fm)}if(op2>0){const p=sharpPair(n,a);pass(p,S.T.get(p[0]),S.T.get(p[1]),FULL,FULL,op2)}}
 const me={cfg,TX,packed:!!KIT,stat:{draws:0,big:0},pose,
  sheet:async(n,b,mini=false)=>{const S=set(n),i=await createImageBitmap(b);if(mini&&S.all){i.close();return}up.unshift(()=>{if(S.all)gl.deleteTexture(S.all);S.all=tex(i,{});S.tw=i.width/8;S.th=i.height/5;i.close()})},hasSheet:n=>!!TX[n]?.all,
  add(n,a,b){set(n).B.set(a,b)},blob:(n,a)=>!!TX[n]?.B.has(a),has:(n,a)=>!!TX[n]?.T.has(a),
  async depth(b,deg=1,over=false){const v=new DataView(b=await b.arrayBuffer()),n=v.getUint32(0,true);let o=4+n*8;for(let i=0;i<n;i++){const a=v.getUint32(4+i*8,true),l=v.getUint32(8+i*8,true),k=a/deg,q=await createImageBitmap(new Blob([new Uint8Array(b,o,l)],{type:'image/webp'}),{colorSpaceConversion:'none',premultiplyAlpha:'none'});o+=l;if(DP.has(k)){if(over){gl.deleteTexture(DP.get(k));DP.delete(k)}else{q.close();continue}}DP.set(k,tex(q,{r:1}));q.close();if(i%8==7)await new Promise(r=>setTimeout(r,0))}},
  can:(n,a)=>!!TX[n]?.all||!!sharpPair(n,mod(a))||!!midPair(n,mod(a)),mid:(n,a)=>!!midPair(n,mod(a)),sharp:(n,a)=>!!sharpPair(n,mod(a)),
  /* which pictures should be on the graphics card: near the angle, more of them in the direction it turns */
  tend(times,a,dir=0){a=mod(a);const D=k=>{const d=((k-a+540)%360)-180;return Math.abs(d)*(d*dir<0?1.9:1)};let open=0;for(const n in TX)open+=TX[n].wait.size;
   for(const n in TX){const S=TX[n],md=n.endsWith('~'),main=times.includes(md?n.slice(0,-1):n),room=md?main?10:1:main?Math.max(3,Math.floor(cfg.keep/times.length)):cfg.other??3;if(S.T.size>room){const L=[...S.T.keys()].sort((p,q)=>D(q)-D(p));while(S.T.size>room){const k=L.shift();gl.deleteTexture(S.T.get(k));S.T.delete(k)}}
    if(!me.packed&&open<3){const L=[...S.B.keys()].filter(k=>!S.T.has(k)&&!S.wait.has(k)).sort((p,q)=>D(p)-D(q)),have=[...S.T.keys()].map(D),worst=S.T.size+S.wait.size>=room?Math.max(0,...have):1e9;for(const k of L){if(open>=3||S.wait.size&&!main)break;if(D(k)>=worst||S.T.size+S.wait.size>=room+1)break;if(D(k)>room*(md?9:cfg.step))break;S.wait.add(k);open++;bits(S.B.get(k)).then(i=>up.push(()=>{S.wait.delete(k);put(n,k,tex(i));i.close()})).catch(()=>S.wait.delete(k))}}}},
  /* computers with packed pictures: the next one to fetch */
  next(n,a){const S=set(n);let b=null,d=999;for(let k=0;k<360;k+=cfg.step){if(S.T.has(k)||S.wait.has(k))continue;const g=gap(k,a);if(g<d){d=g;b=k}}return d>cfg.keep*cfg.step/2?null:b},
  fetch(n,a,u){set(n).wait.add(a);busy++;send({n,a,url:new URL(u,location.href).href})},waiting:()=>busy,coming:(n,a)=>!!TX[n]?.wait.has(a),lanes:LANES,
  still(id,u,get){if(ST.has(id)||LATE.has(id))return;LATE.add(id);if(KIT)send({id,url:new URL(u,location.href).href});else get(u).then(b=>createImageBitmap(b)).then(i=>up.push(()=>{keepStill(id,tex(i,{mip:1}));i.close()})).finally(()=>LATE.delete(id))},hasStill:id=>ST.has(id),
  upload(max=1){let c=0;start();while(up.length&&c<max){up.shift()();c++;me.stat.big++}return c},
  /* a: angle, na, nb, k: times of day, hi: standing picture and its strength, f: place of the 16:9 frame, z: zoom, dt: for the fade from small to sharp */
  draw(a,na,nb,k,hi,hk,f,z,dt=1){start();a=mod(a);const A=set(na),B=k>0?set(nb):null,ok=(S,n)=>S.all||sharpPair(n,a)||midPair(n,a);if(!ok(A,na)&&!(hi&&ST.has(hi)))return false;const two=B&&ok(B,nb)?k:0;
   for(const [S,n] of two?[[A,na],[B,nb]]:[[A,na]])S.fm=midPair(n,a)?Math.min(1,(S.fm||0)+.2*dt):0,S.fade=sharpPair(n,a)?S.all?Math.min(1,S.fade+.16*dt):1:0;
   gl.viewport(0,0,cv.width,cv.height);gl.uniform2f(L.res,cv.width,cv.height);gl.uniform4f(L.fit,f.x,f.y,f.W,f.H);gl.uniform4f(L.zoom,z?z.k:1,z?z.x:0,z?z.y:0,0);setP(L.e0,L.l0,pose(a));
   const h=hi&&ST.get(hi);if(!(h&&hk>=1)&&ok(A,na))level(na,a,A.fade<1?1:0,A.fade);if(two){const fb=B.fade,a2=two*fb,a1=fb<1?1-(1-two)/(1-a2):0;level(nb,a,a1,a2)}
   if(h&&hk>0)pass([+hi.split(':')[1],+hi.split(':')[1],0],h,h,FULL,FULL,two?hk*(1-two):hk);me.stat.draws++;me.settled=(A.fade>=1||h&&hk>=1)&&(!two||B.fade>=1);return true},
  dispose(){KIT?.forEach(k=>k.terminate());for(const n in TX){for(const t of TX[n].T.values())gl.deleteTexture(t);if(TX[n].all)gl.deleteTexture(TX[n].all);delete TX[n]}for(const t of [...DP.values(),...ST.values()])gl.deleteTexture(t);DP.clear();ST.clear();gl.deleteProgram(pr)}};
 return me}
