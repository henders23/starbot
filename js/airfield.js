// Air raid: a desert outpost under attack from the air. A place to play and test js/air.js; campaign planets bring their own maps.
import * as THREE from '../vendor/three.module.min.js';
import {Geo} from './geo.js';
import {U} from './gfx.js';
import {clamp,rnd,pick,seeded,smooth} from './util.js';
import {P} from './fx.js';

const HP=Math.PI/2,MT=[.4,.5,0],DK=[.7,.5,0],RB=[0,.92,0],GL=g=>[0,.5,g],R=58,TINT=[0x8a5a34,0x6b5f48,0x7a6b4a,0x59605a,0x6e3a26,0x8a8274];
const SUN=new THREE.Vector3(-.62,.56,.42).normalize(),SUNC=new THREE.Color(0xffdcb0),ROCK=new THREE.Color(0x94684a),DARK=new THREE.Color(0x4f3829);
const NOISE=`float h(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
  float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1)),f.x),f.y),f.z);}
  float fb(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.;a*=.5;}return s;}`;
// same noise on the processor, for the shape of the land
const h2=(x,z)=>{const q=Math.sin(x*127.1+z*311.7)*43758.5453;return q-Math.floor(q);},n2=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),u=smooth(0,1,x-i),v=smooth(0,1,z-j);return(h2(i,j)*(1-u)+h2(i+1,j)*u)*(1-v)+(h2(i,j+1)*(1-u)+h2(i+1,j+1)*u)*v;},fb2=(x,z,o=4)=>{let a=.5,s=0;for(let i=0;i<o;i++){s+=a*n2(x,z);x=x*2.03+17;z=z*2.03+9;a*=.5;}return s;};
const land=(x,z)=>{const r=Math.max(Math.abs(x),Math.abs(z)),k=smooth(R-3,R+26,r),far=smooth(95,230,r);const ridge=Math.pow(1-Math.abs(fb2(x*.021+3,z*.021,4)*2-1),2);return k*(3+ridge*15)+far*(8+ridge*34)+(r>R-4?fb2(x*.16,z*.16,3)*3*k:0);};

// sand and rock, painted once by the graphics card into a tile: brightness, and bumps
let tile=null;
function tiles(r){if(tile)return tile;const H='float ht(vec2 u){vec2 a=abs(fract(u)*2.-1.);vec3 p=vec3(cos(u.x*6.28318),sin(u.x*6.28318),cos(u.y*6.28318))*1.1+vec3(0.,0.,sin(u.y*6.28318)*2.3);float f=fb(p*2.+fb(p*3.)*.7),g=fb(p*11.),s=0.;for(int i=0;i<3;i++){float k=10.*pow(2.,float(i));vec2 q=u*k,id=mod(floor(q),k),fr=fract(q)-.5;vec2 o=vec2(h(vec3(id,float(i))),h(vec3(id,float(i)+3.)))*.5-.25;float R=.08+.2*h(vec3(id,float(i)+5.));s+=step(.62,h(vec3(id,float(i)+9.)))*sqrt(max(0.,1.-dot(fr-o,fr-o)/(R*R)))*R*1.5/float(i+1);}return f*.55+g*.3+s;}';
  const mk=f=>{const t=new THREE.WebGLRenderTarget(1024,1024,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,anisotropy:8}),s=new THREE.Scene(),m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({depthTest:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:NOISE+'varying vec2 u;'+f}));s.add(m);const o=r.getRenderTarget();r.setRenderTarget(t);r.render(s,new THREE.Camera());r.setRenderTarget(o);m.geometry.dispose();m.material.dispose();return t.texture;};
  return tile={a:mk(H+'void main(){gl_FragColor=vec4(vec3(clamp(.15+ht(u)*.95,0.,1.)),1.);}'),b:mk(H+'void main(){float e=1./1024.,a=ht(u);vec3 q=normalize(vec3((a-ht(u+vec2(e,0.)))*34.,(a-ht(u+vec2(0.,e)))*34.,1.));gl_FragColor=vec4(q*.5+.5,1.);}')};}
