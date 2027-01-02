// Walking machines the size of buildings: a body on any number of two-bone legs whose feet stay planted until they step.
//   const g=new Giant(w,{L1:24,L2:30,body:mesh,hips:[[x,y,z],...],thigh:geo,shin:geo,foot:geo,mat,footH:[4.5,1.8,4.5]})
//   g.base.set(x,y,z)                       where the body should be; it eases there, and sways as it walks
//   g.step(i,x,z,{T,lift,land(leg)})        leg i lifts, hangs over the spot, and slams down. Its leg bones follow by themselves
//   g.update(dt)                            once a frame
// The legs and feet are solid: the player can hide behind them and bullets stop on them. Nothing here knows about a mission.
// Limb shapes run from y=0 (the joint nearer the body) to y=L1 or y=L2, with +z facing the way the knee bends.
import * as THREE from '../vendor/three.module.min.js';
import {clamp,damp,rnd,pick} from './util.js';
import {P} from './fx.js';
const A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3(),X=new THREE.Vector3(),Y=new THREE.Vector3(),Z=new THREE.Vector3(),E=new THREE.Euler();
const bone=(m,from,to,pole)=>{Y.copy(to).sub(from).normalize();Z.copy(pole).addScaledVector(Y,-pole.dot(Y)).normalize();X.crossVectors(Y,Z);m.matrix.makeBasis(X,Y,Z).setPosition(from);m.matrixWorldNeedsUpdate=true;};

