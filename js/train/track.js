// Everything that rushes past the train: sky, rail, asteroids, the tunnel, light speed and the station at the end of the line.
// The train never moves. Its surroundings slide along -x at `v` metres a second, and everything repeats, so one short stretch is enough.
//   T.bore(at,length)   an asteroid with a tunnel through it, `at` metres ahead. T.inside runs from 0 (open space) to 1 (deep in the tunnel)
//   T.leap(on)          light speed on or off. T.hyper runs from 0 to 1
//   T.dock(at)          the station, `at` metres ahead
import * as THREE from '../../vendor/three.module.min.js';
import {Geo} from '../geo.js';
import {uber,U} from '../gfx.js';
import {clamp,damp,seeded,smooth,lerp} from '../util.js';
const HP=Math.PI/2,MT=[.4,.5,0],DK=[.7,.5,0],CH=[.95,.25,0],GL=g=>[0,.5,g];
export const SPAN=60,BORE=90,LAMP=45,BACK=-300,FAR=1260;
export const SUN=new THREE.Vector3(.62,.5,.5).normalize(),SUNC=new THREE.Color(1,.83,.62);
const NOISE=`float h(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
  float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1)),f.x),f.y),f.z);}
  float fb(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.;a*=.5;}return s;}`;
// a gas giant with rings, low on the left, and a dust lane across the sky
const SKY=`vec3 sky(vec3 d){vec3 k=vec3(.0016,.002,.0035);float bd=exp(-pow(dot(d,normalize(vec3(-.35,.8,.5)))*2.6,2.)),f=fb(d*3.+fb(d*5.)*.8);
  k+=(vec3(.07,.032,.018)*pow(f,1.6)+vec3(.012,.03,.05)*pow(fb(d*4.+9.),2.)*2.)*bd*1.7;k*=1.-.75*smoothstep(.48,.72,fb(d*6.+3.))*bd;
  float u=max(dot(d,S),0.);k+=vec3(1.,.8,.55)*(pow(u,40.)*.16+pow(u,400.)*.7);
  vec3 C=normalize(vec3(.78,-.04,-.62)),A=normalize(vec3(.22,.93,.3));const float R=.47;float b=dot(d,C),q=b*b-1.+R*R,tp=1e3;
  if(b>0.&&q>0.){tp=b-sqrt(q);vec3 p=d*tp-C,m=p/R;float y=dot(m,A),w=fb(vec3(y*9.,m.x*1.5,m.z*1.5)+fb(m*5.)*.6);vec3 c=mix(vec3(.42,.16,.07),vec3(.95,.68,.42),smoothstep(.25,.7,w+.16*sin(y*31.)));c=mix(c,vec3(.8,.3,.12),smoothstep(.16,.0,length(vec2(y+.3,(m.x-.2)*.5)))*.8);
    float l=dot(m,S),rim=pow(1.-max(0.,-dot(m,d)),3.);k=c*smoothstep(-.12,.9,l)*.95+vec3(1.,.5,.24)*rim*smoothstep(-.35,.5,l)*.75;k*=smoothstep(0.,.006,q)*.999+.001;}
  else if(b>0.)k+=vec3(.9,.42,.2)*exp(-(-q)*26.)*.16;
  float dn=dot(d,A),t=dot(C,A)/(abs(dn)<1e-4?1e-4:dn);if(t>0.&&t<tp){vec3 p=d*t-C;float r=length(p)/R;if(r>1.28&&r<2.35){float a=(.25+.75*n(vec3(r*26.,1.,1.)))*(.5+.5*n(vec3(r*90.,4.,1.)))*smoothstep(1.28,1.36,r)*smoothstep(2.35,2.2,r)*(1.-.85*smoothstep(.03,.0,abs(r-1.86)));
    float sb=dot(p,S),sh=smoothstep(R*.94,R*1.05,length(p-S*sb));if(sb>0.)sh=1.;k=mix(k,vec3(.82,.66,.5)*(.12+.88*sh)*.9,a*.8);}}
  return k;}`;
