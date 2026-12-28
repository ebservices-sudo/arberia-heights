import * as THREE from 'three';
import {OrbitControls} from './lib/OrbitControls.js';import {grab,cancel} from '../net.js';
/* phones and tablets read their own smaller files from 3d/phone, with the same names */
const OPT=window.APT_OPT??{},LITE=!!OPT.lite,ROOT=LITE?new URL('../phone/home/',import.meta.url).href:import.meta.url,$=q=>document.querySelector(q),HERE=u=>new URL(u,ROOT).href,V=(x,y,z)=>new THREE.Vector3(x,y,z),P=(px,py,h=0)=>V(px-5.55,h,py-5.358);   // plan metres -> scene
const LM={shell:4,furn:8,nb:1.5,t14:1,t13:8,ceil:4},ROOM_EV=2**1.5,mob=LITE||matchMedia('(pointer:coarse)').matches;
const canvas=$('#c'),R=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
R.outputColorSpace=THREE.LinearSRGBColorSpace; R.toneMapping=THREE.CustomToneMapping;                                 // the colour table below already gives screen colours
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.15,900),ctl=new OrbitControls(cam,canvas);
const tl=new THREE.TextureLoader(),A=Math.min(8,R.capabilities.getMaxAnisotropy()); let dirty=3,todo=0,done=0;
const tick=()=>$('#load').style.setProperty('--p',todo?done/todo:0), track=p=>{todo++;return p.then(r=>{done++;tick();return r})};
const TEX=new Map,tex=(u,o={})=>{if(!TEX.has(u))TEX.set(u,tex1(u,o));return TEX.get(u)},tex1=(u,o={})=>track(load(u).then(async b=>{const q=URL.createObjectURL(b);try{return await tl.loadAsync(q)}finally{URL.revokeObjectURL(q)}})).then(t=>{t.colorSpace=o.lin?THREE.NoColorSpace:THREE.SRGBColorSpace;t.wrapS=t.wrapT=o.clamp?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping;t.anisotropy=o.an??A;if(o.ch)t.channel=o.ch;if(o.nomip){t.generateMipmaps=false;t.minFilter=THREE.LinearFilter}t.needsUpdate=true;return t});

