// The robot's permanent progress: experience, ranks, upgrade points and what each upgrade does in play.
// Missions call Progress.award(); the repair yard (garage.js) spends the points; gear.js draws the parts.
import {clamp,rnd} from './util.js';
import {P} from './fx.js';

// Each system has three upgrades, bought in order, costing 1, 2 and 3 points. `at` is the joint the camera looks at.
export const SYSTEMS=[
  {id:'head',n:'Head',at:['head',0,.1,0],ups:[
    {n:'Overclocked optics',d:'Slow motion lasts 35% longer.',mod:m=>m.focus*=1.35},
    {n:'Salvage radar',d:'Ammo and repair kits fly to you from 9 metres away.'},
    {n:'Predator sight',d:'Your shots hit 15% harder, and every kill refills more slow motion.',mod:m=>m.dmg*=1.15}]},
  {id:'core',n:'Reactor',at:['torso',0,.3,0],ups:[
    {n:'Nanite tanks',d:'Your hull repairs itself when you go 3 seconds without a hit.'},
    {n:'Scrap furnace',d:'Every robot you wreck repairs 4 hull and prints a little ammo.',mod:m=>{m.leech+=4;m.print+=.02;}},
    {n:'Second life',d:'Once per mission, a killing blow sets off a huge blast and restarts you with half your hull.'}]},
  {id:'armour',n:'Armour',at:['uaR',0,.05,0],ups:[
    {n:'Chest plates',d:'30 more hull.',hull:30},
    {n:'Siege shoulders',d:'You take 20% less damage.',mod:m=>m.armor*=.8},
    {n:'Reactive armour',d:'When you are hit, your armour blasts back at whoever is close.'}]},
  {id:'arms',n:'Arms',at:['faL',0,-.25,0],ups:[
    {n:'Tungsten loaders',d:'All guns hit 15% harder.',mod:m=>m.dmg*=1.15},
    {n:'Twin feeds',d:'You fire 20% faster and magazines hold 30% more.',mod:m=>{m.rate*=1.2;m.mag*=1.3;}},
    {n:'Ricochet coils',d:'Bullets bounce off walls and turn towards the nearest robot.',mod:m=>m.bounce+=1}]},
  {id:'pods',n:'Launchers',at:['torso',0,.62,-.1],ups:[
    {n:'Missile pod',d:'A shoulder pod fires a homing missile every 5 seconds.'},
    {n:'Second pod',d:'Both shoulders fire, and your explosions grow 20%.',mod:m=>m.boom*=1.2},
    {n:'Swarm racks',d:'Every launch becomes a swarm of three missiles per pod.'}]},
  {id:'legs',n:'Legs',at:['shL',0,-.2,0],ups:[
    {n:'Servo thrusters',d:'You move and dive 12% faster.',mod:m=>m.speed*=1.12},
    {n:'Meteor dive',d:'Landing from a dive sends out a shockwave.'},
    {n:'Deflector jets',d:'Shots bounce back at the enemy while you dive.'}]}];

const KEY='sb5_bot',BY=Object.fromEntries(SYSTEMS.map(s=>[s.id,s]));
// Total experience for the nth point. A first bridge capture earns two or three; from the ninth on points cost more,
// so one run through the 30-mission campaign (about 56,000) ends near 24 of the 36.
const need=n=>{const m=Math.max(0,n-8);return 400*n+37*n*(n-1)+125*m*(m-1);};
export const Progress={
  xp:0,up:{},start:1,listeners:new Set(),
  load(){let d;try{d=JSON.parse(localStorage.getItem(KEY));}catch{}this.xp=Math.max(0,+d?.xp||0);this.up={};for(const s of SYSTEMS)this.up[s.id]=clamp(Math.floor(+d?.up?.[s.id]||0),0,3);
    if(globalThis.STARBOT_PREVIEW)this.start=globalThis.STARBOT_PREVIEW;if(this.points<0)for(const s of SYSTEMS)this.up[s.id]=0;return this;},
  save(){try{localStorage.setItem(KEY,JSON.stringify({xp:this.xp,up:this.up}));}catch{}for(const f of this.listeners)f();},
  // rank 1 is a fresh robot; every rank after it is worth one point
  get rank(){let n=0;while(n<99&&this.xp>=need(n+1))n++;return n+1;},
  get rankXp(){const r=this.rank;return[this.xp-need(r-1),need(r)-need(r-1)];},
  get spent(){return SYSTEMS.reduce((a,s)=>a+this.up[s.id]*(this.up[s.id]+1)/2,0);},
  get points(){return this.start+this.rank-1-this.spent;},
  has(id,t){return this.up[id]>=t;},
  next(id){const t=this.up[id];return t<3?{...BY[id].ups[t],tier:t+1,cost:t+1}:null;},
  buy(id){const u=this.next(id);if(!u||u.cost>this.points)return false;this.up[id]++;this.save();return true;},
  // give back the newest upgrade of a system
  refund(id){if(!this.up[id])return false;this.up[id]--;this.save();return true;},
  reset(){for(const s of SYSTEMS)this.up[s.id]=0;this.save();},
  award(xp,items=[]){xp=Math.max(0,Math.round(xp));const rankBefore=this.rank;this.xp+=xp;this.save();return{xp,items,rankBefore,rankAfter:this.rank,points:this.points};},
  // for mission types that are still to come
  get perks(){return{thrust:1+.15*this.up.legs,turrets:this.up.pods>1?1:0,cutter:1+.2*this.up.arms};}
}.load();