// one look for every rock: bumps and colour from the same noise, lit by the sun outside and by the passing lamps in the tunnel
function rock(lo,o={}){return new THREE.ShaderMaterial({side:o.in?THREE.BackSide:o.both?THREE.DoubleSide:THREE.FrontSide,uniforms:{S:{value:SUN},C:{value:SUNC},clip:{value:new THREE.Vector2(-1e5,1e5)},off:{value:0},k:{value:1}},defines:{O:lo?2:4,...(o.in?{INSIDE:1}:{}),...(o.hole?{HOLE:1}:{})},
  vertexShader:`varying vec3 w,q,m;varying float sh;uniform float off;void main(){vec4 p=vec4(position,1.);vec3 nn=normal;sh=0.;
    #ifdef USE_INSTANCING
    p=instanceMatrix*p;nn=mat3(instanceMatrix)*nn;sh=instanceMatrix[3].y*.37+instanceMatrix[3].z;
    #endif
    vec4 a=modelMatrix*p;w=a.xyz;q=position;m=normalize(mat3(modelMatrix)*nn);gl_Position=projectionMatrix*viewMatrix*a;}`,
  fragmentShader:NOISE+`varying vec3 w,q,m;varying float sh;uniform vec3 S,C;uniform vec2 clip;uniform float off,k;
    float g(vec3 p){float a=.5,s=0.;for(int i=0;i<O;i++){s+=a*abs(n(p)*2.-1.);p=p*2.1+5.;a*=.52;}return s;}
    void main(){
    #ifdef INSIDE
    if(w.x<clip.x||w.x>clip.y)discard;vec3 p=vec3((w.x-off)*.16,q.yz*.2);
    #else
    vec3 p=q*2.2+sh;
    #ifdef HOLE
    p=q*.07;
    #endif
    #endif
    float a=g(p),e=.16;vec3 N=normalize(m);if(!gl_FrontFacing)N=-N;N=normalize(N-(vec3(g(p+vec3(e,0,0)),g(p+vec3(0,e,0)),g(p+vec3(0,0,e)))-a)*2.6);
    vec3 col=mix(vec3(.19,.13,.095),vec3(.5,.39,.3),smoothstep(.1,.6,a))*(.6+.5*n(p*.3));vec3 L=vec3(.012,.013,.02);
    #ifdef INSIDE
    float d=mod(w.x-off+${(LAMP/2).toFixed(1)},${LAMP}.)-${(LAMP/2).toFixed(1)};vec3 ld=normalize(vec3(-d,-w.yz*.12));L+=vec3(1.,.5,.2)*(.35+.65*max(0.,dot(N,ld)))*(2.6/(1.+d*d*.05))+vec3(.02,.012,.01);
    #else
    L+=C*max(0.,dot(N,S))*2.3+vec3(.05,.03,.022)*max(0.,dot(N,normalize(vec3(.7,-.1,-.7))));
    #ifdef HOLE
    float r=length(w.yz-vec2(1.,0.));L+=vec3(1.,.42,.15)*1.6*smoothstep(46.,20.,r);
    #endif
    #endif
    gl_FragColor=vec4(col*L*k,1.);}`});}
function lumpy(R,seed,amp,det){const g=new THREE.IcosahedronGeometry(R,det),p=g.attributes.position,S=seeded(seed),W=[...Array(7)].map(()=>[S()*6-3,S()*6-3,S()*6-3,S()*6.28,S()]),v=new THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const u=v.clone().normalize();let f=1;for(const[a,b,c,d,e]of W)f+=amp*(.4+e)*Math.sin(u.x*a+u.y*b+u.z*c+d)*.5;v.multiplyScalar(f);p.setXYZ(i,v.x,v.y,v.z);}g.computeVertexNormals();return g;}

