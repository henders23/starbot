// Scenery for the places: what each thing looks like, how tough it is and what it does when it goes.
// Importing this file adds its entries to DEF, so any level can use them with w.prop(name,...).
import * as THREE from '../../vendor/three.module.min.js';
import {Geo} from '../geo.js';
import {DEF} from '../kit.js';
import {World} from '../world.js';
import {uber,U} from '../gfx.js';
import {img} from '../skins.js';
import {seeded} from '../util.js';
const HP=Math.PI/2,W=0xffffff,BK=0x24272a,GR=0x6a7074;
const MT=[.4,.5,0],DK=[.7,.5,0],CH=[.95,.25,0],PL=[.05,.55,0],RB=[.05,.85,0],WET=[.1,.05,0],GL=g=>[0,.5,g];
const fall=(C,p,x,y,z)=>C.topple(p,x,z),roll=(C,p,x,y,z)=>C.roll(p,x,z),fly=(C,p,x,y,z)=>C.jet(p,x,z);
const on=f=>(w,p,x,y,z)=>w.chaos?w.chaos.before(p,f,x,y,z):false;

/* h: half extents. tall: falls over and knocks down the next one. lies: stays where it falls.
   wheel: rolls through the room before it breaks. See chaos.js for what each word does. */
const D={
  // repair ward
  slab:{h:[1.15,.5,.55],hp:60,deb:14,cap:10,sh:1,pts:38000,spark:1},
  arm:{h:[.5,1.3,.5],hp:45,deb:14,cap:8,sh:1,pts:120000,spark:1,onKill:on((C,p)=>C.berserk(p))},
  pod:{h:[.62,1.35,.6],hp:55,deb:12,cap:26,sh:1,pts:64000,fx:'pod',tall:1,onKill:on(fall)},
  rackbot:{h:[.85,1.5,.5],hp:50,deb:12,cap:14,sh:1,pts:30000,fx:'doll'},
  bin:{h:[.8,.55,.6],hp:40,deb:8,cap:12,sh:1,pts:4000,fx:'limbs'},
  gas:{h:[.24,.75,.24],hp:16,deb:5,cap:24,sh:1,pts:3200,boom:3.6,dmg:110,onKill:on(fly)},
  // server core
  server:{h:[.6,1.45,.45],hp:70,deb:18,cap:60,sh:1,pts:88000,spark:1,tall:1,lies:1,onKill:on(fall),col:[0x1c1f22,0x3a4046,0x0c3a44,0x707880]},
  chiller:{h:[1.1,.9,.7],hp:90,deb:18,cap:8,sh:1,pts:52000,fx:'cryo'},
  breaker:{h:[.7,1.05,.35],hp:40,deb:12,cap:10,sh:1,pts:47000,fx:'arc',spark:1},
  // garden deck
  tankw:{h:[1.05,1.6,1.05],hp:60,deb:26,cap:10,sh:1,pts:71000,fx:'flood',ice:1,col:[0xbfe8e0,0x9ad8d0,0x4a7c50]},
  bed:{h:[1.6,.42,.7],hp:45,deb:14,cap:26,sh:1,pts:2600,col:[0x3a2a1c,0x2c4a22,0x4e6b2c,0x6a6e70]},
  plant:{h:[.55,.8,.55],hp:8,deb:12,cap:60,pts:300,mat:'leaf',sh:1,col:[0x3f6a28,0x5c8a34,0x2c4a22,0x8aa84a]},
  tree:{h:[.55,2.3,.55],hp:60,deb:26,cap:12,sh:1,pts:9000,mat:'leaf',tall:1,lies:1,soft:1,onKill:on(fall),col:[0x3f6a28,0x5c8a34,0x4a3422,0x6b4c30]},
  // turbine hall
  turbine:{h:[.55,2.1,2.1],hp:170,deb:30,cap:5,sh:1,pts:1900000,big:1,wheel:2.1,boom:5,dmg:160,onKill:on(roll)},
  trafo:{h:[1.1,1.3,.8],hp:110,deb:24,cap:8,sh:1,pts:210000,fx:'arc',boom:4.5,dmg:130,spark:1},
  chimney:{h:[.9,3.4,.9],hp:130,deb:34,cap:8,sh:1,pts:160000,big:1,tall:1,lies:1,onKill:on(fall)},
  // cargo hold
  stack:{h:[1.25,3.3,.9],hp:150,deb:10,cap:22,sh:1,pts:24000,tall:1,spill:1,onKill:on(fall)},
  reel:{h:[.6,1.1,1.1],hp:55,deb:20,cap:12,sh:1,pts:8800,wheel:1.1,onKill:on(roll)},
  loader:{h:[1.3,1.05,.75],hp:90,deb:28,cap:6,sh:1,pts:145000,boom:4.6,dmg:150,fx:'fire',big:1},
  pallet:{h:[.7,.55,.7],hp:24,deb:12,cap:40,sh:1,pts:900,col:[0x6b4c30,0x8a6a44,0xa8a090]},
  scrap:{h:[1.1,1.1,1.1],hp:90,deb:44,cap:6,sh:1,pts:6000,big:1},
  // robot cantina
  table:{h:[.62,.5,.62],hp:22,deb:8,cap:26,sh:1,pts:700},
  stool:{h:[.26,.4,.26],hp:8,deb:4,cap:60,sh:1,pts:120},
  bottles:{h:[1,.55,.2],hp:10,deb:30,cap:20,pts:5200,ice:1,sh:1,fx:'glassy',col:[0x6ab04a,0xd88a2a,0xb04030,0x9ad0e0]},
  jukebox:{h:[.6,.95,.42],hp:60,deb:20,cap:3,sh:1,pts:77000,spark:1,fx:'party'},
  vend:{h:[.6,1.15,.48],hp:60,deb:12,cap:10,sh:1,pts:11000,tall:1,lies:1,fx:'cans',onKill:on(fall)},
  keg:{h:[.36,.5,.36],hp:16,deb:6,cap:24,sh:1,pts:1400,boom:3.2,dmg:90,onKill:on(fly)},
  bar:{h:[1,.58,.38],hp:55,deb:12,cap:16,sh:1,pts:3000,col:[0x5a3520,0x3c2416,0x8d9094]},
  // desert outpost
  mast:{h:[.7,6,.7],hp:120,deb:44,cap:4,sh:1,pts:340000,big:1,tall:1,lies:1,onKill:on(fall)},
  silo:{h:[1.4,2.4,1.4],hp:140,deb:40,cap:6,sh:1,pts:260000,boom:9,dmg:260,fx:'fire',big:1},
  sand:{h:[.5,.28,.3],hp:60,deb:5,cap:170,sh:1,pts:60,mat:'cloth',col:[0x8a7452,0x6e5b3e,0xa08a62]},
  boulder:{h:[1.05,1.05,1.05],hp:110,deb:26,cap:20,sh:1,pts:0,mat:'rock',wheel:1.05,onKill:on(roll),big:1,col:[0x8a5c3c,0x6b4630,0xa87850]},
  rock:{h:[1.5,1,1.2],hp:260,deb:34,cap:26,sh:1,pts:0,mat:'rock',big:1,col:[0x8a5c3c,0x6b4630,0xa87850]},
  buggy:{h:[1.5,.8,1],hp:80,deb:28,cap:6,sh:1,pts:64000,boom:5,dmg:170,fx:'fire',big:1},
  flak:{h:[1.5,1.5,1.3],hp:190,deb:44,cap:4,sh:1,pts:900000,boom:5,dmg:170,fx:'missiles',big:1},
  hut:{h:[2,1.35,1.6],hp:170,deb:50,cap:8,sh:1,pts:21000,big:1},
  // ice field
  icerock:{h:[1.3,1.25,1.1],hp:90,deb:40,cap:26,sh:1,pts:0,mat:'ice',ice:1,big:1,col:[0xcfeaf5,0x9ccfe6,0xe8f6fc]},
  spire:{h:[.9,3.2,.9],hp:110,deb:50,cap:12,sh:1,pts:0,mat:'ice',ice:1,big:1,tall:1,onKill:on(fall),col:[0xcfeaf5,0x9ccfe6,0xe8f6fc]},
  icicle:{h:[.4,1.3,.4],hp:8,deb:22,cap:40,sh:1,pts:0,mat:'ice',ice:1,col:[0xcfeaf5,0xe8f6fc]},
  drill:{h:[1.2,2.6,1.2],hp:170,deb:44,cap:4,sh:1,pts:480000,boom:5.5,dmg:180,fx:'fire',big:1,tall:1,onKill:on(fall)}};
