// The repair yard: a working hangar behind the upgrade screen. Borrows the game's robots, particles and materials.
import * as THREE from '../vendor/three.module.min.js';
import {clamp,damp,lerp,rnd,pick,smooth} from './util.js';
import {Geo} from './geo.js';
import {U} from './gfx.js';
import {World} from './world.js';
import {pose} from './robots.js';
import {P} from './fx.js';
const HP=Math.PI/2,MT=[.4,.5,0],DK=[.7,.5,0],CH=[.95,.25,0],GL=g=>[0,.5,g];
const v=new THREE.Vector3(),u=new THREE.Vector3(),w=new THREE.Vector3(),m4=new THREE.Matrix4(),q4=new THREE.Quaternion(),e3=new THREE.Euler(),s3=new THREE.Vector3(1,1,1);
const at=(x,y,z,rx=0,ry=0,rz=0,s=1)=>m4.compose(v.set(x,y,z),q4.setFromEuler(e3.set(rx,ry,rz)),s3.setScalar(s));
const AIM=(x,y,z)=>new THREE.Vector3(x,y,z).normalize();

// ---------- jointed welding arms ----------
const L1=1,L2=.95,TL=.34;
class Arms{
  constructor(scene,mat,n){const O=0xffffff,B=0x1d2023,S=0xb0b4b6,g=[];
    g[0]=new Geo(.9).cyl(0,.06,0,.34,.38,.12,B,DK,{s:24}).cyl(0,.2,0,.24,.3,.18,O,MT,{s:24}).ring(0,.3,0,.24,.02,S,CH,{rx:HP,s:28});for(let i=0;i<8;i++)g[0].cyl(Math.cos(i*.785)*.33,.13,Math.sin(i*.785)*.33,.022,.022,.03,S,CH,{s:6});
    g[1]=new Geo(.9).cyl(0,0,0,.19,.21,.2,O,MT,{s:20}).box(.15,.16,0,.07,.34,.3,O,MT,{b:.03}).box(-.15,.16,0,.07,.34,.3,O,MT,{b:.03}).cyl(0,.22,0,.1,.1,.42,S,CH,{rz:HP,s:16}).box(0,.06,-.2,.2,.18,.12,B,DK,{b:.02});
    g[2]=new Geo(.9).cyl(0,0,0,.15,.15,.22,B,DK,{rz:HP,s:20}).box(0,L1*.5,0,.15,L1*.86,.2,O,MT,{b:.04,t:[.85,.75]}).box(.082,L1*.48,0,.015,L1*.5,.09,B,DK,{b:.005}).box(-.082,L1*.48,0,.015,L1*.5,.09,B,DK,{b:.005}).cyl(0,L1*.42,-.15,.028,.028,L1*.5,S,CH,{s:10}).cyl(0,L1*.24,-.15,.042,.042,L1*.34,B,DK,{s:12}).cyl(0,L1,0,.11,.11,.26,S,CH,{rz:HP,s:18}).cyl(.1,L1*.5,.1,.014,.014,L1*.9,0x101214,[.1,.7,0],{s:6});
    g[3]=new Geo(.9).cyl(0,0,0,.12,.12,.2,O,MT,{rz:HP,s:18}).box(0,.18,-.02,.16,.3,.2,O,MT,{b:.035}).cyl(0,L2*.6,0,.055,.085,L2*.66,O,MT,{s:16}).ring(0,L2*.45,0,.085,.014,B,DK,{rx:HP,s:18}).cyl(0,L2,0,.07,.07,.15,S,CH,{rz:HP,s:14}).cyl(.07,L2*.5,.06,.012,.012,L2*.9,0xa02a14,[.1,.6,0],{s:6});
    g[4]=new Geo(.9).ball(0,0,0,.075,B,DK,{s:14}).cyl(0,.09,0,.05,.055,.1,0xa8741c,CH,{s:14}).cyl(0,.2,0,.016,.03,.16,0x8a4a22,CH,{s:10}).cyl(0,TL-.03,0,.008,.014,.06,S,CH,{s:8}).box(.05,.06,.0,.03,.09,.05,K2,DK,{b:.008}).ball(.05,.1,.03,.012,0xffb020,GL(6));
    this.m=g.map(x=>{const m=new THREE.InstancedMesh(x.build(),mat,n);m.frustumCulled=false;m.castShadow=m.receiveShadow=true;for(let i=0;i<n;i++)m.setColorAt(i,new THREE.Color(1,1,1));scene.add(m);return m;});this.a=[];this.mz=new THREE.Matrix4();}
  add(x,y,z,s,o={}){const a={x,y,z,s,flip:o.flip?-1:1,t:new THREE.Vector3(x+Math.sin(o.yaw||0)*s*.7,y+s*1.1*(o.flip?-1:1),z+Math.cos(o.yaw||0)*s*.7),d:AIM(0,-1,0),tip:new THREE.Vector3(),want:new THREE.Vector3(),wd:AIM(0,-1,0),k:o.k||6};a.want.copy(a.t);a.home=a.t.clone();this.a.push(a);const c=new THREE.Color(o.c||0xb0651a),i=this.a.length-1;this.m[0].setColorAt(i,c);this.m[1].setColorAt(i,c);this.m[2].setColorAt(i,c);this.m[3].setColorAt(i,c);return a;}
  seg(i,k,a,b,px,s){u.subVectors(b,a).normalize();w.crossVectors(px,u).normalize();this.mz.makeBasis(px,u,w).scale(s3.setScalar(s)).setPosition(a);this.m[k].setMatrixAt(i,this.mz);}
  update(dt){const S=new THREE.Vector3(),W=new THREE.Vector3(),El=new THREE.Vector3(),px=new THREE.Vector3(),pp=new THREE.Vector3(),D=new THREE.Vector3();
    this.a.forEach((a,i)=>{const k=1-Math.exp(-a.k*dt);a.t.lerp(a.want,k);a.d.lerp(a.wd,k).normalize();const s=a.s,f=a.flip;S.set(a.x,a.y+.52*s*f,a.z);W.copy(a.t).addScaledVector(a.d,-TL*s);D.subVectors(W,S);let L=D.length();const l1=L1*s,l2=L2*s,mx=(l1+l2)*.985;if(L>mx){W.copy(S).addScaledVector(D,mx/L);D.subVectors(W,S);L=mx;}L=Math.max(L,.35*s);D.normalize();
      const yaw=Math.atan2(D.x,D.z);px.set(Math.cos(yaw),0,-Math.sin(yaw));pp.crossVectors(D,px).normalize();if(pp.y*f<0)pp.negate();const c=clamp((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1);El.copy(S).addScaledVector(D,l1*c).addScaledVector(pp,l1*Math.sqrt(1-c*c));
      this.m[0].setMatrixAt(i,at(a.x,a.y,a.z,f<0?Math.PI:0,0,0,s));this.m[1].setMatrixAt(i,at(a.x,a.y+.3*s*f,a.z,f<0?Math.PI:0,yaw*f,0,s));this.seg(i,2,S,El,px,s);this.seg(i,3,El,W,px,s);this.seg(i,4,W,a.tip.copy(W).addScaledVector(a.d,TL*s),px.addScaledVector(a.d,-px.dot(a.d)).normalize(),s);});
    for(const m of this.m){m.count=this.a.length;m.instanceMatrix.needsUpdate=true;}}
}
const K2=0x1d2023;

export class Yard{
  constructor(G){this.G=G;const s=this.scene=new THREE.Scene();s.environment=G.g.envTex;this.t=0;this.build();}
  has(n){return !!this.G.bots.k[n];}
  build(){const G=this.G,W=this.w=new World(G.g,this.scene,G.fx),R=W.R;W.game=G;W.cables=[];W.size(-20,-28,42,42);
    const A=W.room('Repair yard',-16,-24,32,34,11,'hangar');for(let x=-9;x<14;x+=2)W.edge(x,-24,'big');W.begin();W.initDebris(60);const g=A.g,f=A.f;
    const Bx=(...a)=>g.box(...a),YL=0xa8741c,RD=0x8e1f14,GR=0x55595c,BK=0x1d2023,ST=0x8f9498;
    // turntable plinth, with trench lights and hazard ring
    g.cyl(0,.07,0,2.15,2.3,.14,BK,DK,{s:56}).ring(0,.145,0,2.02,.035,YL,MT,{rx:HP,s:64}).ring(0,.13,0,1.62,.03,0x70d8ff,GL(2.6),{rx:HP,s:64});for(let i=0;i<28;i++){const a=i/28*6.283;g.box(Math.cos(a)*1.84,.15,Math.sin(a)*1.84,.3,.02,.14,i%2?YL:BK,MT,{ry:-a+.6,b:.004});}
    for(const[x,z]of[[-1.55,-1.75],[1.75,-1.65]])g.box(x,.1,z,.95,.2,.95,GR,DK,{b:.04});
    for(const a of[.7,2.4,3.9,5.5])f.box(Math.cos(a)*3.1,.006,Math.sin(a)*3.1,1.9,.02,.09,0xff9a30,GL(1),{ry:-a,b:.001});
    // floor trenches with grating and cables
    for(const z of[-7.2,-12.2]){for(let x=-15.5;x<15.5;x+=.34)g.box(x,.02,z,.05,.05,.8,0x4a4d50,CH,{b:.006});for(const s of[-1,1])g.box(0,.03,z+s*.43,31,.06,.07,YL,MT,{b:.01});}
    const cable=(p,r=.035,c=0x0c0d0e)=>g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q=>new THREE.Vector3(...q))),18,r,6),0,0,0,c,[.1,.65,0]);
    for(const[p,c]of[[[[-1.5,.1,-1.9],[-2.1,.05,-3],[-1.2,.05,-4.4],[-2.6,.05,-5.6],[-3.4,.05,-7]],0],[[[1.8,.1,-2],[2.3,.05,-3],[1.4,.05,-4.6],[2.2,.05,-7]],0],[[[1.6,.1,-2],[1.3,.05,-3.4],[2.6,.05,-3.9],[3.4,.05,-4.4]],0x7a1c0e],[[[-1.4,.1,-2.1],[-.6,.05,-3.6],[.3,.05,-5],[-.4,.05,-7]],0x7a5a10]])cable(p,.035,c||0x0c0d0e);
    // bench with the patient on it
    const T=this.table=[-3.5,-4.3];g.box(T[0],.82,T[1],2.5,.12,1.05,ST,CH,{b:.03}).box(T[0],.74,T[1],2.3,.1,.9,BK,DK,{b:.02});for(const s of[-1,1])g.box(T[0]+s*.95,.38,T[1],.16,.74,.7,GR,DK,{b:.04}).box(T[0]+s*.95,.06,T[1],.4,.12,1.1,BK,DK,{b:.03});g.box(T[0],.72,T[1]+.5,2.2,.03,.03,0xffb347,GL(2),{b:.005});
    // tool cabinets, racks of spare parts, monitors
    const cab=(x,z,ry,c=RD,h=1.1)=>{const q=new THREE.Matrix4().makeRotationY(ry).setPosition(x,0,z);g.base=q;g.box(0,h/2+.1,0,1.25,h,.55,c,MT,{b:.03});for(let i=0;i<5;i++)g.box(0,.24+i*(h-.1)/5,.285,1.12,(h-.1)/5-.035,.03,c,MT,{b:.01}).box(0,.29+i*(h-.1)/5,.315,.8,.02,.025,ST,CH,{b:.005});for(const a of[-.5,.5])g.cyl(a,.06,.15,.06,.06,.05,BK,DK,{rz:HP,s:12});g.box(0,h+.13,0,1.28,.05,.58,BK,DK,{b:.01});for(let i=0;i<5;i++)g.box(-.45+R()*.9,h+.18,-.15+R()*.3,.05+R()*.2,.05,.05,ST,CH,{ry:R()*3,b:.01});g.base=null;};
    cab(-5.6,-3,1.1);cab(-2,-6.3,.15);cab(4.9,-3.4,-.9,0x2c4a52);cab(3.8,-8.9,-.2,YL);cab(-6.7,-8.6,.5,0x2c4a52);
    const mon=(x,y,z,ry,c=0x3ab8ff)=>{g.base=new THREE.Matrix4().makeRotationY(ry).setPosition(x,y,z);g.box(0,0,0,.95,.6,.06,BK,DK,{b:.015}).box(0,0,.033,.87,.52,.008,c,GL(.28),{b:.002});for(let i=0;i<8;i++)g.box(-.32+i*.09,-.14+.07*((i*5)%4)/2,.04,.05,.06+.07*((i*5)%4),.004,c,GL(1.8),{b:.001});g.ring(.24,.12,.04,.08,.008,0xffb020,GL(2.4),{s:20}).cyl(0,-.6,-.06,.025,.025,.9,BK,DK,{s:8});g.base=null;};
    mon(-2.3,1.9,-5.7,.25);mon(2.05,1.75,-4,-.45,0x40ffb0);mon(-5,1.9,-8,.5,0xff8a30);
    const shelf=(x,z,ry)=>{g.base=new THREE.Matrix4().makeRotationY(ry).setPosition(x,0,z);for(const a of[-1.3,1.3])for(const b of[-.35,.35])g.box(a,1.5,b,.08,3,.08,YL,MT,{b:.012});for(const y of[.35,1.25,2.15,3])g.box(0,y,0,2.7,.06,.8,GR,DK,{b:.01});for(let i=0;i<15;i++){const y=[.38,1.28,2.18][i%3],X=-1.1+R()*2.2,k=.1+R()*.16;i%2?g.cyl(X,y+k*1.2,0,k,k,k*2.3,[ST,RD,BK,0x6a5a30][i%4],MT,{s:12}):g.box(X,y+k,0,k*2.6,k*2,k*2.6,[GR,0x2c4a52,0x6a3a1c][i%3],MT,{ry:R(),b:.03});}g.base=null;};
    shelf(-8.4,-5.4,.9);shelf(6.6,-9.5,-.5);shelf(-12.5,-10,1.2);
    // gallows frame holding the heavy, and the scaffold round the giant
    const H=this.frame=[2.75,-5.9];for(const s of[-1,1])g.box(H[0]+s*1.25,1.75,H[1]-.75,.2,3.5,.24,YL,MT,{b:.04}).box(H[0]+s*1.25,.08,H[1]-.6,.5,.16,1.3,BK,DK,{b:.03}).box(H[0]+s*.8,2.05,H[1]-.45,.9,.1,.1,ST,CH,{b:.02});g.box(H[0],3.5,H[1]-.75,2.9,.26,.3,YL,MT,{b:.05});for(let i=0;i<9;i++)g.box(H[0]-1.2+i*.3,3.5,H[1]-.595,.11,.27,.012,BK,DK,{rz:.5,b:.002});g.box(H[0],3.34,H[1]-.6,2.2,.05,.08,0xffe2c0,GL(4),{b:.01});
    const D=this.giant=[2.2,-17.6];for(const s of[-1,1]){for(const z of[-2.2,2])g.box(D[0]+s*4.1,3,D[1]+z,.18,6,.18,YL,MT,{b:.03});for(const y of[2.5,4.7]){g.box(D[0]+s*3.75,y,D[1],1.1,.08,4.6,GR,DK,{b:.02});for(const h of[.5,1])g.box(D[0]+s*4.1,y+h,D[1],.05,.05,4.5,YL,MT,{b:.01});}for(let i=0;i<9;i++)g.box(D[0]+s*4.25,.5+i*.55,D[1]+1.2,.05,.05,.6,ST,CH,{b:.01});for(const y of[1.3,3.6])g.box(D[0]+s*4.1,y,D[1]-.1,.07,.07,4.9,YL,MT,{rx:s*.5,b:.01});}
    // overhead rail that carries spare parts across the yard
    g.box(0,7.05,-10,31,.22,.16,BK,DK,{b:.03}).box(0,6.9,-10,31,.07,.34,YL,MT,{b:.01});for(let x=-14;x<15;x+=4)g.cyl(x,9,-10,.04,.04,4,BK,DK,{s:6});
    // gantry crane
    for(const s of[-1,1])g.box(s*13.5,8.4,-7,.6,.5,32,BK,DK,{b:.08});g.box(0,8.8,-5.2,28,.8,1,YL,MT,{b:.12}).box(0,8.3,-5.2,27,.14,.4,BK,DK,{b:.03});for(let i=0;i<20;i++)g.box(-12.4+i*1.3,8.8,-4.69,.42,.8,.02,BK,DK,{rz:.5,b:.003});
    W.signs.push(['HAZ',-3.5,.02,-2.9,3.4,.45,'floor'],['DNG',2.8,.02,-3.9,2.4,.5,'floor'],['HAZ',.6,.02,-12.9,9,.9,'floor'],['BAY',-15.9,5.2,-9,11,1.4,HP],['STEP',-.1,.02,3.1,2.2,.34,'floor']);
    const one=(t,x,z,o)=>W.prop(t,x,W.defH(t),z,o);one('cell',-7.2,-11);one('cell',-8.2,-11.4);one('cryo',7.6,-12.6);one('tank',8.6,-6,{ry:HP});one('pipe',-5.8,-5.2);one('crate',5.6,-11.6,{tint:0x6a5a30});one('crate',5.5,-12.9,{tint:0x2c4a52});for(const[x,z]of[[-5.9,-10.9],[-6.5,-11.5],[5.2,-7.2],[-7.9,-3.4]])one('barrel',x,z);one('rack',-9.6,-14,{ry:.9});
    // work lights. The grid is a floor plan, so these also model the robot standing at the centre
    const LV=this.level=.52,lamp=(x,z,y,c,I,r)=>W.lampAt(x,z,y,c,I*LV,r),li=(x,z,r,c,I)=>W.light(x,z,r,c,I*LV);
    lamp(-3.5,-4.3,4.6,0xffe2c2,2.6,6.5);lamp(2.8,-5,4.4,0xffe2c2,2.2,6.5);lamp(-3.6,-9.6,5.8,0xffd0a0,2.4,7);lamp(3.2,-10.8,5.8,0xbfe0ff,2.2,7);lamp(-8,-7,5.8,0xffb070,1.9,8);lamp(8,-8,5.8,0xffb070,1.6,8);li(-4,-15,10,0xff9a50,2);li(6,-15,10,0xff9a50,2);
    this.key=li(-2.3,2.9,8,0xffe6cc,3.3);this.rim=li(2.9,-2.1,6,0x58b0ff,5.5);this.rim2=li(-2.7,-2.2,5.5,0xff6a24,4);li(0,-25,20,0x6aa0ff,4.2);li(-14,-4,9,0xff6a20,1.6);li(13,-4,9,0xff6a20,1.4);
    W.finish(G.g.q.cones);
    // turntable, arms, curtains, hooks
    const mat=G.bots.mat,tb=new Geo(.9).cyl(0,0,0,1.5,1.55,.1,0x5a5e60,CH,{s:56}).ring(0,.05,0,1.46,.02,0xb0b4b6,CH,{rx:HP,s:56}).ring(0,.052,0,.95,.012,BK,DK,{rx:HP,s:48});for(let i=0;i<12;i++){const a=i*.5236;tb.box(Math.cos(a)*1.2,.052,Math.sin(a)*1.2,.42,.012,.05,i%3?BK:0xa8741c,DK,{ry:-a,b:.002});}
    const im=(geo,n,sh=true)=>{const m=new THREE.InstancedMesh(geo.build(),mat,n);m.frustumCulled=false;m.castShadow=sh;m.receiveShadow=true;for(let i=0;i<n;i++)m.setColorAt(i,new THREE.Color(1,1,1));this.scene.add(m);return m;};
    this.disc=im(tb,1);this.hook=im(new Geo(1).cyl(0,.55,0,.02,.02,1.1,0x6a7074,CH,{s:6}).box(0,1.1,0,.34,.16,.22,0x1d2023,DK,{b:.03}).ring(0,-.06,0,.09,.022,0xb0b4b6,CH,{s:16}),9);this.chain=im(new Geo(1).cyl(0,-.5,0,.022,.022,1,0x6a7074,CH,{s:6}).ring(0,-1,0,.02,.01,0xb0b4b6,CH,{s:8}),5,false);
    const ar=this.arms=new Arms(this.scene,mat,8);this.a={L:ar.add(-1.55,.2,-1.75,1.18,{yaw:.6,c:0xa8741c}),R:ar.add(1.75,.2,-1.65,1.18,{yaw:-.6,c:0xa8741c}),T:ar.add(-4.9,0,-5.2,1,{c:0x8e1f14}),H:ar.add(1.15,0,-7,1.05,{c:0xa8741c}),H2:ar.add(4.4,0,-5.2,.95,{c:0x55595c}),G1:ar.add(D[0]-3.65,2.54,D[1]+1,1.6,{c:0xa8741c}),G2:ar.add(D[0]+3.6,4.74,D[1]+.8,1.6,{c:0xa8741c})};
    // welding curtains: strips of orange plastic that glow when a torch is lit behind them
    this.cur=[];for(const[x,z,ry]of[[-6.3,-6.4,.5],[5.4,-6.6,-.5]]){const c=new THREE.Mesh(new THREE.PlaneGeometry(2.8,2.4),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{k:{value:0},t:{value:0}},vertexShader:'varying vec2 v;uniform float t;void main(){v=uv;vec3 p=position;p.z+=sin(p.x*9.+t)*.03*(1.-uv.y)+sin(p.x*40.)*.02;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:'varying vec2 v;uniform float k;void main(){float s=fract(v.x*11.);float e=smoothstep(0.,.08,s)*smoothstep(1.,.9,s);vec2 q=v-vec2(.5,.45);float g=exp(-dot(q,q)*9.);vec3 c=vec3(.5,.09,.015)*(.25+.35*e)+vec3(3.2,.75,.12)*g*k*(.5+e*.5);gl_FragColor=vec4(c,.62+.2*(1.-e));}'}));c.position.set(x,1.35,z);c.rotation.y=ry;c.renderOrder=4;this.scene.add(c);this.cur.push(c);g;}
    this.crew();}
  // ---- the robots being mended ----
  crew(){const B=this.G.bots,mk=(n,x,z,o={})=>{if(!this.has(n))return null;const r=B.make(n);r.far=o.far||false;return{r,n,x,z,st:{x,y:o.y||0,z,yaw:o.yaw||0,vx:0,vz:0,aim:AIM(Math.sin(o.yaw||0),o.ay||0,Math.cos(o.yaw||0)),...o.st}};};
    const c=this.c={patient:mk('trooper',0,0,{st:{relaxed:true}}),heavy:mk('heavy',this.frame[0],this.frame[1],{yaw:-.25,st:{relaxed:true}}),smith:mk('crusher',-5.15,-10.2,{yaw:HP}),hunter:mk('hunter',-3.3,-10.2,{yaw:-.5}),hung:mk('reaper',3.3,-10.9,{st:{flail:true,air:true}}),giant:mk('dread',this.giant[0],this.giant[1],{yaw:-.12,ay:-.08}),boss:mk('foreman',-8,-13.4),lost:mk('trooper',-1,-7.9),w1:mk('wasp',-2,-15,{y:5.2}),w2:mk('wasp',4,-14.4,{y:3.6}),w3:mk('wasp',-12,-8.6,{y:5.6})};
    if(this.G.g.qn!=='high')for(const k in c)if(c[k])c[k].r.far=true;
    if(c.patient){c.patient.r.hide.gun=c.patient.r.hide.faR=true;}if(c.heavy)c.heavy.r.hide.faR=true;if(c.lost){c.lost.r.hide.head=c.lost.r.hide.gun=true;c.lost.dir=1;}if(c.hunter)c.hunter.r.hide.gun=true;if(c.giant)c.giant.r.hide.gunL=c.giant.r.hide.plR=true;if(c.boss)c.boss.dir=1;
    this.rail=[['hunter','torso'],['crusher','uaR'],['trooper','pelvis'],['heavy','torso'],['reaper','torso'],['heavy','shR'],['marauder','gunL'],['trooper','torso'],['crusher','torso']].filter(q=>this.has(q[0]));this.gag={t:0,n:0,sink:0,y:0,vy:0};this.jobs={};}
  // a torch that stutters on and off. near: how much detail it deserves
  torch(id,p,dt,o={}){const J=this.jobs[id]||(this.jobs[id]={on:false,t:rnd(1),p:new THREE.Vector3()});J.t-=dt;if(J.t<0){J.on=!J.on;J.t=J.on?rnd(.5,1.8):rnd(.25,1.3);}J.p.copy(p);if(!(J.on||o.force))return false;this.torchOn=true;const fx=this.G.fx,f=rnd(.6,1.15),s=o.s||1,c=o.c||[5,8,13];
    fx.add(P.GLOW,p.x,p.y,p.z,0,0,0,.05,.13*s*f,.05*s,c[0]*1.6,c[1]*1.6,c[2]*1.6);fx.add(P.GLOW,p.x,p.y,p.z,0,0,0,.05,.62*s*f,.5*s*f,c[0]*.1,c[1]*.1,c[2]*.1);
    const n=(o.n||70)*this.rate*dt;for(let i=Math.floor(n+Math.random());i>0;i--){const a=rnd(6.28),q=rnd(.4,2.6)*Math.sqrt(s);fx.add(P.SPARK,p.x,p.y,p.z,Math.cos(a)*q+(o.dx||0)*2,rnd(-.3,3.2)*Math.sqrt(s),Math.sin(a)*q+(o.dz||0)*2,rnd(.5,1.25),.016*Math.sqrt(s)*(o.z||1),.003,11,rnd(4,6.5),rnd(.9,2),1,8.5,.5);}
    if(Math.random()<dt*7)fx.add(P.SMOKE,p.x,p.y+.1,p.z,rnd(-.1,.1),rnd(.4,.9),rnd(-.1,.1),rnd(1.2,2.4),.1*s,.75*s,.12,.13,.15,.18,-.1,.4);
    if(o.light!==0&&Math.random()<.5)fx.light(p.x,p.y+.15,p.z+.15,0x9ac8ff,(o.light||26)*f,.09,8*Math.max(1,s*.8));return true;}
  show(k){return this.c[k]&&this.c[k].r;}
  update(dt,t){const G=this.G,B=G.bots,c=this.c,ar=this.a,fx=G.fx;this.t=t;this.rate=G.g.qn==='low'?.5:G.g.qn==='medium'?.8:1;const P3=(k,d)=>{pose(c[k].r,c[k].st,d??dt);};
    // patient on the bench: lies still, then decides to run for it
    if(this.show('patient')){const a=c.patient,run=smooth(.55,.75,Math.sin(t*.55)*.5+.5);a.st.vz=run*4.2;a.st.flail=false;a.st.yaw=0;P3('patient');const r=a.r;r.root.rotation.set(-HP,0,-HP+.02*Math.sin(t*19)*run,'YXZ');r.root.position.set(this.table[0]+1.05,1.1+.02*Math.sin(t*23)*run,this.table[1]);r.o.head.rotation.set(.3+.25*Math.sin(t*2.2),.6*Math.sin(t*1.3),0);r.root.updateMatrixWorld(true);B.draw(r);
      v.set(0,.15,.16).applyMatrix4(r.o.torso.matrixWorld);v.x+=Math.sin(t*1.7)*.12;v.z+=Math.cos(t*1.3)*.08;ar.T.want.copy(v);ar.T.wd.set(.35,-1,.25).normalize();this.torch('T',ar.T.tip,dt,{light:24});B.put('trooper','faR',at(this.table[0]-.2,.98,this.table[1]+.33,HP,0,1.2));}
    // heavy getting its arm back: the hoist lowers it, the torch fixes it, it is the wrong way round, up it goes again
    if(this.show('heavy')){const a=c.heavy;a.st.twist=Math.sin(t*.6)*.06;P3('heavy');const r=a.r;r.o.head.rotation.y=.5*Math.sin(t*.9);r.o.head.rotation.x=.25;r.root.updateMatrixWorld(true);B.draw(r);const k=(t*.11)%1,h=k<.25?1-smooth(0,.25,k):k>.8?smooth(.8,1,k):0;
      u.setFromMatrixPosition(r.o.faR.matrixWorld);const x=u.x-.03,y=u.y+h*2.6,z=u.z+.03;B.put('heavy','faR',at(x,y,z,Math.sin(t*2)*.1*h,-.25+h*1.6,Math.sin(t*1.6)*.12*h,1.42));this.chains=[[x,11,z,11-y-.1]];
      const on=h<.02;ar.H.want.set(x-.12+Math.sin(t*3)*.05,y+.04,z-.08);ar.H.wd.set(.8,-.35,.6).normalize();ar.H2.want.copy(on?u.set(x+.95+Math.sin(t*2.3)*.1,1.55+Math.cos(t*1.9)*.25,z+.2):ar.H2.home);ar.H2.wd.set(-.8,-.5,-.1).normalize();if(!on)ar.H.want.y+=.5;if(on)this.torch('H',ar.H.tip,dt,{light:22});this.torch('H2',ar.H2.tip,on?dt:0,{light:0,n:on?40:0,c:on?[9,6,2]:[0,0,0]});}
    else this.chains=[];
    // the crusher fixes a hunter the traditional way
    if(this.show('smith')&&this.show('hunter')){const q=this.gag,S=c.smith,N=c.hunter,T=q.t=(q.t+dt)%8.5;let sw=0;for(let i=0;i<4;i++){const k=(T-1-i*.95)/.6;if(k>0&&k<1)sw=k;if(T>1.3+i*.95&&q.n===i){q.n++;if(i<3){q.sink=.17*(i+1);u.set(N.x-.25,1.7-q.sink,N.z);fx.sparks(u.x,u.y,u.z,.3,.5,.4,16,[1,.65,.25],5);G.sound('hammer',null,.46);}else{q.vy=8.2;q.y=.01;fx.sparks(N.x,1.7,N.z,0,1,0,34,[1,.65,.25],8);fx.light(N.x,2,N.z,0xffa050,40,.3,9);G.sound('hammer',null,.45);G.sound('headPing',null,.62);}}}
      if(T<.5)q.n=0;if(q.y>0){q.vy-=9*dt;q.y+=q.vy*dt;if(q.y<=0){q.y=0;q.vy=0;q.sink=0;G.sound('clank',null,.3);fx.sparks(N.x,1.9,N.z,0,.4,0,8);}}S.st.swing=sw;S.st.aim.set(1,-.1,0);S.st.recoil=sw*.4;P3('smith');B.draw(S.r);
      N.sk=damp(N.sk||0,q.sink,18,dt);N.st.sink=N.sk;N.st.crouch=N.sk*.9;N.st.flail=q.y>0;N.st.relaxed=q.y<=0;N.r.hide.head=q.y>0;P3('hunter');N.r.o.head.rotation.z=.12*Math.sin(t*3)*(q.sink>0);N.r.root.updateMatrixWorld(true);B.draw(N.r);if(q.y>0){N.r.o.head.matrixWorld.decompose(v,q4,s3);const Y=v.y+q.y,X=v.x,Z=v.z,sc=s3.x;B.put('hunter','head',at(X,Y,Z,q.y*3.2,q.y*2,0,sc));}}
    // reaper hung up by the heels, not enjoying it
    if(this.show('hung')){const a=c.hung,sw=Math.sin(t*1.3)*.16;P3('hung');const r=a.r;r.root.rotation.set(0,t*.35,Math.PI+sw,'XYZ');r.root.position.set(a.x+Math.sin(sw)*3,4.5,a.z);r.root.updateMatrixWorld(true);B.draw(r);this.chains.push([a.x+Math.sin(sw)*2.9,11,a.z,6.5,sw*.5]);if(Math.random()<dt*2)fx.sparks(a.x,2.3,a.z,0,-.3,0,4,[1,.7,.3],3);}
    // dreadnought on the scaffold
    if(this.show('giant')){const a=c.giant;a.st.aim.set(Math.sin(-.12+Math.sin(t*.25)*.35),-.1,Math.cos(-.12+Math.sin(t*.25)*.35));P3('giant');a.r.root.updateMatrixWorld(true);B.draw(a.r);const[gx,gz]=this.giant;ar.G1.want.set(gx-1.45+Math.sin(t*.8)*.2,3.2+Math.sin(t*1.1)*.3,gz+1.35);ar.G1.wd.set(1,-.2,-.1).normalize();ar.G2.want.set(gx+1.5,3.9+Math.sin(t*.7)*.4,gz+1.1+Math.cos(t*.9)*.3);ar.G2.wd.set(-1,-.5,0).normalize();this.torch('G1',ar.G1.tip,dt,{s:2,n:80,light:55});this.torch('G2',ar.G2.tip,dt,{s:2,n:80,light:0});}
    if(this.show('w1')){for(const[k,a0,R,y]of[['w1',0,3.6,5.4],['w2',2.6,4,4]]){const a=c[k],an=Math.sin(t*.3+a0)*1.1+a0*.25,x=this.giant[0]-.4+Math.sin(an)*R,z=this.giant[1]+Math.cos(an)*R+.8;a.st.vx=(x-a.st.x)/Math.max(dt,.001)*.4;a.st.vz=0;a.st.x=x;a.st.z=z;a.st.y=y+Math.sin(t*.8+a0)*.35;a.st.yaw=Math.atan2(this.giant[0]-x,this.giant[1]-z);P3(k);a.r.root.updateMatrixWorld(true);B.draw(a.r);}}
    // delivery drone crosses the yard with a part on a cable
    if(this.show('w3')){const a=c.w3,k=(t*.045)%1,x=lerp(-15,15,k),z=-8.9+Math.sin(k*9)*.8;a.st.x=x;a.st.z=z;a.st.y=4.9+Math.sin(t)*.2;a.st.yaw=HP;a.st.vx=3.5;P3('w3');a.r.root.updateMatrixWorld(true);B.draw(a.r);const sg=Math.sin(t*2)*.12;B.put('heavy','shR',at(x-.3+sg,3.2,z,0,t*.5,sg,1.42));this.chains.push([x,4.6,z,1.2,sg*.6]);}
    // yard boss on his rounds
    if(this.show('boss')){const a=c.boss,s=a.st;if(s.x>7.5)a.dir=-1;if(s.x<-9.5)a.dir=1;s.yaw+=clamp(Math.atan2(Math.sin(a.dir*HP-s.yaw),Math.cos(a.dir*HP-s.yaw)),-dt*1.3,dt*1.3);s.vx=Math.sin(s.yaw)*1.25;s.vz=0;s.x+=s.vx*dt;s.aim.set(Math.sin(s.yaw)*.8,-.15,Math.cos(s.yaw)*.8+.55).normalize();s.relaxed=true;P3('boss');a.r.root.updateMatrixWorld(true);B.draw(a.r);}
    // a trooper looking for its head, which is watching from the cabinet
    if(this.show('lost')){const a=c.lost,s=a.st;if(s.x>1.9)a.dir=-1;if(s.x<-1.6)a.dir=1;const w0=a.dir*HP+Math.sin(t*1.7)*.5;s.yaw+=clamp(Math.atan2(Math.sin(w0-s.yaw),Math.cos(w0-s.yaw)),-dt*2.4,dt*2.4);const sp=.95*(Math.sin(t*.9)>-.5?1:0);s.vx=Math.sin(s.yaw)*sp;s.vz=Math.cos(s.yaw)*sp;s.x+=s.vx*dt;s.z=clamp(s.z+s.vz*dt,-8.5,-7.4);s.aim.set(Math.sin(s.yaw),-.3+.3*Math.sin(t*2.6),Math.cos(s.yaw)).normalize();P3('lost');a.r.root.updateMatrixWorld(true);B.draw(a.r);if(Math.random()<dt*1.5){v.set(0,.46,-.04).applyMatrix4(a.r.o.torso.matrixWorld);fx.sparks(v.x,v.y,v.z,0,.6,0,6,[.6,.85,1],3);}
      B.put('trooper','head',at(-2,1.33,-6.2,0,Math.atan2(s.x+2,s.z+6.2)*.0+clamp(Math.atan2(s.x+2,Math.abs(s.z+6.2)),-1.3,1.3),.05*Math.sin(t*3)));}
    // rail, chains, turntable
    let n=0;const L=27;this.rail.forEach(([k,q],i)=>{const x=((i*3+t*.55)%L)-L/2,sg=Math.sin(t*1.4+i)*.07;this.hook.setMatrixAt(n++,at(x,5.75,-10,0,0,sg));B.put(k,q,at(x-sg*.5,5.25-(/torso/.test(q)?.55:0),-10,0,i*1.3+Math.sin(t*.5+i)*.3,sg,1.05));});this.hook.count=n;this.hook.instanceMatrix.needsUpdate=true;
    this.chains.forEach(([x,y,z,l,rz=0],i)=>{m4.compose(v.set(x,y,z),q4.setFromEuler(e3.set(0,0,rz)),s3.set(1,l,1));this.chain.setMatrixAt(i,m4);});this.chain.count=this.chains.length;this.chain.instanceMatrix.needsUpdate=true;
    // steam, embers
    if(Math.random()<dt*5)fx.add(P.SMOKE,pick([-6,-1,4])+rnd(-.5,.5),.1,pick([-7.2,-12.2]),0,rnd(.5,1),0,rnd(1.6,3),.15,1.1,.2,.21,.23,.16,-.05,.3);
    for(const[i,c]of this.cur.entries()){const j=this.jobs[i?'H':'T'];c.material.uniforms.k.value=damp(c.material.uniforms.k.value,j?.on?rnd(.5,1.2):.05,20,dt);c.material.uniforms.t.value=t;}
    this.w.update(dt,t);}
  turn(y){this.disc.setMatrixAt(0,at(0,.19,0,0,y));this.disc.instanceMatrix.needsUpdate=true;}
}
export const DECK=.24;
