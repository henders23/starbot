// The labyrinth: one big dark hall full of walls that can be shot down, run through, or picked up and thrown.
//
//   map(w,op)      builds it, laid out from op.seed. Works for any mission that wants a maze with these three clearings:
//                  w.maze = {lamp, freight, bay, entry, sw, nooks, cells, lights(on), load, tower, doors, ...}
//   w.take(panel)  removes a wall panel without breaking it;  w.panels.add({x,y,z,ry,rx,tint}) is a loose panel somebody is holding.
//                  Set .vx .vy .vz and .fly (seconds in the air) to throw it
import * as THREE from '../../vendor/three.module.min.js';
import {Geo} from '../geo.js';
import {World,THEME} from '../world.js';
import {DEF} from '../kit.js';
import {kit} from '../levels.js';
import {clamp,rnd,seeded} from '../util.js';
import {P} from '../fx.js';
const HP=Math.PI/2,MT=[.4,.5,0],DK=[.7,.5,0],CH=[.95,.25,0],GL=g=>[0,.5,g];
export const X0=-33,Z0=-27,CW=11,CD=9,C=6,H=15,TALL=4.5;
export const cx=i=>X0+C*i+C/2,cz=j=>Z0+C*j+C/2;

// ---------- walls ----------
DEF.mwall={h:[1.3,TALL/2,.24],hp:230,deb:14,cap:200,sh:1,pts:5200,big:1,col:[0x5a5c58,0x3a3d3e,0x6e5a3a],onKill(w,p){w.unlit(p);return false;}};
DEF.mpost={h:[.38,2.4,.38],hp:420,deb:9,cap:110,sh:1,pts:7400,big:1,col:[0x3a3d3e,0x55585a],onKill(w,p){p.lamp&&w.lampOff(p);return false;}};
DEF.mlamp={h:[.42,.12,.42],hp:6,deb:4,cap:60,pts:900,spark:1,onKill(w,p){p.post&&w.lampOff(p.post);return false;}};
DEF.clamp={h:[.55,.5,.55],hp:26,deb:0,cap:4,pts:0,onKill(w,p){w.maze.onClamp?.(p);p.hp=p.def.hp;return true;}};
DEF.fuse={h:[.5,.62,.5],hp:26,deb:0,cap:4,pts:0,onKill(w,p){w.maze.onFuse?.(p);p.hp=p.def.hp;return true;}};
export function shapes(){const G=World.G??={};if(G.mwall)return;let g=new Geo(.6);const T=TALL/2;
  g.box(0,0,0,2.6,TALL,.3,0x3b3f41,DK,{b:.04}).box(0,-T+.3,0,2.62,.6,.48,0x2a2d2f,DK,{b:.06}).box(0,T-.16,0,2.62,.32,.48,0x2a2d2f,DK,{b:.06});
  for(const s of[-1,1]){g.box(-.64,.12,s*.18,1.16,2.7,.1,0x7c807c,MT,{b:.05}).box(.64,.75,s*.18,1.16,1.44,.1,0x7c807c,MT,{b:.05}).box(.64,-.62,s*.17,1.16,1.1,.08,0x4a4e50,DK,{b:.03}).box(0,1.68,s*.2,2.5,.14,.08,0x8a6a24,MT,{b:.02});for(let i=0;i<4;i++)g.box(.64,-1+i*.26,s*.22,.96,.07,.07,0x232628,DK,{rx:.5*s,b:.01});g.cyl(0,-1.42,s*.24,.07,.07,2.6,0x8d908c,CH,{rz:HP,s:8}).cyl(0,-1.24,s*.23,.045,.045,2.6,0x6e3024,MT,{rz:HP,s:6}).box(-1.05,1.1,s*.235,.1,.36,.03,0xffa860,GL(.5),{b:.005});}
  G.mwall=g.build();g=new Geo(.6);g.box(0,0,0,.66,4.8,.66,0x53585a,MT,{b:.1}).box(0,-2.1,0,.76,.6,.76,0x26292b,DK,{b:.08}).box(0,2.2,0,.76,.4,.76,0x26292b,DK,{b:.06});for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])g.box(a*.34,.2,b*.34,a?.05:.2,2.6,b?.05:.2,0x8a6a24,MT,{b:.015});G.mpost=g.build();
  g=new Geo(1);g.cyl(0,-.06,0,.3,.4,.12,0x2a2d30,DK,{s:14}).cyl(0,.05,0,.34,.3,.14,0xffffff,GL(5),{s:14}).cyl(0,.14,0,.36,.36,.04,0x2a2d30,DK,{s:14});G.mlamp=g.build();
  g=new Geo(1);g.box(0,0,0,1,.8,1,0xff3a18,GL(2.6),{b:.1}).box(0,.45,0,1.1,.16,1.1,0x2a2d30,DK,{b:.04}).box(0,-.45,0,1.1,.16,1.1,0x2a2d30,DK,{b:.04});for(const a of[-1,1])g.box(a*.5,0,0,.12,1,.5,0x8d908c,CH,{b:.03});G.clamp=g.build();
  g=new Geo(1);g.cyl(0,0,0,.36,.36,.95,0xffffff,GL(2.4),{s:14});for(const y of[-.55,0,.55])g.cyl(0,y,0,.46,.46,.14,0x2a2d30,DK,{s:14});G.fuse=g.build();}

