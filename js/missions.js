// Mission scripts. Each returns an object with update(dt) and hooks that the game calls.
import {rnd,pick} from './util.js';

export function capture(G){const W=G.world,S={stage:0,t:0,wave:0};
  const many=(n,pts,o)=>pts.forEach(([x,z,yaw],i)=>setTimeoutG(i*(o?.gap||0),()=>G.spawn(n,x,z,{yaw,...o})));
  const Q=[];const setTimeoutG=(t,f)=>t?Q.push({t,f}):f();
  const clear=()=>!G.enemies.some(e=>e.alive)&&!Q.length;
  const save=()=>G.checkpoint(S.stage);
  // patrols placed ahead of time
  const setup={
    0(){many('trooper',[[17,-4.6,1.6],[18.2,-5,-1.2],[22.5,1.4,1.2],[20.6,7.2,2.6]],{idle:true});G.goal('Clear the hangar');},
    1(){many('trooper',[[37.2,-1,-1.57],[38.6,.9,-1.57],[35.6,.2,-1.57]],{idle:true});W.dA.locked=false;G.goal('Push down the spine corridor',[33,1.5,0]);},
    2(){W.dA.locked=false;many('trooper',[[47,1,-1.57],[52.5,-2,0],[53.6,1,1.5],[58,5,2]],{idle:true});many('hunter',[[61,-7,-1.5]],{idle:true});G.goal('Take the cargo bay',[46,1.5,0]);},
    3(){W.dA.locked=W.dC.locked=false;G.pickup('gun',70,2.4,3);G.pickup('hp',73,.2);G.pickup('ammo',74,3.4);G.pickup('nade',72,1.4);G.goal('Grab the Sunlance, then enter the reactor',[78,1.5,4]);},
    4(){W.dA.locked=W.dC.locked=false;W.regs.forEach(r=>{if(r)r.armor=false;});G.goal('Destroy the coolant regulators');G.marks=W.regs.filter(r=>r);many('trooper',[[85,8,0],[95,-5,0],[97,7.8,0]],{});many('drone',[[92,5],[92,-6]],{});},
    5(){for(const d of[W.dA,W.dC,W.dE])d.locked=false;W.regs.forEach(r=>r&&r.alive&&(r.armor=false,W.kill(r,0,0,0)));G.marks=[];G.alarm=true;G.sound('alarm');many('trooper',[[110.5,-2.6,-1.57],[112,2.4,-1.57],[114.5,-1,-1.57],[115.5,2,-1.57],[116.6,-.6,-1.57]],{idle:true});many('hunter',[[116,-2.4,-1.57]],{idle:true});G.goal('Cross the gallery. Mind the windows',[111,1.5,0]);},
    6(){for(const d of[W.dA,W.dC,W.dE,W.dF])d.locked=false;G.alarm=false;G.goal('Storm the bridge',[120,1.5,0]);},
    7(){}};
  const P=()=>G.player;
  const go=n=>{S.stage=n;S.t=0;S.wave=0;S.flag=false;setup[n]();save();};
  const ev=[
    ()=>{if(clear()){if(S.wave===0){S.wave=1;G.say('Boarding alarm. Reinforcements dropping in');many('trooper',[[14,5],[19,-8],[23,5.6]],{drop:6.5,gap:.4});many('mite',[[22,0],[23,1]],{drop:6.5,gap:.3});}else{G.finale();G.say('Hangar secure');go(1);}}},
    ()=>{if(clear()&&P().x>30||P().x>39)go(2);},
    ()=>{if(clear()&&(P().x>41||S.wave)){S.wave++;if(S.wave===1){G.say('They are dropping from the gantry');many('trooper',[[46,-2],[50,4],[58,-2],[62,8]],{drop:6.4,gap:.35});many('drone',[[56,6],[50,-8]],{drop:6});G.pickup('gun',60,-9,2);G.goal('Hold the cargo bay. A Thresher is on the platform');}
        else if(S.wave===2){many('heavy',[[62,0]],{drop:6});many('mite',[[44,10],[46,10.5],[48,-10.5],[62,10],[64,-5]],{drop:6,gap:.25});many('hunter',[[57,8.2],[50,-1]],{drop:6.3,gap:.5});G.say('Heavy unit inbound');}
        else{G.finale();G.say('Cargo bay secure');G.pickup('hp',62,0);go(3);}}},
    ()=>{if(P().x>80)go(4);},
    dt=>{S.rt=(S.rt||2)-dt;const left=W.regs.filter(r=>r&&r.alive).length;G.goal('Destroy the coolant regulators',null,`${3-left} of 3`);G.marks=W.regs.filter(r=>r&&r.alive);const n=G.enemies.filter(e=>e.alive).length;
      if(left&&S.rt<0&&n<7){S.rt=rnd(3.2,5);const s=pick([[81,9],[101,0],[92,-10],[94,10],[82,-8]]);G.spawn(pick(['trooper','trooper','hunter','mite','drone']),s[0],s[1],{drop:7.5});if(Math.random()<.4)G.spawn('mite',s[0]+1,s[1],{drop:7.5});}
      if(left<2&&!S.flag){S.flag=true;G.say('Heavy unit inbound');G.spawn('heavy',100,2,{drop:7.5});}
      if(!left){G.marks=[];if(!S.boom){S.boom=true;G.say('Coolant gone. The reactor is running hot');G.shake(1);G.alarm=true;}if(clear()){G.finale();G.pickup('hp',101,1.6);G.pickup('ammo',101,-1.6);go(5);}else G.goal('Finish them off');}},
    ()=>{if(clear()||P().x>117)go(6);},
    ()=>{if(P().x>120.5&&!S.flag){S.flag=true;W.dF.locked=true;const e=G.spawn('warden',131,0,{drop:5.5});G.boss=e;many('trooper',[[126,-9.5],[126,9.5]],{drop:5.5,gap:.5});G.goal('Scrap the Warden');G.say('Warden unit online');}
      if(S.flag){const b=G.boss,n=G.enemies.filter(e=>e.alive&&e!==b).length;S.rt=(S.rt||8)-G.dt;if(b&&b.alive&&S.rt<0&&n<3){S.rt=rnd(7,10);G.spawn(pick(['trooper','hunter','mite']),rnd(122,126),pick([-8,8]),{drop:5.5});}
        if(b&&!b.alive&&clear()){G.finale();G.boss=null;S.stage=7;S.prog=0;S.rt=1;G.say('Bridge is yours. Plug in at the helm');G.pickup('hp',132,4);G.pickup('ammo',132,-4);G.pickup('nade',131,0);}}},
    dt=>{const near=Math.hypot(P().x-135,P().z)<3.6;if(near)S.prog+=dt/32;G.goal(near?'Hold the helm while you take control':'Return to the helm',near?null:[134.6,1.8,0],Math.floor(Math.min(1,S.prog)*100)+'%',S.prog);
      S.rt-=dt;const n=G.enemies.filter(e=>e.alive).length;if(S.rt<0&&n<8&&S.prog<.94){S.rt=rnd(1.6,2.9);G.spawn(pick(['trooper','trooper','hunter','mite','mite','drone']),pick([120.5,123,127,141]),rnd(-9,9),{drop:5.5});if(S.prog>.5&&!S.hv){S.hv=true;G.say('Heavy unit inbound');G.spawn('heavy',121,0,{drop:5.5});}}
      if(S.prog>=1&&!S.done){S.done=true;G.enemies.forEach((e,i)=>e.alive&&setTimeoutG(.1+i*.13,()=>e.alive&&G.kill(e,rnd(-4,4),5,rnd(-4,4),'hack')));setTimeoutG(1.8,()=>G.win());G.goal('Ship captured');G.say('Ship captured');}}];
  return{S,start(n=0){go(Math.min(n,6));const p=[[5,-1],[25,0],[39,0],[67.5,0],[79.5,4],[103,0],[117,0]][Math.min(n,6)];if(n){P().x=p[0];P().z=p[1];}if(n>2)P().give(2);if(n>3)P().give(3);},
    update(dt){S.t+=dt;for(let i=Q.length-1;i>=0;i--)if((Q[i].t-=dt)<=0){const q=Q.splice(i,1)[0];q.f();}ev[S.stage](dt);}};}

