// Level construction, collision, navigation, destructible props and debris.
import * as THREE from '../vendor/three.module.min.js';
import {Geo,bevelBox} from './geo.js';
import {LightGrid,uber} from './gfx.js';
import {clamp,rnd,seeded,pick} from './util.js';
import {P} from './fx.js';
import {DEF,propGeo,tallWall,tallCeiling,signTex,signGeo} from './kit.js';

const MT=[.4,.5,0],DK=[.7,.5,0],RB=[.1,.85,0],GL=g=>[0,.5,g];
export const THEME={
  hangar:{wall:0x6c7272,dark:0x2b2e30,acc:0xffcf9a,trim:0x80691f,floor:0x5a5d5f},
  foundry:{wall:0x5f5851,dark:0x282523,acc:0xff9a58,trim:0x7a5a20,floor:0x4f4b47},
  cargo:{wall:0x6a6659,dark:0x2e2c28,acc:0xffd9a0,trim:0x7a4c20,floor:0x5f5d57},
  hall:{wall:0x7c8080,dark:0x2e3133,acc:0xd8e8f0,trim:0x6e3024,floor:0x565a5c},
  reactor:{wall:0x4f585c,dark:0x222628,acc:0xa8e0d8,trim:0x7a5a24,floor:0x4c5254},
  bridge:{wall:0x5c636c,dark:0x24272c,acc:0xc4dcf2,trim:0x6c6040,floor:0x454a50}};

