/*! © 2026 EB Services. All rights reserved. No copying or reuse without written permission. See LICENSE. */
/* Worker: loads a picture and packs it for the graphics card, away from the page, so the tower keeps turning smoothly.
   Computers: BC7. Phones: ASTC 4x4. Both use one byte per pixel instead of four.
   With the picture come its smaller steps (mip), so fine lines stay calm when it is drawn smaller */
const VS='#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}';
const HEAD=`#version 300 es
 precision highp float;precision highp int;uniform sampler2D t;uniform int lv;out uvec4 o;
 void main(){ivec2 mx=textureSize(t,lv)-1;ivec2 b=ivec2(gl_FragCoord.xy)*4;vec3 c[16],m=vec3(0.);for(int i=0;i<16;i++){c[i]=texelFetch(t,min(b+ivec2(i&3,i>>2),mx),lv).rgb*255.;m+=c[i];}m/=16.;
  vec3 xx=vec3(0.),xy=vec3(0.);for(int i=0;i<16;i++){vec3 d=c[i]-m;xx+=d*d;xy+=d.xyz*d.yzx;}
  vec3 a=xx.x>xx.y?(xx.x>xx.z?vec3(xx.x,xy.x,xy.z):vec3(xy.z,xy.y,xx.z)):(xx.y>xx.z?vec3(xy.x,xx.y,xy.y):vec3(xy.z,xy.y,xx.z));a+=vec3(1e-4);
  for(int k=0;k<4;k++){a=vec3(dot(a,vec3(xx.x,xy.x,xy.z)),dot(a,vec3(xy.x,xx.y,xy.y)),dot(a,vec3(xy.z,xy.y,xx.z)));a/=max(max(abs(a.x),abs(a.y)),max(abs(a.z),1e-6));}a=normalize(a+1e-9);
  float lo=1e9,hi=-1e9;for(int i=0;i<16;i++){float v=dot(c[i]-m,a);lo=min(lo,v);hi=max(hi,v);}
`,BC7=`  vec3 A=clamp(m+a*lo,0.,255.),B=clamp(m+a*hi,0.,255.);ivec3 q0,q1;int p0=0,p1=0;float e0=1e9,e1=1e9;
  for(int k=0;k<2;k++){vec3 f=float(k)+vec3(0.);ivec3 u=ivec3(clamp(floor((A-f)*.5+.5),0.,127.)),v=ivec3(clamp(floor((B-f)*.5+.5),0.,127.));vec3 da=vec3(u*2+k)-A,db=vec3(v*2+k)-B;if(dot(da,da)<e0){e0=dot(da,da);q0=u;p0=k;}if(dot(db,db)<e1){e1=dot(db,db);q1=v;p1=k;}}
  vec3 E0=vec3(q0*2+p0),E1=vec3(q1*2+p1),D=E1-E0;float dd=max(dot(D,D),1e-3);int id[16];for(int i=0;i<16;i++)id[i]=int(clamp(floor(dot(c[i]-E0,D)/dd*15.+.5),0.,15.));
  if(id[0]>7){for(int i=0;i<16;i++)id[i]=15-id[i];ivec3 z=q0;q0=q1;q1=z;int y=p0;p0=p1;p1=y;}
  uvec3 u=uvec3(q0),v=uvec3(q1);uint w0=64u|u.r<<7|v.r<<14|u.g<<21|(v.g&15u)<<28,w1=v.g>>4|u.b<<3|v.b<<10|127u<<17|127u<<24|uint(p0)<<31,w2=uint(p1)|uint(id[0])<<1,w3=0u;for(int i=1;i<8;i++)w2|=uint(id[i])<<(i*4);for(int i=8;i<16;i++)w3|=uint(id[i])<<((i-8)*4);o=uvec4(w0,w1,w2,w3);}`;
