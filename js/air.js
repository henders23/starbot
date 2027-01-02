// Air attacks: fighters that circle and strafe, a heavy gunship, and a corvette that hovers and sprays from turrets on its flanks.
// All are brought down by shooting off their engines.
//   const r=G.air.raid({fighters:3,bombs:true,onDone(){...}})      put r.marks (or r.engines) in an order's kill list; r.left counts survivors
//   G.air.raid({gunship:1,around:{x,z},drops:true,crashAt:{x,z}})   circles a place instead of the player, lands troopers, falls where you say
// Every option is listed above raid(). Nothing here runs, loads or draws until the first craft is called in.
import * as THREE from '../vendor/three.module.min.js';
import {clamp,damp,lerp,rnd,pick,angDiff} from './util.js';
import {Geo} from './geo.js';
import {addKind,SCALE} from './robots.js';
import {P} from './fx.js';
import {GUNS} from './actors.js';

const HP=Math.PI/2,V=()=>new THREE.Vector3(),v=V(),u=V(),w=V(),UP=new THREE.Vector3(0,1,0),m4=new THREE.Matrix4(),q4=new THREE.Quaternion(),eu=new THREE.Euler(0,0,0,'YXZ'),ONE=new THREE.Vector3(1,1,1);

// ---------- models ---------- nose along +z, metres. Finishes: metal, roughness, glow
const PT=[.3,.5,0],DK=[.75,.5,0],ST=[.95,.3,0],GM=[.9,.42,0],BL=[.05,.8,0],GL=g=>[0,.5,g];
const C={a:0x4b5054,b:0x34383b,d:0x17191b,s:0x8d9094,y:0xa06a1a,r:0x7c1d14,k:0x060607};
// flat plate cut to an outline of [x,z] points, lying level, th thick
const plate=(pts,th,bev=.03)=>{const s=new THREE.Shape();pts.forEach(([x,z],i)=>i?s.lineTo(x,z):s.moveTo(x,z));const g=new THREE.ExtrudeGeometry(s,{depth:th,bevelEnabled:true,bevelThickness:bev,bevelSize:bev,bevelSegments:1,steps:1});g.translate(0,0,-th/2);g.rotateX(HP);g.deleteAttribute('uv');return g;};
const duct=(r,t,h)=>{const g=new THREE.TorusGeometry(r,t,10,34);g.scale(1,1,h/t/2);return g;};
// long box lying along z, narrowing toward +z (or -z when back is set)
const hull=(g,x,y,z,W,H,L,col,m,tx,ty,back,b=.08,sh=0)=>g.box(x,y,z,W,L,H,col,m,{rx:back?-HP:HP,t:[tx,ty,0,back?-sh:sh],b});

function fighter(){const b=new Geo(.45),p={body:b},J={body:['',0,0,0]};
  hull(b,0,0,.2,1.5,1.15,4.2,C.a,PT,.94,.92);hull(b,0,-.04,3.9,1.4,1.04,3.4,C.a,PT,.34,.3,0,.08,.1);hull(b,0,-.02,-3,1.45,1.05,2.4,C.b,PT,.5,.45,1);
  b.box(0,-.2,5.75,.3,.16,.7,C.d,DK,{b:.03}).box(0,.62,.9,.62,.3,3.2,C.b,PT,{b:.1,t:[.5,.86]}).box(0,.72,-1.2,.3,.34,2.2,C.b,PT,{b:.08,t:[.4,.8]});
  // war paint and panel lines
  b.box(0,.585,2.15,1.38,.03,.34,C.r,PT,{b:.01}).box(0,.5,2.75,1.24,.05,.2,C.y,PT,{b:.01,rx:.1}).box(0,.56,-1.75,1.36,.05,.1,C.k,BL,{b:.01}).box(0,.79,.1,.34,.05,.9,C.k,BL,{b:.01}).box(0,.12,5.1,.66,.1,.5,C.r,PT,{b:.03,rx:.2});for(let i=0;i<6;i++)b.box(0,.81,-.28+i*.15,.3,.04,.04,C.a,DK,{b:.005});
  // one red eye behind an armoured brow: nobody sits in here
  b.box(0,.33,3.55,.86,.13,1.15,C.d,DK,{b:.04,rx:.12}).box(0,.43,3.1,1,.1,1.3,C.b,PT,{b:.04,rx:.14}).box(0,.3,4.13,.6,.05,.07,0xff2a12,GL(9),{b:.01}).cyl(0,.24,4.2,.1,.12,.12,0xff3a18,GL(7),{rx:HP,s:14});
  for(const s of[-1,1]){b.box(s*.66,.18,2.4,.1,.38,2.2,C.y,PT,{b:.03,ry:-s*.13}).box(s*.77,-.1,.6,.1,.5,2.6,C.b,PT,{b:.03});for(let i=0;i<5;i++)b.box(s*.8,.05,-.2+i*.34,.05,.34,.05,C.d,BL,{b:.01,rx:.35});
    hull(b,s*1.25,.02,.9,.98,.96,1.5,C.b,PT,.95,.9);b.box(s*1.25,.02,1.68,.78,.74,.06,C.k,BL,{b:.02}).box(s*1.25,.5,1.5,1.02,.07,.5,C.y,PT,{b:.02});for(let i=0;i<3;i++)b.box(s*1.25,-.2+i*.2,1.72,.76,.04,.06,C.a,DK,{b:.01});
    // what is left when an engine has gone: struts, torn pipes, heat
    b.cyl(s*1.25,.1,-.9,.12,.2,2,C.k,BL,{rx:HP,s:8}).box(s*1.1,.22,-.7,.08,.08,1.8,C.d,DK,{rz:.4}).box(s*1.35,-.12,-.5,.07,.07,1.5,C.d,DK,{rx:.2}).ball(s*1.25,.02,.1,.24,0xff5a18,GL(2.2),{s:8,t:6});
    // canted tail fins
    b.base=new THREE.Matrix4().makeRotationZ(HP-s*.42).setPosition(s*.62,.35,-2.6);if(s<0)b.base.multiply(new THREE.Matrix4().makeRotationX(0));b.add(plate([[0,1],[1.9,-.55],[1.9,-1.15],[0,-1]],.07),0,0,0,C.a,PT).add(plate([[1.45,-.15],[1.9,-.52],[1.9,-1.12],[1.45,-1.04]],.085,.02),0,0,0,C.r,PT);b.base=null;
    b.box(s*.3,-.62,2.3,.16,.18,2.4,C.d,GM,{b:.03}).cyl(s*.3,-.64,3.9,.05,.055,1,C.d,GM,{rx:HP,s:10}).cyl(s*.3,-.64,4.35,.075,.075,.2,C.k,GM,{rx:HP,s:10});}
  for(const s of[-1,1]){const S=s>0?'L':'R',e=p['e'+S]=new Geo(.45);J['e'+S]=['body',s*1.28,.04,-1.5];
    e.cyl(0,0,.1,.56,.66,2.6,C.a,PT,{rx:-HP,s:20}).cyl(0,0,1.45,.6,.58,.24,C.y,PT,{rx:HP,s:20}).cyl(0,0,-1.5,.5,.6,.75,C.d,GM,{rx:-HP,s:20}).cyl(0,0,-1.95,.38,.5,.3,C.s,ST,{rx:-HP,s:20}).cyl(0,0,-2.08,.35,.35,.06,0xff7a30,GL(6),{rx:HP,s:18});
    for(let i=0;i<8;i++){const a=i*.785;e.box(Math.cos(a)*.47,Math.sin(a)*.47,-2.1,.05,.16,.5,C.d,DK,{rz:a,b:.01});}for(let i=0;i<4;i++)e.ring(0,0,-1+i*.24,.62,.03,C.d,DK,{s:22});e.box(0,.62,.2,.34,.16,1.7,C.b,PT,{b:.05}).box(s*.6,0,.1,.12,.5,1.4,C.b,PT,{b:.04}).box(s*.67,.02,.3,.03,.16,.5,C.r,PT,{b:.01});
    const g=p['w'+S]=new Geo(.45);J['w'+S]=['body',s*1.6,-.02,-.4];g.base=new THREE.Matrix4().makeRotationZ(-s*.12);const X=a=>a.map(([x,z])=>[x*s,z]),W=(a,t,c,m,k)=>g.add(plate(s>0?X(a):X(a).reverse(),t,k),0,0,0,c,m);
    W([[0,1.9],[4.1,-.9],[4.1,-1.9],[2.6,-1.75],[0,-1.9]],.15,C.a,PT,.05);W([[.2,1.84],[4.16,-.86],[4.16,-1.1],[.2,1.5]],.27,C.d,DK,.02);W([[2.7,-.1],[3.4,-.58],[3.4,-1.78],[2.7,-1.7]],.27,C.y,PT,.015);W([[.5,.5],[1.9,-.35],[1.9,-1],[.5,-1]],.28,C.b,PT,.02);W([[.3,-1.45],[2.4,-1.4],[2.4,-1.8],[.3,-1.92]],.25,C.d,PT,.01);
    W([[1.95,-.4],[2.05,-.46],[2.05,-1.35],[1.95,-1.35]],.275,C.k,BL,.01);g.box(s*4.15,.06,-1.4,.12,.9,1.5,C.b,PT,{b:.03,t:[.7,.6]}).box(s*4.2,.0,-.65,.1,.08,.1,s>0?0xff3018:0x40ff70,GL(7),{b:.02});
    g.box(s*1.9,-.28,.1,.3,.34,2,C.b,PT,{b:.06}).cyl(s*1.9,-.3,1.5,.06,.07,1.2,C.d,GM,{rx:HP,s:12}).cyl(s*1.9,-.3,2.1,.09,.09,.22,C.k,GM,{rx:HP,s:12});
    for(const x of[2.75,3.45]){g.box(s*x,-.16,-.9,.07,.2,.7,C.d,DK).cyl(s*x,-.34,-.8,.12,.12,1.5,0x6a6d66,PT,{rx:HP,s:12}).cyl(s*x,-.34,.1,0,.12,.34,C.r,PT,{rx:HP,s:12});for(const a of[0,HP])g.box(s*x,-.34,-1.45,.5,.02,.26,C.d,DK,{rz:a+.78});}g.base=null;}
  return{p,J,kind:'craft'};}