for(const k in D)D[k].col??=k==='hut'?[0x8d836c,0x6e5a44,0x2a2c2f]:k==='bin'||k==='loader'?[0xb07a18,0x3a3f42,0x5c6468]:[0x5c6062,0x2a2c2f,0x7c7a74,0x44494c];
Object.assign(DEF,D);

const lump=(r,seed,k=.28,sc=[1,1,1],det=3)=>{const g=new THREE.IcosahedronGeometry(r,det),p=g.attributes.position,R=seeded(seed),A=Array.from({length:9},()=>[R()*2-1,R()*2-1,R()*2-1,.45+R()*.4]),v=new THREE.Vector3();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const n=v.clone().normalize();let d=1;for(const[a,b,c,q]of A){const t=(n.x*a+n.y*b+n.z*c)/Math.hypot(a,b,c)-q;if(t>0)d-=t*k*2.6;}d+=Math.sin(n.x*9+seed)*Math.sin(n.y*8)*Math.sin(n.z*10)*.05;p.setXYZ(i,v.x*d*sc[0],v.y*d*sc[1],v.z*d*sc[2]);}g.computeVertexNormals();return g;};
const leaf=(g,x,y,z,l,w,c,rx,ry,bend=.35)=>{const q=new THREE.PlaneGeometry(w,l,2,3),p=q.attributes.position;for(let i=0;i<p.count;i++){const t=p.getY(i)/l+.5,e=Math.sin(Math.min(1,t*1.02)*Math.PI*.93+.15);p.setXYZ(i,p.getX(i)*Math.max(.04,e),t*l*(1-bend*t*.5),-t*t*l*bend+Math.abs(p.getX(i))*.35);}q.computeVertexNormals();const m=new THREE.Matrix4().makeRotationY(ry).multiply(new THREE.Matrix4().makeRotationX(-rx));q.applyMatrix4(m);g.add(q,x,y,z,c,[0,.62,0]);};
const crystal=(r0,r1,h,s,seed)=>{const g=new THREE.CylinderGeometry(r1,r0,h,s,5),p=g.attributes.position,R=seeded(seed),o={};for(let i=0;i<p.count;i++){const k=p.getY(i).toFixed(2)+'|'+Math.round(Math.atan2(p.getZ(i),p.getX(i))*9);o[k]??=.8+R()*.42;p.setXYZ(i,p.getX(i)*o[k],p.getY(i),p.getZ(i)*o[k]);}const n=g.toNonIndexed();n.computeVertexNormals();return n;};