/* the same colours as the Blender pictures: log2 table 33x33x33 */
const U={lut:{value:null},ev:{value:1},inn:{value:0},cap:{value:0},calm:{value:1},mixT:{value:0},cityA:{value:null},cityB:{value:null},haze:{value:new THREE.Vector4(.49,.53,.63,.28)},open:{value:1},leafIn:{value:V(1,1,1)},leafOut:{value:V(1,1,1)},sheer:{value:V(1.274,.956,.673)},cw:{value:new THREE.Vector4(-1e3,-1e3,1e3,1e3)},lbox:{value:new THREE.Vector4(-100,-100,100,100)},eye:{value:V(0,23.41,0)},gh:{value:84}},LUT={},UB={};
THREE.ShaderChunk.tonemapping_pars_fragment=THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',`uniform highp sampler3D lut3; uniform float aptEv;
vec3 CustomToneMapping(vec3 c){ c=(log2(max(c*aptEv,vec3(.0009765625)))+10.)/16.; c=texture(lut3,clamp(c,0.,1.)*(32./33.)+.5/33.).rgb; return c+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.; }`);
const grade=s=>{s.uniforms.inn=U.inn;s.uniforms.lut3=U.lut;s.uniforms.aptEv=U.ev};
async function lut(f){const im=await track(createImageBitmap(await load(f),{colorSpaceConversion:'none',premultiplyAlpha:'none'})),n=33,c=new OffscreenCanvas(n*n,n),x=c.getContext('2d');x.drawImage(im,0,0);const d=x.getImageData(0,0,n*n,n).data,o=new Uint8Array(n*n*n*4);
 for(let b=0;b<n;b++)for(let g=0;g<n;g++)for(let r=0;r<n;r++){const s=((n-1-g)*n*n+b*n+r)*4,t=(b*n*n+g*n+r)*4;o[t]=d[s];o[t+1]=d[s+1];o[t+2]=d[s+2];o[t+3]=255}
 const t=new THREE.Data3DTexture(o,n,n,n);t.minFilter=t.magFilter=THREE.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;return t}

/* two times of day at once: the normal light map and the next one (lmB), mixT fades between them */
const two=(s,g)=>{s.uniforms.lmB=UB[g]??={value:null};s.uniforms.mixT=U.mixT;s.fragmentShader='uniform sampler2D lmB;uniform float mixT;\n'+s.fragmentShader};
/* baked light + room reflections, no live lights */
const maps=THREE.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );','').replace('texture2D( lightMap, vLightMapUv )','mix(texture2D(lightMap,vLightMapUv),texture2D(lmB,vLightMapUv),mixT)');
function lit(s,g){grade(s);two(s,g);s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_maps>',maps.replace(/irradiance \+= lightMapIrradiance;/,`
 #ifdef USE_NORMALMAP
  vec3 ld=normalize((viewMatrix*vec4(.35,.85,.3,0.)).xyz); lightMapIrradiance*=clamp(1.+.9*(dot(normal,ld)-dot(nonPerturbedNormal,ld)),.55,1.5);
 #endif
 irradiance+=lightMapIrradiance;`)+`
 { float l=dot(irradiance,vec3(.3,.6,.1))/3.1416; radiance*=mix(clamp(l*1.6,0.,1.),1.,metalnessFactor); }`)}
const calm=(s,g)=>{lit(s,g);s.uniforms.calmK=U.calm;s.fragmentShader='uniform float calmK;\n'+s.fragmentShader.replace('#include <opaque_fragment>','outgoingLight*=mix(vec3(.92,.94,.98),vec3(.30,.345,.43),calmK);\n#include <opaque_fragment>')};   // the other homes: darker and cooler, so the eye goes to this one
// sheer curtains hang between a lit room and a dark wall: even light over the whole height
const even=(s,g)=>{lit(s,g);s.uniforms.sheerC=U.sheer;s.fragmentShader='uniform vec3 sheerC;\n'+s.fragmentShader.replace('irradiance+=lightMapIrradiance;','irradiance+=mix(lightMapIrradiance,sheerC,.88);')
 // folds: thin cloth is denser and a little darker where it turns away from you
 .replace('#include <opaque_fragment>','{ float f=abs(dot(normalize(vNormal),normalize(vViewPosition))); f=smoothstep(.15,.95,f); diffuseColor.a=mix(.98,.70,f); outgoingLight*=mix(.66,1.06,f); }\n#include <opaque_fragment>')};
let ENV;
function std({calmer,g,...o}){const m=new THREE.MeshStandardMaterial({envMap:ENV,envMapIntensity:ROOM_EV,...o});m.onBeforeCompile=s=>(calmer?calm:lit)(s,g);m.customProgramCacheKey=()=>calmer?'calm':'lit';return m}
function flat(o){const m=new THREE.MeshBasicMaterial(o);m.onBeforeCompile=grade;return m}
const C=c=>new THREE.Color(c[0],c[1],c[2]);
/* lamps: material, colour when switched on, colour when switched off (by day) */
const LAMP=[];
async function material(n,g,J,lm){
 if(g=='t13'||g=='t14'){const m=flat({map:lm,side:2});m.color.setRGB(1.05,1.,.86).multiplyScalar(LM[g]);m.customProgramCacheKey=()=>'two';m.onBeforeCompile=s=>{grade(s);two(s,g);s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',THREE.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )','mix(texture2D(map,vMapUv),texture2D(lmB,vMapUv),mixT)'))};return m}   // stone neutral, as in the photo
 if(g=='leaf'){const k=n=='k_green',t=k?null:await tex(`tex/${n}.webp`),leafy=/leaves|04/.test(n),m=new THREE.MeshBasicMaterial({map:t,vertexColors:true,side:2,alphaTest:/leaves/.test(n)?.45:0});if(k)m.color=C(J.F.green[0]);
  m.onBeforeCompile=s=>{grade(s);s.uniforms.leafIn=U.leafIn;s.uniforms.leafOut=U.leafOut;s.uniforms.lbox=U.lbox;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 col2;uniform float inn;uniform vec3 leafIn,leafOut;uniform vec4 lbox;').replace('#include <color_vertex>','vColor=vec4(pow(mix(color.rgb,col2.rgb,inn),vec3(2.2))*4.*mix(leafOut,leafIn,step(lbox.x,position.x)*step(lbox.y,position.z)*step(position.x,lbox.z)*step(position.z,lbox.w)),1.);')};return m}
 const k=n.replace(/^k_/,''),E={glow:[1,.72,.44,14],spot:[1,.76,.5,22],flame:[1,.5,.16,40]}[k],L={lightMap:lm,lightMapIntensity:Math.PI*(LM[g]??4),side:2,calmer:g=='nb',g};
 if(E){const m=flat({side:2});m.color=C(E).multiplyScalar(E[3]);if(k!='flame')LAMP.push([m,m.color.clone(),[.85,.64,.45]]);return m}
 if(k=='shade'){const t=(await tex('tex/linen.webp',{lin:1})).clone();t.repeat.setScalar(4.5);const m=flat({map:t,side:2});m.color.setRGB(1.75,1.146,.65);LAMP.push([m,m.color.clone(),[.80,.60,.40]]);return m}
 if(k=='curtain'||k=='sheer'){const m=std({...L,color:C(k=='sheer'?[.86,.83,.78]:[.70,.62,.52]),roughness:1,envMapIntensity:0,transparent:k=='sheer',opacity:k=='sheer'?.6:1,depthWrite:k!='sheer'});
  // curtains on the wall between you and the room end lower, so their folds never show above that wall
  m.customProgramCacheKey=()=>k;m.onBeforeCompile=s=>{(k=='sheer'?even:lit)(s,g);s.uniforms.cw=U.cw;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   { float a=0.;vec3 e=cameraPosition; if(position.x<cw.x+.4)a=max(a,smoothstep(cw.x+1.2,cw.x-1.3,e.x)); if(position.z<cw.y+.4)a=max(a,smoothstep(cw.y+1.1,cw.y-1.4,e.z));
     if(position.x>cw.z-.4)a=max(a,smoothstep(cw.z-1.2,cw.z+1.3,e.x)); if(position.z>cw.w-.4)a=max(a,smoothstep(cw.w-1.1,cw.w+1.4,e.z)); transformed.y*=mix(1.-.135*a,1./.925,inn); }`).replace('#include <common>','#include <common>\nuniform float inn;uniform vec4 cw;')};return m}
 if(J.S[k]){const [,mm,ro,ns,...f]=J.S[k],arr=Array.isArray(ro),[map,nm,rm]=await Promise.all([tex(`tex/${k}.webp`),ns?tex(`tex/${k}_n.webp`,{lin:1}):null,arr&&ns?tex(`tex/${k}_r.webp`,{lin:1}):null]);
  if(!f.includes('uv01'))for(const t of[map,nm,rm])t&&t.repeat.setScalar(1/mm);
  return std({...L,map,normalMap:nm,normalScale:new THREE.Vector2(ns,ns),roughnessMap:rm,roughness:rm?1:arr?(ro[0]+ro[1])/2:ro,envMapIntensity:f.includes('sheen')?ROOM_EV*.35:ROOM_EV})}
 if(J.F[k]){const [c,r,x=0]=J.F[k];return std({...L,color:C(c),roughness:k=='mirror'?.55:k=='blackglass'?.34:r,metalness:x})}
 return std({...L,map:await tex(`tex/${n}.webp`),roughness:.6});
}

let GRID;const GR={};
/* town around the tower: a rendered panorama put on the ground and on a dome */
const city=`uniform sampler2D city,cityB;uniform float mixT;vec3 cityAt(vec3 d){vec2 u=vec2(.5+atan(d.x,-d.z)/6.2831853,.5+asin(clamp(d.y,-1.,1.))/3.1415927);return mix(textureLod(city,u,0.).rgb,textureLod(cityB,u,0.).rgb,mixT);}`;
function town(){const g=new THREE.SphereGeometry(1,96,64);
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({side:2,depthWrite:false,uniforms:{city:U.cityA,cityB:U.cityB,mixT:U.mixT,haze:U.haze,open:U.open,eye:U.eye,gh:U.gh,cap:U.cap,inn:U.inn},vertexShader:'uniform vec3 eye;uniform float gh;varying vec3 w;void main(){vec3 d=normalize(position);w=eye+d*(d.y<0.?min(600.,gh/-d.y):600.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',fragmentShader:`uniform vec3 eye;uniform vec4 haze;uniform float cap,inn,open;varying vec3 w;${city}void main(){vec3 d=normalize(w-eye),c=cityAt(d);
/* from inside a room the hills are a little out of focus and hazy, like in a photo */
if(inn>.5){vec3 r=normalize(vec3(-d.z,0.,d.x))*.0018,u=vec3(0.,.0018,0.);c=(c*2.+cityAt(d+r)+cityAt(d-r)+cityAt(d+u)+cityAt(d-u)+cityAt(d+(r+u)*.7)+cityAt(d-(r+u)*.7)+cityAt(d+(r-u)*.7)+cityAt(d-(r-u)*.7))/10.;c=1.-pow(1.-c,vec3(open));c=mix(haze.rgb,c,1.-haze.a+haze.a*smoothstep(.36,.62,dot(c,vec3(.3,.5,.2))));}gl_FragColor=vec4(mix(c,pow(c,vec3(2.2))*.7,cap),1.);}`}));m.renderOrder=-10;m.frustumCulled=false;return m}
const pane=(room=0)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:2,uniforms:{city:U.cityA,cityB:U.cityB,mixT:U.mixT,inn:U.inn,room:{value:room}},vertexShader:'varying vec3 w,n;void main(){vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\np=modelMatrix*p;w=p.xyz;n=normal;gl_Position=projectionMatrix*viewMatrix*p;}',
 /* seen from inside a room the glass shows only a trace of the room, never the town behind you */
 fragmentShader:`uniform float room,inn;varying vec3 w,n;${city}void main(){vec3 v=normalize(w-cameraPosition),q=normalize(n);float c=abs(dot(v,q)),f=.04+.96*pow(1.-c,5.);f=2.*f/(1.+f);if(inn>.5&&room<.5){gl_FragColor=vec4(vec3(.62,.6,.57),min(.02+f*.2,.14));return;}gl_FragColor=vec4(mix(cityAt(reflect(v,q)),vec3(.74,.75,.76),room),clamp(f*(1.-.5*room)+.03,0.,1.));}`});

