// Detailed models for the player robot and the main boss. Each is cut into rigid parts that hang on the game's own joints.
// If anything fails to load, the robots built in code are used instead.
import * as THREE from '../vendor/three.module.min.js';
import {uber} from './gfx.js';
export const SKIN={};
const b64=s=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a.buffer;};
// fetched as a blob so the picture counts as the page's own, even inside a sandboxed frame
const img=async(src,max)=>{const q=await fetch(src);if(!q.ok)throw new Error(src+' '+q.status);const url=URL.createObjectURL(await q.blob()),i=new Image();i.src=url;await i.decode();
  const c=document.createElement('canvas');c.width=c.height=Math.min(i.width,max);c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(url);return c;};
async function load(n,max,glow){
  const base=new URL('../models/',import.meta.url).href;
  const[g,c,m,nr]=await Promise.all([import('../models/'+n+'.js'),img(base+n+'_c.webp',max),img(base+n+'_m.webp',1024),img(base+n+'_n.webp',max)]);
  const[p,no,uv,pl,ix]=g.data.map(b64),P=new Int16Array(p),N=new Int8Array(no),V=new Uint16Array(uv),L=new Uint8Array(pl),I=new Uint16Array(ix),K=g.meta.R/32767,geo={};
  for(const j in g.meta.parts){const[v0,vn,i0,ni]=g.meta.parts[j],q=new THREE.BufferGeometry();
    q.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(P.subarray(v0*3,(v0+vn)*3),v=>v*K),3));q.setAttribute('normal',new THREE.BufferAttribute(Float32Array.from(N.subarray(v0*3,(v0+vn)*3),v=>v/127),3));
    q.setAttribute('uv',new THREE.BufferAttribute(V.slice(v0*2,(v0+vn)*2),2,true));q.setAttribute('aPl',new THREE.BufferAttribute(Float32Array.from(L.subarray(v0,v0+vn)),1));q.setIndex(new THREE.BufferAttribute(I.slice(i0,i0+ni),1));geo[j]=q;}
  const tex=(i,s)=>{const t=new THREE.Texture(i);t.flipY=false;t.anisotropy=4;if(s)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t;};
  const u={uDmg:{value:0},uPl:{value:new Float32Array(8)}};u.uPl.value[1]=n==='dread'?1:0;
  const mat=uber({map:tex(c,true),rough:tex(m),normal:tex(nr)},{rim:true,skin:glow,u,mat:{vertexColors:false,color:n==='hero'?0xb9b9b9:0xa2a2a2}});
  SKIN[n]={geo,mat,u,J:g.meta.J};
}
export async function loadSkins(low){await Promise.all([load('hero',low?1024:2048,7),load('dread',low?1024:2048,7)].map(p=>p.catch(e=>console.warn('model not loaded',e))));}
