// Mission scripts. Each returns an object with update(dt) and hooks that the game calls.
import {rnd,pick} from './util.js';
// Tell the player what to do next with G.orders.give({...}) or G.orders.run([...]); every option is listed at the top of orders.js.

const live=G=>G.enemies.filter(e=>!e.gone).length;
const mix=(o,m=1)=>{const L=[];for(const k in o)for(let i=0;i<Math.round(o[k]*m);i++)L.push(k);return L.sort(()=>Math.random()-.5);};
export const PERKS=[
  ['Hot barrels','All guns fire 25% faster',m=>m.rate*=1.25],['Tungsten rounds','Bullets hit 30% harder',m=>m.dmg*=1.3],['Deep magazines','Magazines hold 50% more',m=>m.mag*=1.5],
  ['Bigger bangs','Your explosions grow 35%',m=>m.boom*=1.35],['Scrap eater','Every kill repairs 4 health',m=>m.leech+=4],['Overclock','Slow motion lasts 45% longer',m=>m.focus*=1.45],
  ['Ablative plating','Take 22% less damage',m=>m.armor*=.78],['Servo boost','Move and dive 15% faster',m=>m.speed*=1.15],['Ricochet','Bullets bounce once more off walls',m=>m.bounce+=1],['Wide bore','The Breaker fires 3 more pellets',m=>m.pel+=1],['Ammo printer','Every kill makes a few rounds for each gun',m=>m.print+=.03]];

// the waves are in js/waves.js

// Every weapon, endless ammo and a steady supply of volunteers
export function range(G){const W=G.world,S={q:[],k:0,sp:0},KINDS=['trooper','trooper','hunter','reaper','trooper','crusher','grinder','hunter','heavy','wasp','reaper'];
  return{S,start(){W.stock();const p=G.player;p.own.fill(true);p.mod.inf=p.mod.god=true;p.mod.armor=.3;p.ammo.forEach((a,i)=>a.m=p.magOf(i));G.calm=false;G.goal('Weapons playground',null,'Keys 1 to 0, or the mouse wheel');},
    update(dt){S.sp-=dt;S.r=(S.r||0)+dt;if(S.r>22){S.r=0;W.stock();}const n=live(G),p=G.player;if(p.hp<p.max)p.hp=Math.min(p.max,p.hp+dt*12);if(p.nades<3)p.nades=3;
      if(n<13&&S.sp<0){S.sp=n<6?.25:.7;S.k++;const a=rnd(6.28),r=rnd(6,15),big=S.k%70===0&&!G.boss?.alive;const e=G.spawn(big?pick(['marauder','foreman','dread']):pick(KINDS),Math.cos(a)*r,Math.sin(a)*r,{drop:10});e.alert?.();if(big){G.boss=e;G.intro(e);}}
      if(G.boss&&!G.boss.alive&&G.boss.gone)G.boss=null;}};}
