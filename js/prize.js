// A captured ship seen from outside, the moment it starts fighting for you. Used when a ship is taken and when it is held.
//   fetchPrize(op)                       at load: gets the hulls in the background, nothing waits for it
//   G.prize=new Prize(G,{end,name})      later, when the fighting is over. Falls back to nothing if the hulls are not there yet
// end: 'broadside' turns on its old escort and breaks it in two, 'jump' leaves for the next galaxy, 'silence' the enemy fleet goes dark
import * as THREE from '../vendor/three.module.min.js';
import {clamp,rnd} from './util.js';
import {P} from './fx.js';
import {U} from './gfx.js';
import {HULL,BREAKS,loadHull,loadBreaks,hullMesh,Ship} from './breakup.js';
const SUN=new THREE.Vector3(.75,.32,-.55).normalize(),Y=3000,ss=k=>{k=clamp(k,0,1);return k*k*(3-2*k);};
export const hullOf=op=>/^frigate/.test(op?.hull||'')?'escort':/^(carrier|battleship|flagship|crown)/.test(op?.hull||'')?'raider':'machine';
const foeOf=op=>hullOf(op)==='escort'?'raider':'escort';
export function fetchPrize(op){return Promise.all([loadHull(hullOf(op)),loadHull(foeOf(op)),loadBreaks(foeOf(op))]).catch(()=>{});}
export const LONG={broadside:8.6,jump:6.6,silence:8.4};

