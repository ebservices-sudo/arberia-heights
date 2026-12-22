/* the camera of every picture, the same formula as in Blender  */
export function pose(angle){const a=(((angle+180)%360)+360)%360-180,u=Math.min(1,Math.abs(a)/95),s=u*u*(3-2*u),t=angle*Math.PI/180,c=Math.cos(t),n=Math.sin(t),X=-13.9,Y=-75.5;return{x:X*c-Y*n,y:X*n+Y*c,z:3.05+16.95*s,f:1760-270*s,hy:2402-612*s,t}}
/* The turning tower. 120 rendered pictures (every 3 degrees) stay ready on the graphics card. For any angle in between,
   the two neighbours are moved to the exact camera with the real distances of the scene (depth.bin), so there are no steps. */
export function makeTower(cv,{F,mob}){
 const gl=cv.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});if(!gl)throw Error('WebGL2');
 const RAM=navigator.deviceMemory??8,W=mob?RAM>=4?1280:960:1440,H=W*9/16,BC=!mob&&RAM>=4&&!navigator.connection?.saveData&&gl.getExtension('EXT_texture_compression_bptc'),mod=a=>((a%360)+360)%360,TX={},DP=new Map,ST=new Map,up=[],LIST=F.m.filter(a=>!mob||a%6==0);
 const VS='#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}';
 const FS=`#version 300 es
 precision highp float;out vec4 o;uniform vec2 res;uniform vec4 fit,zoom;/* fit: x,y,W,H of the picture on the screen */uniform vec3 e0,eA,eB;uniform vec3 l0,lA,lB;/* focal length, horizon row, heading */
 uniform sampler2D a1,b1,a2,b2,dA,dB,hi;uniform float w,mixT,hiK;uniform bool two,both;
 vec3 ray(vec2 u,vec3 l){float c=cos(l.z),s=sin(l.z),x=(u.x*4096.-2048.)/l.x,z=(l.y-245.-u.y*2304.)/l.x;return vec3(x*c-s,x*s+c,z);}
 vec2 see(vec3 P,vec3 e,vec3 l){vec3 d=P-e;float c=cos(l.z),s=sin(l.z),f=max(.5,d.y*c-d.x*s);return vec2((2048.+l.x*(d.x*c+d.y*s)/f)/4096.,(l.y-l.x*d.z/f-245.)/2304.);}
 float far(sampler2D t,vec2 u){return 20./max(texture(t,u).r,.025);}
 /* where does this screen point lie in the neighbour picture? its distance there tells how far to move */
 vec2 find(sampler2D t,vec2 u,vec3 e,vec3 l,out float bad){vec3 r=ray(u,l0);vec2 q=u;float c=cos(l0.z),s=sin(l0.z),z=0.;for(int i=0;i<5;i++){float d=far(t,q);vec3 P=e+ray(q,l)*d-e0;z=max(4.,P.y*c-P.x*s);q=see(e0+r*z,e,l);}
  vec3 P=e+ray(q,l)*far(t,q);vec2 v=see(P,e0,l0);bad=length((v-u)*vec2(16.,9.))*(${W}./16.);return q;}
 void main(){vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);p=(p-zoom.yz)/zoom.x;vec2 u=(p-fit.xy)/fit.zw;vec3 c;
  if(both){float ba,bb;vec2 qa=find(dA,u,eA,lA,ba),qb=find(dB,u,eB,lB,bb);float ka=(1.-w)/(1.+ba*ba*.35)+1e-4,kb=w/(1.+bb*bb*.35)+1e-4;if(any(lessThan(qa,vec2(0.)))||any(greaterThan(qa,vec2(1.))))ka*=.01;if(any(lessThan(qb,vec2(0.)))||any(greaterThan(qb,vec2(1.))))kb*=.01;float k=kb/(ka+kb);
   c=mix(texture(a1,qa).rgb,texture(b1,qb).rgb,k);if(two)c=mix(c,mix(texture(a2,qa).rgb,texture(b2,qb).rgb,k),mixT);}
  else{c=texture(a1,u).rgb;if(two)c=mix(c,texture(a2,u).rgb,mixT);}
  if(hiK>0.)c=mix(c,texture(hi,u).rgb,hiK);o=vec4(c,1.);}`;
 const sh=(t,s)=>{const q=gl.createShader(t);gl.shaderSource(q,s);gl.compileShader(q);if(!gl.getShaderParameter(q,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(q));return q},pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);const L={};for(let i=0,n=gl.getProgramParameter(pr,gl.ACTIVE_UNIFORMS);i<n;i++){const q=gl.getActiveUniform(pr,i).name;L[q]=gl.getUniformLocation(pr,q)}
 ['a1','b1','a2','b2','dA','dB','hi'].forEach((n,i)=>gl.uniform1i(L[n],i));gl.bindVertexArray(gl.createVertexArray());
 const tex=(i,o={})=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);if(o.data)gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,o.w,o.h,0,gl.RED,gl.UNSIGNED_BYTE,o.data);else if(o.r)gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,gl.RED,gl.UNSIGNED_BYTE,i);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,gl.RGB,gl.UNSIGNED_BYTE,i);
  if(o.mip)gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,o.mip?gl.LINEAR_MIPMAP_LINEAR:o.r||o.data?gl.NEAREST:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,o.r||o.data?gl.NEAREST:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t};
 const noDepth=tex(null,{data:new Uint8Array([66]),w:1,h:1}),black=tex(null,{data:new Uint8Array([0]),w:1,h:1});
 const bind=(i,t)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t)};
 const set=n=>TX[n]??={T:new Map,B:new Map,M:new Set,ask:new Set,wait:new Set,full:false};
 /* the 2560 pictures are packed on the graphics card (BC7, a quarter of the memory), so all 120 stay there and the tower is sharp while it turns */
 let sharp=!!BC,KIT=null,busy=0;const got=[],cost=[];
 function stopSharp(e){sharp=false;got.length=0;KIT?.terminate();console.warn('tower: stays at '+W,e)}
 const asked=new Set;
 if(sharp){KIT=new Worker(new URL('./pack.js',import.meta.url),{type:'module'});KIT.onerror=e=>stopSharp(e.message);KIT.onmessage=({data:d})=>{if(d.id)asked.delete(d.id);else busy--;if(d.err){if(!d.id)set(d.n).ask.delete(d.a);if(d.err!='get')stopSharp(d.err);return}d.id?got.unshift(d):got.push(d)}}
 const abs=u=>new URL(u,location.href).href,fetchSharp=(n,a,url)=>{if(sharp){busy++;KIT.postMessage({n,a,url:abs(url)})}},fetchStill=(id,url)=>{if(!asked.has(id)){asked.add(id);KIT.postMessage({id,url:abs(url)})}};
 const room4=()=>{for(const [q,t] of ST)if(ST.size>2){gl.deleteTexture(t);ST.delete(q)}};
 /* one finished picture goes to the graphics card; it replaces the small one of the same angle */
 function stepSharp(){const d=got.shift();if(!d)return 0;const S=d.id?null:set(d.n);if(S){S.ask.delete(d.a);if(!S.full||S.M.has(d.a))return 0}const t0=performance.now(),t=gl.createTexture();gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,t);gl.compressedTexImage2D(gl.TEXTURE_2D,0,BC.COMPRESSED_RGBA_BPTC_UNORM_EXT,d.W,d.H,0,new Uint8Array(d.data));
  for(const [k,v] of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  if(d.id){room4();ST.set(d.id,t);return 1}
  const o=S.T.get(d.a);if(o)gl.deleteTexture(o);S.T.set(d.a,t);S.M.add(d.a);cost.push(performance.now()-t0);return 1}
 /* the two loaded neighbours of an angle */
 function pair(n,a){const T=set(n).T;if(!T.size)return null;let p=null,q=null,dp=999,dq=999;for(const k of T.keys()){const d=mod(a-k),e=mod(k-a);if(d<dp){dp=d;p=k}if(e<dq){dq=e;q=k}}return dp<.02?[p,p,0]:dq<.02?[q,q,0]:[p,q,dp/(dp+dq),dp+dq]}
 const can=(n,a)=>{const p=pair(n,a);return !!p&&(p[0]==p[1]||p[3]<=9.1)};
 const setP=(e,l,p)=>{gl.uniform3f(e,p.x,p.y,p.z);gl.uniform3f(l,p.f,p.hy,p.t)};
 function open(n,a){const S=set(n);if(S.T.has(a)||S.wait.has(a)||!S.B.has(a))return;S.wait.add(a);createImageBitmap(S.B.get(a),{resizeWidth:W,resizeHeight:H,resizeQuality:'medium'}).then(i=>up.push([n,a,i])).catch(()=>S.wait.delete(a))}
 const me={W,LIST,TX,stat:{draws:0,skip:0},can,pair,
  /* a downloaded picture; open it at once if this time of day is the one on the screen */
  add(n,a,blob){const S=set(n);S.B.set(a,blob);if(S.full)open(n,a)},
  get sharp(){return sharp},cost,fetchSharp,fetchStill,waiting:()=>busy+got.length,
  /* the next sharp picture to fetch: the one closest to where you look */
  next(n,a){const S=set(n);let b=null,d=999;for(const k of F.m){if(S.M.has(k)||S.ask.has(k))continue;const g=Math.abs(mod(k-a+180)-180);if(g<d){d=g;b=k}}if(b!=null)S.ask.add(b);return b},
  want(n,a){const S=set(n);for(const k of S.B.keys())if(Math.abs(mod(k-a+180)-180)<4)open(n,k)},
  full(n){set(n).full=true;const o=[...set(n).B.keys()];o.sort((p,q)=>(p%36?p%9?2:1:0)-(q%36?q%9?2:1:0)).forEach(a=>open(n,a))},
  drop(n,keep){const S=TX[n];if(!S)return;S.full=false;for(const [a,t] of S.T)if(a!==keep){gl.deleteTexture(t);S.T.delete(a);S.M.delete(a)}},
  /* one picture of another time of day for the angle you look at, so the slider answers at once */
  has:(n,a)=>set(n).T.has(a),async warm(n,a,blob){const S=set(n);if(S.T.has(a)||S.wait.has(a))return;S.wait.add(a);try{up.push([n,a,await createImageBitmap(blob,mob?{resizeWidth:W,resizeHeight:H,resizeQuality:'medium'}:{})])}catch{S.wait.delete(a)}},
  async depth(u){const b=await (await fetch(u)).arrayBuffer(),v=new DataView(b),n=v.getUint32(0,true);let o=4+n*8;for(let i=0;i<n;i++){const a=v.getUint32(4+i*8,true),l=v.getUint32(8+i*8,true),q=await createImageBitmap(new Blob([new Uint8Array(b,o,l)],{type:'image/webp'}),{colorSpaceConversion:'none',premultiplyAlpha:'none'});DP.set(a,tex(q,{r:1}));q.close();o+=l}},
  still(k,i){for(const [q,t] of ST)if(ST.size>2){gl.deleteTexture(t);ST.delete(q)}ST.set(k,tex(i,{mip:1}));i.close()},hasStill:k=>ST.has(k),
  /* hand pictures to the graphics card, a few per frame, fewer while the tower turns */
  upload(max){let c=0;while(up.length&&c<max){const [n,a,i]=up.shift(),S=set(n);S.wait.delete(a);if(!S.T.has(a)){S.T.set(a,tex(i));c++}i.close()}if(!c)c=stepSharp()||0;return c},
  /* a: angle, na, nb, k: times of day, hi: sharp picture and its strength, f: place on the screen, z: zoom */
  draw(a,na,nb,k,hi,hk,f,z){const p=pair(na,a);if(!p)return false;const A=set(na).T,B=set(nb).T;let two=k>0;const q=two?pair(nb,a):null;if(two&&(!q||q[0]!=p[0]||q[1]!=p[1]))two=false;
   gl.viewport(0,0,cv.width,cv.height);gl.uniform2f(L.res,cv.width,cv.height);gl.uniform4f(L.fit,f.x,f.y,f.W,f.H);gl.uniform4f(L.zoom,z?z.k:1,z?z.x:0,z?z.y:0,0);setP(L.e0,L.l0,pose(a));setP(L.eA,L.lA,pose(p[0]));setP(L.eB,L.lB,pose(p[1]));
   const s=p[2];gl.uniform1f(L.w,s*s*(3-2*s));gl.uniform1i(L.both,p[0]==p[1]?0:1);gl.uniform1i(L.two,two?1:0);gl.uniform1f(L.mixT,k);const h=hi&&ST.get(hi);gl.uniform1f(L.hiK,h?hk:0);
   bind(0,A.get(p[0]));bind(1,A.get(p[1]));bind(2,two?B.get(p[0]):black);bind(3,two?B.get(p[1]):black);bind(4,DP.get(p[0])??noDepth);bind(5,DP.get(p[1])??noDepth);bind(6,h??black);gl.drawArrays(gl.TRIANGLES,0,3);me.stat.draws++;return true}};
 return me}
