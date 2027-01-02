// Mission scripts. Each returns an object with update(dt) and hooks that the game calls.
import {rnd,pick} from './util.js';
// Tell the player what to do next with G.orders.give({...}) or G.orders.run([...]); every option is listed at the top of orders.js.

const live=G=>G.enemies.filter(e=>!e.gone).length;
const mix=(o,m=1)=>{const L=[];for(const k in o)for(let i=0;i<Math.round(o[k]*m);i++)L.push(k);return L.sort(()=>Math.random()-.5);};
const ROOMS=[
  {goal:'Clear the launch bay',cap:17,idle:{trooper:8,hunter:1},foes:{trooper:13,hunter:4,reaper:4,crusher:2,grinder:2,wasp:1},boss:'marauder',hint:'Shoot off its cannons',adds:['trooper','trooper','reaper'],guns:[[2,24,-1],[5,30,6],[4,36,-6]],done:'Launch bay cleared',next:'Push through to the foundry',to:[47,1.5,0]},
  {goal:'Clear the foundry',cap:20,idle:{trooper:6,hunter:3,reaper:2},foes:{trooper:13,hunter:7,reaper:7,crusher:4,grinder:4,heavy:2,wasp:2},boss:'foreman',hint:'Hit the fuel tank on its back',adds:['trooper','hunter','reaper','grinder'],guns:[[3,60,2.5],[6,70,-5],[7,82,6]],done:'Foundry cleared',next:'Storm the command deck',to:[103,1.5,0]},
  {goal:'Clear the command deck',cap:20,idle:{trooper:6,hunter:3,heavy:1},foes:{trooper:9,hunter:6,reaper:6,crusher:3,grinder:2,heavy:1,wasp:3},guns:[[8,113,3],[9,122,-5]],boss:'dread',hint:'Break both chest plates to reach the core',adds:['trooper','hunter','reaper','trooper','crusher'],done:'Ship captured'}];

