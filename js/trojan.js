// Trojan Horse: in the crate, the burst, the hangar battle, the stolen fighter, and the way out. The place is js/trojanmap.js, the mob js/crowd.js.
import * as THREE from '../vendor/three.module.min.js';
import {clamp,damp,lerp,rnd,pick,smooth,angDiff} from './util.js';
import {U} from './gfx.js';
import {pose} from './robots.js';
import {P} from './fx.js';
import {Crowd} from './crowd.js';
import {Target} from './space.js';
import {Geo} from './geo.js';
import {propGeo} from './kit.js';
import './air.js';// brings the fighter's model
import {X0,X1,MOUTH,TOP,BELT,END,PADS,HATCH,crate,beam} from './trojanmap.js';

const HP=Math.PI/2,v=new THREE.Vector3(),u=new THREE.Vector3(),q3=new THREE.Vector3(),M=new THREE.Matrix4(),EYE=BELT+1.38,MINE=7,MARKS=4,LOST=4;
const DK=[.7,.5,0],MT=[.4,.5,0],GL=g=>[0,.5,g];

// ---------- the parked fighters ----------
class Bird{
  constructor(G,S,i){const[x,z]=PADS[i],W=G.world;Object.assign(this,{G,S,i,n:'fighter',t:'craft',x,y:2.35,z,yaw:HP,roll:0,pitch:0,vx:0,vy:0,vz:0,st:'park',k:0,alive:true,fixed:true,hp:430*G.diff.hp,ice:0,h:[6,1.3,2],heat:0,def:{pts:4800000,h:[6,1.3,2],hp:430,deb:0}});this.max=this.hp;
    this.r=G.bots.make('fighter');this.r.hot={eL:.25,eR:.25};this.c=W.solid(x-6,.9,z-2,x+6,3.6,z+2,{prop:this});W.props.push(this);}
  get up(){return this.st==='lift'||this.st==='go';}
  get cy(){return this.y;}
  hurt(d,ix=0,iy=0,iz=0){if(!this.alive||this.i===MINE)return;this.hp-=d;this.r.flash=Math.min(1,this.r.flash+.3);if(Math.random()<.4)this.G.fx.sparks(this.x+rnd(-4,4),this.y+rnd(-.5,1),this.z+rnd(-1.5,1.5),0,.5,0,5);if(this.hp<=0)this.kill();}
  start(){if(this.st!=='park'||!this.alive)return;this.st='spool';this.k=0;this.G.sound('fighterStart',this,1.6);}
  kill(){if(!this.alive)return;const G=this.G,S=this.S,W=G.world;this.alive=false;W.damage+=this.def.pts;const air=this.up;S.killed(this,air);
    G.stats.grounded=(G.stats.grounded||0)+(air?0:1);if(air){this.st='fall';this.vx=Math.max(this.vx,6);G.fx.blast(this.x,this.y,this.z,5);G.sound('boom',this);}else this.blow();}
  blow(){const G=this.G,W=G.world;this.st='wreck';if(this.c.on)W.remove(this.c);const k=W.props.indexOf(this);if(k>=0)W.props.splice(k,1);this.pose();
    G.pieces(this,['wL','wR','eL','eR'],this.vx*.3,rnd(6,11),this.vz*.3);for(const j of['wL','wR','eL','eR'])this.r.hide[j]=true;for(const b of G.parts.slice(-4)){b.vx+=rnd(-7,7);b.vz+=rnd(-7,7);b.l=18;}
    const{x,y,z}=this;G.explode(x,y,z,8.5,230);G.sound('boomBig',this,1.6);G.fx.light(x,y+2,z,0xff9040,420,.9,42);G.freeze(.1,1);for(let i=0;i<3;i++)this.S.later(.12+i*.17,()=>G.explode(x+rnd(-5,5),y+rnd(0,2),z+rnd(-3,3),5,120));for(let i=0;i<60;i++)W.chunk(x+rnd(-4,4),y+rnd(-1,1),z+rnd(-2,2),rnd(-13,13),rnd(3,15),rnd(-13,13),rnd(.15,.9),pick([0x4b5054,0x34383b,0xa06a1a,0x17191b]),i%2);
    for(let i=0;i<14;i++){const a=rnd(6.28);G.fx.add(P.FIRE,x,y,z,Math.cos(a)*rnd(4,15),rnd(3,13),Math.sin(a)*rnd(4,15),rnd(.8,1.7),1.2,3.4,3.2,3.2,3.2,1,1,1);}G.hz.a.push({k:'fire',x,z,r:4,t:16,n:0});this.y=1.1;this.roll=rnd(-.3,.3);this.pitch=rnd(-.12,.05);this.c=W.solid(x-3.5,0,z-1.1,x+3.5,1.9,z+1.1,{});}
  move(){const c=this.c,W=this.G.world;if(!c.on)return;W.remove(c);Object.assign(c,{x0:this.x-6,y0:this.y-1.3,z0:this.z-2,x1:this.x+6,y1:this.y+1.3,z1:this.z+2,on:true});W.link(c,1);}
  update(dt){const G=this.G,fx=G.fx,hot=this.r.hot;let H=.25;
    if(this.st==='wreck'){if(Math.random()<dt*7)fx.smoke(this.x+rnd(-3,3),2,this.z+rnd(-1,1),1,2.6,.05);if(Math.random()<dt*9)fx.fire(this.x+rnd(-3,3),1.3,this.z+rnd(-1,1),1.6,1,2);return;}
    if(this.st==='fall'){this.vy-=11*dt;this.x+=this.vx*dt;this.y+=this.vy*dt;this.roll+=dt*3.2;this.pitch=damp(this.pitch,.5,2,dt);fx.fire(this.x-2,this.y,this.z,1.6,1,2);if(Math.random()<dt*30)fx.smoke(this.x-3,this.y,this.z,1,2,.05);if(this.y<1.4||this.x>X1-6){this.y=Math.max(1.3,this.y);this.blow();}return;}
    if(this.st==='spool'){this.k+=dt/this.S.spool;H=.25+this.k*2.6;const s=this.k;for(const e of[-1.6,1.6])if(Math.random()<dt*(12+s*50))fx.add(P.FIRE,this.x-5,this.y,this.z+e,-rnd(4,12)*s,rnd(-.3,.3),0,.35,.3+s*.5,.2,1.2,2.2,4,1,0,1);if(Math.random()<dt*14*s){const a=rnd(6.28);fx.add(P.SMOKE,this.x+Math.cos(a)*3,.3,this.z+Math.sin(a)*3,Math.cos(a)*7,.4,Math.sin(a)*7,1.1,.6,1.8,.4,.4,.42,.3,-.1,2);}
      if(this.k>=1){this.st='lift';this.k=0;G.sound('fighterStart',this,1.2);}}
    else if(this.st==='lift'){this.k+=dt/2.4;H=3.4;this.y=lerp(2.35,8.6,smooth(0,1,this.k));this.roll=Math.sin(G.time*3+this.i)*.05;this.wash(dt);this.move();if(this.k>=1){this.st='go';G.sound('thrustGo',this,1.5);this.S.leaving(this);}}
    else if(this.st==='go'){H=5;this.vx+=dt*(13+this.vx*.9);this.x+=this.vx*dt;this.roll=damp(this.roll,0,3,dt);for(const e of[-1.6,1.6])fx.add(P.FIRE,this.x-5,this.y,this.z+e,-16,0,0,.25,.7,.15,1.5,2.6,5,1,0,0);this.move();if(!this.out&&this.x>X1-2){this.out=true;G.world.field.hit(this.y,this.z);G.world.remove(this.c);const k=G.world.props.indexOf(this);if(k>=0)G.world.props.splice(k,1);this.alive=false;this.S.escaped(this);}if(this.x>600)this.st='gone';}
    hot.eL=hot.eR=damp(hot.eL,H,5,dt);}
  wash(dt){const G=this.G;for(let i=0;i<2;i++)if(Math.random()<dt*40){const a=rnd(6.28);G.fx.add(P.SMOKE,this.x+Math.cos(a)*2,.25,this.z+Math.sin(a)*2,Math.cos(a)*11,.5,Math.sin(a)*11,1.2,.6,2.2,.42,.42,.44,.3,-.1,1.6);}}
  pose(){const o=this.r.root;o.rotation.set(this.pitch,this.yaw,-this.roll,'YXZ');o.position.set(this.x,this.y,this.z);o.updateMatrixWorld(true);}
  draw(B){if(this.st==='gone')return;this.pose();const c=this.G.cam.position,r=this.r;r.flash=Math.max(0,r.flash-.06);r.far=Math.hypot(c.x-this.x,c.z-this.z)>this.G.g.q.lod*3.2;r.tint=this.st==='wreck'?[.12,.1,.09]:this.st==='fall'?[.5,.4,.35]:null;B.draw(r);}
}

