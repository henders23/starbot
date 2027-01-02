// Detailed robot and weapon models. Each is cut into rigid parts that hang on the game's own joints,
// with a light version of every part for robots that are far away.
import * as THREE from '../vendor/three.module.min.js';
import {uber} from './gfx.js';
export const SKIN={};
const b64=s=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a.buffer;};
// fetched as a blob so the picture counts as the page's own, even inside a sandboxed frame
export const img=async(src,max)=>{const q=await fetch(src);if(!q.ok)throw new Error(src+' '+q.status);const url=URL.createObjectURL(await q.blob()),i=new Image();i.src=url;await i.decode();
  const c=document.createElement('canvas');c.width=c.height=Math.min(i.width,max);c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(url);return c;};
// light round the edge of each robot [red, green, blue, fill]: hot for enemies, cool for the player. Weapons and the like get none
export const RIM={foe:[1.05,.21,.05,.15],hero:[.16,.36,.52,.1]};
const LIST={hero:{big:1},dread:{big:1,tone:0xb4b4b4},marauder:{big:1},foreman:{big:1},trooper:{},hunter:{},reaper:{},heavy:{},crusher:{},wasp:{},smg:{glow:0}};
async function load(n,hi){
  const o=LIST[n],max=hi&&o.big?2048:1024,base=new URL('../models/',import.meta.url).href;
  const[g,c,m,nr]=await Promise.all([import('../models/'+n+'.js'),img(base+n+'_c.webp',max),img(base+n+'_m.webp',1024),img(base+n+'_n.webp',max)]);
  const[p,no,uv,pl,ix]=g.data.map(b64),P=new Int16Array(p),N=new Int8Array(no),V=new Uint16Array(uv),L=new Uint8Array(pl),I=new Uint16Array(ix),K=g.meta.R/32767,geo={},far={};
  for(const j in g.meta.parts){const[v0,vn,i0,ni,i1,n1]=g.meta.parts[j],q=new THREE.BufferGeometry();
    q.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(P.subarray(v0*3,(v0+vn)*3),v=>v*K),3));q.setAttribute('normal',new THREE.BufferAttribute(Float32Array.from(N.subarray(v0*3,(v0+vn)*3),v=>v/127),3));
    q.setAttribute('uv',new THREE.BufferAttribute(V.slice(v0*2,(v0+vn)*2),2,true));q.setAttribute('aPl',new THREE.BufferAttribute(L.length?Float32Array.from(L.subarray(v0,v0+vn)):new Float32Array(vn),1));
    const add=(s,k)=>{const r=new THREE.BufferGeometry();for(const a in q.attributes)r.setAttribute(a,q.attributes[a]);r.setIndex(new THREE.BufferAttribute(I.slice(s,s+k),1));return r;};
    geo[j]=add(i0,ni);far[j]=n1?add(i1,n1):geo[j];}
  const tex=(i,s)=>{const t=new THREE.Texture(i);t.flipY=false;t.anisotropy=4;if(s)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t;};
  const T={map:tex(c,true),rough:tex(m),normal:tex(nr)},mk=()=>{const u={uDmg:{value:0},uPl:{value:new Float32Array(8)},uRim:{value:new THREE.Vector4(...n==='hero'?RIM.hero:n==='smg'?[0,0,0,0]:RIM.foe)}};return[uber(T,{rim:true,skin:o.glow??7,u,mat:{vertexColors:false,color:o.tone||0xffffff,userData:{u}}}),u];};
  const[mat,u]=mk();u.uPl.value[1]=n==='dread'?1:0;
  // parts that become the player's weapons never show the robot's own damage
  for(const j in geo)if(j.startsWith('x_')){const w=SKIN[n]?.w||(SKIN[n]={w:mk()[0]}).w;geo[j].userData.mat=far[j].userData.mat=w;}
  SKIN[n]={...SKIN[n],geo,far,mat,u,J:g.meta.J,rig:g.meta.rig,spin:g.meta.spin};
}
export async function loadSkins(hi,step){let k=0;const N=Object.keys(LIST);
  await Promise.all(N.map(async n=>{for(let i=0;;i++)try{await load(n,hi);break;}catch(e){if(i>1)throw e;await new Promise(r=>setTimeout(r,500*(i+1)));}step?.(++k/N.length);}));}
