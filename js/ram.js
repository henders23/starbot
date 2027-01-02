// Mission: Ramming Speed. Take the bridge of an enemy warship, point it at an enemy starbase, burn the engines,
// smash the controls so nobody can turn it, jump out through the window and watch it hit.
// op.hull picks the ship: a raider where the war map has one, otherwise the big freighter.
import * as THREE from '../vendor/three.module.min.js';
import {Geo} from './geo.js';
import {clamp,damp,rnd,pick} from './util.js';
import {P} from './fx.js';
import {kit} from './levels.js';
import {Ship,casing,HULL} from './breakup.js';
import {Target} from './space.js';
import {Starbase} from './starbase.js';
import {Impact,ENG} from './impact.js';
const HP=Math.PI/2,MT=[.4,.5,0],DK=[.7,.5,0],CH=[.95,.25,0],GL=g=>[0,.5,g],row=(f,a,b)=>{for(let i=a;i<b;i+=2)f(i+1);};
// how big each ship is and where its bridge sits, so the rooms end up at the top of its tower
export const HULLS={machine:{len:1000,at:[0,-118,0]},raider:{len:680,at:[0,-66,0]}};
const SPEED=330,LEFT=80,TOWER=[[-148,-12],[-148,6],[-132,-12],[-132,7]],BOMB=[-140,-31];

