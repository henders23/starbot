// Patchwork, the mission. A short fight down the hook line, then the captain, who goes down quickly and does not stay down.
// How the player fights decides what comes back: every robot destroyed leaves a heap, and every heap it reaches becomes part of it.
// G.stats.patch keeps the score across retries: burn (heaps destroyed), eat (heaps it used), kinds (what it wore last), log.
import * as THREE from '../../vendor/three.module.min.js';
import {clamp,rnd,pick,smooth} from '../util.js';
import {P} from '../fx.js';
import {Scrap} from './scrap.js';
import {WX,WZ,WELL} from './level.js';
import {NAME,WEAPON} from './body.js';
const v=new THREE.Vector3();
// what each body is allowed: arms, size, how long it gathers, and its strength before scrap is counted
const FORM=[null,
  {arms:2,size:1,hp:2500,per:210,take:5,min:2,secs:13,name:'The Patchwork',arm:360,plate:380,foes:['trooper','trooper','hunter','reaper','trooper','crusher','grinder'],cap:7},
  {arms:4,size:1.28,hp:3500,per:230,take:8,min:3,secs:15,name:'Patchwork, Rebuilt',arm:460,plate:640,foes:['trooper','hunter','reaper','wasp','crusher','grinder','heavy','trooper'],cap:9}];
const mix=(o,m=1)=>{const L=[];for(const k in o)for(let i=0;i<Math.round(o[k]*m);i++)L.push(k);return L.sort(()=>Math.random()-.5);};