// Experience for a mission. Retrying from a checkpoint pays only for what is new.
// A mission's `pay` is [label, base] and its `feat` returns [label, 0..1]. On the war map the place sets the base: op.pay.
// Bonuses: 20% of the base for the damage bill, 15% for the best combo, 15% for the feat. Losing pays up to 25%.
export function missionXp(G){const s=G.stats,L=[],D=G.def,op=G.op,base=op.free?D.pay?.[1]:op.pay;if(D.pay===null)return[0,L];
  if(G.mode==='survive'){const w=Math.max(0,G.mission.S.wave-1);if(w)L.push(['Waves held',w*90]);if(s.kills)L.push(['Robots scrapped',s.kills*2]);}
  else if(G.state==='won'||G.won){const f=D.feat?.(G);L.push([D.pay?.[0]||D.won||'Mission complete',base],['Damage bill',Math.round(base*.2*clamp(G.world.damage/12e6,0,1))],['Best combo',Math.round(base*.15*clamp(s.bestCombo/40,0,1))]);if(f)L.push([f[0],Math.round(base*.15*clamp(f[1],0,1))]);}
  else if(s.kills)L.push(['Robots scrapped',Math.round(Math.min(base*.25,s.kills*3))]);
  if(s.daily)L.push(["Today's job",s.daily]);if(s.bounty)L.push(['Bounty',s.bounty]);
  const t=L.reduce((a,x)=>a+x[1],0),paid=s.xpPaid||0;s.xpPaid=Math.max(t,paid);return[Math.max(0,t-paid),L.filter(x=>x[1]>0)];}

// ---- in play ----
export function fit(p){const m=p.mod;for(const s of SYSTEMS)for(let t=0;t<Progress.up[s.id];t++){const u=s.ups[t];u.mod?.(m);if(u.hull)p.max=p.hp=p.max+u.hull;}
  p.ammo.forEach((a,i)=>{a.m=Math.max(a.m,p.magOf(i));});p.upg={pod:2.5,side:0,react:0,life:Progress.has('core',3),kills:0,landed:true};}