export class Track{
  constructor(w){this.w=w;const r=w.gfx.r,lo=this.lo=w.gfx.qn==='low',sc=this.g=new THREE.Group(),S=seeded(23),rr=(a,b)=>a+S()*(b-a),O=new THREE.Object3D();w.scene.add(sc);this.s=0;this.v=95;this.want=95;this.hyper=0;this.hw=0;this.inside=0;this.hole=null;this.st=null;this.close=0;
    // ---- sky: painted once into a picture, stars drawn as points so that they stay sharp ----
    const rt=this.rt=new THREE.WebGLRenderTarget(lo?1024:2048,lo?512:1024,{type:THREE.HalfFloatType,depthBuffer:false,minFilter:THREE.LinearFilter,wrapS:THREE.RepeatWrapping}),ps=new THREE.Scene(),pq=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({depthTest:false,uniforms:{S:{value:SUN}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:NOISE+'varying vec2 u;uniform vec3 S;'+SKY+'void main(){float a=u.x*6.28318,q=(u.y-.5)*3.14159;gl_FragColor=vec4(sky(vec3(cos(a)*cos(q),sin(q),sin(a)*cos(q))),1.);}'}));
    ps.add(pq);const old=r.getRenderTarget();r.setRenderTarget(rt);r.render(ps,new THREE.Camera());r.setRenderTarget(old);pq.geometry.dispose();pq.material.dispose();
    const far='vec4 c=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=c.xyww;';
    this.sky=new THREE.Mesh(new THREE.SphereGeometry(500,40,24),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{t:{value:rt.texture},S:{value:SUN}},vertexShader:'varying vec3 d;void main(){d=position;'+far+'}',fragmentShader:'varying vec3 d;uniform sampler2D t;uniform vec3 S;void main(){vec3 v=normalize(d);vec3 k=textureLod(t,vec2(atan(v.z,v.x)/6.28318,asin(clamp(v.y,-1.,1.))/3.14159+.5),0.).rgb;k+=vec3(1.,.86,.64)*smoothstep(.9994,.99985,dot(v,S))*26.;gl_FragColor=vec4(k,1.);}'}));
    const NS=lo?900:1800,sp=new Float32Array(NS*3),sb=new Float32Array(NS);for(let i=0;i<NS;i++){const a=S()*6.283,u=S()*2-1,q=Math.sqrt(1-u*u);sp.set([Math.cos(a)*q*480,u*480,Math.sin(a)*q*480],i*3);sb[i]=Math.pow(S(),5);}
    const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));sg.setAttribute('b',new THREE.BufferAttribute(sb,1));
    // the gas giant would show stars through it, so they are left out there
    this.stars=new THREE.Points(sg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{},vertexShader:'attribute float b;varying float k;void main(){vec3 v=normalize(position);k=(.25+b*2.2)*step(dot(v,normalize(vec3(.78,-.04,-.62))),.86);'+far+'gl_PointSize=1.3+b*2.2;}',fragmentShader:'varying float k;void main(){vec2 q=gl_PointCoord*2.-1.;gl_FragColor=vec4(vec3(1.,.93,.86)*k*max(0.,1.-dot(q,q)),1.);}'}));
    for(const[o,n]of[[this.sky,-9],[this.stars,-8]]){o.frustumCulled=false;o.renderOrder=n;sc.add(o);}
    // what metal reflects: the same sky, with the sun in it
    const es=new THREE.Scene(),eb=this.sky.clone();eb.material=new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{S:{value:SUN}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:NOISE+'varying vec3 d;uniform vec3 S;'+SKY+'void main(){vec3 v=normalize(d);gl_FragColor=vec4(sky(v)*1.6+vec3(1.,.8,.6)*pow(max(dot(v,S),0.),90.)*5.+vec3(.05,.055,.07)*(.5+.5*v.y),1.);}'});es.add(eb);const pm=new THREE.PMREMGenerator(r);this.env=pm.fromScene(es,.02,.1,900);pm.dispose();eb.material.dispose();
    // ---- the rail: two beams with a live strip, ties, and a hoop of lamps over the whole train ----
    const g=new Geo(.3);for(const s of[-1,1]){g.box(0,-7.4,s*3.4,SPAN,1.5,1.5,0x4a4e52,MT,{b:.08}).box(0,-6.58,s*3.4,SPAN,.14,.5,0xff8a3a,GL(2.4)).box(0,-8.6,s*3.4,SPAN,.4,2.4,0x2b2e31,DK,{b:.05});}
    for(let i=0;i<10;i++)g.box(-27+i*6,-8,0,.7,.7,9.5,0x33373a,DK,{b:.08}).box(-27+i*6,-7.6,0,.72,.06,1.4,0xffb060,GL(1.4));
    const hr=17,N=lo?14:22;for(let i=0;i<N;i++){const a=i/N*6.283,y=1+Math.cos(a)*hr,z=Math.sin(a)*hr;g.box(0,y,z,1.5,1,hr*6.283/N+.3,i%2?0x555b5f:0x3b4043,MT,{rx:-a,b:.1});if(i%2===0)g.box(-.3,y-Math.cos(a)*.62,z-Math.sin(a)*.62,1.1,.16,1.6,0xffb86a,GL(5),{rx:-a});}
    g.box(0,-38,0,3,44,2.2,0x3b4043,MT,{b:.1}).box(0,-15.5,0,2,1.2,14,0x3b4043,MT,{b:.1});
    const n=Math.ceil((FAR+BACK)/SPAN)-2;this.rail=new THREE.InstancedMesh(g.build(),w.mHull,n);for(let i=0;i<n;i++)this.rail.setMatrixAt(i,new THREE.Matrix4().makeTranslation(BACK+60+i*SPAN,0,0));
    // ---- asteroids ----
    this.rm=rock(lo);this.rocks=[];for(let k=0;k<2;k++){const m=lo?60:110,im=new THREE.InstancedMesh(lumpy(1,5+k*7,.34,lo?2:3),this.rm,m*2);for(let i=0;i<m;i++){const q=S(),R=27+q*q*300,a=rr(0,6.283),x=rr(0,FAR),s=rr(.6,1.5)*(R<50?rr(.5,2.6):rr(2,4+R*.055));let y=Math.sin(a)*R*.8,z=Math.cos(a)*R;if(Math.abs(z)<24&&y<0)z=24*Math.sign(z||1)+z;O.rotation.set(rr(0,6),rr(0,6),rr(0,6));O.scale.set(s*rr(.7,1.3),s*rr(.6,1.1),s*rr(.7,1.3));for(let c=0;c<2;c++){O.position.set(x+c*FAR,y,z);O.updateMatrix();im.setMatrixAt(i+c*m,O.matrix);}}this.rocks.push(im);}
    // ---- dust that only shows as streaks ----
    const q=lo?90:190,dg=new THREE.InstancedBufferGeometry();dg.setAttribute('position',new THREE.Float32BufferAttribute([0,-1,0,1,-1,0,1,1,0,0,1,0],3));dg.setIndex([0,1,2,0,2,3]);const da=new Float32Array(q*4);for(let i=0;i<q;i++){const a=S()*6.283,R=9+Math.pow(S(),1.6)*50;da.set([S()*360,1+Math.sin(a)*R*.7,Math.cos(a)*R,S()],i*4);}dg.setAttribute('a',new THREE.InstancedBufferAttribute(da,4));dg.instanceCount=q;
    this.dust=new THREE.Mesh(dg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{s:{value:0},l:{value:6},c:{value:0},k:{value:1}},vertexShader:'attribute vec4 a;uniform float s,l,c;varying float e,f;void main(){vec3 p=vec3(mod(a.x-s-c,360.)+c-90.,a.y,a.z);p.x+=position.x*l*(.5+a.w);vec4 m=viewMatrix*vec4(p,1.);vec3 v=(viewMatrix*vec4(1.,0.,0.,0.)).xyz,q=cross(v,m.xyz);m.xyz+=normalize(q)*position.y*(.012+.02*a.w);e=position.x;f=position.y;gl_Position=projectionMatrix*m;}',fragmentShader:'varying float e,f;uniform float k;void main(){gl_FragColor=vec4(vec3(1.,.82,.62)*e*(1.-e)*2.2*(1.-f*f)*k,1.);}'}));
    // ---- the tunnel, and the asteroid it runs through ----
    const tg=new THREE.CylinderGeometry(21,21,BORE,lo?20:30,lo?10:18,true).rotateZ(HP),tp=tg.attributes.position,tn=new THREE.Vector3();for(let i=0;i<tp.count;i++){tn.fromBufferAttribute(tp,i);const a=Math.atan2(tn.z,tn.y),x=tn.x/BORE*6.2832,f=1+.07*Math.sin(x*3+a*2)+.06*Math.sin(x*5-a*3+1)+.045*Math.sin(x*8+a*5+2);tp.setXYZ(i,tn.x,tn.y*f+1,tn.z*f);}tg.computeVertexNormals();
    this.tm=rock(lo,{in:true});const tc=12;this.tube=new THREE.InstancedMesh(tg,this.tm,tc);for(let i=0;i<tc;i++)this.tube.setMatrixAt(i,new THREE.Matrix4().makeTranslation(-180+i*BORE,0,0));
    const lg=new Geo(.3),ln=lo?12:20;for(const X of[-LAMP/2,LAMP/2])for(let i=0;i<ln;i++){const a=(i+.5)/ln*6.283;lg.box(X,1+Math.cos(a)*18.3,Math.sin(a)*18.3,1.4,.9,18.3*6.283/ln+.2,0x3a3d40,DK,{rx:-a,b:.08});if(i%2)lg.box(X,1+Math.cos(a)*17.7,Math.sin(a)*17.7,1,.2,2.4,0xffa040,GL(9),{rx:-a});}
    this.lampM=uber(w.gfx.hull,{detail:false});this.lamps=new THREE.InstancedMesh(lg.build(),this.lampM,tc);for(let i=0;i<tc;i++)this.lamps.setMatrixAt(i,new THREE.Matrix4().makeTranslation(-180+i*BORE,0,0));
    const face=[],fi=[],A=lo?30:48,B=lo?9:14;for(let j=0;j<=B;j++)for(let i=0;i<=A;i++){const a=i/A*6.2832,u=j/B,R=19+u*u*190+u*26,wob=1+.16*Math.sin(a*3+1)*u+.12*Math.sin(a*7+u*6)*u;face.push(u*u*150+7*Math.sin(a*5+u*9)*u*(1-u*.5)-u*26*(1-u),1+Math.cos(a)*R*wob,Math.sin(a)*R*wob);if(i<A&&j<B){const k=j*(A+1)+i;fi.push(k,k+1,k+A+1,k+1,k+A+2,k+A+1);}}
    const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(face,3));fg.setIndex(fi);fg.computeVertexNormals();this.fm=rock(lo,{both:true,hole:true});this.face=[0,1].map(i=>{const m=new THREE.Mesh(fg,this.fm);m.rotation.y=i?Math.PI:0;return m;});
    // ---- light speed ----
    this.warp=new THREE.Mesh(new THREE.CylinderGeometry(70,70,1400,48,1,true).rotateZ(HP),new THREE.ShaderMaterial({side:THREE.BackSide,transparent:true,depthWrite:false,uniforms:{t:{value:0},k:{value:0},hu:{value:0}},vertexShader:'varying vec3 q;varying vec2 u;void main(){q=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+vec3(cameraPosition.x,1.,0.),1.);}',
      fragmentShader:NOISE+`varying vec3 q;uniform float t,k,hu;void main(){float a=atan(q.z,q.y),x=q.x*.004;vec3 d=vec3(cos(a),sin(a),0.);float s=0.,z=0.;for(int i=0;i<2;i++){float f=18.+float(i)*26.;vec3 p=vec3(d.xy*f,x*(1.1+float(i))+t*(7.+float(i)*5.));float e=n(p);s+=pow(smoothstep(.52,1.,e),2.)*(1.6-float(i)*.5);}z=n(vec3(d.xy*2.2,x*.8+t*1.6));
      // black between the streaks, clouds of colour behind them, and rings of light that come past
      float m=n(vec3(d.xy*1.3,x*.35+t*.55)),y=clamp(hu+(m-.5)*1.5,0.,1.),b=smoothstep(.35,.85,m);vec3 A=mix(vec3(.1,.62,1.25),vec3(1.5,.34,.62),y),B=mix(vec3(.35,.3,1.3),vec3(1.5,.75,.24),y);
      vec3 c=vec3(.004,.007,.02)+mix(vec3(.01,.07,.16),vec3(.2,.03,.13),y)*b*b*1.3+mix(A,B,z)*s*(.45+b);float w=fract(x*.16+t*.42);c+=A*(smoothstep(.93,1.,w)*.4)*(.3+z);
      float e=smoothstep(250.,700.,abs(q.x));c=mix(c,q.x>0.?mix(vec3(1.5,1.9,2.6),vec3(2.5,1.6,1.3),hu):vec3(.05,.07,.2),e*e);gl_FragColor=vec4(c*k,k);}`}));this.warp.renderOrder=-7;
    for(const o of[this.rail,...this.rocks,this.dust,this.tube,this.lamps,...this.face,this.warp]){o.frustumCulled=false;sc.add(o);}this.rail.receiveShadow=false;this.update(0);
    (w.off||=[]).push(()=>{rt.dispose();this.env.dispose();for(const o of[this.sky,this.stars,this.dust,this.warp])o.material.dispose();for(const m of[this.rm,this.tm,this.fm,this.lampM])m.dispose();});}
  bore(at,len){this.hole=[at,at+len];}
  leap(on){this.hw=on?1:0;}
  // the last stop: a fortress across the line, with the rail running straight into it
  dock(at){if(!this.st){const g=new Geo(.06),S=seeded(9),a=0x34383c,b=0x23272a;g.cyl(0,0,0,92,92,46,a,MT,{rz:HP,s:24}).cyl(-26,0,0,70,84,12,b,DK,{rz:HP,s:24}).cyl(-34,0,0,26,30,8,0x12100f,DK,{rz:HP,s:20}).ring(-34,0,0,31,2.6,0xff5a20,GL(4),{ry:HP,s:36}).ring(-27,0,0,78,1.6,0xffa050,GL(3),{ry:HP,s:48});
      for(let i=0;i<14;i++){const q=i/14*6.283+.1,L=40+S()*90;g.box(6,Math.cos(q)*(92+L/2),Math.sin(q)*(92+L/2),16+S()*16,L,12+S()*12,i%2?a:b,MT,{rx:-q,b:1}).box(-9,Math.cos(q)*(92+L*.6),Math.sin(q)*(92+L*.6),2,L*.5,1.4,0xffb060,GL(3),{rx:-q}).ball(6,Math.cos(q)*(94+L),Math.sin(q)*(94+L),3,0xff3018,GL(6),{s:8,t:6});}
      for(let i=0;i<90;i++){const q=S()*6.283,R=36+S()*50;g.box(-33+(R-30)*.1,Math.cos(q)*R,Math.sin(q)*R,4,1.2+S()*3,3+S()*9,S()<.4?0xffc880:b,S()<.4?GL(3):DK,{rx:-q,b:.2});}
      for(let i=0;i<8;i++)g.box(60+i*26,0,0,20,60-i*4,60-i*4,i%2?a:b,MT,{b:2});this.st=new THREE.Mesh(g.build(),uber(this.w.gfx.hull,{detail:false}));this.st.frustumCulled=false;this.g.add(this.st);const m=this.st.material;this.w.off.push(()=>m.dispose());}
    this.st.visible=true;this.at=at;}
  // how bright the train is right now, as the lamps of the tunnel go over
  get pulse(){const d=((this.s%LAMP)/LAMP)*2-1;return Math.exp(-d*d*5);}
  update(dt){this.v=damp(this.v,this.want,1.4,dt);const m=this.v*dt,c=this.w.game?.cam.position.x||0;this.s+=m;this.hyper=clamp(this.hyper+(this.hw?dt/.5:-dt/.35),0,1);const H=this.hyper,on=H<.98;
    this.rail.position.x=-(this.s%SPAN);this.rail.visible=on;for(const o of this.rocks){o.position.x=-(this.s%FAR)+BACK;o.visible=on;}this.sky.visible=this.stars.visible=on;
    const d=this.dust.material.uniforms;d.s.value=this.s%3600;d.c.value=c;d.l.value=clamp(this.v*.07,2,40);d.k.value=(1-this.inside*.6)*(1-H);this.warp.visible=H>.01;this.warp.material.uniforms.t.value+=dt;this.warp.material.uniforms.k.value=H;this.ht=H>.01?(this.ht||0)+dt:0;this.warp.material.uniforms.hu.value=this.hue=.5-.5*Math.cos(this.ht*.13);
    let T=false;if(this.hole){this.hole[0]-=m;this.hole[1]-=m;const[a,b]=this.hole;if(b<-320)this.hole=null;else if(a<960){T=true;this.tm.uniforms.clip.value.set(a,b);this.tm.uniforms.off.value=-(this.s%BORE);this.tube.position.x=this.lamps.position.x=-(this.s%BORE);this.face[0].position.x=a;this.face[0].visible=a>-320&&a<960;this.face[1].position.x=b;this.face[1].visible=b<700;
        // lamps outside the rock are hidden one length at a time
        for(let i=0;i<12;i++){const x=-180+i*BORE-(this.s%BORE),v=x-BORE/2>a-20&&x+BORE/2<b+20?1:0;if(this.lv?.[i]!==v){(this.lv||=[])[i]=v;this.lamps.setMatrixAt(i,new THREE.Matrix4().makeScale(v,v,v).setPosition(-180+i*BORE,0,0));this.lamps.instanceMatrix.needsUpdate=true;}}}
      // deep inside, nothing outside can be seen
      const q=this.w.game?.player.x??0;this.inside=this.hole?smooth(a-4,a+26,q)*(1-smooth(b-26,b+4,q)):0;if(this.inside>.99&&b-q>700&&q-a>300)for(const o of this.rocks)o.visible=false;}else this.inside=0;
    this.tube.visible=this.lamps.visible=T;if(!T)this.face[0].visible=this.face[1].visible=false;
    if(this.st?.visible){if(!this.hold)this.at-=this.close*dt;this.st.position.x=this.at;}}
}
