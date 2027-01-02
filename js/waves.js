// Waves of attackers, each with its own twist: lights out, no gravity, a hull breach, fire, raptors, and a boss every fourth.
//   survive(G)   endless, in the survival arena. Every wave you hold gets one more transport away
//   raid(G,op)   a counterattack on a ship you captured: two waves in the first room, then cut them off before the second, three more there
import {rnd,pick,damp,seeded} from './util.js';
import {P} from './fx.js';
import {U} from './gfx.js';
import {ROOMS} from './places/rooms.js';
import {join} from './places/join.js';
import {Prize} from './prize.js';
import {Boarding} from './boarding.js';
const live=G=>G.enemies.filter(e=>!e.gone).length,mix=o=>{const L=[];for(const k in o)for(let i=0;i<Math.round(o[k]);i++)L.push(k);return L.sort(()=>Math.random()-.5);};
// name and text go on the orders panel, next is the warning while you wait, tint and amb are the light, who(n) the robots for wave n
const PLAIN=n=>({trooper:5+n*1.3,hunter:n>1?1+n*.6:0,reaper:n>1?1+n*.5:1,crusher:n>2?n*.3:0,grinder:n>3?n*.25:0,heavy:n>4?n*.2:0,wasp:n>5?1:0});
const KIND={
  board:{name:'Boarders',text:'Hold the room',sub:'They come through every door',next:'Boarders at the doors',tint:[1,1,1],who:PLAIN},
  rush:{name:'Reaper rush',text:'Do not let them reach you',sub:'They only have blades. Keep moving',next:'Reapers, and a lot of them',tint:[1.15,.72,.6],who:n=>({reaper:6+n*1.3,crusher:n*.3,grinder:1+n*.25}),cap:4},
  dark:{name:'Lights out',text:'Fight them in the dark',sub:'They glow. So do you',next:'They are cutting the power',tint:[.17,.2,.3],amb:.45,who:n=>({hunter:3+n*.9,trooper:4+n*.7,reaper:2+n*.5}),torch:1},
  grav:{name:'No gravity',text:'Shoot them while they float',sub:'It comes back every few seconds',next:'They are shooting at the gravity plant',tint:[.72,.86,1.25],who:n=>({trooper:6+n,hunter:3+n*.5,wasp:1+n*.2,reaper:n*.4}),every:[13,G=>G.hz.add('grav',{x:G.player.x,y:1,z:G.player.z})],first:2},
  breach:{name:'Hull breach',text:'Stay away from the windows',sub:'Let the vacuum do your work',next:'Something is firing at the hull',tint:[.85,.95,1.1],who:n=>({trooper:7+n*1.3,hunter:2+n*.6,reaper:2+n*.4}),every:[9,(G,S)=>{const L=G.world.props.filter(q=>q.win&&q.alive&&S.here(q)&&Math.hypot(q.x-G.player.x,q.z-G.player.z)>6);if(L.length)G.world.kill(pick(L),0,0,0);}],first:4},
  fire:{name:'Fire',text:'Keep off the burning floor',sub:'Push them into it',next:'The fuel line is going',tint:[1.3,.72,.42],who:n=>({trooper:6+n,crusher:1+n*.3,heavy:1+n*.15,hunter:2+n*.4}),every:[5,(G,S)=>{for(let i=0,n=0;i<30&&n<3;i++){const[x,z]=S.spot(),p=G.player;if(Math.hypot(x-p.x,z-p.z)<4.5)continue;n++;G.fx.blast(x,.4,z,1.6);G.hz.add('fire',{x,y:.3,z,def:{big:1}});}G.sound('boom',null,.6);}],first:2},
  armour:{name:'Heavy armour',text:'Break the heavies',sub:'Slow, but one hit from them hurts',next:'Heavy footsteps',tint:[1,.92,.78],who:n=>({heavy:2+n*.3,crusher:2+n*.3,grinder:1+n*.2,trooper:3+n*.4})},
  air:{name:'Wasps',text:'Clear the air',sub:'They circle above you',next:'Engines outside',tint:[.9,1.05,.95],who:n=>({wasp:3+n*.4,hunter:3+n*.4,trooper:3+n*.6})},
  pack:{name:'Raptors',text:'Survive the pack',sub:'They circle behind you, shriek, then leap',next:'Those are not boots',tint:[.78,1.05,.68],who:n=>({raptor:3+n*.25,trooper:3+n*.4,reaper:n*.3})},
  wall:{name:'Shield wall',text:'Get behind the shields',sub:'A kick opens their guard',next:'They have brought shields',tint:[1.12,.98,.7],who:n=>({bulwark:2+n*.2,warden:1,trooper:4+n*.6,hunter:1+n*.3})},
  snipe:{name:'Marksmen',text:'Stay out of the red lines',sub:'Break their line of sight',next:'Somebody is taking aim',tint:[1.15,.8,.78],who:n=>({marksman:2+n*.15,bombard:1+n*.08,trooper:4+n*.6,reaper:1+n*.2})},
  hooks:{name:'Harpooners',text:'Dive as they fire',sub:'Shoot a harpooner to snap its cable',next:'You can hear chains',tint:[.8,1.08,.8],who:n=>({harpooner:2+n*.2,bulwark:n*.08,trooper:4+n*.6,crusher:n*.15})},
  boss:{name:'',text:'',next:'Something big is coming',tint:[1,.8,.7],who:n=>({trooper:3+n*.8,hunter:1+n*.4,reaper:1+n*.3})}};