// ---------- the hull around it: lighter than the usual tall rooms, because this one is 66 m long ----------
THEME.maze={wall:0x5c6264,dark:0x24282a,acc:0xffb478,trim:0x7a5a24,floor:0x565a5c,
  tall(g,r,t,i){const k=((i%4)+4)%4;g.box(0,(3+r.h)/2,-.06,2,r.h-3,.12,t.dark,DK,{b:.01});if(k===0)g.box(-1,r.h*.5,.4,1,r.h,.9,t.wall,MT,{b:.06,t:[.8,1.5,0,.2]}).box(-1,6.4,.96,.12,2.2,.06,t.acc,GL(.35),{b:.01});else if(k===2)g.cyl(0,(3.2+r.h)/2,.34,.3,.3,r.h-3.2,t.trim,MT,{s:10}).box(0,9,.3,2,.3,.5,t.dark,DK,{b:.04});else for(let y=4;y<r.h-2;y+=2.7)g.box(0,y+1.2,.1,1.8,2.3,.2,(i+y|0)%2?t.wall:0x484d50,MT,{b:.06});g.box(0,r.h-.6,.3,2,.5,.7,t.wall,MT,{b:.06});},
  ceil(r){const g=r.g,t=r.th,y=r.h;for(let x=r.x+5;x<r.x+r.w;x+=8)g.box(x,y-.4,r.z+r.d/2,.6,.8,r.d,t.dark,DK,{b:.08}).box(x,y-1.9,r.z+r.d/2,.36,.3,r.d,t.wall,MT,{b:.05});for(let z=r.z+5;z<r.z+r.d;z+=11)g.box(r.x+r.w/2,y-1.1,z,r.w,.4,.5,t.wall,MT,{b:.05}).cyl(r.x+r.w/2,y-.9,z+1.1,.28,.28,r.w,0x7c807c,MT,{rz:HP,s:10});const R=seeded(5);for(let i=0;i<16;i++){const x=r.x+4+R()*(r.w-8),z=r.z+4+R()*(r.d-8),L=1.4+R()*3;g.cyl(x,y-.6-L/2,z,.035,.035,L,0x101214,[.1,.7,0],{s:5,rz:(R()-.5)*.3});}}};

