// What the new scenery does when it goes: racks topple into each other, wheels tear loose and roll, tanks flood the
// floor, water carries electricity, gas bottles take off, belts feed a crusher, ice and geysers.
// A level turns it on with w.chaos=new Chaos(w) before it places anything. Nothing here runs in a room that has gone.
import * as THREE from '../../vendor/three.module.min.js';
import {rnd,pick,clamp} from '../util.js';
import {P} from '../fx.js';
import {U} from '../gfx.js';
import {DEF} from '../kit.js';
import {pose} from '../robots.js';
const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0),S1=new THREE.Vector3(1,1,1),B=new THREE.Matrix4();
const MAXP=8;
export class Chaos{
  constructor(w){this.w=w;this.tops=[];this.rolls=[];this.jets=[];this.arms=[];this.pud=[];this.belts=[];this.presses=[];this.vents=[];this.saws=[];this.dolls=[];this.parties=[];this.wet=null;w.anim.push((dt,t)=>this.update(dt,t));w.dolls=b=>this.draw(b);}
  get G(){return this.w.game;}
  gone(p){return !p.alive||this.w.roomAt(p.x,p.z)?.gone;}
  // first blow that should destroy a thing: true means it is now doing something and dies later
  before(p,f,x,y,z){if(p.busy)return true;if(p.spent)return false;p.hp=Math.max(p.hp,1);f(this,p,x||0,y||0,z||0);return true;}
  finish(p,x=0,y=2,z=0){p.busy=false;p.spent=true;this.w.kill(p,x,y,z);}
  free(p){const w=this.w;w.remove(p.c);w.falling.delete(p);w.smokers.delete(p);p.busy=true;p.hang=false;p.fixed=true;
    for(const q of w.props)if(q!==p&&!q.fixed&&!q.hang&&q.y>p.y&&Math.abs(q.x-p.x)<q.h[0]+p.h[0]&&Math.abs(q.z-p.z)<q.h[2]+p.h[2])w.falling.add(q);}
  base(p){return B.compose(V.set(0,0,0),Q.setFromAxisAngle(UP,p.ry+p.jy),S1);}
  // ---- falling over: hinge on the bottom edge, flatten what is under it, push the next one ----
  topple(p,x,z,fast=0){if(!x&&!z){const a=rnd(6.28);x=Math.sin(a);z=Math.cos(a);}const ax=Math.abs(x)>Math.abs(z),d={p,dx:ax?Math.sign(x):0,dz:ax?0:Math.sign(z),a:0,w:.35+fast,hit:new Set()};
    this.free(p);const hw=ax?p.h[0]:p.h[2],H=p.h[1]*2;d.bx=p.x+d.dx*hw;d.bz=p.z+d.dz*hw;d.by=p.y-p.h[1];d.hw=hw;d.H=H;d.lat=ax?p.h[2]:p.h[0];
    const r=this.w.ray(d.bx+d.dx*.05,Math.min(d.by+1.2,H*.6),d.bz+d.dz*.05,d.dx,0,d.dz,H,c=>c.prop);d.max=r.c&&r.t<H-.2?Math.max(.3,Math.asin(clamp(r.t/H,0,1))):Math.PI/2;d.lean=d.max<1.5;
    d.m0=this.base(p).clone();this.tops.push(d);this.G.sound(({tree:'treeFall',mast:'mastFall',stack:'stackFall',spire:'spireGo'})[p.t]||'rackTip',p,.88);if(p.def.spark)this.w.fx.sparks(p.x,p.y-p.h[1]+.2,p.z,0,.6,0,18,[.5,.8,1],6);}
  tick1(d,dt){const w=this.w,G=this.G,p=d.p;if(this.gone(p))return true;d.w+=dt*(9.5/Math.max(1.6,d.H*.62))*Math.sin(d.a+.06);d.a=Math.min(d.max,d.a+d.w*dt);const s=Math.sin(d.a),c=Math.cos(d.a),t=s/Math.max(c,.02);
    // matrix: move to the hinge, rotate, and put the body back relative to it
    const m=p.mx||(p.mx=new THREE.Matrix4());m.makeTranslation(d.bx,d.by,d.bz).multiply(M.makeRotationAxis(V.set(d.dz,0,-d.dx),d.a)).multiply(M.makeTranslation(-d.dx*d.hw,p.h[1],-d.dz*d.hw)).multiply(d.m0);w.place(p);
    const under=(x,z,r,top)=>{const q=(x-d.bx)*d.dx+(z-d.bz)*d.dz,l=Math.abs((x-d.bx)*d.dz+(z-d.bz)*d.dx);if(q<-r*.5||q>d.H*s+r||l>d.lat+r*.8)return false;return d.by+Math.max(0,q)/t<top;};
    if(d.a>.12){const k=d.w*d.H*.5;for(const e of G.enemies)if(e.alive&&!d.hit.has(e)&&!e.out&&under(e.x,e.z,e.rad,e.y+e.h)){d.hit.add(e);if(e.boss)e.blastHurt(p.def.soft?60:240,e.x-d.dx*2,2,e.z-d.dz*2,0,-4,0);else e.hurt(p.def.soft?70:420,d.dx*40,-6,d.dz*40);}
      const pl=G.player;if(!d.hit.has(pl)&&under(pl.x,pl.z,.35,pl.y+(pl.tilt>.5?.8:1.9))){d.hit.add(pl);pl.hurt(p.def.soft?6:Math.min(30,8+k*3),d.bx,d.bz);pl.vx+=d.dx*5;pl.vz+=d.dz*5;}
      for(const q of[...w.props])if(q!==p&&q.alive&&!q.busy&&!d.hit.has(q)&&q.t!=='lamp'&&!q.hang&&under(q.x-d.dx*(d.dx?q.h[0]:0),q.z-d.dz*(d.dz?q.h[2]:0),Math.min(q.h[0],q.h[2])*.9,q.y+q.h[1])){d.hit.add(q);
        if(q.def.tall&&!q.spent){G.sound('rackHit',q,1.2);w.fx.sparks(q.x-d.dx*q.h[0],q.y+q.h[1]*.5,q.z-d.dz*q.h[2],-d.dx,.6,-d.dz,14);this.topple(q,d.dx,d.dz,d.w*.45);}else w.hurt(q,p.def.soft?20:260,d.dx*4,1,d.dz*4);}}
    if(d.a<d.max)return false;
    // it lands
    const big=Math.min(2,d.H/3);G.sound(p.def.soft?'block':'boom',{x:d.bx+d.dx*d.H*.5,z:d.bz+d.dz*d.H*.5},.35+.35*big);G.sound('land',p,1.2*big);G.shake(p.def.soft?.12:.3*big,p);
    for(let i=0;i<5*big;i++){const q=d.H*s*(i+.5)/(5*big);w.fx.smoke(d.bx+d.dx*q,d.by+.15+c*q,d.bz+d.dz*q,2,1.2,p.def.soft?.2:.34);if(!p.def.soft&&!p.def.ice)w.fx.sparks(d.bx+d.dx*q,d.by+.1,d.bz+d.dz*q,0,.7,0,7);}
    const L=d.H*s*.5;p.x=d.bx+d.dx*L;p.z=d.bz+d.dz*L;
    if(d.lean||!p.def.lies){p.h=[d.dx?Math.max(.4,L):d.lat,Math.max(.4,d.hw,c*d.H*.5),d.dz?Math.max(.4,L):d.lat];p.y=d.by+p.h[1]*.8;if(p.def.fx)p.c.x0=p.x;this.finish(p,d.dx*2,1,d.dz*2);if(p.def.spill)this.spill(d);return true;}
    p.h=[d.dx?d.H/2:d.lat,d.hw,d.dz?d.H/2:d.lat];p.y=d.by+d.hw;if(p.def.soft)p.h=p.h.map((v,i)=>i===1?v*.5:v*.9);p.busy=false;p.spent=true;p.hp=p.def.hp*.5;p.fell=true;w.relink(p);if(p.def.fx==='cans')this.cans(d);if(p.def.spark)w.fx.sparks(p.x,.5,p.z,0,.6,0,26,[.5,.8,1],7);return true;}
  spill(d){const w=this.w;for(let i=0;i<3;i++){const q=.7+i*1.9,x=d.bx+d.dx*q,z=d.bz+d.dz*q;if(!w.roomAt(x,z))continue;const c=w.prop('container',x,1.25+i*.25,z,{ry:d.dx?0:Math.PI/2,tint:[0x8a3a26,0x3c5664,0x8a7434][i],jy:rnd(-.12,.12)});if(c){c.hp=70;w.falling.add(c);}}}
  cans(d){for(let i=0;i<26;i++)this.w.chunk(d.bx+d.dx*rnd(.5,2),.5,d.bz+d.dz*rnd(.5,2),d.dx*rnd(1,6)+rnd(-2,2),rnd(1,4),d.dz*rnd(1,6)+rnd(-2,2),.13,pick([0xc83a26,0x3a7ac8,0xd8a030,0x48a058]),0);}
  // ---- rolling: wheels, drums and boulders ----
  roll(p,x,z,v){let l=Math.hypot(x,z);if(l<.1){const a=rnd(6.28);x=Math.sin(a);z=Math.cos(a);l=1;}this.free(p);const q=this.G.player;if((q.x-p.x)*x+(q.z-p.z)*z>0&&Math.random()<.35){x=-x;z=-z;}
    v=v||(p.t==='turbine'?11:8);this.rolls.push({p,x:x/l,z:z/l,v,r:p.def.wheel,t:p.t==='turbine'?7:5,a:0,vy:0,hit:new Map(),spin:p.t==='turbine'?3:1});this.G.sound(p.t==='turbine'?'turbineGo':'door',p,1.25);if(p.t==='turbine')this.G.say('Turbine loose');}
  tick2(d,dt){const w=this.w,G=this.G,p=d.p,fx=w.fx;if(this.gone(p))return true;d.t-=dt;const n=Math.max(1,Math.ceil(d.v*dt/.4));
    for(let i=0;i<n;i++){const s=d.v*dt/n,h=w.ray(p.x,Math.max(.6,Math.min(1.1,p.y)),p.z,d.x,0,d.z,d.r+s,c=>c.prop||c.door&&!c.on);
      if(h.c&&h.c!=='floor'&&h.c!=='ceil'){const k=2*(d.x*h.nx+d.z*h.nz);d.x-=k*h.nx;d.z-=k*h.nz;const l=Math.hypot(d.x,d.z)||1;d.x/=l;d.z/=l;d.v*=.86;d.hit.clear();G.sound(p.t==='turbine'?'turbineHit':'boom',p,.85);G.shake(.35,p);fx.sparks(p.x-h.nx*-d.r,p.y,p.z,h.nx,.4,h.nz,30,undefined,10);if(!w.roomAt(p.x,p.z))return this.finish(p),true;}else{p.x+=d.x*s;p.z+=d.z*s;}}
    const g=d.r;if(p.y>g+.01){d.vy-=18*dt;p.y=Math.max(g,p.y+d.vy*dt);if(p.y===g){G.sound('land',p,1.5);G.shake(.4,p);d.vy=-d.vy*.25;}}else if(d.vy>0){p.y+=d.vy*dt;d.vy-=18*dt;}
    d.a+=d.v*dt/d.r*d.spin;const yaw=Math.atan2(d.x,d.z),m=p.mx||(p.mx=new THREE.Matrix4());m.makeTranslation(p.x,p.y,p.z).multiply(M.makeRotationY(yaw)).multiply(M.makeRotationX(d.a)).multiply(M.makeRotationZ(Math.sin(d.t*5)*.05));w.place(p);
    const wd=p.def.h[0]+.25,near=(o,r)=>{const X=o.x-p.x,Z=o.z-p.z,f=X*d.x+Z*d.z,s=Math.abs(X*d.z-Z*d.x);return Math.abs(f)<d.r+r&&s<wd+r;};
    for(const e of G.enemies)if(e.alive&&!e.out&&e.y<d.r*2&&!d.hit.has(e)&&near(e,e.rad*.7)){d.hit.set(e,1);if(e.boss)e.blastHurt(p.t==='turbine'?420:180,p.x,1.5,p.z,d.x*20,6,d.z*20);else e.hurt(600,d.x*70,22,d.z*70);d.v*=.97;}
    const pl=G.player;if(!d.hit.has(pl)&&pl.y<d.r*1.6&&near(pl,.3)){d.hit.set(pl,1);pl.hurt(30,p.x,p.z);pl.vx+=d.x*9+d.z*4;pl.vz+=d.z*9-d.x*4;pl.vy=4;}
    for(const q of[...w.props])if(q!==p&&q.alive&&!q.busy&&!q.hang&&q.t!=='lamp'&&q.y-q.h[1]<d.r*1.8&&!d.hit.has(q)&&near(q,Math.min(q.h[0],q.h[2])*.9)){d.hit.set(q,1);if(q.def.tall&&!q.spent)this.topple(q,d.x,d.z,.6);else w.hurt(q,p.t==='turbine'?600:220,d.x*9,4,d.z*9);d.v*=q.def.hp>100?.84:.95;}
    if(p.t==='turbine'){for(let i=0;i<2;i++)fx.sparks(p.x-d.x*.4,.06,p.z-d.z*.4,-d.x,.5,-d.z,2,undefined,11);if(Math.random()<dt*9)G.shake(.12,p);if(Math.random()<dt*5)fx.decal(p.x,.012,p.z,0,1,0,.7,1);}else if(Math.random()<dt*20)fx.smoke(p.x,.15,p.z,1,.8,.3);
    d.v*=1-dt*(p.t==='turbine'?.06:.14);if(d.t>0&&d.v>1.6)return false;p.h=[d.r*.7,d.r*.9,d.r*.7];this.finish(p,d.x*3,2,d.z*3);return true;}
  // ---- gas bottles and kegs take off ----
  jet(p,x,z){this.free(p);const a=Math.atan2(x||rnd(-1,1),z||rnd(-1,1))+rnd(-.5,.5);this.jets.push({p,a,t:rnd(1.6,2.6),u:rnd(.05,.5),v:5,k:rnd(6.28),n:0});this.G.sound('bottleGo',p,1.2);}
  tick3(d,dt){const w=this.w,G=this.G,p=d.p,fx=w.fx;if(this.gone(p))return true;d.t-=dt;d.v=Math.min(17,d.v+dt*22);d.k+=dt;d.a+=Math.sin(d.k*6+p.i)*dt*4.5;const cu=Math.cos(d.u),X=Math.sin(d.a)*cu,Z=Math.cos(d.a)*cu,Y=Math.sin(d.u),s=d.v*dt,h=w.ray(p.x,p.y,p.z,X,Y,Z,s+.35,c=>c.prop===p);let boom=d.t<=0;
    if(h.c){d.n++;G.sound('bonk',p);fx.sparks(p.x,p.y,p.z,h.nx,h.ny,h.nz,14);if(h.c.prop)w.hurt(h.c.prop,40,X*8,2,Z*8);if(d.n>4)boom=true;if(h.ny)d.u=-d.u*.8+h.ny*.15;else d.a=Math.atan2(h.nx,h.nz)+rnd(-.9,.9);}else{p.x+=X*s;p.y=Math.max(.3,p.y+Y*s);p.z+=Z*s;d.u-=dt*.35;if(p.y<.5&&d.u<0)d.u=rnd(.1,.7);}
    const m=p.mx||(p.mx=new THREE.Matrix4());m.makeTranslation(p.x,p.y,p.z).multiply(M.makeRotationY(d.a)).multiply(M.makeRotationX(Math.PI/2-d.u)).multiply(M.makeRotationY(d.k*15));w.place(p);
    const beer=p.t==='keg';for(let i=0;i<2;i++)fx.add(beer?P.SMOKE:P.FIRE,p.x-X*.6,p.y-Y*.6,p.z-Z*.6,-X*6+rnd(-1,1),-Y*6+rnd(-1,1),-Z*6+rnd(-1,1),beer?.7:.35,.1,beer?.45:.35,...(beer?[.8,.62,.3,.5]:[3.4,3.4,3.4,1]),beer?3:0);if(Math.random()<dt*25)fx.smoke(p.x-X*.7,p.y-Y*.7,p.z-Z*.7,1,.5,.4);
    for(const e of G.enemies)if(e.alive&&!e.out&&Math.hypot(e.x-p.x,(e.cy-p.y)*.7,e.z-p.z)<e.rad+.45){boom=true;break;}if(!boom)return false;p.h=[.3,.4,.3];this.finish(p,X*3,2,Z*3);return true;}
  // ---- a repair arm goes berserk ----
  berserk(p){p.busy=true;this.arms.push({p,t:5.5,a:p.ry,v:0,n:0});this.G.sound('hack',p);this.G.say('Repair arm gone mad');}
  tick4(d,dt){const w=this.w,G=this.G,p=d.p,fx=w.fx;if(this.gone(p))return true;d.t-=dt;d.v=Math.min(4.6,d.v+dt*4);d.a+=d.v*dt*(Math.sin(d.t*1.7)>-.7?1:-1.6);const sw=Math.sin(d.t*7)*.1,m=p.mx||(p.mx=new THREE.Matrix4());m.makeTranslation(p.x,p.y,p.z).multiply(M.makeRotationY(d.a)).multiply(M.makeRotationX(sw));w.place(p);
    const X=Math.sin(d.a),Z=Math.cos(d.a),x=p.x+X*.95,z=p.z+Z*.95,y=p.y+.5,dy=-.06+sw*.4,h=w.ray(x,y,z,X,dy,Z,13,c=>c.prop===p),L=h.t;fx.streak(x+X*L/2,y+dy*L/2,z+Z*L/2,X*L,dy*L,Z*L,.035,3,11,16);fx.streak(x+X*L/2,y+dy*L/2,z+Z*L/2,X*L,dy*L,Z*L,.12,.3,1.2,2);
    d.n-=dt;if(d.n<0){d.n=.05;const ex=x+X*L,ey=y+dy*L,ez=z+Z*L;fx.sparks(ex,ey,ez,h.nx,h.ny,h.nz,5,[.7,.9,1],6);if(h.c&&!h.c.prop)fx.decal(ex,ey,ez,h.nx,h.ny,h.nz,.2,0);if(h.c?.prop)w.hurt(h.c.prop,16,X*5,1,Z*5);fx.light(ex,ey,ez,0x80d0ff,20,.08,7);G.sound('sizzle',p,.25);
      const cut=(o,r)=>{const a=o.x-x,b=o.z-z,f=a*X+b*Z;return f>0&&f<L&&Math.abs(a*Z-b*X)<r+.12;};for(const e of G.enemies)if(e.alive&&!e.out&&e.y<2&&cut(e,e.rad)){e.zone=pick(['armL','armR','legL','legR']);e.hurt(24,X*10,3,Z*10);}const q=G.player;if(q.y<.9&&q.tilt<.5&&cut(q,.35)&&!(d.pt>G.time)){d.pt=G.time+.4;q.hurt(9,p.x,p.z);}}
    if(d.t>0)return false;G.explode(p.x,1.2,p.z,3,70,[.4,.8,1]);this.finish(p);return true;}
  // ---- water on the floor ----
  flood(p,R=6.5){const w=this.w,G=this.G,r=w.roomAt(p.x,p.z);if(!r)return;this.pud.push({x:p.x,z:p.z,r:1,R,t:38,on:0,hot:0,seed:rnd(9)});if(this.pud.length>MAXP)this.pud.shift();G.sound('tankBurst',p,1.2);G.shake(.25,p);
    for(let i=0;i<46;i++){const a=rnd(6.28),s=rnd(2,10);w.fx.add(P.SMOKE,p.x,rnd(.2,2.4),p.z,Math.sin(a)*s,rnd(0,3),Math.cos(a)*s,rnd(.5,1.1),.14,.75,.55,.75,.74,.5,8,1.5);}for(let i=0;i<30;i++){const a=rnd(6.28),s=rnd(2,7);w.fx.add(P.SPARK,p.x,rnd(.5,2.4),p.z,Math.sin(a)*s,rnd(1,5),Math.cos(a)*s,rnd(.4,1),.02,.01,1.2,1.9,1.9,1,13);}
    for(const e of G.enemies)if(e.alive&&!e.out&&!e.t.fly){const X=e.x-p.x,Z=e.z-p.z,d=Math.hypot(X,Z)||1;if(d<R){const f=1.2-d/R;e.hurt(22,X/d*60*f,3,Z/d*60*f);e.stun=Math.max(e.stun,1);}}const q=G.player,X=q.x-p.x,Z=q.z-p.z,d=Math.hypot(X,Z)||1;if(d<R){q.vx+=X/d*9*(1-d/R);q.vz+=Z/d*9*(1-d/R);}
    for(const h of G.hz.a)if(h.k==='fire'&&Math.hypot(h.x-p.x,h.z-p.z)<R)h.t=Math.min(h.t,.4);if(!this.wet)this.makeWet();}
  makeWet(){const w=this.w,u=this.wu={pd:{value:Array.from({length:MAXP},()=>new THREE.Vector4())},hot:{value:new Float32Array(MAXP)},t:{value:0},uLG:U.uLG,uLGR:U.uLGR,uRef:U.uRef,uRefM:U.uRefM,uRefK:U.uRefK,uAmb:U.uAmb};
    this.wet=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,vertexShader:'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
      fragmentShader:`varying vec3 p;uniform vec4 pd[${MAXP}];uniform float hot[${MAXP}];uniform float t,uRefK;uniform vec3 uAmb;uniform sampler2D uLG,uRef;uniform vec4 uLGR;uniform mat4 uRefM;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){float m=0.,e=0.;vec2 q=p.xz;float wob=n(q*.7)*.55+n(q*1.9)*.25;for(int i=0;i<${MAXP};i++){if(pd[i].z<=0.)continue;float d=length(q-pd[i].xy)/pd[i].z+wob*.55;float k=smoothstep(1.06,.97,d)*pd[i].w;if(k>m)m=k;e=max(e,k*hot[i]);}if(m<.01)discard;
      vec2 r=vec2(n(q*3.+vec2(t*.9,0.))-.5,n(q*3.3-vec2(0.,t*.8))-.5)*.5+vec2(n(q*9.+t*1.4)-.5,n(q*9.4-t*1.2)-.5)*.16;vec3 V=normalize(cameraPosition-p),N=normalize(vec3(r.x*.22,1.,r.y*.22));float f=.04+.96*pow(1.-max(dot(N,V),0.),4.);
      vec4 lg=texture2D(uLG,(q+r*.5-uLGR.xy)*uLGR.zw);vec3 c=(lg.rgb+uAmb)*(.035+.5*f);if(uRefK>0.){vec4 a=uRefM*vec4(p,1.);c=mix(c,texture2D(uRef,a.xy/a.w*.5+.5+r*.045,1.).rgb*1.1,clamp(f*1.3+.12,0.,.9));}
      float z=n(q*2.+vec2(t*7.,-t*5.)),bo=smoothstep(.06,.0,abs(z-.5))*step(.45,h(floor(vec2(t*14.))+floor(q*.5)));c+=vec3(.5,1.3,3.)*e*(bo*3.+.14);gl_FragColor=vec4(c,m*mix(.55,.93,f));}`}));(w.floors??=w.rooms.map(r=>r.fm)).push(this.wet);this.wet.renderOrder=2;this.wet.frustumCulled=false;w.scene.add(this.wet);}
  inWater(x,z){for(const d of this.pud)if(Math.hypot(x-d.x,z-d.z)<d.r*.82)return d;return null;}
  shockWater(x,z){const seen=new Set(),go=d=>{if(seen.has(d))return;seen.add(d);d.hot=4.5;for(const o of this.pud)if(Math.hypot(o.x-d.x,o.z-d.z)<(o.r+d.r)*.85)go(o);};for(const d of this.pud)if(Math.hypot(x-d.x,z-d.z)<d.r+2.5)go(d);if(seen.size){this.G.say('Live water');this.G.sound('zap',{x,z},1.6);}return seen.size;}
  // ---- effects named in parts.js. Returns true when the normal hazard should not run ----
  hazard(k,p){const w=this.w,G=this.G;switch(k){
    case'arc':this.shockWater(p.x,p.z);return false;
    case'flood':this.flood(p);return true;
    case'glassy':G.sound('bottles',p);for(let i=0;i<8;i++)w.fx.add(P.SMOKE,p.x+rnd(-.8,.8),p.y,p.z,rnd(-1,1),rnd(0,1),rnd(-1,1),.7,.1,.5,.5,.35,.15,.4,4);return true;
    case'limbs':case'cans':for(let i=0;i<14&&k==='limbs';i++)w.chunk(p.x+rnd(-.5,.5),p.y+.3,p.z+rnd(-.4,.4),rnd(-4,4),rnd(2,6),rnd(-4,4),rnd(.18,.4),pick([0x7c8284,0x8a3420,0x4a4d50]),0);return true;
    case'doll':case'pod':{const d=this.dolls.find(q=>q.p===p);if(d)this.break(d);if(k==='pod'){G.sound('podOpen',p);for(let i=0;i<22;i++){const a=rnd(6.28),s=rnd(1,5);w.fx.add(P.SMOKE,p.x,p.y+rnd(-.5,.5),p.z,Math.sin(a)*s,rnd(0,1),Math.cos(a)*s,rnd(1,2),.3,1.3,.6,.76,.84,.4,.4,2);}for(let i=0;i<16;i++)w.chunk(p.x,p.y+rnd(-.5,.8),p.z,rnd(-4,4),rnd(1,4),rnd(-4,4),rnd(.06,.16),0xbfefff,2);if(!d)this.sleeper(p);}return true;}
    case'party':this.parties.push({x:p.x,z:p.z,t:5});G.sound('jukeDie',p);G.sound('disco',p);G.say('Last dance');return true;}
    return false;}
  // the robot inside a storage pod falls out in pieces
  sleeper(p){const G=this.G,r=G.bots.make('trooper');pose(r,{x:p.x,y:p.y-p.h[1]+.2,z:p.z,yaw:rnd(6.28),vx:0,vz:0,tilt:0,tx:0,tz:1,aim:new THREE.Vector3(0,0,1),relaxed:true},0);G.scrap({n:'trooper',r,ice:1},rnd(-2,2),1,rnd(-2,2));}
  // ---- dolls: still robots on racks and tables. Level scripts can wake one with wake(i) ----
  doll(n,p,st){const r=this.G.bots.make(n);this.dolls.push({n,p,r,st,y:st.y});}
  break(d){const i=this.dolls.indexOf(d);if(i<0)return;this.dolls.splice(i,1);this.G.scrap({n:d.n,r:d.r,ice:0},rnd(-2,2),2,rnd(-2,2));}
  wake(d){const i=this.dolls.indexOf(d);if(i<0)return null;this.dolls.splice(i,1);return this.G.spawn(d.n,d.p.x+Math.sin(d.st.yaw)*1.1,d.p.z+Math.cos(d.st.yaw)*1.1,{yaw:d.st.yaw});}
  draw(b){const c=this.G.cam.position;for(const d of this.dolls){if(!d.p.alive||d.p.busy&&d.p.t!=='arm')continue;const q=Math.hypot(d.p.x-c.x,d.p.z-c.z);if(q>34||!this.near(d.p))continue;if(!d.set){d.set=1;pose(d.r,{vx:0,vz:0,tilt:0,tx:0,tz:1,aim:new THREE.Vector3(Math.sin(d.st.yaw),-.5,Math.cos(d.st.yaw)),...d.st},0);if(d.st.lay){const o=d.r.root;o.rotation.order='YXZ';o.rotation.set(-Math.PI/2,d.st.yaw,0);o.position.set(d.st.x,d.st.y,d.st.z);}for(const h of d.st.hide||[])d.r.hide[h]=true;}d.r.far=q>11;b.draw(d.r);}}
  near(p){const r=this.w.roomAt(p.x,p.z);return r&&!r.gone&&r.mesh.visible;}
  // ---- moving belts. They carry whatever stands on them; a press at the end flattens it ----
  belt(b){this.belts.push({on:true,feed:3,t:1,...b});}
  press(o){this.presses.push({k:0,t:rnd(2),rate:1,...o});}
  tick5(dt){const w=this.w,G=this.G,pl=G.player;
    for(const b of this.belts){if(!b.on||w.roomAt((b.x0+b.x1)/2,(b.z0+b.z1)/2)?.gone)continue;const s=b.v*(b.rate?.()??1),X=b.dx*s*dt,Z=b.dz*s*dt,at=(x,z,y)=>x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1&&y<b.y+1.4&&y>b.y-.2;b.off=((b.off||0)+s*dt);
      if(at(pl.x,pl.z,pl.y)){pl.x+=X;pl.z+=Z;w.push(pl,pl.rad,1.8);}for(const e of G.enemies)if(e.alive&&!e.t.fly&&at(e.x,e.z,e.y)){e.x+=X;e.z+=Z;}
      for(const p of[...w.props])if(!p.fixed&&!p.hang&&p.belt&&p.alive){if(at(p.x,p.z,p.y-p.h[1]+.05)){w.remove(p.c);p.x+=X;p.z+=Z;w.relink(p);w.place(p);}else if(p.belt===b){p.belt=null;w.falling.add(p);}}
      b.t-=dt*s;if(b.t<0){b.t=b.feed;const x=b.dx>0?b.x0+1:b.dx<0?b.x1-1:(b.x0+b.x1)/2,z=b.dz>0?b.z0+1:b.dz<0?b.z1-1:(b.z0+b.z1)/2,t=pick(['crate','pallet','small','crate','barrel']),p=w.prop(t,x,b.y+DEF[t].h[1],z,{jy:rnd(-.3,.3),tint:t==='crate'?pick([0x74402c,0x43585c,0x7e6a3c]):0xffffff});if(p){p.belt=b;p.c.nonav=true;}}}
    for(const h of this.presses){if(w.roomAt(h.x,h.z)?.gone){h.m.visible=false;continue;}h.t+=dt*h.rate;const c=h.t%2.6,o=h.k;h.k=c<1.5?Math.max(0,1-c/1.1)*(h.t>2.6?1:0):c<1.9?0:Math.min(1,(c-1.9)/.14);if(c>1.5&&c<1.9&&!h.w){h.w=1;G.sound('tele',h,.55);}if(c<1)h.w=0;h.m.position.y=h.y1+(h.y0-h.y1)*h.k;
      if(o===1&&h.k<1)G.sound('crusherUp',h,.7);
      if(h.k===1&&o<1){G.sound('crusherGo',h,1.4);G.shake(.4,h);w.fx.smoke(h.x,h.y0+.1,h.z,6,1.6,.3);w.fx.sparks(h.x,h.y0+.1,h.z,0,.3,0,24);const in_=(x,z,r)=>Math.abs(x-h.x)<h.w2+r&&Math.abs(z-h.z)<h.d2+r;
        for(const p of[...w.props])if(p.alive&&!p.fixed&&!p.busy&&in_(p.x,p.z,.3)&&p.y<h.y0+2){p.def.boom?w.hurt(p,999,0,2,0):w.kill(p,0,1,0);}for(const e of G.enemies)if(e.alive&&!e.out&&!e.t.fly&&in_(e.x,e.z,e.rad*.3)&&e.y<h.y0+2)e.boss?e.blastHurt(300,h.x,3,h.z,0,-4,0):e.hurt(900,0,0,0);if(in_(pl.x,pl.z,0)&&pl.y<h.y0+1.6){pl.hurt(45,h.x+.1,h.z);pl.vx+=(h.ex||0)*12;pl.vz+=(h.ez||8);}}}}
  // ---- geysers: a hiss, then everything above goes up ----
  geyser(x,z,T=7){this.vents.push({x,z,T,t:rnd(1,T),r:1.5,on:0});}
  tick6(dt){const w=this.w,G=this.G,fx=w.fx,pl=G.player;for(const v of this.vents){v.t-=dt;const far=Math.hypot(v.x-pl.x,v.z-pl.z)>45;if(v.t<1&&v.t+dt>=1&&!far)G.sound('geyser',v);if(v.t<1.3&&!far&&Math.random()<dt*40)fx.add(P.SMOKE,v.x+rnd(-.5,.5),.1,v.z+rnd(-.5,.5),rnd(-.3,.3),rnd(1,3),rnd(-.3,.3),rnd(.8,1.6),.2,.9,.7,.78,.84,.35);if(v.t>0)continue;
      if(!v.on){v.on=1;G.sound('vent',v,.8);G.sound('boom',v,.4);G.shake(.3,v);fx.add(P.RING,v.x,.1,v.z,0,0,0,.5,.5,4,1,1.4,1.7,.8);for(let i=0;i<14;i++)w.chunk(v.x+rnd(-.6,.6),.2,v.z+rnd(-.6,.6),rnd(-4,4),rnd(8,15),rnd(-4,4),rnd(.1,.3),0xcfeaf5,2);}
      if(!far)for(let i=0;i<4;i++)fx.add(P.SMOKE,v.x+rnd(-.5,.5),rnd(0,1),v.z+rnd(-.5,.5),rnd(-1.3,1.3),rnd(13,21),rnd(-1.3,1.3),rnd(.7,1.4),.35,2,.76,.84,.9,.5,9,.6);
      const in_=(o,r)=>Math.hypot(o.x-v.x,o.z-v.z)<v.r+r&&o.y<1;for(const e of G.enemies)if(e.alive&&!e.out&&!e.t.fly&&!e.boss&&!e.drop&&!e.com&&in_(e,e.rad*.4)){e.alert();e.drop=true;e.vy=e.t.smash?10:16;e.y+=.3;e.fell=e.t.smash?2.5:6;e.flail=true;}if(in_(pl,.2)&&pl.vy<5){pl.vy=13;pl.y+=.1;}
      for(const p of[...w.props])if(!p.fixed&&!p.hang&&p.alive&&in_(p,.3)&&!w.falling.has(p)){p.vy=12;w.falling.add(p);}if(v.t<-1.1){v.t=v.T*rnd(.8,1.2);v.on=0;}}}
  // ---- blades that rise out of slots in the floor ----
  saw(o){this.saws.push({t:rnd(5),k:0,r:1,...o});}
  tick7(dt){const w=this.w,G=this.G,fx=w.fx;for(const s of this.saws){if(w.roomAt(s.x,s.z)?.gone){s.m.visible=false;continue;}s.t+=dt;const c=s.t%7,up=c>2.5;s.k=clamp(s.k+(up?dt*2.4:-dt*1.6),0,1);const u=(Math.sin(s.t*.9+s.ph)*.5)*s.L*s.k;s.px=s.x+(s.ax?u:0);s.pz=s.z+(s.ax?0:u);s.m.position.set(s.px,-s.r*1.05+s.k*s.r*1.15,s.pz);s.m.rotation.z-=dt*26;s.m.visible=s.k>0;if(c>1.7&&c<2.5&&Math.random()<dt*30)fx.sparks(s.x+rnd(-.5,.5)*(s.ax?s.L:.1),.05,s.z+rnd(-.5,.5)*(s.ax?.1:s.L),0,1,0,2);if(up&&!s.h){s.h=1;G.sound('saw',s);}if(!up)s.h=0;if(s.k<.5)continue;if(Math.random()<dt*14)fx.sparks(s.px,.05,s.pz,s.ax?1:0,.6,s.ax?0:1,4,undefined,9);
      const in_=(o,r)=>{const a=o.x-s.px,b=o.z-s.pz;return Math.abs(s.ax?a:b)<s.r+r*.5&&Math.abs(s.ax?b:a)<r+.1&&o.y<s.r*.8;};for(const e of G.enemies)if(e.alive&&!e.out&&!e.t.fly&&in_(e,e.rad)){if(e.zT>G.time)continue;e.zT=G.time+.25;e.zone=pick(['legL','legR']);e.hurt(90,rnd(-20,20),10,rnd(-20,20));fx.sparks(s.px,.8,s.pz,0,1,0,20,undefined,9);G.sound('saw',s);}const p=G.player;if(in_(p,.35)&&!(s.pt>G.time)){s.pt=G.time+.6;p.hurt(18,s.px,s.pz);const q=s.ax?Math.sign(p.z-s.pz)||1:Math.sign(p.x-s.px)||1;s.ax?p.vz+=q*8:p.vx+=q*8;}}}
  update(dt,t){if(!this.G?.player||!dt)return;const G=this.G,run=(a,f)=>{for(let i=a.length-1;i>=0;i--)if(f.call(this,a[i],dt))a.splice(i,1);};
    run(this.tops,this.tick1);run(this.rolls,this.tick2);run(this.jets,this.tick3);run(this.arms,this.tick4);if(this.belts.length||this.presses.length)this.tick5(dt);if(this.vents.length)this.tick6(dt);if(this.saws.length)this.tick7(dt);
    for(let i=this.parties.length-1;i>=0;i--){const q=this.parties[i];q.t-=dt;for(const e of G.enemies)if(e.alive&&!e.out&&!e.com&&!e.held&&!e.boss&&Math.hypot(e.x-q.x,e.z-q.z)<13)e.groove=.2;if(Math.random()<dt*12)this.w.fx.light(q.x+rnd(-3,3),2.5,q.z+rnd(-3,3),pick([0xff40a0,0x40d0ff,0xffc040,0x60ff80]),60,.25,12);if(q.t<0)this.parties.splice(i,1);}
    if(this.pud.length){const u=this.wu;if(u){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;u.t.value=t;for(let i=0;i<MAXP;i++){const d=this.pud[i],q=u.pd.value[i];if(!d||this.w.roomAt(d.x,d.z)?.gone){q.z=0;continue;}d.t-=dt;d.r+=(d.R-d.r)*Math.min(1,dt*2.2);d.hot=Math.max(0,d.hot-dt);q.set(d.x,d.z,d.r*1.25,clamp(d.t/6,0,1));u.hot.value[i]=clamp(d.hot,0,1);x0=Math.min(x0,d.x-d.R*1.3);x1=Math.max(x1,d.x+d.R*1.3);z0=Math.min(z0,d.z-d.R*1.3);z1=Math.max(z1,d.z+d.R*1.3);
          if(d.hot>0){if(Math.random()<dt*16){const a=rnd(6.28),r=Math.sqrt(Math.random())*d.r*.75,b=a+rnd(-1,1);this.w.fx.bolt(d.x+Math.sin(a)*r,.08,d.z+Math.cos(a)*r,d.x+Math.sin(b)*r,.1,d.z+Math.cos(b)*r);this.w.fx.light(d.x+Math.sin(a)*r,.6,d.z+Math.cos(a)*r,0x80b0ff,40,.1,9);}for(const e of G.enemies)if(e.alive&&!e.out&&!e.t.fly&&!e.com&&e.y<.4&&Math.hypot(e.x-d.x,e.z-d.z)<d.r*.85){if(!(e.zT>G.time)){e.zT=G.time+.4;e.zap=e.boss?.3:1;e.hurt(e.boss?40:26,0,0,0);}}const p=G.player;if(p.alive&&p.y<.3&&Math.hypot(p.x-d.x,p.z-d.z)<d.r*.8&&!(d.pt>G.time)){d.pt=G.time+.6;p.hurt(7,d.x,d.z);}}}
        if(this.wet&&x1>x0){this.wet.position.set((x0+x1)/2,.014,(z0+z1)/2);this.wet.scale.set(x1-x0,1,z1-z0);}for(let i=this.pud.length-1;i>=0;i--)if(this.pud[i].t<=0)this.pud.splice(i,1);}}if(this.wet)this.wet.visible=this.wet.userData.on=this.pud.length>0;}
}
