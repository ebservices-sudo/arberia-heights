/*! © 2026 EB Services. All rights reserved. No copying or reuse without written permission. See LICENSE. */
/* The tower as a real shape, painted with finished pictures. Every point of the screen knows its true place, so it is found
   exactly in the pictures around the camera, and a picture that cannot see the point is not asked. That is why nothing tears
   beside the tower while it turns.
   Places of the camera: az (around, degrees) and u (height, 0 = the street, the only one the page uses). */
export const RINGS=[0],OVER=1.0625;   // the rings above the street show a little more than the screen: the corners are never empty
/* name of a picture: its angle, and for the rings above 36000 more each. So everything that counts angles still works with the name */
export const nameOf=(ring,a)=>ring*36000+a,ringOf=k=>Math.floor(k/36000);
const ZC=38,TOP=38*Math.PI/180,FAR=90,FT=1560;
/* the same formula as in scripts/orbit.py, where the pictures are made. u = 0: the round at the street */
export function pose(angle,u=0){const a=(((angle+180)%360)+360)%360-180,m=Math.min(1,Math.abs(a)/95),q=m*m*(3-2*m),t=angle*Math.PI/180,c=Math.cos(t),n=Math.sin(t),X=-13.9,z0=3.05+16.95*q,f0=1760-270*q,h0=2402-612*q;
 if(u<=0)return{x:X*c+75.5*n,y:X*n-75.5*c,z:z0,f:f0,hy:h0,t,p:0};
 const h=z0-ZC,e0=Math.atan2(h,75.5),r0=Math.hypot(75.5,h),e=e0+(TOP-e0)*u,s=u*u*(3-2*u),R=r0+(FAR-r0)*s,p=TOP*u**1.5,f=f0+(FT-f0)*s,c0=h0+f0*h/75.5,rc=c0+(1397-c0)*s,D=R*Math.cos(e),dz=-R*Math.sin(e),fw=D*Math.cos(p)-dz*Math.sin(p),up=D*Math.sin(p)+dz*Math.cos(p);
 return{x:X*c+D*n,y:X*n-D*c,z:ZC-dz,f,hy:rc+f*up/fw,t,p}}
/* world -> the 16:9 frame, then moved and sized by sx, sy, ox, oy. By columns */
const NEAR=2,WIDE=9000;
function matrix(q,sx=1,sy=1,ox=0,oy=0){const c=Math.cos(q.t),s=Math.sin(q.t),cp=Math.cos(q.p),sp=Math.sin(q.p),W=[-s*cp,c*cp,-sp],U=[-s*sp,c*sp,cp],k=1-2*(q.hy-245)/2304,A=(WIDE+NEAR)/(WIDE-NEAR),B=-2*WIDE*NEAR/(WIDE-NEAR),dot=v=>-(v[0]*q.x+v[1]*q.y+v[2]*q.z),g=q.f/2048,h=q.f/1152,
 w=[...W,dot(W)],X=[c*g,s*g,0],Y=U.map((v,i)=>v*h+W[i]*k),Z=W.map(v=>v*A);X.push(dot(X));Y.push(dot(Y));Z.push(dot(W)*A+B);const m=new Float32Array(16);for(let i=0;i<4;i++){m[i*4]=X[i]*sx+w[i]*ox;m[i*4+1]=Y[i]*sy+w[i]*oy;m[i*4+2]=Z[i];m[i*4+3]=w[i]}return m}