// ---------- layout ----------
// which cells belong to a clearing: [i0,j0,i1,j1]
export const ROOMS={entry:[0,4,1,4],sw:[1,0,2,1],lamp:[4,3,6,5],freight:[8,0,10,1],bay:[8,7,10,8],nook:[1,7,2,8]};
export const centre=([a,b,c,d])=>({x:(cx(a)+cx(c))/2,z:(cz(b)+cz(d))/2});
// opt: rooms {name:[cells]}, keep(e) a wall that must be there, door(e) an opening the maze must not depend on, shut(e) neither wall nor way through
// (the mission builds something of its own there), from and to: cells whose distance should be about opt.steps, extra: how many walls to leave out
const SPIDER={rooms:ROOMS,keep:e=>!e.v&&e.j===1&&(e.i===1||e.i===2),from:[0,4],to:[2,1],steps:7,extra:17};
function carve(seed,opt){const ROOMS=opt.rooms,R=seeded(seed),id=(i,j)=>j*CW+i,up=Array.from({length:CW*CD},(_,i)=>i),find=a=>{while(up[a]!==a)a=up[a]=up[up[a]];return a;},E=[],room=(i,j)=>Object.values(ROOMS).findIndex(([a,b,c,d])=>i>=a&&i<=c&&j>=b&&j<=d);
  for(let j=0;j<CD;j++)for(let i=0;i<CW;i++){if(i<CW-1)E.push({i,j,v:1});if(j<CD-1)E.push({i,j,v:0});}
  const other=e=>e.v?[e.i+1,e.j]:[e.i,e.j+1],join=e=>{const a=find(id(e.i,e.j)),b=find(id(...other(e)));if(a===b)return false;up[a]=b;return true;};
  // the wall the spider lifts away has to be there, whatever the seed says
  for(const e of E){const r=room(e.i,e.j);if(r>=0&&r===room(...other(e))){e.open=true;join(e);}e.keep=!!opt.keep?.(e);e.own=!!(opt.door?.(e)||opt.shut?.(e));}
  for(let i=E.length-1;i>0;i--){const k=R()*(i+1)|0;[E[i],E[k]]=[E[k],E[i]];}for(const e of E)if(!e.open&&!e.keep&&!e.own&&join(e))e.open=true;
  // a maze with only one way round is no fun to be chased through
  let n=opt.extra;for(const e of E)if(n&&!e.open&&!e.keep&&!e.own){e.open=true;n--;}
  // how many cells there are between the door and the breaker: long enough to be lost in, short enough to walk in the dark
  const dist=Array(CW*CD).fill(-1),q=[id(...opt.from)];dist[q[0]]=0;for(const a of q)for(const e of E)if(e.open){const k=id(e.i,e.j),m=id(...other(e)),o=a===k?m:a===m?k:-1;if(o>=0&&dist[o]<0){dist[o]=dist[a]+1;q.push(o);}}
  return{walls:E.filter(e=>!e.open&&!e.own),steps:dist[id(...opt.to)],far:Math.max(...dist)};}
export const layout=(seed,opt=SPIDER)=>{let best;for(let i=0;i<40;i++){const L=carve(seed+i*977,opt),s=Math.abs(L.steps-opt.steps)+Math.max(0,L.far-15);if(!best||s<best.s)best={...L,s};if(!s)break;}return best.walls;};

// wall panels, the posts between them, and lamps on some of the posts
export function raise(w,M,walls,R,on=false){const V=new Map(),tint=()=>[0xffffff,0xe8e0d2,0xd4dadc,0xf0d8b8][R()*4|0],post=(x,z)=>V.set(x+','+z,[x,z]);
  for(const e of walls){const x=e.v?X0+C*(e.i+1):cx(e.i),z=e.v?cz(e.j):Z0+C*(e.j+1);for(const s of[-1,1]){const px=e.v?x:x+s*1.35,pz=e.v?z+s*1.35:z;const q=w.prop('mwall',px,TALL/2,pz,{ry:(e.v?HP:0),tint:tint(),fixed:true});q.ax=e.v?0:1;w.grid.fill(px-q.h[0],pz-q.h[2]-.05,px+q.h[0],pz+q.h[2]+.05,1);if(e.v)post(x,z+s*3);else post(x+s*3,z);}}
  // ---- lamps on the posts, dark until somebody finds the switch ----
  const L=[];for(const[x,z]of V.values()){const q=w.prop('mpost',clamp(x,X0+.45,-X0-.45),2.4,clamp(z,Z0+.45,-Z0-.45),{fixed:true,tint:tint()});M.posts.push(q);w.grid.fill(q.x-.4,q.z-.4,q.x+.4,q.z+.4,1);}
  for(const q of M.posts){if(Math.abs(q.x)>31||Math.abs(q.z)>25||L.some(o=>Math.hypot(o.x-q.x,o.z-q.z)<8.3))continue;const l=w.light(q.x,q.z,12,R()<.3?0xffb878:0xdfe8ff,4.4),p=w.prop('mlamp',q.x,4.98,q.z,{fixed:true,tint:on?l.c:0x0a0a0a});if(!on)l.on=0;q.lamp=p;p.post=q;q.light=null;L.push({x:q.x,z:q.z,l,p,q});q.L=L[L.length-1];}
  M.lamps=L;}

