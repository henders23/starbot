// Repair yard pictures and checks. node yard.mjs [quality] [WxH] [shot,shot] ; images go to /tmp
import {open} from './h.mjs';const q=process.argv[2]||'high',[w,h]=(process.argv[3]||'1280x720').split('x').map(Number),only=process.argv[4]?.split(',');const p=await open({q,ctx:{viewport:{width:w,height:h}}});
await p.evaluate(async()=>{const m=await import('./js/upgrades.js');window.PR=m.Progress;PR.xp=200000;PR.reset();window.T=n=>{for(let i=0;i<n;i++)game.tick(1/30);game.draw();};game.garage.open(()=>{});});
const S={all:()=>T(90),all2:()=>T(70),all3:()=>T(90),weld:()=>{game.garage.pick('pods');T(20);game.garage.fit('pods');T(58);},
 weld2:()=>{T(40);game.garage.pick('legs');T(15);game.garage.fit('legs');T(55);},cheer:()=>T(40),
 full:()=>{for(const k in PR.up)while(PR.next(k))PR.up[k]++;PR.save();game.garage.gear.set(PR.up);game.garage.pick('all');game.garage.ui();T(70);},head:()=>{game.garage.pick('head');T(50);},core:()=>{game.garage.pick('core');T(50);},armour:()=>{game.garage.pick('armour');T(50);},arms:()=>{game.garage.pick('arms');T(50);},pods:()=>{game.garage.pick('pods');T(50);},legs:()=>{game.garage.pick('legs');T(50);}};
for(const k in S){if(!S[k]||only&&!only.includes(k))continue;const t=await p.evaluate(`(()=>{const a=performance.now();(${S[k]})();return[performance.now()-a|0,JSON.stringify(game.g.stats)]})()`);await p.screenshot({path:`/tmp/y_${k}.png`});console.log(k,...t);}
console.log(p.errs.filter(e=>!/ReadPixels|ERR_FAILED/.test(e)).slice(0,5).join('\n'));await p.done();
