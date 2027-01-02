// Squads: a marked leader, robots that hold cover and fire, others that go round the side,
// grenades for a player who sits still, and panic when the leader falls.
import {clamp,rnd,pick,damp} from './util.js';
import {knock} from './combat.js';
const ABLE=/trooper|hunter|reaper/;
export class Squads{
  constructor(G){this.G=G;this.t=1;this.L=[];this.q=[];this.cx=0;this.cz=0;this.camp=0;this.nt=6;this.told=false;}
  release(e){e.ord=null;e.hold=false;const i=this.q.indexOf(e);if(i>=0)this.q.splice(i,1);}
  ok(e){return e.alive&&!e.void&&!e.out&&!e.com&&!e.held&&!(e.hack>0)&&!(e.groove>0)&&!e.crawl&&!(e.panic>0);}
  update(dt){const G=this.G,p=G.player;
    if(Math.hypot(p.x-this.cx,p.z-this.cz)>3.2){this.cx=p.x;this.cz=p.z;this.camp=0;}else this.camp+=dt;this.nt-=dt;
    const e=this.q.shift();if(e&&this.ok2(e))this.route(e); // one route a frame keeps this cheap
    if((this.t-=dt)>0)return;this.t=.5;
    for(let i=this.L.length-1;i>=0;i--){const s=this.L[i];s.m=s.m.filter(x=>x.sq===s&&this.ok(x));if(!s.lead.alive||!s.m.length){for(const x of s.m)x.sq=null;this.L.splice(i,1);continue;}
      if((s.t-=.5)<=0){s.t=rnd(6,9);this.plan(s);}for(const x of[s.lead,...s.m])if(!x.ord&&(x.ordT-=.5)<=0)this.give(x,x.role);}
    const free=G.enemies.filter(x=>x.state==='fight'&&!x.sq&&!x.boss&&!x.drop&&!x.disarmed&&ABLE.test(x.n)&&this.ok(x));
    if(this.L.length<3&&free.length>3){const lead=free.find(x=>x.n==='hunter')||free.find(x=>x.n==='trooper');if(lead){const m=free.filter(x=>x!==lead&&Math.hypot(x.x-lead.x,x.z-lead.z)<18).sort((a,b)=>Math.hypot(a.x-lead.x,a.z-lead.z)-Math.hypot(b.x-lead.x,b.z-lead.z)).slice(0,4);
      if(m.length>2){const s={lead,m,t:0};for(const x of[lead,...m]){x.sq=s;x.ordT=0;}lead.lead=true;lead.hp*=1.7;lead.max*=1.7;lead.r.root.scale.multiplyScalar(1.1);this.L.push(s);if(!this.told&&G.state==='play'&&!G.boss){this.told=true;G.say('Scrap the red squad leader and its squad will panic');}}}}
    // someone hiding in one place gets a grenade
    if(this.camp>4.5&&this.nt<=0&&p.alive){const c=G.enemies.filter(x=>/trooper|hunter/.test(x.n)&&x.state==='fight'&&!x.disarmed&&this.ok(x)&&!(x.down>0)&&!(x.stun>0)).filter(x=>{const d=Math.hypot(x.x-p.x,x.z-p.z);return d>6&&d<19;});if(c.length){this.nt=rnd(6,10)/G.diff.agg;this.lob(pick(c));}}}
  lob(e){const G=this.G,p=G.player,T=1.05,a=rnd(6.28),r=rnd(.3,1.4),dx=p.x+Math.sin(a)*r-e.x,dz=p.z+Math.cos(a)*r-e.z;G.nade(e.x,e.y+1.7,e.z,dx/T,(p.y+.2-e.y-1.7)/T+7.5*T,dz/T,true);e.swing=1;e.rec=1;G.sound('nadeThrow',e);}
  plan(s){const m=[...s.m].sort(()=>Math.random()-.5);s.lead.role='cover';let sd=pick([-1,1]);m.forEach((x,i)=>{x.role=x.n==='reaper'||i%2?'flank':'cover';if(x.role==='flank'){x.fside=sd;sd=-sd;}if(!x.ord)x.ordT=rnd(.5);});}
  give(x,k){x.ordT=rnd(1.5,3);x.ask=k;if(!this.q.includes(x))this.q.push(x);}
  ok2(e){return e.alive&&!e.held&&!e.com&&!(e.down>0);}
  route(e){const G=this.G,W=G.world,p=G.player,k=e.ask,T=[];
    if(k==='cover'){for(let i=0;i<18;i++){const a=rnd(6.28),r=rnd(1.5,9.5),x=e.x+Math.sin(a)*r,z=e.z+Math.cos(a)*r,d=Math.hypot(x-p.x,z-p.z);if(!W.free(x,z)||d<6||d>20||!W.roomAt(x,z))continue;const q={x,z};if(W.sees(q,.7,p,p.y+1.35))continue;if(G.enemies.some(o=>o!==e&&o.ord?.k==='cover'&&Math.hypot(o.ord.x-x,o.ord.z-z)<1.3))continue;
        T.push([r+Math.abs(d-11)*.5-(W.sees(q,1.75,p,p.y+1.35)?4:0),x,z]);}}
    else if(k==='flank'){const b=Math.atan2(e.x-p.x,e.z-p.z);for(let i=0;i<10;i++){const a=b+(e.fside||1)*rnd(1.5,2.7),r=rnd(5.5,9),x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r;if(W.free(x,z)&&W.roomAt(x,z)===W.roomAt(p.x,p.z))T.push([i,x,z]);}}
    else{const b=Math.atan2(e.x-p.x,e.z-p.z);for(let i=0;i<14;i++){const a=b+rnd(-1.5,1.5),r=rnd(6,13),x=e.x+Math.sin(a)*r,z=e.z+Math.cos(a)*r;if(W.free(x,z)&&W.roomAt(x,z))T.push([-Math.hypot(x-p.x,z-p.z),x,z]);}}
    T.sort((a,b)=>a[0]-b[0]);for(const[,x,z]of T.slice(0,2)){const P=W.path(e.x,e.z,x,z,k==='flank'?p:null,4.5);if(P){e.ord={k,x,z,P,i:0,t:0,st:'go',n:0};return;}}
    e.ord=null;}
  panic(e){e.panic=rnd(3,4.6);e.sq=null;this.release(e);e.ask='flee';this.q.unshift(e);e.wind=e.shots=0;}
  fallen(e){if(!e.lead)return;this.G.sound('leaderDown',e);const s=e.sq;e.lead=false;if(!s)return;const n=s.m.filter(x=>this.ok(x));for(const x of n){this.panic(x);this.G.dly.push({t:rnd(.05,.5),f:()=>x.alive&&this.G.sound('whoa',x)});}this.L=this.L.filter(x=>x!==s);if(n.length&&!this.G.boss?.alive)this.G.say('Squad leader down');}
  // movement for a robot with orders; returns null when it should fight as usual
  steer(e,dt,d,o){const G=this.G,W=G.world,p=G.player,q=e.ord;
    if(e.panic>0){e.panic-=dt;e.flail=true;e.hold=true;if(Math.random()<dt*1.6&&!e.disarmed)G.wild(e,e.yaw+rnd(-1.4,1.4));if(Math.random()<dt*.16)knock(e,e.vx,e.vz,10);
      if(e.panic<=0){e.flail=false;e.hold=false;e.ord=null;e.ordT=rnd(1,3);return null;}if(!q||q.st!=='go'){if(!this.q.includes(e)){e.ask='flee';this.q.push(e);}const l=d||1;o.x=(e.x-p.x)/l;o.z=(e.z-p.z)/l;return o;}}
    if(!q)return null;q.t+=dt;
    if(q.st==='go'){const w=q.P[q.i];if(!w||q.t>9){if(q.k==='cover'&&q.t<=9){q.st='hide';q.t=0;q.d=rnd(.5,1.1);}else{this.end(e);return null;}o.x=o.z=0;return o;}
      const x=w[0]-e.x,z=w[1]-e.z,l=Math.hypot(x,z);if(l<.45)q.i++;o.x=x/(l||1);o.z=z/(l||1);e.hold=q.k==='flank'&&d>6.5;
      if(q.k!=='flee'&&d<(q.k==='flank'?5.5:4)&&e.los){this.end(e);return null;}return o;}
    o.x=o.z=0;if(d<4.5&&e.los){this.end(e);return null;}
    if(q.st==='hide'){e.hold=true;e.crT=1.35;if(q.t>q.d){if(q.n++>3){this.end(e);return null;}q.st='peek';q.t=0;q.s=0;e.cd=Math.min(e.cd,.12);}}
    else{e.hold=false;e.crT=0;if(e.shots>0||e.wind>0)q.s=1;if(q.s&&!(e.shots>0)&&!(e.wind>0)||q.t>2.6){q.t=0;q.d=rnd(.8,1.7);if(Math.hypot(e.x-q.x,e.z-q.z)>.6){q.P=[[q.x,q.z]];q.i=0;q.st='go';}else q.st='hide';}
      else if(!e.los&&q.t>.35){W.toward(e.x,e.z,o);}}
    return o;}
  end(e){e.ord=null;e.hold=false;e.crT=0;e.ordT=rnd(2,4);}
}