/* ASTC: one line of colours per block, ends with 8 bits, 8 steps between them */
const ASTC=`  uvec3 u=uvec3(clamp(floor(m+a*lo+.5),0.,255.)),v=uvec3(clamp(floor(m+a*hi+.5),0.,255.));if(u.r+u.g+u.b>v.r+v.g+v.b){uvec3 z=u;u=v;v=z;}
  vec3 E0=vec3(u),D=vec3(v)-E0;float dd=max(dot(D,D),1e-3);uint w0=83u|8u<<13|u.r<<17|v.r<<25,w1=v.r>>7|u.g<<1|v.g<<9|u.b<<17|v.b<<25,w2=v.b>>7,w3=0u;
  for(int i=0;i<16;i++){uint k=uint(clamp(floor(dot(c[i]-E0,D)/dd*7.+.5),0.,7.));for(int j=0;j<3;j++)if(((k>>j)&1u)==1u){int q=127-3*i-j;if(q>95)w3|=1u<<(q-96);else w2|=1u<<(q-64);}}
  o=uvec4(w0,w1,w2,w3);}`;
let gl=null,LV=null,fmt='bc7',cpu=null,line=Promise.resolve(),stopped=0;const ON=new Set;
async function init(f){fmt=f;gl=new OffscreenCanvas(4,4).getContext('webgl2',{antialias:false});if(!gl){if(fmt!='astc')throw 'no gl';cpu=new OffscreenCanvas(4,4).getContext('2d',{willReadFrequently:true});if(!cpu)throw 'no canvas';return}
 const par=gl.getExtension('KHR_parallel_shader_compile'),mk=(t,s)=>{const q=gl.createShader(t);gl.shaderSource(q,s);gl.compileShader(q);return q},q=gl.createProgram();gl.attachShader(q,mk(gl.VERTEX_SHADER,VS));gl.attachShader(q,mk(gl.FRAGMENT_SHADER,HEAD+(fmt=='astc'?ASTC:BC7)));gl.linkProgram(q);
 /* wait for the shader without holding up the graphics card */
 if(par)while(!gl.getProgramParameter(q,par.COMPLETION_STATUS_KHR))await new Promise(r=>setTimeout(r,20));if(!gl.getProgramParameter(q,gl.LINK_STATUS))throw 'shader';gl.useProgram(q);LV=gl.getUniformLocation(q,'lv')}
/* one work place per picture size */
const place={};function room(W,H,M){return place[W+'x'+H+'x'+M]??=(()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,M,gl.RGBA8,W,H);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,M>1?gl.NEAREST_MIPMAP_NEAREST:gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);const o=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,o);gl.renderbufferStorage(gl.RENDERBUFFER,gl.RGBA32UI,W+3>>2,H+3>>2);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,o);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!=gl.FRAMEBUFFER_COMPLETE)throw 'frame';return{t,f}})()}
/* the same ASTC without a graphics card (older iPhones) */
function slow(i,W,H){const c=cpu.canvas;c.width=W;c.height=H;cpu.drawImage(i,0,0);const p=cpu.getImageData(0,0,W,H).data,w=W+3>>2,h=H+3>>2,out=new Uint32Array(w*h*4),R=new Float32Array(16),G=new Float32Array(16),B=new Float32Array(16);
 for(let y=0,n=0;y<h;y++)for(let x=0;x<w;x++,n+=4){let r=0,g=0,b=0;for(let k=0;k<16;k++){const q=(Math.min(H-1,y*4+(k>>2))*W+Math.min(W-1,x*4+(k&3)))*4;r+=R[k]=p[q];g+=G[k]=p[q+1];b+=B[k]=p[q+2]}r/=16;g/=16;b/=16;
  let rr=0,gg=0,bb=0,rg=0,rb=0,gb=0;for(let k=0;k<16;k++){const u=R[k]-r,v=G[k]-g,z=B[k]-b;rr+=u*u;gg+=v*v;bb+=z*z;rg+=u*v;rb+=u*z;gb+=v*z}
  let ax=rr+1e-4,ay=rg+1e-4,az=rb+1e-4;if(gg>rr&&gg>=bb){ax=rg;ay=gg+1e-4;az=gb}else if(bb>rr&&bb>gg){ax=rb;ay=gb;az=bb+1e-4}
  for(let k=0;k<3;k++){const u=ax*rr+ay*rg+az*rb,v=ax*rg+ay*gg+az*gb,z=ax*rb+ay*gb+az*bb,l=Math.max(Math.abs(u),Math.abs(v),Math.abs(z),1e-6);ax=u/l;ay=v/l;az=z/l}const l=Math.hypot(ax,ay,az)||1;ax/=l;ay/=l;az/=l;
  let lo=1e9,hi=-1e9;for(let k=0;k<16;k++){const v=(R[k]-r)*ax+(G[k]-g)*ay+(B[k]-b)*az;if(v<lo)lo=v;if(v>hi)hi=v}const q=(m,a,t)=>Math.max(0,Math.min(255,Math.round(m+a*t)));
  let u0=q(r,ax,lo),u1=q(g,ay,lo),u2=q(b,az,lo),v0=q(r,ax,hi),v1=q(g,ay,hi),v2=q(b,az,hi);if(u0+u1+u2>v0+v1+v2){[u0,v0]=[v0,u0];[u1,v1]=[v1,u1];[u2,v2]=[v2,u2]}
  const d0=v0-u0,d1=v1-u1,d2=v2-u2,dd=7/Math.max(d0*d0+d1*d1+d2*d2,1e-3);let w2=v2>>>7,w3=0;for(let k=0;k<16;k++){let t=Math.round(((R[k]-u0)*d0+(G[k]-u1)*d1+(B[k]-u2)*d2)*dd);t=t<0?0:t>7?7:t;for(let j=0;j<3;j++)if(t>>j&1){const e=127-3*k-j;if(e>95)w3|=1<<(e-96);else w2|=1<<(e-64)}}
  out[n]=83|8<<13|u0<<17|v0<<25;out[n+1]=v0>>>7|u1<<1|v1<<9|u2<<17|v2<<25;out[n+2]=w2;out[n+3]=w3}return out}
