// What boarders bring to a ship you hold: crates full of robots through the roof, and charges on the deck that damage the ship if they go off.
//   const B=new Boarding(G,{name,spots,high,take})   spots(): places [x,z] in the room now, high(): its height, take(n): robots to put in a crate
//   B.gauge(); B.bring({pods:2,charges:3}); B.update(dt); B.clear();   B.hull is what is left of the ship, 1 to 0
import {Geo} from './geo.js';
import {clamp,rnd,pick} from './util.js';
import {P} from './fx.js';
import {Target} from './space.js';
const MT=[.4,.5,0],DK=[.7,.5,0],GL=g=>[0,.5,g],FUSE=30;
const bomb=()=>{const g=new Geo(.5).cyl(0,-.5,0,.75,.95,.35,0x2c3033,DK,{s:18}).cyl(0,.05,0,.42,.42,1,0xff3018,GL(3.2),{s:18}).cyl(0,.62,0,.6,.5,.2,0x3a3f43,DK,{s:18});for(let i=0;i<4;i++){const a=i*1.571;g.box(Math.cos(a)*.6,-.05,Math.sin(a)*.6,.2,1.15,.24,0x9a7a2c,MT,{ry:-a,b:.04});}return g;};
export class Boarding{
  constructor(G,o){Object.assign(this,o);this.G=G;this.hull=1;this.T=[];this.Q=[];this.set=[];}
  get charges(){return this.set.filter(t=>t.alive);}
  gauge(){this.G.orders.gauge(this.name||'Your ship',()=>this.hull);}
  later(t,f){this.Q.push({t,f});}
  far(m,not=[]){const p=this.G.player,L=this.spots().filter(([x,z])=>Math.hypot(x-p.x,z-p.z)>m&&!not.some(q=>Math.hypot(q[0]-x,q[1]-z)<4));return pick(L.length?L:this.spots());}
  bring({pods=0,charges=0}){for(let i=0;i<pods;i++)this.later(2+i*4.5,()=>this.pod(...this.far(4)));if(charges)this.later(6,()=>this.plant(charges));}
  // a ring on the floor shows where it will land
  pod(x,z){const G=this.G,W=G.world,fx=G.fx,L=this.take(3);if(!L.length)return;G.say('Pods incoming');G.sound('torpFall',{x,z},.8);for(let i=0;i<4;i++)this.later(i*.32,()=>fx.add(P.RING,x,.08,z,0,0,0,.45,3.4-i*.5,.6,4,.6,.2,.9));const h=this.high();
    this.later(1.35,()=>{G.sound('torpHit',{x,z},.9);fx.sparks(x,h-.2,z,0,-1,0,40,[1,.6,.2],9);fx.light(x,h-1,z,0xff8a30,80,.5,16);const c=W.prop('container',x,h-1.8,z,{tint:0xb04028});if(c){c.vy=-16;W.falling.add(c);}for(let i=0;i<8;i++)W.chunk(x+rnd(-1.5,1.5),h-.4,z+rnd(-1.5,1.5),rnd(-3,3),-3,rnd(-3,3),rnd(.3,.8),0x4a4f54,i%2);
      for(const k of L){const e=G.spawn(k,x+rnd(-1.2,1.2),z+rnd(-1.2,1.2),{drop:h-1.5});e.stun=.5;}});
    this.later(1.95,()=>{G.shake(.6,{x,z});fx.blast(x,.8,z,2.6);if(Math.hypot(G.player.x-x,G.player.z-z)<2.6)G.player.hurt(14,x,z);});}
  plant(n){const G=this.G,at=[];for(let i=0;i<n;i++)at.push(this.far(6,at));this.set=at.map(([x,z])=>{const t=new Target(G,{n:'Charge',kind:'charge',at:[x,.7,z],h:[.8,.8,.8],hp:230,boom:3.4,cold:1,geo:bomb(),pts:250000,dead:()=>{if(!t.went)G.say(this.charges.length?'Charge cleared':'All charges cleared');}});this.T.push(t);G.fx.sparks(x,.8,z,0,1,0,20);return t;});this.fuse=FUSE;G.sound('clampOn',this.set[0]);G.say('Charges on the deck');
    G.orders.bonus({icon:'break',urgent:true,text:'Shoot their charges',kill:this.set,time:FUSE,trail:false});}
  blow(){const G=this.G;for(const t of this.charges){t.went=true;this.hull=Math.max(.04,this.hull-.18);t.kill(0,0,0);G.fx.blast(t.x,1,t.z,6);G.explode(t.x,1,t.z,5,40);}G.shake(1);G.sound('boomBig');G.say('The hull is hit');}
  clear(){this.Q.length=0;for(const t of this.charges){t.went=true;t.kill(0,0,0,true);}if(this.G.orders.side?.on)this.G.orders.side=null;}
  update(dt){const G=this.G;for(let i=this.Q.length-1;i>=0;i--)if((this.Q[i].t-=dt)<=0)this.Q.splice(i,1)[0].f();for(const t of this.T)t.update(dt);const C=this.charges,o=G.orders.cur;
    if(C.length){this.fuse-=dt;if((this.bp=(this.bp||0)-dt)<0){this.bp=clamp(this.fuse/22,.12,1);G.sound('beat',C[0],.5);for(const t of C)G.fx.add(P.GLOW,t.x,t.y+.2,t.z,0,0,0,.16,.5,1.6,6,.6,.25);}if(this.fuse<=0)this.blow();if(o?.on&&(!o.at||o.mine))o.set({at:C,label:'Charge',trail:false,mine:true});}
    else if(o?.mine)o.set({at:null,mine:false});}
}
