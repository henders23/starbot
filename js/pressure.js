// Secondary attacks are tied to damage. All ground attacks lock their aim before firing.
import {P} from './fx.js';

const colours={trooper:[1,.96,.91],hunter:[1.24,.82,.46],heavy:[1.48,.52,.28],reaper:[1.18,.65,1.34],crusher:[1.42,.58,.25],grinder:[1.36,.67,.27],wasp:[.67,1.12,1.4]};
export function coat(e,dt){
  if(!colours[e.n]||e.lead||e===e.G.grudge.e)return;
  const k=Math.min(1,.49+.73*e.hp/e.max);
  if(k<.75&&Math.random()<dt*3)e.G.fx.sparks(e.x,e.y+e.h*.65,e.z,0,.5,0,2,[1,.6,.13],3);
  const c=colours[e.n],a=e.patina??=[];
  for(let i=0;i<3;i++)a[i]=c[i]*k;
  e.r.tint=a;
}
export function stunt(G,name){
  if(G.state!=='play'||!G.player.alive||G.time<(G.rewardAt||0))return;
  G.rewardAt=G.time+.7;
  G.stats.stunts=(G.stats.stunts||0)+1;
  G.player.focus=Math.min(1,G.player.focus+.18);
  G.photos.want(6,name,.13);
  G.sound('comboUp',null,.45);
}
export function buck(e,s,knock){
  if(!e.limb||!e.alive||e.boss||e.wardT>0||e.t.smash||e.ice>0)return;
  if(e.salvo!==s.salvo){e.salvo=s.salvo;e.pellets=0;}
  if(++e.pellets!==4)return;
  knock(e,s.dx,s.dz,54);
  if(e.kn)e.kn.yv+=s.dx*Math.cos(e.yaw)-s.dz*Math.sin(e.yaw)>0?13:-13;
  e.vx=s.dx*10;e.vz=s.dz*10;e.vy=3.8;e.bowl=.62;e.bowlN=0;e.bowlV=10;
}
export function rebound(p,c){
  const d=p.dive;
  if(!d||d.up||d.land||d.bank||p.y<.25||!c.wall)return;
  const side=c.x1-c.x0<c.z1-c.z0,axis=side?'x':'z',v='v'+axis;
  if(Math.abs(p[v])<4)return;
  d.bank=true;p[v]*=-.85;p['t'+axis]*=-1;p.vy=4;
  p.G.sound('land',p);stunt(p.G,'Wall kick');
}
export function impact(G,p){
  const W=G.world;
  if(p.hang||!['container','walk','ladle'].includes(p.t))return;
  for(const q of [...W.props]){
    if(q.alive&&/^(cryo|coil|barrel|tank|grav)$/.test(q.t)&&Math.hypot(q.x-p.x,q.z-p.z)<4.7){
      W.hurt(q,220,0,4,0);stunt(G,'Industrial accident');
    }
  }
}
export function wreckage(G,p){
  if(!['fighter','tank','regulator','flak','generator','link','gen','coil'].includes(p.o?.kind||p.t))return;
  const {x,z}=p,y=Math.min(2,p.y),W=G.world;
  G.fx.decal(x,.02,z,0,1,0,3.5,1);
  for(let i=0;i<6;i++)W.boomQ.push({t:.32+i*.47,fn:()=>{
    const a=x+Math.sin(i*7),b=z+Math.cos(i*3);
    W.chunk(a,y,b,1,3,-1,.32,0x2f3030);
    G.fx.sparks(a,y,b,0,1,0,10,[1,.44,.1],6);
    G.fx.smoke(a,y,b,3,1.6,.2);G.sound('clank',p,.55/(1+i*.4));
  }});
}
function pitch(G,e,p){
  const W=G.world;
  const q=W.props.find(a=>a.alive&&!a.fixed&&!a.hang&&!a.grab&&/^(crate|barrel|small)$/.test(a.t)&&Math.hypot(a.x-e.x,a.z-e.z)<10);
  if(!q){e.slam(5,18);return;}
  W.remove(q.c);W.falling.delete(q);q.x=e.x;q.y=e.y+3.2;q.z=e.z;W.place(q);
  const T=Math.max(.65,Math.hypot(p.x-q.x,p.z-q.z)/18);
  G.ars.thrown.push({q,o:q,foe:e,vx:(p.x-q.x)/T,vy:(p.y+1-q.y)/T+5.5*T,vz:(p.z-q.z)/T,t:0,n:3,dmg:90,hit:new Set([q,e])});
  G.sound('swish',e);
}
const orders={
  marauder:'Cannons offline • Watch for flying cargo',
  dread:'Siege mode • Leave the targeting rings',
  foreman:'Fuel leak • Stay clear of the trail',
  tyrant:'Furnace breach • Keep moving'
};
export function secondWind(G,dt){
  const e=G.boss,p=G.player,f=G.fx;
  if(!e?.alive||e.drop||G.cin||e.ice>0||G.state!=='play'||!orders[e.n])return;
  const k=e.n,low=e.hp/e.max;
  if(!e.phase2){
    if(k==='marauder'?e.has('gunL')||e.has('gunR'):
       k==='foreman'?e.has('tank'):k==='dread'?!(e.r.lost>=2||low<.38):low>.34)return;
    e.phase2={cd:1.2,pools:[]};
    if(k==='dread'){e.t={...e.t,sp:0};e.vx=e.vz=0;}
    G.say(orders[k]);G.sound('alarm',e,.55);
    G.orders.cur?.set({sub:orders[k]});
  }
  const s=e.phase2;
  if(k==='foreman'||k==='tyrant'){
    if((s.cd-=dt)<=0){
      s.cd=k==='tyrant'?.48:.73;
      const a=G.time*4,r=k==='tyrant'?4.5:1.4;
      s.pools.push({x:e.x+r*Math.sin(a),z:e.z+r*Math.cos(a),t:4});
    }
    s.pools=s.pools.filter(q=>(q.t-=dt)>0);
    for(const q of s.pools){
      if(q.t>3.3){f.add(P.RING,q.x,.12,q.z,0,0,0,.11,1.6,1.6,5,.6,.1,.6);continue;}
      if(Math.random()<dt*15)f.fire(q.x,.15,q.z,1.6,1,2);
      if(p.y<1.15&&Math.hypot(p.x-q.x,p.z-q.z)<1.55&&!(s.burn>0)){p.hurt(7,q.x,q.z);s.burn=.45;}
    }
    s.burn=(s.burn||0)-dt;return;
  }
  if((s.cd-=dt)>0||e.stun>0||!e.los&&!s.lock)return;
  if(!s.lock){
    s.lock={t:1.45,x:p.x,y:p.y,z:p.z};
    G.sound('tele',e);e.wind=e.shots=0;
  }
  const a=s.lock;
  if(k==='dread')for(const dx of [-4,0,4])f.add(P.RING,a.x+dx,.1,a.z,0,0,0,.09,3,3,6,.45,.12,.75);
  else f.add(P.GLOW,e.x,e.y+3,e.z,0,0,0,.08,1.5,1.5,4,1,.25);
  if((a.t-=dt)>0)return;
  if(k==='marauder')pitch(G,e,a);
  else for(const dx of [-4,0,4])G.explode(a.x+dx,.3,a.z,3.1,18,[1,.4,.1],e);
  s.cd=4;s.lock=null;
}
