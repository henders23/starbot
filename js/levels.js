// The two maps: the cruiser assault and the arena.
import {World} from './world.js';
import {rnd,pick} from './util.js';
const TINT=[0xb8512a,0x3d7a86,0xc79a35,0x6f7a52,0x8a8f94];
const row=(w,f,a,b)=>{for(let i=a;i<b;i+=2)f(i+1);};

export function cruiser(w){
  w.size(-4,-20,152,40);
  const H=w.room('Hangar',2,-10,24,20,7,'hangar'),A=w.room('Spine corridor',26,-2,14,4,3.3,'hall'),C=w.room('Cargo bay',40,-12,26,24,7,'cargo'),
    B=w.room('Armory',66,-2,12,8,3.5,'hall'),R=w.room('Reactor',78,-12,26,24,8.6,'reactor'),G=w.room('Gallery',104,-4,14,8,3.6,'hall'),D=w.room('Bridge',118,-12,26,24,6.4,'bridge');
  const open=(x,z0,z1)=>row(w,z=>w.edge(x,z,'open'),z0,z1);
  open(26,-2,2);open(40,-2,2);open(66,-2,2);open(78,2,6);open(104,-2,2);open(118,-2,2);
  row(w,x=>w.edge(x,-10,'big'),8,20);row(w,x=>w.edge(x,-2,'window'),30,36);row(w,x=>w.edge(x,2,'window'),30,36);
  row(w,x=>w.edge(x,-4,'window'),106,116);row(w,x=>w.edge(x,4,'window'),106,116);
  row(w,z=>w.edge(144,z,'big'),-10,10);
  w.begin();
  const S=w.static.bind(w);
  // hangar: drop-ship, fuel, cover
  S(H,8,0,6.5,7,.5,3,0x3a4045,undefined,{b:.15});H.g.box(8,1.5,6.5,6.4,1.7,2.6,0xcfc9bb,[.4,.5,0],{b:.4,t:[.8,.7]}).box(11.6,1.15,6.5,1.6,.9,1.8,0x14181c,[.3,.15,0],{b:.25}).box(8,2.3,6.5,3.6,.3,1.2,0xd8401c,[.4,.5,0],{b:.1}).box(6,1.1,4.6,2.6,.5,1.5,0x8c9296,[.4,.5,0],{b:.15}).box(6,1.1,8.4,2.6,.5,1.5,0x8c9296,[.4,.5,0],{b:.15}).cyl(4.9,1.4,5.7,.4,.5,.7,0x2a2d30,[.7,.4,0],{rz:1.57}).cyl(4.9,1.4,7.3,.4,.5,.7,0x2a2d30,[.7,.4,0],{rz:1.57}).cyl(4.53,1.4,5.7,.3,.3,.05,0xff8a30,[0,.5,4],{rz:1.57}).cyl(4.53,1.4,7.3,.3,.3,.05,0xff8a30,[0,.5,4],{rz:1.57});
  w.solid(4.6,.5,4,12.2,2.5,8.9,{});w.grid.fill(5,5,12,8,1);
  H.f.box(14,.005,-4,10,.02,.16,0xffb020,[0,.5,1.1],{b:.001}).box(14,.005,-8.6,10,.02,.16,0xffb020,[0,.5,1.1],{b:.001});
  // cargo platform
  S(C,60,0,-8.9,8,.6,6,0x5b564b);C.g.box(60,.62,-5.95,8,.05,.1,0xffb347,[0,.5,2],{b:.01});
  // reactor core
  const cx=91,cz=0;S(R,cx,0,cz,6.4,.5,6.4,0x343b40,undefined,{b:.1});w.solid(cx-1.5,.5,cz-1.5,cx+1.5,8.6,cz+1.5,{});w.grid.fill(cx-1.2,cz-1.2,cx+1.2,cz+1.2,1);
  R.g.cyl(cx,4.5,cz,1.1,1.1,7.4,0x30f0d8,[0,.4,2.6],{s:20}).cyl(cx,.9,cz,1.7,2.1,.9,0x2a3034,[.7,.45,0],{s:20}).cyl(cx,7.9,cz,2.3,1.6,1.4,0x2a3034,[.7,.45,0],{s:20});for(let i=0;i<6;i++){const a=i*1.047;R.g.box(cx+Math.cos(a)*1.45,4.4,cz+Math.sin(a)*1.45,.3,7.4,.24,0x8a9094,[.45,.45,0],{ry:-a});}for(const y of[2.4,4.4,6.4])R.g.ring(cx,y,cz,1.5,.14,0xe08a20,[.4,.5,0],{rx:1.5708,s:24});
  // bridge dais
  S(D,134,0,0,10,.3,12,0x454b57);S(D,135.5,.3,0,6,.3,8,0x50576a);D.g.box(130.02,.62-.3,0,.05,.04,8,0x6fa8ff,[0,.5,3],{b:.005}).box(132.48,.62,0,.05,.04,8,0x6fa8ff,[0,.5,3],{b:.005});
  S(D,136,.6,0,1.3,1.1,2.4,0x2b303b,undefined,{b:.15});D.g.box(135.9,1.72,0,1,.05,2.1,0x50c8ff,[0,.5,2.4]);
  for(const z of[-9,9]){S(D,124,0,z,1.2,6.4,1.2,0x404754,undefined,{b:.2});D.g.box(123.37,2.4,z,.05,2.6,.14,0x6fa8ff,[0,.5,3]);}
  // lamps
  for(const x of[8,18])for(const z of[-6,2])w.lampAt(x,z,5.4,0xffe2c2,2.2,11);w.light(14,-10.2,13,0x7fa8ff,2.6);w.light(3,7,7,0xff7a30,1.4);w.light(10.8,-4.6,6,0xffe2c0,1.5);
  for(const x of[29,33,37])w.lampAt(x,0,3.1,0xe8f4ff,1.5,7);
  for(const[x,z]of[[46,-7],[46,6],[54,0],[60,8],[61,-8]])w.lampAt(x,z,5.2,x===54?0xff9a4a:0xffe9d0,2.5,11);w.light(41,-11,7,0xff5a20,1.5);w.light(65,11,7,0x3a90ff,1.6);
  for(const x of[69,75])w.lampAt(x,2,3.3,0xe8f4ff,1.6,8);w.light(72,-1.6,4,0xff5030,1.2);
  w.light(cx,cz-2.4,13,0x30f0d8,3);w.light(cx,cz+2.4,13,0x30f0d8,3);w.light(cx-2.4,cz,12,0x30f0d8,2.4);w.light(cx+2.4,cz,12,0x30f0d8,2.4);for(const[x,z]of[[81,-9],[81,9],[101,-9],[101,9]])w.lampAt(x,z,5.6,0xffa050,2.1,9);
  for(const x of[107,111,115])w.lampAt(x,0,3.4,0xfff0e0,1.25,7);
  for(const[x,z]of[[122,-6],[122,6],[130,-9],[130,9]])w.lampAt(x,z,5.2,0xcfe0ff,1.9,10);w.light(143,0,16,0xff9a5a,3.2);w.light(135,0,8,0x50a8ff,1.8);
  // doors
  w.dA=w.door(26,0,1,4,true,'hangar');w.dB=w.door(40,0,1,4,false,'hall');w.dC=w.door(66,0,1,4,true,'cargo');w.dD=w.door(78,4,1,4,false,'hall');w.dE=w.door(104,0,1,4,true,'reactor');w.dF=w.door(118,0,1,4,true,'hall');
  const c=(x,z,n=1,t='crate')=>{const q=t==='crate'?.6:.36;for(let i=0;i<n;i++)w.prop(t,x,q+i*q*2,z,{jy:rnd(-.08,.08),tint:pick(TINT)});},b=(x,z)=>w.prop('barrel',x,.55,z),K=(x,z,y=1.1,ry=0,o={})=>w.prop('container',x,y,z,{ry,tint:pick(TINT),...o});
  c(13,-3,2);c(14.3,-3);c(14,1.4);c(18.5,-7,2);c(19.8,-6.4,1);c(20.5,4,2);c(21.8,4.4);c(22,-2.4,1);c(13,1,2,'small');c(19,0,1,'small');c(23.5,7.8,2,'small');b(15.5,-3.2);b(20.3,-7.8);b(21.9,5.7);b(17,7.5);b(17.8,8);K(23,-7.6,1.1,Math.PI/2);w.blocks(17,2.6,3,4,0);
  c(38.5,-1.3,1,'small');b(31,1.3);
  K(45,-4);K(45,-4,3.3);K(44.5,7.5);K(51,9.5);K(51,9.5,3.3);K(55,-8.5,1.1,Math.PI/2);K(49.5,-9.5);K(63,3.5,1.1,Math.PI/2);K(54,3.5,5.1,0,{hang:true});K(48,1.5,5.3,0,{hang:true});
  w.cables=[[54,3.5],[48,1.5]];w.blocks(50,-4.5,4,5,1);w.blocks(57,2,5,5,1);
  for(const[x,z,n]of[[47.6,-3.6,2],[52,5.6,2],[53.3,5.4,1],[59,-4.6,1],[62.5,-7.4,1],[58,9,3],[59.3,9.6,1],[43,3.6,2],[54.6,-3,1]])c(x,z,n);for(const[x,z]of[[46.8,-6],[53.2,6.9],[60.4,8.8],[56.6,-6.2],[48.4,8.6],[61.5,-1.5],[55.6,7.5]])b(x,z);for(const[x,z,n]of[[50,-7,2],[61.3,5,2],[44,-8,3]])c(x,z,n,'small');
  w.prop('cell',64.6,.75,-10.8);c(69,-.9);c(70.3,5,2);c(74,5,1);c(75.2,5.1,2,'small');
  w.regs=[[83,-7.5],[99,-7.5],[99,7.5]].map(([x,z])=>w.prop('regulator',x,1.25,z,{armor:true,tag:'reg',fixed:true}));
  w.blocks(84,-3.5,5,5,0);w.blocks(95,3.6,5,5,0);w.blocks(95.5,-8.5,4,5,1);w.blocks(86.5,5,4,5,1);
  for(const[x,z]of[[86,-10.6],[96,10.6],[102,-2.8],[80,-1.4]])w.prop('cell',x,.75,z);for(const[x,z,n]of[[81,-4.2,1],[88,9,2],[93,-7,1],[101.5,4.6,2],[85,10,1]])c(x,z,n);for(const[x,z]of[[92,8],[82.5,1],[97.6,-3]])b(x,z);
  for(const[x,z,r]of[[90,-11.2,0],[92,-11.2,0],[90,11.2,Math.PI],[103.2,8,-Math.PI/2],[103.2,-9,-Math.PI/2]])w.prop('console',x,.58,z,{ry:r});
  w.blocks(109,-3.2,2,3,1);w.blocks(113,1,2,3,1);c(107.5,2.9,1,'small');c(115.5,-2.8,2,'small');
  for(const x of[126,129])for(const z of[-7.8,-5.6,5.6,7.8])w.prop('console',x,.58,z,{ry:-Math.PI/2});for(const z of[-3.2,3.2])w.prop('console',138,1.18,z,{ry:-Math.PI/2,fixed:true});for(const x of[133,136,139])for(const s of[-1,1])w.prop('console',x,.58,s*11.2,{ry:s>0?Math.PI:0});
  w.blocks(122.5,-5,3,3,1);w.blocks(122.5,2,3,3,1);for(const z of[-3.9,3.9])w.prop('glass',128.6,1.2,z,{ry:Math.PI/2,fixed:true});w.prop('cell',141.6,.75,-9.8);w.prop('cell',141.6,.75,9.8);c(141,7.5,1);c(140.5,-7.4,1);b(132,9.4);b(132,-9.4);
  w.start={x:5,z:-1,yaw:Math.PI/2};
}

