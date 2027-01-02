// Short mechanical effects cover cold starts and missing samples.
import {SoundBank} from './soundbank.js';
import {clamp,rnd} from './util.js';
export class Audio{
  constructor(){this.ctx=null;this.vol=.8;this.mus=.5;this.ts=1;this.heat=0;this.last={};this.bank=new SoundBank(this);}
  start(){if(this.ctx){this.ctx.resume();return;}
    try{const c=this.ctx=new(window.AudioContext||window.webkitAudioContext)();
      this.out=c.createGain();this.out.gain.value=this.vol;const cp=c.createDynamicsCompressor();cp.threshold.value=-16;cp.ratio.value=7;cp.attack.value=.002;cp.release.value=.14;
      this.lp=c.createBiquadFilter();this.lp.type='lowpass';this.lp.frequency.value=19000;
      this.sfx=c.createGain();this.sfx.connect(this.lp);this.mg=c.createGain();this.mg.gain.value=this.mus*.66;this.duck=c.createGain();this.duck.connect(cp);this.mg.connect(this.duck);this.dry=c.createGain();this.dry.connect(cp);this.lp.connect(this.duck);cp.connect(this.out);this.out.connect(c.destination);
      const n=c.sampleRate*2;this.nb=c.createBuffer(1,n,c.sampleRate);const d=this.nb.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
      const rl=c.sampleRate*1.3|0,rb=c.createBuffer(2,rl,c.sampleRate);for(let k=0;k<2;k++){const q=rb.getChannelData(k);for(let i=0;i<rl;i++)q[i]=(Math.random()*2-1)*Math.pow(1-i/rl,3.2);}
      const rv=c.createConvolver();rv.buffer=rb;const rg=c.createGain();rg.gain.value=.115;this.sfx.connect(rv);rv.connect(rg);rg.connect(this.lp);
      this.loading=this.bank.start();}catch(e){this.ctx=null;}}
  aftermath(){
    if(!this.duck)return;
    const c=this.ctx,t=c.currentTime,g=this.duck.gain;
    g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);
    g.linearRampToValueAtTime(.16,t+.1);g.setTargetAtTime(1,t+.45,.34);
    const ring=c.createOscillator(),a=c.createGain();
    ring.frequency.setValueAtTime(1960,t);ring.frequency.exponentialRampToValueAtTime(1590,t+1.4);
    a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(.014,t+.13);
    a.gain.exponentialRampToValueAtTime(.0001,t+1.4);
    ring.connect(a);a.connect(this.dry);ring.start(t);ring.stop(t+1.42);
  }
  setMusic(v){this.mus=v;if(this.ctx)this.mg.gain.setTargetAtTime(v*.66,this.ctx.currentTime,.02);}
  setVol(v){this.vol=v;if(this.ctx)this.out.gain.value=v;}
  slow(ts,f){this.ts=ts;if(this.ctx){this.lp.frequency.setTargetAtTime(f>.3?1500:19000,this.ctx.currentTime,.08);}}
  at(p,l){if(!l||!p)return{g:1,pan:0};const dx=p.x-l.x,dz=p.z-l.z,d=Math.hypot(dx,dz);return{g:1/(1+d*.1+d*d*.006),pan:clamp((dx*Math.cos(l.yaw)-dz*Math.sin(l.yaw))/(d+2),-.8,.8)};}
  chain(g,pan,t,len){const c=this.ctx,a=c.createGain(),p=c.createStereoPanner();p.pan.value=pan;a.connect(p);p.connect(this.sfx);a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0008,t+len);return a;}
  noise(g,len,f0,f1,pan=0,type='lowpass',q=.8,dl=0){const c=this.ctx,t=c.currentTime+dl,r=clamp(this.ts*1.1+.1,.35,1);len/=r;const s=c.createBufferSource();s.buffer=this.nb;s.playbackRate.value=r;const f=c.createBiquadFilter();f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0*r,t);f.frequency.exponentialRampToValueAtTime(Math.max(30,f1*r),t+len);s.connect(f);f.connect(this.chain(g,pan,t,len));s.start(t,Math.random());s.stop(t+len);}
  tone(g,len,f0,f1,pan=0,type='sine',dl=0){const c=this.ctx,t=c.currentTime+dl,r=clamp(this.ts*1.1+.1,.35,1);len/=r;const o=c.createOscillator();o.type=type;o.frequency.setValueAtTime(f0*r,t);o.frequency.exponentialRampToValueAtTime(Math.max(18,f1*r),t+len);o.connect(this.chain(g,pan,t,len));o.start(t);o.stop(t+len);}
  play(n,pos,lis,k=1,take){if(!this.ctx||this.bank.entries[n]?.loop)return;const now=this.ctx.currentTime,gap={crowdCheer:.48,crowdRoar:.65,disco:3.8,crusherGo:.16,stepFoe:.075,alert:.21,bulletBy:.12,casing:.083,ricochet:.1,uiMove:.075,boomBig:.15,hit:.035,clank:.05,block:.04,eshot:.05,glass:.05,step:.1,boom:.05,break:.05,zap:.12,saw:.06,bark:.12,bonk:.08,key:.045}[n]||.01;if(now-(this.last[n]??-1)<gap)return;
    const{g:v,pan}=this.at(pos,lis),g=v*k;if(g<.02)return;
    this.last[n]=now;
    if(this.bank.play(n,g,pan,take))return;
    this.bank.pending(n,g,pan,take);
    if(this.bank.entries[n]?.bus==='music'||n.startsWith('mus'))return;
    const N=(...a)=>this.noise(...a),T=(...a)=>this.tone(...a),j=rnd(.92,1.08);
    switch(n){
      case'smg':case'rotary':case'eshot':
        N(.55*g,.16,4600*j,320,pan);T(.46*g,.11,174*j,52,pan);break;
      case'shotgun':case'rail':case'rocket':
        N(.94*g,.41,5100,155,pan);T(.89*g,.27,170,34,pan);
        N(.24*g,.09,2400,970,pan,'bandpass',2,.31);break;
      case'boom':case'boomBig':case'shock':case'torpHit':case'bossDie':
        N(1.3*g,1.1,1600,50,pan);T(1.3*g,.7,95,22,pan);N(.5*g,.16,6000,900,pan);break;
      case'glass':case'ice':case'break':case'zap':
        for(let i=0;i<5;i++)N(.46*g,.15,6400*j,1200,pan,'bandpass',2,i*.032);break;
      case'hurt':case'land':case'bonk':case'kill':case'pop':case'goal':
        N(.56*g,.28,1450*j,95,pan);T(.54*g,.24,125*j,32,pan);break;
      case'key':case'uiMove':case'billTick':
        N(.12*g,.024,2700*j,1100,pan,'bandpass',2);break;
      case'whoa':case'bark':case'shutdown':case'order':case'hack':
        N(.48*g,.42,2700*j,500,pan,'bandpass',2);N(.16*g,.12,1200,350,pan,'bandpass',3,.09);break;
      case'late':case'tele':case'alarm':case'alert':
        N(.64*g,.47,610,1250,pan,'bandpass',5);T(.16*g,.34,161*j,174*j,pan,'sawtooth');break;
      case'beam':case'rev':case'grav':case'door':case'slowon':case'slowoff':
        T(.4*g,.75,82,63,pan,'sawtooth');N(.35*g,.7,700,2100,pan,'bandpass',2);break;
      case'inflate':case'sizzle':case'vent':case'dive':case'swish':
        N(.46*g,.6,790,2550,pan,'bandpass');break;
      case'step':case'beat':
        N(.13*g,.08,420*j,120,pan);T(.1*g,.09,90,50,pan);break;
      default:
        if(this.extra?.[n])return this.extra[n](N,T,g,pan);
        N(.26*g,.09,2400*j,460,pan,'bandpass',2);T(.16*g,.07,154*j,66,pan);
    }}
  music(G){
    if(!this.ctx)return;
    this.bank.update(G);
    this.bank.score();
  }
}
