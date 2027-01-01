// A torpedo standing nose down in the floor that bursts open. Needs three.js and nothing else from the game.
//
//   import {Torpedo,loadBurst} from './torpedo.js';
//   const t=new Torpedo(await loadBurst());  scene.add(t.group);  t.group.position.set(x,floorY,z);
//   each frame: t.set(seconds)       seconds since it hit the floor. Any order, so it can be scrubbed
//
// Floor is y=0 of the group, the axis is y. The nose sits below the floor. 0 to BURST: light leaks through the seams. BURST: the casing goes.
// Options: {material, glow} material for the metal (needs vertex colours), glow: brightness of the seams (1 for a normal picture, 4 to 8 for HDR with bloom)
// t.leak is how far the seams have opened (0 to 1). t.hits(a,b) lists the pieces that landed between two times as [second,x,z,strength], for dust and clangs.
// The motion was worked out with Physika: tools/physika/torpedo.py
import * as THREE from '../vendor/three.module.min.js';
export const BURST=.85;
let data=null;
export async function loadBurst(){if(data)return data;const d=structuredClone((await import('../ships/torpedo_burst.js')).default),b=Uint8Array.from(atob(d.d),c=>c.charCodeAt(0));
  const a=new Int16Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()),n=d.n;for(let i=0;i<a.length;i+=n)for(let k=1;k<n;k++)a[i+k]+=a[i+k-1];d.m=a;return data=d;}
const rad=y=>.66-.06*(y-.1)/2.25,STEEL=[.26,.29,.31],DARK=[.03,.033,.037],RED=[.62,.075,.02],SOOT=[.045,.036,.03],HOT=[1,.3,.05];
class Skin{ // triangles that each belong to one piece
  constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.m=[];this.s=[];this.i=[];}
  v(p,n,u,c,m,b){this.p.push(...p);this.n.push(...n);this.u.push(...u);this.c.push(...c);this.m.push(...m);this.s.push(b,0,0,0);return this.p.length/3-1;}
  add(g,M,c,m,b){g.applyMatrix4(M);const P=g.attributes.position,N=g.attributes.normal,o=this.p.length/3;for(let i=0;i<P.count;i++)this.v([P.getX(i),P.getY(i),P.getZ(i)],[N.getX(i),N.getY(i),N.getZ(i)],[(P.getX(i)+P.getZ(i))*.8,P.getY(i)*.8],c,m,b);for(const i of g.index.array)this.i.push(o+i);}
  build(){const g=new THREE.BufferGeometry(),f=(k,a,n)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));f('position',this.p,3);f('normal',this.n,3);f('uv',this.u,2);f('color',this.c,3);f('aMat',this.m,3);g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(this.s,4));f('skinWeight',this.s.map((_,i)=>i%4?0:1),4);g.setIndex(this.i);return g;}}
