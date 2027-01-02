// Mission orders: what to do next, typed onto a small green screen in the top left, with markers and a trail of arrows to the place.
//
//   G.orders.give({icon:'go',text:'Get to the reactor',sub:'Take the lift shaft',at:[88,1,4],label:'Reactor',reach:3,onDone(){...}})
//   G.orders.give({icon:'break',text:'Destroy the engines',kill:[engineA,engineB,engineC],onDone(){...}})
//   G.orders.give({icon:'escape',urgent:true,text:'Jump out of the window',at:[120,1,-20],reach:2,time:45,onFail(){...}})
//   G.orders.run([{...},{...},{...}],()=>G.win())        one order after another
//
// What it says   text (required), head (small line above), sub (small line below), count ('3 left'), progress (0 to 1)
//                icon: go kill hold defend break grab escape time warn done. urgent:true turns it red. quiet:true changes the text without typing, sound or flash
// Where          at: [x,y,z], anything with x y z (enemy, prop, ship part), a three.js object, a function returning one of those, or a list of them.
//                label: name on the marker. trail: true always shows floor arrows, false never; left out, they show when no enemy is alert
// When it ends   reach: metres from `at`. kill: targets, done when all are destroyed (fills in `at` and `count`). until: function returning true.
//                time: seconds; running out fails the order, or completes it when survive:true. Or call order.done(), order.fail()
// Then           onDone(order), onFail(order). A new order replaces the current one. order.set({count,progress,at,...}) changes it quietly.
// Extras         G.orders.bonus({text:'Stay unseen',...}) is an optional objective under the main order. It takes the same endings, and
//                finishing or failing it never touches the mission. It stays through later orders; read its .state ('on' 'done' 'failed') to pay for it.
//                G.orders.gauge('Your ship',()=>ship.hp/ship.max) shows a live 0 to 1 value as a bar, red under 30%. G.orders.gauge() removes it.
// The older G.goal(title,position,detail,progress) still works and gives a quiet order.
import * as THREE from '../vendor/three.module.min.js';
import {clamp} from './util.js';
import {GreenScreen,SIGNS,wrap} from './greenscreen.js';
const $=i=>document.getElementById(i),v=new THREE.Vector3(),o3=new THREE.Object3D(),MAX=26,MARKS=6;
const dead=t=>t.alive===false||t.gone===true||t.dead===true;
// a list of targets, or just one [x,y,z]
const list=a=>!a?[]:Array.isArray(a)&&typeof a[0]!=='number'?a:[a];
const spot=t=>{if(typeof t==='function')t=t();if(!t||dead(t))return null;if(Array.isArray(t))return{x:t[0],y:t[1],z:t[2],up:0};if(t.matrixWorld){v.setFromMatrixPosition(t.matrixWorld);return{x:v.x,y:v.y,z:v.z,up:0};}
  return{x:t.x,y:t.y||0,z:t.z,up:Array.isArray(t.h)?t.h[1]+.5:(t.h||0)+.4,body:true};};
const clock=s=>`${Math.floor(Math.ceil(s)/60)}:${String(Math.ceil(s)%60).padStart(2,'0')}`;

class Order{
  constructor(S,o){this.S=S;this.state='on';Object.assign(this,o);this.left=o.time;if(o.kill){this.kill=list(o.kill);this.at??=this.kill;}}
  get on(){return this.state==='on';}
  set(o){Object.assign(this,o);if('time'in o)this.left=o.time;this.S.dirty=true;return this;}
  end(state,f){if(!this.on)return this;this.state=state;const S=this.S;S.dirty=true;if(S.cur===this){S.doneT=1.6;S.path=0;S.G.sound(state==='done'?'orderDone':'orderFail');}else if(S.side===this){S.sideT=3.5;S.G.sound(state==='done'?'goal':'late');}f?.(this);return this;}
  done(){return this.end('done',this.onDone);}
  fail(){return this.end('failed',this.onFail);}
}

