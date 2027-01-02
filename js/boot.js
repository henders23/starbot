// The big boot (F). A kick that sends a robot flying, and a flying robot is a bowling ball: it flattens every robot it hits, and they fly on too.
// Needs no ammunition, and a robot scrapped by the kick itself always drops some, so it is the way out when the guns run dry.
import {stunt} from './pressure.js';
import {P} from './fx.js';import {knock} from './combat.js';
const REACH=3.1,GAP=.75,TIME=.42,HIT=.11;
export class Boot{
  constructor(G){this.G=G;this.cd=0;this.t=0;this.chain=0;this.chT=0;try{this.known=localStorage.getItem('sb5_boot');}catch{}}
  press(){const G=this.G,p=G.player;if(this.cd>0||!p.alive||p.held||p.dive&&!p.dive.jet||G.space.on||G.cin||G.edge.on)return;this.cd=GAP;this.t=TIME;if(!this.known){this.known=1;try{localStorage.setItem('sb5_boot',1);}catch{}}this.done=false;G.sound('dive');
    const s=Math.sin(p.yaw),c=Math.cos(p.yaw);this.x=s;this.z=c;if(this.pick(REACH+1.6)){p.vx+=s*7;p.vz+=c*7;}/* step into it */}
  pick(r){const G=this.G,p=G.player;let b=null,d=r;for(const e of G.enemies)if(e.alive&&!e.out&&!(e.hack>0)){const x=e.x-p.x,z=e.z-p.z,l=Math.hypot(x,z)||.01,q=l-e.rad;if(q<d&&(x*this.x+z*this.z)/l>.45&&Math.abs((e.t?.fly?e.y-1:e.y)-p.y)<1.8){d=q;b=e;}}return b;}
  // throw a robot along dx,dz; n is how many it has come through
  fling(e,dx,dz,v,d,n){const G=this.G;if(!e.r||!e.t||e.boss||e.craft){e.hurt(d,dx*12,2,dz*12);return;}
    const big=e.t.smash,k=v*(big?.55:1);if(e.hp<=d&&!e.ice){G.kill(e,dx*60,10,dz*60,'boot');if(!e.gone&&!e.com){e.topple=1.1;e.vx=dx*k*1.15;e.vz=dz*k*1.15;e.vy=4.6;}if(!n)G.drop(e.x,e.z,'ammo',.5);}
    else{e.hurt(d,dx*10,3,dz*10);if(e.alive){knock(e,dx,dz,40);e.vx=dx*k;e.vz=dz*k;if(!big)e.vy=4;}}
    e.bowl=.85;e.bowlN=n;e.bowlV=k;}
  // a live grenade at your feet goes back where it came from
  punt(){const G=this.G,p=G.player;let b=null,d=3.4;for(const n of G.nades){const x=n.x-p.x,z=n.z-p.z,l=Math.hypot(x,z);if(l<d&&Math.abs(n.y-p.y)<2.4&&(l<1.2||(x*this.x+z*this.z)/l>.2)){d=l;b=n;}}if(!b)return false;
    let t=null,q=26;for(const e of G.enemies)if(e.alive&&!e.out){const x=e.x-p.x,z=e.z-p.z,l=Math.hypot(x,z)||1;if((x*this.x+z*this.z)/l>.5&&l<q){q=l;t=e;}}const T=Math.max(.3,q/24),x=t?(t.x-b.x)/T:this.x*22,z=t?(t.z-b.z)/T:this.z*22;
    Object.assign(b,{foe:false,t:1.3,age:0,rest:false,vx:x,vz:z,vy:t?((t.cy??1)-b.y)/T+7.5*T:5});G.freeze(.08,true);G.shake(.3);G.sound('bonk',b);G.fx.sparks(b.x,b.y,b.z,this.x,.4,this.z,26,[.6,.9,1.2],9);G.say('Return to sender');return true;}
  land(){if(this.punt())return;const G=this.G,p=G.player,e=this.pick(REACH);if(!e){for(const q of[1.2,2])G.world.blast?.(p.x+this.x*q,.8,p.z+this.z*q,.5,40);return;}
    G.stats.kicks=(G.stats.kicks||0)+1;
    if(e.braced&&!(e.ice>0)){e.braced=false;G.grudge.sub.textContent='Brace broken';G.sound('clank',e);G.say('Brace broken');return;}
    if(e.ice>0)stunt(G,'Cold snap');
    const jet=!!p.dive?.jet;this.chain=1;this.chT=1.3;this.fling(e,this.x,this.z,jet?17:14.5,(jet?90:60)*(G.twist?.boot||1),0);const x=e.x-this.x*.4,y=p.y+1.1,z=e.z-this.z*.4;
    G.freeze(.085,true);G.shake(.38);G.sound('bonk',e);G.sound('land',e,1.2);G.fx.add(P.RING,x,y,z,0,0,0,.16,.2,1.5,4,3.4,2.4,.8);G.fx.sparks(x,y,z,this.x,.35,this.z,34,[1,.75,.35],11);G.fx.smoke(x,y,z,4,.9,.15);}
  update(dt){const G=this.G,p=G.player;this.cd-=dt;if(!this.known&&G.state==='play'&&G.stats.t>5){const s=Math.sin(p.yaw),c=Math.cos(p.yaw);this.x=s;this.z=c;if(this.pick(3.4)){this.known=1;G.say('Press F to kick');}}if(this.t>0){const a=this.t;this.t-=dt;if(!this.done&&a<=TIME-HIT){this.done=true;if(p.alive)this.land();}}
    G.stats.strike=Math.max(G.stats.strike||0,this.chain);if(this.chT>0&&(this.chT-=dt)<=0){if(this.chain>=4){G.say('Strike');G.sound('comboUp',null,1,2);}this.chain=0;}
    for(const e of G.enemies){if(!(e.bowl>0))continue;e.bowl-=dt;if(e.gone||e.com){e.bowl=0;continue;}const v=Math.hypot(e.vx,e.vz);if(v<4){if(e.alive&&e.bowlV>8&&v<2&&e.bowl>.25){e.bowlV=0;e.hurt(35,0,2,0);G.sound('land',e,1);G.shake(.15,e);}continue;}/* stopped dead by a wall */
      const dx=e.vx/v,dz=e.vz/v;for(const q of G.enemies){if(q===e||!q.alive||q.out||q.bowl>0||q.hack>0)continue;const x=q.x-e.x,z=q.z-e.z,l=Math.hypot(x,z)||.01;if(l>e.rad+q.rad+.55||Math.abs(q.y-e.y)>2.2)continue;
        if(e.bowlN>3)continue;const a=x/l*.55+dx*.45,b=z/l*.55+dz*.45,m=Math.hypot(a,b)||1;this.chain++;this.chT=1;this.fling(q,a/m,b/m,Math.max(9,v*.9),55,e.bowlN+1);G.freeze(.035,true);G.shake(.2,q);G.sound('bonk',q,.9);G.fx.sparks(q.x,q.y+1.2,q.z,a/m,.4,b/m,20,[1,.75,.35],8);if(!q.t?.smash){e.vx*=.82;e.vz*=.82;}
        if(this.chain===2)stunt(G,'Domino effect');if(this.chain===3)G.photos.want(9,'Bowling',.1);}}}
  // the leg, laid over the usual pose
  pose(r){if(this.t<=0)return;const o=r.o,q=1-this.t/TIME,k=q<.26?q/.26:Math.max(0,1-(q-.26)/.74),w=q<.14?q/.14:Math.max(0,1-(q-.14)/.2);if(!o.thR)return;o.thR.rotation.x=o.thR.rotation.x*(1-k)-1.75*k;if(o.shR)o.shR.rotation.x=o.shR.rotation.x*(1-k)+1.5*w;if(o.torso)o.torso.rotation.x-=.38*k;}
}