import {bill} from './debrief.js';
import {impact,wreckage} from './pressure.js';
export class World{
  constructor(gfx,scene,fx){this.gfx=gfx;this.parent=scene;this.fx=fx;this.scene=new THREE.Group();scene.add(this.scene);
    const d=gfx.q.detail;this.mHull=uber(gfx.hull,{detail:d});this.mFloor=uber(gfx.floor,{detail:true,ns:1.1,refl:true});this.mProp=uber(gfx.armor,{detail:d,ns:.8,chip:'.5',loose:true});this.mDeb=uber(gfx.armor,{detail:d,ns:.8,chip:'.5',hot:true,loose:true});
    this.mGlass=new THREE.MeshStandardMaterial({color:0x9fd4e8,transparent:true,opacity:.16,roughness:.06,metalness:.2,envMapIntensity:.55,depthWrite:false,side:THREE.DoubleSide});
    this.cols=[];this.hash=new Map();this.props=[];this.rooms=[];this.doors=[];this.vents=[];this.sets={};this.spawns={};this.boomQ=[];this.falling=new Set();this.damage=0;this.R=seeded(11);this.cones=[];this.walls=[];this.signs=[];this.anim=[];this.pools=[];this.smokers=new Set();this.shafts=[];}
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
  shell(r){const t=r.th;if(t.shell)return t.shell(this,r);const tw=t.tall||tallWall,g=r.g,f=r.f,pl=new THREE.PlaneGeometry(r.w,r.d);
    f.add(pl,r.x+r.w/2,0,r.z+r.d/2,t.floor,[.3,.62,0],-Math.PI/2);
    if(!t.glassRoof)g.add(pl,r.x+r.w/2,r.h,r.z+r.d/2,t.wall,[.3,.8,0],Math.PI/2);
    const tall=r.h>6;if(t.ceil)t.ceil(r);else if(tall)tallCeiling(r);else{
    for(let x=r.x+2;x<r.x+r.w;x+=4)g.box(x,r.h-.18,r.z+r.d/2,.34,.36,r.d,t.dark,DK,{b:.05});
    const n=Math.max(1,Math.round(r.d/8));for(let i=0;i<n;i++){const z=r.z+(i+.5)*r.d/n+1.1;g.cyl(r.x+r.w/2,r.h-.5,z,.13,.13,r.w,0x8c8f8c,MT,{rz:Math.PI/2,s:8}).cyl(r.x+r.w/2,r.h-.42,z+.36,.07,.07,r.w,t.trim,MT,{rz:Math.PI/2,s:6});}
      for(let x=r.x+1;x<r.x+r.w;x+=4)for(const s of[-1,1])g.box(x,r.h/2,r.z+(s>0?r.d:0)-s*.18,.4,r.h,.36,t.wall,MT,{b:.08}).box(x,r.h-.3,r.z+(s>0?r.d:0)-s*.5,.4,.3,1,t.wall,MT,{b:.06,rx:s*.6});}
    for(let j=0;j<r.d/2;j++)for(let i=0;i<r.w/2;i++){const x=r.x+i*2+1,z=r.z+j*2+1;
      for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]]){const o=this.idAt(x+dx*2,z+dz*2);if(o===r.id)continue;const ex=x+dx,ez=z+dz,e=this.edges.get(ex+','+ez),ry=Math.atan2(-dx,-dz);
        g.base=new THREE.Matrix4().makeRotationY(ry).setPosition(ex,0,ez);
        if(t.deck&&ex<44){
          g.box(0,.46,0,2,.92,.35,t.dark,DK,{b:.06}).box(0,.98,0,1.84,.09,.32,0xf27621,[0,.5,1.5]);
          this.solid(ex-(dx?.16:1),0,ez-(dz?.16:1),ex+(dx?.16:1),r.h,ez+(dz?.16:1),{wall:1});
        }else if(e==='open'){const H=3.1;if(r.h>6){tw(g,r,t,Math.round((dx?ez:ex)/2+8));g.box(0,3.3,.3,2,.5,.7,t.trim,MT,{b:.08});}else if(r.h>H+.05)this.panels(g,r,H,r.h,t);}
        else{this.wall(g,tall&&e!=='big'?{h:3.1}:r,t,e,(i+j)%2,ex,ez,dx,dz);if(tall&&e!=='big')tw(g,r,t,Math.round((dx?ez:ex)/2+8));this.solid(ex-(dx?.16:1),0,ez-(dz?.16:1),ex+(dx?.16:1),r.h,ez+(dz?.16:1),{wall:1,win:e==='window'&&[dx,dz]});}
        g.base=null;}}}
  panels(g,r,y0,y1,t){g.box(0,(y0+y1)/2,-.04,2,y1-y0,.16,t.wall,MT,{b:.02});let y=y0+.1;while(y<y1-.4){const h=Math.min(1.5,y1-y-.15);g.box(0,y+h/2,.06,1.86,h,.1,t.wall,MT,{b:.035});y+=h+.1;}}
  wall(g,r,t,e,odd,ex,ez,dx,dz){const k=this.R();
    if(e==='window'){ // breakable hull window
      g.box(0,.45,0,2,.9,.3,t.dark,DK,{b:.03}).box(0,.45,.16,1.8,.6,.06,t.wall,MT);this.panels(g,r,2.75,r.h,t);
      for(const s of[-1,1])g.box(s*.97,1.8,.02,.12,1.9,.34,t.trim,MT,{b:.03});g.box(0,2.76,.04,2,.1,.36,t.trim,MT).box(0,.92,.04,2,.1,.36,t.trim,MT);g.box(0,2.84,.2,1.5,.05,.03,0xff3018,GL(2.5));
      this.winQ=this.winQ||[];this.winQ.push([ex,ez,dx,dz]);return;}
    if(e==='big'){const H=r.h-1.4,k4=((Math.round((dx?ez:ex)/2)%4)+4)%4;g.box(0,.3,0,2,.6,.5,t.dark,DK).box(0,.62,.2,2,.06,.1,t.acc,GL(.5));g.box(0,(H+r.h)/2,.1,2,r.h-H,.8,t.wall,MT,{b:.06}).box(0,H+.05,.45,2,.1,.12,t.acc,GL(1.1));g.box(0,H*.5+.3,-.1,2,.1,.16,t.dark,DK);
      if(k4===0)g.box(-1,(H+.6)/2,.1,.7,H-.6,.9,t.wall,MT,{b:.12}).box(-1,(H+.6)/2,.58,.16,H-1.5,.08,t.acc,GL(.9)).box(-1,1,.3,1,1.6,1,t.dark,DK,{b:.1,t:[.75,.7]});else if(k4===2)g.box(-1,(H+.6)/2,-.05,.16,H-.6,.24,t.dark,DK,{b:.03});return;}
    if(t.low)return t.low(g,r,t,odd,k);
    g.box(0,r.h/2,-.06,2,r.h,.12,t.dark,DK,{b:.005});
    g.box(0,.26,.06,1.98,.52,.2,t.dark,DK,{b:.05}).box(0,.56,.1,1.98,.05,.08,t.trim,MT,{b:.01});
    const top=Math.min(r.h,3.1);
    if(k<.34)g.box(0,1.5,.05,1.84,1.7,.14,t.wall,MT,{b:.05}).box(.5,1.5,.13,.5,1.1,.04,t.dark,DK).box(.5,1.5,.155,.34,.03,.02,t.acc,GL(.5)).box(-.45,1.9,.13,.6,.5,.05,t.wall,MT,{b:.03});
    else if(k<.5){g.box(0,1.5,.02,1.84,1.7,.08,t.dark,DK);for(let i=0;i<4;i++)g.cyl(0,.85+i*.42,.14,.09-(i%2)*.03,.09-(i%2)*.03,2,i%2?t.trim:0x9a9d9a,MT,{rz:Math.PI/2,s:8});for(const s of[-.8,.8])g.box(s,1.5,.14,.1,1.75,.24,t.dark,DK);}
    else if(k<.66){g.box(0,1.5,.04,1.84,1.7,.12,t.wall,MT,{b:.05});for(let i=0;i<7;i++)g.box(0,.95+i*.18,.12,1.3,.06,.1,t.dark,DK,{rx:.5});}
    else if(k<.8){g.box(0,1.5,.05,1.84,1.7,.14,t.wall,MT,{b:.05}).box(0,1.65,.13,1.3,.8,.06,0x101418,DK,{b:.03}).box(0,1.65,.165,1.18,.68,.01,t.acc,GL(.5));for(let i=0;i<5;i++)g.box(-.45+i*.22,1.45+.08*((i*7)%3),.175,.12,.2+.16*((i*7)%3),.01,t.acc,GL(2.2));}
    else g.box(-.47,1.5,.05,.9,1.7,.14,t.wall,MT,{b:.05}).box(.47,1.5,.05,.9,1.7,.14,t.wall,MT,{b:.05}).box(0,1.5,.12,.07,1.5,.03,t.acc,GL(2.4));
    g.box(0,2.52,.08,2,.1,.18,t.trim,MT,{b:.02}).box(0,2.66,.06,1.9,.07,.05,t.acc,GL(1.1));
    if(r.h>3)this.panels(g,r,2.8,r.h,t);
    if(odd)g.box(1,r.h/2,.1,.3,r.h,.36,t.wall,MT,{b:.07}).box(1,1.4,.3,.12,.7,.04,t.trim,MT);}
  // ---- collision ----
  solid(x0,y0,z0,x1,y1,z1,o={}){const c={x0,y0,z0,x1,y1,z1,...o,on:true};this.link(c,1);return c;}
  link(c,s){for(let j=Math.floor(c.z0/2);j<=Math.floor(c.z1/2);j++)for(let i=Math.floor(c.x0/2);i<=Math.floor(c.x1/2);i++){const k=i*4096+j;let a=this.hash.get(k);if(!a)this.hash.set(k,a=[]);if(s>0)a.push(c);else{const q=a.indexOf(c);if(q>=0)a.splice(q,1);}}
    const L=this.lvl;if((L||c.y1>.66&&c.y0<1.7)&&!c.nonav){const e=.34,a=Math.max(0,Math.floor((c.x0-e-this.x0)*2+.5)),b=Math.min(this.nx,Math.ceil((c.x1+e-this.x0)*2-.5)),p=Math.max(0,Math.floor((c.z0-e-this.z0)*2+.5)),q=Math.min(this.nz,Math.ceil((c.z1+e-this.z0)*2-.5));
      for(let j=p;j<q;j++)for(let i=a;i<b;i++){if(L){const y=L(this.x0+i/2+.25,this.z0+j/2+.25);/* floors at other heights: see goliath/map.js */if(c.y1<=y+.66||c.y0>=y+1.7)continue;}this.nav[j*this.nx+i]+=s;}}}
  remove(c){if(!c.on)return;c.on=false;this.link(c,-1);}
  near(x,z,r,f){if(!(Math.abs(x)<900&&Math.abs(z)<900))return;const a=Math.floor((x-r)/2),b=Math.floor((x+r)/2),c=Math.floor((z-r)/2),d=Math.floor((z+r)/2);for(let j=c;j<=d;j++)for(let i=a;i<=b;i++){const l=this.hash.get(i*4096+j);if(l)for(let k=l.length-1;k>=0;k--)f(l[k]);}}
  ground(x,z,r,y){let g=0;this.near(x,z,r,c=>{if(c.y1<=y+.02&&c.y1>g&&x+r>c.x0&&x-r<c.x1&&z+r>c.z0&&z-r<c.z1)g=c.y1;});return g;}
  push(b,r,h,step=.66,hit){let t=false;this.near(b.x,b.z,r,c=>{if(c.y0>=b.y+h||c.y1<=b.y+step)return;const qx=clamp(b.x,c.x0,c.x1),qz=clamp(b.z,c.z0,c.z1);let dx=b.x-qx,dz=b.z-qz,d=dx*dx+dz*dz;if(d>=r*r)return;
      if(hit&&hit(c))return;t=true;
      if(d>1e-8){d=Math.sqrt(d);b.x=qx+dx/d*r;b.z=qz+dz/d*r;}
      else{const a=[b.x-c.x0+r,c.x1-b.x+r,b.z-c.z0+r,c.z1-b.z+r],m=Math.min(...a),i=a.indexOf(m);if(i===0)b.x=c.x0-r;else if(i===1)b.x=c.x1+r;else if(i===2)b.z=c.z0-r;else b.z=c.z1+r;}});return t;}
  ray(x,y,z,dx,dy,dz,max,skip){const H=this.hitR||(this.hitR={});H.t=max;H.c=null;H.nx=-dx;H.ny=-dy;H.nz=-dz;
    const S=this.ship;if(dy<0){const t=-y/dy,q=S&&this.roomAt(x+dx*t,z+dz*t);if(t<H.t&&(!S||t>=0&&q&&!q.gone)){H.t=t;H.c='floor';H.nx=0;H.ny=1;H.nz=0;}}
    else if(dy>0){const r=this.roomAt(x,z);if(r){const t=(r.h-y)/dy;if(t<H.t&&t>0){const q=this.roomAt(x+dx*t,z+dz*t);if(!q||q.h<=r.h+.1){H.t=t;H.c='ceil';H.nx=0;H.ny=-1;H.nz=0;}}}}
    let i=Math.floor(x/2),j=Math.floor(z/2);const si=dx>0?1:-1,sj=dz>0?1:-1,ti=Math.abs(2/dx),tj=Math.abs(2/dz);let ni=dx?((dx>0?i+1:i)*2-x)/dx:1e9,nj=dz?((dz>0?j+1:j)*2-z)/dz:1e9,t=0;
    for(let n=0;n<80&&t<H.t;n++){const l=this.hash.get(i*4096+j);
      if(l)for(const c of l){if(skip&&skip(c))continue;let a=0,b=H.t,ax=-1,sg=0;
        let u=(c.x0-x)/dx,v=(c.x1-x)/dx;if(dx===0){if(x<c.x0||x>c.x1)continue;}else{let s=-1;if(u>v){const q=u;u=v;v=q;s=1;}if(u>a){a=u;ax=0;sg=s;}if(v<b)b=v;if(a>b)continue;}
        u=(c.y0-y)/dy;v=(c.y1-y)/dy;if(dy===0){if(y<c.y0||y>c.y1)continue;}else{let s=-1;if(u>v){const q=u;u=v;v=q;s=1;}if(u>a){a=u;ax=1;sg=s;}if(v<b)b=v;if(a>b)continue;}
        u=(c.z0-z)/dz;v=(c.z1-z)/dz;if(dz===0){if(z<c.z0||z>c.z1)continue;}else{let s=-1;if(u>v){const q=u;u=v;v=q;s=1;}if(u>a){a=u;ax=2;sg=s;}if(v<b)b=v;if(a>b)continue;}
        if(a<H.t&&ax>=0){H.t=a;H.c=c;H.nx=ax===0?sg:0;H.ny=ax===1?sg:0;H.nz=ax===2?sg:0;}}
      if(ni<nj){t=ni;ni+=ti;i+=si;}else{t=nj;nj+=tj;j+=sj;}}
    if(S&&(!H.c||this.game.space.outside(x,y,z)))S.ray(x,y,z,dx,dy,dz,H);return H;}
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
  // short route between two points, kept at least r from `av`; returns corner points or null
  path(x0,z0,x1,z1,av,r=0){const{nx,nz,nav}=this,I=x=>Math.floor((x-this.x0)*2),J=z=>Math.floor((z-this.z0)*2),X=k=>this.x0+k%nx/2+.25,Z=k=>this.z0+(k/nx|0)/2+.25;const s=J(z0)*nx+I(x0),g=J(z1)*nx+I(x1);if(nav[g]||s===g)return null;
    const from=this.pf||(this.pf=new Int32Array(nx*nz)),mk=this.pm||(this.pm=new Uint32Array(nx*nz)),q=this.pq||(this.pq=new Int32Array(nx*nz)),id=this.pid=(this.pid||0)+1;let a=0,b=0;q[b++]=s;mk[s]=id;const esc=nav[s];
    while(a<b&&a<7000){const k=q[a++];if(k===g)break;const x=k%nx;for(let i=0;i<4;i++){if(i===0&&x===0||i===1&&x===nx-1)continue;const n=k+(i===0?-1:i===1?1:i===2?-nx:nx);if(n<0||n>=nav.length||mk[n]===id)continue;if(nav[n]&&!(esc&&b<30&&nav[n]<90))continue;if(av&&n!==g){const u=X(n)-av.x,w=Z(n)-av.z;if(u*u+w*w<r*r)continue;}mk[n]=id;from[n]=k;q[b++]=n;}}
    if(mk[g]!==id)return null;const P=[];for(let k=g;k!==s;k=from[k])P.push([X(k),Z(k)]);P.reverse();
    const clear=(p,c)=>{const l=Math.hypot(c[0]-p[0],c[1]-p[1]),n=Math.ceil(l*4);for(let i=1;i<n;i++)if(!this.free(p[0]+(c[0]-p[0])*i/n,p[1]+(c[1]-p[1])*i/n))return false;return true;};
    const R=[];let c=[x0,z0],i=0;while(i<P.length){let j=Math.min(P.length-1,i+14);while(j>i&&!clear(c,P[j]))j--;R.push(c=P[j]);i=j+1;}return R;}
  free(x,z){const i=Math.floor((x-this.x0)*2),j=Math.floor((z-this.z0)*2);return i>=0&&j>=0&&i<this.nx&&j<this.nz&&!this.nav[j*this.nx+i];}
  // ---- props ----
  set(t,rid){const key=t+'@'+rid;if(this.sets[key])return this.sets[key];const d=DEF[t];World.G??={};let g=World.G[t],m=this.mProp;if(d.glass)m=this.mGlass;if(d.mat)m=this.mats?.[d.mat]||m;if(!g)g=World.G[t]=d.glass?bevelBox(d.h[0]*2,d.h[1]*2,d.h[2]*2,.01):propGeo(t);
    const im=new THREE.InstancedMesh(g,m,d.cap);im.userData.keep=true;im.count=0;im.frustumCulled=false;im.castShadow=!!d.sh;im.receiveShadow=!d.glass;im.setColorAt(0,new THREE.Color());if(d.glass)im.renderOrder=5;this.scene.add(im);return this.sets[key]={im,free:[],d,room:this.rooms[rid]};}
  prop(t,x,y,z,o={}){const s=this.set(t,Math.max(0,this.idAt(x,z)>=0?this.idAt(x,z):this.idAt(x-(o.win?.[0]||0),z-(o.win?.[1]||0)))),d=s.d;let i=s.free.pop();if(i===undefined){if(s.im.count>=d.cap)return null;i=s.im.count++;}
    const r=!!o.ry&&Math.abs(Math.sin(o.ry))>.7,h=r?[d.h[2],d.h[1],d.h[0]]:d.h;
    const p={t,def:d,set:s,i,x,y,z,ry:o.ry||0,jy:o.jy||0,hp:o.hp||d.hp,h,alive:true,light:o.light,fixed:o.fixed,hang:o.hang,vy:0,tint:new THREE.Color(o.tint??0xffffff),wallId:o.wallId,bx:o.bx,by:o.by,tag:o.tag,dir:o.dir,win:o.win,armor:o.armor};
    p.c=this.solid(x-h[0],y-h[1],z-h[2],x+h[0],y+h[1],z+h[2],{prop:p,nonav:t==='lamp'});this.props.push(p);this.place(p);return p;}
  place(p){const o=World.O;o.position.set(p.x,p.y,p.z);o.rotation.set(0,p.ry+p.jy,0);o.scale.setScalar(p.alive?p.sc||1:0);o.updateMatrix();if(p.mx&&p.alive)o.matrix.copy(p.mx);const m=p.set.im;m.setMatrixAt(p.i,o.matrix);m.setColorAt(p.i,p.tint);m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;}
  static O=new THREE.Object3D();
  relink(p){this.remove(p.c);const h=p.h;Object.assign(p.c,{x0:p.x-h[0],y0:p.y-h[1],z0:p.z-h[2],x1:p.x+h[0],y1:p.y+h[1],z1:p.z+h[2],on:true});this.link(p.c,1);}
  // wall of destructible blocks from (x,z) along x or z
  blocks(x,z,len,rows,ax,tint=0xffffff){const w={id:this.walls.length,m:new Map()};this.walls.push(w);for(let b=0;b<rows;b++)for(let a=0;a<len*2;a++){const q=a*.5+.25;const p=this.prop('block',ax?x:x+q,.25+b*.5,ax?z+q:z,{ry:ax?Math.PI/2:0,tint,wallId:w.id,bx:a,by:b,fixed:true});if(p)w.m.set(a+','+b,p);}
    const e=ax?[x-.16,z,x+.16,z+len]:[x,z-.16,x+len,z+.16];if(rows>=5)this.grid.fill(...e.map((v,i)=>v+(i<2?-.05:.05)),1);return w;}
  hurt(p,dmg,ix=0,iy=0,iz=0,src){if(!p.alive||p.armor)return;if(p.hurt)return p.hurt(dmg,ix,iy,iz);p.hp-=dmg;if(p.hang&&dmg>0){p.hang=false;this.falling.add(p);this.game.sound(p.t==='walk'?'walkFall':'clank',p);}
    if(p.hp<=0)this.kill(p,ix,iy,iz);else if(p.def.hp>80){p.tint.multiplyScalar(.945);this.place(p);if(p.hp<p.def.hp*.55)this.smokers.add(p);}}
  kill(p,ix,iy,iz){if(!p.alive||p.def.onKill&&p.def.onKill(this,p,ix,iy,iz))return;p.alive=false;this.remove(p.c);this.place(p);p.set.free.push(p.i);this.smokers.delete(p);this.props.splice(this.props.indexOf(p),1);this.falling.delete(p);
    const d=p.def,G=this.game,fx=this.fx;this.damage+=d.pts;G.onBreak(p);bill(G,p);wreckage(G,p);
    if(d.glass){G.sound(p.win?'windowGo':'glass',p);for(let i=0;i<26;i++){const a=rnd(-1,1)*p.h[0],b=rnd(-1,1)*p.h[1],c=rnd(-1,1)*p.h[2];this.chunk(p.x+a,p.y+b,p.z+c,ix*rnd(.2,1)+rnd(-1,1),rnd(-.5,2.5),iz*rnd(.2,1)+rnd(-1,1),rnd(.04,.17),0xbfefff,2);}fx.sparks(p.x,p.y,p.z,ix*.1,0,iz*.1,10,[.5,.9,1],5);
      if(p.win)this.breach(p);return;}
    for(let i=0;i<d.deb;i++){const c=d.col?pick(d.col):p.t==='block'?0x6e6b64:i%3?(p.tint===0xffffff||p.tint===undefined||p.t==='lamp'?0x5c6062:p.tint):0x2a2c2f;this.chunk(p.x+rnd(-.8,.8)*p.h[0],p.y+rnd(-.8,.8)*p.h[1],p.z+rnd(-.8,.8)*p.h[2],ix*rnd(.3,1)+rnd(-2.2,2.2),iy*.5+rnd(.5,4.5),iz*rnd(.3,1)+rnd(-2.2,2.2),rnd(.1,.28)*(d.big?rnd(1,3.4):p.t==='container'?1.9:d.stone?1.6:p.t==='block'?.9:1.1),d.stone&&!d.col?0x6e6b64:c,d.ice?2:i%2);}
    if(d.fx)G.hazard(d.fx,p);
    if(d.boom){if(d.big)G.sound('boomBig',p,1.55);this.boomQ.push({t:rnd(.04,.13),x:p.x,y:p.y,z:p.z,r:d.boom,d:d.dmg,cy:d.cy});}
    else{G.sound(p.t==='block'?'block':'break',p);fx.smoke(p.x,p.y,p.z,p.t==='block'?2:d.stone?9:5,p.h[0]*1.3,p.t==='block'||d.stone?.3:.16);if(d.spark)fx.sparks(p.x,p.y,p.z,0,.5,0,22,[.5,.8,1],6);}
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
    this.deb=g.map((q,k)=>{const G=new Geo(1.5);G.add(q,0,0,0,0xffffff,k===2?[0,.1,.25]:[.35,.6,0]);const im=new THREE.InstancedMesh(G.build(),this.mDeb,n);im.count=0;im.frustumCulled=false;im.receiveShadow=true;im.setColorAt(0,new THREE.Color());this.scene.add(im);return{im,a:[],at:0,n:k===2?Math.round(n*.7):n};});}
  chunk(x,y,z,vx,vy,vz,s,col,k=0){const D=this.deb[k];let b=D.a[D.at];if(!b)D.a[D.at]=b={q:new THREE.Quaternion(),c:new THREE.Color()};D.at=(D.at+1)%D.n;
    b.x=x;b.y=y;b.z=z;b.vx=vx;b.vy=vy;b.vz=vz;b.s=s;b.c.set(col);b.l=rnd(12,22);b.w=new THREE.Vector3(rnd(-9,9),rnd(-9,9),rnd(-9,9));b.q.set(rnd(-1,1),rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize();b.impact=null;b.hot=0;b.rest=false;b.on=true;return b;}
  // shared integrator for debris and robot parts
  body(b,dt,r){if(this.ship&&this.game.space.free(b.x,b.y,b.z)){b.rest=false;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;World.spin(b,dt);return;}if(b.rest&&!this.vents.length&&!this.zones?.length){if(b.chk===undefined||(b.chk-=dt)<0){b.chk=.4;if(this.ground(b.x,b.z,.02,b.y)<b.y-r-.12)b.rest=false;}return;}
    for(const v of this.vents){const dx=v.x-b.x,dy=v.y-b.y,dz=v.z-b.z,q=Math.hypot(dx,dy,dz);if(q<15){const f=dt*190/(q+1.5);b.vx+=dx/q*f;b.vy+=dy/q*f+dt*6;b.vz+=dz/q*f;b.rest=false;if(q<1.3){b.out=true;}}}
    if(b.out){b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;World.spin(b,dt);b.l-=dt*2;return;}
    let gv=15;if(this.zones)for(const z of this.zones)if(Math.hypot(b.x-z.x,b.z-z.z)<z.r){gv=b.y<2.6?-5:1;b.rest=false;}
    b.vy-=gv*dt;const sp=Math.hypot(b.vx,b.vy,b.vz);if(sp>25){b.vx*=25/sp;b.vy*=25/sp;b.vz*=25/sp;}
    const ox=b.x,oz=b.z,oy=b.y;b.x+=b.vx*dt;b.z+=b.vz*dt;
    let hx=false;this.near(b.x,b.z,r,c=>{if(hx||b.y+r*.5<c.y0||b.y-r*.5>c.y1)return;if(b.x+r>c.x0&&b.x-r<c.x1&&b.z+r>c.z0&&b.z-r<c.z1){hx=true;if(ox+r<=c.x0+.01||ox-r>=c.x1-.01)b.vx*=-.35;else if(oz+r<=c.z0+.01||oz-r>=c.z1-.01)b.vz*=-.35;else{b.vx+=(b.x-(c.x0+c.x1)/2)*.5;b.vz+=(b.z-(c.z0+c.z1)/2)*.5;}b.x=ox;b.z=oz;}});
    b.y+=b.vy*dt;const g=this.ground(b.x,b.z,.02,Math.max(oy,b.y)+.05)+r*.6;
    if(b.y<g){b.y=g;if(b.vy<-3&&(b.impact||b.clk))this.game.sound(b.impact||'clank',b,.8);b.vy=b.vy<-1.2?-b.vy*.34:0;b.vx*=.68;b.vz*=.68;b.w.multiplyScalar(.55);if(Math.abs(b.vx)+Math.abs(b.vz)<.25&&b.vy===0)b.rest=true;}
    World.spin(b,dt);}
  static QT=new THREE.Quaternion();static HC=new THREE.Color();
  static spin(b,dt){const w=b.w,l=w.length();if(l>.05){World.QT.setFromAxisAngle(w.clone().multiplyScalar(1/l),l*dt);b.q.premultiply(World.QT);}}
  // ---- per-frame ----
  update(dt,t){
    for(let i=this.boomQ.length-1;i>=0;i--){const b=this.boomQ[i];b.t-=dt;if(b.t<=0){this.boomQ.splice(i,1);if(b.fn)b.fn();else this.game.explode(b.x,b.y,b.z,b.r,b.d,b.cy?[.25,1,.9]:[1,.5,.14]);}}
    for(const p of[...this.falling]){if(!p.alive){this.falling.delete(p);continue;}this.remove(p.c);p.vy-=18*dt;let y=p.y+p.vy*dt;const g=this.ground(p.x,p.z,Math.min(p.h[0],p.h[2])*.8,p.y-p.h[1]+.08)+p.h[1];
      this.game.crush(p);
      if(y<=g){y=g;this.falling.delete(p);const v=-p.vy;p.vy=0;p.y=y;this.relink(p);this.place(p);if(p.drop){p.drop=false;this.game.sound('land',p,.6);this.fx.smoke(p.x,y-p.h[1]+.1,p.z,3,p.h[0]*1.5,.25);}else if(v>3.5){this.game.sound('land',p);this.fx.smoke(p.x,y-p.h[1]+.1,p.z,6,p.h[0]*1.5,.25);this.game.shake(Math.min(.5,v*.04),p);if(v>8){impact(this.game,p);if(p.alive)this.kill(p,0,2,0);}else this.hurt(p,v*3);}}
      else{p.y=y;this.relink(p);this.place(p);}}
    for(let i=this.vents.length-1;i>=0;i--){const v=this.vents[i];v.t-=dt;const k=clamp(v.t/.35,0,1);v.sh.visible=v.t<.5;v.sh.position.y=v.y+k*1.9;
      if(Math.random()<dt*50)this.fx.add(P.SMOKE,v.x-v.nx*rnd(1,8)+rnd(-3,3),rnd(.3,2.6),v.z-v.nz*rnd(1,8)+rnd(-3,3),0,0,0,.8,.3,.15,.5,.55,.6,.25);
      if(v.t<=0){this.vents.splice(i,1);v.sh.position.y=v.y;this.solid(v.wx-.9,v.y-.9,v.wz-.9*(v.nx?1:.1),v.wx+.9*(v.nx?.1:1),v.y+.9,v.wz+.9*(v.nx?1:.1),{wall:1});this.game.sound('shutter',{x:v.wx,z:v.wz},1.5);this.game.shake(.35,{x:v.wx,z:v.wz});}}
    for(const p of this.smokers)if(Math.random()<dt*9){this.fx.smoke(p.x+rnd(-.5,.5)*p.h[0],p.y+p.h[1]*.7,p.z+rnd(-.5,.5)*p.h[2],1,1.1,.06);if(Math.random()<.4)this.fx.add(P.FIRE,p.x+rnd(-.6,.6)*p.h[0],p.y+p.h[1]*.6,p.z+rnd(-.6,.6)*p.h[2],0,1.5,0,.6,.3,.55,3.2,3.2,3.2,1,-.6);}
    for(const f of this.anim)f(dt,t);
    const o=World.O;
    for(const D of this.deb){let n=0;for(const b of D.a){if(!b.on)continue;b.l-=dt;if(b.l<=0){b.on=false;continue;}this.body(b,dt,b.s*.5);const s=b.s*Math.min(1,b.l*1.5);o.position.set(b.x,b.y,b.z);o.quaternion.copy(b.q);o.scale.setScalar(s);o.updateMatrix();D.im.setMatrixAt(n,o.matrix);if(b.hot>.04){b.hot*=Math.exp(-dt*.55);const h=b.hot;World.HC.copy(b.c).multiplyScalar(1-.75*Math.min(1,h*1.6));World.HC.r+=1.5*h*h+5*h**4;World.HC.g+=.12*h*h+2.6*h**5;World.HC.b+=.9*h**7;D.im.setColorAt(n,World.HC);}else D.im.setColorAt(n,b.c);n++;}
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
    // wall lettering sits on a steel board in front of the pillars, so nothing cuts through it
    for(const q of this.signs){const[,x,y,z,w,h,f]=q,r=typeof f==='number'&&y>3&&this.roomAt(x,z);if(!r)continue;const X=Math.sin(f),Z=Math.cos(f),D=1.15;q[1]=x+X*D;q[3]=z+Z*D;const B=(a,b,d,W,H,T,c,m)=>r.g.box(x+X*d+Z*a,y+b,z+Z*d-X*a,W,H,T,c,m,{b:.04,ry:f});
      B(0,0,D-.1,w+.7,h+.35,.16,0x23272a,[.5,.55,0]);for(const b of[-1,1])B(0,b*(h/2+.2),D-.06,w+.8,.1,.24,r.th.trim,[.7,.45,0]);for(const a of[-.42,-.14,.14,.42])B(a*w,0,D/2-.1,.2,.3,D,r.th.dark,[.7,.5,0]);}
    if(this.winQ)for(const[x,z,nx,nz]of this.winQ)this.prop('window',x,1.84,z,{ry:nx?Math.PI/2:0,win:[nx,nz],fixed:true});
    // hull-window wall tiles must let bodies through once the glass is gone
    for(const l of this.hash.values())for(const c of l)if(c.win&&!c.split){c.split=true;}
    const seen=new Set();for(const l of[...this.hash.values()])for(const c of[...l])if(c.win&&!seen.has(c)){seen.add(c);this.remove(c);this.solid(c.x0,0,c.z0,c.x1,.94,c.z1,{wall:1});this.solid(c.x0,2.74,c.z0,c.x1,c.y1,c.z1,{wall:1});}
    for(const r of this.rooms){const a=new THREE.Mesh(r.g.build(),this.mHull),b=new THREE.Mesh(r.f.build(),r.mat||this.mFloor);a.receiveShadow=b.receiveShadow=true;this.scene.add(a,b);r.mesh=a;r.fm=b;r.g=r.f=null;a.matrixAutoUpdate=b.matrixAutoUpdate=false;}
    if(this.signs.length){World.ST??=signTex();const m=uber({map:World.ST,rough:this.gfx.hull.rough,normal:null},{detail:false,mat:{transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}});const q=new THREE.Mesh(signGeo(this.signs),m);q.receiveShadow=true;q.renderOrder=1;this.scene.add(q);}
    for(const[x0,x1,z0,z1,h,dx,dz,c]of this.shafts){ // light pouring through the great windows
      const p=[],u=[],id=[];for(let i=0;i<4;i++){const o=p.length/3,k=.9-i*.24;p.push(x0,h*k,z0,x1,h*k,z1,x1+dx,0,z1+dz,x0+dx,0,z0+dz);u.push(0,1,1,1,1,0,0,0);id.push(o,o+1,o+2,o,o+2,o+3);}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(id);
      const q=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color(c)}},vertexShader:'varying vec2 v;varying float d;void main(){v=uv;vec4 m=modelViewMatrix*vec4(position,1.);d=-m.z;gl_Position=projectionMatrix*m;}',fragmentShader:'varying vec2 v;varying float d;uniform vec3 c;void main(){float b=smoothstep(.0,.25,fract(v.x*3.5))*smoothstep(1.,.75,fract(v.x*3.5));gl_FragColor=vec4(c*b*v.y*v.y*.05*smoothstep(1.,6.,d)*smoothstep(0.,.05,v.x)*smoothstep(1.,.95,v.x),1.);}'}));q.renderOrder=6;this.scene.add(q);}
    this.grid.bake();this.grid.use();
    if(cones&&this.cones.length){const g=new THREE.CylinderGeometry(.35,1.7,1,14,1,true);g.translate(0,-.5,0);const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
        vertexShader:'varying float h;varying vec3 n,e,c;void main(){h=uv.y;c=instanceColor;vec4 m=viewMatrix*instanceMatrix*vec4(position,1.);e=-m.xyz;n=mat3(viewMatrix*instanceMatrix)*vec3(normal.x,0.,normal.z);gl_Position=projectionMatrix*m;}',
        fragmentShader:'varying float h;varying vec3 n,e,c;void main(){float f=abs(dot(normalize(n),normalize(e)));gl_FragColor=vec4(c*pow(f,2.5)*h*h*.085*smoothstep(1.,4.,length(e)),1.);}'});
      const im=this.coneM=new THREE.InstancedMesh(g,m,this.cones.length);im.frustumCulled=false;im.renderOrder=6;this.cones.forEach(([x,y,z,c],i)=>{im.setMatrixAt(i,new THREE.Matrix4().makeScale(1,y,1).setPosition(x,y-.05,z));im.setColorAt(i,new THREE.Color(c));});this.scene.add(im);}}
  // draw only rooms that can be seen: the one you are in, and those next to it
  cull(x,z){const near=r=>x>r.x-9&&x<r.x+r.w+9&&z>r.z-9&&z<r.z+r.d+9;this.floors??=this.rooms.map(r=>r.fm);const S=this.ship,sp=S&&this.game.space,far=sp&&(sp.on||this.game.far);for(const r of this.rooms){const v=S?!r.gone&&(near(r)||!!r.sh&&far):near(r);r.vis=v;r.mesh.visible=v||!!r.sh&&far&&!r.blown;r.fm.visible=v;r.fm.userData.on=v;}for(const k in this.sets){const q=this.sets[k];q.im.visible=q.im.count>0&&(q.room?q.room.vis:true);}}
  // molten pool: blocks navigation, but not falling in
  pool(r,x0,z0,x1,z1){this.pools.push({x0,z0,x1,z1});const t=r.th,w=x1-x0,d=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2;for(const s of[-1,1]){r.g.box(cx,.12,cz+s*(d/2+.14),w+.5,.34,.28,t.trim,MT,{b:.05}).box(cx+s*(w/2+.14),.12,cz,.28,.34,d+.5,t.trim,MT,{b:.05});}
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d).rotateX(-Math.PI/2),new THREE.ShaderMaterial({uniforms:{t:{value:0}},vertexShader:'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
      fragmentShader:'varying vec3 p;uniform float t;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){vec2 q=p.xz;float a=n(q*.9+vec2(t*.25,t*.1)),b=n(q*2.3-vec2(t*.3,a*2.));float k=a*.6+b*.4;float c=smoothstep(.62,.42,abs(k-.5)*2.+.25);gl_FragColor=vec4(mix(vec3(.5,.05,.0),vec3(6.,2.,.35),c*c)+vec3(2.5,.5,.05)*a,1.);}'}));
    m.position.set(cx,.09,cz);this.scene.add(m);this.anim.push((dt)=>{m.material.uniforms.t.value+=dt;if(Math.random()<dt*3)this.fx.add(P.SPARK,x0+Math.random()*w,.15,z0+Math.random()*d,rnd(-.6,.6),rnd(2,5),rnd(-.6,.6),rnd(.5,1.1),.02,.006,9,3.5,.6,1,6);});
    for(let j=Math.floor((z0-.5-this.z0)*2);j<(z1+.5-this.z0)*2;j++)for(let i=Math.floor((x0-.5-this.x0)*2);i<(x1+.5-this.x0)*2;i++)this.nav[j*this.nx+i]+=3;}
  navOpen(x0,z0,x1,z1){for(let j=Math.floor((z0-this.z0)*2);j<(z1-this.z0)*2;j++)for(let i=Math.floor((x0-this.x0)*2);i<(x1-this.x0)*2;i++)this.nav[j*this.nx+i]=0;}
  defH(t){return DEF[t].h[1];}
  inPool(x,z){if(this.bridges)for(const[a,b]of this.bridges)if(x>a&&x<b)return false;for(const p of this.pools)if(x>p.x0&&x<p.x1&&z>p.z0&&z<p.z1)return true;return false;}
  coneOff(x,z){const i=this.cones.findIndex(c=>Math.abs(c[0]-x)<.1&&Math.abs(c[2]-z)<.1);if(i>=0){this.coneM.setColorAt(i,new THREE.Color(0,0,0));this.coneM.instanceColor.needsUpdate=true;}}
  static(r,x,y,z,w,h,d,col,m=MT,o={}){r.g.box(x,y+h/2,z,w,h,d,col,m,o);if(!o.ghost)this.solid(x-w/2,y,z-d/2,x+w/2,y+h,z+d/2,{});if(h+y>2&&!o.ghost&&y<1)this.grid.fill(x-w/2,z-d/2,x+w/2,z+d/2,1);}
  dispose(){for(const f of this.off||[])f();this.parent.remove(this.scene);this.scene.traverse(o=>{if(!o.userData.keep)o.geometry?.dispose();if(o.isInstancedMesh)o.dispose();});this.grid.tex.dispose();}
}