// green characters moving along the floor, and a ring of light where they lead
const VS='attribute float aI;varying vec2 q;varying float n;void main(){q=uv;n=aI;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}';
const mat=f=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,uniforms:{t:{value:0},k:{value:0}},vertexShader:VS,fragmentShader:'uniform float t,k;varying vec2 q;varying float n;'+f});
const ARROW=`void main(){vec2 g=vec2(11.,11.),c=(floor(q*g)+.5)/g,d=fract(q*g)-.5;float a=abs(c.x-.5),y=c.y-.72+a*.95;float s=step(abs(y),.1)*step(a,.42);
  float dot_=smoothstep(.5,.3,max(abs(d.x),abs(d.y)));float w=fract(n*.125-t*.9);w=.5+2.2*pow(1.-w,4.);gl_FragColor=vec4(vec3(.1,1.,.34)*w*1.5,s*dot_*k*smoothstep(${MAX}.,8.,n));}`;
const RING=`void main(){vec2 c=q*2.-1.;float r=length(c),a=atan(c.y,c.x);float s=smoothstep(.06,.02,abs(r-.9))*step(.35,fract(a*3.8197+t*.5))+smoothstep(.05,.0,abs(r-.9*fract(t*.55)))*(1.-fract(t*.55))*.8;gl_FragColor=vec4(vec3(.12,1.,.36)*1.6,s*k);}`;
const BEAM=`void main(){float l=smoothstep(.55,.25,abs(fract(q.y*26.-t*2.)-.5));gl_FragColor=vec4(vec3(.1,1.,.34)*.8,pow(1.-q.y,2.5)*l*k*.3);}`;