const MET=[.8,.42,0],DK=[.7,.55,0],PAINT=[.3,.5,0];
function casing(S,E,p,b){const low=p.k==='low',NX=12,NY=low?9:7,w=Math.PI/3;const cut=f=>{const k=Math.min(3.999,f*4),i=k|0;return p.cut[i]+(p.cut[i+1]-p.cut[i])*(k-i)+.025*Math.sin(f*37+p.i);};
  const at=(f,g,r)=>{const a=p.a+(f-.5)*w*.985,c=cut(f),y=low?.1+(c-.1)*g:c+(2.35-c)*g;return[Math.sin(a)*(rad(y)+r),y,Math.cos(a)*(rad(y)+r)];},nn=(f,s)=>{const a=p.a+(f-.5)*w;return[Math.sin(a)*s,0,Math.cos(a)*s];};
  for(const s of[1,-1]){const o=S.p.length/3;for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++){const f=i/NX,q=at(f,j/NY,s>0?0:-.055),y=q[1],st=s>0&&(y>1.84&&y<1.99||y>2.24),wr=s<0?.7+.6*((i*7+j*3)%5)/5:1;S.v(q,nn(f,s),[f*.9+p.i*.37,y*.75],(s<0?SOOT:st?RED:STEEL).map(v=>v*wr),s<0?[.3,.9,0]:st?PAINT:MET,b);}
    for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const a=o+j*(NX+1)+i,c=a+NX+1;s>0?S.i.push(a,a+1,c,a+1,c+1,c):S.i.push(a,c,a+1,a+1,c,c+1);}}
  // the torn rim, drawn twice: dark metal, and the heat on it that dies away
  const rim=[];for(let i=0;i<=NX;i++)rim.push([i/NX,low?1:0]);const sides=[rim,...[0,1].map(f=>Array.from({length:NY+1},(_,j)=>[f,j/NY]))];
  sides.forEach((L,k)=>{const nrm=k===0?[0,low?1:-1,0]:nn(.5,0).map((_,i)=>{const a=p.a+(L[0][0]-.5)*w,s=L[0][0]?1:-1;return[Math.cos(a)*s,0,-Math.sin(a)*s][i];});for(const[Q,ex,c,m]of[[S,0,DARK,DK],[E,.004,HOT,[0,1,1]]]){const o=Q.p.length/3;for(const[f,g]of L)for(const r of[ex,-.055-ex]){const q=at(f,g,r).map((v,i)=>v+nrm[i]*ex);Q.v(q,nrm,[0,0],c,m,b);}for(let i=0;i<L.length-1;i++){const a=o+i*2;Q.i.push(a,a+1,a+2,a+1,a+3,a+2);}}});
  // ribs, straps and bolts on the outside
  const box=(f,y,w_,h,d,c,m,r=0)=>{const a=p.a+(f-.5)*w,R=rad(y)+r,M=new THREE.Matrix4().makeRotationY(a).setPosition(Math.sin(a)*R,y,Math.cos(a)*R);S.add(new THREE.BoxGeometry(w_,h,d),M,c,m,b);};
  if(low){const h=Math.min(...p.cut)-.2;for(const f of[.1,.9])box(f,.1+h/2,.06,h,.05,DARK,DK,.012);box(.5,.1+h*.55,.16,h*.5,.03,DARK,DK,.005);for(let i=0;i<4;i++)box(.5,.3+i*.11,.1,.05,.02,i%2?RED:DARK,PAINT,.022);for(const f of[.1,.9])for(let y=.25;y<h;y+=.2)box(f,y,.03,.03,.03,STEEL,MET,.04);}
  else{const y=Math.max(...p.cut)+.06;for(const f of[.1,.9])box(f,(y+2.3)/2,.06,2.3-y,.05,DARK,DK,.012);for(const f of[.3,.5,.7])box(f,2.12,.09,.05,.03,DARK,DK,.004);box(.5,2.05,.07,.02,.012,[1,.75,.5],[0,.5,1.2],.01);}}