export function arena(w){
  w.size(-24,-24,48,48);
  const A=w.room('Arena',-16,-16,32,32,7.4,'cargo'),N=[['N',-2,-22,4,6],['S',-2,16,4,6],['E',16,-2,6,4],['W',-22,-2,6,4]].map(([n,x,z,a,b])=>w.room(n,x,z,a,b,3.3,'hall'));
  for(const s of[-1,1])for(const k of[-1,1]){w.edge(k,s*16,'open');w.edge(s*16,k,'open');}
  row(w,x=>w.edge(x,-16,'window'),6,12);row(w,x=>w.edge(x,16,'window'),-12,-6);row(w,z=>w.edge(16,z,'big'),4,14);row(w,z=>w.edge(-16,z,'window'),-12,-6);
  w.begin();
  const S=w.static.bind(w);for(const x of[-8,8])for(const z of[-8,8])if(x*z>0)S(A,x,0,z,1.4,7.4,1.4,0x45413a,undefined,{b:.25});
  S(A,0,0,0,7,.5,7,0x5b564b,undefined,{b:.1});A.g.box(0,.52,0,5,.03,5,0xffb347,[0,.5,.25],{b:.005});
  for(const x of[-10,0,10])for(const z of[-10,0,10])w.lampAt(x,z,5.3,(x+z)%20?0xffe9d0:0xff9a4a,x||z?2.1:2.8,10.5);w.light(15.5,9,13,0x7fa8ff,2.4);w.light(-15,13,8,0xff5a20,1.6);w.light(15,-14,8,0x30d8ff,1.6);
  for(const[x,z]of[[0,-19],[0,19],[19,0],[-19,0]])w.light(x,z,8,0xff3a20,1.6);
  w.gates=[w.door(0,-16,0,4,false,'hall'),w.door(0,16,0,4,false,'hall'),w.door(16,0,1,4,false,'hall'),w.door(-16,0,1,4,false,'hall')];
  w.start={x:0,z:3,yaw:Math.PI};
  w.stock=()=>{ // refill the arena between waves
    const ok=(x,z,r)=>{let f=true;w.near(x,z,r,c=>{if(c.y1>.6&&c.x0<x+r&&c.x1>x-r&&c.z0<z+r&&c.z1>z-r)f=false;});const p=w.game.player;return f&&(!p||Math.hypot(p.x-x,p.z-z)>2.5);};
    if(!w.first){w.first=true;w.blocks(-6.5,-10.5,5,5,0);w.blocks(2,10.5,5,5,0);w.blocks(-11,2,5,5,1);w.blocks(11,-7,5,5,1);
      for(const[x,z]of[[5.5,0],[-5.5,0]])w.prop('container',x,5.2,z,{tint:pick(TINT),hang:true,ry:Math.PI/2});}
    const n=t=>w.props.filter(p=>p.t===t).length;let k=0;
    const put=(t,max,h,r)=>{for(let i=0;n(t)<max&&i<60;i++){const x=rnd(-14,14),z=rnd(-14,14);if(Math.abs(x)<4.4&&Math.abs(z)<4.4||Math.abs(x)<3&&Math.abs(z)>11||Math.abs(z)<3&&Math.abs(x)>11||!ok(x,z,r))continue;const p=w.prop(t,x,h+5+rnd(2),z,{jy:rnd(-.08,.08),tint:t==='barrel'||t==='cell'?0xffffff:pick(TINT)});if(p){p.vy=-1;p.drop=true;w.falling.add(p);if(t==='crate'&&Math.random()<.5){const q=w.prop('small',x,h+7.2,z,{tint:pick(TINT)});if(q){q.drop=true;w.falling.add(q);}}}}};
    put('container',5,1.1,1.5);put('crate',12,.6,1);put('barrel',11,.55,.6);put('cell',3,.75,.7);};
}