const BUILD={
  slab(g){g.box(0,-.38,0,.9,.22,.7,BK,DK,{b:.05}).cyl(0,-.18,0,.16,.2,.34,GR,CH,{s:14}).box(0,.05,0,2.26,.14,.92,0xaab0b0,[.75,.35,0],{b:.05}).box(0,.14,0,2.1,.05,.78,0x2b3134,RB,{b:.02});
    for(const s of[-1,1]){g.box(0,.16,s*.47,2.2,.06,.05,GR,CH,{b:.015}).box(s*.75,.26,s*.42,.12,.24,.1,0x8e7020,MT,{b:.02}).box(-s*.3,.24,s*.44,.1,.18,.08,GR,CH,{b:.02});}g.box(-1.05,.3,0,.1,.38,.5,0xaab0b0,[.7,.4,0],{b:.03}).box(-.99,.34,0,.02,.16,.3,0x7ad0c0,GL(1.1),{b:.004});
    g.cyl(.9,-.25,.3,.03,.03,.5,BK,RB,{rz:.5,s:6}).cyl(.6,-.25,-.3,.03,.03,.6,0x8a2f22,RB,{rz:-.6,s:6});},
  arm(g){g.cyl(0,-1.18,0,.42,.5,.24,BK,DK,{s:20}).cyl(0,-.98,0,.3,.34,.2,0xd8d6cc,PL,{s:20}).ring(0,-.86,0,.3,.03,0x8e7020,MT,{rx:HP});
    g.box(0,-.42,-.04,.3,1,.34,0xd8d6cc,PL,{b:.07,rx:-.12}).cyl(0,.1,-.1,.21,.21,.46,BK,DK,{rz:HP,s:18}).box(0,.56,.1,.24,.95,.26,0xd8d6cc,PL,{b:.06,rx:.42}).cyl(0,.98,.28,.17,.17,.4,BK,DK,{rz:HP,s:16}).box(0,.9,.52,.18,.2,.55,0xb04a20,MT,{b:.04,rx:.35});
    g.cyl(0,.72,.78,.05,.07,.34,GR,CH,{rx:.9,s:10}).cyl(0,.6,.92,.008,.035,.14,0x9ae8ff,GL(3),{rx:.9+Math.PI,s:8});for(const s of[-1,1])g.cyl(s*.2,.3,.02,.025,.025,1.15,BK,RB,{rx:.25,s:6}).cyl(s*.13,.55,-.06,.04,.04,.7,GR,CH,{rx:.42,s:8});},
  pod(g){g.box(0,-1.2,0,1.2,.3,1.15,BK,DK,{b:.06}).box(0,1.2,-.05,1.16,.3,1.05,0xc9ccc8,PL,{b:.1}).box(0,0,-.46,1.1,2.3,.2,0xc9ccc8,PL,{b:.06}).box(0,1.2,.5,.7,.08,.03,0x8ad8e8,GL(1.5),{b:.01});
    for(const s of[-1,1])g.box(s*.5,0,0,.14,2.2,.8,0xc9ccc8,PL,{b:.05}).box(s*.5,-.1,.42,.09,1.9,.05,BK,DK,{b:.015}).cyl(s*.6,0,-.25,.04,.04,2.1,GR,CH,{s:8});
    g.box(0,0,-.3,.84,2,.06,0x1d4652,GL(.5),{b:.01});
    // the sleeper behind frosted glass
    g.ball(0,.72,.02,.15,0x0d1719,RB,{s:12}).box(0,.32,.02,.52,.5,.24,0x0d1719,RB,{b:.1}).box(0,-.1,.02,.3,.3,.2,0x0d1719,RB,{b:.06});for(const s of[-1,1])g.box(s*.33,.18,.03,.13,.72,.16,0x0d1719,RB,{b:.05}).box(s*.13,-.58,.02,.17,.84,.2,0x0d1719,RB,{b:.06});
    for(let i=0;i<5;i++)g.box(-.36+i*.18,0,.37,.012,2,.012,0x9ad8e0,GL(.35),{b:.002});for(const y of[-.95,-.3,.55,.98])g.box(0,y,.4,.92,.05,.06,GR,CH,{b:.015});g.box(.3,-.72,.44,.24,.16,.02,0x1c3038,[.1,.2,0]).box(.3,-.72,.455,.18,.05,.01,0x60e0a0,GL(2));},
  rackbot(g){g.box(0,-1.4,0,1.6,.2,.95,BK,DK,{b:.05});for(const s of[-1,1])g.box(s*.76,.05,-.3,.13,2.8,.16,0xb04a20,MT,{b:.03}).box(s*.76,-1.15,.05,.1,.5,.5,0xb04a20,MT,{b:.03});g.box(0,1.4,-.3,1.66,.16,.22,0xb04a20,MT,{b:.04}).box(0,1.32,-.02,.14,.14,.6,BK,DK,{b:.02}).box(0,.35,-.36,.5,1.5,.08,BK,DK,{b:.02});
    for(let i=0;i<6;i++)g.box((i%2?.55:-.55),-.6+i*.3,-.3,.22,.1,.1,GR,CH,{b:.02});for(const s of[-1,1])g.cyl(s*.34,.95,-.15,.022,.022,.85,BK,RB,{s:6,rz:s*.25}).ring(s*.24,.55,-.02,.07,.018,GR,CH,{s:12});g.box(.76,.6,-.19,.05,.3,.05,0xff8a30,GL(2),{b:.01});},
  bin(g){g.box(0,-.48,0,1.5,.14,1.1,BK,DK,{b:.03});for(const s of[-1,1])g.box(s*.76,-.05,0,.06,.9,1.14,0x5c6468,MT,{b:.015}).box(0,-.05,s*.57,1.54,.9,.06,0x5c6468,MT,{b:.015}).box(0,.4,s*.58,1.6,.07,.09,0x8e7020,MT,{b:.015}).box(s*.78,.4,0,.09,.07,1.2,0x8e7020,MT,{b:.015});
    const R=seeded(5);for(let i=0;i<15;i++){const x=(R()-.5)*1.2,z=(R()-.5)*.85,c=[0x7c8284,0x8a3420,0x4a4d50,0x94761e][i%4];if(i%3===0)g.ball(x,.32+R()*.14,z,.15,c,MT,{s:12});else g.box(x,.28+R()*.22,z,.13,.13,.55,c,MT,{b:.04,rx:R()*3,ry:R()*3}).cyl(x+.12,.34,z,.035,.035,.45,GR,CH,{rx:R()*3,rz:R()*3,s:6});}},
  gas(g){g.cyl(0,-.06,0,.19,.19,1.05,W,[.25,.35,0],{s:18}).ball(0,.46,0,.19,W,[.25,.35,0],{sc:[1,.7,1],s:18}).cyl(0,-.66,0,.21,.21,.16,BK,DK,{s:16}).cyl(0,.62,0,.05,.06,.14,GR,CH).box(0,.69,0,.2,.04,.05,0x8a2f22,MT,{b:.01}).cyl(0,.16,0,.194,.194,.16,0xd8d4c8,PL,{s:18});for(const s of[-1,1])g.box(s*.14,.62,0,.02,.22,.14,GR,CH,{b:.005});},
  server(g){g.box(0,-1.38,0,1.18,.12,.88,BK,DK,{b:.02}).box(0,0,-.03,1.14,2.76,.8,0x191c1f,[.55,.45,0],{b:.03}).box(0,1.4,0,1.18,.08,.88,0x2e3336,DK,{b:.02});
    for(let i=0;i<11;i++){const y=-1.16+i*.225;g.box(0,y,.38,1,.19,.05,i%4===2?0x3a4046:0x25292c,[.6,.4,0],{b:.012}).box(-.44,y,.41,.03,.13,.02,GR,CH,{b:.004}).box(.44,y,.41,.03,.13,.02,GR,CH,{b:.004});
      for(let k=0;k<5;k++)if((i*7+k*5)%4)g.box(-.3+k*.07,y+.03,.41,.03,.018,.006,(i*3+k)%7===0?0xff6a30:(i+k)%3?0x30d8ff:0x40ff90,GL(3.5),{b:.001});g.box(.16,y,.408,.34,.1,.004,0x0c1012,RB,{b:.001});}
    for(const s of[-1,1])g.box(s*.56,0,.4,.03,2.6,.05,0x30c8f0,GL(.9),{b:.006}).box(s*.575,0,-.03,.01,2.2,.5,0x2e3336,DK,{b:.003});for(let i=0;i<5;i++)g.cyl(-.3+i*.15,1.3,-.4,.03,.03,.5,[0x1a4a8a,BK,0x8a2f22][i%3],RB,{rx:.3,s:6});},
  chiller(g){g.box(0,-.8,0,2.2,.16,1.4,BK,DK,{b:.03}).box(0,0,0,2.1,1.5,1.3,0xa4aaaa,MT,{b:.06});for(const s of[-1,1]){g.cyl(s*.5,.82,0,.44,.44,.12,BK,DK,{s:26}).ring(s*.5,.88,0,.43,.03,GR,CH,{rx:HP,s:28});for(let i=0;i<5;i++)g.box(s*.5,.86,0,.8,.02,.1,0x3a4046,MT,{ry:i*.628,rx:.3,b:.005});for(let i=0;i<8;i++)g.box(0,-.5+i*.14,s*.66,1.7,.05,.05,0x3a4046,MT,{rx:s*.5,b:.01});}
    g.cyl(1.05,.2,.3,.09,.09,1.1,0xa87040,CH,{s:10}).cyl(1.05,.2,-.3,.09,.09,1.1,0xa87040,CH,{s:10}).box(-.7,.35,.665,.4,.24,.02,0x1c3038,[.1,.2,0]).box(-.7,.35,.68,.3,.08,.01,0x8ad8ff,GL(1.5));},
  breaker(g){g.box(0,0,0,1.36,2.08,.6,0x74766a,MT,{b:.04}).box(0,0,.31,.06,1.9,.03,BK,DK);for(const s of[-1,1])g.box(s*.34,.1,.32,.56,1.7,.04,0x7e8074,MT,{b:.015}).box(s*.34,.6,.35,.34,.26,.02,0x9a7c28,PL,{b:.004}).box(s*.1,-.1,.36,.05,.3,.05,GR,CH,{b:.01}).cyl(s*.34,1.05,0,.1,.1,.2,BK,RB);for(let i=0;i<4;i++)g.box(.34,-.3-i*.14,.35,.4,.05,.02,BK,DK);g.box(-.34,.1,.35,.12,.05,.02,0xff5030,GL(3)).box(-.34,.22,.35,.12,.05,.02,0x50ff90,GL(2));},
  tankw(g){g.cyl(0,-1.42,0,1.02,1.05,.34,BK,DK,{s:30}).cyl(0,1.44,0,1.04,.98,.3,0xb8bcb8,MT,{s:30}).ring(0,-1.2,0,.96,.06,GR,CH,{rx:HP,s:36}).ring(0,1.26,0,.96,.05,GR,CH,{rx:HP,s:36}).cyl(0,0,0,.92,.92,2.5,0x164f4a,[.1,.05,.34],{s:36}).cyl(0,1.16,0,.925,.925,.2,0x0e1c1c,[.3,.1,0],{s:36}).cyl(0,1.02,0,.93,.93,.05,0xbfeee4,GL(.8),{s:36});
    const R=seeded(3);for(let i=0;i<26;i++){const a=R()*6.28,l=.5+R()*1.3,k=(R()-.5)*.35,c=[0x1f5a34,0x123c2c,0x2f7440][i%3],q=[];for(let n=0;n<5;n++){const t=n/4,b=a+Math.sin(t*5+i)*.05+k*t;q.push(new THREE.Vector3(Math.cos(b)*.925,-1.2+l*t,Math.sin(b)*.925));}g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q),7,.016+R()*.012,4),0,0,0,c,[0,.3,.1]);}for(let i=0;i<16;i++){const a=R()*6.28;g.ball(Math.cos(a)*.925,-1+R()*1.9,Math.sin(a)*.925,.012+R()*.022,0xcff4ec,[0,.1,.6],{s:6,t:4});}for(let i=0;i<4;i++){const a=i*HP+.785;g.cyl(Math.cos(a)*.99,0,Math.sin(a)*.99,.04,.04,2.6,GR,CH,{s:10});}
    g.cyl(0,1.58,0,.2,.2,.1,GR,CH,{s:14}).box(.0,-1.42,1.02,.5,.18,.06,0x8a8f8c,MT,{b:.015}).box(0,-1.42,1.055,.3,.06,.01,0x60e0a0,GL(1.6));},
  bed(g){g.box(0,-.12,0,3.2,.56,1.4,0x8d9290,MT,{b:.05}).box(0,.17,0,3.05,.06,1.24,0x2c1f15,RB,{b:.01}).box(0,-.38,0,3.24,.1,1.44,BK,DK,{b:.02});for(const s of[-1,1])g.box(0,.16,s*.68,3.2,.08,.08,0x5c6462,MT,{b:.015}).box(s*1.58,.16,0,.08,.08,1.4,0x5c6462,MT,{b:.015}).box(0,-.1,s*.705,2.6,.05,.01,0xd070d8,GL(.5),{b:.002});
    const R=seeded(8);for(let i=0;i<26;i++)g.ball((R()-.5)*2.9,.2,(R()-.5)*1.1,.05+R()*.05,0x3b2a1c,RB,{s:6,t:4});},
  plant(g){const R=seeded(12);for(let i=0;i<26;i++){const a=i*2.4,t=i/26,l=.5+R()*.55;leaf(g,Math.cos(a)*.05,-.8+t*.5,Math.sin(a)*.05,l,.16+R()*.1,[0x3c6a26,0x5d8f35,0x2b5122,0x739e40][i%4],.35+t*.1+R()*.75,a,.7);}for(let i=0;i<5;i++){const a=i*1.3+.4;g.cyl(Math.cos(a)*.14,-.35,Math.sin(a)*.14,.012,.02,.95,0x54762e,[0,.7,0],{rx:Math.sin(a)*.25,rz:-Math.cos(a)*.25,s:5}).ball(Math.cos(a)*.27,.14,Math.sin(a)*.27,.075,[0xc8402a,0xd88a2a,0x9a3a8a][i%3],[0,.35,.05],{s:10});}},
  tree(g){g.cyl(0,-1.95,0,.55,.44,.7,0x9a9d98,[.1,.6,0],{s:18}).cyl(0,-1.61,0,.5,.5,.04,0x2c1f15,RB,{s:18}).ring(0,-1.62,0,.54,.035,0x6a6e6a,MT,{rx:HP,s:22}).cyl(0,-.65,0,.075,.14,2,0x5b4029,[0,.9,0],{s:9,rz:.04}).cyl(.14,.45,.05,.04,.08,.9,0x5b4029,[0,.9,0],{rz:-.35,s:7}).cyl(-.15,.35,-.04,.04,.07,.8,0x5b4029,[0,.9,0],{rz:.45,s:7});
    const R=seeded(21);for(let i=0;i<150;i++){const a=i*2.4,y=R(),r=(.35+.65*Math.sqrt(R()))*Math.sin(.35+y*2.5)*1.05;leaf(g,Math.cos(a)*r,.25+y*1.75,Math.sin(a)*r,.34+R()*.22,.17+R()*.08,[0x35602a,0x4b7c30,0x294c24,0x6a9238][(i*7)%4],.6+R()*1.5,a+(R()-.5)*2,.4);}},
  turbine(g){ // wheel turns on x
    g.cyl(0,0,0,.42,.42,1.08,GR,CH,{rz:HP,s:24}).cyl(0,0,0,.62,.62,.5,BK,DK,{rz:HP,s:26}).ring(0,0,0,1.96,.14,0x8a8f94,CH,{ry:HP,s:52});for(const s of[-1,1])g.ring(s*.2,0,0,1.98,.06,0x5b6166,MT,{ry:HP,s:52}).ring(s*.3,0,0,.55,.05,0xa87040,CH,{ry:HP,s:28}).ball(s*.52,0,0,.3,0x8a3420,MT,{sc:[.55,1,1],s:18});
    for(let i=0;i<22;i++){const a=i*Math.PI*2/22,b=new THREE.BoxGeometry(.045,1.3,.34,1,3,1),p=b.attributes.position;for(let k=0;k<p.count;k++){const y=p.getY(k),t=.9-y*.42,x=p.getX(k),z=p.getZ(k);p.setXYZ(k,x*Math.cos(t)+z*Math.sin(t),y,-x*Math.sin(t)+z*Math.cos(t));}b.computeVertexNormals();g.add(b.toNonIndexed(),0,Math.cos(a)*1.22,Math.sin(a)*1.22,0xaab0b2,[.9,.28,0],a,0,0);}},
  trafo(g){g.box(0,-1.18,0,2.2,.22,1.5,BK,DK,{b:.04}).box(0,-.2,0,1.7,1.75,1.05,0x5e6c62,MT,{b:.06});for(const s of[-1,1])for(let i=0;i<9;i++)g.box(-.72+i*.18,-.25,s*.66,.05,1.5,.3,0x566359,MT,{b:.012});for(let i=0;i<3;i++){const x=-.55+i*.55;g.cyl(x,.8,0,.1,.16,.25,BK,DK,{s:12});for(let k=0;k<4;k++)g.cyl(x,.9+k*.09,0,.16-k*.015,.16-k*.015,.045,0x6e2f1e,[.1,.2,0],{s:16});g.cyl(x,1.24,0,.05,.05,.12,GR,CH).ball(x,1.24,0,.06,0x9ac8ff,GL(2.4),{s:10});}
    g.box(0,-.1,.82,.5,.4,.02,0x9a7c28,PL,{b:.004}).add(new THREE.ConeGeometry(.15,.02,3).rotateX(HP),0,-.1,.835,0x15171a,PL).cyl(.95,-.2,0,.16,.16,1.2,0x566359,MT,{s:12});},
  chimney(g){g.cyl(0,-3.1,0,.9,.95,.6,BK,DK,{s:22}).cyl(0,0,0,.66,.72,6.4,0x80776a,[.45,.5,0],{s:24}).cyl(0,3.2,0,.85,.7,.4,BK,DK,{s:22});for(let i=0;i<7;i++)g.cyl(0,-2.5+i*.88,0,.78,.78,.14,i%3===1?0x8e7020:0x55504a,MT,{s:24});for(let i=0;i<3;i++){const a=i*2.1;g.cyl(Math.cos(a)*.78,0,Math.sin(a)*.78,.06,.06,6.2,[0xa87040,GR,0x6e2a1c][i],CH,{s:8});}g.ring(0,-1.4,.82,.26,.035,0x8a2f22,MT,{s:20}).box(0,-1.4,.82,.48,.04,.03,0x8a2f22,MT).cyl(0,-1.4,.72,.05,.05,.2,GR,CH,{rx:HP});for(let i=0;i<14;i++)g.box(0,-2.7+i*.42,-.8,.4,.035,.05,GR,CH,{b:.008});for(const s of[-1,1])g.box(s*.2,0,-.8,.04,6,.05,GR,CH,{b:.008});},
  stack(g){const C=[0x8a3a26,0x3c5664,0x8a7434];for(let n=0;n<3;n++){const y=-2.2+n*2.2,c=C[n];g.box(0,y,0,2.4,2.1,1.7,c,MT,{b:.04});for(let i=-5;i<=5;i++)for(const s of[-1,1])g.box(i*.21,y,s*.86,.1,1.86,.06,c,MT,{b:.02});for(const a of[-1,1])for(const b of[-1,1])g.box(a*1.2,y,b*.85,.13,2.2,.13,0x2a2d30,DK,{b:.015}).box(0,y+a*1.05,b*.85,2.5,.12,.13,0x2a2d30,DK,{b:.015});
      for(const s of[-1,1]){g.box(1.215,y,s*.42,.04,1.85,.8,c,MT,{b:.01});for(const q of[.16,.62])g.cyl(1.255,y,s*q,.022,.022,1.9,0x9a9d9a,CH,{s:6});g.box(1.27,y-.1,s*.38,.03,.05,.3,0x9a9d9a,CH,{b:.005});}g.box(.45,y+.45,.9,.8,.3,.006,0xc8c4b8,PL,{b:.001}).box(-.6,y+.55,-.9,.6,.22,.006,0xc8c4b8,PL,{b:.001});}
    for(const a of[-1,1])g.box(a*.95,0,.92,.06,6.5,.02,0xb07a20,RB,{b:.004}).box(a*.95,0,-.92,.06,6.5,.02,0xb07a20,RB,{b:.004});},
  reel(g){for(const s of[-1,1]){g.cyl(s*.5,0,0,1.08,1.08,.1,0x7a5634,[0,.8,0],{rz:HP,s:36}).ring(s*.5,0,0,1.06,.05,0x3a3a38,DK,{ry:HP,s:40}).cyl(s*.57,0,0,.22,.22,.05,GR,CH,{rz:HP,s:14});for(let i=0;i<6;i++)g.box(s*.56,0,0,.03,1.95,.1,0x66472b,[0,.85,0],{rx:i*.5236,b:.006});}for(let i=0;i<9;i++)g.ring(-.4+i*.1,0,0,.74,.06,i%2?0x17191b:0x202427,RB,{ry:HP,s:30});g.cyl(0,0,0,.72,.72,.86,0x17191b,RB,{rz:HP,s:28});},
  loader(g){g.box(-.35,-.35,0,1.6,.75,1.2,0xb07a18,MT,{b:.09}).box(-.95,.05,0,.5,.6,1.1,0xb07a18,MT,{b:.12}).box(-.3,.1,0,.6,.2,.6,BK,RB,{b:.06}).box(-.58,.4,0,.14,.6,.55,BK,RB,{b:.05});for(const s of[-1,1]){g.cyl(.35,-.72,s*.55,.33,.33,.26,0x15171a,RB,{rx:HP,s:22}).cyl(.35,-.72,s*.69,.16,.16,.02,GR,CH,{rx:HP,s:14}).cyl(-.85,-.76,s*.52,.28,.28,.22,0x15171a,RB,{rx:HP,s:20}).cyl(-.85,-.76,s*.64,.13,.13,.02,GR,CH,{rx:HP,s:12}).box(.12,.35,s*.5,.07,1.1,.07,BK,DK,{b:.015}).box(-.85,.5,s*.5,.07,.85,.07,BK,DK,{b:.015}).box(.58,.1,s*.32,.1,1.9,.12,0x2e3336,DK,{b:.02}).box(1,-.88,s*.3,.8,.07,.14,GR,CH,{b:.015}).box(.49,-.1,s*.45,.06,.12,.16,0xffe8b0,GL(2.6),{b:.01});}
    g.box(-.36,.93,0,1.1,.07,1.1,BK,DK,{b:.02}).box(.66,-.5,0,.06,.5,.8,0x2e3336,DK,{b:.015}).cyl(-.3,1,0,.06,.07,.09,0xffa020,GL(2.5),{s:12}).ring(.05,.3,0,.15,.02,0x15171a,RB,{rz:.3,ry:HP,s:16}).box(-1.19,-.1,0,.02,.3,.8,0x15171a,RB,{b:.005});},
  pallet(g){for(const y of[-.52,-.4])for(let i=0;i<5;i++)g.box(0,y,-.56+i*.28,1.36,.03,.2,0x8a6a44,[0,.85,0],{b:.008});for(let i=-1;i<2;i++)g.box(i*.58,-.46,0,.12,.1,1.3,0x6b4c30,[0,.9,0],{b:.01});const R=seeded(6);for(let y=0;y<2;y++)for(let a=0;a<2;a++)for(let b=0;b<2;b++)g.box(-.32+a*.64,-.16+y*.44,-.32+b*.64,.58,.41,.58,[0xa0845c,0x8f7550,0xb0946a][(a+b*2+y)%3],[0,.85,0],{b:.02,ry:(R()-.5)*.08}).box(-.32+a*.64,-.16+y*.44,-.32+b*.64,.09,.415,.585,0xc8b890,[0,.5,0],{b:.004});},
  scrap(g){g.add(lump(.85,4,.4),0,0,0,0x3a3c3e,DK);const R=seeded(17);for(let i=0;i<70;i++){const a=R()*6.28,b=Math.acos(R()*2-1),x=Math.sin(b)*Math.cos(a),y=Math.cos(b),z=Math.sin(b)*Math.sin(a),c=[0x6a3a24,0x5a5d60,0x8a7434,0x3c5664,0x7c8284][i%5];if(i%3)g.box(x*.86,y*.86,z*.86,.15+R()*.4,.06+R()*.16,.15+R()*.45,c,MT,{rx:R()*3,ry:R()*3,rz:R()*3,b:.02});else g.cyl(x*.84,y*.84,z*.84,.05+R()*.08,.05+R()*.08,.3+R()*.6,c,CH,{rx:R()*3,rz:R()*3,s:8});}},
  table(g){g.cyl(0,-.47,0,.34,.38,.06,GR,CH,{s:22}).cyl(0,-.05,0,.06,.07,.85,GR,CH,{s:12}).cyl(0,.4,0,.6,.6,.06,0x4a2c1a,[.05,.28,0],{s:30}).ring(0,.4,0,.6,.032,0xa89058,CH,{rx:HP,s:34});for(const[x,z,c]of[[.2,.1,0xd88a2a],[-.15,-.25,0x6ab04a],[-.3,.15,0xb04030]])g.cyl(x,.52,z,.045,.04,.17,c,[0,.08,.35],{s:10}).cyl(x,.46,z,.05,.05,.03,GR,CH,{s:10});},
  stool(g){g.cyl(0,-.38,0,.22,.25,.04,GR,CH,{s:18}).cyl(0,-.05,0,.035,.035,.65,GR,CH,{s:8}).cyl(0,.3,0,.24,.21,.14,0x8a2418,[0,.4,0],{s:20}).ring(0,.26,0,.235,.02,GR,CH,{rx:HP,s:20}).ring(0,-.18,0,.15,.014,GR,CH,{rx:HP,s:16});},
  bottles(g){for(const y of[-.52,0,.52])g.box(0,y,0,2,.04,.36,0x3c2416,[0,.4,0],{b:.01});for(const y of[-.48,.04])g.box(0,y,-.02,1.9,.01,.26,0xffb060,GL(1.1),{b:.002});const R=seeded(9);for(const y of[-.5,.02])for(let i=0;i<15;i++){const c=[0x5aa03a,0xc87820,0xa03426,0x8ac4d8,0xd8c070,0x4060b0][R()*6|0],x=-.9+i*.128,h=.22+R()*.12;g.cyl(x,y+h/2,.02+(i%2)*.08,.045,.045,h,c,[0,.06,.28],{s:9}).cyl(x,y+h+.045,.02+(i%2)*.08,.016,.03,.09,c,[0,.06,.2],{s:7}).box(x,y+h*.45,.068+(i%2)*.08,.06,h*.4,.004,0xd8d0b8,PL,{b:.001});}},
  jukebox(g){g.box(0,-.8,0,1.2,.3,.8,BK,DK,{b:.05}).box(0,-.1,-.02,1.14,1.3,.72,0x4a1c14,[.05,.2,0],{b:.08}).cyl(0,.52,-.02,.57,.57,.72,0x4a1c14,[.05,.2,0],{rx:HP,s:36});for(const[r,c]of[[.52,0xff5a2a],[.45,0xffc040],[.38,0x40d8ff]])g.ring(0,.5,.35,r,.026,c,GL(2.6),{s:40});for(const s of[-1,1])g.box(s*.52,-.1,.36,.05,1.15,.05,0xff5a2a,GL(2.4),{b:.01}).box(s*.45,-.1,.36,.05,1.15,.05,0xffc040,GL(2.2),{b:.01});
    g.box(0,.3,.345,.66,.3,.02,0xffe0b0,GL(.9),{b:.005});for(let i=0;i<8;i++)g.box(-.28+i*.08,.3,.36,.055,.2,.006,i%2?0x2c1a12:0x6a2a1c,PL,{b:.001});for(let i=0;i<9;i++)g.box(-.32+i*.08,-.4,.35,.03,.6,.04,0xb89858,CH,{b:.008});for(let i=0;i<10;i++)g.box(-.3+i*.066,.06,.37,.045,.03,.03,0xe8e0d0,PL,{b:.006});},
  vend(g){g.box(0,0,0,1.18,2.28,.94,0x8a2418,[.3,.4,0],{b:.05}).box(-.16,.2,.46,.76,1.5,.04,0x0e1214,[.1,.1,0],{b:.01}).box(-.16,.2,.455,.7,1.42,.03,0xfff0d8,GL(.28),{b:.005});for(let y=0;y<5;y++)for(let x=0;x<5;x++)g.cyl(-.43+x*.135,-.36+y*.29,.485,.045,.045,.17,[0xc83a26,0x3a7ac8,0xd8a030,0x48a058,0xd8d4c8][(x+y*2)%5],[.6,.3,.1],{s:9});for(let y=0;y<5;y++)g.box(-.16,-.47+y*.29,.49,.72,.02,.05,GR,CH,{b:.004});g.box(.42,.3,.475,.24,.5,.02,BK,DK,{b:.008}).box(.42,.42,.49,.16,.1,.01,0x60ff9a,GL(1.5)).box(-.16,-.8,.47,.7,.22,.04,BK,DK,{b:.01}).box(0,1.02,.475,1,.16,.02,0xffc860,GL(1.6),{b:.005});},
  keg(g){g.cyl(0,0,0,.33,.33,.72,0xa4aaac,[.9,.3,0],{s:22});for(const y of[-.22,.22])g.ring(0,y,0,.335,.03,0x8a9094,CH,{rx:HP,s:24});for(const s of[-1,1])g.cyl(0,s*.43,0,.3,.3,.12,0x8a9094,CH,{s:20,open:1});g.cyl(0,.4,0,.06,.06,.12,BK,DK).cyl(0,0,0,.338,.338,.2,0xa86a1c,PL,{s:22});},
  bar(g){g.box(0,-.04,-.02,2,1.02,.6,0x44261a,[0,.45,0],{b:.02}).box(0,.52,0,2.02,.1,.8,0x2a1710,[.1,.12,0],{b:.03}).cyl(0,-.38,.36,.03,.03,2,0xb89858,CH,{rz:HP,s:10});for(const s of[-.67,0,.67])g.box(s,-.02,.29,.58,.72,.03,0x53301f,[0,.4,0],{b:.03});g.box(0,.44,.33,1.96,.02,.02,0xff8a40,GL(1.8),{b:.004});},
  mast(g){const s=.62,C=i=>i%2?0xb8b4a8:0x9a3424;for(const a of[-1,1])for(const b of[-1,1])for(let i=0;i<4;i++)g.box(a*s*(1-i*.17),-4.5+i*3,b*s*(1-i*.17),.12,3,.12,C(i),MT,{b:.02,rz:a*.035,rx:-b*.035});for(let i=0;i<12;i++){const y=-5.5+i*.95,w=s*(1-i*.053);for(const k of[-1,1])g.box(0,y,k*w,w*2,.06,.06,C(i>>2),MT,{b:.01}).box(k*w,y,0,.06,.06,w*2,C(i>>2),MT,{b:.01}).box(0,y+.45,k*w,.05,Math.hypot(w*2,.9),.05,C(i>>2),MT,{b:.008,rz:(i%2?1:-1)*Math.atan2(w*2,.9)}).box(k*w,y+.45,0,.05,Math.hypot(w*2,.9),.05,C(i>>2),MT,{b:.008,rx:(i%2?1:-1)*Math.atan2(w*2,.9)});}
    g.add(new THREE.SphereGeometry(1.1,24,10,0,6.3,0,1),.5,3.2,.3,0xc8c4b8,[.3,.5,0],0,0,-1.9).cyl(0,5.6,0,.03,.05,1.2,GR,CH,{s:8}).ball(0,5.95,0,.09,0xff3020,GL(6),{s:10}).box(-.3,2.1,0,.3,.9,.5,0x8d9290,MT,{b:.04});},
  silo(g){g.cyl(0,-.1,0,1.3,1.3,3.9,0xb0a890,[.35,.5,0],{s:34}).ball(0,1.85,0,1.3,0xb0a890,[.35,.5,0],{sc:[1,.36,1],s:30}).cyl(0,-2.2,0,1.38,1.4,.4,BK,DK,{s:30});for(const y of[-1.5,-.4,.7,1.6])g.ring(0,y,0,1.31,.045,0x7a7264,MT,{rx:HP,s:40});g.cyl(0,.15,0,1.312,1.312,.55,0x9a3a20,[.2,.5,0],{s:34});for(let i=0;i<13;i++)g.box(0,-1.8+i*.32,1.42,.42,.03,.04,GR,CH,{b:.006});for(const s of[-1,1])g.box(s*.21,0,1.42,.04,4.2,.04,GR,CH,{b:.008});g.cyl(.9,-1.7,.95,.14,.14,.9,0x6e2a1c,MT,{rx:HP,s:12}).ring(.9,-1.7,1.35,.18,.03,0x8e7020,MT,{s:16});},
  sand(g){const q=new THREE.SphereGeometry(1,14,10),p=q.attributes.position,e=(v,k)=>Math.sign(v)*Math.pow(Math.abs(v),k);for(let i=0;i<p.count;i++){const x=e(p.getX(i),.55),y=e(p.getY(i),.7),z=e(p.getZ(i),.6);p.setXYZ(i,x*.47,y*.25*(1-.25*x*x)+Math.sin(x*7+z*5)*.012-(1-x*x)*.015,z*.29*(1-.15*x*x));}q.computeVertexNormals();g.add(q,0,0,0,0xa08f70,[0,.95,0]);g.box(.47,0,0,.08,.12,.34,0x857050,[0,.95,0],{b:.03});},
  boulder(g){g.add(lump(1.08,31,.2,[1,1,1],4),0,0,0,W,[0,.95,0]);},
  rock(g){g.add(lump(1.3,13,.34,[1.2,.9,.98],4),0,-.1,0,W,[0,.95,0]).add(lump(.5,5,.3,[1,.8,1]),1.1,-.72,.6,W,[0,.95,0]).add(lump(.36,8,.3),-1.1,-.8,-.6,W,[0,.95,0]);},
  buggy(g){g.box(-.1,-.12,0,2.5,.4,1,0x7a6a4c,MT,{b:.1}).box(.95,.08,0,.8,.3,.9,0x7a6a4c,MT,{b:.1,t:[.7,.9,-.1,0]}).box(-.95,.16,0,.7,.45,.9,0x2e3336,DK,{b:.06});for(const s of[-1,1]){for(const x of[-.95,.98])g.cyl(x,-.36,s*.78,.44,.44,.36,0x1a1a19,RB,{rx:HP,s:22}).cyl(x,-.36,s*.97,.22,.22,.03,0x8a8468,MT,{rx:HP,s:14}).ring(x,-.36,s*.78,.42,.05,0x242322,RB,{s:22});g.cyl(.45,.38,s*.46,.035,.035,.95,BK,CH,{rz:.5,s:8}).cyl(-.55,.38,s*.46,.035,.035,.85,BK,CH,{rz:-.15,s:8}).cyl(-.02,.78,s*.46,.035,.035,1,BK,CH,{rz:HP,s:8}).box(1.36,.05,s*.3,.05,.14,.2,0xffe8b0,GL(2),{b:.01}).box(-.05,.2,s*.22,.4,.42,.34,BK,RB,{b:.05});}g.cyl(-.5,.78,0,.035,.035,.95,BK,CH,{rx:HP,s:8}).cyl(.24,.78,0,.035,.035,.95,BK,CH,{rx:HP,s:8}).cyl(-1,.6,.25,.07,.07,.5,0x8a8468,MT,{s:10}).box(-1,.45,-.2,.4,.3,.4,0x4c5a3c,MT,{b:.03});},
  flak(g){g.cyl(0,-1.36,0,1.25,1.3,.28,BK,DK,{s:30}).cyl(0,-1.1,0,.8,.95,.3,0x5c5a48,MT,{s:26}).box(-.3,-.45,0,1.3,1,1.5,0x6e6a50,MT,{b:.12}).box(.42,-.2,0,.1,1.4,2.2,0x6e6a50,MT,{b:.04,rz:-.15});for(const s of[-1,1])g.cyl(.5,.35,s*.34,.12,.16,1.3,0x3a3f42,[.8,.4,0],{rz:-.95,s:16}).cyl(1.25,.9,s*.34,.065,.085,1.5,0x3a3f42,[.85,.35,0],{rz:-.95,s:14}).cyl(1.82,1.31,s*.34,.1,.1,.2,BK,CH,{rz:-.95,s:12}).cyl(-.35,-.1,s*.84,.35,.35,.14,BK,DK,{rx:HP,s:20}).box(-.5,.2,s*.34,.7,.35,.26,0x4c5a3c,MT,{b:.03});g.box(-.95,-.2,0,.2,.5,.5,BK,RB,{b:.05});},
  hut(g){g.box(0,-1.25,0,4,.2,3.2,BK,DK,{b:.03}).box(0,.05,0,3.8,2.5,3,0x9a8f78,MT,{b:.06});for(let i=0;i<15;i++)for(const s of[-1,1])g.box(-1.75+i*.25,.05,s*1.51,.1,2.3,.05,0x8d836c,MT,{b:.015});g.box(0,1.32,0,4.1,.1,3.3,0x6e5a44,MT,{b:.02}).box(1.91,-.15,.4,.05,1.9,.95,0x5a4a38,MT,{b:.015}).box(1.94,-.1,.7,.05,.14,.05,GR,CH).box(1.91,.45,-.75,.05,.55,.8,0x15181a,[.1,.1,0]).box(1.925,.45,-.75,.03,.45,.7,0xffc070,GL(.6)).box(-.8,1.55,.5,.9,.4,.7,0x7c8284,MT,{b:.05}).cyl(.9,1.75,-.8,.09,.09,.9,BK,DK,{s:10}).box(-.9,.55,1.56,.9,.4,.02,0x15181a,[.1,.1,0]).box(-.9,.55,1.57,.8,.32,.01,0xffc070,GL(.5));},
  icerock(g){g.add(crystal(1.15,.5,2.4,8,3),0,0,0,W,[0,.18,0],.08,0,.06).add(crystal(.55,.15,1.7,7,5),.72,-.35,.45,W,[0,.18,0],.25,.5,-.35).add(crystal(.5,.12,1.4,6,6),-.72,-.5,-.35,W,[0,.18,0],-.2,0,.4);},
  spire(g){g.add(crystal(.88,.12,6.4,9,11),0,0,0,W,[0,.15,0]).add(crystal(.42,.05,3,7,12),.5,-1.8,.3,W,[0,.15,0],.12,0,-.22).add(crystal(.38,.04,2.4,7,14),-.5,-2,-.3,W,[0,.15,0],-.15,0,.25);},
  icicle(g){g.add(crystal(.02,.36,2.6,7,2),0,0,0,W,[0,.12,0]).add(crystal(.01,.16,1.3,6,4),.24,.62,.1,W,[0,.12,0]);},
  drill(g){for(const a of[-1,1])for(const b of[-1,1])g.box(a*.85,-.3,b*.85,.16,4.6,.16,0xb07a18,MT,{b:.03,rz:a*.13,rx:-b*.13}).box(a*1.1,-2.5,b*1.1,.5,.14,.5,BK,DK,{b:.03});for(const y of[-1.6,-.2,1.2]){const w=1.05-(y+1.6)*.13;for(const s of[-1,1])g.box(0,y,s*w,w*2,.1,.1,0xb07a18,MT,{b:.02}).box(s*w,y,0,.1,.1,w*2,0xb07a18,MT,{b:.02});}g.box(0,2.05,0,1.1,.7,1.1,0x3a4046,MT,{b:.08}).box(0,2.45,0,.6,.2,.6,0x8a2f22,MT,{b:.04}).cyl(0,-.1,0,.14,.14,3.6,GR,CH,{s:12});for(let i=0;i<24;i++)g.box(0,-2.2+i*.13,0,.62,.035,.2,0x9aa0a4,CH,{ry:i*.5,b:.008});g.add(new THREE.ConeGeometry(.34,.5,12).rotateX(Math.PI),0,-2.35,0,0x9aa0a4,CH).box(.56,2.05,0,.02,.3,.5,0xffa030,GL(1.8));}};