// ---------- robots who only act: inspectors and the officer ----------
class Actor{
  constructor(G,n,x,z,yaw,sp=1.6){Object.assign(this,{stoop:0,lean:0,G,n,x,y:0,z,yaw,sp,vx:0,vz:0,path:[],aim:new THREE.Vector3(0,0,1),on:true,q:{}});this.r=G.bots.make(n);}
  go(...p){this.path.push(...p);return this;}
  update(dt){if(!this.on)return;this.stoop=damp(this.stoop,this.lean,2.2,dt);let wx=0,wz=0;const t=this.path[0];if(t){if(typeof t==='function'){this.path.shift();t();}else{const dx=t[0]-this.x,dz=t[1]-this.z,d=Math.hypot(dx,dz);if(d<.15)this.path.shift();else{wx=dx/d*Math.min(this.sp,d*3);wz=dz/d*Math.min(this.sp,d*3);this.yaw+=clamp(angDiff(Math.atan2(dx,dz),this.yaw),-dt*4,dt*4);}}}
    else if(this.face!==undefined)this.yaw+=clamp(angDiff(this.face,this.yaw),-dt*4,dt*4);this.vx=damp(this.vx,wx,8,dt);this.vz=damp(this.vz,wz,8,dt);this.x+=this.vx*dt;this.z+=this.vz*dt;
    if(this.look)v.set(this.look[0]-this.x,this.look[1]-this.y-1.6,this.look[2]-this.z).normalize();else v.set(Math.sin(this.yaw),-.05,Math.cos(this.yaw));this.aim.lerp(v,1-Math.exp(-6*dt)).normalize();
    if(this.r.stepped){this.r.stepped=false;const big=this.n==='marauder';this.G.sound(big?'stepBoss':'stepFoe',this,big?1.4:1);if(big)this.G.shake(.16*clamp(1-Math.hypot(this.x-this.G.player.x,this.z)/22,0,1));}}
  draw(B,dt){if(!this.on)return;Object.assign(this.q,{x:this.x,y:this.y,z:this.z,yaw:this.yaw,vx:this.vx,vz:this.vz,aim:this.aim,tilt:this.stoop||0,tx:Math.sin(this.yaw),tz:Math.cos(this.yaw),swing:this.swing||0,relaxed:!this.swing});pose(this.r,this.q,dt||0);this.r.far=false;B.draw(this.r);}
}

