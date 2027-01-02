// Hit reactions: where a shot landed, what it breaks off, and how the robot staggers, falls or crawls on.
import * as THREE from '../vendor/three.module.min.js';
import {clamp,damp,rnd,pick} from './util.js';
import {P} from './fx.js';
const v=new THREE.Vector3();
// limb: joints that come away, and sample points [joint, drop along it] used to find what a bullet hit
const LIMB={armL:{j:['uaL','faL'],at:[['uaL',.15],['faL',.1],['faL',.3]]},armR:{j:['uaR','faR','gun'],at:[['uaR',.15],['faR',.1],['faR',.3]]},legL:{j:['thL','shL','ftL'],at:[['thL',.25],['shL',.05],['shL',.35]]},legR:{j:['thR','shR','ftR'],at:[['thR',.25],['shR',.05],['shR',.35]]}};
const BODY=[['torso',-.05,.2],['torso',-.3,.2],['pelvis',0,.16]],HPK={armL:.3,armR:.38,legL:.42,legR:.42};
const J2={uaL:'armL',faL:'armL',uaR:'armR',faR:'armR',thL:'legL',shL:'legL',thR:'legR',shR:'legR',head:'head'};

import {stunt} from './pressure.js';
export function initLimbs(e){if(e.r.k.kind!=='biped'||e.boss)return;e.limb={};for(const k in HPK)e.limb[k]=e.max*HPK[k]*(e.t.smash?.8:1);e.kn={p:0,pv:0,y:0,yv:0,r:0,rv:0};e.poise=0;e.stumps=[];}
// name of the part a bullet's line passes closest to; s is the bullet at the point of contact
export function zoneOf(e,s,j){if(j)return J2[j]||null;if(!e.limb)return null;let b=null,bd=1e9;const sc=e.r.root.scale.x;
  const t=(q,n,r,z)=>{const o=e.r.o[q];if(!o||e.r.hide[q])return;v.set(0,-n,0).applyMatrix4(o.matrixWorld);const x=v.x-s.x,y=v.y-s.y,w=v.z-s.z,k=x*s.dx+y*s.dy+w*s.dz,d=Math.sqrt(Math.max(0,x*x+y*y+w*w-k*k))-r*sc;if(d<bd){bd=d;b=z;}};
  for(const[q,n,r]of BODY)t(q,n,r,null);t('head',-.08,.13,'head');for(const k in LIMB)for(const[q,n]of LIMB[k].at)t(q,n,.09,k);return b;}
export function hitLimb(e,z,d,ix,iy,iz){const L=e.limb;if(!L||!(L[z]>0))return;if(e.parts.gun?.hp>0&&z==='armR')return;L[z]-=d;if(L[z]<=0)sever(e,z,ix,iy,iz);}
export function sever(e,z,ix,iy,iz){const G=e.G,r=e.r,J=LIMB[z].j.filter(j=>r.o[j]&&!r.hide[j]);if(!J.length)return;e.limb[z]=0;const l=Math.hypot(ix,iz)||1,k=clamp(l*.1,1.5,7);
  v.setFromMatrixPosition(r.o[J[0]].matrixWorld);const{x,y,z:Z}=v;G.pieces(e,J,ix/l*k,rnd(3,6),iz/l*k);for(const j of J)r.hide[j]=true;
  G.fx.sparks(x,y,Z,ix/l*.5,.6,iz/l*.5,26,[1,.72,.35],8);G.fx.add(P.FLASH,x,y,Z,0,0,0,.07,.5,.9,4,3,1.8);G.fx.smoke(x,y,Z,3,.5,.08);G.fx.light(x,y,Z,0xffa050,18,.14,6);G.sound('limbOff',e,.9);e.stumps.push({j:J[0],t:5});
  for(let i=0;i<4;i++)G.world.chunk(x,y,Z,ix/l*k+rnd(-2,2),rnd(1,5),iz/l*k+rnd(-2,2),rnd(.05,.12),pick([0x3a3c3e,0x5a5d60,0x24262a]),i%2);
  if(!e.alive)return;e.hp-=e.max*.1;G.freeze(.035);
  if(z==='armR'){if(!e.t.melee)e.disarmed=true;e.shots=e.wind=0;}
  if(z[0]==='l'){e.crawl=true;e.shots=e.wind=0;e.air=false;e.ord=null;e.stun=Math.max(e.stun,.7);e.drop||(e.vy=1.5);}
  e.wild=!r.hide.faL&&!r.hide.faR?0:1;}
