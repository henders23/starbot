// Crowds: hundreds of robots drawn in a handful of draw calls. Legs, arms, heads and eyes move in the shader, so a robot standing in the
// crowd costs next to nothing. The ones that come close to the player are swapped for real enemies, and the swap cannot be seen.
//
//   const C=new Crowd(G,{max:220,mix:{trooper:3,hunter:1}})     kinds can be any two-legged robot with a detailed model (js/skins.js)
//   C.add(x,z,{yaw,kind,y})                                    one robot, standing. Returns it; set .to=[x,z] to have it walk there, .face=yaw for where it then looks
//   C.update(dt)  in the mission's update,  C.present()  in the mission's present,  C.dispose()  in its dispose
//   C.turn(x,z,speed)      everyone snaps round to look at a spot, in a wave spreading out from it, and their eyes light up
//   C.mob=true             they run at the player, hit, shoot, and become real enemies when near (up to C.cap enemies at once)
//   C.cheer=0..1           arms in the air, for the stands of an arena or a street running from a monster (C.flee={x,z} runs them away from a spot)
//   C.blast(x,y,z,r,dmg)   hurts them. G.explode, the shockwave and the punch already do this while a crowd exists; so do the player's bullets
//   new Crowd(G,{friend:true})   your own side: nothing hurts them and your bullets pass. m.fast=4.5 makes one run to its .to
//   C.suck={x,y,z}         out of the airlock: everyone is dragged to that spot, and past it
//   C.live, C.dead         how many stand, how many fell.   C.onKill(member)   called for each
// Cost on this machine's counter: 200 standing robots are about 300,000 triangles, in 2 draw calls per kind. Floor reflections (medium and up) leave them out.
import * as THREE from '../vendor/three.module.min.js';
import {clamp,damp,rnd,pick,angDiff} from './util.js';
import {uber} from './gfx.js';
import {pose} from './robots.js';
import {SKIN,RIM} from './skins.js';
import {P} from './fx.js';

const ID={thL:1,shL:2,ftL:2,thR:3,shR:4,ftR:4,uaL:5,faL:5,uaR:6,faR:6,head:7,torso:8},V=new THREE.Vector3(),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Q2=new THREE.Quaternion(),S=new THREE.Vector3(),E=new THREE.Euler(),A={x:0,z:0,d:0};
const JOINTS=`attribute float aId;attribute vec4 iA,iB;uniform vec2 uJ[4];varying float vEy;
  void crot(inout vec3 p,inout vec3 n,vec2 o,float a){float c=cos(a),s=sin(a);p.yz-=o;p.yz=vec2(p.y*c-p.z*s,p.y*s+p.z*c)+o;n.yz=vec2(n.y*c-n.z*s,n.y*s+n.z*c);}
  void crowd(inout vec3 p,inout vec3 n){float r=iA.y,w=iA.x+(aId==3.||aId==4.||aId==6.?3.1416:0.);
    if(aId>.5&&aId<4.5){if(aId==2.||aId==4.)crot(p,n,uJ[1],r*(.2+1.25*max(0.,cos(w))));crot(p,n,uJ[0],-r*(.12+.72*sin(w)));}
    else if(aId>4.5){
      if(aId<6.5)crot(p,n,uJ[2],r*.55*sin(w)-iA.w*(2.3+.5*sin(iA.x*.9+aId*2.)));
      if(aId==7.){float c=cos(iA.z),s=sin(iA.z);p.z-=uJ[3].y;p.xz=vec2(p.x*c+p.z*s,p.z*c-p.x*s);p.z+=uJ[3].y;n.xz=vec2(n.x*c+n.z*s,n.z*c-n.x*s);}
      crot(p,n,uJ[0],r*.3+iB.y);}
    p.y+=abs(cos(iA.x))*.07*r;}`;