// details with tiny or no bevels use plain boxes: a quarter of the triangles
class Lean extends Geo{box(x,y,z,w,h,d,c,m,o={}){if(!o.t&&(o.b!==undefined?o.b:Math.min(w,h,d)*.25)<=.0105)return this.add(new THREE.BoxGeometry(w,h,d),x,y,z,c,m,o.rx||0,o.ry||0,o.rz||0);return super.box(x,y,z,w,h,d,c,m,o);}}
World.G??={};
for(const k in BUILD)Object.defineProperty(World.G,k,{configurable:true,enumerable:true,get(){const g=new Lean(['rock','boulder'].includes(k)?.34:['icerock','spire','icicle'].includes(k)?.5:k==='sand'?1.4:.9);BUILD[k](g);const v=g.build();Object.defineProperty(World.G,k,{value:v,writable:true,enumerable:true,configurable:true});return v;}});

// ---------- surfaces: scanned sand, snow, rock and ice (tex/, sources in the README), and a woven sand made here for cloth ----------
export const coming=[];const scans={},flat=(r,g,b)=>{const c=document.createElement('canvas');c.width=c.height=4;const x=c.getContext('2d');x.fillStyle=`rgb(${r},${g},${b})`;x.fillRect(0,0,4,4);return c;};
// gives plain textures at once and swaps the pictures in when they arrive
export function scan(k,small){if(scans[k])return scans[k];const t=(n,f,srgb)=>{const q=new THREE.Texture(f);q.wrapS=q.wrapT=THREE.RepeatWrapping;q.anisotropy=8;if(srgb)q.colorSpace=THREE.SRGBColorSpace;q.needsUpdate=true;
    coming.push(img(new URL(`../../tex/${k}_${n}.webp`,import.meta.url).href,small?512:1024).then(i=>{q.dispose();q.image=i;q.needsUpdate=true;}).catch(e=>console.warn('No scan for',k,n)));return q;};
  return scans[k]={map:t('c',flat(170,170,170),true),rough:t('m',flat(0,210,0)),normal:t('n',flat(128,128,255))};}