/* the phone files hold every number as the difference to the one before, low bytes first (scripts/phone_geo.py) */
function thinGeometry(p,g,B){const b=new Uint8Array(B),n=p.n,G=new THREE.BufferGeometry(),[sp,sn,su,sl,sc]=p.s;let o=p.z;
 const two=(c,s,put)=>{const m=n*c;for(let k=0;k<c;k++){let v=0;for(let i=0,q=o+k*n;i<n;i++,q++){const z=b[q]|b[q+m]<<8;v=(v+(z&1?-(z+1>>1):z>>1))&65535;put(i,k,(v<<s)+(s?1<<s-1:0))}}o+=2*m},one=(c,s,put)=>{for(let k=0;k<c;k++){let v=0;for(let i=0,q=o+k*n;i<n;i++,q++){const z=b[q];v=(v+(z&1?-(z+1>>1):z>>1))&255;put(i,k,(v<<s)+(s?1<<s-1:0))}}o+=c*n};
 const at=(N,a,k,u)=>G.setAttribute(N,new THREE.BufferAttribute(a,k,u)),pos=new Float32Array(n*3),nor=new Int8Array(n*4),uv=new Float32Array(n*2);two(3,sp,(i,k,v)=>pos[i*3+k]=v/65535*g.sc+g.lo[k]);one(3,sn,(i,k,v)=>nor[i*4+k]=Math.max(-127,v-128));two(2,su,(i,k,v)=>uv[i*2+k]=v/65535*p.us+p.uo[k]);at('position',pos,3);at('normal',nor,4,true);at('uv',uv,2);
 if(p.l){const l=new Uint16Array(n*2);two(2,sl,(i,k,v)=>l[i*2+k]=v);at('uv1',l,2,true)}
 if(p.c){const a=new Uint8Array(n*4).fill(255),c=new Uint8Array(n*4).fill(255);one(6,sc,(i,k,v)=>{(k<3?a:c)[i*4+k%3]=v});at('color',a,4,true);at('col2',c,4,true)}
 const m=p.i,ix=n<65536?new Uint16Array(m):new Uint32Array(m);for(let i=0,h=0;i<m;i++){const d=b[o+i]|b[o+m+i]<<8|b[o+2*m+i]<<16,v=h-d;ix[i]=v;if(v==h)h++}G.setIndex(new THREE.BufferAttribute(ix,1));return G}
function geometry(p,g,B){if(p.z!=null)return thinGeometry(p,g,B);const f=(a,T)=>new T(B,a[0],a[1]),u16=f(p.pos,Uint16Array),n=p.n,G=new THREE.BufferGeometry(),pos=new Float32Array(n*3),nor=new Int8Array(n*4),uv=new Float32Array(n*2),q=f(p.uv,Uint16Array),s=f(p.nor,Int8Array);
 for(let i=0;i<n;i++){for(let k=0;k<3;k++)pos[i*3+k]=u16[i*4+k]/65535*g.sc+g.lo[k];nor.set(s.subarray(i*4,i*4+3),i*4);for(let k=0;k<2;k++)uv[i*2+k]=q[i*2+k]/65535*p.us+p.uo[k]}
 G.setAttribute('position',new THREE.BufferAttribute(pos,3));G.setAttribute('normal',new THREE.BufferAttribute(nor,4,true));G.setAttribute('uv',new THREE.BufferAttribute(uv,2));
 if(p.uv1)G.setAttribute('uv1',new THREE.BufferAttribute(f(p.uv1,Uint16Array),2,true));if(p.col)G.setAttribute('color',new THREE.BufferAttribute(f(p.col,Uint8Array),4,true));if(p.col2)G.setAttribute('col2',new THREE.BufferAttribute(f(p.col2,Uint8Array),4,true));
 const ix=f(p.idx,Uint32Array);G.setIndex(new THREE.BufferAttribute(n<65536?new Uint16Array(ix):ix,1));return G}

/* slatted strips behind the main bed: too fine for the big light map, so they have their own small one */
const SL={};
function slats(o,lm){const g=o.geometry,p=g.attributes.position,ix=g.index.array,isS=i=>{const x=p.getX(i),z=p.getZ(i);return x>5.34&&z>-5.07&&z<-1.14&&(z<-4.1||z>-2.1)},a=[],b=[];for(let i=0;i<ix.length;i+=3)(isS(ix[i])&&isS(ix[i+1])&&isS(ix[i+2])&&Math.max(p.getZ(ix[i]),p.getZ(ix[i+1]),p.getZ(ix[i+2]))-Math.min(p.getZ(ix[i]),p.getZ(ix[i+1]),p.getZ(ix[i+2]))<1.2?a:b).push(ix[i],ix[i+1],ix[i+2]);
 g.setIndex(b);const h=g.clone(),n=p.count,u=new Float32Array(n*2),c=new Float32Array(n*3);for(let i=0;i<n;i++){const z=p.getZ(i),r=z>-3,s=.18+.82*Math.min(1,Math.max(0,(5.45-p.getX(i))/.03));u[i*2]=Math.min(.995,Math.max(.005,(z-(r?-2.088:-5.058))/.93))*.5+(r?.5:0);u[i*2+1]=p.getY(i)/2.796;c.fill(s,i*3,i*3+3)}
 h.setAttribute('uv1',new THREE.BufferAttribute(u,2));h.setAttribute('color',new THREE.BufferAttribute(c,3));h.setIndex(a);const m=o.material.clone();m.onBeforeCompile=s=>lit(s,'slat');m.lightMap=lm;m.vertexColors=true;const q=new THREE.Mesh(h,m);q.name='slats';q.matrixAutoUpdate=false;scene.add(q);return q}
