// Robot models (built from code) and their procedural animation.
import * as THREE from '../vendor/three.module.min.js';
import {Geo} from './geo.js';
import {clamp,damp,lerp} from './util.js';

const MT=[.45,.42,0],DK=[.75,.45,0],GL=(g)=>[0,.5,g];
// part list: name -> [parent, x,y,z]; limbs hang along -Y from their pivot
function humanoid(o){
  const{A,B,D,E,W=1,heavy=false,hero=false,gun='smg'}=o,p={};const g=()=>new Geo(1.1);
  // pelvis
  p.pelvis=g().box(0,0,0,.36*W,.2,.26,D,DK).box(0,-.02,.13,.17*W,.24,.08,A,MT).box(.2*W,-.02,0,.08,.26,.24,A,MT).box(-.2*W,-.02,0,.08,.26,.24,A,MT).cyl(0,.14,0,.1*W,.12*W,.16,D,DK);
  // torso
  const t=p.torso=g();
  t.box(0,.1,0,.3*W,.22,.22,D,DK).box(0,.38,.01,.56*W,.4,.32,A,MT,{b:.06,t:[1.12,.92]}).box(0,.42,.18,.24*W,.24,.07,B,MT,{b:.03});
  t.box(.19*W,.36,.17,.14*W,.26,.07,A,MT,{b:.03,rz:.08}).box(-.19*W,.36,.17,.14*W,.26,.07,A,MT,{b:.03,rz:-.08});
  t.box(0,.42,.225,.09,.09,.03,E,GL(hero?4:3)).box(0,.18,.11,.2*W,.1,.06,D,DK).box(0,.63,-.02,.3*W,.08,.24,D,DK);
  t.box(0,.38,-.22,.36*W,.38,.16,D,DK,{b:.04}).box(.1*W,.3,-.32,.1,.24,.08,A,MT).box(-.1*W,.3,-.32,.1,.24,.08,A,MT);
  t.box(.1*W,.17,-.32,.06,.03,.05,E,GL(3)).box(-.1*W,.17,-.32,.06,.03,.05,E,GL(3));
  if(hero){t.box(.27,.66,-.16,.05,.3,.1,A,MT,{rz:-.25}).box(-.27,.66,-.16,.05,.3,.1,A,MT,{rz:.25}).box(0,.56,.16,.5,.05,.06,B,MT);}
  if(heavy){t.box(0,.72,-.08,.5*W,.22,.36,A,MT,{b:.06}).cyl(.24*W,.72,-.34,.09,.11,.46,D,DK).cyl(-.24*W,.72,-.34,.09,.11,.46,D,DK).box(0,.2,.2,.36*W,.16,.1,B,MT);}
  // head
  const h=p.head=g();
  if(hero){h.cyl(0,.02,0,.06,.07,.1,D,DK).box(0,.16,0,.22,.24,.26,A,MT,{b:.05,t:[.82,.85]}).box(0,.15,.12,.19,.06,.05,0x05080a,[.2,.15,0]).box(0,.152,.142,.16,.026,.02,E,GL(9)).box(0,.055,.11,.14,.09,.08,D,DK,{b:.02}).box(0,.3,-.03,.035,.08,.22,B,MT).box(.125,.16,-.02,.04,.14,.12,B,MT).box(-.125,.16,-.02,.04,.14,.12,B,MT).cyl(.14,.3,-.06,.006,.008,.24,D,DK);}
  else if(heavy){h.box(0,.08,.04,.3,.2,.3,A,MT,{b:.06}).box(0,.08,.185,.22,.05,.04,E,GL(8)).box(0,-.01,.15,.2,.07,.12,D,DK);}
  else{h.cyl(0,.02,0,.05,.06,.1,D,DK).box(0,.14,-.01,.19,.2,.25,A,MT,{b:.05,t:[.7,.8]}).cyl(0,.14,.11,.055,.065,.07,D,DK,{rx:1.57}).ball(0,.14,.135,.038,E,GL(9)).box(.11,.15,-.02,.03,.1,.12,D,DK).box(-.11,.15,-.02,.03,.1,.12,D,DK);}
  for(const[n,s]of[['L',1],['R',-1]]){
    p['ua'+n]=g().ball(0,0,0,.09*W,D,DK).cyl(0,-.17,0,.055*W,.05*W,.28,D,DK).box(s*.05,.02,0,.2*W,.22,.26*W,A,MT,{b:.06}).box(s*.1,-.08,0,.11*W,.14,.2*W,hero?B:A,MT,{b:.03}).box(0,-.2,.02,.1*W,.15,.12*W,A,MT);
    const f=p['fa'+n]=g().ball(0,0,0,.065*W,D,DK).box(0,-.15,0,.12*W,.24,.13*W,A,MT,{b:.03,t:[1,1]}).box(s*.055*W,-.14,0,.04,.2,.09,B,MT).box(0,-.31,0,.08,.1,.1,D,DK);
    // weapon is part of the forearm; barrel points along -Y
    if(heavy){f.cyl(0,-.45,.05,.1,.12,.3,D,DK,{s:12});if(n==='R'){for(let i=0;i<6;i++)f.cyl(Math.cos(i*1.047)*.065,-.8,.05+Math.sin(i*1.047)*.065,.022,.022,.5,0x22252a,[.8,.35,0],{s:6});f.cyl(0,-.72,.05,.1,.1,.05,B,MT);f.cyl(0,-.95,.05,.1,.1,.04,B,MT);}else{f.box(0,-.58,.05,.26,.34,.26,A,MT);for(const a of[-.06,.06])for(const b of[-.06,.06])f.cyl(a,-.76,.05+b,.045,.045,.06,E,GL(1.5));}}
    else if(hero){const K=[.7,.35,0];f.box(0,-.44,.06,.1,.34,.15,0x2b2f34,K,{b:.025}).cyl(0,-.7,.085,.032,.036,.26,0x15171a,K,{s:8}).cyl(0,-.66,.02,.024,.024,.16,0x8d9296,K,{s:8}).box(0,-.4,-.06,.06,.1,.2,0x15171a,DK).box(0,-.47,.145,.055,.26,.03,B,MT).box(s*.056,-.45,.06,.008,.22,.045,E,GL(4)).box(-s*.056,-.45,.06,.008,.22,.045,E,GL(4));}
    else if(n==='R'){f.box(0,-.42,.06,.065,.3,.1,0x23262b,[.7,.35,0],{b:.015}).cyl(0,-.62,.075,.02,.02,.16,0x15171a,[.8,.3,0],{s:8}).box(0,-.4,-.03,.045,.08,.14,0x15171a,DK).box(0,-.47,.115,.04,.18,.02,hero?B:E,hero?MT:GL(1)).box(s*.037,-.43,.06,.006,.16,.03,E,GL(hero?4:2));
      if(!hero)f.box(0,-.62,.05,.05,.2,.07,0x23262b,DK);}
    p['th'+n]=g().ball(0,0,0,.09*W,D,DK).cyl(0,-.22,0,.065*W,.055*W,.4,D,DK).box(s*.02,-.2,.025,.17*W,.32,.18*W,A,MT,{b:.045,t:[1.1,1.1]}).box(s*.1*W,-.16,0,.035,.2,.1,B,MT);
    p['sh'+n]=g().ball(0,0,0,.07*W,D,DK).box(0,.0,.07,.12*W,.14,.07,hero?B:A,MT,{b:.03}).cyl(0,-.2,0,.05*W,.045*W,.36,D,DK).box(0,-.23,.03,.15*W,.3,.15*W,A,MT,{b:.04,t:[1.15,1.2]}).box(0,-.2,-.085,.09*W,.22,.06,D,DK);
    p['ft'+n]=g().box(0,-.035,.05,.15*W,.09,.32,A,MT,{b:.03,t:[.8,.75,0,-.03]}).box(0,-.06,.17,.16*W,.05,.1,B,MT).box(0,-.065,-.09,.13*W,.06,.1,D,DK);
  }
  const J={pelvis:['',0,0,0],torso:['pelvis',0,.16,0],head:['torso',0,heavy?.72:.67,heavy?.16:0],
    uaL:['torso',.37*W,.5,0],faL:['uaL',0,-.33,0],uaR:['torso',-.37*W,.5,0],faR:['uaR',0,-.33,0],
    thL:['pelvis',.14*W,-.04,0],shL:['thL',0,-.44,0],ftL:['shL',0,-.44,0],thR:['pelvis',-.14*W,-.04,0],shR:['thR',0,-.44,0],ftR:['shR',0,-.44,0]};
  return{p,J,kind:'biped'};
}
function drone(){const p={},A=0x7f868c,E=0xff3a18;
  const b=p.body=new Geo(1.1);b.ball(0,0,0,.24,A,MT,{sc:[1,.75,1.25]}).box(0,.1,-.05,.2,.14,.4,0xd8a21a,MT,{b:.04}).cyl(0,-.02,.27,.09,.11,.1,0x1b1d20,DK,{rx:1.57}).ball(0,-.02,.31,.07,E,GL(9)).box(0,-.2,.1,.07,.1,.34,0x1b1d20,DK).cyl(0,-.22,.34,.02,.02,.2,0x1b1d20,DK,{rx:1.57});
  for(const[n,s]of[['L',1],['R',-1]])p['w'+n]=new Geo(1.1).box(s*.16,0,0,.24,.05,.1,0x1b1d20,DK).ring(s*.42,0,0,.2,.04,A,MT,{rx:1.57}).cyl(s*.42,-.01,0,.15,.15,.02,0xff7a28,GL(2.5),{s:16});
  return{p,J:{body:['',0,0,0],wL:['body',.1,0,0],wR:['body',-.1,0,0]},kind:'drone'};}
