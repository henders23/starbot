// David and Goliath. Four acts: the tower that gets up, breaking two of its legs, the climb while it shakes you, and its insides.
// The way out is the act that cannot be walked through: it falls with you on it.
import * as THREE from '../../vendor/three.module.min.js';
import {Geo} from '../geo.js';
import {U} from '../gfx.js';
import {P} from '../fx.js';
import {clamp,damp,lerp,rnd,pick,smooth} from '../util.js';
import {Weak} from '../giants.js';
import {ankle,plate,DECK,HALF,STEP,STAIR,THIGH} from './hull.js';
import {CZ,BX,AZ,HZ} from './map.js';
const HP=Math.PI/2,MT=[.4,.5,0],DK=[.7,.5,0],CH=[.95,.25,0],GL=g=>[0,.5,g],v=new THREE.Vector3(),u=new THREE.Vector3(),qt=new THREE.Quaternion(),X1=new THREE.Vector3(1,0,0),X2=new THREE.Vector3(0,0,1),qz=new THREE.Quaternion();
const INN={amb:new THREE.Vector3(.27,.25,.25),fog:new THREE.Vector4(.024,.027,.031,.012)};

// a gun on the decks: it turns, warns with a thin red line, then fires a burst
class Turret extends Weak{
  constructor(G,x,y,z){const W=G.world,g=new THREE.Group(),b=new THREE.Mesh(new Geo(.5).cyl(0,-.95,0,1.15,1.35,.5,0x2a2d30,DK,{s:20}).cyl(0,-.4,0,.75,.95,.8,0x6b5a2c,MT,{s:16}).build(),W.mProp),h=new THREE.Mesh(new Geo(.5).box(0,0,0,1.5,1.1,1.6,0x6d6f6c,MT,{b:.16}).box(0,.1,.75,1.1,.7,.3,0x2a2d30,DK).cyl(-.34,0,1.7,.13,.17,2,0x3a3f42,CH,{rx:HP,s:12}).cyl(.34,0,1.7,.13,.17,2,0x3a3f42,CH,{rx:HP,s:12}).box(0,.62,.2,.3,.16,.5,0xff3a18,GL(3)).build(),W.mProp);
    super(G,{n:'Deck gun',h:[1.1,1.25,1.1],hp:420,pts:260000,dead:()=>{g.visible=false;W.scene.add(this.st=new THREE.Mesh(new Geo(.5).cyl(0,-.95,0,1.15,1.35,.5,0x2a2d30,DK,{s:20}).cyl(.1,-.5,0,.4,.9,.5,0x15181a,DK,{s:9,rz:.2}).build(),W.mProp));this.st.position.set(x,y+1.25,z);}});
    g.add(b,h);g.position.set(x,y+1.25,z);W.scene.add(g);this.g=g;this.hd=h;this.aim=new THREE.Vector3(-1,0,0);this.cd=rnd(1,3);this.w=this.k=this.sh=0;this.at(x,y+1.25,z);}
  tick(dt){if(!this.alive){if(Math.random()<dt*8)this.G.fx.fire(this.x,this.y-.5,this.z,.8,1,2);return;}this.smoke(dt);const G=this.G,p=G.player,o=this.y+.1,dx=p.x-this.x,dy=p.y+1-o,dz=p.z-this.z,d=Math.hypot(dx,dy,dz);if(d>46||!p.alive||G.cin)return;
    v.set(dx+p.vx*d/70,dy,dz+p.vz*d/70).normalize();this.aim.lerp(v,1-Math.exp(-dt*3)).normalize();const a=this.aim;this.hd.lookAt(this.x+a.x,this.y+a.y,this.z+a.z);this.cd-=dt;
    if(this.w>0){this.w-=dt;const L=Math.min(30,d);G.fx.streak(this.x+a.x*L/2,o+a.y*L/2,this.z+a.z*L/2,a.x*L,a.y*L,a.z*L,.03,4,.4,.15,.7);if(this.w<=0)this.k=7;}
    else if(this.k>0){if((this.sh-=dt)<=0){this.sh=.1;this.k--;const s=.03*G.diff.spread;G.shot({x:this.x+a.x*2.8,y:o+a.y*2.8,z:this.z+a.z*2.8,dx:a.x+rnd(-s,s),dy:a.y+rnd(-s,s),dz:a.z+rnd(-s,s),v:46,dmg:5,mine:false,col:[1,.3,.12],len:2.2,push:1.2});G.fx.muzzle(this.x+a.x*2.8,o+a.y*2.8,this.z+a.z*2.8,a.x,a.y,a.z,1.3);G.sound('turretFire',this);if(!this.k)this.cd=rnd(2.4,3.8)/G.diff.agg;}}
    else if(this.cd<=0){if(G.world.sees({x:this.x+a.x*3,z:this.z+a.z*3},o+a.y*3,p,p.y+1)){this.w=.6;G.sound('tele',this,.6);}else this.cd=.5;}}
}

