// Plays the bank heist by itself without drawing. node heist.mjs [easy|normal|hard] [checkpoint] [seconds] [god]
import {open,film,chunk,qual} from './h.mjs';const[,,diff='normal',cp=0,lim=420,god]=process.argv;const p=await open({q:qual});
await p.evaluate(async({diff,cp,god})=>{const G=game;G.opt.diff=diff;G.pause=()=>{};await G.play('heist');if(cp)G.begin('heist',cp,G.op);G.player.mod.god=!!god;window.B={t:0,log:[],deaths:0,cpu:0,max:0,n:0,ph:{},peak:0};const L=s=>B.log.push(Math.round(B.t)+'s '+s+' | hp '+Math.round(G.player.hp)+' at '+[G.player.x,G.player.z].map(Math.round));
 const say=G.say.bind(G);G.say=t=>{L(t);say(t);};
 const walk=(x,z)=>{const P=G.player,W=G.world;if(!window.F2||F2.length!==W.flow.length||!window.fc||--window.fc<0){const f=W.flow;if(!window.F2||F2.length!==f.length)window.F2=new Int32Array(f.length);W.flow=F2;W.flood(x,z);W.flow=f;window.fc=8;}const f=W.flow;W.flow=F2;const o=W.toward(P.x,P.z,{});W.flow=f;return o;};
 window.step=()=>{const P=G.player,W=G.world,K=G.keys,M=G.mission,S=M.S,s=M.star;for(const k in K)K[k]=false;G.I.fire=false;if(G.state==='perk')return G.take(0);if(G.state==='over'){if(G.won){B.end=1;return;}B.deaths++;L('DIED '+S.ph);G.begin('heist',G.cp);G.player.mod.god=!!god;return;}
  if(S.ph!==B.lp){B.lp=S.ph;L('-- '+S.ph);}B.ph[S.ph]=(B.ph[S.ph]||0)+1/30;if(G.cin)return;
  const d=q=>Math.hypot(q.x-P.x,q.z-P.z);let e=null,bd=60;for(const q of G.enemies)if(q.alive&&q.state!=='idle'){const k=d(q);if(k<bd&&W.sees(P,P.y+1.4,q,q.cy)){bd=k;e=q;}}
  let t=e&&[e.x,e.cy,e.z],go=null;const a=G.orders.cur?.at,A=typeof a==='function'?a():Array.isArray(a)&&typeof a[0]==='number'?a:null;if(A)go=[A[0],A[2]];
  if(S.ph==='lock1'){const q=M.pins.find(q=>q.alive);if(q){go=[68,-9];if(d({x:66,z:-9})<5&&(!e||bd>6||B.t%3<1.6))t=[q.x,q.y,q.z];}}
  if(S.ph==='mint'&&S.plant?.alive){const q=S.plant;go=[q.x-1,q.z-3.5];if(d(q)<9&&(!e||bd>6||B.t%3<1.6))t=[q.x,q.y,q.z];}
  const loose=s.mode==='rest'||s.mode==='fly';if(loose&&(s.mode==='rest'||s.t>1))go=[s.x,s.z];
  if(s.mode==='held'){const w=S.wall&&!M.melt[S.wall].on&&M.melt[S.wall].o,k=w&&Math.hypot(w.x-P.x,w.z-P.z);if(w&&k<9){t=[w.x,2.2,w.z];if(s.t>.8&&Math.random()<.1)M.key('Space');}else if(e&&bd<13&&s.t>1&&Math.random()<.06)M.key('Space');}
  if(!go&&S.ph!=='lock2')go=e?(bd>9?[e.x,e.z]:null):(()=>{const q=G.enemies.find(q=>q.alive);return q?[q.x,q.z]:null;})();
  let mx=0,mz=0;if(go&&Math.hypot(go[0]-P.x,go[1]-P.z)>(loose?.2:1.1)){if(Math.hypot(go[0]-P.x,go[1]-P.z)<2){const l=Math.hypot(go[0]-P.x,go[1]-P.z);mx=(go[0]-P.x)/l;mz=(go[1]-P.z)/l;}else{const o=walk(...go);mx=o.x;mz=o.z;}}else if(e){const r=B.t%2.4<1.2?1:-1;mx=Math.cos(P.yaw)*r;mz=-Math.sin(P.yaw)*r;}
  if(d({x:B.lx??1e9,z:B.lz??0})<.02&&(mx||mz)){B.st=(B.st||0)+1;if(B.st>40){mx=Math.sin(B.t*3);mz=Math.cos(B.t*3);}if(B.st>70)B.st=0;}else B.st=Math.max(0,(B.st||0)-1);B.lx=P.x;B.lz=P.z;
  const C=G.cam.position;if(t){const dx=t[0]-C.x,dy=t[1]-C.y,dz=t[2]-C.z;P.yaw=Math.atan2(dx,dz);P.pitch=Math.atan2(dy,Math.hypot(dx,dz));G.I.fire=true;}else if(mx||mz)P.yaw=Math.atan2(mx,mz);
  const sn=Math.sin(P.yaw),c=Math.cos(P.yaw),f=mx*sn+mz*c,r=-mx*c+mz*sn;if(f>.3)K.KeyW=1;if(f<-.3)K.KeyS=1;if(r>.3)K.KeyD=1;if(r<-.3)K.KeyA=1;
  if(P.ammo[P.gun].m+P.ammo[P.gun].r<=0||B.t%9<.03){const g=[2,5,1,0,3].filter(g=>P.own[g]&&P.ammo[g].m+P.ammo[g].r>0);P.swap(g[Math.floor(Math.random()*g.length)]??0);}if(e&&s.mode!=='held'&&Math.random()<(P.hp<60?.03:.01))G.dive();if(e&&bd<4&&Math.random()<.05)G.I.shock=true;if(e&&Math.random()<.006)G.I.nade=true;if(e&&P.focus>.5&&Math.random()<.01&&!G.slowOn)G.toggleSlow();};
 window.run=n=>{const R=G.g.render.bind(G.g);for(let i=0;i<n&&!B.end;i++){const a=performance.now();G.tick(1/30);G.tickDraw?.();G.present(0,0);const c=performance.now()-a;B.cpu+=c;B.max=Math.max(B.max,c);B.n++;B.t+=1/30;B.peak=Math.max(B.peak,G.enemies.length);step();}return{t:B.t,end:B.end,ph:G.mission.S.ph,log:B.log.splice(0)};};
},{diff,cp:+cp,god});
const t0=Date.now();let r;for(let t=0;t<lim;t+=chunk/30){r=await p.evaluate(n=>run(n),chunk);await film(p);for(const l of r.log)console.log(l);if(r.end||Date.now()-t0>(+process.env.WALL||100)*1e3)break;}
console.log(r.end?'WON':'NOT FINISHED',await p.evaluate(()=>JSON.stringify({t:Math.round(B.t),deaths:B.deaths,cpu:+(B.cpu/B.n).toFixed(2),max:Math.round(B.max),peak:B.peak,ph:Object.fromEntries(Object.entries(B.ph).map(([k,v])=>[k,Math.round(v)])),stats:game.stats,at:[game.player.x,game.player.z],star:[game.mission.star.mode,game.mission.star.x,game.mission.star.z],foes:game.enemies.map(e=>[e.n,Math.round(e.x),Math.round(e.z),e.alive])})));
console.log([...new Set(p.errs)].filter(e=>!/ReadPixels|ERR_FAILED/.test(e)).slice(0,6).join('\n'));await p.done();
