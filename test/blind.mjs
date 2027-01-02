// Blind comparison of two copies of the game. Records the same seeded fight in each, then shuffles them into X and Y.
// node blind.mjs rec <game folder> <out folder> <scene> [quality]     films one scene: numbered frames plus log.json
// node blind.mjs pair <old folder> <new folder> <out folder>          contact sheets X.jpg and Y.jpg, and key.json saying which is which (keep it from the judge)
// A scene with twin:(G,on)=>{} switches a change of looks on and off and films the very same moment both ways, into old/ and new/.
// A scene is a file exporting {mode, cp, setup, each, frames:[seconds], diff}; see test/scenes/.
import {execFileSync} from 'child_process';import fs from 'fs';import path from 'path';
const[,,cmd,a,b,c,q='high']=process.argv;
if(cmd==='rec'){process.env.ROOT=path.resolve(a);const{open}=await import('./h.mjs'),S=(await import(path.resolve(c))).default;fs.mkdirSync(b,{recursive:true});
 const p=await open({q,ctx:{viewport:S.size||{width:1120,height:630}},intro:true});
 await p.evaluate(async({mode,cp,diff,setup,each,seed,place})=>{let s=seed;const wild=Math.random,tame=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};Math.random=tame;let now=1e5;performance.now=()=>now;
  const G=game;G.opt.diff=diff;G.pause=()=>{};G.start.close();await(await import('/js/missions/index.js')).loadMission(mode,G);G.begin(mode,cp);if(cp)G.begin(mode,cp);
  window.L=[];window.T0=0;const say=G.say.bind(G);G.say=t=>{L.push([+T0.toFixed(1),t]);say(t);};const kill=G.kill.bind(G);G.kill=(e,x,y,z,how)=>{if(e.alive)L.push([+T0.toFixed(1),'KILL '+e.n+' '+(how||'')]);return kill(e,x,y,z,how);};
  const fn=new Function('G','t','H','return('+each+')(G,t,H)');
  const H=window.H={face(x,y,z){const P=G.player,c=G.cam.position,dx=x-c.x,dz=z-c.z;P.yaw=Math.atan2(dx,dz);P.pitch=Math.atan2(y-c.y,Math.hypot(dx,dz));},
   near(r=40){const P=G.player;let b=null,d=r;for(const e of G.enemies)if(e.alive&&!e.out){const q=Math.hypot(e.x-P.x,e.z-P.z);if(q<d&&G.world.sees(P,P.y+1.4,e,e.cy)){d=q;b=e;}}return b;},
   // a plain player: walks toward trouble, strafes, shoots, dives now and then
   fight(t,o={}){const P=G.player,K=G.keys,I=G.I;for(const k in K)K[k]=false;const e=H.near();I.fire=!!e;if(e){const d=Math.hypot(e.x-P.x,e.z-P.z);H.face(e.x+Math.sin(t*5)*.12,e.cy+.15*Math.sin(t*3),e.z);if(d>11)K.KeyW=1;else if(d<5)K.KeyS=1;K[Math.sin(t*.8)>0?'KeyA':'KeyD']=1;}
    else{const o=G.enemies.find(e=>e.alive);if(o){const A=G.world,f=A.flow;A.flow=H.f2?.length===f.length?H.f2:H.f2=new Int32Array(f.length);if(!H.n||--H.n<=0){A.flood(o.x,o.z);H.n=15;}const w=A.toward(P.x,P.z,{});A.flow=f;P.yaw=Math.atan2(w.x,w.z);P.pitch=0;K.KeyW=1;}}
    if(o.dive&&e&&t-(H.dt||0)>o.dive){H.dt=t;G.dive();}if(o.guns&&t-(H.gt||0)>o.gunT){H.gt=t;H.gi=((H.gi??-1)+1)%o.guns.length;P.swap(o.guns[H.gi]);}}};
  new Function('G','H','('+setup+')(G,H)')(G,H);Math.random=wild;/* only the game's own steps use the seeded numbers, so a timer cannot shift them */window.run=to=>{Math.random=tame;while(T0<to){fn(G,T0,H);now+=1e3/60;T0+=1/60;G.tick(1/60);}Math.random=wild;};
 },{mode:S.mode,cp:S.cp||0,diff:S.diff||'normal',setup:String(S.setup||(()=>{})),each:String(S.each||((G,t,H)=>H.fight(t))),seed:S.seed||7});
 if(S.twin)await p.addStyleTag({content:'#say,#feed{visibility:hidden}'});/* it fades on the real clock, so the second picture would lack it */
 for(const[i,t]of S.frames.entries()){await p.evaluate(t=>{while(T0<t){run(Math.min(t,T0+.1));if(game.photos?.w)game.draw();}},t);for(const k of S.twin?['old','new']:['']){if(k)fs.mkdirSync(`${b}/${k}`,{recursive:true});await p.evaluate(async([f,k])=>{if(f)await new Function('G','on','return('+f+')(G,on)')(game,k==='new');game.draw();},[S.twin&&String(S.twin),k]);await p.screenshot({path:`${b}/${k}/f${String(i).padStart(2,'0')}.jpg`,type:'jpeg',quality:88});}}
 const r=await p.evaluate(()=>({log:L,stats:game.stats,hp:game.player.hp,state:game.state,bill:game.world.damage,extra:window.X}));r.errs=[...new Set(p.errs.filter(e=>!/ReadPixels|ERR_FAILED/.test(e)))].slice(0,4);fs.writeFileSync(b+'/log.json',JSON.stringify(r,null,1));console.log(b,JSON.stringify({...r,log:r.log.length}));await p.done();}
if(cmd==='pair'){const flip=Math.random()<.5,src={X:flip?b:a,Y:flip?a:b};fs.mkdirSync(c,{recursive:true});for(const k in src){const n=fs.readdirSync(src[k]).filter(f=>/^f\d+\.jpg$/.test(f)).length,w=n>6?3:2;execFileSync('ffmpeg',['-y','-loglevel','error','-i',src[k]+'/f%02d.jpg','-vf',`scale=900:-1,tile=${w}x${Math.ceil(n/w)}:padding=8:color=white`,'-frames:v','1','-q:v','3',`${c}/${k}.jpg`]);}
 fs.writeFileSync(c+'/../'+path.basename(c)+'.key.json',JSON.stringify({X:flip?'new':'old',Y:flip?'old':'new'}));console.log('ready',c);}
