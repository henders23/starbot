// Staged action shots.
import {open} from './h.mjs';const q=process.argv[2]||'high',only=process.argv[3];const p=await open({q});
await p.evaluate(()=>{game.pause=()=>{};window.T=n=>{for(let i=0;i<n;i++)game.tick(1/60);};window.set=(x,z,yaw,pi=0)=>{const q=game.player;Object.assign(q,{x,z,yaw,pitch:pi,vx:0,vz:0});game.camP.set(0,0,0);};});
const S={
 fight:()=>{game.begin('capture');T(2);set(9,-1.5,1.57,.0);game.alertAll();game.I.fire=true;T(38);},
 dive:()=>{game.begin('capture');T(2);set(8,-4,1.57,.02);game.alertAll();game.I.fire=true;game.keys.KeyA=1;T(25);game.dive();T(45);},
 boom:()=>{game.begin('capture');T(2);set(41.5,-1,1.45,.0);game.cp=2;for(const[x,z]of[[50,1],[52,3],[54,-1],[49,5]])game.spawn('trooper',x,z);T(20);game.player.give(3);game.player.gun=3;game.explode(52,.8,2,5,200);T(9);},
 breach:()=>{game.begin('capture');T(2);set(104.9,.5,1.57,.0);for(const[x,z]of[[111,-1.5],[112,2],[113,-2],[114,1],[110,0]])game.spawn('trooper',x,z);T(10);for(const q of game.world.props.filter(p=>p.t==='window'&&p.x>110&&p.z<0))game.world.hurt(q,99,0,0,-3);T(24);},
 heavy:()=>{game.begin('capture');T(2);set(87,-9,1.0,.03);game.spawn('heavy',93,-5.5);game.spawn('drone',91,-3);game.spawn('mite',89.5,-6);game.spawn('hunter',95,-9);game.player.give(2);game.player.gun=2;game.I.fire=true;game.player.inv=9;T(50);},
 warden:()=>{game.begin('capture');T(2);set(123.5,0,1.57,.05);game.boss=game.spawn('warden',132,0);game.player.inv=9;game.toggleSlow();T(70);},
 arena:()=>{game.begin('survive');T(200);set(-11,11,2.4,-.05);for(let i=0;i<6;i++)game.spawn(['trooper','hunter','trooper','mite','drone','heavy'][i],-3+i*1.6,5-i*1.6);game.player.inv=9;T(40);}};
const out=[];for(const k in S){if(only&&!only.split(',').includes(k))continue;await p.evaluate(S[k]);await p.evaluate(()=>{document.getElementById('say').className='';game.g.render(game.scene);});await p.screenshot({path:`/tmp/${k}.png`});out.push(k+await p.evaluate(()=>JSON.stringify(game.g.stats)));}
console.log(out.join(' '),p.errs.filter(e=>!/ReadPixels|ERR_FAILED/.test(e)).slice(0,3).join('\n'));await p.done();
