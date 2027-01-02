// Plays the labyrinth from start to finish without drawing. node mazebot.mjs [traps, such as lift,lock] [easy|normal|hard] [god]
import {open,film,chunk,qual} from './h.mjs';const[,,tr='lift,lamp',diff='normal',god]=process.argv;const p=await open({q:qual});
await p.evaluate(async({tr,diff,god})=>{const G=game;G.opt.diff=diff;await(await import('/js/missions/index.js')).loadMission('maze',G);G.begin("maze",0,{free:true,threat:3});if(window.CP)0;G.pause=()=>{};const order=tr.split(',');window.B={t:0,log:[],n:0,cpu:0,max:0,deaths:0,acts:{},spr:0};
 const say=G.say.bind(G),L=s=>{const P=G.player;B.log.push(Math.round(B.t)+'s '+s+' | hp '+Math.round(P.hp)+' at '+P.x.toFixed(0)+','+P.z.toFixed(0)+' live '+G.enemies.length);};G.say=t=>{L(t);say(t);};
 window.step=()=>{const P=G.player,W=G.world,M=W.maze,m=G.mission,S=m.S,T=m.T,K=G.keys,b=m.boss;for(const k in K)K[k]=false;if(god)P.hp=P.max;
  if(G.state==='over'){if(G.won){B.end=true;return;}B.deaths++;L('DIED cp '+G.cp);G.begin('maze',G.cp,G.op);return;}
  const d=(x,z)=>Math.hypot(P.x-x,P.z-z),sees=q=>W.sees({x:P.x,z:P.z},1.7,q,q.y)||(()=>{const X=q.x-P.x,Y=q.y-1.7,Z=q.z-P.z,l=Math.hypot(X,Y,Z);return W.ray(P.x,1.7,P.z,X/l,Y/l,Z/l,l+.5).c?.prop===q;})();
  if(b&&b.act!==B.la&&b.alive){B.la=b.act;B.acts[b.act]=(B.acts[b.act]||0)+1;}
  let go=null;if(S.ph==='dark')go=[M.cSwitch.x,M.cSwitch.z-.9];
  else if(S.ph==='hunt'&&b?.alive){const k=order.find(k=>!S.used.includes(k));
   if(k==='lift'){const e=Math.hypot(b.x-M.freight.x,b.z-M.freight.z),a=B.t*.25;go=[M.freight.x+4.6*Math.sign(M.freight.x-b.x||1),M.freight.z+4.4*Math.sign(M.freight.z-b.z||1)];if(e<3.6&&d(M.freight.x,M.freight.z)>3&&b.y<1){const q=M.clamps.find(sees);if(q)W.hurt(q,99);else B.blind=(B.blind||0)+1;}}
   if(k==='lamp'){const t=T.lamp;if(t.state==='off')go=[M.cLamp.x,M.cLamp.z];else if(t.state==='armed'||t.state==='charge'){go=d(M.lamp.x,M.lamp.z)<9.6?[-16.5,0]:null;if(t.state==='armed'&&d(M.lamp.x,M.lamp.z)>9&&Math.hypot(b.x-M.lamp.x,b.z-M.lamp.z)<12.5){const q=M.fuses.find(sees);if(q)W.hurt(q,99);else{B.blind=(B.blind||0)+1;go=[M.cLamp.x,M.cLamp.z];}}}}
   if(k==='lock'){const t=T.lock;if(t.state==='off')go=[M.cBay.x,M.cBay.z];else if(t.state==='siren')go=[10,16];}
   if(!go&&b&&Math.hypot(b.x-P.x,b.z-P.z)<6)go=[P.x-(b.x-P.x),P.z-(b.z-P.z)];}
  const low=P.hp<55?G.pick.filter(q=>q.t==='hp').sort((a,c)=>d(a.x,a.z)-d(c.x,c.z))[0]:null;if(low&&S.ph!=='dark')go=[low.x,low.z];
  let e=null,bd=1e9;for(const q of G.enemies)if(q.alive&&!q.boss){const r=d(q.x,q.z);if(r<bd&&r<24&&W.sees(P,P.y+1.4,q,q.cy)){bd=r;e=q;}}if(!go&&S.ph==='lull'&&!e){const q=G.enemies.find(q=>q.alive&&!q.boss);if(q)go=[q.x,q.z];}
  let tg=e?[e.x,e.cy,e.z]:b?.alive&&!b.hidden&&S.ph==='hunt'&&b.hs&&b.hsOk?(h=>h&&[h.p.x,h.p.y,h.p.z])(b.hs.find(h=>h.part?.k==='leg'&&h.part.hp>0&&W.sees(P,1.5,h.p,h.p.y))):null,mx=0,mz=0;
  if(go&&d(...go)>.5){const f=W.flow;W.flow=window.F2||(window.F2=new Int32Array(f.length));W.flood(...go);const o=W.toward(P.x,P.z,{});W.flow=f;mx=o.x;mz=o.z;if(!mx&&!mz){mx=go[0]-P.x;mz=go[1]-P.z;}}else if(e){const s=Math.sin(B.t*.9)>0?1:-1;mx=-(e.z-P.z)/bd*s;mz=(e.x-P.x)/bd*s;}
  if(tg){const c=G.cam.position,x=tg[0]-c.x,y=tg[1]-c.y,z=tg[2]-c.z;P.yaw=Math.atan2(x,z);P.pitch=Math.atan2(y,Math.hypot(x,z));G.I.fire=(B.n%50)<40;if(Math.random()<.01)G.dive();}else{G.I.fire=false;if(mx||mz)P.yaw=Math.atan2(mx,mz);}
  const s=Math.sin(P.yaw),c=Math.cos(P.yaw),f=mx*s+mz*c,r=-mx*c+mz*s;if(f>.35)K.KeyW=1;if(f<-.35)K.KeyS=1;if(r>.35)K.KeyD=1;if(r<-.35)K.KeyA=1;
  if(S.ph!==B.ph){B.ph=S.ph;L('-- '+S.ph);}const t0=performance.now();G.tick(1/30);const q=performance.now()-t0;B.cpu+=q;B.n++;B.max=Math.max(B.max,q);B.t+=1/30;};},{tr,diff,god});
for(let i=0;i<13500/chunk;i++){const r=await p.evaluate(n=>{for(let i=0;i<n&&!B.end;i++)step();return B.end||B.deaths>5;},chunk);await film(p);if(r||p.errs.some(e=>/PAGE/.test(e)))break;}
console.log(await p.evaluate(()=>{const b=game.mission.boss;return B.log.join('\n')+'\nend '+B.end+' t '+Math.round(B.t)+' deaths '+B.deaths+' acts '+JSON.stringify(B.acts)+' legs '+game.stats.legs+' blind '+B.blind+' cpu '+(B.cpu/B.n).toFixed(2)+' max '+B.max.toFixed(0)+' props '+game.world.props.length+' '+JSON.stringify(b&&[b.act,b.x,b.y,b.z,b.hold])+game.state+' at '+game.player.x.toFixed(1)+','+game.player.z.toFixed(1)+' '+S_();function S_(){return game.mission.S.ph;}}));
console.log([...new Set(p.errs.filter(e=>!/ReadPixels|ERR_FAILED/.test(e)))].slice(0,5).join('\n'));await p.done();