export class Prize{
  // o.done() when the last picture has been shown
  constructor(G,o={}){this.G=G;this.o=o;this.t=0;this.end=o.end||'broadside';const op=G.op,mine=hullOf(op),foe=foeOf(op);this.ok=!!HULL[mine]&&!!HULL[foe]&&(this.end!=='broadside'||!!BREAKS[foe]);if(!this.ok)return;
    const g=this.group=new THREE.Group();G.scene.add(g);this.pow={value:1};this.len=this.end==='silence'?620:420;const me=this.me=hullMesh(G.g,mine,this.len,this.pow);g.add(me);me.position.set(0,Y,0);
    if(this.end==='broadside'){this.foe=new Ship(G.world,foe,{len:300,at:[30,Y+6,-330],pieces:260,guts:false});G.scene.add(this.foe.group);}
    if(this.end==='silence')this.fleet=[[-260,40,-420,.9],[150,-60,-520,1.2],[520,50,-380,.9],[-560,-30,-700,1.3],[380,120,-820,1.2],[-60,150,-900,1.3]].map(([x,y,z,s],i)=>{const pow={value:1},m=hullMesh(G.g,foe,300*s,pow);m.position.set(x,Y+y,z);m.rotation.y=.25*Math.sin(i*2.3);g.add(m);return{m,pow,off:3+i*.5,dead:false};});
    // engine glow
    this.jets=[-1,1].map(s=>{const m=new THREE.Mesh(new THREE.ConeGeometry(1,1,14,1,true).rotateZ(Math.PI/2).translate(-.5,0,0),new THREE.MeshBasicMaterial({color:new THREE.Color(1.2,2.2,4.5),transparent:true,opacity:.5,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,toneMapped:false,fog:false}));me.add(m);m.position.set(-this.len*.47,0,s*this.len*.03);return m;});
    G.skyY=0;G.world.scene.visible=false;G.cam.far=6000;G.cam.updateProjectionMatrix();G.skyG.ships.visible=false;this.hid=G.player.hidden;G.player.hidden=true;for(const e of G.enemies)e.gone=true;document.body.classList.add('cin');G.space.flash=.6;G.alarm=false;G.cin=(c,rdt)=>this.cam(c,rdt);}
  cam(c){const t=this.t,L=this.len;
    if(this.end==='jump'){const k=ss(t/4.2);c.position.set(-L*.75+k*L*.2,Y+46+k*14,L*.42-k*70);c.lookAt(L*.5+k*200,Y+4,0);c.fov=52+k*16+(t>4.2?Math.min(34,(t-4.2)*60):0);return;}
    if(this.end==='silence'){const k=ss(t/8);c.position.set(L*(.1-.35*k),Y+50+k*80,L*(.26+.34*k));c.lookAt(40-k*40,Y+10-k*6,-330);c.fov=56;return;}
    // broadside: along the deck, then over the shoulder of the ship at its target
    const k=ss(t/2.6),q=ss((t-2.3)/3.4);c.position.set(-L*.62+k*L*.2+q*70,Y+34+q*40+k*8,92+q*70-k*12);c.lookAt(60-q*30,Y+8-q*8,-60-k*60-q*190);c.fov=58-q*8;}
  // a shell from our flank, and where it lands
  salvo(i){const G=this.G,x=rnd(-.3,.34)*this.len,X=30+rnd(-110,110),Yy=Y+6+rnd(-12,12),z=-this.len*.05,Z=-318;G.fx.add(P.FLASH,x,Y+4,z-3,0,0,0,.09,16,9,14,10,5);G.fx.add(P.GLOW,x,Y+4,z,0,0,0,.2,7,1,7,4,1.6);
    (this.fly||=[]).push({t:0,a:[x,Y+4,z],b:[X,Yy,Z]});G.sound('bigGunFar');G.shakeV=Math.max(G.shakeV,.4);}
  update(dt,rdt){if(!this.ok)return;const G=this.G,t=this.t+=rdt,fx=G.fx,me=this.me;fx.zero=true;
    U.uSunD.value.copy(SUN);U.uSunC.value.setRGB(3.1,2.6,2.05);U.uFog.value.w=.00035;G.space.flash=Math.max(0,G.space.flash-rdt*1.4);G.shakeV=Math.max(G.shakeV,.06);
    const burn=this.end==='jump'?1+Math.max(0,t-2)*2.2:1;this.jets.forEach((j,i)=>{const l=this.len*.16*burn*(1+.08*Math.sin(t*50+i));j.scale.set(l,this.len*.016,this.len*.016);});
    if(this.end==='broadside'){me.rotation.y=.5*(1-ss(t/2.8));me.rotation.x=-.05*ss(t/3);
      if(t>2.9&&t<4.7&&(this.n=(this.n||0)-rdt)<0){this.n=.085;this.salvo();}
      for(const s of this.fly||[]){if(s.done)continue;s.t+=rdt*2.3;const k=Math.min(1,s.t),p=s.a.map((a,i)=>a+(s.b[i]-a)*k),d=s.a.map((a,i)=>(s.b[i]-a)*.09);fx.streak(p[0],p[1],p[2],d[0],d[1],d[2],1.1,9,5,1.8,1);if(k>=1){s.done=1;fx.burst(...s.b,rnd(9,17),undefined,.5);this.foe.punch(...s.b,16,14);G.sound('boom',null,.5);}}
      if(t>4.9&&!this.blew){this.blew=1;G.sound('finalBlast');G.shake(1);this.foe.blow(30,Y+6,-330);G.space.flash=.5;for(let i=0;i<5;i++)fx.burst(30+rnd(-120,120),Y+6+rnd(-10,10),-325,rnd(24,50),undefined,.7);}
      this.foe.update(dt||rdt*.4,fx,G);}
    else if(this.end==='jump'){if(t>2)for(let i=0;i<4;i++){const a=rnd(6.28),r=rnd(50,260);fx.add(P.SPARK,rnd(0,900),Y+Math.sin(a)*r,Math.cos(a)*r,-rnd(700,1500)*Math.min(1,(t-2)/2),0,0,rnd(.4,.8),.16,.06,2.5,3.2,5,.8);}if(t>1.8&&!this.w){this.w=1;G.sound('torpWarp');}if(t>4.2){const k=t-4.2;me.scale.x=1+k*k*9;me.position.x=k*k*2600;G.shakeV=Math.max(G.shakeV,.4);if(!this.f&&k>.55){this.f=1;G.space.flash=1;}}}
    else for(const f of this.fleet){if(t>f.off){const k=t-f.off;f.pow.value=k<.7?(Math.random()<.5?.15:1)*(1-k):0;if(!f.dead){f.dead=true;G.sound('lockGo',null,.3);}f.m.rotation.z+=rdt*.035;f.m.rotation.x+=rdt*.02;f.m.position.y-=rdt*3;f.m.position.z-=rdt*k*8;f.m.position.x+=Math.sign(f.m.position.x)*rdt*k*5;}}
    if(t>LONG[this.end]&&!this.over){this.over=true;this.o.done?.();}}
  dispose(){if(!this.ok)return;this.group.removeFromParent();this.group.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});if(this.foe){this.foe.group.removeFromParent();this.foe.dispose?.();}this.G.fx.zero=false;this.G.world.scene.visible=true;this.G.player.hidden=this.hid;U.uSunC.value.setRGB(0,0,0);U.uFog.value.w=.012;if(this.G.cin)this.G.cin=null;document.body.classList.remove('cin');}
}
