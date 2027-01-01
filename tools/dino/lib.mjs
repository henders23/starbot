// Modelling kit for the robot dinosaurs: curved armour plates, hoses, pistons, claws, then baked shading and packing.
// Everything is made here, offline, and saved as plain numbers in models/, so the game only has to load it.
import * as THREE from '../../vendor/three.module.min.js';
import {Geo} from '../../js/geo.js';
import {seeded} from '../../js/util.js';
import zlib from 'zlib';import fs from 'fs';import path from 'path';
export {THREE,Geo};
export const HP=Math.PI/2,lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>v<a?a:v>b?b:v,V=(x,y,z)=>new THREE.Vector3(x,y,z);
export const R=seeded(5),rr=(a,b)=>lerp(a,b,R());

// A smooth body through stations. ax 'z': stations run along Z, v=0 is the top. ax 'y': they run down -Y, v=0 is the front.
// station: [position along the axis, offset (y for ax z, z for ax y), half width, top/front radius, bottom/back radius, tilt]
export class Loft{
  constructor(ax,st,n=2.3){this.ax=ax;this.st=st;this.n=n;this.N=st.length-1;}
  s(u){const S=this.st,N=this.N;u=clamp(u,0,N);const i=Math.min(N-1,Math.floor(u)),t=u-i,a=S[Math.max(0,i-1)],b=S[i],c=S[i+1],d=S[Math.min(N,i+2)];
    return[0,1,2,3,4,5].map(k=>{const A=a[k]||0,B=b[k]||0,C=c[k]||0,D=d[k]||0,m=(C-A)/2,n=(D-B)/2,t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*B+(t3-2*t2+t)*m+(-2*t3+3*t2)*C+(t3-t2)*n;});}
  p(u,v,k=1,o=0){const[a,y,w,rt,rb,tl]=this.s(u),e=2/this.n,sg=(q,x)=>Math.sign(q)*Math.pow(Math.abs(q),x),sx=sg(Math.sin(v),e)*(w*k+o),c=sg(Math.cos(v),e),sy=c*((c>0?rt:rb)*k+o),q=Math.cos(tl),r=Math.sin(tl);
    return this.ax==='z'?V(sx,y+sy*q,a+sy*r):V(sx,a+sy*r,y+sy*q);}
  nrm(u,v){const e=.012,a=this.p(Math.min(this.N,u+e),v).sub(this.p(Math.max(0,u-e),v)),b=this.p(u,v+e).sub(this.p(u,v-e)),n=a.cross(b).normalize(),c=this.p(u,v).sub(this.p(u,v,0));return n.dot(c)<0?n.negate():n;}
  at(u,v,h=0){const n=this.nrm(u,v);return{p:this.p(u,v).addScaledVector(n,h),n};}
}
const fn=x=>typeof x==='function'?x:Array.isArray(x)?t=>{const q=t*(x.length-1),i=Math.min(x.length-2,Math.floor(q));return lerp(x[i],x[i+1],q-i);}:()=>x;
const mirror=g=>{const o=new Kit();o.p=g.p.map((q,i)=>i%3?q:-q);o.n=g.n.map((q,i)=>i%3?q:-q);o.u=g.u.slice();o.c=g.c.slice();o.m=g.m.slice();for(let i=0;i<g.i.length;i+=3)o.i.push(g.i[i],g.i[i+2],g.i[i+1]);return o;};

