// The biggest moment in the game: a warship goes through the starbase, seen from open space.
//   const I=new Impact(G,base,ship);  call I.update(dt) every frame.  I.t is seconds since the bow touched the ring, I.over is true when it is done
// What breaks, where and when comes from the Physika recording in ships/starbase_break.js. This file adds light, fire, shock waves and the camera.
import * as THREE from '../vendor/three.module.min.js';
import {clamp,rnd} from './util.js';
import {P} from './fx.js';
import {BREAKS} from './breakup.js';
const NOISE=`float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+1.),f.x),f.y),f.z);}
float fbm(vec3 p){return n3(p)*.55+n3(p*2.1)*.28+n3(p*4.3)*.17;}`;
// a boiling ball of fire that swells, cools to smoke and is eaten away
const fireMat=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{k:{value:0},s:{value:rnd(50)},hot:{value:1}},
  vertexShader:`${NOISE}uniform float k,s;varying vec3 p;varying float f;void main(){p=position;float n=fbm(position*1.9+vec3(s,k*1.6,0.));vec3 q=position*(.72+n*.62);vec4 m=modelViewMatrix*vec4(q,1.);f=abs(dot(normalize(normalMatrix*normal),normalize(-m.xyz)));gl_Position=projectionMatrix*m;}`,
  fragmentShader:`${NOISE}uniform float k,s,hot;varying vec3 p;varying float f;void main(){float n=fbm(p*3.4+vec3(s,-k*2.2,k)),e=fbm(p*7.+vec3(-k*3.,s,0.));float eat=smoothstep(.35,1.,k);if(n*.7+e*.3<eat*.72)discard;float t=clamp(1.12-k*2.1+(e-.45)*1.5+(f-.5)*.5,0.,1.);
    vec3 c=mix(vec3(.035,.03,.028),vec3(.9,.13,.015),smoothstep(.05,.4,t));c=mix(c,vec3(2.3,.72,.12),smoothstep(.35,.75,t));c=mix(c,vec3(4.2,2.6,1.1),smoothstep(.75,1.,t));float a=smoothstep(0.,.5,f)*(1.-smoothstep(.7,1.,k))*mix(smoothstep(.3,.75,n)*.55*(1.-k*.6),1.,smoothstep(.08,.4,t));gl_FragColor=vec4(c*hot,a);}`});