function mite(){const p={},E=0xff2a10;
  p.body=new Geo(1.1).ball(0,0,0,.26,0x2b2d30,MT,{sc:[1,.8,1]}).ring(0,0,0,.265,.035,0xd8a21a,MT,{rx:1.57}).ball(0,.14,0,.13,E,GL(5)).ball(.1,.04,.2,.045,E,GL(9)).ball(-.1,.04,.2,.045,E,GL(9)).box(0,-.1,.22,.2,.05,.1,0x909498,DK);
  const J={body:['',0,0,0]};for(let i=0;i<4;i++){const a=.785+i*1.571;p['l'+i]=new Geo(1.1).box(0,.06,.16,.05,.05,.3,0x55595e,DK,{rx:-.5}).box(0,-.02,.38,.045,.36,.045,0xd8a21a,MT,{rx:-.35});J['l'+i]=['body',Math.sin(a)*.15,0,Math.cos(a)*.15,a];}
  return{p,J,kind:'mite'};}

export const KIND={
  hero:()=>humanoid({A:0xd9d4c8,B:0xd8401c,D:0x24272b,E:0x50e0ff,hero:true}),
  trooper:()=>humanoid({A:0x7f8a90,B:0xe8ae1c,D:0x2a2d30,E:0xff3010}),
  hunter:()=>humanoid({A:0xb03422,B:0x3a3d41,D:0x24262a,E:0xffb020,W:.94}),
  heavy:()=>humanoid({A:0x87908a,B:0xe8ae1c,D:0x2a2d30,E:0xff3010,W:1.5,heavy:true}),
  warden:()=>humanoid({A:0x5a5e6a,B:0xd82a1c,D:0x202227,E:0xff2060,W:1.55,heavy:true}),
  drone,mite};
