// Capture the bridge: board through the bay, cut the power in the foundry, break the captain on the command deck, then take the helm.
// The map is cruiser() in js/levels.js. Between rooms: a fighter at the corridor windows, then an ambush in the dark.
import * as THREE from '../vendor/three.module.min.js';
import {Geo} from './geo.js';
import {propGeo} from './kit.js';
import {clamp,damp,rnd,pick} from './util.js';
import {P} from './fx.js';
import {Target} from './space.js';
import {flotilla} from './flotilla.js';
import {Prize} from './prize.js';
const MT=[.4,.5,0],DK=[.7,.5,0],CH=[.95,.25,0],GL=g=>[0,.5,g],HP=Math.PI/2;
function pulsing(G,S,dt){if(G.opt.flashes===false||G.cin)return false;S.beacon=(S.beacon||0)-dt;if(S.beacon>0)return false;S.beacon=2;return true;}
const live=G=>G.enemies.filter(e=>!e.gone).length;
const mix=(o,m=1)=>{const L=[];for(const k in o)for(let i=0;i<Math.round(o[k]*m);i++)L.push(k);return L.sort(()=>Math.random()-.5);};
const ROOMS=[
  {goal:'Clear the launch bay',cap:17,idle:{trooper:8,hunter:1},foes:{trooper:13,hunter:4,reaper:4,crusher:2,grinder:2,wasp:1},boss:'marauder',hint:'Shoot off its cannons',adds:['trooper','trooper','reaper'],guns:[[2,24,-1],[5,30,6],[4,36,-6]],done:'Launch bay cleared',next:'Push through to the foundry',to:[57,1.5,0]},
  {goal:'Clear the foundry',cap:20,idle:{trooper:6,hunter:3,reaper:2},foes:{trooper:13,hunter:7,reaper:7,crusher:4,grinder:4,heavy:2,wasp:2},boss:'foreman',hint:'Hit the fuel tank on its back',adds:['trooper','hunter','reaper','grinder'],guns:[[3,60,2.5],[6,70,-5],[7,82,6]],done:'Foundry cleared',next:'Storm the command deck',to:[113,1.5,0]},
  {goal:'Clear the command deck',cap:20,idle:{trooper:6,hunter:3,heavy:1},foes:{trooper:9,hunter:6,reaper:6,crusher:3,grinder:2,heavy:1,wasp:3},guns:[[8,113,3],[9,122,-5]],boss:'dread',hint:'Break both chest plates to reach the core',adds:['trooper','hunter','reaper','trooper','crusher']}];

// a beam of power from one place to another
class Beam{constructor(W,c,r){this.m=new THREE.Mesh(Beam.g??=new THREE.CylinderGeometry(1,1,1,8,1,true).rotateX(HP),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.7,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));this.m.geometry=Beam.g.clone();this.r=r;this.m.frustumCulled=false;W.scene.add(this.m);}
  set(a,b){const d=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z),k=this.r*rnd(.7,1.25);this.m.position.set((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);this.m.lookAt(b.x,b.y,b.z);this.m.scale.set(k,k,d);}
  off(){this.m.visible=false;}}
const pylon=(c,glow)=>{const g=new Geo(.6).cyl(0,-1.3,0,.75,.95,.5,0x23282c,DK,{s:20}).cyl(0,0,0,.34,.34,2.6,c,GL(glow),{s:16}).cyl(0,1.35,0,.7,.45,.4,0x23282c,DK,{s:20});for(let i=0;i<4;i++){const a=i*HP+.78;g.box(Math.cos(a)*.62,0,Math.sin(a)*.62,.16,2.5,.2,0x80601f,MT,{ry:-a,b:.04});}for(const y of[-.6,0,.6])g.ring(0,y,0,.66,.07,0x8a8f92,CH,{rx:HP,s:24});return g;};
const stub=()=>new Geo(.6).cyl(0,-1.3,0,.8,1,.5,0x1a1614,DK,{s:16}).box(.1,-.95,.1,.5,.6,.4,0x2a2422,DK,{b:.08,rz:.4,rx:.2});

