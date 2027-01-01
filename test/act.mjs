// Staged action shots. node act.mjs [quality] [name,name] ; images go to /tmp
import {open} from './h.mjs';const q=process.argv[2]||'high',only=process.argv[3];const p=await open({q});
await p.evaluate(()=>{game.pause=()=>{};window.H=Math.PI/2;window.T=n=>{for(let i=0;i<n;i++)game.tick(1/60);};window.set=(x,z,yaw,pi=0)=>{const q=game.player;Object.assign(q,{x,z,yaw,pitch:pi,vx:0,vz:0});game.camP.set(0,0,0);};
 window.eye=(e,r,y)=>{game.draw=()=>{const c=game.cam;c.fov=50;c.position.set(e.x-r*.8,y,e.z+r*.6);c.up.set(0,1,0);c.lookAt(e.x+1,e.crawl?.6:e.cy,e.z);c.updateProjectionMatrix();game.world.cull(c.position.x,c.position.z);game.g.render(game.scene,[]);};};window.room=(n)=>{game.begin('capture',0);if(n)game.begin('capture',n);T(2);game.enemies=[];game.mission.update=()=>{};game.player.inv=99;};window.wp=i=>{room(0);set(16,2.5,H-.1,0);for(let k=0;k<12;k++){const e=game.spawn(['trooper','hunter','reaper','trooper','crusher','trooper'][k%6],23+k%4*2.4,-2+(k/4|0)*3);e.cd=99;}game.player.own.fill(true);game.player.swap(i);T(14);};window.hold=n=>{game.I.fire=true;T(n);};window.near=(L)=>{for(const[n,x,z,y]of L)game.spawn(n,x,z,{yaw:y??-1.57,idle:true});};});