// how far you got, so a retry does not take it all back: the leg you broke and the deck you reached
const KEEP={leg:-1,deck:0};
export function script(G){
  const W=G.world,g=W.goliath,city=W.city,fx=G.fx,sc=W.scene,p=G.player,S={ph:'',t:0,zone:'',broken:0,fl:0,tilt:0,want:0,guns:[],kills:0},low=G.g.qn==='low';G.air.ready();
  const mesh=(geo,m=W.mProp)=>{const q=new THREE.Mesh(geo,m);q.castShadow=true;return q;},B=(...a)=>new THREE.MeshBasicMaterial({color:new THREE.Color(...a)});
  const cin=f=>{S.ct=0;p.inv=Math.max(p.inv||0,30);document.body.classList.add('cin');G.slowOn=false;G.slowT=0;G.cin=(c,r)=>{S.ct+=r;f(c,S.ct,r);};},uncin=()=>{G.cin=null;p.inv=Math.min(p.inv,1);document.body.classList.remove('cin');G.camP.set(0,0,0);};
  const put=(x,y,z,yaw,pitch=0)=>{Object.assign(p,{x,y,z,yaw,pitch,vx:0,vy:0,vz:0,dive:null,tilt:0,okX:x,okZ:z,lostT:0});G.camP.set(0,0,0);S.safe=[x,y,z];G.navT=0;};
  // through the dark into the next place, out of harm's way meanwhile
  const into=f=>{p.inv=Math.max(p.inv||0,1.2);if(!G.cut(f))f();};
  const order=o=>G.orders.give(o),alive=()=>G.enemies.reduce((n,e)=>n+(e.alive&&!e.craft?1:0),0);
  const wipe=()=>{for(const e of G.enemies)e.gone=true;G.enemies.length=0;G.air.list.length=0;G.air.raids.length=0;G.shots.length=0;G.parts.length=0;G.pick.length=0;for(const D of W.deb)for(const b of D.a)b.on=false;};
  const dust=(x,y,z,n,sp,s,c=[.42,.34,.27])=>{if(low)n*=.55;for(let i=0;i<n;i++){const a=rnd(6.283),k=rnd(.4,1);fx.add(P.SMOKE,x+Math.cos(a)*rnd(3),y+rnd(.2,1.2),z+Math.sin(a)*rnd(3),Math.cos(a)*sp*k,rnd(.3,2.2),Math.sin(a)*sp*k,rnd(1.6,3.2),s*.5,s*rnd(1.2,2),...c,.5,-.04,1.7);}};
  const boom=(x,y,z,r)=>{fx.blast(x,y,z,r);G.sound('boom',{x,z},r/4);};
  const jolt=(a,x,z,R=70)=>{const d=x===undefined?0:Math.hypot(x-p.x,z-p.z);G.shakeV=Math.min(1,G.shakeV+a*clamp(1.15-d/R,0,1));};

  // ---- which of the three places is on ----
  const zone=n=>{S.zone=n;const out=n!=='in',L=out?W.out:INN;U.uAmb.value.copy(L.amb);U.uFog.value.copy(L.fog);U.uDay.value=out?W.out.day:0;G.sun.intensity=out?W.out.sunI:.0001;G.sun.color.set(out?W.out.sunC:0xffffff);W.look.sun=out?W.out.sun:[3.5,20,2.5];
    g.group.visible=g.shade.visible=n==='sq';g.cone.visible=false;city.show(out);city.u.hole.value.set(n==='sq'?84:0,n==='sq'?64:0);if(n==='sq')city.tilt(v.set(0,0,0),qt.identity());S.tilt=S.pit=S.want=0;if(out)g.ghost=n!=='sq';};
  // the sun follows the player up on to the decks
  const cam=G.sun.shadow.camera;W.present=()=>{if(S.zone==='in')return;const s=G.sun,y=Math.max(0,p.y-2),d=W.out.sun;s.position.set(s.target.position.x+d[0],y+d[1],s.target.position.z+d[2]);s.target.position.y=y;s.target.updateMatrixWorld();if(cam.far!==150){Object.assign(cam,{left:-34,right:34,top:34,bottom:-34,far:150});cam.updateProjectionMatrix();}};

  // ---- its ankles ----
  const aG=ankle(),pG=plate(),legs=g.legs.map((l,i)=>{const core=mesh(aG),pl=[];core.matrixAutoUpdate=true;g.group.add(core);for(let k=0;k<4;k++){const q=mesh(pG);g.group.add(q);pl.push(q);}
    const k=1,w=new Weak(G,{n:'Ankle',h:[2.35,2,2.35],armour:850*k,hp:1550*k,pts:2400000,plates:[...pl],shed:m=>{sc.attach(m);const a=Math.atan2(m.position.x-l.T.x,m.position.z-l.T.z);g.drop(m,new THREE.Vector3(Math.sin(a)*rnd(6,10),rnd(5,10),Math.cos(a)*rnd(6,10)));},bare:()=>{G.say('Joint exposed');},dead:()=>legGone(l)});w.leg=l;w.core=core;w.pl=pl;l.weak=w;return l;});
  const ankles=()=>{for(const l of legs){const w=l.weak,x=l.T.x,y=l.T.y+2,z=l.T.z;if(w.alive)w.at(x,y,z);w.core.position.set(x,y,z);w.core.scale.setScalar(w.alive?1+w.flash*.06:.7);w.plates.forEach(m=>{const k=w.pl.indexOf(m),a=k*HP;m.position.set(x+Math.sin(a)*2.05,y,z+Math.cos(a)*2.05);m.rotation.y=a;});w.smoke(S.dt||0);}};

  // ---- a foot comes down ----
  const mark=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-HP),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{k:{value:0},t:{value:0}},vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float k,t;varying vec2 q;void main(){float r=length(q);if(r>1.)discard;float a=atan(q.y,q.x),e=smoothstep(.04,.0,abs(r-.96))+smoothstep(.05,.0,abs(r-k))*.8+step(r,k)*.035+smoothstep(.02,.0,abs(r-.84))*step(.5,fract(a*3.82+t))*.7;gl_FragColor=vec4(mix(vec3(0.),vec3(4.,.35,.08),min(1.,e)),.3*smoothstep(1.,.5,r)*k+min(1.,e)*.8);}'}));mark.renderOrder=3;mark.visible=false;mark.position.y=.06;sc.add(mark);
  const crushAt=(x,z,r,self)=>{const L=W.props.filter(q=>q.alive&&q.t!=='weak'&&Math.hypot(Math.max(0,Math.abs(q.x-x)-q.h[0]),Math.max(0,Math.abs(q.z-z)-q.h[2]))<r);let n=0;for(const q of L.sort((a,b)=>b.y-a.y)){if(!q.alive)continue;const a=Math.atan2(q.x-x,q.z-z);if(q.def.stone&&q.def.big){n++;W.kill(q,Math.sin(a)*9,-3,Math.cos(a)*9);dust(q.x,q.y,q.z,4,5,2.4);}else W.hurt(q,2000,Math.sin(a)*10,4,Math.cos(a)*10);}if(n)G.sound('towerCrush',{x,z});
    if(self)return n;for(const e of G.enemies)if(e.alive&&!e.craft&&!e.drop&&Math.hypot(e.x-x,e.z-z)<r)e.hurt(5000,(e.x-x)*3,12,(e.z-z)*3);return n;};
  const slam=(l,hard=1)=>{const{x,z}=l.F;crushAt(x,z,6);G.sound('golStep',{x,z},1.2);jolt(.95*hard,x,z);G.kick=Math.max(G.kick,.5*hard);dust(x,0,z,34,17,3.4);fx.add(P.RING,x,.4,z,0,0,0,.7,4,26,2.2,1.5,.9,.8);fx.decal(x,.03,z,0,1,0,12,1);fx.light(x,2,z,0xffb070,60,.25,20);for(let i=0;i<14;i++)W.chunk(x+rnd(-4,4),.5,z+rnd(-4,4),rnd(-9,9),rnd(5,13),rnd(-9,9),rnd(.2,.8),pick([0x6c665c,0x4a4a48,0x8a8274]),i%2);
    if(S.ph!=='fight')return;const dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz)||1;if(d<6.6){p.hurt(40,x,z);p.vx=dx/d*13;p.vz=dz/d*13;p.vy=5;}else if(d<14){const f=1-(d-6.6)/7.4;p.vx+=dx/d*8*f;p.vz+=dz/d*8*f;if(p.y<2)p.vy=Math.max(p.vy,3.4*f);}};
  const stepTo=(l,x,z,T,tele)=>{x=clamp(x,-76,76);z=clamp(z,-56,56);g.step(l.i,x,z,{T,lift:15,hold:.8,land:q=>{if(S.tele===q)S.tele=null;slam(q);}});G.sound('golFar',{x:l.F.x,z:l.F.z});if(tele){S.tele=l;S.tx=x;S.tz=z;}};

  // ---- act one: it gets up ----
  const wave=(L,x,z,o={})=>{L.forEach((k,i)=>{const a=i/L.length*6.28+rnd(.6),r=o.r||7;G.spawn(k,x+Math.cos(a)*r,z+Math.sin(a)*r,{drop:12+rnd(8),...o});});};
  const avenue=()=>{S.ph='street';S.w=0;order({icon:'kill',head:'Capital square',text:'Clear the square',sub:'The tower controls the city’s guns. Cut its power.',at:[30,1,0]});
    for(const[k,x,z]of[['trooper',48,6],['trooper',46,-6],['hunter',42,2],['trooper',40,-9],['trooper',50,-1],['trooper',38,10]])G.spawn(k,x,z,{idle:true,yaw:HP});};
  const street=dt=>{const n=alive();G.orders.cur?.set?.({count:`${n} left`});if(n<=1+(S.w===0?1:0)&&S.w<3){S.w++;if(S.w===1){wave(['trooper','trooper','hunter','reaper','trooper','trooper','hunter'],38,0,{r:10});G.say('More coming in');S.trem=2.2;}
        else if(S.w===2){wave(['heavy','trooper','hunter','trooper','reaper','trooper','hunter'],42,2,{r:11});G.pickup('ammo',58,10);G.pickup('hp',56,-9);S.trem=3;G.raidOn=G.air.raid({fighters:2});}
        else{order({icon:'go',text:'Get to the tower',sub:'The front door is open',at:[41,1,0],label:'Tower',reach:5,trail:true,onDone:awake});}}
    if(S.w>=3&&p.x<46&&Math.abs(p.z)<10&&S.ph==='street')awake();
    // small signs that it is no ordinary building
    if(S.trem>0&&(S.trem-=dt)<=0){jolt(.45);G.sound('golFar');G.sound('hullGroan');for(let i=0;i<16;i++)fx.add(P.SMOKE,38+rnd(2),rnd(8,44),rnd(-18,18),rnd(0,1.5),-rnd(2,4),0,rnd(1.5,3),.5,2.4,.45,.38,.3,.45,.5,.4);}};
  const WARM=new THREE.Color(1.5,.95,.5),RED=new THREE.Color(5,.35,.1);
  const eyes=k=>{g.open=k;g.lids.forEach((q,i)=>q.position.y=(i?1:-1)*(2.5+k*4.4));g.iris.material.color.setRGB(9*k,1.3*k,.35*k);g.knee.color.setRGB(.04+5*k,.04+1*k,.04+.2*k);};
  const unfold=k=>{for(const l of legs)l.up=lerp(3.2,.9,smooth(0,1,k));};
  const nav0=s=>{for(let j=0;j<W.nz;j++)for(let i=0;i<W.nx;i++){const x=W.x0+i/2,z=W.z0+j/2;if(x>-38.5&&x<38&&z>-20&&z<20||Math.abs(Math.abs(x)-25)<5.5&&Math.abs(Math.abs(z)-25)<5.5)W.nav[j*W.nx+i]+=s*60;}};
  const awake=()=>{if(S.ph==='wake')return;S.ph='wake';S.t=0;S.f=0;G.orders.clear();wipeSmall();G.sound('golFar');cin(wakeCam);};
  const wipeSmall=()=>{for(const e of G.enemies)if(e.alive&&!e.craft)e.stun=12;for(const c of G.air.list)if(c.alive)c.gone=true;};
  const wakeCam=(c,t)=>{if(t<2.9){const k=t/2.9;c.position.set(63-k*3,1.5,7.5-k*1.5);c.lookAt(34,26+k*18,0);c.fov=62;}else if(t<6.4){const k=smooth(0,1,(t-2.9)/3.5);c.position.set(lerp(99,95,k),lerp(13,8,k),lerp(9,5,k));c.lookAt(4,lerp(26,44,k),0);c.fov=72;}else{const k=(t-6.4)/3.2;c.position.set(62+k*1.5,1.5,-4);const l=legs[0];c.lookAt(lerp(36,l.F.x,smooth(0,.5,k)),lerp(34,l.F.y+4,smooth(0,.5,k)),lerp(4,l.F.z,smooth(0,.5,k)));c.fov=72;}};
  const wakeUp=(dt,rdt)=>{const t=S.t+=rdt,f=(n,a,fn)=>{if(S.f<n&&t>=a){S.f=n;fn();}};
    if(t<1.2)g.win.material.color.copy(WARM).multiplyScalar(Math.random()<.5?Math.max(.05,1-t):1.2-t*.8);
    f(1,.7,()=>{G.sound('hullGroan');jolt(.5);});f(2,1.25,()=>{g.win.material.color.copy(RED);G.sound('alarm');G.sound('golShake');jolt(.6);});if(t>1.5&&t<3)eyes(smooth(1.5,2.5,t));
    f(3,2.3,()=>{nav0(-1);G.sound('golHatch');});
    for(let i=0;i<4;i++)f(4+i,2.7+i*.42,()=>{const l=legs[[0,3,1,2][i]];stepTo(l,Math.sign(l.hip.x)*34,Math.sign(l.hip.z)*31,1.5);});if(t>2.6&&t<5)unfold((t-2.6)/2);
    f(8,3.1,()=>{g.base.set(0,24,0);G.sound('hullGroan');});if(t>3&&t<5.5&&Math.random()<dt*40){const x=rnd(-37,37),z=pick([-19,19]);fx.add(P.SMOKE,x,g.pos.y+rnd(2),z,0,-3,0,rnd(1.5,3),1,4,.4,.33,.27,.5,.6,.3);W.chunk(x,g.pos.y,z,0,0,0,rnd(.3,1),0x6c665c,0);}
    f(9,6.7,()=>{stepTo(legs[0],58,22,2.3);g.base.set(6,25,2);});if(t>9.6){uncin();fight();}};

  // ---- act two: break two of its legs ----
  const standing=()=>{eyes(1);unfold(1);g.stand(true);g.win.material.color.copy(RED);g.update(.01);};
  const gaugeOf=()=>legs.reduce((n,l)=>n+(l.weak.alive?0:1),0)>=2?0:clamp(legs.map(l=>l.weak.left).sort((a,b)=>a-b).slice(0,2).reduce((a,b)=>a+b,0)/2,0,1);
  const fight=()=>{S.ph='fight';S.t=0;S.nx=1.6;S.gt=4;S.bt=11;S.tr=5;S.am=9;S.broken=0;G.checkpoint(1);G.calm=false;G.alarm=true;G.say('Goliath');
    if(!p.alive)return;if(Math.hypot(p.x-legs[0].F.x,p.z-legs[0].F.z)<8||Math.abs(p.x)<40&&Math.abs(p.z)<22)put(60,0,-2,-HP,.25);order({icon:'break',head:'Goliath',text:'Break two of its legs',sub:'Shoot the ankles. Armour first, then the joint. Keep moving.',at:legs.map(l=>l.weak),label:'Ankle',count:'2 to go'});G.orders.gauge('Goliath',gaugeOf);
    wave(['trooper','trooper','hunter'],60,-20,{r:5});G.pickup('ammo',64,-8);G.pickup('nade',56,14);};
  const dflt=l=>[g.base.x+Math.sign(l.hip.x)*33,g.base.z+Math.sign(l.hip.z)*30];
  const battle=dt=>{const k=G.diff.agg,hurtK=S.broken?1.3:1;g.base.x=damp(g.base.x,clamp(p.x*.2,-9,9),.5,dt);g.base.z=damp(g.base.z,clamp(p.z*.3,-13,13),.5,dt);
    if((S.nx-=dt)<=0&&legs.filter(l=>l.step).length<1){const ok=legs.filter(l=>l.weak.alive&&l!==S.last||l.weak.alive&&S.broken);const T=2.5/Math.sqrt(k*hurtK);let tx=p.x+p.vx*.9,tz=p.z+p.vz*.9,b=null,bd=1e9;for(const l of ok){const H=l.H,d=Math.hypot(H.x-tx,H.z-tz);if(d<bd){bd=d;b=l;}}
        S.n=(S.n||0)+1;if(b&&(S.n%3||bd>40)){const d=Math.max(1,bd),m=Math.min(d,41);stepTo(b,b.H.x+(tx-b.H.x)/d*m,b.H.z+(tz-b.H.z)/d*m,T,true);S.last=b;}
        else{const l=pick(ok.length?ok:legs.filter(l=>l.weak.alive)),[x,z]=dflt(l);stepTo(l,x+rnd(-4,4),z+rnd(-4,4),T,true);S.last=l;}S.nx=T+rnd(1.1,2)/(k*hurtK);}
    // its chin guns
    if((S.gt-=dt)<0){const o=gunAt(S.gs=S.gs||1),d=Math.hypot(p.x-o.x,p.y+1-o.y,p.z-o.z);v.set(p.x+p.vx*d/60-o.x,p.y+.8-o.y,p.z+p.vz*d/60-o.z).normalize();if(S.gt>-.75){fx.streak(o.x+v.x*d/2,o.y+v.y*d/2,o.z+v.z*d/2,v.x*d,v.y*d,v.z*d,.04,4,.4,.15,.6);if(!S.gw){S.gw=1;G.sound('bigGunTurn',o);}}
      else if((S.gh=(S.gh||0)-dt)<0){S.gh=.085;S.gc=(S.gc||0)+1;const s=.038*G.diff.spread;G.shot({x:o.x+v.x*3,y:o.y+v.y*3,z:o.z+v.z*3,dx:v.x+rnd(-s,s),dy:v.y+rnd(-s,s),dz:v.z+rnd(-s,s),v:62,dmg:5,mine:false,col:[1,.35,.12],len:3.4,push:2});fx.muzzle(o.x+v.x*3,o.y+v.y*3,o.z+v.z*3,v.x,v.y,v.z,3);G.sound('bigGunFire',o,.6);if(S.gc>11){S.gc=0;S.gw=0;S.gs*=-1;S.gt=rnd(4,6.5)/(k*hurtK);}}}
    beam(dt,k);
    if((S.tr-=dt)<0){S.tr=rnd(14,18);if(alive()<4){const q=g.pos;const L=S.broken?['trooper','hunter','heavy']:['trooper','hunter','trooper','reaper'];L.forEach((e,i)=>G.spawn(e,q.x-12+rnd(-4,4),q.z+rnd(-5,5),{drop:q.y-2-i*.5}));G.sound('deckOpen',q);}}
    if((S.am-=dt)<0){S.am=11;const a=rnd(6.28),r=rnd(7,13);for(let i=0;i<8;i++){const x=clamp(p.x+Math.cos(a+i)*r,-76,76),z=clamp(p.z+Math.sin(a+i)*r,-56,56);if(W.free(x,z)){G.pickup(p.hp<55?'hp':'ammo',x,z);fx.add(P.RING,x,.4,z,0,0,0,.6,.5,4,.6,2,1,.8);break;}}}};
  const gunAt=s=>({x:g.pos.x+35,y:g.pos.y+1.5,z:g.pos.z+s*13});
  // the belly beam draws a burning line through wherever you are
  const beam=(dt,k)=>{if(!S.bm){if((S.bt-=dt)<0){const a=Math.atan2(p.x-g.pos.x,p.z-g.pos.z)+HP,r=19*pick([-1,1]);S.bm={t:0,a:[p.x+Math.sin(a)*r,p.z+Math.cos(a)*r],b:[p.x-Math.sin(a)*r+p.vx,p.z-Math.cos(a)*r+p.vz],k:0};G.sound('golShake',p,.5);G.sound('tele',p);}return;}
    const b=S.bm,o=u.set(g.pos.x+12,g.pos.y-2.5,g.pos.z);b.t+=dt;const q=clamp((b.t-1.15)/2.5,0,1),x=lerp(b.a[0],b.b[0],q),z=lerp(b.a[1],b.b[1],q);let dx=x-o.x,dy=-o.y,dz=z-o.z,L=Math.hypot(dx,dy,dz);dx/=L;dy/=L;dz/=L;const hit=W.ray(o.x,o.y,o.z,dx,dy,dz,L-.05,c=>c.body||c.giant||c.prop?.t==='weak'),T=hit.t,hx=o.x+dx*T,hy=o.y+dy*T,hz=o.z+dz*T,on=b.t>1.15;
    fx.streak(o.x+dx*T/2,o.y+dy*T/2,o.z+dz*T/2,dx*T,dy*T,dz*T,on?.34:.05,on?11:5,on?2.6:.5,on?.8:.2,on?1:.7);if(on)fx.streak(o.x+dx*T/2,o.y+dy*T/2,o.z+dz*T/2,dx*T,dy*T,dz*T,.95,2.4,.32,.08,.45);else{fx.add(P.GLOW,hx,hy+.1,hz,0,0,0,.08,.8,.5,6,.8,.2);}
    if(on){if((b.k-=dt)<0){b.k=.13;fx.blast(hx,hy+.3,hz,2.4);fx.light(hx,1.5,hz,0xff6a20,80,.2,16);jolt(.18,hx,hz,30);G.sound('beam',{x:hx,z:hz});if(hit.c?.prop)W.hurt(hit.c.prop,160,dx*8,2,dz*8);for(const e of G.enemies)if(e.alive&&Math.hypot(e.x-hx,e.z-hz)<2.4)e.hurt(120,dx*9,8,dz*9);if(Math.hypot(p.x-hx,p.z-hz)<2.1&&Math.abs(p.y-hy)<3)p.hurt(13,hx,hz);if(Math.random()<.5)W.smokeAt?.(hx,hz);}fx.fire(hx,hy+.2,hz,1.5,2,2.5);}
    if(q>=1){S.bm=null;S.bt=rnd(10,14)/k;}};
  const legGone=l=>{S.broken++;G.sound('golKnee',l.T);G.slowT=1.3;jolt(1);l.out=.9;for(let i=0;i<4;i++)G.dly.push({t:.15+i*.22,f:()=>boom(l.T.x+rnd(-3,3),l.T.y+rnd(2,16),l.T.z+rnd(-3,3),rnd(4,7))});if(S.tele===l)S.tele=null;
    if(S.ph!=='fight')return;if(S.broken===1){KEEP.leg=l.i;g.base.y=20;g.pitch=-Math.sign(l.hip.x)*-.055;g.roll=Math.sign(l.hip.z)*.06;l.step=null;l.F.y=0;G.say('One leg down');G.orders.cur.set({count:'1 to go'});S.nx=2.6;G.pickup('hp',clamp(l.F.x*1.25,-76,76),clamp(l.F.z*1.2,-56,56));G.pickup('ammo',clamp(l.F.x*1.25+2,-76,76),clamp(l.F.z*1.2,-56,56));G.stats.legs=(G.stats.legs||0)+1;}
    else{G.orders.cur.done?.();kneel();}};
  const kneel=()=>{KEEP.deck=0;KEEP.leg=-1;S.ph='kneel';S.t=0;S.f=0;S.bm=null;S.tele=null;G.orders.gauge();cin((c,t)=>{const k=smooth(0,3.4,t);c.position.set(lerp(-78,-82,k),lerp(3,16,k),lerp(-50,-38,k));c.lookAt(-10,lerp(38,12,smooth(.8,2.4,t)),0);c.fov=64;});};
  const kneeling=(dt,rdt)=>{const t=S.t+=rdt,f=(n,a,fn)=>{if(S.f<n&&t>=a){S.f=n;fn();}};
    f(1,.3,()=>{G.sound('golKnee');g.soft=1.9;g.base.set(0,2.5,0);g.pitch=0;g.roll=0;for(const l of legs){l.step=null;l.F.y=0;const[a,b]=[Math.sign(l.hip.x)*40,Math.sign(l.hip.z)*38];g.step(l.i,a,b,{T:1.3,lift:2,hold:.9});}});
    if(t>.4&&t<2&&Math.random()<dt*26)boom(rnd(-34,34),g.pos.y+rnd(0,20),pick([-20,20]),rnd(3,6));
    f(2,1.55,()=>{G.sound('boomBig');G.sound('golFall');jolt(1);G.freeze(.08,1);for(const q of[...W.props])if(q.alive&&q.t!=='weak'&&Math.abs(q.x)<40&&Math.abs(q.z)<23)W.kill(q,0,3,0);for(let i=0;i<16;i++)dust(rnd(-40,40),0,pick([-22,22]),5,16,5);for(const e of G.enemies)if(e.alive&&!e.craft)e.hurt(5000,0,9,0);});
    f(3,3.7,()=>G.cut(()=>{if(S.ph==='kneel'){uncin();climb();}}));if(t>5.2&&S.ph==='kneel'){uncin();climb();}};

  // ---- act three: up its back ----
  const climb=()=>{zone('climb');wipe();S.ph='climb';S.t=0;S.f=0;S.deck=0;S.cy=-4;S.gx=0;S.sh=16;S.shk=0;S.step=0;G.orders.gauge();G.checkpoint(2);G.alarm=false;G.calm=false;{const d=KEEP.deck;S.deck=Math.max(0,d-1);put([-34,-21.5,-7.5,6.8][d],DECK[d].y+2.5,CZ+2,HP,.05);}G.sound('land');
    for(const q of S.guns)if(q.alive){q.alive=false;W.remove(q.c);q.g.visible=false;const i=W.props.indexOf(q);if(i>=0)W.props.splice(i,1);}S.guns=[new Turret(G,-12.4,20,CZ+13),new Turret(G,-13,20,CZ-12),new Turret(G,11.5,34,CZ+12),new Turret(G,11.5,34,CZ-12)];bolts();
    order({icon:'go',head:'On its back',text:'Climb to the hatch',sub:'Take the stairs up, deck by deck',at:way,label:'This way',trail:false});on('trooper',-27.5,CZ-12);on('trooper',-29,CZ+12);on('hunter',-27.6,CZ-1);};
  // the next flight of stairs
  const way=()=>{const i=Math.min(S.deck,p.y>33.5?3:p.y>26.6?2:p.y>19.6?1:0),d=DECK[i],up=DECK[i+1];if(!up)return[15,36,CZ];const[s,k,n]=d.st,t=(p.z-CZ-s)*k,x=d.x1-STAIR/2;return p.x>d.x1-STAIR-.6&&t>-.5&&p.y>d.y+.25?[d.x1+1,up.y+1,CZ+s+k*(n*STEP+1.5)]:[x,d.y+1,CZ+s-k*.8];};
  const on=(k,x,z,o={})=>{const e=G.spawn(k,x,z,o);e.y=k==='wasp'?W.lvl(x,z)+4:W.lvl(e.x,e.z)||W.lvl(x,z);e.fh0=e.fh;return e;};
  const bolts=()=>{if(S.bolts)for(const b of S.bolts){b.m.removeFromParent();if(b.alive){b.alive=false;W.remove(b.c);const i=W.props.indexOf(b);if(i>=0)W.props.splice(i,1);}}S.door?.removeFromParent();
    const dg=new Geo(.4).box(0,0,0,.7,5,7.4,0x55595a,MT,{b:.15});for(const s of[-1,1])dg.box(-.4,0,s*1.9,.3,4.4,3.2,0x6d6f6c,MT,{b:.12}).box(-.56,0,s*1.9,.1,.3,2.6,0xff8030,GL(1.6),{b:.02});S.door=mesh(dg.build(),W.mHull);S.door.position.set(16.3,36.5,CZ);sc.add(S.door);
    const bg=new Geo(.5).cyl(0,0,0,.95,1.1,.7,0x2a2d30,DK,{rz:HP,s:8}).cyl(-.5,0,0,.62,.62,.6,0xff5a1e,GL(2.2),{rz:HP,s:16}).ring(-.5,0,0,.8,.12,0x8a8f92,CH,{ry:HP,s:20}).build();
    S.bolts=[[35.6,-3.6],[35.6,3.6],[38.6,0]].map(([y,z])=>{const m=mesh(bg);m.position.set(15.7,y,CZ+z);sc.add(m);const w=new Weak(G,{n:'Bolt',h:[.9,1,1],hp:520,pts:120000,dead:()=>{m.visible=false;if(S.bolts.every(b=>!b.alive))hatch();}});w.m=m;w.at(15.6,y,CZ+z);return w;});};
  const hatch=()=>{G.sound('golHatch');jolt(1);G.explode(15,36.5,CZ,5,60,undefined,null,true);S.door.removeFromParent();g.loose.push({m:S.door,v:new THREE.Vector3(-13,9,3),w:new THREE.Vector3(1,2,4),r:-60,l:5});sc.add(S.door);setTimeout(()=>0);const q=S.door;G.dly.push({t:3,f:()=>{q.removeFromParent();g.loose=g.loose.filter(d=>d.m!==q);}});
    order({icon:'go',text:'Get inside',at:[14.5,35,CZ],label:'Hatch',reach:3.2,trail:false,onDone:()=>into(hall)});};
  // the city turns under the decks; the decks themselves never move, so shooting and walking stay steady
  const under=(dt)=>{const dn=S.tilt,y=S.cy+Math.sin(G.time*.9)*.5;qt.setFromAxisAngle(X1,dn);qz.setFromAxisAngle(X2,S.pit||0);qt.multiply(qz);v.set(-S.gx,y-16,0).applyQuaternion(qt);v.y+=16;v.z+=CZ;city.tilt(v,qt);};
  const shake=dt=>{// one of its tries to throw you off: a warning, then everything slides
    if(S.shk>0){S.shk-=dt;const on=S.shk<3.1&&S.shk>.25;S.want=on?S.dir*.3:0;if(on){if(!S.warned){S.warned=1;G.sound('golShake');jolt(.8);}jolt(dt*.9);const f=5.1*dt*S.dir;if(p.alive){p.z+=f*(p.dive?.7:1);W.push(p,p.rad,p.h,.66);}for(const e of G.enemies)if(e.alive&&!e.craft&&!e.t.fly&&!e.drop){e.z+=f*1.5*(e.t.smash?.6:1);e.stun=Math.max(e.stun,.2);if(Math.abs(e.z-CZ)<HALF-.9)W.push(e,e.rad,e.h);}for(const q of[...W.props])if(q.alive&&!q.fixed&&!q.hang&&Math.abs(q.z-CZ)<HALF+1&&q.x<20&&q.x>-40&&q.y>10){q.z+=f*.9;if(Math.abs(q.z-CZ)>HALF){W.kill(q,0,0,S.dir*9);continue;}W.relink(q);W.place(q);}if(Math.random()<dt*20)fx.sparks(rnd(-36,16),p.y+.2,CZ+rnd(-18,18),0,1,S.dir,3);}
      if(S.shk<=0){S.sh=rnd(17,22);S.warned=0;}}
    else if((S.sh-=dt)<0){S.shk=4.3;S.dir=pick([-1,1]);G.say('Hold on');G.sound('hullGroan');G.sound('alarm',null,.5);G.orders.cur?.set({sub:'It is shaking you off. Run uphill or get behind a rail'});}};
  const stray=dt=>{// keep robots on the decks, and catch whoever falls
    for(const e of G.enemies){if(!e.alive||e.craft)continue;if(e.t.fly){e.fh0??=e.fh;e.fh=(W.lvl(e.x,e.z)||p.y)+e.fh0;continue;}if(e.drop)continue;const h=W.lvl(e.x,e.z);if(h){e.ox=e.x;e.oz=e.z;}else if(!(S.shk>0&&S.shk<3.1)&&Math.hypot(e.vx,e.vz)<9&&e.ox!==undefined&&e.y>11){e.x=e.ox;e.z=e.oz;e.vx=e.vz=0;}if(e.y<11){G.kill(e,0,0,0,'space');}}
    for(const D of W.deb)for(const b of D.a)if(b.on&&b.y<8&&b.z>CZ-34)b.on=false;for(const b of G.parts)if(b.y<8&&b.z>CZ-34)b.l=0;
    const h=W.lvl(p.x,p.z);if(h&&Math.abs(p.z-CZ)<HALF-2.5&&p.y>h-.5&&p.y<h+.8&&!(S.shk>0))S.safe=[p.x,p.y+.1,p.z];if(p.y<10.5&&p.alive){const[a,b,c]=S.safe;S.fl=.8;put(a,b+1.2,c,p.yaw,p.pitch);G.sound('land');G.say('It caught a cable');p.hurt(18,a,c);p.inv=1.5;}};
  const stride=(dt,v0)=>{S.gx+=dt*v0;if((S.step-=dt)<0){S.step=2.3;G.sound('golFar');jolt(.2);S.cy-=.0;}// it walks through the city as you climb
    if(v0&&(S.cr=(S.cr||0)-dt)<0){S.cr=.5;city.crush(S.gx+34,0,56,-1,0,t=>{const x=t.x-S.gx,y=S.cy;for(let i=0;i<(low?3:7);i++)fx.add(P.SMOKE,x+rnd(-12,12),y+rnd(2,t.h*.8),t.z+CZ+rnd(-12,12),rnd(-3,3),rnd(1,5),rnd(-3,3),rnd(2.5,4.5),5,15,.34,.27,.22,.55,0,.5);G.sound('towerCrush',{x,z:t.z+CZ},.7);});}};
  const climbing=dt=>{const t=S.t+=dt;if(t<2)S.cy=damp(S.cy,-4,2,dt);else S.cy=damp(S.cy,-26,.9,dt);if(t>2&&!S.f){S.f=1;G.say('It is getting up');G.sound('golKnee');G.sound('golShake');jolt(1);}if(t>2&&t<5)jolt(dt*1.3);
    S.tilt=damp(S.tilt,S.want,2.4,dt);if(t>5){shake(dt);stride(dt,p.alive?4.2:0);}under(dt);stray(dt);for(const q of S.guns)q.tick(dt);
    const d=p.y>33.5?3:p.y>26.5?2:p.y>19.5?1:0;if(d>S.deck&&p.y>=DECK[d].y-.1&&Math.abs(p.y-DECK[d].y)<.4){S.deck=KEEP.deck=d;if(d===1){on('trooper',-15,CZ+4);on('hunter',-16,CZ-4);on('trooper',-13.5,CZ+8);G.pickup('hp',-20.5,CZ-9);G.pickup('ammo',-20.5,CZ+9);G.dly.push({t:7,f:()=>{if(S.ph!=='climb')return;S.raid=G.air.raid({fighters:2,floor:18,around:{x:-4,z:CZ}});G.sound('fighterStart');G.say('It is launching fighters');}});}
        if(d===2){on('heavy',-1,CZ-8);on('trooper',-3,CZ+4);on('hunter',-2,CZ+9);on('wasp',0,CZ);on('trooper',-6,CZ-4);G.pickup('hp',-7,CZ+15);G.pickup('ammo',-7,CZ+13.6);}
        if(d===3){on('hunter',12,CZ-7);on('trooper',12,CZ+7);on('trooper',13,CZ+3);on('wasp',9,CZ-5);on('wasp',9,CZ+5);order({icon:'break',head:'The hatch',text:'Shoot off the hatch bolts',sub:'Three bolts hold it shut',kill:S.bolts,label:'Bolt'});}}
    // the engine deck breathes fire
    flames(dt);if((S.am-=dt)<0){S.am=13;const q=S.safe;G.pickup(p.hp<50?'hp':'ammo',q[0],q[2]);}};
  const VENT=[[-31,14,-8],[-32,14,8],[-17,20,8],[-16,20,-9],[-5,27,-12],[-5,27,12]];
  const flames=dt=>{const k=(G.time*.28)%1,i0=Math.floor(G.time*.28)%2;VENT.forEach(([x,y,z],i)=>{if(i%2!==i0)return;const Z=CZ+z,h=i>3?2.3:1.6;if(k<.28){if(Math.random()<dt*30)fx.sparks(x,y+h,Z,0,1,0,2);return;}if(k>.8)return;if(Math.random()<dt*(low?26:50))fx.add(P.FIRE,x+rnd(-.5,.5),y+h,Z+rnd(-.5,.5),rnd(-1,1),rnd(7,13),rnd(-1,1)+S.tilt*12,rnd(.4,.8),.8,2.6,3.2,3.2,3.2,1,-.3,1);if(Math.random()<dt*8)fx.light(x,y+4,Z,0xff7a20,60,.2,15);if(Math.hypot(p.x-x,p.z-Z)<2.1&&p.y>y-1&&p.y<y+5&&(S.bn=(S.bn||0)-dt)<0){S.bn=.35;p.hurt(7,x,Z);}});};

  // ---- act four: inside. First what keeps it upright ----
  const gy=[[-9,-6],[9,-6],[0,7]].map(([x,z],i)=>{const q=new THREE.Group(),r=[3,2.35,1.7].map((R,k)=>{const m=mesh(new Geo(.4).ring(0,0,0,R,.24-.03*k,[0x8a8f92,0x80691f,0x8a8f92][k],CH,{s:40}).box(0,R,0,.7,.5,.7,0x2a2d30,DK).box(0,-R,0,.7,.5,.7,0x2a2d30,DK).build());q.add(m);return m;}),c=mesh(new Geo(.4).ball(0,0,0,1,0xffa040,GL(2.4),{s:18}).build());q.add(c);q.position.set(BX+x,4.3,AZ+z);sc.add(q);return{q,r,c,i,sp:1};});
  const hall=()=>{zone('in');wipe();city.show(false);S.ph='hall';S.t=0;S.lur=0;G.checkpoint(3);put(BX-14,0,AZ+.5,HP);S.wk=2.4;S.w=0;G.orders.gauge();
    for(const q of gy){if(q.w?.alive)continue;q.sp=1;q.c.visible=true;q.q.position.y=4.3;q.q.rotation.set(0,0,0);q.w=new Weak(G,{n:'Gyro',h:[1.5,1.6,1.5],armour:0,hp:1500,pts:1200000,dead:()=>gyro(q)});q.w.at(q.q.position.x,4.3,q.q.position.z);}
    order({icon:'break',head:'Inside Goliath',text:'Smash the balance gyros',sub:'Without them it cannot stay on its feet',kill:gy.map(q=>q.w),label:'Gyro'});for(const[k,x,z]of[['trooper',4,2],['hunter',8,1],['trooper',-2,-3],['trooper',12,5],['hunter',5,11]])G.spawn(k,BX+x,AZ+z);};
  const lurch=(k=1)=>{S.lur=1.5*k;S.ld=pick([-1,1]);G.sound('golStep');G.sound('hullGroan');jolt(.9*k);for(let i=0;i<20;i++){const r=W.roomAt(p.x,p.z);if(!r)break;W.chunk(rnd(r.x+2,r.x+r.w-2),r.h-1,rnd(r.z+2,r.z+r.d-2),0,-2,0,rnd(.15,.5),0x4c5254,i%2);}};
  const gyro=q=>{q.c.visible=false;q.drop=1;lurch(1);const n=gy.filter(q=>q.w.alive).length;G.say(n?'It staggers':'It is losing its balance');const L=n===2?['crusher','trooper','hunter','reaper']:n===1?['heavy','hunter','reaper','trooper','trooper']:[];L.forEach((k,i)=>G.spawn(k,BX+rnd(-12,12),AZ+rnd(-10,10),{drop:12}));G.pickup(n===1?'hp':'ammo',BX+rnd(-4,4),AZ);
    if(!n){G.dly.push({t:1.4,f:()=>{if(S.ph!=='hall')return;holeOpen();}});}};
  const pit=new THREE.Mesh(new THREE.CircleGeometry(2.6,28).rotateX(-HP),B(.9,.16,.04));pit.position.set(BX,.05,AZ-1);pit.visible=false;sc.add(pit);
  const holeOpen=()=>{G.explode(BX,.5,AZ-1,5,70,undefined,null,Math.hypot(p.x-BX,p.z-AZ+1)<7);pit.visible=true;G.sound('golHatch');lurch(.7);order({icon:'go',text:'Drop through the floor',sub:'The heart is underneath',at:[BX,.5,AZ-1],label:'Down',reach:2.2,onDone:()=>into(heart)});};
  const inHall=dt=>{S.t+=dt;tread(dt);for(const q of gy){const t=G.time*q.sp;if(q.drop){q.sp=damp(q.sp,0,.8,dt);q.q.position.y=damp(q.q.position.y,1.5,2.2,dt);if(Math.random()<dt*9)fx.fire(q.q.position.x+rnd(-2,2),1+rnd(2),q.q.position.z+rnd(-2,2),1,1,2);}else q.w.smoke(dt);q.r[0].rotation.set(t*1.3,t*.4,0);q.r[1].rotation.set(0,t*2.1,t*.9);q.r[2].rotation.set(t*2.7,0,t*1.6);q.c.scale.setScalar(1+(q.w.flash||0)*.15+.05*Math.sin(G.time*8));}
    if(!S.w&&alive()<3&&S.t>6){S.w=1;wave(['trooper','hunter','reaper','trooper'],BX+6,AZ,{r:6,drop:11});}if(pit.visible&&Math.random()<dt*20)fx.add(P.SMOKE,BX+rnd(-2,2),.2,AZ-1+rnd(-2,2),0,rnd(1,3),0,rnd(1,2),.5,1.8,.5,.16,.06,.4);};
  // every step it takes is felt inside
  const tread=dt=>{if((S.wk-=dt)<0){S.wk=2.6;G.sound('golFar');jolt(.32);for(let i=0;i<5;i++)fx.add(P.SMOKE,p.x+rnd(-8,8),rnd(5,9),p.z+rnd(-8,8),0,-1.5,0,rnd(1,2),.2,1,.3,.28,.26,.35,.4,.3);}
    if(S.lur>0){S.lur-=dt;const f=3.2*S.ld*dt*Math.min(1,S.lur*2);if(p.alive){p.z+=f;W.push(p,p.rad,p.h,.66);}for(const e of G.enemies)if(e.alive&&!e.t.fly&&!e.drop){e.z+=f*1.4;W.push(e,e.rad,e.h);}G.rr=damp(G.rr,S.ld*.09,6,dt*3);}};

  // ---- the heart ----
  const H={q:new THREE.Group(),pet:[],val:[]};{const gm=new THREE.IcosahedronGeometry(3.3,4),a=gm.attributes.position;for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i);const n=v.clone().normalize(),k=1+.13*Math.sin(n.x*5+1)*Math.sin(n.y*6)+.1*Math.sin(n.z*8+n.y*3);v.multiplyScalar(k);if(n.y<-.2)v.multiplyScalar(1+(-n.y-.2)*.28);a.setXYZ(i,v.x,v.y,v.z);}gm.computeVertexNormals();
    H.core=new THREE.Mesh(gm,new THREE.ShaderMaterial({uniforms:{b:{value:0},t:{value:0},w:{value:0}},vertexShader:'uniform float b;varying vec3 n,e,l;void main(){l=position;vec3 q=position*(1.+b*.09*(1.+.5*sin(position.y*1.7)));vec4 m=modelViewMatrix*vec4(q,1.);n=normalMatrix*normal;e=-m.xyz;gl_Position=projectionMatrix*m;}',fragmentShader:'uniform float b,t,w;varying vec3 n,e,l;float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5);}float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1)),f.x),f.y),f.z);}void main(){float f=max(0.,dot(normalize(n),normalize(e))),a=ns(l*1.1+vec3(0.,-t*.6,0.)),c=ns(l*2.6+a*2.);float ve=smoothstep(.1,.0,abs(c-.5));vec3 k=mix(vec3(.16,.02,.01),vec3(1.5,.22,.04),a*a)*(.5+f*.7);k+=vec3(7.,1.9,.35)*ve*(.3+b*1.5)+vec3(2.,.5,.1)*pow(1.-f,3.)*(.4+b);gl_FragColor=vec4(mix(k,vec3(9.,8.,7.),w),1.);}'}));H.q.add(H.core);H.q.position.set(BX,9,HZ);sc.add(H.q);
    const pg=new Geo(.3);pg.add(new THREE.SphereGeometry(4.3,5,8,0,HP/2*.94,.5,2.1),0,0,0,0x5f6668,MT).add(new THREE.SphereGeometry(4.5,3,6,.14,.5,.8,1.4),0,0,0,0x7a5a24,MT);const pq=pg.build(),pm=W.mProp;for(let i=0;i<8;i++){const a=i*HP/2,o=new THREE.Group(),m=mesh(pq,pm);o.rotation.y=a;o.add(m);H.q.add(o);H.pet.push(m);}}
  const valveG=new Geo(.5).cyl(0,0,0,1.15,1.3,.8,0x2a2d30,DK,{rx:HP,s:20}).ring(0,0,.55,1.05,.16,0x9a3a20,MT,{s:28}).box(0,0,.55,2,.16,.14,0x9a3a20,MT).box(0,0,.55,.16,2,.14,0x9a3a20,MT).cyl(0,0,.5,.45,.45,.5,0xff7a28,GL(2.6),{rx:HP,s:16}).build();
  const heart=()=>{zone('in');wipe();S.ph='heart';S.t=0;S.bp=0;S.w=0;S.open=0;S.dying=0;S.wk=2.6;G.checkpoint(4);put(BX+6,13,HZ+14,Math.PI+.4,.16);G.orders.gauge();H.core.material.uniforms.w.value=0;H.core.visible=true;
    for(const q of H.val){q.m.removeFromParent();if(q.alive)off(q);}H.val=[0,1,2,3].map(i=>{const t=i*HP+.785,x=BX+Math.cos(t)*11.6,z=HZ+Math.sin(t)*11.6,m=mesh(valveG);m.position.set(x,3.6,z);m.rotation.y=Math.atan2(-Math.cos(t),-Math.sin(t));sc.add(m);const w=new Weak(G,{n:'Valve',h:[1.15,1.2,1.15],hp:850,pts:480000,dead:()=>valve(w)});w.m=m;w.ang=t;w.at(x,3.6,z);return w;});if(H.w?.alive)off(H.w);
    H.w=new Weak(G,{n:'Heart',h:[3.1,3.3,3.1],hp:4400,pts:9000000,dead:burst});H.w.off=true;H.w.at(BX,9,HZ);order({icon:'break',head:'The heart',text:'Shut off its arteries',sub:'Four valves, one on each pillar',kill:H.val,label:'Valve'});wave(['hunter','trooper','trooper','trooper'],BX+4,HZ-10,{r:5});};
  const off=w=>{w.alive=false;W.remove(w.c);const i=W.props.indexOf(w);if(i>=0)W.props.splice(i,1);};
  const valve=w=>{w.m.visible=false;w.jet=1;G.sound('coolantGo',w);lurch(.6);const n=H.val.filter(q=>q.alive).length;if(n===3)wave(['reaper','hunter','trooper'],BX,HZ+11,{r:5});if(n===2)wave(['crusher','trooper','hunter'],BX,HZ-11,{r:5});if(n===1)wave(['heavy','trooper','hunter'],BX+11,HZ,{r:4});G.pickup(n%2?'ammo':'hp',BX+Math.cos(w.ang)*9.6,HZ+Math.sin(w.ang)*9.6);
    if(!n){S.open=1;H.w.off=false;G.alarm=true;G.say('The heart is open');G.sound('coreOpen');order({icon:'break',urgent:true,text:'Blow the heart',sub:'It throws out a ring of fire on every fourth beat. Dive through it',kill:[H.w],label:'Heart'});G.orders.gauge('Heart',()=>H.w.hp/H.w.max);wave(['hunter','trooper','trooper'],BX-10,HZ,{r:4});G.pickup('hp',BX+9,HZ);G.pickup('ammo',BX-9,HZ);}};
  const inHeart=(dt,rdt)=>{S.t+=dt;tread(dt);const k=S.open?1.35:.8,o=S.bp;S.bp+=dt*k;const f=S.bp%1,b=Math.exp(-f*5)+.6*Math.exp(-Math.max(0,f-.22)*7)*(f>.22?1:0),M=H.core.material.uniforms;M.b.value=b;M.t.value=G.time;W.beatK=b;if(Math.floor(o)!==Math.floor(S.bp)){G.sound('beat');jolt(.13);fx.light(BX,9,HZ,0xff5020,90,.35,24);S.bn2=(S.bn2||0)+1;if(S.open&&!S.dying&&S.bn2%4===0)ring();if(S.open&&S.bn2%16===0&&alive()<3)wave(['trooper','hunter','reaper'],BX+rnd(-9,9),HZ+rnd(-9,9),{r:4});}
    H.pet.forEach((m,i)=>{const t=S.open?smooth(0,1.6,S.opT=(S.opT||0)+(i?0:dt)):0;if(!S.open)S.opT=0;m.position.set(Math.cos(.37)*t*1.2,t*(i%2?2.6:-2.2),-Math.sin(.37)*t*1.2);m.rotation.z=(i%2?-1:1)*t*.5;});
    for(const q of H.val){if(q.alive)q.smoke(dt);else if(Math.random()<dt*(low?14:30)){const c=-Math.cos(q.ang),s=-Math.sin(q.ang);fx.add(P.SMOKE,q.x,q.y,q.z,c*rnd(5,9)+rnd(-1,1),rnd(0,3),s*rnd(5,9)+rnd(-1,1),rnd(.6,1.3),.3,2,.62,.5,.44,.34,0,1);}}H.w.smoke(dt);H.w.flash*=.9;
    for(const r of S.rings||[]){r.t+=dt;r.r=5+r.t*9;if(!r.hit&&Math.abs(Math.hypot(p.x-BX,p.z-HZ)-r.r)<.8){if(p.y<.9&&!(p.dive&&!p.dive.land)){r.hit=1;p.hurt(20,BX,HZ);p.vy=3;}}const n=low?16:30;for(let i=0;i<n;i++){if(Math.random()>dt*26)continue;const a=i/n*6.283+rnd(.2);fx.add(P.FIRE,BX+Math.cos(a)*r.r,.25,HZ+Math.sin(a)*r.r,Math.cos(a)*6,rnd(.5,1.6),Math.sin(a)*6,rnd(.25,.45),.6,1.1,3.2,3.2,3.2,1,-.3,1);}}S.rings=(S.rings||[]).filter(r=>r.t<1.9);
    if(S.dying){S.dying+=rdt;M.w.value=smooth(0,2,S.dying);G.slowT=.2;if(Math.random()<rdt*9)boom(BX+rnd(-9,9),rnd(3,15),HZ+rnd(-9,9),rnd(3,6));if(S.dying>2.3){S.fl=1.2;G.sound('finalBlast');uncin();ride();}}};
  const ring=()=>{(S.rings||=[]).push({t:0});G.sound('novaFire',{x:BX,z:HZ});fx.add(P.RING,BX,.5,HZ,0,0,0,1.9,10,44,5,1.3,.3,.9);jolt(.3);};
  const burst=()=>{if(S.ph!=='heart')return;S.dying=.01;G.orders.gauge();G.orders.clear();G.sound('golHeart');for(const e of G.enemies)if(e.alive)e.hurt(5000,0,9,0);const a=Math.atan2(p.x-BX,p.z-HZ);cin((c,t)=>{c.position.set(BX+Math.sin(a+t*.12)*(13-t),4.5+t*.6,HZ+Math.cos(a+t*.12)*(13-t));c.lookAt(BX,8.6,HZ);c.fov=62;});};

  // ---- the ride down ----
  const ride=()=>{zone('climb');wipe();S.ph='ride';S.t=0;S.f=0;S.fr=18;S.cy=-26;S.gx=260;S.shk=0;S.sh=99;S.dir=1;G.checkpoint(5);G.alarm=true;G.calm=false;S.guns.forEach(q=>{if(q.alive){off(q);q.g.visible=false;}});if(S.bolts)S.bolts.forEach(q=>{if(q.alive)off(q);q.m.visible=false;});S.door?.removeFromParent();
    put(12,34.3,CZ,-HP,-.05);p.hp=Math.max(p.hp,60);G.sound('golFall');jolt(1);order({icon:'escape',urgent:true,text:'It is going over. Run for the tail and jump',at:[-36,15,CZ],label:'Jump',trail:false,time:26,onFail:()=>{if(S.ph==='ride')lose();}});};
  const lose=()=>{p.inv=0;G.explode(p.x,p.y+1,p.z,7,300);p.hurt(9999,p.x+1,p.z);};
  const riding=dt=>{const t=S.t+=dt,k=clamp(t/24,0,1);S.want=.06+k*k*.62;S.tilt=damp(S.tilt,S.want,2,dt);S.pit=-.12*k;S.cy=-26+k*k*14;S.gx+=dt*(3+k*9);under(dt);stride(dt,.001);stray(dt);S.fr-=dt*(t<2.5?.5:2.35);jolt(dt*(.5+k*.8));
    const f=(1.5+k*4.4)*dt;if(p.alive){p.z+=f;W.push(p,p.rad,p.h,.66);}
    if((S.ex=(S.ex||0)-dt)<0){S.ex=rnd(.12,.34);const x=S.fr+rnd(0,7),z=CZ+rnd(-18,18),y=(W.lvl(x,z)||34)+rnd(0,2);boom(x,y,z,rnd(3,7.5));jolt(.2);for(let i=0;i<5;i++)W.chunk(x,y,z,rnd(-14,4),rnd(4,14),rnd(-6,10),rnd(.3,1.3),pick([0x6d6f6c,0x2a2d30,0x6b5a2c]),i%2);}
    for(let i=0;i<(low?1:3);i++)if(Math.random()<dt*50){const z=CZ+rnd(-19,19);fx.fire(S.fr+rnd(0,4),(W.lvl(S.fr+1,z)||34)+.3,z,2.6,1,4);}if(p.x>S.fr+.6&&p.alive&&(S.bn=(S.bn||0)-dt)<0){S.bn=.3;p.hurt(11,p.x+2,p.z);}
    if(Math.random()<dt*1.4){const x=clamp(p.x-rnd(4,12),-36,14),z=CZ+rnd(-14,14);const y=W.lvl(x,z);if(y){fx.add(P.RING,x,y+.15,z,0,0,0,.9,3.4,1,6,1,.3,.9);G.dly.push({t:.9,f:()=>{if(S.ph==='ride')G.explode(x,y+.4,z,3.4,55);}});}}
    if(t>1.2&&!S.f){S.f=1;on('trooper',-15,CZ+6);on('hunter',-28,CZ-6);on('trooper',-29,CZ+7);on('reaper',-15,CZ-5);}
    if(p.alive&&p.x<-35&&p.y<18)leap();};
  const leap=()=>{S.ph='out';for(const q of[...W.props])if(q.alive&&q.def.fx==='missiles'){q.alive=false;W.remove(q.c);W.place(q);W.props.splice(W.props.indexOf(q),1);}S.t=0;S.f=0;G.orders.cur?.done?.();G.orders.clear();G.alarm=false;wipe();S.fl=.7;zone('sq');g.ghost=true;g.unsolid();g.unbody();G.sound('airRush');for(const l of legs){l.weak.core.visible=false;l.weak.pl.forEach(m=>{if(m.parent===g.group)m.visible=false;});if(l.weak.alive)off(l.weak);l.step=null;l.F.y=0;}
    g.soft=3;g.base.set(-6,24,-26);g.pos.copy(g.base);g.pitch=0;g.roll=.25;eyes(1);put(78,0,-3,-HP+.25,.1);for(const q of[...W.props])if(q.alive&&Math.hypot(q.x-78,q.z+3)<5)W.kill(q,0,0,0);
    cin((c,t)=>{const k=smooth(0,7,t);c.position.set(82.3+k*.8,1.3+k*1.3,-5.6-k*1.2);c.lookAt(0,lerp(44,16,smooth(1,4.2,t)),lerp(-14,26,smooth(1,4.5,t)));c.fov=68;});};
  const over=(dt,rdt)=>{const t=S.t+=rdt,k=clamp(t/4,0,1),a=.25+Math.pow(k,2.6)*(HP-.25),f=(n,s,fn)=>{if(S.f<n&&t>=s){S.f=n;fn();}};g.roll=a;g.base.set(-6+k*4,24-k*3.5,-26+k*k*26);g.pos.copy(g.base);p.vx=p.vz=0;if(t>1&&t<3.9&&Math.random()<dt*22){const h=rnd(10,60);boom(rnd(-30,34),g.pos.y+Math.cos(a)*h+rnd(4),g.pos.z+Math.sin(a)*h,rnd(5,10));}
    f(1,.2,()=>G.sound('golFall'));f(2,1.4,()=>{G.sound('hullGroan');});
    f(3,3.95,()=>{G.sound('finalBlast');G.sound('boomBig');jolt(1);G.shakeV=1;G.freeze(.1,1);crushAt(0,34,38,1);city.crush(-2,92,52,0,1);W.damage+=12e6;for(let i=0;i<(low?30:70);i++){const x=rnd(-40,40),z=rnd(-10,80);fx.add(P.SMOKE,x,rnd(1,5),z,rnd(-16,26),rnd(2,11),rnd(-22,8),rnd(3,6),5,rnd(12,20),.42,.33,.26,.6,0,.8);}for(let i=0;i<8;i++)boom(rnd(-34,34),rnd(4,14),rnd(0,66),rnd(8,13));g.win.material.color.setRGB(.05,.02,.02);eyes(.0);});
    f(4,6.6,()=>G.win());if(t>4&&t<11&&Math.random()<dt*14)boom(rnd(-34,34),rnd(2,18),rnd(-4,66),rnd(4,9));// the dust comes down the avenue at you, tossing the cars as it passes
    if(t>3.95&&t<7.4){const q=t-3.95,x=40+q*17,n=low?2.2:4.5;S.du=(S.du||0)+dt*26*n*(q<2.4?1:.35);while(S.du>1){S.du--;const y=Math.pow(Math.random(),1.6)*13,c=rnd(.8,1.25);fx.add(P.SMOKE,Math.min(x,80)+rnd(-7,2),y+1,rnd(-15,15),rnd(8,17),rnd(.4,3),rnd(-2,2),rnd(1.8,3.2),4,rnd(9,15),.5*c,.37*c,.27*c,.75,-.02,.9);}
      if(Math.random()<dt*26)W.chunk(x-2,rnd(1,5),rnd(-13,13),rnd(10,24),rnd(4,12),rnd(-4,4),rnd(.25,1.1),pick([0x6c665c,0x4a4a48,0x8a8274]),1);if(Math.random()<dt*9)boom(39+rnd(4),rnd(3,30),rnd(-4,55),rnd(5,9));if(Math.random()<dt*14)fx.fire(40+rnd(3),rnd(1,16),rnd(-4,40),3,2,5);
      for(const o of[...W.props])if(o.alive&&!o.fixed&&o.x>38&&o.x<Math.min(x,74)&&Math.abs(o.z)<17&&!o.def?.big)W.kill(o,11,6,rnd(-3,3));jolt(dt*(1.9-q*.4));}};

  const play={street,fight:battle,climb:climbing,hall:inHall,ride:riding};
  const aimCone=()=>{const c=g.cone,on=S.zone==='sq'&&g.open>.3&&S.ph!=='out';c.visible=on;if(!on)return;g.eye.getWorldPosition(v);u.set(p.x,p.y+1,p.z).sub(v);const L=u.length();c.position.copy(v);c.quaternion.setFromUnitVectors(Y1,u.normalize());c.scale.set(5+L*.02,L,5+L*.02);c.material.uniforms.k.value=g.open*(G.cin?.3:.6);};
  S.rings=[];return{S,legs,H,gy,way,jump(ph){({climb,hall,heart,ride,leap,fight:()=>{standing();fight();},awake,kneel})[ph]();},
    start(cp=0){S.fl=0;G.calm=!cp;if(cp>=2&&!p.hidden){p.give(2);}
      if(cp===0){KEEP.leg=-1;KEEP.deck=0;zone('sq');g.fold();unfold(0);eyes(0);g.update(.01);nav0(1);avenue();if(G.op.free)G.arrive({outdoor:true});}else if(cp===1){zone('sq');standing();put(62,0,0,-HP,.2);fight();const l=legs[KEEP.leg];if(l){l.weak.hp=0;off(l.weak);l.weak.pl.forEach(m=>m.visible=false);legGone(l);}}else if(cp===2)climb();else if(cp===3)hall();else if(cp===4)heart();else ride();},
    update(dt){S.dt=dt;play[S.ph]?.(dt);},
    // drawn frames, so the cut scenes run on real time
    present(dt,rdt){S.dt=dt;if(!dt)return;if(S.fl>0||G.space.flash>0&&!G.arr){S.fl=Math.max(0,S.fl-rdt*1.5);G.space.flash=S.fl;}if(S.zone==='sq'){if(S.ph==='wake')wakeUp(dt,rdt);else if(S.ph==='kneel')kneeling(dt,rdt);else if(S.ph==='out')over(dt,rdt);g.update(dt);if(S.ph!=='out')ankles();g.shade.position.set(g.pos.x+6,.05,g.pos.z-2);g.shade.material.uniforms.k.value=S.ph==='out'?.3:.42;}
      else if(S.ph==='heart')inHeart(dt,rdt);if(S.zone==='climb')for(const d of[...g.loose])g.fall(d,dt);aimCone();
      const l=S.tele,m=mark;m.visible=!!l?.step&&S.ph==='fight';if(m.visible){m.position.set(S.tx,.07,S.tz);m.scale.set(14,1,14);m.material.uniforms.k.value=clamp(l.step.t/l.step.T,0,1);m.material.uniforms.t.value=G.time;}},
    key(k){if(S.ph==='wake'&&S.t>1&&(k==='Space'||k==='Enter')){nav0(S.f<3?-1:0);for(const l of legs)l.step=null;uncin();standing();fight();return true;}},
    dispose(){W.present=null;U.uDay.value=0;}};
}
const Y1=new THREE.Vector3(0,1,0);
