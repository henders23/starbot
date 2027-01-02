// The rail cutter: a raider that flies up beside the train and sends robots across. Shoot both lift engines and it goes into the rail.
import * as THREE from '../../vendor/three.module.min.js';
import {Geo} from '../geo.js';
import {rnd,pick,smooth} from '../util.js';
import {P} from '../fx.js';
import {Target} from '../space.js';
const HP=Math.PI/2,MT=[.4,.5,0],DK=[.7,.5,0],CH=[.95,.25,0],GL=g=>[0,.5,g],UP=new THREE.Vector3(0,1,0);
export class Cutter{
  constructor(G,x,o={}){this.G=G;this.x=x;this.o=o;this.t=0;this.n=o.n||9;this.sp=1.2;this.targets=[];const a=0x5c2a20,b=0x2b2e31,g=new Geo(.35);
    g.box(0,-.6,0,21,2,6.4,a,MT,{b:.3}).box(0,-1.9,0,17,1.4,4.6,b,DK,{b:.3,t:[1.1,1.1]}).box(12,-.5,0,5,1.7,5,a,MT,{b:.3,t:[.55,.6,-.8,0]}).box(0,.46,0,20,.12,6,0x4a4d4f,DK,{b:.03}).box(5.5,1.6,1.4,5,2.4,3.2,a,MT,{b:.3,t:[.75,.8]}).box(7.6,1.9,1.4,1.2,.7,2.6,0xffc070,GL(2.4),{b:.1}).box(-10.8,-.5,0,1.2,2.4,6.2,b,DK,{b:.15});
    for(const s of[-1,1]){g.cyl(-11.8,-.5,s*1.8,1,.8,1.8,b,DK,{rz:HP,s:18}).cyl(-12.75,-.5,s*1.8,.8,.8,.1,0xffa860,GL(8),{rz:HP,s:18}).box(0,.75,s*3,20,.5,.16,0xa87a1c,MT,{b:.03});for(let i=0;i<6;i++)g.box(-8+i*3.4,-.5,s*3.24,1.5,.5,.06,0xffc890,GL(1.6));}
    for(let i=0;i<7;i++)g.box(-8.4+i*1.5,1,-2.9,.1,.9,.1,b,DK);for(const q of[-8.2,8.2])g.box(q,-.2,-3.6,1.6,.7,2.4,b,DK,{b:.1}).ring(q,-1.5,-4.8,1,.18,0xff7a30,GL(4),{rx:HP,s:20});
    this.g=new THREE.Group();this.m=new THREE.Mesh(g.build(),G.world.mHull);this.m.castShadow=true;this.g.add(this.m);G.world.scene.add(this.g);this.at(-130,-2,34);G.say('Rail cutter alongside');G.sound('gantryBy',null,1);}
  at(x,y,z){this.g.position.set(this.x+x,y,z);}
  dock(){const G=this.G,x=this.x,w=G.world;this.solids=[w.solid(x-10,-2,11,x+10,.5,17.4,{}),w.solid(x+3,.4,13.4,x+8,2.8,16.6,{})];
    const eng=()=>{const g=new Geo(.6).cyl(0,0,0,.95,.8,1.5,0x3a3e41,DK,{s:18}).ring(0,.55,0,.95,.13,0xa87a1c,MT,{rx:HP,s:20}).cyl(0,.5,0,.7,.7,.7,0xff9040,GL(4),{s:16}).cyl(0,-.85,0,.75,.75,.2,0xffb060,GL(7),{s:16});for(let i=0;i<6;i++){const a=i*1.047;g.box(Math.sin(a)*.95,0,Math.cos(a)*.95,.16,1.5,.16,0x8d9094,MT,{ry:a});}return g;};
    this.eng=[-8.2,8.2].map(q=>new Target(G,{at:[x+q,.7,9.3],h:[1.05,.95,1.05],hp:520,n:'Lift engine',geo:eng(),boom:4,pts:900000,cold:1}));
    const hd=new Geo(.6).box(0,0,0,1.3,.9,1.5,0x5c2a20,MT,{b:.12}).cyl(-.3,0,1.6,.13,.15,2.4,0x2a2d30,CH,{rx:HP}).cyl(.3,0,1.6,.13,.15,2.4,0x2a2d30,CH,{rx:HP});
    this.gun=new Target(G,{at:[x-3.5,1.5,13.6],h:[.9,1,.9],hp:300,n:'Turret',geo:new Geo(.6).cyl(0,-.7,0,.9,1.1,.8,0x2b2e31,DK,{s:16}),head:hd,up:UP,kind:'flak',boom:3.5,pts:400000,cold:1});this.targets=[...this.eng,this.gun];this.in=true;}
  // a robot jumps the gap: k from here to there, in a little under a second
  static leap(G,k,x,y,z,X,Z){const e=G.spawn(k,X,Z);const T=.95;e.x=x;e.y=y;e.z=z;e.yaw=Math.atan2(X-x,Z-z);e.vx=(X-x)/T;e.vz=(Z-z)/T;if(!e.t.fly){e.air=true;e.vy=(8*T*T-y)/T;}e.hsOk=false;e.fromSide=true;G.fx.sparks(x,y+.3,z,0,.6,0,6,[1,.7,.3],6);G.sound('dive',e);return e;}
  update(dt){const G=this.G,fx=G.fx,t=this.t+=dt;if(this.gone)return;
    if(this.dead){const k=this.dt+=dt;this.vy-=9*dt;this.g.position.x-=(10+k*46)*dt;this.g.position.y+=this.vy*dt;this.g.position.z+=(7+k*5)*dt;this.g.rotation.x+=dt*1.5;this.g.rotation.y+=dt*.9;this.g.rotation.z-=dt*(.4+k);const q=this.g.position;for(let i=0;i<2;i++)fx.fire(q.x+rnd(-8,8),q.y+rnd(-1,2),q.z+rnd(-3,3),2.6,1,1);
      if((this.bn=(this.bn||0)-dt)<0){this.bn=.2;fx.burst(q.x+rnd(-8,8),q.y,q.z+rnd(-3,3),rnd(2,4),undefined,.4);G.sound('boom',G.player,.8);}
      if(k>1.25){this.gone=true;this.g.visible=false;fx.burst(q.x,q.y,q.z,20,[1,.5,.14],2);for(let i=0;i<5;i++)G.dly.push({t:.1+i*.13,f:()=>fx.burst(q.x-i*7+rnd(-5,5),q.y+rnd(-6,6),q.z+rnd(-8,8),rnd(6,11))});for(let i=0;i<40;i++){const b=G.world.chunk(q.x+rnd(-9,9),q.y,q.z+rnd(-3,3),rnd(-30,4),rnd(2,20),rnd(-22,12),rnd(.4,1.8),pick([0x5c2a20,0x2b2e31,0x4a4f54]),i%2);b.l=rnd(2,3.5);}fx.light(G.player.x,4,6,new THREE.Color(1,.6,.25),320,.8,46);G.sound('carCrash',null,1.6);G.sound('boomBig',null,1.5);G.shake(1);G.freeze(.12,true);G.space.flash=.35;G.say('Cutter destroyed');this.o.done?.();}return;}
    if(!this.in){const k=smooth(0,1,Math.min(1,t/3.6));this.at(-130*(1-k)**1.6,-2+2*k-.1,34-20*k);this.g.rotation.x=(1-k)*.35;if(t>=3.6){this.at(0,0,14);this.g.rotation.x=0;this.dock();this.o.ready?.(this);}}
    for(const q of[-1,1])if(Math.random()<dt*40)fx.add(P.GLOW,this.g.position.x-13,this.g.position.y-.5,this.g.position.z+q*1.8,-rnd(10,20),0,0,.3,.9,.2,7,3,1);
    if(!this.in)return;
    if(!this.eng.some(e=>e.alive)){this.dead=true;this.dt=0;this.vy=3;for(const s of this.solids)G.world.remove(s);if(this.gun.alive)this.gun.kill(0,0,0,true);for(const q of this.targets)q.g.visible=false;G.sound('partOff',G.player);G.sound('boomBig',null,1);G.shake(.6);G.slowT=1.1;return;}
    if((this.sp-=dt)<0&&this.n>0&&G.enemies.filter(e=>e.alive).length<7&&G.player.alive){this.sp=rnd(1.5,2.6);this.n--;const k=pick(['trooper','trooper','reaper','hunter','trooper']);this.o.sent?.(Cutter.leap(G,k,this.x+rnd(-7,2),.6,rnd(11.4,13),this.x+rnd(-9,9),rnd(-3.5,3.5)));}}
}
