// The enemy starbase: a black fortress of spires inside a ring, 2.5 km across. Built in code, then cut into pieces like any ship hull.
//   await loadStarbase(gfx);  const s=new Starbase(w,{at:[x,y,z]});  s.ram() plays the impact worked out with Physika (tools/physika/ram.py)
// model(min) leaves out parts whose largest side is under min square metres; tools/starbase_lite.mjs uses it for the war map.
// Every piece of the model is in metres, y up. A ship arrives from -x and hits the ring at (-1100,0,0).
import * as THREE from '../vendor/three.module.min.js';
import {Ship,HULL,BREAKS,loadBreaks} from './breakup.js';
import {seeded} from './util.js';
export const SIZE=2500,RING=1100;
const STONE=[.2,.205,.225],IRON=[.1,.1,.115],RUST=[.27,.13,.075],BONE=[.36,.33,.3],LAMP=[3.4,1.9,1.15],RED=[3.6,1.12,1.03],CORE=[5,2.3,1.2];
export function model(min=0){const P=[],N=[],C=[],I=[],R=seeded(41),M=new THREE.Matrix4(),E=new THREE.Euler(),Q=new THREE.Quaternion(),v=new THREE.Vector3(),n3=new THREE.Matrix3(),one=new THREE.Vector3(1,1,1);
  const add=(g,x,y,z,c,rx=0,ry=0,rz=0,flat)=>{if(min){g.computeBoundingBox();const d=g.boundingBox.getSize(v).toArray().sort((a,b)=>b-a);if(d[0]*d[1]<min*(c[0]>1?.35:1))return;}if(flat)g=g.toNonIndexed(),g.computeVertexNormals();M.compose(v.set(x,y,z),Q.setFromEuler(E.set(rx,ry,rz,'YXZ')),one);n3.getNormalMatrix(M);const p=g.attributes.position,q=g.attributes.normal,o=P.length/3;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(M);P.push(v.x,v.y,v.z);v.fromBufferAttribute(q,i).applyMatrix3(n3).normalize();N.push(v.x,v.y,v.z);C.push(...c);}if(g.index)for(const i of g.index.array)I.push(o+i);else for(let i=0;i<p.count;i++)I.push(o+i);};
  const box=(x,y,z,w,h,d,c,ry=0,rx=0,rz=0)=>add(new THREE.BoxGeometry(w,h,d),x,y,z,c,rx,ry,rz),cone=(x,y,z,r0,r1,h,s,c,ry=0,o=true)=>add(new THREE.CylinderGeometry(r1,r0,h,s,Math.max(1,Math.round(h/180)),o),x,y+h/2,z,c,0,ry,0,true);
  // one gothic tower: tiers that narrow, corner pinnacles, lit slits, a needle on top. dir -1 hangs down
  const tower=(x,y,z,r,h,d=1,s=6)=>{let a=y,q=r,k=h;const tr=R()*3;for(let i=0;i<3;i++){const H=k*.46,r1=q*(.78-i*.06),c=i%2?IRON:STONE;d>0?cone(x,a,z,q,r1,H,s,c,tr):cone(x,a-H,z,r1,q,H,s,c,tr);if(r>26)for(let j=0;j<s;j+=i?2:1){const b=tr+j/s*6.283+.52,X=x+Math.sin(b)*q*.97,Z=z+Math.cos(b)*q*.97;d>0?cone(X,a,Z,q*.13,0,H*1.15,4,IRON):cone(X,a-H*1.15,Z,0,q*.13,H*1.15,4,IRON);}
      for(let j=0;j<3;j++){const b=tr+(j*2+1)/s*3.1416*1,L=(q+r1)/2*Math.cos(Math.PI/s)+1.5;box(x+Math.sin(b)*L,a+d*H*.5,z+Math.cos(b)*L,Math.max(2.4,q*.07),H*.5,3,j?LAMP:RED,b);}a+=d*H;k-=H;q=r1*.86;}d>0?cone(x,a,z,q,0,k*1.5,s,IRON,tr):cone(x,a-k*1.5,z,0,q,k*1.5,s,IRON,tr);};
  // ---- the keep ----
  const prof=[[-820,0],[-560,48],[-300,104],[-130,180],[-30,222],[40,222],[120,176],[330,128],[560,96],[860,60],[1120,34],[1480,0]];for(let i=0;i<prof.length-1;i++){const[a,q]=prof[i],[b,r]=prof[i+1];cone(0,a,0,q,r,b-a,10,i%2?STONE:IRON,.3);if(q>20){const g=new THREE.CylinderGeometry(q+9,q+9,15,10);add(g,0,a,0,RUST,0,.3,0,true);}}
  for(let i=0;i<10;i++){const a=.3+i*.6283,s=Math.sin(a),c=Math.cos(a);for(const[r,y,w,h]of[[214,190,30,380],[150,420,22,420],[104,690,15,420]]){box(s*r,y,c*r,w*.34,h,w*1.9,IRON,a,-.1);cone(s*(r+w*.7),y+h*.42,c*(r+w*.7),w*.4,0,h*.55,4,STONE,a);}box(s*205,-95,c*205,26,210,54,IRON,a,.42);
    for(let k=0;k<7;k++)if(R()<.8){const y=150+k*78,r=168-k*13.5;box(Math.sin(a+.314)*r,y,Math.cos(a+.314)*r,10,46,4,R()<.25?RED:LAMP,a+.314);}}
  for(let y=-240;y<900;y+=62){const r=y<0?150+y*.25:190-y*.17;if(r>14)add(new THREE.CylinderGeometry(r*.8,r*.8,7,8),0,y,0,BONE);}cone(0,-420,0,34,34,1180,8,CORE,0);
  // ---- the city round its foot ----
  cone(0,-34,0,330,440,46,20,IRON,0,false);cone(0,12,0,440,410,26,20,STONE,0,false);add(new THREE.TorusGeometry(442,13,6,40).rotateX(Math.PI/2),0,8,0,RUST);
  for(let i=0;i<26;i++){const a=i*2.4+R()*.3,r=245+R()*165,h=130+R()*R()*560*(1-(r-245)/260);tower(Math.sin(a)*r,34,Math.cos(a)*r,18+R()*24,h);}for(let i=0;i<13;i++){const a=i*2.4,r=110+R()*220;tower(Math.sin(a)*r,-32,Math.cos(a)*r,16+R()*22,150+R()*330,-1);}
  for(let i=0;i<70;i++){const a=R()*6.283,r=235+R()*190,w=16+R()*34,h=14+R()*46;box(Math.sin(a)*r,38+h/2,Math.cos(a)*r,w,h,w*(.6+R()),R()<.3?RUST:STONE,a);if(R()<.6)box(Math.sin(a)*r,38+h+2,Math.cos(a)*r,w*.5,4,w*.3,LAMP,a);}
  // ---- rings and spokes ----
  const ring=(r,w,h,n,y=0)=>{const l=2*r*Math.sin(Math.PI/n)+2;for(let i=0;i<n;i++){const a=(i+.5)/n*6.2832,s=Math.sin(a),c=Math.cos(a),B=(dr,dy,w_,h_,d_,col,t=0)=>box(s*(r+dr)+c*t,y+dy,c*(r+dr)-s*t,d_,h_,w_,col,a);B(0,0,w,h,l,i%3?STONE:IRON);B(0,h*.56,w*.7,h*.2,l*.98,IRON);B(0,-h*.56,w*.6,h*.22,l*.98,IRON);B(w*.5,0,w*.14,h*.46,l*.9,RUST);B(-w*.5,h*.18,w*.05,h*.1,l*.8,LAMP);B(w*.58,h*.2,w*.03,h*.09,l*.7,i%4?LAMP:RED);B(w*.58,-h*.22,w*.03,h*.07,l*.5,LAMP);if(w>90){for(let k=0;k<3;k++){const q=10+R()*26;B((R()-.5)*w*.6,h*.66+q/2,18+R()*30,q,16+R()*40,R()<.3?RUST:STONE,(R()-.5)*l*.7);}if(i%4===0){tower(s*r,y+h*.6,c*r,30,330+(i%8?0:190));tower(s*r,y-h*.6,c*r,26,230,-1);}else if(i%2)tower(s*(r+20),y+h*.6,c*(r+20),13,110+R()*110);
        if(i%4===2){B(w*.2,h*.78,34,26,34,BONE);for(const t of[-9,9])add(new THREE.CylinderGeometry(4,5,120,8),s*(r+w*.2+56)+c*t,y+h*.9+10,c*(r+w*.2+56)-s*t,IRON,Math.PI/2-.16,a);}}}};
  ring(RING,150,96,48);ring(640,54,40,36);ring(640,20,14,36,74);ring(RING-130,16,16,48,-70);
  for(let i=0;i<8;i++){const a=(i+.5)*.7854,s=Math.sin(a),c=Math.cos(a),B=(r,y,w,h,l,col,t=0)=>box(s*r+c*t,y,c*r-s*t,w,h,l,col,a);for(let r=450;r<1030;r+=97){B(r+48,0,50,34,97,(r/97|0)%2?STONE:IRON);B(r+48,0,62,10,80,RUST);for(const t of[-27,27])B(r+48,5,3,7,60,LAMP,t);add(new THREE.BoxGeometry(7,150,7),s*(r+48),58,c*(r+48),IRON,i%2?.8:-.8,a);}B(740,118,12,12,620,IRON);B(740,-62,16,16,620,IRON);tower(s*840,16,c*840,20,190);
    if(i%2){for(let k=0;k<3;k++)B(1215+k*62,0,44-k*8,26-k*5,64,k%2?IRON:STONE);for(const t of[-40,40]){B(1270,0,70,14,16,RUST,t);B(1270,0,16,30,110,STONE,t*1.9);B(1270,17,4,4,90,RED,t*1.9);}}}
  return{P,N,C,I};}