export function ramMap(w,op={}){
  w.size(-162,-66,92,92);w.cables=[];w.grid0=1;
  const A=w.room('Magazine',-158,-62,36,36,11,'cargo'),C=w.room('Signal deck',-158,-26,36,44,11,'foundry'),B=w.room('Bridge',-122,-18,44,36,11,'bridge');
  w.areas=[A,C,B];row(x=>w.edge(x,-26,'open'),-142,-138);row(z=>w.edge(-122,z,'open'),-2,2);row(z=>w.edge(-78,z,'big'),-18,18);B.view=true;
  w.begin();w.grid.void=true;const S=w.static.bind(w),{c,b,K,col,one,hang}=kit(w);
  // ---- magazine: shells stacked to the roof ----
  for(const s of[0,1])for(let i=0;i<4;i++){const x=-155+i*9.6,z=s?-60.2:-28.4;if(s||Math.abs(x+140)>5){S(A,x,0,z,6.4,.5,2.4,0x3a3f43,undefined,{b:.1});for(let j=0;j<4;j++)for(let k=0;k<2;k++)A.g.cyl(x-2.1+j*1.4,1.9+k*3.1,z,.52,.52,2.3,k%2?0x7a3a20:0x6b6f55,CH,{s:16}).cyl(x-2.1+j*1.4,3.3+k*3.1,z,.04,.52,.7,0xb08a30,MT,{s:16});w.solid(x-3.2,.5,z-1.2,x+3.2,7,z+1.2,{});w.grid.fill(x-3,z-1.2,x+3,z+1.2,1);}}
  w.blocks(-150,-50,5,5,0);w.blocks(-133,-42,5,5,1);w.blocks(-146,-36,4,4,0);one('tank',-128,-56);one('tank',-154,-44,HP);one('rack',-137,-52);one('rack',-150,-40,HP);one('coil',-126,-36);one('ammobox',-143,-45);one('ammobox',-130,-33);one('cell',-146,-57);one('cell',-129,-47);
  K(-155,-34);K(-155,-34,3.3);K(-124.5,-43,1.1,HP);hang('container',-146,6.2,-48);hang('container',-133,6,-50,HP);hang('walk',-140,7,-40);for(const[x,z,n]of[[-139,-57,2],[-136,-46,2],[-148,-43,1],[-127,-51,2],[-143,-33,1]])c(x,z,n);for(const[x,z]of[[-131,-38],[-130.3,-37.4],[-152,-54],[-141,-50]])b(x,z);
  for(const s of[-1,1])A.g.box(-140+s*.8,.06,-40,.14,.1,22,0x8c8f8c,CH,{b:.02});for(let i=0;i<12;i++)A.g.box(-140,.03,-50+i*1.9,2.2,.05,.3,0x2a2f33,DK,{b:.01});w.light(-140,-30,7,0xff5030,1.3);w.signs.push(['DNG',-140,.02,-44,7,1.2,'floor'],['HAZ',-140,.02,-27.6,4,.9,'floor'],['DNG',-140,6.4,-26.5,9,1.5,Math.PI]);for(const x of[-150,-130])for(const z of[-53,-35])w.lampAt(x,z,7.2,0xffdcb0,2.3,12);w.light(-140,-44,16,0xff9a50,1.9);for(const x of[-150,-130])w.light(x,-58,8,0xffb060,1.5);
  // ---- signal deck: relay towers and a pit of cables ----
  for(const[x,z]of TOWER){S(C,x,0,z,3.2,.6,3.2,0x30353a,undefined,{b:.12});C.g.cyl(x,10.6,z,1.5,1.1,.8,0x3c4247,MT,{s:16}).ring(x,10.2,z,1.5,.1,0x7fe8ff,GL(2),{rx:HP,s:24});w.light(x,z,8,0x4fb8ff,1.1);}
  w.blocks(-141,-6,5,5,1);w.blocks(-129,-4,5,5,0);w.blocks(-153,0,4,5,1);w.blocks(-138,11,5,4,0);one('coil',-155,-18);one('coil',-125,13);one('grav',-140,-15);one('grav',-140,3);one('rack',-150,16);one('rack',-131,16.5);one('cryo',-125,-20);one('tank',-154,10);one('ammobox',-136,-20);one('ammobox',-127,6);one('ammobox',-146,13);one('cell',-144,0);one('cell',-126,-9);
  hang('walk',-140,7,0);hang('container',-136,6.3,-16,HP);hang('container',-146,6,10);for(const[x,z,n]of[[-144,-20,2],[-135,2,2],[-151,-6,1],[-129,-15,2],[-143,15,2]])c(x,z,n);for(const[x,z]of[[-138,-9],[-156,4],[-130,1.5],[-134,13]])b(x,z);
  for(const x of[-151,-140,-129])for(const z of[-16,8])w.lampAt(x,z,7.4,0xffb078,2,11);w.signs.push(['CHEV',-127,.02,0,7,1.4,'floor'],['HAZ',-123.4,.02,0,4,.8,'floor',HP]);
  // ---- bridge: two banks of stations looking out through a wall of glass ----
  S(B,-88,0,0,9,.4,13,0x2f353d,undefined,{b:.12});B.g.box(-88,.42,0,7.6,.03,11.6,0x86b8e0,GL(.18),{b:.005});for(const s of[-1,1]){S(B,-102,0,s*13.6,16,.5,5,0x343a42,undefined,{b:.12});for(let i=0;i<4;i++)one('console',-108+i*4,s*12.4,s>0?0:Math.PI,{y:undefined});}
  for(const s of[-1,1])for(let i=0;i<3;i++)B.g.box(-115+i*11,8.6,s*17.3,7,2.6,.12,0x0c1c28,GL(.5)).box(-116.6+i*11,8.7,s*17.2,2.6,1.7,.06,0x7fd8ff,GL(.8)).box(-113.4+i*11,8.2,s*17.2,2.2,.4,.06,0xffb060,GL(1)).box(-113.4+i*11,9.1,s*17.2,1.6,.3,.06,0xff5030,GL(1.1));
  for(const s of[-1,1])for(let i=0;i<5;i++)B.g.box(-116+i*9,10.2,s*8,6,.25,.5,0xcfe4ff,GL(1.3));
  w.blocks(-116,-9,5,4,1);w.blocks(-116,5,5,4,1);one('rack',-119,-15.6);one('rack',-119,15.6);one('ammobox',-112,-15.5);one('ammobox',-112,15.6);one('ammobox',-97,0);one('cell',-119.5,7);c(-105,-5,2);c(-105,5,2);c(-98,-9,1);b(-118,-5);b(-99,9.3);
  for(const x of[-114,-102,-90])for(const z of[-9,9])w.lampAt(x,z,7.6,0xdce8ff,1.9,11);w.glow=w.light(-84,0,20,0xffc890,2.2);w.signs.push(['CHEV',-113,.02,0,8,1.5,'floor']);
  w.gateA=w.door(-140,-26,0,4,true,'cargo');w.gateB=w.door(-122,0,1,4,true,'bridge');
  w.drops=[[[-148,-54],[-134,-56],[-128,-40],[-150,-46],[-137,-34],[-144,-40],[-132,-48]],[[-152,-12],[-144,-10],[-136,-16],[-128,-10],[-128,10],[-144,8],[-152,12],[-136,6]],[[-118,-12],[-118,12],[-110,-7],[-110,7],[-103,0],[-95,-10],[-95,10],[-112,0]]];
  w.start={x:-140,z:-54,yaw:0};
  w.ready=game=>{const k=/^frigate/.test(op.hull||'')&&HULL.raider?'raider':'machine',H=HULLS[k];
    const gone=new Set();for(const l of w.hash.values())for(const q of l)if(q.wall&&q.x0>-79&&q.x1<-77&&q.z0>-18.5&&q.z1<18.5)gone.add(q);for(const q of gone)w.remove(q);
    w.ship=new Ship(w,k,{len:H.len,at:H.at,keep:'aft',dense:[],carve:[[-159.5,-1.2,-63.5,-120.5,12.2,19.5],[-123,-1.2,-19.5,-70,12.2,19.5],[-80,-3,-26,60,30,26]]});
    casing(w.ship,[[-140,13,-22,41,2.4,86],[-160,5,-22,1.6,18,86],[-140,5,-64.5,41,18,1.6],[-140,5,20.5,41,18,1.6],[-119,5,-43,1.6,18,44],[-99,13,0,44,2.4,42],[-99,5,-20.5,44,18,1.6],[-99,5,20.5,44,18,1.6],[-130,16,-10,16,5,26],[-142,16.5,-40,12,6,16],[-134,22,-6,5,9,7],[-76.6,12.6,0,2,2.6,43],[-76.6,-1.2,0,2,2.2,43]]);
    w.base=new Starbase(w,{at:[0,0,0]});{const s=w.ship,d=s.dispose.bind(s);s.dispose=()=>{d();w.base.dispose();};}
    // engine fire behind the ship: cones of light, lit when the engines are at full power
    const g=new THREE.ConeGeometry(1,1,18,1,true).rotateZ(HP).translate(-.5,0,0),q=g.attributes.position,a=new Float32Array(q.count*3);for(let i=0;i<q.count;i++){const f=Math.pow(clamp(1+q.getX(i),0,1),2.2);a[i*3]=.55*f;a[i*3+1]=.85*f;a[i*3+2]=1.5*f;}g.setAttribute('color',new THREE.BufferAttribute(a,3));
    w.plume=new THREE.Group();for(const[y,z]of ENG)for(const[r,l]of[[20,420],[10,230]]){const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,toneMapped:false,fog:false}));m.material.color.setScalar(r>15?1.6:5);m.position.set(H.at[0]-H.len*.5+6,H.at[1]+y,H.at[2]+z);m.scale.set(l,r,r);w.plume.add(m);}w.plume.visible=false;w.scene.add(w.plume);};}