export function capture(G){const W=G.world,S={stage:0,ph:'enter',t:0,q:[],sp:0,tot:1},P=()=>G.player,Q=[],later=(t,f)=>Q.push({t,f});
  const far=i=>{const L=W.drops[i].filter(([x,z])=>Math.hypot(x-P().x,z-P().z)>6);return pick(L.length?L:W.drops[i]);};
  const drop=(k,i,o)=>{const[x,z]=far(i);return G.spawn(k,x+rnd(-1,1),z+rnd(-1,1),{drop:9+rnd(3),...o});};
  const setup=i=>{S.stage=i;S.ph='enter';const R=ROOMS[i];S.q=mix(R.foes,1.3*(G.op.foes||1));const I=mix(R.idle);S.tot=S.q.length+I.length;const D=[...W.drops[i]].sort(()=>Math.random()-.5);I.forEach((k,n)=>{const[x,z]=D[n%D.length];G.spawn(k,x+rnd(-1.5,1.5),z+rnd(-1.5,1.5),{idle:true,yaw:rnd(6.28)});});
    for(const[g,x,z]of R.guns)if(!P().own[g]){const a=W.free(x,z)?[x,z]:[...W.drops[i]].sort((p,q)=>Math.hypot(p[0]-x,p[1]-z)-Math.hypot(q[0]-x,q[1]-z))[0];G.pickup('gun',a[0],a[1],g);}};
  return{S,start(n=0){for(let i=0;i<n;i++)W.gate[i*2].locked=false;const[x,z]=W.entry[n];P().x=x;P().z=z;P().yaw=Math.PI/2;for(let i=0;i<n;i++)for(const q of ROOMS[i].guns)P().give(q[0]);setup(n);},
    update(dt){S.t+=dt;for(let i=Q.length-1;i>=0;i--)if((Q[i].t-=dt)<=0)Q.splice(i,1)[0].f();
      const i=S.stage,R=ROOMS[i],n=live(G),p=P(),inside=p.x>W.entry[i][0]-1.5;
      if(S.ph==='enter'){if(inside){if(G.orders.cur?.text!==R.goal)G.orders.give({icon:'kill',head:i?`Room ${i+1} of 3`:'Capture the bridge: room 1 of 3',text:R.goal});G.goal(R.goal,null,`${S.q.length+n} left`,0);if(!G.calm)S.ph='fight';}}
      else if(S.ph==='fight'){S.sp-=dt;if(S.q.length&&S.sp<0&&n<R.cap){S.sp=n<8?rnd(.5,1):rnd(1.2,2.2);for(let k=0;k<3&&S.q.length;k++){drop(S.q.pop(),i);}if(S.q.length===Math.floor(S.tot*.35))G.say('Reinforcements inbound');}
        G.goal(R.goal,null,`${S.q.length+n} left`,1-(S.q.length+n)/S.tot);
        if(!S.q.length&&n<3){S.ph='boss';S.wait=1.6;G.alarm=true;G.sound('alarm');G.pickup('hp',p.x+2,p.z);G.pickup('ammo',p.x-2,p.z);}}
      else if(S.ph==='boss'){if(S.wait>0){S.wait-=dt;if(S.wait<=0){const s=i===2?[139,0]:i===1?[88,2]:[22,2];const q=Math.hypot(s[0]-p.x,s[1]-p.z)<7?far(i):s;const e=G.boss=G.spawn(R.boss,q[0],q[1],{drop:10,hp:G.op.bossHp});G.intro(e);later(2.2,()=>e.alive&&G.orders.give({icon:'kill',urgent:true,text:'Destroy the '+e.t.boss.replace('The ',''),sub:R.hint}));}return;}
        const b=G.boss;S.sp-=dt;if(b.alive&&S.sp<0){S.sp=rnd(3,5)/G.diff.agg;if(n<(i===2?8:6))drop(pick(R.adds),i);if(Math.random()<.3)G.pickup(Math.random()<.65?'ammo':'hp',...far(i));}
        if(!b.alive){if(!S.fell){S.fell=true;G.enemies.forEach((e,k)=>{if(e.alive)later(.6+k*.16,()=>e.alive&&G.kill(e,rnd(-4,4),5,rnd(-4,4),'hack'));});}
          if(b.gone&&!G.enemies.some(e=>e.alive)){S.fell=false;G.boss=null;G.alarm=false;if(i===2){S.ph='won';G.orders.give({icon:'done',text:R.done});later(1.6,()=>G.win());return;}
            W.gate[i*2].locked=false;W.gate[i*2].hold=true;G.sound('gateOpen');G.calm=true;G.pickup('hp',b.x,b.z+1.5);G.pickup('ammo',b.x+1.5,b.z);G.pickup('ammo',b.x-1.5,b.z);G.pickup('nade',b.x,b.z-1.5);setup(i+1);G.checkpoint(i+1);G.orders.give({icon:'go',head:R.done,text:R.next,at:R.to,label:['','Foundry','Command deck'][i+1]});}}}}};}

export const PERKS=[
  ['Hot barrels','All guns fire 25% faster',m=>m.rate*=1.25],['Tungsten rounds','Bullets hit 30% harder',m=>m.dmg*=1.3],['Deep magazines','Magazines hold 50% more',m=>m.mag*=1.5],
  ['Bigger bangs','Your explosions grow 35%',m=>m.boom*=1.35],['Scrap eater','Every kill repairs 4 health',m=>m.leech+=4],['Overclock','Slow motion lasts 45% longer',m=>m.focus*=1.45],
  ['Ablative plating','Take 22% less damage',m=>m.armor*=.78],['Servo boost','Move and dive 15% faster',m=>m.speed*=1.15],['Ricochet','Bullets bounce once more off walls',m=>m.bounce+=1],['Wide bore','The Breaker fires 3 more pellets',m=>m.pel+=1],['Ammo printer','Every kill makes a few rounds for each gun',m=>m.print+=.03]];

