// Bank heist, the story: fight into the bank, crack three locks, open the vault, take the star, and burn a way out with it.
// Phases in order: hall, lock1, lock2, lock3, door, vault, grab, lockin, mint, lane, lane2, boss, out, end. Checkpoints: 1 lock hall, 2 vault open, 3 gallery, 4 getaway bay.
import * as THREE from '../vendor/three.module.min.js';
import {clamp,damp,rnd,pick,smooth} from './util.js';
import {P} from './fx.js';
import {Geo} from './geo.js';
import {U} from './gfx.js';
import {Star,Melt} from './star.js';
import {WALLS,DOOR,VC,LOCKS,AU} from './heist.js';
const HP=Math.PI/2,MT=[.4,.5,0],DK=[.7,.5,0],CH=[.95,.25,0],GD=[1,.3,0],GL=g=>[0,.5,g],BITS=[0xe0a83a,0xc08a28,0xf0c058];
const v=new THREE.Vector3(),tmp=new THREE.Vector3(),mix=(o,m=1)=>{const L=[];for(const k in o)for(let i=0;i<Math.round(o[k]*m);i++)L.push(k);return L.sort(()=>Math.random()-.5);},ease=k=>{k=clamp(k,0,1);return k*k*(3-2*k);};

// a pin in the first lock: it rides round on the wheel and has to be shot out
class Pin{constructor(G,i,L){this.G=G;this.i=i;this.L=L;this.t='pin';this.n='Lock pin';this.h=[.42,.42,.42];this.alive=true;this.fixed=true;this.hp=this.max=105*G.diff.hp;this.def={hp:105,h:this.h,pts:90000,deb:0};this.x=L[0];this.y=4.2;this.z=L[1];const W=G.world;this.c=W.solid(0,0,0,0,0,0,{prop:this,nonav:true});W.props.push(this);
    this.m=new THREE.Mesh(new Geo(.6).cyl(0,0,0,.42,.42,.7,0xff5a18,GL(2.4),{rx:HP,s:16}).ring(0,0,.3,.46,.09,AU,GD,{s:18}).cyl(0,0,.36,.2,.2,.1,0xfff0c0,GL(4),{rx:HP,s:12}).build(),W.mHull);W.scene.add(this.m);}
  move(a){if(!this.alive)return;const W=this.G.world,r=2.45;this.x=this.L[0]+Math.cos(a)*r;this.y=4.2+Math.sin(a)*r;W.remove(this.c);Object.assign(this.c,{x0:this.x-.45,x1:this.x+.45,y0:this.y-.45,y1:this.y+.45,z0:this.z-.5,z1:this.z+.5,on:true});W.link(this.c,1);this.m.position.set(this.x,this.y,this.z);}
  hurt(d){if(!this.alive)return;this.hp-=d;this.m.scale.setScalar(1.15);if(this.hp>0){this.G.fx.sparks(this.x,this.y,this.z,0,.2,1,5,[1,.6,.2],7);return;}this.kill();}
  kill(quiet){if(!this.alive)return;this.alive=false;const G=this.G,W=G.world;W.remove(this.c);W.props.splice(W.props.indexOf(this),1);this.m.visible=false;if(quiet)return;G.explode(this.x,this.y,this.z+.6,2.2,20,[1,.6,.2],null,true);for(let i=0;i<9;i++)W.chunk(this.x,this.y,this.z+.5,rnd(-3,3),rnd(0,5),rnd(2,8),rnd(.12,.3),pick(BITS),i%2);this.dead?.();}}

// the cooling plant that keeps the mint's wall too cold to burn
class Plant{constructor(G,x,z,dead){this.G=G;this.x=x;this.y=1.7;this.z=z;this.h=[1.5,1.7,1];this.t='plant';this.n='Cooling plant';this.alive=true;this.fixed=true;this.hp=this.max=900*G.diff.hp;this.def={hp:900,h:this.h,pts:640000,deb:0};this.dead=dead;const W=G.world;this.c=W.solid(x-1.5,0,z-1,x+1.5,3.4,z+1,{prop:this});W.props.push(this);const g=new Geo(.6).box(0,.25,0,3,.5,2,0x2a2f33,DK,{b:.08}).box(0,2.9,0,2.8,.5,1.6,0x3a4246,MT,{b:.1}).box(0,1.5,.85,.7,.9,.2,0x1a1d20,DK,{b:.04}).box(0,1.6,.96,.5,.5,.02,0x7ae0ff,GL(2.4),{b:.01});for(const s of[-1,1]){g.cyl(s*.85,1.6,0,.6,.6,2.4,0xb8ccd4,MT,{s:22}).ring(s*.85,1,0,.62,.07,0x7ae0ff,GL(2.6),{rx:HP,s:24}).ring(s*.85,2.2,0,.62,.07,0x7ae0ff,GL(2.6),{rx:HP,s:24}).cyl(s*.85,3.3,0,.18,.18,.8,0x8c9498,CH,{s:12});}this.m=new THREE.Mesh(g.build(),W.mHull);this.m.position.set(x,0,z);this.m.castShadow=true;W.scene.add(this.m);}
  hurt(d){if(!this.alive)return;this.hp-=d;const G=this.G;if(this.hp>0){G.fx.sparks(this.x+rnd(-1,1),rnd(1,3),this.z+rnd(-.6,.6),0,.4,0,4,[.5,.9,1],6);if(Math.random()<.4)G.fx.add(P.SMOKE,this.x+rnd(-1,1),rnd(1,3),this.z,rnd(-2,2),1,rnd(-2,2),1.2,.3,1.2,.75,.9,1,.5,0,1);return;}this.kill();}
  kill(quiet){if(!this.alive)return;this.alive=false;const G=this.G,W=G.world;W.remove(this.c);W.props.splice(W.props.indexOf(this),1);this.m.visible=false;if(quiet)return;G.explode(this.x,1.6,this.z,6,150,[.5,.9,1],null,true);for(let i=0;i<40;i++)W.chunk(this.x+rnd(-1.4,1.4),rnd(.3,3),this.z+rnd(-1,1),rnd(-7,7),rnd(1,8),rnd(-7,7),rnd(.12,.5),i%3?0xbfe8f4:0x4a5256,i%3?2:0);for(const e of G.enemies)if(e.alive&&!e.boss&&Math.hypot(e.x-this.x,e.z-this.z)<7){e.ice=3;}this.dead?.();}}

