// The Widowmaker, the hunter in the labyrinth.
//
//   await loadSpider(G)                 once, before the first spawn
//   G.boss=G.spawn('widow',x,z,{yaw})   wants a ceiling of 14 m or more. It walks over anything up to about 5 m tall
//
// Bullets only slow it: shoot off its miniguns and up to three legs, or put its eyes out for a few seconds. Its health never falls below
// e.floor, so only the mission can finish it (set floor to 0, then kill it). It cannot see over the walls unless it is close, so it hunts
// by sight, by the sound of gunfire, and in the end by luck. What it can do to walls: shoot them away, run through them, or pick them up and throw them.
//   e.go(name)     start a move: stalk, gun, stab, rip, charge, mortar, screech, stagger, leave, land
//   e.lure={x,z}   a noise it cannot resist: it goes there and shoots on the way. null to let it hunt again
//   e.hold=true    stand still and do nothing, for cutscenes. Set e.dn yourself
import * as THREE from '../../vendor/three.module.min.js';
import {clamp,damp,rnd,pick,angDiff} from '../util.js';
import {addKind} from '../robots.js';
import {Enemy,TYPE,HS,PART} from '../actors.js';
import {P} from '../fx.js';
import {build,LEGS,HIGH,L2} from './spidermodel.js';
const v=new THREE.Vector3(),u=new THREE.Vector3(),J=(...q)=>q;
TYPE.widow={hp:9000,sp:4.3,rad:2.2,h:11,far:0,near:0,dmg:28,cool:[.8,1.5],pts:40000,boss:'The Widowmaker',col:[1,.35,.1]};
HS.widow=[J('eye',0,.1,.95,.72,'eyes',.3,1),J('head',0,0,.3,.7,0,.06),J('body',0,.1,.7,1.25,0,.04),J('body',0,.1,-.8,1.25,0,.04),J('abd',0,.25,-1.2,1.5,0,.05),J('abd',0,.25,-2.7,1.4,0,.05),J('heart',0,-.1,0,.6,0,.35),J('mortar',0,.6,0,.85,'mortar',.1),
  ...['gunL','gunR'].flatMap(g=>[J(g,0,-.45,.1,.62,g,.1),J(g,0,-.45,1.4,.42,g,.1),J(g,0,-.45,2.5,.38,g,.1)])];
PART.widow={gunL:{hp:620,j:['gunL','barL'],nm:'Left minigun'},gunR:{hp:620,j:['gunR','barR'],nm:'Right minigun'},mortar:{hp:560,j:['mortar'],nm:'Mortar'},eyes:{hp:330,j:['eye'],nm:'Eyes'}};
export function loadSpider(G){if((G.cls??={}).widow)return;addKind('widow',build,2,1);G.bots.kind('widow');G.cls.widow=make(Enemy);G.ui.bossScan('widow',G.ui.bossParts(Object.fromEntries(Object.entries(PART.widow).map(([k,q])=>[k,{...q,k,max:1}]))));}

