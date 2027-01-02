// The raptor kennels under the carrier Wide Awake: the same kind of maze as the Lamplighter, round three pens with a gate each, a bell inside and
// a way out at the back. The walls, posts and lamps come from map.js; the pens, their doors and what happens inside them are here.
//   w.maze = {pens:{cold,press,lock}, office, desk, lamps, cells, ...};  pen = {x0,z0,x1,z1,x,z, bell, lever, hatch, out(p), has(p), doors(shut)}
import * as THREE from '../../vendor/three.module.min.js';
import {Geo} from '../geo.js';
import {THEME} from '../world.js';
import {kit} from '../levels.js';
import {clamp,seeded} from '../util.js';
import {X0,Z0,CW,CD,C,TALL,cx,cz,centre,shapes,layout,raise,moving,mesher} from './map.js';
const HP=Math.PI/2,MT=[.4,.5,0],DK=[.7,.5,0],CH=[.95,.25,0],GL=g=>[0,.5,g],H=9.5;
THEME.kennel={...THEME.maze,wall:0x6a7274,dark:0x262b2d,acc:0xbfe4ff,trim:0x8a5a1c,floor:0x60666a};

// gate, hatch: the edge of the maze they stand on. v: the wall runs north to south, on the east side of cell i,j
const PENS={
  cold:{cells:[2,0,3,1],gate:{v:0,i:2,j:1},hatch:{v:1,i:3,j:0},bell:[-19.6,-25.2],lever:[-6.2,-26],col:0x70d8ff},
  press:{cells:[5,3,6,4],gate:{v:1,i:4,j:4},hatch:{v:1,i:6,j:3},bell:[-1.5,-7.6],lever:[12,-8.3],col:0xffa040},
  lock:{cells:[9,6,10,7],gate:{v:1,i:8,j:7},hatch:{v:0,i:10,j:5},bell:[30.6,19.6],lever:[30,3.9],col:0xff5038}};
const ROOMS={entry:[0,4,1,4],office:[4,7,5,8],...Object.fromEntries(Object.entries(PENS).map(([k,q])=>[k,q.cells]))};
const same=(e,o)=>e.v===o.v&&e.i===o.i&&e.j===o.j,inn=([a,b,c,d],i,j)=>i>=a&&i<=c&&j>=b&&j<=d,penOf=e=>Object.values(PENS).find(q=>inn(q.cells,e.i,e.j)!==inn(q.cells,e.v?e.i+1:e.i,e.v?e.j:e.j+1));
const LAY={rooms:ROOMS,shut:e=>!!penOf(e),from:[0,4],to:[4,7],steps:8,extra:20};