// the four controls that could still turn the ship
const CON=[['Helm',-87,0,1.9],['Throttle',-91,-10.5,1.5],['Navigation',-91,10.5,1.5],['Engine link',-106,0,1.5]];
const desk=(big)=>{const s=big?1.25:1,g=new Geo(.5).box(0,-.55*s,0,1.5*s,1.5*s,3*s,0x343b43,DK,{b:.12}).box(.35*s,.5*s,0,.25,1.3*s,3.2*s,0x59636c,MT,{b:.08,rz:-.3}).box(.15*s,.52*s,0,.06,1*s,2.8*s,0x58c8ff,GL(1.5),{rz:-.3}).box(-.25*s,.24*s,0,1*s,.08,2.8*s,0x20262c,DK,{b:.02,rz:.12});for(let i=0;i<7;i++)g.box(-.3*s,.31*s,(-1.2+i*.4)*s,.3,.06,.2,i%3?0xffb050:0xff4028,GL(2.2),{rz:.12});for(const q of[-1,1])g.cyl(0,-.4*s,q*1.55*s,.14,.14,1.8*s,0x8c8f8c,MT,{s:10});if(big)g.ring(-.7,.75,0,.55,.08,0xd8a040,[.4,.5,.5],{ry:HP,s:24});return g;},
  ruin=()=>new Geo(.6).box(0,-1,0,1.4,.8,2.6,0x1c1a18,DK,{b:.15,rz:.07}).box(.3,-.5,.5,.5,.7,1,0x2a2422,DK,{b:.1,rz:.5,rx:.2}).box(-.2,-.5,-.7,.4,.5,.7,0x2a2422,DK,{b:.1,rz:-.4});