/* the packed shape, see scripts/shape_pack.mjs */
async function unpack(blob){const b=await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),v=new DataView(b),n=v.getUint32(0,true),H=[];let np=0,ni=0;
 for(let i=0;i<n;i++){const o=4+i*32,f=k=>v.getFloat32(o+k*4,true);H.push({lo:[f(0),f(1),f(2)],s:[f(3),f(4),f(5)],np:v.getUint32(o+24,true),ni:v.getUint32(o+28,true)});np+=H[i].np;ni+=H[i].ni}
 let at=4+n*32;const B=new Uint8Array(b),co=new Float32Array(np*3),id=new Uint32Array(ni);
 for(let c=0;c<3;c++){let k=0;for(const h of H){let l=0;for(let i=0;i<h.np;i++,k++){const z=B[at+k]|B[at+np+k]<<8;l=l+(z&1?-(z+1>>1):z>>1)&65535;co[k*3+c]=h.lo[c]+l/65535*h.s[c]}}at+=np*2}
 let k=0,base=0;for(const h of H){let top=0;for(let i=0;i<h.ni;i++,k++){const q=top-(B[at+k]|B[at+ni+k]<<8|B[at+2*ni+k]<<16);if(q==top)top++;id[k]=base+q}base+=h.np}return{co,id}}

