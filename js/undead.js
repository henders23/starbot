// Robots that will not stay down. While one of these exists, a robot that is shot dead falls, lies there, twitches and gets
// back up as a zombie, missing whatever was shot off. Only wrecking the body stops it: crush, burn, melt, freeze, space or
// blow it apart, or keep shooting it while it lies there.
//
//   const U=new Undead(G,{rise:[4,7],max:22,onFall(e){},onRise(e){},onWreck(e,how){}})    in a mission script
//   U.update(dt) from the script's update, U.draw(dt) from its draw(B,dt), U.dispose() from its dispose
//   U.lay('trooper',x,z,{off:['faL']})    a dead robot on the floor; it stays there until U.wake(e,delay)
//   U.zombie('hunter',x,z,{drop:8})       one that is already up
//   U.hold=true                           bodies stay down (and can still be wrecked) until U.hold=false or U.wake()
//   U.collapse(x,z,speed)                 a wave runs out from x,z and every zombie it passes drops for good
// It works on G.kill of this one game object and puts it back in dispose(), so nothing changes for other missions.
import * as THREE from '../vendor/three.module.min.js';
import {Geo} from './geo.js';
import {rnd,pick,clamp} from './util.js';
import {P} from './fx.js';
import {sever,knock} from './combat.js';
// ways to go that leave nothing to get up again
// a body that is not getting up is a little darker, which also takes the enemy outline off it (the rim in js/gfx.js)
const LIMP=[.8,.84,.78];
const GONE=new Set(['ice','space','melt','well','hack','disco','spin','burn','crush','wreck','dead']);
// how each kind walks once it is up: speed, reach, damage, size of the growth on its body, whether it still jumps
const WALK={trooper:{sp:2.1,dmg:9,k:1},hunter:{sp:2.9,dmg:11,k:1.32},reaper:{sp:5,dmg:12,k:1.12,leap:[4,8]},heavy:{sp:1.7,dmg:22,k:1.75,melee:3},crusher:{sp:2.4,dmg:22,k:1.8,melee:3}};
const ease=k=>k*k*(3-2*k),M=new THREE.Matrix4(),M2=new THREE.Matrix4(),V=new THREE.Vector3(),C=new THREE.Color(),Q=new THREE.Quaternion(),S=new THREE.Vector3(),MAXG=48;
const tube=(p,r,n=14)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q=>new THREE.Vector3(...q))),n,r,5);
export const FLESH=[.25,.42,.06],GLOW=g=>[0,.45,g],GREEN=0x5cff6a;
let body,neck;
// what the virus grows on a torso, and out of a neck with no head on it
function growth(){if(body)return;const g=new Geo(2);
  for(let i=0;i<5;i++){const a=i*1.3,L=[];for(let n=0;n<=6;n++){const t=n/6,b=a+t*(2.2+i*.3)*(i%2?-1:1),w=.27-.05*Math.abs(t-.55)*2;L.push([Math.cos(b)*w,-.14+t*.62,Math.sin(b)*(w-.02)-.03]);}g.add(tube(L,.019+.006*(i%3)),0,0,0,i%2?0x1d3a1c:0x2c4a22,FLESH);if(i<3)g.add(tube(L.map(q=>[q[0]*1.06,q[1]+.01,q[2]*1.06]),.007),0,0,0,GREEN,GLOW(2.6));}
  for(let i=0;i<15;i++){const a=i*2.4,t=(i*.37)%1,r=.022+.03*((i*7)%5)/5;g.ball(Math.cos(a)*.245,-.1+t*.58,Math.sin(a)*.215-.03,r,i%3?0x3c6a2a:GREEN,i%3?FLESH:GLOW(2.4),{s:8,t:6});}
  g.ball(.19,.43,-.06,.1,0x35602a,FLESH,{s:12,t:8,sc:[1,.8,1.1]}).ball(.23,.48,-.01,.045,GREEN,GLOW(3),{s:8,t:6}).ball(.13,.5,-.12,.035,GREEN,GLOW(3),{s:8,t:6}).ball(.02,.16,.16,.06,GREEN,GLOW(2.2),{s:10,t:7});
  for(let i=0;i<4;i++){const s=i%2?1:-1,y=.14+i*.11;g.add(tube([[s*.05,y,-.2],[s*.12,y+.1,-.36],[s*(.2+i*.02),y+.05,-.5],[s*.17,y-.08,-.58]],.016,10),0,0,0,0x2c4a22,FLESH).ball(s*.17,y-.08,-.58,.024,GREEN,GLOW(3),{s:6,t:5});}
  body=g.build();const n=new Geo(2);for(let i=0;i<5;i++){const a=i*1.257,h=.16+.05*(i%3);n.add(tube([[0,-.03,0],[Math.cos(a)*.05,h*.4,Math.sin(a)*.05],[Math.cos(a+.8)*.11,h*.8,Math.sin(a+.8)*.11],[Math.cos(a+1.8)*.1,h*1.2,Math.sin(a+1.8)*.1]],.014,10),0,0,0,0x2c4a22,FLESH).ball(Math.cos(a+1.8)*.1,h*1.2,Math.sin(a+1.8)*.1,.026,GREEN,GLOW(3.4),{s:7,t:5});}n.ball(0,0,0,.07,0x35602a,FLESH,{s:10,t:7});neck=n.build();body.userData.keep=neck.userData.keep=true;}