const SKY='vec3 sky(vec3 d){float y=max(d.y,0.);vec3 k=mix(vec3(.47,.345,.255),vec3(.055,.1,.18),pow(smoothstep(0.,.62,y),.55));float s=max(0.,dot(d,S));k+=C*(pow(s,7.)*.16+pow(s,70.)*.5);if(d.y>.01){vec2 q=d.xz/(d.y+.12)*1.25;float c=smoothstep(.47,.78,fb(vec3(q,2.))),e=smoothstep(.47,.78,fb(vec3(q+S.xz*.16,2.)));k=mix(k,vec3(.36,.29,.25)+C*(.5*clamp(1.-e*.9,0.,1.)+.5*pow(s,5.)),c*.82*smoothstep(.02,.2,d.y));}return k;}';
function dome(){return new THREE.Mesh(new THREE.SphereGeometry(700,40,24),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{S:{value:SUN},C:{value:SUNC}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:NOISE+'varying vec3 d;uniform vec3 S,C;'+SKY+'void main(){vec3 v=normalize(d);vec3 k=sky(v);k+=C*smoothstep(.99965,.9999,dot(v,S))*14.;gl_FragColor=vec4(k,1.);}'}));}
// the clouds never change, so they are painted once and the dome only looks them up
function paintedDome(r){const t=new THREE.WebGLRenderTarget(2048,768,{type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,wrapS:THREE.RepeatWrapping}),s=new THREE.Scene(),q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({depthTest:false,uniforms:{S:{value:SUN},C:{value:SUNC}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:NOISE+'varying vec2 u;uniform vec3 S,C;'+SKY+'void main(){float a=u.x*6.28318,e=(u.y*1.1-.1)*1.5708;gl_FragColor=vec4(sky(vec3(cos(a)*cos(e),sin(e),sin(a)*cos(e))),1.);}'}));s.add(q);const o=r.getRenderTarget();r.setRenderTarget(t);r.render(s,new THREE.Camera());r.setRenderTarget(o);q.geometry.dispose();q.material.dispose();
  const m=dome();m.material.dispose();m.material=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{t:{value:t.texture},S:{value:SUN},C:{value:SUNC}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 d;uniform sampler2D t;uniform vec3 S,C;void main(){vec3 v=normalize(d);float x=atan(v.z,v.x)/6.28318;vec3 k=textureLod(t,vec2(x,clamp((asin(v.y)/1.5708+.1)/1.1,0.,1.)),0.).rgb;k+=C*smoothstep(.99965,.9999,dot(v,S))*14.;gl_FragColor=vec4(k,1.);}'});m.frustumCulled=false;m.renderOrder=-10;m.userData.rt=t;return m;}
const FOG=new THREE.Vector4(.43,.325,.25,.0036);
function earth(r){const t=tiles(r),m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.96,metalness:0,map:t.a,normalMap:t.b,normalScale:new THREE.Vector2(.9,.9),envMapIntensity:.75});
  m.onBeforeCompile=s=>{s.uniforms.fg={value:FOG};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 wp;').replace('#include <project_vertex>','#include <project_vertex>\nwp=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 wp;uniform vec4 fg;').replace('#include <map_fragment>','float t1=texture2D(map,vMapUv).r,t2=texture2D(map,vMapUv*.137+.3).r,t3=texture2D(map,vMapUv*.031+.7).r;diffuseColor.rgb*=(.45+t1*1.05)*(.62+t2*.8)*(.7+t3*.6);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.14,1.,.82),t3);')
      .replace('#include <opaque_fragment>','outgoingLight=mix(outgoingLight,fg.rgb,1.-exp(-length(vViewPosition)*fg.w));\n#include <opaque_fragment>');};return m;}

