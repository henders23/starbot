// The Patchwork: a captain that will not stay dead, and everything it builds itself into.
//   Patch   walks. Fights with whatever arms it was given; loses them one at a time; steals more wreckage, or a live robot, to replace them
//   Hulk    the last body: the top half of a giant, torn out of its own ship, standing in a hole in the floor
//   Heart   what is left at the end
// All three are made of js/patch/body.js. The script in js/patch/mission.js decides what they are built from.
import * as THREE from '../../vendor/three.module.min.js';
import {clamp,damp,rnd,pick,angDiff} from '../util.js';
import {P} from '../fx.js';
import {TYPE} from '../actors.js';
import {scanBot} from '../holo.js';
import {Body,pose,tip,WEAPON,NAME} from './body.js';
const v=new THREE.Vector3(),u=new THREE.Vector3(),w3=new THREE.Vector3(),A={x:0,z:0,d:0},m4=new THREE.Matrix4(),qa=new THREE.Quaternion();
TYPE.patch={hp:1700,sp:3.3,rad:1.35,h:4.9,far:0,near:0,dmg:20,cool:[.7,1.3],pts:12000,smash:1,boss:'The Patchwork',col:[1,.5,.2]};
const near=(G,x,y,z,r)=>{const p=G.player;return p.alive&&Math.hypot(p.x-x,p.z-z)<r&&Math.abs(p.y+(p.tilt>.5?.35:1)-y)<r+.7;};
const shove=(p,x,z,k,up=0)=>{const dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz)||1;p.vx+=dx/d*k;p.vz+=dz/d*k;if(up)p.vy=Math.max(p.vy,up);};

