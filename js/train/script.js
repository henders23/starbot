// Runaway train, car by car:
//   0 land on the tail   1 the first gantries   2 fuel   3 the swarm in the tunnel   4 the rail cutter   5 scrap and grinders
//   6 the Marauder       7 the jump to light speed       8 three regulators          9 the Conductor, then cut the engine loose
// Step on to a car and the couplings behind you can be shot: both gone, and everything back there is left behind, robots included.
import * as THREE from '../../vendor/three.module.min.js';
import {Geo} from '../geo.js';
import {uber,U} from '../gfx.js';
import {clamp,damp,rnd,pick,smooth,lerp} from '../util.js';
import {P} from '../fx.js';
import {Target} from '../space.js';
import {PITCH,LEN,HALF,NAMES} from './cars.js';
import {SUN,SUNC,LAMP} from './track.js';
import {Marks} from './marks.js';
import {Cutter} from './cutter.js';
const HP=Math.PI/2,MT=[.4,.5,0],DK=[.7,.5,0],CH=[.95,.25,0],GL=g=>[0,.5,g],X=i=>i*PITCH,CP=[0,3,5,7,9];
// who is on each car when you get there: [kind, metres along, metres across]
const CREW=[[['trooper',15,1.5],['trooper',19,-2],['hunter',23,2],['trooper',24,-4]],
  [['trooper',9,0],['trooper',12,-3.8],['hunter',17,1.5],['trooper',20,-1],['trooper',24,2],['trooper',23,-3]],
  [['trooper',10,0],['hunter',14,2],['trooper',19,-1.5],['trooper',23,1.5],['wasp',16,0],['wasp',23,-3]],
  [['trooper',21,3],['trooper',22,-3]],
  [['trooper',13,-3],['hunter',18,0],['trooper',23,1]],
  [['trooper',12,2],['grinder',23,2.5],['grinder',24,-1.5],['hunter',17,4]],
  [],[['trooper',15,0],['trooper',20,2],['hunter',23,-3]],
  [['heavy',17,0],['trooper',12,-3],['trooper',13,4],['hunter',22,1],['trooper',23,-4]],[]];
const GOAL=[['Stop the convoy','Armour plate for the Ironmonger. Fight forward to the engine'],['Clear the container car','Low beams cross the line. Dive under them'],['Get across the fuel car','Anything yellow burns'],['Get through the robot transport','Most of the cargo is asleep'],['Hold the ore car',''],['Clear the scrap car','Let the grinders miss'],['Get past the Marauder','Kill him, or cut his car loose'],['Cross the loose freight','Nothing here is tied down'],['Destroy the three regulators','They feed the shield round the engine'],['Kill the Conductor','']];
const GATES=[1,3,4,5,7,8];

