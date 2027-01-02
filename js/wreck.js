// Mission: wreck a 620 m raider from the inside out.
// Gun deck, blown into space, along the hull, ship cut in two, reactor, then out through a window before it goes.
import * as THREE from '../vendor/three.module.min.js';
import {Geo} from './geo.js';
import {clamp,damp,rnd,pick,smooth} from './util.js';
import {P} from './fx.js';
import {kit} from './levels.js';
import {Ship,CUTS,shatterRoom} from './breakup.js';
import {Target} from './space.js';
import {Escort} from './escort.js';
const HP=Math.PI/2,MT=[.4,.5,0],DK=[.7,.5,0],CH=[.95,.25,0],GL=g=>[0,.5,g],L=620,X1=CUTS.guns*L,X2=CUTS.reactor*L;
const row=(f,a,b)=>{for(let i=a;i<b;i+=2)f(i+1);};

export function wreckMap(w){
  w.size(-160,-32,288,56);w.cables=[];w.grid0=1;
  const A=w.room('Main battery',80,-18,44,36,13,'hangar'),R=w.room('Reactor hall',-72,-20,44,40,15,'reactor'),G=w.room('Gallery',-124,-20,52,8,5,'hall'),O=w.room('Observation deck',-156,-28,32,16,8,'bridge');
  w.areas=[A,R];row(z=>w.edge(-72,z,'open'),-18,-14);row(z=>w.edge(-124,z,'open'),-18,-14);row(x=>w.edge(x,-28,'big'),-154,-126);O.view=true;
  w.begin();w.grid.void=true;const S=w.static.bind(w),{c,b,K,col,one,hang}=kit(w);
  // ---- main battery: three great guns firing out through the bow ----
  for(const z of[-12,0,12]){A.g.cyl(115,4.2,z,1.7,2.1,19,0x555b60,CH,{rz:HP,s:26}).cyl(109,4.2,z,2.5,2.5,3.4,0x2c3033,DK,{rz:HP,s:26}).cyl(118,4.2,z,2.3,2.3,1.2,0x80601f,MT,{rz:HP,s:26});for(let i=0;i<4;i++)A.g.ring(112+i*2.4,4.2,z,2.05,.1,0xffa050,GL(1.1),{ry:HP,s:30});
    S(A,115,0,z,14,2.4,3,0x3a3f43,undefined,{b:.25});w.solid(106,2,z-2.2,123.8,6.6,z+2.2,{});w.grid.fill(108,z-1.8,123.8,z+1.8,1);A.f.box(99,.005,z,9,.02,.2,0x94761e,[.2,.6,0],{b:.001});
    for(const s of[-1,1])A.g.cyl(108,6.6,z+s*1.2,.14,.14,5,0x8c8f8c,MT,{rz:HP,s:8});}
  for(const s of[-1,1])S(A,88,0,s*15.9,12,2.4,2.4,0x454b50,undefined,{b:.2});
  w.signs.push(['DNG',99,.02,0,7,1.2,'floor',-HP],['HAZ',106,.02,-12,5,.8,'floor',HP],['HAZ',106,.02,0,5,.8,'floor',HP],['HAZ',106,.02,12,5,.8,'floor',HP],['DNG',102,6.4,17.5,9,1.6,Math.PI],['DNG',102,6.4,-17.5,9,1.6,0]);
  hang('container',92,6.4,6);hang('container',97,6,-7,HP);hang('walk',90,6.6,-3,HP);hang('container',101,6.8,7);hang('walk',104,7,-5);
  w.blocks(88,4,5,5,1);w.blocks(91,-10,5,5,0);w.blocks(96.5,1.5,4,4,1);w.blocks(95,-4.5,4,4,0);w.blocks(99,8,3.5,4,1);
  one('tank',87,-10);one('tank',98,15);one('tank',103,-6.2,HP);one('rack',93,13);one('rack',100.5,-15.5);one('coil',90,11);one('coil',102,4.6);one('grav',95,-13.5);one('cryo',100,-1);one('ammobox',84,8);one('ammobox',98,-10.5);one('ammobox',102,11);one('cell',105,5.8);one('cell',105,-6);
  K(85,13,1.1);K(94,-16);K(96.6,-16);K(95.3,-16,3.3);for(const[x,z,n]of[[86,-4,2],[87.3,-4.4,1],[92,3,2],[101,1.8,1],[97,10,2],[90,-13,2],[104,8.8,2]])c(x,z,n);for(const[x,z]of[[93.5,8.5],[94.2,9],[89,-7],[100,-9],[104,-9],[104.5,3],[97,-2],[86,10.5]])b(x,z);
  for(const x of[86,97,108])for(const z of[-9,2,12])w.lampAt(x,z,7.8,0xfff0e2,2.5,12.5,0);for(const z of[-12,0,12])w.light(112,z+3,9,0xff9a50,2.2);w.light(82,0,9,0xffb080,1.2);w.edgeL=w.light(122,0,20,0xffe0b8,.01);
  // ---- reactor hall ----
  const cx=-50;S(R,cx,0,0,9,.6,9,0x30353a,undefined,{b:.15});w.solid(cx-2.4,.5,-2.4,cx+2.4,15,2.4,{});w.grid.fill(cx-2,-2,cx+2,2,1);
  R.g.cyl(cx,7.5,0,1.7,1.7,13.5,0x58e8ff,GL(2.4),{s:28}).cyl(cx,1.4,0,2.4,3.3,1.8,0x23282c,DK,{s:28}).cyl(cx,13.1,0,4,2.4,2.6,0x23282c,DK,{s:28});for(let i=0;i<8;i++){const a=i*.785;R.g.box(cx+Math.cos(a)*2.25,7.4,Math.sin(a)*2.25,.36,11.5,.34,0x6c757a,MT,{ry:-a,b:.06});}
  w.core=new THREE.Vector3(cx,7,0);for(const[y,r,sp,tl]of[[4.4,3.5,.6,.14],[7.6,4.1,-.45,-.18],[10.6,3.5,.7,.1]]){const g=new Geo(.9).ring(0,0,0,r,.22,0x7d878c,MT,{rx:HP,s:44}).ring(0,.18,0,r,.06,0x7fe8ff,GL(1.6),{rx:HP,s:44});for(let i=0;i<6;i++){const a=i*1.047;g.box(Math.cos(a)*r,0,Math.sin(a)*r,.7,.6,.9,0x80601f,MT,{ry:-a,b:.08});}const m=new THREE.Mesh(g.build(),w.mHull);m.position.set(cx,y,0);m.rotation.z=tl;w.scene.add(m);w.anim.push((dt,t)=>{m.rotation.y+=sp*dt*(w.over?4:1);m.position.y=y+Math.sin(t*(w.over?9:.8)+y)*.2;m.visible=!!R.vis;});}
  for(const[x,z]of[[-62,-5],[-62,5],[-38,-5],[-38,5]])for(const s of[1])R.g.cyl(x,.3,z,.3,.3,12,0x8c8f8c,MT,{rx:HP,s:10});
  for(const[x,z]of[[-66,-13],[-34,13],[-34,-13],[-66,13]])col(x,z,6,0x6f7a80);hang('container',-58,7,-9);hang('container',-42,7,9);hang('walk',-50,7.4,-12);hang('walk',-50,7.4,12);hang('ladle',-38,7.4,0);
  w.blocks(-58,-15,5,5,1);w.blocks(-45,10,5,5,1);w.blocks(-60,13,5,4,0);w.blocks(-44,-15,5,4,0);w.blocks(-35,-3,5,4,1);
  one('tank',-70,16);one('tank',-31,-17);one('rack',-54,17.5);one('rack',-47,-17.5);one('coil',-69,-7);one('coil',-31,8);one('cryo',-40,15);one('cryo',-60,-17);one('grav',-55,8);one('grav',-44,-8);one('ammobox',-64,0,HP);one('ammobox',-36,17);one('ammobox',-50,-16.5);one('ammobox',-50,15.5);one('cell',-69,9);one('cell',-32,-8);
  for(const[x,z,n]of[[-57,12,2],[-43,-12,2],[-66,2,2],[-33,3,1],[-38,-16,2],[-62,17,2]])c(x,z,n);for(const[x,z]of[[-56,-11],[-45,7],[-36,10],[-64,-10],[-40,-17],[-67,5]])b(x,z);
  w.signs.push(['DNG',-50,.02,-7.5,7,1.2,'floor'],['DNG',-50,.02,7.5,7,1.2,'floor',Math.PI],['HAZ',-70.5,.02,-16,4,.8,'floor',HP],['HAZ',-31,.02,0,10,.9,'floor',HP],['DNG',-50,6.6,19.55,10,1.7,Math.PI],['CHEV',-98,.02,-16,16,1.4,'floor',Math.PI],['CHEV',-118,.02,-16,10,1.4,'floor',Math.PI]);
  for(const[x,z]of[[cx,-4],[cx,4],[cx-4,0],[cx+4,0]])w.light(x,z,16,0x6adcf0,2);for(const[x,z]of[[-64,-14],[-64,14],[-36,-14],[-36,14],[-50,15],[-50,-15]])w.lampAt(x,z,8,0xe2eefc,2.1,11);w.light(-30,0,18,0xffe0b8,2);
  // ---- way out ----
  for(let x=-78;x>-124;x-=9)w.lampAt(x,-16,4.5,0xffb090,1.6,7);one('pipe',-84,-19.2);one('pipe',-103,-12.8);one('pipe',-116,-19.2);one('ammobox',-92,-13);b(-88,-18.6);b(-88.7,-18);b(-107,-13.4);c(-97,-13.6,2);c(-111,-18.6,1);w.blocks(-95,-20,4,4,1);w.blocks(-112,-16,4,4,1);
  for(const x of[-150,-140,-130])w.lampAt(x,-19,6.5,0xdce8ff,1.7,10);w.light(-140,-27,18,0xffd8a8,3);for(const x of[-148,-136])one('console',x,-22.5,Math.PI);c(-151,-14,2);c(-128,-25.5,2);S(O,-142,0,-15.5,8,.9,1.6,0x2b303b,undefined,{b:.2});w.signs.push(['CHEV',-140,.02,-22,9,1.4,'floor',HP]);
  w.gate=w.door(-72,-16,1,4,true,'reactor');w.door(-124,-16,1,4,false,'hall');
  w.drops=[[[85,2],[88,-14],[90,8],[94,12],[95,-8],[99,-12],[103,-2],[100,6],[103,14],[86,-8]],[[-68,0],[-58,-8],[-58,8],[-42,-14],[-42,14],[-36,6],[-36,-8],[-54,15],[-46,-10],[-67,-16]]];
  w.start={x:83,z:0,yaw:HP};
  w.ready=game=>{
    // the great window keeps its frame but the wall behind it can be broken through
    const gone=new Set();for(const l of w.hash.values())for(const q of l)if(q.wall&&q.z0<-27.5&&q.z1>-28.5&&q.x0>-154.5&&q.x1<-125.5)gone.add(q);for(const q of gone)w.remove(q);
    const ship=w.ship=new Ship(w,'raider',{len:L,at:[0,0,0],keep:'aft',carve:[[79,-1.5,-19.5,126,14,19.5],[-73.5,-1.5,-21.5,-23,16,21.5],[-125,-1.5,-21,-72,6.5,-11],[-157,-1.5,-29,-123,9.5,-11],[-164,-9,-200,-116,17,-28.5]]});
    const sa=shatterRoom(w,A,ship.root,5),sr=shatterRoom(w,R,ship.root,5);A.S=sa;R.S=sr;ship.addRoom(A,sa,'fore');ship.addRoom(R,sr,'aft');A.sh=R.sh=null;};}

