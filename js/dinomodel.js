// Opens the packed dinosaur models made by tools/dino: plain numbers in, one geometry per moving part out.
import * as THREE from '../vendor/three.module.min.js';
const b64=s=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();};
// [near, far] versions of the model
export async function unpack({meta,data}){const D=await Promise.all(data.map(b64));return[0,1].map(l=>split(meta,D,l));}
function split(meta,D,lod){const P=new Int16Array(D[0]),N=new Int8Array(D[1]),C=new Uint8Array(D[2]),A=new Uint8Array(D[3]),I=new Uint16Array(D[4]),K=meta.R/32767,geo={},same={};
  for(const n in meta.parts){const[v0,vn,i0,ni]=meta.parts[n][lod];if(!ni)continue;const alias=/^p[cr]\d+$/.test(n)&&n.slice(0,2);if(alias&&same[alias]){geo[n]=same[alias];continue;}
    const p=new Float32Array(vn*3),no=new Float32Array(vn*3),uv=new Float32Array(vn*2),c=new Float32Array(vn*3),m=new Float32Array(vn*3);
    for(let i=0;i<vn;i++){const a=(v0+i)*3,x=P[a]*K,y=P[a+1]*K,z=P[a+2]*K,nx=N[a]/127,ny=N[a+1]/127,nz=N[a+2]/127,q=meta.pal[C[v0+i]],s=A[v0+i]/255,o=s*s*.75+s*.25;p[i*3]=x;p[i*3+1]=y;p[i*3+2]=z;no[i*3]=nx;no[i*3+1]=ny;no[i*3+2]=nz;
      const X=Math.abs(nx),Y=Math.abs(ny),Z=Math.abs(nz),S=.62;if(Y>=X&&Y>=Z){uv[i*2]=x*S;uv[i*2+1]=z*S;}else if(X>Z){uv[i*2]=z*S;uv[i*2+1]=y*S;}else{uv[i*2]=x*S;uv[i*2+1]=y*S;}
      c[i*3]=q[0]*o;c[i*3+1]=q[1]*o;c[i*3+2]=q[2]*o;m[i*3]=q[3]*(.4+.6*s);m[i*3+1]=Math.min(1,q[4]+(1-s)*.25);m[i*3+2]=q[5];}
    const g=new THREE.BufferGeometry(),f=(k,a,n)=>g.setAttribute(k,new THREE.BufferAttribute(a,n));f('position',p,3);f('normal',no,3);f('uv',uv,2);f('color',c,3);f('aMat',m,3);g.setIndex(new THREE.BufferAttribute(I.slice(i0,i0+ni),1));g.computeBoundingSphere();geo[n]=g;if(alias)same[alias]=g;}
  return{geo,J:meta.J,links:meta.links||[]};}
