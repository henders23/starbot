// Level construction, collision, navigation, destructible props and debris.
import * as THREE from '../vendor/three.module.min.js';
import {Geo,bevelBox} from './geo.js';
import {LightGrid,uber} from './gfx.js';
import {clamp,rnd,seeded,pick} from './util.js';
import {P} from './fx.js';

const MT=[.4,.5,0],DK=[.7,.5,0],RB=[.1,.85,0],GL=g=>[0,.5,g];
export const THEME={
  hangar:{wall:0x6b7378,dark:0x2c3135,acc:0xff8a30,trim:0xd8a21a,floor:0x6d7376},
  cargo:{wall:0x77715f,dark:0x33302a,acc:0xffb347,trim:0xd8721a,floor:0x77746c},
  hall:{wall:0xa9aeae,dark:0x34393c,acc:0x58d8ff,trim:0xc23a20,floor:0x6a7175},
  reactor:{wall:0x4f5b62,dark:0x22282c,acc:0x35f0d8,trim:0xe08a20,floor:0x596066},
  bridge:{wall:0x59616e,dark:0x23272f,acc:0x6fa8ff,trim:0xc8cdd4,floor:0x565d68}};

// prop definitions: half extents, hit points, debris colour
const DEF={
  crate:{h:[.6,.6,.6],hp:42,deb:11,cap:110,col:0xffffff,sh:1,pts:900},
  small:{h:[.36,.36,.36],hp:18,deb:6,cap:110,col:0xffffff,sh:1,pts:350},
  container:{h:[1.25,1.1,.9],hp:190,deb:26,cap:30,col:0xffffff,sh:1,pts:6000},
  barrel:{h:[.34,.55,.34],hp:16,deb:6,cap:60,col:0xffffff,sh:1,boom:4.4,dmg:150,pts:2500},
  cell:{h:[.42,.75,.42],hp:30,deb:7,cap:24,col:0xffffff,sh:1,boom:6,dmg:210,pts:12000,cy:1},
  console:{h:[.7,.58,.4],hp:38,deb:9,cap:40,col:0xffffff,sh:1,pts:8500,spark:1},
  block:{h:[.25,.25,.16],hp:26,deb:3,cap:1100,col:0xffffff,sh:1,pts:220},
  glass:{h:[1,1.2,.05],hp:4,cap:50,col:0xffffff,pts:1800,glass:1},
  window:{h:[.95,.9,.06],hp:34,cap:40,col:0xffffff,pts:45000,glass:1},
  lamp:{h:[.9,.08,.22],hp:4,cap:80,col:0xffffff,deb:3,pts:600,spark:1},
  regulator:{h:[.6,1.25,.6],hp:420,cap:6,col:0xffffff,sh:1,deb:22,boom:5,dmg:120,pts:250000,cy:1}};

function propGeo(t){const g=new Geo(.9),w=0xffffff;
  switch(t){
    case'crate':g.box(0,0,0,1.1,1.1,1.1,0xb9b4a8,MT,{b:.03});for(const a of[-1,1])for(const b of[-1,1]){g.box(a*.55,0,b*.55,.12,1.2,.12,w,MT,{b:.02}).box(a*.55,b*.55,0,.12,.12,1.2,w,MT,{b:.02}).box(0,a*.55,b*.55,1.2,.12,.12,w,MT,{b:.02});}
      for(const s of[-1,1]){g.box(0,0,s*.555,.5,.3,.03,0x202326,DK).box(.1,.02,s*.575,.16,.05,.01,0xff8a30,GL(2)).box(s*.555,0,0,.03,.6,.5,0x8d897e,MT);}break;
    case'small':g.box(0,0,0,.72,.72,.72,w,MT,{b:.05}).box(0,.1,0,.74,.06,.74,0x24272a,DK).box(0,-.05,.365,.2,.14,.02,0x24272a,DK).box(0,-.05,-.365,.2,.14,.02,0x24272a,DK);break;
    case'container':g.box(0,0,0,2.4,2.1,1.7,0xd0cabd,MT,{b:.05});for(let i=-4;i<=4;i++)for(const s of[-1,1])g.box(i*.26,0,s*.86,.13,1.9,.07,w,MT,{b:.02});for(const a of[-1,1])for(const b of[-1,1])g.box(a*1.2,0,b*.85,.14,2.2,.14,0x2a2d30,DK).box(0,a*1.05,b*.85,2.5,.13,.14,0x2a2d30,DK);g.box(1.215,0,0,.04,1.7,1.3,0x8d897e,MT).box(1.24,0,.1,.04,1.5,.05,0x22252a,DK);break;
    case'barrel':g.cyl(0,0,0,.32,.32,1.08,0xb03018,[.3,.45,0],{s:14});for(const y of[-.5,-.17,.17,.5])g.ring(0,y,0,.325,.022,0x2a2d30,DK,{rx:1.5708,s:14});g.cyl(0,0,0,.326,.326,.2,0xffa028,GL(1.6),{s:14}).cyl(.1,.56,.1,.05,.05,.06,0x2a2d30,DK);break;
    case'cell':g.cyl(0,-.66,0,.42,.44,.18,0x2a2d30,DK,{s:14}).cyl(0,.66,0,.44,.42,.18,0x2a2d30,DK,{s:14}).cyl(0,0,0,.28,.28,1.2,0x30f0e0,GL(2.4),{s:14});for(let i=0;i<4;i++){const a=i*1.571+.785;g.box(Math.cos(a)*.36,0,Math.sin(a)*.36,.07,1.25,.07,0xa8adb0,MT);}break;
    case'console':g.box(0,-.2,0,1.36,.76,.66,0x8a929a,MT,{b:.05}).box(0,.24,.02,1.4,.1,.8,0x24282d,DK,{rx:.28}).box(0,.305,0,1.2,.02,.55,0x10405a,GL(1),{rx:.28}).box(0,.5,-.3,1.2,.42,.06,0x24282d,DK,{rx:-.15}).box(0,.5,-.262,1.08,.34,.02,0x3aa8ff,GL(1.5),{rx:-.15});for(let i=0;i<7;i++)g.box(-.45+i*.15,.335-.02*(i%2),.1,.07,.02,.07,[0xff5030,0xffc040,0x50ffb0][i%3],GL(3),{rx:.28});g.box(0,-.45,.34,1.1,.03,.03,0x58d8ff,GL(2));break;
    case'block':g.box(0,0,0,.49,.49,.3,0xc9c4b8,[.12,.8,0],{b:.035}).box(0,0,0,.28,.28,.33,0xa8a498,[.12,.75,0],{b:.03});break;
    case'lamp':g.box(0,.03,0,1.8,.1,.44,0x2a2d30,DK).box(0,-.035,0,1.66,.05,.3,w,GL(5.5),{b:.01});break;
    case'regulator':g.cyl(0,-1.1,0,.6,.66,.3,0x2a2d30,DK,{s:16}).cyl(0,1.1,0,.66,.55,.3,0x2a2d30,DK,{s:16}).cyl(0,0,0,.33,.33,2,0xff5a20,GL(2.6),{s:16});for(let i=0;i<6;i++){const a=i*1.047;g.box(Math.cos(a)*.52,0,Math.sin(a)*.52,.1,2,.16,0x9aa0a4,MT,{ry:-a});}for(const y of[-.5,0,.5])g.ring(0,y,0,.5,.05,0xd8a21a,MT,{rx:1.5708});break;
  }return g.build();}

