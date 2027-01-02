// The giant the player drives. It takes over the player object for one mission: its own walk, blows, grabs, beam and camera.
// Left mouse: punch, punch, hammer (or throw what you hold). Right mouse: core beam. F: grab, throw. E: stomp. Space: lunge. Shift: slow motion.
import * as THREE from '../../vendor/three.module.min.js';
import {clamp,damp,lerp,rnd,smooth,angDiff} from '../util.js';
import {pose,ik,SCALE} from '../robots.js';
import {GUNS} from '../actors.js';
import {Geo} from '../geo.js';
import {P} from '../fx.js';
import {floorAt,CITY,QUAY,SEA,PV} from './city.js';
const HP=Math.PI/2,MT=[.45,.5,0],DK=[.7,.5,0],CH=[.95,.25,0],GL=g=>[0,.5,g];
const v=new THREE.Vector3(),u=new THREE.Vector3(),w=new THREE.Vector3(),t1=new THREE.Vector3(),s1=new THREE.Vector3(),pl=new THREE.Vector3(),zr=new THREE.Vector3(),M=new THREE.Matrix4(),q1=new THREE.Quaternion(),UP=new THREE.Vector3(0,1,0);

// ---------- what makes it read as 300 m tall: bridges, catwalks, beacons, and fins that light up with the core ----------
function bits(){const G={},g=j=>G[j]||(G[j]=new Geo(5)),A=0x5b5e60,R=0x8e1f14,K=0x1d2023,Y=0xa87418,W=(o,x,y,z,a,b,d,n,ry=0)=>{for(let i=0;i<n;i++)o.box(x+(i-(n-1)/2)*a*Math.cos(ry),y,z-(i-(n-1)/2)*a*Math.sin(ry),a*.6,b,d,0xffc070,GL(2.4),{b:.001,ry});};
  const t=g('torso');for(const s of[-1,1]){t.box(s*.43,.5,-.02,.3,.1,.34,A,MT,{b:.02,rz:s*-.22}).box(s*.43,.57,-.02,.2,.07,.24,K,DK,{b:.015,rz:s*-.22}).box(s*.45,.64,-.04,.1,.1,.14,A,MT,{b:.012}).box(s*.57,.42,-.02,.05,.13,.3,R,MT,{b:.012,rz:s*.1});W(t,s*.45,.655,.033,.018,.012,.006,5);W(t,s*.43,.5,.155,.03,.014,.006,8);
      for(const z of[-.1,.07])t.cyl(s*.5,.76,z,.003,.006,.2,0x9aa0a4,CH,{s:5}).ball(s*.5,.865,z,.009,0xff3018,GL(9),{s:6,t:5});t.box(s*.3,.28,.235,.1,.012,.03,Y,MT,{b:.003}).cyl(s*.24,.16,-.3,.04,.05,.4,K,DK,{s:14}).cyl(s*.24,.37,-.3,.05,.04,.04,A,MT,{s:14});}
  W(t,0,.36,.262,.024,.012,.006,7);t.box(0,.22,-.29,.2,.5,.1,K,DK,{b:.02});
  const h=g('head');h.box(0,.215,.0,.09,.05,.13,A,MT,{b:.01}).cyl(.05,.3,-.03,.003,.005,.15,0x9aa0a4,CH,{s:5}).ball(.05,.38,-.03,.008,0xff3018,GL(9),{s:6,t:5});W(h,0,.222,.067,.014,.012,.005,5);
  for(const[n,s]of[['L',1],['R',-1]]){const f=g('fa'+n);f.cyl(0,-.16,.02,.105,.12,.2,A,MT,{s:10}).cyl(0,-.27,.02,.125,.125,.035,K,DK,{s:10}).cyl(0,-.05,.02,.1,.09,.03,R,MT,{s:10}).box(0,-.4,.03,.21,.2,.2,A,MT,{b:.035}).box(0,-.5,.03,.19,.07,.18,K,DK,{b:.02}).box(s*.11,-.4,.03,.02,.14,.14,R,MT,{b:.008});for(let i=0;i<4;i++)f.box(-.069+i*.046,-.545,.03,.036,.05,.15,0x6c7274,CH,{b:.01}).cyl(-.069+i*.046,-.4,.14,.009,.009,.016,0x9aa0a4,CH,{rx:HP,s:6});for(let i=0;i<6;i++){const a=i*1.047;f.box(Math.cos(a)*.118,-.16,.02+Math.sin(a)*.118,.02,.14,.03,K,DK,{ry:-a,b:.004});}W(f,0,-.33,.136,.022,.01,.005,7);
    const l=g('sh'+n);l.box(s*.01,-.14,.1,.16,.2,.05,A,MT,{b:.015}).box(s*.01,-.06,.13,.08,.03,.02,Y,MT,{b:.005});for(const x of[-.065,.085])l.cyl(s*x,-.28,-.1,.012,.012,.3,0x9aa0a4,CH,{s:8});W(l,s*.01,-.2,.127,.024,.012,.005,5);g('ft'+n).box(0,-.13,.03,.26,.06,.42,K,DK,{b:.015}).box(0,-.11,.25,.23,.05,.05,Y,MT,{b:.01});
    const e=g('th'+n);e.box(s*.1,-.2,.0,.05,.24,.18,A,MT,{b:.015}).box(s*.128,-.2,0,.01,.03,.14,0xff7a24,GL(1.6),{b:.002});}
  return G;}