export function map(w,op={}){shapes();const R=seeded(97);
  w.size(X0-4,Z0-4,CW*C+8,CD*C+8);w.cables=[];const A=w.room('The kennels',X0,Z0,CW*C,CD*C,H,'kennel'),g=A.g;w.areas=[A];for(let z=10;z<=20;z+=2)w.edge(-X0,z,'big');
  w.begin();const M=w.maze={room:A,posts:[],pens:{},H},{c,b,one}=kit(w);M.entry=centre(ROOMS.entry);M.office=centre(ROOMS.office);raise(w,M,layout(op.seed||7,LAY),R,true);
  for(const k in PENS)pen(w,M,k,PENS[k]);
  // the desk with the cameras on it
  {const{x,z}=M.office;M.desk={x:x+1,z:z+3.2};g.box(x+1,.5,z+4.6,4.4,1,.8,0x2c3032,DK,{b:.08}).box(x+1,1.05,z+4.5,4.6,.1,1,0x565c5e,MT,{b:.03});for(let i=0;i<6;i++)g.box(x-.6+(i%3)*1.6,1.75+(i/3|0)*.95,z+4.9,1.5,.85,.08,0x101418,DK,{b:.03}).box(x-.6+(i%3)*1.6,1.75+(i/3|0)*.95,z+4.85,1.34,.7,.02,i===4?0xff5030:0x60b8e0,GL(.9),{b:.004});w.solid(x-1.3,0,z+4.1,x+3.3,2.8,z+5,{});w.light(x+1,z+3,8,0x80c8ff,1.3);}
  // the coolant main for the whole deck, on the wall by the lift where the player came in
  {const x=X0+.9,z=0;M.main={x:x+1,z};g.box(x,.6,z,.8,1.2,1.8,0x2c3032,DK,{b:.08}).box(x+.05,1.3,z,.9,.16,1.9,0x565c5e,MT,{b:.04}).box(x+.2,1.42,z,.4,.06,1.2,0x70d8ff,GL(1.8),{b:.01});for(const s of[-1,1])g.cyl(x-.2,H/2,z+s*1.3,.3,.3,H,0x8d9294,CH,{s:14}).cyl(x-.2,2.4,z+s*1.3,.42,.42,.3,0x3a8ab0,MT,{s:14}).cyl(x-.2,5,z+s*1.3,.42,.42,.3,0x3a8ab0,MT,{s:14});g.ring(x+.25,2.5,z,.62,.09,0xc03020,MT,{ry:HP,s:28}).box(x+.25,2.5,z,.08,1.1,.1,0xc03020,MT,{}).box(x+.25,2.5,z,.08,.1,1.1,0xc03020,MT,{}).cyl(x,2.5,z,.12,.12,.6,0x8d9294,CH,{rz:HP,s:10});w.solid(x-.5,0,z-1,x+.45,2.2,z+1,{});w.light(x+1.4,z,7,0x70d8ff,1);}
  w.light(M.entry.x,M.entry.z,11,0xffb070,1.4);for(const[x,z]of[[-27,-9],[15,-21],[15,9],[-15,9],[-27,21]])w.light(x,z,8,0xff4a28,.8);
  for(const[x,z]of[[-31.5,-1.6],[-25.5,25],[16.5,-25.5],[31,-16.5],[-16.5,16.6],[16,25],[3.4,-25.4]])c(x,z,1+(R()*2|0));for(const[x,z]of[[30.6,-25.6],[-25,16.8],[14.4,8.2],[-14.6,-8.4],[3.4,20]])b(x,z);
  one('ammobox',-31,1.4);one('ammobox',-20,25.4);one('ammobox',24,-25.7);one('ammobox',18,25.8);one('tank',-23.6,24.9);one('rack',28,-25.8);one('cell',14,-14.5);
  const inPen=(i,j)=>Object.values(ROOMS).some(q=>inn(q,i,j));
  for(let n=0,t=0;n<16&&t<80;t++){const i=R()*CW|0,j=R()*CD|0,x=cx(i)+(R()<.5?-1:1)*2,z=cz(j)+(R()<.5?-1:1)*2;if(inPen(i,j)||!w.free(x,z))continue;n++;if(R()<.3)b(x,z);else c(x,z,1+(R()*2|0),R()<.5?'small':'crate');}
  w.start={x:-29.5,z:0,yaw:HP};w.drops=[[]];M.cells=[];for(let j=0;j<CD;j++)for(let i=0;i<CW;i++)if(!Object.values(PENS).some(q=>inn(q.cells,i,j)))M.cells.push([cx(i),cz(j)]);
  w.ready=G=>dress(w,M,G);}

