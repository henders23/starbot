// Staged pictures of the runaway train. node train.mjs <low|medium|high> <folder> [shot names...]
import {open} from './h.mjs';import fs from 'fs';
const [q='low',out='/tmp/train',...want]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const p=await open({q,ctx:process.env.BIG?{viewport:{width:1280,height:720},deviceScaleFactor:2}:{}});
await p.evaluate(async()=>{game.opt.diff='easy';await game.play('train');game.pause=()=>{};Object.defineProperty(window,'P',{get:()=>game.player});window.hk=i=>game.space.targets.filter(t=>t.n==='Coupling').sort((a,b)=>a.x-b.x).slice(i*2,i*2+2).forEach(t=>{t.off=false;t.kill(0,0,0);});window.M=()=>game.mission;
  // n seconds with the player held still and alive
  window.run=(n,f)=>{for(let i=0;i<n*60;i++){if(P.alive)P.hp=100;f?.(i/60);game.tick(1/60);}game.draw(1/60);};
  window.to=(x,z=0,yaw=Math.PI/2,pitch=0)=>{P.x=x;P.z=z;P.y=0;P.yaw=yaw;P.pitch=pitch;};window.clear=()=>{for(const e of game.enemies)if(!e.boss)game.kill(e,0,0,0,'space');};});
const S={
  stn:()=>{game.begin("train",4);run(1);game.kill(game.boss,0,0,0,"shot");run(9);window.INF=()=>{const K=M().K,q=K.st;return q&&[K.at,q.visible,q.parent===K.g,q.position.x,K.hyper,M().S.ph,M().S.hit,M().S.bits?.length,M().S.bits?.[0].o.x]};to(262,0);run(.5);},
  stn2:()=>{hk(8);run(2.6);}, stn3:()=>run(1),stn4:()=>run(1),stn5:()=>run(1.2),
  gant2:()=>{game.begin('train');run(1);to(31.5,0);game.mission.S.g1=99;run(.5);clear();run(1);clear();to(32,2.5,Math.PI/2,.06);M().gantry(0);for(let i=0;i<400&&M().beam()>.16;i++){clear();game.tick(1/60);}game.draw(1/60);},
  cutw:()=>{game.begin('train',1);run(1);to(123,0);run(6);clear();run(3);clear();to(122,-4,.95,.02);run(.2);},
  perf:()=>{const o=[],R=game.g.r;R.info.autoReset=false;for(const[cp,x,t]of[[0,5,2],[0,63,1],[1,95,8],[2,181.5,2],[3,218,7],[3,246,2],[4,281,3]]){game.begin('train',cp);run(.5);to(x,0);run(t);R.info.reset();game.draw(1/60);o.push([x,R.info.render.calls,R.info.render.triangles]);}game.play('capture');run(1);R.info.reset();game.draw();o.push(['capture',R.info.render.calls,R.info.render.triangles]);window.INF=()=>o;},
  far:()=>{game.begin("train");run(1);to(63,0);run(1);to(65,0,-Math.PI/2,-.02);run(.2);clear();hk(1);run(1.1);},
  land:()=>run(.9),start:()=>{game.begin('train');run(3.2);},
  clamp:()=>{game.begin('train');run(1);to(33,0);run(2.5);to(34,2,-Math.PI/2,-.12);run(.3);},
  cut:()=>{const M0=game.mission;game.begin('train');run(1);to(33,0);run(2);to(37,0,-Math.PI/2,-.05);run(.2);hk(0);run(1.1);},
  cut2:()=>run(1.3),
  gantry:()=>{game.begin('train');run(1);to(38,1);run(.5);game.mission.gantry(0);run(2.45,()=>{});},
  fuel:()=>{game.begin('train');run(1);to(63,0);run(1.2);},
  blow:()=>{to(93,0);run(.4);to(97,0,-Math.PI/2,.02);run(.2);hk(2);run(1.3);},
  tunnel:()=>{game.begin('train',1);run(1);to(93,0);run(9.5);},
  swarm:()=>{to(99,0);run(5);},
  cutter:()=>{game.begin('train',1);run(1);to(123,0);run(9);to(128,-2,.45,.02);run(.4);},
  cutdie:()=>{for(const t of game.mission.S.cutter.eng)t.kill(0,0,0);run(1);},
  scrap:()=>{game.begin('train',2);run(2);to(154,0);run(.4);},
  mar:()=>{game.begin('train',2);run(.5);to(181.5,0);run(2.6);},
  jump:()=>{game.begin('train',3);run(.3);to(219,0);run(4.9);},
  hyper:()=>{run(2.4);},
  regs:()=>{game.begin('train',3);run(.3);to(219,0);run(8);to(243,0);run(1.5);},
  con:()=>{game.begin('train',4);run(4);to(281,0);run(.1);},
  con2:()=>{run(5);},
  end:()=>{game.boss.die?game.kill(game.boss,0,0,0,'shot'):0;run(6);},
  run:()=>{to(262,0,Math.PI/2,.03);run(1);},
  loose:()=>{hk(8);run(1.6);},
  smash:()=>run(2.3),smash2:()=>run(1.6),won:()=>run(4)};
for(const k of want.length?want:Object.keys(S)){const r=await p.evaluate(f=>{const t=performance.now();try{eval('('+f+')()');}catch(e){return e.stack;}const G=game,i=G.gfx?.r?.info||G.r?.info;return[(performance.now()-t)|0,'x',P.x|0,'hp',P.hp|0,'en',G.enemies.length,'car',G.mission?.S?.car,'ord',G.mission?.S?.ord,G.state,window.INF?.()];},S[k].toString());console.log(k,JSON.stringify(r));await p.screenshot({path:`${out}/${k}.png`});}
console.log([...new Set(p.errs.filter(e=>!/ReadPixels|ERR_FAILED/.test(e)))].slice(0,8).join('\n---\n'));await p.done();