export const SCALE={hero:1.08,trooper:1.02,hunter:1.04,heavy:1.22,warden:1.65,drone:1.15,mite:1.1};

// One InstancedMesh per body part, shared by every robot of that kind and by blown-off parts.
export class Bots{
  constructor(scene,mat){this.scene=scene;this.mat=mat;this.k={};this.list=[];}
  kind(n){if(this.k[n])return this.k[n];const d=KIND[n](),cap=n==='hero'||n==='warden'?3:60,k={J:d.J,kind:d.kind,names:Object.keys(d.J),mesh:{}};
    for(const q of k.names){const m=new THREE.InstancedMesh(d.p[q].build(),this.mat,cap);m.setColorAt(0,new THREE.Color(1,1,1));m.count=0;m.frustumCulled=false;m.castShadow=true;m.receiveShadow=true;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);this.scene.add(m);k.mesh[q]=m;}
    return this.k[n]=k;}
  make(n){const k=this.kind(n),r={n,k,root:new THREE.Object3D(),o:{},flash:0,ph:Math.random()*6,hide:{}};
    r.root.scale.setScalar(SCALE[n]);r.root.rotation.order='YXZ';
    for(const q of k.names){const[j,x,y,z,a]=k.J[q],o=new THREE.Object3D();o.position.set(x,y,z);if(a)o.rotation.y=a;(j?r.o[j]:r.root).add(o);r.o[q]=o;}
    return r;}
  begin(){for(const n in this.k)for(const q in this.k[n].mesh)this.k[n].mesh[q].count=0;}
  put(n,q,mat,f=1,g=f,b=f){const m=this.k[n].mesh[q];if(m.count>=m.instanceMatrix.count)return;m.setMatrixAt(m.count,mat);const c=m.instanceColor.array,i=m.count*3;c[i]=f;c[i+1]=g;c[i+2]=b;m.count++;}
  draw(r){r.root.updateMatrixWorld(true);const f=1+r.flash*5;for(const q of r.k.names)if(!r.hide[q])this.put(r.n,q,r.o[q].matrixWorld,f,f*(r.tint||1),f*(r.tint||1));}
  end(){for(const n in this.k)for(const q in this.k[n].mesh){const m=this.k[n].mesh[q];m.visible=m.count>0;if(m.count){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;}}}
}

