// Player and enemies.
import * as THREE from '../vendor/three.module.min.js';
import {clamp,damp,lerp,rnd,pick,angDiff,smooth} from './util.js';
import {pose,muzzle,SCALE} from './robots.js';
import {P} from './fx.js';

export const GUNS=[
  {n:'Twin Hornets',mag:40,rate:.072,dmg:17,spread:.016,v:85,rel:1.0,snd:'smg',col:[1,.75,.3],kick:.25,inf:true,auto:true,len:1.6},
  {n:'Breaker',mag:8,rate:.55,dmg:15,pel:11,spread:.075,v:75,rel:1.3,snd:'shotgun',col:[1,.6,.2],kick:1,res:40,max:64,len:1.1,push:7,both:true},
  {n:'Thresher',mag:120,rate:.05,dmg:24,spread:.028,v:95,rel:1.7,snd:'rotary',col:[.5,.9,1],kick:.35,res:240,max:480,auto:true,len:2,push:2},
  {n:'Sunlance',mag:4,rate:.75,dmg:170,spread:0,v:30,rel:1.7,snd:'rocket',col:[1,.5,.15],kick:1.2,res:12,max:20,rocket:4.6,len:1.2}];

const v=new THREE.Vector3(),u=new THREE.Vector3();
export class Player{
  constructor(G,s){this.G=G;this.r=G.bots.make('hero');Object.assign(this,{x:s.x,y:0,z:s.z,yaw:s.yaw,pitch:-.05,vx:0,vy:0,vz:0,hp:100,max:100,focus:1,cap:1,alive:true,rad:.42,h:1.9,gun:0,cd:0,side:0,rel:0,nades:3,ndcd:0,dive:null,tilt:0,tx:0,tz:1,inv:0,step:0,recL:0,recR:0,bloom:0,aim:new THREE.Vector3(0,0,1),aimPt:new THREE.Vector3(),hurtT:9,shock:0});
    this.own=[true,true,false,false];this.ammo=GUNS.map(g=>({m:g.mag,r:g.res||0}));this.mod={dmg:1,rate:1,mag:1,boom:1,speed:1,leech:0,focus:1,armor:1,pel:0,bounce:0};}
  give(i){const f=!this.own[i];this.own[i]=true;const g=GUNS[i];this.ammo[i].r=Math.min(g.max,this.ammo[i].r+(g.res||0)*(f?1:.5)|0);if(f)this.ammo[i].m=g.mag;return f;}
  magOf(i){return Math.round(GUNS[i].mag*this.mod.mag);}
  swap(i){if(!this.own[i]||i===this.gun)return;this.gun=i;this.rel=0;this.cd=.16;this.G.sound('reload');}
  reload(){const g=GUNS[this.gun],a=this.ammo[this.gun];if(this.rel>0||a.m>=this.magOf(this.gun)||(!g.inf&&a.r<=0))return;this.rel=g.rel;this.G.sound('reload');}
  startDive(ix,iz){if(this.dive||!this.alive)return;let l=Math.hypot(ix,iz);if(l<.2){ix=Math.sin(this.yaw);iz=Math.cos(this.yaw);l=1;}
    this.tx=ix/l;this.tz=iz/l;const s=8.4*this.mod.speed;this.vx=this.tx*s;this.vz=this.tz*s;this.vy=4.6;this.dive={t:0,land:false};this.G.sound('dive');this.G.stats.dives++;}
  update(dt,rdt,I){
    const G=this.G,W=G.world;this.hurtT+=dt;this.inv=Math.max(0,this.inv-dt);
    const s=Math.sin(this.yaw),c=Math.cos(this.yaw);
    // I.mx: right, I.mz: forward
    const wx=s*I.mz-c*I.mx,wz=c*I.mz+s*I.mx;
    if(this.alive){
      if(this.dive){const d=this.dive;d.t+=dt;this.tilt=damp(this.tilt,d.up?0:1,d.up?9:13,dt);
        if(!d.land){if(this.y<=this.gy+.001&&d.t>.15&&this.vy<=0){d.land=true;d.t=0;G.sound('land');G.shake(.22);G.fx.smoke(this.x,.1,this.z,4,.9,.25);}}
        else{const k=Math.exp(-4.2*dt);this.vx*=k;this.vz*=k;if(!d.up&&(d.t>.5||d.t>.2&&Math.hypot(I.mx,I.mz)>.3))d.up=true;if(d.up&&this.tilt<.12){this.dive=null;}
          if(Math.random()<dt*40&&Math.hypot(this.vx,this.vz)>2)G.fx.sparks(this.x+this.tx*.5,.08,this.z+this.tz*.5,0,.3,0,3);}
      }else{this.tilt=damp(this.tilt,0,12,dt);const sp=(I.aim?3.1:5.7)*this.mod.speed*(I.mz<-.1?.86:1),k=this.y>this.gy+.05?3:13;this.vx=damp(this.vx,wx*sp,k,dt);this.vz=damp(this.vz,wz*sp,k,dt);
        const v2=Math.hypot(this.vx,this.vz);this.step+=v2*dt;if(this.step>1.75){this.step=0;G.sound('step');}}
    }else{this.vx*=Math.exp(-3*dt);this.vz*=Math.exp(-3*dt);this.tilt=damp(this.tilt,1,6,dt);}
    for(const q of W.vents){const dx=q.x-this.x,dz=q.z-this.z,d=Math.hypot(dx,dz);if(d<14&&d>1.2){const f=dt*34/(1+d*.35);this.vx+=dx/d*f;this.vz+=dz/d*f;}}
    this.move(dt);
    // weapons
    this.cd-=dt;this.ndcd-=dt;this.recL=damp(this.recL,0,14,dt);this.recR=damp(this.recR,0,14,dt);this.bloom=damp(this.bloom,0,7,dt);
    if(this.rel>0){this.rel-=dt;if(this.rel<=0){const g=GUNS[this.gun],a=this.ammo[this.gun],n=this.magOf(this.gun)-a.m;if(g.inf)a.m+=n;else{const q=Math.min(n,a.r);a.m+=q;a.r-=q;}}}
    if(this.alive&&I.fire&&this.cd<=0&&this.rel<=0)this.fire(I);
    if(this.alive&&I.nade&&this.ndcd<=0&&this.nades>0){this.nades--;this.ndcd=.5;I.nade=false;const o=v.set(this.x-c*.3,this.y+1.5,this.z+s*.3);u.copy(this.aim);G.nade(o.x,o.y,o.z,u.x*15+this.vx*.4,u.y*15+3.2,u.z*15+this.vz*.4);G.sound('dive');}
    if(this.alive&&I.shock&&this.shock<=0&&this.focus>=.45){I.shock=false;this.focus-=.45;this.shock=1;G.shockwave(this.x,this.y,this.z);}this.shock-=dt;
    if(this.alive&&this.hurtT>4&&this.hp<35)this.hp=Math.min(35,this.hp+dt*9);
  }
  move(dt){const W=this.G.world,n=Math.max(1,Math.ceil(Math.hypot(this.vx,this.vz)*dt/.3)),low=this.tilt>.5;
    const smash=c=>{const p=c.prop;if(!p||!this.dive)return false;const sp=Math.hypot(this.vx,this.vz);if(sp<4)return false;if(p.t==='glass'||p.t==='crate'||p.t==='small'||p.t==='console'||p.t==='block'){W.hurt(p,999,this.vx*.9,2,this.vz*.9);this.G.shake(.18);if(p.t!=='glass'){this.vx*=.93;this.vz*=.93;}return true;}return false;};
    for(let i=0;i<n;i++){this.x+=this.vx*dt/n;this.z+=this.vz*dt/n;W.push(this,this.rad,low?.9:this.h,this.dive?.35:.66,smash);}
    this.vy-=(this.dive?10.5:18)*dt;this.y+=this.vy*dt;this.gy=W.ground(this.x,this.z,.28,this.y+.66);if(this.y<=this.gy){if(this.gy-this.y>.05&&!this.dive)this.y=damp(this.y,this.gy,18,dt);else this.y=this.gy;if(this.vy<0)this.vy=0;if(this.gy-this.y>.7)this.y=this.gy;}
    const rm=W.roomAt(this.x,this.z);if(rm&&this.y+2>rm.h){this.y=rm.h-2;this.vy=Math.min(0,this.vy);}}
  fire(I){const G=this.G,g=GUNS[this.gun],a=this.ammo[this.gun];if(a.m<=0){if(!g.inf&&a.r<=0){G.sound('empty');this.cd=.25;for(const q of[2,1,0])if(this.own[q]&&(this.ammo[q].m||this.ammo[q].r)){this.swap(q);break;}}else this.reload();return;}
    a.m--;this.cd=g.rate/this.mod.rate;this.side^=1;const sd=this.side?'R':'L';this.pose(0);muzzle(this.r,sd,v);
    // stop shots starting on the far side of cover
    const ch=this.y+(this.tilt>.5?.5:1.45),dx=v.x-this.x,dy=v.y-ch,dz=v.z-this.z,l=Math.hypot(dx,dy,dz)||1;const h=G.world.ray(this.x,ch,this.z,dx/l,dy/l,dz/l,l);if(h.c)v.set(this.x+dx/l*(h.t-.05),ch+dy/l*(h.t-.05),this.z+dz/l*(h.t-.05));
    u.copy(this.aimPt).sub(v).normalize();const n=(g.pel||1)+(g.pel?this.mod.pel*3:0),sp=g.spread*(I.aim?.45:1)*(1+this.bloom*.7);
    for(let i=0;i<n;i++){const X=u.x+rnd(-sp,sp),Y=u.y+rnd(-sp,sp),Z=u.z+rnd(-sp,sp),q=Math.hypot(X,Y,Z);G.shot({x:v.x,y:v.y,z:v.z,dx:X/q,dy:Y/q,dz:Z/q,v:g.v*rnd(.95,1.05),dmg:g.dmg*this.mod.dmg,mine:true,col:g.col,len:g.len,rocket:g.rocket&&g.rocket*Math.sqrt(this.mod.boom),push:g.push||1.2,bounce:this.mod.bounce});}
    G.stats.shots+=n;this['rec'+sd]=Math.min(1.3,g.kick*1.1);if(g.both)this.recL=this.recR=1;this.bloom=Math.min(2,this.bloom+.25);
    G.fx.add(P.GLOW,v.x+u.x*.1,v.y+u.y*.1,v.z+u.z*.1,0,0,0,.05,.3+g.kick*.25,.1,g.col[0]*9,g.col[1]*9,g.col[2]*9);G.fx.streak(v.x+u.x*.3,v.y+u.y*.3,v.z+u.z*.3,u.x*.9,u.y*.9,u.z*.9,.09+g.kick*.06,g.col[0]*8,g.col[1]*8,g.col[2]*8);
    G.fx.light(v.x,v.y+.2,v.z,new THREE.Color(...g.col),10+g.kick*16,.07,9);G.sound(g.snd);G.shake(g.kick*.11);G.recoil(g.kick);
    if(!g.rocket)G.casing(v.x-u.x*.4,v.y,v.z-u.z*.4,this.yaw);if(a.m<=0)this.reload();}
  hurt(d,x,z){if(!this.alive||this.inv>0||this.G.state!=='play')return;const G=this.G;d*=this.mod.armor*G.diff.taken*(this.dive&&!this.dive.land?.45:1);this.hp-=d;this.hurtT=0;G.hurtFx(d,x,z);if(this.hp<=0){this.hp=0;this.alive=false;this.vx+=(this.x-x)*.5;this.tx=this.x-x;this.tz=this.z-z;G.die();}}
  pose(dt){const q=this.st||(this.st={aim:this.aim});Object.assign(q,{x:this.x,y:this.y,z:this.z,yaw:this.yaw,vx:this.vx,vz:this.vz,tilt:this.tilt,tx:this.tx,tz:this.tz,air:this.y>(this.gy||0)+.1,recL:this.recL,recR:this.recR,recoil:this.bloom*.4,prone:this.dive?.land,relaxed:!!this.relaxed,crouch:this.rel>0?.12:0});pose(this.r,q,dt);this.r.root.updateMatrixWorld(true);}
}

