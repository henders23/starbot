// The zombie ship: everything you shoot gets back up. The virus is js/undead.js, the ship is js/deadship.js.
// Four rooms: learn the rule, clear a room that then stands up behind you, light a furnace, and hold out while the virus burns.
import {deadship} from '../deadship.js';
import {Undead} from '../undead.js';
import {clamp,rnd,pick} from '../util.js';
import {P} from '../fx.js';
import {U as SHARED} from '../gfx.js';
const ROOM=['Quiet bay','Repair ward','Furnace','Virus core'],MIX=['trooper','trooper','trooper','hunter','hunter','reaper'],NEED=12,BURN=70,GOAL=14;

function script(G){
  const W=G.world,U=new Undead(G,{onFall:e=>hook.fall?.(e),onRise:e=>hook.rise?.(e),onWreck:(e,h)=>hook.wreck?.(e,h)}),S={stage:0,ph:'',sp:0,n:0},Q=[],hook={};
  const later=(t,f)=>Q.push({t,f}),p=()=>G.player,lit=(k,v)=>{const L=W.lit[k];let a=1e9,b=1e9,c=0,d=0;for(const l of L){if(l.on===v)continue;l.on=v;a=Math.min(a,l.ix);b=Math.min(b,l.iz);c=Math.max(c,l.ix+l.n);d=Math.max(d,l.iz+l.n);}if(c)W.grid.region(a,b,c,d);};
  const inRoom=(i,e=p())=>W.roomAt(e.x,e.z)===W.stops[i].room,order=o=>G.orders.give({head:`${ROOM[S.stage]}: ${S.stage+1} of 4`,...o}),open=i=>{for(const d of[W.gate[i*2],W.gate[i*2+1]]){d.locked=false;d.hold=true;}};
  const standing=()=>G.enemies.filter(e=>e.alive&&!e.out&&!(e.u&&e.u.st==='down')).length,foes=()=>G.enemies.filter(e=>e.alive&&!e.out&&!e.u?.sleep).length;
  const far=(i,m=8)=>{const L=W.drops[i].filter(([x,z])=>Math.hypot(x-p().x,z-p().z)>m);return pick(L.length?L:W.drops[i]);};
  const gifts=(x,z)=>{G.pickup('hp',x,z-1.5);G.pickup('ammo',x,z+1.5);G.pickup('nade',x+1.5,z);};
  const WAY=['','Something in there is still walking about','The lights are going out behind you','The roots all lead this way. So does everything else'];
  const go=i=>{const e=W.stops[i].entry;open(i-1);G.sound('goal');S.ph='walk';S.way=0;if(i===1)S.creep=U.lay('trooper',46.6,2.2,{exact:true,yaw:-1.57,off:['shL','ftL']});order({icon:'go',text:`Get to the ${ROOM[i].toLowerCase()}`,sub:WAY[i],at:[e.x+1,1,e.z],label:ROOM[i]});G.checkpoint(i===3?4:i);S.next=i;};
  // what happens in the passages, so that the ship never lets go of you between rooms
  const flick=(k,end=0)=>[0,.1,.18,.4,.48].forEach((t,i)=>later(t,()=>lit(k,i===4?end:i%2?.9:.1)));
  const PASS=()=>{const i=S.next,q=p(),x0=[0,40,94,148][i],d=q.x-x0;
    if(!S.way&&d>1){S.way=1;flick('p'+i);G.sound('zomMoan',{x:q.x+5,z:0},1.6);if(i===1){G.sound('slam',{x:x0+12,z:-4},.8);}
      if(i===2){G.sound('slam',{x:x0-2,z:0});G.shake(.25);}
      if(i===3){lit('furn',0);glow(2,.25);G.alarm=true;G.sound('zomRise',{x:140,z:0},2);G.shake(.5);for(let n=0;n<9;n++)later(.25*n,()=>U.zombie(pick(MIX),rnd(137,145),rnd(-4,4),{drop:10,fast:1.35}));
        order({icon:'escape',urgent:true,text:'Run. The whole ship is behind you',at:[W.stops[3].entry.x+1,1,0],label:ROOM[3]});}}
    if(S.way===1&&d>(i===1?3.4:5)){S.way=2;if(i===1&&S.creep?.alive){U.wake(S.creep,.5);G.sound('zomRise',S.creep);}
      if(i===2)for(const z of[-1.6,1.6]){const e=U.zombie('reaper',q.x-7,z,{drop:3.4,off:z>0?['shL','ftL']:[]});G.fx.smoke(e.x,3.4,z,8,1.4,.4);}}};
  // the last few: mark them, and make them come to the player
  const last=n=>{const c=G.orders.cur;if(n>3){c?.set({at:undefined});return;}c?.set({at:[...U.L],label:'Still moving'});for(const e of U.L){if(e.u.st==='down')e.u.t=Math.min(e.u.t,1.6);else if(e.t.sp<3.9)e.t={...e.t,sp:3.9};}};
  // black out a room with a stutter, then leave only the green
  const dark=k=>{[0,.12,.2,.34].forEach((t,i)=>later(t,()=>lit(k,i%2?.7:.04)));G.sound('gravBack');later(.34,()=>glow(k==='bay'?0:1,.07));};
  const amb=SHARED.uAmb.value.clone(),glow=(i,v)=>{SHARED.uAmb.value.copy(amb).multiplyScalar(.3+.7*v);const r=W.stops[i].room,a=r.mesh.geometry.attributes.aMat,A=r.glow0??=a.array.slice();for(let n=2;n<A.length;n+=3)a.array[n]=A[n]*v;a.needsUpdate=true;for(const q of W.props)if(q.t==='lamp'&&W.roomAt(q.x,q.z)===r){q.tint0??=q.tint.clone();q.tint.copy(q.tint0).multiplyScalar(v);W.place(q);}};

  // ---- 1: the quiet bay ----
  const bay=()=>{for(const[x,z,n,off]of W.bodies)U.lay(n,x,z,{off,exact:true,yaw:rnd(6.28)});S.first=[...U.L][0];S.first.ghost=true;S.first.u.must=true;S.ph='quiet';order({icon:'go',text:'Burn out the virus',sub:'This ship repairs its escorts, even the dead ones. End it here',at:[38,1,0],label:'Repair ward'});G.pickup('gun',6.5,-2.4,1);};
  const BAY=dt=>{const q=p();
    if(S.ph==='quiet'&&q.x>6.2){S.ph='one';U.wake(S.first,2.2);later(2.4,()=>{order({icon:'kill',text:'Put it down',at:S.first});});hook.fall=e=>{if(e!==S.first)return;hook.fall=null;S.ph='again';e.u.t=e.u.T=5;G.orders.cur?.done();later(1.5,()=>{if(!e.alive)return;order({icon:'warn',text:'It is getting back up',sub:'Wreck the body: keep shooting it, burn it, crush it or blow it up',at:e,label:'Wreck it'});});};}
    if((S.ph==='one'||S.ph==='again')&&!S.first.alive){S.ph='hush';hook.fall=null;G.orders.cur?.done();later(1.6,()=>{dark('bay');G.sound('zomMoan');});later(2.8,()=>{S.ph='bay';S.n=0;const near=U.lying.sort((a,b)=>Math.hypot(a.x-p().x,a.z-p().z)-Math.hypot(b.x-p().x,b.z-p().z));near.forEach((e,i)=>U.wake(e,1.3+(i<8?i*.16:3+i*.7)));G.shake(.35);order({icon:'kill',urgent:true,text:'They are all getting up. Wreck them for good',sub:'Barrels, fire and heavy falls finish the job'});later(9,()=>{lit('bay',.5);glow(0,.5);});});}
    if(S.ph==='bay'){const n=U.L.size;G.orders.cur?.set({count:`${n} left`,progress:1-n/W.bodies.length});last(n);if(!n){lit('bay',1);glow(0,1);gifts(37,0);go(1);}}};

  // ---- 2: the ward. Win the fight, then lose the room ----
  const ward=()=>{S.ph='enter';S.sent=0;lit('ward',.5);glow(1,.5);};
  const WARD=dt=>{const q=p(),B=W.blow[0];
    if(S.ph==='enter'&&q.x>54&&inRoom(1)){S.ph='fight';U.hold=true;G.calm=false;S.q=['trooper','trooper','hunter','trooper','reaper','trooper','hunter','trooper','reaper','hunter','trooper','trooper'];S.tot=S.q.length+4;for(const[x,z]of[[74,0],[78,4],[80,-4],[86,1]])G.spawn('trooper',x,z,{yaw:-1.57});order({icon:'kill',text:'Security is still working. Clear the ward'});}
    if(S.ph==='fight'){const n=standing();if(S.sp<0&&S.q.length&&n<7){S.sp=rnd(.7,1.5);const[x,z]=far(1);G.spawn(S.q.pop(),x,z,{drop:7.4});}G.orders.cur?.set({count:`${S.q.length+n} left`,progress:1-(S.q.length+n)/S.tot});
      if(!S.q.length&&!n){S.ph='hush';G.calm=true;G.orders.cur?.done();gifts(70,0);later(2,()=>{S.ph='leave';order({icon:'go',text:'Ward clear. Go to the furnace',at:[92,1,0],label:'Furnace'});});}}
    if(S.ph==='leave'&&q.x>79){S.ph='stand';S.wait=0;dark('ward');G.orders.cur?.fail();G.slowT=.9;G.sound('zomRise');G.shake(.4);U.hold=false;const L=U.lying;L.forEach((e,i)=>U.wake(e,1.5+i*.12));
      // the racked robots step down as well, and more crawl in from the bow
      const D=[...W.chaos.dolls];D.forEach((d,i)=>later(1.2+i*.28,()=>{if(G.enemies.length>34)return;const e=W.chaos.wake(d);if(e){U.take(e).g=1;U.turn(e);G.sound('zomRise',e);}}));for(let i=0;i<Math.max(0,15-L.length-D.length);i++)later(1.5+i*.3,()=>U.zombie(pick(MIX),rnd(54,66),rnd(-7,7),{drop:7}));
      later(1.1,()=>S.ph==='stand'&&!B.armed&&order({icon:'warn',urgent:true,text:'They are all behind you',sub:'Every robot you put down in here. Stay near the hull'}));G.alarm=true;S.spt=0;}
    // let the crowd gather first: the more there are, the better the hull goes
    if(S.ph==='stand'&&!B.armed){S.wait+=dt;if(S.wait>3&&U.up>=9||S.wait>7){B.armed=true;order({icon:'break',urgent:true,text:'Blow the hull open',sub:'Shoot the charges and hold on',at:B.box,label:'Hull charges',until:()=>B.t>=0});}}
    if(S.ph==='stand'){if(S.wait>1.5&&S.sp<0&&U.up<13&&S.spt<14){S.sp=1;S.spt++;U.zombie(pick(MIX),rnd(54,64),rnd(-8,8),{drop:7});}}
    if(S.ph==='blown'&&B.done&&!S.shut){S.shut=true;G.alarm=false;lit('ward',.55);glow(1,.5);const n=U.L.size;G.say(B.lost+' lost to space');order({icon:'kill',text:n?'Wreck the ones that held on':'Move on'});}
    if(S.ph==='blown'&&S.shut){const n=U.L.size;G.orders.cur?.set({count:`${n} left`});last(n);if(!n){lit('ward',.6);glow(1,.6);gifts(90,0);go(2);}}};
  const blowWard=()=>{const B=W.blow[0];S.ph='blown';S.shut=false;G.orders.cur?.done();U.wakeAll(.1,.6);B.blow(5);};

  // ---- 3: the furnace ----
  const furn=()=>{glow(2,1);S.ph='enter';S.fire=0;S.jet=0;};
  const light=n=>{S.fire=n;const C=W.cold[n-1];if(C){C.on=1;W.pools.push(C.q);}G.sound('furnaceUp');G.sound('boomBig',null,.6);G.shake(.6);if(n===3){W.mouth.on=1;W.belt.on=true;W.press.rate=1.25;}for(const l of W.lit.fire)if(n===3?l.z<-14&&l.r>14:Math.abs(l.z-(n===1?-12.7:12.7))<1)W.grid.set(l,1);
    if(C)for(let i=0;i<26;i++)G.fx.add(P.FIRE,rnd(113,139),.3,rnd(C.q.z0,C.q.z1),0,rnd(2,6),0,rnd(.6,1.3),.6,1.8,3.2,3,3,1,-1);};
  const FURN=dt=>{const q=p();
    if(S.again&&S.ph==='enter'&&q.x>108&&inRoom(2)){S.ph='relight';U.hold=false;W.burners.forEach((b,i)=>{b.armor=false;later(.3+i*.45,()=>{if(b.alive)W.kill(b,0,0,0);});});later(2.6,()=>{S.ph='wait';gifts(126,-8.6);surgeon();});}
    if(S.ph==='relight')while(S.fire<W.burners.filter(b=>!b.alive).length)light(S.fire+1);
    if(S.ph==='enter'&&q.x>108&&inRoom(2)){S.ph='lit';U.hold=false;W.burners.forEach((b,i)=>{b.armor=false;b.hp=70;});order({icon:'break',text:'Light the furnace: break the three burner valves',kill:W.burners});for(let i=0;i<7;i++){const[x,z]=W.drops[2][i+2];U.wake(U.lay(pick(MIX),x,z),2+i*.7);}}
    if(S.ph==='lit'){const n=W.burners.filter(b=>!b.alive).length;while(S.fire<n)light(S.fire+1);if(S.sp<0&&U.L.size<7+n*3){S.sp=rnd(1,2);const[x,z]=far(2);U.zombie(pick(MIX),x,z,{drop:11});}
      if(n===3){S.ph='feed';S.n=0;hook.wreck=()=>S.n++;later(.8,()=>order({icon:'kill',text:'Burn the pieces so they stay pieces',sub:'Lead them into the flames, the molten metal and the press'}));}}
    if(S.fire>=1&&S.ph!=='walk'){S.jet-=dt;if(S.jet<0){S.jet=1.7;const k=S.ji=((S.ji||0)+1)%2;W.jets.forEach((j,i)=>{if((i>>1)===k)G.hz.a.push({k:'jet',x:j.x,y:1,z:j.z,a:j.a,t:1.5,n:0});});G.sound('vent',W.jets[k*2],.5);}}
    if(S.ph==='feed'){G.orders.cur?.set({count:`${Math.min(S.n,GOAL)} of ${GOAL}`,progress:S.n/GOAL});if(S.sp<0&&U.L.size<(S.n>7?15:12)){S.sp=rnd(.5,1.1);const[x,z]=far(2);U.zombie(S.n%8===6?'crusher':pick(MIX),x,z,{drop:11});}
      if(S.n>=GOAL){S.ph='wait';hook.wreck=null;G.orders.cur?.done();gifts(126,-8.6);later(1.4,surgeon);}}
    if(S.ph==='surgeon'){const b=S.boss;if(S.sp<0&&!S.fall&&U.L.size<(b.twice?3:5)){S.sp=rnd(3,5);const[x,z]=far(2);U.zombie(pick(MIX),x,z,{drop:11});}if(b.twice&&b.alive)b.r.tint=[.7,1.35,.65];
      if(!b.alive){S.ph='after';G.checkpoint(4);G.boss=null;later(1.2,()=>U.collapse(b.x,b.z,16));later(3.4,()=>{G.alarm=false;gifts(145,0);go(3);});}}};
  // the ship's surgeon: a Foreman. The first time it dies it does not stay dead
  const surgeon=()=>{S.ph='surgeon';G.checkpoint(3);G.alarm=true;const[x,z]=far(2,11),e=S.boss=G.boss=G.spawn('foreman',x,z,{drop:11,hp:(G.op.bossHp||1)*.5});e.t={...e.t,boss:'The Surgeon',dmg:20};G.intro(e);later(2.2,()=>e.alive&&order({icon:'kill',urgent:true,text:'Scrap the Surgeon',at:e,label:'The Surgeon'}));};
  const relapse=e=>{e.twice=true;e.hp=1;const hurt=e.hurt;e.hurt=()=>{};e.stun=99;e.tx=Math.sin(e.yaw+2.6);e.tz=Math.cos(e.yaw+2.6);S.fall={e,t:0,hurt};e.shots=e.wind=0;G.sound('bossPart',e,1.3);G.shake(.7,e);G.say('The Surgeon is down');G.orders.cur?.done();gifts(126,8.6);};
  const FALL=dt=>{const f=S.fall,e=f.e;f.t+=dt;e.vx=e.vz=0;e.stun=9;e.cd=9;const k=f.t;e.tilt=k<.7?k*k/.49:k<3.1?1+Math.sin(k*40)*.025*Math.max(0,k-1.6):Math.max(0,1-(k-3.1)/1.1);e.r.tint=[1-.3*clamp(k-1.4,0,1),1+.35*clamp(k-1.4,0,1),1-.35*clamp(k-1.4,0,1)];
    if(k>.68&&!f.hit){f.hit=1;G.sound('slam',e);G.shake(.9,e);G.fx.smoke(e.x,.2,e.z,10,2.4,.35);}if(k>1.5&&Math.random()<dt*30)G.fx.add(P.GLOW,e.x+rnd(-1.5,1.5),rnd(.2,1.4),e.z+rnd(-1.5,1.5),0,rnd(.5,2),0,.9,.2,.05,.7,5,1.2);
    if(k>3&&!f.up){f.up=1;G.sound('zomRise',e,2);G.sound('bossCall',e);G.fx.blast(e.x,1.5,e.z,3,[.3,1,.3]);G.fx.add(P.RING,e.x,.3,e.z,0,0,0,.7,1,13,.5,3,.8,1);U.wakeAll(.1,.5);for(let i=0;i<4;i++){const a=i*1.57;U.zombie(pick(MIX),e.x+Math.sin(a)*5,e.z+Math.cos(a)*5,{drop:10});}}
    if(k>4.2){S.fall=null;e.hurt=f.hurt;e.tilt=0;e.stun=0;e.cd=.6;e.max*=.6;e.hp=e.max;e.half=true;e.t={...e.t,boss:'The Surgeon, infected',sp:e.t.sp*1.3,cool:[1,1.6]};G.say('It got back up');order({icon:'kill',urgent:true,text:'Scrap the Surgeon again',at:e,label:'The Surgeon'});}};

  // ---- 4: the core ----
  const core=()=>{glow(3,1);S.ph='enter';S.left=BURN;S.used=0;};
  const CORE=dt=>{const q=p(),H=W.heart;
    if(S.ph==='enter'&&q.x>162&&inRoom(3)){S.ph='roots';U.hold=false;G.calm=false;G.alarm=false;S.broke=0;for(const r of W.roots)r.armor=false;later(.3,()=>{G.shake(.5);H.beat=2;});order({icon:'break',text:'Cut the four roots feeding the virus',kill:W.roots});for(let i=0;i<6;i++){const[x,z]=W.drops[3][i+4];U.wake(U.lay(pick(MIX),x,z),1+i*.5);}for(const B of W.blow.slice(1))B.armed=true;}
    if(S.ph==='roots'){const n=W.roots.filter(r=>!r.alive).length;if(n>S.broke){S.broke=n;for(const r of W.roots)if(!r.alive&&r.artery.on){r.artery.on=false;G.fx.blast(r.x,1.6,r.z,3.4,[.3,1,.3]);G.fx.add(P.RING,r.x,.3,r.z,0,0,0,.6,1,9,.5,3,.8,1);G.sound('zomPiece',r,2);}G.hitH=1.4;H.beat+=.7;scream();for(let i=0;i<4;i++)later(.4+i*.3,()=>add(i===3&&n>1));}
      if(S.sp<0&&U.L.size<9+n*2){S.sp=rnd(.9,1.8);add();}if(n===4){S.ph='ignite';G.orders.cur?.done();later(1.2,ignite);}}
    if(S.ph==='burn'){S.left-=dt;const k=1-S.left/BURN;H.burn=Math.max(H.burn,clamp(k*1.15,.12,1));H.beat=3+k*3.5;const cap=(k<.3?13:k<.65?18:24)*(G.g.qn==='low'?.8:1);if(S.sp<0&&U.L.size<cap){S.sp=k>.65?rnd(.25,.6):rnd(.4,.9);add(Math.random()<.08+k*.08);}
      S.pulse-=dt;if(S.pulse<0){S.pulse=17;scream();}S.ring-=dt;if(S.ring<0){S.ring=rnd(5,8);const a=rnd(6.28),r=rnd(7.5,12);G.hz.a.push({k:'fire',x:H.x+Math.cos(a)*r,z:H.z+Math.sin(a)*r,r:1.9,t:7,n:0});}
      // twice the fire brings something worse out of the dark
      if(S.left<50&&!S.w1){S.w1=1;scream();flick('core',.08);G.say('It is calling the fast ones');for(let i=0;i<7;i++)later(.8+i*.22,()=>{const[x,z]=far(3,10);U.zombie('reaper',x,z,{drop:13,fast:1.15});});later(9,()=>lit('core',.6));}
      if(S.left<27&&!S.w2){S.w2=1;scream();G.say('Here come the big ones');for(let i=0;i<4;i++)later(.6+i*.6,()=>{const[x,z]=far(3,10);U.zombie(i%2?'heavy':'crusher',x,z,{drop:13,fast:1.15});G.shake(.3);});}
      if(S.left<12&&!S.last){S.last=1;G.alarm=true;G.say('It is coming apart');lit('core',.25);}if(S.left<=0){S.ph='end';finale();}}
    if(S.show)S.show(dt);};
  const add=big=>{if(G.enemies.length>40)return;const[x,z]=far(3,9);U.zombie(big?pick(['crusher','heavy']):S.ph==='burn'&&S.left<45&&Math.random()<.35?'reaper':pick(MIX),x,z,{drop:13,fast:S.ph==='burn'&&S.left<35?1.2:1});};
  // the heart screams: every body on the floor gets up at once
  const scream=()=>{const H=W.heart;G.sound('zomRise',H,2);G.sound('zomMoan',H,2);G.shake(.45);G.hitH=1.6;G.fx.add(P.RING,H.x,.4,H.z,0,0,0,1.1,2,26,.4,2.4,.6,1);G.fx.light(H.x,5,H.z,0x50ff60,160,.5,26);U.wakeAll(.1,.5);};
  const ignite=()=>{const H=W.heart;S.ph='burn';S.pulse=12;S.ring=3;H.burn=.12;lit('hot',1);lit('core',.6);G.sound('furnaceUp');G.sound('boomBig',H,1.2);G.shake(.9);G.fx.blast(H.x,4,H.z,5);for(let i=0;i<40;i++){const a=rnd(6.28);G.fx.add(P.FIRE,H.x+Math.cos(a)*3.4,.6,H.z+Math.sin(a)*3.4,-Math.cos(a)*2,rnd(4,10),-Math.sin(a)*2,rnd(.7,1.4),.6,1.8,3.2,3.2,3.2,1,-1);}
    for(const q of W.loose)if(q.alive&&q.hang){q.hang=false;later(rnd(.1,.8),()=>W.falling.add(q));}
    gifts(H.x-9,H.z+4);order({icon:'hold',urgent:true,text:'Hold the room while it burns out',sub:'The hull charges will clear a crowd, once each',time:BURN,survive:true,at:()=>{const b=W.blow.slice(1).find(b=>b.armed&&U.up>9);return b?[b.box.x,1.4,b.box.z]:null;},label:'Hull charges'});};
  const finale=()=>{const H=W.heart,q=p();let t=0,done=0;S.fx=0;G.alarm=false;G.orders.cur?.done?.();q.inv=99;G.finalT=0;document.body.classList.add('cin');const a0=Math.atan2(q.x-H.x,q.z-H.z);G.shots.length=0;
    G.cin=(c,rdt)=>{t+=rdt;const k=clamp(t/2.2,0,1),a=a0+.35+t*.09,r=t<2.5?17-3*k:14+Math.min(5,(t-2.5)*2.6);c.position.set(H.x+Math.sin(a)*Math.min(r,18),t<2.5?4.4:4.4+Math.min(3.4,(t-2.5)*1.5),H.z+Math.cos(a)*Math.min(r,18));c.fov=54;c.lookAt(H.x,t<2.5?4.8:Math.max(2.2,4.8-(t-2.5)*1.3),H.z);};
    S.show=dt=>{const c=G.cam.position;for(const e of[...U.L])if(e.alive){const X=e.x-c.x,Z=e.z-c.z,d=Math.hypot(X,Z)||1;if(d<6.5)U.drop(e,X/d,Z/d);}
      if(t<2.5){H.burn=1;H.sw=1+.22*Math.pow(t/2.5,2)+Math.sin(t*46)*.025*t;H.beat=9;G.shakeV=Math.max(G.shakeV,.25+t*.1);if(Math.random()<dt*22)G.fx.add(P.GLOW,H.x+rnd(-2,2),H.y+rnd(-2,2),H.z+rnd(-2,2),0,0,0,.25,.4,1.2,9,6,2);}
      else if(!done){done=1;H.dead=true;H.sw=0;H.burn=0;G.sound('virusDie');G.sound('boomBig',null,1.6);G.shake(1);G.slowT=1.4;for(let i=0;i<5;i++)G.fx.blast(H.x+rnd(-2,2),H.y+rnd(-2,2),H.z+rnd(-2,2),5,i%2?[1,.55,.2]:[.4,1,.3]);for(const[v,c]of[[30,[.5,2,.8]],[20,[2,1,.4]]])G.fx.add(P.RING,H.x,.5+v*.04,H.z,0,0,0,v/15,2,v,...c,.16);G.fx.light(H.x,5,H.z,0xa0ff80,400,1,34);
        for(let i=0;i<70;i++)W.chunk(H.x+rnd(-1.5,1.5),H.y+rnd(-2,2),H.z+rnd(-1.5,1.5),rnd(-13,13),rnd(-2,9),rnd(-13,13),rnd(.15,.7),pick([0x2c4a22,0x1d3a1c,0x5cff6a,0x3c6a2a]),i%2);U.collapse(H.x,H.z,15);lit('coreE',0);lit('hot',.35);for(const a of H.A)a.on=false;}
      if(t>3.6&&!S.said){S.said=1;G.say('The ship is dead');lit('core',1);}
      if(t>6.4&&S.ph!=='won'){S.ph='won';G.cin=null;document.body.classList.remove('cin');G.camP.set(0,0,0);S.show=null;order({icon:'done',text:'The virus is burned out'});later(1.4,()=>G.win());}};};

  const START=[bay,ward,furn,core],AT=[0,1,2,2,3],RUN=[BAY,WARD,FURN,CORE];
  // the boss is not in the virus's hands, so catch its first death here
  const kill=G.kill;G.kill=(e,...a)=>{if(e===S.boss&&!e.twice&&e.alive){relapse(e);return;}kill(e,...a);};
  // charges
  W.blow.forEach((B,i)=>{const s=B.s;B.charges(i?(s<0?B.x1+1.4:B.x0-1.4):B.x0-1.6,()=>{if(i===0)blowWard();else{S.used++;U.wakeAll(.1,.4);B.blow(4.4);later(4.8,()=>G.say(B.lost+' lost to space'));}});});
  return{S,U,start(c=0){const q=p(),n=AT[c];S.again=c===3;for(const g of[[],[1],[1,2,3],[1,2,3,5]][n])q.give(g);for(let i=0;i<n;i++)open(i);S.stage=n;Object.assign(q,W.stops[n].entry);START[n]();if(n)order({icon:'go',text:`Go into the ${ROOM[n].toLowerCase()}`,at:[q.x+7,1,0]});},
    update(dt){S.sp-=dt;for(let i=Q.length-1;i>=0;i--)if((Q[i].t-=dt)<=0)Q.splice(i,1)[0].f();U.update(dt);if(S.fall)FALL(dt);
      if(S.ph==='walk'){PASS();const i=S.next,g=[[],[2,3],[5,4],[7]][i];if(p().x>W.stops[i].entry.x-4.5&&S.stage!==i){S.stage=i;S.gt=0;G.alarm=false;START[i]();for(const k of g.slice(0,1))if(!p().own[k])G.pickup('gun',W.stops[i].entry.x+5,-2,k);}return;}
      // the way back is shut, unless the player is standing in it
      if(S.stage&&S.ph!=='enter'){const d=W.gate[S.stage*2-1],gx=W.stops[S.stage].entry.x-2.6,B=G.enemies.filter(e=>e.alive&&e.x<gx);S.gt=(S.gt||0)+dt;let i=inRoom(S.stage);
        // whatever chased the player down the passage gets through first, or is lost behind the door
        if(i&&B.length){if(S.gt<9)i=false;else for(const e of B)U.L.delete(e),e.alive=false,e.gone=true;}d.locked=i;d.hold=!i;}RUN[S.stage](dt);},
    draw(){U.draw();},loops(){const L=U.loops(),H=W.heart;if(!H.dead&&S.stage===3)L.push(['virusLoop',H,1.1,.85+H.beat*.07]);return L;},dispose(){SHARED.uAmb.value.copy(amb);U.dispose();}};}

export default {sounds:/^(zom|virus|ambDead|furnace|ambFoundry|vent)/,map:deadship,same:true,script,arrive:{},won:'Virus burned out',lost:G=>`Overrun in the ${ROOM[G.mission.S.stage].toLowerCase()}`,pay:['Virus burned out',1500],feat:G=>['Thrown into space',clamp(G.stats.space/25,0,1)],rooms:()=>[['Quiet bay','Find out what happened'],['Repair ward','Clear it, then get out'],['Furnace','Burn the pieces'],['Virus core','Cut the roots and hold out']]};