// ---------- animation ----------
const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),d=new THREE.Vector3(),mt=new THREE.Matrix4(),qa=new THREE.Quaternion(),qb=new THREE.Quaternion(),UP=new THREE.Vector3(0,1,0);
// orient a limb so that -Y points along dir, with +Z turned toward pole
function limb(o,dir,pole,pq){b.copy(dir).negate().normalize();c.copy(pole).addScaledVector(b,-pole.dot(b)).normalize();a.crossVectors(b,c);mt.makeBasis(a,b,c);o.quaternion.setFromRotationMatrix(mt);if(pq)o.quaternion.premultiply(qb.copy(pq).invert());}
const T=new THREE.Vector3(),D1=new THREE.Vector3(),D2=new THREE.Vector3(),PO=new THREE.Vector3();
// two-bone IK in the parent's space: start s, target t, lengths l1,l2; joint bends toward pole
function ik(o1,o2,s,t,l1,l2,pole,zref){T.subVectors(t,s);let L=clamp(T.length(),.06,(l1+l2)*.998);T.normalize();
  const k=(l1*l1+L*L-l2*l2)/(2*l1*L),h=Math.sqrt(Math.max(0,1-k*k));PO.copy(pole).addScaledVector(T,-pole.dot(T)).normalize();
  D1.copy(T).multiplyScalar(k).addScaledVector(PO,h);D2.copy(T).multiplyScalar(L).addScaledVector(D1,-l1).normalize();
  limb(o1,D1,zref);limb(o2,D2,zref,o1.quaternion);}
const s1=new THREE.Vector3(),t1=new THREE.Vector3(),p1=new THREE.Vector3(),z1=new THREE.Vector3(),aimL=new THREE.Vector3(),iq=new THREE.Quaternion();