const add=(vs,fs,o)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{a:{value:0},c:{value:new THREE.Vector3(1,.6,.3)}},vertexShader:vs,fragmentShader:fs,...o});
const ringMat=()=>add('varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',`varying vec2 q;uniform float a;uniform vec3 c;void main(){float r=length(q),n=sin(atan(q.y,q.x)*23.+r*40.)*.5+.5;float e=smoothstep(.55,.97,r)*smoothstep(1.,.985,r);gl_FragColor=vec4(c*e*e*a*(.8+.35*n),1.);}`);
const shellMat=()=>add('varying float f;void main(){vec4 m=modelViewMatrix*vec4(position,1.);f=max(0.,1.-abs(dot(normalize(normalMatrix*normal),normalize(-m.xyz))));gl_Position=projectionMatrix*m;}','varying float f;uniform float a;uniform vec3 c;void main(){gl_FragColor=vec4(c*pow(f,5.)*a,1.);}');
const smooth=k=>k*k*(3-2*k),u=new THREE.Vector3(),w=new THREE.Vector3(),X=new THREE.Vector3(1,0,0);
export class Impact{
  // o.stand: where the player floats, in metres from the middle of the base
  constructor(G,base,ship,o={}){this.G=G;this.B=base;this.S=ship;this.t=-4.2;this.d=BREAKS.starbase.ram;this.g=new THREE.Group();G.world.scene.add(this.g);this.balls=[];this.waves=[];this.ev=[];this.at=base.at;this.ate=0;this.hit=false;
    this.ball=new THREE.IcosahedronGeometry(1,G.g.qn==='low'?12:22);this.disc=new THREE.RingGeometry(.5,1,120,1);this.sph=new THREE.IcosahedronGeometry(1,12);base.near();base.pow.value=1;
    const p=G.player,c=G.cam;[p.x,p.y,p.z]=(o.stand||[-900,330,-2250]).map((v,i)=>v+[this.at.x,this.at.y,this.at.z][i]);p.vx=p.vy=p.vz=0;p.pitch=0;G.space.adrift=true;G.space.wind=null;G.space.enter();this.p0=new THREE.Vector3(p.x,p.y,p.z);c.near=1.5;c.far=14000;c.updateProjectionMatrix();
    const R=ship.root;R.moving=true;for(const r of G.world.rooms)r.gone=r.blown=true;if(G.world.coneM)G.world.coneM.visible=false;
    document.body.classList.add('cin');G.slowOn=false;G.cin=(cam,rdt)=>this.camera(cam,rdt);this.move(0);
    const E=(t,f)=>this.ev.push({t,f}),L=(x,y,z)=>[this.at.x+x,this.at.y+y,this.at.z+z],ring=(...a)=>this.wave(...a);
    // the bow meets the ring
    E(0,()=>{this.hit=true;base.ram();G.space.flash=.7;G.shake(1);G.slowT=1.1;G.sound('shipSnap');this.fire(...L(-1130,0,0),210,3.4);ring(L(-1120,0,0),X,1500,2.4,[1.4,.8,.45],1);this.boom(1.6);});
    E(.5,()=>this.fire(...L(-980,30,60),150,2.8));E(1.2,()=>this.fire(...L(-780,-20,-50),130,2.6));E(1.9,()=>this.fire(...L(-560,10,40),150,2.8));
    // into the keep
    E(2.75,()=>{G.space.flash=.6;G.shake(1);this.boom(1.6);this.fire(...L(-235,20,0),300,4);ring(L(-240,20,0),X,1400,2,[1.5,.75,.35],1);});
    E(3.5,()=>ship.blow(ship.at.x,ship.at.y,ship.at.z));
    // out of the far side
    E(4.1,()=>{G.slowT=1.2;G.space.flash=.5;G.shake(.9);this.boom(1.4);this.fire(...L(270,10,0),290,4);this.fire(...L(420,-10,30),170,3);ring(L(260,10,0),X,1200,1.8,[1.5,.8,.4],1);});
    for(const[t,x,y,z,r]of[[4.7,80,260,-120,150],[5,-120,-130,-90,160],[5.3,60,420,40,140],[5.6,-60,560,-30,130],[5.85,40,720,20,120]])E(t,()=>{this.fire(...L(x,y,z),r,2.6);G.shake(.5);this.boom(.9);});
    // the lights go out, everything is drawn in, and for a moment it is quiet
    E(this.d.draw,()=>{this.dark=1;G.slowT=.9;ring(L(0,40,0),new THREE.Vector3(0,1,0),1500,.8,[.5,.8,1.5],-1);});
    E(this.d.end,()=>{this.dark=2;G.space.flash=1;G.slowT=1.7;G.freeze(.1,1);G.shake(1);G.sound('finalBlast');this.boom(2.4);for(const r of[.6,1.1])setTimeout(()=>this.boom(2),r*1000);
      this.fire(...L(0,40,0),820,7.5,1.3);for(let i=0;i<7;i++){const a=i*.9+.3;this.fire(...L(Math.sin(a)*rnd(380,620),rnd(-120,260),Math.cos(a)*rnd(380,620)),rnd(220,330),rnd(4,6));}
      ring(L(0,20,0),new THREE.Vector3(.14,1,.1).normalize(),7600,5.2,[1.5,1.05,.8],1,5);ring(L(0,20,0),new THREE.Vector3(.1,1,.3).normalize(),4200,4.2,[.5,.8,1.7],1,3);this.shell(L(0,40,0),5200,3.4);this.aim();G.world.damage+=48e6;});
    E(this.d.end+1,()=>this.fire(...L(40,60,0),760,10,.45));
    for(let i=0;i<9;i++)E(this.d.end+rnd(.6,3.4),()=>{const q=base.S.b[Math.random()*base.S.n|0];base.S.at(q,u);this.fire(u.x,u.y,u.z,rnd(90,200),rnd(2.4,3.6));this.boom(.7);});
    this.ev.sort((a,b)=>a.t-b.t);}
  boom(k){this.G.sound('boom',null,k);}
  fire(x,y,z,r,life,hot=1){const m=new THREE.Mesh(this.ball,fireMat());m.material.uniforms.hot.value=hot;m.position.set(x,y,z);m.rotation.set(rnd(6),rnd(6),rnd(6));m.renderOrder=4;this.g.add(m);this.balls.push({m,r,life,t:0});const f=this.G.fx;f.add(P.GLOW,x,y,z,0,0,0,.22,r*1.5,r*2.2,4,2,.8,1);
    for(let i=0;i<30;i++){const a=rnd(6.28),c=rnd(-1,1),s=Math.sqrt(1-c*c),q=rnd(.5,2.4)*r;f.add(P.SPARK,x,y,z,Math.cos(a)*s*q,c*q,Math.sin(a)*s*q,rnd(1,life*.8),r*.011,r*.004,13,7,2.4,1,0,.25);}}
  wave(at,n,r,life,c,dir,pow=3){const m=new THREE.Mesh(this.disc,ringMat());m.position.set(...at);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),n);m.material.uniforms.c.value.set(...c);m.renderOrder=5;this.g.add(m);this.waves.push({m,r,life,t:0,dir,pow});}
  shell(at,r,life){const m=new THREE.Mesh(this.sph,shellMat());m.position.set(...at);m.material.uniforms.c.value.set(.9,.75,.7);m.renderOrder=5;this.g.add(m);this.waves.push({m,r,life,t:0,dir:1,pow:2.2});}
  // choose pieces that will come right past the player
  aim(){const S=this.B.S,p=this.G.player,L=S.b.filter(b=>b.free).map(b=>({b,d:S.at(b,u).distanceTo(w.set(p.x,p.y,p.z))})).sort((a,b)=>a.d-b.d);for(let i=0;i<16;i++){const{b}=L[3+i*9]||{};if(!b)break;const T=1.9+i*.33;const f=b.free;f.tr=null;S.at(b,u);const a=i*2.4,r=170+(i%4)*55;w.set(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r*.7+12,p.z+30).sub(u).multiplyScalar(1/T);f.v.copy(w);f.w.set(rnd(-1,1),rnd(-1,1),rnd(-1,1));b.heat=1.25;}}
  // the ship follows its own recording, and its nose is crushed against whatever it meets
  move(dt){const d=this.d,S=this.S,R=S.root,t=this.t;let x,y=0,z=0,v=330;if(t<=0){x=d.ship[0][0]+330*t;R.q.identity();}else{const k=Math.min(t*d.fps,d.n-1.001),i=k|0,a=k-i,A=d.ship[i],B=d.ship[i+1];x=A[0]+(B[0]-A[0])*a;y=A[1]+(B[1]-A[1])*a;z=A[2]+(B[2]-A[2])*a;v=(B[0]-A[0])*d.fps;const A4=d.shipq[i],B4=d.shipq[i+1];R.q.set(...A4).slerp(q4.set(...B4),a);}
    R.qi.copy(R.q).invert();R.v.set(0,0,0);R.w.set(0,0,0);R.p.set(this.at.x+x,this.at.y+y,this.at.z+z);this.sx=x;
    if(t>.1&&t<6.3){const eat=t<2.7?t*30:80+(t-2.7)*70,L=S.len;for(const b of S.S.b)if(!b.free&&b.body===R&&b.c.x-S.at.x>L/2-eat){const a=rnd(6.28),s=rnd(20,110);S.S.free(b,v*rnd(.25,.9),Math.cos(a)*s,Math.sin(a)*s,1.2,{heat:1.3});}}
    // engine fire, still pushing
    if(t<3.4){const f=this.G.fx;for(const[a,b]of ENG){u.set(S.at.x-S.len*.5-8,S.at.y+a,S.at.z+b);R.out(u);f.add(P.GLOW,u.x,u.y,u.z,-60,0,0,.1,46,30,5,7,12,.9);f.add(P.GLOW,u.x-rnd(20,120),u.y,u.z,-rnd(150,300),0,0,.25,30,8,1.6,2.6,5,.7);}}}
  update(dt){const G=this.G,B=this.B;this.t+=dt;while(this.ev.length&&this.ev[0].t<=this.t)this.ev.shift().f();this.move(dt);B.update(dt,G.fx,G);const t=this.t,p=G.player;
    B.pow.value=this.dark===2?.25:this.dark?Math.max(.02,B.pow.value-dt*4):t>2.8?.55+.45*Math.sign(Math.sin(t*31)*Math.sin(t*17)+.25):1;
    for(let i=this.balls.length-1;i>=0;i--){const b=this.balls[i];b.t+=dt;const k=b.t/b.life;if(k>=1){this.g.remove(b.m);b.m.material.dispose();this.balls.splice(i,1);continue;}b.m.material.uniforms.k.value=k;b.m.scale.setScalar(b.r*(1-Math.pow(1-Math.min(1,k*1.25),3.2)+.05+k*.25));}
    for(let i=this.waves.length-1;i>=0;i--){const b=this.waves[i];b.t+=dt;const k=b.t/b.life;if(k>=1){this.g.remove(b.m);b.m.material.dispose();this.waves.splice(i,1);continue;}const e=1-Math.pow(1-k,1.7);b.m.scale.setScalar(b.r*(b.dir>0?.02+e:1.02-k));b.m.material.uniforms.a.value=b.pow*(b.dir>0?Math.pow(1-k,1.6):Math.sin(k*3.14)*.5);}
    if(this.S.end?.done&&!this.bare){this.bare=1;for(const s of this.S.sets)if(s.mesh)s.mesh.visible=false;} // decks and cabins are too small to see from here
    // the wave reaches the player
    const T=t-this.d.end;if(T>1.15&&!this.felt){this.felt=1;G.shake(1);G.space.flash=.25;this.boom(1.6);p.vx+=rnd(-3,3);p.vz-=26;p.vy+=7;for(let i=0;i<50;i++)G.fx.add(P.SPARK,p.x+rnd(-60,60),p.y+rnd(-40,40),p.z+rnd(0,160),rnd(-20,20),rnd(-20,20),-rnd(160,420),rnd(.5,1.6),.14,.05,11,6,2.5,1,0,0);}
    if(T>1.2&&T<7&&Math.random()<dt*40)G.fx.add(P.SPARK,p.x+rnd(-70,70),p.y+rnd(-40,40),p.z+150,rnd(-12,12),rnd(-12,12),-rnd(90,260),rnd(.8,2),rnd(.05,.2),.03,10,5.5,2,1,0,0);
    p.vx*=1-dt*.5;p.vy*=1-dt*.5;p.vz*=1-dt*.5;u.set(this.at.x,0,this.at.z);p.yaw=Math.atan2(u.x-p.x+clamp(this.sx,-1100,0)*.6,u.z-p.z);p.tilt=.25+Math.sin(t*.9)*.06;if(!this.felt&&Math.random()<dt*20)G.fx.add(P.GLOW,p.x,p.y+.2,p.z,0,-3,0,.2,.25,.05,3,5,8);
    this.over=T>9;}
  camera(c,rdt){const t=this.t,p=this.G.player,A=this.at;
    if(t<-.55){ // alongside the ship on its last seconds, with the base filling the sky ahead
      const k=clamp((t+4.2)/3.65,0,1);u.set(A.x+this.sx-470+k*330,A.y+205-k*70,A.z-330+k*110);c.position.copy(u);c.lookAt(A.x+this.sx+900-k*100,A.y+90,A.z+40);c.fov=64-k*6;return;}
    const k=smooth(clamp((t+.55)/4.6,0,1)),e=clamp((t-this.d.end)/1.6,0,1);w.set(A.x-1060+k*1090,A.y+40+k*210,A.z);u.set(p.x,p.y+1.2,p.z);const d=w.clone().sub(u).normalize();
    // over the player's shoulder
    c.position.copy(u).addScaledVector(d,-(6.4+e*3));c.position.x+=d.z*(1.9+k*1.5);c.position.z-=d.x*(1.9+k*1.5);c.position.y+=.5+k*.5;c.fov=40+k*16+smooth(e)*10;c.lookAt(w);}
  dispose(){this.g.removeFromParent();this.ball.dispose();this.disc.dispose();this.sph.dispose();for(const b of[...this.balls,...this.waves])b.m.material.dispose();}
}
const q4=new THREE.Quaternion();
export const ENG=[[30,-62],[30,62],[55,0],[10,-30],[10,30]];