export function survive(G,last=0){const W=G.world,S={wave:0,t:2.5,q:[],rest:true},doors=[[0,-20],[0,20],[20,0],[-20,0]],BIG=['marauder','foreman','dread'];
  const begin=()=>{S.wave++;S.rest=false;const n=S.wave;S.q=mix({trooper:5+Math.floor(n*1.6),hunter:n>1?n:0,reaper:n>1?n:1,crusher:n>2?Math.ceil(n/2):0,grinder:n>2?Math.ceil(n/3):0,wasp:n>3?Math.ceil(n/3):0,heavy:n>3?Math.floor(n/3):0});
    if(n%4===0)S.q.splice(S.q.length>>1,0,BIG[(n/4-1)%3]);S.total=S.q.length;S.sp=0;G.say('Wave '+n);G.sound('waveStart');G.alarm=n%4===0;};
  return{S,start(){W.stock();G.goal('Get ready',null);},
    update(dt){if(S.rest){S.t-=dt;G.goal('Next wave in',null,Math.max(0,Math.ceil(S.t))+' s');if(S.t<=0)begin();return;}
      S.sp-=dt;const n=live(G);
      if(S.q.length&&S.sp<0&&n<9+Math.min(9,S.wave)){S.sp=n<6?.15:Math.max(.2,.8-S.wave*.07);const k=S.q.pop(),big=BIG.includes(k),side=pick(doors),air=big||k==='wasp'||Math.random()<.4;const a=rnd(6.28),r=rnd(7,13),e=G.spawn(k,air?Math.cos(a)*r:side[0]+rnd(-.8,.8),air?Math.sin(a)*r:side[1]+rnd(-.8,.8),{drop:air?10:undefined,hp:1+S.wave*.04});if(big){G.boss=e;G.intro(e);}}
      G.goal('Wave '+S.wave+(last?' of '+last:''),null,`${S.q.length+n} left`,1-(S.q.length+n)/S.total);
      if(!S.q.length&&!n){S.rest=true;S.t=5;G.alarm=false;G.boss=null;W.stock();const w=S.wave;G.stats.wave=w;G.pickup('hp',1,2.2);G.pickup('ammo',-1,2.2);G.pickup('ammo',0,3);if(w%2===0)G.pickup('nade',0,-2);if(w===last){G.orders.give({icon:'done',text:'They are pulling back'});G.sound('waveDone');G.win();return;}const g=[2,5,4,6,3,7,9,8][w-1];if(g&&!G.player.own[g])G.pickup('gun',0,1,g);G.sound('waveDone');G.offerPerk();}}};}

// Every weapon, endless ammo and a steady supply of volunteers
export function range(G){const W=G.world,S={q:[],k:0,sp:0},KINDS=['trooper','trooper','hunter','reaper','trooper','crusher','grinder','hunter','heavy','wasp','reaper'];
  return{S,start(){W.stock();const p=G.player;p.own.fill(true);p.mod.inf=p.mod.god=true;p.mod.armor=.3;p.ammo.forEach((a,i)=>a.m=p.magOf(i));G.calm=false;G.goal('Weapons playground',null,'Keys 1 to 0, or the mouse wheel');},
    update(dt){S.sp-=dt;S.r=(S.r||0)+dt;if(S.r>22){S.r=0;W.stock();}const n=live(G),p=G.player;if(p.hp<p.max)p.hp=Math.min(p.max,p.hp+dt*12);if(p.nades<3)p.nades=3;
      if(n<13&&S.sp<0){S.sp=n<6?.25:.7;S.k++;const a=rnd(6.28),r=rnd(6,15),big=S.k%70===0&&!G.boss?.alive;const e=G.spawn(big?pick(['marauder','foreman','dread']):pick(KINDS),Math.cos(a)*r,Math.sin(a)*r,{drop:10});e.alert?.();if(big){G.boss=e;G.intro(e);}}
      if(G.boss&&!G.boss.alive&&G.boss.gone)G.boss=null;}};}