export class Giant{
  constructor(w,o){Object.assign(this,{w,o,t:0,base:new THREE.Vector3(),pos:new THREE.Vector3(),yaw:o.yaw||0,pitch:0,roll:0,sway:new THREE.Vector2(),jolt:0,loose:[],soft:1.1});
    this.group=new THREE.Group();w.scene.add(this.group);this.body=o.body;this.body.matrixAutoUpdate=false;this.group.add(this.body);
    const mk=g=>{const m=new THREE.Mesh(g,o.mat);m.matrixAutoUpdate=false;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;this.group.add(m);return m;};
    this.legs=o.hips.map((h,i)=>({i,hip:new THREE.Vector3(...h),H:new THREE.Vector3(),K:new THREE.Vector3(),F:new THREE.Vector3(),yaw:0,up:o.up??.9,thigh:mk(o.thigh),shin:mk(o.shin),foot:mk(o.foot),step:null,cols:[],ok:true}));
    (w.off||=[]).push(()=>{for(const g of[o.thigh,o.shin,o.foot])g.dispose();});}
  plant(i,x,z,y=0){const l=this.legs[i];l.F.set(x,y,z);l.step=null;}
  // T seconds in all: up, a pause over the spot, then down hard
  step(i,x,z,o={}){const l=this.legs[i];l.step={x0:l.F.x,y0:l.F.y,z0:l.F.z,x,z,y:o.y||0,t:0,T:o.T||2.4,lift:o.lift??16,land:o.land,hold:o.hold??.78};return l;}
  get busy(){return this.legs.some(l=>l.step);}
  update(dt){this.t+=dt;const o=this.o,g=this.pos;this.jolt=damp(this.jolt,0,3,dt);
    let lean=0,tip=0;for(const l of this.legs){const s=l.step;if(!s)continue;s.t+=dt;const k=clamp(s.t/s.T,0,1),q=s.hold,m=clamp(k/(q*.85),0,1),e=m*m*(3-2*m);l.F.x=s.x0+(s.x-s.x0)*e;l.F.z=s.z0+(s.z-s.z0)*e;
      const up=Math.sin(Math.min(1,k/(q*.6))*Math.PI/2),dn=k>q?((k-q)/(1-q))**2:0;l.F.y=(s.y0+(s.y-s.y0)*e)+s.lift*up*(1-dn);lean-=Math.sign(l.hip.z)*up*(1-dn);tip+=Math.sign(l.hip.x)*up*(1-dn);
      if(k>=1){l.F.set(s.x,s.y,s.z);l.step=null;this.jolt=1;s.land?.(l);}}
    this.sway.x=damp(this.sway.x,tip,2,dt);this.sway.y=damp(this.sway.y,lean,2,dt);
    g.x=damp(g.x,this.base.x,this.soft,dt);g.y=damp(g.y,this.base.y,this.soft,dt);g.z=damp(g.z,this.base.z,this.soft,dt);
    this.pose();for(const d of[...this.loose])this.fall(d,dt);}
  pose(){const o=this.o,g=this.pos,b=this.body.matrix;const y=g.y+Math.sin(this.t*.9)*.25*(o.breath??1)-Math.sin(Math.min(1,1-this.jolt)*Math.PI)*.9*(this.jolt>.02?1:0);
    b.makeRotationFromEuler(E.set(this.roll+this.sway.y*.035,this.yaw,this.pitch+this.sway.x*.03,'YXZ')).setPosition(g.x,y,g.z);this.body.matrixWorldNeedsUpdate=true;
    for(const l of this.legs){if(l.off)continue;const H=l.H.copy(l.hip).applyMatrix4(b),F=A.copy(l.F);F.y+=o.footH[1]*2;B.copy(F).sub(H);let d=B.length();const mx=(o.L1+o.L2)*.995;B.divideScalar(d||1);if(d>mx){d=mx;if(!l.step){F.copy(H).addScaledVector(B,d);}}
      const a=clamp((o.L1*o.L1-o.L2*o.L2+d*d)/(2*d),-o.L1,o.L1),h=Math.sqrt(Math.max(0,o.L1*o.L1-a*a));
      // knees bend up and away from the body
      C.set(l.hip.x*(l.out??.6),0,l.hip.z).normalize().applyAxisAngle(Y.set(0,1,0),this.yaw);C.y=l.up;const pole=C;X.copy(pole).addScaledVector(B,-pole.dot(B)).normalize();l.K.copy(H).addScaledVector(B,a).addScaledVector(X,h);const pl=l.pole||(l.pole=new THREE.Vector3());pl.copy(C);const ft=l.T||(l.T=new THREE.Vector3());ft.copy(F);
      bone(l.thigh,H,l.K,pl);bone(l.shin,l.K,ft,pl);l.foot.matrix.makeRotationFromEuler(E.set(l.rx||0,l.yaw,l.rz||0,'YXZ')).setPosition(ft.x,ft.y-o.footH[1]*2,ft.z);l.foot.matrixWorldNeedsUpdate=true;this.solids(l);}
    this.onPose?.();}
  // boxes that follow the foot and the shin
  solids(l){if(this.ghost)return;const w=this.w,f=this.o.footH,n=this.o.shinN??5,r=this.o.shinR??1.9;let c=l.cols;const put=(i,x,y,z,a,b,e,o)=>{const q=c[i];if(q&&Math.abs(q.cx-x)+Math.abs(q.cy-y)+Math.abs(q.cz-z)<.06)return;if(q)w.remove(q);else c[i]={giant:this,leg:l,...o};Object.assign(c[i],{cx:x,cy:y,cz:z,x0:x-a,x1:x+a,y0:y-b,y1:y+b,z0:z-e,z1:z+e,on:true});w.link(c[i],1);};
    const yb=l.T.y-f[1]*2;put(0,l.T.x,yb+f[1],l.T.z,f[0],f[1],f[2]);for(let i=0;i<n;i++){const k=(i+.5)/n,x=l.T.x+(l.K.x-l.T.x)*k,y=l.T.y+(l.K.y-l.T.y)*k,z=l.T.z+(l.K.z-l.T.z)*k;put(i+1,x,y,z,r,Math.abs(l.K.y-l.T.y)/n/2+.2,r);}}
  unsolid(){this.ghost=true;for(const l of this.legs){for(const c of l.cols)this.w.remove(c);l.cols=[];}}
  solidAgain(){this.ghost=false;}
  // ---- plates and wreckage that come off it ----
  drop(mesh,v,o={}){this.w.scene.attach?.(mesh);mesh.matrixAutoUpdate=true;this.loose.push({m:mesh,v,w:new THREE.Vector3(rnd(-2,2),rnd(-2,2),rnd(-2,2)),r:o.r||.5,l:o.l||14,hit:o.hit});}
  fall(d,dt){const m=d.m,G=this.w.game;if(d.rest){if((d.l-=dt)<0){m.removeFromParent();this.loose.splice(this.loose.indexOf(d),1);}return;}d.v.y-=18*dt;m.position.addScaledVector(d.v,dt);E.set(d.w.x*dt,d.w.y*dt,d.w.z*dt);m.quaternion.premultiply(Q.setFromEuler(E));
    if(m.position.y<d.r&&d.v.y<0){m.position.y=d.r;if(d.v.y<-4){G.sound('bonk',m.position,1.4);G.shake(.3,m.position);G.fx.smoke(m.position.x,.3,m.position.z,8,d.r*2,.3);G.fx.sparks(m.position.x,.3,m.position.z,0,.6,0,16);d.hit?.(m.position);}d.v.y*=-.28;d.v.x*=.55;d.v.z*=.55;d.w.multiplyScalar(.5);if(Math.abs(d.v.y)<1)d.rest=true;}}
}
const Q=new THREE.Quaternion();

