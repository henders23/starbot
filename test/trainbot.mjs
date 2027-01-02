// Plays the runaway train by itself, without drawing. node trainbot.mjs [easy|normal|hard] [checkpoint] [seconds] [cut: 1 or 0]
import {open,film,chunk,qual} from './h.mjs';const[diff='normal',cp=0,lim=900,cut=1]=process.argv.slice(2);const p=await open({q:qual});
await p.evaluate(async({diff,cp,cut})=>{const G=game;G.opt.diff=diff;await G.play('train');if(cp)G.begin('train',cp);G.pause=()=>{};
 window.B={t:0,n:0,cpu:0,max:0,log:[],deaths:0,cars:{},peak:0,hurt:{}};const say=G.say.bind(G);G.say=t=>{B.log.push(`${B.t.toFixed(0)}s x${G.player.x.toFixed(0)} hp${G.player.hp|0} en${G.enemies.length} ${t}`);say(t);};
 let lastO='';window.step=()=>{const P=G.player,W=G.world,K=G.keys,M=G.mission,S=M.S;for(const k in K)K[k]=false;G.I.fire=false;
  if(G.state==='perk'){G.take(0);return;}if(G.state==='over'){if(G.won){B.end=true;return;}B.deaths++;B.log.push(`${B.t.toFixed(0)}s DIED x${P.x.toFixed(0)} car ${S.car} cp ${G.cp} by ${JSON.stringify(B.hurt)}`);B.hurt={};G.begin('train',G.cp);return;}
  const c=S.car;B.cars[c]=(B.cars[c]||0)+1/30;const o=G.orders.cur?.o||G.orders.cur||{},ot=(o.text||'')+'';if(ot!==lastO){lastO=ot;B.log.push(`${B.t.toFixed(0)}s    order: ${ot}`);}
  const see=(x,y,z)=>W.sees(P,P.y+1.4,{x,z},y);let tgt=null,bd=1e9;
  const kill=S.cutter?.in&&!S.cutter.dead?S.cutter.eng.filter(e=>e.alive):S.armed||+cut&&G.space.targets.some(t=>t.n==='Coupling'&&t.alive&&!t.off&&Math.abs(t.x-P.x)<14)?G.space.targets.filter(t=>t.n==='Coupling'&&t.alive&&!t.off&&Math.abs(t.x-P.x)<20):c===8?W.regs.filter(r=>r.alive):[];
  for(const e of G.enemies)if(e.alive&&!e.out){const d=Math.hypot(e.x-P.x,e.z-P.z);if(d<bd&&d<30&&(d<7||!kill.length)&&see(e.x,e.cy,e.z)){bd=d;tgt=[e.x,e.cy,e.z];if(e.hs){const h=e.hs.find(h=>h.r&&(h.part==='core'||h.part?.hp>0));if(h&&e.boss)tgt=[h.p.x,h.p.y,h.p.z];}}}
  if(!tgt)for(const t of kill){const d=Math.hypot(t.x-P.x,t.z-P.z);if(d<bd){bd=d;tgt=[t.x,t.y,t.z];}}
  const foe=G.enemies.filter(e=>e.alive&&!e.out&&e.x>P.x-4&&e.x<P.x+26).length;
  let gx=P.x+6,gz=Math.sin(B.t*.5)*3;if(S.ph==='run')gx=262,gz=Math.sin(B.t*3);else if(kill.length){gx=c===8?kill[0].x-5:P.x;gz=c===8?kill[0].z*.5:Math.sin(B.t)*3;if(c<8&&bd>12&&kill[0])gx=kill[0].x;}else if(c===9&&G.boss)gx=286,gz=Math.sin(B.t*.8)*4;else if(foe>2)gx=P.x+Math.sin(B.t*.7);
  let pk=null,pd=14;for(const q of G.pick){const d=Math.hypot(q.x-P.x,q.z-P.z);if((q.t==='gun'||q.t==='hp'&&P.hp<70||q.t==='ammo')&&d<pd&&q.x>P.x-8&&S.ph!=='run'){pd=d;pk=q;}}if(pk&&pk===B.pk)B.pt++;else{B.pk=pk;B.pt=0;}if(pk&&B.pt<150){gx=pk.x;gz=pk.z;}
  // stuck behind a crate: go round it
  B.sx??=P.x;B.st=(B.st||0)+1;if(B.st>45){if(Math.abs(P.x-B.sx)<.7&&Math.abs(gx-P.x)>1.5)B.side=(B.side?-B.side:1),B.su=50;B.sx=P.x;B.st=0;}if(B.su>0){B.su--;gz=B.side*4.6;if(B.su>30)gx=P.x-3;}
  const b=G.boss;if(c===9&&b?.alive){if(b.act==='punch'&&b.pz!==undefined)gz=b.pz>0?b.pz-3.4:b.pz+3.4,gx=P.x;if(b.act==='swing'&&b.at>1.15&&b.at<1.6&&Math.random()<.3)G.dive();}
  let mx=gx-P.x,mz=gz-P.z;const l=Math.hypot(mx,mz)||1;mx/=l;mz/=l;
  if(tgt){const q=G.cam.position,dx=tgt[0]-q.x,dy=tgt[1]-q.y,dz=tgt[2]-q.z;P.yaw=Math.atan2(dx,dz)+Math.sin(B.t*3)*.02;P.pitch=Math.atan2(dy,Math.hypot(dx,dz));G.I.fire=true;if(bd<4&&Math.random()<.05)G.I.shock=true;if(Math.random()<.004)G.I.nade=true;
   const has=i=>P.own[i]&&P.ammo[i].m+P.ammo[i].r>0;B.gt=(B.gt||0)-1;if(B.gt<0||!has(P.gun)){B.gt=90;const L=P.own.map((_,i)=>i).filter(i=>has(i)&&!(bd<7&&i===3)&&i<6);if(L.length)P.swap(L[Math.random()*L.length|0]);else B.dry=(B.dry||0)+1;}}else P.yaw=Math.atan2(mx,mz);
  const s=Math.sin(P.yaw),cs=Math.cos(P.yaw),f=mx*s+mz*cs,r=-mx*cs+mz*s;if(f>.35)K.KeyW=1;if(f<-.35)K.KeyS=1;if(r>.35)K.KeyD=1;if(r<-.35)K.KeyA=1;
  if(M.beam&&M.beam()<.42&&Math.random()<.5)G.dive();
  const h0=P.hp,t0=performance.now();G.tick(1/30);const d=performance.now()-t0;if(P.hp<h0-.5)B.hurt[c]=Math.round((B.hurt[c]||0)+h0-P.hp);B.cpu+=d;B.n++;if(d>400)B.log.push(`SLOW ${d|0} ms at ${B.t.toFixed(1)}s x${P.x.toFixed(0)}`);B.max=Math.max(B.max,d);B.peak=Math.max(B.peak,G.enemies.length);B.t+=1/30;
  for(const e of G.enemies)if(!isFinite(e.x+e.y+e.z)&&!B.bad){B.bad=1;B.log.push('BAD '+e.n+' '+e.state);}};},{diff,cp:+cp,cut:+cut});
let hung=0;for(let i=0;i<lim*30/chunk;i++){const r=await p.evaluate(n=>{for(let i=0;i<n&&!B.end;i++)step();const P=game.player;return{t:B.t|0,x:+P.x.toFixed(1),z:+P.z.toFixed(1),hp:P.hp|0,end:B.end};},chunk);await film(p);if(r.end||p.errs.some(e=>/PAGE/.test(e)))break;if(r.x===hung&&i>20)console.log('still',JSON.stringify(r));hung=r.x;}
console.log(await p.evaluate(()=>B.log.join('\n')+`\n-- end ${!!B.end} t ${B.t|0} deaths ${B.deaths} x ${game.player.x.toFixed(1)},${game.player.z.toFixed(1)} peak ${B.peak} dry ${B.dry|0} cpu ${(B.cpu/B.n).toFixed(2)} max ${B.max|0} hurt ${JSON.stringify(B.hurt)} cars ${JSON.stringify(Object.fromEntries(Object.entries(B.cars).map(([k,v])=>[k,v|0])))} stats ${JSON.stringify(game.stats)}`));
console.log([...new Set(p.errs.filter(e=>!/ReadPixels|ERR_FAILED/.test(e)))].slice(0,5).join('\n---\n'));await p.done();