const TYPE={
  trooper:{hp:62,sp:3.5,rad:.42,h:1.95,far:13,near:5,burst:4,gap:.13,dmg:8,cool:[1.1,2.2],wind:.38,spread:.055,v:25,pts:100,col:[1,.28,.1]},
  hunter:{hp:95,sp:4.8,rad:.42,h:1.95,far:8,near:3,burst:1,pel:6,gap:.1,dmg:7,cool:[1.3,2.1],wind:.42,spread:.1,v:22,pts:180,col:[1,.6,.12]},
  heavy:{hp:420,sp:1.9,rad:.72,h:2.5,far:16,near:4,burst:16,gap:.085,dmg:7,cool:[1.5,2.4],wind:.8,spread:.075,v:24,pts:500,col:[1,.3,.1]},
  warden:{hp:2600,sp:2.3,rad:.9,h:3.2,far:15,near:5,burst:24,gap:.07,dmg:8,cool:[1,1.7],wind:.7,spread:.085,v:25,pts:5000,col:[1,.12,.3]},
  drone:{hp:34,sp:4.6,rad:.4,h:.7,far:10,near:5,burst:3,gap:.12,dmg:6,cool:[1,2],wind:.3,spread:.06,v:23,pts:120,col:[1,.35,.1],fly:true},
  mite:{hp:20,sp:7,rad:.3,h:.6,far:0,near:0,dmg:28,pts:60,col:[1,.3,.1],mite:true}};