const wall=p=>p.t==='mwall'||p.t==='mpost';
const make=Enemy=>class Widow extends Enemy{
  constructor(G,n,x,z,o){super(G,n,x,z,o);this.floor=this.max*.5;this.act='stalk';this.at=0;this.acd=2;this.half=true;this.state='fight';this.lost=0;this.seenT=0;this.px=x;this.pz=z;this.dn={};this.hitK=0;this.lim=(o.room||G.world.roomAt(x,z));this.mad=false;this.old='';this.gunT=1;this.lk=0;
    const W=G.world;this.st={aim:this.aim,dn:this.dn,gnd:(a,b)=>this.y>2?this.y:W.ground(a,b,.12,7)};
    LEGS.forEach((L,i)=>{const pt=this.parts['leg'+i]={k:'leg',i,hp:640*G.diff.hp,j:['u'+i,'l'+i],nm:'Leg'};pt.max=pt.hp;for(const[j,y,r]of[['u'+i,-1.2,.5],['u'+i,-3,.5],['l'+i,0,.62],['l'+i,-1.6,.46],['l'+i,-3.2,.42],['l'+i,-4.9,.36],['l'+i,-6.5,.3]])this.hs.push({j,o:[j,0,y,0,r],p:new THREE.Vector3(),r,part:pt,m:.03});});}
  go(a){if(this.carry){this.carry.fly=.9;this.carry=null;}this.act=a;this.at=0;this.did=0;const d=this.dn;d.leg=null;d.quick=d.fix=false;d.flail=false;d.pitch=d.roll=0;d.cock=0;d.abd=0;if(a!=='gun')d.spin=0;}
  get legsOn(){return 8-this.lost;}
  // the world position of its eyes, d metres in front
  eye(o,d=1.2){return o.set(0,0,d).applyMatrix4(this.r.o.head.matrixWorld);}
  noise(x,z,k=3){if(this.los)return;this.px=x+rnd(-k,k);this.pz=z+rnd(-k,k);this.seenT=Math.min(this.seenT,3);}
  // ---- damage ----
  hurt(d,ix,iy,iz,head,part,m){if(!this.alive||this.hold&&!this.soft)return;const blast=part===undefined||part===null;let q=part&&part.hp>0?part:null;this.r.flash=1;
    if(q){q.hp-=d;if(q.hp<=0)this.lose(q,ix,iy,iz);}let w=d*(m??1)*(blast&&m===undefined||m===1?.12:1);if(this.ice>0)w*=2;w=Math.min(w,Math.max(0,this.hp-this.floor));this.hp-=w;this.hitK+=d;if(!this.los&&Math.random()<.3)this.noise(this.G.player.x,this.G.player.z,2);
    if(this.hitK>1300){this.hitK=0;if(['stalk','gun','stab'].includes(this.act))this.go('flinch');}}
  blastHurt(d,x,y,z,ix,iy,iz){let b=null,bd=3.2;if(this.hsOk)for(const h of this.hs){if(!h.part?.j||h.part.hp<=0)continue;const q=Math.hypot(h.p.x-x,h.p.y-y,h.p.z-z)-h.r;if(q<bd){bd=q;b=h.part;}}this.hurt(d*.9,ix,iy,iz,false,b,.06);}
  lose(pt,ix,iy,iz){const G=this.G,r=this.r;pt.hp=0;const o=r.o[pt.j[0]];v.setFromMatrixPosition(o.matrixWorld);const{x,y,z}=v;
    if(pt.k==='eyes'){G.say('Eyes out');G.fx.blast(x,y,z,1.6,[1,.3,.2]);G.sound('spiderHurt',this,1.3);if(!this.hold&&!['leave','land','stagger'].includes(this.act))this.go('blind');return;}
    if(pt.k==='leg'){if(this.lost>=3){pt.hp=pt.max;if(!['leave','land','stagger'].includes(this.act)){this.go(this.calmT>0?'flinch':'stagger');if(!(this.calmT>0))this.calmT=14;}return;}this.lost++;G.stats.legs=(G.stats.legs||0)+1;G.say(['','A leg off','Two legs off','Three legs off'][this.lost]);if(!['leave','land'].includes(this.act))this.go('stagger');}
    else G.say(pt.nm+' destroyed');
    const n=G.parts.length;G.pieces(this,pt.j,ix*.1+rnd(-3,3),rnd(3,7),iz*.1+rnd(-3,3));for(const b of G.parts.slice(n))b.r=.32;for(const j of pt.j)r.hide[j]=true;G.fx.blast(x,y,z,2.4);G.sound('bossPart',this,1.2);G.sound('spiderHurt',this,1.2);G.shake(.4,this);G.hitStop=.14;this.hp=Math.max(this.floor,this.hp-this.max*.02);G.pickup(Math.random()<.35?'hp':'ammo',this.x+rnd(-3,3),this.z+rnd(-3,3));this.onLose?.(pt);}
  // ---- every step ----
  steps(){const G=this.G,W=G.world,p=G.player,r=this.r;if(!r.land?.length)return;for(const f of r.land){const d=Math.hypot(p.x-f.x,p.z-f.z);G.sound(d>22?'spiderFar':'spiderStep',f,d>22?.9:.75);G.shake(.13,f);G.fx.smoke(f.x,f.y+.1,f.z,3,.9,.3);if(r.hide['l'+f.i])continue;
      if(f.y>1)for(const q of W.props)if(wall(q)&&Math.abs(q.x-f.x)<q.h[0]+.2&&Math.abs(q.z-f.z)<q.h[2]+.2){W.hurt(q,26,0,-1,0);G.fx.sparks(f.x,f.y,f.z,0,1,0,8,[1,.6,.3],5);break;}
      for(const q of[...W.props])if(q.alive&&!wall(q)&&!q.hang&&!q.armor&&q.def.hp<120&&q.y<2&&Math.hypot(q.x-f.x,q.z-f.z)<1)W.hurt(q,300,rnd(-3,3),4,rnd(-3,3));
      for(const e of G.enemies)if(e!==this&&e.alive&&!e.boss&&!e.t.fly&&Math.hypot(e.x-f.x,e.z-f.z)<1.1)e.hurt(300,(e.x-f.x)*20,6,(e.z-f.z)*20);
      if(f.y<1&&d<.9&&p.y<1.5&&p.alive){p.hurt(10,f.x,f.z);p.vx+=(p.x-f.x)*9;p.vz+=(p.z-f.z)*9;}}r.land.length=0;}
  // keep its body inside the hull and off the tower
  keep(){const R=this.lim,m=4.6;this.x=clamp(this.x,R.x+m,R.x+R.w-m);this.z=clamp(this.z,R.z+m,R.z+R.d-m);for(const[x,z,r]of this.avoid||[]){const a=this.x-x,b=this.z-z,d=Math.hypot(a,b)||1;if(d<r){this.x=x+a/d*r;this.z=z+b/d*r;/* slide round it */const g=Math.sign(a*this.vz-b*this.vx)||1;this.x+=-b/d*g*.06;this.z+=a/d*g*.06;}}}
  move(x,z,sp,dt,near=0){const a=x-this.x,b=z-this.z,d=Math.hypot(a,b)||1,k=d<near+.4?0:Math.min(1,(d-near)/1.5);this.vx=damp(this.vx,a/d*sp*k,3,dt);this.vz=damp(this.vz,b/d*sp*k,3,dt);return d;}
  turn(to,sp,dt){const o=angDiff(to,this.yaw);this.yaw+=clamp(o,-sp*dt,sp*dt);return o;}
  update(dt){const G=this.G,W=G.world,p=G.player,dn=this.dn,fx=G.fx,r=this.r;r.tint=this.mad?[2.1,1.35,1.25]:[1.7,1.7,1.75];this.steps();
    if(this.com)return this.die(dt);
    if(this.hold){this.vx=damp(this.vx,0,6,dt);this.vz=damp(this.vz,0,6,dt);this.x+=this.vx*dt;this.z+=this.vz*dt;return;}
    if(this.ice>0){this.ice-=dt;r.tint=[.5,1.3,2.1];this.vx=this.vz=0;return;}
    if(this.zap>0){this.zap-=dt;this.vx*=.9;this.vz*=.9;dn.flail=this.zap>0;dn.spin=0;if(Math.random()<dt*40){const h=pick(this.hs).p;fx.sparks(h.x,h.y,h.z,0,0,0,4,[.5,.8,1],6);}return;}
    this.at+=dt;const a=this.at,dx=p.x-this.x,dz=p.z-this.z,d=Math.hypot(dx,dz)||.01;
    this.think-=dt;if(this.think<0){this.think=.14;this.eye(v,.9);this.los=p.alive&&d<34&&!dn.out&&W.sees({x:v.x,z:v.z},v.y,p,p.y+1);if(G.I.fire&&!this.los&&d<34)this.noise(p.x,p.z,2.5);}
    if(this.los){this.px=p.x;this.pz=p.z;this.seenT=0;}else if((this.seenT+=dt)>(this.mad?4:6)){this.seenT=rnd(1,2.5);const k=clamp(d*.25,2,8);this.px=p.x+rnd(-k,k);this.pz=p.z+rnd(-k,k);}
    const tx=this.px-this.x,tz=this.pz-this.z,td=Math.hypot(tx,tz)||.01,to=Math.atan2(tx,tz),off=angDiff(to,this.yaw),S=Math.sin(this.yaw),C=Math.cos(this.yaw),slow=(1-.13*this.lost)*G.diff.sp*(this.slow>0?.5:1);this.slow-=dt;
    this.acd-=dt;this.calmT-=dt;dn.out=dn.fast=false;dn.hy=clamp(off,-1.1,1.1);dn.hp=clamp(Math.atan2(5.2,td),0,.9);dn.mand=.15;dn.heat=damp(dn.heat||0,this.mad?.5:0,3,dt);dn.y=HIGH-this.lost*.25;
    u.set(this.px-this.x,p.y+1-5.6,this.pz-this.z).normalize();this.aim.lerp(u,1-Math.exp(-(this.mad?4.2:3.1)*dt)).normalize();dn.gy=angDiff(Math.atan2(this.aim.x,this.aim.z),this.yaw);dn.gp=-Math.asin(clamp(this.aim.y,-1,1));
    const guns=(this.parts.gunL.hp>0)+(this.parts.gunR.hp>0);
    switch(this.act){
      case'stalk':{const Lu=this.lure;if(Lu){this.move(Lu.x,Lu.z,TYPE.widow.sp*1.6*slow,dt,.5);this.turn(d<16?to:Math.atan2(Lu.x-this.x,Lu.z-this.z),1.8,dt);}else{this.move(this.px,this.pz,TYPE.widow.sp*(this.mad?1.32:1)*slow*(d>24?1.5:1),dt,this.los?5.2:2);this.turn(to,1.5,dt);}
        if(this.acd<0&&p.alive){const o=[];
          if(this.los){if(guns&&d>4&&Math.abs(off)<1)o.push('gun','gun','gun');if(!Lu&&d<10)o.push('stab','stab');if(!Lu&&d>8&&d<24&&Math.abs(off)<.5)o.push('charge');if(this.mad&&d>7&&this.parts.mortar.hp>0)o.push('mortar','mortar');if(!Lu&&!guns&&d<22)o.push('charge');}
          else if(!Lu&&td<14&&d<16){if(this.cover())o.push('rip','rip','rip');if(this.mad&&this.parts.mortar.hp>0)o.push('mortar');if(d>6&&Math.random()<.5)o.push('charge');}
          const L=o.filter(k=>k!==this.old),k=pick(L.length?L:o);if(k){this.old=k;this.go(k);}else this.acd=.3;}break;}
      case'gun':{const Lu=this.lure; // it takes a moment to spin up, then walks the stream of fire toward you and through whatever you are behind
        Lu?this.move(Lu.x,Lu.z,TYPE.widow.sp*slow,dt,.5):this.move(this.px,this.pz,TYPE.widow.sp*.45*slow,dt,6);this.turn(to,1.1,dt);dn.spin=1;dn.heat=.8;if(!this.did){this.did=1;G.sound('spiderGun',this,1.1);}
        for(const n of['L','R'])if(this.parts['gun'+n].hp>0)v.set(0,0,2.1).applyMatrix4(r.o['bar'+n].matrixWorld),a<.95&&fx.streak(v.x+this.aim.x*8,v.y+this.aim.y*8,v.z+this.aim.z*8,this.aim.x*16,this.aim.y*16,this.aim.z*16,.016,4,.3,.1,.8);
        if(a>.95){this.bs=(this.bs||0)-dt;while(this.bs<0){this.bs+=.045;this.shoot2();}if(Math.random()<dt*8)G.sound('spiderGun',this,.5);}
        if(a>(this.mad?3.4:2.7)||!guns){this.go('stalk');this.acd=rnd(.9,1.7)/G.diff.agg;}break;}
      case'stab':this.stab(dt,a,d,to);break;
      case'rip':this.rip(dt,a,d);break;
      case'charge':{const w=1.15;dn.fast=true;if(a<w){dn.y=3.9;dn.pitch=-.12;dn.heat=1.4;dn.mand=1;this.vx*=.9;this.vz*=.9;this.turn(Math.atan2(this.px-this.x,this.pz-this.z),2,dt);if(!this.did){this.did=1;G.sound('rev',this,1.4);G.sound('spiderWall',this,.8);}if(Math.random()<dt*30)fx.smoke(this.x-S*3+rnd(-2,2),.3,this.z-C*3+rnd(-2,2),1,1.6,.35);if(d<16)G.shake(dt*1.4);}
        else{dn.y=3;dn.pitch=.16;dn.mand=1;dn.heat=1.2;this.vx=S*14*slow;this.vz=C*14*slow;const X=this.x+S*2.6,Z=this.z+C*2.6;
          for(const q of[...W.props])if(q.alive&&!q.armor&&!q.hang&&Math.hypot(q.x-X,q.z-Z)<3.2){if(wall(q)){W.hurt(q,9999,S*16,5,C*16);G.sound('spiderWall',this,.7);G.shake(.35,this);}else W.hurt(q,500,S*9,5,C*9);}
          for(const e of G.enemies)if(e!==this&&e.alive&&!e.boss&&Math.hypot(e.x-X,e.z-Z)<3)e.hurt(600,S*70,14,C*70);
          if(this.did<2&&p.alive&&p.y<3&&Math.hypot(p.x-X,p.z-Z)<2.6){this.did=2;p.hurt(28,this.x,this.z);const g=Math.sign(dx*C-dz*S)||1;p.vx+=S*9+C*g*8;p.vz+=C*9-S*g*8;p.vy=5;G.shake(.8);}
          const x0=this.x,z0=this.z;this.x+=this.vx*dt;this.z+=this.vz*dt;const ix=this.x,iz=this.z;this.keep();if(a>w+1.7||Math.hypot(ix-this.x,iz-this.z)>.05&&a>w+.3){if(Math.hypot(ix-this.x,iz-this.z)>.05){G.shake(.9,this);G.sound('slam',this,1.5);fx.smoke(this.x+S*4,1.5,this.z+C*4,14,2.4,.5);this.go('stagger');this.short=1.2;}else{this.go('stalk');this.acd=.9;}this.vx*=.2;this.vz*=.2;}this.x-=this.vx*dt;this.z-=this.vz*dt;}break;}
      case'mortar':{this.move(this.px,this.pz,TYPE.widow.sp*.3*slow,dt,10);this.turn(to,1,dt);dn.abd=-.35*clamp(a*3,0,1);dn.heat=1;if(!this.did&&a>.1)G.sound('trapSet',this,.8),this.did=1;if(a>.6){this.sh=(this.sh??0)-dt;if(this.sh<0){this.sh=.2;this.bomb(this.did++);}}if(this.did>7||this.parts.mortar.hp<=0){this.go('stalk');this.acd=1.2;}break;}
      case'blind':{dn.out=true;dn.flail=true;dn.spin=guns?1:0;this.move(this.x+Math.sin(a*2.1+this.fa)*6,this.z+Math.cos(a*1.6+this.fa)*6,3,dt);this.yaw+=Math.sin(a*1.7)*dt*1.6;this.aim.set(Math.sin(this.yaw+Math.sin(a*3)*.9),-.45+.3*Math.sin(a*5),Math.cos(this.yaw+Math.sin(a*3)*.9)).normalize();if(guns&&a>.7&&a<4){this.bs=(this.bs||0)-dt;while(this.bs<0){this.bs+=.07;this.shoot2(.12);}}if(Math.random()<dt*20){this.eye(v,1);fx.sparks(v.x,v.y,v.z,0,0,0,4,[1,.5,.2],6);}
        if(a>6){const e=this.parts.eyes;e.hp=e.max;G.sound('tele',this,1.2);this.go('screech');}break;}
      case'flinch':dn.pitch=-.14*Math.sin(a*8);dn.cock=.25*Math.sin(a*14);this.vx*=.92;this.vz*=.92;if(!this.did){this.did=1;G.sound('spiderHurt',this,.9);this.slow=3;}if(a>.7){this.go('stalk');this.acd=.3;}break;
      case'stagger':{const T=this.short||(this.lure?1.8:4);dn.fix=true;dn.y=a<T-.8?2.5:HIGH;dn.fast=a<.5;dn.roll=.16*Math.sin(a*2.2+this.fa)*(1-a/T);dn.flail=a<.6;this.vx*=.9;this.vz*=.9;dn.hp=.2;if(!this.did&&a>.22){this.did=1;G.sound('slam',this,1.2);G.shake(.7,this);fx.add(P.RING,this.x,.2,this.z,0,0,0,.5,1,8,2,1.2,.7,.7);for(let i=0;i<10;i++)fx.smoke(this.x+rnd(-3,3),.3,this.z+rnd(-3,3),1,1.7,.4);}if(a>T){this.short=0;this.go('stalk');this.acd=.5;}break;}
      case'screech':dn.y=a<.4?HIGH-1.4:HIGH+1.2;dn.pitch=a<.4?.1:-.3;dn.mand=a<.4?0:1+.2*Math.sin(a*60);dn.hp=a<.4?.5:-.1;dn.heat=1.5;this.vx*=.9;this.vz*=.9;this.turn(to,1.2,dt);if(a>.4&&!this.did){this.did=1;G.sound('spiderHurt',this,1.6);G.sound('hullGroan',this,1);G.shake(.9);fx.add(P.RING,this.x,.3,this.z,0,0,0,.8,1,15,1.4,.5,.3,.5);}if(a>1.7){this.go('stalk');this.acd=.4;}break;
      // up into the dark above the lights, and down again
      case'leave':{dn.fast=true;if(a<.55){dn.y=2.6;dn.pitch=-.2;this.vx*=.9;this.vz*=.9;}else{if(!this.did){this.did=1;G.sound('slam',this,1.3);G.shake(.7,this);fx.add(P.RING,this.x,.2,this.z,0,0,0,.5,1,10,3,1.6,.8,.9);this.vy=26;}this.y+=this.vy*dt;dn.hang=1;dn.y=HIGH;if(this.y>30)this.hidden=this.hold=true;}break;}
      case'land':{if(!this.did){this.did=1;this.y=26;this.vy=-16;this.hidden=false;dn.hang=1;}if(this.y>0){this.vy-=30*dt;this.y+=this.vy*dt;dn.hang=clamp(this.y/7,0,1);if(this.y<=0){this.y=0;dn.hang=0;r.ft=null;this.did=2;this.at=0;G.sound('slam',this,1.8);G.sound('boomBig',this,1);G.shake(1);fx.add(P.RING,this.x,.2,this.z,0,0,0,.6,1,14,5,2.4,1.2,1);for(let i=0;i<20;i++)fx.smoke(this.x+rnd(-5,5),.3,this.z+rnd(-5,5),1,2.4,.5);
            for(const q of[...W.props])if(q.alive&&!q.armor&&!q.hang&&Math.hypot(q.x-this.x,q.z-this.z)<5.5)W.hurt(q,9999,(q.x-this.x)*2.4,7,(q.z-this.z)*2.4);if(d<5.5&&p.alive){p.hurt(22,this.x,this.z);p.vx+=dx/d*12;p.vz+=dz/d*12;p.vy=5;}}}
        else{dn.y=a<.5?2.6:HIGH;dn.fast=true;if(a>.9)this.go('screech');}break;}
    }
    if(this.act!=='leave'&&this.act!=='land'||this.y<=0){this.x+=this.vx*dt;this.z+=this.vz*dt;this.keep();}
    this.crowd?.(dt);}
  shoot2(wild=.018){const G=this.G,n=(this.sd^=1)?'L':'R',k=this.parts['gun'+n].hp>0?n:n==='L'?'R':'L';if(!(this.parts['gun'+k].hp>0))return;v.set(rnd(-.15,.15),rnd(-.15,.15),2.2).applyMatrix4(this.r.o['bar'+k].matrixWorld);const q=this.aim,s=wild*1.4*(G.diff.spread||1),X=q.x+rnd(-s,s),Y=q.y+rnd(-s,s),Z=q.z+rnd(-s,s),l=Math.hypot(X,Y,Z);
    G.shot({x:v.x,y:v.y,z:v.z,dx:X/l,dy:Y/l,dz:Z/l,v:52,dmg:3.4,col:[1,.42,.1],len:1.5,push:.6,own:this});G.fx.muzzle(v.x,v.y,v.z,q.x,q.y,q.z,.9,[1,.6,.25]);if(Math.random()<.3)G.fx.light(v.x,v.y,v.z,0xff7a30,26,.07,13);if(Math.random()<.45)G.sound('eshot',this,1.1);if(Math.random()<.3){const b=G.world.chunk(v.x-q.x*2,v.y,v.z-q.z*2,rnd(-2,2),2,rnd(-2,2),.07,0xb08a40,1);b.l=3;}}
  bomb(i){const G=this.G,p=G.player;v.setFromMatrixPosition(this.r.o.mortar.matrixWorld);const T=1.5,x=p.x+p.vx*(.3+i*.12)+rnd(-3,3)*(i?1:0),z=p.z+p.vz*(.3+i*.12)+rnd(-3,3)*(i?1:0),{x:X,y:Y,z:Z}=v;G.sound('rocket',this,.8);G.fx.smoke(X,Y+1,Z,3,1,.2);(this.bombs??=[]).push({x:X,y:Y+1.2,z:Z,vx:(x-X)/T,vz:(z-Z)/T,vy:(.1-Y-1.2+9*T*T)/T,t:T,tx:x,tz:z});}
  // the mission calls this every step, so that bombs keep falling whatever the spider is doing
  rain(dt){const G=this.G,B=this.bombs||[];for(let i=B.length-1;i>=0;i--){const b=B[i];b.t-=dt;b.vy-=18*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;G.fx.add(P.GLOW,b.x,b.y,b.z,0,0,0,.09,.5,.2,8,2.6,.7);if(Math.random()<dt*50)G.fx.add(P.SMOKE,b.x,b.y,b.z,0,.3,0,.9,.2,.7,.3,.28,.27,.4);b.n=(b.n||0)-dt;if(b.n<0){b.n=.16;G.fx.add(P.RING,b.tx,.1,b.tz,0,0,0,.18,2.6,2.4,4,.5,.2,.9);}
      if(b.t<=0){B.splice(i,1);G.explode(b.tx,.6,b.tz,3.4,70,[1,.5,.14],this);}}}
  // ---- front legs as spears ----
  stab(dt,a,d,to){const G=this.G,p=G.player,dn=this.dn,fx=G.fx,n=this.did|0,T=.95/(this.mad?1.3:1),k=a-n*T,i=this.r.hide[n%2?'l1':'l0']?(n%2?0:1):n%2;if(this.r.hide['l'+i]||n>=(this.mad?4:3)){this.go('stalk');this.acd=rnd(.7,1.3)/G.diff.agg;return;}
    this.move(this.px,this.pz,TYPE.widow.sp*.8,dt,4.6);this.turn(to,1.6,dt);dn.mand=.8;dn.leg??={};
    if(k<T*.52){this.sx=p.x+p.vx*.16;this.sz=p.z+p.vz*.16;const e=Math.hypot(this.sx-this.x,this.sz-this.z),m=Math.min(e,11);this.sx=this.x+(this.sx-this.x)/e*m;this.sz=this.z+(this.sz-this.z)/e*m;dn.quick=false;dn.leg[i]=[this.sx*.7+this.x*.3,7.5,this.sz*.7+this.z*.3];dn.pitch=-.12;this.hit=0;if((this.rt=(this.rt||0)-dt)<0){this.rt=.09;fx.add(P.RING,this.sx,.1,this.sz,0,0,0,.1,1.5,1.3,5,.6,.2,1);}}
    else{dn.quick=true;dn.pitch=.14;const y=G.world.ground(this.sx,this.sz,.1,7);dn.leg[i]=[this.sx,y-.25,this.sz];if(k>T*.64&&!this.hit){this.hit=1;G.sound('spiderStep',this,1.5);G.sound('slam',this,.7);G.shake(.4,{x:this.sx,z:this.sz});fx.smoke(this.sx,.2,this.sz,6,1.3,.4);fx.sparks(this.sx,y+.2,this.sz,0,1,0,18,[1,.7,.4],8);fx.decal(this.sx,.015,this.sz,0,1,0,1.3,1);const e=Math.hypot(p.x-this.sx,p.z-this.sz);
        if(e<1.6&&p.alive&&p.y<2.5){p.hurt(TYPE.widow.dmg,this.sx,this.sz);p.vx+=(p.x-this.sx)/(e||1)*8;p.vz+=(p.z-this.sz)/(e||1)*8;p.vy=3;}for(const q of[...G.world.props])if(q.alive&&!q.hang&&!q.armor&&Math.hypot(Math.max(0,Math.abs(q.x-this.sx)-q.h[0]),Math.max(0,Math.abs(q.z-this.sz)-q.h[2]))<.7)G.world.hurt(q,wall(q)?130:400,rnd(-4,4),5,rnd(-4,4));for(const e2 of G.enemies)if(e2!==this&&e2.alive&&!e2.boss&&Math.hypot(e2.x-this.sx,e2.z-this.sz)<1.6)e2.hurt(400,0,20,0);}
      if(k>T){this.did=n+1;dn.leg=null;dn.quick=false;}}}
  // ---- the wall you are hiding behind ----
  cover(){const p=this.G.player,a=this.x-p.x,b=this.z-p.z,d=Math.hypot(a,b)||1;let best=null,bs=5.2;for(const q of this.G.world.props){if(q.t!=='mwall'||!q.alive)continue;const x=q.x-p.x,z=q.z-p.z,l=Math.hypot(x,z);if(l>4.6||Math.hypot(q.x-this.x,q.z-this.z)>12.5)continue;const s=l-(x*a+z*b)/d*.6;if(s<bs){bs=s;best=q;}}return this.cov=best;}
  // two feet hook over the top, the whole panel comes up out of the floor, and then it is thrown
  rip(dt,a,d){const G=this.G,W=G.world,p=G.player,dn=this.dn,fx=G.fx,q=this.cov,L=this.carry;dn.leg??={};dn.mand=.6;const il=this.r.hide.l0?2:0,ir=this.r.hide.l1?3:1;
    if(!L){if(!q?.alive){this.go('stalk');this.acd=.3;return;}const ax=q.h[0]>q.h[2],e=Math.hypot(q.x-this.x,q.z-this.z);this.move(q.x,q.z,5,dt,6.2);this.turn(Math.atan2(q.x-this.x,q.z-this.z),2.2,dt);const sg=(ax?-Math.sign(Math.cos(this.yaw)):Math.sign(Math.sin(this.yaw)))||1;
      const top=q.y+q.h[1];for(const[i,s]of[[il,-1],[ir,1]])dn.leg[i]=[q.x+(ax?s*sg*-.8:0),a<.35?top+2:top-.5,q.z+(ax?0:s*sg*-.8)];if(a>.6&&Math.random()<dt*30)fx.sparks(q.x+rnd(-1,1)*(ax?1:0),top,q.z+rnd(-1,1)*(ax?0:1),0,1,0,5,[1,.6,.2],5);if(a>.6&&this.did<1){this.did=1;G.sound('spiderWall',this,1.3);G.sound('hullGroan',q,.8);}if(a>.6)G.shake(dt*2.2,q);
      if(a>1.05&&e<11){this.lift(q);this.at=0;this.did=0;}else if(a>2.6){this.go('stalk');this.acd=.3;}return;}
    // carrying: L is the panel, drawn by the mission
    const s=Math.sin(this.yaw),c=Math.cos(this.yaw);this.vx*=.9;this.vz*=.9;dn.pitch=-.16;dn.y=HIGH+.6;const tx=this.x+s*5.2,ty=9.4,tz=this.z+c*5.2;
    if(a<1.5){L.x=damp(L.x,tx,2.4,dt);L.y=damp(L.y,ty,3.4,dt);L.z=damp(L.z,tz,2.4,dt);L.rx=damp(L.rx,-.5,2,dt);if(Math.random()<dt*40)fx.smoke(L.x+rnd(-1,1),L.y-2,L.z+rnd(-1,1),1,.8,.5);this.turn(Math.atan2(p.x-this.x,p.z-this.z),1.1,dt);}
    else{const T=.55,X=p.x+p.vx*T*.55,Z=p.z+p.vz*T*.55;L.vx=(X-L.x)/T;L.vz=(Z-L.z)/T;L.vy=(1.2-L.y+7*T*T)/T;L.fly=T;this.carry=null;dn.leg=null;G.sound('dive',this,1.6);this.did=0;this.go('stalk');this.acd=rnd(.6,1.2);return;}
    const k=.9;for(const[i,g]of[[il,1],[ir,-1]])dn.leg[i]=[L.x+c*g*k,L.y+1.4,L.z-s*g*k];}
  lift(q){const G=this.G,W=G.world,x=q.x,y=q.y,z=q.z,ax=q.h[0]>q.h[2];W.take(q);G.sound('spiderWall',q,1.6);G.sound('break',q,1);G.shake(.7,q);for(let i=0;i<14;i++){const e=rnd(-1.4,1.4);G.fx.smoke(x+(ax?e:0),.2,z+(ax?0:e),1,1.1,.4);W.chunk(x+(ax?e:0),rnd(0,.5),z+(ax?0:e),rnd(-3,3),rnd(1,5),rnd(-3,3),rnd(.1,.35),0x5c5a54,i%2);}
    this.carry=W.panels.add({x,y,z,ry:q.ry,rx:0,tint:q.tint});this.los=true;this.onRip?.();}
  // ---- the end: the mission decides how it got here ----
  die(dt){const G=this.G,c=this.com,dn=this.dn,fx=G.fx;c.t+=dt;this.vx=this.vz=0;if(this.carry){this.carry.fly=.1;this.carry=null;}const k=clamp(c.t/1.5,0,1);dn.leg=null;dn.fix=true;dn.y=HIGH*(1-k*k)+1.3*k*k;dn.fast=true;dn.curl=clamp((c.t-.9)/1.2,0,1)*.92;dn.flail=c.t<1.5;dn.roll=k*.3;dn.spin=0;dn.out=c.t>1.5;dn.heat=Math.random()*2*(1-k*.5);dn.mand=1-k;
    if((c.n=(c.n||0)-dt)<0){c.n=rnd(.1,.22);const h=pick(this.hs).p;fx.blast(h.x,h.y,h.z,rnd(1.4,2.8));G.sound('boom',this,.6);G.shake(.25,this);}
    if(!c.h){c.h=1;G.sound('spiderDie',this,1.5);}if(c.t>1.3&&c.h<2){c.h=2;G.sound('slam',this,1.5);G.shake(1);fx.add(P.RING,this.x,.2,this.z,0,0,0,.6,1,13,4,2,1,1);}
    if(c.t>3.1){const n=G.parts.length;G.shatter(this);for(const b of G.parts.slice(n))if(b.n===this.n)b.r=.35;G.explode(this.x,2.4,this.z,10,300,undefined,null,true);G.confetti(this.x,3.5,this.z,80);G.hitStop=.3;G.hazard('fire',{x:this.x,y:1,z:this.z,def:{big:1}});}}
  draw(dt){if(this.hidden)return;super.draw(dt);for(const h of this.hs)if(!this.r.hide[h.j]&&!h.r)h.r=h.o[4];const c=this.G.camP;this.r.far=Math.hypot(c.x-this.x,c.z-this.z)>(this.G.g.qn==='low'?15:26);}
};
