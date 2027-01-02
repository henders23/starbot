// The start screen. The robot stands on a torn-off piece of hull while a warship breaks in two behind it, and plates from
// the wreck slam together into the title. Joins the game in a few lines of js/main.js:
//   game.start.open()     called by title(); borrows the game's robots, particles, sun and sky, like the repair yard
//   game.start.close()    gives them back. Call it before showing anything else (begin() and the repair yard already do)
//   game.start.leave(fn)  plays the exit (0.8 s, any key skips), then runs fn
// The menu is whatever buttons are in #menu nav, in order, each with an optional <small> description. The one with class
// `hot` is selected first. A button plays the exit before its own click handler runs, unless it has class `thin`.
import * as THREE from '../vendor/three.module.min.js';
import {clamp,damp,lerp,rnd,pick,smooth,angDiff,seeded} from './util.js';
import {Geo} from './geo.js';
import {U,LightGrid,uber} from './gfx.js';
import {SKIN} from './skins.js';
import {pose} from './robots.js';
import {P} from './fx.js';
import {Ship,loadHull,loadBreaks} from './breakup.js';
import {Title} from './title3d.js';

const $=i=>document.getElementById(i),HP=Math.PI/2,v=new THREE.Vector3(),u=new THREE.Vector3(),w=new THREE.Vector3(),m4=new THREE.Matrix4(),q4=new THREE.Quaternion(),e3=new THREE.Euler(),s3=new THREE.Vector3();
const at=(x,y,z,rx=0,ry=0,rz=0,s=1)=>m4.compose(v.set(x,y,z),q4.setFromEuler(e3.set(rx,ry,rz)),s3.setScalar(s));
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const CSS=`body.start #menu{background:none;justify-content:flex-end;gap:0;padding:0 0 clamp(18px,4vh,44px) 4.5vw;overflow:hidden;pointer-events:none}
body.start #menu>div:first-child{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
body.start #menu::before{content:'';position:absolute;left:0;bottom:0;width:min(760px,70vw);height:64vh;background:radial-gradient(ellipse at 0 100%,#05070af0 0,#05070aa0 40%,#0000 72%)}
body.start #menu nav{position:relative;display:flex;flex-wrap:wrap;gap:0 26px;--r:clamp(27px,calc(45vh/var(--n,9)),44px);width:min(430px,92vw);pointer-events:auto}
body.start #quick{display:contents}body.start #menu nav.two{width:min(700px,60vw);--r:clamp(25px,calc(90vh/var(--n,9)),38px)}body.start #menu nav.two [data-q]:not(.thin){flex:0 0 calc(50% - 13px)}body.start #menu nav.two small{min-height:2.4em}body.start #menu nav button{position:relative;background:none;color:var(--bone);clip-path:none;flex:0 0 100%;padding:0 18px 0 0;min-height:var(--r);font-size:calc(var(--r)*.72);line-height:1.05;text-shadow:0 1px 3px #000,0 0 14px #000;transition:padding .14s ease-out;outline:0;isolation:isolate}
body.start #menu nav button::before{content:'';position:absolute;inset:0;z-index:-1;background:var(--red);clip-path:polygon(0 0,100% 0,100% calc(100% - 13px),calc(100% - 13px) 100%,0 100%);transform:scaleX(0);transform-origin:left;transition:transform .14s ease-out}
body.start #menu nav button small{display:none;margin-top:2px;font-size:16px;color:#1c0700}
body.start #menu nav button.sel{color:#160500;padding:6px 18px 7px 18px;text-shadow:none}body.start #menu nav button.thin:not(.upg){flex:0 0 auto;margin-top:4px;font-size:calc(var(--r)*.6)}body.start #menu nav button.sel::before{transform:none}body.start #menu nav button.sel small{display:block}
body.start #menu nav button:focus-visible.sel::before{box-shadow:none;background:#ff6a3c}
body.start #best{margin-top:6px;font-size:15px;color:#d6d2c7;text-shadow:0 1px 3px #000}body.start #best:empty{display:none}
body.start #menu .keys{display:none;position:fixed;right:4vw;bottom:clamp(18px,4vh,44px);width:min(380px,88vw);background:#0b0f11ee;padding:18px 20px;gap:9px;flex-direction:column;z-index:2}body.start #menu.help .keys{display:flex}
#sHint{position:fixed;right:4vw;bottom:clamp(18px,4vh,44px);z-index:3;font-size:15px;color:#e4dfd2;text-shadow:0 1px 3px #000,0 0 12px #000;display:flex;gap:16px;pointer-events:none}#sHint[hidden],.help~#sHint{display:none}
body.start #menu nav,#sHint{transition:opacity .45s,transform .45s cubic-bezier(.2,.9,.3,1)}body.start.intro #menu nav{opacity:0;transform:translateX(-46px);pointer-events:none}body.start.intro #menu::before{opacity:0}body.start.intro #sHint .m,body.start.going #sHint{opacity:0}#sHint .k{display:none}body.start.intro #sHint .k{display:inline}body.start.intro #sHint .m{display:none}
body.start.going #menu nav{opacity:0;transform:translateX(-70px);transition-duration:.18s}
body.start #view{cursor:crosshair}
body:not(.start) #sHint{display:none}
@media(pointer:coarse){#sHint{display:none}body.start #menu nav button{min-height:44px}}
@media(max-height:640px){body.start #menu nav button small{font-size:15px}}
@media(orientation:portrait){body.start #menu::before{width:100%;height:52vh;background:linear-gradient(0deg,#05070af5 30%,#05070a90 70%,#0000)}#sHint{display:none}}
@media(prefers-reduced-motion:reduce){body.start #menu *,#sHint{transition:none!important}}`;