export async function loadStarbase(gfx){if(!HULL.starbase){const{P,N,C,I}=model(),T=(r,g,b)=>{const t=new THREE.DataTexture(new Uint8Array([r,g,b,255]),1,1);t.needsUpdate=true;return t;},uv=new Float32Array(P.length/3*2);for(let i=0;i<P.length/3;i++){const a=Math.abs(N[i*3]),b=Math.abs(N[i*3+1]),c=Math.abs(N[i*3+2]);uv[i*2]=(a>b&&a>c?P[i*3+2]:P[i*3])/70;uv[i*2+1]=(b>a&&b>c?P[i*3+2]:P[i*3+1])/70;}
    HULL.starbase={p:Float32Array.from(P,x=>x/SIZE),n:Float32Array.from(N),uv,ix:new(P.length/3>65535?Uint32Array:Uint16Array)(I),col:Float32Array.from(C),map:gfx?.hull.map,nm:gfx?.hull.normal,m:T(0,150,90),win:.055,pow:{value:1}};}
  if(gfx)await loadBreaks('starbase');return HULL.starbase;}
const SEC=(x,y,z)=>{const r=Math.hypot(x,z);return r>.395?'ring'+(Math.floor((Math.atan2(x,z)/6.2832+1)*8)%8):r>.19?'web':y>.09?'top':y<-.05?'root':'keep';};
export class Starbase extends Ship{
  constructor(w,o={}){super(w,'starbase',{len:o.len||SIZE,pieces:o.pieces||900,guts:false,sections:SEC,...o});this.group.visible=true;}
  get pow(){return HULL.starbase.pow;} // how brightly its windows burn, 0 to 1
  // small and far away: the same base, drawn as if `dist` metres off in direction dir from the eye
  far(eye,dir,dist,show=900){const k=show/dist;this.group.scale.setScalar(k);this.group.position.copy(eye).addScaledVector(dir,show).addScaledVector(this.at,-k);}
  near(){this.group.visible=true;this.group.scale.setScalar(1);this.group.position.set(0,0,0);}
  ram(){const c=BREAKS.starbase.ram;this.track(c,()=>this.root);this.q.length=0;return c;}}
