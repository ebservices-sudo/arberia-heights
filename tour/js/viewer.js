/*! © 2026 EB Services. All rights reserved. No copying or reuse without written permission. See LICENSE. */
import * as THREE from 'three';
import {OrbitControls} from 'orbit';import {grab,cancel} from './net.js';
/* The live 3D. Two levels of the same homes:
   the light floor: all homes of a floor with their furniture and light, one finished picture per home (3d/fl), here within seconds, the same for floors 1 to 14
   the detailed home: loads behind it and fades in at the same place when it is complete */
const OPT=window.APT_OPT,LITE=!!OPT.lite,BIG=OPT.big,ROOT=BIG+(LITE?'phone/home/':'home/'),FLR=BIG+'fl/',HERE=u=>new URL(u,ROOT).href,V=(x,y,z)=>new THREE.Vector3(x,y,z),P=(px,py,h=0)=>V(px-5.55,h,py-5.358);   // plan metres -> scene
const LM={shell:4,furn:8,nb:1.5,t14:1,t13:8,ceil:4},ROOM_EV=2**1.5,mob=LITE,box$=OPT.box;
const canvas=OPT.canvas,R=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
R.debug.checkShaderErrors=/[?&]check/.test(location.search);
R.outputColorSpace=THREE.LinearSRGBColorSpace; R.toneMapping=THREE.CustomToneMapping;                                 // the colour table below already gives screen colours
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.15,900),ctl=new OrbitControls(cam,canvas),wait=ms=>new Promise(r=>setTimeout(r,ms));
const A=Math.min(8,R.capabilities.getMaxAnisotropy()); let dirty=3;
const stat=window.APT={wide:false,ready:false,frames:0};
/* one big picture per frame goes to the graphics card, so nothing stops while you move */
let gl1=Promise.resolve();const turnGL=()=>gl1=gl1.then(async()=>{for(let i=0;i<(!stat.ready&&!LITE?3:window.BUSY?.()?150:50)&&(window.BUSY?.()||hand||fly||stat.drive);i++)await new Promise(r=>setTimeout(r,40));await new Promise(r=>{const t=setTimeout(r,60);requestAnimationFrame(()=>{clearTimeout(t);r()})});await gpuDone()});
/* the graphics card has finished what it got before: so big pictures never pile up into one long stop */
const gpuDone=async()=>{const g=R.getContext(),s=g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE,0);if(!s)return;g.flush();for(let i=0;i<50;i++){const q=g.clientWaitSync(s,0,0);if(q!=g.TIMEOUT_EXPIRED)break;await new Promise(r=>setTimeout(r,5))}g.deleteSync(s)};
const bitmap1=(b,o={})=>createImageBitmap(b,{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none',...o});
/* computer: big pictures are opened and turned over in a helper, on the page that is one stop of up to 0.2 s */
let hp=null,hn=0;const HJ=new Map,helper=()=>(hp??=[])[hn%4]??=(()=>{const w=new Worker(URL.createObjectURL(new Blob(["onmessage=async({data:d})=>{try{const i=await createImageBitmap(d.b,d.o);postMessage({k:d.k,i},[i])}catch(e){postMessage({k:d.k})}}"],{type:'text/javascript'})));w.onmessage=({data:d})=>{const j=HJ.get(d.k);HJ.delete(d.k);j?.(d.i)};w.onerror=()=>{for(const j of HJ.values())j();HJ.clear();hp=false};return w})();
const bitmap=async(b,o={})=>{if(LITE||hp===false||b.size<25e4)return bitmap1(b,o);let i=null;try{const w=helper(),k=hn++;i=await new Promise(r=>{HJ.set(k,r);w.postMessage({k,b,o:{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none',...o}})})}catch{hp=false}return i??bitmap1(b,o)};
const TEX=new Map,tex=(u,o={})=>{if(!TEX.has(u)){const p=tex1(u,o);p.catch(()=>TEX.delete(u));TEX.set(u,p)}return TEX.get(u)},tex1=async(u,o={})=>{const i=await bitmap(await load(u,o.tag)),t=new THREE.Texture(i);t.flipY=false;t.colorSpace=o.lin?THREE.NoColorSpace:THREE.SRGBColorSpace;t.wrapS=t.wrapT=o.clamp?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping;t.anisotropy=o.an??A;t.needsUpdate=true;await turnGL();R.initTexture(t);i.close();return t};

/* the same colours as the Blender pictures: log2 table 33x33x33 */
const U={lut:{value:null},ev:{value:1},inn:{value:0},cap:{value:0},calm:{value:1},mixT:{value:0},cityA:{value:null},cityB:{value:null},haze:{value:new THREE.Vector4(.49,.53,.63,.28)},open:{value:1},leafIn:{value:V(1,1,1)},leafOut:{value:V(1,1,1)},sheer:{value:V(1.274,.956,.673)},cw:{value:new THREE.Vector4(-1e3,-1e3,1e3,1e3)},lbox:{value:new THREE.Vector4(-100,-100,100,100)},eye:{value:V(0,23.41,0)},gh:{value:84},dim:{value:0}},LUT={},UB={};
THREE.ShaderChunk.tonemapping_pars_fragment=THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',`uniform highp sampler3D lut3; uniform float aptEv;
vec3 CustomToneMapping(vec3 c){ c=(log2(max(c*aptEv,vec3(.0009765625)))+10.)/16.; c=texture(lut3,clamp(c,0.,1.)*(32./33.)+.5/33.).rgb; return c+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.; }`);
const grade=s=>{s.uniforms.inn=U.inn;s.uniforms.lut3=U.lut;s.uniforms.aptEv=U.ev};
async function lut(f){const im=await createImageBitmap(await load(f),{colorSpaceConversion:'none',premultiplyAlpha:'none'}),n=33,c=(window.OffscreenCanvas?new OffscreenCanvas(n*n,n):Object.assign(document.createElement('canvas'),{width:n*n,height:n})),x=c.getContext('2d');x.drawImage(im,0,0);const d=x.getImageData(0,0,n*n,n).data,o=new Uint8Array(n*n*n*4);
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
 if(k=='shade'){/* its own picture: a copy of a texture whose picture is already closed stays empty in Safari */const t=await tex1('tex/linen.webp',{lin:1});t.repeat.setScalar(4.5);const m=flat({map:t,side:2});m.color.setRGB(1.75,1.146,.65);LAMP.push([m,m.color.clone(),[.80,.60,.40]]);return m}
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

/* shapes are decoded in a worker */
const GEO=new Worker(new URL('./geo.js',import.meta.url),{type:'module'}),JOBS=new Map;let jobs=0;GEO.onmessage=({data:d})=>{const j=JOBS.get(d.id);JOBS.delete(d.id);d.err?j[1](Error(d.err)):j[0](d.r)};GEO.onerror=e=>{for(const j of JOBS.values())j[1](Error(e.message||'worker'));JOBS.clear()};
const decode=m=>new Promise((ok,no)=>{const id=++jobs;JOBS.set(id,[ok,no]);GEO.postMessage({id,...m})}),shape=q=>{const G=new THREE.BufferGeometry();for(const k in q.a)G.setAttribute(k,new THREE.BufferAttribute(...q.a[k]));if(q.ix)G.setIndex(new THREE.BufferAttribute(q.ix,1));return G};

/* slatted strips behind the main bed: too fine for the big light map, so they have their own small one */
const SL={};
function slats(o,lm){const g=o.geometry,p=g.attributes.position,ix=g.index.array,isS=i=>{const x=p.getX(i),z=p.getZ(i);return x>5.34&&z>-5.07&&z<-1.14&&(z<-4.1||z>-2.1)},a=[],b=[];for(let i=0;i<ix.length;i+=3)(isS(ix[i])&&isS(ix[i+1])&&isS(ix[i+2])&&Math.max(p.getZ(ix[i]),p.getZ(ix[i+1]),p.getZ(ix[i+2]))-Math.min(p.getZ(ix[i]),p.getZ(ix[i+1]),p.getZ(ix[i+2]))<1.2?a:b).push(ix[i],ix[i+1],ix[i+2]);
 g.setIndex(b);const h=g.clone(),n=p.count,u=new Float32Array(n*2),c=new Float32Array(n*3);for(let i=0;i<n;i++){const z=p.getZ(i),r=z>-3,s=.18+.82*Math.min(1,Math.max(0,(5.45-p.getX(i))/.03));u[i*2]=Math.min(.995,Math.max(.005,(z-(r?-2.088:-5.058))/.93))*.5+(r?.5:0);u[i*2+1]=p.getY(i)/2.796;c.fill(s,i*3,i*3+3)}
 h.setAttribute('uv1',new THREE.BufferAttribute(u,2));h.setAttribute('color',new THREE.BufferAttribute(c,3));h.setIndex(a);const m=o.material.clone();m.onBeforeCompile=s=>lit(s,'slat');m.lightMap=lm;m.vertexColors=true;const q=new THREE.Mesh(h,m);q.name='slats';q.matrixAutoUpdate=false;scene.add(q);return q}
/* mirrors: a picture of the room taken at each mirror, bent to the walls of that room */
const MIR=[];let MR={};
const snap=m=>{show(true);U.cap.value=1;GR.furn.forEach(o=>{if(o.name=='furn:k_mirror')o.visible=false});m.cams.forEach(c=>c.update(R,scene));U.cap.value=0;m.v=T.v+KEY+FLOOR;dirty=3};
/* one mirror in a frame, so nothing stops while the home gets its detail */
async function slowMirror(){if(!MIR.length||!GR.furn)return true;const k=KEY,v=T.v+KEY+FLOOR,m=MR[inside]??=mirrors();if(m.v===v)return true;for(const c of m.cams)for(let i=0;i<6;i++){await turnGL();if(KEY!=k||SEL!=k||inside||T.v+KEY+FLOOR!=v||fly||stat.drive)return false;show(true);U.cap.value=1;GR.furn.forEach(o=>{if(o.name=='furn:k_mirror')o.visible=false});side(c,i);U.cap.value=0;GR.furn.forEach(o=>{if(o.name=='furn:k_mirror')o.visible=true});show(false)}m.v=v;dirty=3;return true}
/* one of the six sides of a mirror */
function side(c,i){if(c.coordinateSystem!==R.coordinateSystem){c.coordinateSystem=R.coordinateSystem;c.updateCoordinateSystem()}if(!c.parent)c.updateMatrixWorld();R.setRenderTarget(c.renderTarget,i);R.render(scene,c.children[i]);R.setRenderTarget(null)}
/* inside a room: one side of a mirror in a frame, so the first steps never stop. Until then it shows the picture from before */
let mirIn=0;async function mirrorIn(){if(!MIR.length||!GR.furn||!inside)return;const id=++mirIn,k=KEY,v=T.v+KEY+FLOOR,ok=()=>id==mirIn&&inside&&KEY==k&&T.v+KEY+FLOOR==v,old=MR[false]??MR[true];const m=MR[true]??=mirrors(),gl=()=>GR.furn.filter(o=>o.name=='furn:k_mirror');for(const o of gl())o.material=(m.v?m:MR[false]??m).mat;if(m.v===v)return;if(!m.v&&!m.wall){m.wall=1;const c0=R.getClearColor(new THREE.Color),a0=R.getClearAlpha(),t0=R.getRenderTarget();R.setClearColor(0x8a8178,1);for(const c of m.cams)for(let i=0;i<6;i++){R.setRenderTarget(c.renderTarget,i);R.clear()}R.setRenderTarget(t0);R.setClearColor(c0,a0)}let n=0;for(const c of m.cams)for(let i=0;i<6;i++){/* the very first one at once, while the still picture is in front */if(n++){if(n==2&&!pk)await wait(900);while(ok()&&drag&&!pk)await wait(80);await turnGL();if(!pk)await turnGL();if(!ok())return}gl().forEach(o=>o.visible=false);U.cap.value=1;side(c,i);U.cap.value=0;gl().forEach(o=>o.visible=true)}m.v=v;for(const o of gl())o.material=m.mat;dirty=3}
function mirror(){if(!MIR.length||!GR.furn)return;if(inside){mirrorIn();return}const m=MR[inside]??=mirrors();if(m.v!==T.v+KEY+FLOOR)snap(m);for(const o of GR.furn)if(o.name=='furn:k_mirror')o.material=m.mat}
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

/* ---- shared by all: the floors below, the town, light by time of day ---- */
const DIR=k=>`../homes/${k}/`,ZF=n=>60.59+3.76*(n-14),BAND=n=>n<6?'A':n<11?'B':'C',LAYOF=n=>n>14?'P':'C',HIGH={C:84,B:61.44,A:42.64,Ci:58.43,Bi:39.63,Ai:20.83},NONE=new THREE.DataTexture(new Uint8Array([128,128,128,255]),1,1);NONE.channel=1;NONE.needsUpdate=true;
let KEY='',FLOOR=OPT.floor??14,LAY=LAYOF(FLOOR),META=null,ALL=null,inside=false;
const load=(u,tag)=>{const h=HERE(u),q=SOON.get(h);if(q){SOON.delete(h);return q}return grab(h,{tag})},json=async b=>JSON.parse(await b.text()),SOON=new Map;
const pack=async(d,tag)=>{const [J,b]=await Promise.all([load(d+'home.json',tag).then(json),load(d+'home.bin.gz',tag)]);return[J,await decode({J:{groups:J.groups},blob:b})]};
const AHEAD=new Map,ahead=k=>{if(k!=KEY&&!AHEAD.has(k)){const p=pack(DIR(k),'home:'+k);p.then(()=>p.ok=1,()=>{if(AHEAD.get(k)==p)AHEAD.delete(k)});AHEAD.set(k,p);for(const q of AHEAD.keys())if(AHEAD.size>2&&q!=k&&q!=SEL){cancel('home:'+q);AHEAD.delete(q)}}return AHEAD.get(k)};
let glass,inner;const mx=new THREE.Matrix4();
async function put(J,D){const made=[];await Promise.all(D.map(async g=>{if(g.g=='nb')return;let one;await Promise.all(g.parts.map(async p=>{const isG=g.g.startsWith('glass'),low=g.g.endsWith('13'),m=isG?(p.m=='k_glassy'?inner:glass):(g.g=='t13'||g.g=='t14')?(one??=material(p.m,g.g,J,NONE)):material(p.m,g.g,J,NONE),geo=shape(p),mat=await m;
  let o;if(low){o=new THREE.InstancedMesh(geo,mat,15);for(let i=0;i<15;i++)o.setMatrixAt(i,mx.makeTranslation(0,-3.76*i,0));o.frustumCulled=false}else o=new THREE.Mesh(geo,mat);
  o.name=g.g+':'+p.m;o.matrixAutoUpdate=false;o.visible=false;if(isG)o.renderOrder=5;if(p.m=='k_sheer')o.renderOrder=4;made.push([g.g,o])}))}));return made}
function clear(){for(const g in GR)if(!g.endsWith('13')){for(const o of GR[g]){scene.remove(o);o.geometry.dispose();if(o.material!=glass&&o.material!=inner)o.material.dispose()}delete GR[g]}if(SL.o){scene.remove(SL.o);SL.o.geometry.dispose();SL.o.material.dispose();SL.o=null}
 for(const m of Object.values(MR)){m.mat.dispose();m.cams.forEach(c=>c.renderTarget.dispose())}MR={};LAMP.length=0;for(const id in HOLD)if(id.startsWith('lm:'))drop(id)}

const TIMES=['day','gold','blue','night'],LOOK={
 day:{haze:[.80,.86,.92,.22],open:1.7,sheer:[2.45,2.0,1.58],leafIn:[.8,.85,.94],leafOut:[4.55,5.32,5.3],leafInO:[.97,1.1,1.34],leafOutO:[2.0,2.32,2.25]},
 gold:{haze:[.90,.78,.66,.26],open:1.25,sheer:[1.85,1.28,.84],leafIn:[0.94,0.93,0.91],leafOut:[1.63,1.48,1.15],leafInO:[1.24,1.16,1.02],leafOutO:[2.52,2.1,1.42]},
 blue:{haze:[.49,.53,.63,.28],open:1,sheer:[1.274,.956,.673],leafIn:[1,1,1],leafOut:[1,1,1],leafInO:[1,1,1],leafOutO:[1,1,1]},
 night:{haze:[.10,.13,.22,.20],open:1,sheer:[1.20,.90,.63],leafIn:[0.87,0.86,0.85],leafOut:[0.32,0.32,0.33],leafInO:[0.87,0.86,0.79],leafOutO:[0.39,0.4,0.43]}};
let T={a:'blue',b:'blue',k:0,v:2},want=OPT.time??2,busyT=null,rest=0;
/* a very large picture goes to the graphics card in strips, one in a frame */
async function strips(i,o){const W=i.width,H=i.height,t=new THREE.DataTexture(null,W,H),h=256;t.colorSpace=o.lin?THREE.NoColorSpace:THREE.SRGBColorSpace;t.minFilter=t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;t.anisotropy=o.an??4;if(o.round)t.wrapS=THREE.RepeatWrapping;if(o.ch)t.channel=o.ch;t.source.dataReady=false;t.needsUpdate=true;await turnGL();R.initTexture(t);for(let y=0;y<H;y+=h){/* the real room goes first */while(pk&&!inside)await wait(120);if(inside||KEY)await rested(300);const c=await createImageBitmap(i,0,y,W,Math.min(h,H-y),{premultiplyAlpha:'none',colorSpaceConversion:'none'}),s=new THREE.Texture(c);s.flipY=false;await turnGL();R.copyTextureToTexture(s,t,null,new THREE.Vector2(0,y));c.close();s.dispose()}i.close();return t}
async function pic(u,o={}){const b=await load(u,o.tag),i=await bitmap(b);if(i.width>4096)return strips(i,o);const t=new THREE.Texture(i);t.flipY=false;t.colorSpace=o.lin?THREE.NoColorSpace:THREE.SRGBColorSpace;t.anisotropy=o.an??4;if(o.nomip){t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;if(o.round)t.wrapS=THREE.RepeatWrapping}if(o.ch)t.channel=o.ch;t.needsUpdate=true;await turnGL();R.initTexture(t);i.close();return t}
/* everything in the graphics memory has a name here; what is dropped is loaded again when it is needed */
const HOLD={},drop=id=>{const e=HOLD[id];delete HOLD[id];if(e?.v)(e.v.isTexture?[e.v]:Object.values(e.v)).forEach(t=>t.dispose())},has=id=>HOLD[id]?.v;
function hold(id,f){const h=HOLD[id];if(h)return h.v??h.p;const e=HOLD[id]={};return e.p=f().then(v=>{e.v=v;if(HOLD[id]!==e){HOLD['x']=e;drop('x')}return v},x=>{if(HOLD[id]===e)delete HOLD[id];throw x})}

/* ---- the light floor ---- */
const KEYS={C:['CX','C1','C2','C3','C4','C5','C6'],P:['PX','P1','P2','P3']},LT={},WHOLE=new THREE.Vector4(0,0,1,1);let SPEC=null;
const flat2=()=>new THREE.ShaderMaterial({side:2,uniforms:{a:{value:null},b:{value:null},ra:{value:WHOLE},rb:{value:WHOLE},mixT:U.mixT,dim:U.dim,cap:U.cap,other:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform sampler2D a,b;uniform vec4 ra,rb;uniform float mixT,dim,other,cap;varying vec2 u;void main(){vec3 c=texture2D(a,ra.xy+u*ra.zw).rgb;if(mixT>0.)c=mix(c,texture2D(b,rb.xy+u*rb.zw).rgb,mixT);c*=mix(vec3(1.),vec3(.40,.44,.52),dim*other);gl_FragColor=vec4(mix(c,pow(c,vec3(2.2))*.7,cap),1.);}'});
const tileOf=k=>{const i=KEYS[k[0]].indexOf(k);return new THREE.Vector4((i%4)/4,1-(Math.floor(i/4)+1)/2,1/4,1/2)},TILE={};
/* the shapes of all homes of a floor. The first call per layout does the work */
function shapes(L){return LT[L]??=(async()=>{SPEC??=grab(FLR+'fl.json').then(json);const J=await SPEC,M={};await Promise.all(KEYS[L].map(async k=>{const r=await decode({d:J[k],blob:await grab(FLR+k+'.bin.gz')}),o=new THREE.Mesh(shape(r.m),flat2());o.name='lt:'+k;const g=r.g?new THREE.Mesh(shape(r.g),k[1]=='X'?glass:inner):null;for(const q of[o,g])if(q){q.matrixAutoUpdate=false;q.visible=false;scene.add(q)}if(g)g.renderOrder=5;M[k]={o,g}}));return LT[L].M=M})().catch(e=>{delete LT[L];throw e})}
const flId=(k,t)=>`fl:${t}:${k}`,tinyId=(L,t)=>`flt:${L}:${t}`,town1=(b,t)=>`city:${b}:${t}`,town0=(b,t)=>`cityt:${b}:${t}`,town2=(b,t)=>`cityb:${b}:${t}`;
/* small versions of all light, for one time: a few hundred KB, so the slider answers at once */
const tiny=(t,L=LAY,b=BAND(FLOOR))=>Promise.all([hold(tinyId(L,t),()=>pic(`${FLR}tiny/${L}_${t}.webp`,{lin:1,nomip:1})),hold('t13t:'+t,()=>pic(`${FLR}tiny/t13_${t}.webp`,{ch:1})),hold(town0(b,t),()=>pic(`${FLR}tiny/city_${b}_${t}.webp`,{lin:1,nomip:1,an:1,round:1}))]);
const under=n=>n=='blue'?'':n+'/';
const sharp1=(t,L,b,K)=>Promise.all([...K.map(k=>hold(flId(k,t),()=>pic(`${FLR}${LITE?'small':'big'}/${k}_${t}.webp`,{lin:1,an:A}))),hold('t13:'+t,()=>pic(`low/lm/${under(t)}t13.webp`,{an:LITE?4:16,ch:1})),hold(town1(b,t),()=>pic(`${LITE?'':'../phone/home/'}tex/city_${b}${t=='blue'?'':'_'+t}.webp`,{lin:1,nomip:1,an:1,round:1}))]),sharp=(t,L=LAY,b=BAND(FLOOR))=>sharp1(t,L,b,KEYS[L]);
/* computers: the finest town, last of all, never before the home */
const fineTown=async()=>{const b=BAND(FLOOR),t=T.a;if(LITE||has(town2(b,t)))return;await hold(town2(b,t),()=>pic(`tex/city_${b}${t=='blue'?'':'_'+t}.jpg`,{lin:1,nomip:1,an:1,round:1,tag:'street'}));if(!inside&&!busyT)paint()};
const lightOf=(k,t)=>{const h=has(flId(k,t));if(h)return[h,WHOLE];const s=has(tinyId(k[0],t));return s?[s,TILE[k]??=tileOf(k)]:null},t13Of=t=>has('t13:'+t)??has('t13t:'+t),townOf=(b,t)=>has(town2(b,t))??has(town1(b,t))??has(town0(b,t));
const okTime=(t,n=FLOOR)=>KEYS[LAYOF(n)].every(k=>lightOf(k,t))&&!!t13Of(t)&&!!townOf(BAND(n),t),sharpTime=(t,n=FLOOR)=>KEYS[LAYOF(n)].every(k=>has(flId(k,t)))&&!!has('t13:'+t)&&!!has(town1(BAND(n),t));
const split=v=>{const i=Math.min(2,Math.floor(v)),k=v-i,a=TIMES[k>.995?i+1:i],b=TIMES[k<.005?i:i+1];return{a,b,k:a==b?0:k,v}};
/* is this floor ready to be shown now, at this time of day? */
const can=(n,v=want)=>{const q=split(v);return stat.ready&&!!LT[LAYOF(n)]?.M&&okTime(q.a,n)&&okTime(q.b,n)},fine=(n,v=want)=>can(n,v)&&sharpTime(split(v).a,n);
/* one home of a floor and the town, both sharp */
const crisp=(n,k,v=want)=>{const t=split(v).a;return can(n,v)&&!!has(flId(k,t))&&!!has(town1(BAND(n),t))},prepareOne=(n,k,v=want)=>Promise.all([prepare(n,v,false),sharp1(split(v).a,LAYOF(n),BAND(n),[k])]);
/* everything for a floor: first the small light, then the sharp one */
async function prepare(n,v=want,full=true){const q=split(v),L=LAYOF(n),b=BAND(n);await Promise.all([shapes(L),...[...new Set([q.a,q.b])].map(t=>tiny(t,L,b))]);if(full)await sharp(q.a,L,b)}
/* show floor n. Only call it when can(n) is true */
function floor(n){if(inside)return;const L=LAYOF(n);if(L!=LAY)select(null);FLOOR=n;LAY=L;if(DET>0&&KEY[0]!=L)DET=0;for(const g of['t13','glass13'])for(const o of GR[g])o.count=Math.max(1,n-1);T=split(want);paint();dirty=3}

/* ---- the detailed home ---- */
let SEL=null,DET=0,det=false,refT=null,drawn='';const lmId=(n,m)=>`lm:${KEY}:${n}:${m}`,FILES={out:['shell','furn','slat'],in:['shell','furn','ceil','t14','slat']};
const lights=(n,m)=>{const k=KEY;return hold(lmId(n,m),async()=>{const g={};await Promise.all(FILES[m].filter(f=>f!='slat'||META.slat).map(async f=>g[f]=await pic(`${DIR(k)}lm/${under(n)}${f}${m=='in'?'_in':''}.webp`,{an:f[0]=='t'?16:4,ch:1,tag:'home:'+k})));return g})};
const CO={lin:1,nomip:1,an:1,round:1},inTown=n=>hold(`city:${BAND(FLOOR)}i:${n}`,()=>pic(`${BIG}phone/home/tex/city_${BAND(FLOOR)}i${n=='blue'?'':'_'+n}.webp`,CO));
/* computer: the large window view replaces the small one in a calm moment inside the room */
let bigT=null;function bigTown(){if(LITE||bigT)return;const n=T.a,b=BAND(FLOOR),id=`city:${b}i:${n}`,e=HOLD[id];if(!inside||!e?.v||e.big||T.k)return;bigT=(async()=>{const x=await pic(`tex/city_${b}i${n=='blue'?'':'_'+n}.jpg`,CO);if(HOLD[id]!==e){x.dispose();return}const old=e.v;e.v=x;e.big=1;paint();old.dispose()})().catch(()=>{}).finally(()=>bigT=null)}
const need=(n,m)=>Promise.all([lights(n,m),m=='in'?inTown(n):0]);
let envP=null;const env=()=>envP??=envNow().catch(e=>{envP=null;throw e});async function envNow(){if(ENV)return;const pic0=await bitmap(await load('tex/room.jpg')),room=new THREE.Texture(pic0);room.flipY=false;room.colorSpace=THREE.SRGBColorSpace;room.needsUpdate=true;room.mapping=THREE.EquirectangularReflectionMapping;await turnGL();const pm=new THREE.PMREMGenerator(R);pm.compileEquirectangularShader();await built();await turnGL();const tm=R.toneMapping;R.toneMapping=THREE.NoToneMapping;ENV=pm.fromEquirectangular(room).texture;R.toneMapping=tm;room.dispose();pic0.close()}
async function build(key){const [J,D]=await ahead(key);await env();if(SEL!=key)return;det=false;DET=0;clear();KEY='';META=null;const parts=await put(J,D);AHEAD.delete(key);KEY=key;META=J.meta;drawn='';for(const [g,o] of parts){(GR[g]??=[]).push(o);scene.add(o)}
 GRID=J.walk;const v=a=>P(...a);IN.splice(0,99,...META.stand.map(q=>q&&q.map(v)));ROOMS.splice(0,99,...META.rooms);MIR.splice(0,99,...META.mirrors.map(m=>[V(m[0],m[1],m[2]),[m[3],m[4],m[5]]]));U.cw.value.set(...META.cw);U.lbox.value.set(...META.leaf);SL.o=META.slat?slats(GR.furn.find(o=>o.name=='furn:k_walnut'),NONE):null}
/* no finger, no flight: a short calm moment */
const rested=async(ms=500)=>{while(hand||window.HAND||drag||fly||stat.drive||performance.now()-touched<ms)await wait(60)};
/* draw new parts once into one hidden point, a few per frame, so the graphics card has them before they are shown */
let small4=null;
/* every program is really finished, also the second one that see-through things need */
const built=async()=>{await wait(0);for(let i=0;i<600&&R.info.programs.some(p=>!p.isReady());i++)await wait(12)};
async function rehearse(){if(drawn==KEY)return;const k=KEY;if(MIR.length){/* the mirrors draw into a picture and need their own programs: made here, away from the page */R.setRenderTarget(small4??=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType}));const p=R.compileAsync(scene,cam);R.setRenderTarget(null);await p;await built();if(KEY!=k)return}const L=[...['shell','furn','leaf','glass','ceil','t14'].flatMap(g=>GR[g]??[]),SL.o].filter(Boolean);await R.compileAsync(scene,cam);await built();for(let i=0,m=1;i<L.length;i+=m){m=pk&&!drag?5:1;/* behind the picture of a room several parts at once */if(!pk)await rested();await turnGL();if(KEY!=k||inside)return;const vis=[];scene.children.forEach(o=>{vis.push([o,o.visible]);o.visible=false});for(const o of L.slice(i,i+m)){o.visible=true;o.frustumCulled=false}R.setScissorTest(true);R.setScissor(0,0,1,1);R.render(scene,cam);R.setScissorTest(false);for(const o of L.slice(i,i+m))o.frustumCulled=true;for(const [o,v] of vis)o.visible=v;/* the browser throws the whole picture away when one point is drawn: draw it again before it is shown */if(!stat.off)draw()}drawn=k}
/* bring the detailed version of the chosen home in, as soon as everything for it is here */
function refine(){return refT??=(async()=>{for(;;){const k=SEL,t=T.a;if(!k||inside||T.k)return;if(KEY!=k){if(LITE){await ahead(k);/* first the movement, then the heavy work */while((fly||stat.drive||window.BUSY?.())&&!pk&&!inside&&SEL==k)await wait(50);if(SEL!=k)continue}await build(k);continue}if(pk)return;if(!has(lmId(t,'out'))){await lights(t,'out');continue}if(drawn!=k){paintHome();await rehearse();continue}if(fly||stat.drive||stat.off||performance.now()-touched<220){await wait(60);continue}if(SEL!=k||T.a!=t||T.k||inside)continue;if(!det){paintHome();if(!await slowMirror())continue;if(MIR.length&&MR[inside]){const m=new THREE.Mesh(over.geometry,MR[inside].mat);await R.compileAsync(m,cam,scene);await built();if(SEL!=k||inside)continue}mirror();det=true;dirty=3}return}})().catch(e=>{if(e?.name!='AbortError')console.warn(e)}).finally(()=>{refT=null;if(SEL&&SEL!=KEY)refine()})}
/* choose a home (or none). The camera can go there at once: the light version is already standing */
function select(k){if(k==SEL)return;SEL=k;/* another home than the one that was guessed: its files stop, the line is free. The big street picture comes later */if(k)cancel('street');if(k)for(const [q,p] of AHEAD)if(q!=k&&q!=KEY&&!p.ok){AHEAD.delete(q);cancel('home:'+q)}if(!k||KEY!=k)det=false;if(k)for(const q in LT[k[0]]?.M??{})LT[k[0]].M[q].o.material.uniforms.other.value=q==k?0:q[1]=='X'?.55:1;fitViews();if(k){box.set(P(ALL[k].box[0],ALL[k].box[1],0),P(ALL[k].box[2],ALL[k].box[3],1.6));ahead(k)?.catch?.(()=>{});refine()}dirty=3}
/* what is drawn: d = the detailed home stands instead of its light version */
function show(d){const M=LT[LAY]?.M??{};for(const L in LT)for(const k in LT[L].M??{}){const v=!inside&&L==LAY&&!(d&&k==KEY),q=LT[L].M[k];q.o.visible=v;if(q.g)q.g.visible=v}const on=inside||d&&!!KEY;for(const g of['shell','furn','leaf'])GR[g]?.forEach(o=>o.visible=on);if(SL.o)SL.o.visible=on;GR.glass?.forEach(o=>o.visible=inside||on&&o.name=='glass:k_glassy');for(const g of['t14','ceil'])GR[g]?.forEach(o=>o.visible=inside);for(const g of['t13','glass13'])GR[g]?.forEach(o=>o.visible=!inside&&FLOOR>1)}
const over=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({transparent:true,depthTest:false,depthWrite:false,toneMapped:false})),overScene=new THREE.Scene(),overCam=new THREE.OrthographicCamera(-1,1,1,-1,0,2);over.position.z=-1;over.frustumCulled=false;overScene.add(over);over.material.map=NONE;let snapT=null;
/* nothing stands higher than 2.8 m above this floor: the air before it needs no depth, so surfaces lying on each other stop flickering */
function deep(){if(inside||stat.drive)return;const n=Math.max(.15,(cam.position.y-3.4)*.8);if(Math.abs(n-cam.near)>.01*n){cam.near=n;cam.updateProjectionMatrix()}}
/* from room to room: the old view stays for a moment and fades over the new one, never an empty window */
let gone=0;function keepView(){if(stat.off)return;gone=0;draw();const s=R.getDrawingBufferSize(new THREE.Vector2);if(!snapT||snapT.image.width!=s.x||snapT.image.height!=s.y){snapT?.dispose();snapT=new THREE.FramebufferTexture(s.x,s.y);over.material.map=snapT;over.material.needsUpdate=true}R.copyFramebufferToTexture(snapT);gone=1}
function draw(){draw1();if(gone>0&&(inside||pk)){over.material.opacity=gone*gone*(3-2*gone);R.autoClear=false;R.render(overScene,overCam);R.autoClear=true}}
function draw1(){if(pk&&!inside||pk?.o>=1){pano(1);return}deep();if(inside||DET<=0||DET>=1){show(inside||DET>=1);R.render(scene,cam);if(pk)pano(pk.o);return}const s=R.getDrawingBufferSize(new THREE.Vector2);if(!snapT||snapT.image.width!=s.x||snapT.image.height!=s.y){snapT?.dispose();snapT=new THREE.FramebufferTexture(s.x,s.y);over.material.map=snapT;over.material.needsUpdate=true}show(true);R.render(scene,cam);R.copyFramebufferToTexture(snapT);show(false);R.render(scene,cam);over.material.opacity=DET*DET*(3-2*DET);R.autoClear=false;R.render(overScene,overCam);R.autoClear=true}

/* ---- light by time of day ---- */
function paintHome(){const m=inside?'in':'out',a=has(lmId(T.a,m)),b=has(lmId(T.b,m));if(!a||!b)return false;for(const g in a){(UB[g]??={value:null}).value=b[g];if(g=='slat')SL.o.material.lightMap=a[g];else if(g[0]=='t')GR[g][0].material.map=a[g];else for(const o of GR[g])if(o.material.lightMap)o.material.lightMap=a[g]}return true}
function paint(){const bd=BAND(FLOOR),ca=inside?has(`city:${bd}i:${T.a}`):townOf(bd,T.a),cb=inside?has(`city:${bd}i:${T.b}`):townOf(bd,T.b);if(!ca||!cb)return;
 if(!inside){for(const k of KEYS[LAY]){const q=LT[LAY]?.M?.[k],a=lightOf(k,T.a),b=lightOf(k,T.b);if(!q||!a||!b)continue;const u=q.o.material.uniforms;u.a.value=a[0];u.ra.value=a[1];u.b.value=b[0];u.rb.value=b[1]}const a=t13Of(T.a),b=t13Of(T.b);if(a&&b&&GR.t13){GR.t13[0].material.map=a;(UB.t13??={value:null}).value=b}}
 if(KEY&&!paintHome()&&!inside&&det){det=false;DET=0}
 const h=HIGH[bd+(inside?'i':'')];U.gh.value=h;U.eye.value.y=h-ZF(FLOOR);
 const p=LOOK[T.a],q=LOOK[T.b],k=T.k,mx=n=>p[n].map((v,i)=>v+(q[n][i]-v)*k),o=inside?'':'O';const on=(T.a=='day'?0:1)*(1-k)+(T.b=='day'?0:1)*k;for(const [m,a,b] of LAMP)m.color.setRGB(b[0]+(a.r-b[0])*on,b[1]+(a.g-b[1])*on,b[2]+(a.b-b[2])*on);U.mixT.value=k;U.cityA.value=ca;U.cityB.value=cb;U.haze.value.set(...mx('haze'));U.open.value=p.open+(q.open-p.open)*k;U.sheer.value.set(...mx('sheer'));U.leafIn.value.set(...mx('leafIn'+o));U.leafOut.value.set(...mx('leafOut'+o));dirty=3}
const both=m=>Promise.all([need(T.a,m),need(T.b,m)]);
/* the slider. Seen from above the light changes in the same frame, with the small light if the sharp one is not here yet */
function time(v){want=Math.max(0,Math.min(3,v));clearTimeout(rest);rest=setTimeout(settle,380);if(inside)return timeIn();if(pk){if(pk.t!=nearT())peekTo(room,false);return Promise.resolve()}if(!stat.ready)return Promise.resolve();return apply()}
function apply(){const q=split(want);if(okTime(q.a)&&okTime(q.b)){T=q;paint();return Promise.resolve()}/* take what is there: the nearer of the two times */const n=q.k<.5?q.a:q.b;if(okTime(n)&&T.a!=n){T={a:n,b:n,k:0,v:want};paint()}return Promise.all([tiny(q.a),tiny(q.b)]).then(()=>{if(want==q.v&&!inside)return apply()})}
function timeIn(){return busyT??=(async()=>{for(;;){const w=want,q=split(w);await Promise.all([need(q.a,'in'),need(q.b,'in')]);if(!inside)break;if(!has(lmId(q.a,'in'))||!has(lmId(q.b,'in')))continue;T=q;paint();if(want==w)break}})().finally(()=>{busyT=null;clearTimeout(rest);rest=setTimeout(settle,380);if(!inside&&T.v!=want)apply()})}
const ALLT=!mob&&(navigator.deviceMemory??8)>=8;
/* when the slider rests: the sharp light, then the detailed home; what is not needed leaves the graphics memory */
async function settle(){if(!stat.ready||busyT)return;if(inside){mirror();keep();calmly().then(bigTown);return}if(T.k)return;const t=T.a;try{await sharp(t)}catch{}if(T.a!=t||T.k||inside)return;paint();if(SEL)refine();keep()}
function keep(){const b=BAND(FLOOR),near=n=>n==T.a||n==T.b||ALLT||!mob&&Math.abs(TIMES.indexOf(n)-TIMES.indexOf(T.a))<2;for(const id in HOLD){if(!HOLD[id].v)continue;const p=id.split(':');let ok=true;if(p[0]=='fl')ok=near(p[1])&&(p[2][0]==LAY||!mob&&p[1]==T.a);else if(p[0]=='t13')ok=near(p[1]);else if(p[0]=='cityb')ok=p[1]==b&&p[2]==T.a&&!inside;else if(p[0]=='city')ok=(p[1][0]==b||!mob&&p[1][1]!='i'&&p[2]==T.a)&&near(p[2])&&(!mob||(p[1][1]=='i')==inside||!OPT.weak&&p[2]==T.a);else if(p[0]=='lm')ok=p[1]==KEY&&(p[2]==T.a||p[2]==T.b||ALLT)&&(!mob||(p[3]=='in')==inside||p[2]==T.a);if(!ok)drop(id)}}
/* quiet time: small light of the other times first, then the sharp light where there is memory */
let warmT=null;function warm(){if(warmT||busyT||!stat.ready||fly||refT)return warmT;return warmT=(async()=>{const i=TIMES.indexOf(T.a),L=TIMES.filter(n=>n!=T.a).sort((p,q)=>Math.abs(TIMES.indexOf(p)-i)-Math.abs(TIMES.indexOf(q)-i));if(inside){const k=KEY,w=()=>inside&&KEY==k&&!busyT;for(const n of L)if(w()&&(ALLT||Math.abs(TIMES.indexOf(n)-i)==1)&&!has(lmId(n,'in')))await need(n,'in');return}
 const go=()=>!inside&&!fly&&!refT&&!pk;for(const n of L)if(!inside)await tiny(n);await calmly();if(go())await fineTown().catch(()=>{});if(!mob)for(const n of L)if(go()&&(ALLT||Math.abs(TIMES.indexOf(n)-i)==1))await sharp(n);if(ALLT&&SEL&&KEY==SEL)for(const n of L)if(go()&&KEY==SEL)await lights(n,'out')})().catch(()=>{}).finally(()=>{warmT=null})}
/* the light of the rooms of the home you look at, so stepping inside is quick */
/* the same, as a promise for the list of the page */
const innerIn=()=>{soon();return new Promise(r=>{const f=()=>soon.on>0?setTimeout(f,80):r();f()})};
const soon=()=>{if(inside||!stat.ready||!KEY||KEY!=SEL||!det)return false;const id=KEY+T.a+BAND(FLOOR);if(soon.id!=id){soon.id=id;soon.on=1;Promise.all([need(T.a,'in'),LUT.inn?0:lut('lut_in.png').then(t=>LUT.inn=t)]).catch(()=>{soon.id=''}).finally(()=>soon.on=0)}return soon.on>0};

/* camera */
const VIEWS=[],CW=()=>canvas.clientWidth||box$.clientWidth,CH=()=>canvas.clientHeight||box$.clientHeight;
/* a very wide home on an upright phone is seen from its short end */
const upright=()=>CW()<.8*CH();
function tall(e,t,wide){if(!wide||!upright())return e;const o=e.clone().sub(t);return new THREE.Vector3(Math.abs(o.z)+.01,o.y,Math.abs(o.z)>1?o.x*.4:0).add(t)}
function fitViews(){const M=ALL?.[SEL??KEY];if(!M)return;const [a,b,c,d]=M.box,w=c-a>1.7*(d-b);VIEWS.splice(0,99,...M.views.map(([n,e,t],i,L)=>{const T0=P(...t),E0=P(...e);return[n,i==0||i==L.length-1?tall(E0,T0,w):E0,T0]}))}
Object.assign(ctl,{enableDamping:true,dampingFactor:.07,rotateSpeed:.55,zoomSpeed:.7,panSpeed:.7,minDistance:2.2,maxDistance:36,maxPolarAngle:1.32,screenSpacePanning:false,zoomToCursor:true});
let clk=1,tick0=0,fly=null;const ease=t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2,box=new THREE.Box3(P(-1,-1,0),P(12.2,11.8,1.6)),all=new THREE.Box3(P(0,0,0),P(32,19,1.6));
const narrow=()=>Math.max(1,1.45/Math.max(cam.aspect,.5));
function to(e,t,ms=1700,calm=1){const k=narrow(),b=t.clone(),eye=e.clone().sub(t).multiplyScalar(k).clampLength(0,ctl.maxDistance),s0=new THREE.Spherical().setFromVector3(cam.position.clone().sub(ctl.target)),s1=new THREE.Spherical().setFromVector3(eye);let d=s1.theta-s0.theta;d-=Math.round(d/(2*Math.PI))*2*Math.PI;
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)ms=1;fly={t0:clk,ms,s0,s1,d,a:ctl.target.clone(),b,c0:U.dim.value,c1:calm};ctl.enabled=false;dirty=3}
function go(i,ms){stat.wide=false;to(VIEWS[i][1],VIEWS[i][2],ms)}
/* stand at the first view of the chosen home at once (far: how much further away) */
function at0(far=1){const [,e,t]=VIEWS[0];fly=null;ctl.target.copy(t);cam.position.copy(e).sub(t).multiplyScalar(narrow()*far).clampLength(0,ctl.maxDistance*far).add(t);U.dim.value=1;ctl.enabled=true;dirty=3}

/* walking inside at eye level */
const IN=[];
let yaw=0,pitch=0,path=[],keys={},glide=null,back=0;const veil=document.createElement('div');veil.id='veil';box$.append(veil);const shade=async f=>{veil.classList.add('on');await wait(180);await f();dirty=3;await wait(60);veil.classList.remove('on')};
const cell=(x,z)=>[Math.floor((x+5.55-GRID.x)/GRID.c),Math.floor((z+5.358-GRID.y)/GRID.c)],free2=(i,j)=>GRID.rows[j]?.[i]=='1',ok=(x,z)=>free2(...cell(x,z)),mid=(i,j)=>[(i+.5)*GRID.c-5.55+GRID.x,(j+.5)*GRID.c-5.358+GRID.y];
function near(x,z,r=26){const [a,b]=cell(x,z);let m=null,d=1e9;for(let j=b-r;j<=b+r;j++)for(let i=a-r;i<=a+r;i++)if(free2(i,j)){const q=(i-a)**2+(j-b)**2;if(q<d){d=q;m=[i,j]}}return m}
function route(a,b){const w=GRID.w,id=(i,j)=>j*w+i,from=new Map([[id(...a),-1]]),q=[a],end=id(...b);for(let h=0;h<q.length;h++){const [i,j]=q[h];if(id(i,j)==end)break;for(const [x,y] of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const n=id(i+x,j+y);if(free2(i+x,j+y)&&free2(i+x,j)&&free2(i,j+y)&&!from.has(n)){from.set(n,id(i,j));q.push([i+x,j+y])}}}
 if(!from.has(end))return null;let r=[];for(let k=end;k!=-1;k=from.get(k))r.unshift(mid(k%w,Math.floor(k/w)));const see=(p,q)=>{const n=Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/.04);for(let i=0;i<=n;i++)if(!ok(p[0]+(q[0]-p[0])*i/n,p[1]+(q[1]-p[1])*i/n))return false;return true},o=[r[0]];for(let i=0;i<r.length-1;){let j=r.length-1;while(j>i+1&&!see(r[i],r[j]))j--;o.push(r[j]);i=j}return o.slice(1)}
function pose(i){const [e,t]=IN[i];cam.position.copy(e);const d=t.clone().sub(e);yaw=Math.atan2(-d.x,-d.z);pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));path=[]}
function light(on){U.inn.value=on?1:0;U.ev.value=on?2**.45:1;U.lut.value=on?LUT.inn:LUT.out;inside=on;if(!on)DET=det?1:0;paint();GR.t14?.[0].material.color.setRGB(...on?[1,1,1]:[1.05,1,.86]);if(on||det)mirror();ctl.enabled=!on;fly=null;size()}
const press=i=>{room=i;stat.onroom?.(i)};
/* is the home complete, so that you can walk in now? */
const canWalk=()=>!!KEY&&KEY==SEL&&!!LUT.inn&&!!has(lmId(T.a,'in'))&&!!has(`city:${BAND(FLOOR)}i:${T.a}`);
/* ---- the all-round picture of every room: one sharp picture per room and time of day, taken from this same 3D. It is small, so one can look around at once.
   When the real room is ready it takes over at the same place and the same direction */
const PAN=new Map,nearT=()=>TIMES[Math.round(want)],panUrl=(k,i,t)=>`${BIG}pan/${k}/${i}_${t}.webp`;
const panFile=(k,i,t=nearT())=>{const u=panUrl(k,i,t);if(!PAN.has(u))PAN.set(u,grab(u,{tag:'home:'+k,soft:true}).catch(e=>{PAN.delete(u);throw e}));return PAN.get(u)};
const PQ=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:{map:{value:null},pi:{value:new THREE.Matrix4},cw:{value:new THREE.Matrix4},o:{value:1}},transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
 vertexShader:'uniform mat4 pi,cw;varying vec3 d;void main(){vec4 v=pi*vec4(position.xy,1.,1.);d=mat3(cw)*(v.xyz/v.w);gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:'uniform sampler2D map;uniform float o;varying vec3 d;void main(){vec3 n=normalize(d);gl_FragColor=vec4(texture2D(map,vec2(atan(n.x,-n.z)/6.2831853+.5,asin(clamp(n.y,-1.,1.))/3.14159265+.5)).rgb,o);}'})),PS=new THREE.Scene(),pcam=new THREE.PerspectiveCamera(60,1,.1,10);PQ.frustumCulled=false;PS.add(PQ);
/* pt: the pictures on the graphics card (two at most). pk: the one that is shown, o goes to 0 when the real room is there */
const pt=new Map;let pk=null,later=null,pid=0,wid=0;
const panTex=(k,i,t=nearT())=>{const id=k+i+t;if(!pt.has(id)){const p=(async()=>{const m=await createImageBitmap(await panFile(k,i,t),{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'}),x=new THREE.Texture(m);x.flipY=false;x.colorSpace=THREE.NoColorSpace;x.generateMipmaps=false;x.minFilter=x.magFilter=THREE.LinearFilter;x.wrapS=THREE.RepeatWrapping;x.needsUpdate=true;R.initTexture(x);m.close();e.v=x;return x})(),e={p};p.catch(()=>pt.delete(id));pt.set(id,e);for(const [q,z] of pt)if(pt.size>(LITE?2:3)&&q!=id&&z.v&&z.v!=pk?.x){z.v.dispose();pt.delete(q)}}return pt.get(id)};
const panPose=(k,i)=>{const [e,t]=ALL[k].stand[i].map(q=>P(...q)),d=t.clone().sub(e);return{e,yaw:Math.atan2(-d.x,-d.z),pitch:Math.atan2(d.y,Math.hypot(d.x,d.z))}};
/* show the room at once. Gives true when the picture already stands on the graphics card, else a promise */
function peek(i){const k=SEL;if(!k||inside||!ALL?.[k]?.stand?.[i])return Promise.reject(Error('no room'));const id=++pid,e=panTex(k,i),put=x=>{const q=panPose(k,i);later=null;pk={k,i,x,t:nearT(),o:1};yaw=q.yaw;pitch=q.pitch;fly=null;ctl.enabled=false;press(i);size();draw();if(KEY!=SEL)early(SEL);return true};return e.v?put(e.v):e.p.then(x=>id==pid&&SEL==k&&!inside?put(x):false)}
/* another room or another time while the real one is still coming */
function peekTo(i,turn){const q=pk;if(turn)press(i);const t=nearT();panTex(q.k,i,t).p.then(x=>{if(pk!=q||inside||room!=i||t!=nearT())return;const go=()=>{if(pk!=q||inside)return;q.x=x;q.t=t;if(turn){const m=panPose(q.k,i);q.i=i;yaw=m.yaw;pitch=m.pitch;later=null}dirty=3};if(turn)keepView();go()}).catch(()=>{})}
function pano(o){PQ.material.uniforms.map.value=pk.x;PQ.material.uniforms.o.value=o;pcam.fov=Math.min(75,2*Math.atan(.9/Math.max(CW()/CH(),.9))*180/Math.PI);pcam.aspect=CW()/CH();pcam.rotation.set(pitch,yaw,0,'YXZ');pcam.updateProjectionMatrix();pcam.updateMatrixWorld();PQ.material.uniforms.pi.value.copy(pcam.projectionMatrixInverse);PQ.material.uniforms.cw.value.copy(pcam.matrixWorld);R.autoClear=o>=1;R.render(PS,pcam);R.autoClear=true}
/* everything for stepping in, while one still looks at the home: the pictures of the rooms, then the light of the real ones */
const pans=()=>{const k=SEL,L=ALL?.[k]?.stand;if(!L)return Promise.resolve();return panFile(k,1).then(async()=>{if(SEL==k&&!inside&&!pk)await panTex(k,1).p;for(let i=2;i<L.length;i++)if(SEL==k&&L[i])await panFile(k,i).catch(()=>{})})};
/* wish: is the visitor still on the way in? */
let wish=false;const stay=()=>{wish=false;pid++};
/* all files of the real room at the same time, not one after the other */
const early=k=>{const n=TIMES[Math.round(want)],b=BAND(FLOOR);for(const u of['lut_in.png',...['shell','furn','ceil','t14'].map(f=>`${DIR(k)}lm/${under(n)}${f}_in.webp`),`${BIG}phone/home/tex/city_${b}i${n=='blue'?'':'_'+n}.webp`]){const h=HERE(u);if(!SOON.has(h)&&!EARLY.has(h)){EARLY.add(h);const p=grab(h,{tag:'home:'+k,soft:true});p.catch(()=>{EARLY.delete(h);if(SOON.get(h)==p)SOON.delete(h)});SOON.set(h,p)}}},EARLY=new Set;
async function walk(on,i=1){wish=on;const me=++wid,go=()=>me==wid&&wish&&pk;if(on){if(pk&&SEL&&KEY!=SEL)early(SEL);while(KEY!=SEL||!GR.ceil){if(!SEL||me!=wid)return;await(refine()??0);await wait(30)}if(!LUT.inn)LUT.inn=await lut('lut_in.png');await busyT;const q=split(Math.round(want));T=q;await both('in');if(me!=wid)return;if(pk&&drawn!=KEY){while(refT&&go())await wait(30);await rehearse()}if(me!=wid)return;if(pk&&wish){/* same place, same direction */if(!has(lmId(T.a,'in')))await both('in');while(drag&&go())await wait(40);if(!go())return;const q=pk,i=room||q.i,y=yaw,p=pitch;light(true);pose(i);if(i==q.i){yaw=y;pitch=p}cam.position.y=1.5;pk.f=0;dirty=3;if(T.v!=want)timeIn();const l=later;later=null;if(l&&i==q.i)tapTo(cam.position.clone(),l);return}}else{pk=null;later=null;pid++;await busyT;await Promise.all([shapes(LAY),tiny(T.a),tiny(T.b)]).catch(()=>{});paint()}if(on&&!wish)return;await shade(()=>{if(on&&!wish)return;light(on);if(on){pose(IN[i]?i:1);press(IN[i]?i:1)}else{cam.up.set(0,1,0);const [,e,t]=VIEWS[0];cam.position.copy(e.clone().sub(t).multiplyScalar(narrow()).clampLength(0,ctl.maxDistance).add(t));ctl.target.copy(t);det=det&&!!has(lmId(T.a,'out'));DET=det?1:0;rest=setTimeout(settle,300)}})}
function choose(i){if(pk&&!inside)return peekTo(i,true);if(!inside||!IN[i])return;keepView();if(pk)pk=null;pose(i);press(i);dirty=3}
const at=e=>{const b=canvas.getBoundingClientRect();return new THREE.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2)};let drag=null;canvas.addEventListener('pointerdown',e=>{if(inside||pk){drag={x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,t:performance.now()};canvas.setPointerCapture(e.pointerId)}});
canvas.addEventListener('pointermove',e=>{if(!inside&&!pk||!drag)return;const k=(inside?cam:pcam).fov*Math.PI/180/canvas.clientHeight;yaw+=(e.clientX-drag.x)*k;pitch=Math.max(-1.2,Math.min(1.1,pitch+(e.clientY-drag.y)*k));drag.x=e.clientX;drag.y=e.clientY;dirty=3});
canvas.addEventListener('pointercancel',()=>drag=null);
canvas.addEventListener('pointerup',e=>{if(!inside&&!pk||!drag)return;const c=Math.hypot(e.clientX-drag.x0,e.clientY-drag.y0)<6;drag=null;if(!c)return;if(!inside){/* only the picture is here: a floor in another room goes there at once, in this room he walks as soon as the real one stands */const v=new THREE.Vector3(at(e).x,at(e).y,.5).unproject(pcam).normalize(),a=panPose(pk.k,pk.i).e,s=v.y<-.02?Math.min(-1.5/v.y,9):0,x=a.x+v.x*s+5.55,y=a.z+v.z*s+5.358,m=s&&ALL[pk.k].rooms.find(q=>x>=q[0]&&y>=q[1]&&x<q[2]&&y<q[3]);if(m&&m[4]!=pk.i&&ALL[pk.k].stand[m[4]])choose(m[4]);else later=v;return}const r=new THREE.Raycaster();r.setFromCamera(at(e),cam);tapTo(r.ray.origin,r.ray.direction)});
function tapTo(o,d){const r=new THREE.Raycaster(o,d);let t=d.y<-.02?Math.min(-o.y/d.y,9):4;/* a tap on a wall or door stops in front of it */r.far=t-.05;const hit=r.intersectObjects(GR.shell,false)[0];if(hit)t=Math.max(0,hit.distance-.3/Math.max(.3,Math.hypot(d.x,d.z)));const n=near(o.x+d.x*t,o.z+d.z*t);if(!n)return;const a=near(cam.position.x,cam.position.z);path=ok(cam.position.x,cam.position.z)||a&&Math.hypot(mid(...a)[0]-cam.position.x,mid(...a)[1]-cam.position.z)<.6?route(a,n)??[]:[];if(!path.length&&!ok(cam.position.x,cam.position.z)){const m=mid(...n);shade(()=>cam.position.set(m[0],1.5,m[1]))}}
canvas.addEventListener('wheel',e=>{if(inside){const s=-Math.sign(e.deltaY)*.22;step(-Math.sin(yaw)*s,-Math.cos(yaw)*s)}},{passive:true});
addEventListener('keydown',e=>{if(inside&&/^(Arrow|Key[WASD])/.test(e.code)&&e.target.tagName!='BUTTON'){keys[e.code]=1;path=[];dirty=3;e.preventDefault()}});addEventListener('keyup',e=>{keys[e.code]=0});addEventListener('blur',()=>keys={});
function step(dx,dz){const p=cam.position,here=ok(p.x,p.z);if(!here){const n=near(p.x,p.z);if(!n)return;const m=mid(...n);if(Math.hypot(m[0]-p.x,m[1]-p.z)>.7)return;p.x+=(m[0]-p.x)*.5;p.z+=(m[1]-p.z)*.5;dirty=3;return}if(ok(p.x+dx,p.z+dz)){p.x+=dx;p.z+=dz}else if(ok(p.x+dx,p.z))p.x+=dx;else if(ok(p.x,p.z+dz))p.z+=dz;dirty=3}
/* the menu shows the room you stand in: plan metres, x0 y0 x1 y1, button */
const ROOMS=[];let room=0;
const where=()=>{const x=cam.position.x+5.55,y=cam.position.z+5.358,m=ROOMS.find(q=>x>=q[0]&&y>=q[1]&&x<q[2]&&y<q[3]);if(m&&m[4]!=room)press(m[4])};
let last=0;function walker(now){const px=cam.position.x,pz=cam.position.z;const dt=Math.min(.1,(now-last)/1000);last=now;const f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),s=(keys.KeyD?1:0)-(keys.KeyA?1:0),t=(keys.ArrowLeft?1:0)-(keys.ArrowRight?1:0);if(t){yaw+=t*1.5*dt;dirty=3}if(f||s){const v=1.7*dt/Math.hypot(f,s);step((-Math.sin(yaw)*f+Math.cos(yaw)*s)*v,(-Math.cos(yaw)*f-Math.sin(yaw)*s)*v)}
 if(path.length){const [x,z]=path[0],dx=x-cam.position.x,dz=z-cam.position.z,d=Math.hypot(dx,dz),v=1.9*dt;if(d<=v){cam.position.x=x;cam.position.z=z;path.shift()}else{cam.position.x+=dx/d*v;cam.position.z+=dz/d*v;let q=Math.atan2(-dx,-dz)-yaw;q-=Math.round(q/(2*Math.PI))*2*Math.PI;if(!drag&&path.length>1||Math.abs(q)<1.2)yaw+=q*Math.min(1,dt*2.2);pitch+=(-.08-pitch)*Math.min(1,dt)}dirty=3}
 if(cam.position.x!=px||cam.position.z!=pz)where();cam.position.y+=(1.5-cam.position.y)*.2;cam.rotation.set(pitch,yaw,0,'YXZ')}
let touched=0,hand=false;/* heavy work that nobody waits for: only when the hand has rested */
const calmly=async()=>{while(hand||window.HAND||window.BUSY?.()||performance.now()-touched<1500)await wait(200)};const free=()=>{touched=performance.now();if(inside||pk)return;if(fly){fly=null;ctl.enabled=true}};ctl.addEventListener('end',()=>touched=performance.now());
canvas.addEventListener('pointerdown',free);ctl.addEventListener('start',()=>hand=true);ctl.addEventListener('end',()=>hand=false);canvas.addEventListener('wheel',free,{passive:true});ctl.addEventListener('change',()=>dirty=3);
canvas.addEventListener('keydown',e=>{const k={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,-.08],ArrowDown:[0,.08]}[e.key],z={'+':.88,'=':.88,'-':1.13}[e.key];if(inside||pk&&!k)return;if(pk){e.preventDefault();yaw-=k[0];pitch=Math.max(-1.2,Math.min(1.1,pitch-k[1]));dirty=3;return}if(!k&&!z)return;e.preventDefault();free();const s=new THREE.Spherical().setFromVector3(cam.position.clone().sub(ctl.target));if(k){s.theta+=k[0];s.phi=Math.min(1.32,Math.max(.02,s.phi+k[1]))}else s.radius=Math.min(36,Math.max(2.2,s.radius*z));cam.position.setFromSpherical(s).add(ctl.target);dirty=3});
/* one canvas size from the first moment, as large as the window. A new size in the middle of the way costs a pause, and Safari's engine can lose the picture for good. In a room only the shape of the camera changes. A weak phone gets fewer points from the start */
let BUF='';function points(){const r=LITE?Math.min(devicePixelRatio,OPT.weak?1.5:2):Math.min(devicePixelRatio,2),w=innerWidth,h=innerHeight,[a,b,c]=BUF.split('/');if(BUF&&+c==r&&+a==w&&(+b==h||LITE&&Math.abs(b/h-1)<.25))return;/* the bars of a phone browser come and go: no new size for that */BUF=w+'/'+h+'/'+r;R.setDrawingBufferSize(w,h,r);if(stat.ready&&!stat.off)requestAnimationFrame(()=>draw())}
function size(){fitViews();const w=CW(),h=CH();if(!w||!h)return;points();cam.aspect=w/h;cam.fov=inside?Math.min(75,2*Math.atan(.9/Math.max(cam.aspect,.9))*180/Math.PI):2*Math.atan(18/38*9/16)*180/Math.PI;cam.near=inside?.04:.15;ctl.maxDistance=(stat.wide?52:Math.max(36,VIEWS?.[0]?.[1]?.distanceTo?.(VIEWS[0][2])*.88||0))*Math.min(1.75,narrow());aside();dirty=3}
/* room for the info card: the picture slides left and up and gets a little smaller; stat.card (0 or 1) says if the card is there */
let beside=0;function aside(){const w=CW(),h=CH(),k=inside||w<=1000?0:beside;cam.zoom=1-.1*k;if(k)cam.setViewOffset(w,h,Math.min(170,w*.12)*k,h*.012*k,w,h);else if(!inside&&h>w&&beside)cam.setViewOffset(w,h,0,h*.06*beside,w,h);else cam.clearViewOffset();cam.updateProjectionMatrix()}
Object.defineProperties(Object.assign(stat,{THREE,besideNow,P,scene,cam,ctl,R,go,to,at0,size,U,VIEWS,walk,stay,peek,pans,panTex,panFile,canWalk,choose,canvas,tall,time,warm,soon,inner:innerIn,ahead,can,fine,crisp,prepare,prepareOne,floor,select,refine,tiny,sharp,shapes,LOOK,HOLD,GR,LT,look(y,p){yaw=y;pitch=p;dirty=3},draw(){dirty=3},paintNow:draw,TIMES}),{inside:{get:()=>inside},peeking:{get:()=>!!pk&&!inside},pan:{get:()=>pk},path:{get:()=>path},yaw:{get:()=>yaw},room:{get:()=>room},flying:{get:()=>!!fly},now:{get:()=>pk&&!inside?{v:TIMES.indexOf(pk.t)}:T},home:{get:()=>SEL},detail:{get:()=>DET>=1?KEY:''},floorNow:{get:()=>FLOOR},meta:{get:()=>ALL?.[SEL??KEY]},metas:{get:()=>ALL}});
let stand=0,ms=[];
if(new URLSearchParams(location.search).has('shoot'))import('./shoot.js').then(m=>m.default(stat,{THREE,R,scene,show,IN,pcam,mirrorsDone:()=>!MIR.length||MR[true]?.v===T.v+KEY+FLOOR}));

/* the place of the view beside the card, at once */
function besideNow(){beside=stat.card?1:0;aside()}
/* the clock of all movements: when the device stops for a moment, the movement waits with it and never jumps over a part */
let prev=0;function frame(now){requestAnimationFrame(frame);clk+=Math.min(50,Math.max(0,now-(tick0||now)));tick0=now;{const t=stat.card?1:0;if(beside!=t&&!stat.off){beside+=(t-beside)*.09;if(Math.abs(t-beside)<.002)beside=t;aside();dirty=3}}
 if(stat.drive){stat.drive(clk);dirty=3}else if(inside){walker(now);if(pk){pk.f??=0;pk.t0??=now;const c=IN[pk.i]?.[0],moved=path.length||!c||Math.hypot(cam.position.x-c.x,cam.position.z-c.z)>.02;if(moved||pk.o<1||!MIR.length||MR[true]?.v===T.v+KEY+FLOOR||now-pk.t0>6000)pk.f++;if(pk.f>1)pk.o-=.07;if(pk.o<=0)pk=null;dirty=3}}else if(pk);else if(fly){const t=Math.min(1,(clk-fly.t0)/fly.ms),k=ease(Math.max(0,t)),s=new THREE.Spherical(THREE.MathUtils.lerp(fly.s0.radius,fly.s1.radius,k),THREE.MathUtils.lerp(fly.s0.phi,fly.s1.phi,k),fly.s0.theta+fly.d*k);ctl.target.lerpVectors(fly.a,fly.b,k);cam.position.setFromSpherical(s).add(ctl.target);cam.lookAt(ctl.target);U.dim.value=fly.c0+(fly.c1-fly.c0)*k;dirty=3;if(t>=1){fly=null;ctl.enabled=true;ctl.update()}}
 else{ctl.update();const c=ctl.target.clone().clamp(stat.wide?all.min:box.min,stat.wide?all.max:box.max).sub(ctl.target);if(c.lengthSq()>1e-8){ctl.target.add(c);cam.position.add(c);dirty=3}}
 if(!stat.off&&!inside){const g=det?1:0;if(DET!=g){DET=g>DET?Math.min(1,DET+.07):Math.max(0,DET-.09);dirty=3}}
 if(stat.off)return;if(gone>0){gone=Math.max(0,gone-.06);dirty=3}if(dirty>0){stand=0;dirty--;const t=performance.now();draw();stat.frames++;stat.tick?.()}else ++stand;prev=now}
size();{const E=P(16,9.5,0);cam.position.copy(E).add(V(0,40,27));ctl.target.copy(E)}
/* first the floor you will see, nothing else */
(async()=>{const q=split(want);T={...q,b:q.a,k:0};scene.add(town());glass=pane();inner=pane(1);const lowP=pack('low/'),metaP=grab(FLR+'meta.json').then(json),lutP=lut('lut.png').then(t=>U.lut.value=LUT.out=t),t1=tiny(q.a),s1=shapes(LAY);t1.catch(()=>{});s1.catch(()=>{});ALL=await metaP;await lutP;const [J,D]=await lowP;for(const [g,o] of await put(J,D)){(GR[g]??=[]).push(o);scene.add(o)}for(const g of['t13','glass13'])for(const o of GR[g])o.count=Math.max(1,FLOOR-1);await Promise.all([t1,s1]);paint();show(false);await R.compileAsync(scene,cam);await R.compileAsync(overScene,overCam);await built();stat.ready=true;/* the light for shiny things is made in a quiet moment, before a home is opened */calmly().then(env).catch(()=>{});requestAnimationFrame(frame);OPT.onready?.();if(document.body.dataset.at!='tower')sharp(T.a).then(()=>{if(!inside)paint()}).catch(()=>{})})().catch(e=>{console.error(e);OPT.onfail?.(e)});
