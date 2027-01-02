// Staged pictures of Hold and Last stand. node shots.mjs <folder> <mission> <place> <script.js expression file> [low|medium|high] [scale]
import {open} from './h.mjs';import fs from 'fs';
const[dir,id,place,file,q='low',sc='1']=process.argv.slice(2);const p=await open({q,ctx:{deviceScaleFactor:+sc,viewport:{width:1280,height:720}}});
try{await p.evaluate(async([id,place])=>{const D=await import('/starmap/data.js');const M=await import('/js/missions/index.js');await M.loadMission(id,game);game.pause=()=>{};const n=D.NODE[place];await game.play(id,n?game.war.op(n,n.types[0]):undefined);window.run=(t,f)=>{for(let i=0;i<t*30;i++){f?.(i);game.tick(1/30);}};},[id,place]);
const steps=eval(fs.readFileSync(file,'utf8'));for(const[name,f]of steps){await p.evaluate(f);await p.evaluate(()=>game.draw());if(name)await p.screenshot({path:`${dir}/${name}.png`});}}catch(e){console.log('ERR',e.message);}
console.log([...new Set(p.errs.filter(e=>!/ReadPixels|ERR_FAILED/.test(e)))].slice(0,6).join('\n---\n'));await p.done();
