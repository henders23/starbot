// A chase through space. The ship stays where it is and the player is carried towards it, while wreckage, drums of fuel
// and rings of engine wash stream past. Built for Break-in; any mission with world.ship can use it.
//   const c=new Chase(G,{from:-3000,to:-180,y:30,z:0,threat:3});   then c.update(dt) every tick; c.over is set on arrival
// Everything moves with the same wind as the player (bullets, enemies, camera), so a fight works at any speed.
import * as THREE from '../vendor/three.module.min.js';
import {Geo} from './geo.js';
import {clamp,damp,rnd,pick,seeded} from './util.js';
import {U} from './gfx.js';
import {P} from './fx.js';
const HP=Math.PI/2,MT=[.45,.5,0],DK=[.7,.5,0],GL=g=>[0,.5,g],O=new THREE.Object3D(),C=new THREE.Color();
const plate=()=>{const R=seeded(5),g=new Geo(.35).box(0,0,0,2,.16,1.3,0x8a9094,MT,{b:.03}).box(.2,.14,0,1.5,.14,.12,0x3a3f43,DK).box(-.5,.14,0,.12,.14,1.1,0x3a3f43,DK);for(let i=0;i<7;i++)g.box(-.95+R()*1.9,(R()-.5)*.2,(R()<.5?-1:1)*(.55+R()*.2),.3+R()*.4,.1,.3+R()*.3,[0x6c4030,0x3a3f43,0x8a9094][i%3],MT,{b:.02,ry:R()*3,rz:R()-.5});return g.build();};
const truss=()=>{const g=new Geo(.35);for(const[y,z]of[[-.3,-.3],[-.3,.3],[.3,-.3],[.3,.3]])g.box(0,y,z,2.4,.1,.1,0x8a6a44,MT,{b:.02});for(let i=0;i<5;i++)g.box(-1.1+i*.55,0,.3,.07,.8,.07,0x6a6e70,MT,{rz:i%2?.7:-.7,b:.01}).box(-1.1+i*.55,0,-.3,.07,.8,.07,0x6a6e70,MT,{rz:i%2?-.7:.7,b:.01}).box(-1.1+i*.55,.3,0,.07,.07,.6,0x6a6e70,MT,{b:.01});return g.box(1.15,.1,0,.3,.7,.9,0x3a3f43,DK,{b:.04,rz:.3}).build();};
const crate=()=>{const g=new Geo(.35).box(0,0,0,1.9,.95,.95,0x7a4a34,MT,{b:.04});for(let i=0;i<7;i++)g.box(-.8+i*.27,0,0,.09,1.02,1.02,0x5c3626,MT,{b:.015});return g.box(.97,0,0,.06,.8,.8,0x3a3f43,DK).box(.99,.2,.2,.05,.1,.2,0xff5a28,GL(3)).build();};
const drum=()=>{const g=new Geo(.35).cyl(0,0,0,.62,.62,1.9,0x8a2a18,MT,{rz:HP,s:18});for(const x of[-.7,0,.7])g.ring(x,0,0,.63,.06,0x3a3f43,DK,{ry:HP,s:20});return g.cyl(.99,0,0,.34,.34,.12,0xffa030,GL(6),{rz:HP,s:14}).cyl(-.99,0,0,.34,.34,.12,0xffa030,GL(6),{rz:HP,s:14}).box(0,.62,0,1.2,.05,.2,0xffb040,GL(4)).build();};

