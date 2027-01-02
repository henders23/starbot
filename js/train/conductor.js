// The Conductor: a giant bolted into the engine where the driver should be. Furnace in its chest, a rotary cannon for one arm
// and a buffer on a thirty-metre piston for the other. Shoot off either arm and it has to do without.
//   punch   the piston comes straight down a red lane: step aside
//   swing   the whole arm goes round at chest height: dive under it
//   fire    the furnace door opens: hide behind the armour, or shoot what is inside
import * as THREE from '../../vendor/three.module.min.js';
import {Geo} from '../geo.js';
import {addKind,KIND} from '../robots.js';
import {TYPE,HS,PART,Enemy} from '../actors.js';
import {clamp,damp,lerp,rnd,pick,angDiff} from '../util.js';
import {P} from '../fx.js';
const HP=Math.PI/2,MT=[.4,.5,0],DK=[.7,.5,0],CH=[.95,.25,0],GL=g=>[0,.5,g],RED=0x6e1f18,BLK=0x26292b,BR=0x9a7428,ST=0x7d8285;
const V=new THREE.Vector3(),U=new THREE.Vector3(),DN=new THREE.Vector3(0,-1,0),q0=new THREE.Quaternion(),q1=new THREE.Quaternion(),E=new THREE.Euler();

function model(){const p={},G=()=>new Geo(.6);
  p.base=G().cyl(0,-.1,0,2.5,2.9,1,BLK,DK,{s:24}).cyl(0,.5,0,2.1,2.3,.4,BR,MT,{s:24}).ring(0,.3,0,2.5,.1,0xff7a30,GL(3),{rx:HP,s:28});for(let i=0;i<10;i++){const a=i*.628;p.base.box(Math.sin(a)*2.6,0,Math.cos(a)*2.6,.5,.9,.5,RED,MT,{ry:a,b:.06});}
  const t=p.torso=G();t.cyl(0,.1,0,1.5,1.7,1.2,BLK,DK,{s:18}).cyl(0,1.7,0,1.9,1.55,2.4,RED,MT,{s:20}).box(0,3,0,4.6,1.1,2.4,RED,MT,{b:.3,t:[.8,.75]}).box(0,2.45,-1.5,3,2.4,1.2,BLK,DK,{b:.15});
  for(const y of[.7,1.7,2.6])t.ring(0,y,0,1.86-(y<1?.2:0),.1,BR,CH,{rx:HP,s:28});for(const s of[-1,1]){t.cyl(s*2.35,2.7,0,.8,.8,1.1,BLK,DK,{rz:HP,s:18}).ring(s*2.9,2.7,0,.66,.12,BR,CH,{ry:HP,s:20}).box(s*1.35,3.62,.35,1.2,.3,1.5,BR,MT,{b:.08}).cyl(s*.95,1.1,-1.2,.16,.16,3,ST,CH,{s:10}).box(s*1.45,1.6,1.2,.3,2,.5,BLK,DK,{b:.06,ry:s*.6});}
  for(let i=0;i<4;i++)t.box(0,3.15+i*.16,1.06-i*.1,2.4,.07,.1,0xff8a3a,GL(2));t.ring(0,1.5,1.45,1.05,.16,BR,CH,{s:24});
  p.core=G().ball(0,0,0,.86,0xff6a1a,GL(7),{s:16,t:12}).ring(0,0,.35,.9,.1,0xffc060,GL(5),{s:20});for(let i=0;i<5;i++)p.core.box(-.72+i*.36,0,.62,.08,1.5,.1,0x1a1210,DK);
  p.door=G().cyl(1,0,.06,1,1,.22,BLK,DK,{rx:HP,s:20}).ring(1,0,.2,.78,.09,BR,CH,{s:20}).box(1,0,.2,1.5,.16,.1,ST,MT).box(1,0,.2,.16,1.5,.1,ST,MT).box(1,.42,.19,.9,.1,.04,0xff7a30,GL(4)).box(1,-.42,.19,.9,.1,.04,0xff7a30,GL(4)).cyl(0,0,0,.12,.12,1.6,ST,CH,{s:8});
  // a cap and one lamp for a face
  p.head=G().box(0,.45,.1,1.3,1,1.3,ST,MT,{b:.16,t:[.85,.9]}).box(0,.38,.78,1,.5,.12,0x140f0c,DK,{b:.04}).cyl(0,.4,.84,.26,.26,.14,0xffe2a0,GL(10),{rx:HP,s:16}).ring(0,.4,.88,.32,.06,BR,CH,{s:18}).box(0,-.1,.55,.9,.34,.5,BLK,DK,{b:.05}).cyl(0,1.12,0,.92,.8,.42,0x1b2026,DK,{s:20}).cyl(0,1.4,0,.98,.94,.2,0x1b2026,DK,{s:20}).box(0,.95,.85,1.3,.1,.7,0x0d0f11,[.3,.2,0],{b:.04,rx:.2}).ring(0,1,0,.88,.07,BR,CH,{rx:HP,s:22}).box(0,1.2,.84,.34,.3,.08,BR,CH,{b:.03}).cyl(0,-.3,0,.42,.5,.5,BLK,DK,{s:12});
  for(let i=0;i<5;i++)p.head.box(-.34+i*.17,-.12,.82,.1,.22,.04,0xff7a30,GL(3));
  const ua=(s)=>{const g=G();g.ball(0,0,0,.72,BLK,DK,{s:16}).cyl(0,-1.2,0,.44,.5,2.2,RED,MT,{s:14}).cyl(s*.48,-1.2,.1,.12,.12,2,ST,CH,{s:8}).box(0,-1.1,-.36,.7,1.4,.3,BLK,DK,{b:.06}).cyl(0,-2.5,0,.5,.5,1.1,BLK,DK,{rz:HP,s:14});return g;};p.uaL=ua(1);p.uaR=ua(-1);
  p.faL=G().cyl(0,-1.35,0,.62,.52,2.5,RED,MT,{s:16}).ring(0,-2.5,0,.6,.13,BR,CH,{rx:HP,s:18}).ring(0,-.5,0,.58,.08,BR,CH,{rx:HP,s:18});for(const s of[-1,1])p.faL.cyl(s*.55,-1.3,-.2,.13,.13,2.2,ST,CH,{s:8});
  p.rod=G().cyl(0,-.5,0,.3,.3,1,ST,CH,{s:12});
  p.fist=G().cyl(0,-.35,0,.5,.8,.5,BLK,DK,{s:18}).cyl(0,-.95,0,1.15,1.15,.8,RED,MT,{s:22}).cyl(0,-1.42,0,1.2,1.05,.2,ST,CH,{s:22}).ring(0,-.95,0,1.17,.1,BR,CH,{rx:HP,s:24}).box(0,-1.54,0,1.3,.04,.22,0xffb050,GL(3)).box(0,-1.54,0,.22,.04,1.3,0xffb050,GL(3));
  p.faR=G().cyl(0,-1,0,.6,.55,1.9,BLK,DK,{s:16}).box(0,-1,.5,.9,1.5,.5,RED,MT,{b:.1}).cyl(.75,-1,0,.5,.5,.7,BR,MT,{rz:HP,s:16}).ring(0,-1.9,0,.62,.12,BR,CH,{rx:HP,s:18});
  p.gat=G().cyl(0,-.2,0,.5,.5,.4,ST,CH,{s:16}).cyl(0,-1.9,0,.46,.46,.14,BLK,DK,{s:16}).cyl(0,-1.1,0,.4,.4,.12,BLK,DK,{s:16});for(let i=0;i<6;i++){const a=i*1.047;p.gat.cyl(Math.sin(a)*.3,-1.3,Math.cos(a)*.3,.1,.1,2.2,ST,CH,{s:8});}
  const s=G().cyl(0,.9,0,.42,.55,2.2,BLK,DK,{s:14}).cyl(0,2.1,0,.62,.44,.5,RED,MT,{s:14}).ring(0,2.35,0,.55,.1,0xff7a30,GL(4),{rx:HP,s:16});p.stL=p.stR=s;
  return{kind:'giant',turn:.35,p,pose,J:{base:[null,0,.5,0],torso:['base',0,1,0],core:['torso',0,1.5,1],door:['torso',-1,1.5,1.5],head:['torso',0,3.75,.35],stL:['torso',1.3,3,-1.6],stR:['torso',-1.3,3,-1.6],uaL:['torso',2.5,2.7,0],faL:['uaL',0,-2.5,0],rod:['faL',0,-2.3,0],fist:['faL',0,-2.5,0],uaR:['torso',-2.5,2.7,0],faR:['uaR',0,-2.5,0],gat:['faR',0,-1.9,0]}};}
