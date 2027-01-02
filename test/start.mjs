// Pictures of the start screen. node start.mjs [quality] [seconds,...] [width] [height]
import {open} from './h.mjs';const[,,q='medium',ts='1,2.3,2.9,3.5,5,8',W=1280,H=720]=process.argv;const p=await open({q,ctx:{viewport:{width:+W,height:+H}}});
await p.evaluate(async()=>{await game.start.shipP;game.start.close();game.start.first=true;game.start.open();window.at=0;});
for(const t of ts.split(',').map(Number)){const ms=await p.evaluate(t=>{const a=performance.now();let n=0;while(at<t){game.tick(1/60);at+=1/60;n++;}const d=(performance.now()-a)/n;game.draw();return d.toFixed(2)+' ms/tick '+JSON.stringify(game.g.stats);},t);await p.screenshot({path:`/tmp/s_${q}_${t}.png`});console.log(t,ms);}
console.log([...new Set(p.errs.filter(e=>!/ReadPixels|ERR_FAILED/.test(e)))].slice(0,5).join('\n---\n'));await p.done();