// pull the wall at plane x off a room. dir: which way the pieces fly
function tearEnd(W,r,x,dir,quiet){r.sh=r.S;for(const b of r.S.b)if(Math.abs(b.c.x-x)<4.2&&(Math.abs(b.c.x-x)<1.9||Math.random()<.45)){if(quiet){b.sc=0;r.S.write(b);r.S.free(b,0,0,0,0);b.free.l=0;}else r.S.free(b,dir*rnd(9,34),(b.c.y-5)*rnd(.2,1)+rnd(-3,3),b.c.z*rnd(.1,.6)+rnd(-4,4),1.1,{heat:1.3});}else if(Math.abs(b.c.x-x)<7){b.heat=.9;r.S.write(b);}
  const g=new Set();for(const l of W.hash.values())for(const c of l)if(c.wall&&Math.abs((c.x0+c.x1)/2-x)<.5&&c.x1-c.x0<1)g.add(c);for(const c of g)W.remove(c);W.grid.fill(x-.3,r.z,x+.3,r.z+r.d,0);}

export function wreck(G){const W=G.world,S={stage:0,ph:'guns',t:0,sp:0,q:[],made:0},p=()=>G.player,Q=[],later=(t,f)=>Q.push({t,f}),ship=()=>W.ship,sc=()=>G.space,T=[];
  const mk=o=>{const t=new Target(G,o);T.push(t);return t;},alive=n=>T.filter(t=>t.alive&&t.o.kind===n),near=()=>G.enemies.filter(e=>e.alive).length;
  const surf=(x,y,z,dx,dy,dz)=>{const H={t:400,c:null,nx:-dx,ny:-dy,nz:-dz};ship().ray(x,y,z,dx,dy,dz,H);return H.c?{x:x+dx*H.t,y:y+dy*H.t,z:z+dz*H.t,n:new THREE.Vector3(H.nx,H.ny,H.nz)}:null;};
  // ---- things to destroy ----
  const loader=()=>new Geo(.6).box(0,0,0,3,3.2,3,0x6e3020,MT,{b:.2}).box(-1.1,.2,0,1.2,2.2,2.2,0x23272a,DK,{b:.15}).cyl(-1.75,.2,0,.72,.72,.25,0xff7a24,GL(3.2),{rz:HP,s:22}).ring(-1.8,.2,0,.95,.13,0x9a7a2c,MT,{ry:HP,s:24}).box(1.9,.5,0,1.6,1.4,1.6,0x4a5054,MT,{b:.12}).box(0,1.75,0,2.2,.4,2.2,0x3a3f43,DK,{b:.1}).cyl(.6,1.6,1.7,.2,.2,3,0x8c8f8c,MT,{rz:HP,s:10}).cyl(.6,1.6,-1.7,.2,.2,3,0x8c8f8c,MT,{rz:HP,s:10}).box(0,-.2,1.53,1.7,.3,.06,0xffb040,GL(1.8)).box(0,-.2,-1.53,1.7,.3,.06,0xffb040,GL(1.8));
  const ruin=(a=3,b=1.2)=>new Geo(.6).box(0,-b,0,a,1,a,0x1c1a18,DK,{b:.2,rz:.06}).box(.4,-b+.6,.3,a*.5,.9,a*.4,0x2a2422,DK,{b:.12,rz:.35});
  const tower=()=>{const g=new Geo(.6).cyl(0,0,0,1.25,1.25,6.4,0x59656c,MT,{s:24}).cyl(0,-2.9,0,1.9,2.1,.9,0x2a2f33,DK,{s:24}).cyl(0,3,0,1.3,1.8,.8,0x2a2f33,DK,{s:24});for(let i=0;i<4;i++)g.ring(0,-1.8+i*1.25,0,1.42,.14,i%2?0x80601f:0x7fe8ff,i%2?MT:GL(2.6),{rx:HP,s:30});for(let i=0;i<6;i++){const a=i*1.047;g.box(Math.cos(a)*1.45,0,Math.sin(a)*1.45,.2,5.4,.26,0x8c979c,MT,{ry:-a,b:.04});}return g;};
  const lock=()=>{const g=new Geo(.4).cyl(0,1,0,4.2,5.2,2.4,0x3c4247,DK,{s:26}).cyl(0,3.4,0,2.4,3.1,3.2,0x7a3020,MT,{s:24}).cyl(0,5.3,0,1.5,1.5,.8,0xff7a24,GL(3),{s:24}).ring(0,2.5,0,4,.4,0x9a7a2c,MT,{rx:HP,s:30});for(let i=0;i<6;i++){const a=i*1.047;g.box(Math.cos(a)*4.1,2.6,Math.sin(a)*4.1,1.1,4,1.4,0x59605f,MT,{ry:-a,b:.2}).box(Math.cos(a)*3.6,4.75,Math.sin(a)*3.6,.5,.2,.6,0xff9040,GL(3),{ry:-a});}return g;};
  const tbase=()=>new Geo(.5).cyl(0,.6,0,2.2,2.7,1.5,0x3c4247,DK,{s:20}).cyl(0,1.6,0,1.5,1.7,.8,0x59605f,MT,{s:20}),thead=()=>{const g=new Geo(.5).box(0,2.4,0,2.4,1.5,2.6,0x5c5348,MT,{b:.25}).box(0,2.5,1.4,.9,.35,.2,0xff3018,GL(4));for(const s of[-1,1])g.cyl(s*.85,2.4,2.6,.19,.24,3.4,0x2b2f33,CH,{rx:HP,s:12}).cyl(s*.85,2.4,4.1,.3,.3,.5,0x1b1e21,DK,{rx:HP,s:12});return g;};
  const joint=()=>{const g=new Geo(.4).cyl(0,.8,0,3.2,3.8,1.8,0x3c4247,DK,{s:22});for(const s of[-1,1])g.cyl(s*1.5,2.4,0,.95,.95,6,0x8a5a20,MT,{rx:HP,s:18}).ring(s*1.5,2.4,1.6,1,.14,0xffd060,GL(2.4),{s:20}).ring(s*1.5,2.4,-1.6,1,.14,0xffd060,GL(2.4),{s:20});return g;};
  const outer=(h,kind,o)=>{const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),h.n),k=o.r||4;return mk({at:[h.x+h.n.x*(o.lift??k*.55),h.y+h.n.y*(o.lift??k*.55),h.z+h.n.z*(o.lift??k*.55)],q,up:h.n,h:[k,k,k],kind,...o});};
  const loaders=()=>{for(const z of[-12,0,12])mk({kind:'gun',n:'Ammo loader',at:[104,2.2,z],h:[1.7,1.9,1.7],hp:1500,boom:6.5,geo:loader(),stump:ruin(3,1.6),pts:900000,dead:loaderDown});};
  // of several places on the hull, the one that can be seen and shot from the most directions
  const openest=L=>{let best=null,bs=-99;for(const h of L)if(h){let n=0;for(let i=0;i<14;i++){const a=i*2.4,k=i?.35+i*.05:0,d=new THREE.Vector3(Math.cos(a)*k,Math.sin(a)*k,0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),h.n)).add(h.n).normalize(),H={t:66,c:null};ship().ray(h.x+d.x*70,h.y+d.y*70,h.z+d.z*70,-d.x,-d.y,-d.z,H);if(!H.c)n++;}n-=Math.max(0,Math.abs(h.z)-60)/12;if(n>bs){bs=n;best=h;}}return best;};
  const spine=()=>{const H=[surf(X2+1,140,0,0,-1,0),...[1,-1].map(k=>openest([-34,-26,-18,-10,-2,6,14,22].flatMap(y=>[-5,1,7].map(x=>surf(X2+x,y,-220*k,0,0,k)))))];for(const h of H)if(h)outer(h,'lock',{n:'Spine lock',hp:1700,r:4.4,lift:0,geo:shift(lock(),0),stump:ruin(6,-.6),pts:2500000,boom:16,dead:lockDown});};
  const shift=g=>g;
  const hullGuns=()=>{for(const[x,z]of[[92,-22],[92,22],[52,0],[18,-30],[18,30]]){const h=surf(x,140,z,0,-1,0);if(h)outer(h,'flak',{n:'Gun turret',hp:420,r:2.6,lift:0,geo:tbase(),head:thead(),stump:ruin(3,-.4),pts:600000,boom:9});}
    for(const s of[-1,1]){const h=surf(-62,140,s*82,0,-1,0);if(h)outer(h,'joint',{n:s<0?'Left wing joint':'Right wing joint',side:s,hp:620,r:3.6,lift:0,geo:joint(),stump:ruin(5,-.4),pts:1500000,boom:14,dead:wing});const f=surf(-95,140,s*104,0,-1,0);if(f)outer(f,'flak',{n:'Gun turret',side:s,hp:420,r:2.6,lift:0,geo:tbase(),head:thead(),pts:600000,boom:9});}};
  const towers=()=>{for(const[x,z]of[[-62,-10],[-62,10],[-38,-10],[-38,10]])mk({kind:'cool',n:'Coolant tower',at:[x,3.4,z],h:[1.5,3.4,1.5],hp:1500,boom:6,geo:tower(),stump:ruin(3,2.6),pts:1800000,dead:towerDown});};
  const panes=()=>{const g=()=>new Geo(1).box(0,0,0,3.9,6.2,.08,0xffffff,[0,.1,0],{b:.01});for(let i=0;i<7;i++)mk({kind:'pane',raw:1,n:'Window',at:[-152+i*4,3.7,-28],h:[2,3.3,.12],hp:30,glass:1,geo:g(),mat:W.mGlass,pts:45000,dead:()=>{if(!S.dec){S.dec=1;W.roomAt(-140,-20).grav=S.ph==='run'?undefined:true;G.shake(.4);}}});};
  // ---- story beats ----
  const spawnIn=(i,k,o)=>{const Lq=W.drops[i].filter(([x,z])=>Math.hypot(x-p().x,z-p().z)>6),[x,z]=pick(Lq.length?Lq:W.drops[i]);return G.spawn(k,x+rnd(-1,1),z+rnd(-1,1),o);};
  const quake=(k,x,y,z,r)=>{G.shake(k);G.sound('boom',null,k*1.4);if(r)G.fx.blast(x,y,z,r);};
  function loaderDown(t){const n=3-alive('gun').length;G.sound('loaderGo',null,1,n);G.freeze(.12,1);quake(.7);later(.35,()=>quake(.5,t.x+6,5,t.z,5));later(.9,()=>quake(.6,t.x+12,4.5,t.z,6));
    G.say(['','One down','The hull is cracking','It is tearing itself apart'][n]);for(const e of G.enemies)e.alert?.();
    for(let i=0;i<7*n;i++)later(rnd(.1,1.6),()=>{const x=rnd(88,122),z=rnd(-15,15);W.chunk(x,11.5,z,rnd(-1,1),-2,rnd(-1,1),rnd(.3,.9),0x4a4f54,i%2);G.fx.sparks(x,11.5,z,0,-1,0,8);});
    const c=W.props.filter(q=>q.hang&&q.alive);if(c[n])W.hurt(pick(c),1,0,0,0);if(n===2){G.alarm=true;G.sound('alarm');}if(n===3){G.sound('bowTear');S.ph='tear';S.t=0;}}
  const tear=quiet=>{const A=W.areas[0];tearEnd(W,A,X1,1,quiet);const B=ship().snap('guns',{keep:'aft',quiet,thrust:[15,3.5,2]});if(quiet){B.p.x+=95;B.p.y-=14;B.p.z+=22;B.v.set(3,-.6,1);}else{B.v.multiplyScalar(1);sc().vent(A,X1,6,0,1,0,4.2);}A.grav=false;W.grid.set(W.edgeL,3);S.lost=1;for(const t of alive('gun'))t.kill(0,0,0,true);};
  function lockDown(t){G.sound('lockGo');const n=3-alive('lock').length;G.freeze(.14,1);G.slowT=.5;G.shake(1);G.say(['','First lock broken','Second lock broken','Its back is broken'][n]);for(let i=0;i<5;i++)later(.25+i*.28,()=>{const a=rnd(6.28),h=surf(X2+rnd(-14,14),Math.sin(a)*170,Math.cos(a)*170,0,-Math.sin(a),-Math.cos(a));if(h){sc().blast(h.x,h.y,h.z,rnd(8,15));ship().punch(h.x,h.y,h.z,9,18);}});ship().punch(t.x,t.y,t.z,16,20);if(n===3){G.sound('shipSnap');S.ph='split';S.t=0;}}
  function wing(t){G.sound('wingTear');const s=t.o.side,n=s<0?'wingL':'wingR';G.slowT=1.3;G.freeze(.12,1);G.say(s<0?'Left wing gone':'Right wing gone');G.stats.wings=(G.stats.wings||0)+1;later(.5,()=>{ship().breakOff(n);G.shake(1);for(const q of T)if(q.o.kind==='flak'&&q.o.side===s)q.kill();});}
  const split=quiet=>{if(!quiet&&S.E?.on){S.E.hit=()=>G.say('Two for the price of one');S.E.crash(3.3,-10,-22,-104);}const R=W.areas[1];tearEnd(W,R,-28,1,quiet);const B=ship().snap('reactor',{keep:'aft',quiet,thrust:S.E?.on?[7,2,22]:[13,3,-3]});if(quiet){B.p.x+=130;B.p.y+=16;B.p.z-=26;B.v.set(4,.6,-1);}for(const t of T)if(/flak|lock|joint/.test(t.o.kind)&&t.alive&&(t.x>X2-4||quiet))t.kill(0,0,0,true);for(const e of G.enemies)if(e.alive&&e.void&&!quiet)later(rnd(.2,1.5),()=>e.alive&&G.kill(e,0,0,0,'hack'));};
  function towerDown(t){G.sound('coolantGo');const n=4-alive('cool').length;G.freeze(.1,1);quake(.7);G.say(['','One tower down','Core temperature rising','It cannot hold much longer','Reactor critical'][n]);for(let i=0;i<16;i++)G.fx.add(P.SMOKE,t.x,rnd(.5,6),t.z,rnd(-6,6),rnd(0,3),rnd(-6,6),rnd(1.5,3),.8,2.6,.6,.8,.9,.5,0,1.5);G.alarm=n>1;if(n>1)G.sound('alarm');if(n<4)for(let i=0;i<2+n;i++)S.q.push(pick(['trooper','hunter','reaper','crusher']));else{S.ph='run';S.left=55;W.over=1;W.gate.locked=false;W.gate.hold=true;G.sound('goal');later(.8,()=>G.say('Get out. Now.'));}}
  // the shot everyone came for: the ship snapping in two, from outside
  const cinSplit=()=>{S.ct=0;document.body.classList.add('cin');const sd=-1;G.cin=(c,rdt)=>{S.ct+=rdt;const E=S.E?.on,D=E?9.6:5.2,k=Math.min(1,S.ct/D);c.position.set(X2+110-k*50,70+k*(E?85:30),sd*(290+k*(E?30:60)));c.lookAt(X2+k*34,-14+k*10,0);c.fov=58;if(S.ct>D){G.cin=null;document.body.classList.remove('cin');G.camP.set(0,0,0);p().yaw=Math.atan2(-34-p().x,-p().z);p().pitch=clamp(Math.atan2(4-p().y,Math.hypot(-34-p().x,p().z)),-1.2,1.1);}};};
  const cinEnd=()=>{const q=p();G.sound('finalBlast');G.sound('tailTear',null,.38);S.ph='end';S.t=0;G.marks=[];document.body.classList.add('cin');G.slowOn=false;let d=new THREE.Vector3(q.x+60,q.y+20,q.z);if(d.z>-60)d.z=-60;d.normalize();d.y=Math.max(d.y,.1);S.ed=d;q.vx=d.x*36;q.vy=d.y*36;q.vz=d.z*36;q.pitch=.1;G.cin=(c,rdt)=>{const k=S.t;u.set(d.z,0,-d.x).normalize();c.position.set(q.x+d.x*(7+k*.5)+u.x*3.4,q.y+2.2+k*.25,q.z+d.z*(7+k*.5)+u.z*3.4);c.lookAt(-70+(q.x+70)*.12,2,q.z*.12);c.fov=62-Math.min(10,k);q.yaw=Math.atan2(d.x,d.z);};
    ship().on(k=>{if(k==='blown'){for(const r of W.rooms){r.gone=r.blown=true;}if(W.coneM)W.coneM.visible=false;sc().flash=1;G.slowT=1.6;G.shake(1);sc().blast(-60,0,0,150,{safe:1});sc().blast(-150,-10,30,80,{safe:1});sc().blast(30,10,-20,80,{safe:1});W.damage+=6e6;}});ship().blow(-60,0,0);};
  const u=new THREE.Vector3();
  // what to do next, on the green screen. The marker name follows the nearest target
  const ICON={'Wreck the main guns':'break','Break the ship in two':'break','Fly into the reactor hall':'go','Overload the reactor':'break','Get off the ship':'escape','Thrust away':'escape'};
  const goal=(text,sub='',prog)=>{const O=G.orders,q=p(),hot=text==='Get off the ship'||text==='Thrust away';if(!text){if(O.cur)O.clear();return;}if(O.cur?.text!==text)O.give({text,icon:ICON[text]||'warn',urgent:hot||text==='Brace',big:!hot||!S.hot});if(hot)S.hot=1;
    let m=null,d=1e9;for(const k of G.marks){const l=Math.hypot(k.x-q.x,k.y-q.y,k.z-q.z);if(l<d){d=l;m=k;}}const c=O.cur;c.at=G.marks.length?G.marks:null;c.label=m?.n+(m?.max?' '+Math.ceil(m.hp/m.max*100)+'%':'');if(c.count!==sub||Math.abs((c.progress??-1)-(prog??-1))>.01){c.count=sub;c.progress=prog;O.dirty=true;}};
  const air=(n,k)=>{const q=p(),a=rnd(6.28);for(let i=0;i<n;i++){const X=q.x-rnd(20,60),h=surf(X,120,rnd(-40,40),0,-1,0);sc().spawn(pick(k),X,(h?h.y:20)+rnd(5,24),(h?h.z:0)+rnd(-8,8));}G.fx.add(P.GLOW,q.x,q.y,q.z,0,0,0,.1,.1,.1,1,1,1);};
  // fire comes down the gallery behind you: always close, and only quick enough to catch someone who stops
  const flames=dt=>{const q=p(),low=G.g.qn==='low';if(S.fx===undefined){S.fx=-66;G.say('Fire behind you');G.sound('boom',null,1.3);}const gap=S.fx-q.x;S.fx=Math.max(-150,S.fx-dt*(gap>16?11:gap>8?6.4:5));const X=S.fx,wide=X<-124;
    for(let i=0;i<(low?3:5);i++){const y=rnd(.2,wide?6:4.6),z=wide?rnd(-26,-13):rnd(-19.4,-12.6);G.fx.add(P.FIRE,X+rnd(-1,3),y,z,-rnd(3,8),rnd(0,2),rnd(-1,1),rnd(.35,.7),1.1,2.7,1.9,1.9,1.9,1,0,.8);}if(Math.random()<dt*9)G.fx.light(X-1,2.6,-16,0xff7a30,110,.22,16);if(Math.random()<dt*10)G.fx.add(P.SMOKE,X-3,4.2,rnd(-19,-13),-7,0,0,1.4,1.2,2.6,.05,.045,.04,.6);
    if((S.fb=(S.fb||0)-dt)<0){S.fb=rnd(.7,1.3);G.sound('boom',{x:X,z:-16},.7);for(let i=0;i<5;i++)W.chunk(X,rnd(1,4),rnd(-19,-13),-rnd(8,17),rnd(0,5),rnd(-3,3),rnd(.15,.6),pick([0x4a4f54,0x2a2c2f,0x6a5a30]),i%2);}
    if(q.x>X-.5&&(S.fh=(S.fh||0)-dt)<0){S.fh=.35;q.hurt(8,X+2,q.z);q.vx-=5;}};
  return{S,T,start(cp=0){S.stage=cp;G.calm=cp>0;if(!cp)G.arrive();
      panes();towers();if(cp<2)S.E=Escort.make(G,[70,34,300],420);if(cp<2)spine();if(cp<2)hullGuns();if(cp<1)loaders();
      if(cp===0){const I=['trooper','trooper','trooper','hunter','trooper','reaper','trooper','hunter'];I.forEach((k,i)=>{const[x,z]=W.drops[0][(i+2)%W.drops[0].length];G.spawn(k,x+rnd(-1,1),z+rnd(-1,1),{idle:true,yaw:rnd(6.28)});});S.max=30;
        G.pickup('gun',88,1.5,2);G.pickup('gun',99.5,-4,3);G.pickup('gun',98,5,5);}
      else{const q=p();q.give(2);q.give(3);q.give(5);q.give(4);tear(true);if(cp===1){q.x=142;q.y=10;q.z=-8;q.yaw=-HP;q.pitch=-.05;sc().enter();S.ph='hull';G.calm=false;}
        else{split(true);q.x=-31;q.z=2;q.yaw=-HP;S.ph='hall';G.calm=false;S.sp=1.5;S.made=0;q.give(6);q.give(7);}}},
    update(dt){S.t+=dt;S.E?.update(dt,S.ph!=='hull');for(let i=Q.length-1;i>=0;i--)if((Q[i].t-=dt)<=0)Q.splice(i,1)[0].f();const q=p(),n=near();S.sp-=dt;
      if(S.ph==='guns'){const t=alive('gun');G.marks=t;goal('Wreck the main guns',`${t.length} ammo loader${t.length>1?'s':''} left`,1-t.reduce((a,x)=>a+x.hp/x.max,0)/3);
        if(!G.calm&&S.sp<0&&S.made<S.max&&n<13){S.sp=n<6?rnd(.5,1):rnd(1.4,2.4);for(let i=0;i<2;i++){S.made++;spawnIn(0,pick(['trooper','trooper','hunter','reaper','trooper','crusher','grinder']),{drop:9+rnd(3)});}}}
      else if(S.ph==='tear'){G.marks=[];goal('Brace','The bow is tearing off');if((S.n=(S.n||0)-dt)<0&&S.t<2.7){S.n=.2;quake(.35+S.t*.15,X1-rnd(1,5),rnd(1,11),rnd(-16,16),rnd(2.4,5));G.fx.sparks(X1-1,rnd(1,12),rnd(-17,17),-1,0,0,20);}
        if(!S.lost&&S.t>2.7){tear();G.slowT=1.5;G.say('Hull breach');quake(1,X1-3,6,0,10);sc().flash=.25;}
        if(S.lost&&S.t>7.2||q.x>X1+26){S.ph='hull';S.sp=3;G.slowT=.8;G.alarm=false;G.say('Fly with the thrusters. Dive to boost');q.give(4);G.checkpoint(1);}}
      else if(S.ph==='hull'){const t=alive('lock'),j=alive('joint');if(S.E&&!S.E.on&&(t.length<3||S.t>20)){S.E.arrive();later(1.2,()=>G.say('Enemy escort'));S.sp=6;}if(!S.bn){S.bn=1;G.orders.bonus({text:'Tear off both wings',kill:T.filter(t=>t.o.kind==='joint')});}G.marks=[...t,...j.filter(x=>Math.hypot(x.x-q.x,x.z-q.z)<110)];goal('Break the ship in two',S.E?.on?`${t.length} left. Dodge the shells`:`${t.length} spine lock${t.length>1?'s':''} left`,1-t.reduce((a,x)=>a+x.hp/x.max,0)/3);
        if(S.sp<0&&n<7){S.sp=rnd(5,8);air(n<3?3:2,['trooper','hunter','trooper','wasp']);}if(!sc().on&&q.x>70&&sc().suck&&sc().suck.t>4.5)sc().enter();
        if((S.b=(S.b||2)-dt)<0){S.b=rnd(2,5);const h=surf(rnd(-20,120),100,rnd(-35,35),0,-1,0);if(h)sc().blast(h.x,h.y+2,h.z,rnd(4,8));}}
      else if(S.ph==='split'){G.marks=[];if(G.orders.side?.on){G.orders.side=null;G.orders.dirty=true;}goal('Its back is broken','');q.inv=.5;if(!S.cs&&S.t>.9){S.cs=1;cinSplit();}if((S.n=(S.n||0)-dt)<0&&S.t<3.4){S.n=.16;const a=rnd(6.28),h=surf(X2+rnd(-5,5),Math.sin(a)*190,Math.cos(a)*190,0,-Math.sin(a),-Math.cos(a));if(h){sc().blast(h.x,h.y,h.z,rnd(9,20),{safe:1});ship().punch(h.x,h.y,h.z,8,24);}}
        if(!S.cut&&S.t>2.6){S.cut=1;split();G.slowT=1.6;sc().flash=.35;sc().blast(X2,0,0,60,{safe:1});q.hp=Math.max(q.hp,80);if(q.x>-30&&q.x<30&&Math.abs(q.y)<60){q.y+=40;}}if(S.cut&&!G.cin&&S.t>5)S.ph='enter';}
      else if(S.ph==='enter'){G.marks=[{x:-31,y:5,z:0,n:'Reactor hall',up:0}];goal('Fly into the reactor hall','The torn end of the ship is open');if(S.sp<0&&n<4){S.sp=rnd(6,9);air(2,['trooper','hunter']);}
        if(!sc().on&&q.x<-29&&q.x>-72){S.ph='hall';S.stage=2;S.sp=1;G.checkpoint(2);q.give(6);q.give(7);for(const e of G.enemies)if(e.void)e.gone=true;}}
      else if(S.ph==='hall'){const t=alive('cool');G.marks=t;goal('Overload the reactor',`${t.length} coolant tower${t.length>1?'s':''} left`,1-t.reduce((a,x)=>a+x.hp/x.max,0)/4);if(S.sp<0&&n<12&&(S.q.length||S.made<26)){S.sp=n<5?rnd(.5,1):rnd(1.5,2.6);for(let i=0;i<2;i++){S.made++;spawnIn(1,S.q.pop()||pick(['trooper','hunter','reaper','trooper','heavy','crusher','grinder']),{drop:10+rnd(3)});}}}
      else if(S.ph==='run'){S.left-=dt;if((S.groan=(S.groan??4)-dt)<=0){G.sound('hullGroan',null,.55);S.groan=9;}const out=sc().on&&q.x<-100,far=Math.hypot(Math.max(0,Math.abs(q.x+60)-120),q.y,Math.max(0,Math.abs(q.z)-30));G.marks=out?[]:q.x>-70?[{x:-72,y:1,z:-16,n:'Way out'}]:[{x:-140,y:2.5,z:-28,n:'Window'}];G.alarm=true;
        goal(out?'Thrust away':'Get off the ship',`Reactor blows in ${Math.max(0,Math.ceil(S.left))} s`,clamp(S.left/55,0,1));if((S.al=(S.al||0)-dt)<0){S.al=1.7;G.sound('alarm');}
        if(!out&&q.x<-73)flames(dt);
        if((S.n=(S.n||0)-dt)<0&&!out){S.n=rnd(.3,.8)*(.4+S.left/55);const f=-Math.sin(q.yaw)*rnd(7,13),X=q.x+(Math.random()<.7?rnd(7,15):rnd(-12,-7)),Z=q.z+rnd(-5,5);if(W.roomAt(X,Z))quake(.4,X,rnd(.5,3),Z,rnd(2.5,4.5));G.shake(.15);}
        if(out&&(far>100||S.left<=0))cinEnd();else if(S.left<=0){sc().flash=1;G.fx.blast(q.x,1,q.z,12);q.inv=0;q.mod.god=false;q.hp=.01;q.hurt(99,q.x+1,q.z);}}
      else if(S.ph==='end'){q.vx=S.ed.x*36;q.vy=S.ed.y*36;q.vz=S.ed.z*36;goal('','');if(S.t>10.5&&!S.won){S.won=1;G.win();}}}};}