const fins=()=>{const g=new Geo(3);for(const sx of[-1,0,1])for(let i=0;i<(sx?4:5);i++){const y=.6-i*.15-(sx?.05:0),k=[.62,1,1.12,.85,.5][i]*(sx?.6:1),sh=new THREE.Shape();sh.moveTo(0,-.07*k);sh.lineTo(-.1*k,.02*k);sh.lineTo(-.34*k,.2*k);sh.lineTo(-.2*k,.085*k);sh.lineTo(0,.1*k);const e=new THREE.ExtrudeGeometry(sh,{depth:.014,bevelEnabled:true,bevelSize:.008,bevelThickness:.008,bevelSegments:1});g.add(e.rotateY(-HP),sx*.11-.007,y,-.33,0x8c8076,[.5,.4,.22],0,sx*.42,0);}return g.build();};

const ACT={jab:{T:.46,hit:.17,r:.52,dmg:95},hammer:{T:.84,hit:.4,r:.95,dmg:210},stomp:{T:.8,hit:.36},grab:{T:.5,hit:.22},throw:{T:.52,hit:.2},roar:{T:1.7,hit:.3},lunge:{T:.62}};
export class Titan{
  constructor(G,K){this.G=G;this.K=K;const p=this.p=G.player,W=G.world;this.rage=.15;this.act=null;this.combo=0;this.comboT=0;this.body=0;this.walk=new THREE.Vector3();this.held=null;this.beam=0;this.beamT=0;this.cool=0;this.st={aim:new THREE.Vector3(0,0,1)};this.wl=[new THREE.Vector3(),new THREE.Vector3()];this.h=2.15;this.push=new THREE.Vector3();this.stag=0;
    p.update=(dt,rdt,I)=>this.update(dt,rdt,I);p.pose=dt=>this.pose(dt);p.startDive=(x,z)=>this.lunge(x,z);p.swap=()=>{};p.reload=()=>{};p.rad=.38;p.own.fill(false);p.y=floorAt(p.z);
    this.meshes=[];const B=bits(),mat=W.mProp;for(const j in B)this.attach(j,B[j].build(),mat);this.fin=this.attach('torso',fins(),mat);
    // gravity looks slower from up here
    const body=W.body.bind(W);W.body=(b,dt,r)=>body(b,dt*.55,r);const fx=G.fx,fu=Object.getPrototypeOf(fx).update;fx.update=(dt,rdt,vn)=>fu.call(fx,dt*.72,rdt,vn);
    G.camera=(dt,rdt)=>this.camera(dt,rdt);}
  attach(j,geo,mat){const m=new THREE.InstancedMesh(geo,mat,1);m.setColorAt(0,new THREE.Color(1,1,1));m.frustumCulled=false;m.castShadow=m.receiveShadow=true;this.G.world.scene.add(m);const a={j,m};this.meshes.push(a);return a;}
  dispose(){const G=this.G;delete G.camera;delete G.fx.update;PV.value.set(0,0,-.01);}
  get x(){return this.p.x;}get y(){return this.p.y;}get z(){return this.p.z;}
  fwd(o=v){return o.set(Math.sin(this.body),0,Math.cos(this.body));}
  busy(){return this.act||this.stag>0;}
  go(k,o={}){if(this.stag>0||!this.p.alive)return false;const a=this.act;if(a&&!(o.cut&&a.t>a.hit+.05)&&a.t<a.T*.82)return false;this.act={k,t:0,done:false,...ACT[k],...o};return true;}
  // ---------- moves ----------
  strike(){if(this.held)return this.toss();if(this.busy()&&!(this.act?.t>this.act?.T*.62))return;this.act=null;if(this.comboT<=0)this.combo=0;const k=this.combo%3;this.combo++;this.comboT=1.1;this.go(k===2?'hammer':'jab',{side:k%2});this.G.sound('swish',null,1);}
  stomp(){const p=this.p;if(p.focus<.4||this.act?.k==='stomp')return;if(this.go('stomp',{cut:true}))p.focus-=.4;}
  lunge(x,z){const p=this.p;if(!p.alive||this.cool>0||this.stag>0)return;const l=Math.hypot(x,z);if(l<.2){x=Math.sin(p.yaw);z=Math.cos(p.yaw);}else{x/=l;z/=l;}this.act={k:'lunge',t:0,...ACT.lunge,dx:x,dz:z};this.cool=1.05;p.inv=.42;this.G.sound('dive');this.G.sound('kaiStep');this.G.stats.dives++;this.G.shake(.25);this.K.city.dust(p.x,floorAt(p.z)+.1,p.z,.6,7,1);}
  roar(){if(this.go('roar')){this.G.sound('kaiRoar');}}
  grab(){if(this.held)return this.toss();this.go('grab',{cut:true});}
  hold(b){this.held=b;b.held=true;b.done=false;this.G.sound('kaiGrab');this.G.shake(.3);}
  toss(){if(!this.held)return;this.go('throw',{cut:true});}
  letgo(){const b=this.held;if(!b)return;this.held=null;b.held=false;this.K.drop(b);}
  // something too heavy to shrug off
  knock(x,z,f,t=.55){const p=this.p,dx=p.x-x,dz=p.z-z,l=Math.hypot(dx,dz)||1;this.push.set(dx/l*f,0,dz/l*f);this.stag=t;this.act=null;this.letgo();this.beam=0;this.G.shake(.5);}
  // small hits are chip damage; only real blows shake the picture
  hurt(d,x,z,big){const p=this.p,G=this.G;if(!p.alive||p.inv>0||G.state!=='play'||G.cin)return;if(big||p.hp<=d*1.4)return p.hurt(d,x,z);p.hp-=d*p.mod.armor*G.diff.taken;p.hurtT=0;this.ow=(this.ow||0)+d;if(this.ow>7){this.ow=0;G.ui.hurt(6,x,z);G.hurtA=Math.min(1,G.hurtA+.15);}}
  feed(k){this.rage=Math.min(1,this.rage+k);}
  aimAt(I){ // blows find the nearest thing worth hitting in front
    const p=this.p,f=this.fwd(u);let b=null,bs=1e9;for(const t of this.K.foes(p.x,p.z,2.6)){const dx=t.x-p.x,dz=t.z-p.z,d=Math.hypot(dx,dz)||.01,c=(dx*f.x+dz*f.z)/d;if(c<.35)continue;const dy=t.y-p.y,s=d*(1.6-c)+(dy>2.5?2:0)-(t.big||0);if(s<bs){bs=s;b=t;}}return b;}
  update(dt,rdt,I){const p=this.p,G=this.G,K=this.K,C=K.city;p.hurtT+=dt;p.inv=Math.max(0,p.inv-dt);this.cool-=dt;this.comboT-=dt;this.stag-=dt;I.nade=I.shock=false;
    const on=p.alive&&!G.cin,s=Math.sin(p.yaw),c=Math.cos(p.yaw);let mx=on?I.mx:0,mz=on?I.mz:0;
    if(on){if(I.fire&&(!this.was||this.held===null&&!this.busy()))this.strike();this.was=I.fire;}
    const A=this.act,lg=A?.k==='lunge',wantBeam=on&&I.aim&&!this.held&&!lg&&this.stag<=0&&(this.beam>0||this.rage>.2);
    // ---- walking: heavy, but it always answers ----
    const wx=s*mz-c*mx,wz=c*mz+s*mx,deep=p.z<QUAY-1,root=A&&/hammer|stomp|roar|grab/.test(A.k)&&A.t<A.T*.75,max=(deep?1.6:2)*p.mod.speed*(wantBeam?.45:root?.18:this.held?.8:1)*(mz<-.1?.8:1);
    if(lg){const k=Math.sin(Math.min(1,A.t/A.T)*Math.PI)*6.4+.6;p.vx=A.dx*k;p.vz=A.dz*k;}
    else if(this.stag>0||!p.alive){p.vx=this.push.x;p.vz=this.push.z;this.push.multiplyScalar(Math.exp(-4*dt));}
    else{p.vx=damp(p.vx,wx*max,5,dt);p.vz=damp(p.vz,wz*max,5,dt);}
    if(!G.cin||G.cinWalk){p.x=clamp(p.x+p.vx*dt,-29,29);p.z=clamp(p.z+p.vz*dt,-30,30.5);}
    // buildings in the way: the small ones go under the feet, the tall ones have to be leaned on
    const V=Math.hypot(p.vx,p.vz);if(p.alive&&V>.25){const X=p.vx/V,Z=p.vz/V;C.near(p.x+X*.12,p.z+Z*.12,lg?.5:.24,(t,d)=>{if(t===C.hq&&t.hp>200){this.wall(t);if(lg)C.hurt(t,dt*500,1.2,X,Z);return;}if(t.h<.62||lg&&t.hp<400){C.hurt(t,9999,CITY+Math.min(t.h*.55,1),X,Z,{score:1,flat:t.h<.5});this.feed(.008);if(lg){G.shake(.12);p.inv=Math.max(p.inv,.1);}return;}
        this.wall(t);C.hurt(t,dt*(V>.6?190:60),clamp(t.h*.5,.3,1.1),X,Z,{score:1});if(Math.random()<dt*18)C.dust(p.x+X*.4,rnd(.2,1),p.z+Z*.4,.2,1);});K.tread(p.x,p.z,.34);}
    const g=floorAt(p.z)-(this.sink||0);p.gy=g;p.y=this.sink?g:damp(p.y,g,9,dt);
    // ---- facing ----
    const want=lg?Math.atan2(A.dx,A.dz):(V>.3&&!I.fire&&!wantBeam&&!A&&mz>.1&&on)?lerp(0,1,1)*Math.atan2(s*mz-c*mx*.6,c*mz+s*mx*.6):p.yaw;if(!G.cin&&p.alive)this.body+=clamp(angDiff(want,this.body),-dt*(A?9:4.2),dt*(A?9:4.2));
    if(A){A.t+=dt;if(!A.done&&A.hit!==undefined&&A.t>=A.hit){A.done=true;this.land(A);}if(A.t>=A.T)this.act=null;}
    this.beaming(dt,wantBeam);
    if(this.held&&p.alive){const b=this.held;this.hands(w);K.carry(b,w,this.body,this.act?.k==='throw'?this.act.t/this.act.T:0);if(b.done){b.held=false;this.held=null;}}else if(this.held)this.letgo();
    // damage trails off it, the core recovers it
    if(p.alive&&p.hp<p.max*.5)p.hp+=dt*(p.hurtT>3?4:1.4);if(p.hp<p.max*.5&&Math.random()<dt*9)G.fx.add(P.SMOKE,p.x+rnd(-.3,.3),p.y+rnd(.9,1.8),p.z+rnd(-.3,.3),.1,.4,0,2,.15,.6,.06,.055,.05,.6);
    const sh=this.p.r;if(sh.stepped){sh.stepped=false;this.step();}}
  wall(t){const p=this.p,r=.34,qx=clamp(p.x,t.x-t.w/2,t.x+t.w/2),qz=clamp(p.z,t.z-t.d/2,t.z+t.d/2),dx=p.x-qx,dz=p.z-qz,d=Math.hypot(dx,dz);if(d<1e-4){p.x-=p.vx*.04;p.z-=p.vz*.04;}else if(d<r){p.x=qx+dx/d*r;p.z=qz+dz/d*r;}}
  step(){const p=this.p,G=this.G,C=this.K.city,wet=p.z<QUAY-.6,sd=(this.ft^=1)?1:-1,X=p.x-Math.cos(this.body)*.22*sd,Z=p.z+Math.sin(this.body)*.22*sd;G.sound('kaiStep');G.shake(.11);if(wet){for(let i=0;i<8;i++){const a=rnd(6.28);G.fx.add(P.SMOKE,X+Math.cos(a)*.2,SEA,Z+Math.sin(a)*.2,Math.cos(a)*.7,rnd(.3,1),Math.sin(a)*.7,rnd(.6,1.2),.1,.45,.6,.62,.62,.5,1.6,1);}}
    else{C.dust(X,CITY+.04,Z,.32,4,1);G.fx.decal(X,CITY+.006,Z,0,1,0,.75,1);for(let i=0;i<3;i++)C.bit(X,CITY+.05,Z,rnd(-1.5,1.5),rnd(.4,1.1),rnd(-1.5,1.5),rnd(.02,.05));}C.quake(X,Z,1,7);this.K.stepped?.(X,Z);}
  // the blow lands
  land(A){const p=this.p,G=this.G,K=this.K,C=K.city,f=this.fwd(new THREE.Vector3()),pit=p.pitch,m=p.mod.dmg;
    if(A.k==='jab'||A.k==='hammer'){const T=this.aimAt(),hm=A.k==='hammer',R=hm?.95:.8;let x=p.x+f.x*R,z=p.z+f.z*R,y=clamp(p.y+1.45+Math.sin(pit)*1.3,CITY+.2,p.y+2.3);if(T){const d=Math.hypot(T.x-p.x,T.z-p.z);if(d<1.9+(T.r||0)){x=T.x-f.x*(T.r||0)*.6;z=T.z-f.z*(T.r||0)*.6;y=clamp(T.y,p.y+.3,p.y+2.5);}}else{let b=null,bd=1.15;C.near(p.x+f.x*.95,p.z+f.z*.95,.75,t=>{const qx=clamp(p.x,t.x-t.w/2,t.x+t.w/2),qz=clamp(p.z,t.z-t.d/2,t.z+t.d/2),X=qx-p.x,Z=qz-p.z,d=Math.hypot(X,Z)||.01,c=(X*f.x+Z*f.z)/d,s=d*(1.7-c);if((c>.45||d<.3)&&t.h>.3&&s<bd){bd=s;b=[qx,qz];}});if(b){x=b[0];z=b[1];}}
      if(hm)y=Math.min(y,p.y+.9);
      let n=K.strike(x,y,z,A.r+(T?.1:0),A.dmg*m,f,hm);const L=[];C.near(x,z,A.r*.55,t=>L.push(t),y-.9);for(const t of L){n+=.6;C.hurt(t,(hm?420:150)*m,clamp(y,CITY+.15,CITY+t.h*.8),f.x+rnd(-.35,.35),f.z+rnd(-.35,.35),{score:1});if(t===C.hq){G.fx.blast(x,y,z,.7);C.dust(x,y,z,.5,4);for(let i=0;i<8;i++)C.bit(x,y,z,-f.x*2+rnd(-1,1),rnd(0,2),-f.z*2+rnd(-1,1),rnd(.04,.13));}}
      if(hm){C.quake(x,z,1.9,130*m,{score:1});C.dust(x,CITY+.1,z,.8,8,1);G.fx.add(P.RING,x,CITY+.08,z,0,0,0,.5,.3,3,2.2,1.5,.8,.8);G.shake(.5);G.sound('slam');K.tread(x,z,.9);}
      if(n>0){G.sound('kaiSwat',null,1);G.freeze(hm?.1:.055,hm);G.shake(hm?.4:.22);G.fx.sparks(x,y,z,-f.x,.4,-f.z,hm?26:14,undefined,5);G.fx.light(x,y,z,0xffb060,20,.16,5);this.feed(.02*Math.min(n,4));}}
    else if(A.k==='stomp'){const x=p.x+f.x*.35,z=p.z+f.z*.35;G.sound('shock');G.sound('boomBig');G.shake(1);G.freeze(.1,1);for(let i=0;i<3;i++)G.fx.add(P.RING,x,CITY+.06+i*.05,z,0,0,0,.6+i*.2,.3,5.5+i,3,2,1.1,.8);C.dust(x,CITY+.1,z,1.3,16,1);G.fx.decal(x,CITY+.008,z,0,1,0,2.6,1);C.quake(x,z,4.2,240*m,{score:1});K.wave(x,z,4.6,170*m);}
    else if(A.k==='grab')K.reach(this,f);
    else if(A.k==='throw'){const b=this.held;this.held=null;if(b){b.held=false;this.hands(w);const T=p.aimPt,d=v.set(T.x-w.x,T.y-w.y,T.z-w.z);d.normalize();K.hurl(b,w,d);G.sound('kaiThrow');G.shake(.35);}}
    else if(A.k==='roar'){G.shake(.9);G.slowT=.5;for(let i=0;i<4;i++)G.fx.add(P.RING,p.x,p.y+1.9-i*.2,p.z,0,0,0,.8+i*.15,.3,7,2,1.8,1.4,.5);K.wave(p.x,p.z,6,20);C.quake(p.x,p.z,3,20);this.feed(.1);}}
  // ---------- the core beam ----------
  beaming(dt,on){const G=this.G,p=this.p,K=this.K,C=K.city,fx=G.fx;if(!on||this.rage<=0){if(this.beam>0){this.beam=0;this.cin0=0;}this.heat=damp(this.heat||0,this.rage>.2?.1+this.rage*.18:0,3,dt);return;}
    if(!this.beam)G.sound('coreOpen');this.beam+=dt;this.heat=damp(this.heat||0,1,6,dt);const o=this.p.r.o.torso;o.updateWorldMatrix(true,false);v.set(0,.2,.3).applyMatrix4(o.matrixWorld);const X=v.x,Y=v.y,Z=v.z;
    if(this.beam<.45){for(let i=0;i<3;i++){const a=rnd(6.28),b=rnd(-1,1),r=rnd(.5,.9);fx.add(P.GLOW,X+Math.cos(a)*r,Y+b*r,Z+Math.sin(a)*r,-Math.cos(a)*r*3,-b*r*3,-Math.sin(a)*r*3,.3,.05,.02,1,5,9);}fx.add(P.GLOW,X,Y,Z,0,0,0,.05,.2+this.beam*.7,.1,2,7,12);return;}
    this.rage=Math.max(0,this.rage-dt*.17);G.shakeV=Math.max(G.shakeV,.3);if(!(this.bs>0)){this.bs=.5;G.sound('beam');}this.bs-=dt;
    const d=u.set(p.aimPt.x-X,p.aimPt.y-Y,p.aimPt.z-Z).normalize();let T=40,hit=null;const g=C.ray(v,d,T);if(g.hit){T=g.t;hit=g.hit;}if(d.y<0){const k=(CITY-Y)/d.y;if(k<T){T=k;hit=null;}}const e=K.beamHit(v,d,T+.3,dt*330*p.mod.dmg);if(e!==null&&e<T){T=e;hit=null;}
    const x=X+d.x*T,y=Y+d.y*T,z=Z+d.z*T,n=Math.min(26,Math.ceil(T*2.2));for(let i=0;i<n;i++){const k=(i+.5)/n*T,l=T/n*1.9,j=.02;fx.streak(X+d.x*k+rnd(-j,j),Y+d.y*k+rnd(-j,j),Z+d.z*k+rnd(-j,j),d.x*l,d.y*l,d.z*l,.085+.02*Math.sin(G.time*60+i),1.6,7,13,.8);fx.streak(X+d.x*k,Y+d.y*k,Z+d.z*k,d.x*l,d.y*l,d.z*l,.026,14,16,18);}
    fx.add(P.GLOW,X,Y,Z,0,0,0,.04,.5,.4,2,7,12);if(Math.random()<dt*34){fx.add(P.GLOW,x,y,z,0,0,0,.14,.6,1,4,8,12);fx.add(P.FIRE,x,y,z,rnd(-.5,.5),rnd(.3,1.4),rnd(-.5,.5),rnd(.4,.9),.25,.6,3,3,3,1,0,1.5);fx.sparks(x,y,z,-d.x,.6,-d.z,5,[.5,.9,1],5);}fx.light(x,y,z,0x60c8ff,40,.1,7);
    if((this.bq=(this.bq||0)-dt)<0){this.bq=.07;const fw=this.fwd(w);K.strike(p.x+fw.x*.75,p.y+.9,p.z+fw.z*.75,.4,20,fw);if(hit)C.hurt(hit,95*p.mod.dmg,Math.max(CITY+.15,y),d.x+rnd(-.4,.4),d.z+rnd(-.4,.4),{score:1});C.near(x,z,.3,t=>{if(t!==hit)C.hurt(t,45,Math.max(.2,y),d.x,d.z,{score:1});},y-.1);if(y<CITY+.1){fx.decal(x,CITY+.007,z,0,1,0,.55,1);K.tread(x,z,.4);if(Math.random()<.4)C.burn(x,CITY+.05,z,.14,8);if(Math.random()<.35)K.boom(x,CITY+.05,z,.6,30,1);}}}
  hands(o){const r=this.p.r.o,a=r.faL.matrixWorld.elements,b=r.faR.matrixWorld.elements;this.p.r.o.faL.updateWorldMatrix(true,false);this.p.r.o.faR.updateWorldMatrix(true,false);o.set(0,-.5,0).applyMatrix4(r.faL.matrixWorld);s1.set(0,-.5,0).applyMatrix4(r.faR.matrixWorld);return o.add(s1).multiplyScalar(.5);}
  // ---------- the body ----------
  pose(dt){const p=this.p,r=p.r,S=this.st,A=this.act,k=A?A.t/A.T:0,H=r.hide;let tw=0,cr=0,lean=0,sd=A?.side?-1:1;
    const T=[[.13,-.44,.1],[.13,-.44,.1]],sw=Math.sin(r.ph)*.2*clamp((r.sp||0)/1.5,0,1);T[0][2]+=-sw;T[1][2]+=sw;T[0][1]+=Math.abs(sw)*.3;T[1][1]+=Math.abs(sw)*.3;let w8=8; // targets for each hand from its shoulder: outward, up, forward
    const e=(a,b)=>smooth(a,b,k);
    if(this.fightT>0){T[0]=[-.02,-.12,.34];T[1]=[-.02,-.12,.34];}this.fightT=(this.fightT||0)-dt;
    if(A){this.fightT=1.6;w8=26;const i=A.side?1:0,o=1-i;
      if(A.k==='jab'){const out=e(.16,.36)*(1-e(.55,1)),back=e(0,.14)*(1-e(.16,.3));T[i]=[.05-.1*out,-.05+.12*out+.02*back,.26-.3*back+.5*out];T[o]=[.0,-.14,.28-.2*out];tw=(i?1:-1)*(.55*out-.5*back);lean=.16*out;}
      else if(A.k==='hammer'){const up=e(0,.34)*(1-e(.38,.5)),dn=e(.38,.5)*(1-e(.68,1));for(const j of[0,1])T[j]=[-.14*up-.12*dn,.62*up-.34*dn,.1*up+.52*dn];lean=-.25*up+.62*dn;cr=.5*dn;}
      else if(A.k==='stomp'){const up=e(0,.36)*(1-e(.38,.47)),dn=e(.4,.48)*(1-e(.68,1));for(const j of[0,1])T[j]=[.3*up+.28*dn,.35*up-.3*dn,.1];cr=1.25*dn;lean=.3*dn-.1*up;p.hop=up*.36;}
      else if(A.k==='grab'){const o2=e(0,.42)*(1-e(.62,1));for(const j of[0,1])T[j]=[.1*(1-o2)-.06*o2,-.2-.05*o2,.2+.42*o2];lean=.3*o2;cr=.35*o2;}
      else if(A.k==='roar'){const o2=e(0,.16)*(1-e(.82,1));for(const j of[0,1])T[j]=[.34*o2+.1,-.3+.2*o2,-.08*o2];lean=-.34*o2+Math.sin(A.t*40)*.02;}
      else if(A.k==='lunge'){T[0]=[-.12,.02,.34];T[1]=[-.12,-.06,.38];lean=.5*Math.sin(k*3.14);cr=.3*Math.sin(k*3.14);}}
    if(this.held||A?.k==='throw'){const o2=A?.k==='throw'?e(.25,.45)*(1-e(.7,1)):0,b=A?.k==='throw'?e(0,.25)*(1-e(.25,.4)):0;for(const j of[0,1])T[j]=[-.02,.6-.5*o2,.06-.2*b+.55*o2];lean+=.4*o2-.2*b;w8=20;}
    if(this.beam>0){const o2=Math.min(1,this.beam*3);for(const j of[0,1])T[j]=[.28,-.3,-.12*o2];lean=-.1;w8=12;}
    if(this.stag>0){lean=-.35*Math.min(1,this.stag*3);for(const j of[0,1])T[j]=[.34,.1,.16];w8=14;}
    if(!(A?.k==='stomp'))p.hop=0;
    S.aim.copy(p.aim);const f=this.body;{const a=angDiff(Math.atan2(S.aim.x,S.aim.z),f);if(Math.abs(a)>1)S.aim.set(Math.sin(f+Math.sign(a)),S.aim.y,Math.cos(f+Math.sign(a)));}
    this.cr=damp(this.cr||0,cr,w8,dt);this.ln=damp(this.ln||0,lean,w8,dt);this.tw=damp(this.tw||0,tw,w8,dt);this.hop=damp(this.hop||0,p.hop||0,20,dt);this.fall=p.alive?0:Math.min(1,(this.fall||0)+dt*.9);const fl=this.fall*this.fall;
    Object.assign(S,{x:p.x,y:p.y+this.hop,z:p.z,yaw:f,vx:p.vx*1.15,vz:p.vz*1.15,tilt:fl,tx:-Math.sin(f),tz:-Math.cos(f),air:false,recoil:0,crouch:this.cr,twist:this.tw,relaxed:true,prone:false});pose(r,S,dt);for(const q in r.o)if(/^[gxb]\d/.test(q))H[q]=true;
    const o=r.o,R=r.k.d.rig,J=r.k.J;o.torso.rotation.x=clamp(o.torso.rotation.x,-.35,.35)+this.ln;if(o.head)o.head.rotation.x-=this.ln*.6;
    for(let i=0;i<2;i++){const n=i?'R':'L',s=i?-1:1,g=this.wl[i];g.lerp(t1.set(...T[i]),1-Math.exp(-w8*Math.max(dt,0)));s1.set(J['ua'+n][1],J['ua'+n][2],J['ua'+n][3]);t1.set(s1.x+s*g.x,s1.y+g.y,s1.z+g.z);pl.set(s*.8,-.6,-.7);zr.set(0,.2,1);ik(o['ua'+n],o['fa'+n],s1,t1,R.ua,.42,pl,zr);}
    r.root.updateMatrixWorld(true);for(const a of this.meshes){a.m.setMatrixAt(0,o[a.j].matrixWorld);a.m.instanceMatrix.needsUpdate=true;a.m.visible=!p.hidden;}
    const hk=(this.heat||0)*(1+.15*Math.sin(performance.now()*.02));this.fin.m.setColorAt(0,new THREE.Color(.1+hk**3*3,.1+hk**3*16,.1+hk**3*34));this.fin.m.instanceColor.needsUpdate=true;}
  // ---------- the camera: low and behind, so the towers still look tall and you look taller ----------
  camera(dt,rdt){const G=this.G,p=this.p,c=G.cam;G.shakeV=Math.max(0,G.shakeV-rdt*1.5);G.kick=damp(G.kick,0,12,rdt);const a=G.shakeV*G.shakeV,t=performance.now()*.001;
    if(G.cin){c.up.set(0,1,0);G.cin(c,rdt,G);c.rotateX(Math.sin(t*50)*a*.016);c.rotateZ(Math.sin(t*43)*a*.016);c.updateProjectionMatrix();this.fresh=true;PV.value.set(0,0,-.01);return;}
    const s=Math.sin(p.yaw),q=Math.cos(p.yaw),cp=Math.cos(p.pitch),sp=Math.sin(p.pitch),fx=s*cp,fy=sp,fz=q*cp,big=this.K.rival?.awake&&this.K.rival.alive?.8:0;this.big=damp(this.big||0,big+(this.held?.35:0),2,rdt);
    const d=3.45+this.big,sd=.84,hy=p.y+1.72+this.big*.15;v.set(p.x-q*sd-fx*d,Math.max(p.z<QUAY?.28:.3,hy-fy*d*.92+.12),p.z+s*sd-fz*d);if(this.fresh||!this.cp){this.cp=v.clone();this.fresh=false;}this.cp.lerp(v,1-Math.exp(-13*rdt));c.position.copy(this.cp);c.position.x+=Math.sin(t*41)*a*.07;c.position.y+=Math.sin(t*53)*a*.07;
    u.copy(c.position);u.x+=fx;u.y+=fy;u.z+=fz;c.up.set(0,1,0);c.lookAt(u);c.rotateZ(Math.sin(t*37)*a*.02);const lg=this.act?.k==='lunge';c.fov=damp(c.fov,56+(lg?9:0)+(this.beam>.45?-5:0)-G.slowA*4,7,rdt);c.updateProjectionMatrix();c.updateMatrixWorld();
    PV.value.set(p.x,p.y+1.1,p.z).applyMatrix4(c.matrixWorldInverse);if(c.userData.far)c.userData.far=0;
    // what the middle of the screen points at, past the giant itself
    const o=w.set(c.position.x+fx*(d+.3),c.position.y+fy*(d+.3),c.position.z+fz*(d+.3)),D=pl.set(fx,fy,fz);let T=26;const h=this.K.city.ray(o,D,T);T=h.t;if(fy<0){const k=(CITY-o.y)/fy;if(k>0&&k<T)T=k;}const e=this.K.aimRay(o,D,T);if(e)T=e.t;this.lock=e?.e||null;p.aimPt.set(o.x+fx*T,o.y+fy*T,o.z+fz*T);p.aim.set(p.aimPt.x-p.x,p.aimPt.y-p.y-1.5,p.aimPt.z-p.z).normalize();if(p.aim.x*fx+p.aim.z*fz<.2)p.aim.set(fx,fy,fz);G.aimOn=null;}
}
