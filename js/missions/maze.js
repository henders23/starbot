// Mission: Labyrinth. The Lamplighter has gone dark. Something eight metres tall walks over the walls, and guns only slow it.
// Two different traps finish it: an engine block on a hoist, the shield relay overloaded, or the airlock with the doors blown off.
// The level is js/maze/map.js, the spider js/maze/spider.js. Progress kept over a retry: G.stats.traps, the traps already sprung.
import * as THREE from '../../vendor/three.module.min.js';
import {clamp,damp,lerp,rnd,pick} from '../util.js';
import {U} from '../gfx.js';
import {P} from '../fx.js';
import {map} from '../maze/map.js';
import {loadSpider} from '../maze/spider.js';
const AMB=[.052,.06,.072],NAME={lift:'engine block',lamp:'relay',lock:'airlock'};

function script(G,op){const W=G.world,M=W.maze,fx=G.fx,S={ph:'dark',t:0,stage:0,used:[]},Q=[],p=()=>G.player,later=(t,f)=>Q.push({t,f}),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),say=t=>G.say(t),give=o=>G.orders.give(o);
  const phase=n=>{S.ph=n;S.t=0;},near=()=>G.enemies.filter(e=>e.alive&&!e.boss).length;let boss=null,hunt=null;
  // ---- light: a lamp on the robot's shoulder, which becomes the spider's searchlight ----
  const amb=U.uAmb.value.clone(),fog=U.uFog.value.clone();U.uAmb.value.set(...AMB);U.uFog.value.set(.006,.008,.011,.017);
  const spot=new THREE.SpotLight(0xdfe8ff,70,30,.5,.55,1.25);W.scene.add(spot,spot.target);
  const cone=new THREE.Mesh(new THREE.ConeGeometry(4.4,15,20,1,true).translate(0,-7.5,0).rotateX(-Math.PI/2),M.beams[0].material.clone());cone.material.uniforms.c.value.set(0xffa070);cone.renderOrder=6;cone.visible=false;W.scene.add(cone);const a=new THREE.Vector3(),b=new THREE.Vector3();
  function torch(){const q=p(),B=boss,see=B?.alive&&!B.hidden&&B.y<8&&!B.dn.out&&S.lit;if(see){B.eye(a,1.3);b.set(B.px,.8,B.pz);if(B.hold&&!B.soft)b.set(q.x,.8,q.z);cone.visible=true;cone.position.copy(a);cone.lookAt(b);cone.material.uniforms.k.value=B.los?.13:.09;spot.color.set(B.los?0xff7a50:0xffc8a0);spot.intensity=190;spot.angle=.34;spot.distance=34;spot.position.copy(a);spot.target.position.copy(b);}
    else if(B&&(S.ph==='pin'||S.ph==='suck')){/* a work light for the cameras */cone.visible=false;spot.color.set(S.ph==='suck'?0xc8dcff:0xffdcb0);spot.intensity=S.ph==='suck'?1500:520;spot.angle=.6;spot.distance=46;spot.position.set(S.ph==='suck'?17:B.x+6,13,S.ph==='suck'?14.5:clamp(B.z+(B.z<0?8:-8),-26,26));spot.target.position.set(B.x,4,B.z);}
    else{cone.visible=false;spot.color.set(0xdfe8ff);spot.intensity=S.lit?16:75;spot.angle=.55;spot.distance=30;spot.position.set(q.x-Math.cos(q.yaw)*.4,q.y+1.9,q.z+Math.sin(q.yaw)*.4);spot.target.position.set(q.x+q.aim.x*9,q.y+1.3+q.aim.y*9,q.z+q.aim.z*9);}}
  const music=on=>{hunt=on?'musHunt':null;};
  // ---- lights on, row by row ----
  const lights=(fast)=>{S.lit=true;U.uAmb.value.set(.12,.13,.145);const L=[...M.lamps].sort((a,b)=>dist(a,M.cSwitch)-dist(b,M.cSwitch));L.forEach((o,i)=>{if(fast)M.light(o,1);else later(.25+Math.floor(i/3)*.24,()=>{M.light(o,1);if(i%3===0)G.sound('clank',o,1);});});M.beamK=.16;if(fast)S.reactor=true;else later(1.2,()=>{S.reactor=true;});};
  // ---- the spider ----
  const birth=(x,z,o={})=>{boss=G.spawn('widow',x,z,{idle:false,hp:op.bossHp||1,...o});boss.x=x;boss.z=z;G.boss=boss;boss.avoid=[[M.lamp.x,M.lamp.z,6.4]];boss.px=p().x;boss.pz=p().z;return boss;};
  const troop=(k,x,z,o)=>G.spawn(k,x,z,{drop:10,...o});
  const spots=(d0,d1)=>M.cells.filter(([x,z])=>{const d=Math.hypot(x-p().x,z-p().z);return d>d0&&d<d1&&W.free(x,z);});
  const gift=(t,x,z)=>{if(G.pick.filter(q=>Math.hypot(q.x-x,q.z-z)<1.5).length<1)G.pickup(t,x,z);};
  const supplies=()=>{for(const[k,x,z]of[['hp',-22,23],['ammo',-20,20],['ammo',19,-19],['hp',29,-24],['ammo',20,24.6],['nade',-27,20],['ammo',-6,-7.6],['hp',7.4,6.6]])gift(k,x,z);};

  // ---------- the traps ----------
  const T={lift:{at:M.freight,ready:true},lamp:{at:M.cLamp,state:'off',k:0},lock:{at:M.cBay,state:'off',k:0}};
  const free=k=>!S.used.includes(k),live=()=>S.ph==='hunt'&&boss?.alive&&!boss.hold;
  const marks=()=>['lift','lamp','lock'].filter(free).map(k=>{const q=T[k].at;return[q.x,k==='lift'?0:1.4,q.z];});
  const fuses=c=>{for(const q of M.fuses)if(q.alive){q.tint.set(c);W.place(q);}},clamps=c=>{for(const q of M.clamps){q.tint.set(c);W.place(q);}};
  // 1. the hoist
  M.onClamp=()=>{const t=T.lift;if(!t.ready||!S.lit||!free('lift')||t.fall)return;t.ready=false;t.fall=true;t.vy=0;clamps(0x181818);G.sound('liftDrop',M.freight,1.6);G.sound('trapGo',M.freight);fx.blast(M.load.position.x,13,M.load.position.z,1.6);W.remove(M.loadBox);G.shake(.3,M.freight);};
  function lift(dt){const t=T.lift,m=M.load,y0=11;if(t.fall){t.vy-=26*dt;m.position.y+=t.vy*dt;const B=boss,d=B?.alive&&!B.hidden&&B.y<2?dist(B,M.freight):99,hit=!t.hit&&d<5.2&&m.position.y<B.r.by+2.4&&S.ph==='hunt';if(hit){t.hit=true;sprung('lift');}
      const floor=t.hit?2.9:1.8;if(m.position.y<=floor){m.position.y=floor;t.fall=false;t.up=5;G.sound('slam',M.freight,1.8);G.sound('boomBig',M.freight,1.2);G.shake(1);fx.add(P.RING,M.freight.x,.2,M.freight.z,0,0,0,.6,1,11,4,2.4,1.2,1);for(let i=0;i<22;i++){const a=i*.286;fx.smoke(M.freight.x+Math.cos(a)*3,.3,M.freight.z+Math.sin(a)*3,1,2.2,.5);}
        for(const e of G.enemies)if(e.alive&&!e.boss&&dist(e,M.freight)<3.4)e.hurt(2000,0,0,0);for(const q of[...W.props])if(q.alive&&!q.armor&&q.y<5&&dist(q,M.freight)<3.3)W.hurt(q,999,(q.x-M.freight.x)*3,6,(q.z-M.freight.z)*3);const e=dist(p(),M.freight);if(e<3.2&&p().alive){p().hurt(55,M.freight.x,M.freight.z);p().vx+=(p().x-M.freight.x)*5;p().vz+=(p().z-M.freight.z)*5;}
        t.box=W.solid(M.freight.x-2.3,0,M.freight.z-2.3,M.freight.x+2.3,floor+1.5,M.freight.z+2.3,{});if(!t.hit&&S.ph==='hunt')say('Missed. The hoist is winding back up');}M.chain();M.chains.visible=!t.hit;}
    else if(t.up>0){t.up-=dt;if(t.up<=0&&t.box){if(!free('lift'))return;W.remove(t.box);t.box=null;}}
    else if(!t.ready&&free('lift')&&m.position.y<y0){m.position.y=Math.min(y0,m.position.y+dt*1.5);M.chain();if(Math.random()<dt*3)G.sound('clank',M.freight,.5);if(m.position.y>=y0){t.ready=true;M.loadBox.on=true;W.link(M.loadBox,1);clamps(0xffffff);G.sound('trapSet',M.freight);}}}
  // 2. the relay: charge it, get clear, shoot a fuse
  M.onFuse=()=>{const t=T.lamp;if(t.state!=='armed')return;t.state='cool';t.k=16;fuses(0x181818);const{x,z}=M.lamp;G.sound('trapGo',M.lamp,1.5);G.sound('boomBig',M.lamp,1.4);G.sound('zap',M.lamp,2);G.freeze(.12,true);G.shake(1);fx.add(P.RING,x,.3,z,0,0,0,.7,2,14,1.5,4,8,1);fx.light(x,9,z,0x80c8ff,420,.9,40);M.beamK=1;later(1.5,()=>M.beamK=.16);M.turnK=7;later(3,()=>M.turnK=.35);
    for(let i=0;i<46;i++)later(i*.025,()=>{const a=rnd(6.28),r=rnd(5,12.5);fx.bolt(x+Math.cos(a)*1.6,rnd(5,11),z+Math.sin(a)*1.6,x+Math.cos(a)*r,rnd(0,4.5),z+Math.sin(a)*r);});
    for(const e of G.enemies)if(e.alive&&!e.boss&&dist(e,M.lamp)<12)e.zap=3,e.hurt(260,0,8,0);const d=dist(p(),M.lamp);if(d<8.9&&p().alive){p().hurt(34,x,z);p().vx+=(p().x-x)/d*12;p().vz+=(p().z-z)/d*12;}
    if(live()&&dist(boss,M.lamp)<13&&boss.y<2)sprung('lamp');else if(live())say('Too far away. Charge it again');};
  function relay(dt){const t=T.lamp,{x,z}=M.lamp;if(!free('lamp')&&t.state==='off')return;
    if(t.state==='off'){if(S.ph==='hunt'&&dist(p(),M.cLamp)<1.5){t.state='charge';t.k=0;G.sound('trapSet',M.cLamp,1.4);G.sound('furnaceUp',M.lamp);say('Relay charging. It can hear that');}}
    else if(t.state==='charge'){t.k+=dt/6;M.turnK=.35+t.k*4;M.beamK=.16+t.k*.5;boss?.alive&&boss.noise(x,z+5,3);fuses(new THREE.Color(.1+t.k,.5*t.k,.15));if((t.n=(t.n||0)-dt)<0){t.n=.5-t.k*.35;G.sound('zap',M.lamp,.6);fx.bolt(x+rnd(-2,2),rnd(3,9),z+rnd(-2,2),x+rnd(-4,4),.2,z+rnd(-4,4));}if(t.k>=1){t.state='armed';t.k=26;fuses(0x70d8ff);G.sound('goal');say('Charged. Get out of the ring and shoot a fuse');}}
    else if(t.state==='armed'){t.k-=dt;boss?.alive&&!boss.los&&Math.random()<dt&&boss.noise(x,z,5);M.turnK=3;fuses(Math.sin(G.time*14)>0?0x70d8ff:0x3080c0);if(Math.random()<dt*9){const a=rnd(6.28);fx.bolt(x+Math.cos(a)*2,rnd(4,9),z+Math.sin(a)*2,x+Math.cos(a)*rnd(3,8),.1,z+Math.sin(a)*rnd(3,8));G.sound('zap',M.lamp,.5);}if(t.k<=0){t.state='cool';t.k=4;fuses(0x181818);M.turnK=.35;M.beamK=.16;say('The relay lost its charge');}}
    else if((t.k-=dt)<=0)t.state='off';}
  // 3. the airlock: the siren calls it, then both doors go
  function lock(dt){const t=T.lock,D=M.door;if(t.state==='off'){if(free('lock')&&S.ph==='hunt'&&dist(p(),M.cBay)<1.5){t.state='siren';t.k=7;t.wait=14;G.sound('trapSet',M.cBay,1.5);say('Airlock armed. Get behind a wall');if(live()&&!['leave','land','stagger','screech','blind'].includes(boss.act))boss.go('stalk');G.alarm=true;}}
    else if(t.state==='siren'){t.k-=dt;if(boss)boss.lure={x:25,z:21};if((t.n=(t.n||0)-dt)<0){t.n=t.k<3?.35:.8;G.sound('alarm',D,.9);fx.light(30,5,21,0xff4020,60,.3,22);}
      /* the charges wait a while for it to walk in */const due=t.k<=0&&(!live()||boss.x>19&&boss.z>13.5&&boss.y<2||(t.wait-=dt)<=0);if(due){t.state='open';t.k=7;M.shutter.visible=false;if(boss)boss.lure=null;G.alarm=false;G.sound('airlockGo',D,1.8);G.sound('boomBig',D,1.5);G.shake(1);G.freeze(.1,true);for(const m of M.leaves){fx.blast(32,2,m.userData.z,3);fx.blast(32,7,m.userData.z,3);m.userData.v=[rnd(26,34),rnd(1,6),rnd(-4,4)];}
        for(const z of[17,21,25])W.vents.push({x:33.6,z,nx:1,nz:0,t:6.6,wx:33,wz:z,y:-5,sh:new THREE.Object3D()});for(const q of[...W.props])if(q.alive&&!q.fixed&&q.x>14&&q.z>14){W.hurt(q,999,22,3,0);}
        if(live()&&boss.x>15&&boss.z>10&&boss.y<2)sprung('lock');else if(live())say('It was not in the bay');}}
    else if(t.state==='open'){t.k-=dt;if(Math.random()<dt*40)fx.add(P.SMOKE,rnd(14,31),rnd(.4,8),rnd(15,27),rnd(14,26),0,0,.7,.3,1.4,.6,.65,.7,.25);const q=p();if(q.alive&&q.x>29.5&&q.z>14.5&&(t.h=(t.h||0)-dt)<0){t.h=.4;q.hurt(5,33,21);}if(t.k<1.2){M.shutter.visible=true;M.shutter.position.y=Math.max(0,12*(t.k-.3)/.9);if(t.k<.3&&!t.shut){t.shut=true;G.sound('shutter',D,1.8);G.shake(.5,D);}}if(t.k<=0){t.state='cool';t.k=6;}}
    else if(t.state==='cool'&&(t.k-=dt)<=0&&free('lock')){t.state='off';t.shut=false;say('The airlock has sealed. It can be armed again');}
    for(const m of M.leaves)if(m.userData.v){const v=m.userData.v;m.position.x+=v[0]*dt;m.position.y+=v[1]*dt;m.position.z+=v[2]*dt;m.rotation.z-=dt*1.3;m.rotation.x+=dt*.7;if(m.position.x>150){m.userData.v=null;m.visible=false;}}}
  const hints=()=>{give({icon:'kill',text:S.used.length?'Finish it':'Trap the spider',head:'Guns only slow it down',sub:[free('lift')&&'Hoist: shoot a clamp while it is underneath',free('lamp')&&'Relay: charge it, leave the ring, shoot a fuse',free('lock')&&'Airlock: arm it, then hide'].filter(Boolean).slice(0,S.used.length?2:3).join('. '),at:marks(),count:S.used.length+' of 2 traps',trail:true});};

  // ---------- what happens when one works ----------
  function sprung(k){S.used.push(k);G.stats.traps=[...S.used];const B=boss,last=S.used.length>=2;if(B.carry){B.carry.fly=.5;B.carry=null;}B.hold=true;B.soft=false;B.los=false;B.bombs=[];B.dn.leg=null;B.dn.spin=0;B.vx=B.vz=0;G.freeze(.16,true);G.slowT=1.3;G.orders.clear();S.last=k;S.end=last;phase(k==='lock'?'suck':'pin');
    say({lift:'Flattened',lamp:'Lit up',lock:'Out you go'}[k]);watch(k,last);}
  // the camera steps back to show it
  function watch(k,last){const B=boss,t0=k==='lock'?last?6.6:4.4:last?6.2:3.4;let t=0;const q=p(),s=Math.atan2(q.x-B.x,q.z-B.z),ux=B.x-31,uz=B.z-21,ul=Math.hypot(ux,uz)||1,cx=clamp(B.x+ux/ul*10,-30,20),cz=clamp(B.z+uz/ul*10,-24,24);document.body.classList.add('cin');G.cin=(c,rdt)=>{t+=rdt;const w=s+t*.13,r=k==='lock'?13:k==='lift'?9.6:12.5;let x=B.x+Math.sin(w)*r,z=B.z+Math.cos(w)*r,y=k==='lift'?5.2:7.5;if(k==='lock'){x=cx;z=cz+t*.25;y=8;}else if(k==='lift'&&t>2.6){const o=clamp((t-2.6)/1.2,0,1)*3.6;x+=Math.sin(w)*o;z+=Math.cos(w)*o;y+=o*.7;}x=clamp(x,-31.5,31.2);z=clamp(z,-25.5,25.5);c.position.set(x,y,z);c.fov=62;c.lookAt(k==='lock'?Math.min(B.x,40):B.x,k==='lock'?lerp(4.5,5.5,clamp(t/3,0,1)):k==='lift'?2.7:4.2,k==='lock'?lerp(B.z,21,.5):B.z);if(t>t0){G.cin=null;document.body.classList.remove('cin');G.camP.set(0,0,0);}};}
  function pin(dt){const B=boss,d=B.dn,t=S.t,lamp=S.last==='lamp';d.fix=true;d.fast=true;d.flail=t<2.6;d.y=lamp?lerp(5.4,2.4,clamp(t/1.4,0,1)):2;d.out=Math.sin(t*31)>0;d.heat=2;d.mand=.5+.5*Math.sin(t*33);d.roll=lamp?.1*Math.sin(t*21):.12;d.pitch=.06*Math.sin(t*26);if(lamp)d.curl=.35*clamp(t-.4,0,1);
    if(!S.n){S.n=1;G.sound('spiderHurt',null,1.5);B.hp=S.end?B.max*.03:B.max*.5;for(let i=0;i<12;i++){const h=pick(B.hs).p;fx.blast(h.x,h.y,h.z,rnd(1.2,2.6),lamp?[.4,.8,1]:[1,.5,.14]);}}
    if(Math.random()<dt*(lamp?34:14)){const h=pick(B.hs).p;if(lamp)fx.bolt(M.lamp.x+rnd(-1,1),rnd(6,11),M.lamp.z+rnd(-1,1),h.x,h.y,h.z);fx.sparks(h.x,h.y,h.z,0,.5,0,10,lamp?[.5,.8,1]:[1,.6,.25],9);if(Math.random()<.4)G.sound(lamp?'zap':'clank',B);}if(Math.random()<dt*12){const h=pick(B.hs).p;fx.fire(h.x,h.y,h.z,.8);}
    if(t>(S.end?1.7:2.9)){S.n=0;S.end?finish():retreat();}}
  // dragged across the floor, clinging to the frame, and then gone
  function suck(dt){const B=boss,d=B.dn,t=S.t;if(!S.n){S.n=1;B.hp=S.end?B.max*.03:B.max*.5;G.sound('spiderWall',null,1.3);S.x0=B.x;S.z0=B.z;S.yaw=B.yaw;}d.fast=true;d.flail=true;d.mand=1;d.heat=1.5;
    const g=clamp(t/1.5,0,1),w=g*g;if(t<3){B.x=lerp(S.x0,30.4,w);B.z=lerp(S.z0,21,w);B.yaw=S.yaw+Math.sin(t*3)*.3*(1-g);d.y=lerp(5.5,4.7,g);d.roll=.12*Math.sin(t*9);if(t>1.15){d.fix=true;d.quick=true;d.leg={0:[32.2,1,15.3],1:[32.2,1.5,26.7],2:[32.2,8.6,16],3:[32.2,8.6,26],4:[32.2,5,15.2],5:[32.2,5,26.8],6:[28,0,18],7:[28,0,24]};if(!S.m){S.m=1;G.sound('slam',B,1.4);G.sound('hullGroan',null,1.3);G.shake(.8);}}if(Math.random()<dt*50){const s=pick([15.3,26.7]);fx.sparks(32,rnd(1,8),s,-1,0,0,6,[1,.7,.3],8);}G.shake(dt*2);}
    else{if(S.m<2){S.m=2;d.leg=null;G.sound('spiderHurt',null,1.6);G.shake(.9);S.v=6;}d.hang=1;d.kick=true;S.v+=40*dt;B.x+=S.v*dt;B.y+=dt*4;B.yaw+=dt*2.2;d.roll+=dt*1.5;d.pitch-=dt*1.1;}
    if(t>4.5){S.n=S.m=0;if(S.end){fx.blast(Math.min(B.x,90),B.y+5,21,9);G.sound('spiderDie',null,1.2);G.stats.space++;out();B.gone=true;B.alive=false;G.stats.kills++;G.boss=null;done();}else{B.hidden=true;G.boss=null;later(.4,()=>say('It is climbing back along the hull'));lull();}}}
  const out=()=>{for(let i=0;i<7;i++)later(i*.14,()=>{fx.light(33,5,21,0xffa050,260,.4,40);G.sound('boom',M.door,1);});};
  function retreat(){const B=boss;Object.assign(B.dn,{fix:false,flail:false,out:false,curl:0,roll:0,pitch:0});B.hold=false;B.floor=B.max*.5;B.go('leave');G.sound('spiderHurt',B,1.3);if(S.last==='lift')fly();later(1.9,()=>{G.boss=null;});lull();}
  // the block has done its work: it stays on the floor
  function fly(){const t=T.lift;t.ready=false;M.load.position.y=1.8;M.load.rotation.z=.08;if(t.box){W.remove(t.box);}t.box=W.solid(M.freight.x-2.3,0,M.freight.z-2.3,M.freight.x+2.3,3.3,M.freight.z+2.3,{});}
  function finish(){const B=boss;B.hold=false;B.floor=0;G.kill(B,0,4,0,'gun');if(S.last==='lift')M.load.position.y=1.8;done();}
  function done(){phase('won');music(false);G.orders.clear();for(const e of G.enemies)if(e.alive&&!e.boss)e.zap=9;later(S.last==='lock'?1.2:2.6,()=>{say('The relay is dead. So is the shield');M.beamK=0;M.turnK=0;G.sound('shutdown',null,1.2);});later(S.last==='lock'?3.4:5.2,()=>G.win());}

  // ---------- between the two rounds ----------
  function lull(){phase('lull');S.stage=2;G.checkpoint(2);music(false);S.made=0;S.sp=2.5;supplies();later(2.2,()=>{say('It is hurt, and it is in the ceiling');give({icon:'hold',text:'Scavengers inbound',sub:'Clear them out before it comes back',head:'It has pulled back to mend itself'});});}
  const WAVE=['trooper','trooper','hunter','trooper','wasp','hunter','reaper','trooper','heavy','hunter','wasp','trooper'];
  function wave(dt){const max=Math.round(WAVE.length*(op.foes||1));S.sp-=dt;const n=near();if(S.made<max&&n<7&&S.sp<0){S.sp=n<3?.5:1.4;const L=spots(7,17);if(L.length){const[x,z]=pick(L);troop(WAVE[S.made%WAVE.length],x+rnd(-1,1),z+rnd(-1,1));S.made++;}}
    // the drips of dust and the far-off steps never let you forget it
    if((S.q=(S.q||4)-dt)<0){S.q=rnd(3,6);const x=p().x+rnd(-7,7),z=p().z+rnd(-7,7);G.sound('spiderFar',{x,z},1.2);G.shake(.12);fx.smoke(x,12,z,5,1.4,.3);for(let i=0;i<4;i++)W.chunk(x+rnd(-1,1),13,z+rnd(-1,1),0,-2,0,rnd(.06,.2),0x4a4d50,i%2);}
    if(S.made>=max&&n<=1&&S.t>12||S.t>48)comeback();}
  function comeback(){phase('hunt');G.orders.clear();supplies();const q=p(),B=boss&&!boss.gone?boss:birth(q.x,q.z);let best=[0,8],bd=1e9;for(const[x,z]of M.cells){const d=Math.abs(Math.hypot(x-q.x,z-q.z)-11);if(Math.hypot(x-M.lamp.x,z-M.lamp.z)>7&&d<bd){bd=d;best=[x,z];}}
    B.x=best[0];B.z=best[1];Object.assign(B.dn,{hang:0,kick:false,fix:false,flail:false,curl:0,roll:0,pitch:0,leg:null,out:false});B.r.hide.eye=false;B.parts.eyes.hp=B.parts.eyes.max;B.hold=false;B.mad=true;B.floor=B.max*.03;B.hp=Math.min(B.hp,B.max*.5);G.boss=B;for(let i=0;i<16;i++)W.chunk(B.x+rnd(-3,3),14,B.z+rnd(-3,3),0,-6,0,rnd(.2,.7),0x4a4d50,i%2);B.go('land');music(true);later(1.6,()=>say('Now it is angry'));later(2.6,hints);}

  // ---------- first act: the dark ----------
  function start(cp){S.used=cp>=2?(G.stats.traps||[]).slice(0,1):[];if(cp<1)G.stats.traps=[];supplies();clamps(0x181818);
    if(cp>=1){lights(true);clamps(0xffffff);const q=p();q.x=cp>1?-9:-20;q.z=cp>1?15:-20;if(!W.free(q.x,q.z)){const[x,z]=spots(0,12)[0]||[-20,-20];q.x=x;q.z=z;}S.stage=cp;
      for(const k of S.used){if(k==='lift'){fly();M.chains.visible=false;clamps(0x181818);W.remove(M.loadBox);}if(k==='lock'){for(const m of M.leaves)m.visible=false;M.shutter.visible=true;M.shutter.position.y=0;T.lock.state='done';}}
      if(cp>1){phase('lull');S.made=5;S.sp=1;S.t=0;give({icon:'hold',text:'Scavengers inbound',sub:'Clear them out before it comes back'});}
      else{birth(20,2);boss.acd=3;phase('hunt');music(true);hints();}return;}
    const q=p();give({icon:'go',text:'Get the lights back on',head:'Shield relay Lamplighter',sub:'The breaker is in the north west corner',at:[M.cSwitch.x,1.4,M.cSwitch.z],label:'Breaker',reach:1.7,trail:true,onDone:reveal});
    // scavengers between here and the breaker, looking the other way
    const[x,z]=M.cells.filter(([x,z])=>x<-12&&z>-16&&z<-2&&W.free(x,z)).sort((a,b)=>Math.hypot(a[0]-q.x,a[1]-q.z)-Math.hypot(b[0]-q.x,b[1]-q.z))[1]||[-24,-9];S.camp=[x,z];for(let i=0;i<4;i++)G.spawn(['trooper','trooper','hunter','trooper'][i],x+rnd(-1.6,1.6),z+rnd(-1.6,1.6),{idle:true});for(let i=0;i<3;i++)G.spawn('trooper',M.sw.x+rnd(-3,3),M.sw.z+rnd(-3,1),{idle:true});}
  // something takes the scavengers, one at a time
  function dark(dt){const q=p();if((S.q=(S.q??7)-dt)<0){S.q=rnd(5,9);const a=rnd(6.28);G.sound('spiderFar',{x:q.x+Math.cos(a)*14,z:q.z+Math.sin(a)*14},1.3);G.shake(.1);if(Math.random()<.5)later(.6,()=>fx.smoke(q.x+rnd(-5,5),8,q.z+rnd(-5,5),4,1.2,.3));}
    if(!S.snatch&&S.t>1){const e=G.enemies.find(e=>e.alive&&!e.boss&&!e.t.fly&&dist(e,q)<14&&dist(e,q)>3&&W.sees(q,1.6,e,1.2));if(e&&G.time-(S.ct??=G.time)>.35)grab(e);}
    if(S.snatch&&boss)snatch(dt);}
  // a leg comes down out of the dark, and takes one
  function grab(e){const a=Math.atan2(e.x-p().x,e.z-p().z);birth(clamp(e.x+Math.sin(a)*6,-28,28),clamp(e.z+Math.cos(a)*6,-22,22),{yaw:a+Math.PI});boss.hold=true;boss.dn.out=true;boss.dn.y=6.6;G.boss=null;S.snatch={e,t:0};G.sound('spiderStep',e,1.5);}
  function snatch(dt){const s=S.snatch,B=boss,e=s.e;s.t+=dt;const d=B.dn,t=s.t;B.yaw=Math.atan2(e.x-B.x,e.z-B.z);d.quick=t>.5;if(t<.55){s.x=e.x;s.z=e.z;d.leg={0:[e.x,7.5,e.z]};if(e.alive){e.stun=1;}}
    else if(t<3){if(!s.hit){s.hit=1;G.sound('spiderStep',e,2);G.sound('slam',e,1.2);G.shake(.7,e);fx.sparks(e.x,1,e.z,0,1,0,30,[1,.7,.4],9);if(e.alive){e.held=true;e.flail=true;}say('What was that');}const k=clamp((t-.75)/.9,0,1),y=k*k*9;d.leg={0:[lerp(s.x,B.x,k*.5),y+.6,lerp(s.z,B.z,k*.5)]};if(e.alive){const f=B.r.ft?.[0];e.x=f?.sx??e.x;e.z=f?.sz??e.z;e.y=Math.max(0,(f?.sy??0)-1);if(t>1.9){e.held=false;G.kill(e,rnd(-40,40),10,rnd(-40,40),'gun');for(const q of G.enemies)if(q.alive&&!q.boss)q.panic=3;}}}
    else{d.leg=null;if(!s.go){s.go=1;B.hold=false;B.go('leave');}else if(B.hidden){B.gone=true;B.alive=false;boss=null;}}}
  // ---- the wall comes away ----
  function reveal(){phase('reveal');if(boss){boss.gone=true;boss.alive=false;boss=null;}G.sound('gravBack',null,1.2);G.sound('shutter',null,1);lights(false);clamps(0xffffff);for(const e of G.enemies)if(!e.boss){e.zap=0;if(dist(e,M.sw)<12)G.kill(e,rnd(-20,20),6,rnd(-20,20),'gun');}
    let w=null,bd=9;for(const q of W.props)if(q.t==='mwall'&&q.ax&&Math.abs(q.z+15)<.5&&q.x<-15&&q.x>-27){const d=Math.abs(q.x-(M.cSwitch.x-1.35));if(d<bd){bd=d;w=q;}}S.wall=w;const q=p();document.body.classList.add('cin');const wx=w?.x??-17,sx=wx-2.6;let t=0;
    G.cin=(c,rdt)=>{t+=rdt;const k=clamp(t/2.6,0,1),e=k*k*(3-2*k),z=clamp((t-2.7)/1.5,0,1);c.fov=lerp(58,66,z);c.position.set(lerp(-26.3,-24.4,e),lerp(2.7,1.3,z),lerp(-23,-22.2,e));c.lookAt(lerp(wx-1,wx,z),lerp(2.2,4.6,z*z*(3-2*z)),lerp(-15,-12,z));if(S.ph!=='reveal'||t>9){G.cin=null;document.body.classList.remove('cin');G.camP.set(0,0,0);}};
    later(1.5,()=>{q.yaw=Math.atan2(wx-q.x,-8-q.z);birth(clamp(wx,-27,27),-5.6,{yaw:Math.PI});G.boss=null;boss.hold=true;boss.dn.out=true;boss.dn.y=5.2;G.sound('spiderStep',boss,1.4);});
    later(2.5,()=>{boss.hold=false;boss.px=q.x;boss.pz=q.z;boss.cov=w?.alive?w:null;if(boss.cov)boss.go('rip');else boss.go('screech');});
    later(4.9,()=>{boss.go('screech');boss.acd=3;G.boss=boss;G.sound('musBoss');say('The Widowmaker');});
    later(6.5,()=>{phase('hunt');boss.acd=2.6;S.stage=1;G.checkpoint(1);music(true);give({icon:'escape',text:'Run',urgent:true,sub:'Guns will not stop it',time:5,survive:true,onDone:hints});});}

  // ---------- every frame ----------
  function update(dt){S.t+=dt;for(let i=Q.length-1;i>=0;i--)if((Q[i].t-=dt)<=0)Q.splice(i,1)[0].f();boss?.rain?.(dt);
    if(S.ph==='dark')dark(dt);else if(S.ph==='lull')wave(dt);else if(S.ph==='pin')pin(dt);else if(S.ph==='suck')suck(dt);else if(S.ph==='hunt')prowl(dt);if(S.lit){lift(dt);relay(dt);lock(dt);}}
  // strays keep turning up, and the spider tramples them like everything else
  function prowl(dt){if((S.sp=(S.sp??14)-dt)<0){S.sp=rnd(11,17)/(op.foes||1);if(near()<3){const L=spots(9,19);if(L.length){const[x,z]=pick(L);for(let i=0;i<2;i++)troop(pick(['trooper','trooper','hunter','wasp']),x+rnd(-1,1),z+rnd(-1,1));}}}if((S.sup=(S.sup??28)-dt)<0){S.sup=42;supplies();}
    const c=G.orders.cur;if(c&&c.on&&c.text!=='Run'){const t=T.lamp,l=T.lock,s=t.state==='charge'?'Relay charging '+Math.round(t.k*100)+'%':t.state==='armed'?'Relay armed: shoot a fuse':l.state==='siren'?l.k>0?'Airlock in '+Math.ceil(l.k):'Airlock waiting for it':S.used.length+' of 2 traps';if(c.count!==s)c.set({count:s});}}
  return{S,start,update,present:torch,loops(){return S.reactor?[['reactorLoop',null,.5]]:[];},dispose(){U.uAmb.value.copy(amb);U.uFog.value.copy(fog);cone.material.dispose();cone.geometry.dispose();if(G.alarm)G.alarm=false;},get boss(){return boss;},get music(){return hunt;},T,M,sprung,reveal,lights,lull};}

// the same layout everywhere: another number gives another maze
export default {map:(w,op)=>map(w,{...op,seed:7}),same:true,script,load:async G=>{loadSpider(G);},arrive:{},sounds:/^(spider|liftDrop|airlockGo|musHunt|trap|reactorLoop|hullGroan|airRush|furnaceUp)/,
  won:'The spider is scrap',lost:'Caught',pay:['Spider destroyed',1100],feat:G=>['Legs shot off',Math.min(1,(G.stats.legs||0)/3)],opening:'Keep your light on'};