// ---------- one pen: bars all round, a gate to come in by and a hatch to get out by ----------
function pen(w,M,k,P){const g=M.room.g,[a,b,c,d]=P.cells,q=M.pens[k]={k,col:P.col,x0:X0+C*a,z0:Z0+C*b,x1:X0+C*(c+1),z1:Z0+C*(d+1),bell:{},lever:{x:P.lever[0],z:P.lever[1]+(k==='lock'?.9:k==='cold'?1.1:1)}};q.x=(q.x0+q.x1)/2;q.z=(q.z0+q.z1)/2;{const u=q.x-P.bell[0],v=q.z-P.bell[1],l=Math.hypot(u,v);q.bell={x:P.bell[0]+u/l*1.7,z:P.bell[1]+v/l*1.7};}
  q.has=(p,m=.2)=>p.x>q.x0+m&&p.x<q.x1-m&&p.z>q.z0+m&&p.z<q.z1-m;
  const bars=(x,z,ax,L)=>{const n=Math.max(1,Math.round(L/.5));for(let i=0;i<n;i++){const o=-L/2+(i+.5)*L/n;g.cyl(x+(ax?o:0),TALL/2,z+(ax?0:o),.07,.07,TALL,0x8d9294,CH,{s:6});}
      for(const[y,h,t]of[[.25,.5,.42],[2.2,.22,.26],[TALL,.34,.46]])g.box(x,y,z,ax?L:t,h,ax?t:L,0x3a4042,MT,{b:.05});g.box(x,TALL+.2,z,ax?L-.3:.1,.06,ax?.1:L-.3,P.col,GL(1.2),{b:.01});
      w.solid(x-(ax?L/2:.2),0,z-(ax?.2:L/2),x+(ax?L/2:.2),TALL+.3,z+(ax?.2:L/2),{});};
  const post=(x,z)=>{g.box(x,TALL/2+.3,z,.7,TALL+.6,.7,0x4a5052,MT,{b:.08}).box(x,TALL+.75,z,.5,.3,.5,P.col,GL(1.6),{b:.05});w.solid(x-.35,0,z-.35,x+.35,TALL+.6,z+.35,{});};
  const edge=(e,mk)=>{const ax=e.v?0:1,x=e.v?X0+C*(e.i+1):cx(e.i),z=e.v?cz(e.j):Z0+C*(e.j+1);mk(x,z,ax);for(const s of[-1,1])posts.add((x+(ax?s*3:0))+','+(z+(ax?0:s*3)));},posts=new Set();
  for(let j=-1;j<CD;j++)for(let i=-1;i<CW;i++)for(const v of[0,1]){const e={v,i,j},i2=v?i+1:i,j2=v?j:j+1;if(i<0||j<0||i2>=CW||j2>=CD||inn(P.cells,i,j)===inn(P.cells,i2,j2))continue;
    if(same(e,P.gate))edge(e,(x,z,ax)=>q.gate={x,z,ax,w:5.3});
    else if(same(e,P.hatch))edge(e,(x,z,ax)=>{q.hatch={x,z,ax,w:1.9};for(const s of[-1,1])bars(x+(ax?s*1.97:0),z+(ax?0:s*1.97),ax,2.05);g.box(x,2.95,z,ax?2.1:.5,.5,ax?.5:2.1,0x3a4042,MT,{b:.05});w.solid(x-(ax?1:.2),2.8,z-(ax?.2:1),x+(ax?1:.2),TALL,z+(ax?.2:1),{nonav:true});g.box(x,3.05,z,ax?1.4:.56,.14,ax?.56:1.4,0x60ff90,GL(1.5),{b:.02});});
    else edge(e,(x,z,ax)=>bars(x,z,ax,5.4));}
  for(const s of posts){const[x,z]=s.split(',').map(Number);post(clamp(x,X0+.4,-X0-.4),clamp(z,Z0+.4,-Z0-.4));}
  const h=q.hatch,sx=h.ax?0:Math.sign(h.x-q.x),sz=h.ax?Math.sign(h.z-q.z):0;q.side=[sx,sz];q.out=p=>{const u=(p.x-h.x)*sx+(p.z-h.z)*sz,v=h.ax?p.x-h.x:p.z-h.z;return u>.75&&u<6&&Math.abs(v)<4;};
  // floor: a ring of light, an arrow to the hatch and hazard stripes at the gate
  g.ring(q.x,.03,q.z,4.6,.07,P.col,GL(.9),{rx:HP,s:48});for(let i=0;i<3;i++){const t=.35+i*.2,x=q.x+(h.x-q.x)*t,z=q.z+(h.z-q.z)*t,r=Math.atan2(h.x-q.x,h.z-q.z);for(const s of[-1,1])g.box(x+Math.cos(r)*s*.35,.03,z-Math.sin(r)*s*.35,.18,.04,1.1,0x60ff90,GL(1.2),{ry:r-s*.75,b:.005});}
  w.signs.push(['HAZ',q.gate.x,.02,q.gate.z,5.4,1,'floor',q.gate.ax?0:HP]);
  // the bell: a big brass one on a frame, over an empty trough
  {const[X,Z]=P.bell;g.cyl(X-1,2.25,Z,.08,.1,4.5,0x3a4042,MT,{s:8}).cyl(X+1,2.25,Z,.08,.1,4.5,0x3a4042,MT,{s:8}).box(X,4.5,Z,2.4,.18,.2,0x3a4042,MT,{b:.04}).cyl(X,4,Z,.22,.5,.75,0xc89038,[1,.25,0],{s:16}).cyl(X,3.6,Z,.56,.56,.08,0xe0a848,[1,.2,0],{s:16}).cyl(X,3.45,Z,.1,.1,.25,0x26292b,DK,{s:8});for(const s of[-1,1])w.solid(X+s-.12,0,Z-.12,X+s+.12,3,Z+.12,{nonav:true});g.ring(q.bell.x,.04,q.bell.z,1.1,.06,0x60ff90,GL(1.3),{rx:HP,s:32});}
  // the lever outside
  {const[x,z]=P.lever;g.box(x,.55,z,1.3,1.1,.5,0x2c3032,DK,{b:.08}).box(x,1.2,z+.05,1.4,.14,.7,0x565c5e,MT,{b:.04,rx:.5}).box(x,1.3,z+.1,1.1,.04,.45,P.col,GL(1.8),{rx:.5,b:.01});for(let i=0;i<4;i++)g.box(x-.48+i*.32,.55,z+.26,.14,1,.03,i%2?0x1a1c1e:0xe0a020,MT,{b:.005});w.solid(x-.65,0,z-.3,x+.65,1.3,z+.3,{});}
  w.light(q.x,q.z,10,P.col,1.5);
}