const SZ=512,cache={};
export function surface(k){if(cache[k])return cache[k];const R=seeded(k.length*77+k.charCodeAt(0)),L=[];
  const noise=(f)=>{const n=new Float32Array(f*f);for(let i=0;i<n.length;i++)n[i]=R();return(u,v)=>{let x=u*f,y=v*f,i=Math.floor(x),j=Math.floor(y);x-=i;y-=j;x=x*x*(3-2*x);y=y*y*(3-2*y);const a=((i%f)+f)%f,b=((j%f)+f)%f,c=(a+1)%f,d=(b+1)%f;return(n[b*f+a]*(1-x)+n[b*f+c]*x)*(1-y)+(n[d*f+a]*(1-x)+n[d*f+c]*x)*y;};};
  const O=[4,8,16,32,64,128,256].map(noise),fb=(u,v,a,b)=>{let s=0,w=.5,t=0;for(let i=a;i<b;i++){s+=O[i](u,v)*w;t+=w;w*=.55;}return s/t;};
  const H=new Float32Array(SZ*SZ),C=new Float32Array(SZ*SZ),Q=new Float32Array(SZ*SZ);
  for(let y=0;y<SZ;y++)for(let x=0;x<SZ;x++){const u=x/SZ,v=y/SZ,i=y*SZ+x,a=fb(u,v,0,5),f=fb(u,v,3,7),g=O[6](u,v);let h,c,q;
    {const w=Math.sin((v*26+(a-.5)*5+u*3.0000)*6.2832)*.5+.5,m=Math.min(1,Math.max(0,(O[1](u,v)-.3)*3)),st=Math.max(0,O[4](u,v)-.82)*5;h=a*.5+Math.pow(w,1.6)*.17*m+f*.16+st*.35;c=.66+(a-.5)*.3+(w-.5)*.1*m+(g-.5)*.14-st*.22;q=.92;}
    H[i]=h;C[i]=c;Q[i]=q;}
  const tex=(f,s)=>{const c=document.createElement('canvas');c.width=c.height=SZ;const x=c.getContext('2d'),d=x.createImageData(SZ,SZ);f(d.data);x.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(s)t.colorSpace=THREE.SRGBColorSpace;return t;};
  const nk=30,P=(x,y)=>H[((y+SZ)%SZ)*SZ+(x+SZ)%SZ];
  const o={map:tex(d=>{for(let i=0;i<C.length;i++){const c=Math.max(0,Math.min(1,C[i]))*235;d[i*4]=d[i*4+1]=d[i*4+2]=c;d[i*4+3]=255;}},true),rough:tex(d=>{for(let i=0;i<Q.length;i++){d[i*4]=0;d[i*4+1]=Q[i]*255;d[i*4+2]=0;d[i*4+3]=255;}}),
    normal:tex(d=>{for(let y=0;y<SZ;y++)for(let x=0;x<SZ;x++){let a=(P(x-1,y)-P(x+1,y))*nk*.5,b=(P(x,y+1)-P(x,y-1))*nk*.5;const l=Math.hypot(a,b,1),i=(y*SZ+x)*4;d[i]=(a/l*.5+.5)*255;d[i+1]=(b/l*.5+.5)*255;d[i+2]=(1/l*.5+.5)*255;d[i+3]=255;}})};
  return cache[k]=o;}