// a live warhead on a loading trolley, and a relay tower that talks to the starbase
const warhead=()=>{const g=new Geo(.5).box(0,-.95,0,1.9,.3,3.4,0x3a3f43,MT,{b:.08}).cyl(0,0,-.2,.72,.72,2.6,0x7a2018,[.5,.4,.3],{rx:HP,s:24}).cyl(0,0,1.45,.1,.72,.9,0xd8a030,CH,{rx:HP,s:24}).cyl(0,0,-1.6,.5,.66,.3,0x23282c,DK,{rx:HP,s:20}).ring(0,0,.5,.75,.06,0xff5030,GL(4),{s:28}).ring(0,0,-.6,.75,.06,0xff5030,GL(4),{s:28});for(const a of[-1,1])for(const b of[-1,1])g.cyl(a*.85,-1.08,b*1.2,.2,.2,.16,0x15181a,DK,{rz:HP,s:14}).box(a*.72,-.6,b*.8,.16,.7,.3,0x59636c,MT,{b:.03});return g;},
  tower=()=>{const g=new Geo(.55).cyl(0,0,0,.62,.85,8.6,0x3c4247,MT,{s:18}).cyl(0,4.5,0,1.1,.6,.5,0x59636c,MT,{s:18}).box(0,-3,.95,1.1,1.3,.4,0x23282c,DK,{b:.06}).box(0,-2.9,1.17,.8,.7,.05,0x7fe8ff,GL(2));for(let i=0;i<4;i++)g.ring(0,-1.6+i*1.5,0,1.05,.13,0x58c8ff,GL(3),{rx:HP,s:24}).cyl(0,-1.6+i*1.5,0,.95,.95,.12,0x59636c,CH,{s:20});for(let i=0;i<3;i++){const a=i*2.09+.5;g.box(Math.cos(a)*.95,-2.4,Math.sin(a)*.95,.2,3.6,.3,0x80601f,MT,{ry:-a,b:.04,rz:0});}return g;},
  snapped=()=>new Geo(.6).cyl(0,-3.7,0,.8,.95,1.4,0x1c1a18,DK,{s:14}).box(.3,-2.8,.1,.5,1.1,.4,0x2a2422,DK,{b:.08,rz:.5}).box(-.35,-2.9,-.2,.3,.9,.5,0x2a2422,DK,{b:.08,rz:-.35,rx:.3});

