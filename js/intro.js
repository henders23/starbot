// The intro movie: a minute that says what the war is about, played by the game's own ships and robots before the first
// start screen, and again from "Watch the intro" in the menu. Joined to the game in js/main.js:
//   game.movie.due        true until it has been watched or skipped once on this computer
//   game.movie.open()     loads, waits for a key (browsers allow no sound before one), plays, then opens the start screen
//   game.movie.close()    gives back everything it borrowed. Call it before showing anything else, like game.start.close()
// SHOTS is the film. Each shot has a length in seconds (d), the set it is filmed on, a line of text (say: [from, to, words]),
// sounds ([second, name, volume]), on(m) to place things and up(m,t,k,dt) every frame, where t is seconds into the shot and k 0 to 1.
// The last shot ends in white and then black, which is where the start screen's own opening begins.
import * as THREE from '../vendor/three.module.min.js';
import {clamp,lerp,rnd,pick,smooth,seeded} from './util.js';
import {Geo} from './geo.js';
import {U,LightGrid,uber} from './gfx.js';
import {SKIN} from './skins.js';
import {INTRO} from './story/script.js';
import {pose} from './robots.js';
import {P} from './fx.js';
import {loadHull,hullMesh} from './breakup.js';
import {loadStarbase} from './starbase.js';
import {City} from './city.js';
import {Torpedo,loadBurst} from './torpedo.js';

const $=i=>document.getElementById(i),V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),v=V(),u=V(),w=V(),HP=Math.PI/2,TAU=Math.PI*2,KEY='sb5_intro';
const SOUNDS='musMap musKaiju musPit musSlow ambCity ambFoundry ambSpace beltLoop pitLava lowHull hullGroan boomBig boom towerCrush golFar bigGunFar starBurn warshipFall beat patchRise botRise furnaceUp clank torpFire torpSeal torpWarp torpHit rotary spinUp eshot slowon slowoff shutdown land stepFoe sizzle bossDie headPing finalBlast alarm'.split(' ');
const CSS=`body.movie #menu,body.movie #hud{display:none}body.movie::before,body.movie::after{height:11vh;z-index:3}body.movie #view{cursor:none}
#film{position:fixed;inset:0;z-index:4;pointer-events:none;color:var(--bone)}body:not(.movie) #film{display:none}
#filmT{position:absolute;left:6vw;right:6vw;bottom:15vh;font:700 clamp(30px,4.3vw,64px)/1.02 Rajdhani,"Arial Black",sans-serif;text-wrap:balance;max-width:19em;opacity:0;text-shadow:0 2px 6px #000c,0 0 34px #000c;transition:opacity .35s}#filmT.on{opacity:1}
#filmK{position:absolute;right:4vw;bottom:0;height:11vh;display:flex;align-items:center;gap:6px;font-size:14px;transition:opacity .5s}#filmK[hidden]{display:none}#filmK.off{opacity:0}
#filmG{position:absolute;inset:0;display:grid;place-items:center;font:600 clamp(22px,2.4vw,32px)/1.2 Rajdhani,sans-serif;text-shadow:0 1px 4px #000}#filmG[hidden]{display:none}`;

