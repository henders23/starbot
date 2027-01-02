// A captured star: a small sun the robot can carry, throw and pick up again, and walls it can melt through. Used by the bank heist (js/heist.js).
//   const s=new Star(G); s.put(x,y,z,size) shows it somewhere; s.take() puts it on the robot's shoulder; s.throw() hurls it where the robot aims;
//   s.update(dt) and s.present(dt) every frame, s.dispose() at the end. s.mode is off, rig, held, fly or rest. s.heat runs 0 to 1 while carried.
//   new Melt(G,{x,z,ax,len,...}) is a wall that stays solid until the star touches it. It fills a gap of 'open' or 'none' edges.
import * as THREE from '../vendor/three.module.min.js';
import {Geo} from './geo.js';
import {uber} from './gfx.js';
import {clamp,damp,lerp,rnd,pick} from './util.js';
import {P} from './fx.js';
const HP=Math.PI/2,MT=[.4,.5,0],DK=[.7,.5,0],CH=[.95,.25,0],GOLD=[1,.3,0],GL=g=>[0,.5,g];
const v=new THREE.Vector3(),HOT=[1,.72,.25];
export const SLOW=.62,HOLD=17;
const NOISE=`float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;

export class Star{
  constructor(G,o={}){this.G=G;this.o=o;Object.assign(this,{mode:'off',x:0,y:0,z:0,vx:0,vy:0,vz:0,size:.4,heat:0,t:0,T:0,burn:0,hot:false,fresh:false,trail:0,cd:new Map(),h:.4,alive:true});
    const g=this.g=new THREE.Group(),add=(q,m,r=6)=>{const k=new THREE.Mesh(q,m);k.frustumCulled=false;k.renderOrder=r;g.add(k);return k;};
    this.u={t:{value:0},k:{value:0},a:{value:1}};
    this.core=add(new THREE.IcosahedronGeometry(1,5),new THREE.ShaderMaterial({uniforms:this.u,vertexShader:'varying vec3 q,n,e;void main(){q=position;vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-m.xyz;gl_Position=projectionMatrix*m;}',
      fragmentShader:`uniform float t,k;varying vec3 q,n,e;${NOISE}void main(){vec3 p=q*3.2;p+=ns(p+t*.35)*1.3;float a=ns(p*1.6-t*.5)*.6+ns(p*3.8+t*.8)*.4,f=abs(dot(normalize(n),normalize(e)));
        vec3 c=mix(vec3(2.6,.55,.05),vec3(4.2,2.7,.9),smoothstep(.28,.62,a));c=mix(c,vec3(5.4,4.9,3.6),smoothstep(.6,.85,a)+k*.35);c*=.55+.75*f;c+=vec3(3.2,1.1,.2)*pow(1.-f,2.5);gl_FragColor=vec4(c*(1.+k*.6),1.);}`}),2);
    this.halo=add(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:this.u,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`uniform float t,k,a;varying vec2 q;${NOISE}void main(){float r=length(q),w=atan(q.y,q.x);float ry=ns(vec3(cos(w)*3.4,sin(w)*3.4,t*.5-r*1.6))*.75+ns(vec3(cos(w)*9.,sin(w)*9.,t*.9-r*3.))*.5;
        float g=.02/(r*r+.012)*.32,s=pow(max(0.,1.-r),2.2)*pow(ry,2.2)*1.1;float e=smoothstep(1.,.55,r);vec3 c=mix(vec3(1.,.42,.08),vec3(1.,.82,.5),smoothstep(.55,.1,r));gl_FragColor=vec4(c*(g+s*(.5+k*.7))*e*a,1.);}`}),7);
    // the cage it is carried in: two gold rings
    const c=new Geo(.6);c.ring(0,0,0,1.42,.085,0xd8a23a,GOLD,{s:36});for(let i=0;i<8;i++){const a=i*.785;c.box(Math.cos(a)*1.42,Math.sin(a)*1.42,0,.2,.3,.26,0x3a3026,DK,{rz:a,b:.03});}
    const m=this.mat=uber(G.g.armor,{detail:false}),geo=c.build();this.r1=new THREE.Mesh(geo,m);this.r2=new THREE.Mesh(geo,m);this.r2.scale.setScalar(.86);g.add(this.r1,this.r2);
    this.light=new THREE.PointLight(0xffb45c,0,26,1.5);g.add(this.light);g.traverse(o=>{o.castShadow=false;});g.visible=false;this.light.visible=true;G.world.scene.add(g);
    // the robot with the star on its left shoulder: one hand up to steady it, the other still shooting
    const p=this.p=G.player,pose=p.pose.bind(p),fire=p.fire.bind(p),dive=p.startDive.bind(p);this.lift=0;
    p.pose=dt=>{pose(dt);const k=this.lift;if(k<.01)return;const q=p.r.o,H=p.r.hide;for(const n of['g','x','b'])H[n+p.gun+'L']=true;q.uaL.rotation.set(lerp(q.uaL.rotation.x,-.35,k),lerp(q.uaL.rotation.y,0,k),lerp(q.uaL.rotation.z,2.5,k));q.faL.rotation.set(lerp(q.faL.rotation.x,-.5,k),0,lerp(q.faL.rotation.z,.35,k));q.torso.rotation.z-=.1*k;p.r.root.updateMatrixWorld(true);};
    p.fire=I=>{if(this.mode==='held')p.side=0;fire(I);};p.startDive=(x,z)=>{if(this.mode!=='held')dive(x,z);};}
  get moving(){return this.mode==='fly';}
  put(x,y,z,size=.4,mode='rig'){this.drop();Object.assign(this,{x,y,z,size,mode,vx:0,vy:0,vz:0});this.g.visible=true;}
  seat(o=v){const p=this.p,s=Math.sin(p.yaw),c=Math.cos(p.yaw);return o.set(p.x+c*.72-s*.12,p.y+2.12-p.tilt*.9+Math.sin(this.T*2.3)*.03,p.z-s*.72-c*.12);}
  take(){if(this.mode==='held')return;this.mode='held';this.t=0;this.size=.4;this.g.visible=true;if(!this.slowed){this.slowed=true;this.p.mod.speed*=SLOW;}this.G.sound('starThrow',null,.35);this.G.shake(.2);this.o.onTake?.();}
  drop(){if(this.slowed){this.slowed=false;this.p.mod.speed/=SLOW;}}
  throw(){if(this.mode!=='held'||!this.p.alive)return false;const G=this.G,p=this.p,a=p.aim;this.drop();this.seat(v);
    // start in front of the robot, never on the far side of a wall
    const W=G.world,l=Math.hypot(a.x,a.z)||1,h=W.ray(p.x,p.y+1.7,p.z,a.x/l,0,a.z/l,1.1);this.x=p.x+a.x/l*Math.max(0,h.t-.5);this.z=p.z+a.z/l*Math.max(0,h.t-.5);this.y=Math.max(p.y+1.7,v.y-.3);
    const up=clamp(a.y,-.5,.7);this.vx=a.x*20;this.vz=a.z*20;this.vy=up*19+2.6;this.mode='fly';this.t=0;this.fresh=true;this.power=.35+this.heat*.65;this.cd.clear();p.recL=1;p.vx-=a.x*3;p.vz-=a.z*3;G.stats.throws=(G.stats.throws||0)+1;
    G.sound('starThrow');G.shake(.35);G.recoil?.(.8);G.fx.add(P.RING,this.x,this.y,this.z,0,0,0,.3,.3,2.6,6,3,.8,.9);return true;}
  // it goes off once per throw, harder the longer it was carried
  burst(){if(!this.fresh)return;this.fresh=false;const G=this.G,k=this.power,A=G.enemies.filter(e=>e.alive);G.explode(this.x,this.y+.2,this.z,2.4+k*3,70+k*230,HOT,null,true);G.stats.star=(G.stats.star||0)+A.filter(e=>!e.alive).length;G.sound('starBurn',this,1.2);G.freeze(.05+k*.05);
    for(let i=0;i<10+k*26;i++){const a=rnd(6.28),s=rnd(4,13);G.fx.add(P.GLOW,this.x,this.y+.2,this.z,Math.cos(a)*s,rnd(1,9),Math.sin(a)*s,rnd(.3,.8),rnd(.12,.3),.02,8,3.4,.8,1,9);}}
  scorch(e,ix,iz){const G=this.G,t=this.T;if((this.cd.get(e)||0)>t)return;this.cd.set(e,t+.5);G.stats.star=(G.stats.star||0);
    for(let i=0;i<8;i++)G.fx.add(P.FIRE,e.x+rnd(-.4,.4),e.y+rnd(.3,e.h),e.z+rnd(-.4,.4),rnd(-1,1),rnd(1,3),rnd(-1,1),.5,.3,.8,4,4,4,1,-1);
    if(e.boss){const L=Object.values(e.parts).filter(q=>q.hp>0),q=pick(L);if(q){q.hp-=620;if(q.hp<=0)e.lose(q,ix*8,4,iz*8);}e.r.flash=1;G.hitMark(true);e.hp-=e.max*.065*(.6+this.power*.6);G.freeze(.12,1);G.shake(.6);if(e.hp<=0){G.stats.star++;G.kill(e,ix*20,8,iz*20,'gun');}return true;}
    if(e.t.smash||e.t.fly){e.hurt(330*(.5+this.power*.6),ix*36,8,iz*36);if(!e.alive)G.stats.star++;return true;}
    G.stats.star++;G.hitMark(true);const r=Math.random();G.kill(e,ix*rnd(20,46),rnd(6,16),iz*rnd(20,46),r<.45?'melt':'gun');return false;}
  update(dt){const G=this.G,W=G.world,p=this.p;this.T+=dt;this.t+=dt;this.away=this.mode==='rest'||this.mode==='fly'?(this.away||0)+dt:0;this.u.t.value=this.T;this.lift=damp(this.lift,this.mode==='held'?1:0,9,dt);
    if(this.mode==='held'){this.heat=Math.min(1.25,this.heat+dt/HOLD);this.seat(v);this.x=v.x;this.y=v.y;this.z=v.z;
      if(this.heat>=1.25&&!this.G.cin&&p.alive){p.aim.y=Math.max(p.aim.y,.1);this.throw();this.o.onSlip?.();return;}if(this.heat>=1){if((this.burn-=dt)<0){this.burn=.45;const s=p.inv;p.hurt(4,p.x+rnd(-1,1),p.z+rnd(-1,1));p.inv=s;G.fx.fire?.(p.x,p.y+1.6,p.z,.6,2);}}
      for(const e of G.enemies)if(e.alive&&!e.drop&&!e.boss){const d=Math.hypot(e.x-p.x,e.z-p.z);if(d<2.1+e.rad)this.singe(e,dt*(60+this.heat*80));}}
    else if(this.mode==='fly')this.fly(dt);
    else if(this.mode==='rest'){this.heat=Math.max(0,this.heat-dt/3.5);for(const e of G.enemies)if(e.alive&&!e.drop&&Math.hypot(e.x-this.x,e.z-this.z)<2.4+e.rad)this.singe(e,dt*(e.boss?90:75));
      const g=W.ground(this.x,this.z,.15,this.y+.1)+this.size*1.25;if(this.y>g+.05){this.mode='fly';this.vy=0;}if(!W.roomAt(this.x,this.z))this.home();}
    if((this.mode==='rest'||this.mode==='fly'&&this.t>.55)&&p.alive&&!p.held&&!G.cin&&Math.hypot(p.x-this.x,p.z-this.z)<1.75+(this.mode==='rest'?Math.min(1.4,this.away*.2):0)&&Math.abs(p.y-this.y)<2.6){this.take();}
    if(this.mode!=='off'&&Math.random()<dt*26){const s=this.size;G.fx.add(P.GLOW,this.x+rnd(-s,s),this.y+rnd(-s,s),this.z+rnd(-s,s),rnd(-.8,.8),rnd(.3,2),rnd(-.8,.8),rnd(.4,1),.05+s*.06,.01,7,2.8,.6,.9,-.5);}}
  singe(e,d){if(e.ice)e.ice=0;e.alert?.();const was=e.alive;if(Math.random()<d*.12)this.G.fx.fire?.(e.x,e.y+rnd(.4,e.h*.8),e.z,.5,1);e.acc=(e.acc||0)+d;if(e.acc<12)return;const q=e.acc;e.acc=0;if(e.boss){e.hp-=q;if(e.hp<=0)this.G.kill(e,0,5,0,'gun');return;}if(e.hp<=q){this.G.stats.star=(this.G.stats.star||0)+1;this.G.kill(e,0,2,0,'melt');}else e.hurt(q,0,0,0);}
  home(){const p=this.p;this.x=p.x;this.z=p.z;this.y=p.y+2;this.vx=this.vy=this.vz=0;this.mode='fly';this.away=0;}
  fly(dt){const G=this.G,W=G.world,r=this.size*1.25,n=Math.max(1,Math.ceil(Math.hypot(this.vx,this.vy,this.vz)*dt/.22)),h=dt/n;this.heat=Math.max(0,this.heat-dt/3.5);
    for(let i=0;i<n;i++){this.vy-=17*h;const ox=this.x,oz=this.z;this.x+=this.vx*h;this.z+=this.vz*h;this.y+=this.vy*h;const sp=Math.hypot(this.vx,this.vz);
      let hx=0,hz=0,block=null;W.near(this.x,this.z,r,c=>{if(block||c.y0>=this.y+r||c.y1<=this.y-r*.35||this.x+r<=c.x0||this.x-r>=c.x1||this.z+r<=c.z0||this.z-r>=c.z1)return;
        if(c.melt){c.melt.hit(0,this.power);block=c;return;}const q=c.prop;if(q&&!q.armor&&q.alive){if((q.hp<140||sp>9)&&q.def.hp<300){W.hurt(q,999,this.vx*.9,3,this.vz*.9);this.vx*=.95;this.vz*=.95;if(q.def.hp>60)this.burst();return;}W.hurt(q,sp>4?220:0,this.vx,2,this.vz);if(!q.alive)return;}block=c;});
      if(block){const c=block,px=Math.min(Math.abs(ox+r-c.x0),Math.abs(ox-r-c.x1)),pz=Math.min(Math.abs(oz+r-c.z0),Math.abs(oz-r-c.z1)),inX=ox+r>c.x0&&ox-r<c.x1,inZ=oz+r>c.z0&&oz-r<c.z1;
        if(inX&&inZ){const a=[this.x-c.x0+r,c.x1-this.x+r,this.z-c.z0+r,c.z1-this.z+r],m=a.indexOf(Math.min(...a));if(m===0)this.x=c.x0-r-.01;else if(m===1)this.x=c.x1+r+.01;else if(m===2)this.z=c.z0-r-.01;else this.z=c.z1+r+.01;if(m<2)this.vx*=-.42;else this.vz*=-.42;}
        else{this.x=ox;this.z=oz;if(!inX)this.vx*=-.42;if(!inZ)this.vz*=-.42;}
        if(sp>5){this.burst();G.sound('boom',this,.5);G.shake(.2,this);G.fx.decal(this.x+this.vx*-.02,this.y,this.z,Math.sign(this.vx)*(inX?0:1),0,Math.sign(this.vz)*(inZ?0:1),1.1,1);}}
      const g=W.ground(this.x,this.z,.15,this.y)+r;if(this.y<g){this.y=g;if(this.vy<-3){this.burst();G.sound('boom',this,.45);G.shake(.22,this);G.fx.decal(this.x,g-r+.015,this.z,0,1,0,1.9,1);}this.vy=this.vy<-2.5?-this.vy*.3:0;const k=Math.exp(-1.15*h);this.vx*=k;this.vz*=k;}
      const R=W.roomAt(this.x,this.z);if(!R){if(!this.free){this.x=ox;this.z=oz;this.vx*=-.4;this.vz*=-.4;}}else if(this.y>R.h-r){this.y=R.h-r;this.vy=Math.min(0,this.vy);}
      if(sp>1.6)for(const e of G.enemies)if(e.alive&&!e.out&&!(e.drop&&e.y>4)){const d=Math.hypot(e.x-this.x,e.z-this.z);if(d<r+e.rad+.55&&this.y<e.y+e.h+.6&&this.y>e.y-1.2){const l=sp||1,big=this.scorch(e,this.vx/l,this.vz/l);if(big){if(e.alive){this.burst();if(e.boss){this.vx*=-.35;this.vz*=-.35;this.vy=4;}else{this.vx*=.55;this.vz*=.55;}}}}}}
    const sp=Math.hypot(this.vx,this.vz);if((this.trail-=sp*dt)<0){this.trail=.55;const gy=W.ground(this.x,this.z,.1,this.y);if(this.y-gy<1)G.fx.decal(this.x,gy+.014,this.z,0,1,0,1.15,1);G.fx.add(P.FIRE,this.x,this.y,this.z,rnd(-.5,.5),rnd(.4,1.6),rnd(-.5,.5),.5,.35,.9,4,4,4,1,-1);}
    if(sp<.7&&this.vy===0){this.mode='rest';this.t=0;this.burst();}}
  // after the camera has moved: face it, and light the room
  present(dt){if(this.mode==='off'){this.g.visible=false;this.light.intensity=0;return;}const G=this.G;if(this.mode==='held'){this.seat(v);this.x=v.x;this.y=v.y;this.z=v.z;}this.g.visible=true;this.g.position.set(this.x,this.y,this.z);const k=clamp(this.heat,0,1),s=this.size*(1+Math.sin(this.T*9)*.015+k*.1);this.u.k.value=k;
    this.core.scale.setScalar(s);this.halo.quaternion.copy(G.cam.quaternion);this.halo.scale.setScalar(s*(7+k*2.5));this.u.a.value=this.mode==='held'?.55:1;this.r1.visible=this.r2.visible=this.mode!=='rig';this.r1.scale.setScalar(s);this.r2.scale.setScalar(s*.86);const sp=this.mode==='fly'?9:1.3;this.r1.rotation.x+=dt*sp;this.r1.rotation.y+=dt*sp*.6;this.r2.rotation.y-=dt*sp*1.3;this.r2.rotation.x+=dt*sp*.4;
    this.light.intensity=(this.glow??(this.mode==='held'?24:32))*(1+k*.5)*(1+Math.sin(this.T*23)*.03);this.light.position.y=this.mode==='held'?.5:.2;}
  dispose(){this.drop();this.g.traverse(o=>{o.geometry?.dispose();});this.core.material.dispose();this.halo.material.dispose();this.mat.dispose();this.g.removeFromParent();}
}

/* ax: 1 when the wall runs along z. x,z: middle of the wall. len,h: its size. rx,ry,cy: half width, half height and middle height of the hole. */
export class Melt{
  constructor(G,o){const W=G.world;this.G=G;o=this.o={len:8,h:3.1,rx:2.9,ry:2.15,cy:1.15,thick:.5,col:0x6a6f70,...o};this.k=-1;this.on=false;this.open=false;this.cool=0;
    const g=new Geo(.5),n=Math.round(o.len/1),D=o.thick;for(let i=0;i<n;i++){const a=-o.len/2+(i+.5)*o.len/n,w=o.len/n;for(const s of[-1,1]){for(let j=0,m=Math.round(o.h/1.05),q=o.h/m;j<m;j++){const y=j*q;g.box(a,y+q/2,s*(D/2-.05),w-.05,q-.05,.14,(i+j)%3?o.col:0x50555a,MT,{b:.03});}}
      g.box(a,o.h/2,0,w,o.h,.1,0x23272a,DK,{b:.01}).cyl(a,o.h/2,.13,.07,.07,o.h,i%2?0x8a5a24:0x7a8284,MT,{s:8}).cyl(a+.25,o.h/2,-.13,.05,.05,o.h,0x5a6266,MT,{s:8});}
    for(const s of[-1,1])g.box(0,o.h-.16,s*(D/2+.04),o.len,.18,.1,0x8e7020,MT,{b:.02}).box(0,.14,s*(D/2+.04),o.len,.24,.1,0x2a2d30,DK,{b:.02});
    // a target painted on the side the star comes from
    const u=this.u={uMC:{value:new THREE.Vector3(o.x,o.cy,o.z)},uME:{value:new THREE.Vector4(o.rx,o.ry,-1,0)},uMA:{value:o.ax?1:0},uMK:{value:0},uMW:{value:0},uMF:{value:0}},m=this.mat=uber(G.g.hull,{detail:G.g.q.detail,mat:{side:THREE.DoubleSide}}),was=m.onBeforeCompile;
    m.onBeforeCompile=s=>{was(s);Object.assign(s.uniforms,u);s.fragmentShader=s.fragmentShader.replace('void main() {','uniform vec3 uMC;uniform vec4 uME;uniform float uMA,uMK,uMW,uMF;void main() {')
      .replace('totalEmissiveRadiance+=vColor*vMat.z;',`totalEmissiveRadiance+=vColor*vMat.z;{vec2 mq=vec2(mix(vWP.x-uMC.x,vWP.z-uMC.z,uMA)/uME.x,(vWP.y-uMC.y)/uME.y);float ml=length(mq),me=ml+(texture2D(uGr,(vWP.xz+vWP.y*vec2(.7,1.3))*.21).g-.6)*.5;
        if(me<uME.z)discard;float gl=smoothstep(.5,0.,me-max(uME.z,0.));totalEmissiveRadiance+=(vec3(4.2,.9,.09)*gl*gl+vec3(5.,3.,1.)*pow(gl,9.))*uME.w;diffuseColor.rgb*=1.-gl*.7*step(0.,uME.z);
        float rg=smoothstep(.035,.0,abs(ml-.78))+smoothstep(.03,.0,abs(ml-.5))*.6;totalEmissiveRadiance+=vec3(3.,1.1,.1)*rg*uMK+vec3(3.2,.7,.08)*uMW*pow(max(0.,1.-me*.9),2.);float fz=uMF*smoothstep(1.9,.2,me);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.75,.85),fz*.8);totalEmissiveRadiance+=vec3(.05,.22,.34)*fz;}`);};m.customProgramCacheKey=()=>'melt'+(m.normalMap?1:0);
    const q=this.mesh=new THREE.Mesh(g.build(),m);q.position.set(o.x,0,o.z);q.rotation.y=o.ax?HP:0;q.castShadow=q.receiveShadow=true;W.scene.add(q);this.W=W;
    const L=o.len/2,T=D/2+.1;this.c=o.ax?W.solid(o.x-T,0,o.z-L,o.x+T,o.h,o.z+L,{wall:1,melt:this}):W.solid(o.x-L,0,o.z-T,o.x+L,o.h,o.z+T,{wall:1,melt:this});
    o.ax?W.solid(o.x-T,o.h,o.z-L,o.x+T,18,o.z+L,{wall:1}):W.solid(o.x-L,o.h,o.z-T,o.x+L,18,o.z+T,{wall:1});}
  fill(s){const o=this.o,w=s?o.len/2:o.rx*.8;o.ax?this.W.grid.fill(o.x-.3,o.z-w,o.x+.3,o.z+w,s):this.W.grid.fill(o.x-w,o.z-.3,o.x+w,o.z+.3,s);}
  mark(on){this.want=on?1:0;}
  // heat: how hot the star was. A cold star only warms the wall; o.need is how much it takes. While o.chilled is set nothing works
  hit(quiet,heat=1){if(this.on)return;if(!quiet&&performance.now()-(this.last||0)<400)return;this.last=performance.now();if(!quiet&&this.o.chilled){this.o.onCold?.();this.G.sound('gasLeak',this.o);this.G.fx.smoke(this.o.x,1.5,this.o.z,12,2,-.5);return;}
    if(!quiet){this.got=(this.got||0)+heat;if(this.got<(this.o.need||0)){this.u.uMW.value=this.got/this.o.need;this.G.sound('starBurn',this.o,.8);this.o.onWarm?.();return;}}this.on=true;this.t=0;if(quiet){this.through(true);this.k=1;this.cool=0;this.u.uME.value.z=1;return;}this.G.sound('starBurn',this.o,1.5);this.G.shake(.4,this.o);this.o.onHit?.();}
  through(quiet){if(this.open)return;this.open=true;const{W,o}=this;W.remove(this.c);const w=o.rx*.78,L=o.len/2,T=o.thick/2+.1;for(const s of[-1,1]){const a=Math.min(s*w,s*L),b=Math.max(s*w,s*L);o.ax?W.solid(o.x-T,0,o.z+a,o.x+T,o.h,o.z+b,{wall:1}):W.solid(o.x+a,0,o.z-T,o.x+b,o.h,o.z+T,{wall:1});}
    this.fill(0);if(quiet)return;const G=this.G;G.sound('boomBig',o,1);G.shake(.7,o);for(let i=0;i<26;i++)W.chunk(o.x+(o.ax?0:rnd(-w,w)),rnd(.3,o.cy+o.ry*.8),o.z+(o.ax?rnd(-w,w):0),rnd(-4,4),rnd(0,5),rnd(-4,4),rnd(.15,.5),pick([0x6a2a10,0x4a4f52,0x8a3a12]),i%2);this.o.onOpen?.();}
  update(dt){const o=this.o,e=this.u.uME.value,G=this.G;this.u.uMK.value=damp(this.u.uMK.value,this.want&&!this.on?.55+.45*Math.sin(performance.now()*.006):0,8,dt);this.u.uMF.value=damp(this.u.uMF.value,o.chilled?1:0,1.5,dt);if(o.chilled&&Math.random()<dt*22&&G.world.roomAt(G.player.x,G.player.z)===o.room)G.fx.add(P.SMOKE,o.x+(o.ax?o.side*.5:rnd(-4,4)),rnd(.4,3),o.z+(o.ax?rnd(-4,4):o.side*.5),rnd(-.2,.2)+(o.ax?o.side*.6:0),-.5,rnd(-.2,.2),1.8,.3,1.1,.7,.85,.95,.25);if(!this.on)return;
    if(this.k<1){this.t+=dt;const t=this.t;e.w=clamp(t/.6,0,1);this.k=t<.55?-1+t/.55:clamp((t-.55)/1.9,0,1)**.8;e.z=this.k<0?-1:this.k;if(this.k>.72)this.through();
      const k=Math.max(.1,this.k);for(let i=0;i<4;i++)if(Math.random()<dt*50){const a=rnd(6.28),w=Math.cos(a)*o.rx*k,y=o.cy+Math.sin(a)*o.ry*k;if(y<.05)continue;const x=o.x+(o.ax?rnd(-.3,.3):w),z=o.z+(o.ax?w:rnd(-.3,.3));G.fx.add(P.GLOW,x,y,z,rnd(-1.5,1.5),rnd(-1,1.5),rnd(-1.5,1.5),rnd(.5,1),rnd(.1,.22),.03,9,3,.5,1,10);if(Math.random()<.3)G.fx.add(P.SMOKE,x,y,z,rnd(-.5,.5),1.5,rnd(-.5,.5),1.5,.3,1.3,.1,.09,.08,.5,-.3);}
      if(Math.random()<dt*9)G.fx.light(o.x,o.cy,o.z,0xff7a20,30,.25,12);}
    else if(e.w>.12){e.w=Math.max(.12,e.w-dt/16);if(Math.random()<dt*9*e.w){const a=rnd(.2,2.9),w=Math.cos(a)*o.rx,y=o.cy+Math.sin(a)*o.ry;G.fx.add(P.GLOW,o.x+(o.ax?0:w),y,o.z+(o.ax?w:0),0,-.4,0,rnd(.5,.9),.13,.05,8,2.4,.4,1,9);}}}
}
