// Keep audio paths relative to the module so subdirectory deployments work.
import {clamp,rnd,smooth} from './util.js';
const base=new URL('../audio/',import.meta.url);
const stems=['musCalm','musBass','musDrums','musDrive','musLead','musPeak','musSlow'];
const rooms={hangar:'ambBay',hall:'ambHall',foundry:'ambFoundry',bridge:'ambBridge'};
const prime=['uiPick','uiBack','torpHit','torpLeak','torpBurst','botRise'];
const first=[...prime,'order','key','step','smg','hit','kill','boom','land','shotgun','rotary','slowon','slowoff'];
const yard=['ambYard','musYard','weldLoop','yardTurn','yardArm','partIn','partDone','partUndo','hammer','headPing'];
const wreck='loaderGo bowTear airRush wingTear shipSnap tailTear podBreak turretFire lockGo hullGroan airBack coolantGo reactorLoop windowDive finalBlast ambSpace thrustLoop thrustGo hullStep hullHit'.split(' ');

async function fetchAsset(file){
  const r=await fetch(new URL(file,base));
  if(!r.ok)throw Error(file+' '+r.status);
  return r;
}
// On the playable link short sounds share files: 'pack1.mp3#start-end' (tools/pack_audio.mjs).
const packs={};
async function fetchSound(file){
  const [name,range]=file.split('#');
  if(!range)return (await fetchAsset(name)).arrayBuffer();
  const all=await(packs[name]??=fetchAsset(name).then(r=>r.arrayBuffer()).catch(e=>{delete packs[name];throw e;}));
  return all.slice(...range.split('-').map(Number));
}
export class SoundBank{
  constructor(audio){
    this.audio=audio;
    this.entries={};
    this.loops=new Map();
    this.voices=new Set();
    this.generation=0;
    this.ready=fetchAsset('sounds.json').then(r=>r.json()).then(list=>{
      this.entries=list;
      // Only prime very short first-click / arrival cues before audio is unlocked.
      for(const name of prime)this.fetchTake(name,0);
    }).catch(e=>console.warn('Using synthesised audio',e));
  }
  fetchTake(name,i){
    const b=this.entries[name];
    if(!b)return;
    b.raw??=[];
    return b.raw[i]??=fetchSound(b.files[i])
      .catch(e=>{console.warn('Missing sound',name,e);return null;});
  }
  async load(name,i=0){
    const b=this.entries[name];
    if(!b||!this.audio.ctx)return;
    b.jobs??=[];b.buffers??=[];
    return b.jobs[i]??=(async()=>{
      try{
        const raw=await this.fetchTake(name,i);
        if(raw)b.buffers[i]=await this.audio.ctx.decodeAudioData(raw);
      }catch(e){console.warn('Cannot decode',b.files[i],e);}
      finally{b.raw[i]=null;}
    })();
  }
  async prepare(names){
    await this.ready;
    const jobs=[];
    for(const n of names){
      const b=this.entries[n];
      if(b)b.files.forEach((_,i)=>jobs.push([n,i]));
    }
    // Load the first take of every event before filling out rotations.
    jobs.sort((a,b)=>a[1]-b[1]);
    let i=0;
    const worker=async()=>{while(i<jobs.length)await this.load(...jobs[i++]);};
    await Promise.all(Array.from({length:5},worker));
  }
  async start(){
    await this.ready;
    const rest=Object.keys(this.entries).filter(n=>this.entries[n].batch===1&&!n.startsWith('amb')&&!yard.includes(n));
    await this.prepare([...new Set([...first,...stems,...rest])]);
  }
  scene(mode,more){
    this.reset();
    if(more)this.some(more);
    if(mode==='wreck')this.prepare(wreck);
    if(mode==='garage')this.prepare(yard);
    if(mode==='map')this.some(/^(map|musMap|deckOpen|torp|botRise)/);
  }
  // fetch every sound whose name matches
  some(re){this.ready.then(()=>this.prepare(Object.keys(this.entries).filter(n=>re.test(n))));}
  // a room from js/places has its own hum, named after its key: ward, ambWard
  hum(W,r){const k=W.stops?.find(q=>q.room===r)?.key,n=k&&'amb'+k[0].toUpperCase()+k.slice(1);return this.entries[n]?n:rooms[r?.theme]||'ambHall';}
  reset(){
    this.generation++;
    this.entranceUntil=this.impactUntil=0;
    this.slow=false;
    for(const handle of this.voices)handle.stop(handle.musicLoop ? .42 : .045);
    this.loops.clear();
  }
  // First gesture unlocks decoding. Give pre-fetched arrival/UI cues a short
  // deadline, and never replay a late sound in the next scene.
  pending(name,g,pan,take){
    if(!prime.includes(name))return;
    const stamp=this.generation,at=this.audio.ctx.currentTime;
    this.ready.then(()=>this.load(name,(take??1)-1)).then(()=>{
      if(stamp===this.generation&&this.audio.ctx.currentTime-at<.12)this.play(name,g,pan,take);
    });
  }
  play(name,volume=1,pan=0,take,when){
    const a=this.audio,c=a.ctx,b=this.entries[name];
    if(!c||!b?.buffers?.some(Boolean))return null;
    if(take!=null&&!b.buffers[take-1])return null;
    let i=take===undefined?((b.last??-1)+1)%b.files.length:take-1;
    if(!b.buffers[i])i=b.buffers.findIndex(Boolean);
    b.last=i;
    const s=c.createBufferSource(),v=c.createGain(),p=c.createStereoPanner();
    const music=b.bus==='music',fixed=music||b.fixed,start=when??c.currentTime;
    s.buffer=b.buffers[i];
    if(b.loop){s.loop=true;[s.loopStart,s.loopEnd]=b.loop;}
    v.gain.value=volume*b.gain;p.pan.value=pan;
    s.connect(v);v.connect(p);
    const clear=this.space&&/^(thrustGo|thrustLoop|smg|rotary|shotgun|rail|rocket|saw|dart|pop|holeFire)$/.test(name);
    p.connect(music?a.mg:b.fixed||clear?a.dry:a.sfx);
    s.playbackRate.value=fixed?1:this.speed()*(s.loop?1:rnd(.971,1.029));
    s.start(start,s.loop?s.loopStart:0);
    if(name==='musBoss')this.entranceUntil=start+2.1;
    if(volume>.45&&['boomBig','rail','bossDie','rexDeath','ramDeath','patchDie','finalBlast'].includes(name))this.impactUntil=start+.22;
    let lastGain=volume,lastPan=pan,lastRate=s.playbackRate.value;
    const h={
      musicLoop:music&&s.loop,
      set(g,pan=0,rate=1,fade=.055){
        const t=c.currentTime;
        if(lastGain!==g){v.gain.setTargetAtTime(g*b.gain,t,fade);lastGain=g;}
        if(!music&&lastPan!==pan){p.pan.setTargetAtTime(pan,t,.05);lastPan=pan;}
        if(!fixed&&lastRate!==rate){s.playbackRate.setTargetAtTime(rate,t,.045);lastRate=rate;}
      },
      stop(fade=.12){
        if(h.stopped)return;
        h.stopped=true;
        v.gain.setTargetAtTime(0,c.currentTime,fade/4);
        s.stop(c.currentTime+fade*1.5);
      }
    };
    // Only the synchronized combat stems persist across scene changes.
    if(!music||!s.loop||!stems.includes(name)){
      this.voices.add(h);
      s.onended=()=>this.voices.delete(h);
    }
    return h;
  }
  speed(){return clamp(this.audio.ts*1.1+.1,.35,1);}
  // Call once per present(), including while paused. Share one voice per family
  // across a crowd, following the closest active source with a smoothed pan.
  update(G){
    const a=this.audio;
    if(!a.ctx)return;
    this.space=G.space.on;
    const p=G.player,garage=G.garage.on,active=G.state==='play';
    const desired=new Map();
    const want=(name,pos,amount=1,rate=1)=>{
      const {g,pan}=a.at(pos,p),gain=amount*g;
      if(gain>.018&&gain>(desired.get(name)?.gain||0))desired.set(name,{gain,pan,rate});
    };
    const map=G.state==='map'&&G.war.on;
    const boss=active&&G.mode!=='maze'&&(G.enemies.some(e=>e.alive&&e.boss&&!e.hidden&&(!e.craft||e.big))||
      (G.mode==='gladiator'&&G.mission.S.ph==='owner'));
    // A scripted mission theme takes precedence over the general boss loop.
    const track=active&&(G.mission.music||(boss?'musPit':null));
    const duck=a.ctx.currentTime<this.impactUntil ? .74 : 1;
    const entrance=a.ctx.currentTime<this.entranceUntil;
    const film=G.movie?.on;
    if(film)for(const [n,k] of G.movie.loops)want(n,null,k);
    else if(map){
      const state=G.war.map.state;
      want('musMap',null,state.fly||state.jump!=null||state.act ? .22 : 1);
    }else if(garage){
      const y=G.garage;
      want('ambYard');want('musYard');
      if(y.turning)want('yardTurn');
      if(y.welding||y.yard.torchOn)want('weldLoop',null,y.welding?.85:.29);
    }else if(active){
      const space=G.space.on;
      const room=/^(dinos|gladiator)$/.test(G.mode)?'ambPit':G.mode==='airraid'?'ambDesert':null;
      want(space?'ambSpace':room||this.hum(G.world,G.world.roomAt(p.x,p.z)));
      if(track)want(track,null,entrance ? .35 : duck);
      if(G.world.arena?.lavaOn)want('pitLava',null,.44);
      const props=G.world.chaos;
      if(props){
        for(const {p} of props.rolls)want(p.t==='turbine'?'turbineRun':'rollLoop',p,.78);
        for(const {p} of props.arms)want('armMad',p,.68);
        for(const d of props.pud)if(d.hot>0)want('floodZap',d,.56);
        for(const s of props.saws)if(s.k>.45&&s.m.visible)want('pitBlades',{x:s.px,z:s.pz},s.k*.72);
      }
      if(p.spinG>.08)want('spinLoop',null,p.spinG,.5+p.spinG*.5);
      if(p.alive&&p.hp<p.max*.22)want('lowHull');
      if(G.ars.held)want('gravHold');
      for(const w of G.ars.wells)want('holeLoop',w);
      for(const h of G.hz.a)want(h.k+'Loop',h);
      for(const e of G.enemies)if(e.alive&&!e.drop){
        if(e.n==='tyrant'&&e.act==='fire')want('furnace',e,1.3);
        else if(e.n==='ram'&&e.act==='run')want('ramRun',e,1.2);
        else if(e.crawl&&!e.u)want('crawl',e);
        else if(e.t.fly)want('waspLoop',e);
        else if(e.t.charge)want('wheelLoop',e,1,e.dash>0?1.5:.9);
      }
      if(space&&G.space.thrust)want('thrustLoop');
      for(const q of G.mission.loops?.()||[])want(...q);
      const m=G.mission.S;
      if(m?.loop)want(m.loop);
      if(G.mode==='ram'&&(m.ph==='smash'||m.ph==='out'))want('thrustLoop',null,.67,.65+m.power*.35);
      if(G.mode==='wreck'&&m.ph==='run')want('reactorLoop',null,1,1.65-.65*m.left/55);
    }
    for(const [n,h] of this.loops)if(!desired.has(n)){h.stop(n.startsWith('amb')||n.startsWith('mus') ? .6 : .16);this.loops.delete(n);}
    for(const [n,{gain,pan,rate}] of desired){
      let h=this.loops.get(n);
      if(!h){
        if(!this.entries[n]?.loop)continue;
        h=this.play(n,0,pan);
        if(!h){if(!this.entries[n].jobs)this.load(n);continue;}
        this.loops.set(n,h);
      }
      const suspend=n===track&&a.calm;
      h.set(suspend?0:gain,pan,rate*this.speed(),suspend ? .06 : n.startsWith('mus')||n.startsWith('amb') ? .22 : .055);
    }
    this.quiet=film||this.loops.has('musYard')||this.loops.has('musMap')||['dead','won','over'].includes(G.state);
    this.bed=this.loops.has(track) ? 0 : entrance ? .35 : duck;
    this.paused=G.state==='pause'||G.state==='perk';
  }
  score(){
    const a=this.audio,c=a.ctx;
    if(!this.layers&&stems.every(n=>this.entries[n]?.buffers?.[0])){
      const start=c.currentTime+.055;
      this.layers=stems.map(n=>this.play(n,0,0,1,start));
    }
    // A quiet drone can start while the remaining layers decode.
    if(!this.layers){
      if(!this.quiet&&!this.bridge)this.bridge=this.play('musCalm',0);
      this.bridge?.set(this.quiet?0:this.bed,0,1,.2);
      return;
    }
    if(this.bridge){this.bridge.stop(.25);this.bridge=null;}
    const slow=a.calm&&!this.paused&&!this.quiet;
    if(this.slow&&!slow&&!this.paused&&!this.quiet)this.play('musBack');
    this.slow=slow;
    const h=this.paused?0:a.heat;
    const rise=t=>smooth(t-.045,t+.045,h),battle=rise(.25);
    const gains=[1-battle,battle,battle,rise(.55),rise(.70),rise(.88)];
    const level=this.quiet||slow ? 0 : this.bed;
    gains.forEach((g,i)=>this.layers[i].set(g*level,0,1,slow ? .06 : .14));
    this.layers[6].set(slow?1:0,0,1,.09);
  }
}