// point a limb (which hangs along -y) the way `dir` goes in the world
const aimAt=(o,dir,out)=>{o.parent.getWorldQuaternion(q0).invert();return out.setFromUnitVectors(DN,U.copy(dir).applyQuaternion(q0).normalize());};
const IL=new THREE.Quaternion().setFromEuler(new THREE.Euler(-.35,0,.45)),IF=new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.2,0,-.35)),IR=new THREE.Quaternion().setFromEuler(new THREE.Euler(-.3,0,-.5)),ID=new THREE.Quaternion();
function pose(r,st,dt){const o=r.o,d=st.dn||{},t=r.ph=(r.ph||0)+dt;r.flash=Math.max(0,r.flash-dt*9);r.root.position.set(st.x,st.y,st.z);r.root.rotation.set(0,st.yaw,0);
  o.torso.position.y=1-(d.low||0)*1.9+Math.sin(t*1.7)*.05;o.torso.rotation.set((d.lean||0)+Math.sin(t*1.7)*.015,d.yaw||0,d.roll||0);o.head.rotation.set((d.hx||0),clamp(d.hy||0,-1.2,1.2),(d.tilt||0));o.door.rotation.y=-(d.door||0)*2;
  r.root.updateMatrixWorld(true);const k=d.k||0;
  o.uaL.quaternion.copy(IL);if(k>0&&d.al)o.uaL.quaternion.slerp(aimAt(o.uaL,d.al,q1),k);o.faL.quaternion.copy(IF).slerp(ID,k);const x=d.ext||0;o.rod.scale.y=x+.4;o.fist.position.y=-2.5-x;
  o.uaR.quaternion.copy(IR);o.uaR.updateMatrixWorld(true);o.faR.quaternion.copy(aimAt(o.faR,d.ar||st.aim,q1));o.gat.rotation.y=r.sp=(r.sp||0)+dt*(d.spin||0)*40;
  r.hot={core:.25+(d.heat||0)*1.4,door:.6+(d.heat||0)*.8,gat:1+(d.spin||0)*.3};r.root.updateMatrixWorld(true);}