const LINE=['board','rush','dark','boss','wall','grav','fire','boss','snipe','pack','breach','boss','hooks','armour','air','boss'],BIG=['marauder','foreman','dread'],HINT={marauder:'Shoot off its cannons',foreman:'Hit the fuel tank on its back',dread:'Break both chest plates to reach the core'};

// what both missions share. o: kind(n), boss(n), who(n,kind), spawn(k), here(q), spot(), order(n,K), done(n)
function waves(G,o){const W=G.world,T=[1,1,1],amb=U.uAmb.value.clone(),S={wave:0,t:3,q:[],rest:true,here:o.here,spot:o.spot,K:KIND.board};let am=1,tt=0;
  const announce=()=>{S.kind=o.kind(S.wave+1);S.K=KIND[S.kind];};
  const begin=()=>{S.wave++;S.rest=false;S.wt=0;const n=S.wave,K=S.K;S.q=mix(K.who(o.level?.(n)??n));S.every=K.first||0;S.big=null;
    if(S.kind==='boss'){S.big=o.boss(n);S.q.splice(S.q.length>>1,0,S.big);}S.total=S.q.length;S.sp=0;G.calm=false;G.say(K.name||'Something big');G.sound('waveStart');G.alarm=S.kind==='boss';
    if(S.kind==='dark'){G.sound('shutdown');G.shake(.3);}
    G.orders.give({icon:'kill',urgent:S.kind==='boss',head:o.head(n),text:K.text||'Destroy the '+({marauder:'Marauder',foreman:'Foreman',dread:'Dreadnought'})[S.big],sub:K.sub||HINT[S.big]});};
  S.wait=(t,head)=>{announce();S.rest=true;S.t=t;G.orders.give({icon:'warn',head,text:'Get ready',sub:S.K.next});};
  S.step=dt=>{const n=live(G);if(S.rest){S.t-=dt;G.orders.cur?.set({count:Math.max(0,Math.ceil(S.t))+' s'});if(S.t<=0)begin();return;}
    S.wt+=dt;S.sp-=dt;const cap=9+Math.min(9,S.wave)+(S.K.cap||0);
    if(S.q.length&&S.sp<0&&n<cap){S.sp=n<6?.15:Math.max(.2,.8-S.wave*.07);const k=S.q.pop(),e=o.spawn(k,BIG.includes(k)||/raptor|wasp/.test(k));if(BIG.includes(k)){G.boss=e;G.intro(e);}else if(k==='raptor')e.alert();}
    if(S.K.every&&(S.every-=dt)<0&&n){S.every=S.K.every[0];S.K.every[1](G,S);}
    if(G.orders.cur?.on)G.orders.cur.set({count:`${S.q.length+n} left`,progress:1-(S.q.length+n)/S.total});
    if(!S.q.length&&!n){S.rest=true;S.t=99;G.alarm=false;G.boss=null;G.calm=true;G.stats.wave=S.wave;G.sound('waveDone');S.K=KIND.board;o.done(S.wave);}};
  // the light follows the wave, and already starts to change while you wait for it
  S.light=dt=>{const K=S.K,k=S.rest?(S.t<2.5&&S.t>0?.45:0):1,f=K.torch&&!S.rest&&S.wt<1.3&&Math.random()<.5?2.6:1;for(let i=0;i<3;i++)T[i]=damp(T[i],(1+(K.tint[i]-1)*k),K.torch?5:2,dt);am=damp(am,1+((K.amb||1)-1)*k,3,dt);const A=G.alarm?.5+.5*Math.sin(performance.now()*.005):0;U.uTint.value.set(T[0]*f*(1+A*.3),T[1]*f*(1-A*.25),T[2]*f*(1-A*.25));U.uAmb.value.copy(amb).multiplyScalar(am);
    // a lamp on your own shoulder when it is dark
    if(dt&&K.torch&&!S.rest&&(tt-=dt)<0){tt=.07;const p=G.player;G.fx.light(p.x+Math.sin(p.yaw)*4.5,1.9,p.z+Math.cos(p.yaw)*4.5,0xdfeaff,15,.14,9);}};
  S.off=()=>{U.uAmb.value.copy(amb);};
  return S;}
