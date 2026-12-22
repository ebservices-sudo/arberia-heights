/* Worker: loads a picture and packs it for the graphics card (BC7, one byte per pixel), away from the page, so the tower keeps turning smoothly */
const gl=new OffscreenCanvas(4,4).getContext('webgl2',{antialias:false}),VS='#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}';
const FE=`#version 300 es
 precision highp float;precision highp int;uniform sampler2D t;out uvec4 o;
 void main(){ivec2 b=ivec2(gl_FragCoord.xy)*4;vec3 c[16],m=vec3(0.);for(int i=0;i<16;i++){c[i]=texelFetch(t,b+ivec2(i&3,i>>2),0).rgb*255.;m+=c[i];}m/=16.;
  vec3 xx=vec3(0.),xy=vec3(0.);for(int i=0;i<16;i++){vec3 d=c[i]-m;xx+=d*d;xy+=d.xyz*d.yzx;}
  vec3 a=xx.x>xx.y?(xx.x>xx.z?vec3(xx.x,xy.x,xy.z):vec3(xy.z,xy.y,xx.z)):(xx.y>xx.z?vec3(xy.x,xx.y,xy.y):vec3(xy.z,xy.y,xx.z));a+=vec3(1e-4);
  for(int k=0;k<4;k++){a=vec3(dot(a,vec3(xx.x,xy.x,xy.z)),dot(a,vec3(xy.x,xx.y,xy.y)),dot(a,vec3(xy.z,xy.y,xx.z)));a/=max(max(abs(a.x),abs(a.y)),max(abs(a.z),1e-6));}a=normalize(a+1e-9);
  float lo=1e9,hi=-1e9;for(int i=0;i<16;i++){float v=dot(c[i]-m,a);lo=min(lo,v);hi=max(hi,v);}
  vec3 A=clamp(m+a*lo,0.,255.),B=clamp(m+a*hi,0.,255.);ivec3 q0,q1;int p0=0,p1=0;float e0=1e9,e1=1e9;
  for(int k=0;k<2;k++){vec3 f=float(k)+vec3(0.);ivec3 u=ivec3(clamp(floor((A-f)*.5+.5),0.,127.)),v=ivec3(clamp(floor((B-f)*.5+.5),0.,127.));vec3 da=vec3(u*2+k)-A,db=vec3(v*2+k)-B;if(dot(da,da)<e0){e0=dot(da,da);q0=u;p0=k;}if(dot(db,db)<e1){e1=dot(db,db);q1=v;p1=k;}}
  vec3 E0=vec3(q0*2+p0),E1=vec3(q1*2+p1),D=E1-E0;float dd=max(dot(D,D),1e-3);int id[16];for(int i=0;i<16;i++)id[i]=int(clamp(floor(dot(c[i]-E0,D)/dd*15.+.5),0.,15.));
  if(id[0]>7){for(int i=0;i<16;i++)id[i]=15-id[i];ivec3 z=q0;q0=q1;q1=z;int y=p0;p0=p1;p1=y;}
  uvec3 u=uvec3(q0),v=uvec3(q1);uint w0=64u|u.r<<7|v.r<<14|u.g<<21|(v.g&15u)<<28,w1=v.g>>4|u.b<<3|v.b<<10|127u<<17|127u<<24|uint(p0)<<31,w2=uint(p1)|uint(id[0])<<1,w3=0u;for(int i=1;i<8;i++)w2|=uint(id[i])<<(i*4);for(int i=8;i<16;i++)w3|=uint(id[i])<<((i-8)*4);o=uvec4(w0,w1,w2,w3);}`;
const par=gl.getExtension('KHR_parallel_shader_compile'),mk=(t,s)=>{const q=gl.createShader(t);gl.shaderSource(q,s);gl.compileShader(q);return q},q=gl.createProgram();gl.attachShader(q,mk(gl.VERTEX_SHADER,VS));gl.attachShader(q,mk(gl.FRAGMENT_SHADER,FE));gl.linkProgram(q);
/* wait for the shader without holding up the graphics card */
let line=(async()=>{if(par)while(!gl.getProgramParameter(q,par.COMPLETION_STATUS_KHR))await new Promise(r=>setTimeout(r,20));if(!gl.getProgramParameter(q,gl.LINK_STATUS))throw 'shader';gl.useProgram(q)})();
/* one work place per picture size: 2560 for turning, 3840 for standing still */
const place={};function room(W,H){return place[W]??=(()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,W,H);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);const o=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,o);gl.renderbufferStorage(gl.RENDERBUFFER,gl.RGBA32UI,W/4,H/4);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,o);return{t,f}})()}
/* a weak connection: try three times */
const get=(u,k=0)=>fetch(u).then(r=>{if(!r.ok)throw 'get';return r.blob()}).catch(e=>{if(k>2)throw 'get';return new Promise(r=>setTimeout(r,400*3**k)).then(()=>get(u,k+1))});
onmessage=({data:d})=>{const img=get(d.url).then(b=>createImageBitmap(b));img.catch(()=>{});
 line=line.then(async()=>{const i=await img.catch(()=>{throw 'get'}),W=i.width,H=i.height,R=room(W,H);gl.bindTexture(gl.TEXTURE_2D,R.t);gl.bindFramebuffer(gl.FRAMEBUFFER,R.f);gl.viewport(0,0,W/4,H/4);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,i);i.close();gl.drawArrays(gl.TRIANGLES,0,3);
  const a=new Uint32Array(W*H/4);gl.readPixels(0,0,W/4,H/4,gl.RGBA_INTEGER,gl.UNSIGNED_INT,a);if(gl.getError())throw 'pack';postMessage({n:d.n,a:d.a,id:d.id,W,H,data:a.buffer},[a.buffer])}).catch(e=>postMessage({n:d.n,a:d.a,id:d.id,err:String(e?.message??e)}))};