export function ram(G,op={}){const NAME=op.place==='twin'?'Iron Hearth':op.free===false?'Slag Dock':'the starbase';const W=G.world,S={stage:0,ph:'mag',t:0,sp:0,made:0,left:LEFT,turn:1.05,power:0,q:[]},p=()=>G.player,Q=[],T=[],later=(t,f)=>Q.push({t,f}),sc=()=>G.space,base=()=>W.base;
  const near=()=>G.enemies.filter(e=>e.alive).length,ctl=()=>T.filter(t=>t.alive&&t.o.kind==='ctl'),panes=()=>T.filter(t=>t.alive&&t.o.kind==='pane'),dir=new THREE.Vector3(),eye=new THREE.Vector3();
  const glass=W.mGlass.clone();glass.opacity=.06;glass.envMapIntensity=.22;
  const mk=o=>{const t=new Target(G,o);T.push(t);return t;};
  const spawnIn=(i,k,o={})=>{const L=W.drops[i].filter(([x,z])=>Math.hypot(x-p().x,z-p().z)>6),[x,z]=pick(L.length?L:W.drops[i]);return G.spawn(k,x+rnd(-1,1),z+rnd(-1,1),{drop:8+rnd(2),...o});};
  const crowd=(i,L)=>L.forEach((k,n)=>{const[x,z]=W.drops[i][n%W.drops[i].length];G.spawn(k,x+rnd(-1,1),z+rnd(-1,1),{idle:true,yaw:rnd(6.28)});});
  const give=(o)=>G.orders.give(o),open=d=>{d.locked=false;d.hold=true;G.sound('goal');};
  const wave=(i,max,cap,L)=>{const n=near();if(!G.calm&&S.sp<0&&S.made<max&&n<cap){S.sp=n<4?rnd(.4,.9):rnd(1.3,2.3);for(let k=0;k<2&&S.made<max;k++){S.made++;spawnIn(i,pick(L));}}};
  const phase=(ph)=>{S.ph=ph;S.t=0;S.sp=1;S.made=0;};
  for(const[n,x,z]of CON)mk({kind:'ctl',n,at:[x,n==='Helm'?1.75:1.35,z],h:n==='Helm'?[1.1,1.35,1.9]:[.9,1.3,1.6],hp:1500,boom:5,geo:desk(n==='Helm'),stump:ruin(),pts:2200000,dead:smashed}).off=true;
  {const g=()=>new Geo(1).box(0,0,0,.08,8.6,3.9,0xffffff,[0,.1,0],{b:.01});for(let i=0;i<9;i++){const t=mk({kind:'pane',raw:1,n:'Window',at:[-78,5,-16+i*4],h:[.12,4.4,2],hp:60,glass:1,geo:g(),mat:glass,pts:60000,dead:burst});t.off=true;}}
  // ---- magazine: the crew seal the way out, so a warhead opens it ----
  const bomb=S.bomb=mk({kind:'bomb',n:'Warhead',at:[BOMB[0],1.5,BOMB[1]],h:[.85,.8,1.9],hp:240,boom:9,geo:warhead(),pts:1500000,dead:blownDoor});bomb.off=true;
  const sealed=()=>{phase('seal');G.sound('tele',bomb);bomb.off=false;give({head:'They sealed the door',text:'Shoot the warhead',sub:'Stand well back',icon:'break',kill:[bomb],label:'Warhead'});};
  function blownDoor(){const d=W.gateA,[x,z]=[-140,-26];open(d);d.k=1;if(d.c.on)W.remove(d.c);W.doorPose(d);G.freeze(.14,1);G.slowT=1.2;G.shake(1);G.sound('boomBig',{x,z},1.8);G.fx.light(x,3,z,0xffa050,600,1,45);for(let i=0;i<70;i++)W.chunk(x+rnd(-2,2),rnd(.3,3.2),z,rnd(-5,5),rnd(2,11),rnd(4,24),rnd(.2,1.1),pick([0x6a4a2a,0x3a4045,0x8a8f94]),i%2);for(let i=0;i<5;i++)later(.1+i*.13,()=>G.fx.blast(x+rnd(-3,3),rnd(1,4),z+2+i*1.6,rnd(2.4,4)));
    for(const e of G.enemies)if(e.alive&&Math.hypot(e.x-x,e.z-z)<15)e.hurt(260,rnd(-14,14),9,22);const q=p(),l=Math.hypot(q.x-x,q.z-z);if(l<7)q.hurt(30,x,z);phase('deck');give({head:'Door open',text:'Storm the signal deck',icon:'go',at:[x,1.5,-22],label:'Signal deck'});G.pickup('ammo',q.x+1.5,q.z);G.pickup('hp',-136,-34);}
  // ---- signal deck: four towers are calling the starbase ----
  S.links=TOWER.map(([x,z])=>{const t=mk({kind:'relay',n:'Signal tower',at:[x,4.9,z],h:[1,4.3,1],hp:780,boom:6,geo:tower(),stump:snapped(),pts:900000,dead:silenced});t.off=true;return t;});const relays=()=>S.links.filter(t=>t.alive);
  function silenced(t){const n=relays().length;G.freeze(.08,1);G.shake(.6);G.sound('lockGo',t,.8);for(let i=0;i<16;i++)W.chunk(t.x+rnd(-1,1),rnd(3,9),t.z+rnd(-1,1),rnd(-5,5),rnd(0,5),rnd(-5,5),rnd(.3,.9),pick([0x3c4247,0x59636c,0x80601f]),i%2);G.say(['No warning sent','One tower left','Two towers left','Three towers left'][n]);if(!n&&S.ph==='deck'){give({text:'Clear the signal deck',icon:'kill'});}}
  const signals=dt=>{for(const t of relays())if(!t.off||S.ph==='mag'){const k=(G.time*1.6+t.x)%1;if(Math.random()<dt*26)G.fx.add(P.GLOW,t.x,1.5+k*8.4,t.z,0,9,0,.35,1.1,.4,.8,2.6,5,1);if((t.ring=(t.ring||0)-dt)<0){t.ring=1.1;G.fx.add(P.RING,t.x,8.9,t.z,0,1,0,.9,.6,4,.6,2,4,.7);}}};
  // the starbase sees the ship coming and opens fire with everything
  const incoming=dt=>{if(S.left>LEFT-7)return;if(!S.seen){S.seen=1;G.say('The starbase has seen you');}if((S.gf=(S.gf??.2)-dt)>0)return;S.gf=rnd(.15,.6)*(.45+S.left/LEFT);const y=rnd(-6,16),z=rnd(-34,34),hit=Math.random()<.3,x=-70,d=330,T=.55;G.fx.add(P.SPARK,x+d,y*.3,z*.4,-d/T,(y-y*.3)/T,(z-z*.4)/T,T,.5,.5,14,3.4,1.2,1,0,0);G.fx.add(P.GLOW,x+d,y*.3,z*.4,-d/T,(y-y*.3)/T,(z-z*.4)/T,T,3,3,9,2,.7,1,0,0);G.fx.add(P.SPARK,x+d+14,y*.3,z*.4,-d/T,(y-y*.3)/T,(z-z*.4)/T,T,.5,.5,14,3.4,1.2,1,0,0);if(hit)later(T,()=>{G.fx.blast(x+rnd(2,9),y,z,rnd(2.5,4.5));G.fx.light(x-4,Math.max(1,y),clamp(z,-15,15),0xff8040,180,.3,24);G.shake(.45);G.sound('hullHit',{x,z},.9);});};
  function smashed(t){const n=4-ctl().length;G.freeze(.12,1);G.shake(.7);G.say(['','Controls hit','Two down','One left','Nobody can stop it now'][n]);G.fx.light(t.x,t.y+1,t.z,0x80c0ff,160,.5,18);for(let i=0;i<8;i++)later(rnd(.1,1.4),()=>G.fx.sparks(t.x+rnd(-1,1),rnd(.4,2.5),t.z+rnd(-1.5,1.5),0,.6,0,10,[.6,.8,1],7));
    if(n===1)captain();if(n===4)getOut();}
  function captain(){if(S.cap)return;S.cap=1;later(1.2,()=>{const e=G.boss=G.spawn('marauder',-114,0,{drop:8});e.hp=e.max*=.62;G.intro(e);G.orders.bonus({text:'Destroy the captain',kill:[e],onDone(){G.stats.captain=1;}});});}
  function getOut(){phase('out');S.left=Math.max(S.left,24);for(const t of panes())t.off=false;give({text:'Jump out of the window',icon:'escape',urgent:true,at:[-79,3,0],label:'Window'});later(.9,()=>G.say('Get off this ship'));}
  function burst(t){if(S.open)return;S.open=1;G.shake(1);G.slowT=.9;for(const q of panes())later(rnd(.05,.5),()=>q.kill(20,0,0));sc().vent(W.areas[2],-78,5,clamp(t.z,-9,9),1,0,6);G.sound('windowDive');G.say('Hull breach');}
  const thrust=()=>{phase('smash');S.stage=2;for(const t of ctl())t.off=false;G.checkpoint(2);G.alarm=true;G.sound('alarm');G.shake(1);G.slowT=.5;G.say('Full thrusters');W.plume.visible=true;for(const e of G.enemies)if(e.alive&&!e.boss){e.vx-=9;e.stun=Math.max(e.stun||0,1.2);}for(const D of W.deb)for(const b of D.a)if(b.on){b.vx-=rnd(4,9);b.vy+=rnd(1,3);b.rest=false;}
    later(1.4,()=>give({text:'Smash the controls',sub:'So nobody can turn it round',icon:'break',kill:T.filter(t=>t.o.kind==='ctl')}));};
  // the starbase outside: where it is now, and how far
  const sky=()=>{const a=S.turn,d=S.ph==='smash'||S.ph==='out'||S.ph==='fall'?1700+15000*Math.pow(clamp(S.left/LEFT,0,1),1.25):16700;dir.set(Math.cos(a),-.012,Math.sin(a)).normalize();eye.copy(G.cam.position);G.skyY=-a;base().far(eye,dir,d,Math.min(d,7000));S.dist=d;base().group.visible=W.ship.group.visible;};
  const streaks=(dt,k)=>{if(Math.random()>dt*60*k)return;const c=G.cam.position,a=rnd(6.28),r=rnd(26,120);G.fx.add(P.SPARK,c.x+rnd(120,420),c.y+Math.sin(a)*r,c.z+Math.cos(a)*r,-rnd(500,900)*k,0,0,rnd(.5,.9),.09,.05,2.2,2.8,4,.8,0,0);};
  const begin=()=>{const I=G.impact=new Impact(G,base(),W.ship);S.I=I;S.ph='hit';W.plume.visible=false;for(const t of sc().targets)t.g.visible=false;for(const e of G.enemies)e.gone=true;G.orders.clear();G.alarm=false;};
  return{S,T,
    start(cp=0){S.stage=cp;G.cam.far=14000;G.cam.updateProjectionMatrix();G.calm=cp>0;const q=p();if(cp)for(const t of[bomb,...S.links])t.kill(0,0,0,true);if(cp){q.give(2);q.give(3);q.give(5);q.give(4);open(W.gateA);}if(cp>0)open(W.gateB);
      if(!cp){G.arrive();crowd(0,['trooper','trooper','hunter','trooper','reaper','trooper','trooper']);crowd(1,['trooper','hunter','trooper','heavy','reaper','trooper']);G.pickup('gun',-146,-52,2);G.pickup('gun',-133,-37,3);G.pickup('gun',-136,-10,5);G.pickup('gun',-150,2,4);give({head:'Ramming Speed',text:'Fight to the bridge',sub:`This ship is going through ${NAME}`,icon:'kill'});}
      else{q.x=cp===1?-126:-92;q.z=cp===1?0:4;q.yaw=HP;if(cp===1){crowd(2,['trooper','trooper','hunter','trooper','heavy','trooper']);helm();}else{S.turn=0;S.cap=1;thrust();}}
      sky();},
    update(dt){S.t+=dt;S.sp-=dt;for(let i=Q.length-1;i>=0;i--)if((Q[i].t-=dt)<=0)Q.splice(i,1)[0].f();const q=p(),n=near(),O=G.orders.cur;
      if(S.ph==='hit'){S.I.update(dt);if(S.I.over&&!S.won){S.won=1;G.win();}return;}
      if(S.ph==='mag'||S.ph==='deck'||S.ph==='seal')signals(dt);
      if(S.ph==='mag'){const here=G.enemies.filter(e=>e.alive&&e.z<-26).length;wave(0,9,12,['trooper','trooper','hunter','reaper']);if(!G.calm)O?.set({count:`${here+9-S.made} left`});if(!G.calm&&S.made>=9&&here<2)sealed();}
      else if(S.ph==='deck'){if(q.z>-25&&!S.in){S.in=1;S.sp=3;for(const t of S.links)t.off=false;give({text:'Knock out the signal towers',sub:`They are calling ${NAME}`,icon:'break',kill:S.links,label:'Tower'});}if(S.in){wave(1,11,13,['trooper','hunter','reaper','trooper','crusher','grinder']);const l=n+11-S.made;if(!relays().length)O?.set({count:`${l} left`});if(!relays().length&&S.made>=11&&n<2){crowd(2,['trooper','trooper','hunter','trooper','heavy','trooper']);open(W.gateB);G.checkpoint(1);helm();G.pickup('hp',-126,3);G.pickup('ammo',-126,-3);}}}
      else if(S.ph==='helm'){const on=q.alive&&Math.hypot(q.x+89.8,q.z)<3.6;if(on&&!S.took){S.took=1;G.say('You have the helm');G.calm=false;G.alertAll();G.sound('goal');}
        if(S.took){wave(2,99,n<4?8:7+(G.opt.diff==='hard'?3:0),['trooper','hunter','trooper','reaper','trooper','crusher']);}
        if(on&&S.took){S.hold=(S.hold||0)+dt/11;S.turn=damp(S.turn,1.05*(1-clamp(S.hold*1.12,0,1)),5,dt);if(Math.random()<dt*9)G.shake(.05);}O?.set({progress:clamp(S.hold||0,0,1),count:on?(S.took?'Turning':''):S.took?'Get back to the helm':''});if(S.hold>=1){S.turn=0;thrust();}}
      else if(S.ph==='smash'||S.ph==='out'){S.left-=dt;S.power=damp(S.power,1,.8,dt);incoming(dt);if(S.ph==='smash')wave(2,S.cap?16:10,8,['trooper','hunter','reaper','trooper','crusher','grinder']);
        if((S.al=(S.al||0)-dt)<0){S.al=S.left<20?1.1:2;G.sound('alarm');}G.shakeV=Math.max(G.shakeV,.16+.1*(1-S.left/LEFT));if(O&&!O.time)O.set({sub:`Impact in ${Math.max(0,Math.ceil(S.left))} s`});
        if((S.n=(S.n||0)-dt)<0){S.n=rnd(.5,1.4)*(.35+S.left/LEFT);const x=rnd(-120,-80),z=rnd(-16,16);W.chunk(x,10,z,rnd(-4,0),-2,rnd(-1,1),rnd(.2,.6),0x4a4f54,1);G.fx.sparks(x,10.4,z,-.3,-1,0,10,[1,.7,.3],8);if(S.left<30&&Math.random()<.5){G.fx.blast(x,rnd(1,5),z>0?17:-17,rnd(1.5,3));G.sound('boom',{x,z},.6);}}
        if(S.open&&(q.x>-74||sc().on&&sc().outside(q.x,q.y+1,q.z))){phase('fall');sc().suck=null;sc().adrift=true;for(const e of G.enemies)if(!e.void)e.gone=true;G.orders.clear();give({text:'Get clear',icon:'escape',big:false});}
        else if(S.left<=0){sc().flash=1;G.fx.blast(q.x,1,q.z,12);q.inv=0;q.mod.god=false;q.hp=.01;q.hurt(99,q.x+1,q.z);}}
      else if(S.ph==='fall'){ // the ship keeps accelerating and runs away underneath
        S.left-=dt;const t=S.t;q.inv=.5;if(t<1.7){q.vx=damp(q.vx,7,4,dt);q.vy=damp(q.vy,24,4,dt);q.vz=damp(q.vz,-30,4,dt);}const v=Math.min(SPEED,Math.max(0,t-1)*95);sc().wind=new THREE.Vector3(-v,t>1.2?5:0,0);G.shakeV=Math.max(G.shakeV,t<6?.35:.1);if(t>2&&Math.random()<dt*50)G.fx.add(P.SPARK,q.x+rnd(-30,80),q.y+rnd(-30,10),q.z+rnd(-20,50),v*.7,0,0,.5,.06,.03,3,4,7,.8);
        if(t<.1)G.slowT=1.1;if(t>6.6){sc().flash=.35;begin();return;}S.left=Math.max(S.left,10-t);}
      sky();if(S.power>.05&&S.ph!=='fall')streaks(dt,S.power);if(W.plume.visible)W.plume.children.forEach((m,i)=>{m.scale.x=(i%2?230:420)*S.power*(1+.06*Math.sin(G.time*40+i*2));});}};
  function helm(){phase('helm');give({head:'Bridge open',text:'Take the helm',sub:'Stand at the wheel until the ship has turned',icon:'hold',at:[-90,1.2,0],label:'Helm',big:true});}}
