// Player and enemies.
import * as THREE from '../vendor/three.module.min.js';
import {clamp,damp,lerp,rnd,pick,angDiff,smooth} from './util.js';
import {pose,muzzle,SCALE,jointPos} from './robots.js';
import {SKIN} from './skins.js';
import {comedy,runGag} from './comedy.js';
import {P} from './fx.js';
import {coat,rebound,stunt} from './pressure.js';
import {initLimbs,hitLimb,jolt,react,sever,knock} from './combat.js';

export const GUNS=[
  {n:'Twin Hornets',d:'Machine pistols',mag:48,rate:.066,dmg:18,spread:.016,v:85,rel:1.0,snd:'smg',col:[1,.75,.3],kick:.25,res:240,max:336,len:1.6},
  {n:'Breaker',d:'Auto shotgun',mag:20,rate:.17,dmg:13,pel:10,spread:.08,v:75,rel:1.4,snd:'shotgun',col:[1,.6,.2],kick:.75,res:60,max:100,len:1.1,push:6,both:true},
  {n:'Thresher',d:'Minigun',mag:200,rate:.032,dmg:21,spread:.032,v:95,rel:1.9,snd:'rotary',col:[1,.8,.35],kick:.34,res:300,max:500,len:2.2,push:2,spin:true},
  {n:'Sunlance',d:'Rocket launcher',mag:4,rate:.6,dmg:170,spread:0,v:30,rel:1.7,snd:'rocket',col:[1,.5,.15],kick:1.2,res:8,max:16,rocket:4.8,len:1.2},
  {n:'Skewer',d:'Railgun',mag:5,rate:.75,dmg:520,spread:0,rel:1.6,snd:'rail',col:[.35,.85,1],kick:1.6,res:20,max:35,rail:true},
  {n:'Buzzkill',d:'Saw blade launcher',mag:10,rate:.24,dmg:130,spread:.01,v:27,rel:1.3,snd:'saw',col:[1,.6,.25],kick:.6,res:40,max:70,len:.5,push:5,saw:9},
  {n:'Yoink',d:'Gravity gun',hint:'Hold to grab, let go to throw',mag:12,rate:.3,rel:1.2,snd:'grav',col:[.7,.35,1],kick:.5,res:36,max:60,yoink:true},
  {n:'Event Horizon',d:'Black hole launcher',mag:1,rate:.5,dmg:0,spread:0,v:19,rel:1.6,snd:'rocket',col:[.8,.4,1],kick:1.3,res:5,max:9,len:.6,sp:'well',fuse:1.1},
  {n:'Turncoat',d:'Hacking darts',mag:6,rate:.3,dmg:5,spread:0,v:80,rel:1.1,snd:'dart',col:[.2,1,.45],kick:.2,res:24,max:36,len:.9,sp:'hack'},
  {n:'Disco Fever',d:'Party bombs',mag:2,rate:.5,dmg:0,spread:0,v:19,rel:1.4,snd:'pop',col:[1,.4,.9],kick:.8,res:8,max:14,len:.4,sp:'disco',gy:9}];

