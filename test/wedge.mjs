// Can the player get stuck against the hull in Wreck the warship? Drops the player all over the ship after the first lock breaks and tries to fly off. node wedge.mjs
import {open} from './h.mjs';const p=await open({q:'low'});
console.log(JSON.stringify(await p.evaluate(async()=>{const G=game;G.opt.diff='easy';G.pause=()=>{};await G.play('wreck');G.begin('wreck',1);const P=G.player,S=()=>G.mission.S;P.mod.god=true;for(let i=0;i<60;i++)G.tick(1/30);
  const L=G.mission.T.filter(t=>t.alive&&t.o.kind==='lock'),at=L.map(t=>[t.x,t.y,t.z].map(Math.round));const k=L.find(t=>t.y>20)||L[0];k.kill(0,0,0,true);for(let i=0;i<150;i++)G.tick(1/30);for(const e of G.enemies)e.alive=false;G.enemies.length=0;
  const out=[],base=[[69,-17,76],[-1,-9,72],[-30,-12,125],[82,11,17],[-42,51,-5],[k.x,k.y,k.z],...L.filter(t=>t!==k).map(t=>[t.x,t.y,t.z])];let n=0;const t0=performance.now();
  for(const b of base)for(let j=0;j<12;j++){if(performance.now()-t0>70000)break;n++;const w=j?1:0,s=[b[0]+w*(Math.random()-.5)*16,b[1]+w*(Math.random()-.5)*10,b[2]+w*(Math.random()-.5)*16];let best=0;
    for(const[yaw,pitch]of[[0,0],[1.57,0],[3.14,0],[-1.57,0],[0,1.2],[0,-1.2]]){P.x=s[0];P.y=s[1];P.z=s[2];P.vx=P.vy=P.vz=0;P.yaw=yaw;P.pitch=pitch;for(const q in G.keys)G.keys[q]=false;G.keys.KeyW=true;for(let i=0;i<60;i++){G.tick(1/30);G.enemies.length=0;}best=Math.max(best,Math.hypot(P.x-s[0],P.y-s[1],P.z-s[2]));if(best>15)break;}
    if(best<15)out.push([s.map(Math.round),+best.toFixed(1)]);}
  return{phase:S().ph,lockKilled:[k.x,k.y,k.z].map(Math.round),at,tried:n,stuck:out};})));console.log(p.errs.filter(e=>!/ReadPixels|ERR_FAILED/.test(e)).slice(0,3));await p.done();