/* st: {x,y,z,yaw,vx,vz,aim:Vector3(world direction),tilt 0..1,tx,tz (tilt direction),air,recoil,crouch} */
export function pose(r,st,dt){
  const o=r.o,sc=SCALE[r.n];r.flash=Math.max(0,r.flash-dt*9);
  if(r.k.kind==='drone'){r.ph+=dt*3;r.root.position.set(st.x,st.y+Math.sin(r.ph)*.08,st.z);const s=Math.sin(st.yaw),q=Math.cos(st.yaw),vf=st.vx*s+st.vz*q,vs=st.vx*q-st.vz*s;r.lf=damp(r.lf||0,vf,5,dt);r.ls=damp(r.ls||0,vs,5,dt);r.root.rotation.set(clamp(r.lf*.06,-.5,.5),st.yaw,clamp(-r.ls*.07,-.6,.6)+(st.spin||0));return;}
  if(r.k.kind==='mite'){const v=Math.hypot(st.vx,st.vz);r.ph+=dt*(4+v*4);r.root.position.set(st.x,st.y+.34+Math.abs(Math.sin(r.ph))*.06,st.z);r.root.rotation.set(st.air?-.5:0,st.yaw,0);for(let i=0;i<4;i++)o['l'+i].rotation.set(Math.sin(r.ph+i*1.57)*.5,.785+i*1.571+Math.cos(r.ph+i*1.57)*.35,0);return;}
  const sy=Math.sin(st.yaw),cy=Math.cos(st.yaw),lf=(st.vx*sy+st.vz*cy)/sc,ls=(st.vx*cy-st.vz*sy)/sc,sp=Math.hypot(lf,ls),tilt=st.tilt||0;
  r.sp=damp(r.sp||0,sp,12,dt);const run=clamp(r.sp/5.5,0,1),mv=clamp(r.sp/1.2,0,1);
  const stride=.16+run*.3;r.ph+=dt*(r.sp/(stride*2)*Math.PI*.62+.001);
  const crouch=(st.crouch||0),bob=Math.sin(r.ph*2)*.03*mv,hip=.9-crouch*.3-run*.05+bob;
  // whole-body lean for dives: up vector tips toward the dive direction
  qa.setFromAxisAngle(UP,st.yaw);
  if(tilt>.001){a.set(st.tz||0,0,-(st.tx||0));if(a.lengthSq()<.01)a.set(1,0,0);a.normalize();qb.setFromAxisAngle(a,tilt*1.45);qa.premultiply(qb);}
  r.root.quaternion.copy(qa);r.root.position.set(st.x,st.y+tilt*(st.prone?.2:.34)*sc,st.z);
  if(tilt>.001){a.set(0,-.55*sc*tilt,0).applyQuaternion(qa);r.root.position.x+=a.x;r.root.position.z+=a.z;}
  o.pelvis.position.set(0,hip,0);
  const ld=sp>.1?clamp(lf*.03,-.16,.2):0;o.pelvis.rotation.set(ld*(1-tilt),0,clamp(-ls*.03,-.14,.14)*(1-tilt));
  // aim direction in body space
  iq.copy(qa).invert();aimL.copy(st.aim).applyQuaternion(iq).normalize();
  const pit=Math.asin(clamp(aimL.y,-1,1)),yw=Math.atan2(aimL.x,aimL.z);
  const ty=clamp(yw,-1.1,1.1)*.55,tp=clamp(-pit*.5,-.7,.7);
  o.torso.rotation.set(tp+Math.sin(r.ph*2+.6)*.02*mv-(st.recoil||0)*.08,ty+Math.sin(r.ph)*.07*mv,0);o.torso.position.y=.16;
  o.head.rotation.set(clamp(-pit*.5,-.8,.8),clamp(yw-ty,-.9,.9)*.8,0);
  // legs
  const inv=1/Math.max(sp,.01),dx=ls*inv,dz=lf*inv;
  for(let i=0;i<2;i++){const sd=i?-1:1,n=i?'R':'L',ph=r.ph+i*Math.PI,w=.14*(r.k.names.length&&sc>1.15?1.5:1);
    s1.set(sd*w,-.04,0);
    if(tilt>.3){t1.set(sd*(w+.05),-.78-.06*Math.sin(r.ph+i*2),-.12+(i?.22:-.1)*tilt);}
    else{const c0=Math.cos(ph)*stride*mv,l=Math.max(0,-Math.sin(ph))*(.1+run*.2)*mv;t1.set(sd*(w+.03)+dx*c0,-hip+.1+l+(st.air?.12:0),dz*c0+.02+(mv<.5?(i?-.12:.1)*(1-mv):0));}
    p1.set(sd*.12,0,1);z1.set(0,0,1);ik(o['th'+n],o['sh'+n],s1,t1,.44,.44,p1,z1);
    o['ft'+n].quaternion.copy(o['th'+n].quaternion).multiply(o['sh'+n].quaternion).invert();if(tilt>.3)o['ft'+n].rotateX(.9);else o['ft'+n].rotateX(Math.max(0,-Math.sin(ph))*.5*mv);}
  // arms: bring the aim direction into torso space
  qb.copy(o.pelvis.quaternion).multiply(o.torso.quaternion).invert();aimL.applyQuaternion(qb);
  const hv=sc>1.15,W=hv?1.5:1,low=st.relaxed?1:0;
  for(let i=0;i<2;i++){const sd=i?-1:1,n=i?'R':'L',rc=(i?st.recR:st.recL)||0;
    const J=r.k.J['ua'+n];s1.set(J[1],J[2],J[3]);
    const hero=r.n==='hero',single=!hero&&!hv;
    if(single&&!i)t1.copy(s1).multiplyScalar(0).add(s1).addScaledVector(aimL,.42).add(p1.set(-.3,-.1,0));
    else t1.copy(s1).addScaledVector(aimL,(hv?.5:.57)-rc*.13).add(p1.set(-sd*(hero?.02:hv?0:.16),-.06+rc*.05,0));
    if(low){t1.copy(s1).add(p1.set(sd*.06,-.52,.22));}
    p1.set(sd*.7,-1,-.2);z1.set(0,1,.01).addScaledVector(aimL,-aimL.y);if(z1.lengthSq()<.02)z1.set(0,0,-1);
    ik(o['ua'+n],o['fa'+n],s1,t1,.33,.34,p1,z1);
    // keep the gun barrel on the aim line
    if(!low&&!(single&&!i)){limb(o['fa'+n],aimL,z1,o['ua'+n].quaternion);if(rc)o['fa'+n].rotateX(-rc*.3);}}
}
const mz=new THREE.Vector3();
export function muzzle(r,side,out){const f=r.o['fa'+side];if(!f){r.root.updateMatrixWorld(true);return out.set(0,-.2,.5).applyMatrix4(r.root.matrixWorld);}f.updateWorldMatrix(true,false);return out.copy(mz.set(0,r.n==='heavy'||r.n==='warden'?-1.05:-.8,.07)).applyMatrix4(f.matrixWorld);}