export class Kit extends Geo{
  constructor(){super(1);}
  // raw triangles with normals
  raw(P,N,I,col,m){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P.flatMap(p=>[p.x,p.y,p.z]),3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N.flatMap(p=>[p.x,p.y,p.z]),3));
    const J=[],a=V(),b=V();for(let i=0;i<I.length;i+=3){const[x,y,z]=[I[i],I[i+1],I[i+2]];a.subVectors(P[y],P[x]);b.subVectors(P[z],P[x]);a.cross(b);if(a.lengthSq()<1e-14)continue;const d=a.dot(N[x])+a.dot(N[y])+a.dot(N[z]);d<0?J.push(x,z,y):J.push(x,y,z);}
    g.setIndex(J);return this.add(g,0,0,0,col,m);}
  // armour plate lying on a loft. v: [from,to]; u0,u1: number, list or function across v; h: how far it stands off; t: thickness; b: bevel
  plate(L,v,u0,u1,col,m,o={}){const h=o.h??.05,t=o.t??.06,b=Math.min(o.b??.018,t*.8),lod=Geo.lod,U0=fn(u0),U1=fn(u1),H=fn(h);
    const a=L.p(U0(.5),lerp(v[0],v[1],.5)),q=L.p(U1(.5),lerp(v[0],v[1],.5)),c=L.p(lerp(U0(.5),U1(.5),.5),v[0]),d=L.p(lerp(U0(.5),U1(.5),.5),lerp(v[0],v[1],.5)),e=L.p(lerp(U0(.5),U1(.5),.5),v[1]),lu=a.distanceTo(q)||.01,lv=c.distanceTo(d)+d.distanceTo(e)||.01;
    if(lod&&lu*lv<.02)return this;const k=(o.seg||.3)*(lod?3:1),nu=clamp(Math.round(lu/k),1,24),nv=clamp(Math.round(Math.max(lv/k,Math.abs(v[1]-v[0])/(lod?.9:.5))),1,24);
    const P=[],N=[],I=[],bu=Math.min(.4,b/lu),bv=Math.min(.4,b/lv),pt=(i,j,inset)=>{const tu=inset?lerp(bu,1-bu,i):i,tv=inset?lerp(bv,1-bv,j):j,vv=lerp(v[0],v[1],tv),uu=lerp(U0(tv),U1(tv),tu);return L.at(uu,vv,(inset?0:-b)+H(tu)+(o.crown||0)*(1-(2*tv-1)**2)*(1-(2*tu-1)**4));};
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const r=pt(i/nu,j/nv,1);P.push(r.p);N.push(r.n);}
    if(o.crown){const W=nu+1;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const A=P[j*W+Math.min(nu,i+1)].clone().sub(P[j*W+Math.max(0,i-1)]),B=P[Math.min(nv,j+1)*W+i].clone().sub(P[Math.max(0,j-1)*W+i]),n=A.cross(B).normalize();if(n.dot(N[j*W+i])<0)n.negate();N[j*W+i]=n;}}
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const x=j*(nu+1)+i;I.push(x,x+1,x+nu+2,x,x+nu+2,x+nu+1);}
    const ring=[];for(let i=0;i<nu;i++)ring.push([i,0]);for(let j=0;j<nv;j++)ring.push([nu,j]);for(let i=nu;i>0;i--)ring.push([i,nv]);for(let j=nv;j>0;j--)ring.push([0,j]);
    const s=P.length,cen=pt(.5,.5,1).p;ring.forEach(([i,j])=>{const r=pt(i/nu,j/nv,0),x=P[j*(nu+1)+i],dd=r.p.clone().sub(x);dd.addScaledVector(r.n,-dd.dot(r.n));if(dd.lengthSq()<1e-9)dd.copy(r.p).sub(cen);dd.normalize();P.push(r.p,r.p.clone().addScaledVector(r.n,b-t));N.push(dd,dd);});
    const n=ring.length;for(let k=0;k<n;k++){const[i,j]=ring[k],[i2,j2]=ring[(k+1)%n],x=j*(nu+1)+i,y=j2*(nu+1)+i2,p=s+k*2,q=s+((k+1)%n)*2;I.push(x,y,q,x,q,p);if(t>b*1.2)I.push(p,q,q+1,p,q+1,p+1);}
    this.raw(P,N,I,col,m);
    if(o.bolts&&!lod){const B=(o.bolts===true?.35:o.bolts)*1.35,r=o.br||.026,mb=[.95,.35,0];for(const j of[0,1])for(let i=0,c=Math.max(1,Math.round(lu/B));i<=c;i++){const w=pt(lerp(.07,.93,i/c),j?1-Math.min(.25,.07/lv+.02):Math.min(.25,.07/lv+.02),1);this.stud(w.p,w.n,r);}}
    return this;}
  stud(p,n,r=.02,col=0x777a7d,h=.6){if(Geo.lod)return this;const g=new THREE.ConeGeometry(1,1,5,1,true);{const P=[],N=[],I=[];for(let i=0;i<5;i++){const a=i*1.2566,c=Math.cos(a),q=Math.sin(a);P.push(c*r,0,q*r,c*r*.72,r*h,q*r*.72);N.push(c*.9,.4,q*.9,c*.35,.94,q*.35);const j=(i+1)%5;I.push(i*2,i*2+1,j*2+1,i*2,j*2+1,j*2);}I.push(1,5,3,1,7,5,1,9,7);g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(I);}g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),n));return this.add(g,p.x,p.y,p.z,col,[.95,.35,0]);}
  // closed smooth body over part of a loft
  skin(L,u0,u1,k,col,m,o={}){const lod=Geo.lod,nu=Math.max(1,Math.round((o.nu||10)/(lod?2.5:1))),nv=lod?8:o.nv||18,P=[],N=[],I=[],rib=o.rib||0;
    for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const u=lerp(u0,u1,i/nu),v=j/nv*Math.PI*2;P.push(L.p(u,v,k*(1-(i%2?rib:0))));N.push(L.nrm(u,v));}
    const W=nv+1;for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const x=i*W+j;I.push(x,x+1,x+W+1,x,x+W+1,x+W);}
    if(o.cap!==0)for(const[e,d]of[[0,-1],[nu,1]]){const c=L.p(e?u1:u0,0,0),b=P.length,ax=L.p(u1,0,0).sub(L.p(u0,0,0)).normalize().multiplyScalar(d);P.push(c);N.push(ax);for(let j=0;j<=nv;j++){P.push(P[e*W+j].clone());N.push(ax);}for(let j=0;j<nv;j++)I.push(b,b+1+j,b+2+j);}
    return this.raw(P,N,I,col,m);}
  // round bar through points; r is a number or a list; f flattens it sideways; rib makes a corrugated hose
  tube(pts,r,col,m,o={}){const lod=Geo.lod;if(lod&&(Array.isArray(r)?Math.max(...r):r)<.035)return this;const c=new THREE.CatmullRomCurve3(pts.map(p=>V(...p))),len=c.getLength(),n=Math.max(2,Math.round((o.n||Math.min(40,len/(o.rib?.05:.16)))/(lod?3:1))),s=lod?4:Math.max(5,Math.round((o.s||8)*.8)),F=c.computeFrenetFrames(n),q=fn(r),P=[],N=[],I=[];
    for(let i=0;i<=n;i++){const t=i/n,p=c.getPointAt(t),w=q(t)*(o.rib&&!lod&&i%2?.76:1);for(let j=0;j<=s;j++){const a=j/s*6.2832,d=F.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(F.binormals[i],Math.sin(a));const e=d.clone();if(o.f)d.x*=o.f,e.x/=o.f,e.normalize();P.push(p.clone().addScaledVector(d,w));N.push(e);}}
    for(let i=0;i<n;i++)for(let j=0;j<s;j++){const x=i*(s+1)+j;I.push(x,x+1,x+s+2,x,x+s+2,x+s+1);}return this.raw(P,N,I,col,m);}
  // tooth, claw or horn: curved, tapering to a point
  horn(pts,r,col,m=[.95,.28,0],o={}){return this.tube(pts,Array.from({length:7},(_,i)=>r*Math.pow(1-i/6,.72)+.001),col,m,{n:o.n||7,s:o.s||7,f:o.f});}
  // cylinder between two points
  rod(a,b,r0,r1,col,m,o={}){if(Geo.lod&&Math.max(r0,r1)<.035)return this;const A=V(...a),B=V(...b),d=B.clone().sub(A),l=d.length(),g=new THREE.CylinderGeometry(r1,r0,l,Geo.lod?6:o.s||14,1);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()));const c=A.add(B).multiplyScalar(.5);return this.add(g,c.x,c.y,c.z,col,m);}
  piston(a,b,r,o={}){const A=V(...a),B=V(...b),k=o.k||.55,M=A.clone().lerp(B,k),M0=A.clone().lerp(B,k-.05),q=x=>[x.x,x.y,x.z],D=o.col||0x1b1d1f;this.rod(a,q(M),r,r,D,[.8,.45,0]).rod(q(M0),q(M.clone().lerp(B,.04)),r*1.22,r*1.22,0x4a4d50,[.9,.35,0]).rod(q(M),b,r*.56,r*.56,0xb4b8bc,[1,.16,0]);
    for(const p of[a,b])this.cyl(p[0],p[1],p[2],r*1.05,r*1.05,r*2.6,0x3a3d40,[.9,.4,0],{rz:HP,s:12});if(!Geo.lod)this.tube([a,q(A.clone().lerp(B,.2).add(V(r*1.5,0,0))),q(M)],r*.22,0x0c0d0e,[.1,.7,0],{s:5,n:8});return this;}
  // big hinge: stacked discs with a ring of bolts, axis along X
  hinge(x,y,z,r,w,o={}){const A=o.col||0x2b2e31;this.cyl(x,y,z,r,r,w,A,[.85,.42,0],{rz:HP,s:22}).cyl(x,y,z,r*.82,r*.82,w*1.14,0x141618,[.7,.5,0],{rz:HP,s:20}).cyl(x,y,z,r*.6,r*.66,w*1.3,0x55585b,[.92,.36,0],{rz:HP,s:24}).cyl(x,y,z,r*.26,r*.3,w*1.46,0x8f9396,[1,.25,0],{rz:HP,s:18}).ring(x+w*.57,y,z,r*.9,r*.045,0x777a7d,[.95,.3,0],{ry:HP,s:22}).ring(x-w*.57,y,z,r*.9,r*.045,0x777a7d,[.95,.3,0],{ry:HP,s:22});
    if(!Geo.lod)for(const s of[-1,1])for(let i=0;i<8;i++){const a=i*.7854;this.stud(V(x+s*w*.66,y+Math.sin(a)*r*.47,z+Math.cos(a)*r*.47),V(s,0,0),r*.055,0x8d9094,1);}return this;}
  grille(x,y,z,w,h,n,o={}){const g=o.glow;this.box(x,y,z,w,h,.05,g?.c??0x0b0c0d,g?[0,.5,g.k]:[.5,.7,0],{b:.004,rx:o.rx,ry:o.ry});return this;}
  mirror(){return mirror(this);}
  join(g,x=0,y=0,z=0){const o=this.p.length/3;for(let i=0;i<g.p.length;i+=3)this.p.push(g.p[i]+x,g.p[i+1]+y,g.p[i+2]+z);this.n.push(...g.n);this.u.push(...g.u);this.c.push(...g.c);this.m.push(...g.m);for(const i of g.i)this.i.push(o+i);return this;}
  both(f){const g=new Kit();f(g);return this.join(g).join(g.mirror());}
  move(x,y,z){for(let i=0;i<this.p.length;i+=3){this.p[i]+=x;this.p[i+1]+=y;this.p[i+2]+=z;}return this;}
}

