// Game loop, camera, combat rules, HUD and menus.
import * as THREE from '../vendor/three.module.min.js';
import {clamp,damp,lerp,rnd,pick,smooth,angDiff} from './util.js';
import {fontsReady} from './fonts.js';
import {Gfx,U,QUALITY,uber,loadSurfaces} from './gfx.js';
import {World,sky} from './world.js';
import {mission,loadMission,QUICK} from './missions/index.js';
import {Air} from './air.js';
import {Mates,ScrapArms} from './mates.js';
import {War,FREE} from './war.js';
import {Story} from './story/index.js';
import {Space} from './space.js';
import {loadHull,loadBreaks,HULL} from './breakup.js';
import {Arrival,loadBurst} from './arrival.js';
import {Bots,pose,SCALE} from './robots.js';
import {loadSkins,SKIN,img} from './skins.js';
import {Fx,P} from './fx.js';
import {Audio} from './audio.js';
import {Player,Enemy,GUNS} from './actors.js';
import {Arsenal} from './arsenal.js';
import {Hazards} from './hazards.js';
import {comedy,gagFor} from './comedy.js';
import {zoneOf,sever,knock} from './combat.js';
import {Squads} from './squad.js';
import {Edge} from './edge.js';
import {buck,secondWind} from './pressure.js';
import {roll} from './debrief.js';
import {logBattle} from './service.js';
import {sorties} from './sorties.js';
import {Photos} from './photos.js';import {Grudge} from './grudge.js';import {Boot} from './boot.js';import {Daily} from './daily.js';import {Over} from './over.js';import {Honours} from './honours.js';import {Elites} from './elites.js';
import {Hud} from './hud.js';
import {Orders} from './orders.js';
import {PERKS} from './missions.js';
import {Garage} from './garage.js';
import {Start} from './start.js';
import {Movie} from './intro.js';
import {Progress,missionXp,fit,power} from './upgrades.js';
import {look} from './places/index.js';

const $=i=>document.getElementById(i),v=new THREE.Vector3(),u=new THREE.Vector3(),m4=new THREE.Matrix4();
const MINOR=/^(Missiles loose|Repair arm|Gravity failure|Live water|Regulator destroyed|Turbine loose|Rampage|Scrapyard|Total carnage|Unstoppable|Strike|Squad leader down|Pilot error|One down|That is one way|Mine now|Two for one|\d+ lost to space)|: [a-z ]+$| empty$| fitted$/;
const store={get(k,d){try{return JSON.parse(localStorage.getItem('sb5_'+k))??d;}catch{return d;}},set(k,x){try{localStorage.setItem('sb5_'+k,JSON.stringify(x));}catch{}}};
const DIFF={easy:{hp:.8,taken:.55,sp:.9,agg:.75,spread:1.35,tokens:4},normal:{hp:1,taken:.85,sp:1,agg:1,spread:1,tokens:6},hard:{hp:1.15,taken:1.35,sp:1.1,agg:1.4,spread:.75,tokens:9}};
// maps that are the same every time, so their reflections are captured once
const SAME=new Set(['capture','survive','range','wreck','dinos','airraid']);