let KEEP=0;// fighters already wrecked when the player last fell: a retry does not bring them all back
export function trojan(G,op={}){
  const W=G.world,F=W.field,low=G.g.qn==='low',pl=()=>G.player,Q=[],later=(t,f)=>Q.push({t,f}),give=o=>G.orders.give(o);
  const S={ph:'out',t:0,x:3,v:0,sus:0,lid:0,lidW:0,yaw:HP,pit:0,marks:[],gone:0,down:0,launch:14,spool:9,caught:0,later,lean:0},N=low?130:210;
  const C=new Crowd(G,{max:N,mix:{trooper:6,hunter:2,reaper:1},hp:36,cap:low?8:10}),acts=[],fuses=[];let birds=[],emit=[],box=null,others=[],scan=null,lights=[],blade=null,ship=null;
  const parked=()=>birds.filter(b=>b.alive&&b.i!==MINE),phase=p=>{S.ph=p;S.t=0;};
  S.killed=(b,air)=>{S.down++;KEEP=Math.min(5,S.down);const left=parked().length;G.say(air?'Shot down':left?'Fighter destroyed':'Every fighter is scrap');
    // burning fuel runs along the line to the next one
    const L=birds.filter(o=>o.alive&&o.st!=='go'&&o.i!==MINE&&Math.sign(o.z)===Math.sign(b.z)).sort((p,q)=>Math.abs(p.x-b.x)-Math.abs(q.x-b.x))[0];if(!air&&L&&Math.abs(L.x-b.x)<20)fuses.push({b:L,x:b.x-3,z:b.z+Math.sign(b.z)*9,leg:0,s:Math.sign(b.z)});};
  S.leaving=b=>{G.orders.cur?.set({sub:'One is heading for the opening'});};
  S.escaped=b=>{S.gone++;G.say(S.gone>=LOST?'They are away':S.gone===1?'One got away':`${S.gone} got away`);G.sound('late');if(S.gone>=LOST&&pl().alive){const p=pl();G.orders.cur?.fail?.();S.fled=1;p.inv=0;p.mod.god=false;p.hp=.01;p.hurt(99,p.x+1,p.z);}};

  // ---------- who stands where ----------
  function people(n){const free=(x,z)=>W.free(x,z)&&Math.abs(z)>2.4;
    // ranks either side of the belt, work crews at the fighters, the rest wandering
    const A=[];for(const x0 of[67.4,49.4])for(let r=0;r<6;r++)for(let i=0;i<9;i++)for(const s of[-1,1])A.push([x0+i*1.55,s*(4.6+r*1.55),s>0?Math.PI:0]);
    for(const[x,z]of PADS)for(let k=0;k<7;k++){const a=k*.9+x;A.push([x+Math.cos(a)*9,z+Math.sin(a)*(Math.abs(z)>24?5:7.6),Math.atan2(-Math.cos(a),-Math.sin(a))]);}
    for(let i=0;i<60;i++)A.push([rnd(42,112),rnd(3,12)*pick([-1,1]),undefined]);
    for(const[x,z,y]of A){if(C.a.length>=n)break;if(free(x,z)&&Math.random()<.93)C.add(x+rnd(-.2,.2),z+rnd(-.2,.2),{yaw:y===undefined?rnd(6.28):y+rnd(-.12,.12),face:y});}}
  // stray robots drift over to see why a crate is looking back
  const gather=(n,x)=>{const L=C.a.filter(m=>!m.to&&!m.near).sort((a,b)=>Math.hypot(a.x-x,a.z)-Math.hypot(b.x-x,b.z)).slice(0,n);for(const m of L){const s=Math.sign(m.z)||1;m.near=1;m.to=[x+rnd(-4,5),s*rnd(2.3,5.5)];m.face=Math.atan2(x-m.to[0],-m.to[1]);m.stare={x,z:0};m.sp=3;}};

  // ---------- 0: in the crate ----------
  const mouse=e=>{if(G.state!=='play'||!G.cin||!S.eyes)return;const k=.0019*G.opt.sens;S.yaw-=clamp(e.movementX,-250,250)*k;S.pit=clamp(S.pit-clamp(e.movementY,-250,250)*k*(G.opt.invert?-1:1),S.fly?-1.2:-.34,S.fly?1.1:.34);};
  addEventListener('mousemove',mouse);
  function hide(){const p=pl();p.hidden=p.held=true;p.x=S.x;p.y=BELT;p.z=0;p.vx=p.vz=0;box=crate(W);const g=propGeo('container');others=[];for(let i=-2;i<12;i++){if(!i)continue;const col=new THREE.Color(pick([0x74402c,0x43585c,0x7e6a3c,0x545c46])),m=new THREE.InstancedMesh(g,W.mProp,1);m.userData.keep=true;m.setMatrixAt(0,M.identity());m.setColorAt(0,col);m.frustumCulled=false;m.userData.o=i*7;m.castShadow=m.receiveShadow=true;m.userData.tint=col;W.scene.add(m);others.push(m);}
    scan=beam(W,0xff3418,new THREE.PlaneGeometry(4,3.8).rotateY(HP));{const g=new THREE.CylinderGeometry(.25,3.2,15.6,26,1,true);lights=[0,1].map(i=>{const m=beam(W,0xbfe0ff,g);m.userData.a=i*3;return m;});const d=new THREE.CircleGeometry(3.2,30).rotateX(-HP);for(const l of lights){l.disc=new THREE.Mesh(d,new THREE.MeshBasicMaterial({color:0x6088a8,transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false}));l.disc.visible=false;W.scene.add(l.disc);}}
    blade=new THREE.Mesh(new Geo(.8).box(0,0,.55,.02,.13,1.5,0xa8aeb2,[.95,.25,0],{b:.008,t:[1,1]}).box(0,.075,.55,.03,.02,1.5,0xff3a18,GL(3),{b:.004}).build(),W.mHull);blade.visible=false;W.scene.add(blade);}
  // outside: a crate among the scrap, drifting in to a ship the size of a town
  const P0=[150,26,92],drift=[];
  function outside(on){W.hullOut.g.visible=on;S.far=on;U.uFog.value.w=on?.0012:.0055;if(!on)for(const d of drift)d.visible=false;}
  function opening(){outside(true);F.k=1;const g=propGeo('container');for(let i=0;i<16;i++){const m=new THREE.Mesh(i%3?propGeo(['crate','tank','walk','drum'][i%4]):g,W.mProp);m.userData.o=[rnd(-26,34),rnd(-9,9),rnd(-9,9),rnd(6),rnd(.2,.7)];if(!i)m.userData.o=[0,0,0,1,.25];W.scene.add(m);drift.push(m);}
    G.cin=(c,rdt)=>{const t=S.t,k=smooth(0,6.4,t),a=q3.set(176,13,66).lerp(u.set(X1+12,6,47),Math.pow(clamp(t/6.4,0,1),1.6));drift.forEach((m,i)=>{const o=m.userData.o;m.position.set(a.x+o[0],a.y+o[1]*(1-k*.8),a.z+o[2]*(1-k*.8));m.rotation.set(o[3]+t*o[4],t*o[4]*.7,o[3]);m.scale.setScalar(m.position.x>X1+9?1:.001);});
      c.position.set(lerp(236,174,k),lerp(30,14,k),lerp(20,55,k));c.lookAt(lerp(120,a.x,.35+k*.6),lerp(14,a.y,k),lerp(-6,a.z,.3+k*.6));c.fov=lerp(40,34,k);};
    G.sound('bigGunTurn',null,.6);}
  const inside=()=>{for(const d of drift)W.scene.remove(d);drift.length=0;outside(false);phase('belt');S.v=2.4;S.eyes=true;G.sound('crateBurst',null,.25);G.sound('land',null,1.2);G.shake(.5);G.freeze(.05);
    give({head:'Trojan Horse',text:'Get into the hangar',sub:'You are scrap, so hold still. Right mouse lifts the lid',icon:'hold'});G.orders.gauge('Suspicion',()=>1-S.sus);S.dark=1;G.cin=eyes;};
  // the view from inside: everything through the slit
  function eyes(c,rdt){const k=S.lid;if(S.pull!==undefined){const d=angDiff(S.pull,S.yaw);S.yaw+=d*(1-Math.exp(-3.2*rdt));S.pit=damp(S.pit,0,3,rdt);if(Math.abs(d)<.03)S.pull=undefined;}S.lean=damp(S.lean,(G.keys.KeyA||G.keys.ArrowLeft?-1:0)+(G.keys.KeyD||G.keys.ArrowRight?1:0),7,rdt);const s=Math.sin(S.yaw),n=Math.cos(S.yaw),sh=S.v>.1?.006:.002;c.position.set(S.x-n*S.lean*.42+Math.sin(S.t*13)*sh,EYE+k*.05+Math.sin(S.t*9.3)*sh,clamp(s*S.lean*.42,-.5,.5));const cp=Math.cos(S.pit);c.lookAt(c.position.x+s*cp,c.position.y+Math.sin(S.pit),c.position.z+n*cp);c.fov=lerp(66,58,k);const p=pl();p.yaw=S.yaw;}
  const STOPS=[
    {x:10,dur:6.5,start(){give({text:'Lid down. They are scanning',icon:'warn',quiet:true});G.sound('scanBy');S.scan=0;}},
    {x:22,dur:15.5,start(){give({text:'Hold still',sub:'They found something in the crate in front',icon:'warn'});S.pull=1.35;const r=S.reap=new Actor(G,'reaper',33,3.4,-2,2.6);acts.push(r);r.look=[S.x,1.5,0];r.go([29.2,2.35]);later(1.9,()=>stab(r));later(2.7,()=>stab(r));later(3.5,()=>stab(r,1));later(4.6,()=>{r.go([S.x+.6,2.3]);r.sp=1.5;});[8,10.2,12.4].forEach((t,i)=>later(t,()=>thrust(i)));later(14,()=>{r.look=null;r.face=undefined;r.go([33,3.4],[35.6,4.6]);});}},
    {x:64,dur:10,start(){const m=S.big;give({text:'Lid down. Do not move',icon:'warn',urgent:true});S.pull=HP-1.05;m.go([66,6.4],()=>{m.face=Math.atan2(S.x+.7-66,-6.4);m.look=[S.x,1.9,0];});m.sp=2.8;later(3.4,()=>{m.lean=.74;G.sound('scanNear');});later(8.8,()=>{m.lean=0;m.look=null;m.face=undefined;m.sp=2.5;m.go([80,8.5],[96,9]);m.face=-1.9;gather(low?16:26,S.x+6);});},
      end(){S.free=1;give({text:'Burst out when you are ready',sub:'Space. The closer they stand, the more you take with you',icon:'kill',urgent:true});}}];
  // the reaper tries the crate in front first
  function stab(r,last){r.swing=1;G.sound('swish',r);later(.14,()=>{G.sound('punchHit',r,1.4);G.fx.sparks(29,BELT+1.2,1,0,.2,1,26,[1,.6,.2],8);const m=others.find(o=>Math.abs(o.position.x-29)<1.5);if(m)m.userData.j=1;r.swing=0;if(last){G.fx.smoke(29,1.6,1,6,1,.1);G.fx.blast(29,1.7,.4,2.2);G.sound('boom',r,.5);G.sound('whoa',r);if(m){m.visible=false;m.userData.dead=1;for(let i=0;i<34;i++)W.chunk(29+rnd(-1,1),1.7+rnd(-.8,.8),rnd(-.7,.7),rnd(-4,4),rnd(1,6),rnd(-3,4),rnd(.1,.5),pick([0x74402c,0x3a4045,0x5a4a3a]),i%2);}}});}
  // a blade comes through your own wall: lean away from it
  function thrust(i){const side=[0,1,0][i],z=.9,dx=side?-.42:.42;S.b={t:0,dx,z};S.pull=.05;G.sound('clank',{x:S.x,z:1});give({text:side?'Lean left':'Lean right',sub:side?'Hold A':'Hold D',icon:'warn',urgent:true,quiet:i>0});S.reap.swing=0;
    later(.95,()=>{S.reap.swing=1;G.sound('swish',S.reap);G.sound('punchHit',null,1.6);G.shake(.35);S.b.in=1;G.fx.sparks(S.x+dx,EYE-.06,.84,0,.1,-1,22,[1,.7,.35],5);
      // looking at the wall, right is toward -x
      const at=box?G.cam.position.x-S.x:0;if(Math.abs(at-dx)<.6){const p=pl();p.inv=0;G.hurtFx(18,S.x,2);p.hp=Math.max(20,p.hp-18);S.sus=Math.min(.97,S.sus+.3);G.say('It hit something solid');}else G.say(['Missed','Missed again','Nothing but scrap'][i]);});
    later(1.5,()=>{if(S.b)S.b.in=0;S.reap.swing=0;if(i===2)give({text:'Hold still',icon:'hold',quiet:true});});}
  const aimMark=()=>{if(S.lid<.5||S.x<X0+2)return null;const c=G.cam.position;let b=null,bk=.985;v.set(Math.sin(S.yaw)*Math.cos(S.pit),Math.sin(S.pit),Math.cos(S.yaw)*Math.cos(S.pit));for(const t of birds){if(!t.alive||t.i===MINE)continue;u.set(t.x-c.x,t.y-c.y,t.z-c.z);const d=u.length(),k=u.dot(v)/d-.0;if(k>bk-Math.min(.06,1.4/d)&&k>bk-.08){bk=k;b=t;}}return b;};
  function mark(){const t=aimMark();if(!t)return G.sound('empty');if(S.marks.includes(t)||S.marks.length>=MARKS)return;S.marks.push(t);G.sound('lockGo');G.sound('uiPick');G.fx.add(P.RING,t.x,t.y+2,t.z,0,0,0,.5,1,7,.4,4,1.2,1);if(!S.free)give({text:S.marks.length<MARKS?'Mark their fighters':'Four marked. Lid down',sub:'Rockets go there first',icon:'break',at:S.marks,label:'Marked',count:`${S.marks.length} of ${MARKS}`,quiet:true,trail:false});else G.orders.cur?.set({at:S.marks,label:'Marked',count:`${S.marks.length} marked`});}
  function belt(dt){const p=pl();const stop=STOPS[S.stop||0],stopped=stop&&S.x>=stop.x;let want=S.x<X0-4?2.4:S.x<X0+3?2.9:S.free?.9:1.75;
    if(stopped){want=0;if(!S.at){S.at=1;S.st0=S.t;stop.start();}if(S.t-S.st0>stop.dur){S.at=0;S.stop=(S.stop||0)+1;stop.end?.();if(S.stop<3)G.orders.cur?.set({text:S.stop===1?'Keep your head down':'Into the hangar',sub:'',icon:'hold',urgent:false,quiet:true});}}
    S.v=damp(S.v,want,stopped?7:2,dt);S.x+=S.v*dt;p.x=S.x;p.y=BELT;p.z=0;
    if(S.x>X0+2.5&&!S.seen){S.seen=1;give({text:'Mark their fighters',sub:'Hold right mouse to look, click to mark',icon:'break',count:`0 of ${MARKS}`,quiet:false});G.sound('bigGunTurn',null,.7);}
    // lid
    const up=G.I.aim||G.keys.KeyW||G.keys.ArrowUp;S.lid=damp(S.lid,up?1:0,up?6:11,dt);if(!!up!==!!S.was){S.was=up;G.sound('clank',null,.35);}box.lid.position.y=S.lid*.46;box.lid.rotation.z=S.lid*.03;box.position.x=S.x;
    if(G.I.fire&&!S.cl){S.cl=1;mark();}if(!G.I.fire)S.cl=0;
    // how much they notice
    let heat=-.075;if(S.lid>.25){heat=S.x>X0?.03:.012;if(S.at&&stop)heat+=stop.x===64?.5:stop.x===10?.35:.22;for(const l of lights)if(l.visible&&Math.abs(l.position.x-S.x)<3.6&&Math.abs(l.position.z)<3.6){heat+=.42;S.lit=1;}let n=0;for(const m of C.a)if(Math.abs(m.x-S.x)<7&&Math.abs(m.z)<7)n++;heat+=Math.min(.1,n*.006);}
    S.sus=clamp(S.sus+heat*dt,0,1);if(heat>.2&&(S.beep=(S.beep||0)-dt)<0){S.beep=.32;G.sound('key',null,1);}
    if(S.sus>=1){S.spotted=1;return burst();}if(S.x>END-4.2)return burst();
    if(S.free&&(S.gt=(S.gt||0)-dt)<0){S.gt=1.4;gather(low?3:5,S.x+2);}
    for(const o of others){let X=S.x+o.userData.o;if(X>END+.6&&!o.userData.dead){o.userData.dead=1;o.visible=false;G.sound('break',{x:END,z:0},1.3);if(S.x>40||X<END+2)for(let i=0;i<16;i++)W.chunk(END+1,2.2,rnd(-1,1),rnd(-7,1),rnd(1,7),rnd(-4,4),rnd(.1,.4),0x6a4a3a,i%2);}o.userData.j=Math.max(0,(o.userData.j||0)-dt*4);o.position.set(X,BELT+1.1,Math.sin(S.t*60)*.06*o.userData.j);o.visible=!o.userData.dead&&X>-.5;}
    // the scanner's red fan, twice over you; the blade
    scan.visible=S.at&&stop?.x===10;if(scan.visible){const t=S.t-S.st0;scan.material.uniforms.k.value=.9;scan.position.set(10+Math.sin(t*1.9-HP)*2.1,2.2,0);scan.material.uniforms.b.value=S.x;if(Math.random()<dt*20)G.fx.add(P.GLOW,scan.position.x,rnd(.7,3),rnd(-1.3,1.3),0,0,0,.2,.05,.01,6,1,.4);}
    const b=S.b;if(b&&!S.b.off){b.t+=dt;blade.visible=b.t>.05;blade.position.set(S.x+b.dx,EYE-.06,.9);blade.rotation.y=Math.PI;b.k=damp(b.k??-.86,b.in?-.05:b.t>1.4?-1.4:-.76,b.in?34:12,dt);blade.position.z=.9-b.k*1-.1;if(b.t<.95&&Math.random()<dt*45)G.fx.sparks(S.x+b.dx,EYE-.06,.8,0,.1,-1,1,[1,.55,.2],1.6);}
    // searchlights over the belt
    const sl=S.x>X0+1;lights.forEach((l,i)=>{l.visible=l.disc.visible=sl;l.userData.a+=dt*(.62+i*.13);const a=l.userData.a,x=S.x+4+Math.sin(a)*13,z=Math.cos(a*.7+i)*9;l.position.set(x,7.9,z);l.disc.position.set(x,.05,z);l.material.uniforms.k.value=.13;});
    G.I.nade=G.I.shock=false;}

  // ---------- 1: the burst ----------
  function burst(){if(S.ph!=='belt')return;phase('burst');const p=pl(),x=S.x;S.eyes=false;S.v=0;for(const l of lights)l.visible=l.disc.visible=false;scan.visible=blade.visible=false;G.orders.gauge();G.orders.clear();for(const a of acts)if(a!==S.big)a.on=false;
    W.scene.remove(box);for(const o of others){W.scene.remove(o);const d=Math.abs(o.position.x-x);if(o.userData.dead||o.position.x<0||o.position.x>END-1.5)continue;if(d<9){for(let i=0;i<16;i++)W.chunk(o.position.x,1.7,0,rnd(-6,6)+Math.sign(o.position.x-x)*7,rnd(3,10),rnd(-6,6),rnd(.15,.5),0x6a4a3a,i%2);}else W.prop('container',o.position.x,BELT+1.1,0,{tint:o.userData.tint.getHex()});}
    Object.assign(p,{x,y:BELT,z:0,vx:0,vz:0,hidden:false,pitch:-.05,yaw:S.yaw});p.inv=3;
    for(let i=0;i<90;i++){const a=rnd(6.28),s=rnd(5,17);const c=W.chunk(x+Math.cos(a),1.7+rnd(-.8,1),Math.sin(a)*.9,Math.cos(a)*s,rnd(2,14),Math.sin(a)*s,rnd(.12,.75),pick([0x6e4a2a,0x3a4045,0x8a8f94,0x6a3a24,0x2a2622]),i%2);}
    const before=C.dead;G.explode(x,1.7,0,7.2,260,[1,.62,.25],null,true);S.caught=C.dead-before;G.sound('crateBurst',null,2);G.fx.light(x,4,0,0xffb060,500,1,40);G.fx.add(P.RING,x,.8,0,0,0,0,.7,1,17,4,2.4,1,1);G.fx.add(P.RING,x,1.8,0,0,0,0,.5,1,11,4,2.6,1.2,.8);G.shake(1);G.kick=1;G.freeze(.16,1);G.slowT=1.1;G.stats.caught=S.caught;
    later(.55,()=>G.say(S.caught>1?`${S.caught} with one entrance`:'Surprise'));
    // then nobody says anything, and everybody turns round
    later(.5,()=>{C.turn(x,0,24);});if(S.big?.on)later(1,()=>{S.big.path=[];S.big.face=Math.atan2(x-S.big.x,-S.big.z);S.big.look=[x,2,0];});
    later(1.9,()=>{G.sound('alert',p);G.slowT=.5;});later(2.5,salvo);later(5.1,()=>{G.cin=null;G.camP.set(0,0,0);G.camD=3.4;p.held=false;fight(0);});
    const y0=S.yaw;G.cin=(c,rdt)=>{const t=S.t,k=smooth(.1,2.6,t),j=smooth(2.9,5,t),a=y0+.9+t*.34,r=lerp(lerp(3.2,8.8,k),4.4,j),h=lerp(lerp(2.2,7.6,k),2.5,j);c.position.set(clamp(x-Math.sin(a)*r,X0+1,X1-2),h,-Math.cos(a)*r);c.lookAt(x+Math.sin(a)*lerp(0,9,k)*(1-j),lerp(2,1.1,k)+j*1.2,Math.cos(a)*lerp(0,9,k)*(1-j));c.fov=lerp(62,lerp(70,62,j),k);p.yaw=a;p.pitch=-.05;};}
  function salvo(){const p=pl(),L=[...S.marks.filter(b=>b.alive)];G.sound('rackGo',p);G.alarm=true;G.sound('alarm');if(!L.length){const b=parked().sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];if(b)L.push(b);}
    L.forEach((b,i)=>{for(let n=0;n<3;n++)later(i*.14+n*.07,()=>{const a=Math.atan2(b.x-p.x,b.z-p.z)+rnd(-.9,.9),l=Math.hypot(1,1.1);G.shot({x:p.x+rnd(-.3,.3),y:p.y+2.1,z:p.z+rnd(-.3,.3),dx:Math.sin(a)/l,dy:1.1/l,dz:Math.cos(a)/l,v:19,dmg:215*G.diff.hp,mine:true,free:true,noCrowd:true,col:[1,.55,.2],len:1,rocket:5,push:6,home:b,turn:3.6,wob:rnd(1,3)});G.sound('rocket',p);});});}

  // ---------- 2: the hangar ----------
  function fight(cp){phase('fight');G.calm=false;C.mob=true;for(const m of C.a){m.snap=null;m.eye=2;}for(let i=others.length;i--;)others[i].visible=false;G.alarm=true;S.launch=cp?9:7;S.bossT=cp?14:16;S.more=cp?0:0;G.player.inv=Math.max(G.player.inv,2.2);
    orders();G.checkpoint(1);if(!cp){G.pickup('gun',S.x+4,-4,2);G.pickup('gun',S.x-5,4.4,3);G.pickup('gun',78,-10,4);G.pickup('gun',98,12,5);}}
  const orders=()=>{const L=parked();if(!L.length)return;give({text:'Wreck their fighters',sub:'Before they can launch',icon:'break',kill:L,label:'Fighter',onDone(){}});G.orders.bonus({text:'Let none get away',until:()=>!parked().length&&!S.gone});};
  function crew(dt){if((S.al=(S.al||0)-dt)<0){S.al=7;G.sound('alarm',null,.6);}
    // keep the mob topped up through the hatches
    S.fill=(S.fill||0)-dt;const want=S.ph==='fly'?(low?95:150):S.ph==='grab'?(low?60:90):low?80:130;if(S.fill<0&&C.a.length<want){S.fill=.35;const[x,z]=pick(HATCH.filter(h=>Math.hypot(h[0]-pl().x,h[1]-pl().z)>14));for(let i=0;i<3;i++){const m=C.add(x+rnd(-1.3,1.3),z-Math.sign(z)*1.2,{yaw:z>0?Math.PI:0});if(m)m.eye=2;}}
    // the shredder is still running
    const R=(o,f)=>{if(o.x>END-.4&&o.x<END+2.4&&Math.abs(o.z)<1.5&&o.y<3)f();};for(const m of[...C.a])R(m,()=>{C.hurt(m,999,-40,20,0);G.sound('saw',m);});for(const e of G.enemies)if(e.alive&&!e.boss)R(e,()=>G.kill(e,-30,14,0));const p=pl();p.sh=(p.sh||0)-dt;R(p,()=>{if(p.sh<0){p.sh=.4;p.hurt(14,END+2,p.z);p.vx=-9;G.sound('saw',p);}});}
  function battle(dt){const L=parked(),p=pl();crew(dt);C.cap=Math.min(3+S.t*.3|0,G.boss?.alive?(low?5:6):low?8:10);
    S.launch-=dt*(L.length?1:0);if(S.launch<0){const b=L.filter(b=>b.st==='park');S.launch=(b.length>4?13:16)/Math.sqrt(G.diff.agg);if(b.length){const n=pick(b);n.start();G.orders.cur?.set({sub:'One is starting its engines'});if(!S.told){S.told=1;G.say('They are trying to launch');}}}
    if(!S.bossed&&(S.bossT-=dt)<0){S.bossed=1;const a=S.big,x=a?.on?a.x:92,z=a?.on?a.z:9;if(a)a.on=false;const e=G.boss=G.spawn('marauder',x,z,{hp:(op.bossHp||1)*.62,yaw:a?.yaw});G.intro(e);G.say('He knew it');}
    if(Math.random()<dt*.055&&G.enemies.filter(e=>e.alive).length<(low?9:12)){const d=pick(W.drops[0]);if(Math.hypot(d[0]-p.x,d[1]-p.z)>9)G.spawn(pick(['crusher','grinder','heavy','wasp']),d[0],d[1],{drop:12});}
    if((S.pk=(S.pk??9)-dt)<0){S.pk=p.hp<45?rnd(4,6):rnd(8,12);const d=[...W.drops[0]].sort((a,b)=>Math.abs(Math.hypot(a[0]-p.x,a[1]-p.z)-9)-Math.abs(Math.hypot(b[0]-p.x,b[1]-p.z)-9))[rnd(3)|0];G.pickup(p.hp<55||Math.random()<.5?'hp':'ammo',d[0],d[1]);}
    if(!L.length){if(!S.clear){S.clear=1;G.orders.bonus&&0;if(G.boss?.alive)give({text:'Destroy the Marauder',icon:'kill',kill:[G.boss],urgent:true});}if(S.bossed&&!G.boss?.alive&&G.finalT<=0)grab();}}

  // ---------- 3: theirs is yours ----------
  function grab(){phase('grab');G.checkpoint(2);const b=birds[MINE];G.pickup('hp',pl().x+2,pl().z);C.cap=low?7:9;give({head:'Hangar on fire',text:'Steal the last fighter',sub:'You have no other way out',icon:'grab',at:[b.x,1.4,b.z-Math.sign(b.z)*4],label:'Fighter',reach:4.2,big:true,onDone:board});}
  // the hangar comes apart while you run for the last fighter
  const collapse=dt=>{const p=pl();if(!S.cl0){S.cl0=1;G.shake(1);G.sound('boomBig',null,1.4);G.sound('hullGroan',null,.7);G.say('The hangar is coming down');for(const[x,z]of PADS.slice(0,7))G.hz.a.push({k:'fire',x,z,r:4,t:40,n:0});}
    if((S.cn=(S.cn||0)-dt)>0)return;S.cn=rnd(.5,1.2);const a=rnd(6.28),r=rnd(8,20),x=clamp(p.x+Math.cos(a)*r,X0+3,X1-4),z=clamp(p.z+Math.sin(a)*r,-30,30);G.fx.sparks(x,14,z,0,-1,0,18,[1,.7,.3],9);for(let i=0;i<5;i++)W.chunk(x+rnd(-2,2),14,z+rnd(-2,2),rnd(-2,2),-6,rnd(-2,2),rnd(.3,1.3),pick([0x4a5054,0x6a4a3a,0x2a2c2f]),i%2);later(.75,()=>{G.fx.blast(x,1,z,rnd(2.5,4.5));G.sound('boom',{x,z},.9);G.shake(.3);for(const m of[...C.a])if(Math.hypot(m.x-x,m.z-z)<4)C.hurt(m,90,rnd(-9,9),9,rnd(-9,9));});};
  function board(){const p=pl(),b=ship=birds[MINE];phase('board');p.held=p.hidden=true;G.ars.drop?.();W.remove(b.c);const k=W.props.indexOf(b);if(k>=0)W.props.splice(k,1);S.yaw=b.yaw;S.pit=0;S.fly=1;S.hull=1;S.cd=S.rk=0;S.boom=0;G.sound('fighterStart',null,1.6);G.say('Mine now');for(const e of G.enemies)if(e.alive&&Math.hypot(e.x-b.x,e.z-b.z)<9)e.hurt(300,rnd(-30,30),9,rnd(-30,30));C.cap=0;
    for(const[y,z]of[[4.6,MOUTH+.9],[12.4,MOUTH+.9],[4.6,-MOUTH-.9],[12.4,-MOUTH-.9]])emit.push(new Target(G,{kind:'emit',n:'Emitter',at:[X1-2.6,y,z],h:[1.5,1.9,1.6],hp:900,boom:8,pts:900000,geo:emitter(),stump:new Geo(.6).box(0,-.6,0,1.6,1.2,1.8,0x1c1a18,DK,{b:.2,rz:.2}),dead(){const n=emit.filter(t=>t.alive).length;F.k=.25+n*.18;F.hit(rnd(2,14),rnd(-20,20));G.freeze(.12,1);G.shake(.8);G.say(['','One emitter left','Two left','Three left'][n]||'');if(!n)later(.5,vent);}}));
    const from=G.cam.position.clone();G.cin=(c,rdt)=>{const t=S.t,k=smooth(0,1.3,t);chase(c,rdt,1);c.position.lerpVectors(from,c.position,k);c.lookAt(b.x+Math.sin(S.yaw)*8*k,b.y+.5,b.z+Math.cos(S.yaw)*8*k);if(t>1.5&&S.ph==='board'){phase('fly');S.eyes=true;G.cin=chase;p.hurt=hit;G.checkpoint(2);G.sound('thrustGo',null,1.3);give({text:'Blow the four emitters',sub:'They hold the way out shut. Right mouse fires rockets',icon:'break',kill:emit,label:'Emitter'});G.orders.gauge('Your fighter',()=>S.hull);}};}
  const emitter=()=>{const g=new Geo(.6).box(.6,0,0,1.4,3.4,2.6,0x3a4045,DK,{b:.2}).cyl(-.5,0,0,.95,1.15,2.8,0x59636a,MT,{s:18}).cyl(-.5,0,0,.6,.6,3.1,0x58b8ff,GL(4),{s:16});for(let i=0;i<3;i++)g.ring(-.5,-.9+i*.9,0,1.15,.14,0x8e7020,MT,{rx:HP,s:22});return g;};
  const hit=d=>{if(S.ph!=='fly')return;S.hull-=d*.0021*G.diff.taken;S.jolt=1;if(Math.random()<.3)G.sound('hullHit',null,.5);G.hurtA=Math.min(1,G.hurtA+.12);if(S.hull<=0){const p=pl();delete p.hurt;S.ph='dead';G.cin=null;p.hidden=false;ship.vx=0;ship.blow();p.x=ship.x;p.z=ship.z;p.inv=0;p.mod.god=false;p.hp=.01;p.hurt(99,ship.x+1,ship.z);}};
  function chase(c,rdt){const b=ship,cp=Math.cos(S.pit),s=Math.sin(S.yaw),n=Math.cos(S.yaw);S.cy=damp(S.cy??S.yaw,S.yaw,14,rdt);const fx=s*cp,fy=Math.sin(S.pit),fz=n*cp,D=12.5;let d=D;const h=W.ray(b.x,b.y+2,b.z,-fx,-fy+.26,-fz,D,q=>!!q.prop);d=Math.max(5,Math.min(D,h.t-.8));
    c.position.set(b.x-fx*d,clamp(b.y+2+(-fy+.26)*d,1,20.4),b.z-fz*d);c.lookAt(c.position.x+fx*30,c.position.y+fy*30-2.2,c.position.z+fz*30);c.fov=damp(c.fov,68+Math.hypot(b.vx,b.vz)*.3,5,rdt);}
  function flying(dt){const b=ship,p=pl(),ax=G.axes(),s=Math.sin(S.yaw),n=Math.cos(S.yaw),cp=Math.cos(S.pit),sp=17,ly=(G.keys.Space?1:0)-(G.keys.ControlLeft||G.keys.KeyC?1:0);
    const wx=(s*cp*ax.mz-n*ax.mx)*sp,wz=(n*cp*ax.mz+s*ax.mx)*sp,wy=Math.sin(S.pit)*ax.mz*sp+ly*9;b.vx=damp(b.vx,wx,2.6,dt);b.vy=damp(b.vy,wy,3,dt);b.vz=damp(b.vz,wz,2.6,dt);b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
    for(const[k,lo,hi]of[['x',X0+7,X1-9],['y',2.6,15],['z',-29,29]]){if(b[k]<lo||b[k]>hi){b[k]=clamp(b[k],lo,hi);b['v'+k]*=-.2;}}
    b.yaw+=angDiff(S.yaw,b.yaw)*(1-Math.exp(-7*dt));b.pitch=damp(b.pitch,-S.pit*.8+ax.mz*.1,6,dt);b.roll=damp(b.roll,-ax.mx*.5+angDiff(S.yaw,b.yaw)*-1.4,5,dt);b.r.hot.eL=b.r.hot.eR=damp(b.r.hot.eL,2.4+Math.hypot(b.vx,b.vz)*.16,5,dt);
    p.x=b.x;p.z=b.z;p.y=b.y-1;p.yaw=S.yaw;p.vx=b.vx;p.vz=b.vz;if(b.y<5)b.wash(dt);S.jolt=damp(S.jolt||0,0,8,dt);
    // what the crosshair is on
    const c=G.cam,o=c.position;v.set(0,0,-1).applyQuaternion(c.quaternion);const r=W.ray(o.x,o.y,o.z,v.x,v.y,v.z,120,q=>q.prop===b||q.prop?.def.glass);let T=Math.max(16,r.t);for(const m of C.a){const X=m.x-o.x,Y=m.y+1-o.y,Z=m.z-o.z,k=X*v.x+Y*v.y+Z*v.z;if(k>14&&k<T&&Math.hypot(X-v.x*k,Y-v.y*k,Z-v.z*k)<1)T=k;}q3.copy(o).addScaledVector(v,T);p.aimPt.copy(q3);
    S.cd-=dt;if(G.I.fire&&S.cd<=0){S.cd=.055;S.sd=-(S.sd||1);S.nsh=(S.nsh||0)+1;const gx=b.x+Math.sin(b.yaw)*5-Math.cos(b.yaw)*S.sd*2.3,gz=b.z+Math.cos(b.yaw)*5+Math.sin(b.yaw)*S.sd*2.3,gy=b.y-.4;u.copy(q3).sub(v.set(gx,gy,gz)).normalize();const big=S.nsh%4===0;G.shot({x:gx,y:gy,z:gz,dx:u.x+rnd(-.008,.008),dy:u.y+rnd(-.008,.008),dz:u.z+rnd(-.008,.008),v:115,dmg:big?70:46,mine:true,col:[1,.7,.25],len:3.4,push:7,rocket:big?2.5:0});G.fx.muzzle(gx,gy,gz,u.x,u.y,u.z,1.3);if(S.nsh%2)G.sound('fighterFire',null,.7);if(S.nsh%2)G.sound('smg',null,.5);G.shake(.05);}
    S.rk-=dt;if(G.I.aim&&S.rk<=0){S.rk=1.9;const E=[...emit.filter(t=>t.alive),...G.enemies.filter(e=>e.alive)],near=C.a.filter(m=>Math.hypot(m.x-q3.x,m.z-q3.z)<11);G.sound('rackGo');for(let i=0;i<6;i++)later(i*.06,()=>{const sd=i%2?1:-1;const on=E.find(e=>Math.hypot(e.x-q3.x,(e.cy??e.y)-q3.y,e.z-q3.z)<5)||(near.length?pick(near):null);u.copy(p.aimPt).sub(b).normalize();G.shot({x:b.x-Math.cos(b.yaw)*sd*3.4,y:b.y-.6,z:b.z+Math.sin(b.yaw)*sd*3.4,dx:u.x+rnd(-.12,.12),dy:u.y+rnd(0,.1),dz:u.z+rnd(-.12,.12),v:42,dmg:210,mine:true,col:[1,.5,.2],len:1,rocket:4.6,push:6,home:on&&{get alive(){return !on.gone&&on.alive!==false;},get x(){return on.x;},get z(){return on.z;},get y(){return on.y;},get cy(){return on.cy??on.y+.8;}},turn:5});G.sound('rocket',null);});}
    // flying low is a weapon too
    if(b.y<4.6)for(const m of[...C.a])if(Math.hypot(m.x-b.x,m.z-b.z)<3.6)C.hurt(m,400,b.vx*3,16,b.vz*3);if(b.y<4.6)for(const e of G.enemies)if(e.alive&&!e.t.fly&&Math.hypot(e.x-b.x,e.z-b.z)<3.6)e.hurt(400,b.vx*3,16,b.vz*3);
    crew(dt);C.shT-=dt*1.6;S.wsp=(S.wsp??3)-dt;if(S.wsp<0&&G.enemies.filter(e=>e.alive&&e.t.fly).length<4){S.wsp=3.2;const[x,z]=pick(HATCH);G.spawn('wasp',x,z-Math.sign(z)*3);}if(Math.random()<dt*.25){const d=pick(W.drops[0]);G.spawn(pick(['heavy','crusher','trooper']),d[0],d[1],{drop:12});}
    S.hull=Math.min(1,S.hull+dt*.004);}

  // ---------- 4: the door opens ----------
  function vent(){if(S.ph!=='fly')return;phase('vent');S.eyes=false;S.boom=0;const p=pl(),b=ship;delete p.hurt;G.orders.gauge();G.orders.clear();G.alarm=false;F.k=.9;G.slowT=.6;G.say('The field is down');
    later(.45,()=>{F.k=0;F.open();G.sound('airRush',null,2);G.sound('windowDive',null,1.6);G.shake(1);C.mob=false;C.suck={x:X1+6,y:8,z:0};
      for(const e of G.enemies)if(e.alive){e.out=true;e.vx=rnd(9,20);e.vz=(0-e.z)*.35+rnd(-3,3);}
      // everything that is not bolted down goes too
      let n=0;for(const q of[...W.props])if(!q.fixed&&!q.hang&&q.set&&n++<70)later(rnd(.1,2.6),()=>{if(!q.alive)return;const{x,y,z,h,tint}=q;q.alive=false;W.remove(q.c);W.place(q);W.falling.delete(q);const k=W.props.indexOf(q);if(k>=0)W.props.splice(k,1);for(let i=0;i<5;i++){const c=W.chunk(x+rnd(-1,1)*h[0],y+rnd(-.5,1)*h[1],z+rnd(-1,1)*h[2],rnd(4,16),rnd(1,7),-z*.25+rnd(-3,3),rnd(.25,.7)*Math.min(1,h[1]),pick([0x2c3034,0x3a2a1e,0x24282c]),i%2);c.out=true;c.l=9;}});
      for(const q of[...W.props])if(q.hang)later(rnd(.2,1.4),()=>q.alive&&W.hurt(q,1));});
    later(4.6,away);
    const from=G.cam.position.clone(),fq=G.cam.quaternion.clone();G.cin=(c,rdt)=>{const t=S.t,k=smooth(.2,1.5,t);v.set(62,6.5,-15);c.position.set(v.x+t*1.4,v.y,v.z);c.up.set(0,1,0);c.lookAt(X1,6.5,3);const a=c.quaternion.clone();c.position.lerpVectors(from,c.position.clone(),k);c.quaternion.copy(fq).slerp(a,k);c.fov=lerp(68,62,k);};}
  function gale(dt){const b=ship;if(S.t>.5){G.shakeV=Math.max(G.shakeV,.5);for(const D of W.deb)for(const o of D.a)if(o.on&&!o.out&&Math.random()<dt*3){o.out=true;o.rest=false;o.vx=rnd(6,20);o.vy=rnd(1,6);o.vz=-o.z*.3;o.l=7;}for(const o of G.parts)if(!o.out){o.out=true;o.rest=false;o.vx=rnd(8,22);o.vy=rnd(1,6);o.vz=-o.z*.3;}for(let i=0;i<3;i++){const x=rnd(50,X1);G.fx.add(P.SPARK,x,rnd(.5,15),rnd(-28,28),rnd(40,80),rnd(-2,3),rnd(-4,4),.5,.03,.01,1.5,1.9,2.4,.8,0,0);}if(Math.random()<dt*30)G.fx.add(P.SMOKE,rnd(50,100),rnd(.5,4),rnd(-25,25),rnd(25,50),rnd(0,3),0,1.3,1,3.4,.4,.4,.42,.35,0,0);
      b.vx=damp(b.vx,26+S.t*9,1.3,dt);b.vz=damp(b.vz,-b.z*.7,2,dt);b.vy=damp(b.vy,(8-b.y)*.8,2,dt);b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.yaw+=angDiff(HP+Math.sin(S.t*3)*.3,b.yaw)*dt*3;b.roll=Math.sin(S.t*4)*.5;b.pitch=Math.sin(S.t*3.1)*.12;b.r.hot.eL=b.r.hot.eR=5;}const p=pl();p.x=Math.min(b.x,X1-3);p.z=b.z;p.y=1;}
  function away(){phase('away');outside(true);const b=ship;Object.assign(b,{x:X1+12,y:8,z:0,vx:30,vy:1,vz:0,yaw:HP,roll:0,pitch:0});W.lit=1;for(const m of C.a)if(!m.out){m.hold=0;}
    const L=W.hullOut.P;[.9,1.3,1.75,2.1,2.5].forEach((t,i)=>later(t,()=>{const z=[-40,38,-64,60,0][i],y=[22,-12,-20,30,26][i];G.fx.burst(X1+9,y,z,9,[1,.5,.14],1);G.sound('boomBig',null,.7);G.shake(.35);}));
    later(3.1,()=>{G.slowT=1.6;G.sound('finalBlast',null,1.6);G.space.flash=.8;G.shake(1);S.blown=1;for(const m of L){const h=m.userData.h;v.set(rnd(.5,1.4),(h.y-8)*.03,h.z*.03).normalize();m.userData.v=v.clone().multiplyScalar(rnd(14,34)*clamp(70/(Math.hypot(h.y-8,h.z)+18),.25,1.8));m.userData.w=new THREE.Vector3(rnd(-.5,.5),rnd(-.5,.5),rnd(-.5,.5));}
      for(let i=0;i<12;i++)later(i*.09,()=>{const a=rnd(6.28),r=rnd(4,40);G.fx.burst(X1+rnd(2,16),8+Math.sin(a)*r*.6,Math.cos(a)*r,rnd(8,17),[1,.5,.14],1.2);});});
    later(6.6,()=>{if(!S.won){S.won=1;G.win();}});
    // flying backwards in front of it, looking past it at the ship
    G.cin=(c,rdt)=>{const t=S.t,k=smooth(0,5,t),h=S.blown?(S.t-3.1)*2:0;c.position.set(b.x+lerp(19,27,k)+h,b.y+lerp(-2.5,5,k),b.z+lerp(-13,-11,k));c.lookAt(b.x-30,lerp(b.y+1,8+b.y*.5,k),b.z+lerp(9,12,k));c.fov=lerp(58,50,k);};}
  function outro(dt){const b=ship;b.vx+=dt*4;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.roll=damp(b.roll,Math.sin(S.t*1.3)*.5,1.6,dt);b.vz=damp(b.vz,Math.sin(S.t*.9)*7,1.1,dt);b.vy=damp(b.vy,4,1,dt);b.yaw=Math.atan2(b.vx,b.vz);for(const e of[-1.6,1.6])G.fx.add(P.FIRE,b.x-5,b.y,b.z+e,-12,0,0,.3,.9,.2,1.5,2.6,5,1,0,0);
    if(!S.blown){for(let i=0;i<2;i++)if(Math.random()<dt*40)G.fx.add(P.FIRE,X1+rnd(0,10),rnd(1,TOP),rnd(-MOUTH,MOUTH),rnd(14,40),rnd(-3,5),rnd(-5,5),rnd(.8,1.6),1.5,5,3,3,3,1,0,.3);if(Math.random()<dt*26){const c=W.chunk(X1-4,rnd(2,14),rnd(-24,24),rnd(18,46),rnd(-3,5),rnd(-6,6),rnd(.4,2),pick([0x6a4a3a,0x4a5054,0x8e7020]),1);c.out=true;c.l=12;}}
    else for(const m of W.hullOut.P){const V=m.userData.v;m.position.addScaledVector(V,dt);m.rotation.x+=m.userData.w.x*dt;m.rotation.y+=m.userData.w.y*dt;m.rotation.z+=m.userData.w.z*dt;if(Math.random()<dt*.9)G.fx.burst(m.position.x,m.position.y+rnd(-8,8),m.position.z+rnd(-8,8),rnd(3,8),[1,.5,.14],.4);}}

  // ---------- the machine ----------
  // rooms are drawn by where the camera is; from outside, the hangar must stay visible through its mouth
  W.cull=function(x,z){Object.getPrototypeOf(W).cull.call(W,S.far?X1-4:x,S.far?0:z);};
  // in the crate there is no gun and no hull read-out, only the orders and the slit
  const css=document.createElement('style');css.textContent='body.boxed #hud>:not(#goal):not(#say):not(#marks):not(#hurt){opacity:0!important}#tsight{position:fixed;left:50%;top:50%;width:34px;height:34px;margin:-17px;border-radius:50%;border:2px solid #f6fbfccc;box-shadow:0 0 0 1px #0008,inset 0 0 0 1px #0008;pointer-events:none;z-index:2;transition:transform .12s;background:radial-gradient(#fff 0 2px,transparent 3px)}#tsight.on{border-color:#ff6038;transform:scale(1.5)}#tsight.set{border-color:#57ff90}#tsight.fly{width:52px;height:52px;margin:-26px;border-style:dashed}';document.head.append(css);
  const sight=document.createElement('div');sight.id='tsight';sight.hidden=true;document.body.append(sight);
  const shell=()=>{const c=document.body.classList;c.toggle('cin',S.ph==='out'||S.ph==='away');c.toggle('boxed',!!G.cin);};
  const M0={S,C,get birds(){return birds;},get ship(){return ship;},
    loops(){return S.ph==='belt'&&S.v>.06 ? [['beltLoop',null,Math.min(.58,S.v*.48),.65+S.v*.22]] : [];},
    start(cp=0){U.uFog.value.w=.0055;U.uAmb.value.setScalar(.27);const p=pl();birds=PADS.map((_,i)=>new Bird(G,S,i));S.cp=cp;people(cp===2?(low?70:110):N-12);
      S.big=new Actor(G,'marauder',78,14,Math.PI,2.6);S.big.r.tint=null;acts.push(S.big);
      if(!cp){KEEP=0;for(const[x,z,y]of[[13,3.4,-2],[13,-3.4,-1],[31,3.5,-2],[41,3.2,-2],[41,-3.2,-1]])acts.push(new Actor(G,'hunter',x,z,y));for(const a of acts)if(a.n==='hunter')a.look=[a.x-4,1.6,0];hide();phase('out');opening();return;}
      S.x=64;p.x=64;p.y=BELT;p.yaw=HP;for(const g of[2,3,5])p.give(g);for(const m of[...C.a])if(Math.hypot(m.x-p.x,m.z)<9)C.remove(m);const kill=n=>{for(const b of birds.slice(0,n)){b.alive=false;b.st='wreck';b.y=1.1;b.roll=rnd(-.3,.3);for(const j of['wL','wR','eL','eR'])b.r.hide[j]=true;W.remove(b.c);const k=W.props.indexOf(b);if(k>=0)W.props.splice(k,1);S.down++;}};
      if(cp===1){kill(Math.max(2,KEEP));later(.1,()=>fight(1));phase('fight');S.launch=9;S.bossT=11;}else{kill(7);S.big.on=false;S.bossed=1;C.mob=true;G.calm=false;G.alarm=true;p.x=92;p.z=-6;p.y=0;for(const m of[...C.a])if(Math.hypot(m.x-p.x,m.z-p.z)<9)C.remove(m);grab();}},
    key(k){if(S.ph==='out'&&k==='Space'&&S.t>.6){S.t=99;return true;}if(S.ph==='belt'){if(k==='Space'){if(S.x>X0+4)burst();else G.sound('empty');return true;}if(/^(Key[EQFGTRXCZ]|Digit|Tab|Shift)/.test(k))return true;}if(['burst','board','fly','vent','away'].includes(S.ph)&&!/^(Key[WASDCP]|Arrow|Space|Escape|Control)/.test(k))return true;},
    update(dt){shell();S.t+=dt;for(let i=Q.length-1;i>=0;i--)if((Q[i].t-=dt)<=0)Q.splice(i,1)[0].f();
      if(S.ph==='out'&&S.t>6.4)inside();
      if(S.ph==='belt')belt(dt);else if(S.ph==='fight')battle(dt);else if(S.ph==='grab'){crew(dt);collapse(dt);}else if(S.ph==='fly')flying(dt);else if(S.ph==='vent')gale(dt);else if(S.ph==='away')outro(dt);
      if(S.v>.02){W.beltM.position.x=(S.x%1);}for(const d of W.drums)d.rotation.z+=dt*2.6*d.userData.s;if(S.ph!=='away'&&Math.random()<dt*14)G.fx.add(P.FIRE,END+2.2,rnd(.8,4),rnd(-1.4,1.4),-.6,1.4,0,.6,.4,.9,2.6,2.6,2.6,1,-.5);
      for(const b of birds)if(b!==ship)b.update(dt);for(const a of acts)a.update(dt);C.update(dt);
      birds.forEach((b,i)=>{if(b.st!=='park'&&b.st!=='spool'&&W.cradle[i].visible&&b.st==='wreck')W.cradle[i].visible=false;});
      for(let i=fuses.length-1;i>=0;i--){const f=fuses[i],st=13*dt;if(f.leg===0){f.z+=f.s*st;if(Math.abs(f.z)>=35)f.leg=1;}else if(f.leg===1){const d=f.b.x-3-f.x;f.x+=Math.sign(d)*Math.min(st,Math.abs(d));if(Math.abs(d)<.05)f.leg=2;}else{f.z-=f.s*st;if(Math.abs(f.z)<=24){fuses.splice(i,1);if(f.b.alive&&!f.b.up){G.fx.blast(f.b.x-2,1,f.b.z,3);G.sound('boom',f.b);f.b.hurt(f.b.max*.5);}continue;}}
        G.fx.fire(f.x,.4,f.z,1.3,2,2.4);if(Math.random()<dt*24)G.fx.light(f.x,1,f.z,0xff8030,50,.25,10);if(Math.random()<dt*9){for(const m of[...C.a])if(Math.hypot(m.x-f.x,m.z-f.z)<2)C.hurt(m,60,0,10,0);}if((f.h=(f.h||0)-dt)<0){f.h=.16;G.hz.a.push({k:'fire',x:f.x,z:f.z,r:1.1,t:rnd(3,5),n:0});}}},
    draw(B,dt){for(const b of birds)if(!S.far||b===ship||b.x<X1+400)b.draw(B);for(const a of acts)a.draw(B,dt);},
    present(dt,rdt){C.present();const on=G.state==='play'&&(S.ph==='fly'||S.ph==='belt'&&S.lid>.5);sight.hidden=!on;if(on){const t=S.ph==='belt'&&aimMark();sight.className=S.ph==='fly'?'fly':t?S.marks.includes(t)?'set':'on':'';}},
    dispose(){removeEventListener('mousemove',mouse);C.dispose();delete pl()?.hurt;if(G.player)G.player.hidden=G.player.held=false;document.body.classList.remove('cin','boxed');css.remove();sight.remove();}};
  return M0;
}