export function map(w,op={}){shapes();const R=seeded((op.seed||7)*31+5);
  w.size(X0-4,Z0-4,CW*C+8,CD*C+8);w.cables=[];const A=w.room(op.hall||'The Lamplighter',X0,Z0,CW*C,CD*C,H,'maze');w.areas=[A];for(let z=16;z<=26;z+=2)w.edge(-X0,z,'big');
  w.begin();const M=w.maze={room:A,posts:[]},{c,b,one,hang}=kit(w),walls=layout(op.seed||7),at=k=>centre(ROOMS[k]);
  Object.assign(M,{lamp:at('lamp'),freight:at('freight'),bay:at('bay'),entry:at('entry'),sw:at('sw'),nook:at('nook')});
  raise(w,M,walls,R);
  // emergency lighting: just enough to lose your way by
  for(const[k,c2,I]of[['entry',0xffb070,1.5],['sw',0xff5a30,1.5],['freight',0xff6a38,1.1],['bay',0x70b0ff,1.3],['nook',0xff6a38,1]])w.light(at(k).x,at(k).z,11,c2,I);
  M.lampLight=w.light(M.lamp.x+3.4,M.lamp.z,15,0xff7a3a,1.3);for(const[x,z]of[[-9,-21],[9,21],[-9,9],[15,-3]])w.light(x,z,8,0xff4a28,.8);
  // ---- the Lamp: a shield relay as tall as the hall ----
  {const{x,z}=M.lamp,g=A.g;w.solid(x-2.2,0,z-2.2,x+2.2,H,z+2.2,{});w.grid.fill(x-2,z-2,x+2,z+2,1);g.cyl(x,.35,z,3.2,3.5,.7,0x2c3032,DK,{s:8}).cyl(x,1.1,z,2.5,2.9,.9,0x565c5e,MT,{s:8}).cyl(x,4.8,z,1.5,2.1,6.6,0x363b3e,MT,{s:16});for(let i=0;i<8;i++){const a=i*.785+.39;g.box(x+Math.cos(a)*1.95,4.6,z+Math.sin(a)*1.95,.34,6.8,.3,0x6a4c20,MT,{ry:-a,b:.06}).cyl(x+Math.cos(a+.39)*1.9,4.6,z+Math.sin(a+.39)*1.9,.13,.13,6.4,i%2?0x8d908c:0x6e3024,CH,{s:8});}
    for(let i=0;i<5;i++)g.ring(x,2.4+i*1.3,z,2.05-i*.1,.11,i%2?0xffb060:0x8d908c,i%2?GL(.9):CH,{rx:HP,s:28});g.cyl(x,8.3,z,2.5,1.7,.5,0x2c3032,DK,{s:16}).cyl(x,H-1.2,z,2.4,2.9,2.4,0x2c3032,DK,{s:16});for(let i=0;i<6;i++){const a=i*1.047;g.cyl(x+Math.cos(a)*2.1,10.6,z+Math.sin(a)*2.1,.1,.1,4.4,0x8d908c,CH,{s:8});}
    g.ring(x,.03,z,8.6,.07,0xffa040,GL(.9),{rx:HP,s:64}).ring(x,.03,z,8.9,.04,0xffa040,GL(.5),{rx:HP,s:64});
    M.fuses=[];for(let i=0;i<4;i++){const a=i*HP;M.fuses.push(w.prop('fuse',x+Math.cos(a)*2.75,7.6,z+Math.sin(a)*2.75,{fixed:true,tint:0x181818}));}
    w.signs.push(['DNG',x,.02,z+7.3,6,1,'floor'],['DNG',x,.02,z-7.3,6,1,'floor']);}
  // ---- freight bay: an engine block on a hoist ----
  {const{x,z}=M.freight,g=A.g;for(const s of[-1,1])g.box(x,H-2.5,z+s*2.4,17.6,.7,.6,0x8a6a24,MT,{b:.06});g.box(x,H-2,z,3.4,1,6,0x3b3f41,DK,{b:.1});for(let i=0;i<4;i++){const a=i*HP+.785;g.box(x+Math.cos(a)*4.1,.03,z+Math.sin(a)*4.1,1.9,.04,.3,0xffa040,GL(1),{ry:-a+HP,b:.005});}
    g.ring(x,.03,z,4,.07,0xffa040,GL(.9),{rx:HP,s:48});w.signs.push(['DNG',x,.02,z,5,.9,'floor']);M.clamps=[];for(let i=0;i<4;i++){const a=i*HP;M.clamps.push(w.prop('clamp',x+Math.cos(a)*2.9,11,z+Math.sin(a)*2.9,{fixed:true}));}}
  // ---- airlock bay ----
  {const{x,z}=M.bay;M.door={x:-X0,z:21};for(let i=0;i<3;i++)w.signs.push(['CHEV',x+1+i*4,.02,z,3.4,1.1,'floor']);w.signs.push(['HAZ',-X0-1.4,.02,21,11,.9,'floor',HP]);}
  // ---- consoles ----
  const con=(x,z,ry,col)=>{const g=A.g;g.base=new THREE.Matrix4().makeRotationY(ry).setPosition(x,0,z);g.box(0,.5,0,1.5,1,.6,0x2c3032,DK,{b:.08}).box(0,1.16,.06,1.6,.14,.8,0x565c5e,MT,{b:.04,rx:.5}).box(0,1.25,.08,1.3,.03,.5,col,GL(1.6),{rx:.5,b:.005}).box(0,2,-.25,1.3,.8,.08,0x101418,DK,{b:.03}).box(0,2,-.2,1.16,.66,.02,col,GL(1),{b:.005}).cyl(-.6,1.5,-.25,.04,.04,1,0x8d908c,CH,{s:6}).cyl(.6,1.5,-.25,.04,.04,1,0x8d908c,CH,{s:6});g.base=null;w.solid(x-.7,0,z-.5,x+.7,1.2,z+.5,{});};
  M.cSwitch={x:cx(2),z:-16};con(cx(2),-15.9,Math.PI,0x40ff90);M.cLamp={x:M.lamp.x-4.6,z:M.lamp.z};con(M.lamp.x-3.9,M.lamp.z,-HP,0xffa040);M.cBay={x:16.4,z:21};con(15.7,21,HP,0x60b8ff);
  // ---- things to hide behind, blow up and pick up ----
  for(const[x,z]of[[-31.5,-1.6],[-16,-25.5],[-25.6,-25.4],[16.5,-25.5],[31,-16.5],[-25.5,25],[-16.5,16.6],[31.4,16.2]])c(x,z,1+(R()*2|0));for(const[x,z]of[[-26,-16.6],[17,-16.4],[30.6,-25.6],[-25,16.8],[-8.4,-8.2],[8.4,8.2]])b(x,z);
  one('ammobox',-31,1.4);one('ammobox',-20,25.4);one('ammobox',24,-25.7);one('ammobox',18,25.8);one('tank',-23.6,24.9);one('rack',28,-25.8);one('cell',8.1,-8.1);one('cell',-8.1,8.1);
  // odds and ends in the passages, off to one side so nobody gets stuck
  for(let n=0,t=0;n<16&&t<80;t++){const i=R()*CW|0,j=R()*CD|0,x=cx(i)+(R()<.5?-1:1)*2,z=cz(j)+(R()<.5?-1:1)*2;if(Object.values(ROOMS).some(([a,d,e,f])=>i>=a&&i<=e&&j>=d&&j<=f)||!w.free(x,z))continue;n++;if(R()<.3)b(x,z);else c(x,z,1+(R()*2|0),R()<.5?'small':'crate');}
  w.start={x:-29.5,z:0,yaw:HP};w.drops=[[]];M.cells=[];for(let j=0;j<CD;j++)for(let i=0;i<CW;i++)M.cells.push([cx(i),cz(j)]);
  w.ready=G=>dress(w,M,G);}

