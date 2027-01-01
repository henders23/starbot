// How the robot dinosaurs move: feet that plant and push off, a spine that leads with the head, and a tail that follows.
import * as THREE from '../vendor/three.module.min.js';
import {clamp,damp,lerp} from './util.js';
const V=()=>new THREE.Vector3(),Q=()=>new THREE.Quaternion(),UP=new THREE.Vector3(0,1,0),DN=new THREE.Vector3(0,-1,0),a=V(),b=V(),c=V(),H=V(),K=V(),F=V(),T=V(),D1=V(),D2=V(),PO=V(),Z1=V(),ab=Q(),q1=Q(),mt=new THREE.Matrix4(),im=new THREE.Matrix4();
const ang=x=>Math.atan2(Math.sin(x),Math.cos(x));
// turn a joint so that -Y runs along dir and +Z leans toward pole; P is the parent's turn and becomes the joint's own
function bone(o,dir,pole,P){b.copy(dir).negate().normalize();c.copy(pole).addScaledVector(b,-pole.dot(b)).normalize();a.crossVectors(b,c);mt.makeBasis(a,b,c);q1.setFromRotationMatrix(mt);o.quaternion.copy(P).invert().multiply(q1);P.copy(q1);}
// two bones from s to t; the joint between them bends toward pole
function two(s,t,l1,l2,pole){T.subVectors(t,s);const L=clamp(T.length(),Math.abs(l1-l2)+.05,(l1+l2)*.998);T.normalize();const k=clamp((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1),h=Math.sqrt(1-k*k);PO.copy(pole).addScaledVector(T,-pole.dot(T)).normalize();D1.copy(T).multiplyScalar(k).addScaledVector(PO,h);D2.copy(T).multiplyScalar(L).addScaledVector(D1,-l1).normalize();}
// Feet stay where they land. Each foot steps when its resting place has moved too far ahead of it
function feet(r,st,C,dt,sp){const s=Math.sin(st.yaw),q=Math.cos(st.yaw),sc=r.root.scale.x;r.ft??=C.legs.map(()=>({x:1e9,z:0,t:1,lift:0}));const busy=[0,0];r.ft.forEach((f,i)=>{if(f.t<1)busy[C.legs[i].g]++;});
  const dur=clamp(C.stride/Math.max(sp,.1)*.55,C.dur[0],C.dur[1]);r.land.length=0;
  C.legs.forEach((L,i)=>{const f=r.ft[i],lead=dur*.95,hx=st.x+(L.x*q+L.z*s)*sc+st.vx*lead,hz=st.z+(-L.x*s+L.z*q)*sc+st.vz*lead;if(f.x>1e8||Math.hypot(f.x-hx,f.z-hz)>C.stride*3){f.x=hx;f.z=hz;f.t=1;}
    const e=Math.hypot(f.x-hx,f.z-hz);if(f.t>=1&&e>C.stride*(sp>.4?.5:.34)&&!busy[1-L.g]&&!st.air&&!st.dn?.hold){f.t=0;f.ax=f.x;f.az=f.z;busy[L.g]++;}
    f.lift=0;if(f.t<1){f.t=Math.min(1,f.t+dt/dur);const k=f.t,w=k*k*(3-2*k);f.x=lerp(f.ax,hx,w);f.z=lerp(f.az,hz,w);f.lift=Math.sin(k*Math.PI)*C.lift*(.7+.3*Math.min(1,sp/C.fast));if(f.t>=1){r.land.push(f);r.stepped=true;}}
    const X=st.stampLeg;if(st.dn?.stamp>0&&i===0)f.lift=Math.max(f.lift,st.dn.stamp*C.lift*1.9);});}
function setRoot(r,st){r.root.quaternion.setFromAxisAngle(UP,st.yaw+(st.spin||0));const t=st.tilt||0;if(t>.001){a.set(st.tz||0,0,-(st.tx||0));if(a.lengthSq()<.01)a.set(1,0,0);a.normalize();q1.setFromAxisAngle(a,t*1.45);r.root.quaternion.premultiply(q1);}
  r.root.position.set(st.x,st.y+t*.4*r.root.scale.x-(st.sink||0),st.z);r.root.updateMatrixWorld(true);}
// pistons: each half points at the other
function pistons(r){if(r.far)return;const L=r.k.d.links;for(let i=0;i<L.length;i++){const A=r.o['pc'+i],B=r.o['pr'+i];if(r.hide['pc'+i])continue;H.copy(A.position).applyMatrix4(A.parent.matrixWorld);K.copy(B.position).applyMatrix4(B.parent.matrixWorld);const l=H.distanceTo(K)/r.root.scale.x,s=clamp(l*1.02,.1,3);
    for(const[o,f,t]of[[A,H,K],[B,K,H]]){T.subVectors(t,f).transformDirection(im.copy(o.parent.matrixWorld).invert());o.quaternion.setFromUnitVectors(DN,T);o.scale.setScalar(s);}}}
// the tail: every joint chases the heading of the one before it, so turns ripple out to the tip
function tail(r,st,C,dt,dn){const n=C.tail,w=(r.tw??=Array(n).fill(st.yaw));r.tt=(r.tt||0)+dt;let p=st.yaw;for(let i=0;i<n;i++){const k=C.tailK*(1-i/n*.55);w[i]+=ang(p-w[i])*(1-Math.exp(-k*dt));const sway=Math.sin(r.ph*1-i*.7)*C.sway*Math.min(1,r.sp)+Math.sin(r.tt*.9-i*.6)*.035;const d=clamp(ang(w[i]-p),-.42,.42);r.o['tail'+(i+1)].rotation.set((dn.tp||0)*.16+(st.flail?Math.sin(r.ph*9+i)*.2:0),d+sway+(dn.whip||0)*.3,0);p=w[i]=p+d;}}

// T-rex and raptor. C: measurements. dn: what the robot is doing {jaw,hy,hp,neck,pitch,drop,roll,whip,tp,stamp}
export function biped(C){return(r,st,dt)=>{const o=r.o,dn=st.dn||{},S=Math.sin(st.yaw),q=Math.cos(st.yaw),sc=r.root.scale.x,[l1,l2,l3]=C.L;r.flash=Math.max(0,r.flash-dt*9);r.land??=[];
  const sp=Math.hypot(st.vx,st.vz),run=clamp(sp/C.fast,0,1);r.sp=damp(r.sp||0,sp,9,dt);feet(r,st,C,dt,sp);setRoot(r,st);im.copy(r.root.matrixWorld).invert();
  const f0=r.ft[0],f1=r.ft[1],sw=(f0.t<1?Math.sin(f0.t*3.14):0)-(f1.t<1?Math.sin(f1.t*3.14):0),any=Math.abs(sw);r.ph+=dt*(.8+Math.PI/clamp(C.stride/Math.max(sp,.1)*.55,...C.dur)*.5*Math.min(1,sp));r.sw=damp(r.sw||0,sw,11,dt);r.bt=(r.bt||0)+dt;
  const dr=dn.drop||0,br=Math.sin(r.bt*1.7)*.012,y=lerp(C.hip-run*C.hip*.05-(st.crouch||0)*C.hip*.16+any*C.hip*.018+br*C.hip,C.hip*.47,dr);
  o.body.position.set(-r.sw*C.w*.13,y-C.by,0);o.body.rotation.set((dn.pitch||0)+run*.05+any*.02,r.sw*.05,(dn.roll||0)+r.sw*.045);
  // legs
  ab.copy(o.body.quaternion);const bq=Q.b??=Q();bq.copy(ab);C.legs.forEach((L,i)=>{const n=i?'R':'L',f=r.ft[i];H.copy(o['th'+n].position).applyQuaternion(bq).add(o.body.position);
    if(st.air||st.flail){F.set(H.x+L.x*.2,H.y-C.hip*(.5+(st.flail?.1*Math.sin(r.ph*15+i*3):0)),H.z+C.hip*(st.flail?.1*Math.cos(r.ph*13+i*2):.34));}else if((st.tilt||0)>.3)F.set(L.x*1.1,C.fh,.3-i*.5);
    else F.set(f.x,st.y+f.lift,f.z).applyMatrix4(im).setY((f.lift+(r.fy?.[i]||0))/sc+C.fh);
    const mu=.3+(f.t<1?Math.sin(f.t*3.14)*.55:0)+dr*.5+(st.air?.5:0);K.set(F.x,F.y+Math.cos(mu)*l3,F.z-Math.sin(mu)*l3);PO.set(L.x*.25+(dr*L.x),0,1);Z1.set(0,0,1);const tg=K.clone();two(H,tg,l1,l2,Z1.set(L.x*(.18+dr*.7),.0,1));
    const d1=D1.clone(),d2=D2.clone();K.copy(H).addScaledVector(d1,l1).addScaledVector(d2,l2);const P=ab.copy(bq);Z1.set(0,0,1);bone(o['th'+n],d1,Z1,P);bone(o['sh'+n],d2,Z1,P);D1.subVectors(F,K).normalize();bone(o['mt'+n],D1,Z1,P);
    q1.setFromAxisAngle(a.set(1,0,0),f.t<1?Math.sin(f.t*3.14)*.7:st.air?.6:0);o['ft'+n].quaternion.copy(P).invert().multiply(q1);});
  // spine, neck and head
  const hy=r.hy=damp(r.hy||0,clamp(dn.hy||0,-1.5,1.5),dn.snap||6,dt),hp=r.hp=damp(r.hp||0,clamp(dn.hp||0,-.9,1.2),dn.snap||6,dt),nk=r.nk=damp(r.nk||0,dn.neck||0,dn.snap||6,dt),fl=st.flail?Math.sin(r.ph*17)*.3:0,pi=-(o.body.rotation.x);
  o.chest.rotation.set(pi*.35+br*1.5+hp*.08-nk*.1,hy*.14-r.sw*.05,-r.sw*.03);o.neck1.rotation.set(hp*.22-nk*.5+pi*.2,hy*.26+(st.twist||0)*.3,0);o.neck2.rotation.set(hp*.26-nk*.35+pi*.2,hy*.28,fl);o.head.rotation.set(C.nod+hp*.5+nk*.72+pi*.15+Math.sin(r.ph*2)*.015*run,hy*.32+fl,(dn.cock||0)+fl*.6);
  o.jaw.rotation.x=r.jw=damp(r.jw||0,(dn.jaw||0)+(st.flail?.3+.3*Math.sin(r.ph*21):0),dn.snap?26:13,dt);tail(r,st,C,dt,dn);C.extra?.(r,st,dt,dn);r.root.updateMatrixWorld(true);pistons(r);};}

// triceratops. dn: {hy,hp,low,pitch,drop,roll,scrape}
export function quad(C){return(r,st,dt)=>{const o=r.o,dn=st.dn||{};r.flash=Math.max(0,r.flash-dt*9);r.land??=[];const sp=Math.hypot(st.vx,st.vz),run=clamp(sp/C.fast,0,1);r.sp=damp(r.sp||0,sp,9,dt);feet(r,st,C,dt,sp);setRoot(r,st);im.copy(r.root.matrixWorld).invert();r.bt=(r.bt||0)+dt;r.ph+=dt*(.8+sp*1.1);
  const dr=dn.drop||0,gal=Math.sin(r.ph)*run,br=Math.sin(r.bt*1.5)*.02;o.body.position.set(0,C.by+br+Math.abs(gal)*.12-dr*C.by*.38-(st.crouch||0)*.2,C.bz);o.body.rotation.set((dn.pitch||0)+gal*.045,0,(dn.roll||0)+Math.sin(r.ph*.5)*.025*Math.min(1,sp));o.chest.rotation.set(-gal*.03,clamp(dn.hy||0,-.6,.6)*.12,0);
  o.body.updateMatrix();o.chest.updateMatrix();const bq=Q.b??=Q(),cq=Q.c??=Q();bq.copy(o.body.quaternion);cq.copy(bq).multiply(o.chest.quaternion);
  C.legs.forEach((L,i)=>{const fr=L.f,n=(fr?'f':'r'),e=L.x>0?'L':'R',f=r.ft[i],P=ab.copy(fr?cq:bq),[l1,l2]=fr?C.Lf:C.Lr;H.copy(o[n+'t'+e].position);if(fr)H.applyMatrix4(o.chest.matrix);H.applyMatrix4(o.body.matrix);
    if(st.air||st.flail)F.set(H.x,H.y-C.by*.6+Math.sin(r.ph*9+i*2)*.15,H.z+Math.cos(r.ph*9+i*2)*.3);else F.set(f.x,st.y,f.z).applyMatrix4(im).setY(f.lift+C.fh);if(fr&&L.x>0&&dn.scrape){F.z-=.5*Math.max(0,Math.sin(r.bt*11))-.2;F.y+=.25*Math.max(0,Math.cos(r.bt*11));}
    two(H,F,l1,l2,Z1.set(L.x*(.1+dr*.5),0,fr?-1:1));const d2=D2.clone();Z1.set(0,0,1);bone(o[n+'t'+e],D1,Z1,P);bone(o[n+'s'+e],d2,Z1,P);q1.setFromAxisAngle(a.set(1,0,0),f.t<1?Math.sin(f.t*3.14)*.5:0);o[n+'p'+e].quaternion.copy(P).invert().multiply(q1);});
  const k=dn.snap||5,hy=r.hy=damp(r.hy||0,clamp(dn.hy||0,-.8,.8),k,dt),hp=r.hp=damp(r.hp||0,dn.hp||0,k,dt),fl=st.flail?Math.sin(r.ph*12)*.2:0;o.neck.rotation.set(hp*.4-o.body.rotation.x*.6,hy*.4,0);o.head.rotation.set(C.nod+hp*.6-gal*.03,hy*.5+fl,(dn.cock||0)+fl);o.jaw.rotation.x=r.jw=damp(r.jw||0,dn.jaw||0,12,dt);tail(r,st,C,dt,dn);C.extra?.(r,st,dt,dn);r.root.updateMatrixWorld(true);pistons(r);};}