export function makeBosses(G){
class Built extends G.Enemy{
  constructor(G,n,x,z,o){super(G,'patch',x,z,o);this.o=o;this.t={...TYPE.patch,...o.type};this.rad=this.t.rad;this.h=this.h0=this.t.h;this.sz=o.size||1;this.r.root.scale.setScalar(this.sz);this.b=new Body(G,this.r);this.dn={};this.act=o.act||'walk';this.at=0;this.acd=1.4;this.half=true;this.flash=0;this.parts={};this.hs=[];this.eaten=[];this.noScrap=true;this.state='fight';this.seen=null;this.hp=this.max=this.t.hp*(o.hp||1)*G.diff.hp;
    this.relayShield=0;this.aim.set(Math.sin(this.yaw),0,Math.cos(this.yaw));}
  get f(){return[Math.sin(this.yaw),Math.cos(this.yaw)];}
  get cy(){return this.y+(this.off||0)+this.h*.56;}
  go(a){this.act=a;this.at=0;this.did=0;this.hitP=0;}
  alert(){}
  addHit(j,x,y,z,r,part,m,head){this.hs.push({j,o:[j,x,y,z],p:new THREE.Vector3(),r:r*this.sz,R:r*this.sz,part:part||0,m,head});}
  armPart(a,hp){const k='arm'+a.i,pt=this.parts[k]={k,j:['ua'+a.i,'fa'+a.i],nm:NAME[a.w],hp:hp*this.G.diff.hp,max:hp*this.G.diff.hp,a};this.hs=this.hs.filter(h=>h.j!=='ua'+a.i&&h.j!=='fa'+a.i);this.addHit('ua'+a.i,0,-.5,0,.34,pt,.2);this.addHit('fa'+a.i,0,-.3,0,.34,pt,.2);this.addHit('fa'+a.i,0,-.95,0,.36,pt,.2);this.addHit('fa'+a.i,0,-1.5,0,.3,pt,.2);a.pt=pt;return pt;}
  // the picture on the boss bar: only the arms it has
  scan(legs=true){const G=this.G,L=G.ui.bossParts(this.parts).map(p=>p.j),arms=new Set(this.b.arms.filter(Boolean).flatMap(a=>['ua'+a.i,'fa'+a.i]));G.ui.bosses['patch+']=scanBot(G,'patch',q=>{const i=L.findIndex(j=>j.includes(q));if(i>=0)return 2+i;if(/^x_/.test(q)||q==='plate'||/^(ua|fa)/.test(q)&&!arms.has(q)||!legs&&/^(th|sh|ft)/.test(q))return 0;return 1;},244,220,-.3);G.ui.bossU=null;}
  spots(){for(const h of this.hs)h.p.set(h.o[1],h.o[2],h.o[3]).applyMatrix4(this.r.o[h.j].matrixWorld);this.hsOk=true;}
  heart(o){return o.setFromMatrixPosition(this.r.o.heart.matrixWorld);}
  // a flying part has landed on it
  welds(){const b=this.b;if(b.weld){b.weld=0;const G=this.G;if((this.wT||0)<G.time){this.wT=G.time+.09;G.sound('clank',this,1);}G.shake(.05,this);this.dn.beat=.25;}this.dn.beat=(this.dn.beat||0)*.9;}
  draw(dt){const r=this.r,b=this.b,c=this.G.camP,d=Math.hypot(c.x-this.x,c.z-this.z),q=this.G.g.qn;b.far=d>(q==='low'?7:this.G.g.q.lod*2.2);r.flash=Math.max(0,r.flash-dt*9);
    const s=this.st||(this.st={aim:this.aim,dn:this.dn});Object.assign(s,{x:this.x,y:this.y+(this.off||0),z:this.z,yaw:this.yaw,vx:this.ice>0?0:this.vx,vz:this.ice>0?0:this.vz,air:this.air});if(!(this.ice>0))pose(r,s,dt);this.spots();b.draw(dt,Math.min(1,r.flash),this.glow??1);this.welds();
    const fx=this.G.fx,H=this.heart(v);if(dt&&!this.quiet){
      if(this.relayShield>0)fx.add(P.GLOW,H.x,H.y,H.z,0,0,0,.06,2.8*this.sz,2.8*this.sz,.3,1.5,4,.5);
      fx.add(P.GLOW,H.x,H.y,H.z,0,0,0,.05,.9*this.sz,.8*this.sz,.9,.3,.07);const hurt=1-this.hp/this.max;if(Math.random()<dt*(2+hurt*10)){const h=pick(this.hs);fx.sparks(h.p.x,h.p.y,h.p.z,0,.2,0,3,[.6,.8,1],4);}if(hurt>.5&&Math.random()<dt*9){const h=pick(this.hs);fx.smoke(h.p.x,h.p.y,h.p.z,1,.8,.05);}if(Math.random()<dt*3){const h=pick(this.hs);fx.bolt(H.x,H.y,H.z,h.p.x,h.p.y,h.p.z);}}}
  arms(...w){return this.b.arms.filter(a=>a&&a.on&&(!w.length||w.includes(a.w)));}
  raiseShield(hp){
    this.hp=this.max=hp*this.G.diff.hp;
    this.relayShield=this.G.op.defences?.includes('shields')?this.max*.35:0;
  }
  // ordinary damage. Losing all of it brings the body down, which is not the same as killing it
  hurt(d,ix,iy,iz,head,part,m=1){if(!this.alive||this.safe)return;const G=this.G;this.r.flash=1;if(G.calm)G.alertAll();if(this.ice>0)d*=1.6;
    if(this.relayShield>0){
      this.relayShield-=d;this.zone=null;
      G.fx.add(P.RING,this.x,this.y+1.5,this.z,0,1,0,.24,1.8,3.6,.3,2,6,.8);
      if(this.relayShield>0)return;
      d=-this.relayShield;G.sound('glass',this);G.say('Shield down');
    }
    if(part&&part.hp>0&&part.max){part.hp-=d;if(part.hp<=0)this.lose(part,ix,iy,iz);}if(part==='heart'){m=this.open()?1.6:.3;if(this.open()&&d>8)G.sound('patchHurt',this,.5);}
    this.hp-=d*m;this.zone=null;if(this.hp<=0){this.hp=0;this.fall();}}
  open(){return !(this.parts.plate?.hp>0);}
  blastHurt(d,x,y,z,ix,iy,iz){let b=null,bd=3;for(const h of this.hs){if(!h.part?.max||h.part.hp<=0)continue;const q=Math.hypot(h.p.x-x,h.p.y-y,h.p.z-z)-h.r;if(q<bd){bd=q;b=h.part;}}if(b&&!this.safe&&!(this.relayShield>0)){b.hp-=d*.9;if(b.hp<=0)this.lose(b,ix,iy,iz);}this.hurt(d*.55,ix,iy,iz);}
  lose(pt,ix,iy,iz){const G=this.G,b=this.b;pt.hp=0;let L;if(pt.a){const a=pt.a;a.on=false;tip(this.r,a.i,.3,v);L=b.drop(q=>q.arm===a.i);}else{v.setFromMatrixPosition(this.r.o.plate.matrixWorld);L=b.drop(q=>q.plate);}
    const{x,y,z}=v;b.shed(L,x-ix*.05,y-1,z-iz*.05,5);this.hs=this.hs.filter(h=>h.part!==pt);if(pt.a){b.arms[pt.a.i]=undefined;}
    G.fx.blast(x,y,z,2.3);G.sound('bossPart',this,1.3);G.sound('patchHurt',this);G.shake(.35,this);G.say(pt.nm+(pt.a?' torn off':' gone. Shoot its heart'));G.hitStop=.14;this.hp=Math.max(1,this.hp-this.max*.04);if(Math.random()<.6)G.pickup('ammo',this.x+rnd(-3,3),this.z+rnd(-3,3));this.onLose?.(pt,x,y,z);}
  stopped(dt){const r=this.r,G=this.G;if(this.ice>0){this.ice-=dt;this.vx=this.vz=0;return true;}if(this.zap>0){this.zap-=dt;this.vx*=.9;this.vz*=.9;this.dn.shake=1;const h=pick(this.hs);if(h&&Math.random()<dt*30)G.fx.sparks(h.p.x,h.p.y,h.p.z,0,0,0,4,[.5,.8,1],5);if(Math.random()<.3)r.flash=.5;if(this.zap<=0)this.dn.shake=0;return true;}return false;}
  // bullets from arm a
  fire(a,o){const G=this.G;tip(this.r,a.i,o.at||2.3,v);a.rec=1;const q=this.aim;for(let i=0;i<(o.n||1);i++){const s=(o.s||.05)*G.diff.spread,X=q.x+rnd(-s,s),Y=q.y+rnd(-s,s)*.5,Z=q.z+rnd(-s,s),l=Math.hypot(X,Y,Z);G.shot({x:v.x,y:v.y,z:v.z,dx:X/l,dy:Y/l,dz:Z/l,v:o.v||26,dmg:o.d||7,col:[1,.5,.18],len:.9,push:1,own:this});}G.fx.muzzle(v.x,v.y,v.z,q.x,q.y,q.z,.85,[1,.7,.35]);G.fx.light(v.x,v.y,v.z,0xff7a30,9,.06,8);G.sound(o.snd||'eshot',this);}
  rocket(a,i,n){const G=this.G;tip(this.r,a.i,2.2,v);a.rec=1;const q=this.aim,s=(i-(n-1)/2)*.2,X=q.x*Math.cos(s)-q.z*Math.sin(s),Z=q.z*Math.cos(s)+q.x*Math.sin(s),Y=q.y+rnd(.25,.6),l=Math.hypot(X,Y,Z);G.shot({x:v.x,y:v.y,z:v.z,dx:X/l,dy:Y/l,dz:Z/l,v:rnd(12,16),dmg:22,col:[1,.3,.15],len:.7,rocket:3,own:this,push:4,home:G.player,turn:1.9});G.fx.smoke(v.x,v.y,v.z,2,.6,.2);G.sound('rocket',this);}
  quake(x,z,R,d){const G=this.G,p=G.player,W=G.world;G.sound('slam',{x,z},1.5);G.shake(.9,{x,z});const fx=G.fx;fx.add(P.RING,x,.15,z,0,0,0,.5,.6,R*1.3,6,2.6,.9,1);fx.decal(x,.015,z,0,1,0,R*.55,1);for(let i=0;i<12;i++){const k=i*.524;fx.add(P.SMOKE,x+Math.sin(k),.2,z+Math.cos(k),Math.sin(k)*9,.6,Math.cos(k)*9,1,.5,1.8,.34,.32,.3,.5,-.1,2);}for(let i=0;i<8;i++)W.chunk(x+rnd(-1,1),.3,z+rnd(-1,1),rnd(-7,7),rnd(3,9),rnd(-7,7),rnd(.12,.34),0x4a4642,i%2);
    for(const q of[...W.props])if(q.alive&&!q.armor&&!q.fixed&&Math.hypot(q.x-x,q.z-z)<R&&q.y-q.h[1]<3)W.hurt(q,q.hang?5:150,(q.x-x)*2,6,(q.z-z)*2);for(const e of G.enemies)if(e!==this&&e.alive&&!e.boss&&!e.t.fly&&Math.hypot(e.x-x,e.z-z)<R*.7)e.hurt(140,(e.x-x)*8,9,(e.z-z)*8);
    const e=Math.hypot(p.x-x,p.z-z);if(p.alive&&e<R&&p.y<.55){const k=1-e/R*.6;p.hurt(d*k,x,z);shove(p,x,z,7*k,3+3*k);}}
  warn(x,z,R,t,c=[3.4,.6,.16]){this.G.fx.add(P.RING,x,.12,z,0,0,0,t,R*1.1,R*.9,...c,1);this.G.fx.add(P.RING,x,.12,z,0,0,0,t,R*.1,R,c[0]*.6,c[1]*.6,c[2]*.6,1);}
}

// ---------- on its feet ----------
class Patch extends Built{
  constructor(G,n,x,z,o){super(G,n,x,z,o);this.gT=rnd(1,2);this.feed=o.feed??9;this.wheels=[];this.wind=0;
    const H=this.addHit.bind(this);this.core=()=>{H('heart',0,0,0,.42,'heart',1);H('torso',.5,.4,.15,.5,0,.5);H('torso',-.5,.4,.15,.5,0,.5);H('torso',0,.95,-.2,.6,0,.5);H('head',0,.1,0,.42,0,1.25,1);H('pelvis',0,-.1,0,.5,0,.5);for(const i of[0,1]){H('th'+i,0,-.7,0,.36,0,.35);H('sh'+i,0,-.6,0,.32,0,.35);}};
    if(o.build){this.safe=true;this.act='build';this.dn.drag=1;this.quiet=true;}}
  // called once the body is complete
  prep(){this.core();for(const a of this.arms())this.armPart(a,this.armHp||360);if(this.b.a.some(q=>q.plate)){const k=(this.plateHp||420)*this.G.diff.hp;this.parts.plate={k:'plate',j:['plate'],nm:'Chest plate',hp:k,max:k};this.addHit('plate',0,.05,.02,.52,this.parts.plate,.12);}
    this.scan();}
  rise(name,hp){if(!this.hs.length)this.prep();this.t.boss=name;this.raiseShield(hp);this.safe=false;this.quiet=false;this.dn.drag=0;}
  onLose(pt){if(this.act!=='build'){this.go('reel');}}
  fall(){if(!this.alive)return;this.alive=false;this.safe=true;this.o.onFall?.(this);}
  // swap a missing arm for a new one, or patch the damage
  graft(k,from){const G=this.G,b=this.b,w=WEAPON[k]||'claw',lim=this.o.arms||2;let i=-1;for(let j=0;j<lim;j++)if(!b.arms[j]){i=j;break;}this.eaten.push(k);
    if(i>=0){b.arm(i,w,{from});const a=b.arms[i];if(!this.safe){const old=this.parts['arm'+i];this.armPart(a,this.armHp||360);if(old)G.ui.bossU=null;else this.scan();G.say('It has a new '+NAME[w].toLowerCase());}}else{b.lump(k,{from});if(!this.safe)this.hp=Math.min(this.max,this.hp+this.max*.09);}
    G.sound('patchBuild',this,.8);return i>=0;}
  update(dt){const G=this.G,W=G.world,p=G.player,dn=this.dn,b=this.b,t=this.t,fx=G.fx;if(!this.alive)return;this.roll(dt);this.at+=dt;const a=this.at;
    if(this.act==='build'){this.vx=this.vz=0;return;}
    if(this.r.stepped){this.r.stepped=false;G.sound('stepBoss',this,1);G.shake(.14*this.sz,this);fx.smoke(this.r.fx,.15,this.r.fz,2,1,.25);for(const q of[...W.props])if(q.alive&&!q.hang&&!q.armor&&!q.heap&&!q.fixed&&q.y-q.h[1]<.7&&q.def.hp<90&&Math.hypot(q.x-this.r.fx,q.z-this.r.fz)<1.1*this.sz)W.hurt(q,200,0,3,0);}
    if(this.drop){this.air=true;this.vy-=22*dt;this.y+=this.vy*dt;if(this.y<=0){this.y=0;this.drop=this.air=false;this.vy=0;this.quake(this.x,this.z,5,10);}return;}
    if(this.stopped(dt))return;
    const dx=p.x-this.x,dz=p.z-this.z,d=Math.hypot(dx,dz)||.01,to=Math.atan2(dx,dz),off=angDiff(to,this.yaw),[s,c]=this.f,S=this.sz,fast=this.hp<this.max*.45?1.25:1;
    this.think-=dt;if(this.think<0){this.think=.2;this.los=p.alive&&W.sees(this,3*S,p,p.y+1.2);}u.set(dx,p.y+(p.tilt>.5?.4:1.1)-3.6*S,dz).normalize();this.aim.lerp(u,1-Math.exp(-4.5*dt)).normalize();
    this.acd-=dt;this.feed-=dt;let sp=0,mx=s,mz=c,turn=2.2,force=900;Object.assign(dn,{plant:0,lean:damp(dn.lean||0,.08,5,dt),twist:damp(dn.twist||0,0,5,dt),roll:damp(dn.roll||0,0,5,dt),drag:damp(dn.drag||0,0,5,dt),nod:damp(dn.nod||0,0,5,dt)});
    for(const w of this.arms()){const sd=w.i%2?-1:1,hi=w.i>>1;w.k=8;w.aim=0;if(/gun|shot|gat|rocket/.test(w.w))w.t.set(sd*(1.35+hi*.2),.35-hi*.3+(hi===2?1.6:0),1.15);else w.t.set(sd*(1.6+hi*.1),hi===1?-.3:hi===2?2.2:.15+.1*Math.sin(G.time*2+w.i),.75);}
    switch(this.act){
      case'walk':{const melee=this.arms('blade','saw','fist','claw').length,far=melee?4.3*S:9;if(!this.los&&d>4){W.toward(this.x,this.z,A);if(A.x||A.z){mx=A.x;mz=A.z;}}else{mx=dx/d;mz=dz/d;if(d<far){const q=this.str;mx=-dz/d*q;mz=dx/d*q;}}sp=(d>far?t.sp*(d>14?1.5:1):t.sp*.55)*fast;if((this.strT-=dt)<0){this.strT=rnd(1.2,2.8);this.str=pick([-1,1]);}this.turn(to,turn*dt);
        // the little guns keep talking while it walks
        const G1=this.arms('gun','gat');if(G1.length&&this.los&&Math.abs(off)<1&&(this.gT-=dt)<0){for(const w of G1)w.aim=1;if(this.gT<-.35){if((this.sh=(this.sh||0)-dt)<0){this.sh=.15;this.fire(pick(G1),{d:5,s:.07});}}if(this.gT<-1.6)this.gT=rnd(1.4,2.8);}
        if(this.acd<0&&p.alive){const k=this.choose(d,off);if(k)this.go(k);else this.acd=.3;}break;}
      // sweep after sweep. Diving goes under
      case'slash':{const L=this.arms('blade','saw'),n=Math.min(3,1+L.length),w=.5/fast,T=.42;if(!L.length){this.end();break;}const i=this.did,k=a-w,A1=L[i%L.length],sd=A1.i%2?-1:1;dn.lean=.2;
        if(k<0){A1.k=12;A1.t.set(sd*2.1,1.3,-.5);dn.twist=-sd*.55*clamp(a/w,0,1);this.turn(to,3*dt);sp=d>5*S?4:0;if(a<dt*1.5)G.sound('swish',this,1.2);if(Math.random()<dt*30){tip(this.r,A1.i,2.4,v);fx.add(P.GLOW,v.x,v.y,v.z,0,0,0,.12,.6,.1,8,3,1);}}
        else if(k<T){const q=k/T;A1.k=40;A1.t.set(sd*(1.9-q*3.4),.5-q*.85,.5+Math.sin(q*3.1)*1.1);dn.twist=sd*(-.55+q*1.5);sp=d>2.6*S?9.5:2;mx=dx/d;mz=dz/d;tip(this.r,A1.i,2.7,v);fx.add(P.SPARK,v.x,v.y,v.z,0,0,0,.2,.05,.02,14,7,2);if(v.y<.9*S&&Math.random()<dt*60)fx.sparks(v.x,.1,v.z,0,.7,0,5,[1,.7,.3],7);
          for(const r of[.7,1.5,2.5]){tip(this.r,A1.i,r,v);if(!this.hitP&&p.tilt<.55&&near(G,v.x,v.y,v.z,1.05*S)){this.hitP=1;p.hurt(19,this.x,this.z);shove(p,this.x,this.z,8,2);G.sound('bonk',this);}for(const e of G.enemies)if(e!==this&&e.alive&&!e.boss&&Math.hypot(e.x-v.x,e.z-v.z)<1.1*S)e.hurt(220,(e.x-this.x)*9,8,(e.z-this.z)*9);for(const q2 of[...W.props])if(q2.alive&&!q2.armor&&!q2.fixed&&!q2.heap&&!q2.hang&&Math.hypot(q2.x-v.x,q2.z-v.z)<1.3*S&&Math.abs(q2.y-v.y)<1.8)W.hurt(q2,260,(q2.x-this.x)*2,4,(q2.z-this.z)*2);}}
        else{this.did++;this.at=this.did>=n?9:w*.45;this.hitP=0;if(this.did>=n){this.end(rnd(.5,1));}else G.sound('swish',this,1.3);}break;}
      case'gun':{const L=this.arms('gun','gat'),w=.55;sp=1.2;mx=-dz/d*this.str;mz=dx/d*this.str;this.turn(to,1.5*dt);for(const q of L)q.aim=1;if(a<w){for(const q of L){tip(this.r,q.i,2.3,v);fx.add(P.GLOW,v.x,v.y,v.z,0,0,0,.05,.5*a/w,.3,7,2,.5);}if(!this.did){this.did=1;G.sound('rev',this);}}else{dn.lean=-.05;if((this.sh=(this.sh||0)-dt)<0&&L.length){this.sh=.065;this.fire(L[(this.did++)%L.length],{d:6,s:.06});}if(a>w+1.9||!L.length)this.end();}break;}
      case'shot':{const L=this.arms('shot');this.turn(to,2.4*dt);sp=d>7?3:0;mx=dx/d;mz=dz/d;for(const q of L)q.aim=1;if(!L.length){this.end();break;}const at=.5+this.did*.5;if(a>at-.25&&a<at){tip(this.r,L[this.did%L.length].i,2.2,v);fx.add(P.GLOW,v.x,v.y,v.z,0,0,0,.05,.7,.4,8,3,.6);}if(a>at){this.fire(L[this.did%L.length],{n:10,d:5,s:.15,v:24,snd:'shotgun'});this.did++;this.vx-=s*3;this.vz-=c*3;if(this.did>=2+L.length)this.end();}break;}
      case'rocket':{const L=this.arms('rocket'),n=3+L.length*2;this.turn(to,1.5*dt);for(const q of L)q.t.set(q.i%2?-1.2:1.2,1.1,1);dn.lean=-.15;if(!L.length){this.end();break;}if(a>.6){if((this.sh=(this.sh||0)-dt)<0){this.sh=.13;this.rocket(L[this.did%L.length],this.did,n);this.did++;if(this.did>=n)this.end(rnd(1,1.8));}}else if(a<dt*1.5)G.sound('tele',this,1);break;}
      // fists and claws: up, a beat, down
      case'slam':{const L=this.arms('fist','claw'),w=.7/fast;if(!L.length){this.end();break;}dn.plant=1;if(a<w){for(const q of L){q.k=9;q.t.set(q.i%2?-.7:.7,2.5,.5);}dn.lean=-.28;this.turn(to,2*dt);if(!this.did){this.did=1;G.sound('slamUp',this,1.2);this.R=5.2*S;}this.sx=this.x+s*2.6*S;this.sz2=this.z+c*2.6*S;if((this.wr=(this.wr||0)-dt)<0){this.wr=.16;this.warn(this.sx,this.sz2,this.R,.2);}}
        else{for(const q of L){q.k=30;q.t.set(q.i%2?-.45:.45,-1.5,1.5);}dn.lean=.55;if(this.did<2&&a>w+.1){this.did=2;this.quake(this.sx,this.sz2,this.R,26);}if(a>w+.75)this.end();}break;}
      // jump on the player
      case'leap':if(!this.did){dn.drag=.45;dn.plant=1;this.turn(to,3*dt);if(a>.45){this.did=1;this.air=true;const T=1.15;this.T0=T;this.vy=19*T/2;const l=Math.min(d,15);this.vx=dx/d*l/T;this.vz=dz/d*l/T;this.lx=this.x+dx/d*l;this.lz=this.z+dz/d*l;G.sound('rocket',this);fx.smoke(this.x,.2,this.z,8,1.6,.3);this.warn(this.lx,this.lz,4.6*S,T);this.at=0;}}
        else{this.vy-=19*dt;this.y+=this.vy*dt;for(let i=0;i<2;i++)fx.add(P.FIRE,this.x-s*.8+rnd(-.6,.6),this.y+3*S,this.z-c*.8+rnd(-.6,.6),0,-7,0,.35,.3,.6,3.4,3.4,3.4);const L=this.arms();for(const q of L)q.t.set(q.i%2?-1.5:1.5,1.9,.2);this.x+=this.vx*dt;this.z+=this.vz*dt;this.walls(2000,dt);if(this.y<=0&&a>.3){this.y=0;this.air=false;this.vx=this.vz=0;this.vy=0;this.quake(this.x,this.z,4.6*S,24);this.end(rnd(.6,1.1));this.dn.drag=.6;}return;}break;
      // the wheel goes for a walk of its own
      case'wheel':{const L=this.arms('wheel').filter(q=>!q.out);if(!L.length&&!this.did){this.end();break;}this.turn(to,2*dt);dn.plant=1;if(a<.65){const q=L[0],sd=q.i%2?-1:1;q.t.set(sd*1.5,1.6,-.6);dn.twist=-sd*.5;if(a<dt*1.5)G.sound('rev',this,1.3);tip(this.r,q.i,1.5,v);fx.sparks(v.x,v.y,v.z,0,.5,0,2,undefined,7);}
        else{if(!this.did){this.did=1;const q=L[0];q.out=true;q.t.set(q.i%2?1:-1,-.4,1.7);q.k=30;for(const z of b.a)if(z.arm===q.i&&z.wheel)z.b0=z.b;tip(this.r,q.i,1.5,v);const pc=b.a.find(z=>z.arm===q.i&&z.wheel);b.a=b.a.filter(z=>z!==pc);this.wheels.push({q,pc,x:v.x,z:v.z,y:v.y,vx:dx/d*13,vz:dz/d*13,t:5,r:0,n:0,c:0});G.sound('dive',this);G.shake(.3,this);}if(a>1.1)this.end();}break;}
      // drag scrap to itself, or a live robot if there is none
      case'feed':this.eat(dt,d,to);sp=0;break;
      case'reel':dn.shake=Math.max(0,1-a);dn.lean=-.35*Math.cos(a*4)*Math.max(0,1-a);dn.roll=.3*Math.sin(a*7)*Math.max(0,1-a);for(const q of this.arms())q.t.set((q.i%2?-1:1)*(1.9+.3*Math.sin(a*19+q.i)),1.2+.5*Math.sin(a*15+q.i*2),.1);if(a<dt*1.5)G.sound('patchHurt',this);if(a>1.25){dn.shake=0;this.go('walk');this.acd=.4;}break;
      case'roar':dn.plant=1;dn.lean=-.25;dn.nod=-.4;for(const q of this.arms())q.t.set((q.i%2?-1:1)*2,1.5,.5);if(a<dt*1.5){G.sound('patchRise',this);G.shake(.6);}if(a>1.5)this.go('walk');break;}
    const l=Math.hypot(mx,mz)||1;this.vx=damp(this.vx,mx/l*sp,6,dt);this.vz=damp(this.vz,mz/l*sp,6,dt);this.x+=this.vx*dt;this.z+=this.vz*dt;this.walls(force,dt);this.y=damp(this.y,W.ground(this.x,this.z,.4,this.y+.7),9,dt);
    if(!W.roomAt(this.x,this.z)){this.x=this.hx??p.x;this.z=this.hz??p.z;}else{this.hx=this.x;this.hz=this.z;}}
  turn(to,k){this.yaw+=clamp(angDiff(to,this.yaw),-k,k);}
  end(cd){this.go('walk');this.acd=(cd??rnd(...this.t.cool))/this.G.diff.agg;}
  walls(force,dt){const G=this.G,W=G.world,o={x:this.x,z:this.z,y:this.y};W.push(o,this.rad,this.h,.7,k=>{const q=k.prop;if(!q||q.armor)return false;if(q.t==='glass'||!q.fixed||q.t==='block'){W.hurt(q,dt*force+20,this.vx*2,3,this.vz*2);return true;}return false;});this.x=o.x;this.z=o.z;}
  choose(d,off){const S=this.sz,o=[],has=(...w)=>this.arms(...w).length,lim=this.o.arms||2,miss=this.arms().length<lim;
    if(this.feed<0&&(miss||this.hp<this.max*.8)&&this.food())return'feed';
    if(has('blade','saw')&&d<8.5*S)o.push('slash','slash','slash');if(has('fist','claw')&&d<7*S)o.push('slam','slam','slam');if(has('gun','gat')&&this.los&&d>4)o.push('gun','gun');if(has('shot')&&this.los&&d<13)o.push('shot','shot');if(has('rocket')&&d>6)o.push('rocket','rocket');if(this.arms('wheel').some(q=>!q.out)&&this.los)o.push('wheel','wheel');if(d>7.5&&d<19)o.push('leap',...(this.winged||!o.length?['leap','leap']:[]));if(!has())o.push('leap');
    const L=o.length>1?o.filter(k=>k!==this.old):o;return this.old=pick(L.length?L:o);}
  food(){const h=this.o.scrap?.heaps.filter(h=>Math.hypot(h.p.x-this.x,h.p.z-this.z)<26).sort((a,b)=>Math.hypot(a.p.x-this.x,a.p.z-this.z)-Math.hypot(b.p.x-this.x,b.p.z-this.z))[0];if(h)return{h};const e=this.G.enemies.filter(e=>e!==this&&e.alive&&!e.boss&&!e.out&&!e.com&&!e.held&&!e.drop&&e.r.k.kind==='biped'&&Math.hypot(e.x-this.x,e.z-this.z)<22).sort((a,b)=>Math.hypot(a.x-this.x,a.z-this.z)-Math.hypot(b.x-this.x,b.z-this.z))[0];return e?{e}:null;}
  // burn what it is pulling in, and it staggers
  eat(dt,d,to){const G=this.G,sc=this.o.scrap,a=this.at,dn=this.dn;dn.plant=1;dn.drag=damp(dn.drag||0,.35,6,dt);if(!this.did){this.did=1;this.meal=this.food();if(!this.meal){this.feed=6;this.end(.2);return;}G.sound('patchPull',this);G.orders.hint?.();if(!this.told){this.told=1;G.say(this.meal.h?'Burn that scrap':'It is taking one of its own');}}
    const M=this.meal,H=this.heart(w3),m=M.h?M.h.p:M.e;if(M.h?!sc.heaps.includes(M.h):!M.e.alive){if(M.e)M.e.held=false;this.meal=null;this.feed=rnd(8,11);this.hurt(this.max*.05,0,0,0);if(this.alive){G.say('Starved it');this.go('reel');}return;}
    const X=m.x-this.x,Z=m.z-this.z,q=Math.atan2(X,Z);this.turn(q,2.4*dt);for(const w of this.arms()){w.t.set((w.i%2?-1:1)*.7,.5,1.9);w.k=6;}
    if(a<.45)return;let got;if(M.h)got=sc.drag(M.h,H.x,H.y,H.z,dt,8.5);else{const e=M.e,l=Math.hypot(X,Z)||1;e.held=true;e.flail=true;e.wind=e.shots=0;const k=Math.min(l,dt*(3+a*3));e.x-=X/l*k;e.z-=Z/l*k;e.y+=(clamp(3.4-l*.35,.3,2.2)*this.sz-e.y)*Math.min(1,dt*5);e.tilt=.5;e.spin=(e.spin||0)+dt*5;if(Math.random()<dt*20)G.fx.bolt(H.x,H.y,H.z,e.x,e.cy,e.z);got=l<1.5;}
    if(got||a>5.5){const from=M.h?sc.take(M.h):{x:M.e.x,y:M.e.cy,z:M.e.z},k=M.h?M.h.k:M.e.n;if(M.e){M.e.held=false;G.fx.sparks(from.x,from.y,from.z,0,.4,0,30,[1,.7,.3],9);M.e.noScrap=true;M.e.alive=false;M.e.gone=true;G.sound('break',this);}this.meal=null;this.o.onEat?.();this.graft(k,from);this.feed=rnd(9,13);this.end(.8);}}
  roll(dt){const G=this.G,W=G.world,p=G.player,fx=G.fx;for(let i=this.wheels.length-1;i>=0;i--){const w=this.wheels[i];w.t-=dt;w.y=damp(w.y,1.05,6,dt);const home=w.t<2.6||w.c;if(home){const X=this.x-w.x,Z=this.z-w.z,l=Math.hypot(X,Z)||1;w.vx=damp(w.vx,X/l*14,2.5,dt);w.vz=damp(w.vz,Z/l*14,2.5,dt);if(l<2.2||w.t<-2){this.wheels.splice(i,1);w.q.out=false;if(w.q.on&&this.alive&&this.b.arms[w.q.i]===w.q)this.b.a.push(w.pc);G.sound('clank',this);continue;}}
      else{const X=p.x-w.x,Z=p.z-w.z,l=Math.hypot(X,Z)||1;w.vx=damp(w.vx,X/l*13,.9,dt);w.vz=damp(w.vz,Z/l*13,.9,dt);}
      w.x+=w.vx*dt;w.z+=w.vz*dt;const o={x:w.x,z:w.z,y:0};if(W.push(o,.9,2,.5,k=>{const q=k.prop;if(q&&!q.armor&&!q.fixed||q?.t==='block'){W.hurt(q,300,w.vx,3,w.vz);return true;}return false;})&&!home){w.c=1;G.sound('clank',w,1.3);fx.sparks(w.x,1,w.z,0,.5,0,24);}w.x=o.x;w.z=o.z;w.r+=dt*Math.hypot(w.vx,w.vz)/1.1;if(Math.random()<dt*60)fx.sparks(w.x,.06,w.z,-w.vx*.05,.6,-w.vz*.05,3,undefined,6);w.hT=(w.hT||0)-dt;if(w.hT<0&&Math.hypot(p.x-w.x,p.z-w.z)<1.35&&p.y<1.5){w.hT=.8;p.hurt(20,w.x,w.z);shove(p,w.x,w.z,8,3);}for(const e of G.enemies)if(e!==this&&e.alive&&!e.boss&&!e.t.fly&&Math.hypot(e.x-w.x,e.z-w.z)<1.3)e.hurt(300,w.vx*3,10,w.vz*3);}}
  draw(dt){super.draw(dt);for(const w of this.wheels){qa.setFromEuler(new THREE.Euler(w.r,Math.atan2(w.vx,w.vz),0,'YXZ'));m4.compose(v.set(w.x,w.y,w.z),qa,u.set(.95,.95,.95));this.G.bots.put('grinder','wheel',m4,1.3,.9,.7);}}
}

// ---------- out of the floor ----------
class Hulk extends Built{
  constructor(G,n,x,z,o){super(G,n,x,z,o);this.off=-13;this.safe=true;this.act='build';this.dn.hip=.35;this.dn.plant=1;this.feedT=9;this.stuck=0;
    const H=this.addHit.bind(this);H('heart',0,0,0,.4,'heart',1);H('torso',.5,.4,.1,.5,0,.28);H('torso',-.5,.4,.1,.5,0,.28);H('torso',0,.95,-.2,.6,0,.28);H('head',0,.1,0,.4,0,.9,1);}
  prep(){for(const a of this.arms())this.armPart(a,this.armHp||900);const k=700*this.G.diff.hp;this.parts.plate={k:'plate',j:['plate'],nm:'Hull plate',hp:k,max:k};this.addHit('plate',0,.05,.02,.5,this.parts.plate,.1);this.scan(false);}
  rise(hp){this.raiseShield(hp);this.safe=false;this.go('idle');this.acd=.6;}
  open(){return super.open()&&(this.act==='beam'||this.act==='reel'||this.stuck>0||!this.arms().length)||super.open()&&this.act==='idle';}
  onLose(pt){this.stuck=0;this.go('reel');if(pt.a)this.G.fx.blast(v.x,v.y,v.z,5);}
  fall(){if(!this.alive)return;this.alive=false;this.safe=true;this.o.onFall?.(this);}
  update(dt){if(!this.alive)return;const G=this.G,W=G.world,p=G.player,dn=this.dn,fx=G.fx,S=this.sz,a=(this.at+=dt);this.vx=this.vz=0;this.x=this.o.x0;this.z=this.o.z0;dn.plant=1;if(this.act==='build')return;if(this.stopped(dt))return;
    const dx=p.x-this.x,dz=p.z-this.z,d=Math.hypot(dx,dz)||1,to=Math.atan2(dx,dz),off=angDiff(to,this.yaw),rage=this.hp<this.max*.4?1.3:1;u.set(dx,p.y+1-5.5,dz).normalize();this.aim.lerp(u,1-Math.exp(-3*dt)).normalize();this.acd-=dt;this.feedT-=dt;
    Object.assign(dn,{lean:damp(dn.lean||0,.15,4,dt),twist:damp(dn.twist||0,0,4,dt),roll:damp(dn.roll||0,0,4,dt),nod:damp(dn.nod||0,0,4,dt),shake:damp(dn.shake||0,0,4,dt)});const turn=k=>{this.yaw+=clamp(off,-k*dt,k*dt);};
    for(const w of this.arms()){const sd=w.i%2?-1:1;w.k=3.5;w.aim=0;w.t.set(sd*(1.5+(w.i>>1)*.2),-.2-(w.i>>1)*.3+.12*Math.sin(G.time*1.1+w.i*2),.9);}
    // pulls in any wreckage left lying about, all through the fight
    if(this.feedT<0){if(!this.meal){this.meal=this.o.scrap.heaps[0]&&pick(this.o.scrap.heaps);if(!this.meal)this.feedT=3;else{G.sound('patchPull',this);G.say('It is feeding. Burn the scrap');}}
      else if(!this.o.scrap.heaps.includes(this.meal)){this.meal=null;this.feedT=rnd(9,13);}else{const H=this.heart(w3);if(this.o.scrap.drag(this.meal,H.x,H.y,H.z,dt,6.5)){const from=this.o.scrap.take(this.meal);this.b.lump(this.meal.k,{from});this.meal=null;this.o.onEat?.();this.hp=Math.min(this.max,this.hp+this.max*.06);G.sound('patchBuild',this);this.feedT=rnd(8,12);}}}
    switch(this.act){
      case'idle':turn(1.1);if(this.acd<0&&p.alive){const o=[],L=this.arms();if(L.length){o.push('slam','slam','slam');if(L.length>1)o.push('sweep','sweep');}o.push('beam');if(!L.length)o.push('beam','rain');o.push('rain');const k=pick(o.filter(q=>q!==this.old));this.old=k;this.go(k||'rain');}break;
      // one fist at a time. It sticks in the deck for a moment
      case'slam':{const L=this.arms();if(!L.length){this.go('idle');break;}const w=.95/rage;if(!this.did){this.did=1;const sd=off>0?0:1;this.w=L.find(q=>q.i%2===(off>=0?0:1))||pick(L);const l=clamp(d,4.5,9.2*S/3);this.tx=this.x+dx/d*l+p.vx*.25;this.tz=this.z+dz/d*l+p.vz*.25;G.sound('slamUp',this,1.5);}
        const q=this.w,sd=q.i%2?-1:1;if(!q.on){this.go('idle');break;}if(a<w){turn(1.6);q.k=6;q.t.set(sd*1,2.6,.2);dn.lean=-.2;dn.roll=-sd*.15;if(a<w*.6){const l=clamp(d,4.5,9.2*S/3);this.tx=damp(this.tx,this.x+dx/d*l,6,dt);this.tz=damp(this.tz,this.z+dz/d*l,6,dt);}if((this.wr=(this.wr||0)-dt)<0){this.wr=.15;this.warn(this.tx,this.tz,4.6,.19);}}
        else{v.set(this.tx,.2,this.tz);this.r.o.torso.worldToLocal(v);q.k=a<w+.3?26:12;q.t.copy(v).sub(u.copy(this.r.o['ua'+q.i].position)).multiplyScalar(.72).add(u);dn.lean=.6;dn.roll=sd*.2;if(this.did<2&&a>w+.16){this.did=2;this.quake(this.tx,this.tz,4.6,30);G.explode(this.tx,.5,this.tz,3,50,[1,.5,.2],this,1);}this.stuck=a>w+.2?1:0;if(a>w+1.25/rage){this.stuck=0;this.n=(this.n||0)+1;if(this.n%3&&rage>1){this.go('slam');}else{this.go('idle');this.acd=rnd(.5,1.1);}}}break;}
      // a forearm along the floor. Jump or dive over it
      case'sweep':{const w=1/rage,T=1.15;if(!this.did){this.did=1;this.w=pick(this.arms());this.y0=this.yaw;G.sound('slamUp',this,1.2);G.say('Jump');}const q=this.w;if(!q?.on){this.go('idle');break;}const sd=q.i%2?-1:1;
        if(a<w){q.k=5;q.t.set(sd*2.1,-.95,-.1);turn(.9);dn.twist=sd*.7*clamp(a/w,0,1);dn.lean=.5;tip(this.r,q.i,1.2,v);if(Math.random()<dt*50)fx.sparks(v.x,.1,v.z,0,1,0,4,undefined,7);this.y0=this.yaw;}
        else{const k=(a-w)/T;dn.lean=.55;q.k=30;q.t.set(sd*(1.9-k*.6),-1.0,.55);dn.twist=sd*(.7-k*.5);this.yaw=this.y0-sd*k*3.4;if(!this.hitP)G.sound('dive',this,1.4),this.hitP=.5;
          for(const r of[-.4,.3,1,1.7]){tip(this.r,q.i,r,v);if(Math.random()<dt*40)fx.sparks(v.x,.1,v.z,0,.8,0,5,[1,.7,.3],9);if(Math.random()<dt*14)fx.smoke(v.x,.3,v.z,1,1.3,.3);if(this.hitP<1&&p.alive&&p.y<.45&&Math.hypot(p.x-v.x,p.z-v.z)<1.7){this.hitP=1;p.hurt(26,this.x,this.z);shove(p,this.x,this.z,10,5);G.sound('bonk',this,1.6);}for(const h of[...W.props])if(h.alive&&!h.armor&&!h.fixed&&!h.hang&&Math.hypot(h.x-v.x,h.z-v.z)<1.8)W.hurt(h,500,(h.x-this.x)*1.3,5,(h.z-this.z)*1.3);for(const e of G.enemies)if(e!==this&&e.alive&&!e.boss&&!e.t.fly&&Math.hypot(e.x-v.x,e.z-v.z)<1.8)e.hurt(400,(e.x-this.x)*6,16,(e.z-this.z)*6);}
          G.shake(dt*2);if(k>=1){this.go('idle');this.acd=rnd(.6,1.2);}}break;}
      // the heart burns a line across the deck, and is open while it does
      case'beam':{const w=1.1;if(!this.did){this.did=1;G.sound('patchRise',this);this.ba=off>0?-.5:.5;this.by=to+this.ba;}turn(a<w?1.5:.5);dn.lean=.05;dn.nod=-.2;for(const q of this.arms())q.t.set((q.i%2?-1:1)*2.1,1.1,-.1);const H=this.heart(v);if(a<w){dn.beat=.5*a/w;for(let i=0;i<2;i++){const k=rnd(6.28),l=rnd(1.5,3.5);fx.add(P.GLOW,H.x+Math.sin(k)*l,H.y+rnd(-2,2),H.z+Math.cos(k)*l,-Math.sin(k)*l*2.6,0,-Math.cos(k)*l*2.6,.35,.14,.03,8,2.4,.5);}this.bd=Math.max(4,d-3);}
        else{const T=3/rage,k=(a-w)/T;dn.beat=.4;this.by+=clamp(angDiff(to,this.by),-dt*.75*rage,dt*.75*rage);this.bd=damp(this.bd,d,1.4,dt);const X=this.x+Math.sin(this.by)*this.bd,Z=this.z+Math.cos(this.by)*this.bd,Y=.1,ex=X-H.x,ey=Y-H.y,ez=Z-H.z,L=Math.hypot(ex,ey,ez);for(const[q,c]of[[.34,[6,1.6,.25]],[.12,[14,9,4]]])fx.streak(H.x+ex/2,H.y+ey/2,H.z+ez/2,ex*1.15,ey*1.15,ez*1.15,q*(1+.2*Math.sin(G.time*60)),...c);fx.fire(X,.3,Z,1.3,1,3);fx.sparks(X,.2,Z,0,1,0,3,[1,.6,.2],9);if((this.lt=(this.lt||0)-dt)<0){this.lt=.12;fx.light(X,1,Z,0xff7a30,60,.2,12);fx.decal(X,.016,Z,0,1,0,1.5,1);G.sound('sizzle',{x:X,z:Z},.7);}
          G.shake(dt*1.6);if((this.bh=(this.bh||0)-dt)<0&&p.alive&&p.y<1.5&&Math.hypot(p.x-X,p.z-Z)<1.25){this.bh=.25;p.hurt(9,X,Z);}for(const q of[...W.props])if(q.alive&&!q.armor&&!q.fixed&&!q.hang&&Math.hypot(q.x-X,q.z-Z)<1.4)W.hurt(q,240*dt+5,0,2,0);for(const e of G.enemies)if(e!==this&&e.alive&&!e.boss&&!e.t.fly&&Math.hypot(e.x-X,e.z-Z)<1.4)e.hurt(300*dt,0,2,0);if(k>=1){this.go('idle');this.acd=rnd(.9,1.5);}}break;}
      // it hits the ceiling, and the ship comes down
      case'rain':{for(const q of this.arms()){q.k=14;q.t.set((q.i%2?-1:1)*.9,2.5+.3*Math.sin(a*14),.3);}dn.nod=-.5;if(!this.did){this.did=1;this.rn=0;G.sound('patchRise',this);G.shake(.7);}if((this.rn-=dt)<0&&a<2.3){this.rn=.24/rage;const k=rnd(6.28),l=this.did++%3?rnd(0,5):0;this.o.rain?.(p.x+Math.sin(k)*l,p.z+Math.cos(k)*l);}if(a>2.7){this.go('idle');this.acd=rnd(.4,1);}break;}
      case'reel':dn.shake=.8;dn.lean=-.3*Math.cos(a*3);dn.roll=.25*Math.sin(a*5);if(!this.did){this.did=1;G.sound('patchHurt',this,1.5);}if(a>1.9){this.go('idle');this.acd=.4;}break;}}
  draw(dt){super.draw(dt);if(dt&&!this.quiet&&Math.random()<dt*20){const k=rnd(6.28);this.G.fx.smoke(this.x+Math.sin(k)*3.6,.3,this.z+Math.cos(k)*3.6,1,1.5,.1);}}
}

// ---------- all that is left ----------
class Heart extends Built{
  constructor(G,n,x,z,o){super(G,n,x,z,o);this.sz=1.15;this.r.root.scale.setScalar(this.sz);this.boss=false;this.t={...this.t,boss:undefined,smash:0,rad:.5,h:1};this.rad=.45;this.h=1;this.hp=this.max=60;this.b.a=[];this.b.add('patch','heart','pelvis',0,0,0,0,0,0,1,{heart:1,c:[1,1,1]});this.b.add('trooper','uaL','pelvis',.28,.1,.1,-1.2,.3,0,1.3,{});this.fore=this.b.add('trooper','faL','pelvis',.3,.0,.45,-1.4,.2,0,1.3,{});this.b.add('patch','x_tube','pelvis',-.1,-.1,-.35,1.2,.4,0,.6);this.hs=[];this.addHit('pelvis',0,0,0,.55,0,1);this.vy=7;this.vx=rnd(-3,3);this.vz=rnd(-3,3);this.ph=0;this.dn.hip=.3;}
  get cy(){return this.y+.4;}
  hurt(d){if(!this.alive||this.t0<.6)return;this.hp-=d;this.r.flash=1;this.G.sound('patchHurt',this,.6);if(this.hp<=0){this.alive=false;this.o.onFall?.(this);}}
  blastHurt(d){this.hurt(d);}
  update(dt){const G=this.G,W=G.world,p=G.player;if(!this.alive)return;this.t0=(this.t0||0)+dt;this.vy-=16*dt;this.y+=this.vy*dt;const g=W.ground(this.x,this.z,.3,this.y+.4);if(this.y<=g){this.y=g;if(this.vy<-3){this.vy*=-.4;G.sound('clank',this);G.fx.sparks(this.x,.1,this.z,0,.6,0,8);}else this.vy=0;
      // drags itself along by one arm, in lurches
      this.ph+=dt*4.2;const k=Math.max(0,Math.sin(this.ph)),T=this.o.to?.()||{x:this.x*2-p.x,z:this.z*2-p.z},dx=T.x-this.x,dz=T.z-this.z,l=Math.hypot(dx,dz)||1;this.yaw+=clamp(angDiff(Math.atan2(dx,dz),this.yaw),-dt*3,dt*3);this.vx=Math.sin(this.yaw)*k*2.6;this.vz=Math.cos(this.yaw)*k*2.6;this.dn.lean=-.3*k;if(k>.9&&!this.sc){this.sc=1;G.sound('clank',this,.5);G.fx.sparks(this.x,.1,this.z,0,.5,0,4);}if(k<.1)this.sc=0;}
    this.x+=this.vx*dt;this.z+=this.vz*dt;W.push(this,.45,.8,.3);if(W.inPool(this.x,this.z)&&this.y<.3){this.t0=9;this.hurt(999);}if(Math.random()<dt*12)G.fx.sparks(this.x,this.y+.5,this.z,0,.6,0,3,[.6,.8,1],4);}
}
return{Patch,Hulk,Heart,Built};}