// what one slow-motion dive takes out of the focus bar. Shots that only just miss you put some back (js/main.js, bullets)
export const DIVE=.26;
// where in a reload the second press of R counts, 0 to 1
export const SNAP=[.5,.7];
const v=new THREE.Vector3(),u=new THREE.Vector3();
export class Player{
  constructor(G,s){this.G=G;this.r=G.bots.make('hero');Object.assign(this,{x:s.x,y:0,z:s.z,yaw:s.yaw,pitch:-.05,vx:0,vy:0,vz:0,hp:100,max:100,focus:1,cap:1,alive:true,rad:.42,h:1.9,gun:0,cd:0,side:0,rel:0,nades:3,ndcd:0,dive:null,tilt:0,tx:0,tz:1,inv:0,step:0,recL:0,recR:0,bloom:0,aim:new THREE.Vector3(0,0,1),aimPt:new THREE.Vector3(),hurtT:9,shock:0});
    this.own=GUNS.map((g,i)=>i<2);this.spinG=0;this.ammo=GUNS.map(g=>({m:g.mag,r:g.res||0}));this.mod={dmg:1,rate:1,mag:1,boom:1,speed:1,leech:0,focus:1,armor:1,pel:0,bounce:0,print:0};}
  give(i){const f=!this.own[i];this.own[i]=true;const g=GUNS[i];this.ammo[i].r=Math.min(g.max,this.ammo[i].r+(g.res||0)*(f?1:.5)|0);if(f)this.ammo[i].m=g.mag;return f;}
  magOf(i){return Math.round(GUNS[i].mag*this.mod.mag);}
  swap(i){if(!this.own[i]||i===this.gun)return;this.gun=i;this.rel=0;this.cd=.16;this.G.sound('reload');const g=GUNS[i];if(g.hint&&!this.hinted){this.hinted=true;this.G.say(g.hint);}}
  // R again on the mark finishes the reload at once and heats the magazine: harder shots until it is empty. Miss the mark and it jams for a moment, once
  snap(){const G=this.G,g=GUNS[this.gun],k=1-this.rel/g.rel;if(this.snapped||G.state!=='play')return;this.snapped=true;if(k>=SNAP[0]-.02&&k<=SNAP[1]+.02){this.rel=1e-6;G.stats.snaps=(G.stats.snaps||0)+1;this.hotGun=this.gun;this.hotN=-1;G.hotT=.5;G.sound('comboUp',null,.8,1);G.shake(.08);G.fx.light(this.x,this.y+1.5,this.z,0xffc060,60,.25,7);}else{this.rel+=g.rel*.22;this.jam=.5;G.sound('empty');}}
  reload(){const g=GUNS[this.gun],a=this.ammo[this.gun];if(this.rel>0){this.snap();return;}this.snapped=false;this.hotN=0;if(a.m>=this.magOf(this.gun)||(!g.inf&&a.r<=0))return;this.rel=g.rel;this.G.sound('reload');}
  startDive(ix,iz){if(this.G.space.on)return this.G.space.boost();if(this.dive||!this.alive)return;let l=Math.hypot(ix,iz);if(l<.2){ix=Math.sin(this.yaw);iz=Math.cos(this.yaw);l=1;}
    this.tx=ix/l;this.tz=iz/l;const s=8.4*this.mod.speed;this.vx=this.tx*s;this.vz=this.tz*s;this.vy=4.6;const paid=this.focus>=DIVE||this.mod.inf;if(paid&&!this.mod.inf)this.focus-=DIVE;this.dive={t:0,land:false,paid};/* no focus left: still a dodge, but at full speed */this.G.sound('dive');this.G.stats.dives++;}
  update(dt,rdt,I){
    const G=this.G,W=G.world;this.hurtT+=dt;this.inv=Math.max(0,this.inv-dt);
    const s=Math.sin(this.yaw),c=Math.cos(this.yaw);
    // I.mx: right, I.mz: forward
    if(G.space.on)G.space.drive(this,dt,I);else{
    const wx=s*I.mz-c*I.mx,wz=c*I.mz+s*I.mx;
    if(this.alive){
      if(this.dive){const d=this.dive;d.t+=dt;this.tilt=damp(this.tilt,d.up?0:1,d.up?9:13,dt);
        if(!d.land){if(this.y<=this.gy+.001&&d.t>.15&&this.vy<=0){d.land=true;d.t=0;G.sound('land');G.sound('slide');G.shake(.22);G.fx.smoke(this.x,.1,this.z,4,.9,.25);}}
        else if(this.slide(d,wx,wz,dt)){}else{const k=Math.exp(-4.2*dt);this.vx*=k;this.vz*=k;if(!d.up&&!d.edge&&(d.t>.5||d.t>.2&&Math.hypot(I.mx,I.mz)>.3))d.up=true;if(d.up&&this.tilt<.12){this.dive=null;}
          if(Math.random()<dt*40&&Math.hypot(this.vx,this.vz)>2)G.fx.sparks(this.x+this.tx*.5,.08,this.z+this.tz*.5,0,.3,0,3);}
      }else{this.tilt=damp(this.tilt,0,12,dt);const sp=(I.aim?3.1:5.7)*this.mod.speed*(I.mz<-.1?.86:1),k=this.y>this.gy+.05?3:13;this.vx=damp(this.vx,wx*sp,k,dt);this.vz=damp(this.vz,wz*sp,k,dt);
        const v2=Math.hypot(this.vx,this.vz);this.step+=v2*dt;if(this.step>1.75){this.step=0;G.sound('step');}}
    }else{this.vx*=Math.exp(-3*dt);this.vz*=Math.exp(-3*dt);this.tilt=damp(this.tilt,1,6,dt);}
    for(const q of W.vents){const dx=q.x-this.x,dz=q.z-this.z,d=Math.hypot(dx,dz);if(d<14&&d>1.2){const f=dt*34/(1+d*.35);this.vx+=dx/d*f;this.vz+=dz/d*f;}}
    if(!this.held)this.move(dt);}
    // weapons
    this.cd-=dt;this.ndcd-=dt;this.recL=damp(this.recL,0,14,dt);this.recR=damp(this.recR,0,14,dt);this.bloom=damp(this.bloom,0,7,dt);
    if(this.rel>0){this.rel-=dt;if(this.rel<=0){G.sound('reloadDone');const g=GUNS[this.gun],a=this.ammo[this.gun],n=this.magOf(this.gun)-a.m;if(g.inf)a.m+=n;else{const q=Math.min(n,a.r);a.m+=q;a.r-=q;}if(this.hotN===-1)this.hotN=a.m;}}
    const gn=GUNS[this.gun];if(this.mod.inf){this.ammo[this.gun].m=Math.max(1,this.ammo[this.gun].m);this.ammo[this.gun].r=gn.max;}
    const spinning=!!(I.fire&&this.alive&&gn.spin&&this.rel<=0);
    if(spinning!==!!this.spinning){G.sound(spinning?'spinUp':'spinDown');this.spinning=spinning;}
    this.spinG=damp(this.spinG,spinning?1:0,I.fire?4:2,dt);this.spinA=(this.spinA||0)+dt*(gn.spin?this.spinG*42:gn.saw?14:gn.sp?3:0);
    if(G.ars.held||this.alive&&gn.yoink)G.ars.yoink(this,I,dt,this.ammo[this.gun]);else if(this.alive&&I.fire&&this.cd<=0&&this.rel<=0)this.fire(I);
    if(this.alive&&I.nade&&this.ndcd<=0&&this.nades>0){this.nades--;this.ndcd=.5;I.nade=false;const o=v.set(this.x-c*.3,this.y+1.5,this.z+s*.3);u.copy(this.aim);G.nade(o.x,o.y,o.z,u.x*15+this.vx*.4,u.y*15+3.2,u.z*15+this.vz*.4);G.sound('nadeThrow');}
    if(this.alive&&I.shock&&this.shock<=0&&this.focus>=.45){I.shock=false;this.focus-=.45;this.shock=1;G.shockwave(this.x,this.y,this.z);}this.shock-=dt;
    if(this.alive&&this.hurtT>4&&this.hp<35)this.hp=Math.min(35,this.hp+dt*9);
    if(this.alive&&this.y<.3&&W.inPool(this.x,this.z)){this.burn=(this.burn||0)-dt;if(this.burn<0){this.burn=.3;this.hurt(9,this.x,this.z);G.fx.sparks(this.x,.3,this.z,0,1,0,14,[1,.4,.1],5);}}
  }
  // rocket slide: keep Space held as you land from a dive and the boots light. You steer and shoot on your back, and whoever is in the way goes flying
  slide(d,wx,wz,dt){const G=this.G,fx=G.fx;if(!G.keys.Space||d.edge||d.up||this.focus<=0||!(d.jet||d.t<.3&&this.focus>.08)){if(d.jet){d.jet=false;d.up=true;}return false;}
    if(!d.jet){d.jet=true;d.hit=new Set();G.sound('rocket');G.kick=.7;G.shake(.25);fx.add(P.RING,this.x,this.y+.15,this.z,0,0,0,.35,.3,3,3,1.2,.4,.9);}
    d.t=Math.max(d.t,.36);this.focus=Math.max(0,this.focus-dt*.24);this.tilt=damp(this.tilt,1,13,dt);
    const l=Math.hypot(wx,wz);if(l>.3){const k=1-Math.exp(-4.5*dt);this.tx+=(wx/l-this.tx)*k;this.tz+=(wz/l-this.tz)*k;const q=Math.hypot(this.tx,this.tz)||1;this.tx/=q;this.tz/=q;}
    const sp=13*this.mod.speed;this.vx=damp(this.vx,this.tx*sp,9,dt);this.vz=damp(this.vz,this.tz*sp,9,dt);
    for(let i=0;i<2;i++)fx.add(P.FIRE,this.x-this.tx*(1.1+i*.2),this.y+.2,this.z-this.tz*(1.1+i*.2),-this.tx*3+rnd(-.5,.5),rnd(0,.5),-this.tz*3+rnd(-.5,.5),rnd(.1,.2),.15,.24,2.4,2.4,2.4,.8,-1,2);
    if(Math.random()<dt*70)fx.sparks(this.x,this.y+.06,this.z,-this.tx,.35,-this.tz,3,[1,.7,.3],8);if(Math.random()<dt*24)fx.smoke(this.x-this.tx,this.y+.2,this.z-this.tz,1,.8,.2);if(Math.random()<dt*12)fx.light(this.x-this.tx,this.y+.4,this.z-this.tz,0xff9a40,40,.16,9);
    for(const e of G.enemies)if(e.alive&&!e.out&&!e.boss&&!e.t.fly&&!d.hit.has(e)&&e.y<this.y+1.2&&Math.hypot(e.x-this.x,e.z-this.z)<e.rad+.85){d.hit.add(e);const big=e.t.smash;e.hurt(big?70:95,this.tx*58,20,this.tz*58);if(e.alive)knock(e,this.tx,this.tz,46);if(d.hit.size===2)stunt(G,'Running the line');G.sound('punchHit');G.sound('clank',e);G.shake(.3);G.freeze(.045,true);fx.sparks(e.x,e.y+.5,e.z,this.tx,.8,this.tz,16,[1,.8,.4],9);if(big){this.vx*=.6;this.vz*=.6;}}
    return true;}
  move(dt){const W=this.G.world,n=Math.max(1,Math.ceil(Math.hypot(this.vx,this.vz)*dt/.3)),low=this.tilt>.5;
    const smash=c=>{const p=c.prop;if(!p)rebound(this,c);if(!p||!this.dive)return false;const sp=Math.hypot(this.vx,this.vz);if(sp<4)return false;if(p.t==='window'||p.t==='glass')stunt(this.G,'Through the glass');if(p.t==='window'||p.t==='glass'||p.t==='crate'||p.t==='small'||p.t==='console'||p.t==='block'||p.t==='ammobox'||p.t==='pipe'){W.hurt(p,999,this.vx*.9,2,this.vz*.9);this.G.shake(.18);if(p.t!=='glass'){this.vx*=.93;this.vz*=.93;}return true;}return false;};
    for(let i=0;i<n;i++){this.x+=this.vx*dt/n;this.z+=this.vz*dt/n;W.push(this,this.rad,low?.9:this.h,this.dive?.35:.66,smash);}
    this.vy-=(this.dive?10.5:18)*(W.zones?.some(z=>Math.hypot(z.x-this.x,z.z-this.z)<z.r)?.3:1)*dt;this.y+=this.vy*dt;this.gy=W.ground(this.x,this.z,.28,this.y+.66);if(this.y<=this.gy){if(this.gy-this.y>.05&&!this.dive)this.y=damp(this.y,this.gy,18,dt);else this.y=this.gy;if(this.vy<0)this.vy=0;if(this.gy-this.y>.7)this.y=this.gy;}
    const rm=W.roomAt(this.x,this.z);if(rm){this.okX=this.x;this.okZ=this.z;this.lostT=0;}else if((this.lostT=(this.lostT||0)+dt)>1.2&&this.okX!==undefined){this.x=this.okX;this.z=this.okZ;this.y=0;this.lostT=0;}if(rm&&this.y+2>rm.h){this.y=rm.h-2;this.vy=Math.min(0,this.vy);}}
  fire(I){const G=this.G,g=GUNS[this.gun],a=this.ammo[this.gun];if(a.m<=0){if(a.r<=0){const q=[2,0,1,5,4,3,8,9,7,6].find(q=>this.own[q]&&(this.ammo[q].m||this.ammo[q].r));if(q!==undefined){G.sound('empty');this.cd=.25;this.swap(q);}else{this.cd=.42;G.punch(this);}}else this.reload();return;}
    this.heat=Math.min(1.25,(this.heat||0)+[.022,.15,.02][this.gun]||0);a.m--;const hot=this.hotN>0&&this.hotGun===this.gun?1.35:1;if(hot>1)this.hotN--;this.cd=g.rate/this.mod.rate*(g.spin?1+3.5*(1-this.spinG)**2:1);this.side^=1;const sd=this.side?'R':'L';this.pose(0);muzzle(this.r,sd,v);
    // stop shots starting on the far side of cover
    const ch=this.y+(this.tilt>.5?.5:1.45),dx=v.x-this.x,dy=v.y-ch,dz=v.z-this.z,l=Math.hypot(dx,dy,dz)||1;const h=G.world.ray(this.x,ch,this.z,dx/l,dy/l,dz/l,l);if(h.c)v.set(this.x+dx/l*(h.t-.05),ch+dy/l*(h.t-.05),this.z+dz/l*(h.t-.05));
    u.copy(this.aimPt).sub(v).normalize();if(g.rail)G.ars.rail(this,v,u,g.dmg*this.mod.dmg*hot);else{const n=(g.pel||1)+(g.pel?this.mod.pel*3:0),sp=g.spread*(I.aim?.45:1)*(1+this.bloom*.7);
    for(let i=0;i<n;i++){const X=u.x+rnd(-sp,sp),Y=u.y+rnd(-sp,sp),Z=u.z+rnd(-sp,sp),q=Math.hypot(X,Y,Z);G.shot({x:v.x,y:v.y,z:v.z,dx:X/q,dy:Y/q,dz:Z/q,v:g.v*rnd(.95,1.05),dmg:g.dmg*this.mod.dmg*hot,salvo:g.pel?G.stats.shots+1:0,gun:this.gun,hot:hot>1,mine:true,col:hot>1?[1.5,.62,.12]:g.col,len:g.len,rocket:g.rocket&&g.rocket*Math.sqrt(this.mod.boom),push:g.push||1.2,bounce:(g.saw||0)+this.mod.bounce,saw:g.saw&&new Set(),sp:g.sp,fuse:g.fuse,gy:g.gy});}G.stats.shots+=n-1;}
    const uses=G.stats.uses??={};uses[this.gun]=(uses[this.gun]||0)+g.rate;G.stats.shots++;this['rec'+sd]=Math.min(1.3,g.kick*1.1);if(g.both)this.recL=this.recR=1;this.bloom=Math.min(2,this.bloom+.25);
    G.fx.muzzle(v.x,v.y,v.z,u.x,u.y,u.z,.3+g.kick*.3,g.col);
    G.fx.light(v.x,v.y+.2,v.z,new THREE.Color(...g.col),10+g.kick*16,.07,9);G.sound(g.sp==='well'?'holeFire':g.snd);G.shake(g.kick*.13);G.recoil(g.kick);if(g.kick>.45){const q=g.kick*(this.dive?.5:1.25);this.vx-=u.x*q;this.vz-=u.z*q;}
    if(!g.rocket&&!g.rail&&!g.sp&&!g.saw)G.casing(v.x-u.x*.4,v.y,v.z-u.z*.4,this.yaw);if(a.m<=0)this.reload();}
  hurt(d,x,z){if(!this.alive||this.inv>0||this.G.state!=='play')return;const G=this.G;d*=this.mod.armor*G.diff.taken*(this.calm>0?Math.max(.08,1-this.calm/4):1)*(this.dive&&!this.dive.land?.45:1);this.hp-=d;this.hurtT=0;G.hurtFx(d,x,z);if(this.mod.god&&this.hp<1)this.hp=1;if(this.hp<=0)G.grudge.hit(x,z);if(this.hp<=0&&!G.edge.try(x,z)){this.hp=0;this.alive=false;G.ars.drop();this.vx+=(this.x-x)*.5;this.tx=this.x-x;this.tz=this.z-z;G.die();}}
  pose(dt){const H=this.r.hide;this.r.gun=this.gun;for(let i=0;i<GUNS.length;i++)for(const n of['L','R']){H['g'+i+n]=H['x'+i+n]=i!==this.gun;const b=this.r.o['b'+i+n];if(b){H['b'+i+n]=i!==this.gun;b.rotation[i===5?'z':'y']=this.spinA||0;}}const q=this.st||(this.st={aim:this.aim});Object.assign(q,{x:this.x,y:this.y,z:this.z,yaw:this.yaw,vx:this.vx,vz:this.vz,tilt:this.tilt,tx:this.tx,tz:this.tz,air:this.y>(this.gy||0)+.1,recL:this.recL,recR:this.recR,recoil:this.bloom*.4+(this.recL+this.recR)*.7,prone:this.dive?.land,relaxed:!!this.relaxed,crouch:this.fold>0?this.fold*1.55:this.rel>0?.12:0});pose(this.r,q,dt);if(this.fold>0){const o=this.r.o,f=this.fold;o.torso.rotation.x+=f*.55;if(o.head)o.head.rotation.x+=f*.45;}this.G.boot?.pose(this.r);this.r.root.updateMatrixWorld(true);if(dt>0)this.barrels(dt);}
  // barrels glow after long bursts and smoke as they cool
  barrels(dt){const G=this.G;this.heat=Math.max(0,(this.heat||0)-dt*(this.heat>1?.3:.22));if(this.gun>2||this.heat<.28||!this.alive)return;const k=clamp((this.heat-.28)/.72,0,1),L=[.3,.34,.52][this.gun],o=this.r.o;
    for(const n of['L','R']){const j=o['g'+this.gun+n];if(!j)continue;const m=muzzle(this.r,n,v),e=j.matrixWorld.elements,q=Math.hypot(e[4],e[5],e[6])||1,x=e[4]/q,y=e[5]/q,z=e[6]/q; // the gun points along its own -y
      if(this.gun)G.fx.streak(m.x+x*L*.72,m.y+y*L*.72,m.z+z*L*.72,x*L*1.3,y*L*1.3,z*L*1.3,.035,3.4*k,.75*k*k,.12*k*k*k,.8);
      if(Math.random()<dt*9*k)G.fx.add(P.SMOKE,m.x,m.y+.03,m.z,rnd(-.1,.1),rnd(.5,.9),rnd(-.1,.1),rnd(.8,1.5),.03,.26,.4,.4,.42,.22*k,-.3,.8);}}
}

