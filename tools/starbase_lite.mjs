// Writes the small starbase for the war map: one file, no other files needed. node tools/starbase_lite.mjs out.js [smallest part, m2]
import fs from 'fs';import {model,SIZE} from '../js/starbase.js';
const [,,out,min='900']=process.argv,{P,C,I}=model(+min),key=new Map,pos=[],col=[],ix=[];
for(const i of I){const p=[0,1,2].map(k=>Math.round(P[i*3+k]/SIZE*32767)),hot=C[i*3]>1,c=[0,1,2].map(k=>Math.round(Math.min(1,hot?C[i*3+k]/5:C[i*3+k])*255)),k=p+'|'+c+hot;let j=key.get(k);if(j===undefined){key.set(k,j=pos.length/3);pos.push(...p);col.push(...c,hot?255:0);}ix.push(j);}
const t=[];for(let i=0;i<ix.length;i+=3){const[a,b,c]=ix.slice(i,i+3);if(a!==b&&b!==c&&a!==c)t.push(a,b,c);}
if(pos.length/3>65535)throw new Error('too many points');
const b=(A,d)=>Buffer.from(new A(d).buffer).toString('base64');
fs.writeFileSync(out,`// The enemy starbase, small enough for the war map (${t.length/3} triangles). Made by tools/starbase_lite.mjs; do not edit.
//   import {starbase} from './starbase.js';  const m=starbase(THREE);  parent.add(m);
// 1 unit = 2500 m, so the ring is .88 across. y is up, the tall spire points up, the ring lies flat.
// m.material.uniforms.glow.value is how brightly the windows burn: 1 normal, 0 dark. Calls after the first share the same geometry.
const P='${b(Int16Array,pos)}',C='${b(Uint8Array,col)}',I='${b(Uint16Array,t)}';
let g;const raw=(s,A)=>new A(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
export function starbase(T){
  if(!g){g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(raw(P,Int16Array),3,true));g.setAttribute('tint',new T.BufferAttribute(raw(C,Uint8Array),4,true));g.setIndex(new T.BufferAttribute(raw(I,Uint16Array),1));g.computeBoundingSphere();}
  const glow={value:1},m=new T.MeshStandardMaterial({color:0xffffff,roughness:.62,metalness:.35,flatShading:true});m.uniforms={glow};
  m.onBeforeCompile=s=>{s.uniforms.glow=glow;s.vertexShader='attribute vec4 tint;varying vec4 vT;\\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\\nvT=tint;');
    s.fragmentShader='varying vec4 vT;uniform float glow;\\n'+s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb*=mix(vT.rgb*2.2,vec3(.02),step(.5,vT.a));').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vT.rgb*step(.5,vT.a)*3.*glow;');};
  return new T.Mesh(g,m);}
`);
console.log(t.length/3,'triangles',pos.length/3,'points',(fs.statSync(out).size/1024|0)+' KB');