// A part of a giant worth shooting: armour first, then the joint under it. It counts as scenery, so every weapon and
// explosion already hurts it. o: {n: name, h: half sizes, armour, hp, plates:[meshes], core: mesh, bare(t), dead(t), hit(t)}
// Set its place every frame with at(x,y,z).
export class Weak{
  constructor(G,o){Object.assign(this,{G,o,n:o.n,h:o.h,x:0,y:-50,z:0,t:'weak',alive:true,fixed:true,flash:0,open:!o.armour});const k=o.raw?1:{easy:.75,normal:1,hard:1.3}[G.opt.diff]||1;this.arm=this.armMax=(o.armour||0)*k;this.hp=this.max=o.hp*k;
    this.def={hp:o.hp,pts:o.pts??900000,deb:0,h:o.h,big:1};this.c={x0:0,y0:-60,z0:0,x1:1,y1:-59,z1:1,prop:this,nonav:true,on:false};this.plates=o.plates||[];this.np=this.plates.length;G.world.props.push(this);}
  // how much of it is left, armour and joint together
  get left(){return this.alive?(this.arm+this.hp)/(this.armMax+this.max):0;}
  at(x,y,z){if(!this.alive||Math.abs(x-this.x)+Math.abs(y-this.y)+Math.abs(z-this.z)<.05&&this.c.on)return;const W=this.G.world,h=this.h,c=this.c;W.remove(c);this.x=x;this.y=y;this.z=z;Object.assign(c,{x0:x-h[0],x1:x+h[0],y0:y-h[1],y1:y+h[1],z0:z-h[2],z1:z+h[2],on:true});W.link(c,1);}
  hurt(d,ix,iy,iz){if(!this.alive||this.off)return;const G=this.G,fx=G.fx,h=this.h,a=()=>[this.x+rnd(-1,1)*h[0],this.y+rnd(-1,1)*h[1],this.z+rnd(-1,1)*h[2]];this.flash=1;
    if(!this.open){this.arm-=d;if(Math.random()<.4)fx.sparks(...a(),0,.3,0,5,[1,.75,.4],8);const want=Math.ceil(this.np*Math.max(0,this.arm)/this.armMax);while(this.plates.length>want){const m=this.plates.pop();this.o.shed?.(m,this);fx.blast(...a(),2.2);G.sound('limbOff',this);G.shake(.35,this);}
      if(this.arm<=0){this.open=true;G.sound('podBreak',this,1.3);G.freeze(.06);this.o.bare?.(this);}this.o.hit?.(this);return;}
    this.hp-=d;if(Math.random()<.6)fx.sparks(...a(),0,.4,0,7,[1,.5,.15],9);this.o.hit?.(this);if(this.hp<=0)this.kill();}
  kill(){if(!this.alive)return;this.alive=false;const G=this.G,W=G.world;W.remove(this.c);const i=W.props.indexOf(this);if(i>=0)W.props.splice(i,1);W.damage+=this.def.pts;G.explode(this.x,this.y,this.z,8,120,[1,.5,.14],null,true);this.o.dead?.(this);}
  smoke(dt){this.flash=Math.max(0,this.flash-dt*8);if(!this.open&&this.alive)return;const fx=this.G.fx,k=this.alive?1-this.hp/this.max:1;if(Math.random()<dt*(3+k*14)){const x=this.x+rnd(-1,1)*this.h[0],y=this.y+rnd(-1,1)*this.h[1],z=this.z+rnd(-1,1)*this.h[2];fx.sparks(x,y,z,0,.6,0,4,[1,.6,.25],7);if(k>.3){fx.add(P.SMOKE,x,y,z,rnd(-.6,.6),rnd(1.5,3),rnd(-.6,.6),2.2,.8,3,.06,.055,.05,.55);fx.fire(x,y,z,1.4,1,2.4);}}}
}
