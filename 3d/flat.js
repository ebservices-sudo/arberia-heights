/* The tower for devices without WebGL 2: the same pictures on a plain canvas, one step every 3 degrees. Same functions as tower.js. */
export function makeFlat(cv,{F}){
 const g=cv.getContext('2d'),mod=a=>((a%360)+360)%360,TX={},ST=new Map,set=n=>TX[n]??={T:new Map,M:new Set,full:false},LIST=F.m.filter(a=>a%6==0),gap=(p,q)=>Math.abs(mod(p-q+180)-180);
 const put=async(n,a,b)=>{const S=set(n);if(!S.T.has(a))S.T.set(a,await createImageBitmap(b,{resizeWidth:960,resizeHeight:540,resizeQuality:'medium'}))};
 const pair=(n,a)=>{let b=null,d=999;for(const k of set(n).T.keys())if(gap(k,a)<d){d=gap(k,a);b=k}return b===null?null:[b,b,0,d]},can=(n,a)=>(pair(n,a)?.[3]??99)<=4;
 return{W:960,LIST,TX,stat:{draws:0},can,pair,sharp:false,cost:[],add(n,a,b){put(n,a,b).catch(()=>{})},warm:put,has:(n,a)=>set(n).T.has(a),fetchSharp(){},fetchStill(){},waiting:()=>0,next:()=>null,want(){},upload:()=>0,async depth(){},
  full(n){set(n).full=true},drop(n,keep){const S=set(n);S.full=false;if(n!='blue')for(const a of [...S.T.keys()])if(a!==keep)S.T.delete(a)},still(k,i){while(ST.size>2)ST.delete(ST.keys().next().value);ST.set(k,i)},hasStill:k=>ST.has(k),
  draw(a,na,nb,k,hi,hk,f){const p=pair(na,a);if(!p)return false;const at=(i,o)=>{g.globalAlpha=o;g.drawImage(i,f.x,f.y,f.W,f.H)};at(set(na).T.get(p[0]),1);const q=k>0&&pair(nb,a);if(q&&q[0]==p[0])at(set(nb).T.get(q[0]),k);const h=hi&&ST.get(hi);if(h)at(h,hk);g.globalAlpha=1;return true}}}
