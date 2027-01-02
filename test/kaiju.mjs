// Kaiju rampage: pictures of each stage, then a bot plays it through. node kaiju.mjs [quality] [shots|play|all] [picture folder]
import {open} from './h.mjs';const[,,q='high',what='all',out='/tmp']=process.argv,p=await open({q}),only=process.argv[5]?.split(',');
await p.evaluate(async()=>{game.pause=()=>{};await (await import('/js/missions/index.js')).loadMission('kaiju',game);
  window.T=n=>{for(let i=0;i<n;i++)game.tick(1/60);};window.go=cp=>{game.begin('kaiju',0);if(cp){game.cp=cp;game.begin('kaiju',cp);}window.K=game.mission.K;window.P=game.player;};window.key=k=>game.mission.key(k);});
const S={
 city:`go(2);P.inv=1e9;T(40)`,sea:`go(0);T(150)`,rise:`T(150)`,ashore:`key('Space');P.inv=1e9;P.z=-15;P.y=-.5;T(30)`,
 crane:`go(0);T(40);key('Space');P.inv=1e9;P.x=5;P.z=-12.4;P.yaw=0;K.titan.body=0;T(30);K.titan.strike();T(14)`,crane2:`T(36)`,
 fleet:`go(1);P.inv=1e9;T(420)`,grab:`for(const s of K.units.ships.slice(0,1)){s.x=P.x+Math.sin(P.yaw)*1.5;s.z=P.z+Math.cos(P.yaw)*1.5;s.y=1.4;}K.titan.body=P.yaw;key('KeyF');T(40)`,throw:`key('KeyF');T(34)`,
 beam:`go(2);P.inv=1e9;K.titan.rage=1;game.I.aim=true;P.x=-5;P.z=4;P.yaw=.6;T(60);game.I.aim=false`,stomp:`go(2);P.inv=1e9;P.x=6;P.z=3;P.yaw=0;T(60);key('KeyE');T(28)`,topple:`T(40)`,
 fusion:`go(2);P.inv=1e9;P.x=-13;P.z=12;P.yaw=-.7;T(30);K.city.hurt(K.city.fusion,9999,.5,1,0,{score:1});T(34)`,
 wake:`go(3);T(150)`,wake2:`T(150)`,boss:`key('Space');P.inv=1e9;T(60)`,sweep:`K.rival.x=P.x;K.rival.z=P.z+2.1;K.rival.go('sweep');T(66)`,slam:`K.rival.act=null;K.rival.go('slam');T(54)`,core:`for(const k in K.rival.parts)K.rival.blow(k,9999,K.rival.x,1.5,K.rival.z,0,1,1);T(70)`,
 fin1:`K.rival.hp=1;K.rival.blow('core',99,K.rival.x,1.5,K.rival.z,0,1,1);T(170)`,fin2:`T(170)`,fin3:`T(150)`,fin4:`T(260)`};
if(what!=='play')for(const k in S){if(only&&!only.includes(k))continue;const s=await p.evaluate(c=>{const t=performance.now();try{eval(c);game.draw();const r=game.g.r.info.render;return[P.x.toFixed(1),P.z.toFixed(1),'hp',P.hp|0,'things',K.city.things.length,'calls',r.calls,'tris',r.triangles,'ms',performance.now()-t|0].join(' ');}catch(e){return e.stack;}},S[k]);await p.screenshot({path:`${out}/k_${k}.png`});console.log(k,s);}
console.log([...new Set(p.errs.filter(e=>!/ReadPixels|ERR_FAILED/.test(e)))].slice(0,6).join('\n'));await p.done();
