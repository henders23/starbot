// Real-time run with genuine mouse and keyboard input, plus phone layouts.
import {open} from './h.mjs';
if(process.argv[2]==='desk'){const p=await open();await p.evaluate(()=>{window.__raf=true;game.last=performance.now();requestAnimationFrame(t=>game.loop(t));});
 await p.click('#bCap');await p.waitForTimeout(1500);const a=await p.evaluate(()=>[game.state,!!document.pointerLockElement,game.player.x,game.player.yaw,game.g.qn]);
 await p.keyboard.down('w');await p.mouse.move(600,300);await p.mouse.down();await p.waitForTimeout(2500);await p.keyboard.press('Space');await p.keyboard.press('Shift');await p.waitForTimeout(1500);await p.mouse.up();await p.keyboard.up('w');
 console.log(a,await p.evaluate(()=>[game.state,game.player.x,game.player.yaw,game.stats,game.slowOn,game.g.qn,game.g.dyn,game.ft]));
 for(const q of['high','low','medium'])await p.evaluate(q=>game.setQ(q),q),await p.waitForTimeout(700);
 await p.keyboard.press('p');await p.waitForTimeout(500);await p.screenshot({path:'/tmp/pause.png'});await p.click('#bOpt2');await p.waitForTimeout(300);await p.screenshot({path:'/tmp/opts.png'});
 await p.evaluate(()=>{window.__raf=false;});await p.click('#optX');await p.click('#bRes');
 await p.evaluate(()=>{game.stats.shots=100;game.stats.hits=61;game.state='won';game.over();});await p.screenshot({path:'/tmp/over.png'});
 await p.evaluate(()=>{game.begin('survive');game.offerPerk();for(let i=0;i<130;i++)game.tick(1/60);game.g.render(game.scene);});await p.screenshot({path:'/tmp/perk.png'});await p.keyboard.press('2');console.log(await p.evaluate(()=>game.state));
 console.log(p.errs.filter(e=>!/ReadPixels|ERR_FAILED/.test(e)).slice(0,5).join('\n'));await p.done();}
else{for(const[n,w,h]of[['land',844,390],['port',390,844]]){const p=await open({q:'low',ctx:{viewport:{width:w,height:h},hasTouch:true,isMobile:true}});
 await p.evaluate(()=>{for(let i=0;i<9;i++)game.tick(.016);game.g.render(game.scene);});await p.screenshot({path:`/tmp/m${n}.png`});await p.tap('#bCap');await p.evaluate(()=>{for(let i=0;i<9;i++)game.tick(.016);document.getElementById('say').className='';});
 await p.evaluate(()=>{for(let i=0;i<9;i++)game.tick(.016);});await p.tap('#tDive');console.log(n,await p.evaluate(()=>{const d=!!game.player.dive;for(let i=0;i<25;i++)game.tick(.016);game.g.render(game.scene);return[game.state,d];}));await p.screenshot({path:`/tmp/p${n}.png`});await p.context().browser().close();}process.exit(0);}