// ---------- space outside the windows ----------
export function sky(scene){const g=new THREE.Group();
  const st=new THREE.Mesh(new THREE.SphereGeometry(600,24,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 d;float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
      float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1)),f.x),f.y),f.z);}
      void main(){vec3 v=normalize(d);float w=n(v*2.1+4.),a=n(v*3.+w*1.6)*.5+n(v*6.7+w*2.)*.25+n(v*14.)*.14+n(v*31.)*.08;float bd=exp(-pow((dot(v,normalize(vec3(.35,.86,.38)))+(w-.5)*.35)*2.6,2.)),dk=smoothstep(.42,.66,n(v*5.+w*2.)*.65+n(v*13.)*.35);
      vec3 c=vec3(.0012,.0018,.0032)+mix(vec3(.006,.022,.034),vec3(.085,.032,.014),smoothstep(.3,.72,w+a*.3-.1))*bd*pow(a*1.5,2.6)*2.1*(1.-.85*dk);c+=vec3(.1,.07,.05)*bd*pow(a,5.)*3.;
      vec3 q=v*140.;vec3 i=floor(q);float s=h(i);if(s>.965){vec3 o=fract(q)-.5;c+=vec3(1.,.95,.9)*smoothstep(.22,.0,length(o))*(s-.965)*70.;}
      float u=max(dot(v,normalize(vec3(.75,.32,-.55))),0.);c+=vec3(1.,.8,.55)*(pow(u,1800.)*40.+pow(u,60.)*.12);gl_FragColor=vec4(c,1.);}`}));
  const pl=new THREE.Mesh(new THREE.SphereGeometry(150,48,32),new THREE.ShaderMaterial({depthWrite:false,vertexShader:'varying vec3 n,p,w;void main(){n=normalize(normal);p=position;w=transpose(mat3(modelMatrix))*(cameraPosition-(modelMatrix*vec4(position,1.)).xyz);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 n,p,w;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float s(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){vec3 L=normalize(vec3(.75,.5,-.35)),N=normalize(n),V=normalize(w);float y=p.y*.05+p.x*.012;float b=s(vec2(y*2.,1.))*.5+s(vec2(y*6.+s(p.xy*.03)*1.6,3.))*.35+s(vec2(p.x*.03+y*3.,y*9.))*.25;
      vec3 c=mix(vec3(.55,.16,.06),vec3(.95,.66,.38),b);float d=max(dot(N,L),0.);float r=pow(1.-clamp(dot(N,V),0.,1.),3.);gl_FragColor=vec4(c*d*1.25+vec3(1.,.5,.22)*r*(d*1.4+.03),1.);}`}));
  pl.position.set(330,-15,120);g.add(st,pl);
  // distant warships
  const G=new Geo(1);for(const[x,y,z,s]of[[260,35,-110,1],[330,70,-10,.8],[190,-25,-190,.9],[60,30,-260,1.2],[-40,50,-300,.9],[40,30,300,1.1]]){const c=0x20262c;G.box(x,y,z,70*s,9*s,13*s,c,DK,{b:2}).box(x-12*s,y+7*s,z,24*s,8*s,9*s,c,DK,{b:1.5}).box(x+30*s,y,z,16*s,14*s,18*s,c,DK,{b:2});for(let i=0;i<14;i++)G.box(x-30*s+i*4.4*s,y+(i%3-1)*2*s,z-6.7*s,1.4*s,.5*s,.2,0xffd090,GL(5)).box(x-30*s+i*4.4*s,y+(i%3-1)*2*s,z+6.7*s,1.4*s,.5*s,.2,0xffd090,GL(5));G.box(x+39*s,y,z,1.5*s,8*s,12*s,0x50b0ff,GL(6));}
  const sm=new THREE.Mesh(G.build(),new THREE.ShaderMaterial({depthWrite:false,vertexShader:'attribute vec3 color,aMat;varying vec3 c,n;varying float g;void main(){c=color;g=aMat.z;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 c,n;varying float g;void main(){gl_FragColor=vec4(g>0.?c*g:c*(max(dot(normalize(n),normalize(vec3(.75,.5,-.35))),0.)*2.5+.15),1.);}'}));
  g.add(sm);g.traverse(o=>{o.frustumCulled=false;o.renderOrder=o===st?-9:o===pl?-8:-7;});g.ships=sm;scene.add(g);return g;}
