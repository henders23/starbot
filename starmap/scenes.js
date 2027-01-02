// The short scenes between missions, drawn by the war map. The words and their order are in js/story/script.js; the third
// item of each line there is a cue, and CUES below says what the picture does for it: the set, the camera, and who does what.
// The captions set the pace (js/story/teller.js), so a picture lasts exactly as long as its line.
//   start(key,{env,low,act})   show(cue)   frame(dt,k,talk)   stop()
// k is how far through the line we are, talk is who is speaking. Kiln is the small warm light inside your robot's head.
import * as T from '../vendor/three.module.min.js';
import {V,cl,seg,ss,spr,pts,mat,TINT,TEX,NOISE,seeded,still} from './kit.js';
import {KINDS,SRC,mats} from './hulls.js';
import {blackHole} from './galaxy.js';
import {bot} from './bot.js';
const PI=Math.PI,lerp=(a,b,k)=>a+(b-a)*k,L3=(a,b,k)=>a.map((x,i)=>lerp(x,b[i],k));
const ACT=[{sky:[.34,.15,.06],key:0xffb680,rim:0x7fa8d8},{sky:[.16,.09,.34],key:0xb9a4ff,rim:0x7f8cff},{sky:[.36,.05,.03],key:0xff8a66,rim:0xff5a3a}];
// cue: {set, a: camera [x,y,z, look x,y,z, field of view] at the start of the line, b: the same at the end, ...what to do}
// sets: room (a hold with a big window), forge (the foundry), space, home (a city at night)
const CUES={
  passenger:{still:{set:'room',a:[1.5,1.5,2.3,-.1,1.25,0,30],b:[1.15,1.48,1.9,-.1,1.3,0,30],sit:1},
    look:{set:'room',a:[2.6,1.9,3.6,-.6,1.25,-1.2,38],b:[1.9,1.8,3.9,-.5,1.3,-1.6,38],sit:1,turn:1},go:{set:'room',a:[-1.4,.6,2.9,0,1.35,0,38],b:[-1.7,.5,3.3,0,1.5,0,38],rise:1}},
  oneshort:{hall:{set:'forge',a:[5.2,5.4,-7.4,0,1,-1,44],b:[4.2,4.6,-5.6,0,1.1,0,44],belt:1},
    sterling:{set:'forge',a:[.9,1.9,1.9,0,2.66,-1.1,38],b:[.5,2.0,1.5,0,2.72,-1.1,36],sv:[0,1.1,-1.1,0]},
    behind:{set:'forge',a:[3.6,3,2.6,0,1.9,-1.9,40],b:[3.1,2.8,2.1,0,1.9,-1.9,38],sv:[.05,1.1,-2.85,0],me:[0,1.1,-.35,0]},
    push:{set:'forge',a:[3.5,2.7,3.2,0,1.8,-1.2,44],b:[3.5,1.7,4.4,0,1.5,-.2,48],sv:[.05,1.1,-2.85,0],me:[0,1.1,-.35,0],push:1}},
  gate:{call:{set:'room',a:[2.9,1.7,2.8,-.1,1.15,.3,42],b:[2.5,1.6,2.9,-.1,1.2,.3,40],holo:1},
    near:{set:'room',a:[.95,1.72,-.55,-.35,1.72,1.6,36],b:[.75,1.72,-.3,-.4,1.74,1.6,32],holo:1,side:1},off:{set:'room',a:[1.5,1.6,1.9,-.1,1.5,-.35,36],b:[1.2,1.6,1.6,-.1,1.55,-.35,34],holo:-1}},
  chair:{bridge:{set:'room',a:[-2.6,2.4,4.4,.5,.9,-1.2,42],b:[-2,2.1,4.1,.5,1,-1.2,42],chair:1,stand:1},
    call:{set:'room',a:[2.9,1.7,2.8,-.1,1.15,.3,42],b:[2.5,1.6,2.9,-.1,1.2,.3,40],holo:1,chair:1},
    near:{set:'room',a:[.95,1.72,-.55,-.35,1.72,1.6,36],b:[.75,1.72,-.3,-.4,1.74,1.6,32],holo:1,side:1,chair:1},off:{set:'room',a:[1.5,1.6,1.9,-.1,1.5,-.35,36],b:[1.2,1.6,1.6,-.1,1.55,-.35,34],holo:-1,chair:1}},
  dark:{hole:{set:'space',a:[-9,3.5,26,4,0,-20,46],b:[-5,3,22,5,0,-20,46],hole:1,junk:1},look:{set:'room',a:[1.5,1.6,2.9,-.4,1.35,-1.6,44],b:[1,1.55,3.3,-.4,1.4,-1.8,44],stand:1,turn:2},go:{set:'room',a:[1.1,1.7,1.8,0,1.72,0,30],b:[.9,1.72,1.6,0,1.75,0,30],stand:1}},
  furnace:{still:{set:'room',a:[1.5,1.5,2.3,-.1,1.25,0,32],b:[1.3,1.48,2.1,-.1,1.3,0,30],sit:1},hall:{set:'forge',a:[0,3.4,-12,0,1.5,4,46],b:[0,2.8,-9,0,1.4,4,46],belt:1},
    belt:{set:'forge',a:[-2.3,2.7,-8.5,.3,1.1,-3.5,42],b:[-1.9,2.3,-4,.2,1.1,2,42],belt:1},reach:{set:'room',a:[1,1.5,1.7,0,1.42,0,30],b:[.85,1.48,1.5,0,1.45,0,28],sit:1,hand:1},
    wait:{set:'room',a:[.62,1.46,1.05,0,1.46,.1,28],b:[.58,1.46,1,0,1.46,.1,27],sit:1,hand:2},lower:{set:'room',a:[1,1.5,1.7,0,1.4,0,30],b:[1.2,1.5,2,0,1.38,0,30],sit:1,hand:3},go:{set:'room',a:[-1.4,.6,2.9,0,1.35,0,38],b:[-1.7,.5,3.3,0,1.5,0,38],rise:1}},
  offer:{call:{set:'room',a:[-2.9,1.7,2.8,.1,1.15,.3,42],b:[-2.5,1.6,2.9,.1,1.2,.3,40],holo:1},near:{set:'room',a:[.95,1.72,-.55,-.35,1.72,1.6,36],b:[.75,1.72,-.3,-.4,1.74,1.6,32],holo:1,side:1},
    shot:{set:'room',a:[2.7,1.5,1.9,0,1.35,.7,42],b:[2.9,1.5,2,0,1.35,.6,42],holo:-2,shoot:1}},
  deep:{break:{set:'space',a:[-14,5,24,0,0,-4,46],b:[-10,4,21,0,0,-5,46],hole:1,halves:1},hang:{set:'space',a:[1.9,3,3.1,.25,.1,-1.4,48],b:[1.6,2.9,2.7,.3,0,-1.6,46],hole:1,ledge:1},
    fall:{set:'space',a:[1.3,2.7,3.2,-.1,0,-1.8,44],b:[1,2.5,3.4,1.5,-.8,-9,44],hole:1,ledge:2},gone:{set:'space',a:[-1.5,1.9,4.2,1.2,.8,-6,42],b:[-1.9,2,4.9,1.4,.9,-6,42],hole:1,ledge:3}},
  names:{fleet:{set:'space',a:[-26,7,26,6,0,-22,44],b:[-20,5,20,6,0,-22,44],fleet:1},ship:{set:'space',a:[-9,1.2,8.5,4,.4,-2,46],b:[3,.9,7.5,12,.2,-3,46],fleet:1,pass:1},go:{set:'room',a:[-1.4,.6,2.9,0,1.35,0,38],b:[-1.7,.5,3.3,0,1.5,0,38],stand:1}},
  last:{call:{set:'room',a:[2.9,1.7,2.8,-.1,1.15,.3,42],b:[2.5,1.6,2.9,-.1,1.2,.3,40],holo:1},near:{set:'room',a:[.95,1.72,-.55,-.35,1.72,1.6,36],b:[.75,1.72,-.3,-.4,1.74,1.6,32],holo:1,side:1},off:{set:'room',a:[1.5,1.6,1.9,-.1,1.5,-.35,36],b:[1.2,1.6,1.6,-.1,1.55,-.35,34],holo:-1}},
  degree:{still:{set:'room',a:[1.5,1.5,2.3,-.1,1.25,0,32],b:[1.3,1.48,2.1,-.1,1.3,0,30],sit:1},fire:{set:'forge',a:[2.9,1.9,5.6,0,.9,1.6,38],b:[2.3,1.7,5,0,.9,1.5,36],melt:1},
    hand:{set:'forge',a:[-2.4,1.5,4.7,0,.9,1.5,36],b:[-2,1.3,4.3,0,.9,1.5,34],melt:2},cool:{set:'forge',a:[1.4,1.2,5,0,.7,2,34],b:[1.1,1.05,4.4,0,.72,2,32],melt:3},go:{set:'room',a:[-1.4,.6,2.9,0,1.35,0,38],b:[-1.7,.5,3.3,0,1.5,0,38],rise:1}},
  lights:{fleet:{set:'space',a:[-26,7,26,6,0,-22,44],b:[-18,4,18,6,0,-22,44],fleet:2},pour:{set:'home',a:[-7,5,13,0,16,-40,50],b:[-5,4.4,11,0,13,-40,50],pour:1,lit:0},city:{set:'home',a:[3,3,9,0,7,-40,46],b:[2.2,2.8,7.6,0,5,-40,46],pour:.6,lit:.04},
    lights:{set:'home',a:[1.3,2.3,5.6,-1,3.6,-40,44],b:[1.9,2.5,7.4,-1,4,-40,44],lit:1},end:{set:'home',a:[.9,1.75,3.2,0,1.66,0,34],b:[.7,1.75,2.5,0,1.7,0,32],lit:1,face:1}}};