const gift=(G,w,x,z)=>{G.pickup('hp',x+1,z);G.pickup('ammo',x-1,z);G.pickup('ammo',x,z+.9);if(w%2===0)G.pickup('nade',x,z-1);};

export function survive(G){const W=G.world,doors=[[0,-20],[0,20],[20,0],[-20,0]],R=[];
  // the first sixteen waves are set. After that the same twists come back in any order
  const kind=n=>n<=LINE.length?LINE[n-1]:n%4===0?'boss':R[n]??=pick(['board','rush','dark','grav','fire','pack','breach','armour','air','wall','snipe','hooks'].filter(k=>k!==R[n-1]));
  const S=waves(G,{kind,boss:n=>BIG[(n/4-1)%3],head:n=>'Wave '+n,here:()=>true,spot:()=>[rnd(-15,15),rnd(-15,15)],
    spawn(k,high){const side=pick(doors),air=high||Math.random()<.4,a=rnd(6.28),r=rnd(7,13);return G.spawn(k,air?Math.cos(a)*r:side[0]+rnd(-.8,.8),air?Math.sin(a)*r:side[1]+rnd(-.8,.8),{drop:air?10:undefined,hp:1+S.wave*.04});},
    done(w){W.stock();gift(G,w,0,2.2);const g=[2,5,4,6,3,7,9,8][w-1];if(g&&!G.player.own[g])G.pickup('gun',0,1,g);
      // another transport leaves: you hear it and feel it, and the light of its engines comes in through the windows
      G.dly.push({t:.5,f:()=>{G.sound('torpFire',null,.8);G.shake(.5);for(let i=0;i<9;i++)G.dly.push({t:i*.09,f:()=>G.fx.light(-16+i*4,7,-15,0x9fd0ff,90-i*6,.3,26)});G.say(w===1?'The first transport is away':`${w} transports away`);}});
      S.wait(6,`${w} transport${w>1?'s':''} away`);G.offerPerk();}});
  return{S,start(){W.stock();S.wait(4.5,'Hold the hangar while the transports leave');},update:dt=>S.step(dt),present:dt=>S.light(dt),dispose:()=>S.off()};}

