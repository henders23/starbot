// Gladiator. Captured, disarmed and dropped in a pit in front of ten thousand robots. Kill with style and the crowd throws you guns.
// Four rounds: blades, lava, no gravity with the Ram, then a champion built out of things you already killed. Then the owner.
// The arena itself (gates, blades, lava, crowd, screens, claw, owner's box) is js/places/arena.js.
import * as THREE from '../../vendor/three.module.min.js';
import {clamp,damp,lerp,rnd,pick,smooth} from '../util.js';
import {P} from '../fx.js';
import {GUNS,Player} from '../actors.js';
import {pose} from '../robots.js';
import {loadDinos} from '../dinos.js';
import {build,inPit,MOAT,A} from '../places/arena.js';

// what the crowd throws, by how much it likes you
const TIER=[[1,5,2],[2,3,4,6,1],[7,9,8,3,4]];
// how a robot died, what the crowd calls it, and what it is worth
const STYLE={blade:['Blade kill',.2],lava:['Lava bath',.2],slam:['Dropped from the sky',.16],crush:['Crushed',.2],punch:['Bare hands',.17],dive:['Diving kill',.12],throw:['Thrown',.13],ram:['Trampled',.16],ice:['Shattered',.1],hack:['Friendly fire',.1],float:['Shot out of the air',.09],head:['Head shot',.08],boom:['Blown up',.07],gun:['Scrapped',.045]};
// waves for each round. Each wave is a list of robots; the next one comes when two or fewer are left
const ROUND=[
  {name:'BARE HANDS',text:'Kill them with your fists',sub:'The crowd throws guns to robots it likes',ribbon:'ROUND ONE     NO GUNS     NO MERCY     NO REFUNDS',waves:[['reaper','reaper','trooper'],['trooper','trooper','trooper','hunter'],['reaper','reaper','trooper','trooper'],['hunter','hunter','reaper','reaper','trooper','grinder']]},
  {name:'LAVA',text:'The floor is open. Knock them in',sub:'Q sends out a shockwave',ribbon:'ROUND TWO     THE FLOOR IS LAVA     PLEASE DO NOT FEED THE ROBOTS',waves:[['trooper','trooper','hunter','hunter'],['reaper','reaper','reaper','trooper','trooper'],['crusher','hunter','hunter','trooper','trooper'],['heavy','reaper','reaper','reaper','hunter'],['crusher','grinder','hunter','hunter','trooper','trooper','trooper']]},
  {name:'NO GRAVITY',text:'Shoot them while they float',sub:'When gravity comes back, everything falls',ribbon:'ROUND THREE     HOLD ON TO YOUR BOLTS     GRAVITY IS OFF',waves:[['trooper','trooper','hunter','hunter','wasp'],['reaper','reaper','trooper','trooper','trooper','wasp']]},
  {name:'THE CHAMPION',text:'Kill the champion',sub:'It has been rebuilt. Shoot off its parts',ribbon:'THE CHAMPION     THE CHAMPION     THE CHAMPION'},
  {name:'THE OWNER',text:'Shoot down the owner\u2019s box',sub:'Break both clamps and the glass',ribbon:'THE PRISONER WINS     THE PRISONER WINS'}];
// the light over the pit in each round
const HUE=[[1,.86,.62],[1,.64,.42],[.66,.82,1.05],[1,.55,.4],[1,.8,.5]];
let saved=null,seen=0; // guns held at the last checkpoint, and when the long opening was last shown

