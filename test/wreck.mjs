// Ship break-up mission: staged pictures. wbot.mjs plays it through.
// node wreck.mjs shots [quality] [names]   part 1, 2 or 3 as the name runs one act by itself
import {open} from './h.mjs';const[,,what='shots',q='medium',only]=process.argv;const p=await open({q});
await p.evaluate(async()=>{game.pause=()=>{};const t=performance.now();await (await import('/js/missions/index.js')).loadMission('wreck',game);window.t1=performance.now()-t;window.T=(n,f)=>{for(let i=0;i<n;i++){f?.(i);game.tick(1/60);}};});
const S={
 a_start:()=>{const t=performance.now();game.begin('wreck');window.t2=performance.now()-t;T(20);game.player.x=90;game.camP.set(0,0,0);T(5);},
 b_tear:()=>{game.begin('wreck');T(5);const P=game.player;P.x=97;P.z=-3;P.yaw=Math.PI/2;P.pitch=.05;game.enemies.length=4;for(const t of[...game.mission.T])if(t.o.kind==='gun')t.kill();T(160);T(50);},
 c_suck:()=>{T(70);},d_void:()=>{T(110);},e_bow:()=>{T(150);},
 f_hull:()=>{game.begin('wreck');game.begin('wreck',1);T(200);},
 g_lock:()=>{const P=game.player;Object.assign(P,{x:22,y:42,z:12,vx:0,vy:0,vz:0});P.yaw=-Math.PI/2-.3;P.pitch=-.25;T(20);},
 h_wing:()=>{const P=game.player;Object.assign(P,{x:10,y:45,z:20,vx:0,vy:0,vz:0});P.yaw=Math.atan2(-90,80);P.pitch=-.15;game.mission.T.find(t=>t.o.side===1&&t.o.kind==='joint')?.kill();T(200,()=>{P.vx=P.vy=P.vz=0;P.hp=100;});},
 i_split:()=>{const P=game.player;P.hp=100;for(const t of[...game.mission.T])if(t.o.kind==='lock')t.kill();T(235,()=>P.hp=100);},
 j_split2:()=>{T(110);},k_open:()=>{T(260);game.cin=null;document.body.classList.remove('cin');const P=game.player;Object.assign(P,{x:30,y:6,z:4,vx:0,vy:0,vz:0,yaw:-Math.PI/2,pitch:0});game.camP.set(0,0,0);T(10);},
 l_hall:()=>{game.begin('wreck');game.begin('wreck',2);T(120);},
 m_run:()=>{for(const t of[...game.mission.T])if(t.o.kind==='cool')t.kill();T(40);const P=game.player;Object.assign(P,{x:-128,y:0,z:-19,yaw:Math.atan2(-10,-9),pitch:0});game.camP.set(0,0,0);T(6);},
 n_out:()=>{const P=game.player;P.x=-140;P.z=-24;P.yaw=Math.PI;game.camP.set(0,0,0);P.startDive(0,-1);T(45);},
 o_end:()=>{const P=game.player;Object.assign(P,{x:-150,y:25,z:-130});T(100);},o2:()=>{T(160);},o3:()=>{T(120);},o4:()=>{T(240);}};
const act={1:'abcde',2:'fghijk',3:'lmno'}[only];
if(what==='shots'){for(const k in S){if(act&&!act.includes(k[0]))continue;const f=S[k];await p.evaluate(f);if(only&&!act&&!only.split(',').some(o=>k.startsWith(o)))continue;await p.evaluate(()=>{document.getElementById('say').className='';game.draw();});await p.screenshot({path:`/tmp/w_${k}.png`});console.log(k,await p.evaluate(()=>JSON.stringify({...game.g.stats,ph:game.mission.S.ph,on:game.space.on,x:game.player.x|0,y:game.player.y|0,z:game.player.z|0,hp:game.player.hp|0,en:game.enemies.length,st:game.state})));if(p.errs.some(e=>/PAGE/.test(e)))break;}
 console.log(await p.evaluate(()=>[t1|0,(window.t2??0)|0].join(' ms load, ')+' ms build'));}
console.log([...new Set(p.errs.filter(e=>!/ReadPixels|ERR_FAILED/.test(e)))].slice(0,6).join('\n---\n'));await p.done();