function gunship(){const b=new Geo(.3),p={body:b},J={body:['',0,0,0]};
  hull(b,0,0,0,4.2,3.2,10.5,C.b,PT,.86,.84,0,.2);hull(b,0,-.15,7.2,3.5,2.7,4.4,C.a,PT,.5,.36,0,.18,.35);hull(b,0,.3,-8,3.3,2.5,6,C.b,PT,.34,.3,1,.16,.4);
  b.box(0,1.75,-.8,2.5,.9,7.4,C.a,PT,{b:.16,t:[.7,.88]}).box(0,2.3,-1.6,1.1,.5,4.6,C.d,DK,{b:.08});for(let i=0;i<8;i++)b.box(0,2.5,-3.4+i*.5,1.3,.1,.14,C.a,DK,{rx:.4,b:.02});
  // head: four eyes under slabs of armour
  b.box(0,1.06,7,2.6,.26,3.6,C.a,PT,{b:.08,rx:.2}).box(0,.45,8.8,1.9,.5,.9,C.d,DK,{b:.08});for(const[x,y]of[[.6,.52],[-.6,.52],[.24,.4],[-.24,.4]])b.cyl(x,y,9.26,.13,.16,.1,0xff2a10,GL(10),{rx:HP,s:14}).cyl(x,y,9.2,.2,.24,.12,C.k,DK,{rx:HP,s:14});b.box(0,-.95,8.3,1.5,.5,1.6,C.b,PT,{b:.1,t:[1.1,1]});
  for(const s of[-1,1]){b.box(s*2.15,.35,1.2,.24,1.5,6,C.a,PT,{b:.07}).box(s*2.3,.55,2.2,.08,.5,2.6,C.y,PT,{b:.03}).box(s*2.3,.55,-.6,.08,.5,.5,C.r,PT,{b:.03}).box(s*2.1,-1.1,0,.5,.6,7,C.d,DK,{b:.1}).box(s*1.8,.5,6.4,.16,1,2.6,C.a,PT,{b:.06,ry:-s*.2});for(let i=0;i<6;i++)b.box(s*2.3,-.35,-3+i*.55,.1,.6,.1,C.k,BL,{b:.02,rx:.3}).cyl(s*2.3,1,-2+i*.9,.05,.05,.06,C.s,ST,{rz:HP,s:6});
    // arms that carry the turbines, and what shows when one is torn off
    b.box(s*3.1,.85,-.4,2.4,.7,2.4,C.b,PT,{b:.12,rz:-s*.06}).box(s*3.1,1.25,-.4,2.2,.14,1.5,C.a,PT,{b:.04,rz:-s*.06}).cyl(s*3.4,.5,.7,.13,.13,2.6,C.s,ST,{rz:HP,s:10}).cyl(s*3.4,.5,-1.4,.13,.13,2.6,C.s,ST,{rz:HP,s:10}).ball(s*4.35,.85,-.4,.46,0xff5a18,GL(2),{s:10,t:7}).box(s*4.3,.7,.1,.5,.12,.12,C.k,DK,{rz:.5}).box(s*4.35,1.05,-.9,.6,.1,.1,C.k,DK,{rz:-.4});
    b.base=new THREE.Matrix4().makeRotationZ(HP-s*.3).setPosition(s*1.1,1,-9.2);b.add(plate([[0,1.6],[3.2,-.6],[3.2,-1.8],[0,-1.3]],.16),0,0,0,C.a,PT).add(plate([[2.5,-.15],[3.2,-.55],[3.2,-1.75],[2.5,-1.55]],.19,.02),0,0,0,C.r,PT);b.base=null;
    b.add(plate([[0,1],[3.2*s,-.3],[3.2*s,-1.2],[0,-1]].sort(()=>0),.14),0,.55,-9.4,C.b,PT).box(s*3.2,.55,-10.1,.1,.1,.4,s>0?0xff3018:0x40ff70,GL(7),{b:.02}).cyl(s*.8,.35,-10.6,.38,.5,1.2,C.d,GM,{rx:-HP,s:16}).cyl(s*.8,.35,-11.15,.34,.34,.05,0xff7a30,GL(5),{rx:HP,s:16});
    b.box(s*1.1,-1.75,0,.24,.26,6,C.d,DK,{b:.05});}
  for(let i=0;i<4;i++)b.box(0,-1.66,-3.4+i*1.5,1.9,.12,1.3,i%2?C.b:C.a,PT,{b:.04});
  for(const s of[-1,1]){const S=s>0?'L':'R',e=p['e'+S]=new Geo(.3);J['e'+S]=['body',s*6,.85,-.4];
    e.add(duct(1.95,.3,2.5),0,0,0,C.a,PT,HP).add(duct(1.95,.36,.34),0,1,0,C.y,PT,HP).add(duct(1.95,.35,.3),0,-.95,0,C.d,DK,HP).cyl(0,0,0,.34,.5,1.7,C.d,GM,{s:16}).cyl(0,.95,0,.06,.34,.4,C.s,ST,{s:16}).cyl(0,-.9,0,.28,.34,.14,0xff7a30,GL(5),{s:16});
    for(let i=0;i<5;i++){const a=i*1.2566;e.box(Math.cos(a)*1.05,-.55,Math.sin(a)*1.05,1.5,.5,.09,C.d,DK,{ry:-a,b:.02});}for(let i=0;i<9;i++){const a=i*.698+.2;e.box(Math.cos(a)*2.27,0,Math.sin(a)*2.27,.16,1.5,.9,i%3?C.b:C.r,PT,{ry:-a,b:.04});}
    e.box(-s*2.1,.05,0,.7,1.1,1.7,C.b,PT,{b:.1}).box(s*2.34,.2,0,.3,.5,1.4,C.b,PT,{b:.06}).box(s*2.52,.2,.4,.06,.1,.1,s>0?0xff3018:0x40ff70,GL(7),{b:.02});
    const f=p['f'+S]=new Geo(.3);J['f'+S]=['e'+S,0,.45,0];for(let i=0;i<9;i++){const a=i*.698;f.box(Math.cos(a)*.98,0,Math.sin(a)*.98,1.36,.05,.42,C.s,GM,{ry:-a,rx:.5,b:.01});}f.cyl(0,.02,0,.36,.36,.2,C.d,GM,{s:14});
    const g=p['p'+S]=new Geo(.3);J['p'+S]=['body',s*2.95,-.95,2.2];g.box(-s*.3,.45,0,.5,.4,.8,C.d,DK,{b:.06}).box(0,0,0,1.05,.95,2.5,C.a,PT,{b:.1}).box(0,.02,1.28,.92,.82,.06,C.d,DK,{b:.02}).box(s*.54,0,0,.04,.3,1.8,C.y,PT,{b:.01});for(let i=0;i<12;i++)g.cyl(-.33+(i%4)*.22,.25-(i/4|0)*.25,1.31,.085,.085,.04,C.k,BL,{rx:HP,s:10}).cyl(-.33+(i%4)*.22,.25-(i/4|0)*.25,1.33,0,.06,.1,C.r,PT,{rx:HP,s:8});}
  const t=p.gun=new Geo(.3);J.gun=['body',0,-1.75,5];t.ball(0,0,0,.72,C.a,PT,{s:20,t:14}).cyl(0,.55,0,.8,.7,.3,C.d,DK,{s:20}).box(0,-.1,.5,.9,.42,.5,C.b,PT,{b:.07}).cyl(0,.2,.66,.09,.09,.08,0xff2a10,GL(9),{rx:HP,s:12});for(const s of[-1,1])t.cyl(s*.27,-.1,1.55,.1,.13,2,C.d,GM,{rx:HP,s:14}).cyl(s*.27,-.1,2.5,.16,.16,.36,C.k,GM,{rx:HP,s:14}).box(s*.27,-.1,1.05,.3,.3,.5,C.b,PT,{b:.05});
  return{p,J,kind:'craft'};}
// 36 m of warship that hangs over the battlefield. Two turrets on each flank (t0 t1 left, t2 t3 right), two lift engines at the stern
function corvette(){const b=new Geo(.25),p={body:b},J={body:['',0,0,0]};
  hull(b,0,0,-1,7.4,5,20,C.a,PT,.92,.9,0,.3);hull(b,0,-.25,13,6.8,4.4,9,C.a,PT,.34,.3,0,.3,.9);hull(b,0,.3,-14,6.6,4.2,7,C.b,PT,.5,.5,1,.26);
  b.box(0,-.9,17.3,1.6,.9,2.2,C.d,DK,{b:.15}).box(0,2.75,-1,5,1.2,15,C.a,PT,{b:.24,t:[.72,.9]}).box(0,2.1,10,3.4,.8,6.4,C.a,PT,{b:.2,rx:.16,t:[.7,.8]});
  // bridge tower, masts and the dark trench down the spine
  b.box(0,4.4,-5.4,3.6,2.6,5,C.b,PT,{b:.26,t:[.74,.8]}).box(0,5.1,-3.1,2.5,.5,.5,0xffb060,GL(3),{b:.05}).box(0,6.1,-6,4.6,.5,1.2,C.a,PT,{b:.12}).cyl(1.5,7.6,-6,.05,.1,3,C.d,DK,{s:8}).cyl(-1.5,7.1,-6.2,.05,.09,2,C.d,DK,{s:8}).cyl(0,6.7,-5.6,.9,.9,.16,C.s,ST,{rx:.5,s:22}).box(0,3.42,3.4,1.5,.24,6.4,C.k,BL,{b:.04});for(let i=0;i<9;i++)b.box(0,3.5,.8+i*.68,1.7,.2,.16,C.a,DK,{b:.03});
  // belly: bomb doors and a keel
  b.box(0,-2.75,-1,2.6,.5,15,C.d,DK,{b:.12});for(let i=0;i<6;i++)b.box(0,-3.03,-6.6+i*2.2,2.1,.12,1.9,i%2?C.b:C.a,PT,{b:.04});
  for(const s of[-1,1]){b.box(s*3.72,.7,-1,.3,2.5,16.5,C.a,PT,{b:.1}).box(s*3.9,1.45,2,.1,.5,7,C.r,PT,{b:.03}).box(s*3.9,1.45,-4.2,.1,.5,3,C.y,PT,{b:.03}).box(s*3.5,-1.5,-1,.7,.9,17,C.d,DK,{b:.14}).box(s*2.6,.9,12.3,.3,1.5,6,C.a,PT,{b:.1,ry:-s*.32});
    for(let i=0;i<15;i++)b.box(s*3.9,-.25,-8.2+i*1.02,.12,.62,.2,C.k,BL,{b:.03,rx:.3});for(let i=0;i<11;i++)b.box(s*3.9,.95,-7+i*1.15,.06,.16,.34,i%4===2?C.k:0xffc890,i%4===2?BL:GL(2.2),{b:.01});
    // sponsons the turrets sit in, and the scorched ring that is left without them
    for(const z of[6.2,-3.2])b.box(s*4.3,-.35,z,1.4,2.3,3.6,C.b,PT,{b:.24,t:[.9,.86]}).cyl(s*5,-.35,z,1.02,1.18,.5,C.d,DK,{rz:HP,s:26}).ball(s*5.02,-.35,z,.5,0xff5a18,GL(1.8),{s:12,t:8}).box(s*4.9,.95,z,.6,.24,3.2,C.y,PT,{b:.06});
    // arms to the lift engines
    b.box(s*4.4,.7,-12.4,3.2,1,3.4,C.b,PT,{b:.2,rz:-s*.08}).cyl(s*4.6,.1,-11.3,.17,.17,3.2,C.s,ST,{rz:HP,s:10}).cyl(s*4.6,.1,-13.5,.17,.17,3.2,C.s,ST,{rz:HP,s:10}).ball(s*5.7,.6,-12.4,.6,0xff5a18,GL(2),{s:12,t:8}).box(s*5.7,.9,-12,.9,.16,.16,C.k,DK,{rz:.5});
    // small lift nozzles under the bow that cannot be reached
    b.cyl(s*2.1,-2.6,8.6,.85,1.05,.9,C.d,GM,{s:20}).cyl(s*2.1,-3.03,8.6,.8,.8,.06,0xff8a40,GL(4),{s:20});
    b.base=new THREE.Matrix4().makeRotationZ(HP-s*.42).setPosition(s*2.2,1.8,-14.6);b.add(plate([[0,2.1],[4.2,-.9],[4.2,-2.4],[0,-1.8]],.22),0,0,0,C.a,PT).add(plate([[3.3,-.3],[4.2,-.85],[4.2,-2.35],[3.3,-2.1]],.26,.02),0,0,0,C.r,PT);b.base=null;}
  for(const s of[-1,1]){const S=s>0?'L':'R',e=p['e'+S]=new Geo(.25);J['e'+S]=['body',s*7.7,.5,-12.4];
    e.add(duct(2.05,.36,3.2),0,0,0,C.a,PT,HP).add(duct(2.05,.42,.42),0,1.25,0,C.y,PT,HP).add(duct(2.05,.42,.36),0,-1.2,0,C.d,DK,HP).cyl(0,0,0,.42,.62,2.2,C.d,GM,{s:18}).cyl(0,-1.15,0,.36,.44,.16,0xff7a30,GL(6),{s:18}).cyl(0,-.7,0,1.7,1.7,.05,0xff6a28,GL(1.6),{s:26});
    for(let i=0;i<9;i++){const a=i*.698+.2;e.box(Math.cos(a)*2.42,0,Math.sin(a)*2.42,.18,2,1,i%3?C.b:C.r,PT,{ry:-a,b:.05}).box(Math.cos(a)*1.2,.9,Math.sin(a)*1.2,1.5,.08,.3,C.s,GM,{ry:-a,rx:.5,b:.01});}e.box(-s*2.3,.1,0,.9,1.3,2.2,C.b,PT,{b:.14});}
  [[1,6.2],[1,-3.2],[-1,6.2],[-1,-3.2]].forEach(([s,z],i)=>{const t=p['t'+i]=new Geo(.25);J['t'+i]=['body',s*5.5,-.35,z]; // barrels along +z, swung outward when posed
    t.ball(0,0,0,1.02,C.a,PT,{s:24,t:16}).box(0,.1,.5,1.5,1.1,1.1,C.b,PT,{b:.14}).box(0,.72,.2,1.1,.3,1.4,C.r,PT,{b:.07}).box(0,.34,1.1,.5,.16,.08,0xff2a10,GL(10),{b:.02});for(const k of[-1,1]){t.box(k*.42,-.14,1.3,.44,.5,1,C.d,DK,{b:.06}).cyl(k*.42,-.14,2.5,.12,.15,1.9,C.d,GM,{rx:HP,s:14}).cyl(k*.42,-.14,3.4,.2,.2,.42,C.k,GM,{rx:HP,s:14});for(let j=0;j<4;j++)t.ring(k*.42,-.14,1.9+j*.3,.17,.03,C.s,GM,{s:12});}});
  return{p,J,kind:'craft'};}