// ---------- baking ----------
// rest pose of every part, from J = {name:[parent,x,y,z,rx?]}
export function rest(J){const M={};const f=n=>{if(M[n])return M[n];const[p,x,y,z,rx=0,ry=0,rz=0]=J[n],m=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,ry,rz)).setPosition(x,y,z);return M[n]=p?f(p).clone().multiply(m):m;};for(const n in J)f(n);return M;}
// grid of triangles for quick ray tests
class Grid{constructor(T,c){this.T=T;this.c=c;this.h=new Map();for(let i=0;i<T.length;i+=9){const lo=[0,1,2].map(k=>Math.floor(Math.min(T[i+k],T[i+3+k],T[i+6+k])/c)),hi=[0,1,2].map(k=>Math.floor(Math.max(T[i+k],T[i+3+k],T[i+6+k])/c));for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++){const k=(x+500)*1e6+(y+500)*1e3+z+500;let a=this.h.get(k);if(!a)this.h.set(k,a=[]);a.push(i);}}}
  // distance along the ray to the first hit, or max
  hit(ox,oy,oz,dx,dy,dz,max){const c=this.c,T=this.T;let x=Math.floor(ox/c),y=Math.floor(oy/c),z=Math.floor(oz/c);const sx=dx>0?1:-1,sy=dy>0?1:-1,sz=dz>0?1:-1,tx=Math.abs(c/dx),ty=Math.abs(c/dy),tz=Math.abs(c/dz);let nx=((dx>0?x+1:x)*c-ox)/dx,ny=((dy>0?y+1:y)*c-oy)/dy,nz=((dz>0?z+1:z)*c-oz)/dz,t=0,best=max;
    while(t<best){const l=this.h.get((x+500)*1e6+(y+500)*1e3+z+500);if(l)for(const i of l){const ax=T[i],ay=T[i+1],az=T[i+2],e1x=T[i+3]-ax,e1y=T[i+4]-ay,e1z=T[i+5]-az,e2x=T[i+6]-ax,e2y=T[i+7]-ay,e2z=T[i+8]-az,px=dy*e2z-dz*e2y,py=dz*e2x-dx*e2z,pz=dx*e2y-dy*e2x,det=e1x*px+e1y*py+e1z*pz;if(Math.abs(det)<1e-12)continue;const inv=1/det,qx=ox-ax,qy=oy-ay,qz=oz-az,u=(qx*px+qy*py+qz*pz)*inv;if(u<0||u>1)continue;const rx=qy*e1z-qz*e1y,ry=qz*e1x-qx*e1z,rz=qx*e1y-qy*e1x,v=(dx*rx+dy*ry+dz*rz)*inv;if(v<0||u+v>1)continue;const d=(e2x*rx+e2y*ry+e2z*rz)*inv;if(d>.004&&d<best)best=d;}
      if(nx<ny&&nx<nz){t=nx;nx+=tx;x+=sx;}else if(ny<nz){t=ny;ny+=ty;y+=sy;}else{t=nz;nz+=tz;z+=sz;}}return best;}}
