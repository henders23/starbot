// The silly end of the gun rack: railgun, saw blades, gravity gun, black hole, hacking darts and party bombs.
import * as THREE from '../vendor/three.module.min.js';
import {clamp,damp,rnd,pick} from './util.js';
import {P} from './fx.js';
import {muzzle} from './robots.js';
import {zoneOf} from './combat.js';

const v=new THREE.Vector3(),m4=new THREE.Matrix4(),q4=new THREE.Quaternion(),e3=new THREE.Euler(),s3=new THREE.Vector3();
const HUES=[[9,1,3],[1,7,9],[9,7,1],[2,9,2],[7,1,9]],NOGRAB=/container|window|lamp|glass|regulator|grav|coil/;
export class Arsenal{
  constructor(G){this.G=G;this.wells=[];this.discos=[];this.thrown=[];this.beams=[];this.held=null;
    this.hole=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),new THREE.MeshBasicMaterial({color:0}));this.hole.visible=false;G.scene.add(this.hole);}
  dispose(){this.G.scene.remove(this.hole);this.hole.geometry.dispose();this.hole.material.dispose();}

  // Railgun: one line through everything up to the first real wall
  rail(p,o,d,dmg){const G=this.G,W=G.world;let L=0,x=o.x,y=o.y,z=o.z,h;const got=new Set(),props=[];
    for(let i=0;i<24;i++){h=W.ray(x,y,z,d.x,d.y,d.z,70-L,c=>c.prop&&got.has(c.prop));L+=h.t;x+=d.x*h.t;y+=d.y*h.t;z+=d.z*h.t;const q=h.c?.prop;if(!q||q.armor||q.t==='window'&&q.hp>400)break;got.add(q);props.push([q,x,y,z]);}
    const s={x:o.x,y:o.y,z:o.z,dx:d.x,dy:d.y,dz:d.z};let n=0;
    for(const e of[...G.enemies]){if(!e.alive||e.out)continue;const t=G.segHit(e,s,L);if(!t)continue;n++;const X=o.x+d.x*t.k,Y=o.y+d.y*t.k,Z=o.z+d.z*t.k;G.fx.add(P.GLOW,X,Y,Z,0,0,0,.2,1.2,.2,2,6,9);G.fx.sparks(X,Y,Z,d.x,.2,d.z,22,[.4,.9,1],11);e.zone=zoneOf(e,{...s,x:X,y:Y,z:Z},t.j);e.hurt(dmg*(t.head?1.6:e.guardGun===4&&!(e.ice>0)?.48:1),d.x*80,14,d.z*80,t.head,t.part,Math.max(t.m??1,.5));}
    G.stats.hits+=n?1:0;if(n)G.hitMark();if(n>2)G.say(n+' with one shot');
    for(const[q,X,Y,Z]of props)if(q.alive){W.hurt(q,300,d.x*10,3,d.z*10);G.fx.sparks(X,Y,Z,-d.x,.3,-d.z,5,[.5,.9,1]);}
    this.beams.push({o:[o.x,o.y,o.z],d:[d.x,d.y,d.z],L,t:.38});for(let k=1;k<L;k+=1.6)G.fx.add(P.RING,o.x+d.x*k,o.y+d.y*k,o.z+d.z*k,0,.2,0,.3+k*.006,.05,.5,.6,2.6,4,.8);
    const X=o.x+d.x*L,Y=o.y+d.y*L,Z=o.z+d.z*L;if(h.c){G.fx.decal(X,Y,Z,h.nx,h.ny,h.nz,.7,1);G.fx.sparks(X,Y,Z,h.nx,h.ny,h.nz,20,[.5,.9,1],9);G.fx.light(X,Y,Z,0x60d0ff,50,.3,10);if(h.c.prop)W.hurt(h.c.prop,300,d.x*8,2,d.z*8);}}

  // special rounds call this when they land
  land(s,tgt){const G=this.G;
    if(s.sp==='well'){const y=G.space.on?s.y:clamp(s.y-s.dy*.6,1.8,3.2);this.wells.push({x:s.x-s.dx*.8,y,z:s.z-s.dz*.8,t:3.4,n:0});G.sound('grav',s,1.8);G.shake(.3,s);}
    else if(s.sp==='disco'){this.discos.push({x:s.x-s.dx*.5,z:s.z-s.dz*.5,y:G.space.on?s.y:Math.max(.5,s.y),t:4.6,r:0,in:new Set()});G.sound('disco',s);}
    else if(s.sp==='hack'){if(tgt){if(tgt.boss){tgt.zap=Math.max(tgt.zap,1.4);tgt.hurt(60,0,0,0);G.sound('zap',tgt);}else{tgt.hack=13;tgt.foeT=0;tgt.wind=tgt.shots=0;G.sound('hack',tgt);G.hitMark();G.stats.hits++;}for(let i=0;i<14;i++)G.fx.add(P.GLOW,s.x,s.y,s.z,rnd(-2,2),rnd(0,3),rnd(-2,2),.5,.1,.02,.6,8,2);}else G.fx.sparks(s.x,s.y,s.z,-s.dx,.3,-s.dz,6,[.2,1,.4]);}}

  // a hacked robot sees its old friends as targets
  foe(e){const G=this.G;if(!(e.foeT>0)||!e.foeE?.alive){e.foeT=.6;let b=null,bd=32;for(const o of G.enemies)if(o!==e&&o.alive&&!o.out&&!(o.hack>0)){const d=Math.hypot(o.x-e.x,o.z-e.z);if(d<bd){bd=d;b=o;}}e.foeE=b;}
    const b=e.foeE,o=e.foeO||(e.foeO={vx:0,vz:0,tilt:0,hurt(d){const t=e.foeE;if(t?.alive){const dx=t.x-e.x,dz=t.z-e.z,l=Math.hypot(dx,dz)||1;t.hurt(d*6,dx/l*36,7,dz/l*36);}}});
    if(b){o.x=b.x;o.y=b.t.fly?b.y:b.y+b.h*.5-1;o.z=b.z;o.alive=true;}else{o.x=G.player.x;o.y=G.player.y;o.z=G.player.z;o.alive=false;}return o;}

  // Gravity gun: hold to grab, let go to throw
  yoink(p,I,dt,a){const G=this.G,W=G.world,d=p.aim;
    if(I.fire&&!this.held&&p.cd<=0&&p.rel<=0){if(a.m<=0){p.reload();return;}let b=null,bs=.55;
      const score=(x,y,z,big)=>{const X=x-p.x,Y=y-p.y-1.3,Z=z-p.z,l=Math.hypot(X,Y,Z);if(l>19||l<.6)return 9;return 1-(X*d.x+Y*d.y+Z*d.z)/l+l*.012+(big?.02:0);};
      for(const e of G.enemies)if(e.alive&&!e.boss&&!e.out&&!e.com){const s=score(e.x,e.cy,e.z)-.05;if(s<bs*.5&&s<bs&&W.sees({x:p.x,z:p.z},p.y+1.5,e,e.cy)){bs=s;b={e};}}
      for(const q of W.props)if(q.alive&&!q.armor&&!q.hang&&!NOGRAB.test(q.t)&&(!q.fixed||q.t==='block')&&Math.max(...q.h)<1.3){const s=score(q.x,q.y,q.z,1);if(s<bs*.5&&s<bs){bs=s;b={q};}}
      a.m--;G.sound('grav',null,.5);
      if(!b){const X=Math.hypot(d.x,d.y,d.z);muzzle(p.r,'R',v);G.shot({x:v.x,y:v.y,z:v.z,dx:d.x/X,dy:d.y/X,dz:d.z/X,v:45,dmg:110*p.mod.dmg,mine:true,col:[.7,.3,1],len:1.4,push:9});G.sound('shotgun',null,.5);p.cd=.35;return;}
      this.held={...b,t:0,r:0};if(b.e){b.e.held=true;b.e.wind=b.e.shots=0;b.e.flail=true;}else{W.falling.delete(b.q);W.remove(b.q.c);if(b.q.t==='block')W.settle?.(W.walls[b.q.wallId]||{m:new Map()},b.q);}}
    const h=this.held;if(!h)return;h.t+=dt;h.r+=dt*3;const o=h.e||h.q;if(!o.alive){if(h.e)h.e.held=false;this.held=null;return;}
    const R=2.5+(h.e?h.e.rad:Math.max(o.h[0],o.h[2])),tx=p.x+d.x*R,tz=p.z+d.z*R,ty=Math.max(G.space.on?-1e9:.5,p.y+1.5+d.y*R)-(h.e?h.e.h*.4:0),k=1-Math.exp(-9*dt);o.x+=(tx-o.x)*k;o.y+=(ty-o.y)*k;o.z+=(tz-o.z)*k;
    if(h.e){o.vx=o.vz=0;o.spin=h.r;o.tilt=.5;}else{o.jy=h.r;W.place(o);}
    for(const s of['L','R']){muzzle(p.r,s,v);G.fx.bolt(v.x,v.y,v.z,o.x,h.e?o.cy:o.y,o.z);}G.fx.add(P.GLOW,o.x,h.e?o.cy:o.y,o.z,0,0,0,.1,.9,.7,2.5,1,5);
    if(!I.fire||h.t>6||!p.alive||p.gun!==6)this.fling(p);}
  fling(p){const h=this.held,d=p.aim;if(!h)return;this.held=null;const o=h.e||h.q;if(h.e)o.held=false;this.thrown.push({...h,o,vx:d.x*31,vy:d.y*31+2,vz:d.z*31,t:0,n:h.e?(h.e.t.smash?4:2):1,dmg:(h.e?.t.smash?420:280)*p.mod.dmg,hit:new Set([o])});if(h.e)h.e.held=true;p.cd=.4;this.G.sound('shotgun',null,.8);this.G.recoil(1);this.G.shake(.25);}

  drop(){if(this.held?.e)this.held.e.held=false;this.held=null;}
  update(dt){const G=this.G,W=G.world,fx=G.fx,p=G.player;
    for(let i=this.beams.length-1;i>=0;i--){const b=this.beams[i],k=b.t/.38,[x,y,z]=b.o,[X,Y,Z]=b.d,L=b.L;for(const[w,c]of[[.16,[1.2*k,5*k,9*k]],[.045,[8*k,10*k,11*k]]])fx.streak(x+X*L/2,y+Y*L/2,z+Z*L/2,X*L*1.2,Y*L*1.2+.001,Z*L*1.2,w*k,...c);if((b.t-=dt)<=0)this.beams.splice(i,1);}
    // thrown robots and scenery
    for(let i=this.thrown.length-1;i>=0;i--){const h=this.thrown[i],o=h.o;h.t+=dt;h.vy-=G.space.on?0:11*dt;let end=h.t>2.5||!o.alive;const L=Math.hypot(h.vx,h.vy,h.vz),s=L*dt,y=h.e?o.y+o.h*.5:o.y,r=W.ray(o.x,y,o.z,h.vx/L,h.vy/L,h.vz/L,s+.4);
      if(r.c){if(r.c.prop&&!r.c.prop.armor)W.hurt(r.c.prop,400,h.vx*.4,3,h.vz*.4);end=true;}else{o.x+=h.vx*dt;o.y+=h.vy*dt;o.z+=h.vz*dt;}
      if(h.e){o.spin=(o.spin||0)+dt*16;o.tilt=.9;if(o.y<0&&!G.space.on)o.y=0,end=true;}else if(o.alive){o.jy+=dt*9;W.place(o);if(o.y<.2&&!G.space.on)end=true;}
      if(h.foe){if(Math.random()<dt*40)fx.smoke(o.x,y,o.z,1,.5,.2);if(p.alive&&!h.pl&&Math.hypot(p.x-o.x,p.z-o.z)<Math.max(o.h[0],o.h[2])+.65&&Math.abs(p.y+(p.tilt>.5?.3:1)-y)<o.h[1]+(p.tilt>.5?.45:.95)){h.pl=1;p.hurt(22,o.x-h.vx,o.z-h.vz);p.vx+=h.vx*.5;p.vz+=h.vz*.5;G.shake(.6);G.sound('bonk');end=true;}}else fx.add(P.GLOW,o.x,y,o.z,0,0,0,.25,.5,.1,2.5,1,5);
      for(const e of G.enemies)if(e.alive&&!e.out&&!h.hit.has(e)&&Math.hypot(e.x-o.x,e.z-o.z)<e.rad+.85&&Math.abs(e.cy-y)<e.h*.5+.8){h.hit.add(e);e.hurt(h.dmg,h.vx*2.2,12,h.vz*2.2);G.sound('bonk',e);G.hitMark();G.hitStop=.03;if(--h.n<=0)end=true;}
      if(end){this.thrown.splice(i,1);const x=o.x,z=o.z;G.sound('break',o);G.shake(.3,o);if(h.e){o.held=false;if(o.alive)G.kill(o,h.vx*1.6,10,h.vz*1.6,'gun');}else if(o.alive)W.hurt(o,9999,h.vx*.35,4,h.vz*.35);if(h.foe)G.fx.smoke(x,Math.max(.4,y),z,6,1.2,.25);else G.explode(x-h.vx*dt,Math.max(G.space.on?-1e9:.5,y),z-h.vz*dt,2.6,90,[.7,.35,1],null,1);}}
    // black holes
    this.hole.visible=this.wells.length>0;
    for(let i=this.wells.length-1;i>=0;i--){const w=this.wells[i],R=11;w.t-=dt;const g=Math.min(1,(3.4-w.t)*3)*Math.min(1,w.t*5+.3),sz=.62*g+Math.sin(G.time*30)*.02;this.hole.position.set(w.x,w.y,w.z);this.hole.scale.setScalar(sz);
      fx.add(P.RING,w.x,w.y,w.z,0,0,0,.12,sz*2.2,sz*1.9,7,3.2,1,.9);fx.add(P.GLOW,w.x,w.y,w.z,0,0,0,.05,sz*3.4,sz*3.4,.9,.35,1.3);
      for(let k=0;k<3;k++){const a=rnd(6.28),r=rnd(2,7),c=Math.cos(a),s=Math.sin(a);fx.add(P.SPARK,w.x+c*r,w.y+rnd(-1.2,1.2),w.z+s*r,-c*r*2.4-s*6,0,-s*r*2.4+c*6,.38,.03,.01,7,3,8,1,0,0);}
      if(Math.random()<dt*9)fx.light(w.x,w.y,w.z,0xb060ff,45,.2,12);G.shakeV=Math.max(G.shakeV,.22*clamp(1-Math.hypot(w.x-p.x,w.z-p.z)/16,0,1));
      for(const e of[...G.enemies]){if(!e.alive||e.out)continue;const dx=w.x-e.x,dz=w.z-e.z,d=Math.hypot(dx,dz)||.1;if(d>R)continue;if(e.boss){e.hurt(95*dt,0,0,0);continue;}
        const f=(e.t.smash?7:12)*(1.35-d/R);e.float=.2;e.com=null;e.ice=0;e.vx=damp(e.vx,dx/d*f-dz/d*f*.5,5,dt);e.vz=damp(e.vz,dz/d*f+dx/d*f*.5,5,dt);if(!e.fl){e.fl=1;}
        if(d<.9+e.rad*.6){G.kill(e,0,0,0,'well');fx.add(P.GLOW,w.x,w.y,w.z,0,0,0,.25,2.4,.2,8,3,9);fx.add(P.RING,w.x,w.y,w.z,0,0,0,.3,.4,3,4,1.6,6);G.sound('pop',w);}}
      w.n-=dt;if(w.n<0){w.n=.07;let b=null,bd=6.5;for(const q of W.props)if(q.alive&&!q.armor&&q.t!=='window'&&q.t!=='container'){const d=Math.hypot(q.x-w.x,q.z-w.z,(q.y-w.y)*.6);if(d<bd){bd=d;b=q;}}if(b)W.hurt(b,b.def.big?60:200,(w.x-b.x)*1.6,4,(w.z-b.z)*1.6);}
      const suck=b=>{const dx=w.x-b.x,dy=w.y-b.y,dz=w.z-b.z,d=Math.hypot(dx,dy,dz)||1;if(d>R)return;b.rest=false;const f=dt*70/(1+d*.25);b.vx+=(dx/d-dz/d*.4)*f;b.vy+=dy/d*f+dt*9;b.vz+=(dz/d+dx/d*.4)*f;if(d<.8)b.l=Math.min(b.l??9,.05);};
      for(const D of W.deb)for(const b of D.a)if(b?.on)suck(b);for(const b of G.parts)suck(b);
      {const dx=w.x-p.x,dz=w.z-p.z,d=Math.hypot(dx,dz)||1;if(d<8&&d>1.5){p.vx+=dx/d*dt*16*(1-d/9);p.vz+=dz/d*dt*16*(1-d/9);}}
      if(w.t<=0){this.wells.splice(i,1);G.sound('holeEnd',w,1.4);G.explode(w.x,w.y,w.z,7,230,[.75,.4,1]);for(let k=0;k<26;k++)W.chunk(w.x,w.y,w.z,rnd(-11,11),rnd(2,10),rnd(-11,11),rnd(.12,.34),0x4a4f55,pick([0,1,2]));G.shake(.6,w);}}
    // party bombs
    for(let i=this.discos.length-1;i>=0;i--){const d=this.discos[i];d.t-=dt;d.r+=dt*4;d.y=damp(d.y,G.space.on?d.y:2.9,4,dt);const beat=Math.floor(G.time*4);
      for(let k=0;k<7;k++){const a=d.r+k*.9,c=HUES[(k+beat)%5],X=Math.sin(a),Z=Math.cos(a),h=W.ray(d.x,d.y,d.z,X*.72,-.69,Z*.72,9),L=h.t;fx.streak(d.x+X*.72*L/2,d.y-.69*L/2,d.z+Z*.72*L/2,X*.72*L,-.69*L,Z*.72*L,.05,c[0]*.7,c[1]*.7,c[2]*.7,.8);fx.add(P.GLOW,d.x+X*.72*L,d.y-.69*L+.05,d.z+Z*.72*L,0,0,0,.05,.5,.5,c[0]*.5,c[1]*.5,c[2]*.5);}
      if(Math.random()<dt*10){const c=HUES[beat%5];fx.light(d.x,d.y,d.z,new THREE.Color(c[0]/9,c[1]/9,c[2]/9),60,.22,14);}
      for(const e of G.enemies)if(e.alive&&!e.out&&!e.com&&!e.held&&Math.hypot(e.x-d.x,e.z-d.z)<7.5){if(e.boss){if(!d.in.has(e)){d.in.add(e);e.zap=2;}continue;}if(!d.in.has(e)){d.in.add(e);}e.groove=.2;}
      if(d.t<=0){this.discos.splice(i,1);G.confetti(d.x,d.y,d.z,40);fx.blast(d.x,d.y,d.z,2.6,[1,.4,.9]);G.sound('pop',d,1.5);let n=0;for(const e of d.in)if(e.alive)G.dly.push({t:.06+.09*n++,f:()=>{if(!e.alive)return;G.confetti(e.x,e.cy,e.z,26);G.sound('pop',e);if(e.boss)e.hurt(420,0,0,0);else G.kill(e,rnd(-1,1)*60,20,rnd(-1,1)*60,'disco');}});}}}
  // spinning blades and mirror balls borrow the meshes from the guns
  draw(B){for(const s of this.G.shots)if(s.saw){q4.setFromEuler(e3.set(-Math.PI/2,0,s.t*34));B.put('hero','b5R',m4.compose(v.set(s.x,s.y,s.z),q4,s3.setScalar(1.7)),1.6);}else if(s.sp==='disco'){q4.setFromEuler(e3.set(s.t*9,s.t*7,0));B.put('hero','b9R',m4.compose(v.set(s.x,s.y,s.z),q4,s3.setScalar(1.6)),2);}
    for(const d of this.discos){q4.setFromEuler(e3.set(0,d.r*.7,0));B.put('hero','b9R',m4.compose(v.set(d.x,d.y,d.z),q4,s3.setScalar(3.4)),2.4);}}
}