addKind('corvette',corvette,2);
addKind('fighter',fighter,10,1.25);addKind('gunship',gunship,3);

// ---------- the two craft ----------
// hs: [joint,x,y,z,radius,part,share of the damage the hull takes]
const TYPE={
  fighter:{hp:760,rad:2.1,h:6,name:'Fighter',boss:'Fighter',pts:2500,fly:1,col:[1,.42,.14],sp:25,run:35,turn:1.15,R:[36,46],alt:[14,23],low:8,blow:5.6,
    parts:{eL:{hp:210,j:['eL'],nm:'Left engine',eng:1},eR:{hp:210,j:['eR'],nm:'Right engine',eng:1},wL:{hp:330,j:['wL'],nm:'Left wing'},wR:{hp:330,j:['wR'],nm:'Right wing'}},
    hs:[['body',0,0,3.6,.75,0,1.25],['body',0,.1,1.4,.95,0,1],['body',0,.1,-.8,.8,0,1],['body',0,.2,-3,.7,0,.9],['eL',0,0,.5,.8,'eL',.4],['eL',0,0,-1,.8,'eL',.4],['eR',0,0,.5,.8,'eR',.4],['eR',0,0,-1,.8,'eR',.4],['wL',1.3,-.15,0,.75,'wL',.5],['wL',2.8,-.35,-.8,.75,'wL',.5],['wR',-1.3,-.15,0,.75,'wR',.5],['wR',-2.8,-.35,-.8,.75,'wR',.5]],
    box:[[2.5,1.5,1.7],[.2,1.7,2],[-2,1.6,1.9]],muz:[['wL',1.9,-.3,2.2],['wR',-1.9,-.3,2.2]],jet:[['eL',0,0,-2.1],['eR',0,0,-2.1]],tip:[['wL',4.1,-.45,-1.9],['wR',-4.1,-.45,-1.9]],fan:0},
  gunship:{hp:9000,rad:4.5,h:12,name:'Gunship',boss:'Gunship',pts:20000,fly:1,col:[1,.3,.14],sp:10,run:15,turn:.55,R:[25,31],alt:[12,15],low:11,blow:9,
    parts:{eL:{hp:1500,j:['eL','fL'],nm:'Left engine',eng:1},eR:{hp:1500,j:['eR','fR'],nm:'Right engine',eng:1},gun:{hp:900,j:['gun'],nm:'Chin guns'},pL:{hp:650,j:['pL'],nm:'Left rockets',boom:1},pR:{hp:650,j:['pR'],nm:'Right rockets',boom:1}},
    hs:[['body',0,.2,7.6,1.6,0,.16],['body',0,.1,4.2,2.1,0,.1],['body',0,.2,.8,2.3,0,.1],['body',0,.2,-2.8,2.2,0,.1],['body',0,.4,-6.4,1.6,0,.14],['body',0,.6,-9.6,1.4,0,.2],['eL',0,0,0,2.35,'eL',.1],['eR',0,0,0,2.35,'eR',.1],['gun',0,0,.2,.95,'gun',.1],['gun',0,-.1,1.7,.5,'gun',.1],['pL',0,0,0,.95,'pL',.1],['pL',0,0,1,.7,'pL',.1],['pR',0,0,0,.95,'pR',.1],['pR',0,0,1,.7,'pR',.1]],
    box:[[7.6,1.7,2.2],[4.4,2.2,3],[1,2.4,3.4],[-2.4,2.3,3.2],[-5.8,1.8,2.7],[-9,1.4,2.4]],muz:[['gun',.27,-.1,2.7],['gun',-.27,-.1,2.7]],jet:[['eL',0,-1,0],['eR',0,-1,0]],tip:[],fan:1},
  corvette:{hp:16000,rad:6,h:19,name:'Corvette',boss:'Corvette',pts:40000,fly:1,col:[1,.34,.12],sp:5.5,run:5.5,turn:.35,R:[24,28],alt:[11,13],low:11,blow:12,half:17,wide:5.4,sit:2.7,cam:36,
    parts:{eL:{hp:2000,j:['eL'],nm:'Left engine',eng:1},eR:{hp:2000,j:['eR'],nm:'Right engine',eng:1},t0:{hp:1000,j:['t0'],nm:'Left front gun',gun:1},t1:{hp:1000,j:['t1'],nm:'Left rear gun',gun:1},t2:{hp:1000,j:['t2'],nm:'Right front gun',gun:1},t3:{hp:1000,j:['t3'],nm:'Right rear gun',gun:1}},
    hs:[['body',0,-.2,15,2,0,.1],['body',0,0,11,2.7,0,.08],['body',0,.2,6.4,3.5,0,.08],['body',0,.3,1.6,3.7,0,.08],['body',0,.3,-3.2,3.7,0,.08],['body',0,.5,-8,3.6,0,.08],['body',0,.5,-13,3,0,.1],['body',0,4.8,-5.4,2.2,0,.2],['eL',0,0,0,2.75,'eL',.1],['eR',0,0,0,2.75,'eR',.1],...[0,1,2,3].map(i=>['t'+i,0,0,.3,1.45,'t'+i,.12])],
    box:[[14.5,2.6,3.4],[10.6,4.2,5],[6.4,5,6.6],[2,5.6,7.2],[-2.6,5.8,7.2],[-7.2,6.4,7],[-11.6,5,6.6]],muz:[0,1,2,3].flatMap(i=>[['t'+i,.42,-.14,3.7],['t'+i,-.42,-.14,3.7]]),jet:[['eL',0,-1.3,0],['eR',0,-1.3,0],['body',2.1,-3.1,8.6],['body',-2.1,-3.1,8.6]],tip:[],fan:0}};
const pod={L:['pL',0,0,1.4],R:['pR',0,0,1.4]};