const DIR=Array.from({length:40},(_,i)=>{const r=Math.sqrt((i+.5)/40),a=i*2.39996;return[r*Math.cos(a),r*Math.sin(a),Math.sqrt(1-r*r)];});
function shade(parts,M,reach){const T=[],v=V();for(const n in parts){const g=parts[n];for(const i of g.i){v.set(g.p[i*3],g.p[i*3+1],g.p[i*3+2]).applyMatrix4(M[n]);T.push(v.x,v.y,v.z);}}
  const G=new Grid(new Float32Array(T),.22),ao={},n3=new THREE.Matrix3(),d=V(),a=V(),b=V(),memo=new Map();
  for(const n in parts){const g=parts[n],A=ao[n]=new Uint8Array(g.p.length/3);n3.getNormalMatrix(M[n]);for(let i=0;i<A.length;i++){if(g.m[i*3+2]>0){A[i]=255;continue;}v.set(g.p[i*3],g.p[i*3+1],g.p[i*3+2]).applyMatrix4(M[n]);d.set(g.n[i*3],g.n[i*3+1],g.n[i*3+2]).applyMatrix3(n3).normalize();
      const key=[v.x,v.y,v.z].map(q=>Math.round(q*100)).join()+'|'+[d.x,d.y,d.z].map(q=>Math.round(q*4)).join(),old=memo.get(key);if(old!==undefined){A[i]=old;continue;}
      a.set(Math.abs(d.y)<.9?0:1,Math.abs(d.y)<.9?1:0,0).cross(d).normalize();b.crossVectors(d,a);let s=0;const x=v.x+d.x*.012,y=v.y+d.y*.012,z=v.z+d.z*.012;for(const[p,q,w]of DIR){const t=G.hit(x,y,z,a.x*p+b.x*q+d.x*w||1e-9,a.y*p+b.y*q+d.y*w||1e-9,a.z*p+b.z*q+d.z*w||1e-9,reach);s+=Math.pow(t/reach,.6);}
      memo.set(key,A[i]=Math.round(255*clamp(s/DIR.length,0,1)));}}return ao;}