export function airfield(w){const G=w.game,gr=w.gfx.r,S2=seeded(5),rr=(a,b)=>a+S2()*(b-a);
  w.size(-R-4,-R-4,R*2+8,R*2+8);w.cables=[];const A=w.room('Outpost',-R,-R,R*2,R*2,220,'cargo');w.areas=[A];
  w.shell=()=>{for(const s of[-1,1]){w.solid(s*R-1,0,-R,s*R+1,30,R,{wall:1});w.solid(-R,0,s*R-1,R,30,s*R+1,{wall:1});}};w.begin();
  const g=A.g,st=w.static.bind(w),one=(t,x,z,ry=0,o={})=>w.prop(t,x,w.defH(t),z,{ry,...o}),K=(x,z,ry=0,y=1.1,o={})=>w.prop('container',x,y,z,{ry,tint:pick(TINT),...o}),c=(x,z,n=1)=>{for(let i=0;i<n;i++)w.prop('crate',x,.6+i*1.2,z,{jy:rnd(-.1,.1),tint:pick(TINT)});};
  // ---- the land ----
  const n=150,L=new THREE.PlaneGeometry(2,2,n,n).rotateX(-HP),p=L.attributes.position,uv=L.attributes.uv,col=new Float32Array(p.count*3),k=new THREE.Color(),warp=a=>Math.sign(a)*(Math.abs(a)<.6?Math.abs(a)/.6*(R+14):R+14+Math.pow((Math.abs(a)-.6)/.4,1.7)*270);
  for(let i=0;i<p.count;i++){const x=warp(p.getX(i)),z=warp(p.getZ(i));p.setXYZ(i,x,land(x,z),z);uv.setXY(i,x/7.5,-z/7.5);}L.computeVertexNormals();const nn=L.attributes.normal;
  for(let i=0;i<p.count;i++){const v=fb2(p.getX(i)*.07+5,p.getZ(i)*.07,3),s=smooth(.66,.94,nn.getY(i));k.copy(DARK).lerp(ROCK,clamp(s*.85+(v-.45)*.9,0,1));col.set([k.r*1.5,k.g*1.5,k.b*1.5],i*3);}L.setAttribute('color',new THREE.BufferAttribute(col,3));
  const E=earth(gr),T=new THREE.Mesh(L,E);T.receiveShadow=true;w.scene.add(T);
  // boulders: some are cover, the rest dress the foot of the ridge
  const rk=new Geo(.13),boulder=(x,z,r,hh,hit=true)=>{const q=new THREE.IcosahedronGeometry(1,4),a=q.attributes.position,o=rr(0,90);for(let i=0;i<a.count;i++){const X=a.getX(i),Y=a.getY(i),Z=a.getZ(i),f=.72+.5*fb2(X*1.3+o,Z*1.3+Y*1.7+o,3)+.18*Math.abs(Math.sin(X*3+o)*Math.cos(Z*3-Y*2));a.setXYZ(i,X*f*r,Math.max(-.3,Y*f*hh),Z*f*r*rr(.99,1.01));}q.computeVertexNormals();rk.add(q,x,land(x,z)-.1,z,new THREE.Color(0x8f6a49).multiplyScalar(rr(1,1.5)),RB,0,rr(0,6),0);if(hit)w.solid(x-r*.72,0,z-r*.72,x+r*.72,hh*.9,z+r*.72,{});};
  for(const[x,z,r,hh]of[[-20,14,2.6,2.7],[-23.5,17,1.7,1.7],[24,-15,3,3.2],[28,-12.5,1.7,1.9],[-34,-22,3.6,4.2],[-29.5,-25,1.9,2],[36,22,3.4,3.9],[14,34,2.4,2.5],[-12,-38,2.8,3],[45,-34,4.4,5],[-44,38,4.6,5.4],[-47,-4,2.6,2.6],[48,4,2.4,2.8],[2,-50,3,3]])boulder(x,z,r,hh);
  for(let i=0;i<46;i++){const a=i/46*6.283+rr(0,.1),f=(R+rr(-1,9))/Math.max(Math.abs(Math.sin(a)),Math.abs(Math.cos(a)));boulder(Math.sin(a)*f,Math.cos(a)*f,rr(1.6,5),rr(1.4,5.5),false);}
  for(let i=0;i<70;i++){const x=rr(-54,54),z=rr(-54,54);boulder(x,z,rr(.14,.42),rr(.1,.3),false);}
  const RK=new THREE.Mesh(rk.build(),E);RK.castShadow=RK.receiveShadow=true;w.scene.add(RK);
  // ---- the outpost ----
  const sand=0xa58a66,con=0x8f8577,hes=(x,z,len,ax,hh=1.25)=>{for(let i=0;i<len;i++){const X=ax?x:x+i*1.5,Z=ax?z+i*1.5:z;g.box(X,hh/2,Z,1.42,hh,1.42,sand,RB,{b:.12,ry:rr(-.05,.05)}).box(X,hh+.02,Z,1.2,.12,1.2,0x9b7c56,RB,{b:.05});for(const s of[-1,1])g.box(ax?X+s*.72:X,hh/2,ax?Z:Z+s*.72,ax?.03:1.3,hh*.96,ax?1.3:.03,0x6e675a,DK,{b:.01});}ax?w.solid(x-.72,0,z-.72,x+.72,hh,z+len*1.5-.78):w.solid(x-.72,0,z-.72,x+len*1.5-.78,hh,z+.72);};
  // landing pad, painted ring and lamps
  g.cyl(0,.03,0,9.6,9.9,.06,0x6d675e,RB,{s:40}).ring(0,.065,0,7.6,.09,0xc8862a,RB,{rx:HP,s:60}).box(0,.07,0,.5,.02,4.4,0xd8cdb8,RB,{b:.005}).box(-1.5,.07,0,.5,.02,5.4,0xd8cdb8,RB,{b:.005}).box(1.5,.07,0,.5,.02,5.4,0xd8cdb8,RB,{b:.005}).box(0,.072,0,2.6,.02,.5,0xd8cdb8,RB,{b:.005});for(let i=0;i<12;i++){const a=i*.5236;g.cyl(Math.sin(a)*9.2,.1,Math.cos(a)*9.2,.14,.18,.14,0x2a2c2e,DK,{s:10}).cyl(Math.sin(a)*9.2,.18,Math.cos(a)*9.2,.09,.09,.04,0xffb050,GL(5),{s:10});}
  // command bunker: thick walls, open on two sides, a roof to hide under
  const bx=-15,bz=-16;for(const[x,z,a,d]of[[-5,0,1,9],[5,-2.6,1,3.8],[0,-4.5,11,1]])st(A,bx+x,0,bz+z,a,3.4,d,con,RB,{b:.12});st(A,bx+4.6,0,bz+4,1.2,3.4,1.2,con,RB,{b:.12});st(A,bx-1,0,bz+4,1.2,3.4,1.2,con,RB,{b:.12});
  g.box(bx,3.75,bz,13,.75,11.4,con,RB,{b:.2,t:[.93,.92]}).box(bx,4.2,bz-.5,7,.3,6,0x7a6f60,RB,{b:.1});w.solid(bx-6.5,3.4,bz-5.7,bx+6.5,4.1,bz+5.7,{nonav:true});g.box(bx+2,4.6,bz-2,2.2,.9,1.6,0x595f5c,MT,{b:.06}).cyl(bx-3,6.4,bz-2,.07,.1,4.4,0x3a3d40,DK,{s:10}).cyl(bx-3,8,bz-2,.02,.9,.35,0x8d9094,MT,{rx:1.1,s:24});for(let i=0;i<5;i++)g.box(bx-4+i*2,2.9,bz+5.72,.9,.25,.05,i%2?0x2a2622:0xc8862a,RB,{b:.01});
  one('console',bx-4,bz-1,HP);one('console',bx,bz-3.6,0);one('ammobox',bx+2,bz-3.4);one('cell',bx-3.8,bz-3.3);
  // radio mast: a lattice that gives the pilots something to fly around
  const mx=27,mz=9;for(const[a,b]of[[1,1],[1,-1],[-1,1],[-1,-1]]){g.cyl(mx+a*.9,8,mz+b*.9,.09,.14,16,0x6a3a28,MT,{s:8,rz:a*.045,rx:-b*.045});}for(let i=0;i<9;i++){const y=.9+i*1.75,q=1.65-i*.13;for(const s of[-1,1]){g.box(mx,y,mz+s*q*.95,q*2,.08,.08,0x6a3a28,MT,{b:.01,rz:s*(i%2?.7:-.7)}).box(mx+s*q*.95,y,mz,.08,.08,q*2,0x6a3a28,MT,{b:.01,rx:s*(i%2?.7:-.7)});}}g.cyl(mx,16.6,mz,.05,.07,3,0x8d9094,DK,{s:8}).ball(mx,18.2,mz,.12,0xff3018,GL(8),{s:10,t:8});w.solid(mx-1.5,0,mz-1.5,mx+1.5,17,mz+1.5);
  hes(-9,11.5,5,0);hes(4,-12.5,5,0);hes(13,3,4,1);hes(-30,2,5,1);hes(32,-26,5,0);hes(-6,26,6,0);hes(20,20,4,1);hes(-36,-38,5,0);hes(38,-6,4,1);hes(8,-32,5,0);hes(-24,30,4,1);
  // things that break
  w.blocks(-13,6,5,6,1,0xc8ad88);w.blocks(8,14,6,5,0,0xc8ad88);w.blocks(-4,-22,6,6,0,0xc8ad88);w.blocks(20,-6,5,5,1,0xc8ad88);w.blocks(-28,-8,5,5,0,0xc8ad88);w.blocks(32,12,5,5,1,0xc8ad88);
  K(17,-20,HP);K(19.6,-20,HP);K(18.3,-20,HP,3.3);K(-22,-2,0);K(-36,12,HP);K(-38.6,12.5,HP);K(4,40,0);K(40,-18,HP);K(40,34,0);K(40,34,0,3.3);K(-8,-31,0);K(28,30,HP);K(-40,-30,0);
  for(const[x,z]of[[22,1],[-18,24],[10,-24],[-33,-14],[34,-34],[-4,45],[44,14]])one('tank',x,z,pick([0,HP]));for(const[x,z]of[[16,9],[-25,10],[6,-40],[30,-3]])one('rack',x,z,pick([0,HP,-HP]));for(const[x,z]of[[-10,-10],[12,-9]])one('coil',x,z);
  one('fighter',-38,-10,.7,{});one('fighter',41,-44,2.6,{});
  for(const[x,z,m]of[[11,11.5,2],[12.4,11.7,1],[-11,13.4,1],[6,-14.6,2],[7.3,-14.2,1],[-19,-5,2],[23,23,2],[-3,24,1],[-27,4,1],[36,-9,2],[-31,-20,2],[14,-36,1],[-16,36,2]])c(x,z,m);
  for(const[x,z]of[[20,2.6],[23.6,3.2],[-16,25],[-20,25.5],[9,-25.5],[12,-22],[-11,-32],[-9,-33.4],[35,-31],[-36,16],[29,27],[15,-17],[-22.5,1],[2,38],[42,31],[18,-34]])w.prop('barrel',x,.55,z);
  for(const[x,z]of[[-7,-13],[14,8],[-26,8],[24,-20],[-6,29],[36,-4],[-40,26],[10,-29],[31,20]])one('ammobox',x,z,pick([0,HP]));
  // old wreckage and blast marks say this has been going on for a while
  w.start={x:-2,z:-6,yaw:.5};w.load=[{container:6,tank:2,barrel:8,fighter:1}];
  w.drops=[[[-30,20],[30,-20],[24,34],[-34,-32],[0,42],[42,8],[-44,10],[4,-44]]];
  // ---- light and air ----
  const fin=w.finish;w.finish=function(c){fin.call(w,false);const q=w.grid,h=THREE.DataUtils.toHalfFloat;for(let i=0;i<q.nx*q.nz;i++){const a=q.ao[i]=Math.min(1,q.ao[i]*.9+.14),o=i*4;q.half[o]=h(.42*a);q.half[o+1]=h(.37*a);q.half[o+2]=h(.33*a);q.half[o+3]=h(a);}q.tex.needsUpdate=true;};
  // walls that fall would normally re-trace the lamps; there are none outside
  w.floors=[];const sky=paintedDome(gr);w.scene.add(sky);
  const es=new THREE.Scene(),d0=dome(),gd=new THREE.Mesh(new THREE.CircleGeometry(600,24).rotateX(-HP),new THREE.MeshBasicMaterial({color:0x8a6a4a}));gd.material.color.multiplyScalar(.55);gd.position.y=-4;es.add(d0,gd);const pm=new THREE.PMREMGenerator(gr),env=pm.fromScene(es,.02,.1,900);pm.dispose();d0.geometry.dispose();d0.material.dispose();gd.geometry.dispose();
  const s=G.sun,cam=s.shadow.camera,was={env:G.scene.environment,fog:U.uFog.value.clone(),amb:U.uAmb.value.clone(),sky:G.skyG.visible,sun:s.color.clone(),I:s.intensity,box:[cam.left,cam.right,cam.top,cam.bottom,cam.far],bias:s.shadow.normalBias};
  G.scene.environment=env.texture;U.uFog.value.copy(FOG);U.uAmb.value.set(.5,.46,.44);G.skyG.visible=false;s.color.copy(SUNC);s.intensity=3.2;Object.assign(cam,{left:-27,right:27,top:27,bottom:-27,far:90});cam.updateProjectionMatrix();s.shadow.normalBias=.05;
  w.present=()=>{const q=G.player,x=Math.round((q.x+Math.sin(q.yaw)*13)*2)/2,z=Math.round((q.z+Math.cos(q.yaw)*13)*2)/2;s.target.position.set(x,0,z);s.position.set(x+SUN.x*42,SUN.y*42,z+SUN.z*42);s.target.updateMatrixWorld();sky.position.copy(G.cam.position);
    // wind carries dust across the open ground
    if(G.state!=='pause'&&Math.random()<.16){const a=rnd(6.28),r=rnd(6,30);G.fx.add(P.SMOKE,q.x+Math.sin(a)*r,rnd(.2,.9),q.z+Math.cos(a)*r,rnd(3,6),rnd(0,.3),rnd(.5,2),rnd(1.6,3),1.2,3.6,.5,.42,.34,.11,0,.1);}};
  const gone=w.dispose;w.dispose=function(){gone.call(w);sky.material.dispose();sky.userData.rt.dispose();E.dispose();env.dispose();G.scene.environment=was.env;U.uFog.value.copy(was.fog);U.uAmb.value.copy(was.amb);G.skyG.visible=was.sky;s.color.copy(was.sun);s.intensity=was.I;[cam.left,cam.right,cam.top,cam.bottom,cam.far]=was.box;cam.updateProjectionMatrix();s.shadow.normalBias=was.bias;};
}

