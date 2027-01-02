// An enemy escort that jumps in beside the ship you are wrecking, shells you while you move along the hull, and gets hit by what breaks off.
//   fetchEscort()                      at load: gets the hull in the background, nothing waits for it
//   const E=Escort.make(G,at,len)      when the mission starts (null if the hull is not there yet), hidden until E.arrive()
//   E.update(dt) each frame, E.crash(seconds,dx,dy,dz) to drift it into the wreck and break it up
import * as THREE from '../vendor/three.module.min.js';
import {clamp,rnd,smooth} from './util.js';
import {P} from './fx.js';
import {HULL,BREAKS,loadHull,loadBreaks,Ship} from './breakup.js';
export const fetchEscort=()=>Promise.all([loadHull('escort'),loadBreaks('escort')]).catch(()=>{});
export class Escort{
  static make(G,at,len=400){return HULL.escort&&BREAKS.escort?new Escort(G,at,len):null;}
  constructor(G,at,len){this.G=G;this.at=new THREE.Vector3(...at);this.len=len;this.s=new Ship(G.world,'escort',{len,at,pieces:220,guts:false});this.s.group.visible=false;this.t=0;this.on=this.dead=false;this.cd=3;this.mk=[];this.face=at[2]>0?-1:1;(G.world.off||=[]).push(()=>this.s.dispose());}
  // where a point of the ship is now: it slides in and drifts, the hull itself never moves
  get off(){return this.s.group.position;}
  arrive(quiet){this.on=true;this.t=quiet?9:0;this.s.group.visible=true;if(!quiet){this.G.sound('torpWarp',null,.8);this.G.space.flash=Math.max(this.G.space.flash||0,.3);}this.pose();}
  pose(){const k=1-smooth(0,1.5,this.t);this.off.set(-3200*k*k,0,0);this.s.group.scale.x=1;if(this.cr){const q=smooth(0,this.cr.d,this.ct);this.off.set(this.cr.x*q,this.cr.y*q,this.cr.z*q);}}
  crash(d,x,y,z){if(!this.on||this.dead)return;this.cr={d,x,y,z};this.ct=0;this.mk.length=0;}
  // a shell: first a red glow where it will land, then the shell itself
  shell(){const G=this.G,p=G.player,f=rnd(.5,1.1),x=p.x+p.vx*f+rnd(-5,5),y=p.y+1+p.vy*f+rnd(-5,5),z=p.z+p.vz*f+rnd(-5,5),a=[this.at.x+rnd(-.3,.3)*this.len,this.at.y+rnd(0,12),this.at.z+this.face*this.len*.05];this.mk.push({t:0,a,b:[x,y,z]});G.fx.add(P.FLASH,...a,0,0,0,.14,20,12,14,9,5);G.sound('bigGunFar',null,.8);}
  update(dt,quiet){if(!this.on)return;const G=this.G,fx=G.fx;this.t+=dt;if(this.cr)this.ct+=dt;this.pose();this.s.update(dt,fx,G);
    if(this.cr&&!this.dead){const k=this.ct/this.cr.d;if(k>.45&&(this.n=(this.n||0)-dt)<0){this.n=.14;const x=this.at.x+this.off.x+rnd(-.4,.4)*this.len,y=this.at.y+this.off.y+rnd(-8,8),z=this.at.z+this.off.z+this.face*this.len*.05;fx.burst(x,y,z,rnd(9,20),undefined,.6);this.s.punch(x-this.off.x,y-this.off.y,z-this.off.z,16,18);}
      if(k>=1){this.dead=true;this.s.blow(...this.at.toArray());G.sound('finalBlast');G.shake(1);G.space.flash=.3;for(let i=0;i<6;i++)fx.burst(this.at.x+this.off.x+rnd(-.35,.35)*this.len,this.at.y+this.off.y+rnd(-9,9),this.at.z+this.off.z,rnd(26,52),undefined,.7);this.hit?.();}return;}
    if(this.dead)return;if(!quiet&&this.t>2.5&&(this.cd-=dt)<0){this.cd=rnd(3.4,5)/Math.sqrt(G.diff.agg);for(let i=0;i<3;i++)this.q=(this.q||[]),this.q.push(i*.28);}
    if(this.q)for(let i=this.q.length;i--;)if((this.q[i]-=dt)<0){this.q.splice(i,1);this.shell();}
    for(let i=this.mk.length;i--;){const m=this.mk[i],k=(m.t+=dt)/1.5;fx.add(P.GLOW,...m.b,0,0,0,.05,.5+k*.7,.5+k*.7,4+k*6,.7,.2,.8);if((m.r=(m.r||0)-dt)<0){m.r=.22;fx.add(P.RING,...m.b,0,0,0,.3,5*(1.2-k),.5,6,.9,.3,.9);}const c=m.a.map((a,j)=>a+(m.b[j]-a)*clamp(k,0,1)),d=m.a.map((a,j)=>(m.b[j]-a)*.05);fx.streak(...c,...d,.5,12,5,1.6,1);if(k>=1){this.mk.splice(i,1);G.space.blast(...m.b,7.5);}}}
}