/* cfg: free (upright phone: dark below the picture), crop, phone */
export function makeSolid(gl,cfg){
 const N=cfg.phone?4:6,LAY=cfg.phone?8:12,[c0,c1]=cfg.crop,cw=c1-c0,cx=c0+c1-1,DW=cw<.9?1024:cfg.phone?1280:1536,DH=cw<.9?1024:cfg.phone?720:864,MS=Math.min(cfg.phone?2:4,gl.getParameter(gl.MAX_SAMPLES)),par=gl.getExtension('KHR_parallel_shader_compile');
 const make=(v,f)=>{const p=gl.createProgram(),S=[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]].map(([t,s])=>{const q=gl.createShader(t);gl.shaderSource(q,'#version 300 es\n'+s);gl.compileShader(q);gl.attachShader(p,q);return q});gl.linkProgram(p);return{p,S,L:null}};
 const use=q=>{if(!q.L){if(!gl.getProgramParameter(q.p,gl.LINK_STATUS))throw Error(q.S.map(s=>gl.getShaderInfoLog(s)).join()||gl.getProgramInfoLog(q.p));q.L={};for(let i=0,n=gl.getProgramParameter(q.p,gl.ACTIVE_UNIFORMS);i<n;i++){const u=gl.getActiveUniform(q.p,i).name;q.L[u.replace('[0]','')]=gl.getUniformLocation(q.p,u)}}gl.useProgram(q.p);return q.L};
 const each=f=>Array.from({length:N},(_,i)=>f(i)).join('');
 const END=`uniform vec2 row;uniform float op;out vec4 o;vec4 fin(vec3 c){float v=row.x+row.y*gl_FragCoord.y;return vec4(${cfg.free?'v>1.?vec3(.047,.071,.114):':''}c,op);}`;
 const P0=make('layout(location=0) in vec3 a;uniform mat4 M;invariant gl_Position;void main(){gl_Position=M*vec4(a,1.);}','precision mediump float;void main(){}');
 const P1=make('layout(location=0) in vec3 a;uniform mat4 M;centroid out vec3 P;invariant gl_Position;void main(){P=a;gl_Position=M*vec4(a,1.);}',`precision highp float;precision highp sampler2DArrayShadow;centroid in vec3 P;uniform mat4 V[${N}];uniform vec4 w[${N}];/* weight, how near (1 = the camera stands there), layer, - */uniform vec2 r[${N}];uniform vec3 t1,t2;uniform sampler2DArrayShadow D;${each(i=>`uniform sampler2D c${i};`)}${END}
 vec4 S=vec4(0.);vec3 bad=vec3(0.);float bw=0.;const vec2 px=vec2(${(1/DW).toFixed(8)},${(1/DH).toFixed(8)});
 void one(int i,sampler2D t){if(w[i].x<=0.||w[i].x<S.a*.02)return;vec4 q=V[i]*vec4(P,1.);if(q.w<1.)return;vec3 n=q.xyz/q.w;vec2 u=n.xy*.5+.5,e=min(u,1.-u);float in1=smoothstep(0.,.012,min(e.x,e.y)),l=w[i].z;vec2 g=clamp(u,.0006,.9994);
  float z=n.z*.5+.5,v=texture(D,vec4(g+px*vec2(.5,.25),l,z))+texture(D,vec4(g+px*vec2(-.5,-.25),l,z))+texture(D,vec4(g+px*vec2(-.25,.5),l,z))+texture(D,vec4(g+px*vec2(.25,-.5),l,z));v*=.25;v=v*v*v;
  /* beside the edge of something nearer the picture already holds a bit of it: not asked, unless the camera stands where the picture was made */
  float m=1.;if(v>0.&&w[i].y<.999){float z2=1.-(1.-z)*1.015;for(int k=0;k<${cfg.phone?6:8};k++){float a=float(k)*${cfg.phone?'1.0472':'.7854'};m=min(m,texture(D,vec4(g+px*2.6*vec2(cos(a),sin(a)),l,z2)));}}
  float cl=mix(v*mix(.0005,1.,m*m),1.,w[i].y);vec3 c=textureLod(t,vec2(g.x,1.-g.y)*r[i],0.).rgb;float k=w[i].x*in1*cl;S+=vec4(c*k,k);float b=w[i].x*(v+.0005)*(in1+.001);bad+=c*b;bw+=b;}
 void main(){${each(i=>`one(${i},c${i});`)}vec3 c=mix(bad/max(bw,1e-12),S.rgb/max(S.a,1e-12),S.a/(S.a+1e-7));o=fin(c*mix(t2,t1,smoothstep(1.,9.,P.z)));}`);
 const PS=make('uniform vec3 e,x,y,h;out vec3 d;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;d=h+x*p.x+y*p.y;gl_Position=vec4(p,.99999,1.);}',`precision highp float;in vec3 d;uniform sampler2D sky;uniform vec3 t0;${END}void main(){vec3 n=normalize(d);vec3 g=fract(sin(vec3(dot(gl_FragCoord.xy,vec2(12.9898,78.233)),dot(gl_FragCoord.xy,vec2(39.346,11.135)),dot(gl_FragCoord.xy,vec2(73.156,52.235))))*43758.5453)-.5;o=fin(g/170.+textureLod(sky,vec2(atan(n.x,n.y)/6.2831853+.5,(62.-degrees(asin(n.z)))/68.),0.).rgb*t0);}`);
 let count=0,vao=null,none=null,dt=null,df=null,FB=null,frame=0;const SKY={},ST=[],lay=[];
 const wrap=(t,s)=>{for(const [k,v] of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,s],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(t,k,v)};
 function layers(){dt=gl.createTexture();gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D_ARRAY,dt);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.DEPTH_COMPONENT32F,DW,DH,LAY);wrap(gl.TEXTURE_2D_ARRAY,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);df=gl.createFramebuffer()}
 const board=(f,a,kind,W,H,n)=>{const r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);n?gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,kind,W,H):gl.renderbufferStorage(gl.RENDERBUFFER,kind,W,H);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,a,gl.RENDERBUFFER,r);return r};
 const drop=()=>{if(FB){gl.deleteFramebuffer(FB.m);gl.deleteFramebuffer(FB.s);FB.R.forEach(r=>gl.deleteRenderbuffer(r));FB=null}};
 const target=(W,H)=>{if(FB?.W==W&&FB.H==H)return;drop();const m=gl.createFramebuffer(),s=gl.createFramebuffer();FB={W,H,m,s,R:[board(m,gl.COLOR_ATTACHMENT0,gl.RGBA8,W,H,MS),board(m,gl.DEPTH_ATTACHMENT,gl.DEPTH_COMPONENT24,W,H,MS),board(s,gl.COLOR_ATTACHMENT0,gl.RGBA8,W,H,0)]}};
 const mesh=()=>{gl.bindVertexArray(vao);gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0)};
 const VM=new Map,view=k=>{let m=VM.get(k);if(!m){const g=ringOf(k),p=pose(k%36000,RINGS[g]);m=g?matrix(p,1/OVER/cw,1/OVER,-cx/cw):matrix(p,1/cw,1,-cx/cw);VM.set(k,m)}return m};
 /* distances as seen from the place of a picture: drawn once, kept while it is near */
 function layer(k){let i=lay.findIndex(l=>l?.k===k);if(i<0){for(i=0;i<LAY&&lay[i];i++);if(i==LAY){i=0;for(let j=1;j<LAY;j++)if(lay[j].t<lay[i].t)i=j}lay[i]={k,t:frame};gl.bindFramebuffer(gl.FRAMEBUFFER,df);gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,dt,0,i);gl.viewport(0,0,DW,DH);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LESS);gl.disable(gl.BLEND);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,8);gl.uniformMatrix4fv(use(P0).M,false,view(k));mesh();gl.disable(gl.POLYGON_OFFSET_FILL)}lay[i].t=frame;return i}
 const gapA=(p,q)=>Math.abs((((p-q)%360)+540)%360-180);
 /* the pictures around the camera, the nearest first. T: name -> {t: texture, r: its part, v: 0..1 just arrived} */
 const REACH=2.2,dist=(k,a,u)=>Math.hypot(gapA(k,a)/18,(RINGS[ringOf(k)]-u)/.335);
 function pick(T,a,u){const L=[];for(const [k,s] of T){const d=dist(k,a,u);if(d<REACH)L.push({k,s,d,w:(1-d/REACH)**6/(d*d+2e-5)*(s.v??1),n:Math.max(0,1-d/.03)})}L.sort((p,q)=>q.w-p.w);L.length=Math.min(L.length,N);return L}
 const me={RINGS,ready:()=>!!count&&!!dt&&ST.every(Boolean),
  async load(shape,skies){const S=await unpack(shape);await new Promise(r=>setTimeout(r,0));
   vao=gl.createVertexArray();none=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,S.co,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,S.id,gl.STATIC_DRAW);gl.bindVertexArray(me.back??null);
   for(const n in skies)await me.sky(n,skies[n]);
   if(par)while(![P0,P1,PS].every(q=>gl.getProgramParameter(q.p,par.COMPLETION_STATUS_KHR)))await new Promise(r=>setTimeout(r,20));for(const q of[P0,P1,PS])use(q);layers();count=S.id.length},
  hasSky:n=>!!SKY[n],
  async sky(n,blob){if(SKY[n])return;const i=await createImageBitmap(blob,cfg.phone?{resizeWidth:2048,resizeHeight:387,resizeQuality:'high'}:{});SKY[n]=gl.createTexture();gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,SKY[n]);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,gl.RGB,gl.UNSIGNED_BYTE,i);wrap(gl.TEXTURE_2D,gl.REPEAT);i.close()},
  /* is there a picture near enough on both sides, and at this height? */
  covers(T,a,u){const g=u<.02?[0]:RINGS.map((r,i)=>[Math.abs(r-u),i]).sort((p,q)=>p[0]-q[0]).slice(0,1).map(x=>x[1]);return g.every(i=>{let l=0,r=0;const far=i?18.1:36.1;for(const k of T.keys())if(ringOf(k)==i){const d=((((k-a)%360)+540)%360)-180;if(d>-far&&d<=.05)l=1;if(d<far&&d>=-.05)r=1}return l&&r})},
  /* S: what is shown: {T, n: time, w: share of the picture, tone}. f: the 16:9 frame on the screen, z: zoom of a flight */
  draw(S,a,u,f,z,W,H,scale){frame++;const k=z?.k??1,zx=z?.x??0,zy=z?.y??0,w=Math.round(W*scale),h=Math.round(H*scale),sx=k*f.W/W,sy=k*f.H/H,ox=2*(k*(f.x+f.W/2)+zx)/W-1,oy=1-2*(k*(f.y+f.H/2)+zy)/H,q=pose(a,u),M=matrix(q,sx,sy,ox,oy),J=S.map(s=>({...s,L:pick(s.T,a,u)})).filter(s=>s.L.length);if(!J.length)return false;
   for(const j of J)for(const x of j.L)x.i=layer(x.k);target(w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,FB.m);gl.viewport(0,0,w,h);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LESS);gl.clear(gl.DEPTH_BUFFER_BIT);gl.colorMask(false,false,false,false);gl.uniformMatrix4fv(use(P0).M,false,M);mesh();gl.colorMask(true,true,true,true);gl.depthMask(false);
   const row=[(H-zy-k*f.y)/(k*f.H),-1/(scale*k*f.H)];let sum=0;gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
   for(const j of J){sum+=j.w;const op=j.w/sum,t=j.tone??[[1,1,1],[1,1,1],[1,1,1]];if(op<.999)gl.enable(gl.BLEND);else gl.disable(gl.BLEND);
    let L=use(P1);const V=new Float32Array(16*N),ww=new Float32Array(4*N),rr=new Float32Array(2*N);j.L.forEach((x,i)=>{V.set(view(x.k),i*16);ww.set([x.w,x.n,x.i,0],i*4);rr.set([x.s.r[2],x.s.r[3]],i*2)});
    for(let i=0;i<N;i++){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,(j.L[i]??j.L[0]).s.t);gl.uniform1i(L['c'+i],i)}gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D_ARRAY,dt);gl.uniform1i(L.D,6);
    gl.uniformMatrix4fv(L.V,false,V);gl.uniform4fv(L.w,ww);gl.uniform2fv(L.r,rr);gl.uniform3f(L.t1,...t[1]);gl.uniform3f(L.t2,...t[2]);gl.uniform1f(L.op,op);gl.uniform2f(L.row,...row);gl.uniformMatrix4fv(L.M,false,M);gl.depthFunc(gl.EQUAL);mesh();
    L=use(PS);const c=Math.cos(q.t),s=Math.sin(q.t),cp=Math.cos(q.p),sp=Math.sin(q.p),A=2048/q.f,B=1152/q.f,k0=(1-2*(q.hy-245)/2304)*B,X=[c*A/sx,s*A/sx,0],Y=[-s*sp*B/sy,c*sp*B/sy,cp*B/sy],F=[-s*cp+s*sp*k0,c*cp-c*sp*k0,-sp-cp*k0];
    gl.uniform3f(L.x,...X);gl.uniform3f(L.y,...Y);gl.uniform3f(L.h,...F.map((v,i)=>v-X[i]*ox-Y[i]*oy));gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,SKY[j.n]);gl.uniform1i(L.sky,7);gl.uniform3f(L.t0,...(j.skyTone??[1,1,1]));gl.uniform1f(L.op,op);gl.uniform2f(L.row,...row);gl.depthFunc(gl.LESS);gl.bindVertexArray(none);gl.drawArrays(gl.TRIANGLES,0,3)}
   gl.depthMask(true);gl.disable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.disable(gl.BLEND);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,FB.m);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,FB.s);gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0,gl.DEPTH_ATTACHMENT]);
   gl.bindFramebuffer(gl.READ_FRAMEBUFFER,FB.s);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null);gl.blitFramebuffer(0,0,w,h,0,0,W,H,gl.COLOR_BUFFER_BIT,scale<.999?gl.LINEAR:gl.NEAREST);gl.bindFramebuffer(gl.FRAMEBUFFER,null);return true},
  dispose(){drop();if(dt)gl.deleteTexture(dt);for(const n in SKY)gl.deleteTexture(SKY[n]);for(const q of[P0,P1,PS])gl.deleteProgram(q.p)}};
 ST.push(true);return me}