export class World{
  constructor(gfx,scene,fx){this.gfx=gfx;this.parent=scene;this.fx=fx;this.scene=new THREE.Group();scene.add(this.scene);
    const d=gfx.q.detail;this.mHull=uber(gfx.hull,{detail:d});this.mFloor=uber(gfx.floor,{detail:true,ns:1.1});this.mProp=uber(gfx.hull,{detail:d,ns:.8});
    this.mGlass=new THREE.MeshStandardMaterial({color:0x9fd4e8,transparent:true,opacity:.16,roughness:.06,metalness:.2,envMapIntensity:.55,depthWrite:false,side:THREE.DoubleSide});
    this.cols=[];this.hash=new Map();this.props=[];this.rooms=[];this.doors=[];this.vents=[];this.sets={};this.spawns={};this.boomQ=[];this.falling=new Set();this.damage=0;this.R=seeded(11);this.cones=[];this.walls=[];this.stat=[];this.strip=[];}
  // ---- layout ----
  size(x0,z0,w,d){Object.assign(this,{x0,z0,w,d});this.cx=w/2;this.cz=d/2;this.cell=new Int16Array(this.cx*this.cz).fill(-1);this.edges=new Map();}
  room(name,x,z,w,d,h,theme){const id=this.rooms.length,r={id,name,x,z,w,d,h,th:THEME[theme],theme,g:new Geo(.5),f:new Geo(.5)};this.rooms.push(r);
    for(let j=0;j<d/2;j++)for(let i=0;i<w/2;i++)this.cell[((z-this.z0)/2+j)*this.cx+(x-this.x0)/2+i]=id;return r;}
  idAt(x,z){const i=Math.floor((x-this.x0)/2),j=Math.floor((z-this.z0)/2);return i<0||j<0||i>=this.cx||j>=this.cz?-1:this.cell[j*this.cx+i];}
  roomAt(x,z){return this.rooms[this.idAt(x,z)];}
  // mark wall edges: key uses the edge midpoint. type: 'open' | 'window' | 'big'
  edge(x,z,type){this.edges.set(x+','+z,type);}
  light(x,z,r,c,I){return this.grid.addLight(x,z,r,c,I);}
  lampAt(x,z,y,c,I,r=10,ry=0){const l=this.light(x,z,r,c,I);this.prop('lamp',x,y,z,{ry,tint:c,light:l,fixed:true});this.cones.push([x,y,z,c]);return l;}
  begin(){this.grid=new LightGrid(this.x0,this.z0,this.w,this.d);const g=this.grid;g.solid.fill(1);g.occ.fill(1);
    for(const r of this.rooms){g.fill(r.x,r.z,r.x+r.w,r.z+r.d,0);g.fill(r.x,r.z,r.x+r.w,r.z+r.d,0,g.solid);}
    this.nx=Math.round(this.w*2);this.nz=Math.round(this.d*2);this.nav=new Uint8Array(this.nx*this.nz);this.flow=new Int32Array(this.nx*this.nz);this.stamp=0;
    for(let j=0;j<this.nz;j++)for(let i=0;i<this.nx;i++)if(this.idAt(this.x0+i/2+.25,this.z0+j/2+.25)<0)this.nav[j*this.nx+i]=100;
    for(const r of this.rooms)this.shell(r);}
  shell(r){const t=r.th,g=r.g,f=r.f,pl=new THREE.PlaneGeometry(r.w,r.d);
    f.add(pl,r.x+r.w/2,0,r.z+r.d/2,t.floor,[.3,.62,0],-Math.PI/2);
    g.add(pl,r.x+r.w/2,r.h,r.z+r.d/2,t.wall,[.3,.8,0],Math.PI/2);
    // ceiling beams and ducts
    const long=r.w>=r.d;
    for(let x=r.x+2;x<r.x+r.w;x+=4)g.box(x,r.h-.18,r.z+r.d/2,.34,.36,r.d,t.dark,DK,{b:.05});
    const n=Math.max(1,Math.round(r.d/8));for(let i=0;i<n;i++){const z=r.z+(i+.5)*r.d/n+1.1;g.cyl(r.x+r.w/2,r.h-.5,z,.13,.13,r.w,0x8c8f8c,MT,{rz:Math.PI/2,s:8}).cyl(r.x+r.w/2,r.h-.42,z+.36,.07,.07,r.w,t.trim,MT,{rz:Math.PI/2,s:6});}
    for(let j=0;j<r.d/2;j++)for(let i=0;i<r.w/2;i++){const x=r.x+i*2+1,z=r.z+j*2+1;
      for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]]){const o=this.idAt(x+dx*2,z+dz*2);if(o===r.id)continue;const ex=x+dx,ez=z+dz,e=this.edges.get(ex+','+ez),ry=Math.atan2(-dx,-dz);
        g.base=new THREE.Matrix4().makeRotationY(ry).setPosition(ex,0,ez);
        if(e==='open'){const H=3.1;if(r.h>H+.05)this.panels(g,r,H,r.h,t);}
        else{this.wall(g,r,t,e,(i+j)%2,ex,ez,dx,dz);this.solid(ex-(dx?.16:1),0,ez-(dz?.16:1),ex+(dx?.16:1),r.h,ez+(dz?.16:1),{wall:1,win:e==='window'&&[dx,dz]});}
        g.base=null;}}}
  panels(g,r,y0,y1,t){g.box(0,(y0+y1)/2,-.04,2,y1-y0,.16,t.wall,MT,{b:.02});let y=y0+.1;while(y<y1-.4){const h=Math.min(1.5,y1-y-.15);g.box(0,y+h/2,.06,1.86,h,.1,t.wall,MT,{b:.035});y+=h+.1;}}
  wall(g,r,t,e,odd,ex,ez,dx,dz){const k=this.R();
    if(e==='window'){ // breakable hull window
      g.box(0,.45,0,2,.9,.3,t.dark,DK,{b:.03}).box(0,.45,.16,1.8,.6,.06,t.wall,MT);this.panels(g,r,2.75,r.h,t);
      for(const s of[-1,1])g.box(s*.97,1.8,.02,.12,1.9,.34,t.trim,MT,{b:.03});g.box(0,2.76,.04,2,.1,.36,t.trim,MT).box(0,.92,.04,2,.1,.36,t.trim,MT);g.box(0,2.84,.2,1.5,.05,.03,0xff3018,GL(2.5));
      this.winQ=this.winQ||[];this.winQ.push([ex,ez,dx,dz]);return;}
    if(e==='big'){const H=r.h-1;g.box(0,.3,0,2,.6,.4,t.dark,DK).box(0,.62,.12,2,.06,.1,t.acc,GL(1.6));g.box(0,(H+r.h)/2,0,2,r.h-H,.4,t.dark,DK);if(odd)g.box(1,(H+.6)/2,.02,.22,H-.6,.34,t.wall,MT,{b:.05});return;}
    g.box(0,r.h/2,-.06,2,r.h,.12,t.dark,DK,{b:.005});
    g.box(0,.26,.06,1.98,.52,.2,t.dark,DK,{b:.05}).box(0,.56,.1,1.98,.05,.08,t.trim,MT,{b:.01});
    const top=Math.min(r.h,3.1);
    if(k<.34)g.box(0,1.5,.05,1.84,1.7,.14,t.wall,MT,{b:.05}).box(.5,1.5,.13,.5,1.1,.04,t.dark,DK).box(.5,1.5,.155,.34,.03,.02,t.acc,GL(2)).box(-.45,1.9,.13,.6,.5,.05,t.wall,MT,{b:.03});
    else if(k<.5){g.box(0,1.5,.02,1.84,1.7,.08,t.dark,DK);for(let i=0;i<4;i++)g.cyl(0,.85+i*.42,.14,.09-(i%2)*.03,.09-(i%2)*.03,2,i%2?t.trim:0x9a9d9a,MT,{rz:Math.PI/2,s:8});for(const s of[-.8,.8])g.box(s,1.5,.14,.1,1.75,.24,t.dark,DK);}
    else if(k<.66){g.box(0,1.5,.04,1.84,1.7,.12,t.wall,MT,{b:.05});for(let i=0;i<7;i++)g.box(0,.95+i*.18,.12,1.3,.06,.1,t.dark,DK,{rx:.5});}
    else if(k<.8){g.box(0,1.5,.05,1.84,1.7,.14,t.wall,MT,{b:.05}).box(0,1.65,.13,1.3,.8,.06,0x101418,DK,{b:.03}).box(0,1.65,.165,1.18,.68,.01,t.acc,GL(.5));for(let i=0;i<5;i++)g.box(-.45+i*.22,1.45+.08*((i*7)%3),.175,.12,.2+.16*((i*7)%3),.01,t.acc,GL(2.2));}
    else g.box(-.47,1.5,.05,.9,1.7,.14,t.wall,MT,{b:.05}).box(.47,1.5,.05,.9,1.7,.14,t.wall,MT,{b:.05}).box(0,1.5,.12,.07,1.5,.03,t.acc,GL(2.4));
    g.box(0,2.52,.08,2,.1,.18,t.trim,MT,{b:.02}).box(0,2.66,.06,1.9,.07,.05,t.acc,GL(3));
    if(r.h>3)this.panels(g,r,2.8,r.h,t);
    if(odd)g.box(1,r.h/2,.1,.3,r.h,.36,t.wall,MT,{b:.07}).box(1,1.4,.3,.12,.7,.04,t.trim,MT);}
  // ---- collision ----
  solid(x0,y0,z0,x1,y1,z1,o={}){const c={x0,y0,z0,x1,y1,z1,...o,on:true};this.link(c,1);return c;}
  link(c,s){for(let j=Math.floor(c.z0/2);j<=Math.floor(c.z1/2);j++)for(let i=Math.floor(c.x0/2);i<=Math.floor(c.x1/2);i++){const k=i*4096+j;let a=this.hash.get(k);if(!a)this.hash.set(k,a=[]);if(s>0)a.push(c);else{const q=a.indexOf(c);if(q>=0)a.splice(q,1);}}
    if(c.y1>.66&&c.y0<1.7&&!c.nonav){const e=.34,a=Math.max(0,Math.floor((c.x0-e-this.x0)*2+.5)),b=Math.min(this.nx,Math.ceil((c.x1+e-this.x0)*2-.5)),p=Math.max(0,Math.floor((c.z0-e-this.z0)*2+.5)),q=Math.min(this.nz,Math.ceil((c.z1+e-this.z0)*2-.5));
      for(let j=p;j<q;j++)for(let i=a;i<b;i++)this.nav[j*this.nx+i]+=s;}}
  remove(c){if(!c.on)return;c.on=false;this.link(c,-1);}
  near(x,z,r,f){if(!(Math.abs(x)<900&&Math.abs(z)<900))return;const a=Math.floor((x-r)/2),b=Math.floor((x+r)/2),c=Math.floor((z-r)/2),d=Math.floor((z+r)/2);for(let j=c;j<=d;j++)for(let i=a;i<=b;i++){const l=this.hash.get(i*4096+j);if(l)for(let k=l.length-1;k>=0;k--)f(l[k]);}}
  ground(x,z,r,y){let g=0;this.near(x,z,r,c=>{if(c.y1<=y+.02&&c.y1>g&&x+r>c.x0&&x-r<c.x1&&z+r>c.z0&&z-r<c.z1)g=c.y1;});return g;}
  push(b,r,h,step=.66,hit){let t=false;this.near(b.x,b.z,r,c=>{if(c.y0>=b.y+h||c.y1<=b.y+step)return;const qx=clamp(b.x,c.x0,c.x1),qz=clamp(b.z,c.z0,c.z1);let dx=b.x-qx,dz=b.z-qz,d=dx*dx+dz*dz;if(d>=r*r)return;
      if(hit&&hit(c))return;t=true;
      if(d>1e-8){d=Math.sqrt(d);b.x=qx+dx/d*r;b.z=qz+dz/d*r;}
      else{const a=[b.x-c.x0+r,c.x1-b.x+r,b.z-c.z0+r,c.z1-b.z+r],m=Math.min(...a),i=a.indexOf(m);if(i===0)b.x=c.x0-r;else if(i===1)b.x=c.x1+r;else if(i===2)b.z=c.z0-r;else b.z=c.z1+r;}});return t;}
  ray(x,y,z,dx,dy,dz,max,skip){const H=this.hitR||(this.hitR={});H.t=max;H.c=null;H.nx=-dx;H.ny=-dy;H.nz=-dz;
    if(dy<0){const t=-y/dy;if(t<H.t){H.t=t;H.c='floor';H.nx=0;H.ny=1;H.nz=0;}}
    else if(dy>0){const r=this.roomAt(x,z);if(r){const t=(r.h-y)/dy;if(t<H.t&&t>0){const q=this.roomAt(x+dx*t,z+dz*t);if(!q||q.h<=r.h+.1){H.t=t;H.c='ceil';H.nx=0;H.ny=-1;H.nz=0;}}}}
    let i=Math.floor(x/2),j=Math.floor(z/2);const si=dx>0?1:-1,sj=dz>0?1:-1,ti=Math.abs(2/dx),tj=Math.abs(2/dz);let ni=dx?((dx>0?i+1:i)*2-x)/dx:1e9,nj=dz?((dz>0?j+1:j)*2-z)/dz:1e9,t=0;
    for(let n=0;n<80&&t<H.t;n++){const l=this.hash.get(i*4096+j);
      if(l)for(const c of l){if(skip&&skip(c))continue;let a=0,b=H.t,ax=-1,sg=0;
        let u=(c.x0-x)/dx,v=(c.x1-x)/dx;if(dx===0){if(x<c.x0||x>c.x1)continue;}else{let s=-1;if(u>v){const q=u;u=v;v=q;s=1;}if(u>a){a=u;ax=0;sg=s;}if(v<b)b=v;if(a>b)continue;}
        u=(c.y0-y)/dy;v=(c.y1-y)/dy;if(dy===0){if(y<c.y0||y>c.y1)continue;}else{let s=-1;if(u>v){const q=u;u=v;v=q;s=1;}if(u>a){a=u;ax=1;sg=s;}if(v<b)b=v;if(a>b)continue;}
        u=(c.z0-z)/dz;v=(c.z1-z)/dz;if(dz===0){if(z<c.z0||z>c.z1)continue;}else{let s=-1;if(u>v){const q=u;u=v;v=q;s=1;}if(u>a){a=u;ax=2;sg=s;}if(v<b)b=v;if(a>b)continue;}
        if(a<H.t&&ax>=0){H.t=a;H.c=c;H.nx=ax===0?sg:0;H.ny=ax===1?sg:0;H.nz=ax===2?sg:0;}}
      if(ni<nj){t=ni;ni+=ti;i+=si;}else{t=nj;nj+=tj;j+=sj;}}
    return H;}
  sees(a,ay,b,by){const dx=b.x-a.x,dy=by-ay,dz=b.z-a.z,d=Math.hypot(dx,dy,dz)||1;const h=this.ray(a.x,ay,a.z,dx/d,dy/d,dz/d,d,c=>c.prop&&c.prop.def.glass);return h.t>=d-.05;}
  // ---- navigation: one distance field toward the player, shared by everyone ----
  flood(px,pz){const{nx,nz,nav,flow}=this;flow.fill(-1);let i=Math.floor((px-this.x0)*2),j=Math.floor((pz-this.z0)*2);const q=this.q||(this.q=new Int32Array(nx*nz));let a=0,b=0;
    for(let r=0;r<4&&!b;r++)for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){const k=(j+y)*nx+i+x;if(i+x>=0&&i+x<nx&&j+y>=0&&j+y<nz&&!nav[k]&&flow[k]<0){flow[k]=0;q[b++]=k;}}
    while(a<b){const k=q[a++],d=flow[k]+1;if(d>150)break;const x=k%nx;if(x>0&&!nav[k-1]&&flow[k-1]<0){flow[k-1]=d;q[b++]=k-1;}if(x<nx-1&&!nav[k+1]&&flow[k+1]<0){flow[k+1]=d;q[b++]=k+1;}if(k>=nx&&!nav[k-nx]&&flow[k-nx]<0){flow[k-nx]=d;q[b++]=k-nx;}if(k<nx*(nz-1)&&!nav[k+nx]&&flow[k+nx]<0){flow[k+nx]=d;q[b++]=k+nx;}}}
  toward(x,z,o){const{nx,nz,nav,flow}=this,i=Math.floor((x-this.x0)*2),j=Math.floor((z-this.z0)*2);let best=1e9,bx=0,bz=0;const c=flow[j*nx+i];
    for(let y=-2;y<=2;y++)for(let w=-2;w<=2;w++){const a=i+w,b=j+y;if(a<0||b<0||a>=nx||b>=nz)continue;const k=b*nx+a;if(nav[k]||flow[k]<0)continue;
      if(c>=0&&(Math.abs(w)>1||Math.abs(y)>1)){if(nav[(j+Math.sign(y))*nx+i+Math.sign(w)]||nav[(j+Math.sign(y))*nx+i]||nav[j*nx+i+Math.sign(w)])continue;}
      const s=flow[k]+Math.hypot(w,y)*.3;if(s<best){best=s;bx=w;bz=y;}}
    const l=Math.hypot(bx,bz)||1;o.x=bx/l;o.z=bz/l;o.d=c<0?best:c;return o;}
  free(x,z){const i=Math.floor((x-this.x0)*2),j=Math.floor((z-this.z0)*2);return i>=0&&j>=0&&i<this.nx&&j<this.nz&&!this.nav[j*this.nx+i];}
  // ---- props ----
  set(t){if(this.sets[t])return this.sets[t];const d=DEF[t];let g,m=this.mProp;if(d.glass){g=bevelBox(d.h[0]*2,d.h[1]*2,d.h[2]*2,.01);m=this.mGlass;}else g=propGeo(t);
    const im=new THREE.InstancedMesh(g,m,d.cap);im.count=0;im.frustumCulled=false;im.castShadow=!!d.sh;im.receiveShadow=!d.glass;im.setColorAt(0,new THREE.Color());if(d.glass)im.renderOrder=5;this.scene.add(im);return this.sets[t]={im,free:[],d};}
  prop(t,x,y,z,o={}){const s=this.set(t),d=s.d;let i=s.free.pop();if(i===undefined){if(s.im.count>=d.cap)return null;i=s.im.count++;}
    const r=!!o.ry&&Math.abs(Math.sin(o.ry))>.7,h=r?[d.h[2],d.h[1],d.h[0]]:d.h;
    const p={t,def:d,i,x,y,z,ry:o.ry||0,jy:o.jy||0,hp:o.hp||d.hp,h,alive:true,light:o.light,fixed:o.fixed,hang:o.hang,vy:0,tint:new THREE.Color(o.tint??0xffffff),wallId:o.wallId,bx:o.bx,by:o.by,tag:o.tag,win:o.win,armor:o.armor};
    p.c=this.solid(x-h[0],y-h[1],z-h[2],x+h[0],y+h[1],z+h[2],{prop:p,nonav:t==='lamp'});this.props.push(p);this.place(p);return p;}
  place(p){const o=World.O;o.position.set(p.x,p.y,p.z);o.rotation.set(0,p.ry+p.jy,0);o.scale.setScalar(p.alive?1:0);o.updateMatrix();const m=this.sets[p.t].im;m.setMatrixAt(p.i,o.matrix);m.setColorAt(p.i,p.tint);m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;}
  static O=new THREE.Object3D();
  relink(p){this.remove(p.c);const h=p.h;Object.assign(p.c,{x0:p.x-h[0],y0:p.y-h[1],z0:p.z-h[2],x1:p.x+h[0],y1:p.y+h[1],z1:p.z+h[2],on:true});this.link(p.c,1);}
  // wall of destructible blocks from (x,z) along x or z
  blocks(x,z,len,rows,ax,tint=0xffffff){const w={id:this.walls.length,m:new Map()};this.walls.push(w);for(let b=0;b<rows;b++)for(let a=0;a<len*2;a++){const q=a*.5+.25;const p=this.prop('block',ax?x:x+q,.25+b*.5,ax?z+q:z,{ry:ax?Math.PI/2:0,tint,wallId:w.id,bx:a,by:b,fixed:true});if(p)w.m.set(a+','+b,p);}
    const e=ax?[x-.16,z,x+.16,z+len]:[x,z-.16,x+len,z+.16];if(rows>=5)this.grid.fill(...e.map((v,i)=>v+(i<2?-.05:.05)),1);return w;}
  hurt(p,dmg,ix=0,iy=0,iz=0,src){if(!p.alive||p.armor)return;p.hp-=dmg;if(p.hang&&dmg>0){p.hang=false;this.falling.add(p);this.game.sound('clank',p);}
    if(p.hp<=0)this.kill(p,ix,iy,iz);else if(p.t==='regulator'||p.t==='container'){p.tint.multiplyScalar(.985);this.place(p);}}
  kill(p,ix,iy,iz){if(!p.alive)return;p.alive=false;this.remove(p.c);this.place(p);this.sets[p.t].free.push(p.i);this.props.splice(this.props.indexOf(p),1);this.falling.delete(p);
    const d=p.def,G=this.game,fx=this.fx;this.damage+=d.pts;G.onBreak(p);
    if(d.glass){G.sound('glass',p);for(let i=0;i<26;i++){const a=rnd(-1,1)*p.h[0],b=rnd(-1,1)*p.h[1],c=rnd(-1,1)*p.h[2];this.chunk(p.x+a,p.y+b,p.z+c,ix*rnd(.2,1)+rnd(-1,1),rnd(-.5,2.5),iz*rnd(.2,1)+rnd(-1,1),rnd(.04,.17),0xbfefff,2);}fx.sparks(p.x,p.y,p.z,ix*.1,0,iz*.1,10,[.5,.9,1],5);
      if(p.win)this.breach(p);return;}
    for(let i=0;i<d.deb;i++){const c=p.t==='block'?0xb5b0a4:i%3?p.tint:0x34383c;this.chunk(p.x+rnd(-.8,.8)*p.h[0],p.y+rnd(-.8,.8)*p.h[1],p.z+rnd(-.8,.8)*p.h[2],ix*rnd(.3,1)+rnd(-2.2,2.2),iy*.5+rnd(.5,4.5),iz*rnd(.3,1)+rnd(-2.2,2.2),rnd(.1,.28)*(p.t==='container'?1.7:p.t==='block'?.9:1),c,i%2);}
    if(d.boom){this.boomQ.push({t:rnd(.04,.13),x:p.x,y:p.y,z:p.z,r:d.boom,d:d.dmg,cy:d.cy});}
    else{G.sound(p.t==='block'?'block':'break',p);fx.smoke(p.x,p.y,p.z,p.t==='block'?2:5,p.h[0]*1.3,p.t==='block'?.3:.16);if(d.spark)fx.sparks(p.x,p.y,p.z,0,.5,0,22,[.5,.8,1],6);}
    if(p.light){this.grid.set(p.light,0);if(this.coneM)this.coneOff(p.x,p.z);}
    if(p.wallId!==undefined)this.settle(this.walls[p.wallId],p);
    else if(p.t!=='lamp')for(const q of this.props)if(!q.fixed&&!q.hang&&q.y>p.y&&Math.abs(q.x-p.x)<q.h[0]+p.h[0]&&Math.abs(q.z-p.z)<q.h[2]+p.h[2])this.falling.add(q);}
  // blocks with no path to the floor come down
  settle(w,p){w.m.delete(p.bx+','+p.by);this.grid.fill(p.x-.25,p.z-.25,p.x+.25,p.z+.25,0);
    let any=false;for(let b=2;b<7;b++)if(w.m.has(p.bx+','+b))any=true;if(any)this.grid.fill(p.x-p.h[0],p.z-p.h[2],p.x+p.h[0],p.z+p.h[2],1);else this.grid.touch(p.x,p.z);
    if(w.q)return;w.q=true;this.boomQ.push({t:.05,fn:()=>{w.q=false;const ok=new Set(),s=[];for(const[k,v]of w.m)if(v.by===0){ok.add(k);s.push(v);}
      while(s.length){const v=s.pop();for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const k=(v.bx+a)+','+(v.by+b),n=w.m.get(k);if(n&&!ok.has(k)){ok.add(k);s.push(n);}}}
      for(const[k,v]of[...w.m])if(!ok.has(k))this.kill(v,0,-2,0);}});}
  breach(p){const[nx,nz]=p.win,v={x:p.x+nx*.5,z:p.z+nz*.5,nx,nz,t:4.2,wx:p.x,wz:p.z,y:p.y};this.vents.push(v);this.game.sound('vent',p);this.game.onBreach(v);
    const r=this.roomAt(p.x-nx,p.z-nz),t=r.th,g=new Geo(.5);g.box(0,0,0,1.86,1.8,.16,t.dark,DK,{b:.03}).box(0,0,.09,1.5,.14,.04,t.trim,MT).box(0,.5,.09,1.5,.5,.06,t.wall,MT).box(0,-.5,.09,1.5,.5,.06,t.wall,MT);
    const m=v.sh=new THREE.Mesh(g.build(),this.mHull);m.position.set(p.x,p.y+1.9,p.z);m.rotation.y=Math.atan2(-nx,-nz);m.visible=false;this.scene.add(m);}
  // ---- debris: tiny rigid bodies, sphere collision only ----
  initDebris(n){const g=[bevelBox(1,.55,.8,.06),bevelBox(1,.25,.6,.05,[.5,.6]),new THREE.TetrahedronGeometry(.75)];
    this.deb=g.map((q,k)=>{const G=new Geo(1.5);G.add(q,0,0,0,0xffffff,k===2?[0,.1,.25]:[.35,.6,0]);const im=new THREE.InstancedMesh(G.build(),this.mProp,n);im.count=0;im.frustumCulled=false;im.receiveShadow=true;im.setColorAt(0,new THREE.Color());this.scene.add(im);return{im,a:[],at:0,n:k===2?Math.round(n*.7):n};});}
  chunk(x,y,z,vx,vy,vz,s,col,k=0){const D=this.deb[k];let b=D.a[D.at];if(!b)D.a[D.at]=b={q:new THREE.Quaternion(),c:new THREE.Color()};D.at=(D.at+1)%D.n;
    b.x=x;b.y=y;b.z=z;b.vx=vx;b.vy=vy;b.vz=vz;b.s=s;b.c.set(col);b.l=rnd(6,11);b.w=new THREE.Vector3(rnd(-9,9),rnd(-9,9),rnd(-9,9));b.q.set(rnd(-1,1),rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize();b.rest=false;b.on=true;return b;}
  // shared integrator for debris and robot parts
  body(b,dt,r){if(b.rest&&!this.vents.length){if(b.chk===undefined||(b.chk-=dt)<0){b.chk=.4;if(this.ground(b.x,b.z,.02,b.y)<b.y-r-.12)b.rest=false;}return;}
    for(const v of this.vents){const dx=v.x-b.x,dy=v.y-b.y,dz=v.z-b.z,q=Math.hypot(dx,dy,dz);if(q<15){const f=dt*190/(q+1.5);b.vx+=dx/q*f;b.vy+=dy/q*f+dt*6;b.vz+=dz/q*f;b.rest=false;if(q<1.3){b.out=true;}}}
    if(b.out){b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;World.spin(b,dt);b.l-=dt*2;return;}
    b.vy-=15*dt;const sp=Math.hypot(b.vx,b.vy,b.vz);if(sp>25){b.vx*=25/sp;b.vy*=25/sp;b.vz*=25/sp;}
    const ox=b.x,oz=b.z,oy=b.y;b.x+=b.vx*dt;b.z+=b.vz*dt;
    let hx=false;this.near(b.x,b.z,r,c=>{if(hx||b.y+r*.5<c.y0||b.y-r*.5>c.y1)return;if(b.x+r>c.x0&&b.x-r<c.x1&&b.z+r>c.z0&&b.z-r<c.z1){hx=true;if(ox+r<=c.x0+.01||ox-r>=c.x1-.01)b.vx*=-.35;else if(oz+r<=c.z0+.01||oz-r>=c.z1-.01)b.vz*=-.35;else{b.vx+=(b.x-(c.x0+c.x1)/2)*.5;b.vz+=(b.z-(c.z0+c.z1)/2)*.5;}b.x=ox;b.z=oz;}});
    b.y+=b.vy*dt;const g=this.ground(b.x,b.z,.02,Math.max(oy,b.y)+.05)+r*.6;
    if(b.y<g){b.y=g;if(b.vy<-3&&b.clk)this.game.sound('clank',b,.5);b.vy=b.vy<-1.2?-b.vy*.34:0;b.vx*=.68;b.vz*=.68;b.w.multiplyScalar(.55);if(Math.abs(b.vx)+Math.abs(b.vz)<.25&&b.vy===0)b.rest=true;}
    World.spin(b,dt);}
  static QT=new THREE.Quaternion();
  static spin(b,dt){const w=b.w,l=w.length();if(l>.05){World.QT.setFromAxisAngle(w.clone().multiplyScalar(1/l),l*dt);b.q.premultiply(World.QT);}}
  // ---- per-frame ----
  update(dt,t){
    for(let i=this.boomQ.length-1;i>=0;i--){const b=this.boomQ[i];b.t-=dt;if(b.t<=0){this.boomQ.splice(i,1);if(b.fn)b.fn();else this.game.explode(b.x,b.y,b.z,b.r,b.d,b.cy?[.25,1,.9]:[1,.5,.14]);}}
    for(const p of[...this.falling]){if(!p.alive){this.falling.delete(p);continue;}this.remove(p.c);p.vy-=18*dt;let y=p.y+p.vy*dt;const g=this.ground(p.x,p.z,Math.min(p.h[0],p.h[2])*.8,p.y-p.h[1]+.08)+p.h[1];
      this.game.crush(p);
      if(y<=g){y=g;this.falling.delete(p);const v=-p.vy;p.vy=0;p.y=y;this.relink(p);this.place(p);if(p.drop){p.drop=false;this.game.sound('land',p,.6);this.fx.smoke(p.x,y-p.h[1]+.1,p.z,3,p.h[0]*1.5,.25);}else if(v>3.5){this.game.sound('land',p);this.fx.smoke(p.x,y-p.h[1]+.1,p.z,6,p.h[0]*1.5,.25);this.game.shake(Math.min(.5,v*.04),p);if(v>8)this.kill(p,0,2,0);else this.hurt(p,v*3);}}
      else{p.y=y;this.relink(p);this.place(p);}}
    for(let i=this.vents.length-1;i>=0;i--){const v=this.vents[i];v.t-=dt;const k=clamp(v.t/.35,0,1);v.sh.visible=v.t<.5;v.sh.position.y=v.y+k*1.9;
      if(Math.random()<dt*50)this.fx.add(P.SMOKE,v.x-v.nx*rnd(1,8)+rnd(-3,3),rnd(.3,2.6),v.z-v.nz*rnd(1,8)+rnd(-3,3),0,0,0,.8,.3,.15,.5,.55,.6,.25);
      if(v.t<=0){this.vents.splice(i,1);v.sh.position.y=v.y;this.solid(v.wx-.9,v.y-.9,v.wz-.9*(v.nx?1:.1),v.wx+.9*(v.nx?.1:1),v.y+.9,v.wz+.9*(v.nx?1:.1),{wall:1});this.game.sound('land',{x:v.wx,z:v.wz},1.5);this.game.shake(.35,{x:v.wx,z:v.wz});}}
    const o=World.O;
    for(const D of this.deb){let n=0;for(const b of D.a){if(!b.on)continue;b.l-=dt;if(b.l<=0){b.on=false;continue;}this.body(b,dt,b.s*.5);const s=b.s*Math.min(1,b.l*1.5);o.position.set(b.x,b.y,b.z);o.quaternion.copy(b.q);o.scale.setScalar(s);o.updateMatrix();D.im.setMatrixAt(n,o.matrix);D.im.setColorAt(n,b.c);n++;}
      D.im.count=n;D.im.visible=n>0;if(n){D.im.instanceMatrix.needsUpdate=D.im.instanceColor.needsUpdate=true;}}
    this.grid.step();
    for(const d of this.doors)this.doorStep(d,dt);}
  // ---- doors ----
  door(x,z,ax,w,locked,theme,tag){const g=new Geo(.5),t=THEME[theme],H=3.1;g.box(0,H/2,0,w/2,H,.3,t.wall,MT,{b:.06}).box(0,H/2,0,w/2-.3,H-.9,.36,t.dark,DK,{b:.05}).box(0,.35,0,w/2-.1,.3,.4,t.trim,MT).box(0,H-.35,0,w/2-.1,.2,.4,t.trim,MT);for(let i=0;i<3;i++)g.box(0,1+i*.5,0,w/2-.5,.28,.42,t.wall,MT,{b:.04});
    const geo=g.build(),d={x,z,ax,w,locked,tag,k:0,m:[],open:false};
    for(const s of[-1,1]){const m=new THREE.Mesh(geo,this.mHull);m.rotation.y=ax?Math.PI/2:0;m.userData.s=s;m.castShadow=true;m.receiveShadow=true;this.scene.add(m);d.m.push(m);}
    const lg=new Geo().box(0,H+.14,0,w*.5,.09,.6,0xffffff,GL(4)).build();d.lm=new THREE.InstancedMesh(lg,this.mHull,1);d.lm.frustumCulled=false;d.lm.setMatrixAt(0,new THREE.Matrix4());d.lm.position.set(x,0,z);d.lm.rotation.y=ax?Math.PI/2:0;this.scene.add(d.lm);d.lm.setColorAt(0,new THREE.Color());
    d.c=ax?this.solid(x-.2,0,z-w/2,x+.2,H,z+w/2,{door:d,nonav:true}):this.solid(x-w/2,0,z-.2,x+w/2,H,z+.2,{door:d,nonav:true});
    this.doors.push(d);this.doorPose(d);return d;}
  doorPose(d){for(const m of d.m){const o=(d.w/4+d.k*(d.w/2-.12))*m.userData.s;m.position.set(d.ax?d.x:d.x+o,0,d.ax?d.z+o:d.z);m.visible=d.k<.98;}const c=d.locked?0xff2a10:0x40ff90;if(d.lc!==c){d.lc=c;d.lm.setColorAt(0,new THREE.Color(c));d.lm.instanceColor.needsUpdate=true;}}
  doorStep(d,dt){const want=!d.locked&&(d.hold||this.game.anyNear(d.x,d.z,4.2));if(want!==d.open){d.open=want;this.game.sound('door',d);}
    const k=clamp(d.k+(d.open?dt:-dt)*2.2,0,1);if(k!==d.k){d.k=k;this.doorPose(d);if(k>.5&&d.c.on)this.remove(d.c);else if(k<=.5&&!d.c.on){d.c.on=true;this.link(d.c,1);}}else this.doorPose(d);}
  // ---- finish: bake light, upload geometry, add light cones and sky ----
  finish(cones){
    if(this.winQ)for(const[x,z,nx,nz]of this.winQ)this.prop('window',x,1.84,z,{ry:nx?Math.PI/2:0,win:[nx,nz],fixed:true});
    // hull-window wall tiles must let bodies through once the glass is gone
    for(const l of this.hash.values())for(const c of l)if(c.win&&!c.split){c.split=true;}
    const seen=new Set();for(const l of[...this.hash.values()])for(const c of[...l])if(c.win&&!seen.has(c)){seen.add(c);this.remove(c);this.solid(c.x0,0,c.z0,c.x1,.94,c.z1,{wall:1});this.solid(c.x0,2.74,c.z0,c.x1,c.y1,c.z1,{wall:1});}
    for(const r of this.rooms){const a=new THREE.Mesh(r.g.build(),this.mHull),b=new THREE.Mesh(r.f.build(),this.mFloor);a.receiveShadow=b.receiveShadow=true;this.scene.add(a,b);r.g=r.f=null;a.matrixAutoUpdate=b.matrixAutoUpdate=false;}
    this.grid.bake();this.grid.use();
    if(cones&&this.cones.length){const g=new THREE.CylinderGeometry(.35,1.7,1,14,1,true);g.translate(0,-.5,0);const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
        vertexShader:'varying float h;varying vec3 n,e,c;void main(){h=uv.y;c=instanceColor;vec4 m=viewMatrix*instanceMatrix*vec4(position,1.);e=-m.xyz;n=mat3(viewMatrix*instanceMatrix)*vec3(normal.x,0.,normal.z);gl_Position=projectionMatrix*m;}',
        fragmentShader:'varying float h;varying vec3 n,e,c;void main(){float f=abs(dot(normalize(n),normalize(e)));gl_FragColor=vec4(c*pow(f,2.5)*h*h*.085*smoothstep(1.,4.,length(e)),1.);}'});
      const im=this.coneM=new THREE.InstancedMesh(g,m,this.cones.length);im.frustumCulled=false;im.renderOrder=6;this.cones.forEach(([x,y,z,c],i)=>{im.setMatrixAt(i,new THREE.Matrix4().makeScale(1,y,1).setPosition(x,y-.05,z));im.setColorAt(i,new THREE.Color(c));});this.scene.add(im);}}
  coneOff(x,z){const i=this.cones.findIndex(c=>Math.abs(c[0]-x)<.1&&Math.abs(c[2]-z)<.1);if(i>=0){this.coneM.setColorAt(i,new THREE.Color(0,0,0));this.coneM.instanceColor.needsUpdate=true;}}
  static(r,x,y,z,w,h,d,col,m=MT,o={}){r.g.box(x,y+h/2,z,w,h,d,col,m,o);if(!o.ghost)this.solid(x-w/2,y,z-d/2,x+w/2,y+h,z+d/2,{});if(h+y>2&&!o.ghost&&y<1)this.grid.fill(x-w/2,z-d/2,x+w/2,z+d/2,1);}
  dispose(){this.parent.remove(this.scene);this.scene.traverse(o=>{o.geometry?.dispose();if(o.isInstancedMesh)o.dispose();});this.grid.tex.dispose();}
}