// merge a posed robot into one geometry; each vertex remembers which limb it is on
function bake(G,n,cell){
  const r=G.bots.make(n);pose(r,{x:0,y:0,z:0,yaw:0,vx:0,vz:0,aim:new THREE.Vector3(0,-.05,1),relaxed:true},0);r.root.updateMatrixWorld(true);
  const p=[],nr=[],uv=[],id=[],ix=[],N=new THREE.Matrix3();let hand=null;
  const put=(g,mx,k,fix)=>{const a=g.attributes.position,b=g.attributes.normal,c=g.attributes.uv,o=p.length/3,I=g.index;N.getNormalMatrix(mx);const map=new Map(),at=new Int32Array(a.count);
    for(let i=0;i<a.count;i++){V.fromBufferAttribute(a,i);
      // thin out: vertices in the same small cell, facing the same way, become one
      if(cell&&!fix){const s=cell,key=[Math.round(V.x/s),Math.round(V.y/s),Math.round(V.z/s),b.getZ(i)>0,cell<.06&&(c.getX(i)*9|0)+99*(c.getY(i)*9|0)].join();const q=map.get(key);if(q!==undefined){at[i]=q;continue;}map.set(key,p.length/3);}
      at[i]=p.length/3;V.applyMatrix4(mx);p.push(V.x,V.y,V.z);V.fromBufferAttribute(b,i).applyMatrix3(N).normalize();nr.push(V.x,V.y,V.z);if(fix)uv.push(...fix);else uv.push(c.getX(i),c.getY(i));id.push(k);}
    for(let i=0;i<I.count;i+=3){const x=at[I.getX(i)],y=at[I.getX(i+1)],z=at[I.getX(i+2)];if(x!==y&&y!==z&&x!==z)ix.push(x,y,z);}};
  const F=SKIN[n].far;for(const j in F)if(r.o[j]&&!j.startsWith('x_')){put(F[j],r.o[j].matrixWorld,ID[j]||0);if(j==='faR')hand=[F[j].attributes.uv.getX(0),F[j].attributes.uv.getY(0)];}
  // a plain rifle in the right hand, coloured from the forearm
  if(r.o.gun&&hand)for(const[w,h,d,y,z]of[[.06,.11,.62,0,.16],[.035,.035,.34,.02,.6],[.05,.2,.08,-.12,.1]])put(new THREE.BoxGeometry(w,h,d).translate(0,y,z),r.o.gun.matrixWorld,6,hand);
  const g=new THREE.BufferGeometry(),f=(a,k)=>new THREE.Float32BufferAttribute(a,k);g.setAttribute('position',f(p,3));g.setAttribute('normal',f(nr,3));g.setAttribute('uv',f(uv,2));g.setAttribute('aId',f(id,1));g.setAttribute('aPl',f(new Float32Array(id.length),1));g.setIndex(ix);
  const J=j=>{V.setFromMatrixPosition(r.o[j].matrixWorld);return new THREE.Vector2(V.y,V.z);};return{g,J:[J('thL'),J('shL'),J('uaL'),J('head')]};}
// models are baked once and kept
const BAKED={};
function baked(G,n){return BAKED[n]??=(()=>{const a=bake(G,n,.045),b=bake(G,n,.13);return{near:a.g,far:b.g,J:a.J};})();}
function skin(n,J,rim=RIM.foe){const s=SKIN[n].mat,m=uber({map:s.map,rough:s.roughnessMap,normal:s.normalMap},{rim:true,skin:7,u:{uDmg:{value:0},uPl:{value:new Float32Array(8)},uRim:{value:new THREE.Vector4(...rim)},uJ:{value:J}},mat:{vertexColors:false,color:s.color}}),f=m.onBeforeCompile;
  m.onBeforeCompile=q=>{f(q);q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\n'+JOINTS).replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nvec3 cP=position;crowd(cP,objectNormal);vEy=iB.x;').replace('#include <begin_vertex>','vec3 transformed=cP;');
    q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nvarying float vEy;').replace('mrp.r*7.0*','mrp.r*7.0*vEy*');};
  m.customProgramCacheKey=()=>'crowd'+(m.normalMap?1:0);return m;}