// a fighter that climbs up outside a corridor window and hoses the corridor
class Strafer{
  constructor(G,x,side){this.G=G;this.t=0;this.x=x;this.s=side;this.n=0;const m=this.T=new Target(G,{n:'Fighter',mat:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.35,envMapIntensity:2.2}),at:[x,-9,side*8.6],h:[2.4,1.2,2.6],hp:420,boom:6,cold:1,geo:{build:()=>propGeo('fighter')},pts:900000,dead:()=>{G.say('Fighter down');G.fx.burst(this.T.x,this.T.y,this.T.z,7);}});m.c.nonav=true;m.g.rotation.y=side*HP;G.sound('fighterStart',{x,z:side*8});}
  update(dt){const G=this.G,T=this.T,p=G.player;this.t+=dt;if(!T.alive||this.gone)return;const t=this.t,y=t<1.3?-9+10.6*Math.sin(t/1.3*HP):t<5.2?1.6+Math.sin(t*2.2)*.25:1.6-Math.pow(t-5.2,2)*14;
    if(t>6.6){this.gone=true;T.kill(0,0,0,true);return;}T.x=damp(T.x,clamp(p.x,this.x-2,this.x+2),1.6,dt);T.y=y;const W=G.world;W.remove(T.c);Object.assign(T.c,{x0:T.x-T.h[0],x1:T.x+T.h[0],y0:y-T.h[1],y1:y+T.h[1],on:true,nonav:true});W.link(T.c,1);T.g.position.set(T.x,y,T.z);T.g.rotation.z=Math.sin(t*1.7)*.1;
    for(const q of[-1,1])G.fx.add(P.GLOW,T.x+q*1.1,y-.2,T.z+this.s*2.8,0,-1,this.s*5,.14,.4,.1,2,5,9);
    // its searchlight
    G.fx.add(P.GLOW,T.x,y-.4,T.z-this.s*3,0,0,0,.05,.9,.9,7,8,9);if((this.li=(this.li||0)-dt)<0&&t>.9){this.li=.12;G.fx.light(T.x,1.6,this.s*2.6,0xcfe4ff,26,.2,9);}
    if(t<1.5)return;if(t<2){if(!this.w){this.w=1;G.sound('tele',T,1);}G.fx.streak(T.x,y,T.z-this.s*6,0,0,-this.s*12,.04,5,.5,.2,.8);return;}
    if(t<5&&(this.n-=dt)<0){this.n=.075;this.k=-(this.k||1);const ox=T.x+this.k*1.2,oz=T.z-this.s*3,dx=p.x+p.vx*.1-ox+rnd(-1.1,1.1),dy=1.1+p.y-y+rnd(-.5,.5),dz=p.z-oz,l=Math.hypot(dx,dy,dz);G.shot({x:ox,y,z:oz,dx:dx/l,dy:dy/l,dz:dz/l,v:44,dmg:4,mine:false,col:[1,.3,.12],len:2.4,push:2});G.fx.muzzle(ox,y,oz,dx/l,dy/l,dz/l,1.1);if(this.k>0)G.sound('fighterFire',T);}}
}