// push the body around; d is damage before armour
export function jolt(e,d,ix,iz,z){const n=e.kn;if(!n)return;const l=Math.hypot(ix,iz);if(l<.5)return;const s=Math.sin(e.yaw),c=Math.cos(e.yaw),f=(ix*s+iz*c)/l,w=(ix*c-iz*s)/l,k=clamp(d/(e.max*.22),.18,1.5)*(e.t.smash?.55:1);
  n.pv+=f*9*k;n.rv-=w*7*k;const sd=z?.endsWith('L')?1:z?.endsWith('R')?-1:rnd(-.5,.5);n.yv+=-f*sd*13*k+w*rnd(-3,3)*k;
  e.poise+=d/e.max;
  if(e.ice>0||e.float>0||e.air||e.drop||e.down>0)return;
  if(e.poise>.8&&l>17&&!e.crawl)knock(e,ix/l,iz/l,l);else if(e.poise>.42){e.poise*=.5;e.stun=Math.max(e.stun,.55);e.wind=e.shots=0;const q=e.t.smash?1.6:3.4;e.vx+=ix/l*q;e.vz+=iz/l*q;n.pv+=f*5;}}
export function knock(e,x,z,l=20){if(!e.limb||e.boss||e.down>0)return;e.poise=0;e.down=rnd(1.3,1.9)*(e.t.smash?1.15:1);e.fell2=false;e.tx=x;e.tz=z;const k=clamp(l*.1,2,e.t.smash?3:6);e.vx=x*k;e.vz=z*k;e.vy=e.t.smash?2:3.2;e.wind=e.shots=0;e.swing=0;if(e.gq)e.unhand();e.G.sq.release(e);}
// spring the body back upright; also runs a fallen robot. Returns true while it is on the floor.
export function react(e,dt){const G=e.G,W=G.world,n=e.kn;if(!n)return false;const h=Math.min(dt,.03);for(const[a,b]of[['p','pv'],['y','yv'],['r','rv']]){n[b]+=(-170*n[a]-15*n[b])*h;n[b]=clamp(n[b],-16,16);n[a]=clamp(n[a]+n[b]*h,-.9,.9);}e.poise=Math.max(0,e.poise-dt*.4);
  for(const q of e.stumps){if(q.t>0)q.t-=dt;if(Math.random()<dt*(q.t>0?14:1.2)){v.setFromMatrixPosition(e.r.o[q.j].matrixWorld);G.fx.sparks(v.x,v.y,v.z,0,.2,0,4,[.6,.8,1],4);if(q.t>0&&Math.random()<.4)G.fx.smoke(v.x,v.y,v.z,1,.35,.06);}}
  if(!(e.down>0))return false;
  e.down-=dt;const up=e.down<.45;e.tilt=damp(e.tilt,up?(e.crawl?.9:0):1,up?9:10,dt);e.vy-=16*dt;e.y+=e.vy*dt;const g=W.ground(e.x,e.z,.25,e.y+.5);if(e.y<=g){e.y=g;e.vy=0;const k=Math.exp(-4.5*dt);e.vx*=k;e.vz*=k;if(!e.fell2){e.fell2=true;G.sound('land',e,e.t.smash?1.2:.6);G.shake(e.t.smash?.2:.06,e);G.fx.smoke(e.x,g+.1,e.z,3,.9,.25);}if(Math.hypot(e.vx,e.vz)>1.5&&Math.random()<dt*30)G.fx.sparks(e.x,g+.08,e.z,0,.3,0,3);}
  {const q=Math.hypot(e.vx,e.vz);if(q>12){e.vx*=12/q;e.vz*=12/q;}}const N=Math.max(1,Math.ceil(Math.hypot(e.vx,e.vz)*dt/.3));for(let i=0;i<N;i++){e.x+=e.vx*dt/N;e.z+=e.vz*dt/N;W.push(e,e.rad,.8,.4,c=>{if(e.bowl>0&&c.prop?.alive&&!c.prop.armor&&/^(cryo|coil|barrel|crate|tank|grav|console)$/.test(c.prop.t)){
      W.hurt(c.prop,150,e.vx,2,e.vz);e.bowlV=0;
      if(!c.prop.alive){stunt(G,'Collateral damage');return true;}
    }
    if(c.prop?.t==='glass'||c.prop?.t==='window'&&Math.hypot(e.vx,e.vz)>5){W.hurt(c.prop,60,e.vx,1,e.vz);return true;}return false;});}
  if(e.down<=0&&!e.crawl)e.tilt=0;return true;}