// how far you got since the last checkpoint, kept when you retry: locks opened, in the mint, boss beaten
let locksOpen=0,inMint=false,bossDown=false;
export function heist(G,op){const W=G.world,S={ph:'hall',t:0,q:[],sp:0,cut:0},p=()=>G.player,Q=[],later=(t,f)=>Q.push({t,f}),O=G.orders,foes=op.foes||1,star=new Star(G,{onTake,onSlip:()=>say('It burned out of your hands')}),near=i=>W.drops[i];G.stats.star=0;
  const melt={};for(const k in WALLS)melt[k]=new Melt(G,{...WALLS[k],onHit:()=>hitWall(k),onOpen:()=>opened(k),onWarm:()=>{say('Hotter');O.cur?.set?.({sub:'Carry it longer. It gets hotter'});}});
  Object.assign(melt.hall.o,{chilled:true,room:W.areas[3],side:1,onCold:()=>{if(S.ph==='mint'&&S.cold!==1){S.cold=1;say('The wall is frozen');}}});melt.mid.o.need=1.15;melt.out.o.need=1.5;
  const live=()=>G.enemies.filter(e=>!e.gone).length,fit=()=>G.enemies.filter(e=>e.alive).length,say=t=>G.say(t);
  const far=(i,m=6)=>{const L=near(i).filter(([x,z])=>Math.hypot(x-p().x,z-p().z)>m);return pick(L.length?L:near(i));},drop=(k,i,o)=>{const[x,z]=far(i);return G.spawn(k,x+rnd(-1,1),z+rnd(-1,1),{drop:9+rnd(3),...o});};
  const idle=(i,L)=>{const D=[...near(i)].sort(()=>Math.random()-.5);return L.map((k,n)=>{const[x,z]=D[n%D.length];return G.spawn(k,x+rnd(-1.2,1.2),z+rnd(-1.2,1.2),{idle:true,yaw:rnd(6.28)});});};
  const wave=(i,cap,n=2,drop_)=>{if(S.q.length&&S.sp<0&&live()<cap){S.sp=live()<5?rnd(.4,.9):rnd(1.1,2);for(let k=0;k<n&&S.q.length;k++)drop(S.q.pop(),i,drop_);}};
  const gold=(x,y,z,n,s=6)=>{for(let i=0;i<n;i++)W.chunk(x+rnd(-1,1),y,z+rnd(-1,1),rnd(-s,s),rnd(1,s*1.3),rnd(-s,s),rnd(.12,.34),pick(BITS),i%2);};
  // bullion: every guard is carrying some, and the crates are full of it. Walk near and it jumps to you; 220 bars and the robot is gold plated
  const K0=G.constructor.prototype,bars=[],FULL=220;let got=0,plate_=0;
  const spill=(x,y,z,n)=>{for(let i=0;i<n;i++){const b=W.chunk(x+rnd(-.5,.5),y+rnd(.4),z+rnd(-.5,.5),rnd(-4,4),rnd(3,8),rnd(-4,4),rnd(.17,.27),pick(BITS),1);b.l=16;bars.push({b,w:b.w,t:.45+rnd(.25)});}while(bars.length>70)bars.shift();};
  G.kill=(e,...a)=>{const on=e.alive;K0.kill.call(G,e,...a);if(on&&!e.alive&&S.ph!=='end')spill(e.x,e.cy||1,e.z,e.boss?30:e.t.smash?9:4);};
  const wk=W.kill.bind(W);W.kill=(q,...a)=>{const on=q.alive&&/^(gold|safe|coin)$/.test(q.t);wk(q,...a);if(on&&!q.alive)spill(q.x,q.y,q.z,8);};
  const plated=()=>{if(got<FULL||plate_)return;plate_=1;const q=p();q.mod.armor*=.75;q.r.tint=[1.9,1.25,.42];say('Gold plated');G.sound('goal');G.fx.add(P.RING,q.x,.3,q.z,0,0,0,.6,.5,5,8,5,1.5,1);};
  const loot=dt=>{const q=p();for(let i=bars.length-1;i>=0;i--){const o=bars[i],b=o.b;if(!b.on||b.w!==o.w){bars.splice(i,1);continue;}if((o.t-=dt)>0||!q.alive)continue;const dx=q.x-b.x,dy=q.y+1.1-b.y,dz=q.z-b.z,l=Math.hypot(dx,dy,dz);if(l>6)continue;
      if(l<.9){b.on=false;bars.splice(i,1);got++;G.stats.gold=got;G.fx.add(P.GLOW,b.x,b.y,b.z,0,1,0,.16,.35,.05,8,5,1.2);if((S.lk=(S.lk||0)-1)<0){S.lk=3;G.sound('pick',null,.35);}if(S.bag?.on)S.bag.set({count:`${Math.min(got,FULL)} of ${FULL}`,progress:got/FULL});continue;}
      const s=Math.min(18,5+(6-l)*3);b.rest=false;b.vx=dx/l*s;b.vy=dy/l*s;b.vz=dz/l*s;}};
  const phase=ph=>{S.ph=ph;S.t=0;S.sp=0;},ammo=(x,z)=>{G.pickup('ammo',x,z);G.pickup('hp',x+1.3,z+.4);};
  const purge=()=>G.enemies.forEach((e,k)=>{if(e.alive)later(.2+k*.1,()=>e.alive&&G.kill(e,rnd(-4,4),5,rnd(-4,4),'hack'));});
  // a short film: fn(camera,seconds so far). Space skips it
  const film=(len,fn,end)=>{let t=0;document.body.classList.add('cin');S.film=true;const stop=()=>{if(!S.film)return;S.film=false;G.cin=null;S.skip=null;document.body.classList.remove('cin');G.camP.set(0,0,0);end?.();};S.skip=stop;G.cin=(c,rdt)=>{t+=rdt;if(t>=len)return stop();fn(c,t,rdt);};};

  // ---- the first lock: pins on a turning wheel ----
  const plate=s=>{const m=new THREE.Mesh(new Geo(.5).cyl(0,0,0,3.25,3.25,.35,0x4c5456,MT,{rx:HP,s:48}).ring(0,0,s*.2,3,.12,AU,GD,{s:48}).ring(0,0,s*.2,1.75,.1,AU,GD,{s:40}).cyl(0,0,s*.3,1.15,1.35,.5,0xa87622,GD,{rx:s*HP,s:28}).cyl(0,0,s*.58,.7,.7,.12,0x1a1d20,DK,{rx:HP,s:24}).build(),W.mHull),g=new THREE.Group();g.add(m);const k=new Geo(.5);for(let i=0;i<16;i++){const a=i*.3927;k.box(Math.cos(a)*3.15,Math.sin(a)*3.15,s*.12,.55,.5,.4,0x3a4246,MT,{rz:a,b:.05});}for(let i=0;i<3;i++){const a=i*2.094;k.box(Math.cos(a)*.95,Math.sin(a)*.95,s*.5,1.9,.26,.2,AU,GD,{rz:a,b:.06});}const q=new THREE.Mesh(k.build(),W.mHull);g.add(q);W.scene.add(g);return g;};
  const wheel=[plate(1),plate(-1)];wheel[0].position.set(LOCKS[0][0],4.2,-19.95);wheel[1].position.set(LOCKS[1][0],4.2,19.95);const pins=[];for(let i=0;i<6;i++)pins.push(new Pin(G,i,[LOCKS[0][0],-19.5]));
  // the second lock: a cutting beam that only works while the robot holds the button down
  const cutter=new THREE.Mesh(new Geo(.5).box(0,.55,0,1.3,1.1,.8,0x3a4246,MT,{b:.1}).box(0,1.25,.1,1,.2,.7,0x1a1d20,DK,{b:.04,rx:-.4}).box(0,1.33,.06,.8,.04,.45,0x50ffa0,GL(1.6),{b:.01,rx:-.4}).cyl(0,1.6,-.5,.14,.2,1.2,0x9aa0a4,CH,{rx:HP,s:12}).build(),W.mHull);cutter.position.set(66,0,13.6);cutter.rotation.y=Math.PI;W.scene.add(cutter);W.solid(65.35,0,13.2,66.65,1.4,14,{});
  const lockDone=(n,x,z)=>{locksOpen=n;G.sound('lockOpen');G.sound('vaultOpen',null,.8);G.shake(.8);G.freeze(.12,1);const D=W.vdoor;S.leak=n/3;say(['','First lock open','Second lock open','Third lock open'][n]);G.fx.blast(x,4,z,3.5,[1,.7,.25]);for(let i=0;i<3;i++)later(.25+i*.22,()=>{const X=72+i*6;G.fx.sparks(X,5.8,z>0?20:-20,0,-.4,-Math.sign(z),24,[1,.7,.3],8);G.shake(.3);});later(1,()=>{G.sound('lockTurn');G.fx.sparks(DOOR.x-1,DOOR.y+4.5,0,-1,.3,0,50,[1,.8,.4],10);S.spinV=7;});};

  const ICON={};
  const order=(o)=>O.give(o);
  function startLock1(){phase('lock1');S.q=mix({trooper:9,hunter:3,reaper:3,crusher:1},foes);order({icon:'break',head:'Lock 1 of 3',text:'Shoot the pins out of the wheel',kill:pins,label:'Lock pin'});}
  function startLock2(){phase('lock2');S.hold=0;S.q=mix({trooper:10,hunter:4,reaper:4,grinder:2,crusher:1,heavy:1},foes);order({icon:'hold',head:'Lock 2 of 3',text:'Hold the cutter on the lock',sub:'Stay beside it',at:[66,1.2,12.4],label:'Cutter'});G.pickup('ammo',64,11);G.pickup('hp',68,11);}
  function startLock3(){phase('lock3');G.pickup('hp',72,6);G.pickup('ammo',74,-6);S.q=mix({trooper:5,hunter:2,reaper:3},foes);G.alarm=true;G.sound('alarm');say('The vault keeper');later(1.4,()=>{const e=G.boss=G.spawn('foreman',86,1,{drop:12,hp:.85*(op.bossHp||1)});S.keeper=e;G.intro(e);later(2.3,()=>e.alive&&order({icon:'kill',urgent:true,head:'Lock 3 of 3',text:'Take the key from the vault keeper',sub:'Hit the fuel tank on its back',kill:e}));});}

  // ---- the door opens ----
  function openDoor(quick){const D=W.vdoor;if(quick){D.bolt=D.pull=D.turn=1;D.leak=1;D.glow=.55;D.spin=40;D.set(true);return;}
    phase('door');O.clear();purge();G.alarm=false;G.boss=null;p().hp=Math.max(p().hp,70);star.put(VC[0],4.9,VC[1],1.15);star.glow=70;const q=p();q.x=84.5;q.z=-.4;q.y=0;q.yaw=HP;q.vx=q.vz=0;let said=0,c2=0;
    film(11.6,(c,t,rdt)=>{D.leak=1;S.spinV=0;D.spin+=rdt*(t<3?ease(t/1.2)*6:Math.max(0,6-(t-3)*6));D.bolt=ease((t-2.5)/1);if(t>2.5&&!S.b1){S.b1=1;G.sound('vaultDoor');G.shake(.6);}if(t>3.5&&!S.b2){S.b2=1;G.sound('hullGroan');G.shake(.5);for(let i=0;i<26;i++){const a=i*.2417;G.fx.add(P.SMOKE,DOOR.x-1.2,Math.max(.1,DOOR.y+Math.sin(a)*5),Math.cos(a)*5,rnd(-7,-3),rnd(-.5,.5),Math.cos(a)*2,rnd(1,2.2),.4,2,.6,.55,.48,.4,0,1.5);}}
        D.pull=ease((t-3.6)/1.5);D.turn=ease((t-5)/3.6);if(t>5.4&&!c2){c2=1;G.sound('bossIntro');D.set(true);}if(t>5&&Math.random()<rdt*20)G.fx.add(P.GLOW,DOOR.x-rnd(1,14),rnd(.5,8),rnd(-5,5),rnd(-2,-.5),rnd(-.2,.5),rnd(-.3,.3),rnd(1,2.4),.05,.02,5,2.6,.7,.9);
        // low in front of the door, then past it and up to what was inside
        const a=ease((t-5.6)/5.6);if(t<2.6)c.position.set(84.5-t*.5,2.2+t*.2,-3.2+t*.3),c.lookAt(93.5,4.7,-.4);else{const k=ease((t-2.6)/2.8);c.position.set(81-k*1.4+a*19,1.3+a*1.3,2.9-k*1.5-a*1.4);c.lookAt(94+a*18,4.9,-.5*(1-a));}c.fov=t<2.6?48:70-a*22;if(!said&&t>8.6){said=1;say('A captured star');}},
      ()=>{D.bolt=D.pull=D.turn=D.leak=1;D.set(true);q.yaw=HP;q.pitch=0;q.x=84.5;q.z=0;G.calm=true;G.checkpoint(2);toVault();});}
  function toVault(){phase('vault');ammo(90,2.6);G.pickup('nade',90,-2);order({icon:'grab',text:'Take the star',at:[VC[0],1.4,VC[1]],label:'The star',trail:true});}

  // ---- picking it up, and the trap ----
  function grab(){phase('grab');O.clear();const q=p(),x0=star.x,y0=star.y,z0=star.z,a0=Math.atan2(q.x-VC[0],q.z-VC[1]);G.sound('spotted');let lit=false;q.vx=q.vz=0;q.yaw=a0+Math.PI;
    film(5.2,(c,t,rdt)=>{const k=ease((t-1.2)/1.5);W.ringK=1+t*5;W.rings.forEach((m,i)=>m.scale.setScalar(Math.max(.01,1-k*1.02)));star.seat(v);star.x=x0+(v.x-x0)*k;star.z=z0+(v.z-z0)*k;star.y=y0+(v.y-y0)*k+Math.sin(k*3.14)*.8;star.size=1.15+(.4-1.15)*k;star.glow=70-44*k;
        if(k>0&&!lit){lit=true;G.sound('starBurn');W.grid.set(W.starLight,.25);G.shake(.8);W.ringK=0;gold(VC[0],3,VC[1],50,9);for(let i=0;i<40;i++){const a=rnd(6.28),s=rnd(5,14);G.fx.add(P.GLOW,x0,y0,z0,Math.cos(a)*s,rnd(-3,6),Math.sin(a)*s,rnd(.4,1),.2,.03,9,4,1.2,1,4);}}
        if(t>2.7&&star.mode!=='held')star.take();if(t>2.9&&!S.sl){S.sl=1;G.alarm=true;G.sound('alarm');}
        if(t<3.1){const a=a0+.5+t*.25;c.position.set(q.x+Math.sin(a)*(3.6+k),1.2+k*.5,q.z+Math.cos(a)*(3.6+k));c.lookAt(VC[0]+(q.x-VC[0])*(.35+k*.6),2.9-k*.9,VC[1]+(q.z-VC[1])*(.35+k*.6));c.fov=58;}
        else{const D=W.vdoor;c.position.set(104.5,2.2,2.4);c.lookAt(94,4,-.3);c.fov=60;D.turn=1-clamp((t-3.2)/.75,0,1)**2;D.pull=clamp(1-(t-3.9)/.3,0,1);if(t>4.15&&!S.sl2){S.sl2=1;shut();}}},
      ()=>{if(star.mode!=='held')star.take();star.glow=undefined;W.ringK=0;if(!S.sl2)shut();W.grid.set(W.starLight,.25);q.yaw=-HP;q.pitch=0;lockin();});}
  function shut(){const D=W.vdoor;D.turn=D.pull=D.bolt=D.leak=0;D.set(false);G.sound('vaultDoor');G.sound('slam',null,1.4);G.shake(1);G.fx.smoke(96,1,0,14,2.4,.3);}
  function lockin(){phase('lockin');G.calm=false;G.alarm=true;later(6,()=>G.alarm=false);S.taught=false;order({icon:'warn',urgent:true,head:'They have locked you in',text:'Throw the star at them',sub:'Space to throw. Walk over it to pick it up'});O.gauge('Star cage',()=>1-clamp(star.heat,0,1));
    [[101,-4],[101,0],[101,4],[103,-7],[103,7],[99.5,-1.8]].forEach(([x,z],i)=>later(.3+i*.16,()=>G.spawn(i===5?'hunter':'trooper',x,z,{drop:9})));S.q=mix({trooper:5,reaper:3,crusher:1},foes);}
  const wallOrder=(k,text,sub)=>{const o=WALLS[k];for(const n in melt)melt[n].mark(n===k);S.wall=k;order({icon:'break',text,sub,at:()=>{const q=p();return star.mode==='held'||star.mode==='fly'?[o.x+(o.ax?Math.sign(q.x-o.x)*1.2:0),1.6,o.z+(o.ax?0:Math.sign(q.z-o.z)*1.2)]:[star.x,star.y,star.z];},label:star.mode==='held'?'Burn through':'The star',trail:true});};
  function hitWall(k){if(S.wall===k)O.cur?.set?.({sub:'Burning through'});if(k==='mint'&&S.ph==='lockin')say('It melts anything');}
  function opened(k){for(const n in melt)melt[n].mark(false);if(S.wall===k)S.wall=null;const w=WALLS[k];
    if(k==='mint'){inMint=true;mint();}
    else if(k==='hall'){S.q=[];for(const e of G.enemies)if(e.alive&&!e.boss&&e.x>100)later(rnd(.5,3),()=>e.alive&&e.x>98&&G.kill(e,0,4,0,'hack'));G.checkpoint(3);lane();}
    else if(k==='mid'){if(S.ph!=='lane')return;lane2();}
    else if(k==='out')end();}
  function mint(){phase('mint');S.q=mix({trooper:9,hunter:3,reaper:3,crusher:1,wasp:1},foes);for(let i=0;i<4;i++)drop(pick(['trooper','trooper','hunter']),3);ammo(112,20);ammo(118,34);later(1.2,()=>say('The next wall is frozen'));order({icon:'break',head:'The mint',text:'Wreck the cooling plant',sub:'Mind the presses',kill:S.plant});}
  // ---- the gallery: a line of shields, and something round to throw at them ----
  const line=(x,n,kinds)=>{for(let i=0;i<n;i++){const e=G.spawn(pick(kinds),x+rnd(-.3,.3),34+(i-(n-1)/2)*1.45,{yaw:HP});e.cd=rnd(1,2);e.state='fight';}};
  function lane(){phase('lane');ammo(91,31);say('Bowl them over');line(76.5,5,['trooper']);line(79.3,4,['trooper','hunter']);line(74.3,4,['trooper']);S.q=mix({grinder:2,reaper:5,trooper:7,hunter:2},foes);wallOrder('mid','Clear the gallery','Roll the star down the middle');}
  function lane2(){phase('lane2');line(56,5,['trooper']);line(53.5,5,['trooper','hunter']);line(60,3,['reaper']);later(2.5,()=>{G.spawn('heavy',55,32);G.spawn('crusher',57,36);});S.q=mix({reaper:4,trooper:8,hunter:3,grinder:1},foes);S.knock=0;ammo(70,37);order({icon:'kill',text:'Push on to the getaway bay',sub:'One wall left',at:[51,1.6,34],label:'Getaway bay'});}
  function bossIn(){phase('boss');S.wall=null;O.clear();O.gauge('Star cage',()=>1-clamp(star.heat,0,1));const e=G.boss=G.spawn('dread',40,34,{yaw:HP,hp:.9*(op.bossHp||1)});S.dread=e;melt.bay.hit();G.sound('boomBig');G.shake(1);later(1.9,()=>{G.intro(e);if(G.fin)Object.assign(G.fin,{a:-HP+.75,r:12,y:4});});later(4.2,()=>e.alive&&order({icon:'kill',urgent:true,text:'Destroy the Dreadnought',sub:'Nothing hurts it like the star',kill:e}));G.checkpoint(4);}
  function toOut(){phase('out');G.alarm=true;later(5,()=>G.alarm=false);ammo(20,42);S.q=mix({trooper:5,reaper:3,hunter:2},foes);say('Open the bay door');wallOrder('out','Burn through the outer door','Then hold on to the star');}

  // ---- out into space ----
  function end(){if(S.ph==='end')return;phase('end');O.clear();O.gauge();G.slowOn=false;G.boss=null;G.alarm=false;G.sound('airRush');G.sound('windowDive');const q=p();star.put(0,0,0,.4);star.take();for(const e of G.enemies)if(e.alive){e.out=true;e.vx=-9;e.vz=(44-e.z)*.3;}for(const b of[...G.parts]){b.vx-=14;b.rest=false;}
    W.vents.push({x:3,y:2.6,z:44,nx:-1,nz:0,t:3,wx:3,wz:44,sh:new THREE.Object3D()});const x0=q.x,y0=q.y,z0=q.z,X=W.outside;let cut=false,n=0;S.sun={c:U.uSunC.value.clone(),a:U.uAmb.value.clone(),d:U.uSunD.value.clone(),f:U.uFog.value.w,v:G.skyG.ships.visible};
    film(15,(c,t,rdt)=>{q.inv=1;q.pitch=0;q.aim.set(-1,.1,0);q.lostT=0;
        if(t<1.9){const k=ease(t/1.9)**1.6;q.x=x0+(2-x0)*k;q.y=y0+(2-y0)*k+Math.sin(k*3.1)*.6;q.z=z0+(44-z0)*ease(t/1.5);q.yaw=-HP;c.position.set(Math.max(6.5,q.x+5.2*(1-k*.4)),q.y+2.7,q.z+1.7);c.lookAt(q.x-6,q.y+1.2,q.z-.2);c.fov=72;if(Math.random()<rdt*60)G.fx.add(P.SMOKE,rnd(5,24),rnd(.3,6),rnd(34,54),-22,0,(44-q.z)*.2,.6,.4,1.2,.6,.62,.66,.3);return;}
        if(!cut){cut=true;X.grp.visible=true;for(const r of W.rooms){r.mesh.visible=false;}G.fx.zero=true;U.uSunC.value.setRGB(3.2,2.7,2.1);U.uSunD.value.set(-.5,.45,-.74).normalize();U.uAmb.value.set(.05,.06,.08);U.uLGR.value.x-=5000;U.uFog.value.w=.0004;G.skyG.ships.visible=false;G.shake(.6);}
        // the robot tumbles out holding the only light for a thousand miles
        const r=t-1.9,u=r<7?r:7+(r-7)*.45,w=ease((u-2.2)/4.6);q.x=-3-u*6.5;q.y=2+u*1.3;q.z=44-u*1.2-Math.max(0,u-1.6)**2*3;q.yaw=-HP+Math.sin(u*.5)*.5;q.vx=-9;q.tx=-1;q.tz=0;q.tilt=.55+Math.sin(u*.9)*.25;star.glow=50;
        // stay with the robot, and swing out until the whole ship is behind it
        const bx=-6-u*1.1-w*5,by=1.7+u*.3+w*3,bz=-4.6-u*.6-w*13;c.position.set(q.x+bx,q.y+by,q.z+bz);v.set(q.x+1,q.y+1,q.z).lerp(tmp.set(95,6,30),w*.8);c.lookAt(v);c.fov=54+w*4;
        // everything it touched on the way through is still burning
        if((n-=rdt)<0){n=r<5?rnd(.3,.6):rnd(.1,.25);const e=pick([[rnd(10,260),pick([-24,32,0,14]),-3],[rnd(20,250),42,rnd(10,60)]]);G.fx.burst(...e,rnd(5,r<5?10:20),[1,.5,.14],.5);if(r<11)G.sound('boom',null,.35);}
        if(r>7.4&&!S.big){S.big=1;G.sound('finalBlast');G.sound('hullGroan');for(const[x,y,z,r]of[[150,4,-4,60],[150,34,40,70],[138,-10,10,45],[84,4,-6,30]])G.fx.burst(x,y,z,r,[1,.6,.2],1.2);G.shake(.7);}if(r>7.5){const k=r-7.5;X.half[0].position.set(X.CUT-k*3.4,4-k*.7,40);X.half[0].rotation.z=-k*.026;X.half[0].rotation.y=k*.012;X.half[1].position.set(X.CUT+k*4.2,4+k*1,40+k*.8);X.half[1].rotation.z=k*.034;X.half[1].rotation.y=-k*.02;if(Math.random()<rdt*7)G.fx.burst(X.CUT+rnd(-9,9)*k,rnd(-20,26),rnd(-2,70),rnd(8,20),[1,.5,.14],.4);}if(r>10.8&&!S.won){S.won=true;G.win();}},()=>{if(!S.won){S.won=true;G.win();}S.stay=true;});S.skip=()=>{};
    const stop=G.cin;G.cin=(c,rdt)=>{stop(c,Math.min(rdt,.05));};}
  function onTake(){if(S.wall)O.cur?.set?.({label:'Burn through'});}

  const presses=dt=>{const q=p();for(const k of W.press){const o=k.y;k.t+=dt;const c=k.t%4.2,y=c<2.6?5:c<2.78?5-(c-2.6)/.18*4.9:c<3.3?.1:.1+(c-3.3)/.9*4.9;k.y=y;k.m.position.y=y;if(!k.m.parent)continue;if(c>2.1&&c<2.6&&Math.random()<dt*40)G.fx.sparks(k.x+rnd(-2,2),y,k.z+rnd(-2,2),0,-1,0,2);
      if(o>.4&&y<=.4){G.sound('slam',k);G.shake(.55,k);G.fx.smoke(k.x,.3,k.z,10,2.6,.3);G.fx.add(P.RING,k.x,.2,k.z,0,0,0,.4,1,5,5,3,1,.8);for(const e of G.enemies)if(e.alive&&!e.drop&&!e.boss&&Math.abs(e.x-k.x)<2.1+e.rad*.4&&Math.abs(e.z-k.z)<2.1+e.rad*.4){G.stats.press=(G.stats.press||0)+1;G.kill(e,0,3,0,'gun');if(!e.gone)G.shatter(e);}
        for(const b of[...W.props])if(b.alive&&!b.fixed&&Math.abs(b.x-k.x)<2.3&&Math.abs(b.z-k.z)<2.3)W.hurt(b,500,0,2,0);if(Math.abs(q.x-k.x)<2.4&&Math.abs(q.z-k.z)<2.4&&!(q.y>2)){q.hurt(46,k.x,k.z);const a=Math.atan2(q.x-k.x,q.z-k.z);q.x=k.x+Math.sin(a)*3.1;q.z=k.z+Math.cos(a)*3.1;q.vx=Math.sin(a)*8;q.vz=Math.cos(a)*8;}if(star.mode==='rest'&&Math.abs(star.x-k.x)<2.3&&Math.abs(star.z-k.z)<2.3){star.mode='fly';star.vx=rnd(-7,7)||5;star.vz=rnd(-7,7)||5;star.vy=5;}}}};

  // rooms joined by an opening can be seen from one another: the round door, and every hole the star makes
  const [A,B,V,M,F,F2,H]=W.areas,links=[[B,V,()=>W.vdoor.turn>0||S.ph==='grab'||W.roomAt(G.player.x,G.player.z)===V],[V,M,()=>melt.mint.on],[M,F,()=>melt.hall.on],[F,F2,()=>melt.mid.on],[F2,H,()=>melt.bay.on]],cull=W.cull.bind(W);
  W.cull=(x,z)=>{cull(x,z);const r=W.roomAt(x,z);for(const[a,b,f]of links)if((r===a||r===b)&&f())for(const q of[a,b])if(!q.vis){q.vis=q.mesh.visible=q.fm.visible=true;for(const k in W.sets)if(W.sets[k].room===q)W.sets[k].im.visible=true;}};
  return{S,star,melt,pins,get lit(){return star.mode==='held';},start(cp=0){S.stage=cp;got=G.stats.gold||0;if(got>=FULL)plated();else later(cp?3:14,()=>{S.bag=O.bonus({text:'Fill your pockets with gold',count:`${got} of ${FULL}`,until:()=>got>=FULL,onDone:plated});});if(!cp)locksOpen=0;if(cp<2)inMint=false;if(cp<4)bossDown=false;const q=p();
      if(cp)W.gate[0].locked=false;if(cp>=2)openDoor(true);
      if(cp>=1){q.give(2);q.give(3);}if(cp>=3){q.give(5);q.give(4);q.give(6);}
      if(cp<3){star.put(VC[0],4.9,VC[1],1.15);star.glow=70;}else{W.grid.set(W.starLight,.25);W.ringK=0;shutQuiet();melt.mint.hit(true);melt.hall.hit(true);star.take();O.gauge('Star cage',()=>1-clamp(star.heat,0,1));}
      if(cp<3)S.plant=new Plant(G,122,41,()=>{melt.hall.o.chilled=false;say('The wall is thawing');G.sound('coolantGo');later(.8,()=>S.ph==='mint'&&wallOrder('hall','Burn through to the gallery','Carry the star, or throw it ahead of you'));});else melt.hall.o.chilled=false;
      if(cp>=2)for(const k of pins)k.kill(true);
      if(cp===0){idle(0,['trooper','trooper','trooper','trooper','hunter','trooper','trooper','reaper']);S.q=mix({trooper:9,hunter:3,reaper:3,crusher:1,grinder:1},foes);G.pickup('gun',13,-3,2);G.pickup('gun',33,7,3);order({icon:'kill',head:'The Vault',text:'Clear the banking hall'});G.arrive();}
      else if(cp===1){q.x=52.5;q.z=0;q.yaw=HP;G.calm=false;locksIn();}
      else if(cp===2){q.x=86;q.z=2.5;q.yaw=HP;S.leak=1;if(!inMint)toVault();else{star.take();star.glow=undefined;W.ringK=0;shutQuiet();W.grid.set(W.starLight,.25);melt.mint.hit(true);G.calm=false;O.gauge('Star cage',()=>1-clamp(star.heat,0,1));q.x=112;q.z=13;q.yaw=0;mint();}}
      else if(cp===3){q.x=91.5;q.z=34;q.yaw=-HP;G.calm=false;lane();}
      else{q.x=52.5;q.z=34;q.yaw=-HP;G.calm=false;melt.mid.hit(true);if(bossDown){melt.bay.hit(true);q.x=42;toOut();}else bossIn();}},
    loops(){return star.mode==='off'?[]:[['starLoop',star,star.mode==='rig'?.9:1,1+star.heat*.35]];},
    key(c){if(S.film&&(c==='Space'||c==='Enter')){S.skip?.();return true;}if(c==='Space'&&star.mode==='held'&&!G.cin){if(star.throw())S.taught=true;return true;}return false;},
    update(dt){loot(dt);S.t+=dt;S.sp-=dt;for(let i=Q.length-1;i>=0;i--)if((Q[i].t-=dt)<=0)Q.splice(i,1)[0].f();const q=p(),n=live(),D=W.vdoor;presses(dt);star.update(dt);for(const k in melt)melt[k].update(dt);
      S.spinV=damp(S.spinV||0,0,1.2,dt);D.spin+=S.spinV*dt;if(!S.film&&!D.open&&S.leak!==undefined&&star.mode==='rig')D.leak=damp(D.leak,S.leak*(.75+.25*Math.sin(S.t*3)),2,dt);S.wa=(S.wa||0)+dt*(S.ph==='lock1'?.42:0);wheel[0].rotation.z=S.wa;pins.forEach((k,i)=>{k.move(S.wa+i*1.047);k.m.scale.setScalar(damp(k.m.scale.x,1,10,dt));});
      const mv=star.mode;
      // walking up to the wall with it works too
      if(mv==='held'&&S.wall&&!S.film&&!melt[S.wall].on){const o=WALLS[S.wall];if(Math.abs(o.ax?q.x-o.x:q.z-o.z)<1.25&&Math.abs(o.ax?q.z-o.z:q.x-o.x)<o.rx){S.press=(S.press||0)+dt;if(S.press>.7)melt[S.wall].hit();}else S.press=0;}
      if(mv==='held'&&star.heat>.85&&!S.hot&&S.ph!=='end'){S.hot=1;say('It is burning through. Throw it');G.sound('late');}if(star.heat<.4)S.hot=0;
      if(mv!=='held'&&star.away>7&&star.y>-1&&Math.hypot(star.x-q.x,star.z-q.z)>3&&!S.film&&(!W.free(star.x,star.z)&&!W.free(star.x+1,star.z)&&!W.free(star.x-1,star.z)||star.away>30)){star.home();}
      if(S.ph==='hall'){wave(0,11+Math.round(3*Math.min(1,S.t/25)),S.t<12?1:2);const left=S.q.length+n;O.cur?.set&&O.cur.text==='Clear the banking hall'&&(O.cur.count!==left+' left')&&O.cur.set({count:left+' left',progress:1-left/25});if(S.q.length===0&&!S.cap&&n<5){S.cap=1;G.alarm=true;G.sound('alarm');say('Armoured guards');drop('heavy',0);drop('crusher',0);later(1,()=>drop('heavy',0));S.cw=2;}
        if(S.cap&&!S.q.length&&(S.cw-=dt)<0&&fit()<1){phase('go');G.alarm=false;W.gate[0].locked=false;W.gate[0].hold=true;G.sound('gateOpen');ammo(34,1);G.calm=true;order({icon:'go',head:'Banking hall cleared',text:'Get to the vault door',at:[54,1.5,0],label:'Lock hall'});}}
      else if(S.ph==='go'){if(q.x>51){G.checkpoint(1);locksIn();}}
      else if(S.ph==='lock1'){if(S.t>2)wave(1,13,2);if(!pins.some(k=>k.alive)){lockDone(1,...LOCKS[0]);startBreak(startLock2);}}
      else if(S.ph==='lock2'){wave(1,14,2);if(!S.q.length&&S.sp<-6)S.q=mix({trooper:3,reaper:1,hunter:1});const on=Math.hypot(q.x-66,q.z-12.4)<3.2&&q.alive;S.hold=Math.min(1,S.hold+(on?dt/22:-dt/70));S.hold=Math.max(0,S.hold);wheel[1].rotation.z-=dt*(on?2.6:.1);if((S.ot=(S.ot||0)-dt)<0){S.ot=.25;O.cur?.set({progress:S.hold,count:on?Math.round(S.hold*100)+'%':'Get back to it'});}
        if(on){const k=.8+Math.random()*.4;G.fx.streak(66,2.9,16.8,0,2.2,5.6,.09*k,7,4,1.5);G.fx.streak(66,2.9,16.8,0,2.2,5.6,.3*k,2.6,.9,.2,.5);if(Math.random()<dt*40){G.fx.sparks(66,4.2,19.4,rnd(-.3,.3),.2,-1,4,[1,.7,.3],9);G.fx.add(P.GLOW,66,4.2,19.4,0,0,0,.08,.9,.4,8,4,1.4);}if((S.ct=(S.ct||0)-dt)<0){S.ct=.35;G.fx.light(66,4,18,0xffa040,26,.4,12);}if((S.ls=(S.ls||0)-dt)<0){S.ls=2.4;G.sound('lockTurn',{x:66,z:19},.8);}}
        if(S.hold>=1){lockDone(2,...LOCKS[1]);startBreak(startLock3);}}
      else if(S.ph==='break'){if(S.t>S.bt)S.nx();}
      else if(S.ph==='lock3'){if(S.t>12)wave(1,6,1);const e=S.keeper;if(e&&!e.alive&&!S.key){S.key=1;S.q=[];purge();}if(S.key&&e.gone){if(!S.fin3){S.fin3=1;lockDone(3,86,0);S.t=0;}if(S.t>2.2)openDoor();}}
      else if(S.ph==='vault'){if(Math.random()<dt*14)G.fx.add(P.GLOW,VC[0]+rnd(-14,14),rnd(.3,7),rnd(-13,13),rnd(-.2,.2),rnd(.1,.5),rnd(-.2,.2),rnd(1.5,3),.035,.015,4,2.3,.7,.8);if(Math.hypot(q.x-VC[0],q.z-VC[1])<5.2&&!S.film)grab();}
      else if(S.ph==='lockin'){if(S.t>6)wave(2,9,2);if(!S.w1&&(G.stats.star>=3||S.t>24&&S.taught||!fit())&&!S.q.length&&fit()<4&&S.t>7){S.w1=1;wallOrder('mint','Throw it at the wall','The door is shut. Make your own');}}
      else if(S.ph==='mint'){if(S.t>4)wave(3,10,2);}
      else if(S.ph==='lane'){if(S.t>5&&S.q.length&&S.sp<0&&n<12){S.sp=rnd(1,2.2);const k=S.q.pop();G.spawn(k,rnd(74,77),rnd(30,38),{drop:6});}}
      else if(S.ph==='lane2'){if(S.t>6&&S.q.length&&S.sp<0&&n<11){S.sp=rnd(1.2,2.4);G.spawn(S.q.pop(),rnd(52,58),rnd(30,38),{drop:6});}
        if(S.t>9&&(S.q.length<5&&q.x<63||fit()<3&&!S.q.length||S.t>40)){S.knock+=dt;const k=Math.floor(S.knock/1.1);if(k!==S.kn){S.kn=k;if(k<3){G.sound('slam',{x:50,z:34},1.4);G.shake(.5+k*.15);G.fx.smoke(51,1.5,34,9,2,.3);for(let i=0;i<10;i++)W.chunk(51,rnd(.5,3),rnd(31,37),rnd(1,6),rnd(0,3),rnd(-2,2),rnd(.1,.3),0x6a6f70,i%2);if(!k)say('Something is behind that wall');}else bossIn();}}}
      else if(S.ph==='boss'){const e=S.dread;if(S.t>8&&S.sp<0&&e.alive){S.sp=rnd(3.5,5.5)/G.diff.agg;if(n<5)drop(pick(['trooper','trooper','hunter','reaper','wasp']),6);if(Math.random()<.5)G.pickup(Math.random()<.5?'ammo':'hp',...far(6));}
        if(!e.alive&&!S.dd){S.dd=1;purge();}if(S.dd&&e.gone){G.boss=null;bossDown=true;toOut();}}
      else if(S.ph==='out'){if(S.t>3)wave(6,7,1);}},
    present(dt,rdt){star.present(dt);},
    dispose(){delete G.kill;star.dispose();for(const k in melt)melt[k].mat.dispose();if(S.sun){U.uSunC.value.copy(S.sun.c);U.uAmb.value.copy(S.sun.a);U.uSunD.value.copy(S.sun.d);U.uFog.value.w=S.sun.f;G.skyG.ships.visible=S.sun.v;G.fx.zero=false;}document.body.classList.remove('cin');}};
  function locksIn(){idle(1,['trooper','hunter','trooper','trooper','reaper','trooper']).forEach(e=>later(.5,()=>e.alert()));G.pickup('gun',56,3,5);G.pickup('gun',76,-16,4);const n=Math.min(2,locksOpen||0);S.leak=n/3;if(n)for(const k of pins)k.kill(true);[startLock1,startLock2,startLock3][n]();}
  function startBreak(f){phase('break');S.bt=3.2;S.nx=f;O.clear();}
  function shutQuiet(){const D=W.vdoor;D.turn=D.pull=D.bolt=D.leak=0;D.set(false);}}