const BOT=[0,0,0],DECKY=0,LEN=620,TAU=Math.PI*2;
// what happens to the warship, in seconds after it first breaks. Ends with it blowing up and the next one arriving
const SHOW=[[13,S=>S.breakOff('wingL')],[20,S=>S.breakOff('wingR')],[29,S=>S.snap('engine',{keep:'aft',thrust:[-10,3,-3]})],[40,S=>S.blow(0,0,0)]],SHOWEND=54;

export class Start{
  constructor(G){this.G=G;this.on=false;this.first=true;this.ready=false;this.T=0;this.t=0;this.q=[];this.leaving=null;const s=this.scene=new THREE.Scene();s.environment=G.g.envTex;
    this.build();this.title=new Title(G.g,s);this.dom();
    // the warship is big, so the screen does not wait for it
    this.shipP=Promise.all([loadHull('raider'),loadBreaks('raider')]).then(()=>{this.ready=true;if(this.on)this.addShip();}).catch(e=>console.warn('start screen: no warship',e));}

  // ---- scene ----
  build(){const G=this.G,g=new Geo(.8),R=seeded(5),MT=[.45,.55,0],DK=[.7,.5,0],CH=[.95,.3,0],GL=k=>[0,.5,k],col=[0x33393e,0x282d31,0x3b4044,0x2e3032];
    // room light is a small floor plan around the robot; everything beyond it is lit by the sun
    const L=this.grid=new LightGrid(-14,-14,28,28);L.addLight(-3.2,4.6,9,0xf4ece4,2.1);L.addLight(3.6,-1.4,5,0x5a94d0,1.5);L.addLight(-3.4,-2.6,4.5,0xff6a24,1.9);
    // and one lamp for the title, which reads its light from a far corner of the same plan (see place in title3d.js)
    L.addLight(9.2,12.4,9,0xf2f2f4,3.1);L.bake();
    // a piece of some other ship's hull: plates, ribs, torn edges
    const edge=(x,z)=>{const a=Math.atan2(z,x);return 4.3+.8*Math.sin(a*3+1)+.6*Math.sin(a*7)+.35*Math.sin(a*13+2);};
    for(let x=-6;x<=6;x++)for(let z=-6;z<=4;z++){const X=x*1.02+.3,Z=z*1.02,d=Math.hypot(X,Z*1.05),e=edge(X,Z),k=clamp((d-e+1.5)/1.5,0,1);if(d>e||d>1.5&&R()<.05)continue;const t=k*k*.3;
      g.box(X,-.07+(R()-.5)*.02-k*k*.12,Z,1,.1,1,pick2(col,R),MT,{b:.018,rx:(R()-.5)*t*1.6,rz:(R()-.5)*t*1.6,ry:(R()-.5)*t*.4});
      if(R()<.4)for(const[a,b]of[[-.42,-.42],[.42,-.42],[-.42,.42],[.42,.42]])g.cyl(X+a,-.015,Z+b,.022,.022,.02,0xa0a4a6,CH,{s:6});
      if(R()<.16)g.box(X,.0,Z,.62,.05,.34,0x2a2d30,DK,{b:.01,ry:R()<.5?0:HP});}
    for(let x=-4;x<=4;x+=1.35){const l=edge(x,.1)*1.7;g.box(x,-.42,-.3,.16,.5,l,0x35393c,DK,{b:.03});g.box(x,-.68,-.3,.34,.05,l*.97,0x4a4f52,MT,{b:.01});}
    for(let z=-4;z<=3.4;z+=1.9)g.box(.1,-.95,z,8+R()*1.4,.22,.14,0x2c3033,DK,{b:.02});
    const tube=(p,r,c=0x17191b,m=MT)=>g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q=>new THREE.Vector3(...q))),14,r,7),0,0,0,c,m);
    for(let i=0;i<20;i++){const a=i/20*TAU+R()*.25,e=edge(Math.cos(a),Math.sin(a)),c=Math.cos(a),s=Math.sin(a);if(s>.55)continue;tube([[c*(e-1),-.35,s*(e-1)],[c*e,-.4,s*e],[c*(e+.3+R()*.5),-.35+R()*.7,s*(e+.35)],[c*(e+.4+R()*.5),R()*1.2-.3,s*(e+.5)]],.02+R()*.03,pick2([0x1a1c1e,0x6a3a1c,0x4a4e50],R));}
    // ragged plates standing up at the back, and a broken stretch of wall with its lights still on
    for(let i=0;i<9;i++){const a=-2.75+i*.3+R()*.1,e=edge(Math.cos(a),Math.sin(a))-.25;{const sh=new THREE.Shape(),n=7+R()*4|0,wd=.5+R()*.5,ht=.5+R()*.9;sh.moveTo(-wd,-.5);for(let k=0;k<=n;k++)sh.lineTo(-wd+2*wd*k/n+(R()-.5)*.12,ht*(.35+R()*.65)*(k?k<n?1:.5:.4));sh.lineTo(wd,-.5);g.add(new THREE.ExtrudeGeometry(sh,{depth:.05,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:1}),Math.cos(a)*e,0,Math.sin(a)*e,pick2(col,R),MT,-.55+R()*.5,-a-HP+(R()-.5)*.5,(R()-.5)*.3);}}
    g.base=new THREE.Matrix4().makeRotationY(-.35).setPosition(3.1,0,-3);g.box(0,.9,0,2.2,1.9,.22,0x4b5053,MT,{b:.04,t:[.7,1,.2,0]}).box(-.5,1,.14,.12,1.5,.1,0x2c3033,DK,{b:.02}).box(.45,.7,.13,.7,.5,.05,0x23272a,DK,{b:.02}).box(-.05,1.45,.14,.7,.06,.04,0xffb060,GL(5),{b:.01}).cyl(.95,.7,.1,.07,.07,1.5,0x6a3a1c,MT,{s:10});g.base=null;
    for(const[x,z,ry]of[[-1.7,.9,.1],[1.75,1.05,-.15]])g.box(x,.0,z,.9,.03,.07,0xff8a30,GL(2.4),{ry,b:.008});
    const mat=this.mat=uber(G.g.hull,{detail:G.g.q.detail}),d=this.deck=new THREE.Mesh(g.build(),mat);d.castShadow=d.receiveShadow=true;d.frustumCulled=false;this.scene.add(d);
    // loose wreckage drifting between the deck and the battle
    const c=new Geo(.8);{const sh=new THREE.Shape();[[-.9,-.3],[-.2,-.42],[.15,-.36],[.8,-.5],[.95,-.1],[.7,.22],[.3,.2],[.05,.42],[-.45,.3],[-.8,.36],[-.72,.05]].forEach((p,i)=>sh[i?'lineTo':'moveTo'](...p));c.add(new THREE.ExtrudeGeometry(sh,{depth:.06,bevelEnabled:false}),0,0,0,0x4a4e50,MT,.2).box(.1,.05,.1,.9,.07,.07,0x2c3033,DK,{b:.01,ry:.3}).cyl(-.1,-.1,.1,.03,.03,1.3,0x5a3018,MT,{rz:1.1,s:6});}
    const n=G.g.qn==='low'?46:90,D=this.debris=new THREE.InstancedMesh(c.build(),mat,n);D.frustumCulled=false;this.db=[];for(let i=0;i<n;i++){const z=-20-Math.pow(R(),1.3)*260,s=.12+R()*.5+(-z)*.011*(.3+R()),sp=-z*.75+6;this.db.push({x:(R()-.5)*2*sp,y:(R()-.4)*sp*.9,z,s,r:[R()*6,R()*6,R()*6],w:[(R()-.5)*.5,(R()-.5)*.5,(R()-.5)*.5],v:[(R()-.5)*.8,(R()-.5)*.4,R()*.8],lim:sp});}this.scene.add(D);
    // the losers
    const B=G.bots,mk=(n,x,y,z,rx,ry,rz,hide=[])=>{if(!B.k[n])return null;const r=B.make(n);for(const h of hide)r.hide[h]=true;pose(r,{x,y,z,yaw:0,vx:0,vz:0,aim:new THREE.Vector3(0,-.4,1),flail:true,air:true,relaxed:true},0);r.root.rotation.set(rx,ry,rz,'YXZ');r.root.position.set(x,y,z);r.root.updateMatrixWorld(true);r.far=G.g.qn==='low';return r;};
    this.dead=[mk('heavy',2.5,.42,-1.5,-1.35,-.9,.15,['faR','head']),mk('trooper',-2.1,.2,-.9,-HP,1.9,.1,['faL','gun']),mk('hunter',-3.1,.25,-2.2,HP,.4,-.2,['head','thL','shL','ftL','gun']),mk('trooper',1.5,.22,1.15,HP,-1.9,.1,['head','faR','gun'])].filter(Boolean);
    this.adrift=[mk('reaper',-5,3,-12,1,.4,.6,['faL']),mk('trooper',6.5,4.6,-14,.3,1,2,['thR','shR','gun']),mk('crusher',8,1,-26,2,.6,1,['head'])].filter(Boolean);}

  addShip(){if(this.ship)return;const S=this.ship=new Ship({scene:this.scene,gfx:this.G.g},'raider',{len:LEN}),g=S.group;S.S.update(0);for(const q of S.sets)q.S.tex.needsUpdate=true;
    g.position.set(40,118,-640);g.rotation.set(.1,-.62,.12,'YXZ');this.home=g.position.clone();this.away=0;g.updateMatrixWorld(true);
    // the ship thinks in its own space: turn its explosions and fires into ours
    const fx=this.G.fx,X=(x,y,z)=>v.set(x,y,z).applyMatrix4(g.matrixWorld),D=(x,y,z)=>u.set(x,y,z).transformDirection(g.matrixWorld).multiplyScalar(Math.hypot(x,y,z));
    this.sfx={add:(t,x,y,z,a,b,c,l,s0,s1,...r)=>{X(x,y,z);D(a,b,c);return fx.add(t,v.x,v.y,v.z,u.x,u.y,u.z,l,s0*1.5,s1*1.5,...r);}};
    this.sG={cam:{position:new THREE.Vector3()},space:{blast:(x,y,z,r)=>{X(x,y,z);this.boom(v.x,v.y,v.z,r);}}};this.prime();}
  // build the ship's shaders and upload it now, not in the middle of the show
  prime(){const S=this.ship,g=this.G.g,L=[];S.group.traverse(o=>{if(!o.visible){o.visible=true;L.push(o);}});this.scene.updateMatrixWorld(true);if(this.on){g.r.setRenderTarget(g.main);g.r.render(this.scene,g.cam);}for(const o of L)o.visible=false;}
  // put a broken ship back together, for the next one to arrive
  renew(){const S=this.ship,B=S.root;S.bodies=[B];for(const k in S.body)S.body[k]=B;S.q.length=S.fires.length=0;S.end=null;S.opened=false;
    for(const s of S.sets){const rest=s===S.gut.rest;if(s.mesh&&s.mesh!==S.mesh)s.mesh.visible=false;s.S.loose.length=0;for(const b of s.S.b){b.body=B;b.free=null;b.heat=0;b.sc=rest?0:1;s.S.write(b);}s.S.tex.needsUpdate=true;}}
  boom(x,y,z,r){const fx=this.G.fx;fx.burst(x,y,z,r,undefined,this.G.g.qn==='low'?.45:.8);this.glare=Math.min(1.6,(this.glare||0)+r*.011);if(r>40)this.shake(.3);}
  shake(k){if(!calm)this.sh=Math.min(1,(this.sh||0)+k);}

  // ---- showing and hiding ----
  open(){const G=this.G,was=this.on;this.on=true;this.back=[...Object.values(G.bots.k).flatMap(k=>k.list),G.fx.mesh,G.fx.dec,...G.fx.lights,G.sun,G.sun.target,G.skyG];this.scene.add(...this.back);G.garage?.gear.move(this.scene);G.fx.clear();this.grid.use();
    if(!was){this.keep={tint:U.uTint.value.clone(),amb:U.uAmb.value.clone(),fog:U.uFog.value.clone(),sun:G.sun.intensity,zero:G.fx.zero,far:G.cam.far,sunD:U.uSunD.value.clone(),sunC:U.uSunC.value.clone(),ships:G.skyG.ships?.visible};if(SKIN.hero){this.keep.dmg=SKIN.hero.u.uDmg.value;this.keep.pl=Float32Array.from(SKIN.hero.u.uPl.value);}}
    U.uAmb.value.set(.035,.042,.055);U.uFog.value.set(.004,.005,.008,.0002);SUN.set(-.53,.32,-.78).normalize();U.uSunD.value.copy(SUN);U.uSunC.value.setRGB(3.1,2.6,2.05);G.sun.intensity=10;G.sun.color.setRGB(1,.84,.66);G.fx.zero=true;G.cam.far=3000;if(G.skyG.ships)G.skyG.ships.visible=true;if(SKIN.hero){SKIN.hero.u.uDmg.value=.16;SKIN.hero.u.uPl.value.fill(0);}
    const r=this.r=this.r||G.bots.make('hero');for(const q in r.o){const k=/^([gxb])(\d)[LR]$/.exec(q);r.hide[q]=!!k&&k[2]!=='2';}this.st={x:0,y:DECKY,z:0,yaw:-.28,vx:0,vz:0,aim:new THREE.Vector3(-.3,0,1).normalize(),relaxed:false};
    document.body.classList.add('start');$('menu').classList.remove('help');document.body.classList.remove('going');this.leaving=null;this.fire=0;this.spin=0;this.glare=0;this.sh=0;this.q.length=0;
    if(this.ready&&!this.ship)this.addShip();if(this.ship)this.renew();this.broke=-1;this.step=0;this.away=0;
    this.t=0;this.intro=this.first&&!calm;this.first=false;if(this.intro){document.body.classList.add('intro');this.wait=0;}else{this.T=9;this.title.snap();this.breakAt=calm?1e9:5;document.body.classList.remove('intro');}
    if(this.intro){this.T=0;this.title.snap();for(const s of this.title.b){s.b.sc=0;this.title.put(s);}this.breakAt=2;}
    this.buttons();this.view(0);this.sel=-1;this.select(Math.max(0,this.list().findIndex(b=>b.classList.contains('hot'))),!this.intro);}
  close(){if(!this.on)return;this.on=false;const G=this.G,K=this.keep;G.scene.add(...this.back);G.garage?.gear.move(G.scene);G.fx.clear();G.world?.grid.use();U.uTint.value.copy(K.tint);U.uAmb.value.copy(K.amb);U.uFog.value.copy(K.fog);U.uSunD.value.copy(K.sunD);U.uSunC.value.copy(K.sunC);G.sun.intensity=K.sun;G.sun.color.set(0xffffff);G.fx.zero=K.zero;G.cam.far=K.far;if(G.skyG.ships)G.skyG.ships.visible=K.ships;if(K.pl){SKIN.hero.u.uDmg.value=K.dmg;SKIN.hero.u.uPl.value.set(K.pl);}
    G.skyG.rotation.set(0,0,0);G.camP.set(0,0,0);G.cam.up.set(0,1,0);G.g.mOut.uniforms.fade.value=1;G.shakeV=0;this.fire=0;document.body.classList.remove('start','intro','going');$('menu').classList.remove('help');}
  refresh(){this.scene.traverse(o=>{if(o.material?.isMeshStandardMaterial)o.material.needsUpdate=true;});}
  leave(fn){if(!this.on||this.leaving){fn?.();return;}this.leaving={t:0,fn,d:calm?.05:.8};document.body.classList.add('going');this.title.burst();this.shake(1);this.G.sound('boom',null,1.3);const p=this.title.aim();for(let i=0;i<5;i++){const a=this.title.aim();this.G.fx.burst(a.x,a.y,a.z,rnd(.7,1.5),undefined,.5);}this.G.fx.light(p.x,p.y,p.z+2,0xffa050,160,.6,16);}
  done(){const f=this.leaving;if(!f||f.ran)return;f.ran=true;f.fn?.();
    // the button may still be loading something: put the title back if nothing took over
    setTimeout(()=>{if(this.on&&this.leaving===f){this.leaving=null;document.body.classList.remove('going');this.title.assemble(u.set(20,20,-120));}},900);}

  // ---- menu ----
  dom(){const s=document.createElement('style');s.textContent=CSS;document.head.append(s);const M=$('menu'),nav=this.nav=M.querySelector('nav');
    const h=document.createElement('div');h.id='sHint';h.innerHTML='<span class="k">Press any key</span><span class="m"><kbd>↑</kbd><kbd>↓</kbd>Choose</span><span class="m"><kbd>Enter</kbd>Go</span><span class="m"><kbd>F</kbd>Fire</span>';h.hidden=true;M.after(h);this.hint=h;
    const b=document.createElement('button');b.id='bKeys';b.className='thin';b.textContent='Controls';$('bOpt').after(b);b.onclick=()=>M.classList.toggle('help');
    nav.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!this.on)return;if(b!==$('bKeys'))M.classList.remove('help');if(this.pass===b){this.pass=null;return;}if(this.leaving||this.intro){e.stopImmediatePropagation();e.preventDefault();return;}if(b.classList.contains('thin')||'stay'in b.dataset)return;/* data-stay: a button that only changes the menu */e.stopImmediatePropagation();this.G.snd.start();this.leave(()=>{this.pass=b;b.click();this.pass=null;});},true);
    nav.addEventListener('pointermove',e=>{const b=e.target.closest('button');if(b&&this.on){const i=this.list().indexOf(b);if(i!==this.sel)this.select(i);}});nav.addEventListener('focusin',e=>{const i=this.list().indexOf(e.target);if(i>=0&&i!==this.sel)this.select(i);});
    const free=()=>this.on&&!M.hidden&&$('opts').hidden;
    addEventListener('keydown',e=>{if(!this.on||M.hidden)return;if(!$('opts').hidden){if(e.code==='Escape')$('optX').click();return;}if(e.ctrlKey||e.metaKey||e.altKey)return;
      if(this.leaving){if(!e.repeat)this.done();return;}if(this.intro){if(!e.repeat&&this.t>.3&&!/^(Shift|Tab)/.test(e.code)){e.preventDefault();this.skip();}return;}
      const n=this.list().length,k=e.code;if(k==='ArrowDown'||k==='ArrowRight'||k==='KeyS'){e.preventDefault();this.select((this.sel+1)%n);}else if(k==='ArrowUp'||k==='ArrowLeft'||k==='KeyW'){e.preventDefault();this.select((this.sel+n-1)%n);}else if(k==='Home'||k==='End'){e.preventDefault();this.select(k==='Home'?0:n-1);}
      else if(k==='Escape')M.classList.remove('help');else if(k==='KeyF'&&!e.repeat){this.G.snd.start();this.trigger=true;this.at=null;}else if((k==='Enter'||k==='NumpadEnter')&&!this.list().includes(document.activeElement)){e.preventDefault();this.list()[this.sel]?.click();}});
    addEventListener('keyup',e=>{if(e.code==='KeyF')this.trigger=false;});addEventListener('blur',()=>{this.trigger=false;});
    const V=$('view'),pt=e=>{this.at=this.ray(e.clientX,e.clientY);};V.addEventListener('pointerdown',e=>{if(!free())return;if(this.leaving)return this.done();if(this.intro)return this.skip();this.G.snd.start();this.trigger=true;pt(e);});
    addEventListener('pointermove',e=>{if(!this.on)return;if(e.pointerType==='mouse'){this.px=e.clientX/innerWidth*2-1;this.py=e.clientY/innerHeight*2-1;}if(this.trigger&&this.at)pt(e);});for(const k of['pointerup','pointercancel'])addEventListener(k,()=>{if(this.at)this.trigger=false;});this.px=this.py=0;}
  list(){return[...this.nav.querySelectorAll('button')].filter(b=>!b.closest('[hidden]'));}
  buttons(){this.hint.hidden=false;this.nav.style.setProperty('--n',this.list().filter(b=>!b.classList.contains('thin')||b.classList.contains('upg')).length+2);}
  select(i,focus=true){const L=this.list(),b=L[i];if(!b)return;if(this.sel>=0&&this.sel!==i){this.nudge=1;this.G.sound('key',null,.5);}this.sel=i;L.forEach((x,k)=>x.classList.toggle('sel',k===i));if(focus)b.focus({preventScroll:true});}
  skip(){if(!this.intro)return;this.T=Math.max(this.T,4.6);if(this.broke<0)this.split();this.title.snap();this.title.thump(1.6);this.shake(.5);this.ends();}
  ends(){this.intro=false;document.body.classList.remove('intro');this.select(this.sel);}
  // where a click on the scene points: the plane of the title
  ray(x,y){const c=this.G.cam;v.set(x/innerWidth*2-1,1-y/innerHeight*2,.5).unproject(c).sub(c.position).normalize();return c.position.clone().addScaledVector(v,this.D/Math.max(.2,-v.z));}

  // ---- every frame ----
  split(){if(this.broke>=0)return;this.broke=0;this.step=0;if(this.ship){this.ship.snap('reactor',{keep:'aft',thrust:[9,2,-2]});v.set(-.04*LEN,0,0).applyMatrix4(this.ship.group.matrixWorld);}else v.set(20,80,-500);this.mid=v.clone();const b=v.clone();this.boom(b.x,b.y,b.z,95);this.G.fx.add(P.GLOW,b.x,b.y,b.z,0,0,0,.5,140,420,7,4.6,2.4);this.G.fx.add(P.RING,b.x,b.y,b.z,0,0,0,1.5,30,330,4,2.2,1,.8);this.glare=2.4;this.shake(.6);}
  tick(rdt){const G=this.G,fx=G.fx,dt=rdt;this.t+=dt;this.T+=dt;const T=this.T,S=this.ship;
    // the intro waits for the ship, up to a point
    if(this.intro&&!S&&T>1.9&&this.t<7)this.T=1.9;
    if(this.broke<0&&T>this.breakAt)this.split();
    if(this.intro){if(T>2.15&&!this.asm){this.asm=true;this.title.assemble(this.mid||u.set(20,80,-500),.05);}if(T>2.5&&this.title.settled){this.asm=false;this.title.thump(1.5);this.shake(.8);this.ends();}}
    // the show goes on behind the menu
    if(this.broke>=0){this.broke+=dt;if(S){while(this.step<SHOW.length&&this.broke>SHOW[this.step][0]){SHOW[this.step++][1](S);}if(this.broke>SHOWEND){this.renew();this.away=1;this.broke=-1;this.step=0;this.breakAt=this.T+9;}}}
    if(S){if(this.away>0){this.away=Math.max(0,this.away-dt*1.5);const k=this.away**3;S.group.position.copy(this.home).add(v.set(-2600*k,0,0).applyQuaternion(S.group.quaternion));S.group.scale.set(1+k*3,1,1);if(!this.away){v.copy(this.home);fx.add(P.GLOW,v.x,v.y,v.z,0,0,0,.35,200,420,2,3.4,6);fx.add(P.RING,v.x,v.y,v.z,0,0,0,1,60,380,1.5,2.6,5,.6);this.glare=Math.max(this.glare,.7);}}
      S.group.updateMatrixWorld();S.group.worldToLocal(this.sG.cam.position.copy(G.cam.position).lerp(S.group.position,.72));S.update(dt,this.sfx,this.sG);}
    this.battle(dt);this.glare=Math.max(0,this.glare-this.glare*dt*2.2-dt*.05);
    const dark=this.intro?smooth(1.7,2.3,T)*.82+.18:1,g=this.glare,t=U.uTint.value;t.set(dark+g*.9,dark+g*.52,dark+g*.22);if(U.uTime)U.uTime.value=this.t;
    // robot: breathing, looking about, glancing at the menu when the choice changes, guns on whatever you point at
    const r=this.r,st=this.st;this.nudge=Math.max(0,(this.nudge||0)-dt*.8);const on=this.trigger&&!this.leaving&&!this.intro;let to=-.28,ax=-.3,ay=-.02+.03*Math.sin(this.t*.7),az=1;this.heat=damp(this.heat||0,on?1:0,on?9:3,dt);
    if(on||this.heat>.35){const p=this.tgt||(this.tgt=new THREE.Vector3());if(on)p.copy(this.at||this.sweep());v.copy(p).sub(u.set(0,1.45,0)).normalize();ax=v.x;ay=v.y;az=v.z;to=Math.atan2(ax,az);}
    st.yaw+=angDiff(to,st.yaw)*(1-Math.exp(-7*dt));st.aim.lerp(v.set(ax,ay,az).normalize(),1-Math.exp(-10*dt)).normalize();st.recoil=this.firing?rnd(.2,.5):0;st.crouch=this.heat*.25;this.spin=damp(this.spin,on?34:0,on?6:1.5,dt);this.sa=(this.sa||0)+this.spin*dt;for(const n of['L','R'])if(r.o['b2'+n])r.o['b2'+n].rotation.y=this.sa;
    const B=G.bots;B.begin();pose(r,st,dt);r.o.head.rotation.y+=(1-this.heat)*(.22*Math.sin(this.t*.43)-.45*smooth(0,.6,this.nudge));r.root.updateMatrixWorld(true);B.draw(r);G.garage?.gear.draw(r,true);this.gun(dt,on);
    for(const d of this.dead){B.draw(d);if(Math.random()<dt*.5){const o=d.o.torso.matrixWorld.elements;fx.sparks(o[12],o[13]+.2,o[14],0,.5,0,7,[.6,.85,1],3);}}
    this.adrift.forEach((d,i)=>{d.root.rotation.x+=dt*(.12+i*.05);d.root.rotation.z+=dt*(.09-i*.06);d.root.position.y+=Math.sin(this.t*.2+i)*dt*.05;B.draw(d);});B.end();
    this.db.forEach((d,i)=>{d.x+=d.v[0]*dt;d.y+=d.v[1]*dt;d.z+=d.v[2]*dt;if(Math.abs(d.x)>d.lim)d.v[0]*=-1,d.x=clamp(d.x,-d.lim,d.lim);if(d.z>-14)d.z=-240;for(let k=0;k<3;k++)d.r[k]+=d.w[k]*dt;this.debris.setMatrixAt(i,at(d.x,d.y,d.z,d.r[0],d.r[1],d.r[2],d.s));});this.debris.instanceMatrix.needsUpdate=true;
    this.title.update(dt,p=>{fx.sparks(p.x,p.y,p.z,0,.2,.6,7,[1,.6,.25],5);this.shake(.045);if(Math.random()<.35)G.sound('clank',null,.5);if(Math.random()<.3)fx.light(p.x,p.y,p.z+.8,0xffa050,30,.2,7);});
    if(this.leaving){const L=this.leaving;L.t+=dt;if(L.t>L.d)this.done();if(!this.on)return;}
    this.view(dt);fx.update(dt,rdt,[]);
    G.sun.position.set(-13.5,8,-9);G.sun.target.position.set(0,.5,0);G.sun.target.updateMatrixWorld();G.skyG.position.copy(G.cam.position);G.skyG.rotation.y=1.565;
    const m=G.g.mOut.uniforms,lt=this.leaving?this.leaving.t/this.leaving.d:0;m.slow.value=0;m.hurt.value=0;m.kick.value=this.sh*.5+lt*2;m.time.value=this.t;m.fade.value=(this.intro?smooth(.1,.8,this.t):1)*(1+Math.max(0,this.glare-1.3)*.5)*(1+Math.max(0,lt-.45)**2*40);
    G.snd.calm=false;G.snd.heat=damp(G.snd.heat,0,1.5,rdt);G.snd.music();}
  // idle fire with no pointer: rake across the title
  sweep(){const k=(this.t*.34)%1,L=this.title;return L.at(.5-.47*Math.cos(k*TAU),.5+.36*Math.sin(k*TAU*2));}
  gun(dt,on){const G=this.G,fx=G.fx;this.firing=on&&this.spin>20;if(!this.firing)return;this.cd=(this.cd||0)-dt;let n=0;while(this.cd<=0&&n++<3){this.cd+=.045;const sd=(this.sd^=1)?'L':'R',o=this.r.o['g2'+sd];if(!o)return;const a=v.set(0,-.95,.03).applyMatrix4(o.matrixWorld).clone(),p=this.tgt.clone().add(u.set(rnd(-.18,.18),rnd(-.18,.18),0)),d=p.clone().sub(a),l=d.length();d.multiplyScalar(1/l);
      fx.muzzle(a.x,a.y,a.z,d.x,d.y,d.z,.55);fx.streak((a.x+p.x)/2,(a.y+p.y)/2,(a.z+p.z)/2,d.x*l*.6,d.y*l*.6,d.z*l*.6,.022,14,8,3);if(Math.random()<.4)fx.light(a.x,a.y,a.z+.2,0xffb060,22,.06,6);
      const h=this.title.aim(p);if(h.distanceTo(p)<.55){this.title.hit(p,.42*this.scale,3.4);fx.sparks(p.x,p.y,p.z,0,.1,.8,4,[1,.65,.25],6);}}this.shake(dt*1.1);if(Math.random()<dt*16)G.sound('rotary');}
  // guns going off all over the sky
  battle(dt){const fx=this.G.fx,low=this.G.g.qn==='low',F=this.fl||(this.fl=[0,1,2,3].slice(0,low?2:4).map(i=>({a:i*1.7,t:rnd(4)})));
    if(Math.random()<dt*(low?5:9)){const a=u.set(rnd(-420,-240),rnd(-60,160),rnd(-420,-300)),S=this.ship,b=w.set(rnd(-.4,.4)*LEN,rnd(-12,22),rnd(-30,30));S?b.applyMatrix4(S.group.matrixWorld):b.set(rnd(0,200),rnd(60,160),-600);const red=Math.random()<.4;if(red){v.copy(a);a.copy(b);b.copy(v);}const d=b.clone().sub(a),l=d.length(),sp=520;d.multiplyScalar(sp/l);const T=l/sp;for(let i=0;i<3;i++){const k=i*.05;this.q.push({t:k,f:()=>fx.add(P.SPARK,a0.x,a0.y,a0.z,d.x,d.y,d.z,T,.55,.55,red?14:4,red?3:8,red?1:14)});}const a0=a.clone(),b0=b.clone();if(!red&&!this.away)this.q.push({t:T,f:()=>{fx.add(P.GLOW,b0.x,b0.y,b0.z,0,0,0,.25,6,16,9,5,2);if(Math.random()<.22)this.boom(b0.x,b0.y,b0.z,rnd(8,15));}});}
    if(Math.random()<dt*1.6){const x=rnd(-330,330),y=rnd(-40,220),z=rnd(-800,-500);fx.add(P.GLOW,x,y,z,0,0,0,rnd(.15,.5),5,rnd(14,34),8,4.4,1.8);}
    // fighters
    for(const f of F){f.t-=dt;if(f.t<0){f.t=rnd(3,6);const s=pick([-1,1]);f.p=new THREE.Vector3(-s*rnd(60,110),rnd(-6,40),rnd(-150,-70));f.v=new THREE.Vector3(s*rnd(55,90),rnd(-8,10),rnd(-16,20));f.c=pick([[3,6,12],[12,4,1]]);}if(!f.p)continue;f.v.y+=Math.sin(this.t*1.3+f.a)*14*dt;f.p.addScaledVector(f.v,dt);v.copy(f.v).normalize();for(const[l,s,k]of[[26,.16,.25],[12,.26,.6],[4,.4,1.2]])fx.streak(f.p.x-v.x*l/2,f.p.y-v.y*l/2,f.p.z-v.z*l/2,v.x*l,v.y*l,v.z*l,s,f.c[0]*k,f.c[1]*k,f.c[2]*k);if(Math.random()<dt*3)for(let i=0;i<4;i++)this.q.push({t:i*.07,f:()=>{v.copy(f.v).normalize();fx.add(P.SPARK,f.p.x,f.p.y,f.p.z,v.x*260,v.y*260,v.z*260,.7,.14,.14,...f.c);}});}
    // embers crossing close to the lens
    if(Math.random()<dt*(low?6:14))fx.add(P.GLOW,rnd(-4,4),rnd(-.5,3),rnd(-5,1.2),rnd(.3,1.4),rnd(.05,.5),rnd(.1,.6),rnd(1.5,3.5),.016,.006,14,6,1.8,1,0,0);
    for(let i=this.q.length-1;i>=0;i--)if((this.q[i].t-=dt)<=0)this.q.splice(i,1)[0].f();}
  // ---- camera, and the title hung in front of it ----
  view(dt){const c=this.G.cam,asp=innerWidth/innerHeight,tall=asp<1,T=this.T,f=tall?50:36,hh=Math.tan(f*Math.PI/360);this.sh=Math.max(0,(this.sh||0)-dt*1.5);
    // wide shot: robot on the right, title and menu on the left. Narrow screens stack them
    const d=tall?5.6:4.9,ox=tall?0:-Math.min(1.35,hh*d*asp*.43),oy=tall?.62:0;u.set(ox,.95+oy*.3,d);w.set(ox,tall?.75:1.28,0);
    c.fov=f;c.up.set(0,1,0);c.position.copy(u);c.lookAt(w);c.updateProjectionMatrix();c.updateMatrixWorld();
    const Z=this.D=8.6,H=hh*Z,W=H*asp,L=this.title,s=this.scale=tall?Math.min(W*1.8/L.w,H*.62/L.h):Math.min(W*.98/L.w,H*.94/L.h);m4.compose(v.set(-W*(tall?.9:.91),H*(tall?.9:.88),-Z),q4.setFromEuler(e3.set(-.03,tall?0:.13,0)),s3.setScalar(s));L.place(m4.premultiply(c.matrixWorld));
    // the opening shot: the robot's face in the dark, then back out as the ship goes up
    const k=this.intro||T<3.4?1-smooth(1.95,3.3,T):0;if(k>0){const h=this.r?.o.head.matrixWorld.elements;if(h){const q=Math.min(1,T/2);v.set(h[12]-.42+q*.1,h[13]+.02,h[14]+1.15-q*.16);u.lerp(v,k);v.set(h[12],h[13]+.06,h[14]);w.lerp(v,k);}c.fov=lerp(f,30,k);}
    const t=this.t,m=calm?0:1,a=this.sh*this.sh*m;this.mx=damp(this.mx||0,this.px,3,dt);this.my=damp(this.my||0,this.py,3,dt);const lv=this.leaving?(this.leaving.t/this.leaving.d)**2*1.5:0;
    c.position.copy(u);c.position.x+=(Math.sin(t*.21)*.16+this.mx*.13)*m*(1-k)+Math.sin(t*61)*a*.05;c.position.y+=(Math.sin(t*.29)*.05-this.my*.05)*m*(1-k)+Math.sin(t*73)*a*.05;c.position.z-=lv;c.lookAt(w);c.rotateZ(Math.sin(t*.17)*.006*m+Math.sin(t*47)*a*.02);c.updateProjectionMatrix();c.updateMatrixWorld();}
  draw(){this.G.g.render(this.scene,[]);}
}
const SUN=new THREE.Vector3(),pick2=(a,R)=>a[R()*a.length|0];