export class Chase{
  constructor(G,o){this.G=G;this.o=o;const W=G.world,low=G.g.qn==='low';this.v=o.v||24;this.surge=0;this.rings=0;this.hits=0;this.t=0;this.gun=5;this.flak=[];this.nf=6;this.over=false;this.stop=1;
    this.kinds=[[plate(),low?54:90],[truss(),low?30:50],[crate(),low?26:44],[drum(),14]].map(([g,n],k)=>{const m=new THREE.InstancedMesh(g,W.mProp,n);m.frustumCulled=false;m.castShadow=false;W.scene.add(m);return{m,k};});
    this.b=[];for(const{m,k}of this.kinds)for(let i=0;i<m.count;i++){const b={k,i,m,q:new THREE.Quaternion(),ax:new THREE.Vector3()};this.b.push(b);this.put(b,o.from+rnd(60,760));m.setColorAt(i,C.set(k===3?0xffffff:pick([0xffffff,0xb8b0a4,0x9aa4ac,0xd0b8a0])));}
    // rings of engine wash: fly through one for a burst of speed
    const tg=new THREE.TorusGeometry(8,.28,8,44).rotateY(HP);this.tm=new THREE.InstancedMesh(tg,new THREE.MeshBasicMaterial({transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}),16);this.tm.frustumCulled=false;W.scene.add(this.tm);
    const R=seeded(o.seed||3),a=R()*6,span=o.to-o.from-420;this.gates=Array.from({length:16},(_,i)=>{const f=i/15;return{x:o.from+190+span*f,y:o.y+Math.sin(a+i*.85)*(14+f*14),z:o.z+Math.cos(a*1.7+i*.63)*(18+f*16),a:1};});
    this.trail=0;G.space.adrift=true;this.wind=G.space.wind=new THREE.Vector3();}
  // give a piece of wreckage a fresh place ahead. Half of it comes straight down the player's path
  put(b,x){const p=this.G.player,o=this.o,on=Math.random()<.55,r=on?rnd(3,42):rnd(30,170),a=rnd(6.28),near=this.t>0;b.x=x;b.y=(near&&on?p.y:o.y)+Math.sin(a)*r;b.z=(near&&on?p.z:o.z)+Math.cos(a)*r;b.s=b.k===3?rnd(1.5,2.1):rnd(.8,2.6)*(Math.random()<.14?2.6:1);if(b.k<2&&!on)b.s*=1.7;b.r=b.s*(b.k===1?.85:b.k===3?1.05:.95);b.vx=-rnd(26,54);b.vy=rnd(-2,2);b.vz=rnd(-2,2);b.ax.set(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize();b.w=rnd(.2,1.6)/Math.max(1,b.s*.5);b.q.setFromAxisAngle(b.ax,rnd(6.28));b.hp=b.k===3?30:60*b.s;b.on=true;b.by=false;}
  burst(b,ix=0){const G=this.G,W=G.world;b.on=false;if(b.k===3){G.space.blast(b.x,b.y,b.z,13);for(const q of this.b)if(q.on&&q!==b&&Math.hypot(q.x-b.x,q.y-b.y,q.z-b.z)<15+q.r){if(q.k===3)G.dly.push({t:rnd(.06,.2),f:()=>q.on&&this.burst(q)});else this.burst(q);}for(const e of G.enemies)if(e.alive&&Math.hypot(e.x-b.x,e.y-b.y,e.z-b.z)<18)e.hurt(300,0,6,0);this.boom=(this.boom||0)+1;return;}
    for(let i=0;i<Math.min(16,5+b.s*4);i++){const q=W.chunk(b.x+rnd(-1,1)*b.s,b.y+rnd(-.6,.6)*b.s,b.z+rnd(-1,1)*b.s,this.wind.x*.8+ix+rnd(-9,9),rnd(-8,8),rnd(-9,9),rnd(.15,.5)*Math.min(3,b.s),pick([0x6a6e70,0x5c3626,0x3a3f43]),i%2);q.l=rnd(2,4);}G.fx.sparks(b.x,b.y,b.z,0,0,0,18,[1,.7,.35],14);}
  get left(){return Math.max(0,this.o.to-this.G.player.x);}
  get done(){return clamp(1-this.left/(this.o.to-this.o.from),0,1);}
  update(dt){const G=this.G,p=G.player,fx=G.fx,sc=G.space,o=this.o;this.t+=dt;const near=this.left<230||this.over;if(this.left<=0&&!this.over){this.over=true;sc.adrift=false;}
    // speed: a steady pull, more in the wash, and it fades to nothing beside the ship
    this.surge=damp(this.surge,0,.55,dt);this.stop=damp(this.stop,this.over?0:near?.62:1,this.over?1.7:1.2,dt);const V=(this.v+this.surge)*this.stop;this.wind.set(V,0,0);if(this.stop<.02&&this.over){this.end();return;}
    const dx=V*dt;G.camP.x+=dx;for(const s of G.shots)s.x+=dx;for(const e of G.enemies)if(e.void)e.x+=dx;for(const n of G.nades)n.x+=dx;
    U.uFog.value.w=.00034+(1-this.stop)*.0008;
    // keep to the lane
    const yy=p.y-o.y,zz=p.z-o.z,far=Math.hypot(yy,zz);if(far>95){p.vy-=yy/far*42*dt;p.vz-=zz/far*42*dt;}if(p.x<o.from-40)p.vx+=40*dt;
    // wreckage
    const shots=G.shots.filter(s=>s.mine),rel=V+p.vx;
    for(const b of this.b){if(!b.on){if(near||this.over){O.scale.setScalar(0);O.updateMatrix();b.m.setMatrixAt(b.i,O.matrix);continue;}this.put(b,p.x+rnd(480,820));}
      b.x+=b.vx*this.stop*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;const X=b.x-p.x,Y=b.y-p.y-1,Z=b.z-p.z;if(X<-70||b.x>o.to-60){if(near)b.on=false;else this.put(b,Math.min(o.to-70,p.x+rnd(480,820)));if(b.x-p.x<90){b.on=false;}}
      const reach=b.r+.9,step=Math.abs(b.vx-rel)*dt;
      if(b.on&&X<reach+step&&X>-reach&&Y*Y+Z*Z<reach*reach&&p.alive){this.hits++;const f=Math.min(1,.4+b.s*.25);p.hurt(b.k===3?4:5+5*f,b.x,b.z);p.vy-=Y/reach*16;p.vz-=Z/reach*16;this.surge*=.25;G.shake(.7*f);G.sound('hullHit');G.freeze(.06);this.burst(b,-10);}
      else if(b.on&&!b.by&&X<2&&X>-20&&Y*Y+Z*Z<(b.r+6)**2){b.by=true;if(rel>45&&Math.random()<.5){G.sound('debrisBy',b,.8);G.shake(.1);}}
      if(b.on&&X>0&&X<230)for(const s of shots){const sx=b.x-s.x,sy=b.y-s.y,sz=b.z-s.z,m=clamp(-(sx*s.dx+sy*s.dy+sz*s.dz),0,s.v*dt+1.5),r=b.r+.5;if((sx+s.dx*m)**2+(sy+s.dy*m)**2+(sz+s.dz*m)**2<r*r){b.hp-=s.rocket?300:s.dmg;s.t=9;if(s.rocket)sc.blast(s.x,s.y,s.z,8);fx.sparks(s.x,s.y,s.z,-1,0,0,4,undefined,8);G.hitMark?.();if(b.hp<=0){this.burst(b);break;}}}
      if(b.k===3&&b.on&&X<260&&Math.random()<dt*9)fx.add(P.GLOW,b.x,b.y,b.z,b.vx,0,0,.25,b.s*1.8,.4,1.6,.55,.14);
      b.q.premultiply(Q.setFromAxisAngle(b.ax,b.w*dt));O.position.set(b.x,b.y,b.z);O.quaternion.copy(b.q);O.scale.setScalar(b.on?b.s:0);O.updateMatrix();b.m.setMatrixAt(b.i,O.matrix);}
    for(const{m}of this.kinds)m.instanceMatrix.needsUpdate=true;
    // the rings
    this.gates.forEach((g,i)=>{const X=g.x-p.x;if(g.a===1&&X<1&&X>-Math.max(3,rel*dt*1.5)){if(Math.hypot(g.y-p.y-1,g.z-p.z)<9.2){g.a=.99;this.rings++;this.surge=Math.min(74,this.surge+34);sc.bc=0;G.kick=.8;G.shake(.25);G.sound('thrustGo');G.sound('comboUp',null,.5,1+this.rings%3);p.focus=Math.min(1,p.focus+.08);for(let k=0;k<22;k++){const a=k/22*6.28;fx.add(P.SPARK,g.x,g.y+Math.sin(a)*8,g.z+Math.cos(a)*8,V+30,Math.sin(a)*6,Math.cos(a)*6,.7,.14,.05,1.5,5,9);}}else if(X<-2)g.a=.98;}
      if(g.a<1&&g.a!==.98)g.a=Math.max(0,g.a-dt*2.4);if(g.a===.98)g.a=.5;const k=g.a===1?1:g.a,s=g.a===1?1+.03*Math.sin(this.t*5+i):1+(1-k)*.9;O.position.set(g.x,g.y,g.z);O.quaternion.identity();O.scale.setScalar(X<-60?0:s);O.updateMatrix();this.tm.setMatrixAt(i,O.matrix);const f=k*clamp(1.2-X/900,.12,1)*clamp((X+30)/30,0,1);this.tm.setColorAt(i,C.setRGB(.25*f,1.3*f,2.6*f));});this.tm.instanceMatrix.needsUpdate=true;this.tm.instanceColor.needsUpdate=true;
    // dust that shows the speed
    if(!this.over)for(let n=rel*dt*.9*(G.g.qn==='low'?.6:1);n>0;n--)if(n>1||Math.random()<n){const a=rnd(6.28),r=rnd(4,46);fx.add(P.SPARK,p.x+rnd(50,130),p.y+Math.sin(a)*r,p.z+Math.cos(a)*r,-rel*.55-10,0,0,rnd(.5,1),.035,.03,1.3,1.6,2.1,.7);}
    if(!this.over)this.fire(dt,V);}
  // tail guns: bursts of heavy tracer, and shells that bloom where you were heading
  fire(dt,V){const G=this.G,p=G.player,fx=G.fx,sc=G.space,o=this.o,d=this.left,th=o.threat||3;if(!p.alive||d>o.range||d<150||G.cin)return;
    if((this.gun-=dt)<0){this.gun=rnd(2,3.4)/G.diff.agg;const z=o.z+pick([-60,-30,30,60]),y=o.y+rnd(-20,10);this.n=6+th;this.gs=0;this.gz=z;this.gy=y;G.sound('bigGunFar',null,.7);}
    if(this.n>0&&(this.gs-=dt)<0){this.gs=.1;this.n--;const D=240,T=D/150,s=5.5,x=p.x+D,y=p.y+(this.gy-p.y)*Math.min(.6,D/(d+1)),z=p.z+(this.gz-p.z)*Math.min(.6,D/(d+1)),tx=p.x+p.vx*T*.4,ty=p.y+1+p.vy*T*.6+rnd(-s,s),tz=p.z+p.vz*T*.6+rnd(-s,s),l=Math.hypot(tx-x,ty-y,tz-z);G.shot({x,y,z,dx:(tx-x)/l,dy:(ty-y)/l,dz:(tz-z)/l,v:150,dmg:7,mine:false,col:[1,.22,.08],len:9,push:1});}
    if((this.nf-=dt)<0){this.nf=rnd(2.6,4.6)/G.diff.agg;const T=1.25;this.flak.push({x:p.x+(p.vx)*T*.7+rnd(-4,10),y:p.y+p.vy*T+rnd(-7,7),z:p.z+p.vz*T+rnd(-7,7),t:T});G.sound('tele',null,.5);}
    for(let i=this.flak.length-1;i>=0;i--){const f=this.flak[i];f.x+=V*dt;f.t-=dt;const k=f.t/1.25;fx.add(P.GLOW,f.x,f.y,f.z,V,0,0,.06,3.4-k*2,3.4-k*2,4,.7*k,.1);for(let n=0;n<5;n++){const a=n*1.2566+this.t*3;fx.add(P.SPARK,f.x,f.y+Math.sin(a)*9*k,f.z+Math.cos(a)*9*k,V,Math.cos(a)*2,-Math.sin(a)*2,.07,.1,.08,8,1.2,.2);}if(f.t<=0){this.flak.splice(i,1);sc.blast(f.x,f.y,f.z,8.5);G.sound('flak',f);}}}
  end(){if(this.gone)return;this.gone=true;this.over=true;const sc=this.G.space;sc.wind=null;sc.adrift=false;for(const{m}of this.kinds)m.visible=false;this.tm.visible=false;}}
const Q=new THREE.Quaternion();