// ---------- moving parts ----------
function dress(w,M,G){moving(w,M,G);const mesh=mesher(w);
  const leaf=(L,hh)=>{const s=new Geo(.5),n=Math.round(L/.45);for(let i=0;i<=n;i++)s.cyl(-L/2+i*L/n,hh/2,0,.065,.065,hh,0x9a9fa0,CH,{s:6});for(const y of[.2,hh*.5,hh-.15])s.box(0,y,0,L,.24,.2,0x8a5a1c,MT,{b:.04});for(let i=0;i<5;i++)s.box(-L*.4+i*L*.2,hh*.5,.11,L*.08,.2,.02,0x1a1c1e,DK,{b:.004});return s.build();};
  for(const k in M.pens){const q=M.pens[k],mk=(D,hh)=>{const m=mesh(leaf(D.w,hh));m.position.set(D.x,hh+.2,D.z);m.rotation.y=D.ax?0:HP;D.m=m;D.hh=hh;D.y=hh+.2;D.box={x0:D.x-(D.ax?D.w/2:.18),z0:D.z-(D.ax?.18:D.w/2),x1:D.x+(D.ax?D.w/2:.18),z1:D.z+(D.ax?.18:D.w/2)};D.k=null;};mk(q.gate,TALL-.3);mk(q.hatch,2.7);
    q.shut=false;q.doors=on=>{if(q.shut===on)return;q.shut=on;for(const D of[q.gate,q.hatch]){if(on){const B=D.box;D.k=w.solid(B.x0,0,B.z0,B.x1,D.hh,B.z1,{});}else if(D.k){w.remove(D.k);D.k=null;}D.v=0;}};
    w.anim.push(dt=>{for(const D of[q.gate,q.hatch]){const to=q.shut?0:D.hh+.2;if(q.shut&&D.y>0){D.v+=34*dt;D.y=Math.max(0,D.y-D.v*dt);if(D.y===0){G.sound('slam',D,1.3);G.shake(.4,D);for(let i=-2;i<=2;i++)w.fx.sparks(D.x+(D.ax?i*D.w*.2:0),.1,D.z+(D.ax?0:i*D.w*.2),0,1,0,6,[1,.7,.4],6);}}else if(!q.shut&&D.y<to)D.y=Math.min(to,D.y+dt*3);D.m.position.y=D.y+(q.rattle>0?Math.sin(G.time*70)*.05*q.rattle:0);}q.rattle=Math.max(0,(q.rattle||0)-dt*3);});}
  // the press hangs over its pen
  {const q=M.pens.press,s=new Geo(.5);s.box(0,1,0,10.6,1.9,10.6,0x4a4f52,MT,{b:.2}).box(0,-.1,0,10.2,.5,10.2,0x24282a,DK,{b:.08});for(let i=0;i<6;i++)for(let j=0;j<6;j++)s.box(-4.25+i*1.7,-.42,-4.25+j*1.7,.9,.3,.9,0x7c807c,CH,{b:.1});for(const[x,z]of[[1,0],[-1,0],[0,1],[0,-1]])s.box(x*5.32,1,z*5.32,x?.06:10,.5,z?.06:10,0xffa040,GL(.5),{b:.01});for(const[x,z]of[[1,1],[-1,1],[1,-1],[-1,-1]])s.cyl(x*3.6,5,z*3.6,.4,.4,7,0x9a9fa0,CH,{s:14});
    const m=M.slab=mesh(s.build());M.slabY=M.H-2.2;m.position.set(q.x,M.slabY,q.z);}
  // nozzles round the top of the cold pen
  {const q=M.pens.cold,s=new Geo(.5);M.nozzles=[];for(let i=0;i<8;i++){const a=i*HP/2,x=q.x+Math.cos(a)*4.6,z=q.z+Math.sin(a)*4.6;s.cyl(x,M.H-1.6,z,.16,.16,3.2,0x8d9294,CH,{s:8}).cyl(x,M.H-3.3,z,.42,.2,.6,0x3a5a68,MT,{s:12});M.nozzles.push([x,M.H-3.6,z]);}s.ring(q.x,M.H-1.2,q.z,4.6,.2,0x9fb4bc,CH,{rx:HP,s:40});mesh(s.build());}
  // the outer doors of the third pen
  {const s=new Geo(.5);s.box(0,M.H/2,0,.5,M.H,5.96,0x5c6264,MT,{b:.1});for(let i=0;i<4;i++)s.box(-.3,1.2+i*2.1,0,.24,1.5,5.3,0x3b3f41,DK,{b:.08}).box(-.44,1.2+i*2.1,0,.05,.16,4.6,0xff5038,GL(.6),{b:.01});const B=s.build();M.leaves=[12,18].map(z=>{const m=mesh(B);m.position.set(32.1,0,z);m.userData.z=z;return m;});M.wall=w.solid(31.85,0,9,33,M.H,21,{});}
}
