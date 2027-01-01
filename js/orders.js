// Mission orders: what to do next, typed onto a green screen, with markers and a trail of arrows to the place.
//
//   G.orders.give({icon:'go',text:'Get to the reactor',sub:'Take the lift shaft',at:[88,1,4],label:'Reactor',reach:3,onDone(){...}})
//   G.orders.give({icon:'break',text:'Destroy the engines',kill:[engineA,engineB,engineC],onDone(){...}})
//   G.orders.give({icon:'escape',urgent:true,text:'Jump out of the window',at:[120,1,-20],reach:2,time:45,onFail(){...}})
//   G.orders.run([{...},{...},{...}],()=>G.win())        one order after another
//
// What it says   text (required), head (small line above), sub (small line below), count ('3 left'), progress (0 to 1)
//                icon: go kill hold defend break grab escape time warn done. urgent:true turns it red. big:false skips the large announcement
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
import {GreenScreen,ICONS,wrap} from './greenscreen.js';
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
  end(state,f){if(!this.on)return this;this.state=state;const S=this.S;S.dirty=true;if(S.cur===this){S.doneT=1.6;S.path=0;}else if(S.side===this){S.sideT=3.5;S.G.sound(state==='done'?'goal':'late');}f?.(this);return this;}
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
  constructor(G){this.G=G;this.big=new GreenScreen($('order').firstChild);this.small=new GreenScreen($('goal').firstChild);this.T=0;
    const one=(geo,f,n)=>{geo.setAttribute('aI',new THREE.InstancedBufferAttribute(Float32Array.from({length:n},(_,i)=>i),1));const m=new THREE.InstancedMesh(geo,mat(f),n);m.frustumCulled=false;m.count=0;m.renderOrder=4;G.scene.add(m);return m;};
    this.trail=one(new THREE.PlaneGeometry(1.25,1.25).rotateX(-Math.PI/2).rotateY(Math.PI),ARROW,MAX);this.ring=one(new THREE.PlaneGeometry(3.4,3.4).rotateX(-Math.PI/2),RING,1);this.beam=one(new THREE.CylinderGeometry(.55,.55,5,16,1,true).translate(0,2.5,0),BEAM,1);
    this.clear();}
  clear(){this.cur=this.side=this.meter=null;this.sideT=0;this.queue=null;this.bigT=0;this.doneT=0;this.key='';this.dirty=true;this.path=0;this.trail.count=this.ring.count=this.beam.count=0;$('order').hidden=true;document.body.classList.remove('ord');$('marks').replaceChildren();$('orderT').textContent='';}
  give(o){const q=this.cur=new Order(this,o);if(!o.step)this.queue=null;this.doneT=0;this.dirty=true;this.path=0;if(q.big!==false)this.announce(q);else this.endBig();this.fresh=true;return q;}
  // one after another; `done` runs when the last is finished. An order that fails stops the run.
  run(steps,done){const Q=this.queue={};let i=0;const next=()=>{if(i>=steps.length){this.queue=null;done?.();return;}const s=steps[i++];this.give({...s,step:true,onDone:o=>{s.onDone?.(o);if(this.queue===Q)next();}});};next();}
  bonus(o){this.dirty=true;return this.side=new Order(this,o);}
  gauge(text,value){this.meter=text?{text,value,n:-1}:null;this.dirty=true;}
  goal(t,pos,sub,prog){let c=this.cur;if(!c?.on||c.text!==t){c=this.give({text:t,big:false});c.quiet=true;}if(pos!==undefined&&(c.quiet||pos))c.at=pos;if(c.count!==sub||c.progress!==prog){c.count=sub;c.progress=prog;this.dirty=true;}}
  // ---- the large announcement ----
  announce(q){const e=$('order');this.bigO=q;this.bigU=clamp(Math.floor(innerWidth/108),6,9);const n=Math.min(26,Math.floor((innerWidth*.94/this.bigU-13)/2)),L=wrap(q.text.toUpperCase(),n),m=n*2,H=q.head?wrap(q.head.toUpperCase(),m):[],B=q.sub?wrap(q.sub,m):[];
    const w=Math.max(18,...L.map(s=>s.length*2+2),...H.map(s=>s.length+1),...B.map(s=>s.length+1)),cols=w+13,body=H.length+L.length*2+B.length,rows=Math.max(3,body)+2,lv=q.urgent?4:3,I=[];let at=.3,y=1+Math.max(0,3-body)/2;
    const put=(s,z,l,cps,last)=>{I.push({x:11,y,text:s,s:z,lv:l,at,cps,cur:last?2:1});at+=s.length*cps+.06;y+=z;};
    for(const s of H)put(s,1,2,.012);L.forEach((s,i)=>put(s,2,lv,.03,i===L.length-1&&!B.length));B.forEach((s,i)=>put(s,1,2,.016,i===B.length-1));
    const T=q.urgent?'URGENT':'ORDERS',f=q.urgent?4:1;I.unshift({x:0,y:0,text:'+- '+' '.repeat(T.length)+' '+'-'.repeat(cols-T.length-5)+'+',lv:f},{x:3,y:0,text:T,lv:q.urgent?4:2},{x:0,y:rows-1,text:'+'+'-'.repeat(cols-2)+'+',lv:f});for(let r=1;r<rows-1;r++)I.push({x:0,y:r,text:'|',lv:f},{x:cols-1,y:r,text:'|',lv:f});
    this.pic=[0,1,2].map(r=>{const c={x:2,y:1+(rows-5)/2+r,text:'',lv:q.urgent?4:3};I.push(c);return c;});this.big.live=true;this.big.size(cols,rows,this.bigU);this.big.show(I,true);this.typed=at;this.bigT=at+clamp(1.2+I.reduce((a,i)=>a+(i.cps?i.text.length:0),0)*.032,1.9,3.6);
    e.hidden=false;e.className='';void e.offsetWidth;e.className='on';document.body.classList.add('ord');$('orderT').textContent=[q.head,q.text,q.sub].filter(Boolean).join('. ');this.G.sound(q.urgent?'alarm':'order',null,q.urgent?.5:1);}
  endBig(){if(this.bigT>0){this.bigT=0;$('order').hidden=true;document.body.classList.remove('ord');}}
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
    if(this.bigT>0){const B=this.big,o=this.bigO,F=ICONS[o.icon]||ICONS[o.at?'go':'warn'],f=F[Math.floor(this.T*5)%F.length].split('\n');this.pic.forEach((c,i)=>c.text=f[i]);$('order').classList.toggle('boss',!$('bossW').hidden);if(B.t<this.typed&&B.t>.3)G.sound('key');B.tick(dt);this.bigT-=dt;
      if(this.bigT<=.2)$('order').className=$('order').className.replace('on','off');if(this.bigT<=0){this.bigT=.001;this.endBig();this.fresh=this.dirty=true;}}
    if(this.doneT>0&&(this.doneT-=dt)<=0)this.dirty=true;
    if(this.sideT>0&&(this.sideT-=dt)<=0){this.dirty=true;if(!this.side?.on)this.side=null;}
    const blink=Math.floor(this.T*2)%2;if(q?.left<10&&on&&blink!==this.bl)this.dirty=true;this.bl=blink;
    const show=q&&!(this.bigT>0)&&(on||this.doneT>0||G.state!=='over'&&(this.side||this.meter)),e=$('goal');if(e.hidden===!!show)e.hidden=!show;if(show){if(this.dirty)this.panel(q);this.small.tick(dt);}
    this.markers(on?q:null);this.floor(on?q:null,dt);}
  panel(q){this.dirty=false;const touch=document.body.classList.contains('touch'),u=touch||innerWidth<700?6:8,z=1.5,max=Math.floor(Math.min(330,innerWidth*(innerWidth<innerHeight?.54:.29))/u),L=wrap(q.text.toUpperCase(),Math.floor((max-2)/z)),late=q.on&&q.left<10&&!q.survive,lv=q.urgent||late?4:2;
    const tag=q.state==='done'?' DONE ':q.state==='failed'?' FAILED ':' ORDERS ',I=[{x:1,y:.3,text:tag,inv:true,lv:q.state==='failed'?4:lv}];let y=1.6;const quick=this.fresh;
    L.forEach((s,i)=>{I.push({x:1,y,text:s,s:z,lv:q.urgent?4:3,cps:quick?.012:0,at:i*.12});y+=z;});
    // phones have room for two lines of text only, so the count moves up beside the heading
    const t=[touch&&q.count,q.time&&q.on&&clock(Math.max(0,q.left))].filter(Boolean).join('  ');if(t)I.push({x:Math.max(tag.length+3,max-t.length-1),y:.3,text:t,lv:late?(this.bl?4:3):3});
    const C=touch?[]:q.count?wrap(q.count,max-2):q.sub?wrap(q.sub,max-2):[];for(const s of C){I.push({x:1,y:y+.1,text:s,lv:2});y+=1;}
    if(!touch&&q.progress!==undefined&&q.progress!==null){const n=max-4,f=Math.round(clamp(q.progress,0,1)*n);I.push({x:1,y:y+.1,text:'['+' '.repeat(n)+']',lv:1},{x:2,y:y+.1,text:'#'.repeat(f),lv},{x:2+f,y:y+.1,text:'.'.repeat(n-f),lv:1});y+=1;}
    const M=this.meter,B=this.side;if(M&&M.n>=0){const v=M.n+'%',n=Math.max(4,max-M.text.length-v.length-6),f=Math.round(M.n/100*n),l=M.n<30?4:3;y+=.25;I.push({x:1,y,text:M.text,lv:2},{x:M.text.length+2,y,text:'#'.repeat(f),lv:l},{x:M.text.length+2+f,y,text:'.'.repeat(n-f),lv:1},{x:max-1-v.length,y,text:v,lv:l});y+=1;}
    if(B){const st=B.state,l=st==='failed'?4:st==='done'?3:2,x=st==='failed'?'lost':st==='done'?'done':[B.count,B.time&&clock(Math.max(0,B.left))].filter(Boolean).join(' ');y+=.25;wrap('Bonus: '+B.text+(x?' ('+x+')':''),max-2).forEach(s=>{I.push({x:1,y,text:s,lv:l});y+=1;});}
    $('hud').style.setProperty('--oh',Math.round(18+(y+.4)*u*2+8)+'px');
    this.small.size(max,y+.4,u);this.small.show(I,quick);this.fresh=false;if(quick&&q.big===false)$('orderT').textContent=q.text;}
  markers(q){const box=$('marks'),G=this.G,p=G.player,L=q?list(q.at).map(spot).filter(Boolean):[];if(L.length>1){L.sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z));L.length=Math.min(L.length,MARKS);}
    while(box.children.length<L.length){const e=document.createElement('div');e.append(document.createElement('b'),document.createElement('span'));box.append(e);}
    for(let i=0;i<box.children.length;i++){const e=box.children[i],s=L[i];if(e.hidden!==!s)e.hidden=!s;if(!s)continue;v.set(s.x,s.y+s.up,s.z).project(G.cam);const back=v.z>1;let x=back?-v.x:v.x,y=back?-v.y:v.y;const far=back||Math.abs(x)>.9||Math.abs(y)>.8;
      if(far){const a=innerWidth/innerHeight;if(back&&Math.abs(y)<.4)y=-.4;const m=Math.max(Math.abs(x)/.86,Math.abs(y)/.6,.001);if(back||m>1){x/=m;y/=m;}e.style.setProperty('--a',Math.atan2(x*a,y)+'rad');}
      const c=(far?'far':'')+(q.urgent?' hot':'');if(e.className!==c)e.className=c;e.style.transform=`translate(${(x*.5+.5)*innerWidth|0}px,${(.5-y*.5)*innerHeight|0}px)`;
      const d=(q.label&&!i?q.label.toUpperCase()+'\n':'')+Math.round(Math.hypot(s.x-p.x,s.y-p.y,s.z-p.z))+' M',t=e.lastChild;if(t.textContent!==d)t.textContent=d;}}
  floor(q,dt){const U=this.trail.material.uniforms,s=q&&list(q.at).map(spot).find(a=>a&&!a.body),on=s&&(q.reach||q.at)&&this.G.world.roomAt?.(s.x,s.z);
    this.trail.count=q?this.path:0;U.t.value=this.T;U.k.value=Math.min(1,U.k.value+dt*2);if(!this.path)U.k.value=0;
    for(const m of[this.ring,this.beam]){m.count=on?1:0;if(!on)continue;m.material.uniforms.t.value=this.T;m.material.uniforms.k.value=1;const r=q.reach?clamp(q.reach/1.7,.6,2.4):1;o3.position.set(s.x,this.G.world.ground(s.x,s.z,.1,s.y+.3)+.04,s.z);o3.rotation.set(0,0,0);o3.scale.set(r,1,r);o3.updateMatrix();o3.scale.setScalar(1);m.setMatrixAt(0,o3.matrix);m.instanceMatrix.needsUpdate=true;}}
}
