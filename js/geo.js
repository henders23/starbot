// Geometry builder: merges bevelled boxes, cylinders and spheres into one buffer.
// Each vertex carries a colour and aMat = (metalness, roughness, glow).
import * as THREE from '../vendor/three.module.min.js';
const M=new THREE.Matrix4(),E=new THREE.Euler(),Q=new THREE.Quaternion(),P=new THREE.Vector3(),S=new THREE.Vector3(1,1,1);
const N3=new THREE.Matrix3(),V=new THREE.Vector3(),C=new THREE.Color();

// Box with chamfered edges. Normals blend across the chamfer, so edges catch light as if rounded.
export function bevelBox(w,h,d,b=.03,taper=null){
  const H=[w/2,h/2,d/2];b=Math.min(b,H[0]*.9,H[1]*.9,H[2]*.9);
  const pos=[],nor=[],idx=[];
  for(let c=0;c<8;c++){const s=[c&1?1:-1,c&2?1:-1,c&4?1:-1];
    for(let a=0;a<3;a++){const p=[0,1,2].map(k=>s[k]*(k===a?H[k]:H[k]-b));
      if(taper&&s[1]>0){p[0]=p[0]*taper[0]+(taper[2]||0);p[2]=p[2]*taper[1]+(taper[3]||0);}
      pos.push(...p);const n=[0,0,0];n[a]=s[a];nor.push(...n);}}
  const id=(s,a)=>((s[0]>0?1:0)|(s[1]>0?2:0)|(s[2]>0?4:0))*3+a;
  const tri=(i,j,k)=>{const g=n=>[pos[n*3],pos[n*3+1],pos[n*3+2]],a=g(i),q=g(j),c=g(k);
    const u=q.map((v,t)=>v-a[t]),w2=c.map((v,t)=>v-a[t]);
    const x=[u[1]*w2[2]-u[2]*w2[1],u[2]*w2[0]-u[0]*w2[2],u[0]*w2[1]-u[1]*w2[0]];
    const nn=[0,1,2].map(t=>nor[i*3+t]+nor[j*3+t]+nor[k*3+t]);
    if(x[0]*nn[0]+x[1]*nn[1]+x[2]*nn[2]<0)idx.push(i,k,j);else idx.push(i,j,k);};
  const quad=(a,q,c,e)=>{tri(a,q,c);tri(a,c,e);};
  for(let a=0;a<3;a++){const u=(a+1)%3,v=(a+2)%3;
    for(const s of[-1,1]){const g=(x,y)=>{const r=[0,0,0];r[a]=s;r[u]=x;r[v]=y;return id(r,a);};quad(g(-1,-1),g(1,-1),g(1,1),g(-1,1));}
    for(const su of[-1,1])for(const sv of[-1,1]){const g=(k,f)=>{const r=[0,0,0];r[a]=k;r[u]=su;r[v]=sv;return id(r,f);};quad(g(1,u),g(1,v),g(-1,v),g(-1,u));}}
  for(let c=0;c<8;c++)tri(c*3,c*3+1,c*3+2);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setIndex(idx);return g;
}

export class Geo{
  constructor(uvScale=1){this.p=[];this.n=[];this.u=[];this.c=[];this.m=[];this.i=[];this.uv=uvScale;this.base=null;}
  // m = [metalness, roughness, glow]
  add(g,x,y,z,col=0x888888,m=[.4,.6,0],rx=0,ry=0,rz=0){
    M.compose(P.set(x,y,z),Q.setFromEuler(E.set(rx,ry,rz)),S);if(this.base)M.premultiply(this.base);
    N3.getNormalMatrix(M);C.set(col);
    const o=this.p.length/3,gp=g.attributes.position,gn=g.attributes.normal;
    for(let i=0;i<gp.count;i++){
      V.fromBufferAttribute(gp,i).applyMatrix4(M);const X=V.x,Y=V.y,Z=V.z;this.p.push(X,Y,Z);
      V.fromBufferAttribute(gn,i).applyMatrix3(N3).normalize();this.n.push(V.x,V.y,V.z);
      const ax=Math.abs(V.x),ay=Math.abs(V.y),az=Math.abs(V.z),s=this.uv;
      if(ay>=ax&&ay>=az)this.u.push(X*s,Z*s);else if(ax>az)this.u.push(Z*s,Y*s);else this.u.push(X*s,Y*s);
      this.c.push(C.r,C.g,C.b);this.m.push(...m);}
    if(g.index)for(let i=0;i<g.index.count;i++)this.i.push(o+g.index.getX(i));
    else for(let i=0;i<gp.count;i++)this.i.push(o+i);
    return this;}
  // Geo.lod=1 builds the far version: tiny parts are skipped and edges are square
  static lod=0;
  box(x,y,z,w,h,d,col,m,o={}){if(Geo.lod){const k=[w,h,d].sort((a,b)=>b-a);if(k[0]<.1&&!(m&&m[2]>5)||k[0]*k[1]<.005&&!(m&&m[2]>2))return this;const g=new THREE.BoxGeometry(w,h,d);if(o.t){const q=g.attributes.position;for(let i=0;i<q.count;i++)if(q.getY(i)>0)q.setXYZ(i,q.getX(i)*o.t[0]+(o.t[2]||0),q.getY(i),q.getZ(i)*o.t[1]+(o.t[3]||0));}return this.add(g,x,y,z,col,m,o.rx||0,o.ry||0,o.rz||0);}return this.add(bevelBox(w,h,d,o.b??Math.min(.04,Math.min(w,h,d)*.25),o.t),x,y,z,col,m,o.rx||0,o.ry||0,o.rz||0);}
  cyl(x,y,z,r0,r1,h,col,m,o={}){if(Geo.lod){if(Math.max(r0,r1)*h<.0035&&!(m&&m[2]>5))return this;o={...o,s:Math.min(6,o.s||6)};}return this.add(new THREE.CylinderGeometry(r0,r1,h,o.s||10,1,!!o.open),x,y,z,col,m,o.rx||0,o.ry||0,o.rz||0);}
  ball(x,y,z,r,col,m,o={}){if(Geo.lod)o={...o,s:8,t:5};const g=new THREE.SphereGeometry(r,o.s||12,o.t||8);if(o.sc)g.scale(...o.sc);return this.add(g,x,y,z,col,m,o.rx||0,o.ry||0,o.rz||0);}
  ring(x,y,z,r,t,col,m,o={}){if(Geo.lod&&t<.03)return this;return this.add(new THREE.TorusGeometry(r,t,Geo.lod?4:6,Geo.lod?10:o.s||20),x,y,z,col,m,o.rx||0,o.ry||0,o.rz||0);}
  build(){const g=new THREE.BufferGeometry(),f=(a,n)=>new THREE.Float32BufferAttribute(a,n);
    g.setAttribute('position',f(this.p,3));g.setAttribute('normal',f(this.n,3));g.setAttribute('uv',f(this.u,2));
    g.setAttribute('color',f(this.c,3));g.setAttribute('aMat',f(this.m,3));g.setIndex(this.i);g.computeBoundingSphere();return g;}
}
