// The Night Nurse: a repair ship whose robots will not stay dead. Four places from bow to stern: the quiet bay, the repair
// ward, the furnace and the virus core, with two kinds of set piece built here:
//   Blowout   a stretch of hull plates that can be blown out into space, taking the crowd with it, before a shutter slams down
//   Heart     the virus itself, hung in the old reactor, with four roots feeding it
import * as THREE from '../vendor/three.module.min.js';
import {Geo} from './geo.js';
import {rnd,pick,clamp,seeded} from './util.js';
import {P} from './fx.js';
import {DEF} from './kit.js';
import {World} from './world.js';
import {kit} from './levels.js';
import {wake} from './places/join.js';
import {ROOMS,Spot} from './places/rooms.js';
import {FLESH,GLOW,GREEN} from './undead.js';
const HP=Math.PI/2,MT=[.4,.5,0],DK=[.7,.5,0],CH=[.95,.25,0],row=(f,a,b)=>{for(let i=a;i<b;i+=2)f(i+1);};
const o3=new THREE.Object3D();
// what feeds the heart. Breaking one is a job in itself, so it takes real fire
DEF.root={h:[.95,1.5,.95],hp:620,cap:6,sh:1,deb:30,pts:0,big:1,stone:1,col:[0x2c4a22,0x1d3a1c,0x3c6a2a]};
const curve=(L,r,n=24,s=6)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L.map(q=>new THREE.Vector3(...q))),n,r,s);
// a lumpy, living cable: thick and thin along its length, and never quite round
const gut=(L,r,n=24,s=6,ph=0,end=.35)=>{const c=new THREE.CatmullRomCurve3(L.map(q=>new THREE.Vector3(...q))),g=new THREE.TubeGeometry(c,n,r,s),p=g.attributes.position,v=new THREE.Vector3();for(let i=0;i<=n;i++){c.getPointAt(i/n,v);const e=Math.min(1,end+Math.min(i,n-i)/n*6);for(let j=0;j<=s;j++){const k=i*(s+1)+j,a=j%s,d=e*(1+.34*Math.sin(i*1.25+ph)*Math.sin(i*.47+ph*2)+.2*Math.sin(a*2.1+i*.8+ph));p.setXYZ(k,v.x+(p.getX(k)-v.x)*d,v.y+(p.getY(k)-v.y)*d,v.z+(p.getZ(k)-v.z)*d);}}g.computeVertexNormals();return g;};
// a patch of growth: a flattened lump that sits on a floor or wall
const lump=(r,seed)=>{const g=new THREE.SphereGeometry(r,16,10),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)/r,y=p.getY(i)/r,z=p.getZ(i)/r,d=1+.2*Math.sin(x*5+seed)*Math.sin(z*4.3+seed*2)+.14*Math.sin(y*7+x*3+seed);p.setXYZ(i,x*r*d,y*r*d,z*r*d);}g.computeVertexNormals();return g;};
const SK=[0x2a4222,0x22351d,0x33502a,0x3a4a26];
function rootGeo(){const g=new Geo(1.4),R=seeded(9);g.ball(0,-.2,0,.72,0x2f5326,FLESH,{s:18,t:12,sc:[1,1.5,1]}).ball(.2,.35,.35,.42,GREEN,GLOW(1.5),{s:14,t:10}).ball(-.35,-.1,.45,.26,GREEN,GLOW(1.9),{s:12,t:8}).ball(.1,.1,-.55,.34,GREEN,GLOW(1.5),{s:12,t:8});
  for(let i=0;i<11;i++){const a=i*.571,b=a+.9,y=-1.5;g.add(curve([[Math.cos(b)*1.05,y+.05,Math.sin(b)*1.05],[Math.cos(a+.5)*.82,-.9,Math.sin(a+.5)*.82],[Math.cos(a)*.74,.1,Math.sin(a)*.74],[Math.cos(a-.4)*.5,1,Math.sin(a-.4)*.5],[Math.cos(a-.9)*(.2+R()*.5),1.3+R()*.35,Math.sin(a-.9)*(.2+R()*.5)]],.05+R()*.05,16),0,0,0,i%3?0x24401f:0x3a5f2b,FLESH);}
  for(let i=0;i<20;i++){const a=R()*6.28,y=-1+R()*2;g.ball(Math.cos(a)*.74,y,Math.sin(a)*.74,.05+R()*.07,GREEN,GLOW(3),{s:7,t:5});}return g.build();}

