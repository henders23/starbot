// Wreckage that stays. In a level that uses this, a dead robot leaves a heap of its own parts on the floor. A heap is a
// prop: it can be shot, blown up, set on fire, thrown with the gravity gun or dropped in molten metal. Something else may want it.
//   const sc=new Scrap(G,{max:22,onBurn(heap){}})    from a mission's script; call sc.update(dt), sc.draw(B), sc.dispose()
//   sc.heaps                                         [{k:'trooper', p:prop, items}] ; k is 'saw' when it died to the saw launcher
//   sc.take(h)                                       removes a heap without burning it and returns where its parts were
// It hooks in by wrapping G.shatter on the game object for as long as the mission runs, so nothing else changes.
import * as THREE from '../../vendor/three.module.min.js';
import {Geo} from '../geo.js';
import {DEF} from '../kit.js';
import {World} from '../world.js';
import {rnd,pick,clamp} from '../util.js';
import {P} from '../fx.js';
const v=new THREE.Vector3(),u=new THREE.Vector3(),q=new THREE.Quaternion(),m=new THREE.Matrix4(),UP=new THREE.Vector3(0,1,0),Q0=new THREE.Quaternion();
DEF.husk={h:[.62,.3,.62],hp:66,deb:9,cap:44,sh:1,pts:700,spark:1,onKill:(w,p)=>{p.heap?.burned(p);return false;}};
World.G??={};
World.G.husk??=(()=>{const g=new Geo(.9),S=[[0,-.18,0,.9,.16,.7,.2],[.25,-.1,.2,.5,.2,.4,.9],[-.3,-.12,-.15,.46,.22,.5,-.5],[.1,-.02,-.25,.5,.12,.3,1.3],[-.15,.02,.2,.4,.14,.34,.3]];for(const[x,y,z,w,h,d,r]of S)g.box(x,y,z,w,h,d,[0x3a3d40,0x55504a,0x2c2e30,0x6a3424,0x44484b][S.findIndex(s=>s[0]===x&&s[1]===y)],[.7,.5,0],{ry:r,rz:r*.15,b:.03});
  for(let i=0;i<7;i++)g.cyl(Math.sin(i*2.4)*.4,-.12+.04*(i%3),Math.cos(i*2.4)*.38,.03,.03,.55,[0x17181a,0x8a8d90,0x5a1c14][i%3],[.6,.4,0],{rz:1.2+i*.3,ry:i,s:6});return g.build();})();
