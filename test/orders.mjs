// Mission orders. node orders.mjs rules  checks the rules; node orders.mjs shots [low|medium|high] [desk|phone]  takes pictures into /tmp/ord_*.png
import {open} from './h.mjs';const[,,what='rules',q='medium',dev='desk']=process.argv,phone=dev==='phone';const p=await open({q:what==='rules'?'low':q,ctx:phone?{viewport:{width:844,height:390},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:720}}});
if(what==='rules'){const R=await p.evaluate(async()=>{await document.fonts.ready;const G=game,O=G.orders,r=[],ok=(n,c)=>r.push((c?'ok   ':'FAIL ')+n);G.pause=()=>{};window.T=(n,d=1/60)=>{for(let i=0;i<n;i++)G.tick(d);};
  G.begin('capture');G.player.inv=1e9;T(3);ok('room one gives an order',O.cur?.text==='Clear the launch bay'&&!document.getElementById('order').hidden);
  T(330);ok('announcement hands over to the corner panel',document.getElementById('order').hidden&&!document.getElementById('goal').hidden);ok('count kept up to date',/left/.test(O.cur.count));
  G.mission.update=()=>{};G.enemies=[];G.player.inv=1e9;const P=G.player;let n=0,f=0;
  O.give({text:'a',at:[P.x+3,0,P.z],reach:2,onDone:()=>n++});T(5);ok('not reached yet',n===0);P.x+=2;T(5);ok('reached once',n===1);T(20);ok('only once',n===1);
  const k=[{x:5,y:1,z:0,alive:true},{x:9,y:1,z:0,alive:true}];O.give({text:'b',kill:k,onDone:()=>n++});T(2);ok('targets counted','0 of 2'===O.cur.count);k[0].alive=false;T(2);ok('one down','1 of 2'===O.cur.count&&document.querySelectorAll('#marks div:not([hidden])').length===1);k[1].alive=false;T(2);ok('all down',n===2);
  O.give({text:'c',time:1,onFail:()=>f++});T(70);ok('time out fails',f===1);O.give({text:'c2',time:1,survive:true,onDone:()=>n++});T(70);ok('survive completes',n===3);
  let go=false,end=0;O.run([{text:'d',until:()=>go},{text:'e',at:()=>[P.x,0,P.z],reach:2}],()=>end++);T(3);ok('run waits',O.cur.text==='d');go=true;T(1);ok('run moves on',O.cur.text==='e'||end===1);T(3);ok('run ends',end===1);
  O.run([{text:'f',until:()=>true}],()=>end++);O.give({text:'g'});T(5);ok('a new order drops the run',end===1&&O.cur.text==='g');
  let w=0,seen=false,hp=.62;const b=O.bonus({text:'stay unseen',until:()=>false,onFail:()=>w++});O.gauge('Your ship',()=>hp);O.give({text:'h',until:()=>true,onDone:()=>w+=10});T(3);ok('bonus outlives the main order',b.on&&w===10);ok('gauge follows its value',O.meter.n===62);b.fail();O.give({text:'i'});T(3);ok('a lost bonus leaves the mission alone',w===11&&b.state==='failed'&&O.cur.on);T(240);ok('a finished bonus leaves the panel',!O.side);O.gauge();
  const t=[{x:0,y:0,z:0,alive:true}],b2=O.bonus({text:'j',kill:t});T(2);t[0].alive=false;T(2);ok('bonus targets work',b2.state==='done'&&O.cur.on);
  G.goal('old style',[40,1.5,0],'detail',.5);T(40);ok('old calls work',O.cur.text==='old style'&&O.path>5);ok('trail starts by the player',(()=>{const e=O.trail.instanceMatrix.array;return Math.hypot(e[12]-P.x,e[14]-P.z)<4;})());
  let c=O.cur;G.goal('old style',null,'detail',.6);ok('same title is the same order',O.cur===c&&c.at===null);G.load('capture');ok('a new load clears orders',!O.cur);return r;});
console.log(R.join('\n'));}else{await p.evaluate(()=>{game.pause=()=>{};window.T=(n,d=1/60)=>{for(let i=0;i<n;i++)game.tick(d);};});
const shot=async(n,f)=>{await p.evaluate(f);await p.evaluate(()=>{game.draw();});await p.waitForTimeout(450);await p.screenshot({path:`/tmp/ord_${dev}_${n}.png`});};
await shot('1start',()=>{game.begin('capture');game.player.inv=1e9;T(75);});await shot('2big',()=>{T(60);});await shot('3panel',()=>{T(260);});
await shot('4go',()=>{game.begin('capture',0);game.enemies=[];game.mission.update=()=>{};const p=game.player;p.inv=1e9;Object.assign(p,{x:12,z:5,yaw:Math.PI/2,pitch:-.12});game.camP.set(0,0,0);game.orders.give({icon:'go',head:'Launch bay cleared',text:'Push through to the foundry',at:[47,1.5,0],label:'Foundry',reach:3});T(130);});
await shot('5trail',()=>{T(200);});
await shot('6kill',()=>{const W=game.world.props.filter(q=>q.alive&&q.t==='tank');game.orders.give({icon:'break',urgent:true,text:'Destroy the fuel tanks',sub:'Then get clear of the blast',kill:W,time:45,label:'Tank'});T(150);});
await shot('7late',()=>{game.orders.cur.left=8;T(200);});
await shot('8bonus',()=>{const o=game.orders;o.give({icon:'kill',text:'Destroy the Kraken arms',big:false});o.cur.count='3 of 8';o.cur.progress=3/8;o.gauge('Your ship',()=>.62);o.bonus({text:'Lose no hull plates',time:80});T(60);});
await shot('8open',()=>{const q=game.player;Object.assign(q,{x:33,z:4.5,yaw:Math.PI/2+.3,pitch:-.25});game.camP.set(0,0,0);game.orders.give({icon:'go',text:'Get to the lift',at:[42,0,0],label:'Lift',reach:2,big:false});T(60);});
await shot('9boss',()=>{const q=game.player;Object.assign(q,{x:20,z:2,pitch:.05});game.camP.set(0,0,0);game.boss=game.spawn('marauder',29,2);game.orders.give({icon:'kill',urgent:true,text:'Destroy the Marauder',sub:'Shoot off its cannons'});T(130);});
}
console.log(p.errs.filter(e=>!/ReadPixels|ERR_FAILED/.test(e)).slice(0,5).join('\n'));await p.done();