// ---- a stretch of hull that blows out ----
export class Blowout{
  // x0..x1 along the outer wall at z; s is which way is out: -1 north, 1 south. The wall edges there must be 'open'
  constructor(w,r,x0,x1,z,s){Object.assign(this,{w,r,x0,x1,z,s,t:-1,done:false,armed:false,cx:(x0+x1)/2});const n=this.n=Math.round((x1-x0)/2),g=new Geo(.6),t=r.th;
    g.box(0,1.55,.02,1.98,3.1,.14,t.dark,DK,{b:.02}).box(0,1.55,.12,1.8,2.86,.1,0x8b8f8c,MT,{b:.05}).box(0,2.62,.2,1.5,.3,.05,0xa87a18,MT,{b:.02}).box(0,.45,.2,1.5,.3,.05,0xa87a18,MT,{b:.02});for(const k of[-.62,0,.62])g.box(k,1.53,.21,.16,1.7,.1,t.wall,MT,{b:.03});for(const a of[-.82,.82])for(const y of[.3,1.55,2.8])g.cyl(a,y,.24,.07,.07,.1,0xff5a20,GLOW(1.4),{rx:HP,s:8});
    this.mesh=this.inst(g.build());const h=new Geo(.6).box(0,1.55,0,2,3.1,.3,t.dark,DK,{b:.03}).box(0,2.1,.17,1.7,.7,.06,t.wall,MT,{b:.03}).box(0,.8,.17,1.7,.7,.06,t.wall,MT,{b:.03}).box(0,1.45,.2,2,.16,.05,0xa87a18,MT,{b:.01});this.shut=this.inst(h.build());this.shut.visible=false;
    this.P=[];for(let i=0;i<n;i++)this.P.push({x:x0+i*2+1,y:0,z,vx:0,vy:0,vz:0,a:0,b:0,wa:0,wb:0,c:w.solid(x0+i*2,0,z-.2,x0+i*2+2,3.1,z+.2,{wall:1})});this.place();}
  inst(g){const m=new THREE.InstancedMesh(g,this.w.mHull,this.n);m.frustumCulled=false;m.castShadow=m.receiveShadow=true;this.w.scene.add(m);return m;}
  place(){const ry=this.s<0?0:Math.PI;this.P.forEach((p,i)=>{o3.position.set(p.x,p.y,p.z);o3.rotation.set(p.a,ry+p.b,0);o3.scale.setScalar(1);o3.updateMatrix();this.mesh.setMatrixAt(i,o3.matrix);});this.mesh.instanceMatrix.needsUpdate=true;}
  // charges on the wall beside it: shoot them to blow it
  charges(x,on){const w=this.w,p=this.box=w.prop('breaker',x,1.05,this.z-this.s*.5,{ry:this.s<0?0:Math.PI,fixed:true,tint:0xff9a50});p.hurt=()=>{if(this.armed&&this.t<0)on();};return p;}
  blow(hold=4.6){const G=this.w.game,f=G.fx;this.t=0;this.hold=hold;this.armed=false;this.lost=0;this.pv=1e9;
    for(const p of this.P){this.w.remove(p.c);p.vz=this.s*rnd(12,20);p.vx=rnd(-3,3);p.vy=rnd(-1,4);p.wa=rnd(-5,5);p.wb=rnd(-4,4);f.blast(p.x,1.5,this.z-this.s*.3,2.2,[1,.55,.2]);for(let i=0;i<7;i++)this.w.chunk(p.x+rnd(-1,1),rnd(.2,3),this.z,rnd(-3,3),rnd(-1,4),this.s*rnd(5,14),rnd(.1,.35),pick([0x5c6062,0x2a2c2f,0x8b8f8c]),i%2);}
    for(let i=0;i<2;i++)this.w.vents.push({x:this.x0+(this.x1-this.x0)*(i?.72:.28),z:this.z+this.s*.6,nx:0,nz:this.s,wx:this.x0+(this.x1-this.x0)*(i?.72:.28),wz:this.z,y:1.5,t:hold,sh:{position:{y:0},visible:false}});
    G.sound('boomBig',{x:this.cx,z:this.z},1.6);G.sound('vent',{x:this.cx,z:this.z},1.6);G.shake(1);G.slowT=.7;f.light(this.cx,2,this.z-this.s*2,0xffa050,160,.5,22);}
  update(dt){const w=this.w,G=w.game;this.mesh.visible=(this.t<0||this.t<5)&&!!this.r.fm?.visible;this.shut.visible=this.done&&!!this.r.fm?.visible||this.drop>0;if(this.t<0||this.done)return;this.t+=dt;const s=this.s,zi=this.z-s*.9;
    for(const p of this.P){p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.a+=p.wa*dt;p.b+=p.wb*dt;}this.place();
    const end=this.hold-.3,open=this.t<end,room=this.r;
    // air rushing out: streaks, dust, and everything that is not bolted down
    if(open)for(let i=0;i<5;i++)if(Math.random()<dt*50){const x=this.cx+rnd(-1,1)*12,z=this.z-s*rnd(2,20),l=Math.hypot(this.cx-x,this.z-z),v=rnd(16,26);G.fx.add(Math.random()<.5?P.SPARK:P.SMOKE,x,rnd(.2,3.4),z,(this.cx+rnd(-4,4)-x)/l*v,0,(this.z-z)/l*v,l/v,.05,.6,.6,.7,.75,.22);}
    if(open)for(const e of G.enemies){if(!e.alive||e.boss||e.com||e.ice>0||e.out&&e.blown)continue;const hx=clamp(e.x,this.x0+1,this.x1-1),dx=hx-e.x,dz=this.z-e.z,d=Math.hypot(dx,dz)||1;if(d>34||w.roomAt(e.x,e.z)!==room)continue;
      if(d<8.5+this.t*3.2){const v=rnd(11,15);e.out=e.blown=true;e.ot=0;e.ghost=false;e.vx=dx/d*v;e.vz=dz/d*v;if(!(e.down>0))e.y+=.1;this.lost++;G.sound('whoa',e,.5);}
      else{const f=dt*90;e.vx+=dx/d*f;e.vz+=dz/d*f;e.stun=Math.max(e.stun,.3);if(e.down>0&&e.u?.sleep)e.u.g=.6;}}
    // the player can be dragged to the edge but not over it
    const p=G.player;if(p.x>this.x0-1&&p.x<this.x1+1&&(p.z-zi)*s>0){p.z=zi;if(p.vz*s>0)p.vz=0;}
    if(!open){this.drop=clamp((this.t-end)/.3,0,1);for(let i=0;i<this.n;i++){o3.position.set(this.x0+i*2+1,3.1*(1-this.drop),this.z);o3.rotation.set(0,s<0?0:Math.PI,0);o3.scale.setScalar(1);o3.updateMatrix();this.shut.setMatrixAt(i,o3.matrix);}this.shut.instanceMatrix.needsUpdate=true;this.shut.visible=true;
      if(this.drop>=1){this.done=true;for(const q of this.P)w.solid(q.c.x0,0,this.z-.2,q.c.x1,3.1,this.z+.2,{wall:1});G.sound('shutter',{x:this.cx,z:this.z},2);G.sound('slam',{x:this.cx,z:this.z},.7);G.shake(.7,{x:this.cx,z:this.z});for(let i=0;i<14;i++)G.fx.smoke(rnd(this.x0,this.x1),.1,this.z-s*.5,2,1.2,.3);}}}}