// ---------- space outside the windows ----------
export function sky(scene){const g=new THREE.Group();
  const st=new THREE.Mesh(new THREE.SphereGeometry(600,24,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 d;float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
      float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1)),f.x),f.y),f.z);}
      void main(){vec3 v=normalize(d);vec3 c=vec3(.004,.006,.012);float a=n(v*3.)*.6+n(v*7.)*.3+n(v*15.)*.1;c+=vec3(.16,.05,.1)*pow(a,3.)+vec3(.02,.09,.13)*pow(n(v*2.5+9.),3.);
      vec3 q=v*90.;vec3 i=floor(q);float s=h(i);if(s>.965){vec3 o=fract(q)-.5;c+=vec3(1.,.95,.9)*smoothstep(.22,.0,length(o))*(s-.965)*70.;}
      float u=max(dot(v,normalize(vec3(.75,.32,-.55))),0.);c+=vec3(1.,.8,.55)*(pow(u,1800.)*40.+pow(u,60.)*.12);gl_FragColor=vec4(c,1.);}`}));
  const pl=new THREE.Mesh(new THREE.SphereGeometry(150,48,32),new THREE.ShaderMaterial({vertexShader:'varying vec3 n,p,w;void main(){n=normalize(normal);p=position;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 n,p,w;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float s(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){vec3 L=normalize(vec3(.75,.5,-.35)),N=normalize(n),V=normalize(cameraPosition-w);float y=p.y*.05+p.x*.012;float b=s(vec2(y*2.,1.))*.5+s(vec2(y*6.+s(p.xy*.03)*1.6,3.))*.35+s(vec2(p.x*.03+y*3.,y*9.))*.25;
      vec3 c=mix(vec3(.55,.16,.06),vec3(.95,.66,.38),b);float d=max(dot(N,L),0.);float r=pow(1.-max(dot(N,V),0.),3.);gl_FragColor=vec4(c*d*1.25+vec3(1.,.5,.22)*r*(d*1.4+.03),1.);}`}));
  pl.position.set(330,-15,120);g.add(st,pl);
  // distant warships
  const G=new Geo(1);for(const[x,y,z,s]of[[260,35,-110,1],[330,70,-10,.8],[190,-25,-190,.9],[60,30,-260,1.2],[-40,50,-300,.9],[40,30,300,1.1]]){const c=0x20262c;G.box(x,y,z,70*s,9*s,13*s,c,DK,{b:2}).box(x-12*s,y+7*s,z,24*s,8*s,9*s,c,DK,{b:1.5}).box(x+30*s,y,z,16*s,14*s,18*s,c,DK,{b:2});for(let i=0;i<14;i++)G.box(x-30*s+i*4.4*s,y+(i%3-1)*2*s,z-6.7*s,1.4*s,.5*s,.2,0xffd090,GL(5)).box(x-30*s+i*4.4*s,y+(i%3-1)*2*s,z+6.7*s,1.4*s,.5*s,.2,0xffd090,GL(5));G.box(x+39*s,y,z,1.5*s,8*s,12*s,0x50b0ff,GL(6));}
  const sm=new THREE.Mesh(G.build(),new THREE.ShaderMaterial({vertexShader:'attribute vec3 color,aMat;varying vec3 c,n;varying float g;void main(){c=color;g=aMat.z;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 c,n;varying float g;void main(){gl_FragColor=vec4(g>0.?c*g:c*(max(dot(normalize(n),normalize(vec3(.75,.5,-.35))),0.)*2.5+.15),1.);}'}));
  g.add(sm);g.traverse(o=>{o.frustumCulled=false;o.renderOrder=-5;});scene.add(g);return g;}