const A={x:0,z:0,d:0};
export class Enemy{
  constructor(G,n,x,z,o={}){const t=this.t=TYPE[n];this.G=G;this.n=n;this.r=G.bots.make(n);Object.assign(this,{x,z,y:o.drop??0,yaw:o.yaw??rnd(6.28),vx:0,vy:0,vz:0,hp:t.hp*(o.hp||1)*G.diff.hp,rad:t.rad,h:t.h,alive:true,state:o.idle?'idle':'fight',cd:rnd(.5,1.6),shots:0,wind:0,str:pick([-1,1]),strT:rnd(2),think:rnd(.25),los:false,aim:new THREE.Vector3(0,0,1),tilt:0,tx:0,tz:1,stun:0,fh:rnd(1.9,3),rec:0,wp:null,miss:3});this.max=this.hp;this.fa=rnd(6.28);if(o.drop)this.drop=true;if(t.fly)this.y=o.drop??this.fh;}
  get cy(){return this.y+(this.t.fly?0:this.t.mite?.34:this.h*.58);}
  alert(){if(this.state==='idle'){this.state='fight';this.cd=rnd(.25,.9);this.G.fx.add(P.GLOW,this.x,this.y+this.h+.3,this.z,0,.6,0,.4,.22,.05,8,1.4,.3);}}
  update(dt){const G=this.G,W=G.world,p=G.player,t=this.t;this.rec=damp(this.rec,0,12,dt);
    for(const q of W.vents){const dx=q.x-this.x,dz=q.z-this.z,d=Math.hypot(dx,dz);if(d<13&&this.n!=='warden'){const f=dt*(this.n==='heavy'?55:150)/(1+d*.3);this.vx+=dx/d*f;this.vz+=dz/d*f;this.alert();this.stun=Math.max(this.stun,.3);if(d<1.5||this.out){this.out=true;}}}
    if(this.out){this.ot=(this.ot||0)+dt;this.vx*=1+dt;this.vz*=1+dt;this.x+=this.vx*dt;this.z+=this.vz*dt;this.y+=dt*1.2;this.tilt=damp(this.tilt,1,5,dt);this.tx=this.vx;this.tz=this.vz;if(this.ot>1.1){if(this.alive)G.kill(this,0,0,0,'space');else{this.gone=true;G.stats.space++;}}return;}
    if(this.topple!==undefined){ // flung corpse: flies, lands, then bursts apart
      this.topple-=dt;this.tilt=damp(this.tilt,1,11,dt);this.vy-=15*dt;this.y+=this.vy*dt;const g=W.ground(this.x,this.z,.2,this.y+.4);if(this.y<g){this.y=g;this.vy*=-.2;const k=Math.exp(-5*dt);this.vx*=k;this.vz*=k;}this.x+=this.vx*dt;this.z+=this.vz*dt;
      const hit=W.push(this,.35,1,.3,c=>{if(c.prop&&Math.hypot(this.vx,this.vz)>3&&(c.prop.t!=='container')){W.hurt(c.prop,60,this.vx,1,this.vz);return true;}return false;});
      if(Math.random()<dt*25)G.fx.sparks(this.x,this.y+.6,this.z,0,.5,0,3,[.6,.8,1],4);if(this.topple<=0||hit)G.shatter(this);return;}
    const dx=p.x-this.x,dz=p.z-this.z,d=Math.hypot(dx,dz)||.01;
    if(this.drop){this.vy-=20*dt;this.y+=this.vy*dt;const g=t.fly?this.fh:W.ground(this.x,this.z,.3,this.y+.3);if(this.y<=g){this.y=g;this.drop=false;this.vy=0;if(!t.fly){G.sound('land',this,1.1);G.shake(.14,this);G.fx.smoke(this.x,g+.1,this.z,5,1.1,.3);G.fx.add(P.RING,this.x,g+.1,this.z,0,0,0,.35,.3,2,3,1,.3,.8);}}return;}
    this.stun-=dt;
    if(this.state==='idle'){this.think-=dt;if(this.think<0){this.think=.25;if(d<13&&W.sees(this,this.cy,p,p.y+1.2)&&(d<4||Math.abs(angDiff(Math.atan2(dx,dz),this.yaw))<1.15))G.alertAll();}return;}
    this.think-=dt;if(this.think<=0){this.think=rnd(.15,.28);this.los=p.alive&&W.sees(this,this.y+(t.fly?0:this.h*.75),p,p.y+(p.tilt>.5?.4:1.25));}
    const ay=p.y+(p.tilt>.5?.35:1.15);
    let mx=0,mz=0;
    if(t.mite){W.toward(this.x,this.z,A);if(d<3&&this.los){A.x=dx/d;A.z=dz/d;}mx=A.x;mz=A.z;const w=Math.sin(G.time*5+this.fa)*.5;mx+=-A.z*w;mz+=A.x*w;
      if(d<2.1&&this.fuse===undefined&&p.alive){this.fuse=.42;this.vy=3.4;G.sound('tele',this);}if(this.fuse!==undefined){this.fuse-=dt;this.r.flash=Math.sin(G.time*60)>0?1:0;if(this.fuse<=0){G.kill(this,0,2,0,'self');return;}}}
    else{this.strT-=dt;if(this.strT<0){this.strT=rnd(.8,2.4);this.str=pick([-1,1,1,-1,0]);}
      if(this.los&&d<t.far){const s=this.str*.8;mx=-dz/d*s;mz=dx/d*s;if(d<t.near){mx-=dx/d;mz-=dz/d;}else if(d>t.far*.7){mx+=dx/d*.5;mz+=dz/d*.5;}if(this.shots>0||this.wind>0){mx*=.35;mz*=.35;}}
      else if(t.fly&&d<14){mx=dx/d;mz=dz/d;}else{W.toward(this.x,this.z,A);mx=A.x;mz=A.z;}}
    for(const e of G.enemies){if(e===this||!e.alive)continue;const ex=this.x-e.x,ez=this.z-e.z,q=ex*ex+ez*ez,R=this.rad+e.rad+.35;if(q<R*R&&q>1e-4){const l=Math.sqrt(q);mx+=ex/l*(R-l)*3;mz+=ez/l*(R-l)*3;}}
    const l=Math.hypot(mx,mz);if(l>1){mx/=l;mz/=l;}const sp=t.sp*(this.stun>0?.15:1)*(G.diff.sp),k=this.stun>0?3:7;
    this.vx=damp(this.vx,mx*sp,k,dt);this.vz=damp(this.vz,mz*sp,k,dt);const ox=this.x,oz=this.z;this.x+=this.vx*dt;this.z+=this.vz*dt;
    const heavy=this.n==='heavy'||this.n==='warden';
    const bump=W.push(this,this.rad,this.h,t.fly?.2:.66,c=>{const q=c.prop;if(heavy&&q&&!q.armor&&q.t!=='window'){W.hurt(q,dt*260,this.vx*2,1,this.vz*2);return q.t!=='container';}if(q&&q.def.glass&&q.t==='glass'){W.hurt(q,99,this.vx,0,this.vz);return true;}return false;});
    if(bump&&this.los&&Math.random()<dt*3)this.str*=-1;
    if(t.fly){this.y=damp(this.y,Math.min(this.fh+Math.sin(G.time*1.3+this.fa)*.4,(W.roomAt(this.x,this.z)?.h||4)-1),3,dt);}
    else{this.vy-=18*dt;this.y+=this.vy*dt;const g=W.ground(this.x,this.z,.25,this.y+.66);if(this.y<g){this.y=g;this.vy=Math.max(0,this.vy);}}
    // face and aim
    const want=this.los||d<6||t.mite?Math.atan2(dx,dz):Math.atan2(this.vx||dx,this.vz||dz);this.yaw+=clamp(angDiff(want,this.yaw),-dt*(heavy?3:8),dt*(heavy?3:8));
    const ad=Math.hypot(dx,ay-this.cy,dz);v.set(dx/ad,(ay-this.cy)/ad,dz/ad);this.aim.lerp(v,1-Math.exp(-dt*(this.shots>0?(heavy?2.2:4):9))).normalize();
    if(t.mite||!p.alive)return;
    this.cd-=dt;
    if(this.wind>0){this.wind-=dt;this.tele();if(this.wind<=0){if(this.vol){this.volley();}else this.shots=t.burst;this.sh=0;}}
    else if(this.shots>0){this.sh-=dt;if(this.sh<=0&&this.stun<=.05){this.sh=t.gap;this.shots--;this.shoot();if(!this.shots){this.cd=rnd(...t.cool)/G.diff.agg;}}}
    else if(this.cd<=0&&this.los&&d<30&&this.stun<=0&&G.shooters<G.diff.tokens){this.wind=t.wind;this.vol=this.n==='warden'&&Math.random()<.45||this.n==='heavy'&&Math.random()<.25;G.sound('tele',this,.35);}
    if(this.n==='warden'){if(d<4.2&&!(this.stomp>0)){this.stomp=3.2;G.fx.add(P.RING,this.x,.15,this.z,0,0,0,.5,6,.5,5,.5,1,1);this.stq=.5;G.sound('tele',this);}this.stomp-=dt;if(this.stq>0){this.stq-=dt;if(this.stq<=0){G.explode(this.x,.5,this.z,5,24,[1,.15,.35],this);}}
      if(!this.half&&this.hp<this.max*.55){this.half=true;G.wardenHalf(this);}}
  }
  tele(){const m=muzzle(this.r,this.r.o.faR?'R':'',u);this.G.fx.streak(m.x,m.y,m.z,this.aim.x*.5,this.aim.y*.5,this.aim.z*.5,.12,7,.9,.3);if(this.n!=='drone'){const L=Math.min(14,Math.hypot(this.G.player.x-m.x,this.G.player.z-m.z));this.G.fx.streak(m.x+this.aim.x*L/2,m.y+this.aim.y*L/2,m.z+this.aim.z*L/2,this.aim.x*Math.min(L,9.5),this.aim.y*Math.min(L,9.5),this.aim.z*Math.min(L,9.5),.014,2.5,.25,.1,.7);}}
  shoot(){const G=this.G,t=this.t,m=muzzle(this.r,this.r.o.faR?'R':'',v),p=G.player;this.rec=1;
    const q=this.aim,miss=p.dive?1.9:Math.hypot(p.vx,p.vz)>3?1.25:1,s=t.spread*miss*G.diff.spread;
    for(let i=0;i<(t.pel||1);i++){const X=q.x+rnd(-s,s),Y=q.y+rnd(-s,s)*.6,Z=q.z+rnd(-s,s),l=Math.hypot(X,Y,Z);G.shot({x:m.x,y:m.y,z:m.z,dx:X/l,dy:Y/l,dz:Z/l,v:t.v,dmg:t.dmg,mine:false,col:t.col,len:.9,push:1,own:this});}
    G.fx.add(P.GLOW,m.x,m.y,m.z,0,0,0,.06,.35,.1,t.col[0]*9,t.col[1]*9,t.col[2]*9);G.fx.light(m.x,m.y,m.z,0xff6a30,7,.06,7);G.sound('eshot',this);}
  volley(){const G=this.G,m=muzzle(this.r,'L',v),p=G.player;this.vol=false;this.cd=rnd(...this.t.cool)+.5;const n=this.n==='warden'?5:2;
    for(let i=0;i<n;i++){const s=(i-(n-1)/2)*.14,X=this.aim.x*Math.cos(s)-this.aim.z*Math.sin(s),Z=this.aim.z*Math.cos(s)+this.aim.x*Math.sin(s);G.shot({x:m.x,y:m.y,z:m.z,dx:X,dy:this.aim.y+.05,dz:Z,v:13,dmg:26,mine:false,col:[1,.3,.2],len:.7,rocket:2.8,own:this,push:4,home:p});}G.sound('rocket',this);}
  hurt(d,ix,iy,iz,head){if(!this.alive)return;this.alert();if(this.state==='fight'&&this.G.calm)this.G.alertAll();this.hp-=d;this.r.flash=1;const hv=this.n==='heavy'?.25:this.n==='warden'?.05:1;this.vx+=ix*.28*hv;this.vz+=iz*.28*hv;if(d*hv>26){this.stun=Math.max(this.stun,.35);this.wind=0;}
    if(this.hp<=0)this.G.kill(this,ix,iy,iz,head?'head':'gun');}
  draw(dt){if(this.r.k.kind!=='biped'){if(this.out)this.spin=(this.spin||0)+dt*5;}const q=this.st||(this.st={aim:this.aim});Object.assign(q,{x:this.x,y:this.y,z:this.z,yaw:this.yaw,vx:this.vx,vz:this.vz,tilt:this.tilt,tx:this.tx,tz:this.tz,air:this.drop||this.fuse!==undefined,recR:this.rec,recL:this.rec*(this.n==='heavy'?0:1),relaxed:this.state==='idle',spin:this.spin});if(this.state==='idle')this.aim.set(Math.sin(this.yaw),-.1,Math.cos(this.yaw));pose(this.r,q,dt);this.G.bots.draw(this.r);}
}
