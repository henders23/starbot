// Run from test with node audio.mjs. Set CHROME_PATH to override the harness default.
import assert from 'node:assert/strict';
import {open} from './h.mjs';
const page=await open({q:'low'});
try{
  const result=await page.evaluate(async()=>{
    const G=window.game,a=G.snd,b=a.bank;
    G.lock=()=>{};
    G.begin('range');
    await a.loading;
    const tick=(n=1)=>{for(let i=0;i<n;i++)G.tick(1/60);};
    tick(3);
    await Promise.all(Object.values(b.entries).flatMap(v=>v.jobs||[]));
    const analyser=a.ctx.createAnalyser();
    a.out.connect(analyser);
    const level=new Float32Array(analyser.fftSize);
    let peak=0;
    for(let i=0;i<8;i++){
      G.sound('smg');await new Promise(r=>setTimeout(r,36));
      analyser.getFloatTimeDomainData(level);
      peak=Math.max(peak,...level.map(Math.abs));
    }
    const takes=b.entries.smg.last;
    if(peak<.001||peak>=1||takes===undefined)throw Error('Unexpected playback level '+peak);
    const saved=b.entries.shotgun.buffers;
    b.entries.shotgun.buffers=[];
    const noise=a.noise;let fallback=false;
    a.noise=(...args)=>{fallback=true;noise.call(a,...args);};
    G.sound('shotgun');a.noise=noise;b.entries.shotgun.buffers=saved;
    if(!fallback)throw Error('No synthesiser fallback');
    const errors=[];
    for(const [name,v] of Object.entries(b.entries)){
      if(v.batch!==1||!v.jobs)continue;
      if(v.files.some((_,i)=>!v.buffers?.[i]))errors.push(name);
    }
    const music=b.layers?.length,stereo=b.entries.musBass.buffers[0].numberOfChannels;
    const p=G.player;
    for(let gun=0;gun<10;gun++){
      G.I.fire=false;p.swap(gun);tick(12);
      G.I.fire=true;tick(24);
    }
    G.I.fire=false;
    G.toggleSlow();tick(24);
    const slow=b.slow;
    G.toggleSlow();tick(44);
    G.pause();tick();
    const paused=b.loops.size;
    G.resume();tick();
    G.begin('capture');tick(4);
    const room=G.world.roomAt(G.player.x,G.player.z);
    await b.load('ambBay');tick();
    const bay=b.loops.has('ambBay');
    for(const name of ['marauder','foreman','dread']){
      const e=G.spawn(name,G.player.x+6,G.player.z,{drop:4});
      tick(42);G.bossHalf(e);e.slam(4,1);tick(2);
    }
    await b.load('musPit');tick();
    const boss=b.loops.get('musPit');
    if(!boss||b.bed!==0)throw Error('Boss score did not take over');
    G.garage.open(()=>{});await b.prepare(['musYard','ambYard','yardTurn','weldLoop']);tick(10);
    const yard=b.loops.has('musYard')&&b.loops.has('ambYard');
    const yardTrack=b.loops.get('musYard');
    if(!boss.stopped)throw Error('Boss music persisted in the yard');
    G.garage.close();
    G.begin('survive');tick(174);
    if(!yardTrack.stopped)throw Error('Yard music persisted in combat');
    await (await import('/js/missions/index.js')).loadMission('wreck',G);G.begin('wreck');
    await b.prepare(['torpHit','torpBurst','botRise','torpLeak','reactorLoop']);
    tick(200);
    const arrived=G.arr.ctl;
    G.space.enter();tick(2);
    G.space.land();tick(2);
    const future=Object.entries(b.entries).filter(([n,v])=>v.jobs&&v.batch===3&&n!=='musPit').length;
    // Check loop lifetimes against the real mission objects, including
    // attacks interrupted before their natural end.
    const {loadMission}=await import('/js/missions/index.js');
    await loadMission('dinos',G);G.begin('dinos');
    await b.prepare(['ramRun','furnace','musPit']);
    for(const [kind,action,track] of [['ram','run','ramRun'],['tyrant','fire','furnace']]){
      const enemy=G.spawn(kind,G.player.x+6,G.player.z,{});
      enemy.go(action);a.music(G);
      const handle=b.loops.get(track);
      enemy.go('walk');a.music(G);
      if(!handle?.stopped||b.loops.has(track))throw Error('Attack loop '+track);
    }
    await loadMission('gladiator',G);G.begin('gladiator');
    await b.prepare(['pitLava','pitBlades','crowdRoar']);
    const arena=G.world.arena;
    arena.lava(true);arena.blades(true);
    arena.update(.8,.8);
    for(const saw of arena.saws){saw.t=3;}
    G.world.chaos.tick7(.33);
    a.music(G);
    const lava=b.loops.get('pitLava'),blades=b.loops.get('pitBlades');
    G.begin('range');a.music(G);
    if(!lava?.stopped||!blades?.stopped)throw Error('Arena loop lifetime');
    return {peak,errors,music,stereo,slow,paused,bay,room:room?.name,yard,arrived,future};
  });
  console.log(result);
  assert.deepEqual(result.errors,[]);
  assert.equal(result.music,7);
  assert.equal(result.stereo,2);
  assert.equal(result.paused,0);
  assert.equal(result.future,0);
  assert.ok(result.slow&&result.bay&&result.yard&&result.arrived);
  assert.deepEqual(page.errs.filter(x=>x.startsWith('PAGE ')||x.includes('sound')||x.includes('Cannot decode')),[]);
}finally{await page.done();}