export class Craft{
  constructor(A,n,o){const G=this.G=A.G,t=this.t=TYPE[n];this.A=A;this.n=n;this.o=o;this.craft=this.boss=true;this.big=n!=='fighter';this.hover=n==='corvette';const r=this.r=G.bots.make(n),hp=(o.hp||1)*G.diff.hp;
    Object.assign(this,{x:o.x,y:o.y,z:o.z,yaw:o.yaw,pit:0,roll:0,yr:0,sp:t.run,vx:0,vy:0,vz:0,hp:t.hp*hp,max:t.hp*hp,rad:t.rad,h:t.h,alive:true,state:'in',T:0,cd:o.cd??rnd(1,3),wind:0,shots:0,dir:o.dir??pick([-1,1]),R:rnd(...t.R),alt:rnd(...t.alt),n0:rnd(6),zap:0,ice:0,tilt:0,tx:0,tz:1,lag:V(),aim:V(),runs:0,hsOk:false,lost:0,trail:[[],[]],trT:0,laser:0});
    this.lag.set(G.player.x,0,G.player.z);this.parts={};for(const k in t.parts){const q=t.parts[k];this.parts[k]={...q,k,hp:q.hp*hp,max:q.hp*hp,e:this};}
    this.hs=t.hs.map(h=>({j:h[0],o:h,p:V(),r:h[4]*SCALE[n],part:h[5]?this.parts[h[5]]:null,m:h[6]}));
    // what a homing rocket chases
    this.aims=Object.values(this.parts).filter(q=>q.eng).map(q=>{const h=this.hs.find(h=>h.part===q),e=this;return q.tgt={get x(){return h.p.x;},get cy(){return h.p.y;},get z(){return h.p.z;},get alive(){return e.alive&&q.hp>0;}};});this.pose(0);}
  get cy(){return this.y;}
  has(k){return this.parts[k]?.hp>0;}
  get engines(){return Object.values(this.parts).filter(q=>q.eng&&q.hp>0).length;}
  alert(){} unhand(){}
  at(a,o=v){return o.set(a[1],a[2],a[3]).applyMatrix4(this.r.o[a[0]].matrixWorld);}
  // ---- flying ----
  steer(dt,X,Y,Z,sp,turn=this.t.turn){Y=Math.max(Y,this.over||0);const dx=X-this.x,dz=Z-this.z,h=Math.hypot(dx,dz)||1,bad=this.big?.8:.72,k=this.lost?bad:1,d=angDiff(Math.atan2(dx,dz),this.yaw);
    this.yr=damp(this.yr,clamp(d*2.4,-turn,turn)*(this.zap>0?.3:1),3,dt);this.yaw+=this.yr*dt;this.pit=damp(this.pit,clamp(Math.atan2(Y-this.y,Math.max(h,this.big?26:9)),-.75,.6),this.big?1.2:2.8,dt);this.sp=damp(this.sp,sp*k,1.4,dt);
    const c=Math.cos(this.pit);this.vx=Math.sin(this.yaw)*c*this.sp;this.vz=Math.cos(this.yaw)*c*this.sp;this.vy=Math.sin(this.pit)*this.sp;
    const list=this.lost&&this.big?(this.has('eL')?-.2:.2)+Math.sin(this.T*1.7)*.06:this.lost?Math.sin(this.T*5+this.n0)*.3:0;this.roll=damp(this.roll,clamp(-this.yr*this.sp/(this.big?16:18),-1.35,1.35)+list,4,dt);return d;}
  centre(){const c=this.o.around;return c||this.G.player;}
  circle(dt){const t=this.t,c=this.centre(),dx=this.x-c.x,dz=this.z-c.z,r=Math.hypot(dx,dz)||1,k=clamp((this.R-r)/(this.big?10:16),-1.3,1.3),X=dx/r,Z=dz/r,s=this.dir;
    return this.steer(dt,this.x+(Z*s+X*k)*30,this.floor+this.alt*(this.lost&&this.big?.72:1)+Math.sin(this.T*.7+this.n0)*(this.big?1:4),this.z+(-X*s+Z*k)*30,t.sp);}
  get floor(){return this.o.floor||0;}
  // hills outside the fighting ground: how high the land stands there, for maps whose room has hgt(x,z)
  land(x=this.x,z=this.z){const W=this.G.world,h=W.hgt??=W.rooms.find(r=>r.hgt)?.hgt||0;return h&&!W.roomAt(x,z)?Math.max(0,h(x,z)-this.floor):0;}
  // top of the tallest collider over this spot, leaving out the walls that close the map
  top(x,z){const L=this.G.world.hash.get(Math.floor(x/2)*4096+Math.floor(z/2));let h=0;if(L)for(const c of L)if(!c.wall&&c.on!==false&&c.y1>h&&c.y1>5)h=c.y1;return h;}
  update(dt){if(!dt)return;const G=this.G,p=G.player,t=this.t;this.T+=dt;this.zap=Math.max(0,this.zap-dt);this.ice=Math.max(0,this.ice-dt);this.r.flash=Math.max(0,this.r.flash-dt*3);
    if(!this.alive){this.falling(dt);return;}
    const dx=p.x-this.x,dz=p.z-this.z,d=this.d=Math.hypot(dx,dz)||1,k=1-Math.exp(-dt*3);this.lag.x+=(p.x-this.lag.x)*k;this.lag.z+=(p.z-this.lag.z)*k;
    if(this.zap>0&&Math.random()<dt*14){const h=pick(this.hs);G.fx.bolt(h.p.x,h.p.y,h.p.z,this.x+rnd(-2,2),this.y+rnd(-1,1),this.z+rnd(-2,2));}
    this.big?this.gunship(dt,p,d):this.fighter(dt,p,d);if(!this.alive)return;
    this.x+=this.vx*dt;this.y+=this.vy*dt;this.z+=this.vz*dt;const ram=this.state==='ram',lo=this.floor+(ram?-9:this.big?8:6);if(this.y<lo){this.y=lo;this.pit=Math.max(this.pit,.05);}
    if(!ram){const g=this.land(),f=Math.max(g,this.land(this.x+this.vx*.7,this.z+this.vz*.7),this.land(this.x+this.vx*1.4,this.z+this.vz*1.4));if(f>1&&this.y<this.floor+f+12)this.pit=damp(this.pit,.6,6,dt);if(g>1&&this.y<this.floor+g+7)this.y=damp(this.y,this.floor+g+7,7,dt);}
    // masts and towers in the way: pull up, and if there is no time to climb over, turn to the lower side
    if(this.state!=='ram'&&!this.hover){const X=Math.sin(this.yaw),Z=Math.cos(this.yaw),R=this.big?8:3.5;let top=0,at=0;for(let i=0;i<7;i++){const q=i*this.sp*.27;for(let k=-1;k<2;k++){const h=this.top(this.x+X*q+Z*k*R,this.z+Z*q-X*k*R);if(h>top&&h>this.y-4-(this.big?3:0)){top=h;at=q;}}}
      this.over=top?top+6:0;if(top){this.pit=damp(this.pit,.7,7,dt);if(this.y+at*.55<top+4){const L=k=>{let m=0;for(const q of[.5,1,1.5])m=Math.max(m,this.top(this.x+X*at*q+Z*k*at*.6,this.z+Z*at*q-X*k*at*.6));return m;},a=L(1),b=L(-1);this.side??=a<=b?1:-1;this.yaw+=this.side*dt*1.6;}}else this.side=null;
      // a fighter that still does not make it flies into the thing and comes down
      if(top>this.y&&!this.big&&G.world.hash.get(Math.floor(this.x/2)*4096+Math.floor(this.z/2))?.some(c=>!c.wall&&c.on!==false&&c.y1>5&&this.y>c.y0&&this.y<c.y1&&this.x>c.x0&&this.x<c.x1&&this.z>c.z0&&this.z<c.z1)){G.kill(this,0,0,0,'mid');G.say('Pilot error');return;}}
    this.trails(dt);
    // the rush of a low pass
    if(!this.by&&d<15&&this.y-p.y<17&&!this.big){this.by=true;G.sound('dive',this,2);G.sound('rocket',this,1.6);G.shake(.42,this);for(let i=0;i<7;i++)this.dust(this.x+rnd(-5,5),this.z+rnd(-5,5),1.5,.5);}else if(d>32)this.by=false;}
  fighter(dt,p,d){const G=this.G,t=this.t,A=this.A,bad=!p.alive||G.state!=='play'||this.zap>0;this.cd-=dt;
    if(this.state==='in'){this.circle(dt);if(d<this.R+10)this.state='circle';return;}
    if(this.state==='circle'){this.circle(dt);if(this.cd<=0&&!bad&&A.take(this)){this.state='line';this.lt=0;this.la=Math.atan2(this.x-p.x,this.z-p.z)+rnd(-.5,.5);this.bomb=this.o.bombs&&this.runs%2===1;}return;}
    if(this.state==='line'){this.lt+=dt;this.steer(dt,p.x+Math.sin(this.la)*95,this.floor+20,p.z+Math.cos(this.la)*95,t.run);if(d>62||this.lt>6){this.state='run';this.fire=0;this.lt=0;}return;}
    if(this.state==='ram'){this.lt+=dt;const lead=clamp(d/40,0,.5),c=this.lt<2.2?1:0;if(c)this.mark.set(p.x+p.vx*lead,0,p.z+p.vz*lead);this.steer(dt,this.mark.x,0,this.mark.z,t.run*1.15,1.9);this.pit=damp(this.pit,-Math.atan2(this.y,d),5,dt);this.wind=.3;A.ring(this.mark.x,this.mark.z,5,dt);if(this.y<1.6||d<2.5&&this.y<3.5)G.kill(this,0,0,0,'ram');return;}
    if(this.state==='run'){this.lt+=dt;const D=this.steer(dt,p.x+Math.sin(this.yaw)*6,d>30?this.floor+t.low+d*.12:this.floor+t.low,p.z+Math.cos(this.yaw)*6,t.run,1.5);
      if(!this.fire&&(bad||this.lt>7)){this.away();return;}
      if(!this.fire&&d<62&&Math.abs(D)<.22){this.fire=1;this.wind=.6;this.runs++;G.sound('tele',this,1.3);const l=.35;this.s0=V().set(p.x+p.vx*l,0,p.z+p.vz*l);}
      if(this.fire===1){this.wind-=dt;const X=this.s0.x-this.x,Z=this.s0.z-this.z,l=Math.hypot(X,Z)||1;this.fx=X/l;this.fz=Z/l;this.s0.x=damp(this.s0.x,p.x+p.vx*.3,3,dt);this.s0.z=damp(this.s0.z,p.z+p.vz*.3,3,dt);
        // a line of light on the ground shows where the rounds are about to walk
        for(let i=0;i<7;i++){const q=-15+i*4.5;G.fx.streak(this.s0.x+this.fx*q,.06,this.s0.z+this.fz*q,this.fx*3,.001,this.fz*3,.05+.03*Math.sin(this.T*40),8,.8,.25);}
        if(this.wind<=0){this.fire=2;this.ft=0;this.sh=0;this.bn=0;this.shots=1;}}
      else if(this.fire===2){this.ft+=dt;const T=1.15;if(this.bomb)this.bombing(dt,d);else{this.sh-=dt;let n=0;while(this.sh<=0&&n++<4&&this.ft<T){this.sh+=.05;const q=-15+27*this.ft/T;this.round(this.s0.x+this.fx*q+rnd(-1.05,1.05),this.s0.z+this.fz*q+rnd(-1.05,1.05));}}
        if(this.ft>(this.bomb?1.9:T))this.away();}}
    else if(this.state==='away'){this.lt+=dt;this.steer(dt,this.x+Math.sin(this.ya)*40,this.floor+this.alt+9,this.z+Math.cos(this.ya)*40,t.run);if(this.lt>1.5){this.state='circle';this.R=rnd(...t.R);this.alt=rnd(...t.alt);}}}
  away(){this.state='away';this.lt=0;this.shots=this.wind=this.fire=0;this.ya=this.yaw+rnd(-.5,.5);this.cd=rnd(2,4.5)/this.G.diff.agg;this.A.give(this);
    const L=this.hp<this.max*.42;if(this.lost&&L&&!this.big&&Math.random()<.45&&this.G.state==='play'){this.state='ram';this.mark=V();this.G.say('It is diving at you');this.G.sound('alarm',this);}}
  // one round from a wing gun to a spot on the ground
  round(X,Z,Y=0){const G=this.G,t=this.t,m=this.at(t.muz[this.sd=(this.sd|0)^1],v),dx=X-m.x,dy=Y-m.y,dz=Z-m.z,l=Math.hypot(dx,dy,dz),s=this.big?62:88;G.shot({x:m.x,y:m.y,z:m.z,dx:dx/l,dy:dy/l,dz:dz/l,v:s,dmg:this.big?5:6,mine:false,own:this,col:t.col,len:3.2,push:2});
    G.fx.muzzle(m.x,m.y,m.z,dx/l,dy/l,dz/l,1.5,[1,.6,.3]);if((this.sn=(this.sn|0)+1)%3===0)G.sound('eshot',this,1.3);this.A.after(l/s,()=>this.dust(X,Z,1,1));}
  // earth thrown up by a heavy round
  dust(x,z,s,hit){const f=this.G.fx;if(this.G.world.ground(x,z,.1,4)>.1)return;f.add(P.SMOKE,x,.15*s,z,rnd(-.4,.4),rnd(3.5,6)*(hit||1),rnd(-.4,.4),rnd(.5,.9),.16*s,.95*s,.5,.43,.34,.55,7,1.2);if(hit>=1&&Math.random()<.6)f.add(P.SMOKE,x,.1,z,rnd(-1.5,1.5),rnd(.5,1.5),rnd(-1.5,1.5),rnd(.9,1.6),.3*s,1.5*s,.42,.36,.29,.34,0,1.6);}
  bombing(dt){const G=this.G;this.sh-=dt;if(this.sh<=0&&this.bn<(this.big?9:6)){this.sh=this.big?.2:.15;this.bn++;const g=16,t=Math.sqrt(2*this.y/g),q=(this.bn-(this.big?4.5:3.2))*(this.big?4.2:5),X=this.s0.x+this.fx*q+rnd(-1,1)*(this.big?2:.7),Z=this.s0.z+this.fz*q+rnd(-1,1)*(this.big?2:.7);let vx=(X-this.x)/t,vz=(Z-this.z)/t;const s=Math.hypot(vx,vz)||1;if(s>46){vx*=46/s;vz*=46/s;}const S=Math.hypot(vx,vz,.5);
      G.shot({x:this.x,y:this.y-1,z:this.z,dx:vx/S,dy:-.5/S,dz:vz/S,v:S,gy:g,dmg:this.big?80:58,mine:false,own:this,col:[1,.35,.12],len:.7,push:4,rocket:this.big?4.4:3.6});if(this.bn===1)G.sound('rocket',this);}}
  gunship(dt,p,d){const G=this.G,t=this.t,half=this.lost>0;this.cd-=dt;const bad=!p.alive||G.state!=='play'||this.zap>0;
    if(this.state!=='pass')this.circle(dt);if(this.state==='in'){if(d<this.R+14){this.state='circle';this.cd=1;}return;}
    // the chin guns follow a point that trails the player, so running beats standing still
    const sp=(half?5.6:4.6)*(this.shots>0?1:2.2),X=p.x-this.aim.x,Z=p.z-this.aim.z,l=Math.hypot(X,Z);if(l>.01){const k=Math.min(1,sp*dt/l);this.aim.x+=X*k;this.aim.z+=Z*k;}if(l>25){this.aim.x=p.x;this.aim.z=p.z;}
    if(this.state==='pass'){this.lt+=dt;if(this.fire===1){this.steer(dt,this.s0.x-this.fx*4,this.floor+12,this.s0.z-this.fz*4,t.run,.9);const a=-20,b=20;for(let i=0;i<9;i++){const q=a+(b-a)*i/8;G.fx.streak(this.s0.x+this.fx*q,.06,this.s0.z+this.fz*q,this.fx*3.4,.001,this.fz*3.4,.12,8,1.2,.3);}
        const q=Math.hypot(this.s0.x-this.x,this.s0.z-this.z);if(q<24||this.lt>7){this.fire=2;this.bn=0;this.sh=0;this.ft=0;}}
      else{this.ft+=dt;this.steer(dt,this.x+this.fx*40,this.floor+12,this.z+this.fz*40,t.run,.9);this.bombing(dt);if(this.ft>2.4){this.state='circle';this.cd=rnd(1.5,2.5);this.wind=0;}}return;}
    if(this.wind>0){this.wind-=dt;const m=this.has('gun')&&this.at(t.muz[0],v);if(this.act==='guns'&&m){const dx=this.aim.x-m.x,dy=.1-m.y,dz=this.aim.z-m.z;G.fx.streak(m.x+dx/2,m.y+dy/2,m.z+dz/2,dx,dy,dz,.035,5,.4,.15,.9);G.fx.add(P.GLOW,this.aim.x,.1,this.aim.z,0,0,0,.05,.5,.3,9,.8,.3);}if(this.wind<=0)this.shots=this.act==='guns'?(half?34:26):0;return;}
    if(this.shots>0){if(!this.has('gun')){this.shots=0;return;}this.sh=(this.sh||0)-dt;while(this.sh<=0&&this.shots>0){this.sh+=.07;this.shots--;this.round(this.aim.x+rnd(-.7,.7),this.aim.z+rnd(-.7,.7));}if(this.shots<=0)this.cd=rnd(1.5,2.5)/G.diff.agg;return;}
    if(this.cd>0||bad)return;const o=[];if(this.has('gun'))o.push('guns','guns');if(this.has('pL')||this.has('pR'))o.push('rockets','rockets');if(this.o.drops&&this.T>14&&A_live(G)<(this.o.maxDrops||5))o.push('drop');if(half||this.hp<this.max*.75||!o.length)o.push('pass');
    let k=pick(o);if(k===this.act&&o.length>2)k=pick(o);this.act=k;
    if(k==='guns'){this.wind=.85;this.aim.set(p.x+rnd(-5,5),0,p.z+rnd(-5,5));G.sound('tele',this,1.4);}
    else if(k==='rockets')this.salvo(p);
    else if(k==='drop'){this.cd=rnd(1,2);for(let i=0;i<3;i++)this.A.after(i*.35,()=>{if(this.alive)G.spawn(pick(['trooper','trooper','hunter']),this.x+rnd(-2,2),this.z+rnd(-2,2),{drop:Math.max(3,this.y-3)});});G.say('Troopers dropping');}
    else{this.state='pass';this.fire=1;this.lt=0;this.wind=.1;this.s0=V().set(p.x+p.vx*.6,0,p.z+p.vz*.6);const X=this.s0.x-this.x,Z=this.s0.z-this.z,l=Math.hypot(X,Z)||1;this.fx=X/l;this.fz=Z/l;this.sh=0;G.say('Bombing run. Get clear');G.sound('alarm',this);}}
  salvo(p){const G=this.G,A=this.A,n=this.lost?9:7;this.cd=rnd(2.6,3.6)/G.diff.agg;G.sound('tele',this,1.2);for(let i=0;i<n;i++){const a=i*2.4+rnd(.5),r=i?rnd(2.5,8):0,X=p.x+p.vx*.5+Math.sin(a)*r,Z=p.z+p.vz*.5+Math.cos(a)*r,T=.75+i*.13;A.rings.push({x:X,z:Z,r:3,t:T+.7});
      A.after(T,()=>{if(!this.alive)return;const S=this.has('pL')&&(i%2||!this.has('pR'))?'L':'R';if(!this.has('p'+S))return;const m=this.at(pod[S],v),dx=X-m.x,dy=.05-m.y,dz=Z-m.z,l=Math.hypot(dx,dy,dz);G.shot({x:m.x,y:m.y,z:m.z,dx:dx/l,dy:dy/l,dz:dz/l,v:l/.68,dmg:50,mine:false,own:this,col:[1,.4,.15],len:.9,push:4,rocket:3.1});G.fx.muzzle(m.x,m.y,m.z,dx/l,dy/l,dz/l,1.6);G.sound('rocket',this);});}}
  // ---- damage ----
  hurt(d,ix,iy,iz,head,part,m=1){if(!this.alive)return;const G=this.G;if(G.calm)G.alertAll();this.r.flash=Math.max(this.r.flash,.2);this.zone=null;if(this.ice>0)d*=1.5;
    if(part&&part.hp>0){part.hp-=d;if(part.hp<=0){this.lose(part);if(!this.alive)return;}}
    this.hp-=d*m;if(this.hp<=0)G.kill(this,ix,iy,iz,'air');}
  blastHurt(d,x,y,z){let b=null,bd=1e9;if(this.hsOk)for(const h of this.hs){if(!h.part||h.part.hp<=0)continue;const q=Math.hypot(h.p.x-x,h.p.y-y,h.p.z-z)-h.r;if(q<bd){bd=q;b=h.part;}}this.hurt(d,0,0,0,false,bd<3.5?b:null,this.big?.2:.55);}
  lose(pt){const G=this.G,A=this.A,r=this.r;pt.hp=0;const h=this.hs.find(h=>h.part===pt),x=h.p.x,y=h.p.y,z=h.p.z,b=this.big&&!pt.gun;r.root.updateMatrixWorld(true);
    for(const j of pt.j){if(!r.hide[j])A.fling(this,j,this.vx*.8+rnd(-4,4),this.vy+rnd(2,6),this.vz*.8+rnd(-4,4),pt.eng?{fire:1,boom:b?4.5:2.6}:{fire:.6});r.hide[j]=true;}for(const q of this.hs)if(q.part===pt){q.r=pt.eng&&b?0:0;}
    G.fx.blast(x,y,z,b?4.2:2.3);G.fx.sparks(x,y,z,0,.2,0,b?40:22,[1,.7,.3],b?16:11);G.sound('boom',this,b?1.3:.8);G.shake(b?.5:.25,this);G.freeze(b?.12:.05);G.hitMark(true);if(pt.gun){G.world.damage+=this.t.pts*100;this.gunLost(pt,x,y,z);return;}
    if(pt.boom)G.explode(x,y,z,4.5,90,undefined,this);
    if(pt.eng){this.lost++;G.world.damage+=this.t.pts*400;if(!this.engines){G.kill(this,0,0,0,'engines');return;}G.say(b?pt.nm+' destroyed':'Engine hit');if(b){this.wind=this.shots=0;this.cd=1.4;this.sag=1.6;G.pickup('ammo',G.player.x+rnd(-4,4),G.player.z+rnd(-4,4));}}
    else if(!b)G.kill(this,0,0,0,'wing');else G.say(pt.nm+' destroyed');}
  // called by G.kill
  down(how){if(!this.alive)return;this.alive=false;const G=this.G,A=this.A,s=G.stats,p=G.player,b=this.big;this.shots=this.wind=0;A.give(this);s.kills++;s.air=(s.air||0)+1;G.combo++;G.comboT=4.5;s.bestCombo=Math.max(s.bestCombo,G.combo);p.focus=Math.min(1,p.focus+.3);if(p.mod.leech)p.hp=Math.min(p.max,p.hp+p.mod.leech*3);G.chaos=Math.min(.6,(G.chaos||0)+.25);G.hitMark(true);G.ui.kill(this,'spin');G.sound('kill',this);G.world.damage+=this.t.pts*1200;this.how=how;this.fy=this.vy;
    this.w=V().set(rnd(-.4,.4),0,(pick([-1,1]))*rnd(1,2));this.q=new THREE.Quaternion().copy(this.r.root.quaternion);this.ft=0;
    if(how==='ram'||how==='mid'&&!b){how==='ram'?this.crash():this.burst();return;}
    if(how==='wing'){this.w.z=(this.has('wL')?1:-1)*rnd(5,7);this.w.y=rnd(-1,1);}
    if(how==='air'&&!b&&Math.random()<.6){this.burst();return;}
    G.fx.blast(this.x,this.y,this.z,b?6:3);G.sound('boom',this,1.4);G.shake(.4,this);
    const c=this.o.crashAt||(b?this.A.clearSpot(this):null);if(c){this.to=c;}
    if(b&&G.state==='play'&&this.o.cinema!==false){const c=this;G.boss===this&&(G.slowOn=false);G.fin={get x(){return c.x;},get y(){return Math.max(2.4,c.y-1);},get z(){return c.z;},r:this.t.cam||24,a:Math.atan2(p.x-this.x,p.z-this.z)+.35,ts:.72,spin:.16};G.finalT=6.2;}
    if(b){G.say(this.t.name+' going down');G.sound('alarm');for(const e of G.shots)if(e.own===this&&!e.mine)e.t=9;}else if(G.combo<5)G.say(pick(['Fighter down','Splash one','Shot down']));}
  // comes apart in the air: the pieces rain down burning
  burst(){const G=this.G,r=this.r,b=this.big;this.gone=true;r.root.updateMatrixWorld(true);G.explode(this.x,this.y,this.z,b?9:6,110,undefined,this);G.fx.fire(this.x,this.y,this.z,b?5:3,10,3);G.sound('boom',this,1.8);for(const q of r.k.names)if(!r.hide[q])this.A.fling(this,q,this.vx*.7+rnd(-9,9),this.vy+rnd(0,9),this.vz*.7+rnd(-9,9),{fire:1,boom:q==='body'?4.5:0});this.A.scrap(this.x,this.y,this.z,this.vx*.5,2,this.vz*.5,16);if(G.combo<5)G.say('Blown out of the sky');
    for(const e of this.A.list)if(e!==this&&e.alive&&!e.big&&Math.hypot(e.x-this.x,e.y-this.y,e.z-this.z)<7)G.kill(e,0,0,0,'mid');}
  falling(dt){const G=this.G,W=G.world,b=this.big;if(this.hulk)return;
    if(this.slide)return this.skid(dt);this.ft+=dt;const lim=b?3.1:9;
    if(this.to&&b){ // wounded giant: swings round in a long falling turn and arrives where it was sent
      const k=clamp(this.ft/lim,0,1),L=Math.max(.35,lim-this.ft);this.vx=damp(this.vx,(this.to.x-this.x)/L,2.2,dt);this.vz=damp(this.vz,(this.to.z-this.z)/L,2.2,dt);const s=Math.hypot(this.vx,this.vz);if(s>24){this.vx*=24/s;this.vz*=24/s;}this.fy=damp(this.fy,-this.y/Math.max(.3,L)*(.35+k),2.5,dt)-dt*2;this.vy=this.fy;const a=Math.atan2(this.vx,this.vz);this.yaw+=clamp(angDiff(a,this.yaw),-1.1,1.1)*dt*1.3;this.roll=damp(this.roll,Math.sin(this.ft*2.1)*.35+(this.parts.eL.hp>0?-.4:.4),2,dt);this.pit=damp(this.pit,-.32,1.2,dt);this.q.setFromEuler(eu.set(-this.pit,this.yaw,this.roll));}
    else{this.vy-=(this.how==='engines'?7:10)*dt;this.vx*=1-.1*dt;this.vz*=1-.1*dt;const l=Math.hypot(this.vx,this.vy,this.vz)||1;
      // nose follows the fall, while it rolls or tumbles
      u.set(this.vx/l,this.vy/l,this.vz/l);eu.set(-Math.asin(clamp(u.y,-1,1))*.8,Math.atan2(u.x,u.z),this.roll+=this.w.z*dt);q4.setFromEuler(eu);this.q.slerp(q4,1-Math.exp(-dt*5));}
    this.x+=this.vx*dt;this.y+=this.vy*dt;this.z+=this.vz*dt;
    this.sm=(this.sm||0)+dt;const g=b?.012:.022;while(this.sm>g){this.sm-=g;const h=pick(this.hs),k=b?1.9:1,d=rnd(.03,.1);G.fx.add(P.SMOKE,h.p.x,h.p.y,h.p.z,rnd(-1,1),rnd(.5,2),rnd(-1,1),rnd(1.6,3.4),.7*k,2.9*k,d,d,d,.72,-.3,.8);if(Math.random()<.75)G.fx.add(P.FIRE,h.p.x,h.p.y,h.p.z,this.vx*.5+rnd(-1,1),rnd(0,2),this.vz*.5+rnd(-1,1),rnd(.3,.65),.9*k,1.5*k,3,3,3,1,-.6,1);}
    if(b&&(this.pt=(this.pt||.3)-dt)<0){this.pt=rnd(.25,.5);const h=pick(this.hs);G.fx.blast(h.p.x,h.p.y,h.p.z,rnd(2.4,4));G.sound('boom',this,.9);G.shake(.3,this);this.A.scrap(h.p.x,h.p.y,h.p.z,rnd(-4,4),3,rnd(-4,4),4);}
    for(const e of this.A.list)if(e!==this&&e.alive&&!e.big&&Math.hypot(e.x-this.x,e.y-this.y,e.z-this.z)<5.5){G.kill(e,0,0,0,'mid');G.say('Two for one');}
    if(this.y<(b?this.t.sit||2.2:1.1)+this.floor+this.land()||this.ft>lim+6)this.crash();}
  crash(){const G=this.G,W=G.world,b=this.big,A=this.A,gy=this.land();this.y=this.floor+gy+(b?this.t.sit||1.9:.9);const s=Math.hypot(this.vx,this.vz),inside=W.roomAt(this.x,this.z)&&W.roomAt(this.x+this.vx*.3,this.z+this.vz*.3);
    G.explode(this.x,gy+1,this.z,b?10:this.t.blow,b?150:100,undefined,null);G.fx.fire(this.x,gy+1,this.z,b?5:2.6,b?14:8,3);G.sound('land',this,2);G.sound('boom',this,2);G.shake(b?1:.7,this);A.scrap(this.x,gy+1.5,this.z,this.vx*.5,7,this.vz*.5,b?26:12);
    for(let i=0;i<(b?20:10);i++){const a=rnd(6.28),k=rnd(4,b?15:9);G.fx.add(P.SMOKE,this.x,gy+.5,this.z,Math.cos(a)*k,rnd(1,4),Math.sin(a)*k,rnd(1.4,2.8),1,b?5:3,.45,.38,.3,.55,-.1,1.7);}
    for(const j of this.r.k.names)if(j!=='body'&&!this.r.hide[j]&&!(j[0]==='f')&&Math.random()<(b?.35:.55)){A.fling(this,j,this.vx*.6+rnd(-6,6),rnd(5,11),this.vz*.6+rnd(-6,6),{fire:1,boom:j[0]==='e'?(b?4:2.4):0});this.r.hide[j]=true;if(j[0]==='e'&&b)this.r.hide['f'+j[1]]=true;}
    if(!inside||this.how==='ram'){this.gone=true;A.scrap(this.x,gy+2,this.z,0,8,0,10);if(!this.r.hide.body)A.fling(this,'body',this.vx*.3,7,this.vz*.3,{fire:1,boom:3});return;}
    const a=Math.atan2(this.vx,this.vz);this.slide=clamp(s,b?15:9,b?20:26);this.yaw=s>3?a:this.yaw;this.fx=Math.sin(this.yaw);this.fz=Math.cos(this.yaw);this.rl=clamp(Math.sin(this.roll)*.5,-.4,.4);this.rw=rnd(-.5,.5);this.hit=new Set();}
  // ploughs along the ground through whatever is there
  skid(dt){const G=this.G,W=G.world,b=this.big,p=G.player,R=this.t.wide||(b?3.4:2),HL=this.t.half||(b?9.5:4.5);this.slide-=(b?8.5:12)*dt;const s=this.slide;this.x+=this.fx*s*dt;this.z+=this.fz*s*dt;this.yaw+=this.rw*dt;this.y=damp(this.y,this.floor+(b?(this.t.sit||1.9)-.55:.62),6,dt);this.q.slerp(q4.setFromEuler(eu.set(.05,this.yaw,this.rl)),1-Math.exp(-dt*9));
    for(let i=0;i<(b?4:2);i++){const q=rnd(-1,1)*(b?8:3.5),X=this.x+this.fx*q,Z=this.z+this.fz*q,side=pick([-1,1]);G.fx.add(P.SMOKE,X+this.fz*side*R*.7,.3,Z-this.fx*side*R*.7,this.fz*side*rnd(2,7),rnd(1,4.5),-this.fx*side*rnd(2,7),rnd(1,2.2),.6,b?3.6:2.3,.46,.39,.31,.55,1,1.4);if(Math.random()<.6)G.fx.sparks(X,.3,Z,-this.fx,.5,-this.fz,4,[1,.65,.25],10);}
    if(Math.random()<dt*20)G.fx.decal(this.x-this.fx*2,.012,this.z-this.fz*2,0,1,0,R*1.6,1);G.shake(.06,this);
    const near=(X,Z,r)=>{const dx=X-this.x,dz=Z-this.z,a=dx*this.fx+dz*this.fz,c=Math.abs(dx*this.fz-dz*this.fx);return Math.abs(a)<HL+r&&c<R+r;};
    for(const q of[...W.props])if(q.alive&&q.y-q.h[1]<3&&near(q.x,q.z,Math.max(q.h[0],q.h[2])))W.hurt(q,900,this.fx*s*.6,4,this.fz*s*.6);
    for(const e of G.enemies)if(e.alive&&!e.craft&&!this.hit.has(e)&&e.y<3&&near(e.x,e.z,e.rad)){this.hit.add(e);e.boss?e.blastHurt(500,this.x,1,this.z,0,0,0):e.hurt(900,this.fx*70,18,this.fz*70);}
    if(!this.hit.has(p)&&p.y<2.5&&near(p.x,p.z,.3)){this.hit.add(p);p.hurt(b?38:28,this.x,this.z);p.vx+=this.fx*12;p.vz+=this.fz*12;}
    if(s<=0){this.slide=0;this.A.settle(this);}}
  // ---- drawing ----
  pose(){const r=this.r,o=r.o,b=this.big&&!this.hover;r.root.position.set(this.x,this.y,this.z);if(this.q)r.root.quaternion.copy(this.q);else r.root.quaternion.setFromEuler(eu.set(-this.pit,this.yaw,this.roll+(b?Math.sin(this.T*1.3)*.02:0)));
    if(b){const f=this.alive?1:.2;this.spin=(this.spin||0)+(this.G.dt||0)*26*f;for(const s of['L','R']){o['f'+s].rotation.y=this.spin*(s==='L'?1:-1);o['e'+s].rotation.x=clamp(this.sp*.022+this.pit*-.3,-.2,.45);}
      if(this.alive){r.root.updateMatrixWorld();u.set(this.aim.x,.3,this.aim.z);o.body.worldToLocal(u).sub(o.gun.position).normalize();o.gun.rotation.order='YXZ';o.gun.rotation.set(-Math.asin(clamp(u.y,-1,1)),clamp(Math.atan2(u.x,u.z),-2.2,2.2),0);}}
    r.root.updateMatrixWorld(true);for(const h of this.hs)if(r.hide[h.j])h.r=0;else h.p.set(h.o[1],h.o[2],h.o[3]).applyMatrix4(o[h.j].matrixWorld);this.hsOk=true;}
  draw(dt){const r=this.r,c=this.G.cam.position;this.pose();r.far=Math.hypot(c.x-this.x,c.z-this.z)>this.G.g.q.lod*(this.big?8:5);if(!this.alive)r.tint=BURN;this.G.bots.draw(r);if(!this.alive||!dt)return;
    const f=this.G.fx,X=this.vx,Y=this.vy,Z=this.vz,l=Math.hypot(X,Y,Z)||1;
    for(const j of this.t.jet){if(r.hide[j[0]])continue;const m=this.at(j,v);if(this.big){u.set(0,-1,0).transformDirection(r.o[j[0]].matrixWorld);const q=this.hover?j[0]==='body'?.55:1:.95;f.streak(m.x+u.x*(this.hover?1.6:1),m.y+u.y*(this.hover?1.6:1),m.z+u.z*(this.hover?1.6:1),u.x*(this.hover?4:2.4),u.y*(this.hover?4:2.4),u.z*(this.hover?4:2.4),q,1.1,.55,.25,this.hover?.28:.7);}else{const n=this.state==='circle'?1.6:3;f.streak(m.x-X/l*n*.5,m.y-Y/l*n*.5,m.z-Z/l*n*.5,-X/l*n,-Y/l*n,-Z/l*n,.17,6,2,.6);f.streak(m.x-X/l*.4,m.y-Y/l*.4,m.z-Z/l*.4,-X/l*1.1,-Y/l*1.1,-Z/l*1.1,.13,7,5.5,4);}}
    for(let i=0;i<this.trail.length;i++){const T=this.trail[i];for(let k=1;k<T.length;k++){const a=T[k-1],b=T[k],q=k/T.length*a[3];f.streak((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,(a[0]-b[0])*1.15,(a[1]-b[1])*1.15+.001,(a[2]-b[2])*1.15,.045+.05*(1-k/T.length),.55,.6,.65,q*.5);}}}
  trails(dt){const f=this.G.fx,r=this.r;this.trT-=dt;if(this.trT<=0){this.trT=.05;const a=clamp(Math.abs(this.yr)*1.1-.15,0,1);this.t.tip.forEach((t,i)=>{const T=this.trail[i];if(r.hide[t[0]]){T.length=0;return;}const m=this.at(t,v);T.push([m.x,m.y,m.z,a]);if(T.length>11)T.shift();});}
    // a dead engine burns, and trouble shows
    this.sm=(this.sm||0)+dt;const g=this.lost?.03:this.hp<this.max*.45?.07:9;while(this.sm>g){this.sm-=g;for(const q of Object.values(this.parts))if(q.eng&&(q.hp<=0||g===.07)){const J=r.k.J[q.j[0]];v.set(J[1]*(this.big?.72:1),J[2],J[3]+.4).applyMatrix4(r.o.body.matrixWorld);const k=this.big?1.8:1,d=rnd(.03,.09);f.add(P.SMOKE,v.x,v.y,v.z,rnd(-.5,.5),rnd(.2,1),rnd(-.5,.5),rnd(1.2,2.5),.4*k,2*k,d,d,d,.6,-.2,.8);if(q.hp<=0)f.add(P.FIRE,v.x,v.y,v.z,this.vx*.55,this.vy*.5+.5,this.vz*.55,rnd(.2,.5),.5*k,.95*k,3,3,3,1,-.6,1);}}
    if(this.sm>1)this.sm=0;
    if(this.big&&Math.random()<dt*26){const a=rnd(6.28),j=pick(this.hs.filter(h=>h.part?.eng&&h.r))||this.hs[0],k=rnd(7,13);f.add(P.SMOKE,j.p.x+Math.cos(a),.2,j.p.z+Math.sin(a),Math.cos(a)*k,rnd(.2,1),Math.sin(a)*k,rnd(.7,1.3),.5,2.4,.46,.39,.31,.28,0,1.5);}}
}
// ---------- the corvette ----------
// Slow: it hangs off the player's flank, turns whole turrets on them, and shows its other side when one side has no guns left.
class Corvette extends Craft{
  constructor(A,n,o){super(A,n,o);this.side=this.dir;this.ang=Math.atan2(this.x-this.G.player.x,this.z-this.G.player.z);this.tu=[0,1,2,3].map(i=>({i,s:i<2?1:-1,cd:1.2+i*.8,w:0,n:0,a:V().set(this.G.player.x,0,this.G.player.z),yaw:0,pit:0,ph:rnd(6)}));this.bcd=10;this.pose();}
  live(s){return this.tu.filter(t=>t.s===s&&this.has('t'+t.i)).length;}
  get guns(){return this.live(1)+this.live(-1);}
  gunLost(pt,x,y,z){const G=this.G,s=this.tu[+pt.k[1]].s;this.hp=Math.max(1,this.hp-this.max*.06);G.pickup('ammo',G.player.x+rnd(-4,4),G.player.z+rnd(-4,4));this.list=(this.list||0)+s*.07;this.jolt=s*2.2;
    if(!this.guns){G.say('Its guns are gone. Finish the engines');this.hp=Math.min(this.hp,this.max*.5);}else if(!this.live(s)){G.say('It is turning its other side');G.sound('alarm',this);}else G.say('Turret destroyed');}
  gunship(dt,p,d){const G=this.G,t=this.t,c=this.centre(),half=this.lost>0,bad=!p.alive||G.state!=='play'||this.zap>0;
    // which flank to show, and where to hang: it creeps round so standing still is never safe for long
    if(!this.live(this.side)&&this.live(-this.side))this.side*=-1;this.ang+=dt*.05*this.dir;const X=c.x+Math.sin(this.ang)*this.R,Z=c.z+Math.cos(this.ang)*this.R,far=this.state==='in';
    const k=far?11:t.sp*(half?.6:1),dx=X-this.x,dz=Z-this.z,l=Math.hypot(dx,dz)||1,q=Math.min(k,l*.5);if(far&&l<7)this.state='hover';this.vx=damp(this.vx,dx/l*q,.9,dt);this.vz=damp(this.vz,dz/l*q,.9,dt);this.sp=Math.hypot(this.vx,this.vz);
    // +z is the bow and +x the left flank, so the player sits a quarter turn off the bow
    const face=far&&l>26?Math.atan2(dx,dz):Math.atan2(p.x-this.x,p.z-this.z)-this.side*HP,D=angDiff(face,this.yaw);this.yr=damp(this.yr,clamp(D*1.1,-t.turn*(far?2.4:1),t.turn*(far?2.4:1))*(half?.7:1),1.6,dt);this.yaw+=this.yr*dt;
    let top=0;for(let i=-2;i<3;i++)for(const s of[-5,0,5]){const S=Math.sin(this.yaw),O=Math.cos(this.yaw),x=this.x+S*i*7+O*s+this.vx*1.6,z=this.z+O*i*7-S*s+this.vz*1.6;top=Math.max(top,this.top(x,z),this.land(x,z));}
    const Y=Math.max(this.floor+this.alt*(half?.82:1),top?top+6:0)+Math.sin(this.T*.8)*.5;this.vy=damp(this.vy,clamp((Y-this.y)*.8,-4,7),1.8,dt);this.jolt=damp(this.jolt||0,0,2,dt);
    this.roll=damp(this.roll,(half?(this.has('eL')?-.17:.17):0)+(this.list||0)*.5+Math.sin(this.T*.6)*.02+this.jolt*.05,2,dt);this.pit=damp(this.pit,-this.sp*.008+(half?.05:0),1.5,dt);
    if(far&&d>60)return;
    // turrets: each walks its fire toward the player; the pair on one side take turns
    for(const u1 of this.tu){if(!this.has('t'+u1.i))continue;const a=u1.a,sp=(u1.n>0?4.3:8)*(half?1.15:1),ax=p.x-a.x,az=p.z-a.z,al=Math.hypot(ax,az);if(al>18){a.x=p.x-ax/al*9;a.z=p.z-az/al*9;}else if(al>.01){const q=Math.min(1,sp*dt/al);a.x+=ax*q;a.z+=az*q;}a.y=damp(a.y,p.y,3,dt);
      const S=Math.sin(this.yaw),O=Math.cos(this.yaw),bear=((a.x-this.x)*O-(a.z-this.z)*S)*u1.s>3;if(!bear||bad){u1.w=u1.n=0;u1.cd=Math.max(u1.cd,.6);continue;}
      u1.cd-=dt;const m=V().copy(this.at(['t'+u1.i,0,-.14,3.8],v));
      if(u1.w>0){u1.w-=dt;const X=a.x-m.x,Y=a.y+.1-m.y,Z=a.z-m.z;G.fx.streak(m.x+X/2,m.y+Y/2,m.z+Z/2,X,Y,Z,.035,5,.4,.15,.9);if(u1.w<=0)u1.n=half?30:24;}
      else if(u1.n>0){u1.sh=(u1.sh||0)-dt;while(u1.sh<=0&&u1.n>0){u1.sh+=.075;u1.n--;const w=Math.sin(u1.ph+=.55)*1.5;this.spray(u1,a.x+O*w*.4+S*w+rnd(-.5,.5),a.y,a.z-S*w*.4+O*w+rnd(-.5,.5));}if(u1.n<=0)u1.cd=rnd(1.3,2.2)/G.diff.agg;}
      else if(u1.cd<=0&&!this.tu.some(o=>o!==u1&&o.s===u1.s&&(o.w>0||o.n>12))){u1.w=.75;G.sound('tele',this,1.3);}}
    // with no guns left it drops everything it has
    this.bcd-=dt;if(!this.guns&&this.bcd<0&&!bad){this.bcd=4.2/G.diff.agg;this.rain(p);}
    if(this.o.drops&&this.T>12&&(this.dcd=(this.dcd??2)-dt)<0){this.dcd=11;if(A_live(G)<(this.o.maxDrops||5)){for(let i=0;i<3;i++)this.A.after(i*.4,()=>{if(this.alive)G.spawn(pick(['trooper','trooper','hunter']),this.x+rnd(-2,2),this.z+rnd(-2,2),{drop:Math.max(3,this.y-4)});});G.say('Troopers dropping');}}}
  spray(q,X,Y,Z){const G=this.G,k=q.sd=(q.sd|0)^1,m=this.at(this.t.muz[q.i*2+k],v),dx=X-m.x,dy=Y+.05-m.y,dz=Z-m.z,l=Math.hypot(dx,dy,dz)||1;G.shot({x:m.x,y:m.y,z:m.z,dx:dx/l,dy:dy/l,dz:dz/l,v:64,dmg:4,mine:false,own:this,col:this.t.col,len:2.8,push:1.6});G.fx.muzzle(m.x,m.y,m.z,dx/l,dy/l,dz/l,1.5,[1,.6,.3]);if((q.c=(q.c|0)+1)%3===0)G.sound('eshot',this,1.3);this.A.after(l/64,()=>this.dust(X,Z,.9,1));}
  rain(p){const G=this.G,A=this.A;G.say('Get clear');G.sound('tele',this,1.3);for(let i=0;i<8;i++){const a=i*2.4,r=i?rnd(2.5,8.5):0,X=p.x+p.vx*.6+Math.sin(a)*r,Z=p.z+p.vz*.6+Math.cos(a)*r,T=.8+i*.12;A.rings.push({x:X,z:Z,r:3,t:T+.8});A.after(T,()=>{if(!this.alive)return;const m=this.at(['body',0,-3.2,rnd(-6,4)],v),dx=X-m.x,dy=.05-m.y,dz=Z-m.z,l=Math.hypot(dx,dy,dz);G.shot({x:m.x,y:m.y,z:m.z,dx:dx/l,dy:dy/l,dz:dz/l,v:l/.78,dmg:48,mine:false,own:this,col:[1,.4,.15],len:.9,push:4,rocket:3.1});G.sound('rocket',this);});}}
  pose(){if(this.tu&&this.alive){const o=this.r.o;super.pose();for(const q of this.tu){const j=o['t'+q.i];if(this.r.hide['t'+q.i])continue;u.copy(q.a);u.y+=.3;o.body.worldToLocal(u).sub(j.position).normalize();j.rotation.order='YXZ';const Y=Math.atan2(u.x,u.z),c=q.s*HP;j.rotation.set(-clamp(Math.asin(clamp(u.y,-1,1)),-1.1,.5),c+clamp(angDiff(Y,c),-1.25,1.25),0);}this.r.root.updateMatrixWorld(true);}super.pose();}
}
const BURN=[.34,.31,.29],A_live=G=>G.enemies.reduce((n,e)=>n+(e.alive&&!e.craft?1:0),0);

// ---------- squadron ----------
export class Air{
  constructor(G){this.G=G;this.list=[];this.raids=[];this.junk=[];this.hulks=[];this.q=[];this.rings=[];this.tk=new Set();this.used=false;}
  // builds the models ahead of time, so the first raid does not stutter; call it from a map or a mission's start
  ready(){this.G.bots.kind('fighter');this.G.bots.kind('gunship');this.G.bots.kind('corvette');}
  after(t,f){this.q.push({t,f});}
  // who may attack now: one at a time when easy, two otherwise
  take(c){const n=this.G.diff.agg<.9?1:this.list.filter(e=>e.alive&&!e.big).length>3?3:2;if(this.tk.size>=n)return false;if(this.tk.size&&this.last!==undefined&&this.G.time-this.last<1.6)return false;this.last=this.G.time;this.tk.add(c);return true;}
  give(c){this.tk.delete(c);}
  /* raid({
       fighters:n, gunship:n, corvette:n     how many of each
                                 a corvette hovers beside the player and sprays from side turrets; r.turrets marks those
       bombs:true                fighters drop sticks of bombs on every second pass
       drops:true, maxDrops:5    the gunship lands troopers while fewer than maxDrops robots are about
       around:{x,z}              circle this place instead of the player
       from:angle                where they come from (radians, 0 is +z); otherwise anywhere
       crashAt:{x,z}             where a dying craft comes down
       floor:y, hp:k, gap:s      height of the ground below, toughness, seconds between arrivals
       cinema:false              do not follow a dying gunship with the camera
       onDown(craft,left), onDone()  })                                                                        */
  raid(o={}){const G=this.G,L=[],A=o.from??rnd(6.28),c=o.around||G.player,add=(n,i)=>{const a=A+(i-.5*((o.fighters||1)-1))*.3,d=n==='corvette'?78:n==='gunship'?85:100+i*(o.gap??1.4)*28,t=TYPE[n],e=new(n==='corvette'?Corvette:Craft)(this,n,{...o,x:c.x+Math.sin(a)*d,z:c.z+Math.cos(a)*d,y:(o.floor||0)+(n==='fighter'?26+i*3:20),yaw:a+Math.PI,cd:1.2+i*1.7,dir:i%2?-1:1});L.push(e);this.list.push(e);G.enemies.push(e);};
    for(let i=0;i<(o.fighters||0);i++)add('fighter',i);for(let i=0;i<(o.gunship||0);i++)add('gunship',i);for(let i=0;i<(o.corvette||0);i++)add('corvette',i);this.used=true;G.calm=false;G.sound('alarm');const mk=e=>({get x(){return e.x;},get y(){return e.y;},get z(){return e.z;},h:0,get alive(){return e.alive;}}),r={o,craft:L,marks:L.map(mk),engines:L.flatMap(e=>e.aims.map(a=>({get x(){return a.x;},get y(){return a.cy;},get z(){return a.z;},h:0,get alive(){return a.alive;}}))),turrets:L.flatMap(e=>Object.values(e.parts).filter(q=>q.gun).map(q=>{const h=e.hs.find(h=>h.part===q);return{get x(){return h.p.x;},get y(){return h.p.y;},get z(){return h.p.z;},h:0,get alive(){return e.alive&&q.hp>0;}};})),get left(){return L.filter(e=>e.alive).length;},done:false,n:L.length};this.raids.push(r);return r;}
  get left(){return this.list.reduce((n,e)=>n+(e.alive?1:0),0);}
  // open ground a little ahead of the player, so the fall is seen and does not land on them
  clearSpot(c){const G=this.G,p=G.player,W=G.world;let b=null,bs=-1e9;for(let i=0;i<30;i++){const a=p.yaw+rnd(-1,1),r=rnd(17,30),x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r,m=W.roomAt(x,z);if(!m)continue;const e=Math.min(x-m.x,m.x+m.w-x,z-m.z,m.z+m.d-z),s=Math.min(e,14)-Math.abs(r-23)*.4-Math.abs(a-p.yaw)*4;if(s>bs){bs=s;b={x,z};}}return b||{x:c.x+c.vx*3,z:c.z+c.vz*3};}
  // a large piece of a craft, falling
  fling(c,q,vx,vy,vz,o={}){const M=c.r.o[q].matrixWorld,b={n:c.n,q:new THREE.Quaternion(),j:q,w:new THREE.Vector3(rnd(-5,5),rnd(-5,5),rnd(-5,5)),vx,vy,vz,l:rnd(16,24),clk:true,r:c.big?(q==='body'?2:1.1):.5,...o};M.decompose(v,b.q,u);b.x=v.x;b.y=v.y;b.z=v.z;this.junk.push(b);if(this.junk.length>26)this.junk.shift();return b;}
  scrap(x,y,z,vx,vy,vz,n){const W=this.G.world;for(let i=0;i<n;i++)W.chunk(x+rnd(-1,1),y+rnd(-.5,.5),z+rnd(-1,1),vx+rnd(-9,9),vy+rnd(-2,7),vz+rnd(-9,9),rnd(.18,.62),pick([0x3a3d40,0x26282a,0x8d9094,0x7c1d14,0xa06a1a]),i%2);}
  // the wreck stays: cover to fight from, burning for a while
  settle(c){const G=this.G,W=G.world,s=Math.sin(c.yaw),k=Math.cos(c.yaw);c.hulk=true;c.gone=true;const h={c,t:0,cols:[],l:c.big?60:26};
    for(const[z0,h0,w]of c.t.box){const q=SCALE[c.n],z=z0*q,hh=h0*q,X=c.x+s*z,Z=c.z+k*z,r=w*.5*q;h.cols.push(W.solid(X-r,0,Z-r,X+r,hh*(c.big?1.25:.9),Z+r,{wreck:1}));}
    const p=G.player;W.push(p,p.rad||.4,1.9);this.hulks.push(h);if(this.hulks.length>5)this.clear(this.hulks.find(q=>!q.end));
    this.after(c.big?.5:rnd(.5,1.6),()=>{G.explode(c.x,1.6,c.z,c.big?7:3.6,c.big?60:35,undefined,null);this.scrap(c.x,2,c.z,0,6,0,c.big?18:8);});if(c.big)for(let i=0;i<4;i++)this.after(.9+i*.38,()=>{const z=-8+i*5;G.explode(c.x+s*z,1.8,c.z+k*z,rnd(4,6),45,undefined,null);this.scrap(c.x+s*z,2,c.z+k*z,0,7,0,8);});}
  clear(h){if(!h)return;h.end=1;for(const c of h.cols)this.G.world.remove(c);}
  ring(x,z,r,dt){if(Math.random()<dt*30)this.G.fx.add(P.RING,x,.08,z,0,0,0,.25,r,r*.5,7,1,.3,.9);}
  update(dt){if(!this.used||!dt)return;const G=this.G,f=G.fx,W=G.world;
    for(let i=this.q.length-1;i>=0;i--)if((this.q[i].t-=dt)<=0)this.q.splice(i,1)[0].f();
    for(let i=this.rings.length-1;i>=0;i--){const r=this.rings[i];r.t-=dt;if(r.t<=0){this.rings.splice(i,1);continue;}if((r.k=(r.k||0)-dt)<=0){r.k=.12;f.add(P.RING,r.x,.08,r.z,0,0,0,.2,r.r,r.r*.72,7,.9,.25,1);f.add(P.GLOW,r.x,.1,r.z,0,0,0,.14,.3,.3,9,1,.3);}}
    // rockets fired with an aircraft in the sights go after its engine
    for(const s of G.shots)if(s.mine&&s.rocket&&!s.home&&!s.sp&&!s.free&&s.t<.12&&!s.ck){s.ck=1;const e=G.aimOn;if(e?.craft&&e.alive){const L=e.aims.filter(a=>a.alive);s.home=(this.lockP?.e===e&&this.lockP.tgt?.alive?this.lockP.tgt:L[0])||e;s.turn=7;s.v*=1.7;}}
    for(let i=this.junk.length-1;i>=0;i--){const b=this.junk[i];b.l-=dt;if(b.l<=0){this.junk.splice(i,1);continue;}const y=b.y,vy=b.vy;W.body(b,dt,b.r);
      if(!b.hit&&vy<-4&&b.vy>vy+1){b.hit=true;G.sound('land',b);G.shake(.12,b);f.sparks(b.x,b.y,b.z,0,1,0,14,[1,.7,.3],8);for(let n=0;n<4;n++)f.add(P.SMOKE,b.x,.2,b.z,rnd(-3,3),rnd(.5,2),rnd(-3,3),rnd(.8,1.5),.4,1.8,.45,.38,.3,.5,0,1.5);if(b.boom)G.explode(b.x,b.y+.3,b.z,b.boom,55,undefined,null);}
      if(b.fire>0){if(b.hit)b.fire-=dt*.16;if(Math.random()<dt*(b.hit?14:38)){f.add(P.FIRE,b.x,b.y+.2,b.z,rnd(-.4,.4),rnd(.6,1.6),rnd(-.4,.4),rnd(.3,.6),.5*b.r+.25,b.r+.35,3,3,3,Math.min(1,b.fire*2),-.6,1);const d=rnd(.03,.09);f.add(P.SMOKE,b.x,b.y+.4,b.z,rnd(-.4,.4),rnd(1,2),rnd(-.4,.4),rnd(1.2,2.4),.4,1.9,d,d,d,.55,-.4,1);}}}
    const low=G.g.qn==='low'?.55:1;
    for(let i=this.hulks.length-1;i>=0;i--){const h=this.hulks[i],c=h.c,b=c.big;h.t+=dt;if(h.end){h.end+=dt;c.y-=dt*.7;if(h.end>4){this.hulks.splice(i,1);}}
      const k=clamp(1-h.t/h.l,0,1),s=Math.sin(c.yaw),q=Math.cos(c.yaw);if(k>0&&Math.random()<dt*(b?34:14)*low*(.3+k)){const z=rnd(-1,1)*(b?8:3),X=c.x+s*z+rnd(-.7,.7),Z=c.z+q*z+rnd(-.7,.7);f.add(P.FIRE,X,b?rnd(.8,2.6):rnd(.4,1.1),Z,rnd(-.3,.3),rnd(1,2.6),rnd(-.3,.3),rnd(.5,1),(b?1.1:.6)*(.5+k*.5),(b?1.9:1.1)*(.5+k*.5),3,3,3,1,-.6,1);}
      if(Math.random()<dt*(b?9:4.5)*low*(.45+k*.55)){const d=rnd(.03,.08);f.add(P.SMOKE,c.x+rnd(-1,1),b?2.6:1.3,c.z+rnd(-1,1),rnd(.3,1.1),rnd(2,3.4),rnd(-.3,.3),rnd(3.5,6),b?1.6:.9,b?6.5:3.8,d,d,d,.6,-.16,.25);}}
    this.list=this.list.filter(e=>!e.gone);
    for(const r of this.raids){const n=r.left;if(n<r.n){for(const e of r.craft)if(!e.alive&&!e.told){e.told=true;r.o.onDown?.(e,n);}r.n=n;}if(!n&&!r.done){r.done=true;r.o.onDone?.();}}this.raids=this.raids.filter(r=>!r.done);}
  draw(B){if(!this.used)return;for(const b of this.junk){const k=Math.min(1,b.l*.8)*SCALE[b.n];m4.compose(v.set(b.x,b.y,b.z),b.q,u.setScalar(k));B.put(b.n,b.j,m4,.42,.38,.36);}
    for(const h of this.hulks){const r=h.c.r,k=clamp(1-h.t/h.l,.25,1);r.flash=0;r.tint=[.24+.1*k,.22+.07*k,.21+.05*k];r.root.position.y=h.c.y;B.draw(r);}this.shadows();}
  // a dark shape racing over the ground is the first sign of a pass
  shadows(){const G=this.G;if(!this.sh){this.sh=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-HP),new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,vertexShader:'varying vec2 q;varying float a;void main(){q=uv*2.-1.;a=instanceColor.r;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 q;varying float a;void main(){vec2 p=vec2(abs(q.x),q.y);float b=smoothstep(.2,.06,p.x)*smoothstep(1.,.7,abs(p.y));float w=smoothstep(.12,-.1,abs(p.y+p.x*.45-.05)-.2*(1.-p.x))*smoothstep(1.,.85,p.x);gl_FragColor=vec4(0.,0.,0.,max(b,w)*a);}'}),14);this.sh.frustumCulled=false;this.sh.renderOrder=3;this.sh.setColorAt(0,new THREE.Color());G.scene.add(this.sh);}
    let n=0;const c=new THREE.Color();for(const e of this.list){if(n>=14||e.y>45||e.hulk||e.slide)continue;const k=e.big?12:7,s=k*(1+e.y*.012);eu.set(0,e.yaw,0);m4.compose(v.set(e.x,(e.floor||0)+e.land()+.03,e.z),q4.setFromEuler(eu),u.set(s*.95,1,s));this.sh.setMatrixAt(n,m4);this.sh.setColorAt(n++,c.setRGB(.62*clamp(1.25-e.y/42,.2,1),0,0));}
    this.sh.count=n;this.sh.visible=n>0;this.sh.instanceMatrix.needsUpdate=this.sh.instanceColor.needsUpdate=true;}
  // called once the crosshair is known: with an aircraft in the sights, aim far enough ahead to hit it
  aim(p,touch,rdt){this.lockP=null;if(!this.used||!this.left)return;const G=this.G,c=G.cam.position;u.copy(p.aimPt).sub(c);const far=u.length();u.normalize();G.cam.getWorldDirection(u);
    const on=G.aimOn?.craft?G.aimOn:null;if(G.aimOn&&!on)return;let b=null,bs=touch?.17:.06;for(const e of this.list){if(!e.alive)continue;for(const h of e.hs){if(!h.r)continue;const x=h.p.x-c.x,y=h.p.y-c.y,z=h.p.z-c.z,d=Math.hypot(x,y,z);if(d>110||far<d-12&&far<60)continue;const a=Math.acos(clamp((x*u.x+y*u.y+z*u.z)/d,-1,1))-h.r/d*.8+(h.part?.eng?-.012:0);if(a<bs){bs=a;b=h;b.e=e;}}}
    if(!b)return;const e=b.e,g=GUNS[p.gun],s=(g.v||1e5)*(g.rocket?1.7:1);if(g.yoink)return;this.lockP=b.part;if(b.part)b.part.e=e;
    w.copy(b.p);for(let i=0;i<3;i++){const t=Math.hypot(w.x-p.x,w.y-p.y-1.4,w.z-p.z)/s;w.set(b.p.x+e.vx*t,b.p.y+e.vy*t,b.p.z+e.vz*t);}
    p.aimPt.copy(w);p.aim.set(w.x-p.x,w.y-p.y-1.45,w.z-p.z).normalize();G.aimOn=e;
    if(touch&&rdt){p.yaw+=angDiff(Math.atan2(b.p.x-c.x,b.p.z-c.z),p.yaw)*Math.min(1,rdt*(G.I.fire?4:1.5));p.pitch+=(Math.asin(clamp((b.p.y-c.y)/b.p.distanceTo(c),-1,1))-p.pitch)*Math.min(1,rdt*(G.I.fire?4:1.5));}}
  dispose(){if(this.sh){this.sh.removeFromParent();this.sh.geometry.dispose();this.sh.material.dispose();}}
}