const near=(G,x,z,r)=>G.enemies.filter(e=>e.alive&&!e.out&&!(e.hack>0)&&Math.hypot(e.x-x,e.z-z)<r);
export function power(G,dt,rdt){const p=G.player,u=p.upg,H=(a,b)=>Progress.has(a,b);if(!u||!p.alive||G.state!=='play')return;const fx=G.fx;
  if(H('core',1)&&p.hurtT>3&&p.hp<p.max){p.hp=Math.min(p.max,p.hp+dt*5);if(Math.random()<dt*9)fx.add(P.GLOW,p.x+rnd(-.4,.4),p.y+rnd(.4,1.8),p.z+rnd(-.4,.4),0,.9,0,.6,.06,.01,.6,6,2.4);}
  if(u.life&&!p.mod.inf){p.mod.god=true;if(p.hp<=1){u.life=false;p.mod.god=false;p.hp=p.max/2;p.inv=2.5;G.say('Second life');G.explode(p.x,p.y+1,p.z,8,320,[.3,.85,1],null,1);G.shockwave(p.x,p.y,p.z);G.sound('secondLife');}}
  const k=G.stats.kills-u.kills;if(k>0){u.kills=G.stats.kills;if(H('head',3))p.focus=Math.min(1,p.focus+.07*k);}else if(k<0)u.kills=G.stats.kills;
  if(H('head',2))for(const q of G.pick){if(q.t==='gun'||q.t==='hp'&&p.hp>=p.max||q.t==='nade'&&p.nades>=6)continue;const dx=p.x-q.x,dz=p.z-q.z,d=Math.hypot(dx,dz);if(d<9&&d>.5){q.x+=dx/d*dt*7;q.z+=dz/d*dt*7;}}
  u.react-=dt;if(H('armour',3)&&p.hurtT<dt&&u.react<=0&&p.hurtT<.05){const L=near(G,p.x,p.z,4.2);if(L.length){u.react=1.6;fx.add(P.RING,p.x,p.y+1,p.z,0,0,0,.3,.5,5,6,2.4,.5,1);fx.light(p.x,p.y+1,p.z,0xff9a40,60,.25,9);G.sound('boom',null,.45);G.shake(.3);for(const e of L){const dx=e.x-p.x,dz=e.z-p.z,d=Math.hypot(dx,dz)||1;e.hurt(110,dx/d*50,9,dz/d*50);}}}
  const air=p.dive&&!p.dive.land;if(air){u.landed=false;
    if(H('legs',3))for(const s of G.shots)if(!s.mine&&Math.hypot(s.x-p.x,s.y-p.y-.7,s.z-p.z)<2.3){s.mine=true;s.dx*=-1;s.dy=Math.abs(s.dy)*.2;s.dz*=-1;const l=Math.hypot(s.dx,s.dy,s.dz)||1;s.dx/=l;s.dy/=l;s.dz/=l;s.dmg*=3;s.col=[.4,.9,1];s.own=null;s.home=near(G,p.x,p.z,26)[0]||null;s.turn=3;fx.add(P.GLOW,s.x,s.y,s.z,0,0,0,.14,.5,.1,2,7,9);G.sound('deflect',s);}
    if(H('legs',1))for(let i=0;i<2;i++)fx.add(P.GLOW,p.x-p.tx*.9+rnd(-.1,.1),p.y+.7,p.z-p.tz*.9+rnd(-.1,.1),-p.tx*4,rnd(-.5,.5),-p.tz*4,.22,.2,.04,1,4,8);}
  else if(!u.landed){u.landed=true;if(H('legs',2)){fx.add(P.RING,p.x,p.y+.25,p.z,0,0,0,.4,.4,8,5,2.6,.8,1);fx.smoke(p.x,p.y+.2,p.z,9,1.4,.2);fx.light(p.x,p.y+.8,p.z,0xffa050,80,.3,11);G.sound('shock',null,.5);G.shake(.5);
      for(const e of near(G,p.x,p.z,5)){const dx=e.x-p.x,dz=e.z-p.z,d=Math.hypot(dx,dz)||1;e.hurt(95,dx/d*44,14,dz/d*44);if(!e.boss)e.stun=.8;}for(const q of[...G.world.props])if(!q.fixed&&q.t!=='container'){const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz)||1;if(d<4)G.world.hurt(q,55,dx/d*7,4,dz/d*7);}}}
  if(H('pods',1)){u.pod-=dt;if(u.pod<=0){const L=near(G,p.x,p.z,26).filter(e=>e.state!=='idle');if(!L.length){u.pod=.4;return;}u.pod=5;L.sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z));
      const s=Math.sin(p.yaw),c=Math.cos(p.yaw),pods=H('pods',2)?[1,-1]:[1],n=H('pods',3)?3:1;let j=0;
      for(const sd of pods)for(let i=0;i<n;i++){const e=L[j%L.length];G.dly.push({t:.02+j++*.09,f:()=>{if(!p.alive||G.state!=='play')return;const ly=Math.hypot(1,.9);const x=p.x+c*sd*.4,y=p.y+1.9,z=p.z-s*sd*.4;G.shot({x,y,z,dx:(s+rnd(-.2,.2))/ly,dy:.9/ly,dz:(c+rnd(-.2,.2))/ly,v:17,dmg:95*p.mod.dmg,mine:true,free:true,col:[1,.5,.2],len:.8,rocket:2.4*Math.sqrt(p.mod.boom),push:4,home:e,turn:6,wob:0});fx.smoke(x,y,z,2,.5,.3);G.sound('podFire',null,.65);}});}}}}