/* a weak connection: try three times */
const get=(u,s,k=0)=>fetch(u,{signal:s}).then(r=>{if(!r.ok)throw 'get';return r.blob()}).catch(e=>{if(s.aborted)throw 'stop';if(k>2)throw 'get';return new Promise(r=>setTimeout(r,400*3**k)).then(()=>get(u,s,k+1))});
/* files that will soon be needed wait here as they came, still small */
const PRE=new Map;
onmessage=({data:d})=>{if(d.fmt){line=init(d.fmt);line.then(()=>postMessage({up:cpu?'cpu':'gpu'}),e=>postMessage({up:0,err:String(e?.message??e)}));return}
 if(d.stop){for(const c of ON)c.abort();return}
 const c=new AbortController;ON.add(c);const file=d.file?Promise.resolve(d.file):PRE.has(d.url)?Promise.resolve(PRE.get(d.url)):get(d.url,c.signal);
 if(d.prime){file.then(b=>{ON.delete(c);if(PRE.size>200)PRE.delete(PRE.keys().next().value);PRE.set(d.url,b);postMessage({k:d.k,primed:1})},()=>{ON.delete(c);postMessage({k:d.k,err:'get'})});return}
 const img=file.catch(()=>{ON.delete(c);throw c.signal.aborted?'stop':'get'}).then(b=>{ON.delete(c);return(d.size?createImageBitmap(b,{resizeWidth:d.size[0],resizeHeight:d.size[1],resizeQuality:'high'}):createImageBitmap(b)).catch(()=>{throw 'dec'})});img.catch(()=>{});
 const work=async i=>{const w=i.width,h=i.height,W=w+3&~3,H=h+3&~3,M=cpu?1:d.mip??1,L=[];let a,n=0;for(let l=0;l<M;l++){const x=(W>>l)+3>>2,y=(H>>l)+3>>2;L.push([W>>l,H>>l,n*4,x*y*16,x,y]);n+=x*y*4}
  if(cpu)a=slow(i,w,h);else{const R=room(w,h,M);gl.bindTexture(gl.TEXTURE_2D,R.t);gl.bindFramebuffer(gl.FRAMEBUFFER,R.f);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,i);if(M>1)gl.generateMipmap(gl.TEXTURE_2D);a=new Uint32Array(n);
   L.forEach(([,,o,,x,y],l)=>{gl.viewport(0,0,x,y);gl.uniform1i(LV,l);gl.drawArrays(gl.TRIANGLES,0,3);gl.readPixels(0,0,x,y,gl.RGBA_INTEGER,gl.UNSIGNED_INT,a,o/4)});if(gl.getError())throw 'pack'}i.close();postMessage({k:d.k,w,h,W,H,L,data:a.buffer},[a.buffer])},bad=e=>postMessage({k:d.k,err:String(e?.message??e)});
 /* packed in the order they arrive: a slow file never holds up the others */
 img.then(i=>{line=line.then(()=>work(i)).catch(bad)},bad)};
