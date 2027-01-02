// Pictures of the story's scenes, a few per scene. node scenes.mjs <picture folder> [scene,scene] [low|medium]
import {open} from './h.mjs';const[,,dir,only,q='medium']=process.argv;const p=await open({q,story:true,ctx:{viewport:{width:1280,height:720}}});const E=(f,a)=>p.evaluate(f,a);
await E(()=>{game.pause=()=>{};window.T=(s,d=1/20)=>{for(let i=0;i<s/d;i++)game.tick(d);};window.W=game.war;game.start.skip?.();W.open();});for(let i=0;i<200&&!await E(()=>W.on);i++)await p.waitForTimeout(150);
const L=only?only.split(','):await E(async()=>Object.keys((await import('/js/story/script.js')).SCENES));
let top=null;for(const k of L){await E(k=>{W.map.skip();W.map.scene(k);},k);for(let i=0;i<100&&!await E(()=>W.map.state.film?.ready);i++){await E(()=>T(.05));await p.waitForTimeout(60);}
  const n=await E(async k=>(await import('/js/story/script.js')).SCENES[k].lines.length,k);
  for(let i=0;i<n;i++){await E(i=>{const t=game.story.teller;for(let g=0;g<400&&!(t.i===i&&t.t>t.d*.62);g++)game.tick(1/20);},i);await p.waitForTimeout(260);const c=await E(()=>{const r=game.g.r;r.info.autoReset=false;r.info.reset();game.draw();const q={calls:r.info.render.calls,tris:r.info.render.triangles};r.info.autoReset=true;return q;});if(!top||c.tris>top.tris)top={...c,at:k+' '+i};await p.screenshot({path:`${dir}/${k}-${i}.jpg`,type:'jpeg',quality:80});}}
console.log('heaviest picture',top);console.log('errors',p.errs.filter(e=>!/GPU stall|404|ReadPixels|ERR_FAILED/.test(e)).slice(0,6));await p.done();process.exit(0);
