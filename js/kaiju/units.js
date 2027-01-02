// Everything that tries to stop the giant: warships, a fighter swarm, tanks, waist-high mechs and all their shells.
// They are simple on purpose: a few dozen numbers each, drawn in a handful of calls. js/kaiju/play.js owns this.
import * as THREE from '../../vendor/three.module.min.js';
import {Geo} from '../geo.js';
import {rnd,pick,clamp,damp,angDiff,smooth} from '../util.js';
import {pose,SCALE} from '../robots.js';
import {HULL} from '../breakup.js';
import {P} from '../fx.js';
import {Pool,aired,QUAY,CITY,SEA,floorAt} from './city.js';
const HP=Math.PI/2,MT=[.4,.5,0],DK=[.7,.5,0],CH=[.95,.25,0],GL=g=>[0,.5,g];
const V=new THREE.Vector3(),W=new THREE.Vector3(),D=new THREE.Vector3(),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Q2=new THREE.Quaternion(),E=new THREE.Euler(),ONE=new THREE.Vector3(1,1,1),JS=new THREE.Vector3(.72,.72,.72);
const wide=t=>t.k==='mech'?.34:t.r; // a mech's r is its rig
const ground=(x,z)=>z<QUAY?SEA:CITY;

const tankG=()=>new Geo(5).box(0,.055,0,.17,.06,.27,0x4c5440,MT,{b:.012,t:[.8,.85]}).box(-.085,.035,0,.045,.07,.29,0x1b1d1c,DK,{b:.012}).box(.085,.035,0,.045,.07,.29,0x1b1d1c,DK,{b:.012}).box(0,.11,-.02,.12,.055,.14,0x5a6250,MT,{b:.012,t:[.75,.75]}).cyl(0,.115,.13,.011,.014,.2,0x2a2d2b,CH,{rx:HP,s:6}).box(.04,.145,-.05,.02,.02,.02,0xffb060,GL(5)).box(0,.06,-.14,.1,.02,.01,0xff3010,GL(4),{b:.002}).build();
const jetG=()=>new Geo(5).box(0,0,.02,.055,.045,.34,0x5c6468,MT,{b:.014,t:[.7,.9]}).box(0,.005,-.03,.34,.012,.13,0x4a5054,MT,{b:.004,t:[1,.6]}).box(0,.0,-.13,.16,.01,.07,0x8e1f14,MT,{b:.003}).box(.03,.05,-.12,.008,.08,.07,0x8e1f14,MT,{b:.003,t:[1,.6]}).box(-.03,.05,-.12,.008,.08,.07,0x8e1f14,MT,{b:.003,t:[1,.6]}).box(0,.03,.07,.03,.02,.08,0x60c0e0,[.2,.1,.5],{b:.008}).cyl(0,0,-.165,.022,.017,.02,0xffa040,GL(9),{rx:HP,s:8}).build();

// a warship's own paint, cut across its length when it snaps: aC = (cut position, which side is left, damage, flash)
function shipGeo(H){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(H.p,3));g.setAttribute('normal',new THREE.BufferAttribute(H.n,3));g.setAttribute('uv',new THREE.BufferAttribute(H.uv,2));g.setIndex(new THREE.BufferAttribute(H.ix,1));return g;}
const shipMat=(H,k)=>aired(new THREE.MeshStandardMaterial({map:H.map,normalMap:H.nm,roughnessMap:H.m,metalnessMap:H.m,metalness:.8,roughness:1,envMapIntensity:.6,side:THREE.DoubleSide}),'ship'+k,{
  vh:'attribute vec4 aC;varying vec3 vO;varying vec4 vC;',v:'vO=position;vC=aC;',fh:'varying vec3 vO;varying vec4 vC;float cutD;',
  color:`cutD=9.;if(vC.y!=0.){cutD=(vO.x-vC.x)*vC.y+(hh(floor(vO.yz*70.))-.5)*.05;if(cutD<0.)discard;}
    diffuseColor.rgb*=1.5;float bn=texture2D(uGr,vO.xy*3.+vO.z*2.).g;float so=smoothstep(1.-vC.z*.8,1.1-vC.z*.7,bn+.2);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.02),so*.9);bool inn=!gl_FrontFacing;if(inn)diffuseColor.rgb=vec3(.05,.04,.035)*(.4+step(.4,fract(vO.y*40.))+step(.5,fract(vO.x*60.)));`,
  glow:`{vec2 wc=vec2(vO.x*90.,vO.y*70.);float h1=hh(floor(wc));vec2 wf=fract(wc);float n1=step(.9,h1)*step(.25,wf.x)*step(wf.x,.75)*step(.35,wf.y)*step(wf.y,.65);if(!inn)totalEmissiveRadiance+=vec3(1.3,.75,.3)*n1*(1.-so)*step(abs(dFdy(vO.y))*90.,1.2);
    totalEmissiveRadiance+=vec3(3.,.8,.12)*smoothstep(.06,.0,cutD)*(.5+bn)+vec3(3.,.7,.1)*so*step(.72,bn)*(.6+.4*sin(uTime*9.+vO.x*40.))+vec3(2.,1.6,1.2)*vC.w;}`});

