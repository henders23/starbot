// Game loop, camera, combat rules, HUD and menus.
import * as THREE from '../vendor/three.module.min.js';
import {clamp,damp,lerp,rnd,pick,smooth,angDiff} from './util.js';
import {Gfx,U,QUALITY,uber} from './gfx.js';
import {World,sky} from './world.js';
import {cruiser,arena} from './levels.js';
import {Bots,pose,SCALE} from './robots.js';
import {Fx,P} from './fx.js';
import {Audio} from './audio.js';
import {Player,Enemy,GUNS} from './actors.js';
import {capture,survive,PERKS} from './missions.js';

const $=i=>document.getElementById(i),v=new THREE.Vector3(),u=new THREE.Vector3(),m4=new THREE.Matrix4();
const store={get(k,d){try{return JSON.parse(localStorage.getItem('sb5_'+k))??d;}catch{return d;}},set(k,x){try{localStorage.setItem('sb5_'+k,JSON.stringify(x));}catch{}}};
const DIFF={easy:{hp:.8,taken:.55,sp:.9,agg:.75,spread:1.35,tokens:3},normal:{hp:1,taken:.85,sp:1,agg:1,spread:1,tokens:5},hard:{hp:1.15,taken:1.35,sp:1.1,agg:1.4,spread:.75,tokens:8}};
const touch=matchMedia('(pointer:coarse)').matches;