export function capture(G){const W=G.world,op=G.op,S={stage:0,ph:'enter',t:0,q:[],sp:0,tot:1},P_=()=>G.player,Q=[],later=(t,f)=>Q.push({t,f}),name=op.name||'The ship',T=[],beams=[];
  const crown=op.place==='crown'&&!op.raid,teach=op.place==='tin'&&!op.replay&&!op.raid,flight=flotilla(G);
  const far=i=>{const L=W.drops[i].filter(([x,z])=>Math.hypot(x-P_().x,z-P_().z)>6);return pick(L.length?L:W.drops[i]);};
  const drop=(k,i,o)=>{const[x,z]=far(i);return G.spawn(k,x+rnd(-1,1),z+rnd(-1,1),{drop:9+rnd(3),...o});};
  const mk=o=>{const t=new Target(G,o);T.push(t);return t;},links=()=>S.links?.filter(t=>t.alive)||[],gens=()=>S.gens?.filter(t=>t.alive)||[];
  const setup=i=>{S.stage=i;S.ph='enter';const R=ROOMS[i];S.q=mix(R.foes,1.3*(op.foes||1));if(op.shortage)S.q=S.q.map(k=>k==='heavy'||k==='hunter'&&Math.random()<.5?'trooper':k);
    if(op.refit)S.q.push('heavy','crusher','hunter');
    const opening=teach&&!i;
    if(opening){
      S.q=['hunter','trooper','reaper','trooper','grinder','trooper','trooper'];
      S.sp=5;G.pickup('gun',7,-3,1);
      for(const [x,z] of [[10,-3],[13,-3],[16,3],[18,4]])G.spawn('trooper',x,z,{idle:true,yaw:-HP});
      W.prop('cryo',16,1.1,5.8);
    }
    const I=opening?[]:mix(R.idle);S.tot=S.q.length+I.length+(opening?4:0);const D=[...W.drops[i]].sort(()=>Math.random()-.5);I.forEach((k,n)=>{const[x,z]=D[n%D.length];G.spawn(k,x+rnd(-1.5,1.5),z+rnd(-1.5,1.5),{idle:true,yaw:rnd(6.28)});});
    for(const[g,x,z]of R.guns)if(!P_().own[g]){const a=W.free(x,z)?[x,z]:[...W.drops[i]].sort((p,q)=>Math.hypot(p[0]-x,p[1]-z)-Math.hypot(q[0]-x,q[1]-z))[0];G.pickup('gun',a[0],a[1],g);}
    if(i===2&&op.flagship&&op.defences?.includes('shields'))shield();};
  const tbase=()=>new Geo(.5).cyl(0,.6,0,2.2,2.7,1.5,0x3c4247,DK,{s:20}).cyl(0,1.6,0,1.5,1.7,.8,0x59605f,MT,{s:20}),thead=()=>{const g=new Geo(.5).box(0,2.4,0,2.4,1.5,2.6,0x5c5348,MT,{b:.25}).box(0,2.5,1.4,.9,.35,.2,0xff3018,GL(4));for(const s of[-1,1])g.cyl(s*.85,2.4,2.6,.19,.24,3.4,0x2b2f33,CH,{rx:HP,s:12}).cyl(s*.85,2.4,4.1,.3,.3,.5,0x1b1e21,DK,{rx:HP,s:12});return g;};
  function batteries(){
    S.ph='battery';
    S.cells=[[18,-5],[26,8],[37,-10]].map(([x,z])=>mk({
      kind:'flak',n:'Dorsal battery',at:[x,.7,z],h:[2.4,1.7,2.4],up:new THREE.Vector3(0,1,0),
      geo:tbase(),head:thead(),stump:stub(),hp:op.shortage?430:620,boom:5,pts:1600000,
      dead:t=>{G.freeze(.09);G.photos.want(10,'Breaking the Crown',.15);G.sound('bigGunFar',t);}
    }));
    for(const [x,z] of [[14,5],[32,-1],[37,9]])G.spawn('trooper',x,z,{idle:true});
    G.pickup('gun',9,-3,3);
    G.orders.give({icon:'break',head:'Crown of Scrap • Outer hull',text:'Silence the dorsal batteries',
      sub:op.fleet?.length?op.fleet.join('  /  ')+' providing fire support':'Break through to the smelter',kill:S.cells});
  }
  // Each severed feed quenches one side of the smelter. The warning stays put
  // while the player moves, and cutting the marked link cancels its discharge.
  function smelter(dt,p){
    if(G.cin||p.x<55||p.x>100||W.coreOff)return;
    S.pour=(S.pour??4)-dt;
    if(S.pour>0)return;
    const a=S.hot??=links().sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];
    if(!a||!a.alive){S.hot=null;S.warned=false;S.pour=2;return;}
    if(!S.warned){G.sound('tele',a);S.warned=true;}
    const x=(a.x+77)/2,z=(a.z)/2;
    G.fx.add(P.RING,x,.14,z,0,0,0,.1,4,4,6,1,.18,.8);
    if(S.pour> -1.6)return;
    G.fx.streak(x,5,z,0,10,0,.6,9,3,.3);
    G.fx.blast(x,.4,z,4,[1,.4,.1]);G.sound('boom',a);
    if(Math.hypot(x-p.x,z-p.z)<3.8&&p.y<1.4)p.hurt(16,x,z);
    for(const e of G.enemies)if(e.alive&&!e.boss&&Math.hypot(x-e.x,z-e.z)<4)e.hurt(160,0,5,0);
    S.hot=null;S.pour=2.5;S.warned=false;
  }
  function opening(dt,p){
    if(G.cin)return;
    const t=S.guide=(S.guide||0)+dt,c=G.orders.cur;
    const step=t<5&&!G.stats.dives?1:t<10&&!G.boot.known?2:t<18&&W.props.some(q=>q.hang&&q.x===17)?3:4;
    if(c&&step!==S.lesson){
      S.lesson=step;
      c.set({sub:['','Hold Space to dive and slide past incoming fire','Press F to kick a robot through the line','Shoot the suspended cargo above the blue coolant tank',''][step]});
    }
  }
  // ---- launch bay: their fighters are still on the deck ----
  const fighters=W.props.filter(p=>p.t==='fighter'),parked=()=>fighters.filter(p=>p.alive).length;
  // ---- foundry: four links feed the core. Cut them and the whole ship goes onto emergency power ----
  const spot=(x,z)=>{for(let r=0;r<4;r+=.5)for(let a=0;a<6.28;a+=.5){const X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r;if([[0,0],[.9,0],[-.9,0],[0,.9],[0,-.9]].every(([u,w])=>W.free(X+u,Z+w)))return[X,Z];}return[x,z];};
  const wire=()=>{S.links=[[68,-6],[86,-5.5],[68,6.5],[86,6]].map(([x,z])=>{[x,z]=spot(x,z);const t=mk({kind:'link',n:'Power link',at:[x,1.55,z],h:[.8,1.55,.8],hp:520,boom:4,geo:pylon(0xff7a24,3),stump:stub(),pts:700000,dead:linkDown});t.beam=new Beam(W,new THREE.Color(5,1.7,.4),.12);beams.push(t.beam);return t;});};
  function linkDown(t){t.beam.off();const n=links().length;G.freeze(.08,1);G.sound('lockGo',t,.8);if(n){W.core.material.color.multiplyScalar(.8);G.say(['','One link left','Two links left','The core is losing power'][n]);return;}powerCut();}
  const powerCut=quiet=>{W.coreOff=true;W.core.material.color.setRGB(.045,.012,.006);for(const l of W.coreL)W.grid.set(l,quiet?.12:.12);for(const l of W.dark)W.grid.set(l,0);if(quiet)return;
    S.q.length=Math.min(S.q.length,9);S.tot=S.q.length+live(G)+1;G.snd.aftermath();G.slowT=1.3;G.shake(1);G.sound('coolantGo');G.sound('hullGroan',null,.8);G.fx.burst(77,5,0,9,[1,.5,.15]);for(const p of W.props.filter(p=>p.hang&&p.t==='ladle'))W.hurt(p,1,0,0,0);G.say(crown?'Planetary smelter offline':'Core offline');for(const e of G.enemies)if(e.alive&&!e.boss)e.stun=Math.max(e.stun||0,1.6);
    G.orders.give({icon:'kill',head:'The ship is on emergency power',text:'Clear the foundry'});};
  // ---- command deck of a flagship: two generators feed the captain's shield ----
  const shield=()=>{if(S.gens)return;S.gens=[-1,1].map(s=>{const t=mk({kind:'gen',n:'Shield generator',at:[150,2.15,s*10.4],h:[.85,1.55,.85],hp:900,boom:5,geo:pylon(0x4aa8ff,3.2),stump:stub(),pts:1200000,dead:genDown});t.off=true;return t;});};
  function genDown(t){t.beam?.off();G.freeze(.1,1);G.sound('lockGo',t);if(gens().length){G.say('One generator left');return;}S.bub.visible=false;G.slowT=.8;G.shake(.8);G.say('Shield down');G.sound('glass',G.boss,1.4);const b=G.boss;G.fx.burst(b.x,b.cy,b.z,5,[.3,.7,1]);b.stun=Math.max(b.stun||0,2);hunt(b,ROOMS[2]);}
  const guard=e=>{for(const t of S.gens){t.off=false;t.beam=new Beam(W,new THREE.Color(.5,1.8,5),.1);beams.push(t.beam);}S.bub=new THREE.Mesh(new THREE.SphereGeometry(1,28,18),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{k:{value:0},t:{value:0}},vertexShader:'varying vec3 n,e,p;void main(){p=position;vec4 m=modelViewMatrix*vec4(position,1.);e=-m.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*m;}',fragmentShader:'varying vec3 n,e,p;uniform float k,t;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(e))),2.4),s=smoothstep(.9,1.,sin(p.y*22.+t*5.)*.5+.5);gl_FragColor=vec4(vec3(.25,.8,2.2)*(f*1.3+s*.1+k*.5),1.);}'}));W.scene.add(S.bub);
    const h=e.hurt.bind(e),b=e.blastHurt.bind(e);e.hurt=(d,...a)=>{if(gens().length&&d>0){S.bub.material.uniforms.k.value=1;return;}return h(d,...a);};e.blastHurt=(d,...a)=>{if(gens().length){S.bub.material.uniforms.k.value=1;return;}return b(d,...a);};
    later(2.2,()=>gens().length&&G.orders.give({icon:'break',urgent:true,text:'Break the shield generators',sub:'Nothing gets through until they are gone',kill:S.gens}));};
  const hunt=(e,R)=>e.alive&&G.orders.give({icon:'kill',urgent:true,text:'Destroy the '+e.t.boss.replace('The ',''),sub:R.hint});
  // ---- between rooms ----
  const corridor=(i,p)=>{if(i===1&&!S.fly&&p.x>45.5&&p.x<53){const n=parked();S.fly=[];if(n){G.say('Fighter outside');G.orders.cur?.set({sub:'Fighter at the windows. Keep moving'});S.fly.push(new Strafer(G,49,1));if(n>1)later(2.4,()=>S.fly.push(new Strafer(G,49,-1)));}else G.say('Nobody left to fly them');}
    if(i===2&&!S.amb&&p.x>102.5&&p.x<109){S.amb=1;G.sound('tele',{x:107,z:0},1);G.say('Something in the dark');for(const[x,z]of[[107.6,-1.2],[107.9,1.3],[101,0]]){G.fx.sparks(x,3.6,z,0,-1,0,26,[1,.7,.3],6);G.spawn('reaper',x,z,{drop:2.3});}}};
  // ---- the helm ----
  const won=()=>{S.ph='helm';S.hold=0;G.calm=true;for(const q of['hp','ammo'])G.pickup(q,...far(2));G.orders.give({icon:'hold',head:'The captain is scrap',text:'Take the helm',at:[W.helm[0]-.6,1.6,0],label:'Helm',trail:true,big:true});};
  const ours=()=>{S.ph='ours';S.t=0;G.sound('goal');G.orders.clear();const p=P_();p.vx=p.vz=0;document.body.classList.add('cin');const y=G.skyY;
    // the ship answers: the view swings round and the deck goes from red to blue
    G.cin=(c,rdt)=>{S.cn=(S.cn||0)+rdt;const k=clamp(S.cn/2.6,0,1),e=k*k*(3-2*k);G.skyY=y+e*.8;p.yaw=HP;c.position.set(p.x-4.6+e*1.3,2.9-e*.3,1.9-e*.9);c.lookAt(160,3.4+e,-e*2);c.fov=60;};
    for(let i=0;i<5;i++)later(.3+i*.22,()=>G.fx.add(P.RING,152.6,1.9,0,0,0,0,.9,.4,9,.3,1,2.4,.8));later(.25,()=>G.shake(.5));
    later(2.6,()=>{const end=op.place==='crown'?'silence':op.flagship?'jump':'broadside';G.prize=S.prize=new Prize(G,{end,done:()=>G.win()});if(!S.prize.ok){G.win();return;}
      later(.5,()=>G.say(end==='silence'?'The war is over':end==='jump'?'On to the next galaxy':op.free===false?`${name} is yours`:'The ship is yours'));});};
  return{S,T,start(n=0){const last=n>2;/* back at the last chair */n=Math.min(n,2);for(let i=0;i<n;i++)W.gate[i*2].locked=false;const[x,z]=W.entry[n];P_().x=x;P_().z=z;P_().yaw=HP;for(let i=0;i<n;i++)for(const q of ROOMS[i].guns)P_().give(q[0]);if(n<2)wire();else powerCut(true);if(n)S.fly=[];if(last){S.stage=2;S.ph='duel';for(const q of ROOMS[2].guns)P_().give(q[0]);later(1.5,()=>{if(!G.story.duel(won))won();});return;}if(crown&&!n){batteries();return;}
      setup(n);
      if(!n&&op.refit)later(2,()=>G.say('Reinforced garrison • Rebuilt hull'));
      if(!n)G.orders.bonus({icon:'break',text:'Wreck both fighters',sub:'So nobody can chase you',kill:fighters,trail:false});},
    dispose(){S.prize?.dispose();G.prize=null;},
    update(dt){flight(dt,S);S.t+=dt;for(let i=Q.length-1;i>=0;i--)if((Q[i].t-=dt)<=0)Q.splice(i,1)[0].f();for(const t of T)t.update(dt);for(const f of S.fly||[])f.update(dt);
      for(const t of links()){t.beam.set({x:t.x,y:2.8,z:t.z},{x:77,y:5.6,z:0});if(Math.random()<dt*2)G.fx.bolt(t.x,2.7,t.z,t.x+rnd(-1,1),rnd(.5,2),t.z+rnd(-1,1));}
      if(S.bub?.visible){const b=G.boss,u=S.bub.material.uniforms;u.t.value+=dt;u.k.value=damp(u.k.value,0,7,dt);if(b){S.bub.position.set(b.x,b.y+3,b.z);S.bub.scale.set(3.6,4.1,3.6);for(const t of gens())t.beam?.set({x:t.x,y:3.4,z:t.z},{x:b.x,y:b.y+3.4,z:b.z});}}
      if(W.coreOff&&pulsing(G,S,dt))G.fx.light(P_().x,3,P_().z,0xff3512,22,1.5,9);
      if(S.ph==='ours'){S.prize?.update(dt,dt);return;}
      const i=S.stage,R=ROOMS[i],n=live(G),p=P_(),inside=p.x>W.entry[i][0]-1.5;
      if(S.ph==='battery'){
        if(!S.cells.some(t=>t.alive)){
          W.gate[0].locked=false;W.gate[0].hold=true;G.sound('gateOpen');G.shake(.55);
          for(const e of G.enemies)if(e.alive)e.stun=3;
          setup(1);G.checkpoint(1);
          G.orders.give({icon:'go',head:'Hull breached',text:'Reach the planetary smelter',at:ROOMS[0].to,label:'Smelter'});
          if(op.rescues){G.pickup('hp',41,2);G.pickup('ammo',41,-2);G.say('Supply drop from the evacuation fleet');}
        }
        return;
      }
      if(crown&&i===1)smelter(dt,p);
      if(teach&&!i&&S.told&&['enter','fight'].includes(S.ph))opening(dt,p);
      if(S.ph==='enter'){corridor(i,p);if(inside){const cut=i===1;if(!S.told){S.told=1;G.orders.give(cut?{icon:'break',head:'Room 2 of 3',text:crown?'Stop the planetary smelter':'Cut power to the core',sub:crown?'Sever the feeds. Stay clear of the pour rings':'Four links feed it',kill:S.links}:{icon:'kill',head:i?'Room 3 of 3':'Capture the bridge: room 1 of 3',text:R.goal});}if(!cut&&(!teach||i))G.goal(R.goal,null,`${S.q.length+n} left`,0);if(!G.calm||cut&&links().length<4)S.ph='fight';}}
      else if(S.ph==='fight'){const cut=i===1&&links().length;S.sp-=dt;if(cut){if(!S.q.length&&(S.more=(S.more||0)+1)<4)S.q=mix({trooper:3,hunter:2,reaper:1});const c=G.orders.cur;if(c)c.progress=1-S.links.reduce((a,t)=>a+Math.max(0,t.alive?t.hp/t.max:0),0)/4;}
        if(S.q.length&&S.sp<0&&n<(cut?14:R.cap)){S.sp=n<8?rnd(.5,1):rnd(1.2,2.2);for(let k=0;k<3&&S.q.length;k++){drop(S.q.pop(),i);}if(!cut&&S.q.length===Math.floor(S.tot*.35))G.say('Reinforcements inbound');}
        if(cut)return;G.goal(R.goal,null,`${S.q.length+n} left`,clamp(1-(S.q.length+n)/S.tot,0,1));
        if(!S.q.length&&n<3){S.ph='boss';S.wait=1.6;G.alarm=true;G.sound('alarm');G.pickup('hp',p.x+2,p.z);G.pickup('ammo',p.x-2,p.z);}}
      else if(S.ph==='boss'){if(S.wait>0){S.wait-=dt;if(S.wait<=0){const s=i===2?[139,0]:i===1?[88,2]:[22,2];const q=Math.hypot(s[0]-p.x,s[1]-p.z)<7?far(i):s;const e=G.boss=G.spawn(R.boss,q[0],q[1],{drop:10,hp:op.bossHp});G.intro(e);if(i===2&&S.gens)guard(e);else later(2.2,()=>hunt(e,R));}return;}
        const b=G.boss;S.sp-=dt;if(b.alive&&S.sp<0){S.sp=rnd(3,5)/G.diff.agg;if(n<(i===2?8:6))drop(pick(R.adds),i);if(Math.random()<.3)G.pickup(Math.random()<.65?'ammo':'hp',...far(i));}
        if(!b.alive){if(!S.fell){S.fell=true;G.enemies.forEach((e,k)=>{if(e.alive)later(.6+k*.16,()=>e.alive&&G.kill(e,rnd(-4,4),5,rnd(-4,4),'hack'));});}
          if(b.gone&&!G.enemies.some(e=>e.alive)){S.fell=false;G.boss=null;G.alarm=false;S.told=0;if(i===2){if(op.place==='crown'&&!op.raid&&G.story.duel(won)){S.ph='duel';G.checkpoint(3);return;}won();return;}
            if(G.orders.side?.on)G.orders.side=null;W.gate[i*2].locked=false;W.gate[i*2].hold=true;G.sound('gateOpen');G.calm=true;G.pickup('hp',b.x,b.z+1.5);G.pickup('ammo',b.x+1.5,b.z);G.pickup('ammo',b.x-1.5,b.z);G.pickup('nade',b.x,b.z-1.5);setup(i+1);G.checkpoint(i+1);G.orders.give({icon:'go',head:R.done,text:R.next,at:R.to,label:['','Foundry','Command deck'][i+1]});}}}
      else if(S.ph==='helm'){const on=p.alive&&Math.hypot(p.x-W.helm[0]+.6,p.z)<2;S.hold=clamp(S.hold+(on?dt/1.4:-dt),0,1);G.orders.cur?.set({progress:S.hold,count:on?'Taking control':''});if(S.hold>=1)ours();}}};}