// ---- the virus: a heart the size of a truck where the reactor used to be ----
class Heart{
  constructor(w,r,x,z){Object.assign(this,{w,r,x,z,y:5.6,beat:1.5,sw:1,open:0,burn:0,dead:false,t:0});const g=new Geo(.5),q=new THREE.SphereGeometry(2.1,56,40),p=q.attributes.position;
    for(let i=0;i<p.count;i++){const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i),d=1+.13*Math.sin(X*2.4+Y*1.1)*Math.sin(Z*2.2)+.06*Math.sin(Y*5+X*3)+.12*Math.max(0,Math.sin(Y*1.2+1));p.setXYZ(i,X*d,Y*d*1.2,Z*d);}q.computeVertexNormals();g.add(q,0,0,0,0x35522a,[.12,.28,.05]);const R=seeded(4);
    for(let i=0;i<14;i++){const a=i*.449,L=[];for(let n=0;n<=7;n++){const b=.2+n/7*2.7,c=a+Math.sin(n*1.1+i)*.35,k=2.2+.1*Math.sin(n+i);L.push([Math.cos(c)*Math.sin(b)*k,Math.cos(b)*k*1.24,Math.sin(c)*Math.sin(b)*k]);}g.add(gut(L,.1+R()*.1,34,7,i),0,0,0,SK[i%4],FLESH);if(i%3===0)g.add(curve(L.map(q=>q.map(v=>v*1.045)),.035,30,5),0,0,0,GREEN,GLOW(2.2));}
    for(let i=0;i<34;i++){const a=R()*6.28,b=R()*2.5+.3;g.ball(Math.cos(a)*Math.sin(b)*2.16,Math.cos(b)*2.6,Math.sin(a)*Math.sin(b)*2.16,.08+R()*.2,i%3?GREEN:0xc8ff60,GLOW(i%3?1.5:2.4),{s:10,t:8});}
    this.m=new THREE.InstancedMesh(g.build(),w.mHull,1);this.m.frustumCulled=false;this.m.castShadow=true;this.m.setColorAt(0,new THREE.Color(1,1,1));w.scene.add(this.m);
    // arteries: up into the ceiling and out to the four roots. Each goes dark when its root breaks
    this.A=[];const roof=new Geo(.6);for(let i=0;i<9;i++){const a=i*.698;roof.add(gut([[x+Math.cos(a)*1.2,this.y+1.9,z+Math.sin(a)*1.2],[x+Math.cos(a+.3)*2.2,this.y+4,z+Math.sin(a+.3)*2.2],[x+Math.cos(a+.2)*3.4,r.h-2.6,z+Math.sin(a+.2)*3.4],[x+Math.cos(a)*(5+i%3*1.6),r.h-.2,z+Math.sin(a)*(5+i%3*1.6)]],.26+.1*(i%3),34,9,i,.8),0,0,0,SK[i%4],FLESH);}this.roof=new THREE.Mesh(roof.build(),w.mHull);this.roof.castShadow=true;w.scene.add(this.roof);}
  artery(x,z){const g=new Geo(.6),X=this.x,Z=this.z;const at=(k,w)=>{const o=Math.sin(k*3.1+w)*.55*Math.sin(k*3.14),y=this.y-1+(1.9-this.y+1)*k+Math.sin(k*3.14)*1.2;return[X+(x-X)*(.1+.9*k)+(z-Z)*.05*o,Math.max(.5,y+Math.cos(k*9+w)*.16),Z+(z-Z)*(.1+.9*k)-(x-X)*.05*o];},run=w=>Array.from({length:9},(_,i)=>at(i/8,w));
    g.add(gut(run(0),.24,54,9,x,.8),0,0,0,SK[0],FLESH);for(const w of[2.1,4.2])g.add(gut(run(w),.1,46,6,w+z,.8),0,0,0,SK[w>3?1:2],FLESH);for(let i=0;i<30;i++){const q=at((i+.5)/30,0),a=i*2.4;g.ball(q[0]+Math.cos(a)*.2,q[1]+.1+Math.sin(a)*.14,q[2]+Math.sin(a)*.2,.045+.05*((i*7)%4)/3,GREEN,GLOW(2.6),{s:7,t:5});}
    const m=new THREE.InstancedMesh(g.build(),this.w.mHull,1);m.frustumCulled=false;m.castShadow=true;m.setMatrixAt(0,new THREE.Matrix4());m.setColorAt(0,new THREE.Color(1,1,1));this.w.scene.add(m);const a={m,x,z,on:true,k:1};this.A.push(a);return a;}
  update(dt){const v=!!this.r.fm?.visible,G=this.w.game,f=G.fx,d=this.dead;this.m.visible=v&&!(d&&this.sw<=0);this.roof.visible=v;this.t+=dt*this.beat;const b=Math.pow(Math.sin(this.t*3)*.5+.5,5);
    o3.position.set(this.x,this.y+Math.sin(G.time*.8)*.14,this.z);o3.rotation.set(Math.sin(G.time*.5)*.06,G.time*.1,0);o3.scale.set((1+b*.08)*this.sw,(1-b*.05)*this.sw,(1+b*.08)*this.sw);o3.updateMatrix();this.m.setMatrixAt(0,o3.matrix);const c=this.m.instanceColor.array,k=d?.1:.55+b*.9+(G.hitH||0),h=this.burn;c[0]=k*(1+h*2.6);c[1]=k*(1-h*.25);c[2]=k*(1-h*.7);this.m.instanceMatrix.needsUpdate=this.m.instanceColor.needsUpdate=true;G.hitH=Math.max(0,(G.hitH||0)-dt*4);
    for(const a of this.A){a.m.visible=v;a.k+=((a.on&&!d?.6+b*.9:.1)-a.k)*Math.min(1,dt*6);const q=a.m.instanceColor.array;q[0]=q[1]=q[2]=a.k;a.m.instanceColor.needsUpdate=true;if(v&&a.on&&!d&&Math.random()<dt*9){const u=rnd(.1,1),x=a.x+(this.x-a.x)*u,z=a.z+(this.z-a.z)*u;f.add(P.GLOW,x,1.8+u*3,z,(this.x-a.x)*.25,.7,(this.z-a.z)*.25,1,.12,.03,.6,4,1);}}
    if(v&&!d&&Math.random()<dt*12){const a=rnd(6.28);f.add(P.GLOW,this.x+Math.cos(a)*2,this.y-1.5,this.z+Math.sin(a)*2,rnd(-.4,.4),-1.6,rnd(-.4,.4),1.4,.07,.02,.5,3.4,.8);}
    if(h>0&&v&&!d)for(let i=0;i<2;i++)if(Math.random()<dt*40*h+.1){const a=rnd(6.28);f.add(P.FIRE,this.x+Math.cos(a)*2,this.y+rnd(-2,2),this.z+Math.sin(a)*2,0,rnd(1,3),0,rnd(.5,1),.5,1.3,3.2,3.2,3.2,1,-1);}}}

