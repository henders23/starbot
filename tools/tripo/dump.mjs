// decode a glb (meshopt) into raw arrays + textures, print structure
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptDecoder} from 'meshoptimizer';import fs from 'fs';
await MeshoptDecoder.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
const n=process.argv[2],d=await io.read(`in/${n}.glb`);const R=d.getRoot();
for(const t of R.listTextures()){console.log('tex',t.getName(),t.getMimeType(),t.getSize(),t.getImage().length);}
for(const m of R.listMaterials()){console.log('mat',m.getName(),m.getBaseColorTexture()?.getName(),m.getMetallicRoughnessTexture()?.getName(),m.getNormalTexture()?.getName(),m.getMetallicFactor(),m.getRoughnessFactor());
 const s=(t,f)=>t&&fs.writeFileSync(`out/${n}_${f}`,t.getImage());s(m.getBaseColorTexture(),'col');s(m.getMetallicRoughnessTexture(),'mr');s(m.getNormalTexture(),'nor');}
const P=[],N=[],U=[],I=[];for(const nd of R.listNodes()){const M=nd.getMesh();if(!M)continue;const w=nd.getWorldMatrix();console.log('node',nd.getName(),w.map(x=>+x.toFixed(3)).join());for(const p of M.listPrimitives()){const a=p.getAttribute('POSITION'),b=p.getAttribute('NORMAL'),c=p.getAttribute('TEXCOORD_0'),ix=p.getIndices(),o=P.length/3,v=[],q=[],t=[];
 for(let i=0;i<a.getCount();i++){a.getElement(i,v);b?.getElement(i,q);c.getElement(i,t);P.push(w[0]*v[0]+w[4]*v[1]+w[8]*v[2]+w[12],w[1]*v[0]+w[5]*v[1]+w[9]*v[2]+w[13],w[2]*v[0]+w[6]*v[1]+w[10]*v[2]+w[14]);const l=Math.hypot(w[0],w[1],w[2]);N.push((w[0]*q[0]+w[4]*q[1]+w[8]*q[2])/l,(w[1]*q[0]+w[5]*q[1]+w[9]*q[2])/l,(w[2]*q[0]+w[6]*q[1]+w[10]*q[2])/l);U.push(t[0],t[1]);}
 for(let i=0;i<ix.getCount();i++)I.push(o+ix.getScalar(i));}}
const mn=[9,9,9],mx=[-9,-9,-9];P.forEach((x,i)=>{mn[i%3]=Math.min(mn[i%3],x);mx[i%3]=Math.max(mx[i%3],x);});
// connected components by welded position
const key=new Map(),W=[];for(let i=0;i<P.length;i+=3){const k=[P[i],P[i+1],P[i+2]].map(x=>Math.round(x*2e4)).join();if(!key.has(k))key.set(k,key.size);W.push(key.get(k));}
const par=[...Array(key.size).keys()],f=x=>{while(par[x]!==x)x=par[x]=par[par[x]];return x;};for(let i=0;i<I.length;i+=3){par[f(W[I[i]])]=f(W[I[i+1]]);par[f(W[I[i+1]])]=f(W[I[i+2]]);}
const cs=new Map();for(let i=0;i<I.length;i+=3){const c=f(W[I[i]]);cs.set(c,(cs.get(c)||0)+1);}
console.log('tris',I.length/3,'verts',P.length/3,'min',mn.map(x=>x.toFixed(3)),'max',mx.map(x=>x.toFixed(3)),'components',cs.size,[...cs.values()].sort((a,b)=>b-a).slice(0,25).join());
fs.writeFileSync(`out/${n}.json`,JSON.stringify({P,N,U,I,C:I.filter((_,i)=>i%3===0).map(i=>f(W[i]))}));