// gap: between shots, wind: warning time, cool: pause between bursts
export const TYPE={
  trooper:{hp:60,sp:3.7,rad:.42,h:1.98,far:14,near:5,burst:5,gap:.12,dmg:7,cool:[1.1,2.2],wind:.36,spread:.055,v:26,pts:100,col:[1,.28,.1]},
  hunter:{hp:95,sp:4.8,rad:.42,h:2,far:8,near:3,burst:1,pel:7,gap:.1,dmg:6,cool:[1.2,2],wind:.42,spread:.1,v:23,pts:180,col:[1,.6,.12]},
  reaper:{hp:85,sp:6.6,rad:.42,h:2.05,far:0,near:0,dmg:17,cool:[.6,1.1],melee:2.3,leap:[4,10],pts:220},
  heavy:{hp:380,sp:2,rad:.78,h:2.8,far:16,near:4,burst:18,gap:.08,dmg:6,cool:[1.5,2.4],wind:.8,spread:.08,v:25,pts:500,col:[1,.3,.1],smash:1},
  crusher:{hp:340,sp:3.7,rad:.85,h:2.9,far:0,near:0,dmg:24,cool:[1,1.7],melee:3,pts:700,smash:1,leap:[5,12],slam:18},
  grinder:{hp:230,sp:4.6,rad:.8,h:2.5,far:0,near:0,dmg:26,pts:650,smash:1,charge:1,col:[1,.4,.1]},
  wasp:{hp:170,sp:5.2,rad:1,h:1,far:16,near:7,burst:9,gap:.08,dmg:6,cool:[1.3,2.3],wind:.5,spread:.07,v:27,pts:800,col:[1,.45,.12],fly:1,miss:.4},
  marauder:{hp:2300,sp:2.5,rad:1.5,h:4.6,far:16,near:7,burst:14,gap:.13,dmg:9,cool:[.9,1.6],wind:.7,spread:.045,v:30,pts:5000,col:[1,.55,.2],smash:1,twin:1,slam:22,boss:'Marauder'},
  foreman:{hp:2400,sp:2.9,rad:1.2,h:4.4,far:15,near:0,burst:3,gap:.45,dmg:24,cool:[1.2,2],wind:.7,spread:.04,v:17,pts:6000,col:[1,.4,.1],smash:1,melee:3.6,rocket:2.8,boss:'The Foreman'},
  dread:{hp:4600,sp:1.7,rad:2,h:6,far:18,near:7,burst:44,gap:.055,dmg:6,cool:[.8,1.4],wind:.9,spread:.07,v:28,pts:20000,col:[1,.15,.25],smash:1,slam:26,boss:'Dreadnought'}};