export class Units{
  constructor(G,K){this.G=G;this.K=K;const w=G.world,s=w.scene,low=this.low=G.g.qn==='low',mp=K.city.mp;this.tanks=[];this.jets=[];this.ships=[];this.mechs=[];this.shells=[];this.wrecks=[];this.thrown=[];
    this.pT=new Pool(s,tankG(),mp,40,{shadow:!low});this.pJ=new Pool(s,jetG(),mp,44,{shadow:false});this.pS={};for(const k of['escort','raider'])if(HULL[k])this.pS[k]=new Pool(s,shipGeo(HULL[k]),shipMat(HULL[k],k),16,{attr:{aC:4},shadow:!low});
    this.swarm={x:0,y:3,z:0};this.t=0;}
  get p(){return this.K.titan.p;}
  sound(...a){this.G.sound(...a);}
  // ---------- arrivals ----------
  tank(x,z){const i=this.pT.add(M.makeTranslation(x,CITY,z));if(i<0)return;const t={k:'tank',i,x,y:CITY+.08,z,yaw:0,hp:20,alive:true,cd:rnd(1,4),r:.15,an:rnd(-1,1),R:rnd(2.6,5.5)};this.tanks.push(t);return t;}
  jet(x,y,z){const i=this.pJ.add(M.makeTranslation(x,y,z));if(i<0)return;const a=rnd(6.28),t={k:'jet',i,x,y,z,vx:Math.sin(a)*3,vy:0,vz:Math.cos(a)*3,roll:0,hp:10,alive:true,cd:rnd(1,5),r:.16,ph:rnd(6.28),q:new THREE.Quaternion()};this.jets.push(t);return t;}
  flock(n,x,y,z){for(let i=0;i<n;i++)this.jet(x+rnd(-2,2),y+rnd(-1,1),z+rnd(-2,2));}
  ship(k,o={}){const pool=this.pS[k]||this.pS.escort;if(!pool)return;const a=o.a??rnd(6.28),L=o.L||(k==='raider'?3.2:2.7),S={k:'ship',kind:k,pool,L,x:o.x??this.p.x+Math.sin(a)*24,y:o.y??6,z:o.z??this.p.z+Math.cos(a)*24,yaw:a,roll:0,pitch:0,q:new THREE.Quaternion(),hp:(k==='raider'?420:300)*this.G.diff.hp,alive:true,r:L*.17,h:.7,
      st:'fly',an:a,dir:Math.random()<.5?1:-1,R:rnd(3.6,4.8),Y:rnd(1.5,2.4),cd:rnd(2,4),lance:k==='raider'?rnd(6,9):1e9,fl:0,cut:[0,0,0,0],big:.5,name:k==='raider'?'Raider':'Escort',ph:rnd(6)};S.max=S.hp;S.i=pool.add(M,0xffffff,{aC:S.cut});this.ships.push(S);this.placeShip(S);return S;}
  mech(x,z,o={}){const G=this.G,kd=o.kind||pick(['heavy','crusher']),r=G.bots.make(kd),s=o.s||.5;r.root.scale.setScalar(SCALE[kd]*s);const m={k:'mech',kind:kd,r,s,x,y:CITY,z,yaw:0,vx:0,vz:0,hp:(kd==='heavy'?300:260)*G.diff.hp,alive:true,cd:rnd(1,3),rk:rnd(2,5),st:'walk',rad:.3,r0:.3,h:1.9*SCALE[kd]*s,hitT:0,aim:new THREE.Vector3(0,0,1),act:0,ya:0,tilt:0,big:.3,drop:o.drop||0,ps:{aim:new THREE.Vector3()}};m.max=m.hp;m.y+=m.drop;this.mechs.push(m);return m;}
  // ---------- things a blow can land on ----------
  *all(){for(const t of this.ships)if(t.alive&&t.st==='fly')yield t;for(const t of this.mechs)if(t.alive&&t.st==='walk')yield t;for(const t of this.jets)if(t.alive)yield t;for(const t of this.tanks)if(t.alive)yield t;}
  spot(t,x,y,z,o){if(t.k!=='ship')return o.set(t.x,t.k==='mech'?t.y+t.h*.55:t.y,t.z);const c=Math.sin(t.yaw),s=Math.cos(t.yaw),L=t.L*.36,a=clamp((x-t.x)*c+(z-t.z)*s,-L,L);return o.set(t.x+c*a,t.y,t.z+s*a);}
  foes(x,z,r){const L=[];for(const t of this.all()){if(t.k==='tank')continue;this.spot(t,x,0,z,V);if(Math.hypot(V.x-x,V.z-z)<r+.3)L.push({x:V.x,y:V.y,z:V.z,r:wide(t),big:t.big||0,t});}return L;}
  ray(o,d,T){let b=null;const f=(x,y,z,r,t)=>{const X=x-o.x,Y=y-o.y,Z=z-o.z,k=X*d.x+Y*d.y+Z*d.z;if(k<0||k>T)return;const q=X*X+Y*Y+Z*Z-k*k;if(q<r*r){T=k;b=t;}};for(const t of this.all()){if(t.k==='ship'){const c=Math.sin(t.yaw),s=Math.cos(t.yaw);for(const a of[-.3,-.1,.1,.3])f(t.x+c*a*t.L,t.y,t.z+s*a*t.L,t.r*1.35,t);}else if(t.k==='mech')f(t.x,t.y+t.h*.55,t.z,.5,t);else f(t.x,t.y,t.z,t.k==='jet'?.32:.2,t);}return b&&{t:T,e:b};}
  strike(x,y,z,r,dmg,f,hm){let n=0;for(const t of[...this.all()]){this.spot(t,x,y,z,V);const d=Math.hypot(V.x-x,V.y-y,V.z-z);if(d<r+wide(t)*(t.k==='ship'?1.2:1)+(t.k==='jet'?.35:0)){n+=t.k==='jet'||t.k==='tank'?.5:1.2;this.hurt(t,dmg,f.x,hm?-.7:.25,f.z,hm?9:6);}}return n;}
  wave(x,z,r,dmg){for(const t of[...this.all()]){const dx=t.x-x,dz=t.z-z,d=Math.hypot(dx,dz)||1;if(d<r&&t.y<4.2)this.hurt(t,dmg*(t.k==='ship'?.6:1)*(1-d/r*.5),dx/d,.5,dz/d,5);}for(const s of this.shells)if(Math.hypot(s.x-x,s.z-z)<r){s.l=.01;this.G.fx.sparks(s.x,s.y,s.z,0,0,0,3);}}
  tread(x,z,r){for(const t of this.tanks)if(t.alive&&Math.hypot(t.x-x,t.z-z)<r+.12)this.hurt(t,99,0,1,0,2);}
  burnAt(o,d,T,dmg){let hit=null,bt=T;const e=this.ray(o,d,T);if(e){hit=e.e;bt=e.t;if(hit.k==='jet'){this.hurt(hit,99,d.x,d.y,d.z,2);return null;}this.hurt(hit,dmg,d.x,0,d.z,1.2);}return hit?bt:null;}
  hurt(t,dmg,dx,dy,dz,push){if(!t.alive)return;t.hp-=dmg;t.hitT=.25;if(t.k==='ship'){t.fl=.5;t.cut[2]=clamp(1-t.hp/t.max,0,1)*.9;t.px=(t.px||0)+dx*push*.25;t.pz=(t.pz||0)+dz*push*.25;if(Math.random()<.5)this.G.fx.add(P.FIRE,t.x+rnd(-.4,.4),t.y,t.z+rnd(-.4,.4),0,.4,0,.6,.3,.7,3,3,3,1,0,1);}
    else if(t.k==='mech'){t.r.flash=1;t.vx+=dx*push*.35;t.vz+=dz*push*.35;}
    if(t.hp<=0)this.kill(t,dx,dy,dz,push);}
  kill(t,dx,dy,dz,push=3){if(!t.alive)return;const G=this.G,fx=G.fx;
    if(t.k==='jet'){t.alive=false;t.fall=rnd(1.4,2.4);t.vx=dx*push*1.1+t.vx*.4;t.vy=dy*push*.6+rnd(.5,2);t.vz=dz*push*1.1+t.vz*.4;t.sp=rnd(-14,14);fx.add(P.FIRE,t.x,t.y,t.z,0,0,0,.3,.15,.45,3,3,3,1);fx.sparks(t.x,t.y,t.z,dx,.3,dz,8,undefined,4);this.sound('kill',t,.5);this.K.score(t,2e4,1);}
    else if(t.k==='tank'){t.alive=false;this.pT.drop(t.i);fx.add(P.FIRE,t.x,t.y+.1,t.z,0,.6,0,.5,.15,.5,3,3,3,1);fx.sparks(t.x,t.y,t.z,0,1,0,8,undefined,4);for(let i=0;i<3;i++)this.K.city.bit(t.x,t.y,t.z,rnd(-2,2)+dx,rnd(1,3),rnd(-2,2)+dz,rnd(.04,.09),0x3a4034);this.sound('break',t,.5);this.K.score(t,1e4,1);}
    else if(t.k==='mech'){t.alive=false;t.st='fly';const l=Math.hypot(dx,dz)||1;t.vx=dx/l*Math.max(3,push*.8);t.vz=dz/l*Math.max(3,push*.8);t.vy=2.4;t.sp=rnd(3,6);t.l=3;this.sound('punchHit',t);this.K.score(t,12e4,3);}
    else this.snap(t,dx,dy,dz,push);}
  // a warship breaks across its back, and both halves come down on whatever is underneath
  snap(t,dx,dy,dz,push){const G=this.G,fx=G.fx,c=Math.sin(t.yaw),s=Math.cos(t.yaw),cx=t.pool===this.pS.raider?-.04:0;if(!t.alive)return;t.alive=false;t.st='gone';t.pool.drop(t.i);this.K.score(t,6e5,6);this.sound('shipSnap',t);this.sound('boomBig',t,.9);fx.blast(t.x,t.y,t.z,1.5);fx.add(P.RING,t.x,t.y,t.z,0,0,0,.5,.2,3.4,3,1.8,.8,.9);G.shake(.6,t);G.freeze(.12,1);
    for(const q of[1,-1]){const b={k:'half',pool:t.pool,L:t.L,x:t.x,y:t.y,z:t.z,vx:(t.px||0)*.5+dx*push*.3+c*q*.9,vy:rnd(.2,1.1)+(dy||0),vz:(t.pz||0)*.5+dz*push*.3+s*q*.9,q:t.q.clone(),w:new THREE.Vector3(s,0,-c).multiplyScalar(-q*rnd(.8,1.5)).add(W.set(rnd(-.4,.4),rnd(-.4,.4),rnd(-.4,.4))),off:q*.26,t:0,l:26,r:.3};b.i=t.pool.add(M.identity(),0xffffff,{aC:[cx,q,.85,0]});if(b.i>=0)this.wrecks.push(b);}
    for(let i=0;i<14;i++)this.K.city.bit(t.x+rnd(-.4,.4),t.y,t.z+rnd(-.4,.4),rnd(-3,3),rnd(0,3),rnd(-3,3),rnd(.04,.16),pick([0x4a4f52,0x2a2c2e,0x6a3a24]));}
  // ---------- grabbing ----------
  grabbable(x,z,f,y){let b=null,bs=9;for(const t of this.all()){if(t.k!=='ship'&&t.k!=='mech')continue;this.spot(t,x,0,z,V);const dx=V.x-x,dz=V.z-z,d=Math.hypot(dx,dz)||.01,c=(dx*f.x+dz*f.z)/d;if(d>2.5||c<.2||V.y>y+3.2)continue;const q=d*(1.5-c);if(q<bs){bs=q;b=t;}}return b;}
  // ---------- throwing: anything with mass flies, hits, and is gone ----------
  hurl(b,from,d){const s=(b.k==='mech'?14:b.kind==='building'?11.5:12.5)*(b.foe?.62:1);if(b.k)b.st='thrown';b.held=true;b.vx=d.x*s;b.vy=d.y*s+.9;b.vz=d.z*s;b.x=from.x;b.y=from.y;b.z=from.z;b.fly=0;b.q??=new THREE.Quaternion();b.w=new THREE.Vector3(d.z,rnd(-.4,.4),-d.x).multiplyScalar(b.k==='ship'?2.4:5);this.thrown.push(b);}
  place(b){if(b.k==='ship')this.placeShip(b,1);else if(b.k==='mech'){b.r.root.position.set(b.x,b.y,b.z);b.r.root.quaternion.copy(b.q);b.r.root.translateY(-b.h*.5);}else{b.q.copy(b.q);b.p0.set(0,-b.h/2,0).applyQuaternion(b.q).add(V.set(b.x,b.y,b.z));b.c0.copy(b.p0);b.G.compose(b.p0,b.q,ONE);b.put();}}
  placeShip(S,own){if(!own)S.q.setFromEuler(E.set(0,S.yaw-HP,0,'YXZ')).multiply(Q.setFromEuler(E.set(S.roll,0,S.pitch)));M.compose(V.set(S.x,S.y,S.z),S.q,W.setScalar(S.L));S.pool.move(S.i,M);}
  flight(dt){const G=this.G,K=this.K,C=K.city;for(let i=this.thrown.length-1;i>=0;i--){const b=this.thrown[i],tk=b.lock;b.fly+=dt;if(tk?.alive){V.set(tk.x-b.x,(tk.cy??tk.y+(tk.h||0)*.4)-b.y,tk.z-b.z).normalize();const s=Math.hypot(b.vx,b.vy,b.vz),k=1-Math.exp(-5*dt);b.vx+=(V.x*s-b.vx)*k;b.vy+=(V.y*s-b.vy)*k;b.vz+=(V.z*s-b.vz)*k;}else b.vy-=6*dt;
      b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;const wl=b.w.length();b.q.premultiply(Q2.setFromAxisAngle(V.copy(b.w).divideScalar(wl||1),wl*dt));this.place(b);if(Math.random()<dt*40)G.fx.add(P.SMOKE,b.x+rnd(-.3,.3),b.y+rnd(-.3,.3),b.z+rnd(-.3,.3),0,.1,0,1.2,.2,.7,.16,.15,.14,.5);
      let hit=b.y<ground(b.x,b.z)+.15||b.fly>4;const R=b.k==='ship'?.75:b.k==='mech'?.4:Math.max(.35,b.h*.35);
      if(b.foe){const p=this.p;if(Math.hypot(p.x-b.x,p.z-b.z)<R+.4&&b.y<p.y+2.3&&p.inv<=0){K.titan.hurt(15,b.x-b.vx,b.z-b.vz,1);K.titan.knock(b.x-b.vx*.1,b.z-b.vz*.1,4,.6);hit=true;}}
      else for(const t of[...this.all()]){this.spot(t,b.x,b.y,b.z,V);if(Math.hypot(V.x-b.x,V.y-b.y,V.z-b.z)<R+wide(t)){this.hurt(t,t.k==='jet'||t.k==='tank'?99:900,b.vx/12,.2,b.vz/12,7);if(t.k==='ship'||t.k==='mech')hit=true;}}
      const B=K.rival;if(B?.awake&&B.alive&&!b.foe){const h=B.ballHit(b,R);if(h){B.blow(h,b.k==='ship'?520:b.k==='mech'?260:200+Math.min(300,b.mass*260),b.x,b.y,b.z,b.vx,b.vz,1);hit=true;}}
      if(!hit){const L=[];C.near(b.x,b.z,R*.7,t=>L.push(t),b.y-CITY);for(const t of L){C.hurt(t,700,Math.max(.2,b.y),b.vx,b.vz,{score:1});if(t.vol>1.6||t===C.hq)hit=true;}}
      if(hit){this.thrown.splice(i,1);this.burst(b);}}}
  burst(b){const s=b.k==='ship'?2.3:b.k==='mech'?1.2:b.fuel?3:1.5,K=this.K;b.done=true;if(b.k==='ship'){b.alive=true;b.st='fly';this.snap(b,b.vx*.1,.4,b.vz*.1,3);}else if(b.k==='mech')this.scrapMech(b);else b.smash();K.boom(b.x,Math.max(.2,b.y),b.z,s,b.k==='ship'||b.fuel?420:220,b.k!=='ship'&&!b.fuel);}
  scrapMech(b){const r=b.r,G=this.G;b.st='gone';r.root.updateMatrixWorld(true);for(const q of r.k.names){if(r.hide[q])continue;const p=G.part({n:b.kind,r},q,rnd(-2,2)+(b.vx||0)*.3,rnd(1,4),rnd(-2,2)+(b.vz||0)*.3);p.s*=b.s;p.r=.16;p.l=rnd(5,9);}G.fx.blast(b.x,Math.max(.2,b.y),b.z,.8);this.sound('break',b);}
  // ---------- guns ----------
  shell(x,y,z,tx,ty,tz,v,dmg,o={}){D.set(tx-x,ty-y,tz-z);const l=D.length()||1;if(this.shells.length<120)this.shells.push({x,y,z,vx:D.x/l*v,vy:D.y/l*v,vz:D.z/l*v,dmg,l:(l/v)*1.5+.3,c:o.c||[1,.55,.15],w:o.w||.018,len:o.len||.3,home:o.home});}
  aimed(s=.25){const p=this.p;return[p.x+rnd(-s,s),p.y+rnd(.7,1.9),p.z+rnd(-s,s)];}
  fire(dt){const G=this.G,p=this.p,fx=G.fx,T=this.K.titan,S=this.shells;for(let i=S.length-1;i>=0;i--){const s=S[i];s.l-=dt;if(s.home){D.set(p.x-s.x,p.y+1.3-s.y,p.z-s.z).normalize();const v=Math.hypot(s.vx,s.vy,s.vz),k=1-Math.exp(-1.9*dt);s.vx+=(D.x*v-s.vx)*k;s.vy+=(D.y*v-s.vy)*k;s.vz+=(D.z*v-s.vz)*k;if(Math.random()<dt*45)fx.add(P.SMOKE,s.x,s.y,s.z,0,.05,0,.9,.05,.22,.4,.38,.36,.5);}
      s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;const v=Math.hypot(s.vx,s.vy,s.vz)||1,c=s.c;fx.streak(s.x,s.y,s.z,s.vx/v*s.len,s.vy/v*s.len,s.vz/v*s.len,s.w,c[0]*12,c[1]*12,c[2]*12);
      const d=Math.hypot(s.x-p.x,s.z-p.z),on=p.alive&&d<.42&&s.y>p.y+.1&&s.y<p.y+2.25;if(on||s.l<=0||s.y<CITY){S.splice(i,1);fx.add(P.GLOW,s.x,s.y,s.z,0,0,0,.09,.16,.4,7,3,1);if(on){T.hurt(s.dmg,s.x-s.vx,s.z-s.vz);fx.sparks(s.x,s.y,s.z,-s.vx/v,.2,-s.vz/v,3,undefined,3);if(Math.random()<.3)this.sound('clank',s,.5);}else if(s.y<CITY+.1&&Math.random()<.5)this.K.city.dust(s.x,CITY,s.z,.15,1);}}}
  // ---------- everyone's turn ----------
  update(dt){const G=this.G,p=this.p,K=this.K,C=K.city,fx=G.fx,T=K.titan,calm=!!G.cin||!p.alive||G.state!=='play',ag=G.diff.agg||1;this.t+=dt;
    // tanks hold a ring round the giant, back off when it comes, and never quite manage it
    for(let i=this.tanks.length-1;i>=0;i--){const t=this.tanks[i];if(!t.alive){this.tanks.splice(i,1);continue;}const dx=p.x-t.x,dz=p.z-t.z,d=Math.hypot(dx,dz)||1,go=d>t.R+.5?1:d<t.R-.9?-1:0,a=Math.atan2(dx,dz),m=t.yaw+clamp(angDiff(a+(go?0:t.an*.9),t.yaw),-1.6*dt,1.6*dt);t.yaw=m;const s=(go||.35)*.75*dt,nx=clamp(t.x+Math.sin(m)*s,-30,30),nz=clamp(t.z+Math.cos(m)*s,QUAY+.5,31);let blk=false;C.near(nx,nz,.1,()=>blk=true,.12);if(!blk){t.x=nx;t.z=nz;}else if(Math.random()<dt)t.an=rnd(-1,1)*1.6;
      M.makeRotationY(a).setPosition(t.x,CITY,t.z);this.pT.move(t.i,M);if(!calm&&(t.cd-=dt*ag)<0&&d<9){t.cd=rnd(2.2,4.5);const k=.24,x=t.x+dx/d*k,z=t.z+dz/d*k;this.shell(x,CITY+.15,z,...this.aimed(),9,1.2,{c:[1,.7,.2]});fx.add(P.FLASH,x,CITY+.15,z,0,0,0,.07,.18,.3,7,4,1.6);this.sound('turretShot',t,.35);}}
    // the swarm pours round the giant's head like starlings
    {const s=this.swarm,a=this.t*.5;s.x=p.x+Math.sin(a)*1.7;s.z=p.z+Math.cos(a*1.3)*1.7;s.y=p.y+2.1+Math.sin(a*1.7)*.7;let n=0;for(let i=this.jets.length-1;i>=0;i--){const t=this.jets[i];if(!t.alive){t.fall-=dt;t.vy-=5*dt;t.x+=t.vx*dt;t.y+=t.vy*dt;t.z+=t.vz*dt;t.q.multiply(Q.setFromAxisAngle(V.set(0,0,1),t.sp*dt));M.compose(V.set(t.x,t.y,t.z),t.q,JS);this.pJ.move(t.i,M);if(Math.random()<dt*50)fx.add(P.SMOKE,t.x,t.y,t.z,0,.1,0,1.5,.06,.3,.08,.07,.07,.7);if(Math.random()<dt*20)fx.add(P.FIRE,t.x,t.y,t.z,0,.1,0,.3,.07,.16,3,3,3,1);
          if(t.y<ground(t.x,t.z)||t.fall<0){this.pJ.drop(t.i);this.jets.splice(i,1);K.boom(t.x,Math.max(.1,t.y),t.z,.35,30,1);}continue;}
        n++;const o=t.ph+this.t*.9,R=1.5+.9*Math.sin(t.ph*3.1),gx=s.x+Math.sin(o)*R-t.x,gy=s.y+Math.sin(o*1.7+t.ph)*.8-t.y,gz=s.z+Math.cos(o)*R-t.z,gl=Math.hypot(gx,gy,gz)||1,acc=9;t.vx+=gx/gl*acc*dt;t.vy+=gy/gl*acc*.7*dt;t.vz+=gz/gl*acc*dt;
        const ex=t.x-p.x,ez=t.z-p.z,ed=Math.hypot(ex,ez);if(ed<.75&&t.y<p.y+2.3){t.vx+=ex/ed*16*dt;t.vz+=ez/ed*16*dt;}if(t.y<p.y+.6)t.vy+=6*dt;const v=Math.hypot(t.vx,t.vy,t.vz),mx=3.4;if(v>mx){t.vx*=mx/v;t.vy*=mx/v;t.vz*=mx/v;}t.x+=t.vx*dt;t.y+=t.vy*dt;t.z+=t.vz*dt;
        t.roll=damp(t.roll,clamp((t.vx*gz-t.vz*gx)/gl*-.5,-1.3,1.3),5,dt);t.yaw=Math.atan2(t.vx,t.vz);t.q.setFromEuler(E.set(-Math.asin(clamp(t.vy/Math.max(v,.1),-1,1)),t.yaw,t.roll,'YXZ'));M.compose(V.set(t.x,t.y,t.z),t.q,JS);this.pJ.move(t.i,M);fx.streak(t.x-t.vx*.07,t.y-t.vy*.07,t.z-t.vz*.07,t.vx*.05,t.vy*.05,t.vz*.05,.012,1.5,4,7,.8);
        if(!calm&&(t.cd-=dt*ag)<0&&ed>.8){t.cd=rnd(3,7);for(let j=0;j<3;j++)this.shell(t.x,t.y,t.z,...this.aimed(.3),8,.3,{c:[.5,.9,1],w:.011,len:.2});this.sound('fighterFire',t,.25);}}
      this.nj=n;}
    for(let i=this.ships.length-1;i>=0;i--){const S=this.ships[i];if(S.st==='gone'||S.done){this.ships.splice(i,1);continue;}if(S.st==='fly')this.sail(S,dt,calm,ag);else if(S.held||S.st==='thrown')S.pool.set(S.i,'aC',S.cut);}
    for(let i=this.mechs.length-1;i>=0;i--){const m=this.mechs[i];if(m.st==='gone'){this.mechs.splice(i,1);continue;}this.walk(m,dt,calm,ag);}
    this.debris(dt);this.flight(dt);this.fire(dt);}
  // warships circle at chest height, turn broadside, and get far too close
  sail(S,dt,calm,ag){const G=this.G,p=this.p,fx=G.fx,T=this.K.titan;S.ph+=dt;S.an+=dt*S.dir*.26;S.lance-=calm?0:dt*ag;const ln=S.lance<1.5&&S.kind==='raider',R=ln?3.9:S.R+Math.sin(S.ph*.35)*1.1,gx=clamp(p.x+Math.sin(S.an)*R,-30,30),gz=clamp(p.z+Math.cos(S.an)*R,-30,31),gy=p.y+S.Y+Math.sin(S.ph*.7)*.25;const dx=gx-S.x,dz=gz-S.z,d=Math.hypot(dx,dz)||1,sp=Math.min(d*1.1,d>8?5.5:1.5);
    S.vx=damp(S.vx||0,dx/d*sp+(S.px||0),1.6,dt);S.vz=damp(S.vz||0,dz/d*sp+(S.pz||0),1.6,dt);const e=Math.exp(-3*dt);S.px=(S.px||0)*e;S.pz=(S.pz||0)*e;S.x+=S.vx*dt;S.z+=S.vz*dt;S.y=damp(S.y,gy,1.1,dt);
    for(const o of this.ships)if(o!==S&&o.st==='fly'){const a=S.x-o.x,b=S.z-o.z,q=Math.hypot(a,b)||1;if(q<2.6){S.x+=a/q*dt*1.2;S.z+=b/q*dt*1.2;}}
    const ex=p.x-S.x,ez=p.z-S.z,ed=Math.hypot(ex,ez)||1;if(ed<1.3){S.x-=ex/ed*(1.3-ed);S.z-=ez/ed*(1.3-ed);}
    const to=Math.atan2(ex,ez),want=ln?to:d>8?Math.atan2(S.vx,S.vz):to-HP*S.dir,tn=clamp(angDiff(want,S.yaw),-1.1*dt,1.1*dt);S.yaw+=tn;S.roll=damp(S.roll,tn/Math.max(dt,.001)*.4+Math.sin(S.ph)*.05,2,dt);S.pitch=Math.sin(S.ph*.8)*.04;S.fl=Math.max(0,S.fl-dt*3);S.cut[3]=S.fl;S.pool.set(S.i,'aC',S.cut);this.placeShip(S);
    const c=Math.sin(S.yaw),s=Math.cos(S.yaw);fx.add(P.GLOW,S.x-c*S.L*.5,S.y,S.z-s*S.L*.5,-c,0,-s,.09,.16,.05,1,3,7);if(S.hp<S.max*.5&&Math.random()<dt*14)fx.add(P.SMOKE,S.x+rnd(-.4,.4),S.y+.1,S.z+rnd(-.4,.4),0,.4,0,1.8,.15,.7,.05,.045,.045,.7);
    if(calm||ed>9)return;
    if(ln){const t=1.5-S.lance,bx=S.x+c*S.L*.5,bz=S.z+s*S.L*.5;if(!S.ch){S.ch=1;this.sound('alarm',S,.5);S.lx=p.x;S.ly=p.y+1.2;S.lz=p.z;}
      if(t<1.25){const k=1-Math.exp(-5*dt);S.lx+=(p.x-S.lx)*k;S.lz+=(p.z-S.lz)*k;D.set(S.lx-bx,S.ly-S.y,S.lz-bz).normalize();fx.streak(bx+D.x*2,S.y+D.y*2,bz+D.z*2,D.x*4,D.y*4,D.z*4,.012+.012*(t*9&1),6,.6,.3);fx.add(P.GLOW,bx,S.y,bz,0,0,0,.05,.1+t*.4,.1,8,1.4,.7);}
      else if(S.ch===1){S.ch=2;D.set(S.lx-bx,S.ly-S.y,S.lz-bz).normalize();S.bm=.32;S.bd=D.clone();this.sound('beam',S);this.sound('rail',S,.6);G.shake(.3,S);const k=clamp((p.x-bx)*D.x+(p.z-bz)*D.z,0,9);if(Math.hypot(bx+D.x*k-p.x,bz+D.z*k-p.z)<.55){T.hurt(11,S.x,S.z,1);p.vx+=D.x*3;p.vz+=D.z*3;}const g=(CITY-S.y)/D.y;if(D.y<0&&g<12)this.K.boom(bx+D.x*g,CITY+.1,bz+D.z*g,.7,120,1);}
      if(S.lance<-.1){S.lance=rnd(6,10);S.ch=0;}}
    if(S.bm>0){S.bm-=dt;const bx=S.x+c*S.L*.5,bz=S.z+s*S.L*.5;for(let i=0;i<7;i++)fx.streak(bx+S.bd.x*(i+.5),S.y+S.bd.y*(i+.5),bz+S.bd.z*(i+.5),S.bd.x*1.8,S.bd.y*1.8,S.bd.z*1.8,.09*S.bm/.32+.02,16,3,1.4);}
    if(!ln&&(S.cd-=dt*ag)<0){if(!(S.sv>0))S.sv=6;S.cd=.13;S.sv--;const a=(S.sv/5-.5)*.6*S.L,x=S.x+c*a,z=S.z+s*a;this.shell(x,S.y,z,...this.aimed(.35),8.5,1.1,{w:.022});fx.add(P.FLASH,x+ex/ed*.2,S.y,z+ez/ed*.2,0,0,0,.08,.3,.5,8,4,1.5);this.sound('flak',S,.5);if(S.sv<=0){S.cd=rnd(2.4,4);if(Math.random()<.4)for(let i=0;i<3;i++)this.shell(S.x+rnd(-.5,.5),S.y+.2,S.z+rnd(-.5,.5),S.x+rnd(-1,1),S.y+3,S.z+rnd(-1,1),3.6,1.7,{home:1,w:.03,len:.14});}}}
  walk(m,dt,calm,ag){const G=this.G,p=this.p,fx=G.fx,C=this.K.city,T=this.K.titan;
    if(m.held||m.st==='thrown')return;
    if(m.st==='fly'){m.l-=dt;m.vy-=7*dt;m.x+=m.vx*dt;m.y+=m.vy*dt;m.z+=m.vz*dt;m.tilt=Math.min(3.4,m.tilt+m.sp*dt*.8);Object.assign(m.ps,{x:m.x,y:m.y,z:m.z,yaw:m.ya,vx:0,vz:0,tilt:m.tilt,tx:m.vx/5,tz:m.vz/5,air:true,flail:true});m.ps.aim.set(Math.sin(m.ya),0,Math.cos(m.ya));pose(m.r,m.ps,dt);const L=[];C.near(m.x,m.z,.3,t=>L.push(t),m.y-.1);for(const t of L)C.hurt(t,260,Math.max(.2,m.y+.3),m.vx,m.vz,{score:1});if(m.y<CITY||m.l<0||L.length){if(L.length&&m.l>0&&m.y>CITY){m.vx*=.6;m.vz*=.6;m.l-=.8;}else{this.scrapMech(m);this.K.boom(m.x,.2,m.z,1,90,1);}}return;}
    if(m.drop>0){const f=dt*9;m.drop-=f;m.y=CITY+Math.max(0,m.drop);if(m.drop<=0){this.K.boom(m.x,.1,m.z,.9,160,1);this.sound('slam',m,.7);G.shake(.2,m);}}
    const dx=p.x-m.x,dz=p.z-m.z,d=Math.hypot(dx,dz)||1,near=d<1.15,sp=m.act>0||near||calm?0:.95;m.vx=damp(m.vx,dx/d*sp,4,dt);m.vz=damp(m.vz,dz/d*sp,4,dt);m.x=clamp(m.x+m.vx*dt,-30,30);m.z=clamp(m.z+m.vz*dt,QUAY+.3,31);for(const o of this.mechs)if(o!==m&&o.st==='walk'){const a=m.x-o.x,b=m.z-o.z,q=Math.hypot(a,b)||1;if(q<.9){m.x+=a/q*dt;m.z+=b/q*dt;}}if(d<.72){m.x-=dx/d*(.72-d);m.z-=dz/d*(.72-d);}
    const L=[];C.near(m.x,m.z,.15,t=>L.push(t));for(const t of L)C.hurt(t,t.h<.9?999:dt*300,.5,m.vx,m.vz);
    m.ya+=clamp(angDiff(Math.atan2(dx,dz),m.ya),-3*dt,3*dt);m.act-=dt;m.cd-=dt*ag;m.rk-=dt*ag;
    if(!calm&&m.drop<=0){if(near&&m.cd<0){m.cd=rnd(1.7,2.8);m.act=.75;m.hit=0;}if(m.act>0&&m.act<.35&&!m.hit){m.hit=1;if(d<1.45){T.hurt(5,m.x,m.z,1);this.sound('punchHit',m,.7);}}if(!near&&d<8&&m.rk<0){m.rk=rnd(3.4,6);for(let i=0;i<4;i++)this.shell(m.x+rnd(-.2,.2),m.y+m.h,m.z+rnd(-.2,.2),m.x+rnd(-.6,.6)+dx*.1,m.y+3,m.z+rnd(-.6,.6)+dz*.1,4,1.5,{home:1,w:.03,len:.14});this.sound('rocket',m,.5);}}
    const sw=m.act>0?Math.sin(clamp(1-m.act/.75,0,1)*3.14):0,k=1/m.s;Object.assign(m.ps,{x:m.x,y:m.y,z:m.z,yaw:m.ya,vx:m.vx*k,vz:m.vz*k,tilt:0,tx:0,tz:1,air:m.drop>0,flail:false,swing:sw,twist:sw*.5,recoil:0,crouch:0,kn:null});m.ps.aim.set(dx/d,.4,dz/d);pose(m.r,m.ps,dt);}
  debris(dt){const G=this.G,C=this.K.city,fx=G.fx;for(let i=this.wrecks.length-1;i>=0;i--){const b=this.wrecks[i];b.t+=dt;b.l-=dt;if(!b.rest){b.vy-=4.2*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;const wl=b.w.length();b.q.premultiply(Q2.setFromAxisAngle(V.copy(b.w).divideScalar(wl||1),wl*dt));W.set(b.off*b.L,0,0).applyQuaternion(b.q);const x=b.x+W.x,y=b.y+W.y,z=b.z+W.z,g=ground(x,z);if(Math.random()<dt*45){fx.add(P.FIRE,x,y,z,0,.3,0,.5,.2,.5,3,3,3,1,0,1);fx.add(P.SMOKE,x,y,z,0,.3,0,2,.25,.9,.05,.045,.045,.7);}
          const L=[];C.near(x,z,.3,t=>L.push(t),y-.25);for(const t of L){C.hurt(t,500,Math.max(.2,y),b.vx||.1,b.vz,{score:1});b.vy*=.6;}
          if(y<g+.16){b.rest=true;if(z<QUAY){b.wet=1;G.sound('boomBig',b,.7);for(let j=0;j<22;j++){const a=rnd(6.28),q=rnd(.5,2);fx.add(P.SMOKE,x,SEA,z,Math.cos(a)*q,rnd(1.5,4),Math.sin(a)*q,rnd(.9,1.7),.2,.8,.66,.68,.68,.6,5,.6);}}
            else{G.sound('warshipFall',b);this.K.boom(x,g+.1,z,1.7,300,1);C.burn(x,g+.1,z,.35,20);C.burn(b.x,g+.1,b.z,.25,20);E.setFromQuaternion(b.q,'YXZ');b.q.setFromEuler(E.set(E.x*.3,E.y,E.z*.35,'YXZ'));}}}
        else if(b.wet)b.y-=dt*.25;else if(b.l<2)b.y-=dt*.3;
      M.compose(V.set(b.x,b.y,b.z),b.q,W.setScalar(b.L));b.pool.move(b.i,M);if(b.l<=0||b.y<-3){b.pool.drop(b.i);this.wrecks.splice(i,1);}}}
  draw(B){for(const m of this.mechs)if(m.st!=='gone')B.draw(m.r);}
  blips(){const L=[];for(const t of this.all())if(t.k!=='jet')L.push({alive:true,x:t.x,z:t.z,t:{smash:t.k!=='tank'}});return L;}
  left(...k){let n=0;for(const t of k)n+=this[t].filter(q=>q.alive).length;return n;}
  clear(){for(const t of this.tanks)this.pT.drop(t.i);for(const t of this.jets)this.pJ.drop(t.i);for(const s of this.ships)if(s.st!=='gone')s.pool.drop(s.i);this.tanks=[];this.jets=[];this.ships=[];this.mechs=[];this.shells=[];}
}