// build(): returns {J, parts}; called once in full and once in the light version for distance
export function save(name,build,extra={}){const t0=Date.now();Geo.lod=0;const A=build();Geo.lod=1;const B=build();Geo.lod=0;const M=rest(A.J);let Rm=0;for(const D of[A,B])for(const n in D.parts)for(const q of D.parts[n].p)Rm=Math.max(Rm,Math.abs(q));
  const pos=[],nor=[],pal=[],aoA=[],idx=[],P=[],pk=new Map(),meta={R:Rm,J:A.J,parts:{},pal:P,...extra};let tri=[0,0],vt=0;
  [A,B].forEach((D,l)=>{const ao=shade(D.parts,M,extra.reach||.9);for(const n in D.parts){const g=D.parts[n],v0=pos.length/3,i0=idx.length,cnt=g.p.length/3;if(cnt>65535)throw new Error(n+' too big');for(const q of g.p)pos.push(Math.round(q/Rm*32767));for(const q of g.n)nor.push(Math.round(q*127));for(let i=0;i<cnt;i++){const e=[...g.c.slice(i*3,i*3+3),...g.m.slice(i*3,i*3+3)].map(q=>+q.toFixed(4)),k=e.join();let x=pk.get(k);if(x===undefined){pk.set(k,x=P.length);P.push(e);}pal.push(x);aoA.push(ao[n][i]);}for(const i of g.i)idx.push(i);tri[l]+=g.i.length/3;vt+=cnt;(meta.parts[n]??=[])[l]=[v0,cnt,i0,g.i.length];}});
  if(P.length>255)throw new Error('palette '+P.length);const b=(C,a)=>zlib.gzipSync(Buffer.from(C.from(a).buffer),{level:9}).toString('base64'),out=path.resolve(import.meta.dirname,'../../models/'+name+'.js');
  fs.writeFileSync(out,`// Made by tools/dino/${name}.mjs\nexport const meta=${JSON.stringify(meta)};\nexport const data=${JSON.stringify([b(Int16Array,pos),b(Int8Array,nor),b(Uint8Array,pal),b(Uint8Array,aoA),b(Uint16Array,idx)])};\n`);
  console.log(name,'triangles',tri.join(' / '),'vertices',vt,'palette',P.length,(fs.statSync(out).size/1024|0)+' KB',Date.now()-t0+' ms');}
