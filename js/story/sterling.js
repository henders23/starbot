// Sterling: the same model as you, off the same bench, polished. It walks into a mission once in each act, fights the way you do,
// and leaves when it has had enough. The fourth time, on the Crown of Scrap, it stays. When it comes is decided in index.js.
//   ready(G)  build the robot before it is needed     room(G)  somewhere ahead to land, or null
//   enter(G,k,at)  k is f1, f2 or f3                  duel(G,done)  the last fight, in three stages
import * as THREE from '../../vendor/three.module.min.js';
import {Enemy,TYPE} from '../actors.js';
import {addKind,KIND,muzzle} from '../robots.js';
import {SKIN} from '../skins.js';
import {uber} from '../gfx.js';
import {P} from '../fx.js';
import {clamp,damp,rnd,pick,angDiff} from '../util.js';
import {FIGHT} from './script.js';
const v=new THREE.Vector3(),A=new THREE.Vector3();
// how it looks each time: how bright the metal is, how worn it starts, and which armour plates are already gone
const LOOK={f1:[[1,1,1],0,[]],f2:[[.86,.87,.9],.3,[3,6]],f3:[[.44,.4,.37],.6,[2,3,5,6]],f4:[[.62,.58,.54],.35,[3,6]]};
// what it can do. Every attack shows itself first: a beam, a ring on the floor, or a raised gun
const KIT={f1:['smg','smg','nade','shock'],f2:['shotgun','shotgun','rail','nade','shock'],f3:['rotary','rocket','rail','call','shock'],
  f4:[['smg','smg','nade','shock'],['shotgun','rail','rail','nade','shock'],['rotary','rocket','shotgun','rail','call','shock']]};
const HPS={f1:2000,f2:2600,f3:3200,f4:5700},PAY={f1:250,f2:400,f3:600,f4:1000},NO={smg:0,shotgun:1,rotary:2,rocket:3,rail:4};
TYPE.sterling={hp:1,sp:5.4,rad:.42,h:2.05,far:11,near:6.5,dmg:7,cool:[.5,1],wind:.5,spread:.045,v:30,pts:9000,col:[.7,.85,1],twin:1,slam:17,boss:'Sterling'};
addKind('sterling',()=>{const d=KIND.hero();d.hero=true;return d;},2,1.08);
// polished silver, made from your own paint
function metal(G){if(SKIN.sterling)return;const H=SKIN.hero,src=H.mat.map.image,n=Math.min(1024,src.width),c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(src,0,0,n,n);const d=x.getImageData(0,0,n,n),a=d.data;
  for(let i=0;i<a.length;i+=4){const q=Math.min(240,52+(a[i]*.3+a[i+1]*.5+a[i+2]*.2)*.95);a[i]=q*.95;a[i+1]=q*.99;a[i+2]=q*1.04;}x.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.flipY=false;t.anisotropy=4;t.colorSpace=THREE.SRGBColorSpace;
  const u={uDmg:{value:0},uPl:{value:new Float32Array(8)},uRim:{value:new THREE.Vector4(.62,.6,.58,.16)}};SKIN.sterling={...H,u,mat:uber({map:t,rough:H.mat.roughnessMap,normal:H.mat.normalMap},{rim:true,skin:7,u,mat:{vertexColors:false,userData:{u}}})};}
// film: only the model, for the intro movie
export function ready(G,film){metal(G);G.bots.kind('sterling');if(!film)G.ui.bossScan('sterling',[]);}
export function room(G){const W=G.world,p=G.player;for(let i=0;i<24;i++){const a=p.yaw+(i%2?1:-1)*i*.06,d=8.5-i*.12,x=p.x+Math.sin(a)*d,z=p.z+Math.cos(a)*d,m=W.roomAt(x,z);if(m&&(m.h||9)>3.4&&W.free(x,z)&&(i>11||[[1.6,0],[-1.6,0],[0,1.6],[0,-1.6]].every(([a,b])=>W.free(x+a,z+b)))&&W.sees(p,p.y+1.4,{x,z},p.y+1.4))return[x,z];}return null;}

