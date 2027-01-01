// Contact sheet of every upgrade on its own, front and back. node gear.mjs [idprefix]
import {open} from './h.mjs';const only=process.argv[2]||'';const p=await open({q:'medium',ctx:{viewport:{width:300,height:340}}});
await p.evaluate(async()=>{const m=await import('./js/upgrades.js');window.PR=m.Progress;PR.xp=200000;PR.reset();window.T=n=>{for(let i=0;i<n;i++)game.tick(1/30);};game.garage.open(()=>{});T(3);document.getElementById('yard').style.display='none';});
const V={head:[.5,2.6,1.9],core:[2.7,1.9,3.2],armour:[.6,1.75,3],arms:[-.3,1.5,3.4],pods:[.5,2.2,3.2],legs:[2.4,.8,3]};
for(const s in V)for(let t=1;t<4;t++){const id=s+t;if(!id.startsWith(only))continue;await p.evaluate(([s,t,[y,h,d]])=>{const g=game.garage;g.gear.set({[s]:t});g.yaw=y;g.dy=0;g.sel=s;g.camera=()=>{const c=game.cam;g.yaw=y;c.fov=s==='head'?16:34;c.position.set(0,h+.3,d);if(s==='head')c.position.set(0,2.6,3);c.lookAt(0,s==='head'?2.28:h,0);c.updateProjectionMatrix();};g.ui=()=>{};T(25);game.draw();},[s,t,V[s]]);await p.screenshot({path:`/tmp/g_${id}.png`});}
console.log(p.errs.filter(e=>!/ReadPixels|ERR_FAILED/.test(e)).slice(0,5).join('\n'));await p.done();
