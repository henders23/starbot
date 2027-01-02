// Friendly robots that fight beside the player (the Hornet Hive's reward), and scrap arms: guns shot off big enemies, worn on your shoulders.
// G.mates.join(n) brings robots in by air. A mission opts out with mates:false in its definition. They never appear in G.enemies, so waves and win checks ignore them.
// G.worns.on turns scrap arms on. A heavy or hunter drops its gun when you shoot it off, or often when it dies. Walk over it to wear it; it fires whenever you do.
import * as THREE from '../vendor/three.module.min.js';
import {clamp,damp,rnd,angDiff} from './util.js';
import {P} from './fx.js';
import {Enemy} from './actors.js';
import {SCALE} from './robots.js';
const A={x:0,z:0},v=new THREE.Vector3(),u=new THREE.Vector3(),w=new THREE.Vector3(),q=new THREE.Quaternion(),q2=new THREE.Quaternion(),m=new THREE.Matrix4(),s=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0);
const CREW=[{n:'trooper',name:'Nut',hp:420,tint:[.45,1.35,1.9],side:1,say:'Nut and Bolt are with you'},{n:'hunter',name:'Bolt',hp:360,tint:[1.9,1.25,.4],side:-1}];
class Mate extends Enemy{
  constructor(G,c,x,z){super(G,c.n,x,z,{drop:14,yaw:G.player.yaw});this.c=c;this.hp=this.max=c.hp;this.hack=1e9;this.r.tint=c.tint;this.downT=0;this.farT=0;this.foeT=0;this.cd=rnd(.5,1);}
  // nobody can scrap them: they fall over, and get up again
  hurt(d){if(this.downT>0)return;this.hp-=d;this.r.flash=1;if(this.hp<=0){this.downT=7;this.shots=this.wind=0;const G=this.G;G.say(this.c.name+' is down. It will get up');G.sound('limbOff',this,.8);G.fx.sparks(this.x,this.y+1,this.z,0,1,0,24);}}
  seek(){const G=this.G,W=G.world;let b=null,bd=30;for(const o of G.enemies)if(o.alive&&!o.out&&!(o.hack>0)&&o.state!=='idle'&&!o.ghost){const d=Math.hypot(o.x-this.x,o.z-this.z)+(o===this.foe?-3:0);if(d<bd&&W.sees(this,this.y+1.5,o,o.cy)){bd=d;b=o;}}this.foe=b;}
  update(dt){const G=this.G,W=G.world,p=G.player,r=this.r;this.rec=damp(this.rec,0,12,dt);r.tint=this.c.tint;r.flash=Math.max(0,(r.flash||0)-dt*5);
    if(this.drop){this.vy-=20*dt;this.y+=this.vy*dt;const g=W.ground(this.x,this.z,.3,this.y+.3);if(Math.random()<dt*40)G.fx.add(P.FIRE??P.GLOW,this.x,this.y,this.z,rnd(-1,1),3,rnd(-1,1),.4,.3,.1,4,2,.6);if(this.y<=g){this.y=g;this.vy=0;this.drop=false;G.sound('land',this,1.3);G.shake(.22,this);G.fx.smoke(this.x,g+.1,this.z,7,1.2,.3);G.fx.add(P.RING,this.x,g+.1,this.z,0,0,0,.35,.3,2.4,.8,2.4,3,.9);}return;}
    if(this.downT>0){this.downT-=dt;this.vx*=.9;this.vz*=.9;this.tilt=damp(this.tilt,this.downT<.5?0:1,7,dt);this.tx=Math.sin(this.yaw);this.tz=Math.cos(this.yaw);if(Math.random()<dt*9)G.fx.sparks(this.x,this.y+.4,this.z,0,1,0,3,[.5,.8,1],4);if(this.downT<=0){this.hp=this.max;this.tilt=0;G.fx.add(P.RING,this.x,this.y+.1,this.z,0,0,0,.4,.3,1.8,.5,2,3,.8);}return;}
    this.hp=Math.min(this.max,this.hp+dt*9);if((this.foeT-=dt)<=0){this.foeT=rnd(.25,.45);if(!(this.foe?.alive&&this.shots>0))this.seek();}
    const f=this.foe?.alive?this.foe:null,px=p.x-this.x,pz=p.z-this.z,pd=Math.hypot(px,pz)||.01;
    // stand beside the player, a little ahead, and never in the line of fire
    const sx=Math.cos(p.yaw)*this.c.side,sz=-Math.sin(p.yaw)*this.c.side,gx=p.x+sx*3.2+Math.sin(p.yaw)*1.5-this.x,gz=p.z+sz*3.2+Math.cos(p.yaw)*1.5-this.z,gd=Math.hypot(gx,gz)||.01;let mx=0,mz=0,sp=5.2;
    if(pd>7){W.toward(this.x,this.z,A);mx=A.x;mz=A.z;sp=pd>14?8.6:6.4;}else if(gd>.9){mx=gx/gd;mz=gz/gd;sp=clamp(gd*2.4,0,6);}if(pd<1.7){mx-=px/pd*1.5;mz-=pz/pd*1.5;}if(f&&pd<9){mx*=.55;mz*=.55;}
    for(const o of G.mates.list)if(o!==this){const ex=this.x-o.x,ez=this.z-o.z,l=Math.hypot(ex,ez);if(l<1.6&&l>.01){mx+=ex/l;mz+=ez/l;}}
    const ml=Math.hypot(mx,mz);if(ml>1){mx/=ml;mz/=ml;}this.vx=damp(this.vx,mx*sp,7,dt);this.vz=damp(this.vz,mz*sp,7,dt);
    const n=Math.max(1,Math.ceil(Math.hypot(this.vx,this.vz)*dt/.35));for(let i=0;i<n;i++){this.x+=this.vx*dt/n;this.z+=this.vz*dt/n;W.push(this,this.rad,this.h,.66,c=>{const o=c.prop;if(o&&!o.armor&&o.t!=='window'&&(o.t==='glass'||o.def?.hp<70)&&pd>7){W.hurt(o,99,this.vx,1,this.vz);return true;}return false;});}
    this.vy-=18*dt;this.y+=this.vy*dt;const g=W.ground(this.x,this.z,.25,this.y+.66);if(this.y<g){this.y=g;this.vy=0;}
    // left behind, or off the map: drop in again next to the player
    if(pd>32||!W.roomAt(this.x,this.z)||pd>12&&Math.hypot(this.vx,this.vz)<.6)this.farT+=dt;else this.farT=0;if(this.farT>3)return G.mates.place(this);
    const t=f||{x:this.x+Math.sin(p.yaw)*9,z:this.z+Math.cos(p.yaw)*9,cy:this.cy},dx=t.x-this.x,dz=t.z-this.z,walk=!f&&Math.hypot(this.vx,this.vz)>1.5,want=walk?Math.atan2(this.vx,this.vz):Math.atan2(dx,dz);this.yaw+=clamp(angDiff(want,this.yaw),-9*dt,9*dt);
    v.set(walk?this.vx:dx,f?t.cy-this.cy:0,walk?this.vz:dz).normalize();this.aim.lerp(v,1-Math.exp(-10*dt)).normalize();
    this.cd-=dt;if(!f||p.dive)return;const T=this.t;if(this.shots>0){this.sh-=dt;if(this.sh<=0){this.sh=T.gap;this.shots--;this.shoot();if(!this.shots)this.cd=rnd(.7,1.5);}}else if(this.cd<=0&&Math.abs(angDiff(Math.atan2(dx,dz),this.yaw))<.35){this.shots=T.burst;this.sh=0;}}
}
export class Mates{
  constructor(G){this.G=G;this.list=[];}
  spot(c){const G=this.G,W=G.world,p=G.player;for(let i=0;i<30;i++){const a=p.yaw+c.side*(1.2+i*.07),d=3+i*.06,x=p.x+Math.sin(a)*d,z=p.z+Math.cos(a)*d;if(W.roomAt(x,z)&&W.free(x,z)&&W.sees(p,p.y+1.4,{x,z},p.y+1.4))return[x,z];}return[p.x,p.z];}
  place(e){const[x,z]=this.spot(e.c),h=this.G.world.roomAt(x,z)?.h||9;e.x=x;e.z=z;e.y=this.G.player.y+Math.min(12,h-2.5);e.vx=e.vy=e.vz=0;e.drop=true;e.farT=0;e.downT=0;e.tilt=0;}
  // crew: other robots than Nut and Bolt, as [{n,name,hp,tint,side,say}]
  join(n=2,crew=CREW){const G=this.G;for(const c of crew.slice(0,n)){if(this.list.some(e=>e.c===c))continue;const e=new Mate(G,c,0,0);this.place(e);this.list.push(e);}if(this.list.length){G.say(crew[0].say);G.sound('dive');}}
  // an enemy bullet may hit one of them on its way
  hit(b,L){for(const e of this.list){if(e.downT>0||e.drop)continue;const h=this.G.segHit({t:{},x:e.x,y:e.y,z:e.z,h:1.95,rad:.42},b,L);if(h){e.hurt(b.dmg);const k=h.k;this.G.fx.sparks(b.x+b.dx*k,b.y+b.dy*k,b.z+b.dz*k,-b.dx,0,-b.dz,5);return true;}}return false;}
  get here(){return this.list.length>0&&!this.G.space.on;}
  update(dt){if(!this.here)return;for(const e of this.list)e.update(dt);}
  draw(dt){if(!this.here)return;for(const e of this.list)e.draw(dt);}
}
// [robot, joint, where its muzzle is on that joint, name, rounds, seconds between shots, shot]
const ARM={heavy:{j:'faR',mz:[0,-1.02,0],k:1.15,nm:'Scrap cannon',n:70,gap:.17,d:{v:60,dmg:34,spread:.03,rocket:1.5,col:[1,.5,.15],len:.8},snd:'rocket',kick:.1},
  hunter:{j:'gun',mz:[0,-1.06,.085],k:1.35,nm:'Scrap rifle',n:110,gap:.085,d:{v:75,dmg:30,spread:.035,col:[1,.75,.3],len:.9},snd:'eshot',kick:.03}};