export const PERKS=[
  ['Hot barrels','All guns fire 25% faster',m=>m.rate*=1.25],['Tungsten rounds','Bullets hit 30% harder',m=>m.dmg*=1.3],['Deep magazines','Magazines hold 50% more',m=>m.mag*=1.5],
  ['Bigger bangs','Your explosions grow 35%',m=>m.boom*=1.35],['Scrap eater','Every kill repairs 4 health',m=>m.leech+=4],['Overclock','Slow motion lasts 45% longer',m=>m.focus*=1.45],
  ['Ablative plating','Take 22% less damage',m=>m.armor*=.78],['Servo boost','Move and dive 15% faster',m=>m.speed*=1.15],['Ricochet','Bullets bounce once more off walls',m=>m.bounce+=1],['Wide bore','The Breaker fires 3 more pellets',m=>m.pel+=1]];

export function survive(G){const W=G.world,S={wave:0,t:2.5,q:[],rest:true};
  const doors=[[0,-19.5],[0,19.5],[19.5,0],[-19.5,0]];
  const begin=()=>{S.wave++;S.rest=false;const n=S.wave,L=[],add=(k,c)=>{for(let i=0;i<c;i++)L.push(k);};add('trooper',3+Math.floor(n*1.5));add('mite',n>1?Math.min(14,n*1.6|0):0);add('hunter',n>2?n-1:0);add('drone',n>1?Math.min(9,n):0);add('heavy',n>3?Math.floor((n-1)/3):0);if(n%5===0)L.push('warden');L.sort(()=>Math.random()-.5);S.q=L;S.total=L.length;S.sp=0;
    G.say('Wave '+n);G.sound('alarm');if(n>1)G.alarm=n%5===0;};
  return{S,start(){W.stock();G.goal('Get ready');const p=G.player;p.own=[true,true,false,false];},
    update(dt){if(S.rest){S.t-=dt;G.goal('Next wave in',null,Math.max(0,Math.ceil(S.t))+' s');if(S.t<=0)begin();return;}
      S.sp-=dt;const live=G.enemies.filter(e=>e.alive).length;
      if(S.q.length&&S.sp<0&&live<6+Math.min(8,S.wave)){S.sp=Math.max(.25,1.1-S.wave*.07);const k=S.q.pop(),side=pick(doors),air=Math.random()<.35;const e=G.spawn(k,air?rnd(-12,12):side[0]+rnd(-.8,.8),air?rnd(-12,12):side[1]+rnd(-.8,.8),{drop:air?6.6:undefined,hp:1+S.wave*.04});if(k==='warden')G.boss=e;}
      G.goal('Wave '+S.wave,null,`${S.q.length+live} left`,1-(S.q.length+live)/S.total);
      if(!S.q.length&&!live){S.rest=true;S.t=5;G.alarm=false;G.boss=null;G.finale();W.stock();const w=S.wave;G.stats.wave=w;G.pickup('hp',1,2.2);G.pickup('ammo',-1,2.2);if(w%2===0)G.pickup('nade',0,-2);if(w===1)G.pickup('gun',0,1,2);if(w===3)G.pickup('gun',0,1,3);G.offerPerk();}}};}