// ---- the counterattack ----
const PAIR=[['cargo','server'],['cantina','turbine'],['garden','cargo'],['ward','turbine'],['server','garden'],['cantina','pit'],['ward','cargo'],['turbine','garden']];
let seed=1,kept=null;
export const raidMap=w=>{const G=w.game;if(!G.cp)seed=G.op.seed||1+Math.floor(Math.random()*1e6);const R=seeded(seed+11);join(w,PAIR[seed%PAIR.length],R);};
export function raid(G,op={}){const W=G.world,p=()=>G.player,R=seeded(seed+5),name=i=>ROOMS[W.stops[i].key].name.toLowerCase(),L=['rush','dark','grav','fire','armour','air'].sort(()=>R()-.5),plan=['board',L[0],L[1],L[2],'boss'];let at=0,go=false,won=false;
  const spots=()=>W.dropsBy[W.stops[at].room.id],far=(m=7)=>{const a=spots(),b=a.filter(([x,z])=>Math.hypot(x-p().x,z-p().z)>m);return pick(b.length?b:a);};
  // what else they bring: crates of robots through the roof, and charges that damage the ship
  const EXTRA=[{},{charges:2},{pods:2},{charges:3},{pods:3}];
  const S=waves(G,{kind:n=>plan[n-1],boss:()=>BIG[Math.min(2,(op.sector||0)+(op.threat>3?1:0))],level:n=>n+2+(op.sector||0),head:n=>`Wave ${n} of 5. ${ROOMS[W.stops[at].key].name}`,here:q=>{const r=W.stops[at].room;return q.x>r.x-1&&q.x<r.x+r.w+1&&q.z>r.z-1&&q.z<r.z+r.d+1;},spot:()=>{const[x,z]=pick(spots());return[x+rnd(-3,3),z+rnd(-3,3)];},
    spawn(k){const[x,z]=far();return G.spawn(k,x+rnd(-1.2,1.2),z+rnd(-1.2,1.2),{drop:Math.min(10,W.stops[at].room.h-1),hp:BIG.includes(k)?op.bossHp:1});},
    done(w){const q=p();gift(G,w,q.x,q.z+1.4);const g=[2,5,4,3][w-1];if(g&&!q.own[g])G.pickup('gun',q.x,q.z-1.4,g);
      if(w===5){won=true;G.sound('goal');G.orders.give({icon:'done',text:'They are pulling back',sub:'The ship is yours for good'});G.say('The last of them');G.slowT=1;for(let i=0;i<5;i++)G.dly.push({t:.4+i*.35,f:()=>{G.shake(.25);G.sound('boom',null,.5);}});B.clear();G.stats.hull=B.hull;G.dly.push({t:2.2,f:()=>{/* your ship answers */G.orders.clear();G.orders.gauge();G.prize=prize=new Prize(G,{end:'broadside',done:()=>G.win()});if(!prize.ok)G.win();else G.dly.push({t:.5,f:()=>G.say('Send them home in pieces')});}});return;}
      if(w===2){move();G.offerPerk();return;}S.wait(5.5,`Wave ${w} beaten`);G.offerPerk();}});
  let prize=null,seen=0;const B=new Boarding(G,{name:op.name,spots,high:()=>W.stops[at].room.h,take:n=>S.q.splice(-n,n)});
  // the rest of them land further in: run there before they get to work
  const move=()=>{const d=W.stops[0].out,n=W.stops[1];go=true;d.locked=false;d.hold=true;G.sound('gateOpen');G.orders.give({icon:'go',urgent:true,head:'They have cut through further in',text:'Get to the '+name(1),sub:'Be there before they are',at:[n.entry.x,1,n.entry.z],label:ROOMS[n.key].name,trail:true});};
  const inside=i=>{const r=W.stops[i].room,q=p();return q.x>r.x+1&&q.x<r.x+r.w-1&&q.z>r.z+1&&q.z<r.z+r.d-1;};
  return{S,B,start(n=0){const q=p();B.gauge();if(n){S.wave=seen=2;at=1;S.wave=2;W.stops[0].out.locked=false;W.stops[0].out.hold=true;Object.assign(q,W.stops[1].entry);q.give(2);q.give(5);if(kept)Object.assign(q.mod,kept);G.calm=true;S.wait(4,'Counterattack');return;}
      kept=null;Object.assign(q,W.stops[0].entry);S.wait(7,op.order||'They want the ship back');},
    update(dt){if(won){prize?.update(dt,dt);return;}B.update(dt);if(seen!==S.wave){seen=S.wave;B.bring(EXTRA[seen-1]);}if(go){if(inside(1)){go=false;at=1;kept={...p().mod};G.checkpoint(1);G.sound('alarm');G.shake(.5);const r=W.stops[1].room;for(let i=0;i<3;i++){const[x,z]=pick(spots());G.dly.push({t:.5+i*.5,f:()=>{G.fx.blast(x,r.h-1.5,z,2.2);G.sound('boom',{x,z},1);G.shake(.3);}});}S.wait(4,'You got here first');}return;}S.step(dt);},
    present:dt=>S.light(dt),dispose:()=>{S.off();prize?.dispose();G.prize=null;}};}