// ---------- moving parts, added once the level is built ----------
export const mesher=w=>(g,m=w.mProp)=>{const q=new THREE.Mesh(g,m);q.castShadow=q.receiveShadow=true;w.scene.add(q);return q;};
// what every maze needs: lamps that go out, and walls that can be taken, carried and thrown
export function moving(w,M,G){const mat=w.mProp,fx=w.fx;
  w.unlit=p=>{const x=p.x,z=p.z;w.grid.fill(x-p.h[0],z-p.h[2]-.05,x+p.h[0],z+p.h[2]+.05,0);w.grid.touch(x,z);};
  w.lampOff=q=>{const o=q.L;if(!o||o.dead)return;o.dead=true;w.grid.set(o.l,0);if(o.p.alive){o.p.tint.set(0x0a0a0a);w.place(o.p);o.p.post=null;w.falling.add(o.p);}};
  M.light=(o,on)=>{if(o.dead)return;w.grid.set(o.l,on);o.p.tint.set(on?o.l.c:0x0a0a0a);w.place(o.p);};
  w.take=p=>{p.alive=false;w.unlit(p);w.remove(p.c);w.place(p);p.set.free.push(p.i);w.smokers.delete(p);w.props.splice(w.props.indexOf(p),1);};
  // ---- wall panels in flight ----
  const fl=[];w.panels={list:fl,add(o){const m=new THREE.Mesh(World.G.mwall,mat);m.userData.keep=true;m.castShadow=true;m.rotation.order='YXZ';w.scene.add(m);const L={vx:0,vy:0,vz:0,...o,m};fl.push(L);return L;}};
  w.anim.push(dt=>{for(let i=fl.length-1;i>=0;i--){const L=fl[i];if(L.fly!==undefined){L.fly-=dt;L.vy-=14*dt;L.x+=L.vx*dt;L.y+=L.vy*dt;L.z+=L.vz*dt;L.rx+=dt*5;L.ry+=dt*2;if(Math.random()<dt*50)fx.smoke(L.x,L.y,L.z,1,.8,.3);if(L.fly<=0&&L.y<1.8||L.y<.6){crash(L);fl.splice(i,1);w.scene.remove(L.m);continue;}}L.m.position.set(L.x,L.y,L.z);L.m.rotation.set(L.rx,L.ry,0);}});
  const crash=L=>{const p=G.player,d=Math.hypot(p.x-L.x,p.z-L.z);G.sound('slam',L,1.4);G.sound('break',L,1);G.shake(.7,L);fx.smoke(L.x,.8,L.z,12,1.8,.45);fx.sparks(L.x,.8,L.z,0,1,0,30,[1,.7,.4],9);for(let i=0;i<18;i++)w.chunk(L.x+rnd(-1,1),rnd(.3,2),L.z+rnd(-1,1),L.vx*.3+rnd(-5,5),rnd(2,7),L.vz*.3+rnd(-5,5),rnd(.15,.6),[0x5a5c58,0x3a3d3e,0x6e5a3a][i%3],i%2);if(d<2.7&&p.alive&&p.y<3){p.hurt(26*(1-d/5),L.x,L.z);p.vx+=(p.x-L.x)/(d||1)*9;p.vz+=(p.z-L.z)/(d||1)*9;}for(const q of[...w.props])if(q.alive&&!q.armor&&q.y<4&&Math.hypot(q.x-L.x,q.z-L.z)<2.5)w.hurt(q,260,L.vx*.5,4,L.vz*.5);for(const e of G.enemies)if(e.alive&&!e.boss&&Math.hypot(e.x-L.x,e.z-L.z)<2.6)e.hurt(400,L.vx*4,12,L.vz*4);};}