let BURSTS=null;
class Game{
  constructor(){
    this.opt=Object.assign({quality:'auto',fov:70,shake:1,blur:true,flashes:true,replay:true,sens:1,vol:.8,music:.5,diff:'normal',invert:false,fps:false},store.get('opt',{}));
    this.g=new Gfx($('view'));this.cam=this.g.cam;this.snd=new Audio();this.snd.vol=this.opt.vol;this.snd.mus=this.opt.music;
    const gl=this.g.r.getContext(),ex=gl.getExtension('WEBGL_debug_renderer_info');this.gpu=ex?String(gl.getParameter(ex.UNMASKED_RENDERER_WEBGL)):'';
    this.auto=this.opt.quality==='auto';this.g.quality(this.auto?(/Mali|Adreno|PowerVR|SwiftShader|HD Graphics [2-5]/i.test(this.gpu)||/NVIDIA|Radeon RX|Apple M|RTX|GTX/i.test(this.gpu)?'high':'medium'):this.opt.quality);
    const s=this.scene=new THREE.Scene();s.environment=this.g.envTex;this.skyG=sky(s);
    const sun=this.sun=new THREE.DirectionalLight(0xffffff,.0001);sun.castShadow=this.g.q.shadow>0;sun.shadow.mapSize.setScalar(this.g.q.shadow||512);Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:1,far:34});sun.shadow.bias=-.0012;sun.shadow.normalBias=.03;sun.shadow.radius=2;s.add(sun,sun.target);
    this.fx=new Fx(s,1500);this.fx.opt=this.opt;this.fx.limit(this.g.q.parts);this.fx.ground=(x,y,z)=>{const g=this.world?.ground?.(x,z,.1,y+.3);return g>-50?g:0;};this.bots=new Bots(s,uber(this.g.armor,{ns:.5,rim:true}));
    this.blob=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;void main(){float a=max(0.,1.-dot(v,v));gl_FragColor=vec4(0.,0.,0.,a*a*.75);}'}),40);this.blob.frustumCulled=false;this.blob.renderOrder=3;s.add(this.blob);
    for(const k of['hero','trooper','hunter','reaper','heavy','foreman','crusher','marauder','dread','grinder','wasp'])this.bots.kind(k);
    this.pickGeo();
    this.I={mx:0,mz:0,fire:false,aim:false,nade:false,shock:false};this.keys={};this.time=0;this.ts=1;this.state='menu';this.mode='capture';this.op=FREE;this.cp=0;this.best=store.get('best',{});
    this.shakeV=0;this.kick=0;this.camD=3.4;this.camP=new THREE.Vector3();this.cin=null;this.hurtA=0;this.slowA=0;this.stats={};this.diff=DIFF[this.opt.diff]||DIFF.normal;
    this.cls={};this.orders=new Orders(this);this.ui=new Hud(this);this.photos=new Photos(this);this.grudge=new Grudge(this);this.daily=new Daily(this);this.honours=new Honours(this);this.load('capture');this.garage=new Garage(this);this.story=new Story(this);this.war=new War(this);this.start=new Start(this);this.movie=new Movie(this);this.title();this.input();this.menus();
    addEventListener('resize',()=>{this.g.resize();});
    this.last=performance.now();this.ft=16;this.ftN=0;
    this.g.r.compile(s,this.cam);requestAnimationFrame(t=>this.loop(t));$('boot').remove();
  }
  load(mode,cp=0){
    this.mission?.dispose?.();this.snd.last={};this.snd.bank.scene(mode,mission(mode).sounds);this.snd.slow(1,0);this.arr?.dispose();this.space?.dispose();this.world?.ship?.dispose();this.world?.dispose();this.mode=mode;this.cin=this.glide=this.dark=null;this.seen=false;this.slowT=0;this.Enemy=Enemy;this.space=new Space(this);document.body.classList.remove('cin');this.enemies=[];this.shots=[];this.nades=[];this.parts=[];this.pick=[];this.dly=[];this.lift=[];this.boss=null;this.fin=null;this.marks=[];this.orders.clear();this.alarm=false;this.fx.clear();this.finalT=0;this.combo=0;this.comboT=0;this.hitStop=0;this.slowOn=false;
    const w=this.world=new World(this.g,this.scene,this.fx);w.game=this;w.initDebris(this.g.q.debris);const M=this.def=mission(mode);M.map(w,this.op);w.finish(this.g.q.cones);look(this,w);w.ready?.(this);
    const cg=new THREE.CylinderGeometry(.03,.03,1,5),cm=new THREE.MeshBasicMaterial({color:0x08090a});
    for(const[x,y,z,q]of w.cables||[]){if(!q)continue;const H=w.roomAt(x,z)?.h||10,c=new THREE.Mesh(cg,cm);c.scale.y=H-y;c.position.set(x,(H+y)/2,z);w.scene.add(c);w.anim.push(()=>{c.visible=q.alive&&q.hang;});}
    this.edge=new Edge(this);this.boot=new Boot(this);this.daily.load();this.od=new Over(this);this.grudge.load();this.el?.dispose();this.el=new Elites(this);this.hz=new Hazards(this);this.sq=new Squads(this);this.rp=this.rv=this.rr=this.rz=0;this.ars?.dispose();this.ars=new Arsenal(this);this.mates=new Mates(this);this.worns=new ScrapArms(this);this.air?.dispose();this.air=new Air(this);
    this.player=new Player(this,w.start);fit(this.player);this.player.calm=12;/* a gentle start: hits barely hurt at first, see Player.hurt */this.stats={shots:0,hits:0,kills:0,dives:0,bestCombo:0,space:0,t:0,wave:0,heads:0,gags:0};
    this.rewardAt=0;this.mission=M.script(this,this.op);this.navT=0;this.calm=true;this.cam.near=.08;this.skyY=0;this.cam.far=w.ship?3000:900;this.cam.updateProjectionMatrix();this.skyG.ships.visible=!w.ship;if(this.capK!==mode||!(SAME.has(mode)||M.same)){this.capK=mode;this.bots.begin();this.bots.end();w.cull(0,0);for(const r of w.rooms)r.mesh.visible=r.fm.visible=true;for(const k in w.sets)w.sets[k].im.visible=w.sets[k].im.count>0;this.g.capture(this.scene,w.rooms,[this.fx.mesh,this.fx.dec,this.blob,...w.cones.filter(c=>c.isObject3D)]);}if(w.ship)this.prime();}
  // upload the ship and build its shaders now, so the first time it is seen does not stutter
  prime(){const S=this.world.ship,c=this.cam,L=[S.group];S.group.traverse(o=>{if(!o.visible){o.visible=true;L.push(o);}});const g=this.g,w=g.main;this.scene.updateMatrixWorld(true);c.position.set(0,60,420);c.lookAt(0,0,0);c.updateMatrixWorld();g.r.setRenderTarget(w);g.r.render(this.scene,c);for(const o of L)if(o!==S.group)o.visible=false;S.group.visible=false;}
  // start here by torpedo. See js/arrival.js
  arrive(o){this.arr?.dispose();return this.arr=new Arrival(this,BURSTS,o);}
  // a camera move far outside the ship, where there is no room and no gravity
  get far(){return!!this.cin&&!(this.arr&&!this.arr.ctl);}
  // ---- menus ----
  title(){this.state='menu';this.story.teller.stop();this.op=FREE;this.war.label();document.body.className='menu';$('menu').hidden=false;$('hud').hidden=true;$('over').hidden=true;$('pause').hidden=true;$('perks').hidden=true;
    if(this.mode!=='capture'||this.cp||this.world.damage)this.load('capture');const p=this.player;p.x=10;p.z=-7.4;p.yaw=-.5;p.relaxed=true;this.cp=0;
    const b=this.best;$('best').textContent=[b.time&&`Best capture: ${fmt(b.time)}`,b.wave&&`Best survival: wave ${b.wave}`].filter(Boolean).join('. ');document.exitPointerLock?.();this.movie.due?this.movie.open():this.start.open();}
  // start a mission whose code is already loaded. op says where on the war map it is; see js/missions/README.md
  begin(mode,cp=0,op=cp?this.op:FREE){this.movie.close();this.start.close();this.snd.start();this.cp=cp;this.op=op;this.setDiff();const keep=cp&&this.player?this.player:null,dmg=cp?this.world.damage:0,st=cp?this.stats:null;
    this.load(mode);if(!cp)this.photos.clear();if(st){this.stats=st;this.world.damage=dmg;}this.state='play';if(!op.free)this.war.equip(this.player,op,cp);this.mission.start(cp);if(!cp&&!op.free&&this.def.arrive&&!this.arr)this.arrive(this.def.arrive);if(keep)this.player.ammo=keep.ammo.map((a,i)=>({m:GUNS[i].mag,r:Math.max(a.r,GUNS[i].res||0)}));
    for(const i of['menu','over','pause','perks'])$(i).hidden=true;$('hud').hidden=false;document.body.className='play';this.lock();this.ui.start();this.story.begin(cp);this.camP.set(0,0,0);
    if(!cp&&this.def.opening)this.say(this.def.opening);}
  // load a mission's code and models if needed, then start it
  async play(id,op=FREE){await loadMission(id,this,op);this.begin(id,0,op);}
  // the setting, made harder or easier by how dangerous the place on the map is
  setDiff(){const d=DIFF[this.opt.diff]||DIFF.normal,k=(this.op.threat||3)-3;this.diff={...d,hp:d.hp*(1+k*.08),taken:d.taken*(1+k*.07),agg:d.agg*(1+k*.08)};}
  // the big warship models load when they are first wanted
  async hull(kind,b){const s=b?.querySelector('small'),t=s?.textContent;try{if(s&&!HULL[kind])s.textContent='Loading the ship';await Promise.all([loadHull(kind),loadBreaks(kind)]);if(s)s.textContent=t;return true;}catch(e){console.error(e);if(s)s.textContent='The ship did not load. Press again to retry.';return false;}}
  lock(){try{const p=$('view').requestPointerLock();p?.catch?.(()=>{});}catch{}}
  pause(){if(this.state!=='play')return;this.sound('pauseOn');this.state='pause';$('bQuit').textContent=this.op.free?'Quit to title':'Leave for the war map';$('pause').hidden=false;this.I.fire=this.I.aim=false;this.keys={};document.exitPointerLock?.();}
  resume(){this.sound('pauseOff');$('pause').hidden=true;$('opts').hidden=true;this.state='play';this.lock();this.last=performance.now();}
  checkpoint(n){if(n>0&&n!==this.cp){this.edge.n=99;this.cp=n;if(this.player.alive)this.player.hp=Math.max(this.player.hp,70);}}
  die(){this.story.died();if(!this.story.foe?.alive)this.grudge.lost();this.el.lost();this.sound('playerDie');this.sound('musLose');this.state='dead';this.hitStop=0;this.overT=2.2;}
  win(){this.sound('musWin');this.state='won';this.overT=.6;const t=this.stats.t;if(this.mode!=='capture')return;if(!this.best.time||t<this.best.time){this.best.time=t;store.set('best',this.best);}}
  over(){const won=this.state==='won',s=this.stats,sv=this.mode==='survive';this.state='over';document.exitPointerLock?.();if(sv){const w=this.mission.S.wave-1;if(w>(this.best.wave||0)){this.best.wave=w;store.set('best',this.best);}}
    const D=this.def,war=!this.op.free;const end=won?D.won:D.lost;$('overT').textContent=(typeof end==='function'?end(this):end)||(won?'Mission complete':'Scrapped');
    $('again').textContent=won?'Play again':this.cp?'Retry from checkpoint':'Try again';$('again').hidden=war&&won;$('bHome').textContent=war?'Back to the war map':'Title screen';$('bHome').className=war&&won?'hot':'thin';
    const acc=s.shots?Math.round(Math.min(1,s.hits/s.shots)*100):0;
    this.sound('billTick');$('tally').replaceChildren(...[['Damage bill',money(this.world.damage)],['Robots scrapped',s.kills],['Blown into space',s.space],['Best combo','×'+s.bestCombo],['Accuracy',acc+'%'],['Time',fmt(s.t)]].map(([a,b])=>{const d=document.createElement('div'),x=document.createElement('dt'),y=document.createElement('dd');x.textContent=a;y.textContent=b;d.append(x,y);return d;}));
    if(this.op.free&&!this.op.day){
      const table=this.best.sorties??={},b=table[this.mode]??={kills:0,combo:0};
      b.kills=Math.max(b.kills,s.kills);b.combo=Math.max(b.combo,s.bestCombo);store.set('best',this.best);
    }
    logBattle(this);this.photos.show();this.grudge.show();this.el.show();this.daily.settle(won);this.honours.settle(won);$('over').hidden=false;this.won=won;const pay=Progress.award(...missionXp(this));this.garage.paid(pay);if(war)this.war.settle(won,pay.xp);if(won&&this.op.place==='crown'&&!this.op.raid)roll(this);}
  offerPerk(){const own=[...PERKS].sort(()=>Math.random()-.5).slice(0,3);this.dly.push({t:1.6,f:()=>{if(this.state!=='play')return;this.state='perk';this.I.fire=false;document.exitPointerLock?.();this.offer=own;$('cards').replaceChildren(...own.map((p,i)=>{const b=document.createElement('button'),h=document.createElement('b'),s=document.createElement('span'),k=document.createElement('kbd');h.textContent=p[0];s.textContent=p[1];k.textContent=i+1;b.append(h,s,k);b.onclick=()=>this.take(i);return b;}));$('perks').hidden=false;}});}
  take(i){if(this.state!=='perk')return;const p=this.offer[i];p[2](this.player.mod);this.sound('goal');$('perks').hidden=true;this.state='play';this.lock();this.say(p[0]+' installed');}
  menus(){
    document.addEventListener('pointerover',e=>{const b=e.target.closest('button');if(b&&!b.disabled&&!b.contains(e.relatedTarget)&&!this.start.on&&!this.movie.on)this.sound('uiMove');});
    document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;this.snd.start();this.sound(['optX','bQuit','bHome','bQbk'].includes(b.id)||b.textContent==='Done'?'uiBack':'uiPick');},true);
    const on=(i,f)=>$(i).addEventListener('click',f);
    const go=(b,id)=>on(b,async()=>{const t=$(b).querySelector('small'),x=t?.textContent;if(this.busy)return;this.busy=true;try{if(t)t.textContent='Loading';await loadMission(id,this);this.begin(id);if(t)t.textContent=x;}catch(e){console.error(e);if(t)t.textContent='It did not load. Press again to retry.';}this.busy=false;});
    for(const m of QUICK){const b=document.createElement('button'),t=document.createElement('small');b.id='q-'+m.id;b.dataset.q='';b.textContent=m.quick[0];t.textContent=m.quick[1];b.append(t);$('bQbk').before(b);go(b.id,m.id);}sorties(this,QUICK);on('bWar',()=>this.war.open());const quick=q=>{$('quick').hidden=!q;$('quick').parentNode.classList.toggle('two',q);for(const b of document.querySelectorAll('#menu nav>button:not([data-q])'))b.hidden=q;this.start.buttons();this.start.select(this.start.list().indexOf($(q?'q-capture':'bQck')));};on('bQck',()=>quick(true));on('bQbk',()=>quick(false));
    on('bOpt',()=>{$('opts').hidden=false;});on('bFilm',()=>{this.snd.start();this.movie.open(true);});on('bOpt2',()=>{$('opts').hidden=false;});on('optX',()=>{$('opts').hidden=true;});
    on('bRes',()=>this.resume());const home=()=>{if(!this.op.free){$('pause').hidden=$('over').hidden=true;return this.war.back();}this.load('capture');this.title();};on('bQuit',home);on('bHome',home);on('again',()=>this.begin(this.mode,this.won||this.def.checkpoints===false?0:this.cp,this.op));
    const o=this.opt,bind=(i,k,get,ap)=>{const e=$(i);if(e.type==='checkbox')e.checked=o[k];else e.value=o[k];e.addEventListener('input',()=>{o[k]=e.type==='checkbox'?e.checked:get(e.value);store.set('opt',o);ap?.();});};
    bind('oView','fov',Number);bind('oShake','shake',Number);bind('oBlur','blur',Boolean);bind('oFlash','flashes',Boolean);bind('oReplay','replay',Boolean,()=>this.photos.resetClip());bind('oQ','quality',String,()=>{this.auto=o.quality==='auto';this.setQ(this.auto?'medium':o.quality);});bind('oS','sens',Number);bind('oM','music',Number,()=>this.snd.setMusic(o.music));bind('oV','vol',Number,()=>this.snd.setVol(o.vol));bind('oD','diff',String,()=>this.setDiff());bind('oI','invert',Boolean);bind('oF','fps',Boolean);}
  setQ(n){this.g.quality(n);this.sun.castShadow=this.g.q.shadow>0;this.sun.shadow.mapSize.setScalar(this.g.q.shadow||512);this.sun.shadow.map?.dispose();this.sun.shadow.map=null;this.fx.limit(this.g.q.parts);this.start?.refresh();this.movie?.refresh();this.scene.traverse(o=>{if(o.material?.isMeshStandardMaterial)o.material.needsUpdate=true;});}
  input(){const K=this.keys,I=this.I,view=$('view');
    addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT')return;const k=e.code;if(this.state==='play'&&/^(Space|Tab|Arrow|Key|Digit)/.test(k)&&!e.ctrlKey&&!e.metaKey)e.preventDefault();if(e.repeat)return;if(this.state==='play'&&this.mission.key?.(k))return;this.keys[k]=true;
      if(this.state==='perk'){const i=['Digit1','Digit2','Digit3'].indexOf(k);if(i>=0)this.take(i);return;}
      if(k==='Escape'||k==='KeyP'){if(this.state==='play')this.pause();else if(this.state==='pause'&&k==='KeyP')this.resume();return;}
      if(this.state!=='play')return;const p=this.player;
      if(k==='Space')this.dive();if(k==='ShiftLeft'||k==='ShiftRight'||k==='KeyC')this.toggleSlow();if(k==='KeyR')p.reload();if(k==='KeyG')I.nade=true;if(k==='KeyF')this.boot.press();if(k==='KeyQ'||k==='KeyE')I.shock=true;if(k==='KeyT')this.war.strike();if(/^Digit\d$/.test(k))p.swap((+k[5]+9)%10);});
    addEventListener('keyup',e=>{this.keys[e.code]=false;if(e.code==='KeyG')I.nade=false;if(e.code==='KeyQ'||e.code==='KeyE')I.shock=false;});
    addEventListener('blur',()=>{this.keys={};I.fire=I.aim=false;this.pause();});
    document.addEventListener('pointerlockchange',()=>{const l=document.pointerLockElement===view;if(!l&&this.locked&&this.state==='play')this.pause();this.locked=l;});
    view.addEventListener('mousedown',e=>{if(this.state!=='play')return;if(!this.locked)this.lock();if(e.button===0)I.fire=true;if(e.button===2)I.aim=true;if(e.button===1){e.preventDefault();this.dive();}});
    addEventListener('mouseup',e=>{if(e.button===0)I.fire=false;if(e.button===2)I.aim=false;});addEventListener('contextmenu',e=>e.preventDefault());
    addEventListener('mousemove',e=>{if(this.state!=='play')return;const s=.0021*this.opt.sens*(I.aim?.6:1);this.look(clamp(e.movementX,-250,250)*s,clamp(e.movementY,-250,250)*s);});
    addEventListener('wheel',e=>{if(this.state!=='play')return;const p=this.player;let i=p.gun;const N=GUNS.length;for(let n=0;n<N;n++){i=(i+(e.deltaY>0?1:N-1))%N;if(p.own[i])break;}p.swap(i);},{passive:true});
  }
  look(x,y){const p=this.player;if(this.cin)return;p.yaw-=x;p.pitch=clamp(p.pitch-y*(this.opt.invert?-1:1),-1.25,1.15);}
  dive(){const p=this.player;if(this.state==='play')p.startDive(...this.wish());}
  wish(){const{mx,mz}=this.axes(),p=this.player,s=Math.sin(p.yaw),c=Math.cos(p.yaw);return[s*mz-c*mx,c*mz+s*mx];}
  axes(){const K=this.keys,I=this.I;let mx=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0)+(I.tx||0),mz=(K.KeyW||K.ArrowUp?1:0)-(K.KeyS||K.ArrowDown?1:0)+(I.tz||0);const l=Math.hypot(mx,mz);if(l>1){mx/=l;mz/=l;}return{mx,mz};}
  toggleSlow(){if(this.slowOn){this.slowOn=false;this.sound('slowoff');}else if(this.player.focus>.08&&this.player.alive){this.slowOn=true;this.sound('slowon');this.fx.add(P.RING,this.player.x,this.player.y+1,this.player.z,0,0,0,.4,.4,6,.6,1.6,2,.5);}}
  // ---- services for other modules ----
  hazard(k,p){this.hz.add(k,p);}
  intro(e){this.say(e.t.boss);this.fin={x:e.x,y:e.h*.5+(this.world.lvl?.(e.x,e.z)||0),z:e.z,r:e.h*1.5+4,a:Math.atan2(this.player.x-e.x,this.player.z-e.z)-.5,ts:.55};this.finalT=2.1;}
  // detach joints as loose wreckage
  pieces(e,J,vx,vy,vz){const r=e.r;r.root.updateMatrixWorld(true);for(const q of J){if(r.hide[q]||!r.o[q])continue;this.part(e,q,vx+rnd(-1,1),vy+rnd(-1,1),vz+rnd(-1,1));}}
  part(e,q,vx,vy,vz){const b={n:e.n,p:q,w:new THREE.Vector3(rnd(-10,10),rnd(-10,10),rnd(-10,10)),q:new THREE.Quaternion(),s:SCALE[e.n],l:rnd(9,15),clk:/torso|body|th/.test(q),c:e.ice>0?[.5,1.2,1.9]:null};e.r.o[q].matrixWorld.decompose(v,b.q,u);b.x=v.x;b.y=v.y;b.z=v.z;b.vx=vx;b.vy=vy;b.vz=vz;this.parts.push(b);return b;}
  flyHead(e){e.r.root.updateMatrixWorld(true);const b=this.part(e,'head',rnd(-2,2),7,rnd(-2,2));b.jet=2.4;b.h=.4;b.l=8;}
  confetti(x,y,z,n){for(let i=0;i<n;i++){const b=this.world.chunk(x,y,z,rnd(-6,6),rnd(3,9),rnd(-6,6),rnd(.05,.12),pick([0x9a7a3a,0x6a6d70,0x2a2c2e,0x8d9094,0x4a2a1c]),1);b.l=rnd(4,7);}this.fx.sparks(x,y,z,0,.8,0,n>>1,[1,.6,.25],8);}
  // stray shots from a robot that has lost control; they hit its friends too
  wild(e,a){const y=rnd(-.15,.35);this.shot({x:e.x+Math.sin(a)*.6,y:e.y+1.2,z:e.z+Math.cos(a)*.6,dx:Math.sin(a)/Math.hypot(1,y),dy:y/Math.hypot(1,y),dz:Math.cos(a)/Math.hypot(1,y),v:38,dmg:22,mine:true,free:true,col:[1,.3,.1],len:.9,push:1.5});this.sound('eshot',e);}
  nova(e){for(let i=0;i<22;i++){const a=i/22*6.283;this.shot({x:e.x+Math.sin(a)*2,y:1.1,z:e.z+Math.cos(a)*2,dx:Math.sin(a),dy:0,dz:Math.cos(a),v:13,dmg:9,mine:false,col:[1,.15,.25],len:.9,push:1,own:e});}this.sound('novaFire',e);}
  punch(p){this.sound('swish');const s=p.side^=1;p[s?'recR':'recL']=1.3;const X=Math.sin(p.yaw),Z=Math.cos(p.yaw),f=e=>{const dx=e.x-p.x,dz=e.z-p.z,d=Math.hypot(dx,dz)||1;return d<2.3+(e.rad||e.h?.[0]||0)&&(dx*X+dz*Z)/d>.45;};let hit=false;for(const e of this.enemies)if(e.alive&&!e.out&&e.y<2&&f(e)){e.hurt(85*p.mod.dmg,X*60,16,Z*60);hit=true;}
    for(const q of[...this.world.props])if(q.alive&&!q.hang&&q.y-q.h[1]<2&&f(q)){this.world.hurt(q,45,X*8,3,Z*8);hit=true;}if(hit){this.sound('punchHit');this.shake(.25);this.hitStop=.04;}}
  bossHalf(e){this.say(e.n==='dread'?'The Dreadnought calls for backup':'It is calling for backup');this.fx.blast(e.x,e.y+e.h*.7,e.z,2);this.sound('bossCall',e);const L=e.n==='dread'?['wasp','hunter','hunter','reaper']:['reaper','hunter','trooper'];for(const k of L){const a=rnd(6.28);this.spawn(k,e.x+Math.sin(a)*6,e.z+Math.cos(a)*6,{drop:10});}}
  sound(n,pos,k,take){this.snd.play(n,pos,this.player,k,take);}
  shake(a,pos){if(pos){const d=Math.hypot(pos.x-this.player.x,pos.z-this.player.z);a*=clamp(1.3-d/18,0,1);}this.shakeV=Math.min(1,this.shakeV+a);}
  // recoil climbs a little for good; the rest is a camera jolt that settles by itself
  recoil(k){this.player.pitch=Math.min(1.15,this.player.pitch+k*.005);this.kick=Math.min(1,this.kick+k*.26);this.rv=Math.min(.9,this.rv+k*.42);this.rr+=rnd(-1,1)*k*.012;this.rz=Math.min(.45,this.rz+k*.13);}
  // a beat of stillness on a big hit, never often enough to feel like stutter
  freeze(t,hard){const n=performance.now();if(!hard&&n-(this.frT||0)<450)return;this.frT=n;this.hitStop=Math.max(this.hitStop,t);}
  // Only what you must act on takes the middle of the screen, one at a time. Colour commentary goes to the small list on the right, and nothing is said twice in a row.
  say(t){if(!t)return;const n=performance.now(),M=this.said||(this.said=new Map());if(this.state==='play'&&n-(M.get(t)??-1e9)<9e3)return;M.set(t,n);if(M.size>60)M.delete(M.keys().next().value);
    if(this.state==='play'&&MINOR.test(t)){this.ui.note(t);return;}clearTimeout(this.sayT);const w=(this.sayAt||0)+1100-n;if(w>0&&this.state==='play'){this.sayT=setTimeout(()=>this.shout(t),w);return;}this.shout(t);}
  shout(t){this.sayAt=performance.now();const e=$('say');e.textContent=t;e.classList.remove('on');void e.offsetWidth;e.classList.add('on');}
  goal(t,pos,sub,prog){this.orders.goal(t,pos,sub,prog);}
  spawn(n,x,z,o={}){n=this.el.deal(n,o);if(!this.world.free(x,z)&&n!=='wasp')for(let i=0;i<40;i++){const a=rnd(6.28),r=.6+i*.12,X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r;if(this.world.free(X,Z)){x=X;z=Z;break;}}
    const rm=this.world.roomAt(x,z);if(o.drop&&rm)o.drop=Math.min(o.drop,rm.h-1.5);const e=new(this.cls?.[n]||Enemy)(this,n,x,z,o);this.enemies.push(e);if(e.boss){if(this.snd.bank.entries[e.n+'In'])this.sound(e.n+'In');this.sound('musBoss');}if(o.drop){this.fx.blast2?.();this.fx.add(P.GLOW,x,o.drop+.8,z,0,0,0,.3,1.6,.3,4,2,1);this.calm=false;}return e;}
  alertAll(){if(this.calm)this.sound('alarm',null,.5);this.calm=false;for(const e of this.enemies)if(e.alive)e.alert();}
  anyNear(x,z,r){const p=this.player;if(Math.abs(p.x-x)<r&&Math.abs(p.z-z)<r)return true;for(const e of this.enemies)if(e.alive&&!e.out&&Math.abs(e.x-x)<r&&Math.abs(e.z-z)<r&&e.state!=='idle')return true;return false;}
  onBreak(p){if(p.t==='regulator')this.say('Regulator destroyed');}
  onBreach(){this.photos.want(5,'Fresh air',.5);this.say('Hull breach');this.shake(.6);for(const e of this.enemies)e.alert();}
  crush(p){for(const e of this.enemies)if(e.alive&&Math.abs(e.x-p.x)<p.h[0]+e.rad*.5&&Math.abs(e.z-p.z)<p.h[2]+e.rad*.5&&e.y+e.h>p.y-p.h[1]&&e.y<p.y)p.vy<-3&&(e.boss?e.hit!==p&&(e.hit=p,e.blastHurt(260,p.x,p.y,p.z,0,-4,0),this.world.hurt(p,999,0,3,0)):e.hurt(400,0,0,0));const q=this.player;if(p.vy<-5&&!p.drop&&Math.abs(q.x-p.x)<p.h[0]&&Math.abs(q.z-p.z)<p.h[2]&&q.y+1.8>p.y-p.h[1]){q.hurt(25,p.x,p.z);q.inv=.6;}}
  casing(x,y,z,yaw){if(Math.random()<.5){const b=this.world.chunk(x,y,z,-Math.cos(yaw)*rnd(1,2.5),rnd(1.5,3),Math.sin(yaw)*rnd(1,2.5),.06,0xd9a441,1);b.impact='casing';b.l=3;}}
  shot(s){s.t=0;this.od.shot(s);this.shots.push(s);if(this.shots.length>400)this.shots.shift();}
  nade(x,y,z,vx,vy,vz,foe){this.nades.push({impact:'nadeBounce',foe,x,y,z,vx,vy,vz,t:foe?1.9:1.25,age:0,q:new THREE.Quaternion(),w:new THREE.Vector3(5,3,8),s:.2});}
  shockwave(x,y,z){this.sound('shock');this.shake(.8);this.kick=1;this.fx.add(P.RING,x,y+.3,z,0,0,0,.5,.5,11,1,4,5,1);this.fx.add(P.RING,x,y+1.1,z,0,0,0,.35,.5,8,1,3,4,.7);this.fx.light(x,y+1,z,0x50e0ff,140,.4,16);
    for(const e of this.enemies)if(e.alive){const dx=e.x-x,dz=e.z-z,d=Math.hypot(dx,dz)||1;if(d<8.5){const f=1-d/10;e.hurt(75*f+15,dx/d*52*f,8,dz/d*52*f);if(!e.boss)e.stun=1.1;}}
    for(const p of[...this.world.props])if(!p.fixed||p.t==='glass'||p.t==='block'){const dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz)||1;if(d<6.5&&p.t!=='window')this.world.hurt(p,p.t==='container'?50:70*(1-d/8),dx/d*9,4,dz/d*9);}
    for(const s of this.shots)if(!s.mine&&Math.hypot(s.x-x,s.z-z)<10){s.mine=true;s.dx*=-1;s.dy*=-1;s.dz*=-1;s.dmg*=3;s.col=[.4,.9,1];s.home=null;s.own=null;}}
  // a grenade shot in mid-air, yours or theirs: a much bigger blast, and it is always on your side
  skeet(n){const i=this.nades.indexOf(n);if(i<0)return;this.nades.splice(i,1);const r=(n.foe?6:7)*Math.sqrt(this.player.mod.boom);this.explode(n.x,n.y,n.z,r,230,Object.assign([1,.5,.14],{vr:.5}),null,true);this.fx.add(P.RING,n.x,n.y,n.z,0,0,0,.35,.5,r*1.1,1.6,2.6,4,1);this.freeze(.07,true);this.stats.skeet=(this.stats.skeet||0)+1;this.say(n.foe?'Return to sender':'Air burst');this.sound('comboUp',null,.7,2);this.photos.want(8,n.foe?'Return to sender':'Air burst',.12);}
  explode(x,y,z,r,dmg,col=[1,.5,.14],own,safe){const W=this.world,pl=this.player;this.fx.blast(x,y,z,r*(col.vr||1),col);this.chaos=Math.min(.6,(this.chaos||0)+.09);this.sound('boom',{x,z},r/4.5);this.shake(r*.14,{x,z});
    for(const p of[...W.props]){if(!p.alive)continue;const dx=p.x-x,dy=p.y-y,dz=p.z-z,d=Math.hypot(dx,dy,dz)||.01,e=d-Math.min(...p.h);if(e<r){const f=1-e/r,k=9*f;W.hurt(p,dmg*f*(p.t==='block'?.9:p.t==='regulator'?.8:1),dx/d*k,k*.6,dz/d*k);}}
    for(const e of this.enemies){if(!e.alive||e===own||e.out)continue;const dx=e.x-x,dy=e.cy-y,dz=e.z-z,d=Math.hypot(dx,dy,dz)||.01;if(d<r+e.rad){const f=clamp(1.15-d/(r+e.rad),0,1);const k=own?.5:1;if(e.limb&&f>.25&&Math.random()<.7)e.zone=pick(['armL','armR','legL','legR']);e.hs&&(e.boss||e.r.k.kind!=='biped')?e.blastHurt(dmg*f*k,x,y,z,dx/d*42*f,9*f,dz/d*42*f):e.hurt(dmg*f*k,dx/d*42*f,9*f,dz/d*42*f);}}
    const dx=pl.x-x,dy=pl.y+1-y,dz=pl.z-z,d=Math.hypot(dx,dy,dz)||.01;if(d<r&&!safe){const f=1-d/r;pl.hurt(Math.min(34,dmg*.34)*f+3,x,z);if(pl.alive){pl.vx+=dx/d*6*f;pl.vz+=dz/d*6*f;}}
    for(const D of W.deb)for(const b of D.a){if(!b.on)continue;const ex=b.x-x,ey=b.y-y,ez=b.z-z,q=Math.hypot(ex,ey,ez)||1;if(q<r*1.3){const f=(1-q/(r*1.3))*11;if(D!==W.deb[2]&&!b.impact&&col[2]<.5&&Math.random()<.6)b.hot=Math.max(b.hot,rnd(.5,1.15)*(1-q/(r*1.6)));b.vx+=ex/q*f;b.vy+=f*.7+1;b.vz+=ez/q*f;b.rest=false;}}}
  kill(e,ix,iy,iz,how){if(!e.alive)return;this.worns.from(e);if(e.craft){this.edge.got(e);return e.down(how);}e.alive=false;this.edge.got(e);this.grudge.kill(e);this.el.kill(e);this.twist?.kill?.(e,this,how);if(e.gq)e.unhand();this.sq.fallen(e);this.sq.release(e);e.panic=0;e.shots=e.wind=0;e.dash=e.rev=0;const s=this.stats,p=this.player;
    s.kills++;this.chaos=Math.min(.6,(this.chaos||0)+.06);this.combo++;this.comboT=3.4;s.bestCombo=Math.max(s.bestCombo,this.combo);this.od.kill(e);if(!p.dive?.jet)p.focus=Math.min(1,p.focus+(how==='head'?.14:.07));/* a rocket slide does not pay for itself */if(p.mod.leech)p.hp=Math.min(p.max,p.hp+p.mod.leech);if(p.mod.print)GUNS.forEach((g,j)=>{if(p.own[j])p.ammo[j].r=Math.min(g.max,p.ammo[j].r+Math.ceil(g.res*p.mod.print));});
    if(how==='head')s.heads++;this.hitMark(true);this.ui.kill(e,how);this.sound('kill');if(e.n==='raptor')this.sound('rapDeath',e);{const n=this.time;this.kT=(this.kT||[]).filter(t=>n-t<.4&&t<=n);this.kT.push(n);if(this.kT.length>=3)this.photos.want(3+this.kT.length,this.kT.length>4?this.kT.length+' at once':['','','','Three at once','Four at once'][this.kT.length],.14);else if(how==='head'&&p.dive)this.photos.want(3,'Head shot, mid-dive',.08);else if(p.dive?.jet)this.photos.want(4,'Coming through',.06);if(this.kT.length===3){this.freeze(.1);this.shake(.3);}else if(e.t.smash&&!e.boss||e.t.fly){this.freeze(.09);this.shake(.22,e);}else if(how==='head'||e.sq&&e.r.root.scale.x>1.1&&e.n!=='reaper')this.freeze(.05);}const cs={5:'Rampage',12:'Scrapyard',25:'Total carnage',40:'Unstoppable'}[this.combo];if(cs&&!e.boss){this.photos.want(this.combo>20?9:4,cs,.1);this.say(cs);this.sound('comboUp',null,1,this.combo<12?1:this.combo<25?2:3);}
    if(how==='space'){s.space++;e.gone=true;return;}if(how==='well'){e.gone=true;if(Math.random()<.5)this.drop(e.x,e.z,'ammo',.5);return;}if(e.void){this.drop(e.x,e.z,p.hp<50&&Math.random()<.7?'hp':'ammo',.5);e.vx=e.vx+ix*.1;e.vz=e.vz+iz*.1;this.shatter(e);return;}
    const low=GUNS.reduce((n,g,j)=>n+(p.own[j]?p.ammo[j].r/g.res:0),0)/p.own.filter(Boolean).length,big=e.t.smash||e.t.fly;
    for(let i=0;i<(big?2:1);i++)if(Math.random()<(big?.9:low<.5?.75:.5))this.drop(e.x+rnd(-.6,.6),e.z+rnd(-.6,.6),Math.random()<(p.hp<45?.5:low<.5?.15:.3)?'hp':'ammo',.5);
    if(e.boss){(s.trophies??=[]).push(e.n);this.snd.aftermath();this.sound(e.n==='tyrant'?'rexDeath':e.n==='ram'?'ramDeath':'bossDie');e.tilt=0;comedy(e,'boss');if(this.state==='play'){this.fin={x:e.x,y:e.y+e.h*.45,z:e.z,r:e.h*1.35+4,a:Math.atan2(p.x-e.x,p.z-e.z)+.4,ts:.42,spin:.9};this.finalT=3.1;this.slowOn=false;this.sound('slowon');this.shake(.8);}this.say(e.t.boss+' destroyed');this.photos.want(20,e.t.boss+', retired',1.1);return;}
    if(how==='ice'){e.vx=ix*.1;e.vz=iz*.1;e.vy=2;this.shatter(e);return;}
    const imp=Math.hypot(ix,iz),gag=e.low?null:gagFor(e,how,imp);if(e.limb&&/arm|leg/.test(e.zone||'')&&how!=='ice')sever(e,e.zone,ix,iy,iz);if(gag){e.vx=ix*.05;e.vz=iz*.05;comedy(e,gag);return;}
    if(how==='boot'||!e.t.fly&&e.n!=='heavy'&&(imp<30||Math.random()<.6)){const l=imp||1,k=clamp(imp*.17,1.5,10);e.ice=e.zap=e.float=0;e.flail=false;e.air=false;e.tx=ix/l;e.tz=iz/l;e.vx=ix/l*k;e.vz=iz/l*k;e.vy=clamp(imp*.11,1.2,7);e.topple=rnd(.55,1.2);if(how==='head'){e.r.hide.head=true;this.fx.sparks(e.x,e.y+1.7,e.z,0,1,0,18,[1,.7,.3],6);}}
    else{e.vx=ix*.12;e.vz=iz*.12;e.vy=iy*.1;this.shatter(e);}
    if(e.n==='heavy'){this.explode(e.x,1.2,e.z,3.6,70);this.hitStop=.1;}}
  shatter(e){if(e.gone)return;e.gone=true;const ice=e.ice>0;this.sound(ice?'glass':'break',e);this.scrap(e,e.vx||0,Math.max(1.5,e.vy||0),e.vz||0);
    if(ice){this.sound('ice',e);for(let i=0;i<30;i++)this.world.chunk(e.x+rnd(-.5,.5),e.y+rnd(.2,e.h),e.z+rnd(-.5,.5),rnd(-5,5),rnd(1,6),rnd(-5,5),rnd(.08,.26),0xbfefff,2);}
    const b=e.boss?3:e.t.smash?1.7:1;this.fx.sparks(e.x,e.y+1,e.z,0,.4,0,24*b,ice?[.5,.9,1]:[1,.65,.25],7);this.fx.add(P.GLOW,e.x,e.y+1,e.z,0,0,0,.16,1.4*b,.3,9,5,2);this.fx.smoke(e.x,e.y+.9,e.z,5*b,1.1,.1);this.fx.light(e.x,e.y+1.2,e.z,0xffa050,35*b,.22,8);this.fx.decal(e.x,e.y+.01,e.z,0,1,0,1.6*b,1);}
  scrap(e,vx,vy,vz){const r=e.r;r.root.updateMatrixWorld(true);for(const q of r.k.names){if(r.hide[q])continue;this.part(e,q,vx*rnd(.5,1.1)+rnd(-2.8,2.8),vy+rnd(.5,4.5),vz*rnd(.5,1.1)+rnd(-2.8,2.8));}
    const cap=this.g.qn==='low'?90:220;if(this.parts.length>cap)this.parts.splice(0,this.parts.length-cap);}
  hurtFx(d,x,z){this.stats.damageTaken=(this.stats.damageTaken||0)+d;const p=this.player;this.hurtA=Math.min(1,this.hurtA+d*.03+.2);this.sound('hurt');this.shake(.12+d*.008);this.ui.hurt(d,x,z);}
  // the hero's armour burns, then comes off plate by plate; repairs put it back
  wear(rdt){const p=this.player,S=SKIN.hero;if(!S)return;const k=p.hp/p.max,u=S.u;u.uDmg.value=damp(u.uDmg.value,this.state==='menu'?0:clamp(1-k,0,1)*.9,4,rdt);const A=u.uPl.value,O=[[1,.78,'uaL'],[4,.64,'thR'],[5,.5,'torso'],[2,.38,'uaR'],[3,.27,'thL'],[6,.17,'torso'],[7,.1,'shL']];
    for(const[i,t,j]of O){if(!A[i]&&k<t&&p.alive){A[i]=1;v.setFromMatrixPosition(p.r.o[j].matrixWorld);const s=Math.sin(p.yaw),c=Math.cos(p.yaw);for(let n=0;n<5;n++){const b=this.world.chunk(v.x,v.y+(j==='torso'?.4:0),v.z,rnd(-3,3)-s*2,rnd(2,5),rnd(-3,3)-c*2,rnd(.12,.24),pick([0x5a5d60,0x4a4d50,0x6e1c16]),n%2);b.l=9;}this.fx.sparks(v.x,v.y+.2,v.z,0,.5,0,22,[1,.7,.3],7);this.sound('clank');this.sound('break',null,.4);}else if(A[i]&&k>t+.12)A[i]=0;}
    if(k<.5&&this.state==='play'&&Math.random()<rdt*(1.1-k)*9){v.setFromMatrixPosition(p.r.o[pick(['torso','uaL','thR','uaR'])].matrixWorld);this.fx.sparks(v.x,v.y+.25,v.z,0,.4,0,4,[.6,.8,1],4);if(k<.35)this.fx.add(P.SMOKE,v.x,v.y+.4,v.z,rnd(-.2,.2),1.1,rnd(-.2,.2),1.3,.14,.6,.05,.05,.055,.45,-.3,1);}}
  hitMark(k,head){this.ui.hit(k,head,this.blocked&&!k);}
  finale(){if(this.lastK&&this.state==='play'){this.finalT=1.5;this.fin={...this.lastK,a:Math.atan2(this.cam.position.x-this.lastK.x,this.cam.position.z-this.lastK.z)};this.sound('slowon');}}
  // ---- pickups ----
  pickGeo(){const f={};this.pk={};import('./geo.js').then(({Geo})=>{const D=[.6,.45,0],G=x=>[0,.5,x];
      f.hp=new Geo().box(0,0,0,.34,.34,.34,0xe8e4da,[.3,.5,0]).box(0,0,0,.1,.24,.36,0x40ff90,G(3)).box(0,0,0,.24,.1,.36,0x40ff90,G(3)).box(0,0,0,.36,.24,.1,0x40ff90,G(3)).box(0,0,0,.36,.1,.24,0x40ff90,G(3));
      f.ammo=new Geo().box(0,0,0,.44,.28,.28,0x3a3f42,D).box(0,.02,0,.46,.07,.3,0xffb020,G(2.5));f.nade=new Geo().ball(0,0,0,.17,0x3a3f42,D).ring(0,0,0,.17,.035,0xff6a20,G(3),{rx:1.57}).cyl(0,.18,0,.05,.05,.1,0xd8d4c8,D);
      f.gun=new Geo().box(0,0,0,.2,.22,1,0x2b2f33,D).box(0,.16,-.1,.1,.1,.5,0xd8401c,[.4,.5,0]).cyl(0,0,.62,.07,.07,.4,0x9aa0a4,D,{rx:1.57}).box(0,-.2,-.25,.1,.3,.14,0x1b1e21,D).box(.11,0,0,.02,.06,.8,0x50e0ff,G(4)).box(-.11,0,0,.02,.06,.8,0x50e0ff,G(4));
      for(const k in f){const m=new THREE.InstancedMesh(f[k].build(),this.bots.mat,24);m.count=0;m.frustumCulled=false;m.castShadow=true;m.setColorAt(0,new THREE.Color(1,1,1));for(let i=0;i<24;i++)m.setColorAt(i,new THREE.Color(1,1,1));this.scene.add(m);this.pk[k]=m;}});}
  pickup(t,x,z,g){this.pick.push({t,x,z,y:.55,g,k:rnd(6)});}
  ammo(k){const p=this.player;GUNS.forEach((g,j)=>{if(p.own[j])p.ammo[j].r=Math.min(g.max,p.ammo[j].r+Math.ceil(g.res*k));});}
  drop(x,z,t,y){if(this.space.on)return this.space.loot(t);if(this.pick.length<30)this.pick.push({t,x,z,y:y+.3,k:rnd(6),small:true,l:28});}
  pickups(dt){const p=this.player,n={hp:0,ammo:0,nade:0,gun:0},o=World.O;
    for(let i=this.pick.length-1;i>=0;i--){const q=this.pick[i];q.k+=dt;if(q.l!==undefined&&(q.l-=dt)<0){this.pick.splice(i,1);continue;}const dx=p.x-q.x,dz=p.z-q.z,d=Math.hypot(dx,dz);
      const want=p.alive&&(q.t==='hp'?p.hp<p.max:q.t==='nade'?p.nades<6:true);if(want&&d<(q.small?2.6:1.7)){q.x+=dx*dt*9;q.z+=dz*dt*9;if(d<.9){this.pick.splice(i,1);this.sound(q.t==='gun'?'gunGet':q.t==='hp'?'repair':'pick');
          if(q.t==='hp')p.hp=Math.min(p.max,p.hp+(q.small?14:60));if(q.t==='nade')p.nades=Math.min(6,p.nades+3);if(q.t==='ammo')GUNS.forEach((g,j)=>{if(p.own[j])p.ammo[j].r=Math.min(g.max,p.ammo[j].r+Math.ceil(g.res*(q.small?.1:.45)));});
          if(q.t==='gun'){p.give(q.g);p.swap(q.g);this.say(GUNS[q.g].hint||GUNS[q.g].n+': '+GUNS[q.g].d.toLowerCase());}continue;}}
      if(q.t==='gun'){const gy=this.world.ground(q.x,q.z,.1,1.3+(this.world.lvl?.(q.x,q.z)||0)),B=this.bots;o.position.set(q.x+Math.sin(q.k*1.5)*-.75,gy+1+Math.sin(q.k*2.4)*.08,q.z+Math.cos(q.k*1.5)*-.75);o.rotation.set(-Math.PI/2,0,0);o.rotation.order='YXZ';o.rotation.y=q.k*1.5;o.scale.setScalar(1.6);o.updateMatrix();B.put('hero','g'+q.g+'R',o.matrix,1.5);B.put('hero','x'+q.g+'R',o.matrix,1.5);const J=B.k.hero.J['b'+q.g+'R'];if(J){m4.makeTranslation(J[1],J[2],J[3]).premultiply(o.matrix);B.put('hero','b'+q.g+'R',m4,1.5);}o.rotation.order='XYZ';if(Math.random()<dt*14)this.fx.add(P.GLOW,q.x+rnd(-.5,.5),gy+.1,q.z+rnd(-.5,.5),0,1.6,0,.9,.07,.02,...GUNS[q.g].col.map(c=>c*6));continue;}
      const m=this.pk[q.t];if(!m||n[q.t]>=24)continue;const gy=this.world.ground(q.x,q.z,.1,1.3+(this.world.lvl?.(q.x,q.z)||0));o.position.set(q.x,gy+q.y+Math.sin(q.k*2.4)*.08,q.z);o.rotation.set(0,q.k*1.5,q.t==='gun'?.15:0);o.scale.setScalar(q.small?.72:1);o.updateMatrix();m.setMatrixAt(n[q.t]++,o.matrix);}
    for(const k in this.pk){this.pk[k].count=n[k];this.pk[k].instanceMatrix.needsUpdate=true;}}
  // ---- bullets ----
  segHit(e,s,L){if(e.hs){if(!e.hsOk)return null;const X=e.x-s.x,Y=e.cy-s.y,Z=e.z-s.z,m=X*s.dx+Y*s.dy+Z*s.dz,R=e.h+2;if(X*X+Y*Y+Z*Z-m*m>R*R||m<-R||m>L+R)return null; // large robots: nearest sphere along the bullet's path
      let b=null,bk=L;for(const h of e.hs){if(!h.r)continue;const x=h.p.x-s.x,y=h.p.y-s.y,z=h.p.z-s.z,d=x*s.dx+y*s.dy+z*s.dz,c=x*x+y*y+z*z-d*d,r=h.r+.05;if(c>r*r)continue;const k=Math.max(0,d-Math.sqrt(r*r-c));if(d+r<0||k>bk)continue;bk=k;b=h;}return b?{k:bk,head:!!b.head,part:b.part,m:b.m,j:b.j}:null;}
    const lo=e.low,top=e.y+(lo?.75:e.h)-.15,bot=e.y+(lo?.2:.3),ex=e.x-s.x,ez=e.z-s.z,a=s.dx*s.dx+s.dz*s.dz;let k=a>1e-5?(ex*s.dx+ez*s.dz)/a:0;k=clamp(k,0,L);const y=s.y+s.dy*k,cy=clamp(y,bot,top),dx=s.x+s.dx*k-e.x,dz=s.z+s.dz*k-e.z,dy=y-cy,R=(lo?e.rad+.25:e.rad)*.95+.06;return dx*dx+dy*dy+dz*dz<R*R?{k,head:!lo&&y>e.y+e.h*.83}:null;}
  bullets(dt){const W=this.world,p=this.player,S=this.shots;
    for(let i=S.length-1;i>=0;i--){const s=S[i];s.t+=dt;if(s.gy){s.dy-=s.gy*dt/s.v;const l=Math.hypot(s.dx,s.dy,s.dz);s.dx/=l;s.dy/=l;s.dz/=l;}let L=s.v*dt,dead=s.t>3.5;if(s.fuse&&s.t>s.fuse){this.ars.land(s);S.splice(i,1);continue;}
      if(s.home&&s.home.alive&&s.t>.25){const H=s.home;v.set(H.x-s.x,(H.cy??H.y+1)-s.y,H.z-s.z).normalize();if(s.wob){const w=s.t*9+s.wob*7;v.x+=Math.sin(w)*.9;v.y+=Math.cos(w*1.3)*.5;v.z+=Math.cos(w)*.9;}u.set(s.dx,s.dy,s.dz).lerp(v,1-Math.exp(-dt*(s.turn||1.5))).normalize();s.dx=u.x;s.dy=u.y;s.dz=u.z;}
      for(let g=0;g<5&&!dead&&L>1e-4;g++){const h=W.ray(s.x,s.y,s.z,s.dx,s.dy,s.dz,L);let t=h.t,c=h.c,nx=h.nx,ny=h.ny,nz=h.nz,tgt=null,hd=false,pt=null,pm=1,pj=null;
        if(s.mine&&!s.free&&!s.rocket&&!s.sp&&this.nades.length){let b=null,bt=t;for(const n of this.nades){if(n.age<.2)continue;const a=(n.x-s.x)*s.dx+(n.y-s.y)*s.dy+(n.z-s.z)*s.dz;if(a<0||a>bt)continue;if(Math.hypot(n.x-s.x-s.dx*a,n.y-s.y-s.dy*a,n.z-s.z-s.dz*a)<.62){b=n;bt=a;}}if(b){this.stats.hits++;this.hitMark(true);this.skeet(b);dead=true;break;}}
        if(s.mine){for(const e of this.enemies){if(!e.alive||e.out||e===s.own||e.held||s.saw&&s.saw.has(e))continue;const q=this.segHit(e,s,t);if(q){t=q.k;tgt=e;hd=q.head;pt=q.part;pm=q.m??1;pj=q.j;}}}
        else if(p.alive){const low=p.tilt>.5,px=p.x-(low?p.tx*.3:0),pz=p.z-(low?p.tz*.3:0),q=this.segHit({t:{},x:px,z:pz,y:p.y,h:low?.8:1.95,rad:low?.5:.4},s,t);if(q){t=q.k;tgt=p;}
          if(!s.near&&!tgt){const ex=p.x-s.x,ez=p.z-s.z;if(ex*ex+ez*ez<2.2){s.near=true;this.sound('bulletBy',s);if(p.alive&&!this.edge.on){const k=p.dive||this.slowOn?.07:.03;p.focus=Math.min(1,p.focus+k);this.stats.near=(this.stats.near||0)+1;this.fx.streak(s.x,s.y,s.z,s.dx*1.6,s.dy*1.6,s.dz*1.6,.05,1.5,7,10);this.fx.add(P.RING,s.x,s.y,s.z,0,0,0,.25,.08,.5,.6,2.6,3.6,.9);this.ui.near=.3;}}}}
        if(!s.mine&&!tgt&&this.mates.list.length&&this.mates.hit(s,t)){dead=true;break;}
        s.x+=s.dx*t;s.y+=s.dy*t;s.z+=s.dz*t;L-=t;
        if(!tgt&&!c)break;
        if(s.sp){dead=true;this.ars.land(s,tgt);break;}
        if(s.rocket){dead=true;this.explode(s.x-s.dx*.2,s.y-s.dy*.2,s.z-s.dz*.2,s.rocket,s.dmg,undefined,s.mine?null:s.own);break;}
        if(tgt===p){p.hurt(s.dmg,s.x-s.dx*5,s.z-s.dz*5);this.fx.sparks(s.x,s.y,s.z,-s.dx,0,-s.dz,6);dead=true;break;}
        if(tgt){const fall=s.push>5?clamp(1.35-s.t*s.v/26,.35,1):1,d=s.dmg*(hd?2.1:1)*fall;this.blocked=0;tgt.zone=hd?'head':zoneOf(tgt,s,pj);if(!hd&&tgt.zone==='head'&&tgt.low)hd=true;const resisted=tgt.guardGun!==undefined&&s.gun===tgt.guardGun&&!hd&&!(tgt.ice>0);
          tgt.hurt(resisted?d*.48:d,s.dx*s.push*5,s.dy*s.push*3+2,s.dz*s.push*5,hd,pt,pm);if(s.salvo&&!resisted)buck(tgt,s,knock);if(!s.free){this.stats.hits++;if(tgt.alive){this.hitMark(false,hd);this.sound(this.blocked||pm<.3&&!(pt?.hp>0)?'clank':hd?'head':'hit');}}this.fx.sparks(s.x,s.y,s.z,-s.dx,.2,-s.dz,hd?10:5);if(s.saw){s.saw.add(tgt);this.sound('saw',s,.6);this.fx.sparks(s.x,s.y,s.z,-s.dx,.5,-s.dz,14,undefined,9);if(tgt.boss)s.bounce-=2;if(s.bounce>0)continue;}dead=true;break;}
        const pr=c.prop;if(pr){const gl=pr.def.glass;if(s.mine||gl||Math.random()<.6)W.hurt(pr,s.mine?s.dmg:s.dmg*1.4,s.dx*6,1,s.dz*6);if(s.mine&&!s.free&&pr.t!=='block'&&!pr.armor)this.stats.hits+=.5;if(gl&&pr.t==='glass'){L-=.01;s.x+=s.dx*.02;s.z+=s.dz*.02;continue;}}
        this.fx.sparks(s.x,s.y,s.z,nx,ny,nz,s.push>5?2:4,undefined,5);if(Math.random()<.4)this.fx.smoke(s.x+nx*.08,s.y+ny*.08,s.z+nz*.08,1,.25,.35);
        if(!pr||pr.alive&&pr.t==='container')if(c!=='ceil'&&!c.door)this.fx.decal(s.x,s.y,s.z,nx,ny,nz,s.mine?.16:.13);if(Math.random()<.3)this.sound('clank',s,.5);
        if(s.bounce>0){s.bounce--;if(!s.saw)this.sound('ricochet',s);if(s.saw){s.saw.clear();this.sound('saw',s,.4);this.fx.sparks(s.x,s.y,s.z,nx,ny,nz,12,undefined,8);}const d=2*(s.dx*nx+s.dy*ny+s.dz*nz);s.dx-=d*nx;s.dy-=d*ny;s.dz-=d*nz;s.x+=nx*.02;s.y+=ny*.02;s.z+=nz*.02;let b=null,bd=12;for(const e of this.enemies)if(e.alive){const q=Math.hypot(e.x-s.x,e.z-s.z);if(q<bd){bd=q;b=e;}}if(b){v.set(b.x-s.x,b.cy-s.y,b.z-s.z).normalize();if(v.x*nx+v.y*ny+v.z*nz>0){s.dx=v.x;s.dy=v.y;s.dz=v.z;}}continue;}
        dead=true;}
      const W2=this.slowA,k=s.len*(1+W2*.7),c=s.col,b=s.mine?6:8;
      if(s.sp==='well'){this.fx.add(P.RING,s.x,s.y,s.z,0,0,0,.1,.34,.3,7,3,1);this.fx.add(P.GLOW,s.x,s.y,s.z,0,0,0,.3,.3,.05,2.4,1,4);}
      else if(s.sp==='disco')this.fx.sparks(s.x,s.y,s.z,0,0,0,2,pick([[1,.3,.8],[.3,.9,1],[1,.8,.2]]),3);
      else if(s.rocket){this.fx.streak(s.x,s.y,s.z,s.dx*.5,s.dy*.5,s.dz*.5,.05,c[0]*9,c[1]*9,c[2]*9);for(let j=0;j<2;j++){const o=.3+j*s.v*dt*.5;this.fx.add(P.FIRE,s.x-s.dx*o,s.y-s.dy*o,s.z-s.dz*o,s.dx*2,s.dy*2,s.dz*2,.13,.13,.2,3.4,3.4,3.4,.9,0,2);}if(Math.random()<dt*90)this.fx.add(P.SMOKE,s.x-s.dx*.4,s.y-s.dy*.4,s.z-s.dz*.4,rnd(-.3,.3),rnd(.1,.5),rnd(-.3,.3),rnd(.8,1.6),.12,.6,.42,.41,.4,.42);this.fx.add(P.GLOW,s.x-s.dx*.3,s.y-s.dy*.3,s.z-s.dz*.3,0,0,0,.08,.26,.1,c[0]*5,c[1]*5,c[2]*5);}
      else if(s.t>.012){this.fx.streak(s.x-s.dx*k*.5,s.y-s.dy*k*.5,s.z-s.dz*k*.5,s.dx*k,s.dy*k,s.dz*k,s.mine?.016:.032,c[0]*b*1.5,c[1]*b*1.3,c[2]*b*1.3);if(!s.mine)this.fx.streak(s.x,s.y,s.z,s.dx*.34,s.dy*.34,s.dz*.34,.07,c[0]*7,c[1]*6,c[2]*5);}
      if(dead)S.splice(i,1);}
    for(let i=this.nades.length-1;i>=0;i--){const n=this.nades[i];n.t-=dt;n.age+=dt;W.body(n,dt,.14);n.rest=false;let near=false;if(!n.foe)for(const e of this.enemies)if(e.alive&&Math.hypot(e.x-n.x,e.cy-n.y,e.z-n.z)<e.rad+.45)near=true;
      this.fx.add(P.GLOW,n.x,n.y,n.z,0,0,0,.06,.16+.1*(Math.sin(n.t*40)>0),.1,8,2,.5);if(!n.foe)this.fx.add(P.RING,n.x,n.y,n.z,0,0,0,.05,.34,.36,.9,2.6,3.6,.8);if(Math.random()<dt*60)this.fx.add(P.GLOW,n.x,n.y,n.z,0,0,0,.3,.07,.02,4,1.2,.3);if(n.t<=0||near){this.nades.splice(i,1);n.foe?this.explode(n.x,n.y+.1,n.z,3.8,58):this.explode(n.x,n.y+.1,n.z,4.8*Math.sqrt(p.mod.boom),165);}}}
  // ---- camera ----
  camera(dt,rdt){const p=this.player,c=this.cam,W=this.world,out=this.space.on;this.shakeV=Math.max(0,this.shakeV-rdt*1.9);this.kick=damp(this.kick,0,12,rdt);this.rv+=(-210*this.rp-20*this.rv)*rdt;this.rp=clamp(this.rp+this.rv*rdt,-.03,.06);this.rr=damp(this.rr,0,13,rdt);this.rz=damp(this.rz,0,9,rdt);
    if(this.state==='menu'){const t=this.time*.12,asp=innerWidth/innerHeight;const a=p.yaw+.45+Math.sin(t)*.22,r=asp<1?3.1:3.5;c.position.set(p.x+Math.sin(a)*r,1.35+Math.sin(t*.7)*.12,p.z+Math.cos(a)*r);const side=asp<1?0:1.05;c.fov=asp<1?70:44;c.lookAt(p.x-Math.cos(a)*side,asp<1?1.25:1.2,p.z+Math.sin(a)*side);c.updateProjectionMatrix();return;}
    if(this.cin){c.up.set(0,1,0);this.cin(c,rdt,this);const a=this.opt.shake*this.shakeV*this.shakeV*.5;c.rotateX(Math.sin(performance.now()*.05)*a*.02);c.rotateZ(Math.sin(performance.now()*.043)*a*.02);c.updateProjectionMatrix();this.seen=this.state==='play';return;}
    /* a cut scene just ended: glide from its last view to behind you, unless you are somewhere else or a wall is in the way */if(this.seen){this.seen=false;const a=c.position,X=p.x-a.x,Y=p.y+1.6-a.y,Z=p.z-a.z,d=Math.hypot(X,Y,Z);this.glide=d>.5&&d<16&&!W.ray(a.x,a.y,a.z,X/d,Y/d,Z/d,d-.5,k=>k.prop).c?{t:0,p:a.clone(),q:c.quaternion.clone(),f:c.fov}:null;}
    const s=Math.sin(p.yaw),q=Math.cos(p.yaw),cp=Math.cos(p.pitch),sp=Math.sin(p.pitch);const fx=s*cp,fy=sp,fz=q*cp;
    if(this.fin&&this.finalT>0){const f=this.fin;f.a+=rdt*(f.spin||.5);const r=f.r||3.3,X=Math.sin(f.a),Z=Math.cos(f.a),h=W.ray(f.x,f.r?f.y:1.5,f.z,X,.12,Z,r,k=>k.prop&&(f.r||k.prop.t!=='container'));const d=Math.max(.9,Math.min(r,h.t-.25));v.set(f.x+X*d,f.r?f.y+.6:1.45,f.z+Z*d);c.position.lerp(v,1-Math.exp(-9*rdt));c.lookAt(f.x,f.r?f.y:.9,f.z);c.fov=damp(c.fov,50,6,rdt);c.updateProjectionMatrix();return;}
    const B=this.boss,big=this.big=damp(this.big||0,B?.alive?B.t.h>6&&Math.hypot(B.x-p.x,B.z-p.z)<24?1:B.rad>=1.2&&Math.hypot(B.x-p.x,B.z-p.z)<B.rad+5?.8:0:this.enemies.some(e=>e.alive&&e.rad>=1.9&&Math.hypot(e.x-p.x,e.z-p.z)<e.rad+4)?.8:0,2,rdt);/* step back from giants */const low=p.tilt,up=this.air.used&&!out?smooth(.12,.95,p.pitch):0,py=p.y+lerp(1.62,.95,low)+up*1.05;const sx=.98+up*.55,dist=(out?(this.I.aim?3.2:5.6):this.I.aim?2.1:lerp(3.7,4.2,low))+big*(p.held?3:this.I.aim?.4:1.5);
    let h=W.ray(p.x,py,p.z,-q,0,s,sx+.25,k=>k.prop?.t==='lamp');const side=Math.min(sx,Math.max(0,h.t-(h.c&&!h.c.prop?.7:.25))),ox=p.x-q*side,oz=p.z+s*side;
    h=W.ray(ox,py,oz,-fx,-fy,-fz,dist+.9,k=>k.prop&&(k.prop.t==='lamp'||k.prop.def.glass));// walls carry pipes and ribs in front of the flat surface, so stay further off them
    /* with your back to a wall the camera comes level with the shoulder rather than into the wall */const want=Math.max(-.3,h.t-(h.c&&!h.c.prop?Math.min(1.6,.28+.5/Math.max(.3,Math.abs(h.nx*fx+h.ny*fy+h.nz*fz))):.28));this.camD=want<this.camD?damp(this.camD,want,30,rdt):damp(this.camD,Math.min(want,dist),7,rdt);
    v.set(ox-fx*this.camD,Math.max(out?-1e9:.18,py-fy*this.camD+.12),oz-fz*this.camD);if(this.camP.lengthSq()===0)this.camP.copy(v);this.camP.lerp(v,1-Math.exp(-28*rdt));if(this.camP.distanceTo(v)>3)this.camP.copy(v);
    const a=this.opt.shake*this.shakeV*this.shakeV,t=performance.now()*.001;c.position.copy(this.camP);c.position.x+=Math.sin(t*61)*a*.12;c.position.y+=Math.sin(t*73)*a*.12;const bk=Math.min(this.rz,Math.max(0,h.t-this.camD-.3));c.position.x-=fx*bk;c.position.y-=fy*bk;c.position.z-=fz*bk;
    u.set(c.position.x+fx,c.position.y+fy,c.position.z+fz);c.up.set(0,1,0);c.lookAt(u);c.rotateX(this.rp);c.rotateZ((out?this.space.roll:0)+this.rr+Math.sin(t*47)*a*.05+(p.dive?clamp(-(p.tx*-q+p.tz*s),-1,1)*.06*p.tilt:0));
    const fv=(this.I.aim?this.opt.fov*5/7:this.opt.fov+big*9)+this.slowA*-5+(p.dive?4:0)+(out?6+(this.space.bt>0?16:0):0)+(p.dive?.jet?12:0)-this.kick*2+(innerWidth<innerHeight?14:0);c.fov=damp(c.fov,fv,10,rdt);c.updateProjectionMatrix();
    // where the crosshair points in the world
    const o={x:c.position.x,y:c.position.y,z:c.position.z,dx:fx,dy:fy,dz:fz};const skip=this.camD+.2;o.x+=fx*skip;o.y+=fy*skip;o.z+=fz*skip;const w=W.ray(o.x,o.y,o.z,fx,fy,fz,out?400:70);this.weak='';let T=w.t,on=null;for(const e of this.enemies)if(e.alive&&!e.out){const g=this.segHit(e,o,T);if(g){T=g.k;on=e;this.weak=g.part?.nm||(g.part==='core'?(e.open?'Core':'Armoured core'):g.head?'Head':'');}}
    p.aimPt.set(o.x+fx*T,o.y+fy*T,o.z+fz*T);if(T<1.2&&!on)p.aimPt.set(c.position.x+fx*12,c.position.y+fy*12,c.position.z+fz*12);p.aim.set(p.aimPt.x-p.x,p.aimPt.y-(p.y+lerp(1.45,.5,p.tilt)),p.aimPt.z-p.z).normalize();if(p.aim.x*fx+p.aim.z*fz<.2)p.aim.set(fx,fy,fz);this.aimOn=on;
    const g=this.glide;if(g&&!g.t&&g.q.angleTo(c.quaternion)>1.9)this.glide=null;/* looking back at you: a cut reads better than a whip round */else if(g){g.t+=rdt/(this.I.fire||this.I.aim?.25:.6);if(g.t>=1)this.glide=null;else{const k=smooth(0,1,g.t);c.position.lerpVectors(g.p,c.position,k);c.quaternion.slerpQuaternions(g.q,c.quaternion,k);const f=c.fov;c.fov=lerp(g.f,f,k);c.updateProjectionMatrix();c.fov=f;}}}
  // from one place to another: the picture goes dark, f() runs while nobody can see, and it comes back
  cut(f,o={}){if(this.dark)return false;this.dark={t:0,f,out:o.out||.28,in:o.in||.5};return true;}
  darkness(rdt){const d=this.dark;if(!d)return 0;if(this.state==='pause'||this.state==='perk')rdt=0;else if(this.state!=='play'){this.dark=null;return 0;}this.player.inv=Math.max(this.player.inv||0,.3);d.t+=rdt;if(d.f){if(d.t>=d.out){const f=d.f;d.f=null;d.t=0;f();this.seen=false;this.glide=null;}return Math.min(1,d.f?d.t/d.out:1);}if(d.t>=d.in)this.dark=null;return 1-smooth(.1,1,d.t/d.in);}
  // Burning eyes, drawn over smoke and fire so you always know where they are and which way they look. They flare white just before a shot.
  eyes(){const c=this.cam.position;for(const e of this.enemies){if(!e.alive||e.out||e.ghost||!e.r.o||e.r.hide.head)continue;const o=e.r.o.head||e.r.o.body;if(!o)continue;const m=o.matrixWorld.elements,a=e.aim,l=Math.hypot(a.x,a.z)||1,fx=a.x/l,fz=a.z/l,cx=c.x-m[12],cz=c.z-m[14],d=Math.hypot(cx,cz)||1,f=(cx*fx+cz*fz)/d;if(f<-.1)continue;
      const k=(e.r.root.scale.x||1)*(e.boss?1.5:1),far=clamp(d/12,1,3.2),hot=e.wind>0,i=(e.state==='idle'?.35:hot?1.7:1)*clamp(f*2+.4,0,1),w=.085*k*far**.5,h=e.r.o.head?.05:.0,g=e.hack>0?[.5,7,1.6]:hot?[9,6,3.4]:e.eye||[9,1.1,.2],x=m[12]+fx*.17*k,y=m[13]+h*k,z=m[14]+fz*.17*k;
      for(const s of[-1,1])this.fx.streak(x+fz*.055*k*s,y,z-fx*.055*k*s,fz*w*s,.012*s*0,-fx*w*s,.016*k*far,g[0]*i,g[1]*i,g[2]*i);}}
  // ---- HUD ----
  hud(rdt){this.orders.draw(rdt);this.ui.draw(rdt);const set=(i,t)=>{const e=$(i);if(e.textContent!==t)e.textContent=t;};
    if(this.opt.fps){$('fps').hidden=false;set('fps',`${Math.round(1000/this.ft)} fps, ${this.g.W}×${this.g.H}, ${this.g.qn}`);}else $('fps').hidden=true;}
  // ---- frame ----
  loop(t){requestAnimationFrame(x=>this.loop(x));const raw=t-this.last;this.last=t;if(raw<=0)return;this.ft=lerp(this.ft,Math.min(raw,100),.06);this.tune(raw);this.tick(Math.min(raw/1000,.05));this.draw();}
  draw(){if(this.garage.on)return this.garage.draw();if(this.war.on)return this.war.draw();if(this.movie.on)return this.movie.render();if(this.start.on)return this.start.draw();this.grudge.draw();this.el.draw();U.uAim.value=this.aimA=damp(this.aimA||0,this.state==='play'&&!this.cin&&this.I.aim&&this.player.alive&&!this.noAimQuiet?1:0,11,1/60);if(U.uAim.value<.01)U.uAim.value=0;U.uNr.value=this.state==='menu'||this.cin||this.fin&&this.finalT>0?0:clamp(this.camD*.85+(this.big||0)*.8,1.4,3.4+(this.big||0)*1.6);/* whatever stands between the camera and you */this.g.render(this.scene,this.space.on||this.cin?[]:this.world.floors?.filter(f=>f.visible));if(this.photos.w||this.state==='play'&&this.opt.replay)this.photos.frame();}
  // drop resolution, then quality, until the frame rate holds
  tune(raw){if(this.state!=='play'&&this.state!=='garage'&&!this.start.on&&!this.movie.run||document.hidden||raw>250)return;this.ftN+=raw;if(this.ftN<1600)return;this.ftN=0;const g=this.g;
    if(this.ft>20.5){if(g.dyn>.62){g.dyn=Math.max(.6,g.dyn-.12);this.capD=g.dyn;g.resize();}else if(this.auto&&g.qn!=='low'){this.setQ(g.qn==='high'?'medium':'low');this.capD=1;}}
    else if(this.ft<12&&g.dyn<1&&g.dyn<(this.capD||1)+.12){g.dyn=Math.min(1,g.dyn+.06);g.resize();}}
  tick(rdt){if(this.garage.on)return this.garage.tick(rdt);if(this.war.on)return this.war.tick(rdt);if(this.movie.on)return this.movie.tick(rdt);if(this.start.on)return this.start.tick(rdt);
    const p=this.player,W=this.world,I=this.I,act=this.state==='play'||this.state==='dead'||this.state==='won';
    if(this.state==='pause'||this.state==='perk'||this.state==='over'){this.present(0,rdt);return;}
    // time control
    let ts=1;if(this.state==='play'){const dv=p.dive?.paid&&!(p.dive.land&&p.dive.t>.35);if(this.slowOn){p.focus-=rdt/(6.5*p.mod.focus);if(p.focus<=0){p.focus=0;this.slowOn=false;this.sound('slowoff');}}else p.focus=Math.min(1,p.focus+rdt*.012);if(this.slowOn||dv)ts=.3;if(this.edge.on)ts=.22;this.edge.update(rdt);if(!this.story.foe)this.grudge.update(rdt);
      if(this.hitStop>0){this.hitStop-=rdt;ts=.06;}if(this.finalT>0){this.finalT-=rdt;ts=this.fin?.ts||.14;if(this.finalT<=0)this.camP.set(0,0,0);}}
    if(this.slowT>0&&this.state==='play'){this.slowT-=rdt;ts=Math.min(ts,.32);}
    if(this.state==='dead')ts=.25;else if(this.state==='won')ts=.4;
    this.ts=damp(this.ts,ts,ts<this.ts?16:7,rdt);const slow=clamp((1-this.ts)/.7,0,1);this.slowA=damp(this.slowA,slow,12,rdt);this.snd.slow(this.ts,this.space.on?Math.max(slow,.31):slow);if(this.slowA>.5){this.beat=(this.beat||0)-rdt;if(this.beat<0){this.beat=.85;this.sound('beat');}}
    if(act)this.story.teller.tick(rdt);if(this.state==='play')this.story.update(rdt);
    const dt=this.dt=rdt*this.ts*(this.twist?.ts||1),pdt=this.state==='menu'?rdt:rdt*Math.min(1,this.ts*(this.ts<.9?1.35:1));this.time+=dt;
    if(act){if(this.state==='play'){this.stats.t+=rdt;
        if(p.dive&&!p.dive.land&&!this.cin){
          p.dive.airtime=(p.dive.airtime||0)+rdt;
          this.stats.flight=Math.max(this.stats.flight||0,p.dive.airtime);
        }
        if(!this.cin)this.player.calm-=this.stats.shots?rdt*2.5:rdt;}Object.assign(I,this.axes());
      for(let i=this.dly.length-1;i>=0;i--)if((this.dly[i].t-=rdt)<=0)this.dly.splice(i,1)[0].f();
      p.update(pdt,rdt,this.finalT>.2||this.cin?{...I,fire:false,aim:false,nade:false,shock:false,mx:0,mz:0}:I);if(this.cin)p.inv=.5;if(this.finalT>0)p.inv=.5;
      this.boot.update(dt);this.od.update(dt);if(this.twist)this.daily.update(dt);      this.navT-=dt;if(this.navT<=0){this.navT=.28;W.flood(p.x,p.z);this.orders.route();}
      this.shooters=this.enemies.reduce((n,e)=>n+(e.alive&&(e.shots>0||e.wind>0)?1:0),0);
      this.space.update(dt,rdt);this.arr?.update(dt,rdt);this.hz.update(dt);this.ars.update(dt);this.air.update(dt);this.sq.update(dt);
      for(let i=0;i<this.enemies.length;i++){const e=this.enemies[i];if(!e.gone)e.update(dt);if(e.alive&&e.t.smash&&!e.out){const dx=p.x-e.x,dz=p.z-e.z,d=Math.hypot(dx,dz)||1,R=e.rad*.8+.4;if(d<R&&p.y<e.y+e.h*.7){p.x+=dx/d*(R-d);p.z+=dz/d*(R-d);W.push(p,p.rad,1.8);}}}this.enemies=this.enemies.filter(e=>!e.gone);this.mates.update(dt);this.worns.update(dt);this.el.update(dt);this.bullets(dt);power(this,dt,rdt);
      if(this.state==='play'&&(!this.arr||this.arr.ctl)){this.mission.update(dt);secondWind(this,dt);this.orders.update(dt);}if(this.comboT>0&&(this.comboT-=dt)<=0)this.combo=0;
      if((this.state==='dead'||this.state==='won')&&(this.overT-=rdt)<=0)this.over();/* not while an upgrade is being picked */}
    W.update(dt,this.time);
    // idle sparks from wrecked ceilings, alarm pulse
    this.present(dt,rdt);}
  present(dt,rdt){const p=this.player,W=this.world,menu=this.state==='menu';
    if(menu){p.aim.set(Math.sin(p.yaw+.5),-.02,Math.cos(p.yaw+.5));p.update(rdt,rdt,{mx:0,mz:0});}
    this.camera(dt,rdt);{const r=W.roomAt(p.x,p.z);if(r)this.g.useProbe(this.scene,r.id);}if(!menu)this.air.aim(p);p.pose(dt||0);this.wear(rdt);W.cull(this.cam.position.x,this.cam.position.z);
    const al=this.alarm?.5+.5*Math.sin(performance.now()*.005):0;U.uTint.value.set(lerp(U.uTint.value.x,this.alarm?1+al*.5:1,.1),lerp(U.uTint.value.y,this.alarm?.75-al*.45:1,.1),lerp(U.uTint.value.z,this.alarm?.75-al*.5:1,.1));
    const B=this.bots;B.begin();const near=this.camP.distanceTo(v.set(p.x,p.y+1.2,p.z));const see=!p.hidden&&(near>.95||menu||this.finalT>0);if(see)B.draw(p.r);this.garage.gear.draw(p.r,see);
    let n=0;const o=World.O,bl=(x,y,z,r)=>{if(n<40){o.position.set(x,y+.02,z);o.rotation.set(0,0,0);o.scale.set(r,1,r);o.updateMatrix();this.blob.setMatrixAt(n++,o.matrix);}};
    const low=!this.g.q.shadow&&!this.space.on;if(low)bl(p.x,W.ground(p.x,p.z,.1,p.y+.3),p.z,1.7);
    for(const e of this.enemies){e.draw(dt);if(low)bl(e.x,W.ground(e.x,e.z,.1,e.y+.3),e.z,e.rad*3.6);}this.blob.count=n;this.blob.visible=low;this.blob.instanceMatrix.needsUpdate=true;
    for(let i=this.parts.length-1;i>=0;i--){const b=this.parts[i];b.l-=dt;if(b.l<=0){this.parts.splice(i,1);continue;}if(dt)W.body(b,dt,(b.r||.16)*b.s);const k=b.s*Math.min(1,b.l);m4.compose(v.set(b.x,b.y,b.z),b.q,u.set(k,k,k));const c=.55;if(b.jet>0&&dt){b.jet-=dt;b.rest=false;b.vy=damp(b.vy,b.y>5?0:6,5,dt);b.vx+=Math.sin(b.jet*11)*30*dt;b.vz+=Math.cos(b.jet*9)*30*dt;for(let j=0;j<2;j++)this.fx.add(P.GLOW,b.x,b.y-.1,b.z,rnd(-.5,.5),-4,rnd(-.5,.5),.3,.2,.04,8,4,1);}b.c?B.put(b.n,b.p,m4,...b.c):B.put(b.n,b.p,m4,c,c,c);if(!b.rest&&dt&&Math.random()<dt*2.5)this.fx.sparks(b.x,b.y,b.z,0,.3,0,1);}
    this.el.present(dt);if(U.uClr.value)this.eyes();
    this.mates.draw(dt);this.worns.draw(B,see);this.ars.draw(B);W.dolls?.(B);this.air.draw(B);this.mission.draw?.(B,dt);this.pickups(dt);B.end();this.mission.present?.(dt,rdt);
    this.fx.update(dt,rdt,W.vents);
    const s=this.sun;const cx=Math.round((p.x+Math.sin(p.yaw)*6)*4)/4,cz=Math.round((p.z+Math.cos(p.yaw)*6)*4)/4;const sd=W.look?.sun||[3.5,20,2.5];s.position.set(cx+sd[0],sd[1],cz+sd[2]);s.target.position.set(cx,0,cz);s.target.updateMatrixWorld();W.present?.(this);
    this.skyG.position.copy(this.cam.position);this.skyG.rotation.y=Math.sin(performance.now()*.00001)*.1+(this.skyY||0);
    const m=this.g.mOut.uniforms;this.hurtA=damp(this.hurtA,p.alive?(p.hp<30&&!menu?.25:0):.8,3,rdt);m.fade.value=(1+this.space.flash*(this.opt.flashes?9:.1))*(1-this.darkness(rdt));m.slow.value=this.opt.blur?this.slowA:0;m.hurt.value=this.hurtA;m.kick.value=this.opt.blur?this.kick:0;this.g.shock(this.opt.blur?this.fx.shocks:[]);m.time.value=performance.now()*.001;
    const hot=this.enemies.some(e=>e.alive&&e.state!=='idle');this.chaos=Math.max(0,(this.chaos||0)-rdt*.16);this.snd.calm=this.slowA>.5;this.snd.heat=damp(this.snd.heat,menu||this.state==='over'||this.state==='pause'?0:hot?(this.boss?.alive?1:clamp(.35+this.enemies.length*.022+this.chaos,0,1)):.15,1.5,rdt);this.snd.music(this);
    if(!menu)this.hud(rdt);}
}
const fmt=t=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`,money=n=>n.toLocaleString('en-US')+' cr';
try{const o=store.get('opt',{}).quality;BURSTS=await loadBurst();await Promise.all([fontsReady,loadSurfaces(img,o==='low'),loadSkins(!false,k=>{$('boot').textContent='Loading '+Math.round(k*100)+'%';})]);window.game=new Game();window.THREE_=THREE;}catch(e){console.error(e);$('boot').textContent='This browser could not start 3D graphics. Turn on hardware acceleration in its settings, or try a recent version of Chrome, Edge or Firefox.';}