let R=null;const DISC=()=>new THREE.CircleGeometry(.55,14).rotateX(-Math.PI/2);
export class Crowd{
  constructor(G,o={}){this.G=G;this.friend=!!o.friend;this.W=G.world;this.max=o.max||200;this.mix=o.mix||{trooper:1};this.hp=o.hp||38;this.cap=o.cap??14;this.reach=o.reach??13;this.a=[];this.cheer=0;this.eye=.35;this.live=this.dead=0;this.k={};this.t=0;this.shT=1;this.wkT=0;this.grid=new Map();
    for(const n in this.mix){const b=baked(G,n),m=skin(n,b.J,o.friend?[.05,.2,.12,.08]:RIM.foe),L=['near','far'].map(l=>{const g=new THREE.InstancedBufferGeometry();g.index=b[l].index;for(const k in b[l].attributes)g.setAttribute(k,b[l].attributes[k]);const q=new THREE.InstancedMesh(g,m,this.max);g.setAttribute('iA',new THREE.InstancedBufferAttribute(new Float32Array(this.max*4),4).setUsage(THREE.DynamicDrawUsage));g.setAttribute('iB',new THREE.InstancedBufferAttribute(new Float32Array(this.max*4),4).setUsage(THREE.DynamicDrawUsage));
        q.setColorAt(0,new THREE.Color(1,1,1));q.instanceMatrix.setUsage(THREE.DynamicDrawUsage);q.frustumCulled=false;q.receiveShadow=true;q.layers.set(2);q.count=0;this.W.scene.add(q);return q;});this.k[n]=L;}
    const d=this.disc=new THREE.InstancedMesh(DISC(),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.42,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),this.max);d.frustumCulled=false;d.count=0;d.renderOrder=1;this.W.scene.add(d);
    // a point of light on every face, so that two hundred eyes read from across a hall
    const e=this.eyes=new THREE.Points(new THREE.BufferGeometry(),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{h:{value:500}},vertexShader:'uniform float h;attribute float k;varying float a;void main(){a=k;vec4 m=modelViewMatrix*vec4(position,1.);m.z+=.16;gl_Position=projectionMatrix*m;gl_PointSize=clamp(h*.2*(.7+k*.3)/-m.z,2.,46.);}',fragmentShader:'varying float a;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;float s=(1.-r);gl_FragColor=vec4((vec3(3.,.22,.06)*s*s*s+vec3(4.,2.6,1.6)*smoothstep(.1,0.,r))*a,1.);}'}));
    for(const[n,k]of[['position',3],['k',1]])e.geometry.setAttribute(n,new THREE.BufferAttribute(new Float32Array(this.max*k),k).setUsage(THREE.DynamicDrawUsage));e.frustumCulled=false;e.renderOrder=7;this.W.scene.add(e);
    G.cam.layers.enable(2);// floor reflections have their own camera, which leaves the bodies out and keeps the eyes
    if(!this.friend)this.hook();}
  get enemies(){let n=0;for(const e of this.G.enemies)if(e.alive)n++;return n;}
  kind(){let s=0;for(const k in this.mix)s+=this.mix[k];s*=Math.random();for(const k in this.mix)if((s-=this.mix[k])<=0)return k;return Object.keys(this.mix)[0];}
  add(x,z,o={}){if(this.a.length>=this.max)return null;const m={x,z,y:o.y||0,yaw:o.yaw??rnd(6.28),kind:o.kind||this.kind(),vx:0,vy:0,vz:0,ph:rnd(6.28),run:0,look:0,lookTo:0,lt:rnd(3),eye:null,s:rnd(.97,1.06),tone:rnd(.95,1.5),hp:this.hp*this.G.diff.hp,n:Math.random()*8|0,cd:rnd(1,2),sp:rnd(4.3,5.9),ch:rnd(.6,1.1),stag:0,...o};this.a.push(m);this.live++;return m;}
  // ---- hooks: the game's own explosions, shockwave and punches reach the crowd for as long as it exists ----
  hook(){const G=this.G,C=this;G.crowd?.unhook();G.crowd=this;
    this.hooks={explode(x,y,z,r,d,...q){Object.getPrototypeOf(G).explode.call(G,x,y,z,r,d,...q);C.blast(x,y,z,r,d);},
      shockwave(x,y,z){Object.getPrototypeOf(G).shockwave.call(G,x,y,z);C.blast(x,y+.5,z,9,90);},
      punch(p){Object.getPrototypeOf(G).punch.call(G,p);const X=Math.sin(p.yaw),Z=Math.cos(p.yaw);for(const m of[...C.a]){const dx=m.x-p.x,dz=m.z-p.z,d=Math.hypot(dx,dz)||1;if(d<2.6&&(dx*X+dz*Z)/d>.45)C.hurt(m,85*p.mod.dmg,X*60,16,Z*60);}}};Object.assign(G,this.hooks);}
  unhook(){for(const k in this.hooks)if(this.G[k]===this.hooks[k])delete this.G[k];if(this.G.crowd===this)this.G.crowd=null;}
  dispose(){this.unhook();}
  clear(){this.a.length=0;this.live=0;}
  // ---- damage ----
  hurt(m,d,ix=0,iy=0,iz=0,how){if(m.gone||this.friend)return;m.hp-=d;m.hit=1;if(m.hp<=0)return this.kill(m,ix,iy,iz,how);m.vx+=ix*.05;m.vz+=iz*.05;m.stag=.25;}
  blast(x,y,z,r,dmg){for(const m of[...this.a]){const dx=m.x-x,dy=m.y+1-y,dz=m.z-z,d=Math.hypot(dx,dy,dz)||.01;if(d<r+.4){const f=clamp(1.15-d/(r+.4),0,1);this.hurt(m,dmg*f,dx/d*42*f,9*f,dz/d*42*f);}}}
  remove(m){m.gone=true;const i=this.a.indexOf(m);if(i>=0){this.a[i]=this.a[this.a.length-1];this.a.pop();}this.live--;}
  // hand one over to the game as a real enemy
  wake(m,o={}){const G=this.G;this.remove(m);const e=new(G.cls?.[m.kind]||G.Enemy)(G,m.kind,m.x,m.z,{yaw:m.yaw,...o});e.y=m.y;e.vx=m.vx;e.vz=m.vz;G.enemies.push(e);return e;}
  kill(m,ix,iy,iz,how){const G=this.G;if(m.gone)return;this.dead++;this.onKill?.(m);if(!how&&(this.full=(this.full||0)+1)<5&&G.enemies.length<(G.g.qn==='low'?15:22)){const e=this.wake(m);e.hp=1;e.draw(0);G.kill(e,ix,iy,iz);return;}
    // too many at once for the full treatment: straight to pieces
    this.remove(m);const d=(this.dum??={})[m.kind]??=new G.Enemy(G,m.kind,0,0,{});Object.assign(d,{x:m.x,y:m.y,z:m.z,yaw:m.yaw,vx:0,vz:0});d.draw(0);const s=G.stats;s.kills++;G.combo++;G.comboT=3.4;s.bestCombo=Math.max(s.bestCombo,G.combo);
    if(this.full<12)G.scrap(d,ix*.14,Math.max(2,iy*.3),iz*.14);else G.pieces(d,['torso','head','uaL','thR'],ix*.14,4,iz*.14);G.fx.sparks(m.x,m.y+1,m.z,0,.5,0,7,[1,.65,.25],7);if(Math.random()<.4)G.fx.smoke(m.x,m.y+.8,m.z,1,1,.1);G.sound('break',m,.7);if(Math.random()<.14)G.drop(m.x,m.z,G.player.hp<50?'hp':'ammo',.5);}
  // the player's bullets against the crowd, one step ahead of the bullet
  shots(dt){const G=this.G,S=G.shots;for(let i=S.length-1;i>=0;i--){const s=S[i];if(!s.mine||s.noCrowd)continue;const back=s.cw?0:s.v*s.t+.6,L=s.v*dt*1.05;s.cw=1;let b=null,bk=L;
      for(const m of this.a){const X=m.x-s.x,Z=m.z-s.z,k=X*s.dx+Z*s.dz,h=s.dx*s.dx+s.dz*s.dz||1e-4,t=clamp(k/h,-back,L);if(t>bk)continue;const ex=X-s.dx*t,ez=Z-s.dz*t;if(ex*ex+ez*ez>.24)continue;const y=s.y+s.dy*t-m.y;if(y<.1||y>2.1)continue;if(s.saw?.has(m))continue;bk=t;b=m;}
      if(!b)continue;if(bk>.3&&this.W.ray(s.x,s.y,s.z,s.dx,s.dy,s.dz,bk).t<bk-.01)continue;const x=s.x+s.dx*bk,y=s.y+s.dy*bk,z=s.z+s.dz*bk;
      if(s.sp){s.x=x;s.y=y;s.z=z;G.ars.land(s);S.splice(i,1);continue;}if(s.rocket){S.splice(i,1);G.explode(x-s.dx*.2,y,z-s.dz*.2,s.rocket,s.dmg);continue;}
      const head=y-b.y>1.66;G.fx.sparks(x,y,z,-s.dx,.2,-s.dz,head?10:5);if(!s.free){G.stats.hits++;G.hitMark(false,head);G.sound(head?'head':'hit');}this.hurt(b,s.dmg*(head?2.1:1),s.dx*s.push*5,s.dy*s.push*3+2,s.dz*s.push*5);
      if(s.saw){s.saw.add(b);G.sound('saw',s,.6);if(--s.bounce>0)continue;}S.splice(i,1);}
    if(G.ars.rail!==this.railF){const f=G.ars.rail,C=this;if(!Object.hasOwn(G.ars,'rail'))G.ars.rail=this.railF=function(p,o,d,dmg){const q=G.world.ray(o.x,o.y,o.z,d.x,d.y,d.z,70,c=>c.prop).t;f.call(G.ars,p,o,d,dmg);let n=0;for(const m of[...C.a]){const X=m.x-o.x,Z=m.z-o.z,t=X*d.x+Z*d.z;if(t<0||t>q||Math.hypot(X-d.x*t,Z-d.z*t)>.55||Math.abs(o.y+d.y*t-m.y-1)>1.1)continue;C.hurt(m,dmg,d.x*80,14,d.z*80);n++;}if(n)G.hitMark();if(n>2)G.say(n+' with one shot');};}}
  // everyone looks at a spot, in a wave spreading out from it
  turn(x,z,speed=26){for(const m of this.a){m.to=null;m.snap={t:Math.hypot(m.x-x,m.z-z)/speed+rnd(.12),x,z};}}
  update(dt){const G=this.G,W=this.W,p=G.player,D=G.diff;this.t+=dt;this.full=0;this.tick=(this.tick||0)+1;if(!this.friend)this.shots(dt);
    const g=this.grid;g.clear();for(const m of this.a){const k=(m.x/1.5|0)*4096+(m.z/1.5|0);m.nx=g.get(k);g.set(k,m);}
    for(const w of G.ars.wells)for(const m of[...this.a]){const dx=w.x-m.x,dz=w.z-m.z,d=Math.hypot(dx,dz);if(d<11){m.vx+=dx/d*dt*60/(1+d*.2);m.vz+=dz/d*dt*60/(1+d*.2);m.stag=.3;if(d<1.3){this.remove(m);this.dead++;this.onKill?.(m);G.stats.kills++;G.combo++;G.comboT=3.4;}}}
    if(this.tick%12===0)for(const h of G.hz.a)if(h.k==='fire')for(const m of[...this.a])if(Math.hypot(m.x-h.x,m.z-h.z)<h.r)this.hurt(m,16,0,0,0);
    const suck=this.suck;let near=0,ring=0;
    for(let i=this.a.length-1;i>=0;i--){const m=this.a[i];if(!m)continue;m.hit=Math.max(0,(m.hit||0)-dt*8);
      if(suck){m.air=(m.air||0)+dt;if(m.air>(m.hold??=rnd(.1,1.6)+Math.hypot(m.x-suck.x,m.z-suck.z)*.022)){const dx=suck.x-m.x,dy=suck.y-m.y,dz=suck.z-m.z,d=Math.hypot(dx,dy,dz)||1,f=m.out?0:46;if(m.x>suck.x-3)m.out=1;m.vx+=(m.out?30:dx/d*f)*dt;m.vy+=m.out?0:(dy/d*f+4)*dt;m.vz+=dz/d*f*dt*(m.out?0:1);m.x+=m.vx*dt;m.y=Math.max(0,m.y+m.vy*dt);m.z+=m.vz*dt;m.roll=(m.roll||0)+dt*(3+m.ch*3);m.run=1;m.ph+=dt*17;m.wave=1;if(m.x>suck.x+260)this.remove(m);}else{m.run=.25;m.lean=-.35;m.ph+=dt*9;m.yaw+=clamp(angDiff(Math.atan2(suck.x-m.x,suck.z-m.z)+Math.PI,m.yaw),-dt*6,dt*6);}continue;}
      const dx=p.x-m.x,dz=p.z-m.z,d=Math.hypot(dx,dz)||.01;let wx=0,wz=0,sp=0;
      if(m.stag>0)m.stag-=dt;
      if(m.snap){m.snap.t-=dt;if(m.snap.t<=0){const w=Math.atan2(m.snap.x-m.x,m.snap.z-m.z),k=angDiff(w,m.yaw);m.yaw+=clamp(k,-dt*11,dt*11);m.eye=damp(m.eye??this.eye,2.4,14,dt);m.look=m.lookTo=0;}}
      else if(this.mob&&!(m.stag>0)){m.eye??=2;m.snap=null;
        if(d<1.9){m.cd-=dt;if(m.cd<.25)m.wave=1;if(m.cd<0){m.cd=rnd(1.1,2);if(p.alive&&p.y<2.2){p.hurt(4,m.x,m.z);G.sound('swish',m);}}}
        else{if((this.tick+m.n)%8===0||m.wx===undefined){if(d<4)m.wx=dx/d,m.wz=dz/d;else{W.toward(m.x,m.z,A);if(A.x||A.z){m.wx=A.x;m.wz=A.z;}else{m.wx=dx/d;m.wz=dz/d;}}}wx=m.wx;wz=m.wz;sp=m.sp*D.sp;}
        // four at a time get within reach; the others close a ring and wait their turn, so the player can still be seen
        if(d<5.2&&++ring>4){const k=d<4?-1:d<4.8?.15:1,t=m.n%2?.5:-.5;wx=dx/d*k-dz/d*t;wz=dz/d*k+dx/d*t;sp=m.sp*.7;if(d<4.8&&Math.hypot(m.vx,m.vz)<1.5)m.yaw+=clamp(angDiff(Math.atan2(dx,dz),m.yaw),-dt*6,dt*6);}
        if(d<this.reach)near++;}
      else if(this.flee){const ex=m.x-this.flee.x,ez=m.z-this.flee.z,e=Math.hypot(ex,ez)||1;wx=ex/e;wz=ez/e;sp=m.sp;}
      else if(m.to){const ex=m.to[0]-m.x,ez=m.to[1]-m.z,e=Math.hypot(ex,ez);if(e<.5){m.to=null;}else{wx=ex/e;wz=ez/e;sp=Math.min((m.fast||1.9)*m.ch,e*2);}}
      else if(m.face!==undefined)m.yaw+=clamp(angDiff(m.face,m.yaw),-dt*3,dt*3);
      if(sp||Math.abs(m.vx)+Math.abs(m.vz)>.05||m.stag>0){
        // keep apart
        let ax=0,az=0;const ci=m.x/1.5|0,cj=m.z/1.5|0;for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)for(let o=g.get((ci+u)*4096+cj+v);o;o=o.nx)if(o!==m){const ex=m.x-o.x,ez=m.z-o.z,q=ex*ex+ez*ez;if(q<1.1&&q>1e-5){const l=Math.sqrt(q);ax+=ex/l*(1.05-l);az+=ez/l*(1.05-l);}}
        const k=m.stag>0?3:6;m.vx=damp(m.vx,wx*sp+ax*4,k,dt);m.vz=damp(m.vz,wz*sp+az*4,k,dt);m.x+=m.vx*dt;m.z+=m.vz*dt;if((this.tick+m.n)%2===0){W.push(m,.4,1.9);m.gy=W.ground(m.x,m.z,.2,m.y+.66);}
        const v=Math.hypot(m.vx,m.vz);m.y=damp(m.y,m.gy||0,14,dt);m.run=damp(m.run,clamp(v/4.6,0,1.15),9,dt);m.ph+=dt*v*(v<2.4?3.3:2.45);if(v>.4&&!m.snap)m.yaw+=clamp(angDiff(Math.atan2(m.vx,m.vz),m.yaw),-dt*8,dt*8);}
      else m.run=damp(m.run,0,9,dt);
      if(!this.mob&&!m.snap){m.lt-=dt;if(m.lt<0){m.lt=rnd(1.2,5);m.lookTo=m.stare?clamp(angDiff(Math.atan2(m.stare.x-m.x,m.stare.z-m.z),m.yaw),-1.2,1.2):rnd(-.9,.9);}}else m.lookTo=0;
      m.look=damp(m.look,m.lookTo,5,dt);m.ar=damp(m.ar||0,Math.max(this.cheer*m.ch,m.wave||0),12,dt);if(!suck)m.wave=0;if(this.cheer>0)m.ph+=dt*5*this.cheer;}
    if(!this.mob||suck||!p.alive)return;
    // the front rank turns into the real thing
    this.wkT-=dt;if(this.wkT<=0&&near&&this.enemies<this.cap){this.wkT=.16;let b=null,bd=this.reach;for(const m of this.a){const d=Math.hypot(m.x-p.x,m.z-p.z)+m.n*.3;if(d<bd&&d>2.5){bd=d;b=m;}}if(b)this.wake(b);}
    // the rest fire from where they are: a lot of light, not much harm
    this.shT-=dt*D.agg;if(this.shT<0&&this.a.length){this.shT=this.burst>0?.09:rnd(.25,.8);if(!(this.burst>0)||this.who?.gone){this.who=null;for(let i=0;i<6&&!this.who;i++){const m=pick(this.a),d=Math.hypot(m.x-p.x,m.z-p.z);if(d>5&&d<44&&m.kind!=='reaper'&&W.sees(m,m.y+1.5,p,p.y+1.2))this.who=m;}this.burst=this.who?4:0;}
      const m=this.who;if(m&&this.burst>0){this.burst--;const d=Math.hypot(p.x-m.x,p.z-m.z),s=.05*D.spread,X=(p.x-m.x)/d+rnd(-s,s),Y=(p.y+1.1-m.y-1.4)/d+rnd(-s,s),Z=(p.z-m.z)/d+rnd(-s,s),l=Math.hypot(X,Y,Z);G.shot({x:m.x+X*.7,y:m.y+1.4,z:m.z+Z*.7,dx:X/l,dy:Y/l,dz:Z/l,v:30,dmg:4,mine:false,col:[1,.28,.1],len:1.1,push:1});G.fx.muzzle(m.x+X*.7,m.y+1.4,m.z+Z*.7,X/l,Y/l,Z/l,.3);G.sound('eshot',m);}}}
  // after the camera has moved: aim at robots in the crowd, then write out the ones in view
  present(){const G=this.G,c=G.cam,p=G.player,low=G.g.qn==='low',near=low?4.5:7.5,W=this.W;
    if(!G.cin&&p.alive&&!this.friend&&this.a.length){const o=c.position,f=V.set(0,0,-1).applyQuaternion(c.quaternion),T=p.aimPt.distanceTo(o);let b=null,bt=T;for(const m of this.a){const X=m.x-o.x,Z=m.z-o.z,k=X*f.x+Z*f.z;if(k<1)continue;const h=f.x*f.x+f.z*f.z,t=k/h;if(t>bt||Math.hypot(X-f.x*t,Z-f.z*t)>.45)continue;const y=o.y+f.y*t-m.y;if(y<.05||y>2)continue;bt=t;b=m;}if(b){p.aimPt.set(o.x+f.x*bt,o.y+f.y*bt,o.z+f.z*bt);p.aim.set(p.aimPt.x-p.x,p.aimPt.y-p.y-1.45,p.aimPt.z-p.z).normalize();}}
    R??=new THREE.Frustum();c.updateMatrixWorld();R.setFromProjectionMatrix(M.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));const sph=(this.sph??=new THREE.Sphere(new THREE.Vector3(),1.5));for(const k in this.k)for(const q of this.k[k])q.count=0;let dn=0,en=0;const ep=this.eyes.geometry.attributes.position.array,ek=this.eyes.geometry.attributes.k.array,D=this.disc,t=G.time,suck=this.suck;
    for(const m of this.a){sph.center.set(m.x,m.y+1,m.z);if(!R.intersectsSphere(sph))continue;const d=sph.center.distanceTo(c.position);if(d<2.6&&!G.cin)continue;const q=this.k[m.kind][d<near?0:1],i=q.count++;
      Q.setFromEuler(E.set(0,m.yaw,0));if(m.roll){Q2.setFromEuler(E.set(m.roll,m.roll*.6,m.roll*.3));Q.multiply(Q2);}M.compose(V.set(m.x,m.y,m.z),Q,S.setScalar(m.s*(m.out&&suck?clamp((250-(m.x-suck.x))/60,.01,1):1)));q.setMatrixAt(i,M);
      const a=q.geometry.attributes.iA.array,b=q.geometry.attributes.iB.array,j=i*4;a[j]=m.ph;a[j+1]=m.run;a[j+2]=m.look;a[j+3]=m.ar||0;b[j]=(m.eye??this.eye)+(m.hit||0)*3;b[j+1]=(m.lean||0)+Math.sin(t*1.7+m.ch*40)*.014*(1-Math.min(1,m.run));const f=m.tone*(1+(m.hit||0)*3),k=q.instanceColor.array;k[i*3]=k[i*3+1]=k[i*3+2]=f;
      if(!m.out&&(m.eye??this.eye)>.5){const w=m.yaw+m.look,X=Math.sin(w),Z=Math.cos(w),f=(X*(c.position.x-m.x)+Z*(c.position.z-m.z))/d;if(f>.1){ep[en*3]=m.x+X*.2+Math.sin(m.yaw)*m.run*.3;ep[en*3+1]=m.y+1.78*m.s;ep[en*3+2]=m.z+Z*.2+Math.cos(m.yaw)*m.run*.3;ek[en++]=Math.min(1,(m.eye??0)*.5)*Math.min(1,f*2);}}
      if(m.y<3&&!m.out&&d<50){M.makeScale(1,1,1).setPosition(m.x,(m.gy||0)+.025,m.z);D.setMatrixAt(dn++,M);}}
    for(const k in this.k)for(const q of this.k[k]){q.visible=q.count>0;if(q.count){q.instanceMatrix.needsUpdate=q.instanceColor.needsUpdate=true;q.geometry.attributes.iA.needsUpdate=q.geometry.attributes.iB.needsUpdate=true;}}this.eyes.geometry.setDrawRange(0,en);this.eyes.visible=en>0;this.eyes.geometry.attributes.position.needsUpdate=this.eyes.geometry.attributes.k.needsUpdate=true;this.eyes.material.uniforms.h.value=G.g.H/Math.tan(c.fov*Math.PI/360)*.5;D.count=dn;D.visible=dn>0;D.instanceMatrix.needsUpdate=true;}
}