const MAIN=/torso|body|^head|fa[LR]|wheel|gun|th[LR]|^w[LR]|pack/;
export class Scrap{
  constructor(G,o={}){this.G=G;this.heaps=[];this.wait=[];this.max=o.max||22;this.o=o;this.t=0;const own=Object.hasOwn(G,'shatter')?G.shatter:null,base=G.shatter;
    this.fn=G.shatter=e=>{if(e.gone||e.noScrap||this.off)return base.call(G,e);const had=new Set(G.parts);base.call(G,e);const L=G.parts.filter(b=>!had.has(b));if(L.length)this.wait.push({t:1.25,k:G.player.gun===5&&e.n!=='wasp'?'saw':e.n,L,x:e.x,z:e.z});};
    this.undo=()=>{if(G.shatter===this.fn){if(own)G.shatter=own;else delete G.shatter;}};}
  dispose(){this.undo();}
  // lay a heap down. L: loose parts that become part of it
  put(k,x,z,L){const G=this.G,W=G.world;if(!W.roomAt(x,z)||G.space.on)return null;if(W.inPool(x,z)){G.sound('scrapBurn',{x,z});G.fx.fire(x,.4,z,1.2,5);return null;}
    while(this.heaps.length>=this.max){const h=this.heaps.find(h=>!h.pull&&!h.far)||this.heaps[0];this.take(h);}
    const p=W.prop('husk',x,W.ground(x,z,.2,1.4)+.3,z,{jy:rnd(6.28)});if(!p)return null;const h={k,p,x0:x,z0:z,items:[],j:p.jy,born:this.t,burned:()=>this.burn(h)};p.heap=h;this.heaps.push(h);
    for(const b of(L||[]).sort((a,c)=>MAIN.test(c.p)-MAIN.test(a.p)).slice(0,6)){const i=G.parts.indexOf(b);if(i<0)continue;const d=Math.hypot(b.x-x,b.z-z);if(d>3.5)continue;G.parts.splice(i,1);const n=Math.max(1,d/.5);h.items.push({n:b.n,p:b.p,s:b.s,q:b.q.clone(),x:(b.x-x)/n,y:clamp(b.y,.1,.9)*.6+.02+h.items.length*.06,z:(b.z-z)/n,c:b.c,ox:b.x-x,oy:b.y,oz:b.z-z,k:0});}
    return h;}
  // a heap made from nothing, for retries and for hooks that drop their load
  make(k,x,z){const B=this.G.bots,n=k==='saw'?'trooper':k,K=B.kind(n),h=this.put(k,x,z);if(!h)return null;const L=K.names.filter(j=>MAIN.test(j)).slice(0,6);L.forEach((p,i)=>h.items.push({n,p,s:n==='crusher'?1.5:n==='heavy'?1.42:1.05,q:new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(6),rnd(6),rnd(6))),x:rnd(-.45,.45),y:.12+i*.07,z:rnd(-.45,.45),k:1}));return h;}
  burn(h){const i=this.heaps.indexOf(h);if(i<0)return;this.heaps.splice(i,1);const G=this.G,{x,y,z}=h.p;G.sound('scrapBurn',h.p);G.fx.fire(x,y+.2,z,1.5,9,2.4);G.fx.smoke(x,y+.5,z,4,1.2,.05);G.fx.light(x,y+.8,z,0xff7a28,70,.5,10);G.fx.sparks(x,y+.3,z,0,1,0,16,[1,.5,.15],8);this.G.fx.decal(x,.016,z,0,1,0,1.7,1);
    (this.fires??=[]).push({x,y:y-.1,z,t:3.2});
    // fire jumps to the next heap
    for(const o of this.heaps)if(!o.lit&&Math.hypot(o.p.x-x,o.p.z-z)<2.7)o.lit=.45;
    this.o.onBurn?.(h);}
  take(h){const i=this.heaps.indexOf(h);if(i>=0)this.heaps.splice(i,1);const p=h.p,W=this.G.world,at={x:p.x,y:p.y,z:p.z};if(p.alive){p.heap=null;p.alive=false;W.remove(p.c);W.falling.delete(p);W.place(p);p.set.free.push(p.i);W.props.splice(W.props.indexOf(p),1);}return at;}
  // drag a heap toward a point. Returns true when it arrives
  drag(h,x,y,z,dt,sp=7){const p=h.p,W=this.G.world,dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)||.01;h.v=Math.min(sp,(h.v||0)+dt*6);h.pull=.25;const k=Math.min(d,h.v*dt);p.x+=dx/d*k;p.z+=dz/d*k;W.falling.delete(p);const up=clamp(1-d/5.5,0,1);p.y+=((.3+(y-.3)*up*up+.25)-p.y)*Math.min(1,dt*6);p.jy+=dt*(1+up*7);W.relink(p);W.place(p);const fx=this.G.fx;
    if(Math.random()<dt*26)fx.sparks(p.x,Math.max(.05,p.y-.25),p.z,-dx/d*.5,.3,-dz/d*.5,3,[1,.7,.3],5);if(Math.random()<dt*7)fx.bolt(x,y,z,p.x,p.y+.2,p.z);return d<.9&&Math.abs(p.y-y)<1.6;}
  update(dt){this.t+=dt;const G=this.G,W=G.world,fx=G.fx;
    for(let i=this.wait.length-1;i>=0;i--){const w=this.wait[i];if((w.t-=dt)>0)continue;this.wait.splice(i,1);const L=w.L.filter(b=>G.parts.includes(b)&&b.l>.5),t=L.find(b=>/torso|^body/.test(b.p))||L[0];if(!t)continue;let x=t.x,z=t.z;if(!W.roomAt(x,z)){x=w.x;z=w.z;}this.put(w.k,x,z,L);}
    for(const h of[...this.heaps]){const p=h.p;if(!p.alive)continue;if(h.pull>0)h.pull-=dt;else if(p.y>.5&&!W.falling.has(p)&&G.ars.held?.q!==p&&!G.ars.thrown.some(t=>t.o===p)){h.v=0;p.vy=0;W.falling.add(p);}
      if(h.lit>0){h.lit-=dt;if(Math.random()<dt*20)fx.fire(p.x,p.y+.2,p.z,.6);if(h.lit<=0){W.hurt(p,999,0,2,0);continue;}}
      if(p.y<.6&&W.inPool(p.x,p.z)){W.hurt(p,999,0,2,0);continue;}
      for(const f of G.hz.a)if((f.k==='fire'&&Math.hypot(f.x-p.x,f.z-p.z)<f.r+.4)||(f.k==='jet'&&Math.hypot(f.x+Math.sin(f.a)*3-p.x,f.z+Math.cos(f.a)*3-p.z)<2))W.hurt(p,45*dt,0,0,0);}
    for(let i=(this.fires?.length||0)-1;i>=0;i--){const f=this.fires[i];f.t-=dt;if(f.t<=0){this.fires.splice(i,1);continue;}if(Math.random()<dt*15*Math.min(1,f.t))fx.fire(f.x,f.y,f.z,.75*Math.min(1,f.t));if(Math.random()<dt*2)fx.light(f.x,.8,f.z,0xff7a28,16,.3,6);}}
  draw(B,dt){const c=this.G.cam.position,low=this.G.g.qn==='low'?9:this.G.g.q.lod*1.4;for(const h of this.heaps){const p=h.p;if(!p.alive)continue;q.setFromAxisAngle(UP,p.jy-h.j);const l=Math.hypot(p.x-c.x,p.z-c.z)>low?1:0,g=h.pull>0?1.5:.62;
      for(const i of h.items){if(i.k<1)i.k=Math.min(1,i.k+dt*2.5);if(i.k<1)v.set(i.ox+(i.x-i.ox)*i.k,i.oy+(i.y-.0-i.oy)*i.k,i.oz+(i.z-i.oz)*i.k);else v.set(i.x,i.y,i.z);v.applyQuaternion(q);v.x+=p.x;v.y+=p.y-.3;v.z+=p.z;m.compose(v,Q0.copy(q).multiply(i.q),u.set(i.s,i.s,i.s));B.put(i.n,i.p,m,g*1.1,g,g*.95,l);}
      // the pull shows as a slow orange pulse in every heap the boss could use
      if(this.hot&&dt&&Math.random()<dt*5)this.G.fx.add(P.GLOW,p.x+rnd(-.3,.3),p.y+rnd(.1,.4),p.z+rnd(-.3,.3),0,.5,0,.7,.22,.03,4.5,1.5,.3);}}
}