// ---- the ship ----
export function deadship(w){
  w.size(-4,-26,214,52);wake(w);
  const A=w.room('Quiet bay',0,-16,40,32,11,'hangar'),c1=w.room('Passage',40,-4,10,8,4,'hall'),B=w.room('Repair ward',50,-18,44,36,9,'ward'),c2=w.room('Passage',94,-4,10,8,4,'hall'),F=w.room('Furnace',104,-20,44,40,14,'foundry'),c3=w.room('Passage',148,-4,10,8,4,'hall'),K=w.room('Virus core',158,-22,48,44,16,'reactor');w.areas=[A,c1,B,c2,F,c3,K];
  // the sound bank looks a room's hum up by this key, and orders use the entry points
  w.stops=[{key:'dead',room:A,entry:{x:3,z:0,yaw:HP}},{key:'dead',room:B,entry:{x:52.6,z:0,yaw:HP}},{key:'foundry',room:F,entry:{x:106.6,z:0,yaw:HP}},{key:'dead',room:K,entry:{x:160.8,z:0,yaw:HP}}];
  for(const x of[40,50,94,104,148,158])row(z=>w.edge(x,z,'open'),-2,2);row(x=>w.edge(x,-16,'big'),10,22);row(x=>{for(const s of[-4,4])w.edge(x,s,'window');},152,154);
  row(x=>w.edge(x,-18,'open'),80,92);for(const s of[-22,22])row(x=>w.edge(x,s,'open'),176,188);
  w.begin();const S=w.static.bind(w),{c,b,K:box,col,one,hang}=kit(w),R=seeded(31),lit={};
  const mark=(k,f)=>{const n=w.grid.lights.length;f();lit[k]=w.grid.lights.slice(n);};w.lit=lit;
  // the virus creeps along the floor and up the walls, thicker toward the stern
  w.veins=[];const vein=(r,L,rad=.07,glow=1)=>{const Q=L.map(([x,z,y=.02])=>[x,y,z]),n=L.length,ph=R()*9;r.g.add(gut(Q,rad*1.25,n*6,6,ph),0,0,0,SK[R()*4|0],FLESH);r.g.add(gut(Q.map(([x,y,z],i)=>[x+Math.sin(i*1.9+ph)*rad*2.6,y+rad*.3,z+Math.cos(i*1.6+ph)*rad*2.6]),rad*.6,n*6,5,ph+2),0,0,0,SK[R()*4|0],FLESH);
    w.veins.push({r,L});for(let i=0;i<n*3;i++){const a=Math.min(n-2,i/3|0),k=(i%3)/3,A=Q[a],B=Q[a+1],b=R()*6.28;if(R()<.75)r.g.ball(A[0]+(B[0]-A[0])*k+Math.cos(b)*rad*1.6,A[1]+(B[1]-A[1])*k+rad*.7,A[2]+(B[2]-A[2])*k+Math.sin(b)*rad*1.6,rad*(.25+R()*.55),GREEN,GLOW(1.1+glow),{s:6,t:5});}
    const e=Q[0];if(e[1]<.5)for(let i=0;i<2;i++)r.g.add(lump(.35+R()*.4,ph+i).scale(1,.16,1),e[0]+R()-.5,.02,e[2]+R()-.5,SK[i],FLESH,0,R()*6);};
  const crawl=(r,x,z,a,n,rad,glow)=>{const L=[[x,z]];for(let i=0;i<n;i++){a+=(R()-.5)*1.1;const nx=x+Math.cos(a)*1.9,nz=z+Math.sin(a)*1.9;if(nx<r.x+.3||nx>r.x+r.w-.3||nz<r.z+.3||nz>r.z+r.d-.3)break;x=nx;z=nz;L.push([x,z]);}if(L.length>2)vein(r,L,rad,glow);};
  w.anim.push(dt=>{const p=w.game?.player;if(p&&Math.random()<dt*16){const v=pick(w.veins);if(!v.r.fm?.visible)return;const i=1+Math.floor(Math.random()*(v.L.length-1)),a=v.L[i-1],q=v.L[i],l=Math.hypot(a[0]-p.x,a[1]-p.z);if(l<22)w.fx.add(P.GLOW,a[0],(a[2]??.03)+.1,a[1],(q[0]-a[0])*1.2,((q[2]??.03)-(a[2]??.03))*1.2,(q[1]-a[1])*1.2,.85,.13,.05,.5,3.6,.9);}});

  // ---- 1: the quiet bay. Nearly dark, stars through the north windows, bodies everywhere ----
  w.signs.push(['BAY',20,.02,9,15,1.9,'floor'],['HAZ',39.4,.02,0,6,.9,'floor',HP],['BAY',20,6.2,15.55,13,1.7,Math.PI]);
  one('fighter',13,-8,.3);one('fighter',29,9.4,HP);one('tank',23.5,-12.5);one('tank',8,11.5);one('rack',19,13.6,Math.PI);one('coil',35,-11);one('cryo',36.5,11.4);one('pipe',30,-15);one('pipe',1.2,-8);one('pipe',39,8);
  box(34,-4.8,1.1,HP);box(34,-7.1);box(34,-7.1,3.3);box(5.2,-11.4);box(18,7.6,1.1,HP);box(20.5,7.9);hang('container',25,6.2,2);hang('container',12,6.6,3.4);hang('walk',20,6.6,-6);hang('walk',33,6.4,4,HP);
  w.blocks(24.5,-3.4,4,4,0);w.blocks(14,4.4,4,3,0);for(const[x,z,n]of[[9.6,4,1],[10.9,4.3,2],[27.2,4.3,2],[28.4,4.6,1],[22,-7,1],[36,4.6,2]])c(x,z,n);for(const[x,z]of[[16.3,-3.8],[17,-4.4],[26.6,-6.6],[31.4,2.6],[31.9,-2.9],[12,8.6],[37.4,-3.2]])b(x,z);one('ammobox',7,2.9);one('ammobox',30,-9);one('ammobox',22,11.6);
  for(const[x,z]of[[30,0],[24,-10],[36,7]])for(let i=0;i<3;i++)crawl(A,x,z,i*2.1+x,7,.05,.6);vein(A,[[39.8,-2.6,2.6],[39.6,-2.8,1.2],[38.6,-2.4],[36,-1.6],[33,-2],[30,0],[27,1.4],[24,.6]],.09,.9);vein(A,[[39.8,2.7,2.2],[39.5,2.9,.8],[38,2.6],[35,3.1],[32.6,5.6]],.07,.8);
  mark('bay',()=>{for(const[x,z]of[[7,3],[20,-1],[32,2]])w.lampAt(x,z,7.2,0xbfd2e6,.95,11);});mark('bayE',()=>{w.light(3,0,8,0xff7a50,.9);w.light(39,0,8,0x58ff78,1);w.light(16,-16,17,0x9db8e0,2.2);w.light(30,0,6,0x50ff70,.7);w.light(13,13,8,0xff8a50,.5);});w.shafts.push([10,22,-16,-16,8.5,4,13,0x9db8e0]);
  mark('p1',()=>w.lampAt(45,0,3.7,0xbfe0d0,1.1,7));one('ammobox',46,3.2);crawl(c1,41,-3,0,5,.07,1);crawl(c1,49,3,Math.PI,5,.07,1);

  // ---- 2: the repair ward, racks and all ----
  const n0=w.grid.lights.length,sp=new Spot(w,B,{open:'WE',R});ROOMS.ward.build(sp);lit.ward=w.grid.lights.slice(n0);
  for(const p of[...w.props])if(w.roomAt(p.x,p.z)===B&&(p.z<-14.4&&p.x>76&&p.x<93.6||p.z<-9&&p.z>-12&&p.x>78&&p.x<82)){const d=w.chaos.dolls.findIndex(q=>q.p===p);if(d>=0)w.chaos.dolls.splice(d,1);p.alive=false;w.remove(p.c);w.place(p);w.props.splice(w.props.indexOf(p),1);}
  w.blow=[new Blowout(w,B,80,92,-18,-1)];w.signs.push(['HAZ',86,.02,-16.6,12,.9,'floor']);
  for(let i=0;i<7;i++)crawl(B,93,i%2?-3:3,Math.PI+(i-3)*.3,9,.07,1);vein(B,[[93.8,-2.8,2.9],[93.5,-3,1],[92,-3.4],[88,-4],[84,-2.8],[80,-3.4],[76,-2.2]],.11,1.2);vein(B,[[93.8,2.8,2.9],[93.5,3,1],[91,3.6],[87,3],[83,4.2]],.1,1.2);mark('wardE',()=>{w.light(92,0,9,0x58ff78,1.1);w.light(86,-17,8,0xff6a30,.9);w.light(60,0,10,0x38a050,.45);w.light(76,8,10,0x38a050,.45);});
  mark('p2',()=>w.lampAt(99,0,3.7,0xbfe0d0,1,7));one('ammobox',100,-3.2);crawl(c2,95,2.6,0,5,.08,1.2);crawl(c2,103,-3,Math.PI,5,.08,1.2);

  // ---- 3: the furnace. Cold until the burners are lit ----
  w.cold=[];for(const s of[-1,1]){const z0=s>0?10.6:-14.8,z1=z0+4.2;w.pool(F,113,z0,139,z1);const hot=w.scene.children.at(-1),q=w.pools.pop(),crust=new THREE.Mesh(new Geo(.5).box(126,-.02,(z0+z1)/2,26,.1,4.2,0x1b1613,[.1,.9,0]).build(),w.mFloor);crust.receiveShadow=true;w.scene.add(crust);hot.visible=false;w.cold.push({hot,crust,q,on:0});
    w.anim.push(()=>{const C=w.cold[s>0?1:0],v=!!F.fm?.visible;C.hot.visible=v&&C.on>0;C.crust.visible=v&&C.on<1;});
    // a bridge over each pool, and the burners that heat it
    F.g.box(126,.34,s*12.7,3,.12,4.8,0x4a4642,DK,{b:.03});for(let i=0;i<7;i++)F.g.box(124.8+i*.4,.42,s*12.7,.08,.04,4.6,0x8a8378,CH,{b:.008});w.navOpen(124.8,s*12.7-3,127.2,s*12.7+3);w.signs.push(['HAZ',118,.02,s*9.9,8,.9,'floor'],['HAZ',134,.02,s*9.9,8,.9,'floor'],['HOT',126,.02,s*17.2,6,.8,'floor']);}
  w.bridges=[[124.5,127.5]];
  // the furnace mouth in the north wall, and a hood over the middle
  F.g.cyl(126,6.4,-19.2,4.2,4.2,1.6,0x2a2623,DK,{rx:HP,s:30}).ring(126,6.4,-18.3,4,.34,0x7a7268,MT,{s:40});for(let i=0;i<12;i++){const a=i*.5236;F.g.box(126+Math.cos(a)*4.3,6.4+Math.sin(a)*4.3,-18.4,.5,.5,.5,0x80601f,MT,{b:.08});}
  {const g=new Geo(.5).cyl(126,6.4,-18.36,3.7,3.7,.1,0xff8a30,GLOW(3.4),{rx:HP,s:36}),m=new THREE.Mesh(g.build(),w.mHull),g2=new Geo(.5).cyl(126,6.4,-18.37,3.72,3.72,.08,0x120f0d,DK,{rx:HP,s:36}),d=new THREE.Mesh(g2.build(),w.mHull);w.scene.add(m,d);w.mouth={on:0};w.anim.push(dt=>{const v=!!F.fm?.visible;m.visible=v&&w.mouth.on>0;d.visible=v&&!w.mouth.on;if(v&&w.mouth.on&&Math.random()<dt*26){const a=rnd(6.28),q=Math.random()*3;w.fx.add(P.FIRE,126+Math.cos(a)*q,6.4+Math.sin(a)*q,-18,rnd(-.6,.6),rnd(.5,2),rnd(1,4),rnd(.6,1.2),.6,1.6,3.2,3,3,1,-1);}});}
  for(const x of[115,137])F.g.cyl(x,8,-18.6,.8,.8,12,0x6c6660,MT,{s:18}).cyl(x,8,18.6,.8,.8,12,0x6c6660,MT,{s:18});F.g.box(126,10.6,0,30,.7,1.2,0x7a4a1c,MT,{b:.12}).box(126,10.6,-7,30,.5,.8,0x4c4a46,MT,{b:.1}).box(126,10.6,7,30,.5,.8,0x4c4a46,MT,{b:.1});
  // flame grates in the lanes: they fire in turn once the burners are lit
  w.jets=[];for(const[x,z,a]of[[117,-5.6,0],[135,5.6,Math.PI],[117,5.6,Math.PI],[135,-5.6,0]]){F.g.box(x,.5,z,.9,1,.7,0x3a3632,DK,{b:.08}).cyl(x,1,z+Math.cos(a)*.38,.2,.26,.3,0x8a8378,CH,{rx:HP,s:14}).box(x,1.15,z,.94,.12,.74,0xa87a18,MT,{b:.02});w.solid(x-.45,0,z-.35,x+.45,1.2,z+.35,{});for(let i=0;i<9;i++)F.f.box(x,.006,z+Math.cos(a)*(.9+i*.55),1.5,.02,.12,0x151413,[.5,.6,0],{b:.001});w.jets.push({x,z:z+Math.cos(a)*.3,a});}
  // belt along the middle into a press
  {const x0=114,x1=131,y=.5,z=0;S(F,(x0+x1)/2,0,z,x1-x0,y,2.6,0x3a3b3a,undefined,{b:.05});for(const k of[-1,1])F.g.box((x0+x1)/2,y+.06,z+k*1.25,x1-x0,.16,.12,0xa87a18,MT,{b:.03});const sl=new Geo(.9),n=Math.floor((x1-x0)/.6);for(let i=0;i<n;i++)sl.box(-(x1-x0)/2+.3+i*.6,0,0,.5,.05,2.2,0x191a1a,[.1,.9,0],{b:.01});const m=new THREE.Mesh(sl.build(),w.mHull);m.receiveShadow=true;w.scene.add(m);
    const bl=w.belt={x0,x1,z0:z-1.2,z1:z+1.2,y,dx:1,dz:0,v:2.3,feed:1e9,on:false};w.chaos.belt(bl);bl.t=1e9;bl.on=false;w.anim.push(()=>{m.visible=!!F.fm?.visible;m.position.set((x0+x1)/2+((bl.off||0)%.6-.1),y+.02,z);});
    const px=x1-1.4;for(const a of[-1,1])for(const q of[-1,1])F.g.box(px+a*1.5,2.6,z+q*1.75,.4,5.2,.4,0x4c4a46,MT,{b:.06});F.g.box(px,5.4,z,4,.9,4.3,0x4c4a46,MT,{b:.1}).cyl(px,7.6,z,.5,.5,4,0xa8adb0,CH,{s:18});for(const q of[-1,1])w.solid(px-1.7,0,z+q*1.75-.2,px+1.7,5,z+q*1.75+.2,{});
    const hd=new Geo(.9).box(0,.55,0,2.5,1.1,2.3,0x5a5d60,MT,{b:.1}).box(0,.06,0,2.6,.16,2.4,0xa8adb0,CH,{b:.03}).cyl(0,2.2,0,.3,.3,3,0xa8adb0,CH,{s:16});for(let i=0;i<5;i++)hd.box(-.9+i*.45,-.05,0,.12,.14,2.2,0xa8adb0,CH,{b:.02});const hm=new THREE.Mesh(hd.build(),w.mHull);hm.castShadow=true;w.scene.add(hm);hm.position.set(px,3.6,z);w.press={x:px,z,w2:1.25,d2:1.15,y0:y+.1,y1:3.6,m:hm,ez:1,rate:0};w.chaos.press(w.press);w.anim.push(()=>{hm.visible=!!F.fm?.visible;});}
  // three burners to light
  w.burners=[[108.6,-17],[126,18.9],[143.6,-17]].map(([x,z])=>{F.g.cyl(x,2.6,z-Math.sign(z)*0,.6,.75,2.4,0x6c6660,MT,{s:18});const p=w.prop('breaker',x,1.05,z>0?z:z+1,{ry:z>0?Math.PI:0,fixed:true,tint:0xff8a40});p.armor=true;return p;});
  for(const[x,z]of[[107.5,8],[144.5,8],[107.5,-9]])col(x,z,5,0x7c7264);one('tank',110,17.6);one('tank',142,17.4);one('cell',145.6,-9);one('cryo',119,-17.6);one('cryo',133,17.8);one('ammobox',111,-8);one('ammobox',141,8.2);one('ammobox',126,-9);one('ammobox',121,17.6);hang('ladle',112,7,7.4);hang('ladle',140,7,-7.4);hang('ladle',126,7.4,6.6);for(const[x,z,n]of[[109,4.6,2],[110.3,4.9,1],[143,-4.4,2],[142,3.8,1],[106.5,-15,2]])c(x,z,n);for(const[x,z]of[[121,-7.8],[131,7.9],[131.7,8.4],[113,8],[138.6,-8.6]])b(x,z);w.blocks(121,4,4,3,0);w.blocks(128,-4,4,3,0);
  for(let i=0;i<8;i++)crawl(F,147,i%2?-3.2:3.2,Math.PI+(i-3.5)*.28,8,.09,1.2);
  mark('furn',()=>{for(const[x,z]of[[110,0],[126,-4],[126,5],[142,0],[112,-16],[140,16]])w.lampAt(x,z,8,0xdfe4ea,1.15,11);w.light(146,0,9,0x58ff78,1);});mark('fire',()=>{for(const s of[-1,1])for(const x of[116,126,136])w.light(x,s*12.7,11,0xff6a24,3);w.light(126,-15,18,0xff8030,4.2);});
  mark('p3',()=>w.lampAt(153,0,3.7,0xa0f0b0,1,7));one('ammobox',152,3.2);crawl(c3,149,-3,0,5,.1,1.5);crawl(c3,149,3,0,5,.1,1.5);

  // ---- 4: the virus core ----
  const cx=182,cz=0;S(K,cx,0,cz,9,.45,9,0x23292a,undefined,{b:.14});w.solid(cx-1.7,.4,cz-1.7,cx+1.7,3.2,cz+1.7,{});w.grid.fill(cx-1.5,cz-1.5,cx+1.5,cz+1.5,1);K.g.cyl(cx,1.2,cz,1.7,3.1,1.6,0x1d2224,DK,{s:28}).cyl(cx,2.4,cz,1.1,1.6,1.3,0x2c4a22,FLESH,{s:20}).ring(cx,.52,cz,3.9,.08,GREEN,GLOW(1.4),{rx:HP,s:48});
  // what is left of the reactor's cage: broken stumps below, torn ends above
  for(let i=0;i<8;i++){const a=i*.7854+.39,X=Math.cos(a),Z=Math.sin(a),h=[1.3,.8,2,1][i%4],t=[3.6,4.6,2.6,4][i%4];K.g.box(cx+X*6.4,h/2,cz+Z*6.4,.6,h,.9,0x59636a,MT,{ry:-a,b:.08}).box(cx+X*6.4,16-t/2,cz+Z*6.4,.6,t,.9,0x59636a,MT,{ry:-a,b:.08}).box(cx+X*6.4,h+.15,cz+Z*6.4,.3,.5,.3,0x2a2d30,CH,{ry:-a,rz:.5});w.solid(cx+X*6.4-.4,0,cz+Z*6.4-.4,cx+X*6.4+.4,h,cz+Z*6.4+.4,{});}
  const wall=(r,n,y1)=>{for(let i=0;i<n;i++){const side=i%4,u=R(),y=.4+R()*y1,x=side===0?r.x+.2:side===1?r.x+r.w-.2:r.x+2+u*(r.w-4),z=side===2?r.z+.2:side===3?r.z+r.d-.2:r.z+2+u*(r.d-4);if((side<2)&&Math.abs(z)<3.6&&y<5||side>1&&y<5&&(r===K&&Math.abs(x-cx)<9||r===B&&x>78))continue;const q=.5+R()*1.1;r.g.add(lump(q,i).scale(side<2?.35:1,1,side<2?1:.35),x,y,z,SK[i%4],FLESH);for(let n=0;n<4;n++)r.g.ball(x+(side<2?(side?-.3:.3)*q:(R()-.5)*q*1.3),y+(R()-.5)*q*1.3,z+(side<2?(R()-.5)*q*1.3:(side===3?-.3:.3)*q),.05+R()*.12,GREEN,GLOW(1.8),{s:7,t:5});
    const d=1+R()*2.5;r.g.add(gut([0,1,2,3].map(n=>side<2?[x,y-d*n*.6,z+Math.sin(n+i)*.7*n]:[x+Math.sin(n+i)*.7*n,y-d*n*.6,z]).map(p=>[p[0],Math.max(.05,p[1]),p[2]]),.07+R()*.07,16,6,i),0,0,0,SK[(i+1)%4],FLESH);}};
  wall(K,46,11);wall(F,10,5);wall(B,8,4);
  World.G??={};if(!World.G.root)Object.defineProperty(World.G,'root',{value:rootGeo(),writable:true,enumerable:true,configurable:true});
  w.heart=new Heart(w,K,cx,cz);w.roots=[[167,-14],[197,-14],[197,14],[167,14]].map(([x,z])=>{const p=w.prop('root',x,1.5,z,{fixed:true});p.armor=true;p.nm='Root';p.artery=w.heart.artery(x,z);for(let i=0;i<5;i++)crawl(K,x,z,i*1.26,6,.1,1.5);return p;});
  // igniters round the platform for the last job
  for(let i=0;i<4;i++){const a=i*HP+.785;K.g.box(cx+Math.cos(a)*4,.95,cz+Math.sin(a)*4,.5,1,.5,0x80601f,MT,{b:.06,ry:-a}).cyl(cx+Math.cos(a)*3.7,1.6,cz+Math.sin(a)*3.7,.14,.2,.6,0xa8adb0,CH,{s:12,rz:-.7*Math.cos(a),rx:.7*Math.sin(a)});}
  for(let i=0;i<10;i++)crawl(K,cx+Math.cos(i*.628)*4.8,cz+Math.sin(i*.628)*4.8,i*.628,10,.12,1.6);for(const s of[-1,1])w.blow.push(new Blowout(w,K,176,188,s*22,s)),w.signs.push(['HAZ',182,.02,s*20.6,12,.9,'floor']);
  for(const[x,z]of[[163,-19],[163,19],[201,-19],[201,19],[203,0]])col(x,z,7,0x59636a);for(const[x,z,a]of[[172,-19.6,0],[192,19.6,Math.PI],[204,-9,-HP],[204,9,-HP]])one('server',x,z,a);one('coil',171,-7);one('coil',193,7);one('cryo',170.5,7.6);one('cryo',193.5,-7.6);one('cell',164,-9);one('cell',200.4,6.6);one('tank',163.4,10,HP);one('tank',200.6,-6.4,HP);for(const[x,z]of[[166,-5],[166,5],[198,0],[182,-15],[182,15],[175,-18.6],[189,18.6]])one('ammobox',x,z);
  w.blocks(170,-3,5,4,1);w.blocks(192.5,-2,5,4,1);w.blocks(174,-11.5,4,4,0);w.blocks(186,11.5,4,4,0);for(const[x,z,n]of[[178,12.6,2],[186.4,-12.4,2],[165,0.6,1],[199.6,2.8,2]])c(x,z,n);for(const[x,z]of[[177,-9],[187,9],[173.6,13],[190.6,-13],[168.6,2.4],[195.4,-3]])b(x,z);w.loose=[[170,0],[194,0],[182,-13],[182,13]].map(([x,z])=>{w.prop('container',x,8,z,{hang:true,tint:0x43585c});const p=w.props.at(-1);w.cables.push([x,9,z,p]);return p;});
  mark('core',()=>{for(const[x,z]of[[166,0],[198,0],[172,-16],[192,-16],[172,16],[192,16]])w.lampAt(x,z,8,0xcfe6dc,1.9,12);});mark('coreE',()=>{for(const[x,z]of[[cx,-4.6],[cx,4.6],[cx-4.6,0],[cx+4.6,0]])w.light(x,z,14,0x6cff80,1.7);for(const p of w.roots)w.light(p.x+(p.x<cx?1.4:-1.4),p.z+(p.z<0?1.4:-1.4),8,0x58ff78,1.5);});mark('hot',()=>{for(const[x,z]of[[cx-5,-5],[cx+5,5]])w.light(x,z,19,0xff7a2a,3.4);});

  // ---- doors, drops and where the dead lie ----
  const D=(x,l,t)=>w.door(x,0,1,4,l,t);w.gate=[D(40,true,'hangar'),D(50,false,'hall'),D(94,true,'ward'),D(104,false,'hall'),D(148,true,'foundry'),D(158,false,'hall')];
  w.bodies=[[13,-.6,'trooper'],[20,3,'trooper',['faL']],[21.6,-1.6,'hunter'],[25,5.4,'trooper'],[28.6,-1,'reaper'],[16,-7,'trooper',['head']],[23,-5.6,'trooper'],[30,5,'hunter',['faR']],[35,1,'trooper'],[36.6,-1.6,'trooper',['shL','ftL']],[32.4,-10,'hunter'],[9,7.6,'trooper'],[26,11,'trooper',['head']],[33,8.4,'reaper'],[10,-4.6,'trooper',['faL','faR']],[38,5,'trooper']];
  w.drops=[[[8,-3],[18,-10],[30,-5],[36,7],[22,2],[14,10]],[[56,0],[64,1],[72,2],[80,-1],[88,0],[60,-9],[84,9],[76,-12],[67,13],[88,-9]],[[108,-3],[108,13],[118,-8.6],[134,8.6],[144,0],[138,-5],[112,-17.4],[126,8.4],[145,13],[116,17.6]],[[163,-4],[163,5],[174,-15],[190,15],[201,-13],[201,13],[176,17],[188,-17],[196,6],[168,9],[190,-9],[173,9]]];
  w.start={x:3,z:0,yaw:HP};w.load=[{},{},{},{}];
  w.ready=()=>{for(const k of['fire','hot'])for(const l of lit[k])w.grid.set(l,0);};
  w.anim.push(dt=>{w.heart.update(dt);for(const q of w.blow)q.update(dt);});
}
