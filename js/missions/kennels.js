// Mission: Labyrinth, second version. Under the carrier Wide Awake they breed hunters. A raptor pack runs the maze in the dark, and more keep hatching.
// The way to finish a pack: ring the dinner bell in a pen, wait until they have all come for you, get out through the hatch at the back,
// and pull the lever. Three pens, three different ends. The third time it has to be the Old Girl, who leads them.
// The level is js/maze/kennel.js, the leader js/maze/alpha.js, the raptors js/dinos.js. Kept over a retry: G.stats.pens, the pens already used.
import * as THREE from '../../vendor/three.module.min.js';
import {clamp,lerp,rnd,pick} from '../util.js';
import {U} from '../gfx.js';
import {P} from '../fx.js';
import {map} from '../maze/kennel.js';
import {loadDinos} from '../dinos.js';
import {loadAlpha} from '../maze/alpha.js';
const AMB=[.05,.062,.078],NAME={cold:'Freezer',press:'Press',lock:'Airlock'};

function script(G,op){const W=G.world,M=W.maze,fx=G.fx,S={ph:'lit',t:0,used:[],made:0},Q=[],p=()=>G.player,later=(t,f)=>Q.push({t,f}),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),say=t=>G.say(t),give=o=>G.orders.give(o);
  const phase=n=>{S.ph=n;S.t=0;},raps=()=>G.enemies.filter(e=>e.alive&&(e.n==='raptor'||e.n==='alpha')),free=k=>!S.used.includes(k),pens=Object.values(M.pens);let alpha=null,tune=null;
  // ---- light ----
  const amb=U.uAmb.value.clone(),fog=U.uFog.value.clone();U.uFog.value.set(.007,.009,.012,.016);
  const spot=new THREE.SpotLight(0xdfe8ff,16,30,.55,.55,1.25);W.scene.add(spot,spot.target);
  function torch(){const q=p(),f=S.fate;if(f){spot.color.set(f.q.k==='cold'?0xb0e4ff:f.q.k==='press'?0xffd8a8:0xd0e0ff);spot.intensity=f.q.k==='press'?330:900;spot.angle=.62;spot.distance=40;spot.position.set(f.q.x,M.H-.6,f.q.z+.1);if(f.q.k==='press')spot.position.set(f.q.x+f.q.side[0]*9,M.H-1,f.q.z+5);spot.target.position.set(f.q.x,0,f.q.z);return;}
    if(S.ph==='reveal'&&S.t>3.3){/* behind them, so that they stand out */spot.color.set(0xff8a60);spot.intensity=520;spot.angle=.8;spot.distance=44;spot.position.set(M.office.x-2,M.H-.5,M.office.z-25);spot.target.position.set(M.office.x,2,M.office.z);return;}
    spot.color.set(0xdfe8ff);spot.intensity=S.ph==='lit'?10:80;spot.angle=.55;spot.distance=30;spot.position.set(q.x-Math.cos(q.yaw)*.4,q.y+1.9,q.z+Math.sin(q.yaw)*.4);spot.target.position.set(q.x+q.aim.x*9,q.y+1.3+q.aim.y*9,q.z+q.aim.z*9);}
  const lit=(a,b)=>U.uAmb.value.set(AMB[0]*a+b,AMB[1]*a+b,AMB[2]*a+b);
  const dark=()=>{lit(1,0);M.lamps.forEach((o,i)=>{if(i%5)M.light(o,0);});};
  // ---- supplies and hunters ----
  const gift=(t,x,z)=>{if(!G.pick.some(q=>Math.hypot(q.x-x,q.z-z)<1.5))G.pickup(t,x,z);};
  const supplies=()=>{for(const[k,x,z]of[['hp',-22,21],['ammo',-15,-9],['ammo',19,-19],['hp',27,-22],['ammo',15,15],['nade',-27,15],['ammo',-6,9],['hp',15,-3],['hp',-14,-21],['ammo',21,3]])if(W.free(x,z))gift(k,x,z);};
  const cells=(a,b)=>M.cells.filter(([x,z])=>{const d=Math.hypot(x-p().x,z-p().z);return d>a&&d<b&&W.free(x,z);});
  // they come over the top of the walls
  function hunter(a,b){const L=W.props.filter(q=>q.t==='mwall'&&q.alive&&(d=>d>a&&d<b)(dist(q,p()))),w=pick(L);if(!w){const c=pick(cells(a,b+8));return c&&G.spawn('raptor',c[0],c[1],{drop:7});}const e=G.spawn('raptor',w.x,w.z);e.x=w.x;e.z=w.z;e.y=4.5;if(Math.random()<.4)G.sound('rapCall',e,.8);return e;}
  function queen(x,z,o={}){alpha=G.spawn('alpha',x,z,o);alpha.x=x;alpha.z=z;alpha.floor=alpha.max*.15;G.boss=alpha;return alpha;}
  G.tough=()=>{if(!S.tough&&S.ph==='hunt'){S.tough=1;say('Nothing you carry will finish her. Use a pen');}};

  // ---------- the pens ----------
  const need=()=>S.used.length>=2?4:S.used.length?5:4,inside=q=>raps().filter(e=>q.has(e)&&e.y<3.5),enough=q=>{const L=inside(q);return L.length>=need()&&(S.used.length<2||L.includes(alpha));};
  const open=()=>pens.filter(q=>free(q.k));
  const hint=()=>{S.pen=null;give({icon:'go',text:S.used.length>1?'Trap the Old Girl':'Ring a dinner bell',head:S.used.length>1?'She only comes in if you are in there':'There is no end to them. Trap a whole pack',sub:'Pens left: '+open().map(q=>NAME[q.k]).join(', ')+'. Ring, wait for them, leave by the green hatch',at:open().map(q=>[q.bell.x,1.6,q.bell.z]),count:S.used.length+' of 3 pens',trail:true});};
  function ring(q){S.pen=q;S.bell=24;S.sp=0;S.made=0;S.ring=0;phase('bell');for(const e of raps())e.alert();give({icon:'hold',text:'Wait for the pack',head:NAME[q.k],sub:'Then get out through the green hatch',at:[q.hatch.x,1.4,q.hatch.z],label:'Hatch',count:'0 of '+need()+' inside'});say('Dinner is served');}
  function bell(dt){const q=S.pen,n=need(),L=inside(q),ok=enough(q);S.bell-=dt;if((S.ring-=dt)<0&&S.bell>12){S.ring=1.1;G.sound('bonk',q.bell,1.6);fx.add(P.RING,q.bell.x,2.3,q.bell.z,0,0,0,.6,.4,5,3,2,.7,.6);}
    if((S.sp-=dt)<0&&raps().length<n+2+Math.round(op.foes||1)&&S.bell>4){S.sp=.55;let c=null,bd=1e9;for(const[x,z]of cells(9,22)){const d=Math.hypot(x-q.gate.x,z-q.gate.z)+rnd(4);if(d<bd){bd=d;c=[x,z];}}if(c){const e=G.spawn('raptor',c[0]+rnd(-1.5,1.5),c[1]+rnd(-1.5,1.5),{drop:8});e.sent=q;}}
    const c=G.orders.cur;if(c?.on){const s=Math.min(L.length,n)+' of '+n+' inside'+(S.used.length>1&&!L.includes(alpha)?', not her':'');if(c.count!==s)c.set({count:s});if(ok&&!S.ok){S.ok=true;c.set({text:'Get out now',urgent:true,sub:'Through the green hatch, and it shuts behind you'});G.sound('goal');say('Out the back');}}
    if(!ok&&S.ok&&c?.on){S.ok=false;c.set({text:'Wait for the pack',urgent:false});}
    if(q.out(p())&&!q.has(p(),-.3)){if(ok)return slam(q);if(!S.nag){S.nag=1;say(S.used.length>1&&!L.includes(alpha)?'Not without her. Go back in':'Not enough of them. Go back in');later(5,()=>S.nag=0);}}
    if(S.bell<=0&&!(ok&&q.has(p()))){S.ok=false;say('They lost interest. Ring again');phase('hunt');S.cool=3;hint();}}
  function slam(q){S.ok=false;q.doors(true);S.in=inside(q);S.in.forEach(e=>{e.caged=q;e.q=0;});phase('shut');G.freeze(.08,true);say(S.in.length+' in the pen');G.sound('gateOpen',q.gate,1.2);
    give({icon:'break',text:'Pull the lever',head:NAME[q.k],sub:'The gate will not hold for long',urgent:true,at:[q.lever.x,1.2,q.lever.z],label:'Lever',reach:1.5,time:13,onDone:()=>fate(q),onFail:()=>{say('They are through the gate');q.doors(false);for(const e of S.in)e.caged=null;phase('hunt');S.cool=3;hint();}});}
  // shut in, they throw themselves at the bars
  function shut(dt){const q=S.pen;S.in=S.in.filter(e=>e.alive);for(const e of S.in){if(!e.air&&!(e.q>0)&&Math.random()<dt*.9){const a=Math.atan2(p().x-e.x,p().z-e.z)+rnd(-.3,.3);e.air=true;e.vy=5.5;e.vx=Math.sin(a)*8;e.vz=Math.cos(a)*8;q.rattle=1;G.sound('clank',e,1);if(Math.random()<.4)G.sound('rapCall',e,1);}cage(e,q);}}
  const cage=(e,q)=>{const r=e.rad+.25;e.x=clamp(e.x,q.x0+r,q.x1-r);e.z=clamp(e.z,q.z0+r,q.z1-r);};

  // ---------- three ways to go ----------
  function fate(q){S.in=S.in.filter(e=>e.alive);S.used.push(q.k);G.stats.pens=[...S.used];G.stats.penned=(G.stats.penned||0)+S.in.length;S.last=S.used.length>=3;S.fate={q,n:0};phase('fate');G.orders.clear();G.sound('trapGo',q,1.5);G.slowT=.5;p().inv=5;
    for(const e of G.enemies)if(e.alive&&!S.in.includes(e))e.zap=6;
    const t0=S.last?5:4.2,[sx,sz]=q.side;let t=0;document.body.classList.add('cin');G.cin=(c,rdt)=>{t+=rdt;const k=clamp(t/t0,0,1),w=lerp(.2,.62,k),r=q.k==='lock'?10.5:9.5,a=Math.atan2(sx,sz)+w+(q.k==='lock'?.25:0);let x=q.x+Math.sin(a)*r,z=q.z+Math.cos(a)*r;x=clamp(x,-31.5,31);z=clamp(z,-25.6,25.6);c.position.set(x,q.k==='press'?6.3:7.2,z);c.fov=64;c.lookAt(q.x+(q.k==='lock'?clamp(t-1.2,0,2)*3:0),1.2,q.z);if(t>t0||!S.fate){G.cin=null;document.body.classList.remove('cin');G.camP.set(0,0,0);}};}
  const gone=(e,space)=>{if(!e.alive)return;if(space){e.alive=false;e.gone=true;G.stats.kills++;G.stats.space++;G.chaos=Math.min(.6,(G.chaos||0)+.06);if(e===alpha)G.boss=null;}else{e.held=false;G.kill(e,rnd(-20,20),6,rnd(-20,20),'ice');}};
  const END={
    // liquid nitrogen, then one clap of pressure
    cold(f,t,dt){const q=f.q;for(const[x,y,z]of M.nozzles)if(t<2.5&&Math.random()<dt*60)fx.add(P.SMOKE,x,y,z,(q.x-x)*.5+rnd(-1,1),-9,(q.z-z)*.5+rnd(-1,1),1.1,.5,2.6,.75,.9,1,.4);if(!f.a){f.a=1;G.sound('coolantGo',q,1.6);G.sound('ice',q,1.5);}
      for(const[i,e]of S.in.entries()){if(t>.9+i*.14&&!e.ic){e.ic=1;e.q=0;e.air=false;e.held=false;e.ice=30;G.sound('ice',e,.8);}if(!e.ic)cage(e,q);}
      if(t>2.9&&f.a<2){f.a=2;G.sound('tankBurst',q,1.6);G.sound('boomBig',q,1);G.sound('glass',q,1.6);G.freeze(.14,true);G.shake(1);fx.add(P.RING,q.x,.5,q.z,0,0,0,.6,1,10,2,4,6,1);S.in.forEach(e=>{for(let i=0;i<14;i++)W.chunk(e.x+rnd(-.6,.6),rnd(.3,2.4),e.z+rnd(-.6,.6),rnd(-7,7),rnd(2,8),rnd(-7,7),rnd(.1,.4),0xbfe8ff,i%2);gone(e);});}},
    // fifty tonnes, straight down, twice
    press(f,t,dt){const q=f.q,m=M.slab;for(const e of S.in){if(e.alive){cage(e,q);if(t>.7){e.crT=e.cr=1;}}}if(!f.a){f.a=1;G.sound('crusherUp',q,1.5);G.sound('alarm',q,.8);}
      let y=M.slabY;if(t<1.25)y=lerp(M.slabY,4.9,clamp(t/1.25,0,1)**2);else if(t<1.42)y=lerp(4.9,.55,((t-1.25)/.17)**2);else if(t<2.5)y=.55;else if(t<3)y=lerp(.55,2.4,(t-2.5)/.5);else if(t<3.12)y=lerp(2.4,.5,(t-3)/.12);else y=.5;m.position.y=Math.max(y,S.sl||0);
      if(t>1.38&&f.a<2){f.a=2;G.sound('crusherGo',q,1.8);G.sound('slam',q,1.8);G.sound('boomBig',q,1.2);G.freeze(.16,true);G.shake(1);S.in.forEach(e=>gone(e));for(let i=0;i<40;i++){const s=i*.157,x=q.x+Math.cos(s)*5.2,z=q.z+Math.sin(s)*5.2;fx.sparks(x,.4,z,Math.cos(s),.3,Math.sin(s),6,[1,.7,.3],12);fx.smoke(x,.3,z,1,1.8,.4);}}
      if(t>3.1&&f.a<3){f.a=3;G.sound('slam',q,1.6);G.shake(.6);fx.add(P.RING,q.x,.3,q.z,0,0,0,.5,2,11,4,2.4,1.2,1);}},
    // the floor is fine. The wall is the problem
    lock(f,t,dt){const q=f.q;if(!f.a){f.a=1;G.sound('alarm',q,1.2);}fx.light(30,5,15,0xff4020,60,.1,20);if(t>.9&&f.a<2){f.a=2;G.sound('airlockGo',q,1.8);G.sound('airRush',q,1.6);G.shake(1);G.freeze(.1,true);for(const m of M.leaves){fx.blast(32,2,m.userData.z,3);fx.blast(32,7,m.userData.z,3);m.userData.v=[rnd(26,34),rnd(1,6),rnd(-4,4)];}W.remove(M.wall);}
      if(f.a>1&&Math.random()<dt*60)fx.add(P.SMOKE,rnd(21,31),rnd(.4,7),rnd(10,20),rnd(16,28),0,0,.6,.3,1.4,.6,.65,.7,.25);
      for(const[i,e]of S.in.entries()){if(!e.alive)continue;if(f.a<2){cage(e,q);continue;}if(!e.held){e.held=true;e.air=true;e.flail=true;e.sv=0;}const big=e===alpha,hold=big&&e.x>29.6&&t<3.3;e.sv=hold?0:e.sv+(big?16:26)*dt;e.x+=e.sv*dt;e.y=Math.min(4,e.y+dt*(hold?0:1.4+i*.2));e.z=lerp(e.z,15+(i%3-1)*2,dt*2);e.yaw+=hold?Math.sin(t*20)*.06:dt*(3+i);e.tilt=hold?.5:Math.min(1,e.tilt+dt*2);e.tx=-1;e.tz=0;
        if(hold){if(!f.c){f.c=1;G.sound('rexRoar',e,1.2);}e.x=30.6;if(Math.random()<dt*50)fx.sparks(31,rnd(.1,2),e.z+rnd(-1,1),-1,.4,0,5,[1,.7,.3],8);}if(e.x>62)gone(e,true);}
      if(t>3.9)for(const e of S.in)gone(e,true);}};
  function doom(dt){const f=S.fate,t=S.t;END[f.q.k](f,t,dt);const T=S.last?4.9:4.1;if(t>T&&!f.over){f.over=1;S.fate=null;for(const e of S.in)gone(e,true);S.in=[];p().inv=.5;for(const e of G.enemies)e.zap=Math.min(e.zap,.4);S.last?done():S.used.length===1?(G.checkpoint(2),supplies(),again('One pack down')):rise();}}
  function again(s){phase('hunt');S.sp=4;S.cool=1;say(s);later(1.4,hint);}
  function done(){phase('won');tune=null;for(const e of G.enemies)if(e.alive)G.kill(e,rnd(-20,20),6,rnd(-20,20),'gun');M.lamps.forEach((o,i)=>later(.6+i*.05,()=>{if(!o.dead)M.light(o,1);}));later(.5,()=>{lit(2,.02);G.sound('breakerOn',null,1.2);say('The kennels are empty');});later(3.6,()=>G.win());}

  // ---------- she comes ----------
  function rise(){phase('rise');G.checkpoint(3);supplies();for(const e of G.enemies)if(e.alive)G.kill(e,rnd(-20,20),6,rnd(-20,20),'gun');G.sound('rexStep',null,1);say('The others have stopped calling');for(let i=1;i<4;i++)later(i*.8,()=>{G.sound('rexStep',null,.6+i*.3);G.shake(.15+i*.1);});later(3.2,arrive);}
  function arrive(){const q=p();let w=null,bd=99;for(const o of W.props)if(o.t==='mwall'&&o.alive){const d=Math.abs(dist(o,q)-7);if(d<bd&&W.sees(q,1.8,{x:lerp(o.x,q.x,.12),z:lerp(o.z,q.z,.12)},2)){bd=d;w=o;}}w??={x:q.x+6,z:q.z,ax:0};
    const ax=w.ax,sg=Math.sign(ax?w.z-q.z:w.x-q.x)||1,x0=w.x+(ax?0:sg*3),z0=w.z+(ax?sg*3:0);const B=queen(clamp(x0,-31,31),clamp(z0,-25,25),{yaw:Math.atan2(q.x-x0,q.z-z0)});B.held=true;q.inv=4;q.hidden=true;q.yaw=Math.atan2(w.x-q.x,w.z-q.z);
    const dx=w.x-q.x,dz=w.z-q.z,l=Math.hypot(dx,dz)||1;let t=0;document.body.classList.add('cin');G.cin=(c,rdt)=>{t+=rdt;const k=clamp(t/2.6,0,1);c.position.set(w.x-dx/l*lerp(6.6,5.8,k)-dz/l*1.4,lerp(1.5,1.1,k),w.z-dz/l*lerp(6.6,5.8,k)+dx/l*1.4);c.fov=74;c.lookAt(w.x+dx/l*.5,lerp(2.2,4.9,k),w.z+dz/l*.5);if(t>2.9||S.ph!=='rise'){q.hidden=false;G.cin=null;document.body.classList.remove('cin');G.camP.set(0,0,0);}};
    later(.7,()=>{if(w.alive)W.hurt(w,999,-dx/l*9,4,-dz/l*9);for(const o of[...W.props])if(o.t==='mwall'&&o.alive&&dist(o,w)<2.9&&o.ax===w.ax)W.hurt(o,999,-dx/l*8,4,-dz/l*8);G.sound('wallFall',w,1.6);G.sound('boomBig',w,1);G.shake(1);G.freeze(.1,true);B.sx=B.x;B.sz=B.z;S.step={B,t:0,x:w.x+dx/l*1.4,z:w.z+dz/l*1.4};});
    later(1.5,()=>{G.sound('rexRoar',B,1.6);G.sound('musBoss');say('The Old Girl');G.shake(.8);B.roar=1.3;});
    later(3,()=>{B.held=false;B.pc=3;B.cd=1.6;S.step=null;tune='musHunt';B.pushy=false;phase('hunt');S.sp=6;S.cool=1;hint();});}

  // ---------- first act: the lights are on, and the pens are empty ----------
  function start(cp){S.used=cp>=2?(G.stats.pens||[]).slice(0,cp-1):[];G.stats.pens=[...S.used];supplies();
    for(const k of S.used){if(k==='press'){M.slab.position.y=.5;S.sl=.5;}if(k==='lock'){for(const m of M.leaves)m.visible=false;W.remove(M.wall);}M.pens[k].doors(true);}
    if(cp>=1){dark();const q=p();q.x=M.office.x-1;q.z=M.office.z;q.yaw=Math.PI;if(cp>=3){queen(...(cells(16,26)[0]||[20,-20]));tune='musHunt';}else tune='musHunt';phase('hunt');S.sp=3;S.cool=1;hint();return;}
    lit(2.2,.03);give({icon:'go',text:'Find the kennel office',head:'Carrier Wide Awake, lower deck',sub:'Their hunters track your ships. Find out what they are',at:[M.desk.x,1.4,M.desk.z],label:'Office',reach:1.7,trail:true,onDone:reveal});
    const q=p(),L=M.cells.filter(([x,z])=>x<-3&&z>-2&&W.free(x,z)&&Math.hypot(x-q.x,z-q.z)>9).sort((a,b)=>Math.hypot(a[0]-q.x,a[1]-q.z)-Math.hypot(b[0]-q.x,b[1]-q.z)),[x,z]=L[0]||[-14,6],[u,v]=L[Math.min(5,L.length-1)]||[-9,12];
    ['trooper','hunter','trooper'].forEach(k=>G.spawn(k,x+rnd(-1.6,1.6),z+rnd(-1.6,1.6),{idle:true}));['trooper','trooper','hunter'].forEach(k=>G.spawn(k,u+rnd(-1.6,1.6),v+rnd(-1.6,1.6),{idle:true}));}
  // row by row the lamps go out towards you, and then the walls have eyes
  function reveal(){phase('reveal');G.orders.clear();const q=p(),O=M.office;q.inv=9;q.yaw=Math.PI;G.sound('shutdown',null,1.4);say('Every pen is open');for(const e of G.enemies)if(e.alive)e.gone=dist(e,q)>6;
    [...M.lamps].sort((a,b)=>dist(b,O)-dist(a,O)).forEach((o,i,A)=>later(1.1+i/A.length*2.2,()=>{if(i%5||dist(o,O)<14)M.light(o,0);if(i%2===0)G.sound('clank',o,.9);}));later(2,()=>lit(1.6,.01));later(3.2,()=>lit(1,0));
    const W2=W.props.filter(o=>o.t==='mwall'&&o.alive&&o.z<O.z-7&&Math.abs(o.x-O.x)<(O.z-o.z)*.75&&dist(o,O)<25).sort((a,b)=>dist(a,O)-dist(b,O)),T=[];for(const o of W2){if(T.length>=6)break;if(T.every(k=>dist(k,o)>2.6))T.push(o);}
    later(3.5,()=>{S.perch=T.map((o,i)=>{const e=G.spawn('raptor',o.x,o.z,{yaw:0});Object.assign(e,{x:o.x,z:o.z,y:4.5,held:true});e.yaw=Math.atan2(O.x-o.x,O.z-o.z);later(i*.3,()=>{G.sound('rapCall',e,1.2);fx.add(P.GLOW,e.x,7.2,e.z+.6,0,0,0,.7,.5,.1,8,.6,.3);});return e;});});
    let t=0;document.body.classList.add('cin');G.cin=(c,rdt)=>{t+=rdt;const k=clamp(t/3.4,0,1),e=k*k*(3-2*k),z=clamp((t-3.6)/2,0,1);c.position.set(O.x+1,lerp(6.4,6,e),O.z+lerp(4,2,e));c.fov=lerp(66,48,z);c.lookAt(O.x-1,lerp(3.4,4.6,z),O.z-14);if(t>6.3||S.ph!=='reveal'){G.cin=null;document.body.classList.remove('cin');G.camP.set(0,0,0);}};
    later(5.6,()=>{G.sound('rapPounce',null,1.2);say('They are out');});
    later(6.3,()=>{(S.perch||[]).forEach((e,i)=>later(i*1.3,()=>{e.held=false;}));q.inv=.8;phase('hunt');S.sp=9;S.cool=1;tune='musHunt';G.checkpoint(1);give({icon:'escape',text:'Hold them off',sub:'They circle behind you, shriek, then leap',time:9,survive:true,urgent:true,onDone:hint});});}

  // ---------- every frame ----------
  function prowl(dt){S.cool=(S.cool||0)-dt;if((S.sp=(S.sp??6)-dt)<0){S.sp=rnd(5,8)/(op.foes||1);if(raps().length<(alpha?.alive?2:4))for(let i=0;i<2;i++)hunter(8,19);}if((S.sup=(S.sup??30)-dt)<0){S.sup=34;supplies();}
    if(S.cool<0&&S.used.length<3)for(const q of open())if(dist(p(),q.bell)<1.6){ring(q);break;}}
  function update(dt){S.t+=dt;for(let i=Q.length-1;i>=0;i--)if((Q[i].t-=dt)<=0)Q.splice(i,1)[0].f();
    if(S.step){const s=S.step;s.t+=dt;const k=clamp(s.t/.5,0,1);s.B.x=lerp(s.B.sx,s.x,k);s.B.z=lerp(s.B.sz,s.z,k);s.B.vx=k<1?4:0;}
    if(alpha?.roar>0){alpha.roar-=dt;alpha.dn.jaw=.8;alpha.dn.neck=.9;alpha.dn.hp=-.3;alpha.dn.hot=true;}
    if(S.ph==='hunt')prowl(dt);else if(S.ph==='bell')bell(dt);else if(S.ph==='shut')shut(dt);else if(S.ph==='fate')doom(dt);
    for(const m of M.leaves)if(m.userData.v){const v=m.userData.v;m.position.x+=v[0]*dt;m.position.y+=v[1]*dt;m.position.z+=v[2]*dt;m.rotation.z-=dt*1.3;if(m.position.x>150){m.userData.v=null;m.visible=false;}}}
  return{S,start,update,present:torch,dispose(){U.uAmb.value.copy(amb);U.uFog.value.copy(fog);G.tough=null;},get boss(){return alpha;},get music(){return tune;},M,hint,ring,slam,fate,rise,inside,enough,raps};}

export default {map:(w,op)=>map(w,{...op,seed:7}),same:true,script,load:async G=>{await loadDinos(G);loadAlpha(G);},arrive:{},sounds:/^(rap|rex[SRJ]|wallFall|crusher|tankBurst|coolantGo|airlockGo|airRush|trap|gateOpen|musHunt|breakerOn|shutdown)/,
  won:'The kennels are empty',lost:'Eaten',pay:['Pack destroyed',1100],feat:G=>['Raptors penned',Math.min(1,(G.stats.penned||0)/14)],opening:'Something lives down here'};