const mcache={};
// open ground: a second, much larger reading of the scan hides the repeat, and steep slopes show bare rock
function ground(m){const was=m.onBeforeCompile,rk=scan('rock',!m.normalMap).map;
  m.onBeforeCompile=(s,r)=>{was.call(m,s,r);s.uniforms.uRk={value:rk};s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uRk;').replace('#include <map_fragment>',`#include <map_fragment>
    {vec3 q=texture2D(map,vMapUv.yx*.137+.31).rgb;sampledDiffuseColor.rgb*=mix(1.,clamp(q.g/max(.05,texture2D(map,vMapUv,9.).g),.6,1.5),.8);
    vec3 n=abs(inverseTransformDirection(normalize(vNormal),viewMatrix));float k=smoothstep(.9,.74,n.y+(sampledDiffuseColor.g-.4)*.25);
    if(k>.001){vec2 u=n.x>n.z?vWP.zy:vWP.xy;vec3 a=texture2D(uRk,u*.11).rgb*.6+texture2D(uRk,u*.027).rgb*.6;sampledDiffuseColor.rgb=mix(sampledDiffuseColor.rgb,a*1.35,k);}}`);};
  const key=m.customProgramCacheKey;m.customProgramCacheKey=()=>'ground'+key();return m;}
// cold lava: glowing cracks that fade out on the high ground
function embers(m){const was=m.onBeforeCompile,key=m.customProgramCacheKey;m.onBeforeCompile=(s,r)=>{was.call(m,s,r);s.uniforms.uEm=U.uTime;
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uEm;float eh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float en(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(eh(i),eh(i+vec2(1,0)),f.x),mix(eh(i+vec2(0,1)),eh(i+vec2(1,1)),f.x),f.y);}')
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    {vec2 q=vWP.xz*.16;q+=vec2(en(q*1.7),en(q*1.7+9.))*1.3;float a=1.-abs(en(q)*2.-1.),b=1.-abs(en(q*2.3+4.)*2.-1.),d=en(vWP.xz*.035+2.);float k=pow(a,16.)+.5*pow(b,20.)*a;k*=smoothstep(.34,.62,d)*smoothstep(7.,0.,vWP.y)*(.8+.3*en(vec2(uEm*.6,d*9.)));totalEmissiveRadiance+=vec3(5.,1.15,.12)*k;diffuseColor.rgb*=1.-.6*min(1.,k*3.);}`);};
  m.customProgramCacheKey=()=>'embers'+key();return m;}
export function mats(w){const a=w.gfx.armor,lo=!w.gfx.q.detail,S=(k,o,chip,ns=1)=>{const t=k==='cloth'?surface('sand'):scan(k,lo);return uber(t,{detail:false,chip,ns,mat:{normalMap:lo&&k!=='ice'?null:t.normal,...o}});},G=(k,f)=>({get(){return mcache[k+lo]??=f();},enumerable:true});
  w.mats=Object.defineProperties({},{leaf:G('leaf',()=>uber(a,{detail:false,chip:'.01',mat:{side:THREE.DoubleSide}})),cloth:G('cloth',()=>S('cloth',{},'.012',.3)),rock:G('rock',()=>S('rock',{},'.013')),ice:G('ice',()=>S('ice',{emissive:0x0c3446,emissiveIntensity:.55},'.014')),sand:G('sand',()=>ground(S('sand',{},'.015',.9),w)),snow:G('snow',()=>ground(S('snow',{},'.016',.9),w)),ash:G('ash',()=>embers(ground(S('sand',{},'.015',.9),w)))});}
