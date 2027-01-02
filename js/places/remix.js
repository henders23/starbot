// A remixed mission: three handmade rooms joined in a new order and layout, each with its own job, and a boss at the end.
// Everything comes from one seed, so a retry from a checkpoint gives back the same ship.
import {rnd,pick,seeded} from '../util.js';
import {ROOMS} from './rooms.js';
import {join} from './join.js';
import {Prize} from '../prize.js';
// what to break in each room when the job is to wreck it: prop types, and what the order calls them
const KEY={ward:[['chiller','breaker','cryo'],'Break the ward power'],server:[['breaker'],'Cut the server power'],garden:[['tankw'],'Burst the water tanks',4],turbine:[['turbine'],'Tear out the turbines',3],cargo:[['loader','tank','reel'],'Wreck the loading gear',4],cantina:[['jukebox','vend'],'Close the cantina for good',4],pit:[['coil','cryo'],'Break the arena machinery']};
const FOES=[{trooper:10,hunter:3,reaper:3,crusher:2},{trooper:11,hunter:5,reaper:5,crusher:3,grinder:2},{trooper:9,hunter:5,reaper:5,crusher:3,grinder:2,heavy:1,wasp:2}],BOSS=['marauder','foreman','dread'],GUN=[[2,5],[3,6,4],[7,8,9]];
const deck=(o,R)=>{const L=[];for(const k in o)for(let i=0;i<o[k];i++)L.push(k);return L.sort(()=>R()-.5);};
let seed=1;
// what a seed gives: the three rooms, and the job in each
const draw=(s,o={})=>{const R=seeded(s),keys=o.rooms||Object.keys(ROOMS).sort(()=>R()-.5).slice(0,3),J=seeded(s+3);let jobs=o.jobs||['clear','wreck','hold'].sort(()=>J()-.5);if(!o.jobs&&jobs[0]==='hold')jobs=[jobs[1],jobs[0],jobs[2]];return{R,keys,jobs};};
// the same in words, for the war map
export const preview=s=>{const{keys,jobs}=draw(s);return keys.map((k,i)=>[ROOMS[k].name,{wreck:KEY[k][1],hold:'Hold it for a minute',clear:'Clear it out'}[jobs[i]]+(i===2?', then beat the boss':'')]);};
// o.rooms: three room names, o.jobs: 'clear' 'wreck' 'hold' for each, o.boss, o.seed. Anything left out is drawn from the seed.
export const remix=(o={})=>({
  level(w){if(!w.game.cp)seed=o.seed||w.game.op.seed||1+Math.floor(Math.random()*1e6);const{R,keys,jobs}=draw(seed,o);join(w,keys,R);w.seed=seed;w.jobs=jobs;},
  script(G){const W=G.world,N=W.stops.length,R=seeded(seed+7),S={stage:0,ph:'enter',q:[],sp:0},Q=[],later=(t,f)=>Q.push({t,f}),live=()=>G.enemies.filter(e=>!e.gone).length,boss=o.boss||BOSS[seed%3];
    const spots=i=>W.dropsBy[W.stops[i].room.id],far=i=>{const p=G.player,L=spots(i).filter(([x,z])=>Math.hypot(x-p.x,z-p.z)>7);return pick(L.length?L:spots(i));},send=(k,i,a={})=>{const[x,z]=far(i);return G.spawn(k,x+rnd(-1,1),z+rnd(-1,1),{drop:10,...a});};
    const nameOf=i=>ROOMS[W.stops[i].key].name.toLowerCase();
    const setup=i=>{S.stage=i;S.ph='enter';S.q=deck(FOES[Math.min(2,i)],R);S.q.push(...S.q.slice(0,Math.round(S.q.length*((G.op.foes||1)-1))));S.tot=S.q.length+6;for(let n=0;n<6;n++){const[x,z]=spots(i)[n%spots(i).length];G.spawn(n<5?'trooper':'hunter',x+rnd(-1,1),z+rnd(-1,1),{idle:true,yaw:rnd(6.28)});}for(const g of GUN[Math.min(2,i)].slice(0,2)){const[x,z]=pick(spots(i));if(!G.player.own[g])G.pickup('gun',x,z,g);}};
    const order=i=>{const k=W.jobs[i],head=`${ROOMS[W.stops[i].key].name}: room ${i+1} of ${N}`;
      if(k==='wreck'){const[T,text,n=3]=KEY[W.stops[i].key],L=W.props.filter(p=>T.includes(p.t)&&W.roomAt(p.x,p.z)===W.stops[i].room).sort(()=>R()-.5).slice(0,n);S.goal=L;G.orders.give({icon:'break',head,text,kill:L});}
      else if(k==='hold'){S.left=60;G.orders.give({icon:'hold',head,text:'Hold the '+nameOf(i),time:60,survive:true});}
      else G.orders.give({icon:'kill',head,text:'Clear the '+nameOf(i)});};
    const cleared=()=>{const i=S.stage;if(i===N-1){S.ph='wait';later(1.5,()=>{S.ph='boss';G.alarm=true;G.sound('alarm');const e=G.boss=send(boss,i,{hp:G.op.bossHp});G.intro(e);later(2.2,()=>e.alive&&G.orders.give({icon:'kill',urgent:true,text:'Destroy the '+e.t.boss.replace('The ','')}));});return;}
      const d=W.stops[i].out,n=W.stops[i+1],p=G.player;d.locked=false;d.hold=true;G.sound('goal');G.pickup('hp',p.x+1.5,p.z);G.pickup('ammo',p.x-1.5,p.z);G.pickup('nade',p.x,p.z+1.5);setup(i+1);G.checkpoint(i+1);G.calm=true;G.orders.give({icon:'go',text:'Get to the '+nameOf(i+1),at:[n.entry.x,1,n.entry.z],label:ROOMS[n.key].name});};
    return{S,dispose(){S.prize?.dispose();G.prize=null;},start(n=0){const p=G.player;for(let i=0;i<n;i++){const d=W.stops[i].out;d.locked=false;d.hold=true;for(const g of GUN[Math.min(2,i)])p.give(g);}Object.assign(p,W.stops[n].entry);setup(n);},
      update(dt){S.prize?.update(dt,dt);S.sp-=dt;for(let i=Q.length-1;i>=0;i--)if((Q[i].t-=dt)<=0)Q.splice(i,1)[0].f();const i=S.stage,r=W.stops[i].room,p=G.player,n=live();
        if(S.ph==='enter'){if(p.x>r.x&&p.x<r.x+r.w&&p.z>r.z&&p.z<r.z+r.d){S.ph='fight';order(i);}return;}
        if(S.ph==='fight'){const k=W.jobs[i];if(!G.calm&&S.sp<0&&n<16){S.sp=n<7?rnd(.5,1):rnd(1.4,2.4);if(!S.q.length&&k!=='clear')S.q=deck({trooper:3,hunter:2,reaper:1},Math.random);for(let j=0;j<2&&S.q.length;j++)send(S.q.pop(),i);}
          if(k==='clear')G.orders.cur?.set({count:`${S.q.length+n} left`,progress:1-(S.q.length+n)/S.tot});if(k==='hold'&&G.calm&&(S.left-=dt)<57)G.alertAll();
          if(k==='clear'?!S.q.length&&!n:k==='wreck'?S.goal.every(q=>!q.alive):!G.orders.cur?.on||G.orders.cur.icon!=='hold')cleared();}
        else if(S.ph==='boss'){const b=G.boss;if(b.alive&&S.sp<0){S.sp=rnd(3,5);if(n<8)send(pick(['trooper','trooper','hunter','reaper']),i);}if(!b.alive&&!S.fell){S.fell=true;G.enemies.forEach((e,j)=>e.alive&&later(.5+j*.16,()=>e.alive&&G.kill(e,rnd(-4,4),5,rnd(-4,4),'hack')));}
          if(b.gone&&!G.enemies.some(e=>e.alive)){S.ph='won';G.boss=null;G.alarm=false;G.orders.give({icon:'done',text:'The ship is yours'});later(1.8,()=>{/* seen from outside, it turns on its old escort */G.orders.clear();G.prize=S.prize=new Prize(G,{end:'broadside',done:()=>G.win()});if(!S.prize.ok){G.win();return;}later(.5,()=>G.say(G.op.name?G.op.name+' is yours':'The ship is yours'));});}}}};}});
