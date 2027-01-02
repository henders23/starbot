// How long a player who does nothing at the start stays alive, for every mission; under 10 seconds fails. node calm.mjs [part, such as 1/3] [mission,mission]
import {open} from './h.mjs';const[,,part='1/1',only]=process.argv,[a,b]=part.split('/').map(Number);const p=await open({q:'low'});let bad=0;
const ids=(only?only.split(','):await p.evaluate(async()=>(await import('/js/missions/index.js')).QUICK.map(m=>m.id))).filter((_,i)=>i%b===a-1);
for(const id of ids){const r=await p.evaluate(async id=>{const G=game;G.pause=()=>{};await G.play(id);let n=0;while(G.state==='play'&&n<1200){G.tick(1/30);n++;}return[G.state,+(n/30).toFixed(1),Math.round(G.player.hp)];},id);const ok=r[1]>=10;if(!ok)bad++;console.log(ok?'ok  ':'FAIL',id,...r);}
process.exit(bad?1:0);