function script(G,op){
  const W=G.world,a=W.arena,cr=a.crowd,fx=G.fx,S={i:0,ph:'open',t:0,wave:0,q:[],sp:0,fav:.2,idle:0,bare:true,got:0,best:0,frenzy:0,fly:[],junk:0},foes=op.foes||1,last=[];
  let boom=0,crush=0,punch=0,slam=0,ram=0,grav=null,gravT=0,disposed=false,lavaT=0,stage=0,ownerT=0;
  const v=new THREE.Vector3(),m=new THREE.Matrix4(),q4=new THREE.Quaternion(),e3=new THREE.Euler(),s3=new THREE.Vector3(),live=()=>G.enemies.filter(e=>e.alive&&!e.gone),p=()=>G.player;
  const owner=G.bots.make('marauder');owner.tint=[2.1,1.35,.42];const oSt={vx:0,vz:0,tilt:0,tx:0,tz:1,aim:new THREE.Vector3(0,-.5,1),yaw:0};

  // ---- the crowd's favour ----
  const style=(e,how)=>{const P0=p();if(punch)return'punch';if(how==='melt'||a.lavaK>.5&&e.y<.3&&MOAT.some(q=>e.x>q[0]&&e.x<q[2]&&e.z>q[1]&&e.z<q[3]))return'lava';if(a.bladesOn&&a.saws.some(s=>s.k>.5&&Math.hypot(e.x-s.px,e.z-s.pz)<s.r+e.rad+.35))return'blade';if(slam)return'slam';if(crush)return'crush';if(ram)return'ram';
    if(how==='ice'||e.ice>0)return'ice';if(P0.dive)return'dive';if(P0.gun===6||G.ars.held)return'throw';if(how==='hack')return'hack';if(e.float>0)return'float';if(how==='head')return'head';if(boom)return'boom';return'gun';};
  const praise=(k,e)=>{const[name,pts]=STYLE[k],rep=last.filter(x=>x===k).length;last.push(k);if(last.length>4)last.shift();const add=pts*(k==='gun'?1:[1,.75,.5,.4,.35][rep])+Math.min(G.combo,8)*.006;S.idle=0;G.stats.tricks=(G.stats.tricks||0)+(k!=='gun');G.stats.kinds??={};if(k!=='gun')G.stats.kinds[k]=1;
    favour(add);cr.cheer(.25+pts*2.4);if(pts>=.12){G.sound('crowdCheer',null,.5+pts*2);if(rep<2)cr.ripple();}a.board.set({trick:name.toUpperCase(),hot:0});
    // tell the kill list what really happened
    if(k!=='gun'&&k!=='head'){const f=document.querySelector('#feed div span');if(f)f.textContent=name.toLowerCase();}
    if(pts>=.15&&!(S.told?.[k])){(S.told??={})[k]=1;G.say(name);}};
  const favour=d=>{const o=S.fav;S.fav=clamp(o+d,0,1);if(d<0||S.ph==='open')return;if(o<1&&S.fav>=1)return wild();for(const[i,x]of[[0,.4],[1,.72]])if(o<x&&S.fav>=x)toss('gun',i);};
  const wild=()=>{S.frenzy=9;S.best++;G.say('The crowd goes wild');G.sound('crowdRoar',null,1.5);cr.cheer(1);cr.ripple();toss('gun',2);toss('nade');toss('hp');G.shake(.3);for(let i=0;i<10;i++)G.dly.push({t:.15+i*.22,f:()=>firework()});};
  const firework=()=>{if(disposed)return;const t=rnd(6.28),R=rnd(26,36),x=Math.sin(t)*R,z=Math.cos(t)*R,y=rnd(20,32),c=pick([[1,.5,.15],[1,.85,.3],[.3,.9,1],[1,.25,.5]]);fx.sparks(x,y,z,0,.1,0,G.g.qn==='low'?16:34,c,13);fx.add(P.GLOW,x,y,z,0,0,0,.35,.6,5,c[0]*9,c[1]*9,c[2]*9);fx.add(P.RING,x,y,z,0,0,0,.5,.5,7,c[0]*3,c[1]*3,c[2]*3,.5);G.sound('pop',{x,z},.8);};
  // ---- things thrown from the stands ----
  const toss=(t,tier=0,at)=>{const P0=p();let g;if(t==='gun'){const L=TIER[tier],N=L.filter(i=>!P0.own[i]&&!S.fly.some(f=>f.g===i));g=pick(N.length?N:L);}
    let x,z;if(at)[x,z]=at;else for(let i=0;i<40;i++){const b=P0.yaw+rnd(-.9,.9),d=rnd(4,8);x=P0.x+Math.sin(b)*d;z=P0.z+Math.cos(b)*d;if(inPit(x,z,1.6)&&W.free(x,z))break;if(i===39){x=P0.x;z=P0.z;}}
    const n=a.seats.length;let s=null,b=1e9;for(let i=0;i<14;i++){const q=a.seats[Math.random()*n|0],d=Math.hypot(q[0]-x,q[2]-z);if(d<b&&d>11){b=d;s=q;}}s??=a.seats[0];
    S.fly.push({t,g,x0:s[0],y0:s[1]+1.6,z0:s[2],x,z,k:0,T:1.35,r:rnd(6)});G.sound('gunThrow',{x:s[0],z:s[2]},1.3);if(t==='gun'){S.got++;S.noGun=0;a.board.set({trick:'CATCH IT',hot:0});}};
  const flying=(B,dt)=>{for(let i=S.fly.length-1;i>=0;i--){const f=S.fly[i];f.k+=dt/f.T;const k=Math.min(1,f.k),x=lerp(f.x0,f.x,k),z=lerp(f.z0,f.z,k),y=lerp(f.y0,.9,k)+Math.sin(k*Math.PI)*5.5;f.r+=dt*9;
      if(f.t==='gun'){q4.setFromEuler(e3.set(f.r,f.r*.6,0));m.compose(v.set(x,y,z),q4,s3.setScalar(1.6));B.put('hero','g'+f.g+'R',m,1.6);B.put('hero','x'+f.g+'R',m,1.6);const J=B.k.hero.J['b'+f.g+'R'];if(J){const n=new THREE.Matrix4().makeTranslation(J[1],J[2],J[3]).premultiply(m);B.put('hero','b'+f.g+'R',n,1.6);}}
      if(dt){const c=f.t==='gun'?GUNS[f.g].col:f.t==='hp'?[.3,1,.5]:[1,.7,.3];fx.add(P.GLOW,x,y,z,0,0,0,.5,.34,.03,c[0]*4,c[1]*4,c[2]*4);if(f.t!=='gun')fx.add(P.GLOW,x,y,z,0,0,0,.08,.5,.3,c[0]*6,c[1]*6,c[2]*6);}
      if(k>=1){S.fly.splice(i,1);if(f.t==='junk'){const P0=p();if(Math.hypot(P0.x-x,P0.z-z)<1.1)P0.hurt(3,x,z);W.chunk(x,.8,z,rnd(-2,2),3,rnd(-2,2),.25,0x7a8a4a,0);G.sound('clank',{x,z});continue;}
        G.pickup(f.t,x,z,f.g);G.sound('land',{x,z},.8);fx.smoke(x,.15,z,4,1,.3);fx.add(P.RING,x,.08,z,0,0,0,.4,.3,2.6,2.4,1.5,.6,.8);}}};
  // a thrown gun comes with half the usual ammunition, so the next throw always matters
  const P1=G.player,pose0=Player.prototype.pose;P1.give=function(i){const f=!this.own[i],g=GUNS[i];this.own[i]=true;if(f)this.ammo[i]={m:this.magOf(i),r:0};this.ammo[i].r=Math.min(g.max,this.ammo[i].r+Math.ceil(g.res*(S.i>2?.8:.5)));if(S.bare){S.bare=false;this.own[0]=false;}return f;};
  P1.pose=function(dt){pose0.call(this,dt);if(S.bare){const H=this.r.hide;for(const n of['L','R'])H['g'+this.gun+n]=H['x'+this.gun+n]=H['b'+this.gun+n]=true;}};
  const disarm=()=>{const P0=p();P0.own.fill(false);P0.own[0]=true;P0.gun=0;P0.ammo.forEach(x=>{x.m=x.r=0;});P0.nades=0;S.bare=true;};

  // ---- watch how everything dies ----
  const K=G.constructor.prototype,wrap=(n,f)=>{G[n]=f;};
  wrap('kill',(e,ix,iy,iz,how)=>{if(!e.alive)return;const k=e.boss||S.won||S.ph==='fall'?null:style(e,how);K.kill.call(G,e,ix,iy,iz,how);if(k)praise(k,e);});
  wrap('explode',(...x)=>{boom++;try{K.explode.apply(G,x);}finally{boom--;}});
  wrap('crush',x=>{crush++;try{K.crush.call(G,x);}finally{crush--;}});
  wrap('punch',x=>{punch++;try{K.punch.call(G,x);}finally{punch--;}});

  // ---- robots arrive through the gates, or from the roof ----
  const SIDE=[2,6,0];
  const send=(list,how)=>{const g=pick(SIDE),g2=SIDE[(SIDE.indexOf(g)+1)%3];list.forEach((n,i)=>{S.q.push({n,t:.25+i*.32,g:how||(n==='wasp'||i%4===3?'drop':i%2?g2:g)});});};
  const arrive=q=>{let e;if(q.g==='drop'){let x,z,i=0;do{x=rnd(-15,15);z=rnd(-15,15);}while(i++<30&&(!inPit(x,z,3)||!W.free(x,z)||Math.hypot(x-p().x,z-p().z)<7));e=G.spawn(q.n,x,z,{drop:16});fx.add(P.RING,x,.06,z,0,0,0,.8,.5,3,3,.8,.3,.8);}
    else{const g=a.gate(q.g,3.2);const o=rnd(-1.6,1.6);e=G.spawn(q.n,g.in.x+(g.sz?o:0),g.in.z+(g.sx?o:0),{yaw:Math.atan2(-g.sx,-g.sz)});}e.alert();return e;};
  // ---- scenery comes down between rounds ----
  const CAP={crate:9,barrel:7,container:5,ammobox:3,coil:2,gas:4,cryo:1};
  const stock=()=>{const P0=p();for(const t in CAP){const h=W.defH(t);for(let n=W.props.filter(q=>q.t===t).length,i=0;n<CAP[t]&&i<50;i++){const b=rnd(6.28),R=t==='container'||t==='coil'?rnd(13,18):rnd(5,19),x=Math.sin(b)*R,z=Math.cos(b)*R;if(!inPit(x,z,2)||!W.free(x,z)||Math.hypot(x-P0.x,z-P0.z)<3||S.ph==='open'&&Math.abs(x)<5.5&&z>1||MOAT.some(q=>x>q[0]-1.2&&x<q[2]+1.2&&z>q[1]-1.2&&z<q[3]+1.2)||Math.min(Math.abs(x),Math.abs(z))<3.6&&R>12||a.saws.some(s=>Math.abs(s.ax?z-s.z:x-s.x)<1.4&&Math.abs(s.ax?x-s.x:z-s.z)<s.L/2+1.8)||W.props.some(q=>!q.hang&&Math.hypot(q.x-x,q.z-z)<2))continue;
        const q=W.prop(t,x,h+14+rnd(5),z,{jy:rnd(-.3,.3),tint:['crate','container'].includes(t)?pick([0x74402c,0x43585c,0x7e6a3c,0x545c46]):t==='gas'?0xb0402a:0xffffff});if(q){q.vy=-1;q.drop=true;W.falling.add(q);n++;}}}
    for(const[x,z]of[[-10,-10],[10,-10],[-10,10],[10,10]])if(!W.props.some(q=>q.hang&&Math.hypot(q.x-x,q.z-z)<2)){const q=W.prop('scrap',x,10.5,z,{hang:true,tint:0x8a8378});if(q){const g=new THREE.Mesh(chain,chainM);g.scale.y=30;g.position.set(x,26.5,z);W.scene.add(g);W.anim.push(()=>{g.visible=q.alive&&q.hang;});}}};
  const chain=new THREE.CylinderGeometry(.05,.05,1,5),chainM=new THREE.MeshBasicMaterial({color:0x0a0a0a});

  // ---- gravity ----
  const gravOff=(T=7.5)=>{if(grav)return;grav={x:0,z:0,r:60};W.zones.push(grav);S.gT=T;G.say('Gravity off');G.sound('grav',null,1.5);G.shake(.4);cr.cheer(.4);a.hue(.5,.7,1.1);a.board.set({trick:'GRAVITY OFF'});fx.add(P.RING,0,.5,0,0,0,0,.9,1,22,.5,.6,1,.8);let n=0;for(const q of W.props)if(!q.fixed&&!q.hang&&n++<60)G.lift.push({p:q,t:0,y:q.y,h:rnd(3.5,8.5)});for(const D of W.deb)for(const b of D.a)if(b?.on){b.rest=false;b.vy+=rnd(1,4);}};
  const gravOn=()=>{if(!grav)return;W.zones=W.zones.filter(z=>z!==grav);grav=null;G.sound('gravBack',null,1.5);G.sound('boom',null,1);G.shake(.9);a.hue(...HUE[S.i]);a.board.set({trick:'GRAVITY ON'});fx.add(P.RING,0,.2,0,0,0,0,.5,22,2,2,1.2,.6,.8);
    for(const q of W.props)if(!q.fixed&&!q.hang&&q.y-q.h[1]>1.2){q.vy=-11;W.falling.add(q);}for(let i=G.lift.length-1;i>=0;i--){const l=G.lift[i];if(l.p.alive){l.p.vy=-11;W.falling.add(l.p);}G.lift.splice(i,1);}if(p().y>1)p().vy=Math.min(p().vy,-9);
    // everyone in the air comes down hard
    for(const e of live())if(!e.boss&&!e.t.fly&&e.y>.7){e.float=0;e.flail=true;const h=e.y;e.vy=-16;e.drop=true;G.dly.push({t:.12+h*.045,f:()=>{if(disposed||!e.alive)return;slam++;try{e.hurt(40+h*34,rnd(-10,10),4,rnd(-10,10));}finally{slam--;}fx.smoke(e.x,.15,e.z,3,1.2,.28);}});}};

  // ---- rounds ----
  const order=o=>{const q=G.orders.give(o);G.orders.gauge('Crowd',()=>S.fav);return q;};
  const begin=i=>{const r=ROUND[i];S.i=i;S.ph='round';S.t=0;S.wave=0;S.q.length=0;S.tip=0;a.board.set({head:i<4?`ROUND ${i+1} OF 4`:'ONE MORE THING',big:r.name,trick:'',hot:1});G.dly.push({t:3,f:()=>!disposed&&a.board.set({hot:0})});a.ribbon.say(r.ribbon,i===3?'#ff5030':'#ffae50');a.follow();a.light(1);if(i<3)a.hue(...HUE[i]);G.calm=false;G.sound('alarm');cr.cheer(.7);cr.base=.16+i*.05;
    order({icon:'kill',urgent:i===3,head:i<4?`Round ${i+1} of 4`:'The owner',text:r.text,sub:r.sub});
    if(i===0){G.dly.push({t:9,f:()=>{if(disposed||S.i||S.ph!=='round')return;a.blades(true);G.say('Blades');G.sound('crowdRoar',null,.8);}});}
    if(i===1){warnLava();}
    if(i===2){gravT=7;}
    if(r.waves){S.left=r.waves.reduce((n,w)=>n+w.length,0);}
    if(i===3)champion();if(i===4)box();};
  const warnLava=()=>{G.say('The floor is opening');a.board.set({trick:'MIND THE GAP',hot:1});lavaT=3.2;};
  const waveList=(r,w)=>{const L=[...r.waves[w]];const extra=Math.round(L.length*(foes-1)+(op.threat>4&&w>0?1:0));for(let i=0;i<extra;i++)L.push(pick(r.waves[w].filter(n=>!['heavy','wasp','crusher','grinder'].includes(n))));return L;};
  const clear=()=>{// round over
    S.ph='rest';S.t=0;a.blades(false);a.lava(false);gravOn();gravT=1e9;cr.cheer(1);cr.ripple();G.sound('crowdRoar',null,1.2);const n=S.i+1;G.alarm=false;G.boss=null;saved={own:[...p().own],bare:S.bare};G.checkpoint(n);a.board.set({head:`ROUND ${n} OVER`,big:S.fav>.6?'THEY LOVE YOU':'STILL ALIVE',trick:''});a.ribbon.say(`ROUND ${n} GOES TO THE PRISONER     PLACE YOUR BETS     ROUND ${n} GOES TO THE PRISONER`);a.follow(p(),null);for(let i=0;i<6;i++)G.dly.push({t:i*.3,f:firework});
    order({icon:'grab',text:'Take what they throw',sub:n===3?'The last gate is next':'The next round is worse'});stock();
    G.dly.push({t:.5,f:()=>!disposed&&toss('hp')},{t:.9,f:()=>!disposed&&toss('ammo')},{t:1.3,f:()=>!disposed&&toss('gun',n===1?0:1)},{t:1.7,f:()=>!disposed&&toss(n===3?'gun':'nade',2)},{t:2.1,f:()=>!disposed&&n>1&&toss('hp')});};

  // ---- round three's guest ----
  const beast=()=>{S.ph='beast';S.t=0;G.say('Something is hitting the gate');a.light(.5);a.follow({x:A-2,z:0});G.sound('ramHit',{x:A,z:0},1.4);G.sound('crowdRoar',null,1);const g=a.gates.find(q=>q.i===2);for(const t of[.5,1.5])G.dly.push({t,f:()=>{if(disposed)return;G.sound('ramHit',g,1.3);G.shake(.6);for(let i=0;i<8;i++)fx.smoke(g.x-.5,rnd(.4,4),rnd(-3,3),1,1.3,.3);fx.sparks(g.x-.4,2.5,0,-1,.3,0,30,[1,.8,.5],9);}});
    G.dly.push({t:2.5,f:()=>{if(disposed||G.state!=='play')return;a.light(1);a.smash(2);const b=G.boss=G.spawn('ram',A+1.5,0,{yaw:-Math.PI/2});b.hp=b.max=b.max*.62*(op.bossHp||1);b.go('run');G.alarm=true;G.say('The Ram');G.sound('ramSnort',b,1.3);G.slowT=1.1;S.cT=0;const sd=p().z>0?-1:1;G.cin=(c,rdt)=>{S.cT+=rdt;const k=S.cT;c.up.set(0,1,0);c.position.set(lerp(11,8,smooth(0,1.6,k)),1.1+k*.3,sd*6.2);c.lookAt(Math.max(b.x-1,4),2.4,b.z);c.fov=62;if(k>1.9)endCin();};S.ph='ram';S.t=0;gravT=11;a.follow(b,p());order({icon:'kill',urgent:true,head:'Round 3 of 4',text:'Destroy the Ram',sub:'Let it hit a wall, or drop something on it'});}});};
  // ---- round four: a boss you already killed, wearing the Ram's head ----
  const champion=()=>{S.ph='dark';/* nothing may stand between the camera and his gate */for(const q of[...W.props])if(!q.fixed&&q.alive&&Math.abs(q.x)<6.5&&q.z<-2&&!q.def.boom)W.kill(q,0,2,0);else if(!q.fixed&&q.alive&&Math.abs(q.x)<6.5&&q.z<-2){W.remove(q.c);q.x=q.x<0?-rnd(9,12):rnd(9,12);q.z=rnd(-4,8);W.relink(q);W.place(q);}a.light(.12);a.crowd.base=.05;G.sound('shutdown');G.calm=true;const g=a.gates.find(q=>q.i===4);a.follow({x:0,z:-A+1});S.t=0;
    const from=new THREE.Vector3(3.2,1.2,-6);G.cin=(c,rdt)=>{S.cT=(S.cT||0)+rdt;const t=S.cT,k=smooth(0,6.4,t);c.position.set(lerp(from.x,-2.4,k),lerp(1.1,2.3,k),lerp(-5.5,-8.5,k));c.up.set(0,1,0);c.lookAt(0,lerp(3,4.1,k),-A-2+(G.boss?2:0));c.fov=lerp(62,48,k);};document.body.classList.add('cin');
    G.dly.push({t:1.3,f:()=>{if(disposed)return;a.gate(4,1e9,.32);G.sound('gateUp',g,1.6);}},{t:2.2,f:()=>{if(disposed)return;const b=G.boss=G.spawn('dread',0,-A-6.3,{yaw:0});b.t={...b.t,boss:'Dreadnought Reborn'};b.hp=b.max=b.max*.72*(op.bossHp||1);b.reborn=1;b.alert();b.acd=5;G.sound('bossCall',b,1.2);}},
      {t:3.6,f:()=>{if(disposed)return;a.light(.7);G.sound('crowdRoar',null,1.6);cr.cheer(1);cr.ripple();G.shake(.6);G.say('Built from things you killed');}},
      {t:6.6,f:()=>{if(disposed)return;endCin();a.light(1);cr.base=.34;S.ph='champ';S.t=0;stage=0;G.alarm=true;G.calm=false;a.blades(true);a.follow(G.boss,p());a.hue(1,.55,.4);order({icon:'kill',urgent:true,head:'Round 4 of 4',text:'Kill the champion',sub:'Shoot off its parts, then the red core'});}});};
  const endCin=()=>{G.cin=null;S.cT=0;document.body.classList.remove('cin');G.camP.set(0,0,0);};
  // ---- the owner ----
  const box=()=>{S.ph='owner';S.t=0;ownerT=2.5;a.follow({x:0,z:-23.5,y:9},p());a.hue(1,.8,.5);cr.base=.5;S.tg=a.box.T.map(t=>{const q={t:'ownerbox',def:{hp:1e5,pts:0,h:t.h},x:t.x,y:t.y,z:t.z,h:t.h,hp:t.hp*1.7*(op.bossHp||1),alive:true,fixed:true,ry:0,jy:0,tint:new THREE.Color(1,1,1)};q.max=q.hp;q.c=W.solid(q.x-q.h[0],q.y-q.h[1],q.z-q.h[2],q.x+q.h[0],q.y+q.h[1],q.z+q.h[2],{prop:q,nonav:true});
        q.hurt=d=>{if(!q.alive||S.ph!=='owner')return;q.hp-=d;t.hot=1;if(Math.random()<.3)fx.sparks(q.x+rnd(-.5,.5),q.y+rnd(-.5,.5),q.z+.9,0,.3,1,5);if(q.hp<=0){q.alive=false;W.remove(q.c);W.props.splice(W.props.indexOf(q),1);t.m.visible=false;G.sound(t.glass?'windowGo':'partOff',null,1.2);G.sound('crowdCheer',null,1.2);cr.cheer(.8);W.damage+=900000;if(t.glass)for(let i=0;i<60;i++)W.chunk(rnd(-6,6),q.y+rnd(-1.7,1.7),q.z+.3,rnd(-2,2),rnd(0,4),rnd(3,10),rnd(.1,.34),0xbfefff,2);else{fx.blast(q.x,q.y,q.z+.6,3);a.box.tilt=(a.box.tilt||0)+(q.x<0?1:-1);}G.shake(.4);if(!S.tg.some(x=>x.alive))fall();else toss('gun',2);}};W.props.push(q);return q;});
    order({icon:'break',urgent:true,head:'One more target',text:ROUND[4].text,sub:ROUND[4].sub,kill:S.tg,label:'Owner'});toss('gun',2);G.dly.push({t:.6,f:()=>!disposed&&toss('ammo')},{t:1,f:()=>!disposed&&toss('hp')});};
  const fall=()=>{S.ph='fall';S.q.length=0;S.t=0;a.box.st='fall';a.box.vy=0;const b=a.box;for(const e of live())G.kill(e,rnd(-9,9),6,rnd(-9,9),'hack');G.say('Down he comes');G.sound('walkFall',null,1.5);G.slowT=1.2;if(p().z<-9)p().z=-8;const P0=p(),sx=P0.x>0?1:-1;G.cin=(c,rdt)=>{S.cT=(S.cT||0)+rdt;const t=S.cT;c.up.set(0,1,0);c.position.set(sx*(9+t*.4),2.2+t*.25,-5+t*.5);v.set(0,lerp(9,2.5,smooth(.3,2.2,t)),lerp(-24,-16,smooth(.3,2.2,t)));c.lookAt(v);c.fov=56;};document.body.classList.add('cin');};
  const land=()=>{const b=a.box;b.st='down';G.slowT=.8;G.shake(1);G.freeze(.12,true);G.sound('boomBig',null,1.6);for(const[x,z,r]of[[0,-16,7],[-5,-17,5],[5,-16,5]])fx.blast(x,1.6,z,r);for(let i=0;i<44;i++)fx.smoke(rnd(-8,8),rnd(.2,2),rnd(-20,-9),1,3,.34);for(let i=0;i<90;i++)W.chunk(rnd(-6,6),rnd(1,5),rnd(-19,-13),rnd(-9,9),rnd(3,13),rnd(-4,13),rnd(.15,.8),pick([0xc98a2a,0x3a2420,0x8a1c10,0x24211f]),i%2);fx.add(P.RING,0,.2,-16,0,0,0,.7,1,19,5,2.4,1,1);
    // what is left of the owner
    const r=owner;pose(r,{...oSt,x:0,y:2.4,z:-14,flail:true},0);r.root.updateMatrixWorld(true);S.ownerGone=true;const e={n:'marauder',r,ice:0};for(const k of r.k.names)if(!r.hide[k]){const q=G.part(e,k,rnd(-6,6),rnd(6,13),rnd(2,12));q.c=[1.3,.85,.3];q.l=16;if(k==='head'){q.jet=2.6;q.h=.4;}}
    G.say('Crowd owned');cr.cheer(1);cr.base=1;cr.ripple();G.sound('crowdRoar',null,1.8);a.board.set({head:'NEW OWNER',big:'THE PRISONER',trick:'10,000 FANS',hot:0});a.ribbon.say('THE PRISONER WINS     FREE BOLTS FOR EVERYONE','#7dff9a');a.follow(p());a.hue(1,.9,.7);};

  // ---- out through the front gate, with everybody watching ----
  const leave=()=>{S.ph='out';S.t=0;S.end=0;endCin();G.calm=true;for(const q of[...W.props])if(!q.fixed&&q.alive&&Math.abs(q.x)<2.8&&q.z>12){W.remove(q.c);q.x=q.x<0?-rnd(4,6):rnd(4,6);W.relink(q);W.place(q);}a.gate(0,1e9,.4);G.sound('gateUp',{x:0,z:A},1.6);G.say('The gate is open');G.sound('crowdRoar',null,1.5);order({icon:'go',head:'You win',text:'Walk out of the front gate',sub:'Nobody is going to stop you',at:[0,1.5,A+3],label:'Way out',trail:true});G.orders.gauge();};

  // ---- the opening: carried over the stands in a claw, and dropped ----
  const opening=()=>{const P0=p(),long=Date.now()-seen>6e5;seen=Date.now();S.ph='open';S.t=0;disarm();G.calm=true;cr.base=.5;cr.h=.8;a.board.set({head:'TONIGHT',big:'THE PRISONER',trick:'0 WINS  0 GUNS',hot:0});a.ribbon.say('SOLD OUT     10,000 SEATS     SCRAP THE PRISONER     SCRAP THE PRISONER');G.sound('crowdRoar',null,1.2);G.orders.clear();
    P0.held={claw:1};P0.y=long?33:16;S.cT=long?0:5.2;document.body.classList.add('cin');a.follow(P0);G.cin=cinOpen;};
  const DROP=8.3,LAND=9.15,cinOpen=(c,rdt)=>{const P0=p();S.cT+=rdt;const t=S.cT,X=0,Z=9;P0.x=X;P0.z=Z;P0.yaw=Math.PI;c.up.set(0,1,0);
    if(t<DROP){P0.y=lerp(33,8.5,smooth(0,DROP-.9,t));P0.vx=P0.vy=P0.vz=0;const sw=Math.sin(t*1.6)*.05;a.claw.set(X+sw,P0.y,Z,0);}
    else{if(P0.held){P0.held=null;P0.vy=-3;G.sound('partOff',P0);G.sound('crowdRoar',null,1.4);}a.claw.set(X,8.5+Math.max(0,t-DROP-.4)*5,Z,clamp((t-DROP)*7,0,1));}
    if(t<3.5){const k=smooth(0,3.5,t),b=lerp(2.5,1.1,k);c.position.set(Math.sin(b)*lerp(46,37,k),lerp(30,24,k),Math.cos(b)*lerp(46,37,k));c.lookAt(0,lerp(8,17,k),0);c.fov=lerp(68,54,k);}
    else if(t<6.4){const k=(t-3.5)/2.9,b=lerp(-2.5,-1.6,k);c.position.set(X+Math.sin(b)*lerp(3.6,4.6,k),P0.y+lerp(.2,1.4,k),Z+Math.cos(b)*lerp(3.6,4.6,k));c.lookAt(X,P0.y+1.35,Z);c.fov=50;}
    else if(t<LAND+.35){c.position.set(X+2.5,.5,Z-5.2);c.lookAt(X,Math.max(1,P0.y*.82+.6),Z);c.fov=58;}
    else{const k=smooth(LAND+.35,LAND+2.1,t);c.position.set(lerp(2.5,.98,k),lerp(.5,1.8,k),lerp(Z-5.2,Z+3.7,k)-Math.sin(k*Math.PI)*.1+0);if(k<.6){const b=lerp(.45,-Math.PI+.25,k/.6);c.position.set(X+Math.sin(Math.PI-b)*3.8,lerp(.5,1.5,k),Z+Math.cos(Math.PI-b)*3.8);}c.lookAt(X,1.5,lerp(Z,Z-14,smooth(.45,1,k)));c.fov=lerp(58,70,k);}
    if(t>DROP+.1&&P0.y<.05&&!S.hit){S.hit=1;G.sound('land',P0,2);G.sound('boom',P0,.9);G.shake(.9);fx.add(P.RING,X,.1,Z,0,0,0,.6,.5,7,3,2,1,1);for(let i=0;i<18;i++){const b=i*.35;fx.add(P.SMOKE,X+Math.sin(b),.25,Z+Math.cos(b),Math.sin(b)*7,.6,Math.cos(b)*7,1.2,.5,2,.5,.4,.3,.5,-.1,2);}cr.cheer(1);P0.fold=.5;}
    if(P0.fold>0)P0.fold=Math.max(0,P0.fold-rdt*.7);if(t>LAND+2.1)go();};
  const go=()=>{const P0=p();P0.held=null;P0.fold=0;P0.y=Math.min(P0.y,.3);P0.pitch=-.05;a.claw.hide();endCin();cr.base=.2;begin(0);};

  return{S,title:'The crowd is yours',
    start(n=0){const P0=p();S.i=n;S.fav=n?.3:.15;a.lava(false);a.blades(false);stock();for(const q of[...W.falling]){if(q.drop){q.y=W.ground(q.x,q.z,.3,q.y)+q.h[1];q.vy=0;q.drop=false;W.falling.delete(q);W.relink(q);W.place(q);}}
      if(!n)return opening();cr.base=.3;if(saved){saved.own.forEach((o,i)=>{P0.own[i]=o;});}S.bare=false;P0.own[1]=true;if(n>2)P0.own[3]=P0.own[2]=true;P0.gun=-1;P0.swap(P0.own[2]?2:1);P0.nades=3;G.calm=false;S.ph='rest';S.t=5;order({icon:'warn',text:'Back in the pit',sub:n<4?`Round ${n+1} of 4`:'The owner'});if(n>2)a.smash(2);if(n>3){a.gate(4,1e9);a.gates.find(q=>q.i===4).k=1;}},
    key(k){if(S.ph==='open'&&S.cT>.6&&/^(Space|Enter|Escape)$/.test(k)){if(S.cT<DROP-.1){S.cT=DROP-.1;p().y=8.5;}else go();return true;}return false;},
    update(dt){if(!dt)return;const P0=p(),L=live();S.t+=dt;if(S.bare){P0.ammo[0].m=P0.ammo[0].r=0;P0.rel=0;}if(S.ph==='open'){if(G.I.fire&&S.cT>.8&&S.cT<DROP-.2){S.cT=DROP-.1;G.I.fire=false;}return;}
      // nobody leaves the pit
      const hold=(o,r)=>{const g=a.gates.some(q=>q.sx?Math.abs(o.z)<q.h&&o.x*q.sx>A-2&&Math.abs(o.x)<A+q.D:Math.abs(o.x)<q.h&&o.z*q.sz>A-2&&Math.abs(o.z)<A+q.D);if(g&&o.y<4||inPit(o.x,o.z,r))return;const l=Math.hypot(o.x,o.z),k=(A-r-.3)/Math.max(Math.abs(o.x),Math.abs(o.z),(Math.abs(o.x)+Math.abs(o.z))/Math.SQRT2);if(k<1){o.x*=k;o.z*=k;}};if(P0.alive)hold(P0,.4);for(const e of L)if(!e.boss){const g=a.gates.find(q=>Math.hypot(q.x-e.x,q.z-e.z)<q.D+4),out=g&&!inPit(e.x,e.z,.6);if(out){// walk in from the tunnel, and keep the gate up behind them
          a.gate(g.i,1);e.tun=(e.tun||0)+dt;if(e.tun>1.2){const k=3.4*dt;e.x-=g.sx*k;e.z-=g.sz*k;if(g.sx)e.z=damp(e.z,clamp(e.z,-1.6,1.6),4,dt);else e.x=damp(e.x,clamp(e.x,-1.6,1.6),4,dt);}}else hold(e,e.rad);}
      // favour runs out when nothing happens
      S.idle+=dt;S.frenzy=Math.max(0,S.frenzy-dt);if(S.frenzy>0){cr.h=1;if(S.frenzy<dt*1.5)S.fav=.35;}else if(S.idle>3&&S.ph!=='rest'&&P0.alive)S.fav=Math.max(0,S.fav-dt*.011);a.board.set({fav:S.fav});G.stats.fav=Math.max(G.stats.fav||0,S.fav);
      if(S.idle>16&&S.fav<.12&&/round|ram/.test(S.ph)){S.idle=10;G.sound('crowdBoo',null,1);a.board.set({trick:'BOOOO',hot:1});for(let i=0;i<4;i++)G.dly.push({t:i*.25,f:()=>!disposed&&toss('junk',0,[P0.x+rnd(-1.5,1.5),P0.z+rnd(-1.5,1.5)])});}
      // never leave anyone empty-handed for long
      const dry=!P0.own.some((o,i)=>o&&(P0.ammo[i].m||P0.ammo[i].r));if(dry)S.noGun=(S.noGun||0)+dt*(S.i===0&&!G.stats.kills?.5:1);else S.noGun=0;if(S.noGun>7&&!S.fly.length&&!G.pick.some(q=>q.t==='gun'))toss('gun',S.i>1?1:0);if(P0.hp<30&&!(S.hpT>G.time)&&S.fav>.1){S.hpT=G.time+15;toss('hp');}
      // robots
      for(let i=S.q.length-1;i>=0;i--){const q=S.q[i];if((q.t-=dt)<0&&L.length<(G.g.qn==='low'?10:14)){S.q.splice(i,1);arrive(q);}}
      if(S.ph==='round'&&S.i<3){const r=ROUND[S.i],n=L.length+S.q.length;if(S.wave<r.waves.length&&n<=(S.wave?2:0)&&S.t>1){const first=!S.wave;send(waveList(r,S.wave++),first&&S.i===0?2:undefined);if(!first){a.board.set({trick:'MORE ROBOTS'});cr.cheer(.3);}}
        else if(S.wave>=r.waves.length&&!n){if(S.i===2)beast();else clear();}
        const todo=n+r.waves.slice(S.wave).reduce((k,w)=>k+w.length,0);G.orders.cur?.set({count:todo?`${todo} left`:undefined});
        if(S.i===0&&!S.tip&&G.stats.kills){S.tip=1;if(S.bare&&!S.fly.length)toss('gun',0);order({icon:'grab',text:'Catch the gun',sub:'Show off and they throw more',head:'Round 1 of 4'});G.dly.push({t:6,f:()=>!disposed&&S.ph==='round'&&!S.i&&order({icon:'kill',head:'Round 1 of 4',text:'Clear the pit',sub:'Blades, dives and throws please the crowd'})});}}
      if(S.ph==='rest'&&S.t>(S.i>2?7:8.5))begin(G.cp);
      // lava
      if(lavaT>0&&(lavaT-=dt)<=0){a.lava(true);G.shake(.5);}if(lavaT>0&&Math.random()<dt*50){const q=pick(MOAT);fx.add(P.SMOKE,rnd(q[0],q[2]),.1,rnd(q[1],q[3]),0,rnd(1,3),0,.9,.3,1,.5,.3,.2,.4);}
      if(a.lavaOn&&dt&&Math.random()<dt*.5){const q=pick(MOAT),x=rnd(q[0]+1,q[2]-1),z=rnd(q[1]+1,q[3]-1);G.sound('sizzle',{x,z},.5);for(let i=0;i<22;i++)fx.add(P.FIRE,x+rnd(-.4,.4),.1,z+rnd(-.4,.4),rnd(-1.4,1.4),rnd(5,13),rnd(-1.4,1.4),rnd(.5,1),.4,1,3.4,3.4,3.4,1,8);fx.light(x,2,z,0xff7a20,70,.5,12);}
      // gravity comes and goes
      if(S.i===2&&/round|ram/.test(S.ph)){if(grav){if((S.gT-=dt)<0){gravOn();gravT=S.ph==='ram'?rnd(10,13):rnd(9,11);if(W.props.filter(q=>!q.hang).length<14)G.dly.push({t:1.5,f:()=>!disposed&&stock()});}}else if((gravT-=dt)<0)gravOff(S.ph==='ram'?6:7.5);}
      if(grav)for(const e of L)if(!e.boss&&!e.t.fly&&e.y<2&&e.fl)e.vy=Math.max(e.vy,2.2);
      const b=G.boss;
      if(S.ph==='ram'){ram=b.act==='run'?1:0;if(S.t>14&&L.length<4&&!(S.addT>G.time)){S.addT=G.time+13;send(['trooper','trooper','hunter']);}if(b.alive)feed(dt);else{ram=0;if(!S.won){S.won=1;gravOn();gravT=1e9;favour(.3);for(const e of L)if(!e.boss)G.kill(e,rnd(-9,9),6,rnd(-9,9),'hack');}if(b.gone&&!live().length){S.won=0;clear();}}}
      if(S.ph==='champ'){if(b.alive){feed(dt);const k=b.hp/b.max;if(stage<1&&k<.68){stage=1;warnLava();G.sound('crowdRoar');order({icon:'kill',urgent:true,head:'Round 4 of 4',text:'The floor is opening',sub:'Keep off the lava'});}if(stage<2&&k<.36){stage=2;a.lava(false);gravT=2;G.say('The owner is cheating');}
          if(stage===2){if(grav){if((S.gT-=dt)<0){gravOn();gravT=12;G.dly.push({t:1.5,f:()=>!disposed&&stock()});}}else if((gravT-=dt)<0)gravOff(5.5);}}
        else if(!S.won){S.won=1;gravOn();a.blades(false);a.lava(false);G.alarm=false;cr.cheer(1);cr.ripple();G.sound('crowdRoar',null,1.6);S.fav=1;for(const e of L)G.kill(e,rnd(-9,9),6,rnd(-9,9),'hack');}
        else if(b.gone&&G.finalT<=0){S.won=0;S.ph='turn';S.t=0;G.boss=null;saved={own:[...P0.own]};G.checkpoint(4);a.board.set({head:'CHAMPION DEAD',big:'GET THE OWNER',trick:'',hot:1});a.ribbon.say(ROUND[4].ribbon,'#7dff9a');order({icon:'warn',text:'The crowd wants the owner',sub:'Look up'});stock();for(let i=0;i<8;i++)G.dly.push({t:i*.25,f:firework});}}
      if(S.ph==='turn'&&S.t>2.6)begin(4);
      // the owner shoots back
      if(S.ph==='owner'){feed(dt);if((ownerT-=dt)<0){S.on=!S.on;ownerT=S.on?1.6:rnd(.9,1.6);if(S.on)G.sound('alert',null,1);}if(S.on&&P0.alive&&(S.gT=(S.gT||0)-dt)<0){S.gT=.085;S.gn=(S.gn||0)+1;const g=a.box.guns[S.gn%2];g.getWorldPosition(v);const sp=.045,dx=P0.x+P0.vx*.25-v.x,dy=P0.y+1-v.y,dz=P0.z+P0.vz*.25-v.z,l=Math.hypot(dx,dy,dz);G.shot({x:v.x+dx/l*1.8,y:v.y+dy/l*1.8,z:v.z+dz/l*1.8,dx:dx/l+rnd(-sp,sp),dy:dy/l+rnd(-sp,sp),dz:dz/l+rnd(-sp,sp),v:30,dmg:6,mine:false,col:[1,.6,.15],len:1,push:1});G.sound('eshot',v,.8);fx.add(P.FLASH,v.x+dx/l*1.8,v.y+dy/l*1.8,v.z+dz/l*1.8,0,0,0,.05,.4,.8,6,4,2);}
        if(S.t>6&&L.length<3&&!(S.addT>G.time)){S.addT=G.time+11;send(['trooper','hunter','trooper']);}}
      if(S.ph==='fall'){const B=a.box;if(B.st==='fall'){if(S.t>.35){B.vy-=15*dt;B.o.position.y+=B.vy*dt;B.o.position.z=Math.min(-16,B.o.position.z+dt*8.5);B.o.rotation.x=Math.min(.95,B.o.rotation.x+dt*.75);if(B.o.position.y<2.6){B.o.position.y=2.6;land();S.t=0;}}else B.o.rotation.z=Math.sin(S.t*40)*.02;}
        else{if(Math.random()<dt*7)firework();if(Math.random()<dt*20)confetti();if(S.t>2.1&&!S.end){S.end=1;S.cT=0;const P0=p();P0.pitch=0;G.cin=(c,rdt)=>{S.cT+=rdt;const t=S.cT,b=P0.yaw+2.2+t*.22;c.up.set(0,1,0);c.position.set(P0.x+Math.sin(b)*(4+t*.9),P0.y+1+t*.35,P0.z+Math.cos(b)*(4+t*.9));const o=Math.hypot(c.position.x,c.position.z);if(o>19){c.position.x*=19/o;c.position.z*=19/o;}c.lookAt(P0.x,P0.y+1.5+t*.5,P0.z);c.fov=58;};a.ribbon.say('LET THE PRISONER OUT     LET THE PRISONER OUT     LET THE PRISONER OUT','#7dff9a');}if(S.t>5.6)leave();}}
      if(S.ph==='out'){if(Math.random()<dt*5)firework();if(Math.random()<dt*26)confetti();if((S.glT=(S.glT||0)-dt)<0){S.glT=.12;fx.light(0,2.4,A+5,0xfff0d0,60,.3,16);fx.add(P.GLOW,0,2.2,A+7.2,0,0,0,.3,4.5,5,3.4,2.9,2.2,.5);}if((S.chT=(S.chT||2)-dt)<0){S.chT=rnd(3,5);cr.ripple();G.sound('crowdCheer',null,1.2);}
        if(!S.walk&&P0.z>A-1.6&&Math.abs(P0.x)<3.4){S.walk=1;S.t=0;P0.inv=9;G.orders.clear();G.sound('crowdRoar',null,1.8);document.body.classList.add('cin');S.cT=0;const x0=P0.x,z0=P0.z;G.cin=(c,rdt)=>{S.cT+=rdt;const t=S.cT,k=smooth(0,3.4,t);P0.x=lerp(x0,0,k);P0.z=Math.min(A+6.4,z0+t*1.9);P0.vx=0;P0.vz=1.9;P0.yaw=0;P0.pitch=0;c.up.set(0,1,0);c.position.set(lerp(1.9,1,k),lerp(.9,1.7,k),z0-lerp(3.4,6.4,k));c.lookAt(0,lerp(1.7,2.1,k),A+4);c.fov=lerp(60,50,k);};}
        if(S.walk&&S.t>3&&!S.done){S.done=1;G.win();}}
    },
    draw(B,dt){flying(B,dt);const X=a.box;if(!S.ownerGone){const t=G.time,mad=S.ph==='owner'||S.ph==='fall';X.o.updateMatrixWorld(true);v.set(mad?Math.sin(t*2.3)*2.6:0,0,mad?1.1:.4).applyMatrix4(X.o.matrixWorld);oSt.x=v.x;oSt.y=v.y;oSt.z=v.z;oSt.vx=mad?Math.cos(t*2.3)*4:0;oSt.yaw=mad?0:Math.atan2(p().x-v.x,p().z-v.z);oSt.aim.set(p().x-v.x,-9,p().z-v.z).normalize();oSt.flail=S.ph==='fall';owner.far=G.g.qn==='low';pose(owner,oSt,dt||0);B.draw(owner);}
      const c=p();if(!S.ownerGone)for(const g of X.guns){g.getWorldPosition(v);g.rotation.y=damp(g.rotation.y,Math.atan2(c.x-v.x,c.z-v.z),5,dt||0);g.children[0].rotation.x=Math.atan2(v.y-c.y-1,Math.hypot(c.x-v.x,c.z-v.z));}
      // the champion wears the Ram's head on its chest, with its horns
      const b=G.boss;if(b?.reborn&&!b.gone&&b.r.o.turret){const o=b.r.o.turret.matrixWorld;m.compose(s3.set(0,-.15,.95),q4.setFromEuler(e3.set(.28,0,0)),v.setScalar(.62)).premultiply(o);B.put('ram','head',m,1.5,.75,.5);for(const h of['hnL','hnR']){const J=B.k.ram.J[h],n=new THREE.Matrix4().makeTranslation(J[1],J[2],J[3]).premultiply(m);B.put('ram',h,n,2.2,1.1,.5);}}
      if(b?.reborn&&b.alive&&!(b.ice>0)){b.r.tint=[1.35,.82,.55];if(dt&&Math.random()<dt*12)fx.sparks(b.x+rnd(-1.5,1.5),rnd(2,5.5),b.z+rnd(-1,1),0,.3,0,3);if(dt&&Math.random()<dt*8)fx.smoke(b.x+rnd(-1,1),5,b.z+rnd(-1,1),1,1.2,.07);}},
    present(){document.body.classList.toggle('cin',!!G.cin);if(S.bare){G.ui.gp.clearRect(0,0,230,92);G.ui.set('gunN','Bare hands');G.ui.set('gunD','Punch until they throw you a gun');}},
    dispose(){disposed=true;for(const n of['kill','explode','crush','punch'])delete G[n];document.body.classList.remove('cin');}};
  // supplies keep coming during the big fights
  function feed(dt){if((S.feed=(S.feed??7)-dt)<0){S.feed=rnd(7,10);const P0=p(),low=P0.own.every((o,i)=>!o||P0.ammo[i].r<GUNS[i].res*.3);toss(P0.hp<45?'hp':low||Math.random()<.45?(Math.random()<.5?'ammo':'gun'):'gun',Math.random()<.5?1:2);}}
  function confetti(){const t=rnd(6.28),R=rnd(0,15),b=W.chunk(Math.sin(t)*R,rnd(12,18),Math.cos(t)*R,rnd(-1,1),rnd(-1,1),rnd(-1,1),rnd(.08,.16),pick([0xc98a2a,0x8a1c10,0xe8e4da,0x2f6a78]),1);b.l=7;}
}
export default{map:w=>build(w),script,load:loadDinos,sounds:/^(crowd|gunThrow|gateUp|pitLava|pitBlades|ambPit|musPit|ram[SRHAD]|rexRoar|rexStep|rexFall|furnace|partOff)/,
  won:'The crowd is yours',lost:G=>G.mission.S.i>3?'Shot by the owner':`Scrapped in round ${G.mission.S.i+1} of 4`,pay:['The crowd is yours',1500],feat:G=>[`${Object.keys(G.stats.kinds||{}).length} kinds of stylish kill`,Object.keys(G.stats.kinds||{}).length/8]};