const TOP=1.1,MOLTEN=NOISE+`varying vec3 p;uniform float t,k;void main(){float a=n(vec3(p.xz*.7,t*.14))*.6+n(vec3(p.xz*2.3,t*.3))*.4,c=smoothstep(.34,.74,a);gl_FragColor=vec4(mix(vec3(.2,.02,.004),mix(vec3(1.5,.24,.02),vec3(2.2,1.1,.3),smoothstep(.6,1.,c)),c)*k,1.);}`;
const VP='varying vec3 p,nn,e;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;nn=normalize(mat3(modelMatrix)*normal);e=normalize(cameraPosition-p);gl_Position=projectionMatrix*viewMatrix*w;}';
export function makeScenes(R,cam){
  const S=new T.Scene();S.background=new T.Color(0x020304);const rnd=seeded(77),key=new T.DirectionalLight(0xffffff,3),rim=new T.DirectionalLight(0xffffff,4),fill=new T.HemisphereLight(0x8fa4b4,0x2a2018,.6);S.add(key,rim,fill,key.target,rim.target);
  const sets={},grp=n=>{const g=sets[n]=new T.Group();g.visible=false;S.add(g);return g;},met=(c,r=.5,m='hull')=>new T.MeshStandardMaterial({color:c,metalness:.65,roughness:r,map:TEX[m+'c'],normalMap:TEX[m+'n'],envMapIntensity:1.1}),box=(g,m,x,y,z,a,b,c,ry=0,rx=0,rz=0)=>{const o=new T.Mesh(new T.BoxGeometry(a,b,c),m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);g.add(o);return o;},glowM=c=>new T.MeshBasicMaterial({color:c,toneMapped:false});
  let B=null,svL,me,sv,ghost,rob=[],kiln,kilnL,run=null,cue=null,t=0,T0=0,low=false,act=0,last=null,smoke=0;
  const holoU={t:{value:0},k:{value:0}},holoM=new T.ShaderMaterial({uniforms:holoU,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:'varying vec3 p,nn,e;uniform float t,k;void main(){vec4 w=modelMatrix*vec4(position,1.);float j=step(.985,fract(sin(floor(w.y*16.)*12.9+floor(t*13.))*437.5));w.x+=j*.1+(1.-k)*sin(w.y*60.+t*40.)*.16;p=w.xyz;nn=normalize(mat3(modelMatrix)*normal);e=normalize(cameraPosition-p);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:'varying vec3 p,nn,e;uniform float t,k;void main(){float f=pow(1.-abs(dot(normalize(nn),normalize(e))),1.6),l=.62+.38*sin(p.y*150.-t*7.),h=dot(normalize(nn),vec3(.3,.8,.5))*.5+.5;gl_FragColor=vec4((vec3(.42,.72,1.)*(f*1.15+.05)+vec3(.55,.66,.75)*h*h*.3)*l*k*(.9+.1*sin(t*31.)),1.);}'});
  const poolU={t:{value:0},k:{value:1}},flowU={t:{value:0},k:{value:1}};
  const flowM=()=>new T.ShaderMaterial({uniforms:flowU,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,vertexShader:VP.replace('varying vec3 p,nn,e;','varying vec3 p,nn,e;varying vec2 q;').replace('{vec4','{q=uv;vec4'),fragmentShader:NOISE+'varying vec3 p,nn,e;varying vec2 q;uniform float t,k;void main(){float f=n(vec3(q.x*9.,q.y*16.+t*5.,1.)),c=pow(abs(dot(nn,e)),1.3);gl_FragColor=vec4(mix(vec3(1.6,.3,.03),vec3(3.,1.7,.6),f)*c*(.4+f)*k,1.);}'});
  // ---- sets ----
  const win={};
  function room(){const g=grp('room'),wall=met(0x6a6c6c,.5),dk=met(0x2c3032,.45,'floor'),fl=met(0x6d6a64,.5,'floor'),hot=glowM(0xff7a34),ice=glowM(0x9fdcf4);
    const f=new T.Mesh(new T.PlaneGeometry(16,12).rotateX(-PI/2),fl);f.geometry.attributes.uv.array.forEach((v,i,a)=>a[i]=v*5);f.position.z=1;g.add(f);
    // the window wall: three tall panes between thick ribs
    box(g,wall,0,4.15,-3.6,16,1.5,.7);box(g,wall,0,.3,-3.6,16,.6,.8);for(const x of[-5.1,-1.72,1.72,5.1]){box(g,dk,x,2,-3.5,.34,4,.7);box(g,wall,x,2,-3.2,.16,4,.3);}for(const s of[-1,1]){box(g,wall,s*7,2.4,1,.6,5,10);for(let i=0;i<4;i++){box(g,dk,s*6.6,2.4,-2+i*2.1,.5,5,.35);box(g,i%2?hot:ice,s*6.55,2.5,-1+i*2.1,.05,.07,1.1);}}
    box(g,dk,0,5,1,16,.3,10);for(let i=0;i<4;i++)box(g,wall,0,4.75,-2+i*2.1,16,.3,.3);box(g,wall,0,2.4,7,16,5,.5);
    // what has collected in the hold
    for(const[x,z,a,h,r]of[[-2.9,-2.1,1.1,.9,.2],[-3.1,-2.2,.8,.7,.5],[3.2,-2.3,1.2,1,-.2],[4.4,-1.4,.9,.8,.4],[-4.6,.2,1,1.1,.1],[4.9,1.6,1.2,1.2,.3]]){box(g,i(x)?met(0x7a5a2c,.5,'armor'):met(0x4c5558,.5,'armor'),x,x===-3.1?1.25:h/2,z,a,h,a,r);}
    win.seat=box(g,met(0x6b6a60,.5,'armor'),0,.31,-.02,1,.62,.8,.12);
    // an admiral's chair
    const c=win.chair=new T.Group(),cm=met(0x4a2420,.4,'armor'),gd=new T.MeshStandardMaterial({color:0xb08a3c,metalness:.9,roughness:.3});for(const a of[[0,.25,0,.5,.5,.5,dk],[0,.58,0,1.1,.18,1,cm],[0,1.35,-.46,1.1,1.5,.16,cm],[-.6,.86,.02,.16,.14,.9,gd],[.6,.86,.02,.16,.14,.9,gd],[0,2.16,-.46,1.2,.1,.2,gd],[-.58,1.35,-.46,.08,1.6,.2,gd],[.58,1.35,-.46,.08,1.6,.2,gd]])box(c,a[6],...a.slice(0,6));c.position.set(1.5,0,-1.5);c.rotation.y=-.35;g.add(c);
    // outside
    const sky=win.sky=new T.Mesh(new T.PlaneGeometry(60,30),new T.ShaderMaterial({uniforms:{c:{value:V()},t:{value:0}},depthWrite:false,vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:NOISE+'varying vec2 q;uniform vec3 c;void main(){vec3 x=vec3(q*vec2(6.,3.),2.);float f=pow(fb(x+fb(x*1.7)),2.2)*2.4;gl_FragColor=vec4(c*f,1.);}'}));sky.position.set(0,3,-34);g.add(sky);
    const st=[];for(let i=0;i<420;i++)st.push((rnd()-.5)*56,rnd()*24-8,-30+rnd()*6);g.add(pts(st,0xcfe0ff,.16));
    win.ships=new T.Group();g.add(win.ships);win.hole=blackHole(1.5);win.hole.position.set(-3.4,3.4,-22);g.add(win.hole);
    // the projector on the floor, and the light of whoever is calling
    const d=win.disc=new T.Mesh(new T.CylinderGeometry(.55,.62,.1,28),dk);d.position.set(0,.05,1.5);g.add(d);const r=win.ring=new T.Mesh(new T.TorusGeometry(.48,.025,8,40).rotateX(PI/2),glowM(0x9fdcff));r.position.set(0,.11,1.5);g.add(r);const cone=win.cone=new T.Mesh(new T.CylinderGeometry(.75,.45,2.2,24,1,true),new T.MeshBasicMaterial({color:0x5aa0d8,transparent:true,opacity:.05,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));cone.position.set(0,1.15,1.5);g.add(cone);
    const q=win.hl=new T.PointLight(0x9fd0ff,0,7,1.6);q.position.set(0,1.5,1.5);g.add(q);const w=new T.PointLight(0xffa060,9,9,1.7);w.position.set(-4,3.4,2.5);g.add(w);win.warm=w;}
  const i=x=>Math.abs(x)>4.5;
  const body={};
  function forge(){const g=grp('forge'),a=met(0x4a4c4e,.5),b=met(0x2a2d30,.5,'floor'),y=met(0x7a561c,.55,'armor'),hot=glowM(0xff6a20);
    const p=new T.Mesh(new T.PlaneGeometry(40,26).rotateX(-PI/2),new T.ShaderMaterial({uniforms:poolU,vertexShader:VP,fragmentShader:MOLTEN.replace('varying vec3 p;','varying vec3 p,nn,e;')}));p.position.set(0,0,13.6);g.add(p);
    // the belt comes out of the dark, between two walkways, and stops at the edge. TOP is its surface
    for(const s of[-1,1]){box(g,b,s*6.6,.2,-9,9,1.2,20.4);box(g,y,s*1.72,TOP+.05,-9,.14,.34,20.3);for(let z=-18;z<1;z+=2.2){box(g,a,s*2.2,1.25,z,.07,1,.07);}box(g,y,s*2.2,1.75,-9,.06,.06,20);for(let z=-17;z<14;z+=4.6){box(g,a,s*9,4,z,1,9,1);box(g,hot,s*8.45,3.2,z,.06,1.2,.12);box(g,b,s*9.6,4,z+2.3,.5,9,4.2);}}
    box(g,b,0,.4,-9,3.3,1.2,20.2);box(g,b,0,9,0,20,.5,40);for(let z=-16;z<16;z+=5)box(g,a,0,8.4,z,20,.7,.6);box(g,a,0,4,24,24,10,.6);
    body.slats=[];const sm=met(0x54585a,.45,'floor');for(let n=0;n<26;n++){const m=box(g,sm,0,TOP-.05,0,3.2,.1,.72);body.slats.push(m);}
    for(const[x,z,r]of[[-5.5,16,.45],[6,20,.6]]){const f=new T.Mesh(new T.CylinderGeometry(r*.7,r,9,16,1,true),flowM());f.position.set(x,4.5,z);g.add(f);}
    for(const[x,yy,z,c,n]of[[0,1.6,6,0xff6a20,60],[-6,2,15,0xff7a28,60],[6,3,17,0xff7a28,50],[0,6,-6,0xffb070,14]]){const l=new T.PointLight(c,n,22,1.5);l.position.set(x,yy,z);l.userData.n=n;g.add(l);(body.l??=[]).push(l);}
    const s=body.splash=spr(0xff8a30,1,0);g.add(s);const e=[];for(let i=0;i<90;i++)e.push((rnd()-.5)*14,rnd()*7,rnd()*16-2);body.em=pts(e,0xff8a30,.07);g.add(body.em);}
  const out={};
  const ship=(hull,tint,k,o)=>{const g=new T.Group();for(const p of KINDS[hull]){const m=new T.Mesh(SRC[p[0]].g,mat(p[0],tint,k,o));m.applyMatrix4(mats(p));m.frustumCulled=false;g.add(m);}return g;};
  function space(){const g=grp('space'),st=[];for(let i=0;i<1100;i++){const a=rnd()*6.28,h=rnd()*2-1,r=150,c=Math.sqrt(1-h*h);st.push(Math.cos(a)*c*r,h*r,Math.sin(a)*c*r);}g.add(pts(st,0xcfe0ff,.7));
    out.neb=Array.from({length:6},(_,i)=>{const s=spr(0xffffff,110+rnd()*70,.24);s.position.set((rnd()-.5)*150,rnd()*50-25,-110);g.add(s);return s;});
    out.hole=blackHole(7);out.hole.position.set(16,-3,-62);g.add(out.hole);
    out.junk=new T.Group();['frigate','freighter','frigate','platform','freighter'].forEach((h,i)=>{const s=ship(h,0x8a8580,'junk'),o=new T.Group();s.scale.setScalar(4.5-i*.4);o.add(s);o.position.set(-7+i*5.5,2.5-i*1.6,-4-i*9);o.rotation.set(i,i*2,i*.7);out.junk.add(o);});g.add(out.junk);
    out.planes=[new T.Plane(),new T.Plane()];out.halves=[0,1].map(i=>{const s=ship('knife',TINT.knife,'st'+i,{clippingPlanes:[out.planes[i]],side:T.DoubleSide});s.scale.setScalar(15);const o=new T.Group();o.add(s);o.userData.s=s;g.add(o);const f=spr(0xff7a28,7,.8);f.position.x=i?-.4:.4;o.add(f);return o;});
    // the torn end of a deck
    const l=out.ledge=new T.Group(),a=met(0x5a6064,.5),b=met(0x34383c,.5,'floor');for(let x=-4;x<=4;x++)for(let z=0;z<6;z++){const q=-.75+.5*Math.sin(x*1.9)+.25*Math.sin(x*4.3);box(l,z%2?a:b,x*.92,-.07+(z?0:-.05),q+z*.92,.9,.12,.9,0,z?0:.22+rnd()*.25);}for(let i=0;i<14;i++)box(l,b,(rnd()-.5)*8,-.35-rnd()*.5,-.3+rnd()*1.2,.12+rnd()*.5,.1,1+rnd()*1.1,rnd(),rnd()-.5,rnd());g.add(l);
    out.fleet=new T.Group();out.gone=low?9:15;[['cruiser',0xffb8a8],['knife',0xe0b0b0],['carrier',0xd8b0a8],['freighter',0xd09a88],['frigate',0xe08078]].forEach((h,j)=>{for(let i=j;i<out.gone;i+=5){const s=ship(h[0],h[1],'fl'),o=new T.Group(),q=i%5;s.scale.setScalar(i===0?17:[11,9,9,6,5][q]);o.add(s);o.position.set(i===0?10:(rnd()-.4)*70,i===0?-.6:rnd()*22-11,i===0?-7:-18-i*5);const e=spr(0xff6a3a,3,.9);e.position.x=-s.scale.x*.5;o.add(e);out.fleet.add(o);}});const q=[];for(let i=0;i<(low?900:1800);i++)q.push((i%60-24)*6+rnd()*2.4,(Math.floor(i/60)-(low?7:15))*4.6+rnd()*1.6,-95-rnd()*40);out.fleet.userData.far=pts(q,0xff6a3a,2);g.add(out.fleet.userData.far);g.add(out.fleet);}
  const town={};
  function home(){const g=grp('home'),n=low?420:900,b=new T.BoxGeometry(1,1,1).translate(0,.5,0),u=town.u={lit:{value:0},t:{value:0}},m=new T.ShaderMaterial({uniforms:u,vertexShader:'varying vec3 o,w;varying vec3 nn;varying float s;void main(){vec3 z=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));o=position*z;nn=normal;vec4 q=instanceMatrix*vec4(position,1.);w=q.xyz;s=instanceMatrix[3].x*3.1+instanceMatrix[3].z*7.7;gl_Position=projectionMatrix*modelViewMatrix*q;}',
      fragmentShader:'varying vec3 o,w,nn;varying float s;uniform float lit,t;float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}void main(){float side=abs(nn.y)<.5?1.:0.;vec2 a=vec2(abs(nn.x)>.5?o.z:o.x,o.y)*vec2(1.3,1.1),c=floor(a),f=fract(a);float r=h(vec3(c,s)),on=step(r,lit*.62*(.75+.5*h(vec3(s))))*side*step(.22,f.x)*step(f.x,.78)*step(.25,f.y)*step(f.y,.72);float d=length(w.xz);vec3 k=mix(vec3(.02,.026,.04),vec3(.05,.035,.03),smoothstep(0.,16.,w.y)*.4)*(nn.y>.5?1.5:.6+.5*abs(nn.x));k+=mix(vec3(1.5,.85,.36),vec3(.9,1.05,1.25),step(.82,h(vec3(c.y,s,c.x))))*on*(1.2+.5*r);k=mix(k,vec3(.045,.05,.085),smoothstep(25.,150.,d)*.75);gl_FragColor=vec4(k,1.);}'}),im=new T.InstancedMesh(b,m,n),M=new T.Matrix4();
    for(let i=0;i<n;i++){const z=-14-Math.pow(rnd(),.8)*130,x=(rnd()-.5)*(50-z*1.5),w=2+rnd()*3.4,far=Math.hypot(x*.7,z+62);M.compose(V(Math.round(x/5)*5,-13,Math.round(z/5)*5),new T.Quaternion(),V(w,5+rnd()*9+Math.max(0,30-far*.7)*rnd(),2+rnd()*3.4));im.setMatrixAt(i,M);}im.frustumCulled=false;g.add(im);
    const gr=new T.Mesh(new T.PlaneGeometry(400,260).rotateX(-PI/2),new T.MeshBasicMaterial({color:0x06080c}));gr.position.set(0,-13,-100);g.add(gr);
    const sk=new T.Mesh(new T.PlaneGeometry(520,170),new T.ShaderMaterial({depthWrite:false,uniforms:town.su={d:{value:0}},vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:NOISE+'varying vec2 q;uniform float d;void main(){float y=q.y;vec3 c=mix(mix(vec3(.10,.09,.13),vec3(.55,.24,.13),d),vec3(.012,.018,.04),smoothstep(.1,.62,y));c+=vec3(.05,.045,.06)*fb(vec3(q*vec2(14.,5.),1.))*(1.-y);gl_FragColor=vec4(c,1.);}'}));sk.position.set(0,50,-170);sk.renderOrder=-9;g.add(sk);
    const st=[];for(let i=0;i<300;i++)st.push((rnd()-.5)*380,30+rnd()*100,-165);g.add(pts(st,0xcfe0ff,.7));
    const r=met(0x5a5650,.7,'floor');for(let i=0;i<9;i++)box(g,r,-4+i*1.05,-.3+rnd()*.06,-.2+rnd()*.3,1.1,.6,3.4+rnd()*.6,rnd()*.06);box(g,r,-3.4,.35,.6,.8,1,.8,.5);box(g,r,3.6,.25,.3,1.1,.7,.7,-.4);
    town.ship=ship('cruiser',0x9a9088,'hm');town.ship.scale.setScalar(70);town.ship.rotation.y=.35;town.ship.position.set(6,34,-75);g.add(town.ship);
    town.pour=[-8,4,16].map((x,i)=>{const f=new T.Mesh(new T.CylinderGeometry(.9,1.3,44,16,1,true),flowM()),h=spr(0xff8a3a,26,.5);f.position.set(x,9,-72-i*4);h.position.set(x,-9,-66-i*4);g.add(f,h);return[f,h];});}
  // ---- the cast ----
  const silver=()=>{const q=B.mat,c=document.createElement('canvas'),s=q.map.image;c.width=c.height=512;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(s,0,0,512,512);const d=x.getImageData(0,0,512,512),a=d.data;for(let i=0;i<a.length;i+=4){const g=a[i]*.3+a[i+1]*.5+a[i+2]*.2,v=Math.min(235,46+g*.82);a[i]=v*.93;a[i+1]=v*.98;a[i+2]=v*1.05;}x.putImageData(d,0,0);const m=new T.CanvasTexture(c);m.flipY=false;m.colorSpace=T.SRGBColorSpace;const o=q.clone();o.map=m;o.metalness=1;o.roughness=.5;o.emissive.set(0xffffff);o.emissiveIntensity=3.4;o.envMapIntensity=2.6;return o;};
  async function cast(){if(B)return;const b=await bot();B=b;me=b.make();sv=b.make(silver());ghost=b.make(holoM);ghost.root.traverse(o=>{if(o.isMesh)o.castShadow=false;});const dull=b.mat.clone();dull.color.set(0x8a7f78);dull.emissiveIntensity=0;for(let i=0;i<(low?3:5);i++)rob.push(b.make(dull));
    for(const r of[me,sv,ghost,...rob]){S.add(r.root);r.root.visible=false;}kiln=spr(0xffa040,.5,0);kilnL=new T.PointLight(0xff9a40,0,2.2,1.5);svL=new T.PointLight(0xcfe4ff,0,9,1.2);S.add(kiln,kilnL,svL);room();forge();space();home();}
  // ---- poses ----
  const arm=(r,n,ua,uz,fa,uy=0)=>{const s=n==='L'?1:-1;r.o['ua'+n].rotation.set(ua,uy*s,uz*s);r.o['fa'+n].rotation.set(fa,0,0);};
  function sit(r,k,t,y=.62){r.pose(0,t);const o=r.o;o.pelvis.position.y=lerp(1.08,y+.06,k);o.torso.rotation.x=.06+.3*k+Math.sin(t*1.6)*.012;o.head.rotation.x=-.08-.05*k;for(const[n,s]of[['L',1],['R',-1]]){o['th'+n].rotation.set(-1.42*k-.05,0,s*(.1+.1*k));o['sh'+n].rotation.x=1.45*k+.1;o['ft'+n].rotation.x=-.05;arm(r,n,lerp(.12,-.62,k),.16,lerp(-.6,-1.05,k));}}
  const at=(r,p)=>{r.root.visible=true;r.root.position.set(p[0],p[1],p[2]);r.root.rotation.set(0,p[3]||0,0);};
  const fly=(r,t,w=1)=>{const o=r.o;r.pose(0,t);for(const[n,s]of[['L',1],['R',-1]]){arm(r,n,-2.4+Math.sin(t*3+s)*.3*w,.3,-.4);o['th'+n].rotation.set(-.35+Math.sin(t*2.3+s)*.25,0,s*.16);o['sh'+n].rotation.x=.7+Math.sin(t*2+s)*.3;}o.head.rotation.x=-.5;};
  function use(c,name){cue=c;T0=0;for(const n in sets)sets[n].visible=n===c.set;for(const r of[me,sv,ghost,...rob])r.root.visible=false;const a=ACT[act];
    if(c.set==='room'){win.sky.material.uniforms.c.value.set(...a.sky);win.hole.visible=act===1;win.chair.visible=!!c.chair;win.seat.visible=!!(c.sit||c.rise);key.color.set(a.key);key.intensity=act===1?2.2:2.6;key.position.set(-3,4,-6);rim.color.set(a.rim);rim.intensity=1.6;rim.position.set(4,3,5);fill.intensity=.55;
      if(win.act!==act){win.act=act;win.ships.clear();[['frigate',2.4],['freighter',3.4],['cruiser',7]].slice(0,act===1?1:3).forEach(([h,l],i)=>{const s=ship(h,[0xd8c49a,0xbfd8ff,0xe08078][act],'w'+act);s.scale.setScalar(l);s.position.set(3.2-i*5.2,2.2+i*.9,-12-i*4);s.rotation.y=2.6+i*.3;win.ships.add(s);});}}
    if(c.set==='forge'){key.color.set(0xff8a40);key.intensity=1.1;key.position.set(0,-2,8);rim.color.set(0x7f9ab8);rim.intensity=1.3;rim.position.set(-4,7,-7);fill.intensity=.3;}
    svL.intensity=0;if(c.ledge){svL.intensity=9;svL.position.set(1.4,1.8,.6);}if(c.set==='space'){key.color.set(c.hole?0xd8c4ff:0xffd8b8);key.intensity=4;key.position.set(-4,4,7);rim.color.set(a.key);rim.intensity=4;rim.position.set(5,1,-8);fill.intensity=.25;out.neb.forEach((s,i)=>s.material.color.setRGB(...a.sky.map(x=>x*(1+i%3*.5))));out.hole.visible=!!c.hole;out.junk.visible=!!c.junk;out.fleet.visible=out.fleet.userData.far.visible=!!c.fleet;out.fleet.userData.far.material.opacity=c.fleet===2?.35:.8;out.fleet.userData.far.material.transparent=true;out.ledge.visible=!!c.ledge;out.halves.forEach(h=>h.visible=!!c.halves);}
    if(c.set==='home'){key.color.set(c.face?0xffe0b8:0x8aa0c8);key.intensity=c.face?2.4:1.2;key.position.set(3,4,6);rim.color.set(0xffb070);rim.intensity=2.2;rim.position.set(-2,3,-8);fill.intensity=.35;town.ship.visible=!!c.pour;for(const[f,h]of town.pour)f.visible=h.visible=!!c.pour;if(last?.lit==null)town.lit=c.lit||0;}
    last=c;}
  const sound={};
  return{scene:S,get on(){return!!run;},get key(){return run;},CUES,
    async start(k,o){low=o.low;act=o.act;S.environment=o.env;S.environmentIntensity=.55;run=k;t=0;last=null;try{await cast();}catch(e){console.error(e);run=null;return false;}this.play=o.sound;return run===k;},
    stop(){run=null;for(const r of[me,sv,ghost,...rob])if(r)r.root.visible=false;},
    show(c){const q=CUES[run]?.[c];if(q&&q!==cue||!last)use(q||cue,c);else if(q){cue=q;}this.fresh=true;if(q?.push)this.play?.('slamUp');if(q?.holo===1&&holoU.k.value<.05)this.play?.('hack',.7);if(q?.shoot)this.play?.('uiBack',.5);},
    // d: how long the line lasts. u: seconds into it. who: who is speaking
    frame(dt,u,d,who){t+=dt;T0+=dt;const c=cue;if(!c||!me)return;const k=still?.6:cl(T0/Math.max(d,2)),e=still?.6:k*.35+ss(k)*.65,p=L3(c.a,c.b,e),pc=still?0:1;cam.clearViewOffset();cam.up.set(0,1,0);cam.near=.05;cam.fov=p[6];cam.position.set(p[0]+Math.sin(t*.7)*.012*pc,p[1]+Math.sin(t*.9)*.01*pc,p[2]);cam.lookAt(p[3],p[4],p[5]);cam.updateProjectionMatrix();
      holoU.t.value=poolU.t.value=flowU.t.value=t;let head=0;
      if(c.set==='room'){
        const want=c.holo===1?1:c.holo===-2?(T0>.55?0:1):0;holoU.k.value+=(want-holoU.k.value)*Math.min(1,dt*(want?4:c.holo===-2?26:7));const h=holoU.k.value,H=h>.02;
        if(c.holo&&c.holo===-2&&T0>.5&&!this.bang){this.bang=true;this.play?.('smg',1.1);this.play?.('glass',.8);}if(c.holo!==-2)this.bang=false;
        win.cone.visible=H;win.cone.material.opacity=.05*h;win.ring.visible=H;win.disc.visible=!!c.holo;win.hl.intensity=h*7;
        if(H){at(ghost,[0,.1,1.5,PI]);ghost.pose(0,t*.7);arm(ghost,'L',-.25+Math.sin(t*1.1)*.12,.34,-1.15+Math.sin(t*1.7)*.16);arm(ghost,'R',.1,.5,-1.5,.5);ghost.o.head.rotation.set(-.04,Math.sin(t*.8)*.14,.1);}else ghost.root.visible=false;
        // you
        const s=c.rise?1-ss(seg(T0,.5,1.9)):c.sit?1:0;at(me,[0,0,c.holo?-.35:lerp(.28,0,s),c.turn===2?PI-.35:c.turn?.5:0]);if(s>0)sit(me,s,t);else{me.pose(0,t);if(c.holo){arm(me,'L',.1,.2,-.5);arm(me,'R',.1,.2,-.5);me.o.head.rotation.set(-.02,0,0);}}
        if(c.turn===1)me.o.head.rotation.y=.9*ss(seg(T0,.4,1.6));if(c.shoot){const a=ss(seg(T0,.1,.45));arm(me,'R',lerp(.1,-1.38,a),.06,lerp(-.5,-.12,a));const f=seg(T0,.5,.52)*(1-seg(T0,.55,.68));win.flash??=(()=>{const q=spr(0xffd890,1.1,0);sets.room.add(q);return q;})();win.flash.material.opacity=f;win.flash.position.set(-.38,1.42,.5);win.hl.intensity+=f*60;if(T0>1.2)me.o.head.rotation.y=.25*ss(seg(T0,1.2,2));}else if(win.flash)win.flash.material.opacity=0;
        if(c.hand){const a=c.hand===1?ss(seg(T0,1.4,2.9)):c.hand===2?1:1-ss(seg(T0,.1,1.3));arm(me,'L',lerp(-.62,-1.32,a),lerp(.16,-.32,a),lerp(-1.05,-2.28,a),lerp(0,-.35,a));me.o.head.rotation.x=lerp(-.13,.1,a);if(c.hand===2)me.o.faL.rotation.x+=Math.sin(t*23)*.012;}
        win.ships.position.x=Math.sin(t*.05)*.5-t*.02;win.sky.position.x=-t*.03;win.hole.material.uniforms.t.value=t;head=1;}
      else if(c.set==='forge'){const mv=c.belt?t*.9:T0*0;body.slats.forEach((m,i)=>{const z=((i*.78+mv)%20.28);m.position.z=-18.9+z;});
        rob.forEach((r,i)=>{r.root.visible=!!c.belt||c.melt===1&&i===0||c.melt===2&&i===0;if(c.belt){const L=rob.length*2.5,z=((i*2.5+mv)%L)-L+1.9,f=Math.max(0,z-.9);r.pose(.12,0);r.root.position.set(((i*7)%3-1)*.35,TOP+.22-f*f*3,z);r.root.rotation.set(-PI/2,0,(i%2?.25:-.3)+PI*(i%2));}});
        let heat=1;key.intensity=c.sv?.35:1.1;svL.intensity=c.sv?17:0;if(c.sv){svL.position.set(c.sv[0]+1.9,c.sv[1]+2.7,c.sv[2]+2.1);at(sv,c.sv);sv.pose(0,t*.8);arm(sv,'L',.12,.26,-.55);arm(sv,'R',.08,.42,-1.4,.5);sv.o.head.rotation.set(c.me?.14:.22,Math.sin(t*.7)*.08,.07);}
        if(c.me){/* as the intro movie left you: on your back at the end of the belt */me.root.visible=true;me.pose(0,0);me.root.rotation.set(-PI/2,0,.12);me.root.position.set(0,TOP+.22,c.me[2]);arm(me,'L',.06,.5,-.3);arm(me,'R',.06,.35,-.5);head=0;}
        body.splash.material.opacity=0;if(c.push){const a=ss(seg(T0,.5,.95))*(1-ss(seg(T0,1.5,2.2))),f=Math.max(0,T0-.82);sv.o.thR.rotation.x=-.95*a-.1;sv.o.shR.rotation.x=.75*(1-a)*seg(T0,.2,.6)+.1;sv.o.torso.rotation.x=.06-a*.14;
          if(f>0){const x=Math.min(f*1.9,1.25+f*.5),g=Math.max(0,f-.5),y=TOP+.22-5.2*g*g;me.root.position.set(0,y,c.me[2]+x);me.root.rotation.x=-PI/2+Math.min(1.5,Math.max(0,f-.32)*2.6);if(y<-1.9)me.root.visible=false;const q=f-1.02;if(q>0){body.splash.position.set(0,.2,1.4);body.splash.material.opacity=Math.max(0,1-q*.7);body.splash.scale.setScalar(2+q*5);heat=1+Math.max(0,1.2-q)*.8;if(!this.hit){this.hit=true;this.play?.('sizzle',1.2);this.play?.('furnaceUp',1);}}}}else this.hit=false;
        if(c.melt){const q=c.melt;const r=rob[0],push=q===2?ss(seg(T0,.5,1.5)):0;me.root.visible=true;me.root.rotation.set(0,PI,0);fly(me,t,.4);me.root.position.set(0,-.72+Math.sin(t*1.3)*.07-(q===2?.25*ss(seg(T0,1.6,3)):0)+(q===3?.12:0),q===3?2.2:1.55);const a=q===3?.25:lerp(0,1,push);arm(me,'L',lerp(-1.9,-2.5,a),.18,lerp(-.7,-.1,a));arm(me,'R',lerp(-1.9,-2.5,a),.18,lerp(-.7,-.1,a));
          if(q<3){r.root.visible=true;r.pose(.3,0);r.root.rotation.set(1.25,PI,0);r.root.position.set(.1,lerp(-.15,.95,q===2?.6+.4*push:ss(seg(T0,.8,3.4))*.6),lerp(1.35,-.1,q===2?.5+.5*push:.5*ss(seg(T0,.8,3.4))));fly(r,t*.6,.3);}
          heat=q===3?lerp(1.05,.12,ss(seg(T0,.6,Math.max(3,d-1.2)))):1.15;}
        poolU.k.value=heat;flowU.k.value=Math.min(1,heat);for(const l of body.l)l.intensity=l.userData.n*Math.min(1.8,heat)*(1+Math.sin(t*9+l.position.x)*.05);const a=body.em.geometry.attributes.position;for(let i=0;i<a.count;i++){let y=a.getY(i)+dt*(.5+i%5*.16);if(y>7)y=0;a.setY(i,y);}a.needsUpdate=true;body.em.material.opacity=Math.min(1,heat);}
      else if(c.set==='space'){out.hole.material.uniforms.t.value=t*1.4;
        if(c.junk)out.junk.children.forEach((o,i)=>{o.rotation.x+=dt*.05*(i+1);o.rotation.y+=dt*.04;o.position.x+=dt*.12;});
        if(c.halves){const[a,b]=out.halves;a.position.set(1.2+T0*.14,0,0);a.rotation.set(.1+T0*.01,0,.05);b.position.set(-1.6-T0*.5,-.2-T0*.16,-T0*.5);b.rotation.set(-T0*.05,.1,-.06-T0*.05);S.updateMatrixWorld();out.planes[0].set(V(.95,.22,.2).normalize(),.05).applyMatrix4(a.userData.s.matrixWorld);out.planes[1].set(V(-.95,-.22,-.2).normalize(),-.05).applyMatrix4(b.userData.s.matrixWorld);for(const h of out.halves)h.children[1].material.opacity=.6+Math.sin(t*21)*.15;}
        if(c.fleet){out.fleet.children.forEach((o,i)=>{o.children.at(-1).material.opacity=c.fleet===2?.12:.9;if(i&&c.fleet===1)o.position.x+=dt*(.3+i%3*.15);});}
        if(c.ledge){const q=c.ledge,f=q===2?Math.max(0,T0-.5):0;at(me,[q===3?.15:-.75,0,q===3?.35:.2,q===3?PI-.15:PI-.55]);me.pose(0,t);if(q<3){me.o.torso.rotation.x=.4;me.o.head.rotation.x=.25;arm(me,'R',lerp(-.1,-1.15,ss(seg(T0,.9,2.2))*(1-(q===2?1-1:0))),.12,-.15);if(q===2)arm(me,'R',-1.15,.12,-.15);arm(me,'L',.15,.3,-.5);}head=q===3?1:.5;
          if(q<3){const z=f*f*1.1+f*.5;at(sv,[.55+z*.2,-1.8-z*.1+Math.sin(t*2)*.03,-1.45-z,0]);sv.root.rotation.set(-.25-f*.5,0,f*.35);fly(sv,t*(1+f*.3));if(!f)for(const n of['L','R'])arm(sv,n,-2.85+Math.sin(t*5+(n==='L'?1:0))*.07,.12,-.12);if(z>34)sv.root.visible=false;}}}
      else{town.lit+=((c.lit??0)-town.lit)*Math.min(1,dt*(c.lit===1?.42:2));if(still)town.lit=c.lit||0;town.u.lit.value=town.lit;town.su.d.value=town.lit*.55;town.u.t.value=t;flowU.k.value=(c.pour||0)*.9;at(me,[0,0,0,c.face?PI*(1-ss(seg(T0,.5,1.8)))+.12:PI-.1]);me.pose(0,t);arm(me,'L',.08,.16,-.35);arm(me,'R',.08,.16,-.35);if(!c.face)me.o.head.rotation.set(-.12,.12,0);head=1;}
      // Kiln's light, which moves with its voice
      const talk=who==='kiln'&&u>.05&&u<d-.5?.55+.45*Math.sin(t*17)*Math.sin(t*7.3):0,K=me.root.visible?head*(.22+talk*.78):0;this.gl=(this.gl||0)+(K-(this.gl||0))*Math.min(1,dt*14);S.updateMatrixWorld();V3.set(.05,.1,.13).applyMatrix4(me.o.head.matrixWorld);kiln.position.copy(V3).addScaledVector(W3.copy(cam.position).sub(V3).normalize(),.16);kiln.scale.setScalar(.34+.2*this.gl);kiln.material.opacity=this.gl*.75;kilnL.position.copy(V3);kilnL.intensity=this.gl*1.5;this.fresh=false;}};}
const V3=V(),W3=V();
