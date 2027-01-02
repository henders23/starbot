// Uses the start screen with the keyboard, then checks that everything it borrowed is given back. node start_use.mjs [quality]
import {open} from './h.mjs';const p=await open({intro:true,q:process.argv[2]||'low',ctx:{viewport:{width:1366,height:650}}});let bad=0;const ok=(n,c)=>{console.log((c?'ok   ':'FAIL ')+n);if(!c)bad++;};
const T=s=>p.evaluate(s=>{for(let i=0;i<s*60;i++)game.tick(1/60);game.draw();},s),E=f=>p.evaluate(f);
await E(async()=>{game.pause=()=>{};await game.start.shipP;});
ok('opens with the intro',await E(()=>game.start.on&&game.start.intro));await T(.6);
const sun0=.0001;await p.keyboard.press('Enter');await T(.3);ok('a key skips the intro and presses nothing',await E(()=>!game.start.intro&&game.start.on&&game.state==='menu'));
const sel=()=>E(()=>document.querySelector('#menu nav .sel')?.id);const n=await E(()=>game.start.list().length);ok('first choice is the hot one',await E(()=>document.querySelector('#menu nav .sel').classList.contains('hot')));
const a=await sel();await p.keyboard.press('ArrowDown');ok('down moves',await sel()!==a);await p.keyboard.press('ArrowUp');await p.keyboard.press('ArrowUp');ok('up wraps to the last',await E(()=>game.start.sel===game.start.list().length-1));
ok('only one is highlighted and has focus',await E(()=>document.querySelectorAll('#menu nav .sel').length===1&&document.activeElement.classList.contains('sel')));
await E(()=>game.start.select(game.start.list().findIndex(b=>b.id==='bKeys')));await p.keyboard.press('Enter');ok('controls open',await E(()=>document.querySelector('#menu').classList.contains('help')));await p.screenshot({path:'/tmp/u_help.png'});await p.keyboard.press('Escape');
await E(()=>game.start.select(game.start.list().findIndex(b=>b.id==='bOpt')));await p.keyboard.press('Enter');ok('settings open',await E(()=>!document.getElementById('opts').hidden));await p.keyboard.press('ArrowDown');await p.keyboard.press('Escape');ok('escape closes settings',await E(()=>document.getElementById('opts').hidden));
await E(()=>game.setQ('medium'));await T(.1);await E(()=>game.setQ('low'));await T(.1);ok('graphics setting can change here',!p.errs.some(e=>/PAGE/.test(e)));
await p.keyboard.down('f');await T(1.6);await p.screenshot({path:'/tmp/u_fire.png'});ok('F fires and knocks plates out',await E(()=>game.start.title.b.some(s=>s.o.length()>.02)));await p.keyboard.up('f');await T(4);ok('the title pulls itself back together',await E(()=>game.start.title.b.every(s=>s.o.length()<.01)));
await E(()=>game.garage.open(()=>game.title()));ok('repair yard takes over',await E(()=>!game.start.on&&game.garage.on));await T(.3);await E(()=>game.garage.close());ok('and comes back',await E(()=>game.start.on&&game.state==='menu'&&!game.start.intro));
await E(()=>game.start.select(game.start.list().findIndex(b=>b.id==='bQck')));await p.keyboard.press('Enter');await T(.2);ok('quick battle opens its own list',await E(()=>!game.start.leaving&&document.activeElement.id.startsWith('q-')));await p.screenshot({path:'/tmp/u_quick.png'});await p.keyboard.press('Enter');ok('exit plays',await E(()=>!!game.start.leaving));await T(.45);await p.screenshot({path:'/tmp/u_exit.png'});await T(.6);
ok('the mission starts',await E(()=>game.state==='play'&&!game.start.on));await T(.2);await p.screenshot({path:'/tmp/u_play.png'});
ok('sun, sky, particles and robots are back',await E(()=>game.sun.parent===game.scene&&game.fx.mesh.parent===game.scene&&game.skyG.parent===game.scene&&Math.abs(game.sun.intensity-.0001)<1e-6&&!game.fx.zero&&game.start.scene.children.every(c=>!game.bots.k.hero.list.includes(c))));
await E(()=>{game.load('capture');game.title();});ok('title again, without the intro',await E(()=>game.start.on&&!game.start.intro));
// run the whole show through twice
await T(150);ok('the show loops',await E(()=>game.start.ship.bodies.length>=1&&game.start.ship.S.b.filter(b=>!b.free).length>100));
ok('no errors',!p.errs.some(e=>/PAGE/.test(e)));console.log([...new Set(p.errs.filter(e=>!/ReadPixels|ERR_FAILED/.test(e)))].slice(0,4).join('\n'));console.log(n,'buttons,',bad?bad+' FAILED':'all passed');await p.done();process.exit(bad?1:0);
