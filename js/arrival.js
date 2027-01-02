// The robot arrives: a torpedo stands in the floor, splits at the seams and blows open, and the robot stands up in control.
// Any mission can begin with it. At the end of its start():   G.arrive({outdoor:false})
// Options: outdoor (no ceiling: a smoke trail down the sky, dusty ground), dust:[r,g,b], done() when the player has control.
// Takes 3 seconds. Any key or click skips to control while the pieces keep falling.
import * as THREE from '../vendor/three.module.min.js';
import {Torpedo,BURST,loadBurst} from './torpedo.js';
import {uber} from './gfx.js';
import {P} from './fx.js';
import {rnd,clamp} from './util.js';
export {loadBurst};
const END=3,ss=k=>{k=clamp(k,0,1);return k*k*(3-2*k);},v=new THREE.Vector3(),w=new THREE.Vector3();
let mat=null;
export class Arrival{
  constructor(G,data,o={}){this.G=G;this.o=o;const p=G.player,W=G.world;this.t=0;this.ctl=false;this.x=p.x;this.z=p.z;this.y=p.y||0;this.yaw=p.yaw;this.room=W.roomAt(p.x,p.z);this.dust=o.dust||(o.outdoor?[.42,.33,.24]:[.3,.28,.26]);
    mat=mat||uber(G.g.armor,{detail:G.g.q.detail,ns:.8});mat.side=THREE.DoubleSide;const T=this.T=new Torpedo(data,{material:mat,glow:3.2});T.group.position.set(this.x,this.y,this.z);T.group.rotation.y=p.yaw;G.scene.add(T.group);p.hidden=true;p.fold=1;G.space.flash=1;G.shake(1);G.sound('torpHit',null,1,o.outdoor?2:1);G.sound('torpLeak');
    G.fx.decal(this.x,this.y+.015,this.z,0,1,0,5,1);this.ring(1);for(let i=0;i<7;i++)G.fx.smoke(this.x+rnd(-1,1),this.y+.3,this.z+rnd(-1,1),1,1.1,.2);
    // where it came through: a glowing hole overhead, or a trail of smoke from the sky
    if(!o.outdoor&&this.room){const h=this.room.h-.05,add=c=>new THREE.MeshBasicMaterial({color:c,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,toneMapped:false,fog:false}),g=new THREE.Group(),n=22,s=new THREE.Shape();for(let i=0;i<n;i++){const a=i/n*6.283,r=(i%2?.85:1.25)*rnd(.85,1.15);s[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);}
      const hole=new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(Math.PI/2),add(0xff7a2a)),in_=new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(Math.PI/2).scale(.86,1,.86),new THREE.MeshBasicMaterial({color:0x010102,side:THREE.DoubleSide,fog:false}));hole.position.y=h;in_.position.y=h-.02;
      const c=new THREE.CylinderGeometry(.9,1.7,h,24,1,true).translate(0,h/2,0),q=new Float32Array(c.attributes.position.count*3);for(let i=0;i<q.length;i+=3){const k=c.attributes.position.getY(i/3)/h;q[i]=q[i+1]=q[i+2]=k*k;}c.setAttribute('color',new THREE.BufferAttribute(q,3));const sh=new THREE.Mesh(c,add(0x9fc8e8));sh.material.vertexColors=true;g.add(hole,in_,sh);g.position.set(this.x,this.y,this.z);G.scene.add(g);this.sky=g;this.hole=hole;this.shaft=sh;}
    if(o.outdoor)for(let i=0;i<34;i++){const k=i/34;G.fx.add(P.SMOKE,this.x+k*9+rnd(-.3,.3),this.y+2+k*46,this.z+k*6+rnd(-.3,.3),rnd(-.3,.3),.2,rnd(-.3,.3),rnd(3,6),.9+k*1.5,3+k*3,.5,.47,.44,.5,0,.2);}
    this.keep={cin:G.cin};document.body.classList.add('cin');G.cin=(c,rdt)=>this.camera(c,rdt);
    this.key=e=>{if(this.t>.25&&!this.ctl&&!e.repeat)this.skip();};addEventListener('keydown',this.key);addEventListener('pointerdown',this.key);}
  ring(k){const[r,g,b]=this.dust,n=26;for(let i=0;i<n;i++){const a=i/n*6.283+rnd(.3),s=rnd(3,8)*k;this.G.fx.add(P.SMOKE,this.x+Math.cos(a)*.7,this.y+.15,this.z+Math.sin(a)*.7,Math.cos(a)*s,rnd(.1,.9),Math.sin(a)*s,rnd(.8,1.9),.35,rnd(1.2,2.2),r,g,b,.5,-.05,2.6);}}
  skip(){if(this.t<BURST)this.t=BURST-.001;this.control();}
  control(){if(this.ctl)return;this.ctl=true;const G=this.G;removeEventListener('keydown',this.key);removeEventListener('pointerdown',this.key);G.cin=null;document.body.classList.remove('cin');G.camP.set(0,0,0);G.player.hidden=false;G.player.inv=Math.max(G.player.inv||0,1);this.o.done?.();}
  burst(){const G=this.G,{x,y,z}=this,fx=G.fx;G.player.hidden=false;G.freeze(.07,1);G.shake(1);G.kick=1;G.sound('torpBurst',null,1,this.o.outdoor?2:1);
    fx.light(x,y+1.4,z,new THREE.Color(1,.55,.2),95,.7,16);fx.add(P.GLOW,x,y+1.3,z,0,0,0,.13,1.4,4,6,3.2,1.2);fx.add(P.RING,x,y+.25,z,0,0,0,.55,.6,10,4,2.2,.9,.8);fx.sparks(x,y+1.3,z,0,.7,0,70,[1,.6,.2],13);this.ring(1.3);
    for(let i=0;i<5;i++){const a=rnd(6.28);fx.add(P.SMOKE,x+Math.cos(a)*.5,y+rnd(.4,2),z+Math.sin(a)*.5,Math.cos(a)*3,rnd(.5,2),Math.sin(a)*3,rnd(1,2),.5,rnd(1.5,2.4),.55,.55,.56,.42,-.3,2);}
    for(const e of[...G.enemies])if(e.alive&&!e.void&&!e.boss&&Math.hypot(e.x-x,e.z-z)<5)e.hurt(70,(e.x-x)*.6,.4,(e.z-z)*.6);}
  camera(c,rdt){const{x,y,z,t}=this,p=this.G.player,b=t-BURST,u=ss((t-1.15)/(END-1.2));
    // begins low in front of the torpedo and ends where the game camera sits, behind the robot's shoulder
    const a=this.yaw+.55+u*(Math.PI-.55),r=5.1-.4*ss(t/BURST)-u*1,side=.98*u,s=Math.sin(p.yaw),q=Math.cos(p.yaw);v.set(x+Math.sin(a)*r-q*side,y+.55+ss(b/2)*1.07,z+Math.cos(a)*r+s*side);
    w.set(x-v.x,0,z-v.z);const l=w.length();w.copy(v).sub({x,y:y+1.5,z});const h=this.G.world.ray(x,y+1.5,z,w.x/w.length(),w.y/w.length(),w.z/w.length(),w.length());if(h.c&&h.t<w.length())v.copy(w).multiplyScalar(Math.max(.6,h.t-(h.c.prop?.35:1.5))/w.length()).add({x,y:y+1.5,z});
    c.position.copy(v);const ahead=u*9;c.lookAt(x-q*side+s*ahead,y+1.4+u*.22,z+s*side+q*ahead);c.fov=56+u*14+(innerWidth<innerHeight?14:0);}
  update(dt,rdt){const G=this.G,a=this.t,p=G.player,T=this.T;if(this.room?.gone){this.dispose();return;}const t=this.t+=this.ctl?dt:Math.min(rdt,.05);
    if(a<BURST&&t>=BURST)this.burst();if(a<T.length+.1){T.set(t);for(const[,lx,lz,k]of T.hits(a,t)){const s=Math.sin(this.yaw),c=Math.cos(this.yaw),X=this.x+lx*c+lz*s,Z=this.z-lx*s+lz*c,[r,g,b]=this.dust;G.fx.sparks(X,this.y+.05,Z,0,.8,0,3+k*9|0,[1,.6,.25],4);for(let i=0;i<1+k*3;i++)G.fx.add(P.SMOKE,X,this.y+.1,Z,rnd(-1.4,1.4),rnd(.1,.5),rnd(-1.4,1.4),rnd(.6,1.2),.2,rnd(.6,1.2),r,g,b,.4,0,2.5);if(k>.25)G.sound('bonk',{x:X,z:Z},k);}}
    if(t<BURST){if(Math.random()<dt*30){const an=(Math.random()*6|0)*1.047+this.yaw,y=this.y+rnd(.2,2.2);G.fx.sparks(this.x+Math.sin(an)*.68,y,this.z+Math.cos(an)*.68,Math.sin(an),.2,Math.cos(an),3,[1,.6,.2],5);G.fx.add(P.SMOKE,this.x+Math.sin(an)*.7,y,this.z+Math.cos(an)*.7,Math.sin(an)*3,.3,Math.cos(an)*3,.6,.08,.5,.6,.6,.62,.35,0,2);}}
    if(!this.ctl&&a<BURST+.35&&t>=BURST+.35)G.sound('botRise');
    const f=t<BURST?1:1-ss((t-BURST-.35)/1.2);p.fold=this.ctl?Math.min(p.fold,Math.max(0,p.fold-dt*3)):f;
    G.space.flash=Math.max(0,G.space.flash-rdt*(G.world.ship?1:2.6));if(!this.ctl)document.body.classList.add('cin');
    if(this.sky){const k=Math.max(0,1-t/9);this.hole.material.color.setRGB(5,1.7,.4).multiplyScalar(Math.exp(-t*.45));this.shaft.material.color.setRGB(.5,.66,.82).multiplyScalar(.13*k);this.shaft.visible=k>0;}
    if(t>=END)this.control();if(t>T.length+4&&p.fold<=0)this.rest=true;}
  dispose(){this.control();this.G.player.fold=0;this.T.dispose();this.sky?.removeFromParent();this.sky?.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});if(this.G.arr===this)this.G.arr=null;}
}