export class Sterling extends Enemy{
  constructor(G,k,x,z){super(G,'sterling',x,z,{drop:Math.min(14,(G.world.roomAt(x,z)?.h||12)-1.5)});this.k=k;this.last=k==='f4';this.stage=0;this.set=this.last?KIT.f4[0]:KIT[k];this.hp=this.max=HPS[k]*G.diff.hp;
    // craft: Game.kill hands it back to down(), which decides whether it really dies. big: it gets the boss music
    Object.assign(this,{craft:true,boss:true,big:true,half:true,limb:null,hs:null,parts:{},aims:[],eye:[5,7.5,10],title:FIGHT[k].title,y:G.player.y+this.y,yaw:Math.atan2(G.player.x-x,G.player.z-z),cd:1.2,act:null,dv:0,dcd:1.5,life:0,mids:0,quick:1,sayT:0});
    const L=LOOK[k],u=SKIN.sterling.u;this.r.tint=this.tint=L[0];this.r.gun=0;this.guns(0);u.uPl.value.fill(0);for(const i of L[2])u.uPl.value[i]=1;}
  guns(i){this.r.gun=i;for(const q of this.r.k.names){const m=/^([gxb])(\d)[LR]$/.exec(q);if(m)this.r.hide[q]=+m[2]!==i;}}
  blastHurt(d,x,y,z,ix,iy,iz){this.hurt(d*.5,ix,iy,iz);}
  hurt(d,ix=0,iy=0,iz=0,head){if(!this.alive||this.drop||this.G.finalT>0)return;const u=SKIN.sterling.u.uPl.value,was=this.hp/this.max;d=Math.min(d*(head?1.5:1)*(this.dv>0?.4:1),this.max*.09);this.hp-=d;this.r.flash=1;this.vx+=ix*.05;this.vz+=iz*.05;
    const k=this.hp/this.max;for(const[q,i]of[[.8,1],[.6,4],[.42,7]])if(was>q&&k<=q&&!u[i]){u[i]=1;this.G.fx.sparks(this.x,this.cy,this.z,ix*.02,.6,iz*.02,26,[1,.8,.5],8);this.G.sound('limbOff',this,.9);this.G.world.chunk?.(this.x,this.cy,this.z,rnd(-3,3),5,rnd(-3,3),.3,0xb8bcc2,0);}
    if(this.last){const s=k<=1/3?2:k<=2/3?1:0;if(s>this.stage)this.up(s);}else if(k<=.25){this.leave(true);return;}
    if(!this.last&&this.mids<2&&k<[.74,.48][this.mids])this.G.story.tell([this.line('mid',this.mids++)]);if(this.hp<=0)this.G.kill(this,ix,iy,iz,'gun');}
  line(part,i){return this.G.story.part(this.k,part)[i];}
  // the last fight gets angrier twice
  up(s){const G=this.G;this.stage=s;this.hp=this.max*(1-s/3);this.set=KIT.f4[s];this.quick=1+s*.2;this.act=null;this.cd=1.6;this.stun=.9;this.guns(0);G.freeze(.12,true);G.shake(.7);G.sound('slam',this,1.3);G.fx.blast(this.x,this.cy,this.z,2.6,[.5,.75,1]);G.fx.add(P.RING,this.x,this.y+.2,this.z,0,0,0,.6,.5,10,2,3,4,1);G.story.tell(this.k,['','two','three'][s]);
    if(s===2){this.r.hide.cap=true;this.tint=[.5,.42,.38];}for(const q of['hp','ammo'])G.drop(this.x+rnd(-2,2),this.z+rnd(-2,2),q,.5);this.leap(0);}
  // killed: the first three times it only says so
  down(how){const G=this.G;if(!this.last){this.leave(true);return;}this.craft=false;G.orders.clear();G.kill(this,0,6,0,'gun');G.stats.bounty=(G.stats.bounty||0)+PAY.f4;this.eye=[0,0,0];G.enemies.forEach((e,i)=>{if(e!==this&&e.alive)G.dly.push({t:.5+i*.15,f:()=>e.alive&&G.kill(e,rnd(-4,4),5,rnd(-4,4),'hack')});});this.fell=0;G.story.teller.stop();}
  // up and out, through the roof
  leave(beaten){if(this.away||!this.alive)return;const G=this.G;this.away=.01;this.alive=false;this.act=null;this.tilt=0;this.hp=Math.max(1,this.hp);this.guns(0);G.story.tell([...G.story.part(this.k,'go'),...G.story.part(this.k,'kiln')]);G.story.done(this.k,beaten);
    if(beaten){G.photos.want(14,'Sterling, leaving',.5);G.stats.bounty=(G.stats.bounty||0)+PAY[this.k];for(const q of['hp','ammo','ammo'])G.drop(this.x+rnd(-1.5,1.5),this.z+rnd(-1.5,1.5),q,.5);G.slowT=Math.max(G.slowT||0,.5);}}
  // dive to one side: -1, 1, or 0 for backwards
  leap(s){const p=this.G.player,dx=p.x-this.x,dz=p.z-this.z,l=Math.hypot(dx,dz)||1;let x=s?-dz/l*s:-dx/l,z=s?dx/l*s:-dz/l;const W=this.G.world;if(!W.free(this.x+x*3,this.z+z*3)){x=-x;z=-z;if(s&&!W.free(this.x+x*3,this.z+z*3))return;}this.dv=.62;this.dx=x;this.dz=z;this.vy=4.4;this.tx=x;this.tz=z;this.dcd=rnd(2.2,3.8)/this.quick;this.G.sound('dive',this);}
  bullet(spread,o={}){const G=this.G,sd=this.r.gun===0&&(this.sd^=1)?'L':'R',m=muzzle(this.r,sd,v),q=this.aim,p=G.player,s=spread*(p.dive?1.9:Math.hypot(p.vx,p.vz)>3?1.25:1)*G.diff.spread;this.rec=1;this.rs=sd;for(let i=0;i<(o.pel||1);i++){const X=q.x+rnd(-s,s),Y=q.y+rnd(-s,s)*.6+(o.up||0),Z=q.z+rnd(-s,s),l=Math.hypot(X,Y,Z);G.shot({x:m.x,y:m.y,z:m.z,dx:X/l,dy:Y/l,dz:Z/l,v:o.v||32,dmg:o.dmg||6,mine:false,col:o.col||[.75,.88,1],len:o.len||1,push:1,own:this,rocket:o.rocket,home:o.rocket?p:null,turn:o.turn});}
    G.fx.muzzle(m.x,m.y,m.z,q.x,q.y,q.z,.6,[.8,.9,1]);G.fx.light(m.x,m.y,m.z,0xbfdcff,12,.06,8);G.sound(o.snd||'eshot',this);}
  // pick an attack and wind it up
  start(d){const G=this.G,near=G.enemies.filter(e=>e.alive&&e!==this).length;let L=this.set.filter(a=>a!=='shock'&&(a!=='call'||near<(this.last?4:9))&&(a!=='rail'||d>5)&&(a!=='nade'||d>4.5)&&(a!=='shotgun'||d<13));if(d<4.2)L=['shock','shock',...L];const a=this.act=pick(L.length?L:['smg']);this.at=0;this.fired=0;this.sh=0;
    if(a in NO)this.guns(NO[a]);this.wu={smg:.45,shotgun:.5,rotary:.8,rocket:.7,rail:1.15,nade:.35,shock:.62,call:.6}[a]/Math.min(1.25,this.quick);
    if(a==='shock'){G.fx.add(P.RING,this.x,this.y+.12,this.z,0,0,0,this.wu,5.6,.6,3,4,6,1);G.sound('slamUp',this,1.1);}else G.sound(a==='rotary'?'rev':'tele',this,a==='rail'?1.3:.6);}
  run(dt,d){const G=this.G,p=G.player,a=this.act;this.at+=dt;const end=c=>{this.act=null;this.cd=(c??rnd(.55,1.1))/G.diff.agg/this.quick;};
    if(this.at<this.wu){const m=muzzle(this.r,'R',v);if(a==='rail'){const k=this.at/this.wu,L=G.world.ray(m.x,m.y,m.z,this.aim.x,this.aim.y,this.aim.z,40).t;G.fx.streak(m.x+this.aim.x*L/2,m.y+this.aim.y*L/2,m.z+this.aim.z*L/2,this.aim.x*L*1.25,this.aim.y*L*1.25,this.aim.z*L*1.25,.014+.03*k,1.2+k*3,3+k*4,7+k*4,.5);G.fx.add(P.GLOW,m.x,m.y,m.z,0,0,0,.05,.5*k+.1,.1,3,6,9);}else if(a!=='shock'&&a!=='nade'&&a!=='call')G.fx.streak(m.x,m.y,m.z,this.aim.x*.7,this.aim.y*.7,this.aim.z*.7,.14,4,6,9);return;}
    if(a==='shock'){this.slam(5.2,this.t.slam);p.vx+=(p.x-this.x)/d*(d<6?7:0);p.vz+=(p.z-this.z)/d*(d<6?7:0);return end();}
    if(a==='nade'){const n=this.k==='f1'?1:2+(this.stage>1);for(let i=0;i<n;i++){const T=.95,ox=rnd(-1,1)*i*1.6,oz=rnd(-1,1)*i*1.6;G.nade(this.x,this.y+1.7,this.z,(p.x+p.vx*.4+ox-this.x)/T,4.2+rnd(.6),(p.z+p.vz*.4+oz-this.z)/T,true);}this.swing=1;G.sound('swish',this);return end();}
    if(a==='call'){const n=this.last?2:3;for(let i=0;i<n;i++){const q=rnd(6.28);G.spawn(pick(['trooper','hunter']),this.x+Math.cos(q)*4,this.z+Math.sin(q)*4,{drop:10});}return end(.8);}
    if(a==='rail'){const m=muzzle(this.r,'R',v).clone(),q=this.aim,h=G.world.ray(m.x,m.y,m.z,q.x,q.y,q.z,45),L=h.t;for(const[w,c]of[[.2,[1.6,4,9]],[.07,[9,11,13]]])G.fx.streak(m.x+q.x*L/2,m.y+q.y*L/2,m.z+q.z*L/2,q.x*L*1.25,q.y*L*1.25,q.z*L*1.25,w,...c);G.fx.sparks(m.x+q.x*L,m.y+q.y*L,m.z+q.z*L,h.nx,h.ny,h.nz,18,[.6,.85,1],9);if(h.c?.prop)G.world.hurt(h.c.prop,300,q.x*14,3,q.z*14);this.rec=1;G.sound('rail',this,1.1);G.shake(.3,this);
      if(G.segHit({t:{},x:p.x,z:p.z,y:p.y,h:p.tilt>.5?.8:1.95,rad:.5},{x:m.x,y:m.y,z:m.z,dx:q.x,dy:q.y,dz:q.z},L)){p.hurt(30,this.x,this.z);p.vx+=q.x*8;p.vz+=q.z*8;}return end(1);}
    this.sh-=dt;if(this.sh>0)return;const S={smg:[18,.065,()=>this.bullet(.05,{dmg:this.k==='f1'?5:6})],shotgun:[3,.5,()=>this.bullet(.1,{pel:9,dmg:5,v:30,snd:'shotgun'})],rotary:[34,.05,()=>this.bullet(.075,{dmg:5})],rocket:[4,.24,()=>this.bullet(.16,{rocket:2.6,dmg:20,v:13,turn:1.5,up:.22,len:.7,snd:'rocket',col:[.5,.75,1]})]}[a];this.sh=S[1];S[2]();if(++this.fired>=S[0])end();}
  update(dt){const G=this.G,W=G.world,p=G.player,r=this.r;this.rec=damp(this.rec,0,13,dt);r.tint=this.tint;r.stepped=false;
    if(this.com||this.topple!==undefined||!this.alive&&!this.away){super.update(dt);if(this.com)r.tint=this.tint;return;}
    this.hack=this.ice=this.groove=this.float=this.zap=0;this.out=this.held=false;
    if(this.away){this.away+=dt;this.vx*=1-3*dt;this.vz*=1-3*dt;const t=this.away;if(t<1){this.cr=damp(this.cr,t>.5?.9:.2,8,dt);if(Math.random()<dt*20)G.fx.sparks(this.x,this.cy,this.z,0,1,0,3,[.6,.8,1],4);this.look(dt,p);return;}
      if(!this.up1){this.up1=1;this.cr=0;this.air=true;G.sound('dive',this);G.shake(.4,this);G.fx.smoke(this.x,this.y+.1,this.z,9,1.6,.35);G.fx.add(P.RING,this.x,this.y+.15,this.z,0,0,0,.4,.3,3.4,2,3,5,1);}this.y+=dt*(13+t*9);G.fx.add(P.GLOW,this.x+rnd(-.2,.2),this.y,this.z+rnd(-.2,.2),0,-4,0,.3,.4,.1,2,5,9);const top=W.roomAt(this.x,this.z)?.h||26;if(G.op.outdoor){if(this.y>p.y+34)this.gone=true;}else if(this.y>top-1.6){G.fx.sparks(this.x,top-.3,this.z,0,-1,0,40,[1,.8,.5],9);G.fx.smoke(this.x,top-.6,this.z,8,1.6,.3);G.sound('break',this);for(let i=0;i<7;i++)W.chunk?.(this.x+rnd(-.6,.6),top-.5,this.z+rnd(-.6,.6),rnd(-3,3),-2,rnd(-3,3),.35,0x50565a,0);this.gone=true;}return;}
    if(this.drop){this.vy-=20*dt;this.y+=this.vy*dt;const g=W.ground(this.x,this.z,.3,this.y+.3);if(this.y<=g){this.y=g;this.drop=false;this.vy=0;this.cr=1;G.sound('slam',this,1);G.shake(.5,this);G.fx.smoke(this.x,g+.1,this.z,12,1.7,.35);G.fx.add(P.RING,this.x,g+.15,this.z,0,0,0,.5,.4,5,2,3,5,1);G.fx.light(this.x,g+1.5,this.z,0xcfe4ff,40,.5,12);}return;}
    // something bigger has arrived, or the fight has moved into space: it does not share a stage
    if(!this.last&&(G.space.on||(this.life+=dt)>70||G.boss?.alive||G.calm&&this.life>9&&G.cin)){if(G.space.on){this.gone=true;this.alive=false;G.story.done(this.k,false);}else this.leave(false);return;}
    if(!W.roomAt(this.x,this.z)||Math.hypot(p.x-this.x,p.z-this.z)>34){if((this.lostT=(this.lostT||0)+dt)>1.2){const s=room(G)||[p.x+2,p.z];this.x=s[0];this.z=s[1];this.y=p.y+Math.min(10,(W.roomAt(...s)?.h||9)-2);this.drop=true;this.vy=0;this.lostT=0;this.act=null;return;}}else this.lostT=0;
    const dx=p.x-this.x,dz=p.z-this.z,d=Math.hypot(dx,dz)||.01;this.think-=dt;if(this.think<=0){this.think=.18;this.los=p.alive&&W.sees(this,this.y+1.5,p,p.y+(p.tilt>.5?.4:1.25));}this.stun-=dt;this.swing=Math.max(0,this.swing-dt*2.6);
    if(this.last&&p.alive&&!G.story.teller.on&&(this.sayT+=dt)>13&&this.mids<2){this.sayT=0;G.story.tell([this.line('mid',this.mids++)]);}
    let mx=0,mz=0,sp=this.t.sp*G.diff.sp*this.quick;
    if(this.dv>0){this.dv-=dt;mx=this.dx;mz=this.dz;sp=10.5;this.tilt=damp(this.tilt,this.dv>.12?.85:0,11,dt);}
    else{this.tilt=damp(this.tilt,0,9,dt);this.dcd-=dt;this.strT-=dt;if(this.strT<0){this.strT=rnd(.9,2);this.str=pick([-1,1]);}
      if(this.los&&d<this.t.far*1.3){const s=this.str;mx=-dz/d*s;mz=dx/d*s;const f=d<this.t.near?-.9:d>this.t.far?.9:0;mx+=dx/d*f;mz+=dz/d*f;}else{W.toward(this.x,this.z,A);mx=A.x;mz=A.z;}
      if(this.act==='shock'||this.act==='rail')sp*=.15;else if(this.act==='rotary')sp*=.45;else if(this.act)sp*=.75;if(this.stun>0)sp*=.1;
      for(const n of G.nades)if(!n.foe&&Math.hypot(n.x-this.x,n.z-this.z)<3.6)this.dcd-=dt*6;
      if(this.dcd<=0&&this.los&&!(this.stun>0)&&!['shock','rail','rotary'].includes(this.act)&&(G.aimOn===this||Math.random()<dt*.7))this.leap(Math.random()<.5?1:-1);}
    const l=Math.hypot(mx,mz);if(l>1){mx/=l;mz/=l;}this.vx=damp(this.vx,mx*sp,8,dt);this.vz=damp(this.vz,mz*sp,8,dt);const n=Math.max(1,Math.ceil(Math.hypot(this.vx,this.vz)*dt/.35));let bump=false;
    for(let i=0;i<n;i++){this.x+=this.vx*dt/n;this.z+=this.vz*dt/n;bump=W.push(this,this.rad,this.h,.66,c=>{const q=c.prop;if(q&&!q.armor&&q.t!=='window'&&(this.dv>0||q.t==='glass'||q.def?.hp<90)){W.hurt(q,200,this.vx,2,this.vz);return true;}return false;})||bump;}if(bump&&Math.random()<dt*4)this.str*=-1;
    this.vy-=18*dt;this.y+=this.vy*dt;const g=W.ground(this.x,this.z,.25,this.y+.66);this.air=this.y>g+.12;if(this.y<g){this.y=g;this.vy=0;}this.cr=damp(this.cr,this.act==='shock'?1:this.act==='rail'?.55:0,8,dt);
    this.look(dt,p);if(!p.alive||this.stun>0||G.finalT>0)return;if(this.act)return this.run(dt,d);this.cd-=dt;if(this.cd<=0&&this.los)this.start(d);}
  look(dt,p){const dx=p.x-this.x,dz=p.z-this.z,dy=p.y+(p.tilt>.5?.35:1.15)-this.cy,l=Math.hypot(dx,dy,dz)||1,late=this.act==='rail'&&this.wu-this.at<.32,k=late?0:this.act&&this.at>this.wu?4.2:9;this.yaw+=clamp(angDiff(Math.atan2(dx,dz),this.yaw),-9*dt,9*dt);v.set(dx/l,dy/l,dz/l);this.aim.lerp(v,1-Math.exp(-dt*k)).normalize();}
  draw(dt){super.draw(dt);const u=SKIN.sterling.u;u.uDmg.value=clamp(LOOK[this.k][1]+(1-this.hp/this.max)*.5,0,.85);}
}
const bring=(G,k,at)=>{const e=new Sterling(G,k,at[0],at[1]);G.enemies.push(e);G.calm=false;G.sound('musBoss');G.fx.add(P.GLOW,e.x,e.y+.8,e.z,0,0,0,.35,2,.3,4,6,9);
  // the camera meets it on the way down
  let a0=Math.atan2(G.player.x-e.x,G.player.z-e.z)-.35,best=0;const a1=a0;for(const o of[0,.5,-.5,1,-1,1.7]){const t=G.world.ray(e.x,G.player.y+1.6,e.z,Math.sin(a1+o),.1,Math.cos(a1+o),5).t;if(t>best+.6){best=t;a0=a1+o;}}
  G.fin={get x(){return e.x;},get y(){return Math.max(G.player.y+1.1,Math.min(e.y+.9,G.player.y+2.6));},get z(){return e.z;},r:4.4,a:a0,ts:.62,spin:.12};G.finalT=2.5;G.story.tell(k,'come');return e;};
export const enter=(G,k,at)=>bring(G,k,at);
export function duel(G,done){const p=G.player,s=room(G)||[p.x+4,p.z],e=G.story.foe=bring(G,'f4',s);G.calm=false;G.dly.push({t:3.4,f:()=>e.alive&&G.orders.give({icon:'kill',urgent:true,head:'The last chair',text:'Destroy Sterling',sub:'It moves like you. It dives like you'})});e.end=done;return e;}