export class Conductor extends Enemy{
  constructor(G,n,x,z,o){super(G,n,x,z,o);this.pinned=true;this.act='idle';this.at=0;this.acd=1.5;this.dn={al:new THREE.Vector3(-1,0,0),ar:new THREE.Vector3(-1,0,0)};this.st={aim:this.aim,dn:this.dn};this.calls=0;this.half=true;this.aim.set(-1,-.2,0);}
  get cy(){return this.y+4;}
  go(a){this.act=a;this.at=0;this.did=0;}
  // closed, the furnace shrugs everything off
  hurt(d,ix,iy,iz,head,part,m=1){if(part==='core')m=this.dn.door>.45||this.parts.door.hp<=0?1.5:.05;if(this.act==='idle'&&this.at<1)this.at=1;super.hurt(d,0,0,0,head,part,m);}
  blastHurt(d,x,y,z,ix,iy,iz){super.blastHurt(Math.min(d,260),x,y,z,0,0,0);}
  lose(pt,...a){super.lose(pt,...a);const G=this.G;G.pickup('hp',this.x-rnd(10,16),rnd(-4,4));G.pickup('ammo',this.x-rnd(10,16),rnd(-4,4));this.marks?.clear();if(pt.k==='door')G.dly.push({t:1.2,f:()=>this.alive&&G.say('The furnace is wide open')});this.go('reel');}
  at3(j,y,o){return o.set(0,y,0).applyMatrix4(this.r.o[j].matrixWorld);}
  face(x,z,k,dt){const w=Math.atan2(x-this.x,z-this.z);this.dn.yaw=damp(this.dn.yaw||0,clamp(angDiff(w,this.yaw),-1,1),k,dt);}
  update(dt){const G=this.G,W=G.world,p=G.player,dn=this.dn,fx=G.fx,T=this.train;this.rec=0;if(this.com)return this.die(dt);this.vx=this.vz=0;this.stun=0;
    if(this.ice>0){this.ice-=dt*2;this.r.tint=[.5,1.3,2.1];return;}this.r.tint=null;if(this.zap>0)this.zap-=dt;this.groove=this.hack=0;
    const dx=p.x-this.x,dz=p.z-this.z,d=Math.hypot(dx,dz)||1,a=this.at+=dt,mad=1-this.hp/this.max,quick=1+mad*.45;const idle=()=>{dn.k=damp(dn.k||0,0,5,dt);dn.ext=damp(dn.ext||0,0,7,dt);dn.low=damp(dn.low||0,0,4,dt);dn.lean=damp(dn.lean||0,.06,4,dt);dn.door=damp(dn.door||0,0,6,dt);dn.heat=damp(dn.heat||0,.1+mad*.5,3,dt);dn.spin=damp(dn.spin||0,0,2,dt);};
    V.set(dx,p.y+(p.tilt>.5?.4:1.1)-3.6,dz).normalize();dn.hy=damp(dn.hy||0,clamp(angDiff(Math.atan2(dx,dz),this.yaw+(dn.yaw||0)),-1,1),6,dt);dn.hx=.25;
    // smoke from the stacks, more of it the angrier it gets
    if(Math.random()<dt*(14+mad*26)){const s=this.at3(pick(['stL','stR']),2.4,U);if(!this.r.hide.stL)fx.add(P.SMOKE,s.x,s.y,s.z,-rnd(14,24),rnd(2,5),rnd(-1,1),rnd(.7,1.4),.5,rnd(1.6,3),.1,.09,.085,.6,0,.3);if(mad>.45)fx.fire(s.x,s.y,s.z,1.1,1,4);}
    switch(this.act){
      case'idle':idle();this.face(p.x,p.z,3,dt);if(a>1&&p.alive)this.go('wait');break;
      case'wait':{idle();this.face(p.x,p.z,3,dt);this.acd-=dt*quick;if(this.acd<0&&p.alive){this.ca=(this.ca||0)+1;const o=[],arm=this.has('hammer'),gun=this.has('gun');if(gun)o.push('gun','gun');if(arm)o.push('punch','punch','swing','swing');o.push('fire','fire');if(!gun)o.push('coal');if(!arm)o.push('coal','fire');const want=mad>.7?3:mad>.45?2:mad>.18?1:0;let k=pick(o.filter(q=>q!==this.old));if(this.calls<want&&this.ca>2){this.calls++;this.ca=0;k='whistle';}this.old=k;this.go(k);}break;}
      case'reel':idle();dn.roll=Math.sin(a*22)*.05*(1-a/1.6);dn.lean=-.25*(1-a/1.6);if(a>1.6){dn.roll=0;this.acd=.5;this.go('wait');}break;
      case'gun':{if(!this.has('gun')){this.go('wait');break;}idle();dn.spin=damp(dn.spin,1,4,dt);this.face(p.x,p.z,2.4,dt);this.at3('gat',-2.4,U);if(a<.8){this.gz=p.z+(this.gs??=pick([-1,1]))*4.5;if(!this.did){this.did=1;G.sound('rev',this,1.3);}}else this.gz+=clamp(p.z-this.gs*3.5*Math.min(0,a-3)-this.gz,-dt*6.5,dt*6.5);
        V.set(p.x-U.x,p.y+(p.tilt>.5?.3:1)-U.y,this.gz-U.z).normalize();dn.ar.lerp(V,1-Math.exp(-9*dt)).normalize();const g=dn.ar;if(a<.8)fx.streak(U.x+g.x*7,U.y+g.y*7,U.z+g.z*7,g.x*15,g.y*15,g.z*15,.02,4,.6,.15,.7);
        else if((this.sh=(this.sh||0)-dt)<0){this.sh=.1;const s=.026*G.diff.spread,n=V.set(g.x+rnd(-s,s),g.y+rnd(-s,s),g.z+rnd(-s,s)).normalize();G.shot({x:U.x,y:U.y,z:U.z,dx:n.x,dy:n.y,dz:n.z,v:34,dmg:5,mine:false,col:[1,.45,.15],len:1.3,push:1,own:this});fx.muzzle(U.x,U.y,U.z,g.x,g.y,g.z,1.1);fx.light(U.x,U.y,U.z,0xff8a40,16,.06,10);G.sound('eshot',this,1.2);}
        if(a>3.6/quick+.8){this.gs=undefined;this.acd=.7;this.go('wait');}break;}
      case'punch':{idle();const t=.95/quick;dn.door=damp(dn.door,0,6,dt);if(!this.did){this.did=1;this.pz=clamp(p.z,-4.6,4.6);this.marks.lane(this.x-31,this.x-3,this.pz-1.35,this.pz+1.35,t);G.sound('slamUp',this,1.5);}
        V.set(-24,1.3-4,this.pz-this.z-2.2).normalize();dn.al.copy(V);dn.k=damp(dn.k,1,a<t?9:20,dt);dn.lean=a<t?-.14:.16;const L=a<t?-.6*(a/t):a<t+.16?27*(a-t)/.16:a<t+.5?27:Math.max(0,27-(a-t-.5)*34);dn.ext=L;
        if(a>=t&&a<t+.16){const X=this.x-4.6-L;if(this.did<2){this.did=2;G.sound('slam',this,1.5);G.shake(.5);}if(!this.hitP&&p.alive&&Math.abs(p.z-this.pz)<1.55&&p.x>X-1&&p.x<this.x){this.hitP=true;p.hurt(26,this.x,this.pz);p.vx-=15;p.vz+=Math.sign(p.z-this.pz||1)*5;G.shake(.9);}
          for(const q of[...W.props])if(q.alive&&!q.armor&&Math.abs(q.z-this.pz)<1.3&&q.x>X&&q.x<this.x)W.hurt(q,400,-22,5,rnd(-6,6));for(const e of G.enemies)if(e!==this&&e.alive&&Math.abs(e.z-this.pz)<1.6&&e.x>X&&e.x<this.x)e.hurt(500,-70,12,0);for(let i=0;i<3;i++)fx.sparks(X,rnd(.1,.9),this.pz+rnd(-1,1),-1,.6,0,8,[1,.7,.3],12);}
        else if(a>t+.16&&this.did<3){this.did=3;const X=this.x-31;G.sound('boom',{x:Math.max(X,p.x-6),z:this.pz},.9);fx.add(P.RING,X,.15,this.pz,0,0,0,.5,.5,5,5,2,.7,1);fx.smoke(X,.3,this.pz,6,1.5,.3);}
        if(a>t+1.2){this.hitP=false;this.again=(this.again||0)+1;if(mad>.35&&this.again%(mad>.7?3:2)&&this.has('hammer'))this.go('punch');else{this.again=0;this.acd=.8;this.go('wait');}}break;}
      case'swing':{const t=1.35/Math.min(quick,1.25),S=this.ss??=pick([-1,1]),A=1.15;if(!this.did){this.did=1;G.sound('slamUp',this,1.6);G.sound('alarm',null,.5);G.say('Dive under the arm');this.marks.lane(this.x-31,this.x-3,-6,6,t+.25,S);}
        dn.low=damp(dn.low,1,6,dt);dn.lean=damp(dn.lean,.12,6,dt);dn.k=damp(dn.k,1,7,dt);const w=a<t?-A-.15*a/t:lerp(-A-.15,A+.3,clamp((a-t)/.62,0,1)),ang=S*w;dn.al.set(-Math.cos(ang),-.02,Math.sin(ang)).normalize();dn.ext=a<t?24*clamp(a/t*1.3,0,1):a<t+.7?24:24*Math.max(0,1-(a-t-.7)*2.2);this.dn.yaw=damp(dn.yaw,-ang*.6,5,dt);
        if(a>t&&a<t+.66){const sh=this.r.o.uaL.matrixWorld.elements,px=p.x-sh[12],pz=p.z-sh[14],pa=Math.atan2(pz,-px)*S;if(this.pw!==undefined&&!this.hitP&&p.alive&&pa>this.pw-.05&&pa<=w+.05&&Math.hypot(px,pz)<30){this.hitP=true;if(!p.dive&&p.tilt<.5){p.hurt(38,this.x,this.z);p.vx-=9;p.vz+=S*17;G.shake(1);G.sound('punchHit');G.sound('slam',this);}else{G.sound('gantryBy');p.focus=Math.min(1,p.focus+.25);}}
          for(const e of G.enemies)if(e!==this&&e.alive&&!e.t.fly&&!e.drop){const ea=Math.atan2(e.z-sh[14],sh[12]-e.x)*S;if(ea>(this.pw??w)&&ea<=w&&e.h>1.2)G.kill(e,-20,14,S*70,'gun');}this.pw=w;
          for(let i=4;i<28;i+=3)if(Math.random()<.35)fx.add(P.SPARK,sh[12]+dn.al.x*i,1.7,sh[14]+dn.al.z*i,0,rnd(-1,2),-S*rnd(4,10),.35,.02,.004,12,7,2.5);if(this.did<2){this.did=2;G.sound('gantryBy',this,1.5);G.shake(.35);}}
        if(a>t+1.25){this.ss=this.pw=undefined;this.hitP=false;this.acd=.9;this.go('wait');}break;}
      case'fire':{const t=1.1;dn.k=damp(dn.k,0,5,dt);dn.ext=damp(dn.ext,0,7,dt);dn.low=damp(dn.low,.55,5,dt);dn.lean=damp(dn.lean,.1,4,dt);dn.door=damp(dn.door,a<4.4?1:0,7,dt);dn.heat=damp(dn.heat,1,3,dt);if(!this.did){this.did=1;G.sound('coreOpen',this,1.3);G.sound('furnaceUp',this);}this.face(p.x,p.z,a<t?3:1.1,dt);
        const c=this.at3('core',0,U),w=this.yaw+dn.yaw,s=Math.sin(w),q=Math.cos(w),ty=-.1;if(a<t){for(let i=0;i<2;i++){const e=rnd(6.28),R=rnd(2,5);fx.add(P.GLOW,c.x+s*R+q*Math.cos(e)*2,c.y+Math.sin(e)*2,c.z+q*R-s*Math.cos(e)*2,-s*R*2.4,0,-q*R*2.4,.4,.12,.03,7,3,.8);}}
        else if(a<4.2){if((this.ft=(this.ft||0)-dt)<0){this.ft=.3;G.sound('rocket',this,.9);fx.light(c.x+s*6,1.6,c.z+q*6,0xff7a20,90,.34,20);}
          for(let i=0;i<(G.g.qn==='low'?1.5:3);i++){const v=rnd(19,26),b=rnd(-.1,.1);fx.add(P.FIRE,c.x+s*1.4,c.y-.2+rnd(-.4,.4),c.z+q*1.4,(s*Math.cos(b)+q*Math.sin(b))*v,ty*v+rnd(-1.4,.6),(q*Math.cos(b)-s*Math.sin(b))*v,rnd(.7,1.05),.7,rnd(2,3),3.1,3.1,3.1,1,0,.5);}
          const rel=Math.atan2(p.x-c.x,p.z-c.z),l=Math.hypot(p.x-c.x,p.z-c.z);if(p.alive&&l<21&&Math.abs(angDiff(rel,w))<.13+1/l&&(this.bt=(this.bt||0)-dt)<0){this.bt=.24;const h=W.ray(c.x+s*2,1.05,c.z+q*2,(p.x-c.x)/l,0,(p.z-c.z)/l,l-2.4,k=>k.prop&&k.prop.hp<60);if(!h.c)p.hurt(8,c.x,c.z);else if(h.c.prop)W.hurt(h.c.prop,40,s*4,1,q*4);}
          for(const e of G.enemies)if(e!==this&&e.alive&&!e.t.fly&&Math.hypot(e.x-c.x,e.z-c.z)<20&&Math.abs(angDiff(Math.atan2(e.x-c.x,e.z-c.z),w))<.14)e.hurt(160*dt,0,0,0);}
        if(a>5){this.acd=.7;this.go('wait');}break;}
      case'coal':idle();dn.door=damp(dn.door,1,8,dt);if(a>.6&&this.did<6&&a>.6+this.did*.16){this.did++;const c=this.at3('core',0,U),T=rnd(1,1.4),x=p.x+rnd(-4,4),z=clamp(p.z+rnd(-4,4),-5,5);G.nade(c.x-1.5,c.y,c.z,(x-c.x)/T,(-c.y)/T+7.5*T,(z-c.z)/T,true);fx.blast(c.x-1,c.y,c.z,1);G.sound('pop',this);}if(a>2.4){this.acd=.9;this.go('wait');}break;
      case'whistle':idle();dn.hx=-.5;dn.lean=-.12;if(!this.did){this.did=1;G.sound('bossCall',this,1.5);G.say('All aboard');for(let i=0;i<26;i++)for(const s of['stL','stR']){const c=this.at3(s,2.4,U);fx.add(P.SMOKE,c.x,c.y,c.z,rnd(-3,1),rnd(8,20),rnd(-2,2),rnd(.8,1.6),.5,2.6,.75,.75,.78,.5,0,1.5);}this.board?.(this.calls);}if(a>1.5){this.acd=.6;this.go('wait');}break;}}
  // everything that holds it together goes, from the inside out
  die(dt){const G=this.G,c=this.com,dn=this.dn,fx=G.fx;if(c.t===0||!c.go){c.go=1;this.marks?.clear();}c.t+=dt;const k=clamp(c.t/2.6,0,1);dn.door=1;dn.heat=1.5+Math.random();dn.k=damp(dn.k||0,0,3,dt);dn.ext=damp(dn.ext||0,0,3,dt);dn.low=k*.9;dn.lean=k*.7;dn.roll=Math.sin(c.t*17)*.06;dn.hy=Math.sin(c.t*12)*.9;dn.spin=1-k;dn.ar.set(-1,Math.sin(c.t*9)*.6,Math.cos(c.t*7)*.8).normalize();
    if((c.n=(c.n||0)-dt)<0){c.n=rnd(.1,.22);const j=pick(['torso','core','stL','stR','uaL','uaR','head','base']),q=this.at3(j,rnd(-.5,1.5),U);fx.blast(q.x,q.y,q.z,rnd(1.4,3.2));G.sound('boom',this,.7);G.shake(.3);if(Math.random()<.45){const L=['stL','stR','gat','fist','rod','door','faR'].filter(j=>!this.r.hide[j]);if(L.length){const j=pick(L);G.pieces(this,[j],rnd(-9,-2),rnd(5,12),rnd(-7,7));this.r.hide[j]=true;}}}
    if(c.t>2.6){const{x,z}=this;G.shatter(this);G.explode(x,3,z,11,300,undefined,null,true);fx.burst(x,4,z,9);fx.burst(x-3,2,z+3,6);G.confetti(x,4,z,80);G.hitStop=.3;G.shake(1);G.sound('boomBig',null,1.4);this.onDead?.();}}
}

