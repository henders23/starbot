// Open space: weightless flight, robots blown out of a ship, air rushing through a torn hull, and parts worth shooting.
// A map turns this on by setting world.ship. Without one, every hook in the other files is a no-op.
import * as THREE from '../vendor/three.module.min.js';
import {clamp,damp,rnd,pick,angDiff} from './util.js';
import {U} from './gfx.js';
import {P} from './fx.js';

const v=new THREE.Vector3(),u=new THREE.Vector3(),H={};
const SUN=new THREE.Vector3(.75,.32,-.55).normalize();
export class Space{
  constructor(G){this.G=G;this.on=false;this.roll=0;this.bt=0;this.bc=0;this.targets=[];this.suck=null;this.shockT=0;this.warn=0;this.flash=0;}
  get ship(){return this.G.world?.ship;}
  // no floor and no air here
  outside(x,y,z){const r=this.G.world.roomAt(x,z);return!r||!!r.gone||y<-.6||y>r.h+.6;}
  free(x,y,z){const r=this.G.world.roomAt(x,z);return!r||!!r.gone||r.grav===false||y<-.6||y>r.h+.6;}
  enter(){if(this.on)return;this.on=true;this.slip=0;this.wp=null;const p=this.G.player;p.dive=null;p.gy=-1e4;this.G.camP.set(0,0,0);}
  land(){const G=this.G,p=G.player;this.on=false;p.y=Math.max(0,p.y);p.vy=clamp(p.vy,-6,2);p.vx*=.45;p.vz*=.45;p.tilt=0;G.sound('airBack');G.sound('hullStep');G.shake(.25);}
  boost(){const G=this.G,p=G.player;if(this.bc>0||!p.alive)return;this.bt=.85;this.bc=1.7;const{mx,mz}=G.axes(),s=Math.sin(p.yaw),c=Math.cos(p.yaw),cp=Math.cos(p.pitch),f=Math.hypot(mx,mz)<.2?1:mz;
    this.bd=new THREE.Vector3(s*cp*f-c*mx,Math.sin(p.pitch)*f,c*cp*f+s*mx).normalize();G.sound('thrustGo');G.shake(.2);G.kick=.7;G.stats.dives++;}
  // pushing but going nowhere in a pocket of the hull, with metal nearly all round: slide out the most open way
  unwedge(p,dt,go){this.hug=(this.hug||0)-dt;if(this.slip>0){this.slip-=dt;p.vx=this.sd[0]*18;p.vy=this.sd[1]*18;p.vz=this.sd[2]*18;return;}
    const w=this.wp;if(!go||!w||Math.hypot(p.x-w.x,p.y-w.y,p.z-w.z)>4){this.wp={x:p.x,y:p.y,z:p.z,t:0};return;}w.t+=dt;if(w.t<1.5||this.hug<=0)return;w.t=.7;let shut=0,best=0,d=null;
    for(let i=0;i<40;i++){const y=1-(i+.5)/20,q=Math.sqrt(1-y*y),a=i*2.39996,X=Math.cos(a)*q,Z=Math.sin(a)*q,t=this.G.world.ray(p.x,p.y+1,p.z,X,y,Z,40).t;if(t<7)shut++;if(t>best){best=t;d=[X,y,Z];}}
    if(shut<26)return;const f=Math.hypot(p.y,p.z)||1;this.sd=best>7?d:[0,p.y/f,p.z/f];this.slip=Math.min(1.2,.35+Math.min(best,14)/18);}
  // ---- the player, flying ----
  drive(p,dt,I){const G=this.G,W=G.world,S=this.ship;p.gy=-1e4;p.dive=null;this.bt-=dt;this.bc-=dt;const s=Math.sin(p.yaw),c=Math.cos(p.yaw),cp=Math.cos(p.pitch),sp=Math.sin(p.pitch),on=p.alive&&!G.cin;
    let wx=0,wy=0,wz=0;if(on){wx=s*cp*I.mz-c*I.mx;wy=sp*I.mz;wz=c*cp*I.mz+s*I.mx;}let max=(I.aim?9:17)*p.mod.speed,k=Math.hypot(wx,wy,wz)>.1?2.1:G.cin?0:.8;if(this.bt>0&&on){wx=this.bd.x;wy=this.bd.y;wz=this.bd.z;max=46*p.mod.speed;k=5;}
    p.vx=damp(p.vx,wx*max,k,dt);p.vy=damp(p.vy,wy*max,k,dt);p.vz=damp(p.vz,wz*max,k,dt);
    const q=this.suck;if(q&&q.t<q.dur){const a=Math.min(1,q.t*1.4)*34*dt;const g=(p.x-q.x)*q.dx+(p.z-q.z)*q.dz<9?1:.12;p.vx+=q.dx*a*g;p.vz+=q.dz*a*g;p.vy+=(q.y-p.y-1)*dt*1.5;if(!this.outside(p.x,p.y+1,p.z))p.vz+=(q.z-p.z)*dt*1.2;}
    // stay near the ship
    const lim=S.len*.5+170,far=Math.hypot(p.y,p.z);if(this.wind){p.x+=this.wind.x*dt;p.y+=this.wind.y*dt;p.z+=this.wind.z*dt;}if(!this.adrift&&(Math.abs(p.x)>lim||far>270)){p.vx-=Math.sign(p.x)*(Math.abs(p.x)>lim?40:0)*dt;if(far>270){p.vy-=p.y/far*40*dt;p.vz-=p.z/far*40*dt;}if(this.warn<=0&&!G.cin){this.warn=8;G.say('Turn back to the ship');}}this.warn-=dt;
    const V=Math.hypot(p.vx,p.vy,p.vz),n=Math.max(1,Math.ceil(V*dt/.6)),room=()=>{const r=W.roomAt(p.x,p.z);return r&&!r.gone&&p.y>-.9&&p.y<r.h?r:null;};
    for(let i=0;i<n;i++){p.x+=p.vx*dt/n;p.y+=p.vy*dt/n;p.z+=p.vz*dt/n;const r=room();
      if(r){W.push(p,p.rad,p.h,.05);if(p.y<0){p.y=0;p.vy=Math.max(0,p.vy);}if(p.y>r.h-2){p.y=r.h-2;p.vy=Math.min(0,p.vy);}}
      else{const o={x:p.x,y:p.y+1,z:p.z},N=this.slip>0?null:S.push(o,1.15);if(N){this.hug=.3;p.x=o.x;p.y=o.y-1;p.z=o.z;const d=p.vx*N.x+p.vy*N.y+p.vz*N.z;if(d<0){if(d<-16){G.shake(.35);G.sound('hullHit');G.fx.sparks(p.x-N.x,p.y+1-N.y,p.z-N.z,N.x,N.y,N.z,18);}p.vx-=N.x*d*1.25;p.vy-=N.y*d*1.25;p.vz-=N.z*d*1.25;}}}}
    this.unwedge(p,dt,Math.hypot(wx,wy,wz)>.1&&!room());
    const r=room();if(r&&r.grav!==false&&p.x>r.x+1.2&&p.x<r.x+r.w-1.2&&!(q&&q.t<q.dur)&&p.alive)return this.land();
    // lean into the movement and light the thrusters
    const h=Math.hypot(p.vx,p.vz);if(h>1){p.tx=p.vx/h;p.tz=p.vz/h;}p.tilt=damp(p.tilt,p.alive?Math.min(.46,.12+V*.012):.9,4,dt);this.roll=damp(this.roll,-(I.mx||0)*.13+Math.sin(G.time*.7)*.018,3,dt);
    const on2=Math.hypot(wx,wy,wz)>.1,b=this.bt>0;this.thrust=p.alive&&(on2||b);if(this.thrust)for(const sd of[-.2,.2])for(let i=0;i<(b?2:1);i++){const X=p.x-c*sd-p.tx*p.tilt*.5,Z=p.z+s*sd-p.tz*p.tilt*.5,Y=p.y+.15;G.fx.add(P.GLOW,X,Y,Z,p.vx-wx*9+rnd(-.5,.5),p.vy-wy*9-2,p.vz-wz*9+rnd(-.5,.5),b?.26:.13,b?.34:.2,.03,b?9:2,b?4.5:5,b?1.4:9);}
    if(V>24&&Math.random()<dt*50)G.fx.add(P.SPARK,p.x+p.vx*.5+rnd(-9,9),p.y+p.vy*.5+rnd(-6,6),p.z+p.vz*.5+rnd(-9,9),-p.vx*.3,-p.vy*.3,-p.vz*.3,.4,.02,.005,2,2.4,3,.6);}
  // ---- robots with nothing to stand on ----
  swept(e,x,y,z){const G=this.G;if(e.void)return;e.void=true;if(e.gq)e.unhand();G.sq.release(e);e.sq=null;e.ord=null;e.panic=0;e.com=null;e.air=e.drop=false;e.down=0;e.crawl=false;e.h=e.t.h;e.vt=0;e.wake=rnd(1.8,4);e.gun=/trooper|hunter|heavy|wasp/.test(e.n)&&!e.disarmed;e.jet=e.gun&&(e.t.fly||Math.random()<.55);e.vx+=x;e.vy=y;e.vz+=z;e.state='fight';e.wind=e.shots=0;if(Math.random()<.5)G.sound('whoa',e);}
  enemy(e,dt){const G=this.G,S=this.ship;if(!S||e.held)return false;
    if(!e.void){const q=this.suck;if(q&&q.t<q.dur&&G.world.roomAt(e.x,e.z)===q.r){e.pull??=rnd(.1,1.7);if(q.t>e.pull)this.swept(e,q.dx*rnd(9,20),rnd(1,5),q.dz*rnd(9,20));else return false;}else if(this.free(e.x,e.y+.4,e.z))this.swept(e,0,1,0);else return false;}
    if(!e.alive){if(!e.gone)G.shatter(e);return true;}
    const t=e.t,q=this.suck;let p=G.player;e.vt+=dt;e.rec=damp(e.rec,0,12,dt);e.down=0;e.r.tint=e.lead?[2.1,.62,.5]:null;e.stun-=dt;
    if(q&&q.t<q.dur){e.vx+=q.dx*14*dt;e.vz+=q.dz*14*dt+((q.z-e.z)*.6)*dt;e.vy+=(q.y-e.y)*.5*dt;}
    if(e.ice>0){e.ice-=dt;e.r.tint=[.5,1.3,2.1];}if(e.zap>0){e.zap-=dt;e.stun=.2;}if(e.groove>0){e.groove-=dt;e.stun=.2;e.spin=(e.spin||0)+dt*5;}
    if(e.hack>0){e.hack-=dt;e.foeT-=dt;e.r.tint=[.45,1.7,.7];p=G.ars.foe(e);if(e.hack<=0){G.explode(e.x,e.cy,e.z,2.4,60,[.3,1,.5],e);G.kill(e,0,0,0,'hack');return true;}}
    const dx=p.x-e.x,dy=p.y-e.y,dz=p.z-e.z,d=Math.hypot(dx,dy,dz)||1,fly=e.jet&&e.vt>e.wake&&!(e.stun>0)&&!(e.ice>0);
    if(!fly){e.flail=!(e.ice>0);e.spin=(e.spin||0)+dt*(1.2+(e.fa%1.5));e.tilt=damp(e.tilt,.6+.35*Math.sin(G.time*1.7+e.fa),2,dt);e.tx=Math.sin(e.fa);e.tz=Math.cos(e.fa);if(!e.jet&&e.vt>7){G.kill(e,0,0,0,'space');return true;}}
    else{e.flail=false;e.spin=damp(e.spin||0,0,4,dt);e.tilt=damp(e.tilt,t.fly?0:.28,4,dt);e.tx=dx/d;e.tz=dz/d;
      if(!e.vo||(e.vn-=dt)<0){e.vn=rnd(2,4);e.vo=new THREE.Vector3(rnd(-1,1),rnd(-.5,.8),rnd(-1,1)).normalize().multiplyScalar(rnd(9,19));}
      const X=dx+e.vo.x,Y=dy+e.vo.y,Z=dz+e.vo.z,l=Math.hypot(X,Y,Z)||1,sp=Math.min(l*1.2,d>60?30:(t.fly?13:10)*G.diff.sp);e.vx=damp(e.vx,X/l*sp,1.6,dt);e.vy=damp(e.vy,Y/l*sp,1.6,dt);e.vz=damp(e.vz,Z/l*sp,1.6,dt);
      if(Math.random()<dt*34)G.fx.add(P.GLOW,e.x,e.y+.1,e.z,e.vx-X/l*6,e.vy-Y/l*6-2,e.vz-Z/l*6,.2,.24,.04,8,3,.8);}
    e.x+=e.vx*dt;e.y+=e.vy*dt;e.z+=e.vz*dt;const r=G.world.roomAt(e.x,e.z);
    if(r&&!r.gone&&e.y>-.9&&e.y<r.h){G.world.push(e,e.rad,e.h,.05);e.y=clamp(e.y,0,Math.max(0,r.h-e.h));}
    else if((e.hc=(e.hc||0)+1)%2===0&&d<90){const o={x:e.x,y:e.y+e.h*.5,z:e.z},N=S.push(o,e.rad+.6);if(N){e.x=o.x;e.y=o.y-e.h*.5;e.z=o.z;const k=e.vx*N.x+e.vy*N.y+e.vz*N.z;if(k<0){e.vx-=N.x*k*1.5;e.vy-=N.y*k*1.5;e.vz-=N.z*k*1.5;}}}
    if(d>420){e.alive=false;e.gone=true;return true;}
    if(!fly)return true;
    e.yaw+=clamp(angDiff(Math.atan2(dx,dz),e.yaw),-dt*5,dt*5);const ay=p.y+1.1-e.cy,ad=Math.hypot(dx,ay,dz)||1;e.aim.lerp(v.set(dx/ad,ay/ad,dz/ad),1-Math.exp(-dt*(e.shots>0?4:9))).normalize();
    if((e.think-=dt)<0){e.think=.25;e.los=p.alive&&d<75&&G.world.sees(e,e.cy,p,p.y+1);}
    if(!p.alive||G.cin)return true;e.cd-=dt;
    if(e.wind>0){e.wind-=dt;e.tele();if(e.wind<=0){e.shots=t.burst;e.sh=0;}}
    else if(e.shots>0){e.sh-=dt;if(e.sh<=0){e.sh=t.gap;e.shots--;e.shoot();if(!e.shots)e.cd=rnd(...t.cool)*1.3/G.diff.agg;}}
    else if(e.cd<=0&&e.los&&G.shooters<G.diff.tokens){e.wind=t.wind+.1;G.sound('tele',e,.35);}
    return true;}
  spawn(n,x,y,z){const G=this.G,e=new(this.Enemy||=G.Enemy)(G,n,x,z,{});e.y=y;G.enemies.push(e);this.swept(e,0,0,0);e.jet=true;e.wake=0;e.cd=rnd(1,2.5);e.spin=0;return e;}
  // supplies go straight to the player: nobody wants to chase a crate through space
  loot(t){const G=this.G,p=G.player;if(t==='hp')p.hp=Math.min(p.max,p.hp+12);else G.ammo(.1);G.sound('pick',null,.6);}
  // ---- a big explosion on or near the hull ----
  blast(x,y,z,r,o={}){const G=this.G,fx=G.fx,p=G.player,d=Math.hypot(x-p.x,y-p.y,z-p.z),low=G.g.qn==='low';fx.burst(x,y,z,r,undefined,low?.6:1);fx.light(x,y,z,0xffa050,r*r*3,.7,r*9);
    G.sound('boom',{x:p.x+(x-p.x)*.12,z:p.z+(z-p.z)*.12},clamp(r/14,.5,2));G.shakeV=Math.min(1,G.shakeV+clamp(r/20,0,1)*clamp(1.35-d/(r*5+30),0,.75));
    if(d<r*1.1&&p.alive&&!G.cin&&!o.safe){const f=1-d/(r*1.1);p.vx+=(p.x-x)/(d||1)*22*f;p.vy+=(p.y-y)/(d||1)*22*f;p.vz+=(p.z-z)/(d||1)*22*f;p.hurt(4+14*f,x,z);}
    for(const e of G.enemies)if(e.alive&&e.void&&Math.hypot(e.x-x,e.y-y,e.z-z)<r*.7)e.hurt(160,(e.x-x)/r*60,6,(e.z-z)/r*60);}
  // air leaving through a hole at the plane x=q.x. Everything loose goes with it
  vent(r,x,y,z,dx,dz,dur){this.suck={r,x,y,z,dx,dz,t:0,dur,n:0};r.grav=false;this.G.sound('airRush');}
  update(dt,rdt){const G=this.G,S=this.ship;if(!S){if(this.lit){this.lit=false;U.uSunC.value.setRGB?.(0,0,0);}return;}const p=G.player,W=G.world,fx=G.fx;
    if(!this.on&&p.alive&&this.free(p.x,p.y+.5,p.z)&&!(this.suck&&this.suck.t<.5))this.enter();
    const q=this.suck;if(q){q.t+=dt;if(q.t<q.dur){p.inv=Math.max(p.inv,.25);if(q.t>.5)this.enter();const k=Math.min(1,q.t*2);
        for(let i=0;i<3;i++){const a=rnd(q.r.x,q.r.x+q.r.w),b=q.r.z+rnd(2,q.r.d-2);fx.add(P.SMOKE,a,rnd(.5,q.r.h-1),b,q.dx*rnd(20,40)*k,rnd(-1,1),q.dz*rnd(20,40)*k+(q.z-b)*.5,rnd(.5,1.1),.5,1.6,.5,.52,.55,.22);fx.add(P.SPARK,a,rnd(.5,q.r.h-1),b,q.dx*rnd(25,45)*k,0,q.dz*rnd(25,45)*k,.6,.03,.01,5,5.5,6,.5);}
        for(const D of W.deb)for(const b of D.a)if(b?.on&&this.free(b.x,b.y,b.z)){b.vx+=q.dx*26*dt;b.vz+=q.dz*26*dt;b.vy+=(q.y-b.y)*dt;}for(const b of G.parts)if(this.free(b.x,b.y,b.z)){b.vx+=q.dx*26*dt;b.vz+=q.dz*26*dt;}
        if((q.n-=dt)<0){q.n=.07;let b=null,bd=1e9;for(const o of W.props)if(o.alive&&!o.fixed&&!o.hurt&&W.roomAt(o.x,o.z)===q.r){const d=Math.abs(o.x-q.x)*Math.abs(q.dx)+Math.abs(o.z-q.z)*Math.abs(q.dz);if(d<bd){bd=d;b=o;}}if(b){const t=b.def.boom;W.kill(b,q.dx*24,7,q.dz*24);if(t)W.boomQ.length=Math.max(0,W.boomQ.length-(W.boomQ.length>3?1:0));}}}}
    S.update(dt,fx,G);for(const t of this.targets)t.update(dt);
    const r=W.roomAt(G.cam.position.x,G.cam.position.z),see=this.on||G.far||r?.sh||r?.view;S.group.visible=!!see;
    this.lit=true;U.uSunD.value.copy(SUN);U.uSunC.value.setRGB(3.1,2.6,2.05);U.uFog.value.w=damp(U.uFog.value.w,this.on||G.far?.0012:.012,3,rdt);fx.zero=this.on||G.far;this.flash=Math.max(0,this.flash-rdt*1.6);}
  dispose(){U.uSunC.value.setRGB(0,0,0);U.uFog.value.w=.012;this.G.fx.zero=false;for(const t of this.targets)t.dispose();}
}