class Game{
  constructor(){
    this.opt=Object.assign({quality:'auto',sens:1,vol:.8,diff:'normal',invert:false,fps:false},store.get('opt',{}));
    this.g=new Gfx($('view'));this.cam=this.g.cam;this.snd=new Audio();this.snd.vol=this.opt.vol;
    const gl=this.g.r.getContext(),ex=gl.getExtension('WEBGL_debug_renderer_info');this.gpu=ex?String(gl.getParameter(ex.UNMASKED_RENDERER_WEBGL)):'';
    this.auto=this.opt.quality==='auto';this.g.quality(this.auto?(/Mali|Adreno|PowerVR|SwiftShader|HD Graphics [2-5]/i.test(this.gpu)||touch?'low':/NVIDIA|Radeon RX|Apple M|RTX|GTX/i.test(this.gpu)?'high':'medium'):this.opt.quality);
    const s=this.scene=new THREE.Scene();s.environment=this.g.envTex;this.skyG=sky(s);
    const sun=this.sun=new THREE.DirectionalLight(0xffffff,.0001);sun.castShadow=this.g.q.shadow>0;sun.shadow.mapSize.setScalar(this.g.q.shadow||512);Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:1,far:34});sun.shadow.bias=-.0012;sun.shadow.normalBias=.03;sun.shadow.radius=2;s.add(sun,sun.target);
    this.fx=new Fx(s,1500);this.fx.limit(this.g.q.parts);this.bots=new Bots(s,uber(this.g.hull,{ns:.5,rim:true}));
    this.blob=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;void main(){float a=max(0.,1.-dot(v,v));gl_FragColor=vec4(0.,0.,0.,a*a*.75);}'}),40);this.blob.frustumCulled=false;this.blob.renderOrder=3;s.add(this.blob);
    for(const k of['hero','trooper','hunter','heavy','warden','drone','mite'])this.bots.kind(k);
    this.pickGeo();
    this.I={mx:0,mz:0,fire:false,aim:false,nade:false,shock:false};this.keys={};this.time=0;this.ts=1;this.state='menu';this.mode='capture';this.cp=0;this.best=store.get('best',{});
    this.shakeV=0;this.kick=0;this.camD=3.4;this.camP=new THREE.Vector3();this.cin=null;this.hurtA=0;this.slowA=0;this.stats={};this.diff=DIFF[this.opt.diff]||DIFF.normal;
    this.load('capture');this.title();this.input();this.menus();
    addEventListener('resize',()=>{this.g.resize();});
    this.last=performance.now();this.ft=16;this.ftN=0;
    this.g.r.compile(s,this.cam);requestAnimationFrame(t=>this.loop(t));$('boot').remove();
  }
  load(mode,cp=0){
    this.world?.dispose();this.mode=mode;this.enemies=[];this.shots=[];this.nades=[];this.parts=[];this.pick=[];this.dly=[];this.boss=null;this.marks=[];this.alarm=false;this.fx.clear();this.finalT=0;this.combo=0;this.comboT=0;this.hitStop=0;this.slowOn=false;this.goalPos=null;
    const w=this.world=new World(this.g,this.scene,this.fx);w.game=this;w.initDebris(this.g.q.debris);(mode==='capture'?cruiser:arena)(w);w.finish(this.g.q.cones);
    if(w.cables)for(const[x,z]of w.cables){const c=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,1.6,5),new THREE.MeshBasicMaterial({color:0x08090a}));c.position.set(x,6.9,z);w.scene.add(c);}
    this.player=new Player(this,w.start);this.stats={shots:0,hits:0,kills:0,dives:0,bestCombo:0,space:0,t:0,wave:0,heads:0};
    this.mission=(mode==='capture'?capture:survive)(this);this.navT=0;this.calm=true;}
  // ---- menus ----
  title(){this.state='menu';document.body.className='menu';$('menu').hidden=false;$('hud').hidden=true;$('over').hidden=true;$('pause').hidden=true;$('perks').hidden=true;
    if(this.mode!=='capture'||this.cp||this.world.damage)this.load('capture');const p=this.player;p.x=10;p.z=-7.4;p.yaw=-.5;p.relaxed=true;this.cp=0;
    const b=this.best;$('best').textContent=[b.time&&`Best capture: ${fmt(b.time)}`,b.wave&&`Best survival: wave ${b.wave}`].filter(Boolean).join('. ');document.exitPointerLock?.();}
  begin(mode,cp=0){this.snd.start();this.cp=cp;this.diff=DIFF[this.opt.diff]||DIFF.normal;const keep=cp&&this.player?this.player:null,dmg=cp?this.world.damage:0,st=cp?this.stats:null;
    this.load(mode);if(st){this.stats=st;this.world.damage=dmg;}this.state='play';this.mission.start(cp);if(keep)this.player.ammo=keep.ammo.map((a,i)=>({m:GUNS[i].mag,r:Math.max(a.r,GUNS[i].res||0)}));
    for(const i of['menu','over','pause','perks'])$(i).hidden=true;$('hud').hidden=false;document.body.className='play'+(touch?' touch':'');this.lock();this.gunUI();this.camP.set(0,0,0);
    if(!cp)this.say(mode==='capture'?'Capture the bridge':'Hold the arena');}
  lock(){if(touch)return;try{const p=$('view').requestPointerLock();p?.catch?.(()=>{});}catch{}}
  pause(){if(this.state!=='play')return;this.state='pause';$('pause').hidden=false;this.I.fire=this.I.aim=false;this.keys={};document.exitPointerLock?.();}
  resume(){$('pause').hidden=true;$('opts').hidden=true;this.state='play';this.lock();this.last=performance.now();}
  checkpoint(n){if(n>0&&n!==this.cp){this.cp=n;if(this.player.alive)this.player.hp=Math.max(this.player.hp,70);}}
  die(){this.sound('boom');this.state='dead';this.hitStop=0;this.overT=2.2;}
  win(){this.state='won';this.overT=.6;const t=this.stats.t;if(!this.best.time||t<this.best.time){this.best.time=t;store.set('best',this.best);}}
  over(){const won=this.state==='won',s=this.stats,sv=this.mode==='survive';this.state='over';document.exitPointerLock?.();if(sv){const w=this.mission.S.wave-1;if(w>(this.best.wave||0)){this.best.wave=w;store.set('best',this.best);}}
    $('overT').textContent=won?'Ship captured':sv?`Scrapped on wave ${this.mission.S.wave}`:'Scrapped';
    $('again').textContent=won?'Play again':sv?'Try again':'Retry from checkpoint';
    const acc=s.shots?Math.round(Math.min(1,s.hits/s.shots)*100):0;
    $('tally').replaceChildren(...[['Damage bill',money(this.world.damage)],['Robots scrapped',s.kills],['Blown into space',s.space],['Best combo','×'+s.bestCombo],['Accuracy',acc+'%'],['Time',fmt(s.t)]].map(([a,b])=>{const d=document.createElement('div'),x=document.createElement('dt'),y=document.createElement('dd');x.textContent=a;y.textContent=b;d.append(x,y);return d;}));
    $('over').hidden=false;this.won=won;}
  offerPerk(){const own=[...PERKS].sort(()=>Math.random()-.5).slice(0,3);this.dly.push({t:1.6,f:()=>{if(this.state!=='play')return;this.state='perk';this.I.fire=false;document.exitPointerLock?.();this.offer=own;$('cards').replaceChildren(...own.map((p,i)=>{const b=document.createElement('button'),h=document.createElement('b'),s=document.createElement('span'),k=document.createElement('kbd');h.textContent=p[0];s.textContent=p[1];k.textContent=i+1;b.append(h,s,k);b.onclick=()=>this.take(i);return b;}));$('perks').hidden=false;}});}
  take(i){if(this.state!=='perk')return;const p=this.offer[i];p[2](this.player.mod);this.sound('goal');$('perks').hidden=true;this.state='play';this.lock();this.say(p[0]+' installed');}
  menus(){const on=(i,f)=>$(i).addEventListener('click',f);
    on('bCap',()=>this.begin('capture'));on('bSur',()=>this.begin('survive'));on('bOpt',()=>{$('opts').hidden=false;});on('bOpt2',()=>{$('opts').hidden=false;});on('optX',()=>{$('opts').hidden=true;});
    on('bRes',()=>this.resume());on('bQuit',()=>{this.load('capture');this.title();});on('bHome',()=>{this.load('capture');this.title();});on('again',()=>this.begin(this.mode,this.won||this.mode==='survive'?0:this.cp));
    const o=this.opt,bind=(i,k,get,ap)=>{const e=$(i);if(e.type==='checkbox')e.checked=o[k];else e.value=o[k];e.addEventListener('input',()=>{o[k]=e.type==='checkbox'?e.checked:get(e.value);store.set('opt',o);ap?.();});};
    bind('oQ','quality',String,()=>{this.auto=o.quality==='auto';this.setQ(this.auto?'medium':o.quality);});bind('oS','sens',Number);bind('oV','vol',Number,()=>this.snd.setVol(o.vol));bind('oD','diff',String,()=>{this.diff=DIFF[o.diff];});bind('oI','invert',Boolean);bind('oF','fps',Boolean);}
  setQ(n){this.g.quality(n);this.sun.castShadow=this.g.q.shadow>0;this.sun.shadow.mapSize.setScalar(this.g.q.shadow||512);this.sun.shadow.map?.dispose();this.sun.shadow.map=null;this.fx.limit(this.g.q.parts);this.scene.traverse(o=>{if(o.material?.isMeshStandardMaterial)o.material.needsUpdate=true;});}
  input(){const K=this.keys,I=this.I,view=$('view');
    addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT')return;const k=e.code;if(this.state==='play'&&/^(Space|Tab|Arrow|Key|Digit)/.test(k)&&!e.ctrlKey&&!e.metaKey)e.preventDefault();if(e.repeat)return;this.keys[k]=true;
      if(this.state==='perk'){const i=['Digit1','Digit2','Digit3'].indexOf(k);if(i>=0)this.take(i);return;}
      if(k==='Escape'||k==='KeyP'){if(this.state==='play')this.pause();else if(this.state==='pause'&&k==='KeyP')this.resume();return;}
      if(this.state!=='play')return;const p=this.player;
      if(k==='Space')this.dive();if(k==='ShiftLeft'||k==='ShiftRight'||k==='KeyC')this.toggleSlow();if(k==='KeyR')p.reload();if(k==='KeyG'||k==='KeyF')I.nade=true;if(k==='KeyQ'||k==='KeyE')I.shock=true;if(/^Digit[1-4]$/.test(k))p.swap(+k[5]-1);});
    addEventListener('keyup',e=>{this.keys[e.code]=false;if(e.code==='KeyG'||e.code==='KeyF')I.nade=false;if(e.code==='KeyQ'||e.code==='KeyE')I.shock=false;});
    addEventListener('blur',()=>{this.keys={};I.fire=I.aim=false;this.pause();});
    document.addEventListener('pointerlockchange',()=>{const l=document.pointerLockElement===view;if(!l&&this.locked&&this.state==='play')this.pause();this.locked=l;});
    view.addEventListener('mousedown',e=>{if(touch||this.state!=='play')return;if(!this.locked)this.lock();if(e.button===0)I.fire=true;if(e.button===2)I.aim=true;if(e.button===1){e.preventDefault();this.dive();}});
    addEventListener('mouseup',e=>{if(e.button===0)I.fire=false;if(e.button===2)I.aim=false;});addEventListener('contextmenu',e=>e.preventDefault());
    addEventListener('mousemove',e=>{if(this.state!=='play'||touch)return;const s=.0021*this.opt.sens*(I.aim?.6:1);this.look(clamp(e.movementX,-250,250)*s,clamp(e.movementY,-250,250)*s);});
    addEventListener('wheel',e=>{if(this.state!=='play')return;const p=this.player;let i=p.gun;for(let n=0;n<4;n++){i=(i+(e.deltaY>0?1:3))%4;if(p.own[i])break;}p.swap(i);},{passive:true});
    if(touch){const st=$('stick'),nub=st.firstElementChild;let a=null,b=null,bx,by,sx,sy;const T={};
      const tap=(id,f,up)=>{const e=$(id);e.addEventListener('touchstart',x=>{x.preventDefault();x.stopPropagation();f();},{passive:false});e.addEventListener('touchend',x=>{x.preventDefault();up?.();});};
      const fb=$('tFire');fb.addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();I.fire=true;const t=e.changedTouches[0];T.id=t.identifier;T.x=t.clientX;T.y=t.clientY;},{passive:false});
      fb.addEventListener('touchmove',e=>{for(const t of e.changedTouches)if(t.identifier===T.id){this.look((t.clientX-T.x)*.006*this.opt.sens,(t.clientY-T.y)*.005*this.opt.sens);T.x=t.clientX;T.y=t.clientY;}},{passive:false});fb.addEventListener('touchend',()=>I.fire=false);fb.addEventListener('touchcancel',()=>I.fire=false);
      tap('tDive',()=>this.dive());tap('tSlow',()=>this.toggleSlow());tap('tNade',()=>I.nade=true,()=>I.nade=false);tap('tShock',()=>I.shock=true,()=>I.shock=false);tap('tGun',()=>{const p=this.player;for(let n=1;n<5;n++)if(p.own[(p.gun+n)%4]){p.swap((p.gun+n)%4);break;}});tap('tPause',()=>this.pause());
      view.addEventListener('touchstart',e=>{e.preventDefault();for(const t of e.changedTouches){if(t.clientX<innerWidth*.45&&a===null){a=t.identifier;sx=t.clientX;sy=t.clientY;st.style.cssText=`left:${sx-60}px;top:${sy-60}px;opacity:1`;}else if(b===null){b=t.identifier;bx=t.clientX;by=t.clientY;}}},{passive:false});
      view.addEventListener('touchmove',e=>{e.preventDefault();for(const t of e.changedTouches){if(t.identifier===a){let x=(t.clientX-sx)/50,y=(t.clientY-sy)/50;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}I.tx=x;I.tz=-y;nub.style.transform=`translate(${x*36}px,${y*36}px)`;}else if(t.identifier===b){this.look((t.clientX-bx)*.006*this.opt.sens,(t.clientY-by)*.005*this.opt.sens);bx=t.clientX;by=t.clientY;}}},{passive:false});
      const end=e=>{for(const t of e.changedTouches){if(t.identifier===a){a=null;I.tx=I.tz=0;nub.style.transform='';st.style.opacity=.35;}if(t.identifier===b)b=null;}};view.addEventListener('touchend',end);view.addEventListener('touchcancel',end);}
  }
  look(x,y){const p=this.player;if(this.cin)return;p.yaw-=x;p.pitch=clamp(p.pitch-y*(this.opt.invert?-1:1),-1.25,1.15);}
  dive(){const p=this.player;if(this.state==='play')p.startDive(...this.wish());}
  wish(){const{mx,mz}=this.axes(),p=this.player,s=Math.sin(p.yaw),c=Math.cos(p.yaw);return[s*mz-c*mx,c*mz+s*mx];}
  axes(){const K=this.keys,I=this.I;let mx=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0)+(I.tx||0),mz=(K.KeyW||K.ArrowUp?1:0)-(K.KeyS||K.ArrowDown?1:0)+(I.tz||0);const l=Math.hypot(mx,mz);if(l>1){mx/=l;mz/=l;}return{mx,mz};}
  toggleSlow(){if(this.slowOn){this.slowOn=false;this.sound('slowoff');}else if(this.player.focus>.08&&this.player.alive){this.slowOn=true;this.sound('slowon');this.fx.add(P.RING,this.player.x,this.player.y+1,this.player.z,0,0,0,.4,.4,6,.6,1.6,2,.5);}}
  // ---- services for other modules ----
  sound(n,pos,k){const c=this.player;this.snd.play(n,pos,{x:c.x,z:c.z,yaw:c.yaw},k);}
  shake(a,pos){if(pos){const d=Math.hypot(pos.x-this.player.x,pos.z-this.player.z);a*=clamp(1.3-d/18,0,1);}this.shakeV=Math.min(1,this.shakeV+a);}
  recoil(k){this.player.pitch=Math.min(1.15,this.player.pitch+k*.006);this.kick=Math.min(1,this.kick+k*.18);}
  say(t){const e=$('say');e.textContent=t;e.classList.remove('on');void e.offsetWidth;e.classList.add('on');}
  goal(t,pos,sub,prog){const k=t+(sub||'');if(pos!==undefined)this.goalPos=pos;if(k!==this.gk){if(t!==this.gt&&this.gt&&this.state==='play'&&this.mode==='capture')this.sound('goal',null,.6);this.gk=k;this.gt=t;$('goalT').textContent=t;$('goalS').textContent=sub||'';if(pos===undefined)this.goalPos=null;}$('goalB').hidden=prog===undefined;if(prog!==undefined)$('goalB').firstElementChild.style.transform=`scaleX(${clamp(prog,0,1)})`;}
  spawn(n,x,z,o={}){if(!this.world.free(x,z)&&n!=='drone')for(let i=0;i<40;i++){const a=rnd(6.28),r=.6+i*.12,X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r;if(this.world.free(X,Z)){x=X;z=Z;break;}}
    const rm=this.world.roomAt(x,z);if(o.drop&&rm)o.drop=Math.min(o.drop,rm.h-1.2);const e=new Enemy(this,n,x,z,o);this.enemies.push(e);if(o.drop){this.fx.blast2?.();this.fx.add(P.GLOW,x,o.drop+.8,z,0,0,0,.3,1.6,.3,4,2,1);this.calm=false;}return e;}
  alertAll(){if(this.calm)this.sound('alarm',null,.5);this.calm=false;for(const e of this.enemies)if(e.alive)e.alert();}
  wardenHalf(e){this.say('The Warden is losing armour');this.sound('boom',e);this.fx.blast(e.x,e.y+2,e.z,2);for(const q of['ftL'])void q;for(let i=0;i<4;i++)this.spawn('mite',e.x+rnd(-4,4),e.z+rnd(-4,4),{drop:5});}
  anyNear(x,z,r){const p=this.player;if(Math.abs(p.x-x)<r&&Math.abs(p.z-z)<r)return true;for(const e of this.enemies)if(e.alive&&!e.out&&Math.abs(e.x-x)<r&&Math.abs(e.z-z)<r&&e.state!=='idle')return true;return false;}
  onBreak(p){if(p.t==='regulator')this.say('Regulator destroyed');}
  onBreach(){this.say('Hull breach');this.shake(.6);for(const e of this.enemies)e.alert();}
  crush(p){for(const e of this.enemies)if(e.alive&&Math.abs(e.x-p.x)<p.h[0]+.2&&Math.abs(e.z-p.z)<p.h[2]+.2&&e.y+e.h>p.y-p.h[1]&&e.y<p.y)e.hurt(p.vy<-3?400:0,0,0,0);const q=this.player;if(p.vy<-5&&!p.drop&&Math.abs(q.x-p.x)<p.h[0]&&Math.abs(q.z-p.z)<p.h[2]&&q.y+1.8>p.y-p.h[1]){q.hurt(25,p.x,p.z);q.inv=.6;}}
  casing(x,y,z,yaw){if(Math.random()<.5){const b=this.world.chunk(x,y,z,-Math.cos(yaw)*rnd(1,2.5),rnd(1.5,3),Math.sin(yaw)*rnd(1,2.5),.06,0xd9a441,1);b.l=3;}}
  shot(s){s.t=0;this.shots.push(s);if(this.shots.length>400)this.shots.shift();}
  nade(x,y,z,vx,vy,vz){this.nades.push({x,y,z,vx,vy,vz,t:1.25,q:new THREE.Quaternion(),w:new THREE.Vector3(5,3,8),s:.2});}
  shockwave(x,y,z){this.sound('shock');this.shake(.8);this.kick=1;this.fx.add(P.RING,x,y+.3,z,0,0,0,.5,.5,11,1,4,5,1);this.fx.add(P.RING,x,y+1.1,z,0,0,0,.35,.5,8,1,3,4,.7);this.fx.light(x,y+1,z,0x50e0ff,140,.4,16);
    for(const e of this.enemies)if(e.alive){const dx=e.x-x,dz=e.z-z,d=Math.hypot(dx,dz)||1;if(d<8.5){const f=1-d/10;e.hurt(75*f+15,dx/d*52*f,8,dz/d*52*f);e.stun=1.1;}}
    for(const p of[...this.world.props])if(!p.fixed||p.t==='glass'||p.t==='block'){const dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz)||1;if(d<6.5&&p.t!=='window')this.world.hurt(p,p.t==='container'?50:70*(1-d/8),dx/d*9,4,dz/d*9);}
    for(const s of this.shots)if(!s.mine&&Math.hypot(s.x-x,s.z-z)<10){s.mine=true;s.dx*=-1;s.dy*=-1;s.dz*=-1;s.dmg*=3;s.col=[.4,.9,1];s.home=null;s.own=null;}}
  explode(x,y,z,r,dmg,col=[1,.5,.14],own){const W=this.world,pl=this.player;this.fx.blast(x,y,z,r,col);this.sound('boom',{x,z},r/4.5);this.shake(r*.14,{x,z});
    for(const p of[...W.props]){if(!p.alive)continue;const dx=p.x-x,dy=p.y-y,dz=p.z-z,d=Math.hypot(dx,dy,dz)||.01,e=d-Math.min(...p.h);if(e<r){const f=1-e/r,k=9*f;W.hurt(p,dmg*f*(p.t==='block'?.9:p.t==='regulator'?.8:1),dx/d*k,k*.6,dz/d*k);}}
    for(const e of this.enemies){if(!e.alive||e===own||e.out)continue;const dx=e.x-x,dy=e.cy-y,dz=e.z-z,d=Math.hypot(dx,dy,dz)||.01;if(d<r+e.rad){const f=clamp(1.15-d/(r+e.rad),0,1);if(own&&own.t)continue;e.hurt(dmg*f*(e.n==='warden'?.7:1),dx/d*42*f,9*f,dz/d*42*f);}}
    const dx=pl.x-x,dy=pl.y+1-y,dz=pl.z-z,d=Math.hypot(dx,dy,dz)||.01;if(d<r){const f=1-d/r;pl.hurt(Math.min(34,dmg*.34)*f+3,x,z);if(pl.alive){pl.vx+=dx/d*6*f;pl.vz+=dz/d*6*f;}}
    for(const D of W.deb)for(const b of D.a){if(!b.on)continue;const ex=b.x-x,ey=b.y-y,ez=b.z-z,q=Math.hypot(ex,ey,ez)||1;if(q<r*1.3){const f=(1-q/(r*1.3))*11;b.vx+=ex/q*f;b.vy+=f*.7+1;b.vz+=ez/q*f;b.rest=false;}}}
  kill(e,ix,iy,iz,how){if(!e.alive&&how!=='shatter')return;e.alive=false;const s=this.stats,p=this.player;
    if(how!=='self'){s.kills++;this.combo++;this.comboT=3.4;s.bestCombo=Math.max(s.bestCombo,this.combo);p.focus=Math.min(1,p.focus+(how==='head'?.2:.12));if(p.mod.leech)p.hp=Math.min(p.max,p.hp+p.mod.leech);if(how==='head')s.heads++;this.hitMark(true);this.sound('kill',e);const cs={5:'Rampage',12:'Scrapyard',25:'Total carnage',40:'Unstoppable'}[this.combo];if(cs)this.say(cs);}
    this.lastK={x:e.x,y:e.y+1,z:e.z};
    if(how==='space'){s.space++;e.gone=true;return;}
    if(e.t.mite||how==='self'){e.gone=true;this.explode(e.x,e.y+.35,e.z,e.t.mite?2.9:2,how==='self'?60:70,[1,.4,.12]);this.scrap(e,0,1,0);return;}
    if(Math.random()<.5)this.drop(e.x,e.z,Math.random()<.55?'hp':'ammo',.5);
    const imp=Math.hypot(ix,iz);if(e.n==='warden'){this.hitStop=.5;this.finalT=0;this.explode(e.x,1.5,e.z,6,200);this.shatter(e);return;}
    if(!e.t.fly&&(imp<30||Math.random()<.55)&&e.n!=='heavy'&&how!=='hack'&&Math.random()<.72){const l=imp||1,k=clamp(imp*.16,1.5,8);e.tx=ix/l;e.tz=iz/l;e.vx=ix/l*k;e.vz=iz/l*k;e.vy=clamp(imp*.09,1.2,5.5);e.topple=rnd(.55,1.2);if(how==='head'){e.r.hide.head=true;this.fx.sparks(e.x,e.y+1.7,e.z,0,1,0,18,[1,.7,.3],6);}e.kx=ix;e.kz=iz;}
    else{e.vx=ix*.12;e.vz=iz*.12;e.vy=iy*.1;this.shatter(e);}
    if(e.n==='heavy'){this.explode(e.x,1.2,e.z,3.6,70);this.hitStop=.12;}}
  shatter(e){e.gone=true;this.sound('break',e);this.scrap(e,e.vx,Math.max(1.5,e.vy||0),e.vz);this.fx.sparks(e.x,e.y+1,e.z,0,.4,0,24,[1,.65,.25],7);this.fx.add(P.GLOW,e.x,e.y+1,e.z,0,0,0,.16,1.4,.3,9,5,2);this.fx.smoke(e.x,e.y+.9,e.z,5,1.1,.1);this.fx.light(e.x,e.y+1.2,e.z,0xffa050,35,.22,8);this.fx.decal(e.x,e.y+.01,e.z,0,1,0,1.6,1);}
  scrap(e,vx,vy,vz){const r=e.r;r.root.updateMatrixWorld(true);for(const q of r.k.names){if(r.hide[q])continue;const b={n:e.n,p:q,w:new THREE.Vector3(rnd(-10,10),rnd(-10,10),rnd(-10,10)),q:new THREE.Quaternion(),s:SCALE[e.n],l:rnd(9,14),clk:/torso|body|th/.test(q)};r.o[q].matrixWorld.decompose(v,b.q,u);b.x=v.x;b.y=v.y;b.z=v.z;b.vx=vx*rnd(.5,1.1)+rnd(-2.6,2.6);b.vy=vy+rnd(.5,4);b.vz=vz*rnd(.5,1.1)+rnd(-2.6,2.6);this.parts.push(b);}
    const cap=this.g.qn==='low'?70:170;if(this.parts.length>cap)this.parts.splice(0,this.parts.length-cap);}
  hurtFx(d,x,z){const p=this.player;this.hurtA=Math.min(1,this.hurtA+d*.03+.2);this.sound('hurt');this.shake(.12+d*.008);const a=Math.atan2(x-p.x,z-p.z)-p.yaw,e=$('dir');e.style.transform=`rotate(${-a}rad)`;e.classList.remove('on');void e.offsetWidth;e.classList.add('on');}
  hitMark(k){const e=$('hit');e.className='';void e.offsetWidth;e.className=k?'kill':'on';}
  finale(){if(this.lastK&&this.state==='play'){this.finalT=1.5;this.fin={...this.lastK,a:Math.atan2(this.cam.position.x-this.lastK.x,this.cam.position.z-this.lastK.z)};this.sound('slowon');}}
  // ---- pickups ----
  pickGeo(){const f={};this.pk={};import('./geo.js').then(({Geo})=>{const D=[.6,.45,0],G=x=>[0,.5,x];
      f.hp=new Geo().box(0,0,0,.34,.34,.34,0xe8e4da,[.3,.5,0]).box(0,0,0,.1,.24,.36,0x40ff90,G(3)).box(0,0,0,.24,.1,.36,0x40ff90,G(3)).box(0,0,0,.36,.24,.1,0x40ff90,G(3)).box(0,0,0,.36,.1,.24,0x40ff90,G(3));
      f.ammo=new Geo().box(0,0,0,.44,.28,.28,0x3a3f42,D).box(0,.02,0,.46,.07,.3,0xffb020,G(2.5));f.nade=new Geo().ball(0,0,0,.17,0x3a3f42,D).ring(0,0,0,.17,.035,0xff6a20,G(3),{rx:1.57}).cyl(0,.18,0,.05,.05,.1,0xd8d4c8,D);
      f.gun=new Geo().box(0,0,0,.2,.22,1,0x2b2f33,D).box(0,.16,-.1,.1,.1,.5,0xd8401c,[.4,.5,0]).cyl(0,0,.62,.07,.07,.4,0x9aa0a4,D,{rx:1.57}).box(0,-.2,-.25,.1,.3,.14,0x1b1e21,D).box(.11,0,0,.02,.06,.8,0x50e0ff,G(4)).box(-.11,0,0,.02,.06,.8,0x50e0ff,G(4));
      for(const k in f){const m=new THREE.InstancedMesh(f[k].build(),this.bots.mat,24);m.count=0;m.frustumCulled=false;m.castShadow=true;m.setColorAt(0,new THREE.Color(1,1,1));for(let i=0;i<24;i++)m.setColorAt(i,new THREE.Color(1,1,1));this.scene.add(m);this.pk[k]=m;}});}
  pickup(t,x,z,g){this.pick.push({t,x,z,y:.55,g,k:rnd(6)});}
  drop(x,z,t,y){if(this.pick.length<22)this.pick.push({t,x,z,y:y+.3,k:rnd(6),small:true,l:25});}
  pickups(dt){const p=this.player,n={hp:0,ammo:0,nade:0,gun:0},o=World.O;
    for(let i=this.pick.length-1;i>=0;i--){const q=this.pick[i];q.k+=dt;if(q.l!==undefined&&(q.l-=dt)<0){this.pick.splice(i,1);continue;}const dx=p.x-q.x,dz=p.z-q.z,d=Math.hypot(dx,dz);
      const want=p.alive&&(q.t==='hp'?p.hp<p.max:q.t==='nade'?p.nades<6:true);if(want&&d<(q.small?2.6:1.7)){q.x+=dx*dt*9;q.z+=dz*dt*9;if(d<.9){this.pick.splice(i,1);this.sound('pick');
          if(q.t==='hp')p.hp=Math.min(p.max,p.hp+(q.small?14:60));if(q.t==='nade')p.nades=Math.min(6,p.nades+3);if(q.t==='ammo')GUNS.forEach((g,j)=>{if(!g.inf&&p.own[j])p.ammo[j].r=Math.min(g.max,p.ammo[j].r+Math.ceil(g.res*(q.small?.22:.8)));});
          if(q.t==='gun'){p.give(q.g);p.swap(q.g);this.say(GUNS[q.g].n+' acquired');this.gunUI();}continue;}}
      const m=this.pk[q.t];if(!m||n[q.t]>=24)continue;const gy=this.world.ground(q.x,q.z,.1,1.3);o.position.set(q.x,gy+q.y+Math.sin(q.k*2.4)*.08,q.z);o.rotation.set(0,q.k*1.5,q.t==='gun'?.15:0);o.scale.setScalar(q.small?.72:1);o.updateMatrix();m.setMatrixAt(n[q.t]++,o.matrix);}
    for(const k in this.pk){this.pk[k].count=n[k];this.pk[k].instanceMatrix.needsUpdate=true;}}
  // ---- bullets ----
  segHit(e,s,L){ // closest approach of the bullet segment to the robot's spine
    const t=e.t,top=t.fly?e.y+.25:t.mite?e.y+.45:e.y+e.h-.15,bot=t.fly?e.y-.2:t.mite?e.y+.2:e.y+.3;const ex=e.x-s.x,ez=e.z-s.z,a=s.dx*s.dx+s.dz*s.dz;let k=a>1e-5?(ex*s.dx+ez*s.dz)/a:0;k=clamp(k,0,L);const y=s.y+s.dy*k,cy=clamp(y,bot,top),dx=s.x+s.dx*k-e.x,dz=s.z+s.dz*k-e.z,dy=y-cy,R=t.fly||t.mite?e.rad+.12:e.rad*.95+.06;return dx*dx+dy*dy+dz*dz<R*R?{k,head:!t.fly&&!t.mite&&y>e.y+e.h*.83}:null;}
  bullets(dt){const W=this.world,p=this.player,S=this.shots;
    for(let i=S.length-1;i>=0;i--){const s=S[i];s.t+=dt;let L=s.v*dt,dead=s.t>3.5;
      if(s.home&&p.alive&&s.t>.25){v.set(p.x-s.x,p.y+1-s.y,p.z-s.z).normalize();u.set(s.dx,s.dy,s.dz).lerp(v,1-Math.exp(-dt*1.5)).normalize();s.dx=u.x;s.dy=u.y;s.dz=u.z;}
      for(let g=0;g<5&&!dead&&L>1e-4;g++){const h=W.ray(s.x,s.y,s.z,s.dx,s.dy,s.dz,L);let t=h.t,c=h.c,nx=h.nx,ny=h.ny,nz=h.nz,tgt=null,hd=false;
        if(s.mine){for(const e of this.enemies){if(!e.alive||e.out)continue;const q=this.segHit(e,s,t);if(q){t=q.k;tgt=e;hd=q.head;}}}
        else if(p.alive){const low=p.tilt>.5,px=p.x-(low?p.tx*.3:0),pz=p.z-(low?p.tz*.3:0),q=this.segHit({t:{},x:px,z:pz,y:p.y,h:low?.8:1.95,rad:low?.5:.4},s,t);if(q){t=q.k;tgt=p;}
          if(!s.near&&!tgt){const ex=p.x-s.x,ez=p.z-s.z;if(ex*ex+ez*ez<2.2){s.near=true;this.sound('clank',s,.12);}}}
        s.x+=s.dx*t;s.y+=s.dy*t;s.z+=s.dz*t;L-=t;
        if(!tgt&&!c)break;
        if(s.rocket){dead=true;this.explode(s.x-s.dx*.2,s.y-s.dy*.2,s.z-s.dz*.2,s.rocket,s.dmg,undefined,s.mine?null:s.own);break;}
        if(tgt===p){p.hurt(s.dmg,s.x-s.dx*5,s.z-s.dz*5);this.fx.sparks(s.x,s.y,s.z,-s.dx,0,-s.dz,6);dead=true;break;}
        if(tgt){const fall=s.push>5?clamp(1.35-s.t*s.v/26,.35,1):1,d=s.dmg*(hd?2.1:1)*fall;tgt.hurt(d,s.dx*s.push*5,s.dy*s.push*3+2,s.dz*s.push*5,hd);this.stats.hits++;if(tgt.alive){this.hitMark();this.sound(hd?'head':'hit');}this.fx.sparks(s.x,s.y,s.z,-s.dx,.2,-s.dz,hd?10:5);dead=true;break;}
        const pr=c.prop;if(pr){const gl=pr.def.glass;if(s.mine||gl||Math.random()<.6)W.hurt(pr,s.mine?s.dmg:s.dmg*1.4,s.dx*6,1,s.dz*6);if(s.mine&&pr.t!=='block'&&!pr.armor)this.stats.hits+=.5;if(gl&&pr.t==='glass'){L-=.01;s.x+=s.dx*.02;s.z+=s.dz*.02;continue;}}
        this.fx.sparks(s.x,s.y,s.z,nx,ny,nz,s.push>5?2:4,undefined,5);if(Math.random()<.4)this.fx.smoke(s.x+nx*.08,s.y+ny*.08,s.z+nz*.08,1,.25,.35);
        if(!pr||pr.alive&&pr.t==='container')if(c!=='ceil'&&!c.door)this.fx.decal(s.x,s.y,s.z,nx,ny,nz,s.mine?.16:.13);if(Math.random()<.3)this.sound('clank',s,.5);
        if(s.bounce>0){s.bounce--;const d=2*(s.dx*nx+s.dy*ny+s.dz*nz);s.dx-=d*nx;s.dy-=d*ny;s.dz-=d*nz;s.x+=nx*.02;s.y+=ny*.02;s.z+=nz*.02;let b=null,bd=12;for(const e of this.enemies)if(e.alive){const q=Math.hypot(e.x-s.x,e.z-s.z);if(q<bd){bd=q;b=e;}}if(b){v.set(b.x-s.x,b.cy-s.y,b.z-s.z).normalize();if(v.x*nx+v.y*ny+v.z*nz>0){s.dx=v.x;s.dy=v.y;s.dz=v.z;}}continue;}
        dead=true;}
      const W2=this.slowA,k=s.len*(1+W2*.7),c=s.col,b=s.mine?6:8;
      if(s.rocket){this.fx.streak(s.x,s.y,s.z,s.dx*.7,s.dy*.7,s.dz*.7,.12,c[0]*9,c[1]*9,c[2]*9);if(Math.random()<dt*90)this.fx.add(P.SMOKE,s.x-s.dx*.4,s.y-s.dy*.4,s.z-s.dz*.4,rnd(-.3,.3),rnd(.1,.5),rnd(-.3,.3),rnd(.5,1),.14,.5,.3,.29,.28,.5);this.fx.add(P.GLOW,s.x-s.dx*.3,s.y-s.dy*.3,s.z-s.dz*.3,0,0,0,.12,.3,.1,c[0]*5,c[1]*5,c[2]*5);}
      else if(s.t>.012){this.fx.streak(s.x-s.dx*k*.5,s.y-s.dy*k*.5,s.z-s.dz*k*.5,s.dx*k,s.dy*k,s.dz*k,s.mine?.03:.055,c[0]*b,c[1]*b,c[2]*b);if(!s.mine)this.fx.streak(s.x,s.y,s.z,s.dx*.3,s.dy*.3,s.dz*.3,.13,c[0]*4,c[1]*4,c[2]*4);}
      if(dead)S.splice(i,1);}
    for(let i=this.nades.length-1;i>=0;i--){const n=this.nades[i];n.t-=dt;W.body(n,dt,.14);n.rest=false;let near=false;for(const e of this.enemies)if(e.alive&&Math.hypot(e.x-n.x,e.cy-n.y,e.z-n.z)<e.rad+.45)near=true;
      this.fx.add(P.GLOW,n.x,n.y,n.z,0,0,0,.06,.16+.1*(Math.sin(n.t*40)>0),.1,8,2,.5);if(Math.random()<dt*60)this.fx.add(P.GLOW,n.x,n.y,n.z,0,0,0,.3,.07,.02,4,1.2,.3);if(n.t<=0||near){this.nades.splice(i,1);this.explode(n.x,n.y+.1,n.z,4.8*Math.sqrt(p.mod.boom),165);}}}
  // ---- camera ----
  camera(dt,rdt){const p=this.player,c=this.cam,W=this.world;this.shakeV=Math.max(0,this.shakeV-rdt*1.9);this.kick=damp(this.kick,0,12,rdt);
    if(this.state==='menu'){const t=this.time*.12,asp=innerWidth/innerHeight;const a=p.yaw+.45+Math.sin(t)*.22,r=asp<1?4.6:3.5;c.position.set(p.x+Math.sin(a)*r,1.35+Math.sin(t*.7)*.12,p.z+Math.cos(a)*r);const side=asp<1?0:1.05;c.fov=asp<1?56:44;c.lookAt(p.x-Math.cos(a)*side,asp<1?1.25:1.2,p.z+Math.sin(a)*side);c.updateProjectionMatrix();return;}
    const s=Math.sin(p.yaw),q=Math.cos(p.yaw),cp=Math.cos(p.pitch),sp=Math.sin(p.pitch);const fx=s*cp,fy=sp,fz=q*cp;
    if(this.fin&&this.finalT>0){const f=this.fin;f.a+=rdt*.5;const r=3.3,X=Math.sin(f.a),Z=Math.cos(f.a),h=W.ray(f.x,1.5,f.z,X,.12,Z,r,k=>k.prop&&k.prop.t!=='container');const d=Math.max(.9,Math.min(r,h.t-.25));v.set(f.x+X*d,1.45,f.z+Z*d);c.position.lerp(v,1-Math.exp(-9*rdt));c.lookAt(f.x,.9,f.z);c.fov=damp(c.fov,50,6,rdt);c.updateProjectionMatrix();return;}
    const low=p.tilt,py=p.y+lerp(1.62,.95,low);const sx=.78,dist=this.I.aim?2.1:lerp(3.7,4.2,low);
    let h=W.ray(p.x,py,p.z,-q,0,s,sx+.25,k=>k.prop?.t==='lamp');const side=Math.min(sx,Math.max(0,h.t-.25)),ox=p.x-q*side,oz=p.z+s*side;
    h=W.ray(ox,py,oz,-fx,-fy,-fz,dist+.3,k=>k.prop&&(k.prop.t==='lamp'||k.prop.def.glass));const want=Math.max(.35,h.t-.28);this.camD=want<this.camD?damp(this.camD,want,30,rdt):damp(this.camD,Math.min(want,dist),7,rdt);
    v.set(ox-fx*this.camD,Math.max(.18,py-fy*this.camD+.12),oz-fz*this.camD);if(this.camP.lengthSq()===0)this.camP.copy(v);this.camP.lerp(v,1-Math.exp(-28*rdt));if(this.camP.distanceTo(v)>3)this.camP.copy(v);
    const a=this.shakeV*this.shakeV,t=performance.now()*.001;c.position.copy(this.camP);c.position.x+=Math.sin(t*61)*a*.12;c.position.y+=Math.sin(t*73)*a*.12;
    u.set(c.position.x+fx,c.position.y+fy,c.position.z+fz);c.up.set(0,1,0);c.lookAt(u);c.rotateZ(Math.sin(t*47)*a*.05+(p.dive?clamp(-(p.tx*-q+p.tz*s),-1,1)*.06*p.tilt:0));
    const fv=(this.I.aim?50:70)+this.slowA*-5+(p.dive?4:0)-this.kick*2+(innerWidth<innerHeight?14:0);c.fov=damp(c.fov,fv,10,rdt);c.updateProjectionMatrix();
    // where the crosshair points in the world
    const o={x:c.position.x,y:c.position.y,z:c.position.z,dx:fx,dy:fy,dz:fz};const skip=this.camD+.2;o.x+=fx*skip;o.y+=fy*skip;o.z+=fz*skip;const w=W.ray(o.x,o.y,o.z,fx,fy,fz,70);let T=w.t,on=null;for(const e of this.enemies)if(e.alive&&!e.out){const g=this.segHit(e,o,T);if(g){T=g.k;on=e;}}
    if(touch&&!on){let b=.14;for(const e of this.enemies)if(e.alive&&!e.out){const X=e.x-o.x,Y=e.cy-o.y,Z=e.z-o.z,d=Math.hypot(X,Y,Z),k=(X*fx+Y*fy+Z*fz)/d;const an=Math.acos(clamp(k,-1,1));if(d<32&&an<b&&W.sees(o,o.y,e,e.cy)){b=an;on=e;}}if(on){p.aimPt.set(on.x,on.cy,on.z);p.yaw+=angDiff(Math.atan2(on.x-o.x,on.z-o.z),p.yaw)*Math.min(1,rdt*(this.I.fire?5:1.5));$('cross').classList.add('hot');this.aimOn=on;const M=p.aimPt;p.aim.set(M.x-p.x,M.y-(p.y+1.4),M.z-p.z).normalize();return;}}
    p.aimPt.set(o.x+fx*T,o.y+fy*T,o.z+fz*T);if(T<1.2&&!on)p.aimPt.set(c.position.x+fx*12,c.position.y+fy*12,c.position.z+fz*12);p.aim.set(p.aimPt.x-p.x,p.aimPt.y-(p.y+lerp(1.45,.5,p.tilt)),p.aimPt.z-p.z).normalize();if(p.aim.x*fx+p.aim.z*fz<.2)p.aim.set(fx,fy,fz);$('cross').classList.toggle('hot',!!on);}
  // ---- HUD ----
  gunUI(){const p=this.player;$('guns').replaceChildren(...GUNS.map((g,i)=>{const e=document.createElement('i');e.textContent=i+1;e.className=p.own[i]?(i===p.gun?'sel':'own'):'';return e;}));this.gunK=p.gun+p.own.join();}
  hud(){const p=this.player,g=GUNS[p.gun],a=p.ammo[p.gun],set=(i,t)=>{const e=$(i);if(e.textContent!==t)e.textContent=t;};
    $('hpB').style.transform=`scaleX(${p.hp/p.max})`;$('hpB').classList.toggle('low',p.hp<36);$('fcB').style.transform=`scaleX(${p.focus})`;set('hpN',String(Math.ceil(p.hp)));
    set('gunN',g.n);set('mag',p.rel>0?'··':String(a.m));set('res',p.rel>0?'Reloading':g.inf?'∞':String(a.r));set('nad',String(p.nades));if(this.gunK!==p.gun+p.own.join())this.gunUI();
    set('bill',money(this.world.damage));const cb=$('combo');cb.hidden=this.combo<2;if(this.combo>1){set('comboN','×'+this.combo);$('comboT').style.transform=`scaleX(${clamp(this.comboT/3.4,0,1)})`;}
    $('bossW').hidden=!this.boss?.alive;if(this.boss)$('bossB').style.transform=`scaleX(${clamp(this.boss.hp/this.boss.max,0,1)})`;
    // objective markers
    const L=this.marks.length?this.marks.map(m=>[m.x,m.y+1.7,m.z]):this.goalPos&&!this.enemies.some(e=>e.alive&&e.state!=='idle')||this.goalPos&&this.mission.S.stage===7?[this.goalPos]:[];const box=$('marks');while(box.children.length<L.length)box.append(document.createElement('div'));
    [...box.children].forEach((e,i)=>{const q=L[i];e.hidden=!q;if(!q)return;v.set(...q).project(this.cam);const back=v.z>1;let x=v.x*(back?-1:1),y=back?-.8:v.y;x=clamp(x,-.9,.9);y=clamp(y,-.75,.8);e.style.transform=`translate(${(x*.5+.5)*innerWidth}px,${(-y*.5+.5)*innerHeight}px)`;const d=Math.round(Math.hypot(q[0]-p.x,q[2]-p.z))+' m';if(e.textContent!==d)e.textContent=d;});
    if(this.opt.fps){$('fps').hidden=false;set('fps',`${Math.round(1000/this.ft)} fps, ${this.g.W}×${this.g.H}, ${this.g.qn}`);}else $('fps').hidden=true;}
  // ---- frame ----
  loop(t){requestAnimationFrame(x=>this.loop(x));const raw=t-this.last;this.last=t;if(raw<=0)return;this.ft=lerp(this.ft,Math.min(raw,100),.06);this.tune(raw);this.tick(Math.min(raw/1000,.05));this.g.render(this.scene);}
  // drop resolution, then quality, until the frame rate holds
  tune(raw){if(this.state!=='play'||document.hidden||raw>250)return;this.ftN+=raw;if(this.ftN<1600)return;this.ftN=0;const g=this.g;
    if(this.ft>20.5){if(g.dyn>.62){g.dyn=Math.max(.6,g.dyn-.12);this.capD=g.dyn;g.resize();}else if(this.auto&&g.qn!=='low'){this.setQ(g.qn==='high'?'medium':'low');this.capD=1;}}
    else if(this.ft<12&&g.dyn<1&&g.dyn<(this.capD||1)+.12){g.dyn=Math.min(1,g.dyn+.06);g.resize();}}
  tick(rdt){
    const p=this.player,W=this.world,I=this.I,act=this.state==='play'||this.state==='dead'||this.state==='won';
    if(this.state==='pause'||this.state==='perk'||this.state==='over'){this.present(0,rdt);return;}
    // time control
    let ts=1;if(this.state==='play'){const dv=p.dive&&!(p.dive.land&&p.dive.t>.35);if(this.slowOn){p.focus-=rdt/(6.5*p.mod.focus);if(p.focus<=0){p.focus=0;this.slowOn=false;this.sound('slowoff');}}else p.focus=Math.min(1,p.focus+rdt*.012);if(this.slowOn||dv)ts=.3;
      if(this.hitStop>0){this.hitStop-=rdt;ts=.06;}if(this.finalT>0){this.finalT-=rdt;ts=.14;}}
    else if(this.state==='dead')ts=.25;else if(this.state==='won')ts=.4;
    this.ts=damp(this.ts,ts,ts<this.ts?16:7,rdt);const slow=clamp((1-this.ts)/.7,0,1);this.slowA=damp(this.slowA,slow,12,rdt);this.snd.slow(this.ts,slow);if(this.slowA>.5){this.beat=(this.beat||0)-rdt;if(this.beat<0){this.beat=.85;this.sound('beat');}}
    const dt=this.dt=rdt*this.ts,pdt=this.state==='menu'?rdt:rdt*Math.min(1,this.ts*(this.ts<.9?1.35:1));this.time+=dt;
    if(act){if(this.state==='play')this.stats.t+=rdt;Object.assign(I,this.axes());if(this.finalT>0)I.fire&&=touch?false:I.fire;
      for(let i=this.dly.length-1;i>=0;i--)if((this.dly[i].t-=rdt)<=0)this.dly.splice(i,1)[0].f();
      p.update(pdt,rdt,this.finalT>.2?{...I,fire:false,mx:0,mz:0}:I);if(this.finalT>0)p.inv=.5;
      this.navT-=dt;if(this.navT<=0){this.navT=.28;W.flood(p.x,p.z);}
      this.shooters=this.enemies.reduce((n,e)=>n+(e.alive&&(e.shots>0||e.wind>0)?1:0),0);
      for(const e of this.enemies)e.update(dt);this.enemies=this.enemies.filter(e=>!e.gone);this.bullets(dt);
      if(this.state==='play')this.mission.update(dt);if(this.comboT>0&&(this.comboT-=dt)<=0)this.combo=0;
      if(this.state!=='play'&&(this.overT-=rdt)<=0)this.over();}
    W.update(dt,this.time);
    // idle sparks from wrecked ceilings, alarm pulse
    this.present(dt,rdt);}
  present(dt,rdt){const p=this.player,W=this.world,menu=this.state==='menu';
    if(menu){p.aim.set(Math.sin(p.yaw+.5),-.02,Math.cos(p.yaw+.5));p.update(rdt,rdt,{mx:0,mz:0});}
    this.camera(dt,rdt);p.pose(dt||0);
    const al=this.alarm?.5+.5*Math.sin(performance.now()*.005):0;U.uTint.value.set(lerp(U.uTint.value.x,this.alarm?1+al*.5:1,.1),lerp(U.uTint.value.y,this.alarm?.75-al*.45:1,.1),lerp(U.uTint.value.z,this.alarm?.75-al*.5:1,.1));
    const B=this.bots;B.begin();const near=this.camP.distanceTo(v.set(p.x,p.y+1.2,p.z));if(near>.95||menu||this.finalT>0)B.draw(p.r);
    let n=0;const o=World.O,bl=(x,y,z,r)=>{if(n<40){o.position.set(x,y+.02,z);o.rotation.set(0,0,0);o.scale.set(r,1,r);o.updateMatrix();this.blob.setMatrixAt(n++,o.matrix);}};
    const low=!this.g.q.shadow;if(low)bl(p.x,W.ground(p.x,p.z,.1,p.y+.3),p.z,1.7);
    for(const e of this.enemies){e.draw(dt);if(low)bl(e.x,W.ground(e.x,e.z,.1,e.y+.3),e.z,e.rad*3.6);}this.blob.count=n;this.blob.visible=low;this.blob.instanceMatrix.needsUpdate=true;
    for(let i=this.parts.length-1;i>=0;i--){const b=this.parts[i];b.l-=dt;if(b.l<=0){this.parts.splice(i,1);continue;}if(dt)W.body(b,dt,.16*b.s);const k=b.s*Math.min(1,b.l);m4.compose(v.set(b.x,b.y,b.z),b.q,u.set(k,k,k));const c=.55;B.put(b.n,b.p,m4,c,c,c);if(!b.rest&&dt&&Math.random()<dt*2.5)this.fx.sparks(b.x,b.y,b.z,0,.3,0,1);}
    B.end();this.pickups(dt);
    this.fx.update(dt,rdt,W.vents);
    const s=this.sun;const cx=Math.round((p.x+Math.sin(p.yaw)*6)*4)/4,cz=Math.round((p.z+Math.cos(p.yaw)*6)*4)/4;s.position.set(cx+3.5,20,cz+2.5);s.target.position.set(cx,0,cz);s.target.updateMatrixWorld();
    this.skyG.position.copy(this.cam.position);this.skyG.rotation.y=Math.sin(performance.now()*.00001)*.1;
    const m=this.g.mOut.uniforms;this.hurtA=damp(this.hurtA,p.alive?(p.hp<30&&!menu?.25:0):.8,3,rdt);m.slow.value=this.slowA;m.hurt.value=this.hurtA;m.kick.value=this.kick;m.time.value=performance.now()*.001;
    const hot=this.enemies.some(e=>e.alive&&e.state!=='idle');this.snd.heat=damp(this.snd.heat,menu||this.state==='over'||this.state==='pause'?0:hot?(this.boss?.alive?1:.75):.15,1.5,rdt);this.snd.music();
    if(!menu)this.hud();}
}
const fmt=t=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`,money=n=>n.toLocaleString('en-US')+' cr';
try{window.game=new Game();window.THREE_=THREE;}catch(e){console.error(e);$('boot').textContent='This browser could not start 3D graphics. Turn on hardware acceleration in its settings, or try a recent version of Chrome, Edge or Firefox.';}