export class Undead{
  constructor(G,o={}){this.G=G;this.o={rise:[4,7],max:G.g.qn==='low'?18:24,lives:3,body:4,...o};this.L=new Set();this.D=new Set();this.hold=false;this.n={fell:0,rose:0,wrecked:0,spaced:0};this.moan=2;growth();
    this.own=Object.hasOwn(G,'kill')?G.kill:null;this.kill0=G.kill;G.kill=(...a)=>this.kill(...a);
    const w=G.world,inst=(g,m,n)=>{const q=new THREE.InstancedMesh(g,m,n);q.frustumCulled=false;q.count=0;q.userData.keep=true;w.scene.add(q);return q;};
    this.gm=inst(body,w.mProp,MAXG);this.nm=inst(neck,w.mProp,MAXG);for(const m of[this.gm,this.nm]){m.setColorAt(0,C.set(1,1,1));m.castShadow=false;}
    const rg=new THREE.PlaneGeometry(2.3,2.3).rotateX(-Math.PI/2);this.rk=new THREE.InstancedBufferAttribute(new Float32Array(MAXG),1);rg.setAttribute('k',this.rk);
    // a ring on the floor that fills up as the body wakes
    this.rm=inst(rg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,uniforms:{t:{value:0}},vertexShader:'attribute float k;varying vec2 q;varying float n;void main(){q=uv*2.-1.;n=k;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
      fragmentShader:'uniform float t;varying vec2 q;varying float n;void main(){float r=length(q),a=atan(q.x,q.y)/6.2832+.5;float on=step(a,n),b=smoothstep(.07,.02,abs(r-.86)),p=.55+.45*sin(t*(4.+n*22.));vec3 c=mix(vec3(.1,1.3,.25),vec3(1.9,2.,.4),smoothstep(.7,1.,n));gl_FragColor=vec4(c*(b*(.12+on*1.5)+exp(-r*r*5.)*.5*n*p)*smoothstep(0.,.06,n),1.);}'}),MAXG);this.rm.renderOrder=4;}
  dispose(){const G=this.G;if(this.own)G.kill=this.own;else delete G.kill;this.L.clear();}
  // ---- who is there ----
  get up(){let n=0;for(const e of this.L)if(e.alive&&!e.out&&e.u.st!=='down')n++;return n;}
  get lying(){return[...this.L].filter(e=>e.alive&&!e.out&&e.u.st==='down');}
  can(e){return !!e.limb&&!e.boss&&!!WALK[e.n];}
  // ---- dying, or not ----
  kill(e,ix=0,iy=0,iz=0,how){const G=this.G;if(!e.alive)return;if(!this.can(e)||this.o.skip?.(e))return this.kill0.call(G,e,ix,iy,iz,how);
    const u=e.u;if(u?.must&&!/space|melt/.test(how||'')){u.must=false;return this.fall(e,ix,iy,iz,how);}const over=-e.hp/(e.max0||e.max);
    if(!GONE.has(how)&&!e.void){if(over>.9)how=ix||iz?'wreck':'crush';else if(!ix&&!iz&&how!=='head')how='burn';else if(u&&(u.st==='down'||u.falls>=this.o.lives))how='wreck';}
    if(GONE.has(how)||e.void)return this.wreck(e,ix,iy,iz,how);this.fall(e,ix,iy,iz,how);}
  wreck(e,ix,iy,iz,how){const G=this.G,was=!!e.u;this.L.delete(e);this.n.wrecked++;if(how==='space')this.n.spaced++;delete e.hurt;delete e.alert;e.ghost=false;this.kill0.call(G,e,ix,iy,iz,how);
    if(!e.gone&&!e.com&&(was||how==='wreck'||how==='crush'))G.shatter(e);
    if(how!=='space'){G.sound('zomPiece',e);this.goo(e,was?1:.5);}this.o.onWreck?.(e,how);}
  goo(e,k=1){const f=this.G.fx,y=e.y+(e.low?.4:1);f.light(e.x,y,e.z,0x50ff60,30*k,.25,7);f.add(P.GLOW,e.x,y,e.z,0,0,0,.2,.5,1.7*k,1.2,6,1.6);for(let i=0;i<16*k;i++){const a=rnd(6.28),s=rnd(1,5);f.add(P.SPARK,e.x,y,e.z,Math.sin(a)*s,rnd(1,5),Math.cos(a)*s,rnd(.4,.9),.03,.01,.8,4,1,1,12);}for(let i=0;i<4*k;i++)f.add(P.SMOKE,e.x+rnd(-.4,.4),y,e.z+rnd(-.4,.4),rnd(-.5,.5),rnd(.3,1),rnd(-.5,.5),rnd(1,1.8),.3,1.3,.16,.42,.12,.35);}
  // shot dead: the body goes down whole, apart from what the shot took with it
  fall(e,ix,iy,iz,how){const G=this.G,l=Math.hypot(ix,iz)||1,s=G.stats,u=this.take(e);u.falls++;u.st='down';u.k=0;u.t=u.T=rnd(...this.o.rise)*(u.falls>1?.8:1);u.grace=.5;e.hp=e.max=e.max0*this.o.body;this.n.fell++;
    if(e.gq)e.unhand();G.sq.fallen(e);G.sq.release(e);e.panic=0;e.flail=false;e.sq=null;e.shots=e.wind=e.swing=0;e.hitT=0;
    if(how==='head'&&!e.r.hide.head){G.pieces(e,['head'],ix/l*3,rnd(4,7),iz/l*3);e.r.hide.head=true;s.heads++;}
    else{const z=/arm|leg/.test(e.zone||'')?e.zone:u.falls>1?pick(['armL','armR','legL','legR']):null;if(z&&e.limb[z]>0)sever(e,z,ix,iy,iz);e.hp=e.max;}
    e.down=0;knock(e,ix/l,iz/l,Math.max(12,Math.min(l,34)));e.down=9;e.air=false;
    G.combo++;G.comboT=3.4;s.bestCombo=Math.max(s.bestCombo,G.combo);G.player.focus=Math.min(1,G.player.focus+.07);G.hitMark(true);G.ui.kill(e,'down');G.sound('kill');if(u.falls===1&&Math.random()<.55)G.drop(e.x+rnd(-.6,.6),e.z+rnd(-.6,.6),Math.random()<(G.player.hp<45?.5:.25)?'hp':'ammo',.5);this.o.onFall?.(e);}
  // from now on this robot belongs to the virus
  take(e){if(e.u)return e.u;e.max0=e.max;const U=this,hurt=e.hurt;e.u={falls:0,st:'up',k:0,t:0,T:1,ph:rnd(6.28),g:0};this.L.add(e);e.alert=()=>{};
    // fire bites three times as hard; a lying body shrugs off small bullets but not a heavy blow
    e.hurt=function(d,ix,iy,iz,...r){if(e.ghost||e.u.grace>0&&d<45)return;if(!ix&&!iz)d*=3;else if(e.u.st==='down'&&d>=45)d*=3;hurt.call(e,d,ix,iy,iz,...r);if(e.alive&&Math.random()<.5)U.G.fx.add(P.SPARK,e.x,e.cy,e.z,rnd(-2,2),rnd(1,3),rnd(-2,2),.5,.03,.01,.6,3,.8,1,12);};return e.u;}
  // ---- placing them ----
  lay(n,x,z,o={}){const e=this.G.spawn(n,x,z,{idle:true,yaw:o.yaw??rnd(6.28)}),u=this.take(e),a=rnd(6.28);e.ghost=!!o.safe;u.st='down';u.sleep=true;e.hp=e.max=e.max0*this.o.body;u.g=o.g??.35;e.down=9;e.fell2=true;e.tilt=1;e.tx=Math.sin(a);e.tz=Math.cos(a);e.x=o.exact?x:e.x;for(const j of o.off||[])e.r.hide[j]=true;this.legs(e);return e;}
  legs(e){const h=e.r.hide;for(const[k,j]of[['legL','shL'],['legR','shR'],['armL','faL'],['armR','faR']])if(h[j]){e.limb[k]=0;if(k[0]==='l')e.crawl=true;}}
  zombie(n,x,z,o={}){const e=this.G.spawn(n,x,z,{drop:o.drop,yaw:o.yaw});this.take(e).g=1;for(const j of o.off||[])e.r.hide[j]=true;this.legs(e);this.turn(e);if(o.fast)e.t={...e.t,sp:e.t.sp*o.fast};return e;}
  // t: seconds until it stands
  wake(e,t=1.4){const u=e.u;if(!u||u.st!=='down'||!e.alive)return;u.sleep=false;e.ghost=false;u.t=t;u.T=Math.max(t,1.4);}
  wakeAll(t0=.2,t1=1.6,f=()=>true){for(const e of this.L)if(e.u.st==='down'&&f(e))this.wake(e,rnd(t0,t1));}
  turn(e){const w=WALK[e.n],t=e.t,u=e.u;u.turned=true;e.t={...t,sp:w.sp*rnd(.85,1.25),melee:w.melee||2.1,dmg:w.dmg,cool:[1,1.7],leap:w.leap,slam:0,pts:t.pts,burst:0,smash:t.smash};if(e.crawl)e.t.sp=Math.max(e.t.sp,4.4);e.max=e.hp=e.max0*(t.smash?.7:1);if(e.r.o.gun)e.r.hide.gun=true;e.disarmed=true;e.state='fight';e.pack=()=>null;e.st={aim:e.aim,reach:1};e.cd=rnd(.5,1.1);for(const k in e.limb)if(e.limb[k]>0)e.limb[k]=e.max*.55;}
  // ---- each tick, after the robots have moved ----
  update(dt){const G=this.G,f=G.fx,p=G.player;let up=this.up;this.moan-=dt;
    for(const e of this.L){if(!e.alive||e.gone){this.L.delete(e);continue;}const u=e.u;if(e.out||e.com||e.ice>0||e.held||e.float>0)continue;const wob=G.time*3+u.ph;
      u.grace-=dt;if(u.st==='down'){e.down=9;if(u.sleep||this.hold){e.r.tint=LIMP;continue;}u.t-=dt;u.g=Math.max(u.g,clamp(1-u.t/u.T,0,1));e.r.tint=[.8,1+.5*u.g,.75];
        if(u.t<1.5){const k=1-u.t/1.5;if(Math.random()<dt*(5+k*14)){e.kn.pv+=rnd(-9,9)*k;e.kn.rv+=rnd(-9,9)*k;e.kn.yv+=rnd(-12,12)*k;e.yaw+=rnd(-.12,.12);G.fx.sparks(e.x+rnd(-.4,.4),e.y+.3,e.z+rnd(-.4,.4),0,.6,0,2,[.3,1,.4],3);}}
        if(u.t<=0){if(up>=this.o.max){u.t=rnd(.4,1);continue;}up++;u.st='rise';u.k=0;u.a=e.tilt;this.turn(e);G.sound('zomRise',e);this.n.rose++;f.light(e.x,.6,e.z,0x50ff60,22,.5,6);for(let i=0;i<5;i++)f.add(P.SMOKE,e.x+rnd(-.5,.5),.2,e.z+rnd(-.5,.5),rnd(-.4,.4),rnd(.4,1.2),rnd(-.4,.4),rnd(1,1.7),.3,1.1,.14,.36,.12,.35);this.o.onRise?.(e);}
        continue;}
      u.g=Math.min(1,u.g+dt*2);e.r.tint=e.r.tint?.[2]>1.5?e.r.tint:[.78,1.12,.72];e.panic=0;
      if(u.st==='rise'){u.k+=dt/(e.crawl?.6:1.25);const k=clamp(u.k,0,1);e.down=.4;e.vx=e.vz=0;e.tilt=e.crawl?.93:clamp(1-ease(k)+Math.sin(k*19)*.07*(1-k),0,1);e.twist=Math.sin(k*9)*.5*(1-k);e.kn.pv+=Math.sin(k*23)*dt*60*(1-k);if(k>=1){u.st='up';e.down=0;e.tilt=e.crawl?.93:0;e.twist=0;}continue;}
      // up and walking: a lurch in every step
      if(e.down>0)continue;e.twist=Math.sin(wob)*.22;e.kn.rv+=Math.sin(wob*.7)*dt*26;e.kn.pv+=(1.2+Math.sin(wob*1.3))*dt*14;if(e.r.hide.head){e.vx+=Math.sin(wob*.5)*dt*9;e.vz+=Math.cos(wob*.43)*dt*9;}
      if(Math.random()<dt*.8)f.add(P.SPARK,e.x+rnd(-.2,.2),e.y+1.1,e.z+rnd(-.2,.2),rnd(-.5,.5),rnd(0,1),rnd(-.5,.5),.7,.03,.012,.5,2.6,.7,1,11);
      if(this.moan<0&&Math.hypot(e.x-p.x,e.z-p.z)<16){this.moan=rnd(1.4,3.4);G.sound('zomMoan',e);}}
    for(const e of this.D)e.r.tint=LIMP;if(this.wave){const w=this.wave;w.r+=dt*w.v;for(const e of[...this.L]){const d=Math.hypot(e.x-w.x,e.z-w.z);if(d<w.r)this.drop(e,(e.x-w.x)/(d||1),(e.z-w.z)/(d||1));}if(w.r>90)this.wave=null;}}
  // loops for the sound bank: the nearest crawler drags itself along
  loops(){const L=[];for(const e of this.L)if(e.alive&&e.crawl&&e.u.st==='up')L.push(['zomDrag',e,.8]);return L;}
  // the virus is dead: they fall where they stand and lie still
  collapse(x,z,v=26){this.wave={x,z,v,r:0};}
  drop(e,x,z){const G=this.G;G.edge.got(e);this.L.delete(e);e.u.g=0;if(Math.random()<.3){this.goo(e,.6);this.kill0.call(G,e,x*20,6,z*20,'dead');if(!e.gone&&!e.com)G.shatter(e);return;}this.goo(e,.35);e.ghost=true;e.state='idle';e.hurt=()=>{};if(!(e.down>0)){e.down=0;knock(e,x,z,rnd(12,24));}e.down=1e9;e.crawl=false;e.alive=false;this.D.add(e);}
  // ---- after the robots are drawn: growths and rings ----
  draw(){const G=this.G,c=G.camP;let n=0,h=0,r=0;this.rm.material.uniforms.t.value=G.time;
    for(const e of this.L){if(!e.alive||e.ice>0)continue;const u=e.u,o=e.r.o,d=Math.hypot(e.x-c.x,e.z-c.z);if(d>46)continue;const pu=.55+.45*Math.sin(G.time*(u.st==='down'?3+u.g*9:5)+u.ph),b=(.25+u.g*.95)*(.7+.5*pu),k=(WALK[e.n]?.k||1)*(.55+.45*Math.min(1,u.g+.25));
      if(u.g>.02&&n<MAXG){M.copy(o.torso.matrixWorld).multiply(M2.makeScale(k,k*(e.n==='trooper'||e.n==='reaper'?1:.92),k));this.gm.setMatrixAt(n,M);this.gm.setColorAt(n++,C.setRGB(b,b,b));}
      if(e.r.hide.head&&u.g>.5&&h<MAXG){const w=Math.sin(G.time*3+u.ph)*.35;M.copy(o.head.matrixWorld).multiply(M2.compose(V.set(0,0,0),Q.setFromAxisAngle(S.set(.6,0,.8),w),S.set(k*1.2,k*(1.1+.15*pu),k*1.2)));this.nm.setMatrixAt(h,M);this.nm.setColorAt(h++,C.setRGB(b,b,b));}
      if(u.st==='down'&&!u.sleep&&!this.hold&&d<30&&r<MAXG){const s=e.t.smash?1.5:1;M.makeScale(s,1,s).setPosition(e.x,G.world.ground(e.x,e.z,.1,e.y+.3)+.03,e.z);this.rm.setMatrixAt(r,M);this.rk.array[r++]=clamp(1-u.t/u.T,.07,1);}}
    for(const[m,q]of[[this.gm,n],[this.nm,h],[this.rm,r]]){m.count=q;m.visible=q>0;if(q){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}}this.rk.needsUpdate=true;}
}