// a sheet of force across the front of a car
function gate(w,i){const x=X(i)+LEN-.6,g=new Geo(.6);for(const s of[-1,1])g.box(x,1.6,s*5.75,.7,3.4,.5,0x3a3e41,DK,{b:.08}).box(x-.2,1.6,s*5.45,.3,3,.14,0xff5a30,GL(5));g.box(x,.1,0,.6,.16,11.4,0x3a3e41,DK,{b:.04});
  const r=w.train.parts[i].r,f=new THREE.Mesh(new THREE.PlaneGeometry(11.2,3.3).rotateY(-HP),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{t:{value:0},k:{value:1}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 u;uniform float t,k;void main(){vec2 p=u*vec2(11.2,3.3)*1.6;vec2 r=vec2(1.,1.732),h=r*.5;vec2 a=mod(p,r)-h,b=mod(p-h,r)-h;vec2 g=dot(a,a)<dot(b,b)?a:b;g=abs(g);float d=max(g.x,dot(g,normalize(r))),e=smoothstep(.4,.5,d);float s=.5+.5*sin(u.y*9.-t*4.+u.x*3.);float q=smoothstep(.5,.46,abs(u.x-.5))*smoothstep(.5,.44,abs(u.y-.5)),c=step(1.-k,fract(sin(dot(floor(p*3.),vec2(12.9,78.2)))*437.5));gl_FragColor=vec4(vec3(1.,.26,.08)*(e*(.5+s*1.1)+.1+.14*s)*q*c,1.);}'})),post=new THREE.Mesh(g.build(),w.mHull);
  f.position.set(x,1.72,0);f.renderOrder=6;const c=w.solid(x-.2,0,-6,x+.2,3.4,6,{wall:1});w.scene.add(f,post);w.off.push(()=>f.material.dispose());
  return{i,c,f,post,open:false,sync(){const o=w.train.parts[i];post.visible=!o.burst&&!o.gone&&r.mesh.visible;f.visible=r.mesh.visible&&f.material.uniforms.k.value>.01&&o.on;if(o.m){post.matrixAutoUpdate=false;post.matrix.copy(o.m);post.matrixWorldNeedsUpdate=true;}}};}

export function script(G,op={}){const W=G.world,T=W.train,K=W.track,fx=G.fx,p=()=>G.player;
  const S={car:0,cuts:0,ph:'',t:0,seen:[],gant:0},Q=[],later=(t,f)=>Q.push({t,f}),marks=new Marks(W),gates={},foes=(a,b=1e9)=>G.enemies.filter(e=>e.alive&&!e.out&&!e.gone&&e.x>a&&e.x<b);
  for(const i of GATES)gates[i]=gate(W,i);
  const amb=U.uAmb.value.clone();
  // ---- the opening: along the whole convoy, from the engine back to the tail, where you come down ----
  const opening=()=>{const q=p(),x0=q.x;let t=0;S.film=1;q.hidden=true;document.body.classList.add('cin');later(1.2,()=>S.film&&G.say('Nine cars to the engine'));
    const end=S.land=()=>{if(!S.film)return;S.film=0;G.cin=null;document.body.classList.remove('cin');G.camP.set(0,0,0);q.x=x0;G.arrive({outdoor:true});};
    G.cin=(c,rdt)=>{t+=Math.min(rdt,.05);q.inv=1;G.I.fire=false;document.body.classList.add('cin');const k=clamp(t/7,0,1),e=k*k*(3-2*k),x=lerp(X(9)+62,x0-9,e),side=Math.sin(Math.min(1,k*1.15)*Math.PI);c.up.set(0,1,0);c.position.set(x,lerp(3.2,7,k)+side*2.6,lerp(-7,-11,k)-side*7);c.lookAt(x-lerp(34,-12,smooth(.62,1,k)),1.2,lerp(1.5,0,k));c.fov=lerp(52,64,side);if(t>7)end();};};
  // ---- couplings ----
  const clampG=()=>{const g=new Geo(.7).box(0,0,0,1.3,.9,.8,0x8a2a18,MT,{b:.1}).box(0,.5,0,1.5,.14,.95,0x2a2d30,DK,{b:.04}).cyl(0,0,0,.3,.3,1,0xffb050,GL(5),{rx:HP,s:14}).ring(0,0,.45,.36,.07,0x8d9094,CH,{s:16}).ring(0,0,-.45,.36,.07,0x8d9094,CH,{s:16});for(const s of[-1,1])g.cyl(s*.95,-.05,0,.17,.17,1.1,0x8d9094,CH,{rz:HP,s:10}).box(s*.5,.62,0,.16,.12,.5,0xff3a18,GL(4));return g;};
  const hooks=T.parts.slice(0,9).map(c=>[-2.75,2.75].map(z=>{const q=new Target(G,{at:[X(c.i)+28,.35,z],h:[.95,.6,.55],hp:150,n:'Coupling',geo:clampG(),boom:3,pts:120000,cold:1,dead:()=>hook(c.i)});q.off=true;q.armor=false;return q;}));
  const show=()=>hooks.forEach((h,i)=>{const on=T.parts[i].on&&T.parts[i].gang.vis;for(const q of h)q.g.visible=on;});
  function hook(i){if(hooks[i].some(q=>q.alive)){G.say('One more');G.sound('clank',null,1.4);return;}if(!T.parts[i].on)return;
    if(i===8)return loose();
    const b=G.boss,ride=b?.alive&&T.rides(b,{x0:X(0),x1:X(i)+LEN},0);S.riders=foes(-9,X(i)+30).length;T.cut(i);S.cuts++;G.stats.cars=S.cuts;G.slowT=Math.max(G.slowT,1.5);G.say(ride?'The Marauder is leaving us':S.riders>2?S.riders+' robots left behind':'Car cut loose');if(ride)S.rid=true;later(1.1,()=>S.ord===i+.5&&next(i+1));}
  T.gone=e=>{G.sound('bossDie');G.kill(e,0,0,0,'space');G.boss=null;S.boss=2;G.say('Marauder left behind');};
  const arm=i=>{if(hooks[i][0].armed||!T.parts[i].on)return;for(const q of hooks[i]){q.armed=true;q.off=false;}
    chase(i);if(![0,2,6].includes(i)){next(i+1);S.side=G.orders.bonus({text:'Cut '+NAMES[i].replace(/^The /,'').toLowerCase()+' loose',kill:hooks[i]});return;}
    S.ord=i+.5;G.orders.give({icon:'break',head:`Car ${i+1} of 9`,text:'Shoot both couplings',sub:i===6&&G.boss?.alive?'Leave him behind':i===2?'Stand well back. That car is full of fuel':i?'Cut them loose, robots and all':'They are coming up behind you. Cut them loose',kill:hooks[i]});};
  // robots that climb up behind you, so that there is someone to cut loose
  const chase=i=>{const n=[4,3,5,3,3,3,0,3][i]||0;for(let k=0;k<n;k++)later(.3+k*.35,()=>{if(!T.parts[i].on)return;const s=pick([-1,1]),x=X(i)+rnd(5,18);Cutter.leap(G,k%3===2?'reaper':'trooper',x-3,-3.5,s*8.5,x,s*rnd(1.5,4)).chaser=true;});};
  // ---- orders ----
  const next=i=>{if(S.ord>=i)return;S.ord=i;const[g,s]=GOAL[i],t=!i&&op?.order||g,o={icon:i===8||i===9?'break':'go',head:i<9?`Car ${i+1} of 9. ${NAMES[i]}`:'Engine',text:t,sub:s};if(i===8)G.orders.give({...o,kill:W.regs});else if(i===9)G.orders.give({...o,icon:'kill',at:S.con});else if(i===6)G.orders.give({...o,icon:'kill',at:()=>G.boss?.alive?G.boss:[X(7)+2,0,0]});else G.orders.give({...o,at:[X(i)+LEN+2,0,0],label:NAMES[i+1]});};
  const ahead=i=>{if(S.ord===i)G.orders.give({icon:'go',text:'Go forward',sub:NAMES[i+1],at:[X(i+1)+2,0,0],label:NAMES[i+1],quiet:S.quiet});};
  const unlock=i=>{const g=gates[i];if(!g||g.open)return;g.open=true;W.remove(g.c);G.sound('door',{x:X(i)+LEN,z:0},1.4);G.sound('goal');const r=[['hp',X(i)+22,-3],['ammo',X(i)+22,3]];for(const q of r)G.pickup(...q);if(i<8)ahead(i);};
  // ---- gantries ----
  const beams=[0,1].map(h=>{const g=new Geo(.4),a=h?-.6:-15,b=15;g.box(0,1.75,(a+b)/2,1.2,1.1,b-a,0xa87a1c,MT,{b:.1}).box(0,1.14,(a+b)/2,1.5,.16,b-a,0x26292b,DK,{b:.03}).box(0,2.4,(a+b)/2,.7,.3,b-a,0x26292b,DK,{b:.05});for(let z=a+.6;z<b;z+=1.2)g.box(-.62,1.75,z,.05,1,.5,0x1d1f21,DK,{rx:.5}).box(-.64,1.2,z+.5,.1,.14,.5,0xff3018,GL(9));for(const s of h?[1]:[-1,1])g.box(0,-10,s*13,2,34,1.8,0x4a4e52,MT,{b:.1}).box(-1.05,2,s*13,.1,4,.6,0xff5a20,GL(5));if(h)g.box(0,1.75,a,1.4,1.5,.4,0x8a2a18,MT,{b:.1});
    const m=new THREE.Mesh(g.build(),W.mHull);m.frustumCulled=false;m.visible=false;m.castShadow=true;W.scene.add(m);return m;});
  let B=null;const gantry=side=>{if(B)return;const q=p(),T0=2.7,m=beams[side?1:0];m.rotation.y=side<0?Math.PI:0;m.scale.x=1;B={m,side,x:q.x+95*T0,t:0,T:T0,b:0};marks.lane(q.x-13,q.x+20,side>0?-.9:-6,side<0?.9:6,T0);S.gant++;G.sound('alarm',null,.45);if(S.gant<4||S.gant%3===0)G.say(side?(side>0===true?'Gantry on the right':'Gantry on the left'):'Gantry. Dive!');};
  const covers=(s,z)=>!s||s*z>-.75;
  const sweep=dt=>{if(!B)return;const b=B,o=b.x,q=p();b.t+=dt;b.x-=95*dt;b.m.visible=b.x<700;b.m.position.x=b.x;const left=b.T-b.t;if(left<1.8-b.b*.6&&b.b<3){b.b++;G.sound('tele',null,.9);}
    if(!b.duck&&left<.34){b.duck=true;for(const e of G.enemies)if(e.alive&&!e.boss&&!e.t.fly&&!e.air&&!e.drop&&covers(b.side,e.z)&&e.t.h<2.3&&Math.random()<.42){e.down=.75;e.fell2=false;e.vy=0;}}
    if(o>=q.x&&b.x<q.x){if(!b.did){b.did=true;G.sound('gantryBy',null,1.5);G.shake(.5);G.kick=.6;}if(q.alive&&covers(b.side,q.z)&&!q.held){if(!q.dive&&q.tilt<.5&&q.y>-1){q.hurt(42,q.x+4,q.z);q.vx-=17;G.shake(1);G.sound('slam');G.freeze(.07,true);}else if(q.y<1.3){q.focus=Math.min(1,q.focus+.3);G.fx.sparks(q.x,1.1,q.z,-1,0,0,16,[1,.7,.3],12);}}}
    for(const e of G.enemies)if(e.alive&&!e.out&&!e.t.fly&&e.x<=o&&e.x>b.x&&covers(b.side,e.z)&&!e.low&&e.y<1.6&&e.y+e.h>1.2){if(e.boss){e.hurt(220,0,0,0);e.stun=1.6;G.fx.blast(e.x,1.8,e.z,2);}else if(e.t.smash)e.hurt(260,-30,8,0);else{e.hurt(900,-95,24,rnd(-20,20));S.smacked=(S.smacked||0)+1;}G.fx.sparks(e.x,1.5,e.z,-1,.4,0,20,[1,.7,.3],14);}
    if(Math.abs(b.x-q.x)<60)for(const c of[...W.props])if(c.set&&c.alive&&!c.fixed&&c.hp<200&&c.x<=o&&c.x>b.x&&Math.abs(c.x-q.x)<11&&covers(b.side,c.z)&&c.y+c.h[1]>1.5)W.hurt(c,400,-26,6,rnd(-6,6));
    if(b.x<-90||b.x<q.x-160){b.m.visible=false;B=null;}};
  // ---- light speed ----
  const hurl=[],blow=()=>{const q=p();for(const c of[...W.props])if(c.set&&c.alive&&!c.fixed&&c.x>X(7)&&c.x<X(8)&&!c.def.boom){if(!W.sets)break;W.remove(c.c);W.falling.delete(c);hurl.push({c,v:rnd(4,12),u:rnd(1,6),t:-Math.max(0,(X(7)+16-c.x))*.03});}
    for(const e of G.enemies)if(e.alive&&!e.out&&!e.boss&&!e.t.fly){e.out=true;e.ot=-.5;e.vx=-rnd(12,24);e.vz=rnd(-3,3);}
    if(q.alive&&!q.held){q.vx=-13;q.tx=1;q.tz=0;q.vy=3.4;q.dive={t:0,land:false};q.yaw=HP;}};
  const jump=()=>{S.jump=2;K.leap(true);later(5.5,()=>unlock(7));G.space.flash=1;G.sound('trainJump',null,1.6);G.sound('boomBig',null,1);G.shake(1);G.kick=1;G.slowT=2.2;G.alarm=false;blow();G.orders.gauge();G.say('Light speed');
    later(1.8,()=>{for(const[k,a,z]of[['trooper',17,-5],['trooper',21,5],['hunter',23,-5],['reaper',14,5],['trooper',24,5],['wasp',22,0]])later(rnd(1.4),()=>{const e=Cutter.leap(G,k,X(7)+a,-3.5,Math.sign(z||1)*8.5,X(7)+a-2,z*.6);e.alert();});});};
  // ---- the end of the line ----
  const finale=()=>{S.ph='run';S.con=null;G.orders.give({icon:'done',text:'The Conductor is scrap',sub:'So who is driving?'});later(2.6,()=>{K.leap(false);G.space.flash=1;G.sound('trainJump',null,1.2);G.shake(1);K.dock(1750);K.close=(1750-385)/36;G.alarm=true;G.say('That station is on our line');
      G.orders.give({icon:'escape',urgent:true,head:'Engine locked at full speed',text:'Get back to the power car',sub:'Then cut the engine loose',at:[X(8)+22,0,0],label:'Power car',time:36,onFail:crash});S.left=36;S.run=true;
      for(const[k,t]of[['reaper',1],['reaper',2],['trooper',3],['reaper',4.4]])later(t,()=>{if(S.run)Cutter.leap(G,k,X(9)+14,-3.5,pick([-8.5,8.5]),X(9)+12,rnd(-3,3));});});};
  const crash=()=>{if(S.ph!=='run')return;S.ph='lost';const q=p();q.inv=0;q.hp=Math.min(q.hp,1);G.space.flash=1;G.shake(1);G.sound('boomBig',null,2);q.hurt(999,q.x+5,0);};
  const loose=()=>{S.ph='loose';S.run=false;const c=T.parts[9],g=T.parts[8];G.orders.give({icon:'done',text:'Engine cut loose'});G.sound('uncouple',null,1.6);G.sound('boomBig',null,1);G.shake(1);fx.burst(X(8)+28,-.5,0,6);G.alarm=false;S.cuts++;G.stats.cars=S.cuts;c.on=false;c.dx=c.dy=0;c.solo=true;T.strip(c);g.cutG=true;g.gang.mesh.visible=g.gang.fm.visible=false;
    for(const e of foes(X(9)-5)){e.out=true;e.ot=.3;e.vx=30;}S.lt=0;S.a0=K.at;S.D=560-52-314;K.close=0;K.hold=true;for(const q of G.parts)if(q.x>X(9)-2)q.life=q.l=0,q.y=-99;later(.7,()=>{G.sound('trainBrake',null,1.5);K.want=12;});
    document.body.classList.add('cin');const q=p();q.hidden=false;q.vx=q.vz=0;q.yaw=HP;q.pitch=.05;const s=q.z>0?-1:1;G.cin=(cam,rdt)=>{const k=smooth(0,1,Math.min(1,S.lt/2.6));const w=S.hit?Math.min(1,(5.2-S.wt)/5):0;cam.position.set(q.x-4.6-k*1.6-w*1.6,2.5+k*.5+w*.7,q.z+s*(1.2+k*.5+w*.5));cam.fov=lerp(64,50,k);cam.lookAt(q.x+40,1+k*3,q.z-s*(2+k*2.5));};};
  const impact=()=>{S.hit=true;const a=K.at;K.st.visible=false;G.space.flash=.45;G.slowT=2.5;G.sound('carCrash',null,2);G.sound('boomBig',null,2);G.shake(1);T.parts[9].gone=true;T.parts[9].r.mesh.visible=T.parts[9].r.fm.visible=false;
    // the station opens up along its own spokes
    const g=K.st.geometry,pp=g.attributes.position,ix=g.index.array,L=[...Array(7)].map(()=>[]);for(let i=0;i<ix.length;i+=3){const k=ix[i],y=pp.getY(k),z=pp.getZ(k),x=pp.getX(k);L[x>40?6:clamp(Math.floor((Math.atan2(z,y)+Math.PI)/6.2833*5.999+.15*Math.sin(x*.2+Math.hypot(y,z)*.08)),0,5)].push(ix[i],ix[i+1],ix[i+2]);}
    S.bits=L.filter(l=>l.length).map(l=>{const q=new THREE.BufferGeometry();for(const k in g.attributes)q.setAttribute(k,g.attributes[k]);q.setIndex(l);const m=new THREE.Mesh(q,K.st.material),c=new THREE.Vector3(),v=new THREE.Vector3();for(let i=0;i<l.length;i+=9)c.add(v.fromBufferAttribute(pp,l[i]));c.multiplyScalar(9/l.length);m.frustumCulled=false;m.matrixAutoUpdate=false;W.scene.add(m);const d=new THREE.Vector3(.35,c.y,c.z);d.x=0;d.normalize();return{m,c,o:c.clone(),v:d.multiplyScalar(rnd(9,20)).add(new THREE.Vector3(rnd(-16,3),0,0)),w:new THREE.Vector3(rnd(-.25,.25),rnd(-.2,.2),rnd(-.25,.25)),q:new THREE.Quaternion()};});S.ba=a;
    for(let i=0;i<16;i++)G.dly.push({t:i*.24+rnd(.1),f:()=>{const q=rnd(6.28),R=rnd(0,35+i*6);fx.burst(a-30+rnd(-10,20),Math.cos(q)*R,Math.sin(q)*R,rnd(10,26),[1,.5,.14],.35);if(i%4===0){G.sound('boomBig',null,1.1);G.shake(.5);}}});
    for(let i=0;i<2;i++)fx.add(P.GLOW,a-60,0,0,0,0,0,.5+i*.5,60+i*30,90,2.2,1.1,.4);fx.add(P.RING,a-50,0,0,0,0,0,1.6,20,190,5,2.4,1,1);S.wt=5.2;};
  const q0=new THREE.Quaternion(),ax=new THREE.Vector3(),O1=new THREE.Vector3(1,1,1),M0=new THREE.Matrix4();
  // ---- arriving on a car ----
  const crew=i=>{if(S.seen[i])return;S.seen[i]=true;for(const[k,a,z]of CREW[i]||[])G.spawn(k,X(i)+a,z,{idle:i===0||i===3,yaw:-HP,drop:k==='wasp'?undefined:0});if(i===6){const e=G.spawn('marauder',X(6)+18,0,{yaw:-HP,hp:1.15});e.state='idle';S.mar=e;}if(i===9)con();};
  const con=()=>{const e=S.con=G.spawn('conductor',X(9)+31,0,{yaw:-HP,idle:true,hp:op.bossHp||1});e.x=X(9)+31;e.z=0;e.train=T;e.marks=marks;e.board=n=>{for(let k=0;k<2+n&&G.enemies.length+k<7;k++)later(.5+k*.4,()=>{const s=k%2?1:-1;Cutter.leap(G,k%3===2?'hunter':'trooper',X(9)+rnd(6,18),-3.5,s*8.5,X(9)+rnd(6,18),s*rnd(1,4)).alert();});};e.onDead=finale;return e;};
  const ENTER={1(){S.g1=3.2;},2(){},3(){G.checkpoint(1);K.bore(p().x+620,9000);later(5.2,()=>G.say('Tunnel'));},
    4(){if(K.hole)K.hole[1]=Math.min(K.hole[1],p().x+250);later(3.4,()=>{S.cutter=new Cutter(G,X(4)+13,{n:10,ready:c=>S.ord<=4&&G.orders.give({icon:'break',head:'Car 5 of 9. Ore car',text:'Shoot its two lift engines',sub:'They keep the cutter in the air',kill:c.eng}),done:()=>S.ord<=4&&G.orders.give({icon:'kill',text:'Clear the ore car',sub:'',count:''})});});},
    5(){G.checkpoint(2);S.g5=5;S.g5n=0;later(7,()=>{const e=Cutter.leap(G,'crusher',X(5)+20,-3.5,8.5,X(5)+19,2);e.alert();});},
    6(){const e=S.mar;if(e?.alive){G.boss=e;G.intro(e);e.state='fight';S.boss=1;}},
    7(){G.checkpoint(3);if(S.boss===1&&G.boss===S.mar&&S.mar.alive)S.boss=1.5;},8(){},
    9(){G.checkpoint(4);const e=S.con||con();G.boss=e;G.intro(e);later(1.4,()=>{e.state='fight';e.go('whistle');e.calls=-1;e.did=1;G.sound('bossCall',e,1.6);});for(const[t,a,z]of[['ammo',3,-3],['hp',3,3],['ammo',16,4.6]])G.pickup(t,X(9)+a,z);}};
  const enter=i=>{S.car=i;crew(i);if(i<6||i===7)crew(i+1);if(i===5)crew(6);ENTER[i]?.();if(i>0&&i<9&&T.parts[i-1].on)arm(i-1);else next(i);if(i===9)next(9);if([2,5,6,8].includes(i)){G.pickup('ammo',X(i)+2.5,2.6);if(p().hp<70)G.pickup('hp',X(i)+2.5,-2.6);}if(i===6)G.pickup('gun',X(6)+3,-4.6,3);if(i===2)G.pickup('gun',X(2)+3,3.6,2);};
  const charge=()=>clamp(S.jump===1?1-S.jt/5*.12:p().x/(X(7)+9)*.88,0,1);
  let loop=null,lt=0;
  return{S,T,K,gantry,finale,beam:()=>B&&!B.did&&covers(B.side,p().z)?B.T-B.t:9,Cutter,won:'Convoy stopped',
    start(n=0){const q=p(),i=CP[n]||0;G.cam.far=1900;G.cam.updateProjectionMatrix();S.ord=-1;
      if(n){T.drop(n===4?8:i);q.x=X(i)+3;q.z=0;q.yaw=HP;q.give(2);if(n>1)q.give(3);if(n>2){q.give(4);}G.stats.cars=S.cuts=Math.min(G.stats.cars||0,i);if(n===4){K.hyper=1;K.leap(true);S.jump=3;for(const r of W.regs)r.alive&&W.kill(r,0,0,0);G.fx.clear();W.boomQ.length=0;gates[8].open=true;W.remove(gates[8].c);}G.calm=false;}
      else{crew(0);crew(1);G.calm=true;S.quiet=false;for(const[t,a,z]of[['ammo',6,3.4]])G.pickup(t,a,z);opening();}
      if(n<4)G.orders.gauge('Jump drive',charge);enter(i);if(!n){S.ord=-1;next(0);}K.update(0);},
    key(k){if(S.film&&/^(Space|Enter|Escape)$/.test(k)){S.land();return true;}return false;},
    update(dt){S.t+=dt;for(let i=Q.length-1;i>=0;i--)if((Q[i].t-=dt)<=0)Q.splice(i,1)[0].f();const q=p(),i=clamp(Math.floor((q.x-.5)/PITCH),0,9);
      marks.update(dt);sweep(dt);S.cutter?.update(dt);T.update(dt);if(!q.alive)return;
      if(i>S.car&&q.x>X(i)+.8&&!T.haul)for(let k=S.car+1;k<=i;k++)enter(k);
      // skipped the couplings: the next order takes over further on
      if(S.ord%1===.5&&q.x>X(S.ord+.5)+13)next(S.ord+.5);
      const c=S.car;
      if(c===1&&!gates[1].open||c===5&&!gates[5].open){const k='g'+c;if((S[k]-=dt)<0&&!B){S[k]=rnd(8.5,11);if(c===5)S.g5n=(S.g5n||0)+1;gantry(S.gant===0?0:c===5?pick([-1,1,0]):pick([0,-1,1]));}}
      if(c===1&&!S.r1&&foes(X(1)).length<4){S.r1=1;for(const s of[-1,1])later(rnd(.6),()=>Cutter.leap(G,'reaper',X(1)+20,-3.5,s*8.5,X(1)+18,s*3).alert());}
      if(c===3&&!S.pods&&K.inside>.7){S.pods=1;G.alarm=true;G.say('They are waking up');G.sound('bossCall',null,.8);const L=W.props.filter(o=>o.t==='pod'&&o.x>X(3)).sort((a,b)=>Math.abs(a.x-q.x-9)-Math.abs(b.x-q.x-9));const n=Math.min(L.length,G.diff.tokens>6?12:10);S.wake=n;for(let k=0;k<n;k++)later(.8+k*.75,()=>{const o=L[k];S.wake--;const x=o.x,z=o.z;if(o.alive)W.kill(o,0,3,-Math.sign(z)*5);const e=G.spawn(k%5===4?'hunter':'reaper',x,clamp(z-Math.sign(z)*1.3,-5,5),{yaw:z<0?0:Math.PI});e.alert();G.fx.smoke(x,1,z,5,1.2,.5);G.sound('vent',e,.6);});}
      if(c===3&&S.pods&&!S.wake)G.alarm=false;
      if(c===7&&!S.jump&&q.x>X(7)+6){S.jump=1;S.jt=4.6;S.ord=7.2;G.alarm=true;G.say('The jump drive is firing');G.sound('furnaceUp',null,1);G.orders.give({icon:'warn',urgent:true,head:'Light speed in seconds',text:'Hold on to something',sub:'Nothing on this car is tied down',time:4.6,survive:true,onDone:()=>{S.ord=6.9;later(2.2,()=>next(7));}});}
      if(S.jump===2&&(S.ja=(S.ja||0)+dt)<2){q.x=Math.max(q.x,X(7)+2.2);q.z=clamp(q.z,-5,5);}
      if(S.jump===1){S.jt-=dt;if(S.jt<1.6)G.shake(dt*1.6);if(Math.random()<dt*(30-S.jt*5))fx.streak(q.x+rnd(5,60),rnd(1,9),rnd(-12,12),-30,0,0,.03,1,2,5);K.want=95+(4.6-S.jt)**2*14;if(S.jt<=0){K.want=95;jump();}}
      for(let k=hurl.length-1;k>=0;k--){const h=hurl[k],o=h.c;h.t+=dt;if(h.t<0)continue;h.v+=46*dt;h.u-=7*dt;o.x-=h.v*dt;o.y=Math.max(T.deck(o.x,o.z)===null?-20:o.h[1],o.y+h.u*dt);o.jy+=dt*6;W.place(o);if(!h.hit&&q.alive&&Math.abs(o.x-q.x)<1&&Math.abs(o.z-q.z)<o.h[2]+.3&&o.y-o.h[1]<(q.tilt>.5?.5:1.6)){h.hit=1;q.hurt(8,o.x+3,o.z);}if(h.t>1.5){hurl.splice(k,1);W.link(o.c,1);o.c.on=true;W.kill(o,-20,2,0);}}
      if(c===8){const n=W.regs.filter(r=>r.alive).length;if(!n&&!gates[8].open){unlock(8);G.say('The shield is down');later(1,()=>S.car===8&&G.orders.give({icon:'go',text:'Get on to the engine',sub:'Somebody is driving',at:[X(9)+3,0,0],label:'Engine'}));}else if(n&&(S.sp8=(S.sp8??6)-dt)<0&&foes(X(8)).length<7){S.sp8=rnd(3.5,5.5);const s=pick([-1,1]);Cutter.leap(G,pick(['trooper','trooper','hunter','reaper']),X(8)+rnd(8,23),-3.5,s*8.5,X(8)+rnd(8,23),s*rnd(1,4)).alert();}}
      if(S.mar?.alive&&!S.mar.out){const e=S.mar;if(T.parts[6].on)e.x=clamp(e.x,X(6)+2,X(6)+24);}else if(S.boss===1&&S.mar&&!S.mar.alive){S.boss=2;G.boss=null;if(S.ord===6)ahead(6);}
      // a shield drops when nobody is left to hold it
      for(const k of[1,3,4,5])if(c===k&&!gates[k].open){const L=foes(X(k)-3,X(k)+LEN+1).filter(e=>!e.chaser);const busy=k===1?!S.gant:k===3?!S.pods||S.wake>0:k===4?!S.cutter||!S.cutter.gone:k===5?S.t-(S.t5??=S.t)<8||S.g5n<2:false;S.few=!busy&&L.length<2?(S.few||0)+dt:0;if(!busy&&(!L.length||S.few>16)){S.few=0;unlock(k);}if(S.ord===k&&G.orders.cur?.on&&!busy)G.orders.cur.set({count:L.length?L.length+' left':''});}
      if(S.run){S.left-=dt;if(Math.random()<dt*2.4){const x=Math.min(X(9)+40,q.x+rnd(4,16));if(x>X(9)+1)G.explode(x,rnd(.4,1.5),rnd(-5,5),rnd(2.5,4),40,undefined,null,Math.abs(x-q.x)<5);}
        if(q.x<X(8)+25.4&&!S.armed){S.armed=true;for(const h of hooks[8]){h.armed=true;h.off=false;}G.orders.give({icon:'break',urgent:true,head:'Engine locked at full speed',text:'Shoot both couplings',sub:'Send it on without you',kill:hooks[8],time:Math.max(8,S.left),onFail:crash});}}
      if(S.ph==='loose'){S.lt+=dt;const c=T.parts[9],k=Math.min(1,S.lt/3.4);if(!S.hit){K.at=lerp(S.a0,560,1-(1-k)**2);c.dx=S.D*k**2.3;c.sets=[];for(const m of[c.r.mesh,c.r.fm]){m.matrix.makeTranslation(c.dx,0,0);m.matrixWorldNeedsUpdate=true;}fx.add(P.GLOW,X(9)+c.dx,-2,0,-20,0,0,.5,5,1,6,3,1);if(k>=1)impact();}
        else if((S.wt-=dt)<0&&!S.done){S.done=true;G.win();}}
      },
    draw(B,dt){for(const i in gates){const g=gates[i],u=g.f.material.uniforms;u.t.value+=dt;if(g.open)u.k.value=Math.max(0,u.k.value-dt*2);g.sync();}show();
      if(S.bits)for(const b of S.bits){b.o.addScaledVector(b.v,dt);const l=b.w.length();q0.setFromAxisAngle(ax.copy(b.w).multiplyScalar(1/l),l*dt);b.q.premultiply(q0);b.m.matrix.compose(ax.copy(b.o).setX(b.o.x+S.ba),b.q,O1).multiply(M0.makeTranslation(-b.c.x,-b.c.y,-b.c.z));b.m.matrixWorldNeedsUpdate=true;if(Math.random()<dt*9)fx.fire(b.o.x+S.ba-30,b.o.y+rnd(-20,20),b.o.z+rnd(-20,20),14,1,2);}},
    present(dt,rdt){K.update(dt);G.space.flash=Math.max(0,G.space.flash-rdt*1.7);const A=U.uAmb.value,s=G.sun,q=p(),I=K.inside,H=K.hyper,u=K.pulse;
      const wk=K.hue||0;A.copy(amb).lerp(ax.set(.3+.16*u,.17+.07*u,.1+.03*u),I).lerp(ax.set(.25+.16*wk,.34-.1*wk,.5),H);s.intensity=lerp(lerp(3.1,.5+1.5*u,I),1.9,H);s.color.copy(SUNC).lerp(HOT,I).lerp(wc.copy(COLD).lerp(ROSE,wk),H);
      if(I>.5||H>.5){const d=((K.s%LAMP)/LAMP-.5)*-50;s.position.set(s.target.position.x+(I>.5?d:30),I>.5?26:20,s.target.position.z+(I>.5?6:12));}
      // everything in the air is left behind
      if(dt)for(const a of fx.d)if(a.l>0&&(a.t===P.SMOKE||a.t===P.FIRE&&a.s1<9))a.vx+=(-20-a.vx)*Math.min(1,dt*1.6);
      const t=performance.now()*.001,c=G.cam;if(!G.cin){c.position.y+=(Math.sin(t*9.1)+Math.sin(t*14.3))*.006;c.rotateZ(Math.sin(t*1.3)*.0035+Math.sin(t*7.7)*.0012);}
      // the rumble underneath it all
      const on=G.state==='play';if(loop&&(loop.stopped||!on)){loop.stop?.(.2);loop=null;}if(on&&!loop&&(lt-=rdt)<0){lt=.5;loop=G.snd.bank.play('trainLoop',0);}loop?.set(H>.5?.55:1,0,(G.snd.bank.speed?.()||1)*(K.v/95*.25+.75)*(I>.5?1.06:1),.1);},
    dispose(){loop?.stop?.(.1);loop=null;if(G.cin){G.cin=null;document.body.classList.remove('cin');}}};}
const HOT=new THREE.Color(1,.5,.2),COLD=new THREE.Color(.5,.8,1),ROSE=new THREE.Color(1,.55,.78),wc=new THREE.Color();