export class Torpedo{
  constructor(d,o={}){this.d=d;const G=this.group=new THREE.Group(),S=new Skin(),E=new Skin(),I=new THREE.Matrix4(),n=d.pieces.length;this.glow=o.glow||1;
    d.pieces.forEach((p,b)=>{const[x,y,z]=p.c,M=new THREE.Matrix4().makeRotationY(p.a).setPosition(x,y,z),put=(g,c,m,dx=0,dy=0,dz=0)=>S.add(g,M.clone().multiply(new THREE.Matrix4().makeTranslation(dx,dy,dz)),c,m,b);
      if(p.k==='low'||p.k==='top')casing(S,E,p,b);
      else if(p.k==='cap'){put(new THREE.CylinderGeometry(.42,.6,.34,24),DARK,DK);put(new THREE.CylinderGeometry(.3,.36,.16,20),STEEL,MET,0,.22);put(new THREE.TorusGeometry(.5,.035,6,28).rotateX(Math.PI/2),STEEL,MET,0,.02);put(new THREE.CylinderGeometry(.24,.24,.02,20),[.5,.9,1],[0,.4,.5],0,.305);for(let i=0;i<8;i++){const a=i*.785;put(new THREE.BoxGeometry(.07,.2,.07),STEEL,MET,Math.sin(a)*.5,-.03,Math.cos(a)*.5);}}
      else if(p.k==='fin'){put(new THREE.BoxGeometry(.05,.56,.42),RED,PAINT);put(new THREE.BoxGeometry(.07,.08,.44),DARK,DK,0,.28);put(new THREE.BoxGeometry(.07,.5,.05),DARK,DK,0,0,.2);}
      else if(p.k==='arm'){put(new THREE.BoxGeometry(...p.s),DARK,DK);put(new THREE.CylinderGeometry(.03,.03,p.s[1]*1.05,10),[.5,.45,.36],[1,.25,0],0,0,-.05);}
      else put(new THREE.BoxGeometry(...p.s),b%3?STEEL:SOOT,b%3?MET:DK);});
    const N=(g,y,c,m)=>S.add(g,new THREE.Matrix4().makeTranslation(0,y,0),c,m,n);N(new THREE.CylinderGeometry(.66,.1,.52,28),-.16,DARK,DK);N(new THREE.TorusGeometry(.64,.05,8,36).rotateX(Math.PI/2),.1,STEEL,MET);N(new THREE.CylinderGeometry(.56,.56,.03,28),.1,SOOT,DK);for(let i=0;i<6;i++){const a=i*Math.PI/3+Math.PI/6;S.add(new THREE.BoxGeometry(.2,.1,.12),new THREE.Matrix4().makeRotationY(a).setPosition(Math.sin(a)*.66,.09,Math.cos(a)*.66),DARK,DK,n);}
    const B=this.bones=Array.from({length:n+1},(_,i)=>{const b=new THREE.Bone();if(i<n)b.position.set(...d.pieces[i].c);return b;}),sk=new THREE.Skeleton(B,B.map((b,i)=>new THREE.Matrix4().makeTranslation(...(i<n?d.pieces[i].c.map(v=>-v):[0,0,0]))));
    const mk=(s,m)=>{const q=new THREE.SkinnedMesh(s.build(),m);q.frustumCulled=false;q.bind(sk,I);G.add(q);return q;};
    this.body=mk(S,o.material||new THREE.MeshStandardMaterial({vertexColors:true,metalness:.7,roughness:.45}));this.body.add(...B);this.body.castShadow=this.body.receiveShadow=true;
    const add=()=>new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,toneMapped:false,fog:false});this.hot=mk(E,add());
    // blades of light out of the six seams and the tears between them
    const P=[],C=[],q=(a,b,c,e,k)=>{for(const[v,w]of[[a,k],[b,k],[c,0],[b,k],[e,0],[c,0]]){P.push(...v);C.push(w,w*.42,w*.1);}},at=(a,r,y)=>[Math.sin(a)*r,y,Math.cos(a)*r];
    for(let i=0;i<6;i++)for(const t of[-.05,0,.05]){const a=i*Math.PI/3;for(let j=0;j<5;j++){const y=.16+j*.43,L=1.2+.5*Math.sin(i*5+j*3+t*40);q(at(a,.63,y),at(a,.63,y+.43),at(a+t*2.4,.63+L,y-.16),at(a+t*2.4,.63+L,y+.62),.5);}}
    d.pieces.forEach(p=>{if(p.k!=='low')return;for(let j=0;j<4;j++){const a=p.a+(j/4-.5)*1.03,b=a+.257,y=p.cut[j],z=p.cut[j+1];q(at(a,.64,y),at(b,.64,z),at(a,1.5,y+.1),at(b,1.5,z+.1),.45);}});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));this.rays=new THREE.Mesh(g,add());this.rays.frustumCulled=false;this.rays.renderOrder=3;G.add(this.rays);this.set(0);}
  get length(){return BURST+(this.d.n-1)/this.d.fps;}
  hits(a,b){return this.d.hits.filter(h=>h[0]+BURST>a&&h[0]+BURST<=b);}
  set(t){const d=this.d,N=d.n,M=d.m,n=d.pieces.length,b=t-BURST,k=Math.min(N-1.001,Math.max(0,b)*d.fps),f=k|0,u=k-f,pp=1/d.pos,A=new THREE.Quaternion(),L=this.leak=Math.min(1,Math.max(0,t/BURST));
    // knocks from the inside before it goes: the plates jump out a little and settle
    const kn=b<0?[.16,.42,.66].reduce((s,q)=>s+(t>q?Math.exp(-(t-q)*16):0),0):0,tr=b<0?L*L*.006:0;
    for(let i=0;i<n;i++){const B=this.bones[i],p=d.pieces[i],o=i*7*N,g=c=>M[o+c*N+f]*(1-u)+M[o+c*N+f+1]*u;if(b<=0){const s=p.k==='low'||p.k==='top'?.02*kn+.016*L*L:0;B.position.set(p.c[0]+Math.sin(p.a)*s,p.c[1]+(p.k==='cap'?.03*kn:p.k==='top'?.012*kn:0),p.c[2]+Math.cos(p.a)*s);B.quaternion.identity();}else{B.position.set(g(0)*pp,g(1)*pp,g(2)*pp);B.quaternion.copy(A.set(g(3),g(4),g(5),g(6)).normalize());}}
    this.body.position.set(Math.sin(t*91)*tr,0,Math.cos(t*77)*tr);this.hot.position.copy(this.body.position);
    this.hot.material.color.setScalar(this.glow*(b<0?.1+L*1.1:1.5*Math.exp(-b*1.15)));this.hot.visible=b<5;this.rays.visible=b<.16;this.rays.material.color.setScalar(this.glow*(b<0?L*L*L*(.3+.06*Math.sin(t*50))+kn*.22*(.3+L):.7*(1-b/.16)));this.rays.scale.set(1+L*.25,1,1+L*.25);}
  dispose(){this.group.removeFromParent();this.group.traverse(o=>o.geometry?.dispose());this.hot.material.dispose();this.rays.material.dispose();this.bones[0]&&this.body.skeleton.dispose();}
}