const S={
 ...Object.fromEntries([...Array(10)].map((_,i)=>['g_'+i,`room(0);set(24,12,1.2);game.player.own.fill(true);game.player.gun=${i};T(20);game.draw=()=>{const p=game.player,c=game.cam,m=p.r.o['g${i}R'].matrixWorld.elements,f=[-m[4],-m[5],-m[6]],x=m[12]+f[0]*.55,y=m[13]+f[1]*.55,z=m[14]+f[2]*.55;c.fov=34;c.position.set(x-Math.cos(1.2)*1.9+f[0]*.5,y+.45,z+Math.sin(1.2)*1.9+f[2]*.5);c.lookAt(x,y,z);c.updateProjectionMatrix();game.world.cull(c.position.x,c.position.z);game.g.render(game.scene,[]);};document.getElementById('hud').hidden=true;`])),
 boom:()=>{room(0);set(16,2.5,H-.1,0);T(3);game.fx.blast(24,1.2,2,4.6);game.fx.fire(20,.6,5,1,6);T(9);},boom2:()=>{T(18);},boom3:()=>{T(50);},muz:()=>{room(0);set(16,2.5,H-.1,0);game.player.swap(1);T(12);hold(2);},emuz:()=>{room(0);set(16,2.5,H-.1,0);const e=[];for(let i=0;i<4;i++)e.push(game.spawn(['trooper','hunter'][i%2],21+i,0+i*1.5));T(70);},
 squad:()=>{room(0);set(16,2.5,H,0);game.player.inv=1e9;const L=[];for(const[n,x,z]of[['hunter',27,1],['trooper',26,4],['trooper',28,-2],['trooper',29,3],['reaper',30,0]])L.push(game.spawn(n,x,z,{yaw:-H}));T(40);eye(L[0],4,1.6);},
 crawl:()=>{room(0);set(16,2.5,H,-.12);game.player.inv=1e9;const a=game.spawn('trooper',21,1.2,{yaw:-H}),b=game.spawn('hunter',22,3.6,{yaw:-H}),c=game.spawn('reaper',21,5,{yaw:-H});T(5);a.zone='legL';a.hurt(30,20,2,0);b.zone='armR';b.hurt(45,20,2,0);c.zone='armL';c.hurt(45,20,2,0);c.cd=b.cd=9;T(45);eye(a,4.5,1.5);},
 stag:()=>{room(0);set(16,2.5,H,-.05);game.player.inv=1e9;const a=game.spawn('trooper',20.5,1.2,{yaw:-H}),b=game.spawn('heavy',23,3.6,{yaw:-H});T(5);a.zone='armL';a.hurt(15,20,2,0);b.hurt(150,20,2,0);T(5);eye(a,4,1.6);},
 lift:()=>{room(0);for(const q of[...game.world.props])if(q.t==='grav'||q.t==='cryo')q.alive&&(q.fixed=true,q.armor=true);set(30,12,H+1.6,0);game.player.inv=1e9;const a=game.spawn('crusher',38,12,{yaw:-H});game.world.prop('crate',39.5,.6,13,{});a.lq=0;a.los=true;a.lc=9;for(let i=0;i<140&&!(a.up&&a.gt<.3);i++)T(1);eye(a,6,2);},
 menu:()=>{T(5);},
 bay:()=>{room(0);set(3,-3,H,-.02);T(3);},
 m_hero:()=>{room(0);set(24,3,.9);T(4);game.cam.position.set(26.4,1.9,5.2);game.cam.lookAt(24,1.1,3);},
 m_heroB:()=>{room(0);set(24,3,.9);T(4);game.cam.position.set(21.8,2,1.4);game.cam.lookAt(24,1.1,3);},
 w_mini:()=>{wp(2);hold(60);},w_rail:()=>{wp(4);hold(3);},w_saw:()=>{wp(5);hold(50);},w_yoink:()=>{wp(6);hold(45);},w_well:()=>{wp(7);hold(1);game.I.fire=false;T(130);},w_hack:()=>{wp(8);hold(70);},w_disco:()=>{wp(9);hold(1);game.I.fire=false;T(150);},
 w_range:()=>{game.begin('range');T(500);},
 m_hurt:()=>{room(0);set(24,3,.9);game.player.hp=12;T(40);game.player.hp=12;game.cam.position.set(26.4,1.9,5.2);game.cam.lookAt(24,1.1,3);},
 m_dreadF:()=>{room(2);set(128,8,0);game.boss=game.spawn('dread',137,1,{yaw:-1.57});const e=game.enemies[0];e.update=()=>{};e.aim.set(-1,0,0);T(25);game.cam.position.set(129,2.2,3.5);game.cam.lookAt(137,2.8,1);},
 m_dreadX:()=>{const e=game.enemies[0];e.hsOk=true;for(const k of['plateL','plateR','gatling'])e.lose(e.parts[k],0,0,0);e.hp=900;T(90);game.cam.position.set(129,2.2,3.5);game.cam.lookAt(137,2.8,1);},
 bay2:()=>{room(0);set(40,6,-H-.3,0);T(3);},
 foundry:()=>{room(1);set(56,-3,H,0);T(3);},
 foundry2:()=>{room(1);set(90,8,-H-.5,0);T(3);},
 deck:()=>{room(2);set(112,2,H,.02);T(3);},
 deck2:()=>{room(2);set(148,-8,-H+.5,0);T(3);},
 lineA:()=>{room(0);set(20,2.5,H,0);near([['trooper',24,.5],['hunter',24.2,2],['reaper',24.2,3.6],['heavy',26,5.6],['crusher',27.5,-1],['grinder',28,2.5]]);T(3);},
 marauder:()=>{room(0);set(20,2,H,0.05);game.boss=game.spawn('marauder',27,2);T(30);},
 foreman:()=>{room(1);set(84,4,H,0.05);game.boss=game.spawn('foreman',90.5,3);T(30);},
 dread:()=>{room(2);set(127,5,H+.25,0.1);game.boss=game.spawn('dread',137,1);T(40);},
 wasp:()=>{room(2);set(127,5,H+.1,0.15);near([['wasp',133,3]]);T(3);},
 fight:()=>{room(0);set(16,2.5,H-.1,0);for(let i=0;i<12;i++)game.spawn(['trooper','hunter','reaper','trooper','crusher','grinder'][i%6],24+i%4*3,-4+(i/4|0)*4);game.player.give(2);game.player.gun=2;game.I.fire=true;T(70);},
 hazards:()=>{room(0);set(16,2.5,H-.1,0);for(let i=0;i<9;i++)game.spawn(['trooper','hunter','reaper'][i%3],24+i%3*2.4,-3+(i/3|0)*3);for(const q of[...game.world.props])if(['coil','rack','grav'].includes(q.t)&&q.x<30)game.world.hurt(q,999,0,0,0);T(40);},
 cryo:()=>{room(1);set(56.5,-1,H+.2,0);for(let i=0;i<5;i++)game.spawn(['trooper','hunter'][i%2],60+i%3*1.6,-5+(i/3|0)*2);T(5);for(const q of[...game.world.props])if(q.t==='cryo')game.world.hurt(q,999,0,0,0);T(25);},
 arena:()=>{game.begin('survive');T(200);set(-11,11,2.4,-.05);for(let i=0;i<8;i++)game.spawn(['trooper','hunter','reaper','crusher'][i%4],-5+i*1.6,6-i*1.6);game.player.inv=9;T(40);}};
Object.assign(S,Object.fromEntries([['trooper',3.2],['hunter',3.2],['reaper',3.2],['heavy',4],['crusher',4.6],['grinder',4.4],['wasp',4.2],['marauder',8],['foreman',6.5],['dread',9.5]].map(([n,d])=>['m_'+n,`room(0);set(24,12,0);game.spawn('${n}',24,3.4,{yaw:-2.2});game.enemies[0].update=()=>{};T(25);game.draw=()=>{const e=game.enemies[0],c=game.cam,h=e.y+e.t.h*.5;c.fov=42;c.position.set(e.x-${d}*.9,h+${d}*.14,e.z-${d}*.35);c.lookAt(e.x,h,e.z);c.updateProjectionMatrix();game.world.cull(c.position.x,c.position.z);game.g.render(game.scene,[]);};document.getElementById('hud').hidden=true;`])));
const out=[];for(const k in S){if(only?!only.split(',').some(o=>o===k||o.endsWith('*')&&k.startsWith(o.slice(0,-1))):/^[mg]_/.test(k))continue;await p.evaluate(S[k]);await p.evaluate(()=>{document.getElementById('say').className='';game.draw();});await p.screenshot({path:`/tmp/${k}.png`});out.push(k+await p.evaluate(()=>JSON.stringify(game.g.stats)));}
console.log(out.join('\n'),p.errs.filter(e=>!/ReadPixels|ERR_FAILED/.test(e)).slice(0,3).join('\n'));await p.done();