function dress(w,M,G){moving(w,M,G);const mesh=mesher(w),add=c=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{k:{value:1},c:{value:new THREE.Color(c)}},vertexShader:'varying vec2 q;varying vec3 n,e;void main(){q=uv;vec4 m=modelViewMatrix*vec4(position,1.);e=-m.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*m;}',fragmentShader:'varying vec2 q;varying vec3 n,e;uniform float k;uniform vec3 c;void main(){float f=abs(dot(normalize(n),normalize(e)));gl_FragColor=vec4(c*k*pow(f,2.)*q.y*q.y*smoothstep(1.,5.,length(e)),1.);}'});
  // ---- the lamp head turns, two beams sweeping the haze above the walls ----
  {let g=new Geo(.6);g.cyl(0,0,0,1.5,1.5,.5,0x2c3032,DK,{s:20}).cyl(0,1.1,0,1,1,1.7,0xffb060,GL(3),{s:20}).cyl(0,2.1,0,1.6,1.4,.4,0x2c3032,DK,{s:20});for(let i=0;i<4;i++){const a=i*HP+.785;g.box(Math.cos(a)*1.25,1.1,Math.sin(a)*1.25,.5,1.8,.9,0x565c5e,MT,{ry:-a,b:.06});}const h=M.head=mesh(g.build());h.position.set(M.lamp.x,9.1,M.lamp.z);
    const cg=new THREE.CylinderGeometry(.9,4.2,34,18,1,true).translate(0,-17,0).rotateX(-HP);M.beams=[0,Math.PI].map(a=>{const q=new THREE.Mesh(cg,add(0xffa858));q.position.y=1.1;q.rotation.set(0,a,0);q.rotation.order='YXZ';q.rotation.x=.05;q.renderOrder=6;h.add(q);q.material.uniforms.k.value=0;return q;});M.beamK=0;M.turnK=.35;w.anim.push(dt=>{h.rotation.y+=dt*M.turnK;for(const q of M.beams)q.material.uniforms.k.value+=(M.beamK-q.material.uniforms.k.value)*Math.min(1,dt*2);});}
  // ---- engine block on the hoist ----
  {const g=new Geo(.5);g.box(0,0,0,4.6,2.6,4.6,0x4a4f52,MT,{b:.25}).box(0,-1.5,0,3.8,.6,3.8,0x2a2d2f,DK,{b:.15}).box(0,1.5,0,3.4,.5,3.4,0x2a2d2f,DK,{b:.1});for(const s of[-1,1])for(let i=0;i<4;i++)g.cyl(-1.65+i*1.1,.2,s*2.35,.34,.34,.5,0x8d908c,CH,{rx:HP,s:12}).cyl(s*2.35,.2,-1.65+i*1.1,.34,.34,.5,0x6e3024,MT,{rz:HP,s:12});g.box(0,-.95,0,4.75,.3,4.75,0x8a6a24,MT,{b:.05});
    const m=M.load=mesh(g.build());m.position.set(M.freight.x,11,M.freight.z);const ch=mesh(new Geo(.5).cyl(.9,0,.9,.09,.09,1,0x8d908c,CH,{s:6}).cyl(-.9,0,.9,.09,.09,1,0x8d908c,CH,{s:6}).cyl(.9,0,-.9,.09,.09,1,0x8d908c,CH,{s:6}).cyl(-.9,0,-.9,.09,.09,1,0x8d908c,CH,{s:6}).build());
    M.chain=()=>{const y=m.position.y+1.7,t=H-2.5;ch.position.set(m.position.x,(y+t)/2,m.position.z);ch.scale.y=Math.max(.1,t-y);};M.chains=ch;M.chain();M.loadBox=w.solid(M.freight.x-2.3,9.3,M.freight.z-2.3,M.freight.x+2.3,12.7,M.freight.z+2.3,{nonav:true});}
  // ---- outer doors: two leaves that the charges blow into space ----
  {const g=new Geo(.5);g.box(0,4.6,0,.5,9.2,5.96,0x5c6264,MT,{b:.1});for(let i=0;i<4;i++)g.box(-.3,1.3+i*2.2,0,.24,1.5,5.3,0x3b3f41,DK,{b:.08}).box(-.44,1.3+i*2.2,0,.05,.16,4.6,0xffa040,GL(.5),{b:.01});g.box(-.35,4.6,-2.7,.3,9,.3,0x8a6a24,MT,{b:.04}).box(-.35,4.6,2.7,.3,9,.3,0x8a6a24,MT,{b:.04});const G2=g.build();M.leaves=[18,24].map(z=>{const m=mesh(G2);m.position.set(32.1,0,z);m.userData.z=z;return m;});
    const s=new Geo(.5);s.box(0,5.6,0,.3,11.2,12.2,0x3b3f41,DK,{b:.05});for(let i=0;i<9;i++)s.box(-.2,.8+i*1.2,0,.14,.9,12,0x6a5a38,MT,{b:.04});M.shutter=mesh(s.build());M.shutter.position.set(32.3,12,21);M.shutter.visible=false;}
}