export function patchwork(G,op){
  const W=G.world,S={ph:'line',t:0,stage:0,q:[],sp:0},Q=[],later=(t,f)=>Q.push({t,f}),pl=()=>G.player,live=()=>G.enemies.filter(e=>e.alive&&!e.boss&&!e.only).length,bh=op.bossHp||1,foes=op.foes||1;
  const St=()=>G.stats.patch??={burn:0,eat:0,kinds:[]}; // asked for each time, because a retry puts the old score back
  const sc=S.sc=new Scrap(G,{max:G.g.qn==='low'?18:26,onBurn:()=>{St().burn++;pl().focus=Math.min(1,pl().focus+.05);if(S.ph==='gather'){S.fire=(S.fire||0)+1;if(S.fire===3)G.say('Keep burning');}}});
  const spot=(min=8)=>{const L=W.drops[2].filter(([x,z])=>Math.hypot(x-pl().x,z-pl().z)>min);return pick(L.length?L:W.drops[2]);};
  const drop=(k,o={})=>{const[x,z]=spot();const e=G.spawn(k,x+rnd(-1.5,1.5),z+rnd(-1.5,1.5),{drop:12+rnd(3),...o});e.alert();return e;};
  const supply=(...T)=>T.forEach((t,i)=>{const[x,z]=spot(3);later(i*.2,()=>G.pickup(t,x+rnd(-1,1),z+rnd(-1,1)));});
  const gun=(i,x,z)=>{if(!pl().own[i])G.pickup('gun',x,z,i);};
  const ate=()=>St().eat++;
  const gauge=()=>G.orders.gauge('Scrap in reach',()=>clamp(sc.heaps.length/(G.g.qn==='low'?18:26),0,1));
  const near=(x,z)=>sc.heaps.filter(h=>!h.got).sort((a,b)=>Math.hypot(a.p.x-x,a.p.z-z)-Math.hypot(b.p.x-x,b.p.z-z));
  // ---- the captain: the same bones, dressed properly ----
  const captain=()=>{const[x,z]=W.throne,e=G.boss=G.spawn('patch',x-9,z,{yaw:-Math.PI/2,drop:13,size:.8,arms:2,scrap:sc,feed:1e9,hp:bh,type:{hp:1300,sp:4.3,rad:1,h:3.9,boss:"The Captain"},onFall:fell});const b=e.b,T=[.62,.66,.78],o={t:T,c:[1,1,1]};b.core({});b.chest({t:[1.5,.5,.4]});for(const i of[0,1])b.leg(i,'reaper',o);b.head('hunter',{t:[1.7,.55,.45]});b.lump('heavy',o);b.lump('heavy',o);b.lump('heavy',o);b.add('patch','x_hull','torso',.98,.98,.05,.1,1.1,-.5,.7,{t:[1.5,.4,.3]});b.add('patch','x_hull','torso',-1,.98,.05,.1,-1.1,.5,.7,{t:[1.5,.4,.3]});b.arm(0,'saw');b.arm(1,'gun');
    for(const q of b.a)if(q.p==='head'&&!q.face)q.t=[0,0,0];b.a=b.a.filter(q=>!(q.p==='head'&&!q.face));e.armHp=420;e.plateHp=260;e.rise('The Captain',1300*bh);e.acd=1.2;G.intro(e);return e;};
  // a body falls apart. The heart stays
  const fell=e=>{const{x,z}=e,y=e.heart(v).y,b=e.b;S.hx=x;S.hz=z;G.sound(S.stage>=3?'patchDie':'bossDie',e);G.stats.kills++;G.combo++;G.comboT=3.4;G.hitStop=.3;G.shake(1);
    const L=b.a.filter(q=>!q.heart),n0=G.parts.length;b.shed(L,x,y-1,z,8,rnd(9,12));for(const a of b.arms)if(a)St().last=a.w;e.gone=true;e.wheels?.splice(0);G.fx.blast(x,y,z,6);G.fx.blast(x+1,y+1,z-1,4);G.confetti(x,y,z,60);G.fx.light(x,y,z,0xff9040,200,.6,22);if(G.state==='play'&&!e.o.hulk){G.fin={x,y:y*.7,z,r:8.5*e.sz,a:Math.atan2(pl().x-x,pl().z-z)+.5,ts:.34,spin:.6};G.finalT=2.5;G.sound('slowon');}
    // some of the wreck can be used again
    const P0=G.parts.slice(-L.length),N=S.stage?Math.min(4,1+(e.eaten.length>>1)):3,K=S.stage?e.eaten:['trooper','heavy','reaper'];for(let i=0;i<N;i++){const k=K[K.length-1-i]||'trooper',a=i/N*6.28+rnd(1);later(1.6+i*.15,()=>{const X=x+Math.sin(a)*rnd(3,6),Z=z+Math.cos(a)*rnd(3,6);if(W.roomAt(X,Z))sc.make(k,clamp(X,54,106),clamp(Z,-24,24));});}
    G.boss=null;G.alarm=false;S.ph='down';S.t=0;S.n=S.stage;S.beat=0;if(e.o.hulk)end(x,y,z);else if(!S.stage)G.say('Captain destroyed');else G.say(e.t.boss+' is down');};
  // ---- the heart, and the body growing round it ----
  const gather=()=>{S.stage++;S.ph='gather';S.t=0;S.fire=0;S.pulls=[];S.eat=[];S.nx=.6;S.done=false;sc.hot=true;G.alarm=true;G.sound('patchPull',null,1.2);
    const F=FORM[S.stage],hulk=!F;S.F=F;S.hulk=hulk;if(hulk){S.hx=WX;S.hz=WZ;}
    const x=clamp(S.hx,60,98),z=clamp(S.hz,-15,15);S.hx=x;S.hz=z;
    const e=S.e=hulk?G.spawn('hulk',WX,WZ,{yaw:-Math.PI/2,size:3.6,x0:WX,z0:WZ,scrap:sc,hulk:true,build:true,hp:bh,onFall:fell,onEat:ate,rain,type:{rad:WELL-.2,h:13,boss:'The Long Knife'}}):G.spawn('patch',x,z,{build:true,yaw:Math.atan2(pl().x-x,pl().z-z),size:F.size,arms:F.arms,scrap:sc,hp:bh,feed:S.stage===1?11:8,onFall:fell,onEat:ate,type:{rad:1.25*F.size,h:4.9*F.size,sp:3.3+.2*S.stage,boss:F.name}});
    if(!hulk){e.x=x;e.z=z;}e.only=1;e.b.core(hulk?{}:{from:{x,y:.6,z}});e.glow=1.6;if(hulk)for(let i=0;i<4;i++)e.b.hull(i);
    G.orders.give({icon:'break',urgent:true,head:hulk?'Last chance':S.stage>1?'Again':'It is not dead',text:'Burn the scrap',sub:'Every heap that reaches the heart makes it stronger',at:()=>null,time:F?F.secs:13,survive:true});gauge();
    const n=Math.round((3+S.stage)*foes);for(let i=0;i<n;i++)later(1+i*1.1,()=>S.ph==='gather'&&live()<9&&drop(pick(['trooper','hunter','trooper','reaper'])));};
  // where a heap goes on the new body
  const build=(k,from)=>{const e=S.e,b=e.b,i=S.eat.length;S.eat.push(k);St().eat++;e.eaten.push(k);const o={from};G.sound('patchBuild',e,1);e.glow=2.2;
    if(S.hulk){b.lump(k,o);if(i<2)b.head(k,o);return;}
    if(i===0){b.leg(0,k,o);b.leg(1,k,{from,wait:.2});b.head(k,{from,wait:.4});}else{const a=armFor(k,b,S.F.arms);if(a>=0)b.arm(a,WEAPON[k]||'claw',o);else{b.lump(k,o);if(k==='wasp'&&!e.winged){e.winged=true;b.wings(o);}}}};
  // different weapons first; the same one twice only when nothing else is left
  const armFor=(k,b,lim)=>{const w=WEAPON[k]||'claw',have=b.arms.filter(Boolean);let i=-1;for(let j=0;j<lim;j++)if(!b.arms[j]){i=j;break;}if(i<0)return-1;if(have.filter(a=>a.w===w).length&&sc.heaps.some(h=>(WEAPON[h.k]||'claw')!==w)&&Math.random()<.7)return-1;return i;};
  // not enough scrap: it tears what it needs out of the ship
  const fromShip=(f,i)=>{const e=S.e,a=rnd(6.28),x=clamp(e.x+Math.sin(a)*13,53,107),z=clamp(e.z+Math.cos(a)*13,-25,25),y=rnd(6,13);f({from:{x,y,z},wait:.15+i*.16});later(.15+i*.16,()=>{G.sound('break',{x,z},1.2);G.fx.blast(x,y,z,1.8);for(let j=0;j<10;j++)W.chunk(x,y,z,rnd(-5,5),rnd(-2,4),rnd(-5,5),rnd(.15,.5),pick([0x4d4f52,0x7a2618,0x2a2c2d]),j%2);});};
  const finish=()=>{const e=S.e,b=e.b,F=S.F;S.done=true;for(const h of S.pulls)h.got=false;S.pulls=[];sc.hot=false;G.orders.gauge();let n=0;const ship=f=>fromShip(f,n++),hungry=S.eat.length<(F?F.min+1:3);
    // one of the robots on the line comes down and runs to it
    for(let i=0;i<(hungry?4:2);i++){const q=W.hooks.near(e.x,e.z);if(q){q.on=false;q.back=20;q.sw=.6;const k=q.n,from={x:q.x,y:q.y-2,z:q.z};if(!S.hulk&&i<(hungry?2:0)&&b.arms.filter(Boolean).length<F.arms)b.arm(b.arms.findIndex?.(a=>!a)>=0?b.arms.findIndex(a=>!a):b.arms.length,WEAPON[k],{from,wait:.2+i*.2});else b.lump(k,{from,wait:.2+i*.2});}}
    if(S.hulk){for(const i of[0,1])ship(o=>b.arm(i,i?'claw':'claw',o));bigArms(b,ship);if(!b.a.some(q=>q.face))b.head('crusher',{from:{x:e.x,y:8,z:e.z}});ship(o=>b.chest(o));for(let i=0;i<5&&b.nl<8;i++)ship(o=>b.lump(pick(St().kinds.length?St().kinds:['trooper','heavy']),o));}
    else{if(!b.a.some(q=>q.b==='th0')){ship(o=>b.leg(0,'ship',o));ship(o=>b.leg(1,'ship',o));}for(let i=0;i<(S.stage>1?3:2);i++)if(!b.arms[i])ship(o=>b.arm(i,'claw',o));if(!b.a.some(q=>q.face))b.head('hunter',{from:{x:e.x,y:9,z:e.z}});ship(o=>b.chest(o));if(hungry){ship(o=>b.hull(0,o));ship(o=>b.hull(1,o));}if(S.stage>1)ship(o=>b.hull(2,o));}
    St().kinds=[...e.eaten];S.hungry=hungry;S.ph='rise';S.t=0;S.cin=0;if(hungry)G.say('It is tearing up its own ship');};
  const bigArms=(b,ship)=>{for(const i of[0,1]){const A={arm:i},sd=i?-1:1;for(const[k,p,bo,y,ry,s]of[['heavy','torso','ua',-.25,0,1.15],['crusher','torso','ua',-.75,2,1.15],['trooper','torso','fa',-.1,1,1.3],['heavy','torso','fa',-.5,3.6,1.25],['hunter','head','fa',-.35,sd,1.5]])ship(o=>b.add(k,p,bo+i,sd*.1,y,.1,.2,ry,3.14*(y<-.4),s,{...A,...o}));}};
  // ---- the camera watches it get up ----
  const riseCin=()=>{const e=S.e,hulk=S.hulk,T=hulk?5.2:4.2,a0=Math.atan2(pl().x-e.x,pl().z-e.z);let t=0;G.ars.drop();G.cin=(c,rdt)=>{t+=rdt;const k=smooth(0,T,t),s=hulk?3:e.sz,a=a0+.55-k*1.0,r=(hulk?17:9.4)*(hulk?1:s)*(1-.28*k),y=hulk?1.6+k*2:.7+k*1.1*s,X=clamp(e.x+Math.sin(a)*r,53.5,106),Z=clamp(e.z+Math.cos(a)*r,-24.5,24.5);c.position.set(X,y,Z);c.lookAt(e.x,hulk?1+k*6.5:(1+k*2.4)*s,e.z);c.fov=52-k*6;if(t>T){G.cin=null;G.camP.set(0,0,0);}};S.cinT=T;};
  const rain=(x,z)=>{x=clamp(x,55,105);z=clamp(z,-18,18);if(Math.hypot(x-WX,z-WZ)<WELL+.6)return;G.fx.add(P.RING,x,.12,z,0,0,0,.9,2.2,1.5,6,1,.3,1);const q=Math.random()<.3?W.hooks.near(x,z):null;if(q)W.hooks.fall(q);const t=pick(['crate','crate','barrel','container','small']),p=W.prop(t,x,15,z,{jy:rnd(6),tint:0x7a5a48});if(p){p.vy=-3;W.falling.add(p);}for(let i=0;i<5;i++)W.chunk(x+rnd(-1,1),15.5,z+rnd(-1,1),rnd(-1,1),-3,rnd(-1,1),rnd(.2,.6),0x3a3c3e,i%2);if(!S.rainH)S.rainH=[];S.rainH.push({x,z,t:.95});};
  // ---- the very end ----
  const end=(x,y,z)=>{S.ph='heart0';S.t=0;G.orders.gauge();G.slowT=1.6;for(let i=0;i<9;i++)later(.15+i*.22,()=>{G.fx.blast(x+rnd(-5,5),rnd(1,y+4),z+rnd(-5,5),rnd(2,4));G.sound('boom',{x,z},1);G.shake(.4);});for(const e of G.enemies)if(e.alive&&!e.boss)later(rnd(.3,1.6),()=>e.alive&&G.kill(e,rnd(-9,9),6,rnd(-9,9),'hack'));later(1.9,()=>{G.explode(x,3,z,9,20,[1,.6,.25],null,1);W.pit.material.uniforms.k.value=.4;
      const a=Math.atan2(pl().x-x,pl().z-z),e=S.heart=G.spawn('patchheart',x+Math.sin(a)*(WELL+1.5),z+Math.cos(a)*(WELL+1.5),{scrap:sc,onFall:dead,to:()=>{const h=near(S.heart?.x??x,S.heart?.z??z)[0];return h?h.p:null;}});e.y=3;S.ph='heart';S.t=0;G.orders.give({icon:'kill',urgent:true,head:'It is still alive',text:'Destroy its heart',sub:'Before it crawls back to the scrap',at:e,label:'Heart'});});};
  const dead=e=>{const{x,z}=e,y=e.y+.5;e.gone=true;S.ph='won';G.sound('patchDie',null,1.3);G.sound('holeEnd',null,1);G.stats.kills++;G.fx.add(P.GLOW,x,y,z,0,0,0,.4,4,.5,4,2,.8);for(let i=0;i<4;i++)G.fx.add(P.RING,x,.2+i*.5,z,0,0,0,.6+i*.25,.4,9+i*5,3,1.2,.4,.8);G.fx.blast(x,y,z,3.4);G.fx.light(x,y+1,z,0xffb060,90,.9,26);G.confetti(x,y,z,70);G.shake(1);G.fin={x,y,z,r:6,a:Math.atan2(pl().x-x,pl().z-z)+.4,ts:.2,spin:.5};G.finalT=2.6;G.hitStop=.2;
    // everything it was holding together lets go
    [...sc.heaps].forEach((h,i)=>later(.5+i*.09,()=>h.p.alive&&W.hurt(h.p,999,0,2,0)));W.hooks.v=0;W.hooks.L.forEach((q,i)=>q.l>1&&later(.4+i*.05,()=>G.parts.length<160&&W.hooks.fall(q)));
    G.orders.give({icon:'done',text:'It stays dead'});later(3.4,()=>G.win());};
  const fight=()=>{const e=S.e,hulk=S.hulk,F=S.F,n=S.eat.length;G.boss=e;e.only=0;e.glow=1;G.alarm=false;if(hulk)e.rise((4200+190*n)*bh);else{e.rise(F.name,(F.hp+F.per*n-(S.hungry?400:0))*bh);e.go('walk');e.acd=.5;}S.ph='fight';S.sp=3;S.t=0;S.sup=7;G.sound('musBoss');
    const arms=e.arms(),names=[...new Set(arms.map(a=>NAME[a.w].toLowerCase()))].join(', ');G.orders.give(hulk?{icon:'kill',urgent:true,text:'Bring down the Long Knife',sub:'Break its arms, then shoot the heart when it opens'}:{icon:'kill',urgent:true,text:'Tear it apart',sub:`It has: ${names}. Burn scrap so it cannot rebuild`});gauge();G.checkpoint(S.stage+1);};
  const seed=n=>{const K=St().kinds.length?St().kinds:['trooper','reaper','hunter','crusher'];for(let i=0;i<n;i++){const a=i/n*6.28;sc.make(K[i%K.length],WX+Math.sin(a)*rnd(8,12),clamp(WZ+Math.cos(a)*rnd(8,14),-17,17));}};
  return{S,title:'It stays dead',
    start(n=0){const p=pl();W.stock();if(n){for(const d of W.gate)d.locked=false;p.x=60;p.z=-4;p.yaw=Math.PI/2;for(const i of[2,3,5,6])p.give(i);S.stage=Math.max(0,n-2);S.hx=82;S.hz=0;if(n===1){S.ph='hall';S.t=0;}else{seed(6);S.ph='down';S.t=3;S.n=S.stage;}return;}
      S.q=mix({trooper:8,hunter:3,reaper:3,crusher:1},foes);S.tot=S.q.length+7;for(const[k,x,z]of[['trooper',17,-7],['trooper',21,7.4],['hunter',27,-1.4],['trooper',31,7],['trooper',35,-6.6],['reaper',39,2],['trooper',41,-2]])G.spawn(k,x,z,{idle:true,yaw:-Math.PI/2+rnd(-.6,.6)});gun(5,14,-7.6);gun(2,22.5,5);
      G.orders.give({icon:'kill',head:'The Long Knife',text:'Fight down the hook line',sub:'The captain is at the far end'});},
    update(dt){S.t+=dt;for(let i=Q.length-1;i>=0;i--)if((Q[i].t-=dt)<=0)Q.splice(i,1)[0].f();sc.update(dt);const p=pl(),n=live();S.sp-=dt;
      if(S.rainH)for(let i=S.rainH.length-1;i>=0;i--){const r=S.rainH[i];if((r.t-=dt)<0){S.rainH.splice(i,1);G.fx.smoke(r.x,.3,r.z,6,1.4,.25);G.shake(.25,r);if(Math.hypot(p.x-r.x,p.z-r.z)<1.7&&p.y<1.5){p.hurt(14,r.x,r.z);}}}
      if(S.ph==='line'){if(!G.calm&&S.q.length&&S.sp<0&&n<11){S.sp=rnd(.7,1.3);for(let i=0;i<2&&S.q.length;i++){const L=W.drops[0].filter(([x,z])=>Math.hypot(x-p.x,z-p.z)>6),[x,z]=pick(L.length?L:W.drops[0]);G.spawn(S.q.pop(),x+rnd(-1,1),z+rnd(-1,1),{drop:8}).alert();}}
        G.orders.cur?.set({count:`${S.q.length+n} left`,progress:1-(S.q.length+n)/S.tot,at:S.q.length+n<4?G.enemies.filter(e=>e.alive):undefined});if(!S.q.length&&n<1){S.ph='go';const d=W.gate[0];d.locked=false;d.hold=true;G.sound('gateOpen',d);G.calm=true;G.pickup('hp',40,-1.5);G.pickup('ammo',40,1.5);G.pickup('nade',41,0);G.orders.give({icon:'go',head:'Hook line cleared',text:'Find the captain',at:[56,1.5,0],label:"Captain's hall"});}}
      else if(S.ph==='go'||S.ph==='hall'){if(p.x>55.5||S.ph==='hall'&&S.t>.6){for(const d of W.gate){d.hold=false;}W.gate[1].locked=true;S.ph='fight';S.sp=2.6;S.sup=9;G.checkpoint(1);const e=captain();gun(3,61,-3);gun(6,70,-11.5);gun(4,86,15);for(let i=0;i<Math.round(6*foes);i++)later(1.5+i*.25,()=>drop(['trooper','trooper','hunter','reaper','trooper','crusher'][i%6]));later(2.3,()=>e.alive&&G.orders.give({icon:'kill',urgent:true,text:'Kill the captain',sub:'Shoot off the chest plate to reach the heart'}));}}
      else if(S.ph==='fight'&&S.body&&!S.body.alive&&!S.body.gone)fell(S.body); // killed by something that skips the usual end
      else if(S.ph==='fight'){const b=S.body=G.boss??S.body,F=FORM[S.stage],cap=Math.round((S.stage?S.hulk?6:F.cap:8)*Math.min(1.4,foes));if(b?.alive&&S.sp<0&&n<cap){S.sp=rnd(2,3.6)/G.diff.agg;const L=S.hulk?['trooper','hunter','trooper','reaper','wasp']:F?F.foes:['trooper','hunter','reaper','trooper'];drop(pick(L));if(n<cap-3)drop(pick(L));}if((S.sup-=dt)<0){S.sup=rnd(9,13);supply(p.hp<55?'hp':'ammo','ammo');if(Math.random()<.5)supply('nade');W.stock();}}
      else if(S.ph==='down'){if(!S.n){ // he has had it, as far as anyone can tell
          if(!S.beat&&S.t>2.7){S.beat=1;G.calm=true;G.orders.give({icon:'go',head:'Captain destroyed',text:'Take the ship',sub:'The helm is at the throne',at:[101,1.4,0],label:'Helm'});for(const e of G.enemies)if(e.alive)later(rnd(.2,1.4),()=>e.alive&&G.kill(e,rnd(-5,5),5,rnd(-5,5),'hack'));}
          if(S.beat===1&&S.t>5.4){S.beat=2;for(let i=0;i<6;i++)later(i*.28,()=>G.fx.sparks(S.hx,.4,S.hz,0,1,0,8,[.6,.8,1],6));G.sound('clank',{x:S.hx,z:S.hz},1);}
          if(S.beat===2&&(S.t>7.6||Math.hypot(p.x-101,p.z)<4)){G.say('It is getting up');gather();}}
        else if(S.t>(S.n>1?3.2:3.4))gather();}
      else if(S.ph==='gather'){const e=S.e,F=S.F,H=e.heart(v),y=S.hulk?1.2:H.y,x=e.x,z=e.z;e.glow=Math.max(1.4,(e.glow||1)-dt*2);const lim=F?F.take:7,T=F?F.secs:13;
        if(S.hulk&&!S.orb){S.orb=1;}if(S.hulk){W.pit.material.uniforms.k.value=.6+S.eat.length*.18;G.shake(dt*(.6+S.t*.12));}
        if((S.nx-=dt)<0&&S.pulls.length<(S.stage>1?3:2)&&S.eat.length+S.pulls.length<lim){S.nx=S.stage>1?.9:1.15;const h=near(x,z)[0];if(h){h.got=true;S.pulls.push(h);G.sound('patchPull',h.p,.5);}}
        S.pulls=S.pulls.filter(h=>sc.heaps.includes(h));for(const h of[...S.pulls])if(sc.drag(h,x,y,z,dt,S.stage>1?6.4:5.6)||Math.hypot(h.p.x-x,h.p.z-z)<1){const k=h.k,at=sc.take(h);S.pulls.splice(S.pulls.indexOf(h),1);build(k,at);}
        const L=G.orders.cur;if(L)L.at=sc.heaps.slice().sort((a,b)=>(b.pull>0)-(a.pull>0)).slice(0,5).map(h=>h.p);G.orders.cur?.set({count:`${S.eat.length} taken, ${S.fire||0} burned`});
        if(S.t>T||S.eat.length>=lim||S.t>7&&!sc.heaps.length&&!sc.wait.length)finish();}
      else if(S.ph==='rise'){const e=S.e,t=S.t,hulk=S.hulk;if(t>.5&&!S.cin){S.cin=1;if(hulk)e.armHp=1000;else{e.armHp=S.F.arm;e.plateHp=S.F.plate;}e.prep();riseCin();for(const q of G.enemies)if(q.alive&&q!==e&&Math.hypot(q.x-e.x,q.z-e.z)<8)G.kill(q,(q.x-e.x)*9,12,(q.z-e.z)*9,'gun');if(hulk)later(.9,burst);}
        if(!hulk){e.dn.drag=1-smooth(2.0,3.3,t);for(const a of e.b.arms)if(a){const sd=a.i%2?-1:1,k=smooth(2.6,3.4,t);a.k=6;a.t.set(sd*(1+k*1.2),-1.1+k*2.5,1.2-k*.9);}if(t>2.2&&S.cin<2){S.cin=2;G.sound('patchRise',null,1.3);}if(t>3.5&&S.cin<3){S.cin=3;roar(e);}if(t>4.7)fight();}
        else{const k=smooth(1.4,3.6,t);e.off=-13+13*k;e.dn.fy=-3;for(const a of e.b.arms)if(a){const sd=a.i%2?-1:1,q=smooth(3.3,4.2,t);a.k=5;a.t.set(sd*(1.3+q*.8),2.2-k*1.3+q*.7,.6);}if(t<3.6)G.shake(dt*4);if(t>1.2&&S.cin<2){S.cin=2;G.sound('patchRise',null,1.5);}if(t>4.1&&S.cin<3){S.cin=3;roar(e);}if(t>5.7){e.off=0;fight();}}}
      else if(S.ph==='heart'&&!S.heart.alive)dead(S.heart); // kicked into space, crushed or swallowed: that counts too
      else if(S.ph==='heart'){const e=S.heart,h=near(e.x,e.z)[0];if(!h&&S.t>1&&!S.more){S.more=1;const a=e.yaw;const X=clamp(e.x+Math.sin(a)*12,56,104),Z=clamp(e.z+Math.cos(a)*12,-16,16);sc.make('trooper',X,Z);}
        // if it gets there it only wins itself a little time
        if(e.alive&&h&&Math.hypot(h.p.x-e.x,h.p.z-e.z)<1.1){const at=sc.take(h);St().eat++;e.hp=Math.min(260,e.hp+60);e.max=Math.max(e.max,e.hp);e.b.lump(h.k,{from:at});G.sound('patchBuild',e);S.more=0;}}},
    draw(B,dt){sc.draw(B,dt);},dispose(){sc.dispose();G.cin=null;}};
  function roar(e){G.say(S.hulk?'The Long Knife':e.t.boss);G.shake(1);G.kick=1;const fx=G.fx;for(let i=0;i<3;i++)fx.add(P.RING,e.x,.3+i*.8*e.sz,e.z,0,0,0,.6+i*.12,1,13+i*3,3.5,1.6,.6,.8);for(const q of[...W.props])if(q.alive&&q.hang&&Math.random()<.35)W.hurt(q,5,0,0,0);e.dn.nod=-.5;e.dn.lean=-.25;}
  function burst(){const fx=G.fx;W.grate.visible=false;W.pit.material.uniforms.k.value=1.6;G.sound('boomBig',null,1.5);G.shake(1);fx.blast(WX,1,WZ,9);for(let i=0;i<46;i++){const a=rnd(6.28),l=rnd(WELL),s=rnd(4,11);W.chunk(WX+Math.sin(a)*l,.5,WZ+Math.cos(a)*l,Math.sin(a)*s,rnd(7,18),Math.cos(a)*s,rnd(.3,.95),pick([0x2c2f31,0x7a2618,0x92701e,0x4d4f52]),i%2);}for(let i=0;i<14;i++){const a=i*.45;fx.smoke(WX+Math.sin(a)*WELL,.4,WZ+Math.cos(a)*WELL,2,2.4,.2);}const q=pl(),d=Math.hypot(q.x-WX,q.z-WZ)||1;if(d<WELL+3.5){q.x=clamp(WX+(q.x-WX)/d*(WELL+4),54,97);q.z=clamp(WZ+(q.z-WZ)/d*(WELL+4),-17,17);}}
}