const HIT=[['torso',0,1.6,0,1.75,0,.22],['torso',0,2.9,0,1.5,0,.22],['torso',1.4,2.9,0,1,0,.22],['torso',-1.4,2.9,0,1,0,.22],['base',0,0,0,2.3,0,.1],['core',0,0,.45,.95,'core',1.5],['door',1,0,.5,1,'door',.3],['head',0,.5,.2,.85,0,1,1],['uaL',0,-1.2,0,.6,'hammer',.3],['faL',0,-1.3,0,.7,'hammer',.3],['fist',0,-.9,0,1.2,'hammer',.3],['uaR',0,-1.2,0,.6,'gun',.3],['faR',0,-1.1,0,.75,'gun',.3],['gat',0,-1.1,0,.6,'gun',.3]];
export function loadConductor(G){if(KIND.conductor)return;addKind('conductor',model,2,1);
  TYPE.conductor={hp:9200,sp:0,rad:2.4,h:8.4,far:30,near:0,dmg:0,cool:[1,2],pts:20000,col:[1,.5,.2],boss:'The Conductor',smash:1};HS.conductor=HIT;
  PART.conductor={hammer:{hp:1350,j:['faL','rod','fist'],nm:'Piston arm'},gun:{hp:1150,j:['faR','gat'],nm:'Rotary cannon'},door:{hp:1150,j:['door'],nm:'Furnace door'}};
  G.cls.conductor=Conductor;G.bots.kind('conductor');for(const n of['conductor','marauder'])G.ui.bossScan(n,G.ui.bossParts(Object.fromEntries(Object.entries(PART[n]).map(([k,q])=>[k,{...q,k,max:1}]))));}