/* mirrors: a picture of the room taken at each mirror, bent to the walls of that room */
const MIR=[];let MR={};
const snap=m=>{U.cap.value=1;GR.furn.forEach(o=>{if(o.name=='furn:k_mirror')o.visible=false});m.cams.forEach(c=>c.update(R,scene));GR.furn.forEach(o=>o.visible=true);U.cap.value=0;m.v=T.v+KEY+FLOOR;dirty=3};
function mirror(){const m=MR[inside]??=mirrors();if(m.v!==T.v+KEY+FLOOR)snap(m);for(const o of GR.furn)if(o.name=='furn:k_mirror')o.material=m.mat}
function mirrors(){const ray=new THREE.Raycaster(),sh=GR.shell.filter(o=>/paint|floor|tile|trav|stone/.test(o.name)),hit=(o,d)=>{ray.set(o,d);ray.far=9;const h=ray.intersectObjects(sh,false)[0];return h?h.distance:4};const cubes=[],lo=[],hi=[],cams=[],pn=[];
 for(const [c,n] of MIR){const t=n[0]?V(0,0,1):V(1,0,0),N=V(...n),o=c.clone().addScaledVector(N,.12),a=c.clone(),b=c.clone(),e=hit(o,N)+.12,f=hit(o,t),g=hit(o,t.clone().negate()),far=c.clone().addScaledVector(N,e);a.min(far).min(c.clone().addScaledVector(t,-g));b.max(far).max(c.clone().addScaledVector(t,f));a.y=0;b.y=2.8;lo.push(a);hi.push(b);
  const rt=new THREE.WebGLCubeRenderTarget(mob?384:768,{type:THREE.HalfFloatType,generateMipmaps:false,minFilter:THREE.LinearFilter}),cc=new THREE.CubeCamera(.03,900,rt);cc.position.copy(c).addScaledVector(N,.02);cams.push(cc);cubes.push(rt.texture);pn.push(N)}
 const full=a=>[0,1,2,3].map(i=>a[Math.min(i,a.length-1)]);
 const M=new THREE.ShaderMaterial({side:2,uniforms:{c0:{value:full(cubes)[0]},c1:{value:full(cubes)[1]},c2:{value:full(cubes)[2]},c3:{value:full(cubes)[3]},pc:{value:full(MIR.map(m=>m[0]))},pn:{value:full(pn)},lo:{value:full(lo)},hi:{value:full(hi)}},vertexShader:'varying vec3 w,n;void main(){w=position;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform samplerCube c0,c1,c2,c3;uniform vec3 pc[4],pn[4],lo[4],hi[4];varying vec3 w,n;
  float far(int i){vec3 q=w-pc[i];return abs(dot(q,pn[i]))+.1*length(q);}   /* which mirror is this piece of glass */
  vec3 bend(vec3 r,int i){vec3 a=(mix(lo[i],hi[i],step(0.,r))-w)/(r+sign(r)*1e-5);a=max(a,0.);float t=min(a.x,min(a.y,a.z));return w+r*max(t,.05)-pc[i];}
  void main(){vec3 r=reflect(normalize(w-cameraPosition),normalize(n)),c;float a=far(0),b=far(1),e=far(2),f=far(3),m=min(min(a,b),min(e,f));if(a==m)c=textureCube(c0,bend(r,0)).rgb;else if(b==m)c=textureCube(c1,bend(r,1)).rgb;else if(e==m)c=textureCube(c2,bend(r,2)).rgb;else c=textureCube(c3,bend(r,3)).rgb;
  gl_FragColor=vec4(c*.93,1.);
#include <tonemapping_fragment>
}`});M.onBeforeCompile=grade;return{mat:M,cams,cubes}}

/* ---- homes: every home is one package (homes/C3/...): shapes, light, views, walking grid. The floors below and the town are shared ---- */
const DIR=k=>`../homes/${k}/`,ZF=n=>60.59+3.76*(n-14),BAND=n=>n<6?'A':n<11?'B':'C',HIGH={C:84,B:61.44,A:42.64,Ci:58.43,Bi:39.63,Ai:20.83},NONE=new THREE.DataTexture(new Uint8Array([128,128,128,255]),1,1);NONE.channel=1;NONE.needsUpdate=true;
let KEY='',FLOOR=14,META=null,turn=Promise.resolve();
const load=(u,tag)=>{const h=HERE(u),q=SOON.get(h);if(q){SOON.delete(h);return q}return grab(h,{tag})},json=async b=>JSON.parse(await b.text()),SOON=new Map,
 unzip=async b=>{const h=new Uint8Array(await b.slice(0,2).arrayBuffer());return h[0]==31&&h[1]==139?new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():b.arrayBuffer()},pack=(d,tag)=>track(Promise.all([load(d+'home.json',tag).then(json),load(d+'home.bin.gz',tag).then(unzip)]));
const AHEAD=new Map,ahead=k=>{if(k!=KEY&&!AHEAD.has(k)){const p=pack(DIR(k),'home:'+k);p.catch(()=>AHEAD.delete(k));AHEAD.set(k,p)}return AHEAD.get(k)};
let glass,inner;const mx=new THREE.Matrix4();
async function put(J,B){const made=[];await Promise.all(J.groups.map(async g=>{let one;await Promise.all(g.parts.map(async p=>{const isG=g.g.startsWith('glass'),low=g.g.endsWith('13'),m=isG?(p.m=='k_glassy'?inner:glass):(g.g=='t13'||g.g=='t14')?(one??=material(p.m,g.g,J,NONE)):material(p.m,g.g,J,NONE),geo=geometry(p,g,B),mat=await m;
  let o;if(low){o=new THREE.InstancedMesh(geo,mat,15);for(let i=0;i<15;i++)o.setMatrixAt(i,mx.makeTranslation(0,-3.76*i,0));o.frustumCulled=false}else o=new THREE.Mesh(geo,mat);
  o.name=g.g+':'+p.m;o.matrixAutoUpdate=false;if(isG)o.renderOrder=5;if(p.m=='k_sheer')o.renderOrder=4;if(g.g=='ceil')o.visible=false;made.push([g.g,o])}))}));return made}
async function boot(){const [[J,B],room]=await Promise.all([pack('low/'),tex1('tex/room.jpg',{an:1}),lut('lut.png').then(t=>U.lut.value=LUT.out=t)]);
 room.mapping=THREE.EquirectangularReflectionMapping;const pm=new THREE.PMREMGenerator(R);{const tm=R.toneMapping;R.toneMapping=THREE.NoToneMapping;ENV=pm.fromEquirectangular(room).texture;R.toneMapping=tm}
 scene.add(town());glass=pane();inner=pane(1);for(const [g,o] of await put(J,B)){(GR[g]??=[]).push(o);scene.add(o)}}
function clear(){for(const g in GR)if(!g.endsWith('13')){for(const o of GR[g]){scene.remove(o);o.geometry.dispose();if(o.material!=glass&&o.material!=inner)o.material.dispose()}delete GR[g]}if(SL.o){scene.remove(SL.o);SL.o.geometry.dispose();SL.o.material.dispose();SL.o=null}
 for(const m of Object.values(MR)){m.mat.dispose();m.cams.forEach(c=>c.renderTarget.dispose())}MR={};LAMP.length=0;for(const id in HOLD)if(id.startsWith('lm:'))drop(id)}
/* show home `key` on floor n. The old picture stays on the screen until the new home is complete */
function open(key,n=14){return turn=turn.catch(()=>{}).then(async()=>{if(key==KEY&&n==FLOOR)return;await busyT;const [J,B]=key==KEY?[]:await ahead(key);AHEAD.delete(key);stat.busy=true;try{
 if(BAND(n)!=BAND(FLOOR)||!KEY)for(const id in HOLD)if(id.startsWith('city:'))drop(id);FLOOR=n;
 if(J){clear();KEY=key;META=J.meta;for(const [g,o] of await put(J,B)){(GR[g]??=[]).push(o);scene.add(o)}
  GRID=J.walk;const v=a=>P(...a);fitViews();IN.splice(0,99,...META.stand.map(q=>q&&q.map(v)));ROOMS.splice(0,99,...META.rooms);MIR.splice(0,99,...META.mirrors.map(m=>[V(m[0],m[1],m[2]),[m[3],m[4],m[5]]]));
  U.cw.value.set(...META.cw);U.lbox.value.set(...META.leaf);box.set(P(META.box[0],META.box[1],0),P(META.box[2],META.box[3],1.6));SL.o=META.slat?slats(GR.furn.find(o=>o.name=='furn:k_walnut'),NONE):null;buttons()}
 for(const g of['t13','glass13'])for(const o of GR[g]){o.count=n-1;o.visible=n>1&&!inside}
 await both('out');paint();await R.compileAsync(scene,cam);mirror()}finally{stat.busy=false;dirty=3}})}

/* time of day, 0 to 3: day, golden hour, blue hour, night. Values between two steps fade. Only the blue hour is loaded with the page, the others when the slider asks for them */
const TIMES=['day','gold','blue','night'],LOOK={
 day:{haze:[.80,.86,.92,.22],open:1.7,sheer:[2.45,2.0,1.58],leafIn:[.8,.85,.94],leafOut:[4.55,5.32,5.3],leafInO:[.97,1.1,1.34],leafOutO:[2.0,2.32,2.25]},
 gold:{haze:[.90,.78,.66,.26],open:1.25,sheer:[1.85,1.28,.84],leafIn:[0.94,0.93,0.91],leafOut:[1.63,1.48,1.15],leafInO:[1.24,1.16,1.02],leafOutO:[2.52,2.1,1.42]},
 blue:{haze:[.49,.53,.63,.28],open:1,sheer:[1.274,.956,.673],leafIn:[1,1,1],leafOut:[1,1,1],leafInO:[1,1,1],leafOutO:[1,1,1]},
 night:{haze:[.10,.13,.22,.20],open:1,sheer:[1.20,.90,.63],leafIn:[0.87,0.86,0.85],leafOut:[0.32,0.32,0.33],leafInO:[0.87,0.86,0.79],leafOutO:[0.39,0.4,0.43]}};
let T={a:'blue',b:'blue',k:0,v:2},want=2,busyT=null,rest=0;
async function pic(u,o={}){const b=await load(u),i=await createImageBitmap(b,{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none',...(mob&&!LITE&&o.half?{resizeWidth:o.half,resizeQuality:'high'}:{})}),t=new THREE.Texture(i);t.flipY=false;t.colorSpace=o.lin?THREE.NoColorSpace:THREE.SRGBColorSpace;t.anisotropy=o.an??4;if(o.nomip){t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;t.wrapS=THREE.RepeatWrapping}else t.channel=1;t.needsUpdate=true;await turnGL();R.initTexture(t);i.close();return t}
/* one big picture per frame goes to the graphics card once the page is open, so nothing stops while you move */
let gl1=Promise.resolve();const turnGL=()=>stat.ready&&!stat.busy?gl1=gl1.then(()=>new Promise(r=>{const t=setTimeout(r,60);requestAnimationFrame(()=>{clearTimeout(t);r()})})):null;
const FILES={out:['shell','furn','nb','t14','t13','slat'],in:['shell','furn','ceil','t14','slat']};
/* everything in the graphics memory has a name here; what is dropped is loaded again when it is needed */
const HOLD={},drop=id=>{const e=HOLD[id];delete HOLD[id];if(e?.v)(e.v.isTexture?[e.v]:Object.values(e.v)).forEach(t=>t.dispose())},has=id=>HOLD[id]?.v;
function hold(id,f){const h=HOLD[id];if(h)return h.v??h.p;const e=HOLD[id]={};return e.p=track(f()).then(v=>{e.v=v;if(HOLD[id]!==e){HOLD['x']=e;drop('x')}return v},x=>{if(HOLD[id]===e)delete HOLD[id];throw x})}
const under=n=>n=='blue'?'':n+'/',lmId=(n,m)=>`lm:${KEY}:${n}:${m}`,cityId=(n,m)=>`city:${BAND(FLOOR)}${m=='in'?'i':''}:${n}`;
/* light maps of one time, for the view from above (out) or for the rooms (in), and the town picture for this height */
function need(n,m){const k=KEY,c=cityId(n,m).split(':')[1];return Promise.all([hold(lmId(n,m),async()=>{const g={};await Promise.all(FILES[m].filter(f=>f!='slat'||META.slat).map(async f=>g[f]=await pic(`${f=='t13'?'low/':DIR(k)}lm/${under(n)}${f}${m=='in'?'_in':''}.webp`,{an:f[0]=='t'?16:4,half:/shell|furn/.test(f)?2048:0})));return g}),hold(cityId(n,m),()=>pic(`tex/city_${c}${n=='blue'?'':'_'+n}.${LITE?'webp':'jpg'}`,{lin:1,nomip:1,an:1,half:4096}))])}
const soon=()=>{if(inside||!stat.ready||stat.busy||has(lmId(T.a,'in')))return false;const id=KEY+T.a+BAND(FLOOR);if(soon.id!=id){soon.id=id;soon.on=0;SOON.clear();const u=T.a=='blue'?'':'_'+T.a,F=[...FILES.in.filter(f=>f!='slat'||META.slat).map(f=>`${DIR(KEY)}lm/${under(T.a)}${f}_in.webp`),`tex/city_${BAND(FLOOR)}i${u}.${LITE?'webp':'jpg'}`,...(LUT.inn?[]:['lut_in.png'])];for(const f of F){const h=HERE(f),q=grab(h);soon.on++;SOON.set(h,q);q.catch(()=>{}).finally(()=>{if(soon.id==id)soon.on--})}}return soon.on>0};
const both=m=>Promise.all([need(T.a,m),need(T.b,m)]);
function paint(){const m=inside?'in':'out',a=has(lmId(T.a,m)),b=has(lmId(T.b,m)),ca=has(cityId(T.a,m)),cb=has(cityId(T.b,m));if(!a||!b||!ca||!cb)return;for(const g in a){(UB[g]??={value:null}).value=b[g];if(g=='slat')SL.o.material.lightMap=a[g];else if(g[0]=='t')GR[g][0].material.map=a[g];else for(const o of GR[g])if(o.material.lightMap)o.material.lightMap=a[g]}
 const h=HIGH[BAND(FLOOR)+(inside?'i':'')];U.gh.value=h;U.eye.value.y=h-ZF(FLOOR);
 const p=LOOK[T.a],q=LOOK[T.b],k=T.k,mx=n=>p[n].map((v,i)=>v+(q[n][i]-v)*k),o=inside?'':'O';const on=(T.a=='day'?0:1)*(1-k)+(T.b=='day'?0:1)*k;for(const [m,a,b] of LAMP)m.color.setRGB(b[0]+(a.r-b[0])*on,b[1]+(a.g-b[1])*on,b[2]+(a.b-b[2])*on);U.mixT.value=k;U.cityA.value=ca;U.cityB.value=cb;U.haze.value.set(...mx('haze'));U.open.value=p.open+(q.open-p.open)*k;U.sheer.value.set(...mx('sheer'));U.leafIn.value.set(...mx('leafIn'+o));U.leafOut.value.set(...mx('leafOut'+o));dirty=3}
/* before you touch the slider: the neighbouring times, then the rest where there is enough memory, one after the other */
const WARM=new Set;let warmT=null;const ALLT=!mob&&(navigator.deviceMemory??8)>=8;
function warm(){if(warmT||busyT||stat.busy||!stat.ready||fly)return warmT;return warmT=(async()=>{const m=inside?'in':'out',k=KEY,f=FLOOR,i=TIMES.indexOf(T.a),d=n=>Math.abs(TIMES.indexOf(n)-i),L=TIMES.filter(n=>n!=T.a&&(ALLT||d(n)==1)).sort((p,q)=>d(p)-d(q));for(const n of L){if((inside?'in':'out')!=m||KEY!=k||FLOOR!=f||stat.busy||busyT||fly)break;if(has(lmId(n,m))&&has(cityId(n,m)))continue;for(const q of[n,T.a])WARM.add(lmId(q,m)).add(cityId(q,m));await need(n,m);
  /* draw it once, unseen (strength 0), so the graphics card really has it before you need it */
  if(!busyT&&!stat.busy&&T.a==T.b&&(inside?'in':'out')==m&&KEY==k){const b=has(lmId(n,m)),c=has(cityId(n,m));if(b&&c){for(const g in b)if(UB[g]&&g!='slat')UB[g].value=b[g];U.cityB.value=c;dirty=2;await new Promise(r=>setTimeout(r,120));if(T.a==T.b&&!busyT)paint()}}}})().catch(()=>{}).finally(()=>{warmT=null})}
/* when the slider rests: new pictures in the mirrors, and the times that are not needed leave the graphics memory */
function settle(){if(busyT||stat.busy||!stat.ready)return;mirror();const m=inside?'in':'out',keep=new Set([lmId(T.a,m),lmId(T.b,m),cityId(T.a,m),cityId(T.b,m),...(mob?[]:[lmId(T.a,inside?'out':'in')])]);const s=id=>WARM.has(id)&&(id.startsWith('lm:')?id.startsWith(`lm:${KEY}:`)&&id.endsWith(':'+m):id.startsWith(`city:${BAND(FLOOR)}${inside?'i':''}:`))&&(ALLT||Math.abs(TIMES.indexOf(id.split(':')[2])-TIMES.indexOf(T.a))<2);for(const id in HOLD)if(HOLD[id].v&&!keep.has(id)&&!s(id))drop(id)}
function time(v){want=Math.max(0,Math.min(3,v));clearTimeout(rest);return busyT??=(async()=>{for(;;){const w=want,i=Math.min(2,Math.floor(w)),k=w-i,a=TIMES[k>.995?i+1:i],b=TIMES[k<.005?i:i+1];const m=inside?'in':'out';await Promise.all([need(a,m),need(b,m)]);if((inside?'in':'out')!=m||!has(lmId(a,m))||!has(lmId(b,m)))continue;T={a,b,k:a==b?0:k,v:w};paint();if(want==w)break}})().finally(()=>{busyT=null;clearTimeout(rest);rest=setTimeout(settle,450)})}

/* camera */
const VIEWS=[];
/* a very wide home on an upright phone is seen from its short end */
const upright=()=>(canvas.clientWidth||innerWidth)<.8*(canvas.clientHeight||innerHeight);
function tall(e,t,wide){if(!wide||!upright())return e;const o=e.clone().sub(t);return new THREE.Vector3(Math.abs(o.z)+.01,o.y,Math.abs(o.z)>1?o.x*.4:0).add(t)}
function fitViews(){if(!META?.views)return;const [a,b,c,d]=META.box,w=c-a>1.7*(d-b);VIEWS.splice(0,99,...META.views.map(([n,e,t],i,L)=>{const T0=P(...t),E0=P(...e);return[n,i==0||i==L.length-1?tall(E0,T0,w):E0,T0]}))}
Object.assign(ctl,{enableDamping:true,dampingFactor:.07,rotateSpeed:.55,zoomSpeed:.7,panSpeed:.7,minDistance:2.2,maxDistance:36,maxPolarAngle:1.32,screenSpacePanning:false,zoomToCursor:true});
let fly=null;const ease=t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2,box=new THREE.Box3(P(-1,-1,0),P(12.2,11.8,1.6)),all=new THREE.Box3(P(0,0,0),P(32,19,1.6));
const narrow=()=>Math.max(1,1.45/Math.max(cam.aspect,.5));
function to(e,t,ms=1700,calm=1){const k=narrow(),b=t.clone(),eye=e.clone().sub(t).multiplyScalar(k).clampLength(0,ctl.maxDistance),s0=new THREE.Spherical().setFromVector3(cam.position.clone().sub(ctl.target)),s1=new THREE.Spherical().setFromVector3(eye);let d=s1.theta-s0.theta;d-=Math.round(d/(2*Math.PI))*2*Math.PI;
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)ms=1;fly={t0:performance.now(),ms,s0,s1,d,a:ctl.target.clone(),b,c0:U.calm.value,c1:calm};ctl.enabled=false;dirty=3}
function go(i,ms){[...$('#rooms').children].forEach((b,j)=>b.setAttribute('aria-pressed',j==i));stat.wide=false;to(VIEWS[i][1],VIEWS[i][2],ms)}

/* walking inside at eye level */
const IN=[];
let inside=false,yaw=0,pitch=0,path=[],keys={},glide=null,back=0;const veil=document.createElement('div');veil.id='veil';document.body.append(veil);const wait=ms=>new Promise(r=>setTimeout(r,ms)),shade=async f=>{veil.classList.add('on');await wait(260);await f();dirty=3;await wait(60);veil.classList.remove('on')};
const cell=(x,z)=>[Math.floor((x+5.55-GRID.x)/GRID.c),Math.floor((z+5.358-GRID.y)/GRID.c)],free2=(i,j)=>GRID.rows[j]?.[i]=='1',ok=(x,z)=>free2(...cell(x,z)),mid=(i,j)=>[(i+.5)*GRID.c-5.55+GRID.x,(j+.5)*GRID.c-5.358+GRID.y];
function near(x,z,r=26){const [a,b]=cell(x,z);let m=null,d=1e9;for(let j=b-r;j<=b+r;j++)for(let i=a-r;i<=a+r;i++)if(free2(i,j)){const q=(i-a)**2+(j-b)**2;if(q<d){d=q;m=[i,j]}}return m}
function route(a,b){const w=GRID.w,id=(i,j)=>j*w+i,from=new Map([[id(...a),-1]]),q=[a],end=id(...b);for(let h=0;h<q.length;h++){const [i,j]=q[h];if(id(i,j)==end)break;for(const [x,y] of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const n=id(i+x,j+y);if(free2(i+x,j+y)&&free2(i+x,j)&&free2(i,j+y)&&!from.has(n)){from.set(n,id(i,j));q.push([i+x,j+y])}}}
 if(!from.has(end))return null;let r=[];for(let k=end;k!=-1;k=from.get(k))r.unshift(mid(k%w,Math.floor(k/w)));const see=(p,q)=>{const n=Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/.04);for(let i=0;i<=n;i++)if(!ok(p[0]+(q[0]-p[0])*i/n,p[1]+(q[1]-p[1])*i/n))return false;return true},o=[r[0]];for(let i=0;i<r.length-1;){let j=r.length-1;while(j>i+1&&!see(r[i],r[j]))j--;o.push(r[j]);i=j}return o.slice(1)}
function pose(i){const [e,t]=IN[i];cam.position.copy(e);const d=t.clone().sub(e);yaw=Math.atan2(-d.x,-d.z);pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));path=[]}
function light(on){U.inn.value=on?1:0;U.ev.value=on?2**.45:1;U.lut.value=on?LUT.inn:LUT.out;inside=on;paint();GR.t14[0].material.color.setRGB(...on?[1,1,1]:[1.05,1,.86]);for(const g of['nb','t13','glass13'])GR[g]?.forEach(o=>o.visible=!on&&(g=='nb'||FLOOR>1));GR.ceil.forEach(o=>o.visible=on);mirror();ctl.enabled=!on;fly=null;size()}
const press=i=>(room=i,stat.onroom?.(i),0)||[...$('#rooms').children].forEach((b,j)=>{b.setAttribute('aria-pressed',j==i);const r=$('#rooms').parentElement;if(j==i&&r.scrollWidth>r.clientWidth)r.scrollTo({left:b.offsetLeft-(r.clientWidth-b.offsetWidth)/2,behavior:'smooth'})});
async function walk(on,i=1){if(on)LUT.inn??=await lut('lut_in.png');await turn;await busyT;await both(on?'in':'out');await shade(()=>{light(on);if(on){pose(IN[i]?i:1);press(IN[i]?i:1)}else{cam.up.set(0,1,0);const [,e,t]=VIEWS[0];cam.position.copy(e.clone().sub(t).multiplyScalar(narrow()).clampLength(0,ctl.maxDistance).add(t));ctl.target.copy(t);press(0)}});$('#walk').textContent=on?'See from above':'Walk inside';document.body.classList.toggle('in',on)}
const wb=$('#walk');wb.onclick=()=>walk(!inside,[...$('#rooms').children].findIndex(b=>b.getAttribute('aria-pressed')=='true'));
function choose(i){if(!inside)return go(i);if(!IN[i])return walk(false).then(()=>go(i));shade(()=>{pose(i);press(i)})}
const at=e=>{const b=canvas.getBoundingClientRect();return new THREE.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2)};let drag=null;canvas.addEventListener('pointerdown',e=>{if(inside){drag={x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,t:performance.now()};canvas.setPointerCapture(e.pointerId)}});
canvas.addEventListener('pointermove',e=>{if(!inside||!drag)return;const k=cam.fov*Math.PI/180/canvas.clientHeight;yaw+=(e.clientX-drag.x)*k;pitch=Math.max(-1.2,Math.min(1.1,pitch+(e.clientY-drag.y)*k));drag.x=e.clientX;drag.y=e.clientY;dirty=3});
canvas.addEventListener('pointerup',e=>{if(!inside||!drag)return;const c=Math.hypot(e.clientX-drag.x0,e.clientY-drag.y0)<6;drag=null;if(!c)return;const r=new THREE.Raycaster();r.setFromCamera(at(e),cam);let d=r.ray.direction,o=r.ray.origin,t=d.y<-.02?Math.min(-o.y/d.y,9):4;/* a tap on a wall or door stops in front of it */r.far=t-.05;const hit=r.intersectObjects(GR.shell,false)[0];if(hit)t=Math.max(0,hit.distance-.3/Math.max(.3,Math.hypot(d.x,d.z)));const n=near(o.x+d.x*t,o.z+d.z*t);if(!n)return;const a=near(cam.position.x,cam.position.z);path=ok(cam.position.x,cam.position.z)||a&&Math.hypot(mid(...a)[0]-cam.position.x,mid(...a)[1]-cam.position.z)<.6?route(a,n)??[]:[];if(!path.length&&!ok(cam.position.x,cam.position.z)){const m=mid(...n);shade(()=>cam.position.set(m[0],1.5,m[1]))}});
canvas.addEventListener('wheel',e=>{if(inside){const s=-Math.sign(e.deltaY)*.22;step(-Math.sin(yaw)*s,-Math.cos(yaw)*s)}},{passive:true});
addEventListener('keydown',e=>{if(inside&&/^(Arrow|Key[WASD])/.test(e.code)&&e.target.tagName!='BUTTON'){keys[e.code]=1;path=[];dirty=3;e.preventDefault()}});addEventListener('keyup',e=>{keys[e.code]=0});addEventListener('blur',()=>keys={});
function step(dx,dz){const p=cam.position,here=ok(p.x,p.z);if(!here){const n=near(p.x,p.z);if(!n)return;const m=mid(...n);if(Math.hypot(m[0]-p.x,m[1]-p.z)>.7)return;p.x+=(m[0]-p.x)*.5;p.z+=(m[1]-p.z)*.5;dirty=3;return}if(ok(p.x+dx,p.z+dz)){p.x+=dx;p.z+=dz}else if(ok(p.x+dx,p.z))p.x+=dx;else if(ok(p.x,p.z+dz))p.z+=dz;dirty=3}
/* the menu shows the room you stand in: plan metres, x0 y0 x1 y1, button */
const ROOMS=[];let room=0;
const where=()=>{const x=cam.position.x+5.55,y=cam.position.z+5.358,m=ROOMS.find(q=>x>=q[0]&&y>=q[1]&&x<q[2]&&y<q[3]);if(m&&m[4]!=room)press(m[4])};
let last=0;function walker(now){const px=cam.position.x,pz=cam.position.z;const dt=Math.min(.1,(now-last)/1000);last=now;const f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),s=(keys.KeyD?1:0)-(keys.KeyA?1:0),t=(keys.ArrowLeft?1:0)-(keys.ArrowRight?1:0);if(t){yaw+=t*1.5*dt;dirty=3}if(f||s){const v=1.7*dt/Math.hypot(f,s);step((-Math.sin(yaw)*f+Math.cos(yaw)*s)*v,(-Math.cos(yaw)*f-Math.sin(yaw)*s)*v)}
 if(path.length){const [x,z]=path[0],dx=x-cam.position.x,dz=z-cam.position.z,d=Math.hypot(dx,dz),v=1.9*dt;if(d<=v){cam.position.x=x;cam.position.z=z;path.shift()}else{cam.position.x+=dx/d*v;cam.position.z+=dz/d*v;let q=Math.atan2(-dx,-dz)-yaw;q-=Math.round(q/(2*Math.PI))*2*Math.PI;if(!drag&&path.length>1||Math.abs(q)<1.2)yaw+=q*Math.min(1,dt*2.2);pitch+=(-.08-pitch)*Math.min(1,dt)}dirty=3}
 if(cam.position.x!=px||cam.position.z!=pz)where();cam.position.y+=(1.5-cam.position.y)*.2;cam.rotation.set(pitch,yaw,0,'YXZ')}
function buttons(){$('#rooms').textContent='';VIEWS.forEach(([n],i)=>{const b=document.createElement('button');b.textContent=n;b.onclick=()=>choose(i);$('#rooms').append(b)})}
const free=()=>{if(inside)return;if(fly){fly=null;ctl.enabled=true}[...$('#rooms').children].forEach(b=>b.setAttribute('aria-pressed',false))};
canvas.addEventListener('pointerdown',free);canvas.addEventListener('wheel',free,{passive:true});ctl.addEventListener('change',()=>dirty=3);
canvas.addEventListener('keydown',e=>{const k={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,-.08],ArrowDown:[0,.08]}[e.key],z={'+':.88,'=':.88,'-':1.13}[e.key];if(inside||!k&&!z)return;e.preventDefault();free();const s=new THREE.Spherical().setFromVector3(cam.position.clone().sub(ctl.target));if(k){s.theta+=k[0];s.phi=Math.min(1.32,Math.max(.02,s.phi+k[1]))}else s.radius=Math.min(36,Math.max(2.2,s.radius*z));cam.position.setFromSpherical(s).add(ctl.target);dirty=3});
const stat=window.APT={wide:false};function size(){fitViews();const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight;R.setPixelRatio(Math.min(devicePixelRatio,mob?1.5:2));R.setSize(w,h,false);cam.aspect=w/h;cam.fov=inside?Math.min(75,2*Math.atan(.9/Math.max(cam.aspect,.9))*180/Math.PI):2*Math.atan(18/38*9/16)*180/Math.PI;cam.near=inside?.04:.15;ctl.maxDistance=(stat.wide?52:Math.max(36,VIEWS?.[0]?.[1]?.distanceTo?.(VIEWS[0][2])*.88||0))*Math.min(1.75,narrow());aside();dirty=3}addEventListener('resize',size);
/* room for the info card: the picture slides left and up and gets a little smaller; stat.card (0 or 1) says if the card is there */
let beside=0;function aside(){const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight,k=inside||w<=1000?0:beside;cam.zoom=1-.1*k;if(k)cam.setViewOffset(w,h,Math.min(170,w*.12)*k,h*.012*k,w,h);else cam.clearViewOffset();cam.updateProjectionMatrix()}
Object.defineProperties(Object.assign(stat,{THREE,P,scene,cam,ctl,R,go,to,size,U,VIEWS,walk,choose,canvas,tall,time,warm,soon,open,ahead,want(k,n){const o=OPT.home[0];OPT.home=[k,n];if(o!=k&&KEY!=o)cancel('home:'+o)},LOOK,HOLD,FILES,GR,look(y,p){yaw=y;pitch=p;dirty=3},draw(){dirty=3},ready:false,frames:0}),{inside:{get:()=>inside},path:{get:()=>path},yaw:{get:()=>yaw},room:{get:()=>room},flying:{get:()=>!!fly},now:{get:()=>T},home:{get:()=>KEY},floor:{get:()=>FLOOR},meta:{get:()=>META}});
function frame(now){requestAnimationFrame(frame);{const t=stat.card?1:0;if(beside!=t&&!stat.off){beside+=(t-beside)*.09;if(Math.abs(t-beside)<.002)beside=t;aside();dirty=3}}
 if(stat.drive){stat.drive(now);dirty=3}else if(inside)walker(now);else if(fly){const t=Math.min(1,(now-fly.t0)/fly.ms),k=ease(Math.max(0,t)),s=new THREE.Spherical(THREE.MathUtils.lerp(fly.s0.radius,fly.s1.radius,k),THREE.MathUtils.lerp(fly.s0.phi,fly.s1.phi,k),fly.s0.theta+fly.d*k);ctl.target.lerpVectors(fly.a,fly.b,k);cam.position.setFromSpherical(s).add(ctl.target);cam.lookAt(ctl.target);U.calm.value=fly.c0+(fly.c1-fly.c0)*k;dirty=3;if(t>=1){fly=null;ctl.enabled=true;ctl.update()}}
 else{ctl.update();const c=ctl.target.clone().clamp(stat.wide?all.min:box.min,stat.wide?all.max:box.max).sub(ctl.target);if(c.lengthSq()>1e-8){ctl.target.add(c);cam.position.add(c);dirty=3}}
 if(dirty>0&&!stat.off&&!stat.busy){dirty--;R.render(scene,cam);stat.frames++;stat.tick?.()}}
size();cam.position.copy(P(-15,-13,34));ctl.target.copy(P(5.6,5.7,0));
/* the home you asked for last wins, also when you change your mind while the first one is loading */
OPT.home??=['C1',14];const firstHome=async()=>{for(;;){const [k,n]=OPT.home,same=()=>OPT.home[0]==k&&OPT.home[1]==n;try{await open(k,n)}catch(e){if(same())throw e}if(same())return}};
boot().then(firstHome).then(async()=>{R.render(scene,cam);stat.ready=true;$('#load').classList.add('off');requestAnimationFrame(frame);if(OPT.hold)OPT.onready?.();else go(0,3200)}).catch(e=>{console.error(e);$('#msg').textContent='The 3D view could not open on this device.'});