// Three attacks: a pair that teaches where to shoot, a bombing raid with troops on the ground, then the gunship.
export function airraid(G){const W=G.world,S={ph:0,t:0,q:[],sp:0,sup:9},P0=()=>G.player,foot=()=>G.enemies.reduce((n,e)=>n+(!e.craft&&!e.gone?1:0),0),Q=[],later=(t,f)=>Q.push({t,f});
  const drop=k=>{const p=P0(),L=W.drops[0].filter(([x,z])=>{const d=Math.hypot(x-p.x,z-p.z);return d>12&&d<44;}),[x,z]=pick(L.length?L:W.drops[0]);return G.spawn(k,x+rnd(-4,4),z+rnd(-4,4),{drop:12+rnd(5)});};
  const supply=(t,near)=>{const p=P0();for(let i=0;i<20;i++){const a=rnd(6.28),r=near?rnd(4,7):rnd(8,16),x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r;if(W.free(x,z)){G.pickup(t,x,z);return;}}};
  const one=()=>{S.ph=1;S.r=G.air.raid({fighters:2,from:P0().yaw,hp:.8,gap:2.2});G.orders.give({icon:'kill',head:'Attack 1 of 3',text:'Shoot down the fighters',sub:'Their engines burn. Hit those',kill:S.r.marks});later(7,()=>S.ph===1&&G.say('Rockets lock on to engines'));};
  const two=()=>{S.ph=2;G.checkpoint(1);S.q=['trooper','trooper','hunter','trooper','trooper','reaper','trooper','hunter','crusher','trooper','hunter','trooper','trooper'];S.r=G.air.raid({fighters:3,bombs:true,gap:1.6});G.say('Bombers inbound');G.orders.give({icon:'defend',head:'Attack 2 of 3',text:'Hold the outpost',sub:'Keep moving when they line up on you',kill:S.r.marks});};
  const three=()=>{S.ph=3;G.checkpoint(2);G.alarm=false;const p=P0();S.r=G.air.raid({gunship:1,drops:true,maxDrops:3,from:p.yaw+rnd(-.3,.3)});const c=S.c=G.boss=S.r.craft[0];G.say('Gunship');
    later(1.6,()=>{if(c.alive&&G.state==='play'){G.fin={get x(){return c.x;},get y(){return c.y-3;},get z(){return c.z;},r:21,a:Math.atan2(G.player.x-c.x,G.player.z-c.z)-.5,ts:.8,spin:.3};G.finalT=2.4;}});
    later(4,()=>c.alive&&G.orders.give({icon:'break',urgent:true,head:'Attack 3 of 3',text:'Shoot off both of its engines',sub:'The hull is armoured. The turbines are not',kill:S.r.engines}));};
  G.air.ready();
  return{S,won:'Outpost held',start(n=0){const p=P0();p.give(2);p.give(3);p.swap(2);G.calm=false;G.orders.give({icon:'warn',text:n?'They are coming back':'Aircraft inbound',sub:'Watch the sky'});later(n?2:3,[one,two,three][n]);for(const[t,x,z]of[['ammo',3,-3],['ammo',-16,-15],['hp',-13,-17],['nade',-17,-17]])G.pickup(t,x,z);},
    update(dt){S.t+=dt;for(let i=Q.length-1;i>=0;i--)if((Q[i].t-=dt)<=0)Q.splice(i,1)[0].f();const p=P0();
      if((S.sup-=dt)<0){S.sup=rnd(11,15);if(G.pick.length<9){supply('ammo');if(p.hp<65)supply('hp',true);}}
      if(S.ph===1&&S.r.done){S.ph=1.5;G.orders.give({icon:'done',text:'Sky clear'});supply('hp');supply('ammo');later(4.5,two);}
      if(S.ph===2){S.sp-=dt;if(S.q.length&&S.sp<0&&foot()<4){S.sp=rnd(1.6,3);drop(S.q.pop());}if(S.r.done&&!S.q.length&&foot()<1){S.ph=2.5;G.orders.give({icon:'done',text:'Attack beaten off'});supply('hp');supply('hp');supply('ammo');supply('nade');later(5,three);}else if(S.r.done&&!S.mop){S.mop=true;G.orders.give({icon:'kill',head:'Attack 2 of 3',text:'Clear the ground troops',sub:'The sky is ours for now'});}}
      if(S.ph===3){if(S.c.lost&&!S.esc&&S.c.alive){S.esc=true;later(3,()=>{if(S.c.alive){G.air.raid({fighters:2,hp:.7});G.say('Escorts inbound');}});}
        if(!S.c.alive){S.ph=4;G.orders.give({icon:'done',text:'Gunship destroyed'});later(7.5,()=>{G.enemies.forEach((e,i)=>e.alive&&G.dly.push({t:i*.12,f:()=>e.alive&&G.kill(e,rnd(-4,4),5,rnd(-4,4),'hack')}));});later(9.5,()=>G.win());}}}};}