export class Orders{
  constructor(G){this.G=G;this.screen=new GreenScreen($('goal').firstChild);this.T=0;
    const one=(geo,f,n)=>{geo.setAttribute('aI',new THREE.InstancedBufferAttribute(Float32Array.from({length:n},(_,i)=>i),1));const m=new THREE.InstancedMesh(geo,mat(f),n);m.frustumCulled=false;m.count=0;m.renderOrder=4;G.scene.add(m);return m;};
    this.trail=one(new THREE.PlaneGeometry(1.25,1.25).rotateX(-Math.PI/2).rotateY(Math.PI),ARROW,MAX);this.ring=one(new THREE.PlaneGeometry(3.4,3.4).rotateX(-Math.PI/2),RING,1);this.beam=one(new THREE.CylinderGeometry(.55,.55,5,16,1,true).translate(0,2.5,0),BEAM,1);
    this.clear();}
  clear(){this.cur=this.side=this.meter=null;this.sideT=0;this.queue=null;this.newT=0;this.doneT=0;this.key='';this.dirty=true;this.path=0;this.trail.count=this.ring.count=this.beam.count=0;$('goal').hidden=true;$('goal').className='';$('marks').replaceChildren();$('orderT').textContent='';}
  give(o){const q=this.cur=new Order(this,o);if(!o.step)this.queue=null;this.doneT=0;this.dirty=true;this.path=0;this.newT=0;if(!q.quiet)this.announce(q);return q;}
  // one after another; `done` runs when the last is finished. An order that fails stops the run.
  run(steps,done){const Q=this.queue={};let i=0;const next=()=>{if(i>=steps.length){this.queue=null;done?.();return;}const s=steps[i++];this.give({...s,step:true,onDone:o=>{s.onDone?.(o);if(this.queue===Q)next();}});};next();}
  bonus(o){this.dirty=true;return this.side=new Order(this,o);}
  gauge(text,value){this.meter=text?{text,value,n:-1}:null;this.dirty=true;}
  goal(t,pos,sub,prog){let c=this.cur;if(!c?.on||c.text!==t){c=this.give({text:t,quiet:true});c.old=true;}if(pos!==undefined&&(c.old||pos))c.at=pos;if(c.count!==sub||c.progress!==prog){c.count=sub;c.progress=prog;this.dirty=true;}}
  // ---- a new order: a click, a flash, and the text types itself out ----
  announce(q){const e=$('goal');this.newT=6;this.typing=true;e.hidden=false;e.className='';void e.offsetWidth;e.className=q.urgent?'new hot':'new';$('orderT').textContent=[q.head,q.text,q.sub].filter(Boolean).join('. ');this.G.sound(q.urgent?'alarm':'order',null,q.urgent?.5:1);}
  // ---- rules ----
  update(dt){const s=this.side,m=this.meter;this.rule(this.cur,dt);if(s===this.side)this.rule(s,dt);if(m){const n=Math.round(clamp(m.value()||0,0,1)*100);if(n!==m.n){m.n=n;this.dirty=true;}}}
  rule(q,dt){const p=this.G.player;if(!q?.on)return;
    if(q.kill){const n=q.kill.filter(dead).length,s=`${n} of ${q.kill.length}`;if(q.kill.length>1&&q.count!==s){q.count=s;q.progress=n/q.kill.length;this.dirty=true;}if(n===q.kill.length)return q.done();}
    if(q.until?.(this.G))return q.done();
    if(q.reach)for(const t of list(q.at)){const s=spot(t);if(s&&Math.hypot(s.x-p.x,s.z-p.z)<q.reach&&Math.abs(s.y-p.y)<Math.max(3,q.reach))return q.done();}
    if(q.time){const a=Math.ceil(q.left);q.left-=dt;if(Math.ceil(q.left)!==a){this.dirty=true;if(q===this.cur&&q.left<10&&q.left>0&&!q.survive)this.G.sound('late');}if(q.left<=0)q.survive?q.done():q.fail();}}
  // ---- the way there ----
  // walks the enemies' distance field backwards, so the arrows go round walls and through doors
  route(){const q=this.cur,G=this.G,W=G.world,p=G.player,T=this.trail;this.path=0;
    if(!q?.on||q.trail===false||!q.at)return;if(q.trail!==true&&G.enemies.some(e=>e.alive&&e.state!=='idle'))return;
    let s=null,d=1e9;for(const t of list(q.at)){const a=spot(t);if(a){const l=Math.hypot(a.x-p.x,a.z-p.z);if(l<d){d=l;s=a;}}}if(!s||d<2.5)return;
    const{nx,nz,nav,flow}=W;let i=Math.floor((s.x-W.x0)*2),j=Math.floor((s.z-W.z0)*2),k=-1,b=1e9;
    for(let y=-4;y<=4;y++)for(let x=-4;x<=4;x++){const a=i+x,c=j+y;if(a<0||c<0||a>=nx||c>=nz)continue;const n=c*nx+a,l=x*x+y*y;if(!nav[n]&&flow[n]>=0&&l<b){b=l;k=n;}}if(k<0)return;
    const P=[];while(flow[k]>0&&P.length<600){const x=k%nx,y=k/nx|0;P.push([W.x0+x/2+.25,W.z0+y/2+.25]);let m=flow[k],to=-1;
      for(let c=-1;c<=1;c++)for(let a=-1;a<=1;a++){if(!a&&!c||x+a<0||x+a>=nx||y+c<0||y+c>=nz)continue;const n=k+c*nx+a;if(nav[n]||flow[n]<0||a&&c&&(nav[k+a]||nav[k+c*nx]))continue;if(flow[n]<m){m=flow[n];to=n;}}if(to<0)break;k=to;}
    P.reverse();for(let r=0;r<4;r++)for(let n=1;n<P.length-1;n++){P[n][0]=(P[n-1][0]+P[n][0]+P[n+1][0])/3;P[n][1]=(P[n-1][1]+P[n][1]+P[n+1][1])/3;}
    let n=0,go=2;for(let a=1;a<P.length-1&&n<MAX;a++){go-=Math.hypot(P[a][0]-P[a-1][0],P[a][1]-P[a-1][1]);if(go>0)continue;go=1.4;const A=P[Math.max(0,a-2)],B=P[Math.min(P.length-1,a+2)];o3.position.set(P[a][0],W.ground(P[a][0],P[a][1],.1,1.3)+.03,P[a][1]);o3.rotation.set(0,Math.atan2(B[0]-A[0],B[1]-A[1]),0);o3.updateMatrix();T.setMatrixAt(n++,o3.matrix);}
    this.path=n;T.instanceMatrix.needsUpdate=true;}
  // ---- drawn every frame, in real time ----
  draw(dt){this.T+=dt;const q=this.cur,G=this.G,on=q?.on&&G.state!=='over';
    if(this.newT>0){const f=Math.floor(this.T*6);if(f!==this.fr){this.fr=f;this.dirty=true;}if((this.newT-=dt)<=0)this.dirty=true;if(this.screen.t<this.screen.end)G.sound('key');}
    if(this.doneT>0&&(this.doneT-=dt)<=0)this.dirty=true;
    if(this.sideT>0&&(this.sideT-=dt)<=0){this.dirty=true;if(!this.side?.on)this.side=null;}
    const blink=Math.floor(this.T*2)%2;if(q?.left<10&&on&&blink!==this.bl)this.dirty=true;this.bl=blink;
    const show=q&&(on||this.doneT>0||G.state!=='over'&&(this.side||this.meter)),e=$('goal');if(e.hidden===!!show)e.hidden=!show;if(show){if(this.dirty)this.panel(q);this.screen.tick(dt);}
    this.markers(on?q:null);this.floor(on?q:null,dt);}
  panel(q){this.dirty=false;const u=6.5,z=1.5,max=Math.floor(268/u),now=this.newT>0,type=this.typing,late=q.on&&q.left<10&&!q.survive,lv=q.urgent||late?4:2;this.typing=false;
    const tag=q.state==='done'?' DONE ':q.state==='failed'?' FAILED ':q.urgent?' URGENT ':' ORDERS ',I=[{x:1,y:.3,text:tag,inv:true,lv:q.state==='failed'?4:lv}];let y=1.6,at=.2;
    // text that types itself keeps its timing when the panel is redrawn
    const put=(t,z,lv,cps)=>{const i={x:1,y,text:t,s:z,lv};if(now){i.at=at;i.cps=cps;i.cur=1;at+=cps*t.length+.05;}I.push(i);y+=z;};
    if(now&&q.head)for(const t of wrap(q.head,max-2))put(t,1,2,.012);
    for(const t of wrap(q.text.toUpperCase(),Math.floor((max-2)/z)))put(t,z,q.urgent?4:3,.028);
    if(q.sub&&(now||!q.count))for(const t of wrap(q.sub,max-2))put(t,1,2,.014);
    // phones have room for little more than the text, so the count moves up beside the heading
    const t=[q.time&&q.on&&clock(Math.max(0,q.left))].filter(Boolean).join('  '),S=SIGNS[q.icon||(q.at?'go':'warn')]||SIGNS.warn;
    if(t)I.push({x:Math.max(tag.length+2,max-t.length-1),y:.3,text:t,lv:late?(this.bl?4:3):3});else if(now)I.push({x:tag.length+2,y:.3,text:S[this.fr%S.length],lv:lv===4?4:3});
    if(q.count){I.push({x:1,y:y+.1,text:q.count,lv:2});y+=1;}
    if(q.progress!==undefined&&q.progress!==null){const n=max-4,f=Math.round(clamp(q.progress,0,1)*n);I.push({x:1,y:y+.1,text:'['+' '.repeat(n)+']',lv:1},{x:2,y:y+.1,text:'#'.repeat(f),lv},{x:2+f,y:y+.1,text:'.'.repeat(n-f),lv:1});y+=1;}
    const M=this.meter,B=this.side;if(M&&M.n>=0){const v=M.n+'%',n=Math.max(4,max-M.text.length-v.length-6),f=Math.round(M.n/100*n),l=M.n<30?4:3;y+=.25;I.push({x:1,y,text:M.text,lv:2},{x:M.text.length+2,y,text:'#'.repeat(f),lv:l},{x:M.text.length+2+f,y,text:'.'.repeat(n-f),lv:1},{x:max-1-v.length,y,text:v,lv:l});y+=1;}
    if(B){const st=B.state,l=st==='failed'?4:st==='done'?3:2,x=st==='failed'?'lost':st==='done'?'done':[B.count,B.time&&clock(Math.max(0,B.left))].filter(Boolean).join(' ');y+=.25;wrap('Bonus: '+B.text+(x?' ('+x+')':''),max-2).forEach(s=>{I.push({x:1,y,text:s,lv:l});y+=1;});}
    $('hud').style.setProperty('--oh',Math.round(18+(y+.4)*u*2+8)+'px');
    this.screen.size(max,y+.4,u);this.screen.show(I,type);}
  markers(q){const box=$('marks'),G=this.G,p=G.player,L=q?list(q.at).map(spot).filter(Boolean):[];if(L.length>1){L.sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z));L.length=Math.min(L.length,MARKS);}
    while(box.children.length<L.length){const e=document.createElement('div');e.append(document.createElement('b'),document.createElement('span'));box.append(e);}
    for(let i=0;i<box.children.length;i++){const e=box.children[i],s=L[i];if(e.hidden!==!s)e.hidden=!s;if(!s)continue;v.set(s.x,s.y+s.up,s.z).project(G.cam);const back=v.z>1;let x=back?-v.x:v.x,y=back?-v.y:v.y;const far=back||Math.abs(x)>.9||Math.abs(y)>.8;
      if(far){const a=innerWidth/innerHeight;if(back&&Math.abs(y)<.4)y=-.4;const m=Math.max(Math.abs(x)/.86,Math.abs(y)/.6,.001);if(back||m>1){x/=m;y/=m;}e.style.setProperty('--a',Math.atan2(x*a,y)+'rad');}
      const c=(far?'far':'')+(q.urgent?' hot':'');if(e.className!==c)e.className=c;e.style.transform=`translate(${(x*.5+.5)*innerWidth|0}px,${(.5-y*.5)*innerHeight|0}px)`;
      const d=(q.label&&!i?q.label.toUpperCase()+'\n':'')+(this.metres?this.metres*Math.round(Math.hypot(s.x-p.x,s.y-p.y,s.z-p.z)):Math.round(Math.hypot(s.x-p.x,s.y-p.y,s.z-p.z)))+' M',t=e.lastChild;if(t.textContent!==d)t.textContent=d;}}
  floor(q,dt){const U=this.trail.material.uniforms,s=q&&list(q.at).map(spot).find(a=>a&&!a.body),on=s&&(q.reach||q.at)&&this.G.world.roomAt?.(s.x,s.z);
    this.trail.count=q?this.path:0;U.t.value=this.T;U.k.value=Math.min(1,U.k.value+dt*2);if(!this.path)U.k.value=0;
    for(const m of[this.ring,this.beam]){m.count=on?1:0;if(!on)continue;m.material.uniforms.t.value=this.T;const C=this.G.cam.position;m.material.uniforms.k.value=m===this.beam?clamp((Math.hypot(s.x-C.x,s.z-C.z)-2.6)/5,0,1):1;/* the column thins out as you reach it, so it never covers the view */const r=q.reach?clamp(q.reach/1.7,.6,2.4):1;o3.position.set(s.x,this.G.world.ground(s.x,s.z,.1,s.y+.3)+.04,s.z);o3.rotation.set(0,0,0);o3.scale.set(r,1,r);o3.updateMatrix();o3.scale.setScalar(1);m.setMatrixAt(0,o3.matrix);m.instanceMatrix.needsUpdate=true;}}
}