// hit spheres: [joint,x,y,z,radius,part,damage multiplier]
const SH=[['shL',0,-.25,0,.22,0,.6],['shR',0,-.25,0,.22,0,.6]];
export const HS={
  heavy:[['torso',0,.2,-.05,.46,0,1],['pelvis',0,-.15,0,.4,0,1],['head',0,.05,-.05,.19,0,2,1],['faR',0,-.5,0,.25,'gun',.4],['faL',0,-.5,0,.26,0,.5],...SH],
  crusher:[['torso',0,.3,-.02,.48,0,.9],['pelvis',0,-.15,0,.36,0,1],['head',0,.05,.1,.19,0,2.2,1],['faL',0,-.5,0,.3,0,.5],['faR',0,-.5,0,.3,0,.5],...SH],
  grinder:[['body',0,0,0,1.1,0,.8],['body',0,1.3,0,.44,0,1.9,1]],
  wasp:[['body',0,0,.5,.55,0,1],['body',0,0,-.6,.45,0,1],['body',0,-.15,1.2,.36,0,1.4],['wL',0,-.15,0,.52,'rotL',.5],['wR',0,-.15,0,.52,'rotR',.5]],
  foreman:[['torso',0,.2,.05,.42,0,.55],['pelvis',0,-.15,0,.36,0,.55],['head',0,.06,0,.2,0,1.3,1],['tank',-.12,.45,-.28,.3,'tank',.3],['tank',.2,.45,-.28,.3,'tank',.3],['faL',0,-.35,0,.28,'saw',.3],['saw',0,0,0,.3,'saw',.3],['faR',0,-.25,0,.24,'cannon',.3],['faR',0,-.65,0,.24,'cannon',.3],...SH],
  marauder:[['torso',0,.22,.35,.36,0,.7],['torso',0,.25,-.1,.42,0,.7],['torso',0,.25,-.5,.3,0,.9],['torso',.6,.28,-.1,.26,0,.5],['torso',-.6,.28,-.1,.26,0,.5],['pelvis',0,0,0,.28,0,.9],['pack',-.14,.1,0,.2,'pack',.3],['pack',.14,.1,0,.2,'pack',.3],['gunL',0,0,.3,.17,'gunL',.3],['gunL',0,0,.75,.15,'gunL',.3],['gunR',0,0,.3,.17,'gunR',.3],['gunR',0,0,.75,.15,'gunR',.3],['thL',.05,-.25,.15,.26,0,.5],['thR',-.05,-.25,.15,.26,0,.5],...SH],
  dread:[['plL',0,-.05,0,.5,'plateL',.04],['plR',0,-.05,0,.5,'plateR',.04],['core',0,0,.06,.34,'core',1],['turret',0,.8,-.3,.85,0,.1],['body',0,0,0,.85,0,.1],['head',0,0,0,.36,'head',.15],['gunR',0,-.1,.1,.5,'gatling',.1],['gunR',0,-.3,1.5,.36,'gatling',.1],['gunL',0,-.1,0,.5,'rockets',.1],['gunL',.15,-.4,1.4,.6,'rockets',.1]]};
export const PART={
  heavy:{gun:{hp:120,j:['faR'],nm:'gun'}},wasp:{rotL:{hp:70,j:['wL','rL']},rotR:{hp:70,j:['wR','rR']}},
  foreman:{tank:{hp:380,j:['tank'],nm:'Fuel tank',boom:1},saw:{hp:480,j:['faL','saw'],nm:'Saw arm'},cannon:{hp:480,j:['faR'],nm:'Cannon arm'}},
  marauder:{gunL:{hp:420,j:['gunL'],nm:'Left cannon'},gunR:{hp:420,j:['gunR'],nm:'Right cannon'},pack:{hp:420,j:['pack'],nm:'Missile pack'}},
  dread:{plateL:{hp:560,j:['plL'],nm:'Left plate'},plateR:{hp:560,j:['plR'],nm:'Right plate'},gatling:{hp:720,j:['gunR'],nm:'Gatling gun'},rockets:{hp:720,j:['gunL'],nm:'Rocket pod'},head:{hp:620,j:['head'],nm:'Head laser'}}};