export class ScrapArms{
  constructor(G){this.G=G;this.on=false;this.worn=[null,null];this.loose=[];this.seen=false;}
  // called when a robot loses its gun (off) or dies
  from(e,off){const a=ARM[e.n];if(!this.on||!a||this.G.space.on||e.scrapped||this.loose.length>5)return;if(!off&&(e.r.hide[a.j]||Math.random()>(e.n==='heavy'?.85:.22)))return;e.scrapped=true;this.loose.push({n:e.n,a,x:e.x,y:e.y+1.2,z:e.z,vy:4,t:40,k:rnd(6)});}
  wear(o){const G=this.G,i=!this.worn[0]?0:!this.worn[1]?1:this.worn[0].n<this.worn[1].n?0:1;if(this.worn[i])this.shed(i);this.worn[i]={t:o.n,a:o.a,n:o.a.n,cd:0,rec:0,on:0};G.say(o.a.nm+'. It fires when you fire');G.sound('gunGet');G.fx.sparks(G.player.x,G.player.y+1.9,G.player.z,0,1,0,22,[1,.7,.3]);G.shake(.2);}
  shed(i){const o=this.worn[i],G=this.G,p=G.player;this.worn[i]=null;if(!o)return;const k=i?-1:1;G.sound('limbOff',p,.8);G.fx.sparks(p.x,p.y+2,p.z,0,1,0,16);G.world.chunk?.(p.x+Math.cos(p.yaw)*k*.5,p.y+2,p.z-Math.sin(p.yaw)*k*.5,Math.cos(p.yaw)*k*3,4,-Math.sin(p.yaw)*k*3,.3,0x5a5048,0);}
  // where a worn gun sits: above the shoulder, pointing where the player aims
  seat(i,o){const p=this.G.player,k=i?-1:1,sh=p.r.o[i?'uaR':'uaL']||p.r.o.torso;v.setFromMatrixPosition(sh.matrixWorld);v.y+=.34-(1-o.on)*.5;v.x+=Math.cos(p.yaw)*.06*k;v.z-=Math.sin(p.yaw)*.06*k;w.copy(p.aimPt).sub(v).normalize();
    u.set(...o.a.mz).normalize();q.setFromUnitVectors(u,w);s.setScalar(SCALE[o.t]*.78*o.a.k);v.addScaledVector(w,-.42-o.rec*.16);return m.compose(v,q,s);}
  update(dt){if(!this.on)return;const G=this.G,p=G.player,W=G.world;
    for(let i=this.loose.length-1;i>=0;i--){const o=this.loose[i];o.t-=dt;o.k+=dt*2;o.vy-=16*dt;o.y+=o.vy*dt;const g=W.ground(o.x,o.z,.2,o.y+.4)+.75;if(o.y<g){o.y=g;o.vy=o.vy<-3?-o.vy*.3:0;}const dx=p.x-o.x,dz=p.z-o.z,d=Math.hypot(dx,dz);if(Math.random()<dt*12)G.fx.add(P.GLOW,o.x+rnd(-.4,.4),o.y-.4,o.z+rnd(-.4,.4),0,1.8,0,.8,.07,.02,8,3.5,.8);if(!this.seen&&d<11){this.seen=true;G.say('Wear the '+o.a.nm.toLowerCase().replace('scrap ','')+' you shot off');}
      if(p.alive&&d<2.6){o.x+=dx*dt*9;o.z+=dz*dt*9;if(d<1){this.loose.splice(i,1);this.wear(o);continue;}}if(o.t<0||!W.roomAt(o.x,o.z))this.loose.splice(i,1);}
    const fire=G.I.fire&&G.state==='play'&&p.alive&&!G.cin&&!G.ars.held&&!G.space.on&&p.rel<=0;
    this.worn.forEach((o,i)=>{if(!o)return;o.on=Math.min(1,o.on+dt*4);o.rec=damp(o.rec,0,14,dt);o.cd-=dt;if(!fire||o.cd>0||o.on<1)return;const a=o.a,D=a.d;this.seat(i,o);v.set(...a.mz).applyMatrix4(m);o.cd=a.gap/Math.max(1,p.mod.rate);o.rec=1;o.n--;
      w.copy(p.aimPt).sub(v).normalize();const X=w.x+rnd(-D.spread,D.spread),Y=w.y+rnd(-D.spread,D.spread),Z=w.z+rnd(-D.spread,D.spread),l=Math.hypot(X,Y,Z);G.shot({x:v.x,y:v.y,z:v.z,dx:X/l,dy:Y/l,dz:Z/l,v:D.v,dmg:D.dmg*p.mod.dmg,mine:true,free:true,col:D.col,len:D.len,rocket:D.rocket,push:1.4});G.fx.muzzle(v.x,v.y,v.z,X/l,Y/l,Z/l,.5,D.col);if(!(o.n%2))G.sound(a.snd,p,.5);G.recoil(a.kick);if(o.n<=0){this.shed(i);G.say(a.nm+' empty');}});}
  draw(B,see){if(!this.on)return;const o0=this.loose;for(const o of o0){u.set(...o.a.mz).normalize();q.setFromUnitVectors(u,w.set(Math.sin(o.k),0,Math.cos(o.k)));s.setScalar(SCALE[o.n]*o.a.k);m.compose(v.set(o.x-w.x*.4,o.y,o.z-w.z*.4),q,s);B.put(o.n,o.a.j,m,1.7,1.35,1);}
    if(see&&!this.G.space.on)this.worn.forEach((o,i)=>{if(o)B.put(o.t,o.a.j,this.seat(i,o),1.25,1.1,.95);});}
}