// ---- small pieces of scenery ----
const NOISE='float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1)),f.x),f.y),f.z);}float fb(vec3 p){return n(p)*.5+n(p*2.1+7.)*.27+n(p*4.3+3.)*.15+n(p*9.1)*.08;}';
// molten metal: a sheet of it (the pool) or a stream that climbs or falls
const melt=(o={})=>new THREE.ShaderMaterial({uniforms:{t:{value:0},k:{value:1}},transparent:!!o.flow,depthWrite:!o.flow,side:THREE.DoubleSide,blending:o.flow?THREE.AdditiveBlending:THREE.NormalBlending,
  vertexShader:'varying vec3 p;varying vec2 q;varying vec3 nn,e;void main(){q=uv;vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;nn=normalize(mat3(modelMatrix)*normal);e=normalize(cameraPosition-p);gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:NOISE+`varying vec3 p,nn,e;varying vec2 q;uniform float t,k;void main(){${o.flow
    ?`float s=q.${o.flow}*${(o.len||10).toFixed(1)}-t*${(o.v||2).toFixed(1)},f=fb(vec3(q.${o.flow==='x'?'y':'x'}*7.,s,1.)),c=pow(abs(dot(nn,e)),${(o.edge||1.6).toFixed(1)});gl_FragColor=vec4(mix(vec3(1.7,.28,.03),vec3(4.,2.1,.7),smoothstep(.4,.75,f))*c*(.35+f)*k*smoothstep(0.,.06,q.${o.flow})*smoothstep(1.,.94,q.${o.flow}),1.);`
    :`float a=fb(vec3(p.xz*.62,t*.14)),b=fb(vec3(p.xz*1.7+a*3.,t*.24+4.)),c=smoothstep(.38,.66,b*.6+a*.5);gl_FragColor=vec4(mix(vec3(.16,.022,.005),mix(vec3(1.7,.27,.025),vec3(3.2,1.15,.2),smoothstep(.5,1.,c)),c)*k,1.);`}}`});
const world=()=>new THREE.ShaderMaterial({uniforms:{t:{value:0},m:{value:0},L:{value:V(-.75,.45,.35).normalize()}},vertexShader:'varying vec3 o,nn,e;void main(){o=normalize(position);vec4 w=modelMatrix*vec4(position,1.);nn=normalize(mat3(modelMatrix)*normal);e=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:NOISE+`varying vec3 o,nn,e;uniform float t,m;uniform vec3 L;void main(){vec3 N=normalize(nn);float d=max(0.,dot(N,L)),a=fb(o*5.),land=smoothstep(.47,.52,a);float cl=smoothstep(.5,.72,fb(o*7.+vec3(t*.01,0.,9.)));
    vec3 c=mix(vec3(.012,.035,.06),mix(vec3(.09,.085,.05),vec3(.2,.16,.1),fb(o*19.)),land);c=mix(c,vec3(.5),cl*.75*(1.-m));c*=d*1.7+.012;
    float city=step(.62,n(o*95.))*smoothstep(.45,.7,n(o*16.))*land*(1.-smoothstep(.0,.25,d));c+=vec3(1.3,.8,.35)*city*.7*(1.-m);
    float r=abs(fb(o*6.+fb(o*13.)*.5)-.5),r2=abs(fb(o*17.+4.)-.5),front=m*1.5-.35*fb(o*3.)-distance(o,normalize(vec3(.15,.8,.6)))*.5,hot=smoothstep(0.,.3,front);
    c=mix(c,vec3(.02,.012,.01)*(d+.2),hot*.85);c+=(vec3(2.5,.62,.08)*smoothstep(.04,.0,r)+vec3(1.4,.2,.02)*smoothstep(.04,.0,r2)*.8+vec3(.6,.07,.01)*smoothstep(.22,.0,r))*hot;c+=vec3(3.5,1.5,.4)*smoothstep(.03,.0,abs(front-.05))*.5*step(.01,m);
    float f=pow(1.-max(0.,dot(N,normalize(e))),3.);c+=mix(vec3(.12,.3,.6),vec3(1.1,.28,.06),m)*f*(d*1.5+.12+m*.25);gl_FragColor=vec4(c,1.);}`});
// put a planet's air in front of a hull
const airy=(m,k)=>{const M=m.material,was=M.onBeforeCompile,key=M.customProgramCacheKey();M.onBeforeCompile=(s,r)=>{was.call(M,s,r);s.uniforms.uAir=U.uFog;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec4 uAir;').replace('#include <opaque_fragment>',`outgoingLight=mix(outgoingLight,uAir.rgb*1.2,1.-exp(-length(vViewPosition)*${k.toFixed(5)}));\n#include <opaque_fragment>`);};M.customProgramCacheKey=()=>key+'|film';return m;};
// the hour after sunset: blue air, so that lit windows and then fire stand out
const EVE={top:0x0b1024,mid:0x3f4662,sun:[0xffa060,5,[-.8,.1,.35]],fog:.0042,moon:[.42,.5,.1]};
// a soft round light
const glow=c=>new THREE.ShaderMaterial({uniforms:{k:{value:0},c:{value:V(...c)}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 q;uniform float k;uniform vec3 c;void main(){float a=max(0.,1.-dot(q,q));gl_FragColor=vec4(c*a*a*k,1.);}'});
const MT=[.5,.55,0],DK=[.7,.5,0],GL=k=>[0,.5,k],FL=4; // FL: height of the foundry floor above the molten metal

// ---- the film ----
const SHOTS=[
  // a city at dusk, before
  {d:7.5,set:'city',say:[1.3,6.2,INTRO[0]],loops:[['musMap',.75],['ambCity',1.5]],
    on(m){m.fleet(0);m.city.u.lit.value=.62;},
    up(m,t,k){m.fade=smooth(0,2,t);const q=k*k*.25+k*.75;m.cam(...m.way(0,q),lerp(-60,-150,q),lerp(20,62,q),lerp(40,66,q),42);}},
  // something enormous slides over the rooftops
  {d:6.8,set:'city',say:[2.6,6.3,INTRO[1]],loops:[['musKaiju',.7],['ambCity',1]],snd:[[.1,'hullGroan',1.3],[2.2,'golFar',1],[3.9,'hullGroan',1]],
    on(m){m.fleet(1);m.ships[0].position.set(250,178,-20);m.ships[0].rotation.set(0,Math.PI+.22,0);},
    up(m,t,k){const s=m.ships[0];s.position.x=lerp(430,30,k);s.position.z=lerp(-60,-10,k);m.shake(.1+.16*k);m.cam(-38,3,42-k*4,lerp(60,20,k),lerp(64,96,k),-34,58);m.dim(1-.35*smooth(.25,.8,k));}},
  // three of them, and what they do
  {d:6.6,set:'city',loops:[['musKaiju',1],['pitLava',.5]],snd:[[.5,'starBurn',1.3],[1.2,'towerCrush',1.2],[1.5,'boomBig',.9],[2.6,'boomBig',.7],[3.1,'towerCrush',1],[4.6,'boomBig',.9]],
    on(m){m.fleet(3);const a=[[-40,232,40,.35],[150,255,210,.1],[-250,262,-90,.6]];m.ships.forEach((s,i)=>{const[x,y,z,r]=a[i];s.position.set(x,y,z);s.rotation.set(0,r,0);});m.hit=[0,0,0];},
    up(m,t,k,dt){m.cam(...m.way(1,k),-40,96,40,50);m.shake(.25*smooth(.5,1.2,t));
      m.beams.forEach((b,i)=>{const s=m.ships[i],a=smooth(.5+i*.7,.8+i*.7,t),x=s.position.x+Math.sin(t*.5+i)*16,z=s.position.z+t*7;b.visible=a>0;b.position.set(x,0,z);b.scale.set(9+a*11+Math.sin(t*31)*.8,s.position.y-12,9+a*11);b.material.uniforms.k.value=a*2;b.foot.visible=b.visible;b.foot.position.set(x,2,z);b.foot.scale.setScalar(40+100*a*(.4+k));b.foot.material.uniforms.k.value=a*.9;
        if(a>0){if(!m.hit[i]){m.hit[i]=1;m.G.fx.add(P.GLOW,x,20,z,0,0,0,.7,60,210,9,4.6,1.6);m.shake(.5);}m.city.crush(x,z,26+Math.max(0,t-1-i*.7)*17);if(Math.random()<dt*9){const q=rnd(TAU),r=rnd(10,55);m.G.fx.add(P.BOIL,x+Math.cos(q)*r,rnd(4,26),z+Math.sin(q)*r,rnd(-6,6),rnd(8,24),rnd(-6,6),rnd(1.6,3),rnd(8,14),rnd(24,42),1,1,1,.95,-2,.5);}if(Math.random()<dt*22)m.G.fx.add(P.SPARK,x+rnd(-20,20),8,z+rnd(-20,20),rnd(-22,22),rnd(40,95),rnd(-22,22),rnd(1,2.2),.7,.2,14,6,1.6,1,16);}});
      m.dim(1-.25*k,.3*k);}},
  // the whole world, from above
  {d:8,set:'orbit',say:[1.2,6.8,INTRO[2]],loops:[['musKaiju',1],['ambSpace',1]],snd:[[0,'warshipFall',.8],[3.4,'hullGroan',.9]],
    on(m){m.show({planet:1,base:1,fleet:1});m.planet.position.set(0,-470,-820);},
    up(m,t,k){const q=smooth(0,1,k);m.planet.material.uniforms.m.value=lerp(.3,.95,k);m.planet.rotation.y=.4+k*.06;m.cam(lerp(-90,30,q),lerp(60,150,q),lerp(-330,40,q),lerp(-10,40,q),lerp(-70,40,q),-800,44);m.flow(smooth(.02,.3,k));m.sail(t,26);}},
  // the robots on that world fight back, and lose
  {d:7.6,set:'city',say:[.9,5.6,INTRO[3]],loops:[['musKaiju',1]],snd:[[3.3,'boomBig',1],[5,'boomBig',.8],[5.9,'hullGroan',1.4],[6.5,'finalBlast',.9]],
    on(m){m.fleet(1);m.ships[0].position.set(20,150,330);m.ships[0].rotation.set(0,.15,0);m.stage('street');},
    up(m,t,k,dt){m.cam(lerp(-3.4,2.2,k),lerp(2.3,4.3,k),lerp(-10,-8,k),lerp(1,0,k),lerp(2.6,2.1,k),12,50);m.street(t,dt);m.dim(.8,.12);const e=smooth(6.5,7.5,t);m.white=e*e*26;if(e>0)m.shake(.5);}},
  // what became of them
  {d:7,set:'foundry',say:[1,6,INTRO[4]],loops:[['ambFoundry',2],['beltLoop',.6],['pitLava',.5],['musSlow',.7]],snd:[[1.6,'clank',1],[3.2,'clank',1.2],[4.3,'furnaceUp',.7],[5.4,'clank',1]],
    on(m){m.stage('belt');},
    up(m,t,k,dt){m.fade=smooth(0,.7,t);m.belt(t,dt);m.cam(lerp(3.3,2.1,k),FL+lerp(4.9,3.3,k),lerp(-24,-15.5,k),lerp(-.9,-.5,k),FL+lerp(1.5,1.3,k),lerp(-13,2,k),44);}},
  // one of them, at the end of the belt
  {d:5.2,set:'foundry',loops:[['ambFoundry',2],['beltLoop',.6],['pitLava',.9],['musSlow',.7]],snd:[[2.55,'hullGroan',.6],[3.95,'furnaceUp',1.3],[4,'sizzle',1.4]],
    on(m){m.stage('fall');},
    // somebody is watching from the walkway. Who it is, and what it did, comes later: js/story/script.js
    up(m,t,k,dt){m.belt(t,dt,true);if(m.sv){pose(m.sv,m.sv.st,dt);m.draw.push(m.sv);}const y=m.me.root.position.y,z=m.me.root.position.z;m.cam(2.1,FL+lerp(2.9,2.5,smooth(0,2.6,t)),lerp(.4,1.9,smooth(0,2.6,t)),0,lerp(FL+2.35,clamp(y,1.5,FL+2.4),smooth(2.5,3.4,t)),Math.min(z,3.2),40);m.fade=1-smooth(4.5,5.1,t);}},
  // and then
  {d:5.6,set:'foundry',say:[1.9,4.8,INTRO[5]],loops:[['lowHull',0]],snd:[[.5,'beat',3],[1.3,'beat',3],[2.1,'beat',3.4],[2.15,'headPing',.7],[2.9,'beat',3.8],[3.6,'beat',4.2],[4.2,'patchRise',.9],[4.3,'beat',4.6]],
    on(m){m.stage('wake');},
    up(m,t,k,dt){const q=smooth(1.7,5.6,t),me=m.me,s=m.st;s.x=0;s.z=7;s.y=lerp(-1.86,-.95,q);s.yaw=Math.PI;s.aim.set(0,lerp(-.75,.06,smooth(2.2,4.4,t)),-1).normalize();m.hot=1;pose(me,s,dt);m.draw.push(me);
      m.pool.material.uniforms.k.value=lerp(.025,.42,q);m.pour.material.uniforms.k.value=q*.7;m.dim(lerp(.05,.5,q));m.fade=smooth(1.3,2.3,t);m.cam(lerp(.5,.24,k),lerp(.62,.95,q),lerp(4.5,5.1,k),0,lerp(.1,.72,q),7,34);if(Math.random()<dt*16*q)m.ember(rnd(-2,2),.3,7+rnd(-2,2));}},
  // it gets out
  {d:7.4,set:'foundry',loops:[['musPit',.95],['ambFoundry',1]],snd:[[0,'boomBig',1.3],[.75,'land',1.3],[.8,'alarm',.6],[.95,'spinUp',1],[1.5,'slowon',.7],[5.05,'slowoff',.6],[5.5,'bossDie',.7],[5.55,'boomBig',1.3]],
    on(m){m.stage('fight');m.burst=0;},
    up(m,t,k,dt){m.fight(t,dt);}},
  // what is waiting outside
  {d:7.2,set:'orbit',say:[1.5,6.2,INTRO[6]],loops:[['musPit',.6],['ambSpace',1.5]],snd:[[.9,'stepFoe',1],[1.6,'stepFoe',1],[3.6,'hullGroan',.8]],
    on(m){m.show({planet:1,base:1,fleet:1,deck:1});m.planet.position.set(330,-500,-900);m.stage('edge');m.planet.material.uniforms.m.value=1;},
    up(m,t,k,dt){m.fade=smooth(0,.9,t);m.edge(t,dt);m.flow(1);m.sail(t+9,20);const q=smooth(0,1,k);m.cam(lerp(.75,1.9,q),lerp(1.75,2.5,q),lerp(2.3,7.6,q),lerp(-.5,-3.1,q),lerp(1.75,2.7,q),-9,lerp(36,46,q));}},
  // it does not wait
  {d:5.4,set:'orbit',say:[.5,3.9,INTRO[7]],loops:[['musPit',1]],snd:[[0,'torpFire',1.3],[.2,'torpWarp',1],[4.72,'torpHit',1.2],[4.75,'boomBig',1.2]],
    on(m){m.show({fleet:1,torp:1,base:1});m.target.position.set(0,0,0);},
    up(m,t,k,dt){m.chase(t,dt);}}];
SHOTS.forEach((s,i)=>s.at=i?SHOTS[i-1].at+SHOTS[i-1].d:0);
export const LENGTH=SHOTS.at(-1).at+SHOTS.at(-1).d;

export class Movie{
  constructor(G){this.G=G;this.on=false;let seen=false;try{seen=!!localStorage.getItem(KEY);}catch{}
    this.due=!seen&&!matchMedia('(prefers-reduced-motion:reduce)').matches;
    const s=document.createElement('style');s.textContent=CSS;document.head.append(s);const f=document.createElement('div');f.id='film';f.innerHTML='<div id="filmG"></div><div id="filmT" role="status"></div><div id="filmK"><kbd>Esc</kbd>Skip</div>';document.body.append(f);
    addEventListener('keydown',e=>{if(!this.on||e.repeat||e.ctrlKey||e.metaKey||e.altKey||/^(Shift|Tab|F\d)/.test(e.code))return;e.preventDefault();this.press(e.code);});addEventListener('pointerdown',e=>{if(this.on)this.press('Click');});}
  // the first press starts the film. After that Esc, Enter, Space or a click skips, and any other key shows how
  press(k){this.G.snd.start();if(k==='Escape')return this.leave();if(!this.ok){this.ok=true;if(!this.ready)$('filmG').textContent='Loading';return;}if(!this.run)return;if(/^(Enter|Space|NumpadEnter|Click)$/.test(k))return this.leave();this.hintT=3;}
  leave(){if(this.out==null)this.out=0;}
  get loops(){return this.run&&this.out==null?this.shot.loops:[];}

  // ---- opening and closing ----
  async open(ok=false){if(this.on)return;const G=this.G;this.due=false;G.start.close();this.on=true;this.ok=ok;this.ready=this.run=false;this.out=null;this.fade=1;this.white=0;this.sh=0;this.hot=0;this.hintT=6;this.draw=[];this.T=0;this.i=-1;
    document.body.classList.add('movie');$('filmK').hidden=false;$('filmK').classList.remove('off');$('filmT').classList.remove('on');$('filmG').hidden=false;$('filmG').textContent=ok?'Loading':'Press any key';
    const S=this.scene=new THREE.Scene();S.environment=G.g.envTex;G.g.noProbe();G.fx.clear();this.back=[...Object.values(G.bots.k).flatMap(k=>k.list),G.fx.mesh,G.fx.dec,...G.fx.lights,G.sun,G.sun.target,G.skyG];S.add(...this.back);
    const K=this.keep={sun:G.sun.intensity,sunP:G.sun.position.clone(),zero:G.fx.zero,far:G.cam.far,near:G.cam.near,sky:G.skyG.visible,kids:G.skyG.children.map(c=>c.visible),day:U.uDay.value,nr:U.uNr.value,clr:U.uClr.value};for(const n of['uTint','uAmb','uFog','uSunD','uSunC'])K[n]=U[n].value.clone();if(SKIN.hero){K.dmg=SKIN.hero.u.uDmg.value;K.pl=Float32Array.from(SKIN.hero.u.uPl.value);SKIN.hero.u.uPl.value.fill(0);}U.uNr.value=0;U.uClr.value=0;K.rim=Object.values(SKIN).map(q=>q.u?.uRim).filter(Boolean).map(q=>{const a=q.value.clone();q.value.multiplyScalar(a.x>a.z?.08:.22);return[q,a];});
    const id=this.id=(this.id||0)+1;
    try{await this.build(()=>this.on&&this.id===id);if(!this.on||this.id!==id)return;this.ready=true;this.cut(0);}
    catch(e){console.warn('intro movie',e);if(this.on&&this.id===id){this.end();}}}
  close(){if(!this.on)return;this.on=this.run=false;this.id++;const G=this.G,K=this.keep;G.scene.add(...this.back);G.fx.clear();G.world?.grid.use();for(const n of['uTint','uAmb','uFog','uSunD','uSunC'])U[n].value.copy(K[n]);for(const[q,a]of K.rim)q.value.copy(a);U.uDay.value=K.day;U.uNr.value=K.nr;U.uClr.value=K.clr;
    G.sun.intensity=K.sun;G.sun.color.set(0xffffff);G.sun.position.copy(K.sunP);G.fx.zero=K.zero;G.cam.far=K.far;G.cam.near=K.near;G.cam.up.set(0,1,0);G.skyG.visible=K.sky;G.skyG.children.forEach((c,i)=>c.visible=K.kids[i]);G.skyG.rotation.set(0,0,0);G.camP.set(0,0,0);G.g.mOut.uniforms.fade.value=1;if(K.pl){SKIN.hero.u.uDmg.value=K.dmg;SKIN.hero.u.uPl.value.set(K.pl);}
    document.body.classList.remove('movie');for(const h of G.snd.bank.voices)h.stop(.5);
    // the sets are large and seldom seen twice
    this.scene.traverse(o=>{o.geometry?.dispose();if(o.material&&!o.isPoints)for(const m of[].concat(o.material))m.dispose();});this.W?.off?.forEach(f=>f());this.torp?.dispose();for(const g of Object.values(this.grids||{}))g.tex.dispose();this.sets=this.W=this.torp=this.grids=this.scene=null;}
  // over, or skipped: on to the start screen
  end(){try{localStorage.setItem(KEY,'1');}catch{}this.close();this.G.start.first=true;this.G.start.open();}
  refresh(){this.scene?.traverse(o=>{if(o.material?.isMeshStandardMaterial)o.material.needsUpdate=true;});}

  // ---- sets ----
  async build(live){const G=this.G,S=this.scene,g=G.g,rest=()=>new Promise(r=>setTimeout(r,0));this.sets={};this.grids={};const set=n=>{const q=this.sets[n]=new THREE.Group();q.visible=false;S.add(q);return q;};
    G.snd.bank.ready.then(()=>G.snd.bank.prepare(SOUNDS));
    const[,,,burst]=await Promise.all([loadHull('raider'),loadHull('machine'),loadHull('escort'),loadBurst(),loadStarbase(g)]);if(!live())return;
    this.H={};for(const k of['raider','machine','escort'])this.H[k]=hullMesh(g,k,1);const ship=(k,len,x=0,y=0,z=0,ry=0)=>{const m=new THREE.Mesh(this.H[k].geometry,this.H[k].material);m.frustumCulled=false;m.scale.setScalar(len);m.position.set(x,y,z);m.rotation.y=ry;return m;};
    {// the city
      const q=set('city'),W=this.W={gfx:g,scene:q,anim:[],off:[]};this.city=new City(W,{hole:[46,40],seed:8,biome:EVE});this.ships=['raider','machine','raider'].map((k,i)=>{const m=airy(hullMesh(g,k,[560,520,480][i]),.0011);q.add(m);this.maws(m,[560,520,480][i]);return m;});
      this.beams=[0,1,2].map(()=>{const b=new THREE.Mesh(new THREE.CylinderGeometry(.55,1,1,28,1,true).translate(0,.5,0),melt({flow:'y',len:9,v:3})),f=b.foot=new THREE.Mesh(new THREE.PlaneGeometry(2,2).rotateX(-HP),glow([3.2,.85,.14]));b.frustumCulled=f.frustumCulled=false;q.add(b,f);return b;});
      // the street where the robots make their stand: broken walls and wrecks for cover
      const B=new Geo(.5),R=seeded(4);for(let i=0;i<46;i++){const a=i%2?1:-1,x=a*(5+R()*26),z=-16+R()*52,h=.5+R()*2.4;B.box(x,h/2-.2,z,1+R()*3,h,.5+R()*1.6,[0x4a4642,0x35383a,0x5a5048][i%3],[.1,.9,0],{ry:R()*3,rx:(R()-.5)*.5,b:.05});}for(let i=0;i<60;i++)B.box((R()-.5)*50,.05,-18+R()*56,.3+R()*.9,.25,.3+R()*.8,0x3c3a38,[.1,.9,0],{ry:R()*3,rx:R()-.5,b:.03});
      B.box(0,-.1,10,92,.1,80,0x2c2b2c,[.05,.9,0]);this.rubble=new THREE.Mesh(B.build(),uber(g.hull,{detail:g.q.detail}));this.rubble.castShadow=this.rubble.receiveShadow=true;q.add(this.rubble);const L=this.grids.city=new LightGrid(-40,-40,80,80);for(const[x,z,r,i]of[[-9,4,11,2.2],[10,10,12,2.4],[-3,22,14,2.6],[4,-4,8,1]])L.addLight(x,z,r,0xff7a2a,i);L.bake();}
    await rest();if(!live())return;
    {// above the world
      const q=set('orbit');this.planet=new THREE.Mesh(new THREE.SphereGeometry(520,96,64),world());q.add(this.planet);this.base=hullMesh(g,'starbase',430);this.base.position.set(90,120,-760);this.base.rotation.set(.16,.5,.05);q.add(this.base);
      this.flows=[[-.35,.9,.28],[.12,.97,.2],[.42,.86,.3],[-.05,.86,.5]].map((d,i)=>{const m=new THREE.Mesh(new THREE.BufferGeometry(),melt({flow:'x',len:26,v:5,edge:1.1}));m.d=V(...d).normalize();m.frustumCulled=false;q.add(m);return m;});
      this.fleet_=new THREE.Group();const R=seeded(21);[['escort',170,-150,70,-430],['raider',210,210,20,-520],['machine',190,-310,150,-620],['raider',150,-60,215,-690],['escort',150,330,190,-760],['machine',130,-430,40,-880],['raider',120,120,260,-900],['escort',110,440,70,-980],['raider',100,-210,290,-1000],['machine',120,300,300,-1080]].slice(0,g.qn==='low'?7:10).forEach(([k,l,x,y,z])=>{const m=ship(k,l,x,y,z,-.5+R()*.35);m.home=m.position.clone();m.sp=.7+R()*.6;this.fleet_.add(m);});q.add(this.fleet_);
      this.target=ship('raider',620);q.add(this.target);
      const T=this.torp=new Torpedo(burst,{glow:3});T.set(0);T.body.material.envMapIntensity=.5;this.tg=new THREE.Group();T.group.rotation.x=HP;T.group.position.z=1.2;this.tg.add(T.group);this.jet=[[1.5,[.22,.55,1.5]],[.5,[3,4,6]]].map(([s,c])=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(2*s,2*s),glow(c));m.position.z=4.25;m.frustumCulled=false;this.tg.add(m);return m;});q.add(this.tg);this.tg.scale.setScalar(1.5);
      // the torn edge of the foundry, looking out
      const D=new Geo(.8),r=seeded(9),e=x=>-2.1+.7*Math.sin(x*1.7)+.4*Math.sin(x*4.1);for(let x=-7;x<=7;x++)for(let z=0;z<11;z++){const Z=e(x)+z*1.02;D.box(x*1.02,-.07+(r()-.5)*.02-(z?0:.05),Z,1,.1,1,pick([0x33393e,0x282d31,0x3b4044]),MT,{b:.018,rx:z?0:.1+r()*.3});}
      for(let i=0;i<26;i++){const a=i/26*Math.PI,x=Math.cos(a)*(6.2+r()),y=Math.sin(a)*(5.4+r())+.2;D.box(x,y,-1.6+r()*.6,.5+r()*1.5,.12,1.2+r()*2.4,pick([0x2c3033,0x3a3f43,0x4a3020]),MT,{b:.03,rz:a+HP+(r()-.5)*.7,rx:(r()-.5)*.5});}
      for(const x of[-6.9,6.9])D.box(x,3,4,.5,7,11,0x30363a,MT,{b:.05}).box(x*.985,2.6,3,.1,.12,8,0xff6a2a,GL(3.2));this.deck=new THREE.Mesh(D.build(),uber(g.hull,{detail:g.q.detail}));this.deck.castShadow=this.deck.receiveShadow=true;q.add(this.deck);
      const L=this.grids.orbit=new LightGrid(-12,-12,24,24);L.addLight(-3.5,3.4,8,0xff6a24,2.6);L.addLight(3.8,2.4,7,0x5a94d0,1.3);L.addLight(0,6,8,0xff8a40,1.4);L.bake();}
    await rest();if(!live())return;
    {// the foundry. Molten metal at y 0, the floor at FL, and a belt that runs along z and ends over the pool
      const q=set('foundry'),B=new Geo(.45),R=seeded(31),c=[0x3b4043,0x2c3134,0x474440];this.pool=new THREE.Mesh(new THREE.PlaneGeometry(60,60).rotateX(-HP).translate(0,0,20),melt());q.add(this.pool);
      for(const s of[-1,1]){B.box(s*9,FL-.15,-18,13,.3,37,0x3a3e40,MT,{b:.03}).box(s*2.6,FL-.55,-18,.3,1.1,37,0x2a2d30,DK,{b:.04}).box(s*16,FL+5,-6,.6,18,64,0x33383b,MT);
        for(let z=-34;z<24;z+=5.5){B.box(s*15.4,FL+5,z,.8,18,.9,c[1],DK,{b:.06}).box(s*15.3,FL+3.4,z+2.7,.2,1.1,1.7,0xff7a30,GL(2.4),{b:.05});for(let y=0;y<3;y++)B.box(s*15.55,FL+1.5+y*3.4,z+2.7,.3,2.7,4.2,c[(R()*3)|0],MT,{b:.05});}
        for(let z=-35;z<0;z+=2.4)B.cyl(s*3.1,FL+.55,z,.035,.035,1.1,0x8a6a1c,MT,{s:6});B.cyl(s*3.1,FL+1.1,-18,.04,.04,35,0x8a6a1c,MT,{rx:HP,s:6});B.cyl(s*5.5,FL+9,-6,.35,.35,60,0x4a3424,MT,{rx:HP,s:12});}
      B.box(0,FL-2.2,-.1,33,4.4,.5,0x2c2a28,DK).box(0,FL+1.55,-17.5,3.3,.5,35,0x26292c,DK,{b:.04});for(const s of[-1,1])B.box(s*1.75,FL+1.95,-17.5,.16,.42,35,0x8a5a1c,MT,{b:.03});for(let z=-33;z<0;z+=4)for(const s of[-1,1])B.box(s*1.4,FL+.7,z,.3,1.5,.4,0x33383b,DK,{b:.03});B.cyl(0,FL+1.55,0,.3,.3,3.3,0x6a6e70,[.9,.3,0],{rz:HP,s:14});
      for(let z=-32;z<26;z+=7)B.box(0,FL+13,z,32,.9,.8,c[1],DK,{b:.05});B.box(0,FL+14,-6,33,.4,64,0x1c1f21,DK);B.box(0,FL+4,-37,33,20,.6,0x24282b,DK);
      // the far wall, with the mouths of more furnaces, and a ladle that never stops pouring
      B.box(0,FL+5,27,33,24,.8,0x22201f,DK);for(const x of[-10,0,10])B.box(x,FL+3,26.5,5.4,5.2,.3,0xff5a18,GL(2.6),{b:.3}).box(x,FL+6,26.3,6.6,.7,.8,c[2],MT,{b:.06});B.cyl(0,FL+10.3,19,2.7,2,3.4,0x3a2e26,DK,{s:18}).cyl(0,FL+12.1,19,2.8,2.8,.3,0x5a4636,MT,{s:18}).box(0,FL+8.7,19,1.2,.5,1.2,0xff8a30,GL(5));
      for(let i=0;i<14;i++){const x=(R()-.5)*24,z=-30+R()*44,l=2+R()*5;if(Math.abs(x)<3)continue;B.cyl(x,FL+13-l/2,z,.05,.05,l,0x17191b,DK,{s:5}).box(x,FL+13-l,z,.5,.4,.5,0x8a6a1c,MT,{b:.06});}
      const m=this.hall=new THREE.Mesh(B.build(),uber(g.hull,{detail:g.q.detail}));m.castShadow=m.receiveShadow=true;m.frustumCulled=false;q.add(m);
      const sl=new Geo(.8);sl.box(0,0,0,3.2,.09,.5,0x3c4144,MT,{b:.02}).box(0,.06,.19,3.1,.06,.06,0x6a6e70,[.9,.35,0]);this.slats=new THREE.InstancedMesh(sl.build(),m.material,58);this.slats.frustumCulled=false;this.slats.receiveShadow=true;q.add(this.slats);
      this.pour=new THREE.Mesh(new THREE.CylinderGeometry(.5,.75,FL+8.7,14,1,true).translate(0,(FL+8.7)/2,19),melt({flow:'y',len:7,v:-9,edge:.5}));q.add(this.pour);
      const L=this.grids.foundry=new LightGrid(-17,-38,34,66);L.addLight(0,7,17,0xff6418,7);L.addLight(0,19,18,0xff7a28,6);L.addLight(-9,2,11,0xff5a14,3);L.addLight(9,2,11,0xff5a14,3);for(const z of[-30,-19,-8]){L.addLight(-13.5,z,9,0xff8a48,2);L.addLight(13.5,z,9,0x7ea8c8,1.5);L.addLight(0,z-3,8,0xffc890,1.1);}L.bake();}
    await rest();if(!live())return;
    // the cast
    const mk=n=>{const r=G.bots.make(n);if(n==='hero')for(const q in r.o){const k=/^([gxb])(\d)[LR]$/.exec(q);r.hide[q]=!!k&&k[2]!=='2';}r.st={x:0,y:0,z:0,yaw:0,vx:0,vz:0,aim:V(0,0,1)};return r;},many=(n,c)=>Array.from({length:c},()=>mk(n)),low=g.qn==='low';
    this.me=mk('hero');this.st=this.me.st;this.pals=many('hero',low?9:13);this.foes=[...many('trooper',low?10:16),...many('hunter',5),...many('heavy',4)];this.chief=mk('marauder');for(const r of[...this.foes,...this.pals])r.far=g.qn!=='high';this.near=low?0:3;
    // Sterling, who is not in the game until the story needs it, so its model is handed over here
    try{const old=!!G.bots.k.sterling,{ready}=await import('./story/sterling.js');ready(G,true);if(!live())return;const L=G.bots.k.sterling.list;if(!old){S.add(...L);this.back.push(...L);}const q=SKIN.sterling.u.uRim;if(!this.keep.rim.some(r=>r[0]===q)){const a=q.value.clone();q.value.multiplyScalar(.3);this.keep.rim.push([q,a]);}this.sv=mk('sterling');for(const q in this.sv.o)if(/^[gxb]\d[LR]$/.test(q))this.sv.hide[q]=true;Object.assign(this.sv.st,{x:-3.75,y:FL,z:-.55,yaw:1.75,relaxed:true});this.sv.st.aim.set(.95,-.42,.1).normalize();SKIN.sterling.u.uDmg.value=0;SKIN.sterling.u.uPl.value.fill(0);}catch(e){console.warn('Sterling',e);}
    // the start screen's warship, and one frame of every shot, so nothing has to be built while the film runs
    if(G.start.ready&&!G.start.ship)G.start.addShip();await rest();if(!live())return;
    for(let i=0;i<SHOTS.length;i++){this.cut(i);for(const k of[.02,.6]){this.frame(k*SHOTS[i].d,1/60);g.r.setRenderTarget(g.main);g.r.render(S,g.cam);}await rest();if(!live())return;}
    G.fx.clear();this.sh=0;}

  // mouths of the furnaces along a ship's belly
  maws(ship,len){const p=ship.geometry.attributes.position.array,M=this.maw||=melt();for(const x of[-.26,-.1,.06,.22]){let y=1e9;for(let i=0;i<p.length;i+=3)if(Math.abs(p[i]/len-x)<.035&&Math.abs(p[i+2]/len)<.03)y=Math.min(y,p[i+1]);if(y>1e8)continue;const r=new THREE.Mesh(new THREE.CylinderGeometry(len*.021,len*.021,2,20),M);r.position.set(x*len,y-.6,0);r.frustumCulled=false;ship.add(r);}}

  // ---- what the shots ask for ----
  // the two flights over the rooftops; towers in the way are taken down before the shot
  way(i,k){return i?[lerp(300,235,k),lerp(150,186,k),lerp(-250,-225,k)]:[lerp(235,110,k),lerp(150,98,k),lerp(-190,-96,k)];}
  cam(x,y,z,tx,ty,tz,f){const c=this.G.cam,a=this.sh*this.sh,t=this.clock||0;c.up.set(0,1,0);c.position.set(x,y,z);c.lookAt(tx,ty,tz);const d=Math.max(1,c.position.distanceTo(w.set(tx,ty,tz)));c.position.x+=(Math.sin(t*61)*a*.012+Math.sin(t*.9)*.0012)*Math.min(d,60);c.position.y+=(Math.sin(t*73)*a*.012+Math.sin(t*1.3)*.001)*Math.min(d,60);c.rotateZ(Math.sin(t*47)*a*.02);c.fov=c.aspect<1.5?Math.min(80,f*1.25):f;c.updateProjectionMatrix();c.updateMatrixWorld();}
  shake(k){this.sh=Math.min(1,Math.max(this.sh,k));}
  dim(k,warm=0){U.uTint.value.set(k*(1+warm),k,k*(1-warm*.6));if(this.shot.set==='city'){const c=this.city.u,a=this.cityMid;c.mid.value.copy(a).multiplyScalar(k).lerp(u_c.setRGB(.5,.11,.025),warm);U.uAmb.value.set(.13,.15,.21).multiplyScalar(k);this.city.dome.visible=k>.95;this.sky(k,warm);}}
  // the painted sky cannot be dimmed, so a darker copy of its colours is drawn over it
  sky(k,warm){const m=this.veil;if(!m)return;m.visible=k<.99;this.city.dome.visible=true;m.material.uniforms.a.value=1-k;m.material.uniforms.c.value.setRGB(.03+.5*warm,.018+.1*warm,.02);}
  ember(x,y,z){this.G.fx.add(P.GLOW,x,y,z,rnd(-.3,.3),rnd(.5,1.6),rnd(-.3,.3),rnd(1,2.4),.022,.006,14,5,1.2,1,0,0);}
  fleet(n){this.ships.forEach((s,i)=>s.visible=i<n);this.beams.forEach(b=>b.visible=b.foot.visible=false);}
  show(o){this.planet.visible=!!o.planet;this.base.visible=!!o.base;this.fleet_.visible=!!o.fleet;this.deck.visible=!!o.deck;this.tg.visible=this.target.visible=!!o.torp;this.flows.forEach(f=>f.visible=!!o.planet);}
  // ships leaving the yard
  sail(t,v0){for(const m of this.fleet_.children){const a=m.rotation.y;m.position.set(m.home.x+Math.cos(a)*t*v0*m.sp*.5,m.home.y,m.home.z-Math.sin(a)*t*v0*m.sp*.5);}}
  // rivers of metal from the ground up to the starbase, rebuilt when the planet has moved
  flow(k){const c=this.planet.position;for(const[i,m]of this.flows.entries()){if(!m.at||m.at.distanceTo(c)>1){m.at=c.clone();const a=c.clone().addScaledVector(m.d,518),b=this.base.position.clone().add(v.set((i-1.5)*46,-46,20)),h=a.clone().lerp(b,.45).add(v.set((i-1.5)*26,30,60));m.geometry.dispose();m.geometry=new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a,h,b),40,4.6-i*.5,10);}m.material.uniforms.k.value=k*1.4;}}

  lie(r,x,y,z,yaw,roll=0){pose(r,{x,y,z,yaw:0,vx:0,vz:0,aim:V(0,-.3,1),flail:true,air:true,relaxed:true},0);r.root.rotation.set(-HP,yaw,roll,'YXZ');r.root.position.set(x,y,z);}
  stage(n){const{me,st,pals,foes,chief}=this,R=seeded(12);this.ev={};this.gone=new Map();this.hot=0;this.spin=0;this.cd=0;me.tint=null;if(SKIN.hero)SKIN.hero.u.uDmg.value=.55;for(const r of[...pals,...foes,chief]){r.down=0;r.tint=null;r.st.tilt=0;r.st.flail=r.st.air=false;r.cool=rnd(.3);for(const q of['head','faL','faR','shR'])r.hide[q]=false;r.ph=R()*6;}
    if(this.near)pals.forEach((r,i)=>r.far=n==='street'?i>=5&&this.G.g.qn!=='high':i>=this.near+2&&this.G.g.qn!=='high');
    if(n==='street'){this.city.u.lit.value=.2;if(SKIN.hero)SKIN.hero.u.uDmg.value=.35;
      pals.forEach((r,i)=>{const s=r.st;s.x=(i%5-2)*2.1+R()*.9;s.z=-4.6+(i/5|0)*3.6+R()*1.2;s.y=0;s.yaw=(R()-.5)*.3;s.aim.set((R()-.5)*.3,.04,1).normalize();r.die=i<2?99:2+i*.36;});
      foes.forEach((r,i)=>{const s=r.st;s.x=(i%8-3.5)*3.3+R()*1.6;s.z=12+(i/8|0)*4.5+R()*3;s.y=0;s.yaw=Math.PI;s.aim.set((R()-.5)*.2,0,-1).normalize();r.v=1.5+R()*.5;r.die=i%4===1?1+R()*5:99;});const c=chief.st;c.x=2;c.z=25;c.vz=0;c.y=0;c.yaw=Math.PI;c.aim.set(0,-.05,-1);}
    if(n==='belt'||n==='fall'){if(SKIN.hero)SKIN.hero.u.uDmg.value=.85;pals.forEach((r,i)=>{r.bz=-1.6-i*2.35-(n==='fall'?4.4:0);this.lie(r,(R()-.5)*.9,FL+2.1,r.bz,(R()-.5)*1.3+(R()<.5?Math.PI:0),(R()-.5)*.3);if(i%3===1)r.hide.head=true;if(i%4===2)r.hide.faL=true;if(i%5===3)r.hide.shR=true;});
      this.lie(me,0,FL+2.12,-2.9,.1);foes.slice(0,8).forEach((r,i)=>{const s=r.st,a=i%2?1:-1;s.x=a*(3.9+R()*.3);s.z=-22+i*2.8;s.y=FL;s.yaw=-a*HP;s.aim.set(-a,-.25,0).normalize();});}
    if(n==='wake'){st.flail=st.air=false;st.relaxed=true;st.vx=st.vz=0;st.crouch=0;if(SKIN.hero)SKIN.hero.u.uDmg.value=.3;me.root.rotation.set(0,0,0,'YXZ');}
    if(n==='fight'){st.relaxed=false;if(SKIN.hero)SKIN.hero.u.uDmg.value=.3;this.hot=1;foes.forEach((r,i)=>{const s=r.st;s.y=FL;s.yaw=0;s.aim.set(0,0,1);s.vx=s.vz=0;const a=(i%5-2);s.x=-8.6+a*1.9+R()*.5;s.z=-15-(i/5|0)*3+R();if(i>=16){s.x=-9+(i-16)*1.5;s.z=-19-R()*6;}r.v=2.2+R();});}
    if(n==='edge'){st.relaxed=false;if(SKIN.hero)SKIN.hero.u.uDmg.value=.3;Object.assign(st,{x:0,y:0,z:1.5,yaw:Math.PI,vx:0,vz:0});st.aim.set(0,0,-1);}}

  tracer(a,d,l,red){this.G.fx.streak(a.x+d.x*l*.5,a.y+d.y*l*.5,a.z+d.z*l*.5,d.x*l*.55,d.y*l*.55,d.z*l*.55,.03,...(red?[14,2.4,.8]:[14,8,3]));}
  street(t,dt){const G=this.G,fx=G.fx;for(const r of[...this.pals,...this.foes,this.chief]){const s=r.st,foe=r.n!=='hero',dead=t>r.die;s.vx=s.vz=0;
      if(dead){const k=Math.min(1,(t-r.die)*2.4);if(!r.down){r.down=1;if(foe||Math.random()<.4)fx.blast(s.x,1.1,s.z,1.1);else fx.sparks(s.x,1.3,s.z,0,.5,0,22,[1,.6,.2],6);if(t<6)G.sound('boom',null,.35);if(Math.random()<.5)r.hide[pick(['head','faL'])]=true;s.tx=rnd(-1,1);s.tz=foe?1:-1;}s.tilt=k;}
      else{if(foe){const sp=r.v||1;s.z-=sp*dt;s.vz=-sp;}r.cool-=dt;s.recL=Math.max(0,(s.recL||0)-dt*9);s.recR=Math.max(0,(s.recR||0)-dt*9);if(r.cool<0){r.cool=foe?rnd(.25,.9):rnd(.07,.2);const q=r.sd=!r.sd;s[q?'recR':'recL']=.7;const a=v.set(s.x+(q?-.3:.3),foe?1.35:1.3,s.z+(foe?-.8:.8)).clone(),d=u.set(rnd(-.12,.12),rnd(-.03,.05),foe?-1:1).normalize();fx.muzzle(a.x,a.y,a.z,d.x,d.y,d.z,.5,foe?[1,.3,.1]:undefined);this.tracer(a,d,rnd(9,16),foe);if(Math.random()<.35)G.sound(foe?'eshot':'rotary',null,.3);}}
      pose(r,s,dt);this.draw.push(r);}
    if(Math.random()<dt*3)fx.blast(pick([-1,1])*rnd(6,15),.5,rnd(7,26),rnd(1.6,2.6));if(Math.random()<dt*9)this.ember(rnd(-4,4),rnd(.2,2),rnd(-7,3));}

  slat(t){const M=new THREE.Matrix4(),o=(t*.95)%.6;for(let i=0;i<58;i++)this.slats.setMatrixAt(i,M.makeTranslation(0,FL+1.87,-i*.6+o-.15));this.slats.instanceMatrix.needsUpdate=true;}
  belt(t,dt,solo){const G=this.G,sp=.95;this.slat(t);for(const r of[...this.pals,...(solo?[this.me]:[])]){const z=(r===this.me?-1.75:r.bz)+t*sp,q=r.root;const k=Math.max(0,z-.15);
      // over the end: tip, slide off, drop
      let y=FL+2.12,Z=z;if(k>0){const a=Math.min(1.15,k*1.5),f=Math.max(0,k/sp-.72);Z=Math.min(z,1+f*1.5+.5);y+=-.35*k-5.2*f*f;q.rotation.x=-HP+a;if(y<.2){if(!this.gone.has(r)){this.gone.set(r,t);this.splash(Z);}y=.2-(t-this.gone.get(r))*.55;}}
      if(y<-1.6)continue;q.position.y=y;q.position.z=Z;q.updateMatrixWorld(true);r.tint=y<1?[1.9,.9,.5]:null;this.draw.push(r);}
    for(const r of this.foes.slice(0,8)){pose(r,r.st,dt);this.draw.push(r);}this.heat(dt);}
  heat(dt){if(Math.random()<dt*26)this.ember(rnd(-7,7),rnd(.2,3),rnd(1,18));const m=this.G.fx;if(Math.random()<dt*9)m.sparks(rnd(-.5,.5),.3,19+rnd(-.5,.5),0,1,0,3,[1,.55,.15],9);if(Math.random()<dt*2)m.add(P.SMOKE,rnd(-9,9),rnd(1,5),rnd(4,20),0,1.2,0,4,2,5,.2,.1,.07,.22,-.1,0);}
  splash(z,k=1){const fx=this.G.fx;fx.add(P.GLOW,0,.6,z,0,0,0,.5,2*k,6*k,8,3.4,.8);fx.light(0,1.5,z,0xff8a30,110*k,.9,18);for(let i=0;i<46*k;i++){const a=rnd(TAU),s=rnd(1,4.4)*k;fx.add(P.SPARK,Math.cos(a)*.7,.3,z+Math.sin(a)*.7,Math.cos(a)*s,rnd(3,9.5)*k,Math.sin(a)*s,rnd(.7,1.7),.07,.02,14,6,1.4,1,11);}for(let i=0;i<9*k;i++)fx.add(P.FIRE,rnd(-.8,.8),.4,z+rnd(-.8,.8),rnd(-1,1),rnd(1,4),rnd(-1,1),rnd(.5,1.1),.6,1.5,3,3,3,1,0,1);}

  // out of the pool, over the rail and into the guards. Time slows from 1.5 to 5 seconds
  fight(t,dt){const G=this.G,fx=G.fx,me=this.me,s=this.st,slow=t>1.5&&t<5.05,d=slow?dt*.3:dt,E=this.ev,once=(k,at,f)=>{if(!E[k]&&t>=at){E[k]=1;f();}};this.slow=slow?1:0;this.fxk=slow?.34:1;this.tm=(this.tm||0)+d;this.dim(1);this.slat(t);
    once('up',0,()=>{this.tm=0;this.splash(6.5,1.7);this.shake(1);this.white=3;});this.white=Math.max(0,this.white-dt*14);once('land',.74,()=>{this.shake(.9);fx.sparks(-8,FL+.1,-3,0,1,0,40,[1,.6,.2],8);fx.smoke(-8,FL+.3,-3,7,1.2);fx.light(-8,FL+1,-3,0xff8a40,60,.5,12);});
    const j=clamp(t/.75,0,1);s.x=lerp(0,-8,j);s.z=lerp(6.5,-3,j);s.y=j<1?lerp(-1,FL,j)+Math.sin(j*Math.PI)*3.6:FL;s.air=j<1;s.yaw=Math.PI;s.crouch=Math.max(0,1-Math.abs(t-.9)*2.6);s.vx=0;s.vz=t>1.1?-1.5:0;if(t>1.1)s.z=-3-(this.tm-1.1)*1.5;
    const aim=Math.sin(this.tm*3.1)*.34;s.aim.set(aim,-.02,-1).normalize();s.recoil=this.fire?rnd(.2,.5):0;this.hot=1-smooth(1,6.5,t)*.75;this.spin=t>.9?34:0;this.sa=(this.sa||0)+this.spin*d;pose(me,s,d);for(const n of['L','R'])if(me.o['b2'+n])me.o['b2'+n].rotation.y=this.sa;this.draw.push(me);
    this.fire=t>1.25&&t<5.35;if(this.fire){me.root.updateMatrixWorld(true);this.cd-=d;let n=0;while(this.cd<=0&&n++<3){this.cd+=.04;const q=(this.sd^=1)?'L':'R',o=me.o['g2'+q];if(!o)break;const a=v.set(0,-.95,.03).applyMatrix4(o.matrixWorld).clone(),f=u.set(s.aim.x+rnd(-.05,.05),s.aim.y+rnd(-.04,.03),s.aim.z).normalize();fx.muzzle(a.x,a.y,a.z,f.x,f.y,f.z,.65);this.tracer(a,f,rnd(7,13));fx.light(a.x,a.y,a.z,0xffb060,40,.07,8);if(Math.random()<.7)G.sound('rotary',null,slow?.5:.8);this.shake(.22);}}
    this.foes.forEach((r,i)=>{const q=r.st;if(!r.down){q.z+=r.v*d*(t>.8?1:.2);q.vz=t>.8?r.v:0;r.cool-=d;if(t>.9&&r.cool<0){r.cool=rnd(.3,1);const a=w.set(q.x,FL+1.35,q.z+.8).clone(),f=u.set((s.x-q.x)*.07+rnd(-.1,.1),rnd(-.02,.06),1).normalize();fx.muzzle(a.x,a.y,a.z,f.x,f.y,f.z,.5,[1,.3,.1]);this.tracer(a,f,rnd(5,9),true);}
        const ang=(q.x-s.x)/(s.z-q.z);if(this.fire&&s.z-q.z<16&&Math.abs(ang-aim)<.09&&Math.random()<d*30||t>5.5){r.down=t;q.f=[(q.x-s.x)*.5+rnd(-2,2),rnd(3.5,7),-rnd(4,9)];q.flail=q.air=true;q.y0=q.y;r.w=rnd(-7,7);fx.sparks(q.x,FL+1.3,q.z,0,.4,.6,16,[1,.6,.2],7);if(i%3===0){fx.blast(q.x,FL+1.1,q.z,1.7);G.sound('boom',null,.6);}if(Math.random()<.6)r.hide[pick(['head','faL','faR'])]=true;}}
      else{q.x+=q.f[0]*d;q.z+=q.f[2]*d;q.y+=q.f[1]*d;q.f[1]-=12*d;if(q.y<FL+.25){q.y=FL+.25;q.f[1]*=-.25;q.f[0]*=.6;q.f[2]*=.6;q.flail=false;}r.ro=(r.ro||0)+r.w*d;}
      pose(r,q,d);if(r.down){r.root.rotation.set(-Math.min(1.5,(this.tm)*.9),0,clamp((r.ro||0)*.2,-.6,.6),'YXZ');}this.draw.push(r);});
    once('bang',5.5,()=>{fx.blast(-8,FL+2,-15,6.5);fx.blast(-5,FL+3,-20,5);this.shake(1);});this.white=t>6.7?(t-6.7)**2*60:this.white;this.heat(d);
    const a=smooth(0,1,clamp((t-.8)/4.6,0,1));if(t<.75)this.cam(-11.4,FL+.9,-6.4,s.x,s.y+1.2,s.z,52);else this.cam(s.x+lerp(-3.1,2.9,a),FL+lerp(.75,1.9,a),s.z+lerp(-3.2,4.1,a),lerp(s.x,s.x-.2,a),FL+lerp(1.35,1.5,a),lerp(s.z,s.z-5,a),lerp(50,54,a));}
  edge(t,dt){const s=this.st,k=clamp(t/1.9,0,1);s.z=lerp(2.2,-.6,k);s.vz=k<1?-1.5:0;s.aim.set(-.12+.2*Math.sin(t*.5),.12,-1).normalize();s.recoil=0;this.hot=.22*(1-smooth(0,5,t));pose(this.me,s,dt);this.draw.push(this.me);if(Math.random()<dt*9)this.ember(rnd(-4,4),rnd(0,3),rnd(-2,4));}
  // riding along with the torpedo until it hits
  chase(t,dt){const fx=this.G.fx,T=this.tg,k=t/4.72,z=lerp(900,70,k**.9),x=0,y=lerp(60,0,k);this.target.rotation.set(.1,-.42,.06);T.visible=t<4.72;T.position.set(x,y,z);T.rotation.set(-.07,0,t*.8);
    for(let i=0;i<4;i++){const q=rnd(TAU),r=rnd(4,34);fx.streak(x+Math.cos(q)*r,y+Math.sin(q)*r,z+rnd(-60,20),0,0,rnd(14,40),.05,2.4,3.2,4.6);}for(const j of this.jet)j.material.uniforms.k.value=rnd(.75,1.1);
    if(t>1.2&&Math.random()<dt*7){const a=v.set(rnd(-180,180),rnd(-10,20),rnd(-40,40)),q=u.set(x+rnd(-26,26),y+rnd(-20,20),z-rnd(0,60)).sub(a).normalize();fx.add(P.SPARK,a.x,a.y,a.z,q.x*700,q.y*700,q.z*700,1.1,.7,.7,14,3,1);}if(t>1.4&&Math.random()<dt*3.5){fx.burst(x+rnd(-22,22),y+rnd(-16,16),z-rnd(20,90),rnd(3,6),undefined,.35);this.shake(.45);}
    this.shake(.18+.35*k);this.cam(x+lerp(5,2.4,k),y+lerp(3.4,1.9,k),z+lerp(15,10.5,k),x*.5,lerp(y-2,1,k),z-60,lerp(46,62,k));this.white=t>4.72?Math.exp(-(t-4.72)*5)*40:0;this.fade=t>4.72?1-smooth(4.95,5.35,t):1;if(t<.25)this.fade=smooth(0,.25,t);}

  // ---- running it ----
  cut(i){this.i=i;const s=this.shot=SHOTS[i],G=this.G,n=s.set;for(const q in this.sets)this.sets[q].visible=q===n;G.fx.clear();this.grids[n].use();this.fade=1;this.white=0;this.hot=0;this.slow=0;this.fxk=1;this.sh*=.3;this.q=0;
    const space=n==='orbit',S=G.sun;G.fx.zero=space;G.cam.near=n==='foundry'?.08:.2;G.cam.far=3200;G.skyG.visible=space;G.skyG.children.forEach((c,j)=>c.visible=!j);G.skyG.rotation.y=2.2;U.uDay.value=n==='city'?.35:0;U.uTint.value.set(1,1,1);
    if(space){U.uAmb.value.set(.05,.06,.08);U.uFog.value.set(.004,.005,.008,.0001);U.uSunD.value.set(-.75,.45,.35).normalize();U.uSunC.value.setRGB(3.2,2.75,2.2);S.intensity=3;S.color.setRGB(1,.86,.7);S.position.set(-15,9,7);}
    else if(n==='city'){U.uSunD.value.set(...EVE.sun[2]).normalize();U.uSunC.value.setRGB(2.1,1.15,.7);U.uFog.value.set(.05,.062,.1,.006);U.uAmb.value.set(.13,.15,.21);S.intensity=2.4;S.color.set(EVE.sun[0]);S.position.set(-20.8,8,9);
      const c=this.city,st=i===4;this.rubble.visible=st;c.u.hole.value.set(st?46:0,st?40:0);/* streets run on unless the robots fight there */this.cityMid||=c.u.mid.value.clone();c.list.forEach((t,j)=>{t.f=1e9;c.F.set([1e9,0,0],j*3);});{const W=i===0||i===2?Array.from({length:12},(_,j)=>this.way(i/2,j/11)):[];c.list.forEach((t,j)=>{// nor may one stand between the camera and the middle beam
        const see=i===2&&[0,11].some(j=>{const[x,y,z]=W[j],dx=-40-x,dz=40-z,q=clamp(((t.x-x)*dx+(t.z-z)*dz)/(dx*dx+dz*dz),0,1);return q<.9&&Math.hypot(x+dx*q-t.x,z+dz*q-t.z)<30&&t.h>lerp(y,0,q)-14;});
        if(see||W.some(q=>q[1]<t.h+16&&Math.hypot(q[0]-t.x,q[2]-t.z)<34)){t.f=-99;c.F.set([-99,1,0],j*3);}});}c.fa.needsUpdate=true;c.u.mid.value.copy(this.cityMid);c.u.lit.value=.5;
      if(!this.veil||this.veil.parent!==this.sets.city){this.veil=new THREE.Mesh(new THREE.SphereGeometry(490,16,10),new THREE.ShaderMaterial({side:THREE.BackSide,transparent:true,depthWrite:false,uniforms:{a:{value:0},c:{value:new THREE.Color()}},vertexShader:'void main(){vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',fragmentShader:'uniform float a;uniform vec3 c;void main(){gl_FragColor=vec4(c,a);}'}));this.veil.renderOrder=-4;this.veil.frustumCulled=false;this.sets.city.add(this.veil);}this.sky(1,0);}
    else{U.uSunC.value.setRGB(0,0,0);U.uAmb.value.set(.1,.085,.08);U.uFog.value.set(.07,.025,.01,.013);S.intensity=1.1;S.color.setRGB(1,.6,.32);S.position.set(4,16,9);this.pool.material.uniforms.k.value=1;}
    s.on?.(this);}
  frame(t,dt){const s=this.shot,G=this.G;this.clock=(this.clock||0)+dt;this.sh=Math.max(0,this.sh-dt*1.3);this.draw.length=0;s.up(this,t,clamp(t/s.d,0,1),dt);for(const o of[this.pool,this.pour,this.planet,...this.beams,...this.flows])o.material.uniforms.t.value=this.clock;if(s.set==='city')for(const f of this.W.anim)f(dt);U.uTime.value=this.clock;
    const B=G.bots,h=this.hot;this.me.tint=h>.01?[1+h*5.5,1+h*1.2,1-h*.35]:this.me.tint&&s.set==='foundry'?this.me.tint:null;B.begin();for(const r of this.draw)B.draw(r);B.end();
    const c=G.cam.position;G.skyG.position.copy(c);if(this.city.dome)this.city.dome.position.copy(c);G.sun.target.position.set(...(s.set==='foundry'?[this.st.x*.8,FL,Math.min(this.st.z,0)-2]:[0,0,0]));if(s.set==='foundry')G.sun.position.set(G.sun.target.position.x+5,FL+13,G.sun.target.position.z+12);G.sun.target.updateMatrixWorld();G.fx.update(dt*this.fxk,dt,[]);}
  tick(rdt){const G=this.G,m=G.g.mOut.uniforms;m.hurt.value=0;m.time.value=this.clock||0;m.kick.value=this.sh*.4;
    if(this.out!=null){this.out+=rdt;if(this.out>.4)return this.end();}
    if(this.ready&&!this.run&&this.ok&&this.out==null){this.run=true;this.T=0;$('filmG').hidden=true;G.fx.clear();this.cut(0);}
    if(this.run){const a=this.T;this.T+=rdt;let s=this.shot;if(this.T>=LENGTH)return this.end();if(this.T>=s.at+s.d){this.cut(this.i+1);s=this.shot;}const t=this.T-s.at;
      if(this.out==null)for(const[at,n,k,take]of s.snd||[])if(at<=t&&at>=(a<s.at?-1:a-s.at)&&!(at===a-s.at&&at))G.sound(n,null,k,take);this.frame(t,rdt);
      const q=s.say,on=!!q&&t>=q[0]&&t<q[1]&&this.out==null,T=$('filmT');if(on&&T.textContent!==q[2])T.textContent=q[2];T.classList.toggle('on',on);this.hintT-=rdt;$('filmK').classList.toggle('off',this.hintT<0);}
    else if(this.ready)this.frame(.9+.4*Math.sin((this.clock||0)*.2),rdt);
    m.slow.value=this.slow||0;m.fade.value=(this.run?this.fade*(1+this.white):this.ready?.3:0)*(this.out==null?1:Math.max(0,1-this.out/.35));
    G.snd.calm=false;G.snd.heat=0;G.snd.slow(this.slow?.4:1,0);G.snd.music(G);}
  render(){if(this.on)this.G.g.render(this.scene,[]);}
}
const u_c=new THREE.Color();
