// The original synthesiser covers cold starts and missing files.
import {SoundBank} from './soundbank.js';
import {clamp,rnd} from './util.js';
export class Audio{
  constructor(){this.ctx=null;this.vol=.8;this.mus=.5;this.ts=1;this.heat=0;this.last={};this.bank=new SoundBank(this);}
  start(){if(this.ctx){this.ctx.resume();return;}
    try{const c=this.ctx=new(window.AudioContext||window.webkitAudioContext)();
      this.out=c.createGain();this.out.gain.value=this.vol;const cp=c.createDynamicsCompressor();cp.threshold.value=-16;cp.ratio.value=7;cp.attack.value=.002;cp.release.value=.14;
      this.lp=c.createBiquadFilter();this.lp.type='lowpass';this.lp.frequency.value=19000;
      this.sfx=c.createGain();this.sfx.connect(this.lp);this.mg=c.createGain();this.mg.gain.value=this.mus*.5;this.mg.connect(cp);this.dry=c.createGain();this.dry.connect(cp);this.lp.connect(cp);cp.connect(this.out);this.out.connect(c.destination);
      const n=c.sampleRate*2;this.nb=c.createBuffer(1,n,c.sampleRate);const d=this.nb.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
      const rl=c.sampleRate*1.3|0,rb=c.createBuffer(2,rl,c.sampleRate);for(let k=0;k<2;k++){const q=rb.getChannelData(k);for(let i=0;i<rl;i++)q[i]=(Math.random()*2-1)*Math.pow(1-i/rl,3.2);}
      const rv=c.createConvolver();rv.buffer=rb;const rg=c.createGain();rg.gain.value=.115;this.sfx.connect(rv);rv.connect(rg);rg.connect(this.lp);
      const sh=c.createWaveShaper(),cv=new Float32Array(256);for(let i=0;i<256;i++)cv[i]=Math.tanh((i/128-1)*3);sh.curve=cv;this.dist=sh;const bf=this.bf=c.createBiquadFilter();bf.type='lowpass';bf.frequency.value=500;bf.Q.value=6;sh.connect(bf);bf.connect(this.mg);
      this.step=0;this.next=c.currentTime+.1;this.loading=this.bank.start();}catch(e){this.ctx=null;}}
  setMusic(v){this.mus=v;if(this.ctx)this.mg.gain.setTargetAtTime(v*.5,this.ctx.currentTime,.02);}
  setVol(v){this.vol=v;if(this.ctx)this.out.gain.value=v;}
  slow(ts,f){this.ts=ts;if(this.ctx){this.lp.frequency.setTargetAtTime(f>.3?1500:19000,this.ctx.currentTime,.08);}}
  at(p,l){if(!l||!p)return{g:1,pan:0};const dx=p.x-l.x,dz=p.z-l.z,d=Math.hypot(dx,dz);return{g:1/(1+d*.1+d*d*.006),pan:clamp((dx*Math.cos(l.yaw)-dz*Math.sin(l.yaw))/(d+2),-.8,.8)};}
  chain(g,pan,t,len){const c=this.ctx,a=c.createGain(),p=c.createStereoPanner();p.pan.value=pan;a.connect(p);p.connect(this.sfx);a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0008,t+len);return a;}
  noise(g,len,f0,f1,pan=0,type='lowpass',q=.8,dl=0){const c=this.ctx,t=c.currentTime+dl,r=clamp(this.ts*1.1+.1,.35,1);len/=r;const s=c.createBufferSource();s.buffer=this.nb;s.playbackRate.value=r;const f=c.createBiquadFilter();f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0*r,t);f.frequency.exponentialRampToValueAtTime(Math.max(30,f1*r),t+len);s.connect(f);f.connect(this.chain(g,pan,t,len));s.start(t,Math.random());s.stop(t+len);}
  tone(g,len,f0,f1,pan=0,type='sine',dl=0){const c=this.ctx,t=c.currentTime+dl,r=clamp(this.ts*1.1+.1,.35,1);len/=r;const o=c.createOscillator();o.type=type;o.frequency.setValueAtTime(f0*r,t);o.frequency.exponentialRampToValueAtTime(Math.max(18,f1*r),t+len);o.connect(this.chain(g,pan,t,len));o.start(t);o.stop(t+len);}
  play(n,pos,lis,k=1,take){if(!this.ctx)return;const now=this.ctx.currentTime,gap={stepFoe:.075,alert:.21,bulletBy:.12,casing:.083,ricochet:.1,uiMove:.075,boomBig:.15,hit:.035,clank:.05,block:.04,eshot:.05,glass:.05,step:.1,boom:.05,break:.05,zap:.12,saw:.06,bark:.12,bonk:.08,key:.045}[n]||.01;if(now-(this.last[n]??-1)<gap)return;
    const{g:v,pan}=this.at(pos,lis),g=v*k;if(g<.02)return;
    this.last[n]=now;
    if(this.bank.play(n,g,pan,take))return;
    this.bank.pending(n,g,pan,take);
    const N=(...a)=>this.noise(...a),T=(...a)=>this.tone(...a),j=rnd(.92,1.08);
    switch(n){
      case'smg':N(.5*g,.13,5200*j,500,pan);T(.5*g,.09,240*j,60,pan,'square');N(.2*g,.03,9000,6000,pan,'highpass');break;
      case'shotgun':N(1*g,.34,4200,180,pan);T(.9*g,.24,170,34,pan);N(.25*g,.05,3000,2000,pan,'bandpass',3,.34);N(.25*g,.05,2200,1800,pan,'bandpass',3,.44);break;
      case'rotary':N(.5*g,.1,3600*j,400,pan);T(.5*g,.08,160*j,50,pan,'sawtooth');break;
      case'rail':T(1*g,.5,1900,55,pan,'sawtooth');T(.5*g,.9,3200,300,pan);N(1*g,.4,8000,200,pan);break;
      case'saw':T(.16*g,.35,rnd(1900,2600),rnd(1100,1500),pan,'sawtooth');N(.3*g,.2,7000,3000,pan,'highpass');break;
      case'dart':N(.35*g,.1,5000,1500,pan,'bandpass',2);T(.3*g,.16,1400,500,pan);break;
      case'hack':[880,1320,660,1760,990].forEach((f,i)=>T(.16*g,.07,f,f,pan,'square',i*.06));break;
      case'disco':for(let i=0;i<18;i++){const t=i*.25;if(i%2===0)T(.9*g,.16,150,42,pan,'sine',t);else N(.25*g,.06,9000,7000,pan,'highpass',1,t);T(.28*g,.13,[110,110,220,110,165,196,220,131][i%8],[110,110,220,110,165,196,220,131][i%8],pan,'sawtooth',t);if(i%4===2)[440,554,659].forEach(f=>T(.1*g,.16,f,f,pan,'square',t));}break;
      case'rocket':N(.7*g,.55,900,3000,pan,'bandpass',1);T(.6*g,.3,120,40,pan);break;
      case'eshot':N(.3*g,.11,3000*j,500,pan);T(.3*g,.12,700*j,140,pan,'square');break;
      case'boom':N(1.3*g,1.1,1600,50,pan);T(1.3*g,.7,95,22,pan);N(.5*g,.16,6000,900,pan);break;
      case'glass':for(let i=0;i<5;i++)T(.11*g,rnd(.1,.4),rnd(2500,6500),rnd(1800,4000),pan,'triangle',i*.025);N(.4*g,.3,7000,4000,pan,'highpass');break;
      case'clank':T(.2*g,.18,rnd(300,900),rnd(150,300),pan,'triangle');N(.2*g,.07,3000,1200,pan,'bandpass',4);break;
      case'break':N(.6*g,.3,2400,200,pan);T(.4*g,.2,190,50,pan,'square');break;
      case'block':N(.35*g,.16,1700*j,250,pan);break;
      case'hit':T(.17*g,.05,1500,1100,pan,'square');break;
      case'head':T(.25*g,.12,2300,1700,pan,'triangle');break;
      case'kill':T(.28*g,.1,1150,500,pan,'square');N(.5*g,.25,1800,200,pan);break;
      case'hurt':N(.45*g,.16,900,200,pan);T(.4*g,.12,130,60,pan,'sawtooth');break;
      case'step':N(.13*g,.08,420*j,120,pan);T(.1*g,.06,90,50,pan);break;
      case'dive':N(.4,.5,400,1600,0,'bandpass',1.2);break;
      case'land':N(.6*g,.25,700,80,pan);T(.6*g,.2,80,28,pan);break;
      case'slowon':T(.45,.8,420,45,0,'sawtooth');N(.3,.8,3500,150);break;
      case'slowoff':T(.25,.35,80,420,0,'sawtooth');break;
      case'pick':T(.2,.09,620,620,0,'triangle');T(.2,.13,930,930,0,'triangle',.07);break;
      case'empty':T(.14,.03,900,700,0,'square');break;
      case'reload':N(.3,.05,2600,1600,0,'bandpass',4);N(.35,.07,1700,900,0,'bandpass',4,.16);break;
      case'door':N(.5*g,.55,300,800,pan,'bandpass',2);T(.3*g,.5,70,110,pan,'sawtooth');break;
      case'vent':N(1.1,3.2,500,2600,pan,'bandpass',.7);break;
      case'shock':N(1,.7,2400,60);T(1.1,.8,160,24);break;
      case'alarm':for(let i=0;i<3;i++){T(.14,.28,640,640,0,'square',i*.55);T(.14,.25,480,480,0,'square',i*.55+.28);}break;
      case'goal':[440,554,659,880].forEach((f,i)=>T(.2,.35,f,f,0,'triangle',i*.09));break;
      case'order':N(.5,.03,3400,1800,0,'bandpass',3);T(.16,.05,1250,1250,0,'square',.05);T(.16,.09,1660,1660,0,'square',.12);N(.1,.5,2400,2000,0,'bandpass',2,.1);break;
      case'key':N(.1*g,.018,rnd(3200,4800),2600,0,'bandpass',5);T(.035*g,.02,rnd(1500,1900),1500,0,'square');break;
      case'late':T(.13,.07,980,980,0,'square');break;
      case'tele':T(.25*g,.35,180,1300,pan,'sawtooth');break;
      case'zap':for(let i=0;i<6;i++)N(.5*g,rnd(.03,.09),rnd(3000,8000),rnd(800,3000),pan,'bandpass',2,i*rnd(.03,.07));T(.35*g,.5,110,90,pan,'sawtooth');break;
      case'ice':N(.6*g,.7,9000,2500,pan,'highpass');for(let i=0;i<5;i++)T(.1*g,rnd(.2,.6),rnd(3000,6000),rnd(2500,5000),pan,'triangle',i*.05);break;
      case'grav':T(.7*g,1.6,60,240,pan,'sine');T(.3*g,1.6,90,360,pan,'triangle');break;
      case'sizzle':N(.5*g,1.6,6000,2500,pan,'highpass');break;
      case'inflate':T(.3*g,1.4,140,900,pan,'triangle');N(.2*g,1.4,800,3000,pan,'bandpass',3);break;
      case'pop':T(.6*g,.16,900,90,pan,'square');break;
      case'bonk':T(.6*g,.22,420,130,pan,'triangle');T(.3*g,.3,640,600,pan,'sine');break;
      case'whoa':T(.25*g,.35,300,820,pan,'square');T(.25*g,.9,820,120,pan,'square',.33);break;
      case'shutdown':[620,490,370,240].forEach((f,i)=>T(.2*g,.22,f,f*.96,pan,'square',i*.2));break;
      case'swish':N(.35*g,.2,900,3500,pan,'bandpass',2);break;
      case'rev':T(.4*g,.75,70,300,pan,'sawtooth');N(.3*g,.7,700,2600,pan,'bandpass',2);break;
      case'beam':T(.5*g,1.9,210,170,pan,'sawtooth');T(.3*g,1.9,317,260,pan,'sawtooth');N(.35*g,1.9,2600,1800,pan,'bandpass',1);break;
      case'bark':{const b=rnd(180,420);for(let i=0;i<4+Math.random()*3;i++)T(.13*g,.07,b*rnd(.7,1.6),b*rnd(.7,1.6),pan,'square',i*.085);break;}
      case'beat':T(.5,.12,62,40);T(.35,.12,52,34,0,'sine',.16);break;
      default:this.extra?.[n]?.(N,T,g,pan);
    }}
  // Simple 16-step industrial sequencer; `heat` 0..1 follows the fight.
  music(G){const c=this.ctx;if(!c)return;
    if(G)this.bank.update(G);
    if(this.bank.score())return;
    if(this.next<c.currentTime-.3)this.next=c.currentTime;
    const h=this.heat;
    while(this.next<c.currentTime+.12){const s=this.step%16,b=(this.step>>4)%8,t=this.next,sp=60/118/4*(this.ts<.6?1.5:1);
      const root=[41.2,41.2,49,36.7,41.2,41.2,55,49][b];
      const o=(f,g,l,ty,dst)=>{const x=c.createOscillator(),a=c.createGain();x.type=ty;x.frequency.value=f;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+.008);a.gain.exponentialRampToValueAtTime(.001,t+l);x.connect(a);a.connect(dst);x.start(t);x.stop(t+l+.02);return x;};
      const nz=(g,l,f)=>{const x=c.createBufferSource(),a=c.createGain(),q=c.createBiquadFilter();x.buffer=this.nb;q.type='highpass';q.frequency.value=f;a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.001,t+l);x.connect(q);q.connect(a);a.connect(this.mg);x.start(t,Math.random());x.stop(t+l);};
      const q=this.calm,kick=(g=.9)=>{const k=o(120,g,.2,'sine',this.mg);k.frequency.setValueAtTime(140,t);k.frequency.exponentialRampToValueAtTime(40,t+.11);};
      // slow motion strips the track to a drone and a pulse; leaving it brings everything back with a crash
      if(q){if(s%8===0){o(root*2,.22,1.6,'triangle',this.mg);o(root*3,.1,1.6,'sine',this.mg);o(root,.3,1.6,'sawtooth',this.dist);}this.was=1;}
      else if(h>.25){if(this.was){this.was=0;nz(.6,1.3,2600);kick(1.1);}
        if(s%4===0||h>.85&&(s===10||s===15))kick();
        if(s%8===4){nz(.35,.16,1400);if(h>.8)nz(.2,.3,900);}if(s%2===0||h>.6)nz(s%4===2?.14:.06,.045,7500);if(b===7&&s>11&&h>.5)nz(.3,.07,900+s*90);
        if([1,0,1,1,0,1,0,1,1,0,1,0,1,1,0,1][s])o(root*(s===7||s===13?2:1),.5,.13,'sawtooth',this.dist);
        if(h>.55&&s%2===1)o(root*4*[1,1.2,1.5,2,1.5,1.2,1.78,1.5][s>>1],.04,.1,'sawtooth',this.mg);
        if(h>.72&&[0,3,6,10,12].includes(s))o(root*8*[1,1.2,1.5,1.2,1.78][[0,3,6,10,12].indexOf(s)],.055,.16,'square',this.mg);
        if(h>.88&&[0,6].includes(s)){o(root*2,.3,.5,'sawtooth',this.dist);o(root*3,.3,.5,'sawtooth',this.dist);if(s===0&&b%4===0)nz(.4,1.1,3200);}}
      else{if(s===0)o(root*2,.16,2.1,'triangle',this.mg);if(s===0)o(root,.28,2.1,'sawtooth',this.dist);if(s%8===6)o(root*12,.03,.5,'sine',this.mg);}
      this.bf.frequency.setTargetAtTime(260+h*900,t,.1);this.next+=sp;this.step++;}}
}