// ---- a part of a ship worth destroying ----
// It behaves like a prop, so every weapon and explosion can already hurt it. o: {at, h:[half sizes], hp, n: name, geo, stump, head: turning gun, dead(t), hit(t)}
import {bill} from './debrief.js';
import {wreckage} from './pressure.js';
export class Target{
  constructor(G,o){this.G=G;this.o=o;[this.x,this.y,this.z]=o.at;this.h=o.h;this.n=o.n;this.t='key';this.alive=true;this.fixed=true;this.hp=this.max=o.hp*(o.raw?1:{easy:.8,normal:1,hard:1.25}[G.opt.diff]||1);this.def={hp:o.hp,pts:o.pts??400000,deb:0,h:o.h};if(o.glass){this.t='glass';this.def.glass=1;}this.jolt=0;const W=G.world;
    this.g=new THREE.Group();this.g.position.set(...o.at);if(o.q)this.g.quaternion.copy(o.q);if(o.geo){this.m=new THREE.Mesh(o.geo.build(),o.mat||W.mProp);this.m.castShadow=!o.glass;this.g.add(this.m);}if(o.head){this.hd=new THREE.Mesh(o.head.build(),W.mProp);this.g.add(this.hd);}if(o.stump){this.st=new THREE.Mesh(o.stump.build(),W.mProp);this.g.add(this.st);}W.scene.add(this.g);
    this.c=W.solid(this.x-o.h[0],this.y-o.h[1],this.z-o.h[2],this.x+o.h[0],this.y+o.h[1],this.z+o.h[2],{prop:this,nonav:this.y-o.h[1]>1.7||this.y+o.h[1]<0});W.props.push(this);G.space.targets.push(this);this.cd=rnd(1,3);this.sh=0;this.aim=new THREE.Vector3(1,0,0);}
  hurt(d,ix,iy,iz){if(!this.alive||this.off)return;const G=this.G;this.hp-=d;this.jolt=1;if(this.hp>0){if(Math.random()<.5)G.fx.sparks(this.x+rnd(-1,1)*this.h[0],this.y+rnd(-1,1)*this.h[1],this.z+rnd(-1,1)*this.h[2],0,.4,0,5,[1,.7,.3],8);this.o.hit?.(this);return;}this.kill(ix,iy,iz);}
  kill(ix=0,iy=0,iz=0,quiet){if(!this.alive)return;this.alive=false;const G=this.G,W=G.world,[a,b,c]=this.h;W.remove(this.c);const i=W.props.indexOf(this);if(i>=0)W.props.splice(i,1);if(this.m)this.m.visible=false;if(this.hd)this.hd.visible=false;if(quiet)return;W.damage+=this.def.pts;bill(G,this);wreckage(G,this);
    const gl=this.def.glass,N=gl?60:26;for(let k=0;k<N;k++)W.chunk(this.x+rnd(-a,a),this.y+rnd(-b,b),this.z+rnd(-c,c),ix*rnd(.3,1)+rnd(-7,7),rnd(-3,8),iz*rnd(.3,1)+rnd(-7,7),gl?rnd(.08,.3):rnd(.2,.75),gl?0xbfefff:pick([0x4a4f54,0x6a5a30,0x2a2c2f]),gl?2:k%2);
    if(this.o.kind==='flak')G.sound('podBreak');if(gl)G.sound('windowDive',this,1.6);else G.explode(this.x,this.y,this.z,this.o.boom||6,90,[1,.5,.14],null,!this.o.harm);this.o.dead?.(this);}
  update(dt){if(this.body?.moving){this.g.visible=false;if(this.alive)this.kill(0,0,0,true);return;}if(!this.alive){if(this.st&&!this.o.cold&&Math.random()<dt*7)this.G.fx.fire(this.x,this.y-this.h[1]*.4,this.z,this.h[0]*.9,1,2);return;}
    const G=this.G,p=G.player,k=this.hp/this.max;if(this.jolt>0){this.jolt=Math.max(0,this.jolt-dt*9);if(this.m&&!this.def.glass)this.m.scale.setScalar(1+this.jolt*.035);}
    if(k<.66&&!this.def.glass&&Math.random()<dt*(1-k)*14){const X=this.x+rnd(-.7,.7)*this.h[0],Y=this.y+rnd(0,1)*this.h[1],Z=this.z+rnd(-.7,.7)*this.h[2];G.fx.sparks(X,Y,Z,0,1,0,3,[.6,.8,1],6);G.fx.add(P.SMOKE,X,Y,Z,rnd(-.5,.5),rnd(1,2),rnd(-.5,.5),1.6,.4,1.4,.06,.06,.065,.5);if(k<.35)G.fx.fire(X,Y,Z,1,1);}
    if(!this.hd||!p.alive||G.cin||G.state!=='play')return;
    // gun turret
    const up=this.o.up,ox=this.x+up.x*2.2,oy=this.y+up.y*2.2,oz=this.z+up.z*2.2,dx=p.x-ox,dy=p.y+1-oy,dz=p.z-oz,d=Math.hypot(dx,dy,dz);if(d>150)return;
    const T=d/52;v.set(dx+p.vx*T*.75,dy+p.vy*T*.75,dz+p.vz*T*.75).normalize();if(v.dot(up)<-.12){this.w=0;this.n2=0;return;}this.aim.lerp(v,1-Math.exp(-dt*3.2)).normalize();this.g.worldToLocal(u.set(this.x+this.aim.x,this.y+this.aim.y,this.z+this.aim.z));this.hd.lookAt(this.x+this.aim.x,this.y+this.aim.y,this.z+this.aim.z);
    this.cd-=dt;if(this.w>0){this.w-=dt;const L=Math.min(30,d);G.fx.streak(ox+this.aim.x*L/2,oy+this.aim.y*L/2,oz+this.aim.z*L/2,this.aim.x*L,this.aim.y*L,this.aim.z*L,.03,4,.4,.15,.7);if(this.w<=0)this.n2=6;}
    else if(this.n2>0){if((this.sh-=dt)<=0){this.sh=.11;this.n2--;const s=.022*G.diff.spread,a=this.aim,x=a.x+rnd(-s,s),y=a.y+rnd(-s,s),z=a.z+rnd(-s,s),l=Math.hypot(x,y,z);G.shot({x:ox+a.x*3.4,y:oy+a.y*3.4,z:oz+a.z*3.4,dx:x/l,dy:y/l,dz:z/l,v:52,dmg:8,mine:false,col:[1,.3,.12],len:2.6,push:1.5});G.fx.muzzle(ox+a.x*3.4,oy+a.y*3.4,oz+a.z*3.4,a.x,a.y,a.z,1.6);G.sound('turretFire',this);if(!this.n2)this.cd=rnd(1.8,3.2)/G.diff.agg;}}
    else if(this.cd<=0){H.t=0;if(G.world.sees({x:ox+this.aim.x*3.5,z:oz+this.aim.z*3.5},oy+this.aim.y*3.5,p,p.y+1)){this.w=.55;G.sound('tele',this,.6);}else this.cd=.5;}}
  dispose(){this.g.traverse(o=>o.geometry?.dispose());}
}
