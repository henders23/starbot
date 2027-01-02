// The player's way back from the brink. When a shot should scrap you, you fall on your back in slow motion with a few seconds to
// scrap any robot: do it and your spare core starts you up again. A used core charges with every robot you scrap after that, and is full again at each
// checkpoint and mission start. A mission opts out with edge:false in its definition (say, one that is meant to end with your death).
import {P} from './fx.js';
const TIME=3.6,NEED=14;
export class Edge{
  constructor(G){this.G=G;this.t=0;this.n=NEED;this.used=0;}
  get on(){return this.t>0;}
  get full(){return this.n>=NEED;}
  get level(){return this.n/NEED;}
  get left(){return this.t/TIME;}
  off(){const G=this.G;return G.def.edge===false||G.space.on||!!G.cin||G.player.mod.inf;}
  // called with the blow that would have been the last; true when the player gets the chance
  try(x,z){const G=this.G,p=G.player;if(!this.full||this.on||this.off()||!G.enemies.some(e=>e.alive&&!e.out&&!e.drop&&Math.hypot(e.x-p.x,e.z-p.z)<34))return false;
    this.t=TIME;this.n=0;p.mod.dmg*=2.5;/* even a big one can be finished in time */this.used++;p.hp=1;p.inv=9;G.slowOn=false;const dx=p.x-x,dz=p.z-z,l=Math.hypot(dx,dz)||1;p.tx=dx/l;p.tz=dz/l;p.vx=p.tx*4.5;p.vz=p.tz*4.5;p.vy=2.6;p.dive={t:0,land:false,edge:true};
    const a=p.ammo[p.gun];if(a.m<=0||p.rel>0){p.rel=0;a.m=Math.max(a.m,Math.ceil(p.magOf(p.gun)/2));}G.freeze(.12,true);G.shake(.6);G.sound('playerDie');G.sound('slowon');G.say('Scrap one to get back up');return true;}
  // a robot was scrapped
  got(e){const G=this.G,p=G.player;if(!this.on){if(!this.full&&!e?.boss)this.n++;else if(e?.boss)this.n=NEED;return;}if(this.t>TIME-.2)return;/* too soon to have been meant */
    this.t=0;p.mod.dmg/=2.5;p.hp=Math.max(p.hp,p.max*.4);p.inv=1.6;if(p.dive){p.dive.edge=false;p.dive.land=true;p.dive.up=true;}G.freeze(.1,true);G.stats.back=(G.stats.back||0)+1;G.sound('secondLife');G.say('Back from the scrapheap');G.photos.want(12,'Back from the scrapheap',.18);G.hurtA=0;G.fx.light(p.x,p.y+1,p.z,0x60d8ff,160,.5,16);G.fx.add(P.RING,p.x,p.y+.2,p.z,0,0,0,.6,.5,8,1,3.4,4.4,1);G.fx.sparks(p.x,p.y+1,p.z,0,1,0,40,[.4,.9,1],9);
    for(const q of G.enemies)if(q.alive&&!q.boss&&!q.out){const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz)||1;if(d<7)q.hurt(25,dx/d*40,6,dz/d*40);}}
  update(rdt){if(!this.on)return;const G=this.G,p=G.player;p.inv=1;G.hurtA=Math.max(G.hurtA,.45+.25*Math.sin(G.time*18));p.focus=Math.max(p.focus,.01);if(Math.random()<rdt*30)G.fx.sparks(p.x,p.y+.5,p.z,0,.6,0,2,[.5,.8,1],5);
    if((this.t-=rdt)<=0){this.t=0;p.mod.dmg/=2.5;p.inv=0;p.dive=null;p.hp=0;p.alive=false;G.ars.drop();G.die();}}
}