const A={x:0,z:0,d:0},B={x:0,z:0},GRAB=/^(crate|small|barrel|ammobox|console)$/;
export class Enemy{
  constructor(G,n,x,z,o={}){const t=this.t=TYPE[n];this.G=G;this.n=n;const r=this.r=G.bots.make(n);Object.assign(this,{x,z,y:o.drop??0,yaw:o.yaw??rnd(6.28),vx:0,vy:0,vz:0,hp:t.hp*(o.hp||1)*G.diff.hp,rad:t.rad,h:t.h,alive:true,state:o.idle?'idle':'fight',cd:rnd(.3,1.4),shots:0,wind:0,str:pick([-1,1]),strT:rnd(2),think:rnd(.25),los:false,aim:new THREE.Vector3(0,0,1),tilt:0,tx:0,tz:1,stun:0,fh:rnd(3.2,5),rec:0,ice:0,zap:0,sd:0,swing:0,lc:rnd(1,4)});this.max=this.hp;this.fa=rnd(6.28);if(o.drop)this.drop=true;if(t.fly){this.y=o.drop??this.fh;}
    this.boss=!!t.boss;const P=this.parts={},q=PART[n];for(const k in q)P[k]={...q[k],k,max:q[k].hp*(this.boss?G.diff.hp:1),hp:q[k].hp*(this.boss?G.diff.hp:1)};this.hs=HS[n]?.map(h=>({j:h[0],o:h,p:new THREE.Vector3(),r:h[4]*SCALE[n],part:h[5]?P[h[5]]||h[5]:null,m:h[6],head:h[7]}))||null;
    if(r.k.kind==='walker')r.k.d.legs.forEach((L,i)=>{const pt=P['leg'+i]={k:'leg',hp:n==='dread'?460*G.diff.hp:9e9,j:['u'+i,'l'+i],nm:'Leg'};pt.max=pt.hp;const B=.3;for(const[j,y]of[['u'+i,-.35],['u'+i,-.8],['l'+i,-.35],['l'+i,-.8]])this.hs.push({j,o:[j,0,y*1.3,0],p:new THREE.Vector3(),r:B*SCALE[n],part:pt,m:.06});});
    this.hsOk=false;this.cr=0;this.crT=0;this.ordT=0;this.lq=rnd(.5,3);initLimbs(this);}
  get low(){return this.crawl||this.down>.3;}
  get cy(){return this.y+(this.t.fly?0:this.low?.4:this.h*.56);}
  alert(){if(this.state==='idle'){this.G.sound('alert',this);this.state='fight';this.cd=rnd(.25,.9);this.G.fx.add(P.GLOW,this.x,this.y+this.h+.3,this.z,0,.6,0,.4,.22,.05,8,1.4,.3);}}
  has(k){return!this.parts[k]||this.parts[k].hp>0;}
  update(dt){if(this.G.space.enemy(this,dt))return;const G=this.G,W=G.world,t=this.t,r=this.r;let p=G.player;this.rec=damp(this.rec,0,12,dt);r.tint=this.lead?[2.1,.62,.5]:null;if(this.alive)coat(this,dt);
    if(r.stepped&&!t.smash){r.stepped=false;if(this.alive&&!this.crawl&&!t.fly&&!t.charge)G.sound('stepFoe',this);}
    if(r.stepped&&t.smash&&this.alive){r.stepped=false;const k=this.boss?1.2:.5;G.sound(this.boss?'stepBoss':'land',this,k);if(this.boss){G.shake(.1,this);G.fx.smoke(this.x+rnd(-1,1),.1,this.z+rnd(-1,1),2,1.1,.25);}}
    if(this.held){if(Math.random()<dt*12)G.fx.sparks(this.x,this.cy,this.z,0,0,0,2,[.7,.4,1],4);return;}
    if(this.hack>0&&this.alive){this.hack-=dt;this.foeT-=dt;r.tint=[.45,1.7,.7];p=G.ars.foe(this);if(Math.random()<dt*9)G.fx.add(P.GLOW,this.x+rnd(-.4,.4),this.y+this.h+.2,this.z+rnd(-.4,.4),0,1,0,.5,.09,.02,.5,8,2);if(this.hack<=0){G.explode(this.x,this.cy,this.z,2.4,60,[.3,1,.5],this);G.kill(this,rnd(-20,20),8,rnd(-20,20),'hack');return;}}else if(this.goal?.alive)p=this.goal; // turrets and walls, see js/turrets.js
    if(this.groove>0&&!this.com&&this.alive){this.groove-=dt;const b=G.time*8.4+(t.smash?0:this.fa*.1);this.vx=this.vz=0;this.wind=this.shots=this.dash=this.rev=0;this.twist=Math.sin(b)*.7;this.yaw+=Math.sin(b*.5)*dt*5;this.tilt=.12*Math.abs(Math.sin(b));this.tx=Math.sin(b*.5);this.tz=Math.cos(b*.5);this.flail=Math.sin(b*.25)>0;if(!t.fly){const g=W.ground(this.x,this.z,.3,this.y+.4);this.y=g+Math.abs(Math.sin(b))*.28;}r.tint=[[1.5,.6,1.2],[.6,1.3,1.6],[1.6,1.4,.5],[.7,1.6,.7]][Math.floor(G.time*4+this.fa)%4];if(this.groove<=0){this.flail=false;this.twist=0;this.tilt=0;}return;}
    if(!this.boss&&!this.ice)for(const q of W.vents){const dx=q.x-this.x,dz=q.z-this.z,d=Math.hypot(dx,dz);if(d<13){const f=dt*(t.smash?75:150)/(1+d*.3);this.vx+=dx/d*f;this.vz+=dz/d*f;this.alert();this.stun=Math.max(this.stun,.3);if(d<1.5+this.rad*.4||this.out)this.out=true;}}
    if(this.out){this.ot=(this.ot||0)+dt;if(!this.com&&!this.ob){this.ob=1;}this.vx*=1+dt;this.vz*=1+dt;this.x+=this.vx*dt;this.z+=this.vz*dt;this.y+=dt*1.2;this.tilt=damp(this.tilt,1,5,dt);this.tx=this.vx;this.tz=this.vz;this.flail=true;if(this.ot>1.3){if(this.alive)G.kill(this,0,0,0,'space');else{this.gone=true;G.stats.space++;}}return;}
    if(this.com){runGag(this,dt);return;}
    if(this.ice>0){this.ice-=dt;r.tint=[.5,1.3,2.1];this.vx=this.vz=0;if(!this.alive)G.shatter(this);if(this.y>0&&!t.fly){this.vy-=18*dt;this.y=Math.max(W.ground(this.x,this.z,.3,this.y+.3),this.y+this.vy*dt);}if(Math.random()<dt*6)G.fx.add(P.SMOKE,this.x+rnd(-.5,.5),this.y+rnd(.1,this.h),this.z+rnd(-.5,.5),0,-.5,0,.8,.2,.4,.6,.8,.9,.25);return;}
    if(this.topple!==undefined){ // flung corpse: flies, lands, then bursts apart
      this.topple-=dt;this.tilt=damp(this.tilt,1,11,dt);this.vy-=15*dt;this.y+=this.vy*dt;const g=W.ground(this.x,this.z,.2,this.y+.4);if(this.y<g){this.y=g;this.vy*=-.2;const k=Math.exp(-5*dt);this.vx*=k;this.vz*=k;}this.x+=this.vx*dt;this.z+=this.vz*dt;
      const hit=W.push(this,.35,1,.3,c=>{if(c.prop&&Math.hypot(this.vx,this.vz)>3&&(c.prop.t!=='container')){W.hurt(c.prop,60,this.vx,1,this.vz);return true;}return false;});
      if(this.y<.25&&W.inPool(this.x,this.z)){comedy(this,'melt');return;}
      if(Math.random()<dt*25)G.fx.sparks(this.x,this.y+.6,this.z,0,.5,0,3,[.6,.8,1],4);if(this.topple<=0||hit)G.shatter(this);return;}
    if(!this.boss&&!t.fly&&this.y<.25&&!this.drop&&W.inPool(this.x,this.z)){G.kill(this,0,0,0,'melt');return;}
    // gravity wells: float helplessly, then drop
    if(!this.boss&&W.zones)for(const z of W.zones)if(Math.hypot(this.x-z.x,this.z-z.z)<z.r){this.float=.25;if(!this.fl){this.fl=1;}}
    if(this.float>0){this.float-=dt;this.flail=true;this.vy=damp(this.vy,this.y>3.4?-.4:2.4,3,dt);this.y+=this.vy*dt;this.spin=(this.spin||0)+dt*(1+this.fa*.3);this.tilt=damp(this.tilt,.55+.3*Math.sin(G.time*2+this.fa),2,dt);this.x+=this.vx*dt;this.z+=this.vz*dt;this.vx*=1-dt;this.vz*=1-dt;W.push(this,this.rad,this.h,.4);if(this.float<=0){this.drop=true;this.fell=this.y;this.flail=false;this.fl=0;this.spin=0;this.tilt=0;}return;}
    const dx=p.x-this.x,dz=p.z-this.z,d=Math.hypot(dx,dz)||.01;
    if(this.drop){this.vy-=20*dt;this.y+=this.vy*dt;const g=t.fly?this.fh:W.ground(this.x,this.z,.3,this.y+.3);if(this.y<=g){this.y=g;this.drop=false;this.vy=0;if(!t.fly){const k=this.boss?2.4:t.smash?1.5:1;G.sound('land',this,1.1*k);G.shake(.14*k*k,this);G.fx.smoke(this.x,g+.1,this.z,5*k,1.1*k,.3);G.fx.add(P.RING,this.x,g+.1,this.z,0,0,0,.35,.3,2*k,3,1,.3,.8);if(this.fell){const f=this.fell;this.fell=0;this.hurt(40+f*25,0,1,0);this.stun=1;}if(t.smash)this.smashNear(this.rad+.7);}}return;}
    // anything that ends up outside the walls is lost to space, so a mission can always be finished
    if(!W.roomAt(this.x,this.z)){if((this.lostT=(this.lostT||0)+dt)>(this.boss?1:3)){if(this.boss){const g=G.player;this.x=g.x+3;this.z=g.z;this.lostT=0;}else{G.kill(this,0,0,0,'space');return;}}}else this.lostT=0;
    if(react(this,dt))return;if(this.crawl){this.tilt=damp(this.tilt,.93,7,dt);this.tx=Math.sin(this.yaw);this.tz=Math.cos(this.yaw);}
    this.cr=damp(this.cr,this.crawl?0:this.crT,9,dt);this.h=this.crawl?.8:t.h*(1-.15*this.cr);
    this.stun-=dt;if(this.zap>0){this.zap-=dt;this.flail=true;this.stun=.2;this.twist=rnd(-.5,.5);if(Math.random()<dt*22)G.fx.sparks(this.x+rnd(-.4,.4),this.y+rnd(.4,this.h),this.z+rnd(-.4,.4),0,0,0,3,[.5,.8,1],4);r.flash=Math.random()<.3?.6:r.flash;if(this.zap<=0){this.flail=false;this.twist=0;}this.vx*=.9;this.vz*=.9;return;}
    if(this.state==='idle'){this.think-=dt;if(this.think<0){this.think=.25;if(d<15&&W.sees(this,this.cy,p,p.y+1.2)&&(d<4||Math.abs(angDiff(Math.atan2(dx,dz),this.yaw))<1.15))G.alertAll();}return;}
    this.think-=dt;if(this.think<=0){this.think=rnd(.15,.28);this.los=p.alive&&W.sees(this,this.y+(t.fly?0:this.crawl?.5:Math.min(this.h*.75,2.6)),p,p.y+(p.tilt>.5?.4:1.25));}
    const ay=p.y+(p.tilt>.5?.35:1.15);
    if(this.air){ // leaping
      this.vy-=16*dt;this.y+=this.vy*dt;this.x+=this.vx*dt;this.z+=this.vz*dt;W.push(this,this.rad*.8,this.h,.5,c=>{const q=c.prop;if(q&&!q.armor&&q.t!=='window'&&q.hp<200){W.hurt(q,200,this.vx,2,this.vz);return true;}return false;});const g=W.ground(this.x,this.z,.3,this.y+.4);
      if(this.vy<0&&this.y<=g){this.y=g;this.air=false;this.vx*=.2;this.vz*=.2;this.cd=rnd(.5,1);if(t.slam){const R=this.boss?6:3.6;this.slam(R,t.slam);}else{G.sound('land',this);if(d<2.2){p.hurt(t.dmg,this.x,this.z);this.swing=1;}}}
      return;}
    let mx=0,mz=0,sp=t.sp*(this.stun>0?.15:1)*G.diff.sp;if(r.lost)sp*=1-.75*r.lost/r.k.d.legs.length;
    if(this.crawl)sp=Math.min(1.7,sp*.36);
    this.strT-=dt;if(this.strT<0){this.strT=rnd(.8,2.4);this.str=pick([-1,1,1,-1,0]);}
    const hunt=t.charge||t.melee&&(!t.rocket||!this.has('cannon')||d<9&&this.has('saw'))||this.disarmed;
    const od=this.pack?this.pack(dt,d,dx,dz):(this.ord||this.panic>0)&&!(this.stun>0)?G.sq.steer(this,dt,d,B):null;if(!this.ord){this.crT=0;if(!(this.panic>0))this.hold=false;}const lift=t.slam&&!this.boss&&this.lug(dt,d,dx,dz);
    if(lift){mx=B.x;mz=B.z;}else if(od){mx=od.x;mz=od.z;if(this.panic>0)sp*=1.35;else if(this.ord?.k==='flank')sp*=1.25;}else if(t.charge&&this.dash>0){this.dash-=dt;mx=this.dx;mz=this.dz;sp=14;}
    else if(t.charge&&this.rev>0){this.rev-=dt;this.dx=dx/d;this.dz=dz/d;if(Math.random()<dt*50)G.fx.sparks(this.x-dx/d*.9,.1,this.z-dz/d*.9,-dx/d,.5,-dz/d,3,undefined,8);if(this.rev<=0){this.dash=1.5;this.hitP=false;G.sound('dive');}}
    else if(hunt){if(d<5&&this.los){mx=dx/d;mz=dz/d;}else{W.toward(this.x,this.z,A);mx=A.x;mz=A.z;}if(this.swing>0&&d<2){mx=mz=0;}if(!t.charge){const w=Math.sin(G.time*4+this.fa)*.4;mx+=-mz*w;mz+=mx*w;}}
    else if(this.los&&d<t.far){const s=this.str*.8;mx=-dz/d*s;mz=dx/d*s;if(d<t.near){mx-=dx/d;mz-=dz/d;}else if(d>t.far*.7){mx+=dx/d*.5;mz+=dz/d*.5;}if(this.shots>0||this.wind>0){const k=this.n==='trooper'||t.fly?.6:.35;mx*=k;mz*=k;}}
    else if(t.fly){mx=dx/d;mz=dz/d;}else{W.toward(this.x,this.z,A);mx=A.x;mz=A.z;}
    if(!this.dash||this.dash<=0)for(const e of G.enemies){if(e===this||!e.alive||e.t.fly!==t.fly)continue;const ex=this.x-e.x,ez=this.z-e.z,q=ex*ex+ez*ez,R=this.rad+e.rad+.35;if(q<R*R&&q>1e-4){const l=Math.sqrt(q);mx+=ex/l*(R-l)*3;mz+=ez/l*(R-l)*3;}}
    for(const n of G.nades)if(!n.foe){const ex=this.x-n.x,ez=this.z-n.z,q=Math.hypot(ex,ez);if(q<4&&q>.1&&!t.smash){mx+=ex/q*2;mz+=ez/q*2;}}
    const l=Math.hypot(mx,mz);if(l>1){mx/=l;mz/=l;}const k=this.stun>0?3:t.charge?(this.dash>0?9:3.5):7;
    this.vx=damp(this.vx,mx*sp,k,dt);this.vz=damp(this.vz,mz*sp,k,dt);
    const n=Math.max(1,Math.ceil(Math.hypot(this.vx,this.vz)*dt/.35));let bump=false,wall=false;
    for(let i=0;i<n;i++){this.x+=this.vx*dt/n;this.z+=this.vz*dt/n;
      bump=W.push(this,this.rad,this.h,t.fly?.2:.66,c=>{const q=c.prop;if(!q){wall=true;return false;}if(q===this.gq)return false;if(q.armor||q.t==='window')return false;if(this.dash>0){W.hurt(q,400,this.vx*.8,3,this.vz*.8);this.dash-=.04;G.shake(.1,this);return true;}if(t.smash){W.hurt(q,dt*(this.boss?900:300),this.vx*2,1,this.vz*2);return q.def.hp<60;}if(q.t==='glass'){W.hurt(q,99,this.vx,0,this.vz);return true;}return false;})||bump;}
    if(this.dash>0){if(!this.hitP&&d<1.7+this.rad*.3&&p.y<1.6){this.hitP=true;p.hurt(t.dmg,this.x,this.z);p.vx+=this.dx*9;p.vz+=this.dz*9;G.shake(.5);}for(const e of G.enemies)if(e!==this&&e.alive&&!e.boss&&!e.t.fly&&Math.hypot(e.x-this.x,e.z-this.z)<this.rad+e.rad){e.hurt(130,this.dx*50,9,this.dz*50);}
      if(wall&&bump){this.dash=0;this.stun=1.5;this.vx*=-.5;this.vz*=-.5;G.sound('boom',this,.5);G.shake(.3,this);G.fx.sparks(this.x+this.dx,1,this.z+this.dz,-this.dx,.5,-this.dz,26);this.hurt(30,0,0,0);if(!this.alive)return;}}
    if(bump&&this.los&&Math.random()<dt*3)this.str*=-1;
    if(t.fly){this.y=damp(this.y,Math.min(this.fh+Math.sin(G.time*1.3+this.fa)*.5,(W.roomAt(this.x,this.z)?.h||9)-1.5),2,dt);}
    else{this.vy-=18*dt;this.y+=this.vy*dt;const g=W.ground(this.x,this.z,.25,this.y+.66);if(this.y<g){this.y=g;this.vy=Math.max(0,this.vy);}}
    // face and aim
    const slowT=t.smash,want=this.dash>0||this.rev>0?Math.atan2(this.dx,this.dz):this.panic>0||this.ord?.k==='flank'&&this.hold?Math.atan2(this.vx||dx,this.vz||dz):this.los||d<6?Math.atan2(dx,dz):Math.atan2(this.vx||dx,this.vz||dz),tr=dt*(this.slew||(this.n==='dread'?1.5:slowT?3.5:8));this.yaw+=clamp(angDiff(want,this.yaw),-tr,tr);
    const ad=Math.hypot(dx,ay-this.cy,dz);v.set(dx/ad,(ay-this.cy)/ad,dz/ad);this.aim.lerp(v,1-Math.exp(-dt*(this.beam>0?1.7:this.shots>0?(slowT?2.4:4):9))).normalize();
    if(this.swing>0)this.swing=Math.max(0,this.swing-dt*2.6);
    if(!p.alive||this.stun>.05||lift||this.panic>0)return;
    this.cd-=dt;this.lc-=dt;
    if(this.fight&&!(this.hack>0)&&!this.disarmed)return this.fight(dt,d,dx,dz,p); // js/elites.js
    if(this.n==='dread')return this.dread(dt,d);if(this.n==='marauder')return this.mech(dt,d);
    if(t.charge){if(!(this.dash>0)&&!(this.rev>0)&&this.cd<=0&&this.los&&d<19&&d>2.5){this.rev=.7;this.cd=rnd(2.4,3.8);G.sound('rev',this);}else if(d<1.9&&this.cd<1.5&&!(this.dash>0)){this.cd=2.2;p.hurt(12,this.x,this.z);p.vx+=dx/d*6;p.vz+=dz/d*6;}return;}
    // leap attack
    if(t.leap&&!this.crawl&&this.lc<=0&&this.los&&d>t.leap[0]&&d<t.leap[1]&&!this.shots&&!(r.lost>2)){this.lc=rnd(3.5,7);const T=this.boss?1.1:t.slam?.85:.62;this.air=true;this.vy=8*T;this.vx=dx/T*.92;this.vz=dz/T*.92;G.sound('dive');G.fx.smoke(this.x,.1,this.z,4,1.2,.25);return;}
    if((t.melee||this.disarmed)&&this.cd<=0&&d<(t.melee||2.2)&&this.has('saw')){this.swing=1;this.cd=rnd(...t.cool);this.hitT=.2;G.sound(this.n==='foreman'?'rev':this.n==='raptor'?'rapSlash':'swish',this);}
    if(this.hitT>0){this.hitT-=dt;if(this.hitT<=0&&d<(t.melee||2.2)+.4){const L=this.limb,am=L&&t.melee?(L.armL>0?.5:.15)+(L.armR>0?.5:.15):1;p.hurt((t.melee?t.dmg:10)*am,this.x,this.z);p.vx+=dx/d*(t.smash?11:4);p.vz+=dz/d*(t.smash?11:4);if(t.smash)this.smashNear(3);}}
    if(this.disarmed||t.melee&&!t.rocket||t.rocket&&!this.has('cannon'))return;
    if(this.wind>0){this.wind-=dt;this.tele();if(this.wind<=0){if(this.vol)this.volley();else this.shots=t.burst;this.sh=0;}}
    else if(this.shots>0){this.sh-=dt;if(this.sh<=0){this.sh=t.gap;this.shots--;this.shoot();if(!this.shots)this.cd=rnd(...t.cool)/G.diff.agg;}}
    else if(this.cd<=0&&this.los&&!this.hold&&d<32&&(this.boss||G.shooters<G.diff.tokens)){this.wind=t.wind;this.vol=Math.random()<(t.miss||(this.n==='heavy'?.3:0));G.sound('tele',this,.35);}
  }
  // crushers tear up the scenery and throw it
  lug(dt,d,dx,dz){const G=this.G,W=G.world,p=G.player;let q=this.gq;if(q&&(!q.alive||this.crawl||!(this.limb.armL>0&&this.limb.armR>0))){this.unhand();return false;}
    if(!q){this.lq-=dt;if(this.lq>0||!this.los||d<6||d>21||this.crawl||!(this.limb.armL>0&&this.limb.armR>0))return false;this.lq=.8;let b=9;for(const o of W.props)if(o.alive&&GRAB.test(o.t)&&!o.fixed&&!o.hang&&!o.grab&&o.y<2.4){const e=Math.hypot(o.x-this.x,o.z-this.z);if(e<b){b=e;q=o;}}if(!q)return false;this.gq=q;q.grab=this;this.gt=0;this.up=false;}
    if(!this.up){const x=q.x-this.x,z=q.z-this.z,l=Math.hypot(x,z)||1;this.gt+=dt;if(this.gt>3.5){this.unhand();return false;}B.x=x/l;B.z=z/l;if(l<this.rad+Math.max(q.h[0],q.h[2])+.45){this.up=true;G.sound('throwGrab',this);this.gt=1;W.falling.delete(q);G.sound('tele',this,.9);G.fx.smoke(q.x,.2,q.z,3,.8,.25);for(const o of W.props)if(!o.fixed&&!o.hang&&o.y>q.y&&Math.abs(o.x-q.x)<o.h[0]+q.h[0]&&Math.abs(o.z-q.z)<o.h[2]+q.h[2])W.falling.add(o);}return true;}
    B.x=B.z=0;this.gt-=dt;const k=1-Math.exp(-7*dt),f=.35;q.x+=(this.x+Math.sin(this.yaw)*f-q.x)*k;q.z+=(this.z+Math.cos(this.yaw)*f-q.z)*k;q.y+=(this.y+this.t.h+.15+q.h[1]-q.y)*k;q.jy+=dt*.5;W.falling.delete(q);W.relink(q);W.place(q);
    if(this.gt<=0){W.remove(q.c);q.grab=null;this.gq=null;this.up=false;this.lq=rnd(4,8);const T=clamp(d/18,.35,1.1),tx=p.x+p.vx*T*.5-q.x,tz=p.z+p.vz*T*.5-q.z;G.ars.thrown.push({q,o:q,foe:this,vx:tx/T,vy:(p.y+1-q.y)/T+5.5*T,vz:tz/T,t:0,n:3,dmg:110,hit:new Set([q,this])});this.swing=.6;G.sound('swish',this);G.sound('dive');}return true;}
  unhand(){const q=this.gq;this.gq=null;this.up=false;this.lq=rnd(2,4);if(q){q.grab=null;if(q.alive)this.G.world.falling.add(q);}}
  // main boss: picks attacks from whatever parts it has left
  dread(dt,d){const G=this.G,p=G.player,W=G.world,r=this.r;
    if(this.beamW>0){this.beamW-=dt;const m=muzzle(r,'H',v);G.fx.add(P.GLOW,m.x,m.y,m.z,0,0,0,.06,1.1-this.beamW,.3,6,1,2);G.fx.streak(m.x+this.aim.x*9,m.y+this.aim.y*9,m.z+this.aim.z*9,this.aim.x*18,this.aim.y*18,this.aim.z*18,.02,3,.3,.5,.8);if(this.beamW<=0){this.beam=this.has('head')?2:0;G.sound('beam',this);}return;}
    if(this.beam>0){this.beam-=dt;if(!this.has('head')){this.beam=0;return;}const m=muzzle(r,'H',v).clone(),a=this.aim,h=W.ray(m.x,m.y,m.z,a.x,a.y,a.z,45);const L=h.t,ex=m.x+a.x*L,ey=m.y+a.y*L,ez=m.z+a.z*L;
      for(const[w,c]of[[.22,[9,.8,1.8]],[.08,[12,9,10]]])G.fx.streak(m.x+a.x*L/2,m.y+a.y*L/2,m.z+a.z*L/2,a.x*L*1.25,a.y*L*1.25,a.z*L*1.25,w,...c);G.fx.add(P.GLOW,ex,ey,ez,0,0,0,.07,1.2,.5,9,2,2);G.fx.sparks(ex,ey,ez,h.nx,h.ny,h.nz,3,[1,.4,.4],9);G.fx.light(ex,ey+.3,ez,0xff3050,40,.1,10);if(h.c?.prop)W.hurt(h.c.prop,dt*260,a.x*8,2,a.z*8);else if(Math.random()<dt*20&&h.c)G.fx.decal(ex,ey,ez,h.nx,h.ny,h.nz,.5,1);
      this.bt=(this.bt||0)-dt;const q=G.segHit({t:{},x:p.x,z:p.z,y:p.y,h:p.tilt>.5?.8:1.95,rad:.55},{x:m.x,y:m.y,z:m.z,dx:a.x,dy:a.y,dz:a.z},L);if(q&&this.bt<=0){this.bt=.14;p.hurt(8,m.x,m.z);}return;}
    if(this.stq>0){this.stq-=dt;if(this.stq<=0)this.slam(8.5,this.t.slam);return;}
    if(this.wind>0){this.wind-=dt;this.tele();if(this.wind<=0){this.shots=this.t.burst;this.sh=0;}return;}
    if(this.shots>0){if(!this.has('gatling')){this.shots=0;return;}this.sh-=dt;if(this.sh<=0){this.sh=this.t.gap;this.shots--;this.shoot();if(!this.shots)this.cd=rnd(...this.t.cool);}return;}
    if(this.cd>0)return;const o=[];if(this.has('gatling')&&this.los)o.push('g','g');if(this.has('rockets'))o.push('r','r');if(this.has('head')&&this.los)o.push('b');if(d<9)o.push('s','s');if(!o.length)o.push('s','n');
    const k=pick(o);if(k==='g'){this.wind=this.t.wind;G.sound('rev',this);}else if(k==='r'){this.vol=true;this.volley();}else if(k==='b'){this.beamW=.9;G.sound('tele',this,1.5);this.cd=1;}
    else if(k==='s'){this.stq=.75;this.cd=rnd(1.4,2.2);r.hh=(r.hh||1)*1.35;G.fx.add(P.RING,this.x,.15,this.z,0,0,0,.75,8.5,.6,6,.6,1.2,1);G.sound('slamUp',this,1.5);}else{this.cd=1.6;G.nova(this);}}
  // first boss: twin cannons, a missile pack, and very large feet
  mech(dt,d){const G=this.G,r=this.r,t=this.t,arm=this.has('gunL')||this.has('gunR');this.disarmed=!arm&&!this.has('pack');
    if(this.stq>0){this.stq-=dt;if(this.stq<=0)this.slam(7,t.slam);return;}
    if(this.wind>0){this.wind-=dt;this.tele();if(this.wind<=0){this.shots=arm?t.burst:0;this.sh=0;}return;}
    if(this.shots>0){if(!arm){this.shots=0;return;}this.sh-=dt;if(this.sh<=0){this.sh=t.gap;this.shots--;this.shoot();if(!this.shots)this.cd=rnd(...t.cool)/G.diff.agg;}return;}
    if(this.cd>0)return;const o=[];if(arm&&this.los)o.push('g','g','g');if(this.has('pack')&&d>5)o.push('r','r');if(d<7.5)o.push('s','s');if(!o.length){this.cd=.3;return;}
    const k=pick(o);if(k==='g'){this.wind=t.wind;G.sound('tele',this,.8);}else if(k==='r')this.volley();else{this.stq=.7;this.cd=rnd(1.2,2);G.fx.add(P.RING,this.x,.15,this.z,0,0,0,.7,7,.6,5,1.2,.4,1);G.sound('slamUp',this,1.3);}}
  slam(R,dmg){const G=this.G;G.sound('slam',this,1.5);G.explode(this.x,.4,this.z,R,dmg,[1,.45,.2],this);this.smashNear(R);G.fx.add(P.RING,this.x,.15,this.z,0,0,0,.45,.5,R*1.3,6,2.4,.8,1);G.shake(.6,this);}
  smashNear(R){const W=this.G.world;for(const q of[...W.props])if(q.alive&&!q.armor&&q.t!=='window'&&q.t!=='lamp'&&q.y-q.h[1]<2.5&&Math.hypot(q.x-this.x,q.z-this.z)<R)W.hurt(q,160,(q.x-this.x)*2,4,(q.z-this.z)*2);}
  side(){if(!this.t.twin)return'R';const s=(this.sd^=1)?'L':'R',o=s==='L'?'R':'L';return this.has('gun'+s)||!this.has('gun'+o)?s:o;}
  tele(){const m=muzzle(this.r,this.has('gunR')?'R':'L',u),b=this.boss?1.8:1;this.G.fx.streak(m.x,m.y,m.z,this.aim.x*.5*b,this.aim.y*.5*b,this.aim.z*.5*b,.12*b,7,.9,.3);const L=Math.min(14,Math.hypot(this.G.player.x-m.x,this.G.player.z-m.z));this.G.fx.streak(m.x+this.aim.x*L/2,m.y+this.aim.y*L/2,m.z+this.aim.z*L/2,this.aim.x*L,this.aim.y*L,this.aim.z*L,.012,2.5,.25,.1,.6);}
  shoot(){const G=this.G,t=this.t,sd=this.side(),m=muzzle(this.r,sd,v),p=G.player;this.rec=1;this.rs=sd;
    const q=this.aim,miss=p.dive?1.9:Math.hypot(p.vx,p.vz)>3?1.25:1,s=t.spread*miss*G.diff.spread;
    for(let i=0;i<(t.pel||1);i++){const X=q.x+rnd(-s,s),Y=q.y+rnd(-s,s)*.6,Z=q.z+rnd(-s,s),l=Math.hypot(X,Y,Z);G.shot({x:m.x,y:m.y,z:m.z,dx:X/l,dy:Y/l,dz:Z/l,v:t.v,dmg:this.hack>0?t.dmg*4:t.dmg,mine:this.hack>0,free:this.hack>0,col:t.col,len:t.rocket?.7:.9,push:1,own:this,rocket:t.rocket});}
    G.fx.muzzle(m.x,m.y,m.z,q.x,q.y,q.z,this.boss?.95:t.smash?.6:.42,[1,.7,.35]);G.fx.light(m.x,m.y,m.z,0xff6a30,7,.06,7);G.sound(t.rocket?'rocket':'eshot',this);}
  volley(){const G=this.G,M=this.n==='marauder',m=muzzle(this.r,M?'P':'L',v).clone(),p=G.player,D=this.n==='dread'||M;this.vol=false;this.cd=rnd(...this.t.cool)+.5;this.rec=1;const n=M?7:D?9:2;
    for(let i=0;i<n;i++){const s=(i-(n-1)/2)*(D?.16:.14),X=this.aim.x*Math.cos(s)-this.aim.z*Math.sin(s),Z=this.aim.z*Math.cos(s)+this.aim.x*Math.sin(s),up=D?rnd(.25,.7):.05,l=Math.hypot(X,this.aim.y+up,Z);G.shot({x:m.x+(D?rnd(-.3,.3):0),y:m.y+(D?rnd(-.3,.3):0),z:m.z,dx:X/l,dy:(this.aim.y+up)/l,dz:Z/l,v:D?rnd(11,15):13,dmg:this.hack>0?110:22,mine:this.hack>0,free:this.hack>0,col:[1,.3,.2],len:.7,rocket:D?3.2:2.8,own:this,push:4,home:this.hack>0?this.foeE:p,turn:D?2.1:1.5});}G.sound('rocket',this,1.4);}
  // d: damage, i*: impulse, part: what was hit
  hurt(d,ix,iy,iz,head,part,m=1){if(!this.alive)return;if(this.wardT>0&&Math.abs(ix)+Math.abs(iz)>1){this.zone=null;this.alert();return this.G.el.block(this,ix,iz);}const z=this.zone;this.alert();const G=this.G;if(G.calm)G.alertAll();this.r.flash=1;
    if(this.ice>0){if(d>10||this.boss){if(this.boss)d*=2;else{G.kill(this,ix,iy,iz,'ice');return;}}}
    if(this.n==='dread'&&part==='core'&&(this.parts.plateL.hp>0||this.parts.plateR.hp>0))m=.05;
    if(part&&part.hp>0&&part!=='core'){part.hp-=d;if(part.hp<=0)this.lose(part,ix,iy,iz);}
    if(z&&z!=='head')hitLimb(this,z,d,ix,iy,iz);d*=m;this.hp-=d;jolt(this,d,ix,iz,z);const hv=this.boss?.03:this.t.smash?.3:1;this.vx+=ix*.28*hv;this.vz+=iz*.28*hv;if(d*hv>26&&!this.air){this.stun=Math.max(this.stun,.35);this.wind=0;}
    if(this.boss&&!this.half&&this.hp<this.max*.5){this.half=true;G.bossHalf(this);}
    if(this.hp<=0)G.kill(this,ix,iy,iz,head?'head':'gun');this.zone=null;}
  blastHurt(d,x,y,z,ix,iy,iz){ // explosions also tear at the nearest part
    let b=null,bd=1e9;if(this.hs&&this.hsOk)for(const h of this.hs){if(!h.part?.j||h.part.hp<=0)continue;const q=Math.hypot(h.p.x-x,h.p.y-y,h.p.z-z)-h.r;if(q<bd){bd=q;b=h.part;}}
    if(b&&bd<3&&(this.boss||Math.random()<.7)){b.hp-=d*.9;if(b.hp<=0)this.lose(b,ix,iy,iz);}this.hurt(d*(this.n==='dread'?.28:this.boss?.55:1),ix,iy,iz);}
  lose(pt,ix,iy,iz){const G=this.G,r=this.r;pt.hp=0;if(this.boss&&G.edge.on)G.edge.got(this);const q=pt.j.find(j=>!r.hide[j])||'body';const o=r.o[pt.j[0]]||r.o.torso||r.o.body;v.setFromMatrixPosition(o.matrixWorld);const x=v.x,y=v.y,z=v.z;
    G.pieces(this,pt.j,ix*.12+rnd(-3,3),rnd(4,7),iz*.12+rnd(-3,3));for(const j of pt.j)r.hide[j]=true;if(pt.k==='leg')r.lost=(r.lost||0)+1;
    G.fx.blast(x,y,z,this.boss?2.4:1.1);G.sound(this.boss?'bossPart':'limbOff',this,this.boss?1.4:.7);G.shake(this.boss?.35:.12,this);this.hp-=this.max*(this.boss?.05:.08);
    if(this.n==='heavy'){this.disarmed=true;G.worns.from(this,true);}else if(this.t.fly){G.kill(this,0,0,0,'spin');return;}
    else if(pt.k==='leg'){if(!this.legB||r.lost>3&&this.legB<2){this.legB=(this.legB||0)+1;}}
    if(this.boss&&pt.k!=='leg'){G.say(pt.nm+' destroyed');G.hitStop=.18;this.stun=Math.max(this.stun,1.1);this.beam=this.beamW=0;this.shots=0;this.wind=0;G.pickup('ammo',this.x+rnd(-3,3),this.z+rnd(-3,3));if(pt.boom)G.dly.push({t:.25,f:()=>{if(this.alive){G.explode(this.x,2.6,this.z,6,60,undefined,null);this.hurt(this.max*.16,0,0,0);}}});
      if(this.n==='dread'&&this.parts.plateL.hp<=0&&this.parts.plateR.hp<=0&&!this.open){this.open=true;G.sound('coreOpen');G.dly.push({t:1.4,f:()=>this.alive&&G.say('The core is exposed')});}}}
  draw(dt){const r=this.r,S=this.boss&&SKIN[this.n];if(S)S.u.uDmg.value=clamp(1-this.hp/this.max,0,1)*.75;const c=this.G.camP,q=this.st||(this.st={aim:this.aim});r.far=Math.hypot(c.x-this.x,c.z-this.z)>this.G.g.q.lod*(this.boss?2.2:1);if(this.state==='idle')this.aim.set(Math.sin(this.yaw),-.1,Math.cos(this.yaw));
    Object.assign(q,{x:this.x,y:this.y,z:this.z,yaw:this.yaw,vx:this.ice>0?0:this.vx,vz:this.ice>0?0:this.vz,tilt:this.tilt,tx:this.tx,tz:this.tz,air:this.drop||this.air||this.float>0||this.fly2||this.void,recR:this.t.twin&&this.rs==='L'?0:this.rec,recL:this.n==='heavy'||this.t.twin&&this.rs!=='L'?0:this.rec,crouch:this.stq>0?1:this.cr,kn:this.kn,crawl:this.crawl,club:this.disarmed&&this.limb&&!this.crawl,lift:this.up?1:0,relaxed:this.state==='idle',spin:this.spin,flail:this.flail,twist:this.twist,swing:this.swing>0?1-this.swing:0,rev:this.rev>0||this.dash>0?1:0,curl:this.curl,sink:this.sink,prone:this.prone||this.crawl||this.down>0});
    if(!(this.ice>0)||!this.posed){pose(r,q,dt);this.posed=true;}this.dress?.(dt);this.G.bots.draw(r);if(this.hs){for(const h of this.hs)if(r.hide[h.j])h.r=0;else h.p.set(h.o[1],h.o[2],h.o[3]).applyMatrix4(r.o[h.j].matrixWorld);this.hsOk=true;}}
}
