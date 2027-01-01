// Every sound is synthesised at run time, so there are no audio files to load.
import {clamp,rnd} from './util.js';
export class Audio{
  constructor(){this.ctx=null;this.vol=.8;this.mus=.5;this.ts=1;this.heat=0;this.last={};}
  start(){if(this.ctx){this.ctx.resume();return;}
    try{const c=this.ctx=new(window.AudioContext||window.webkitAudioContext)();
      this.out=c.createGain();this.out.gain.value=this.vol;const cp=c.createDynamicsCompressor();cp.threshold.value=-16;cp.ratio.value=7;cp.attack.value=.002;cp.release.value=.14;
      this.lp=c.createBiquadFilter();this.lp.type='lowpass';this.lp.frequency.value=19000;
      this.sfx=c.createGain();this.sfx.connect(this.lp);this.mg=c.createGain();this.mg.gain.value=this.mus*.5;this.mg.connect(this.lp);this.lp.connect(cp);cp.connect(this.out);this.out.connect(c.destination);
      const n=c.sampleRate*2;this.nb=c.createBuffer(1,n,c.sampleRate);const d=this.nb.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
      const rl=c.sampleRate*1.3|0,rb=c.createBuffer(2,rl,c.sampleRate);for(let k=0;k<2;k++){const q=rb.getChannelData(k);for(let i=0;i<rl;i++)q[i]=(Math.random()*2-1)*Math.pow(1-i/rl,3.2);}
      const rv=c.createConvolver();rv.buffer=rb;const rg=c.createGain();rg.gain.value=.22;this.sfx.connect(rv);rv.connect(rg);rg.connect(this.lp);
      const sh=c.createWaveShaper(),cv=new Float32Array(256);for(let i=0;i<256;i++)cv[i]=Math.tanh((i/128-1)*3);sh.curve=cv;this.dist=sh;const bf=this.bf=c.createBiquadFilter();bf.type='lowpass';bf.frequency.value=500;bf.Q.value=6;sh.connect(bf);bf.connect(this.mg);
      this.step=0;this.next=c.currentTime+.1;}catch(e){this.ctx=null;}}
  setVol(v){this.vol=v;if(this.ctx)this.out.gain.value=v;}
  slow(ts,f){this.ts=ts;if(this.ctx){this.lp.frequency.setTargetAtTime(f>.3?1500:19000,this.ctx.currentTime,.08);}}
  at(p,l){if(!l||!p)return{g:1,pan:0};const dx=p.x-l.x,dz=p.z-l.z,d=Math.hypot(dx,dz);return{g:1/(1+d*.1+d*d*.006),pan:clamp((dx*Math.cos(l.yaw)-dz*Math.sin(l.yaw))/(d+2),-.8,.8)};}
  chain(g,pan,t,len){const c=this.ctx,a=c.createGain(),p=c.createStereoPanner();p.pan.value=pan;a.connect(p);p.connect(this.sfx);a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0008,t+len);return a;}
  noise(g,len,f0,f1,pan=0,type='lowpass',q=.8,dl=0){const c=this.ctx,t=c.currentTime+dl,r=clamp(this.ts*1.1+.1,.35,1);len/=r;const s=c.createBufferSource();s.buffer=this.nb;s.playbackRate.value=r;const f=c.createBiquadFilter();f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0*r,t);f.frequency.exponentialRampToValueAtTime(Math.max(30,f1*r),t+len);s.connect(f);f.connect(this.chain(g,pan,t,len));s.start(t,Math.random());s.stop(t+len);}
  tone(g,len,f0,f1,pan=0,type='sine',dl=0){const c=this.ctx,t=c.currentTime+dl,r=clamp(this.ts*1.1+.1,.35,1);len/=r;const o=c.createOscillator();o.type=type;o.frequency.setValueAtTime(f0*r,t);o.frequency.exponentialRampToValueAtTime(Math.max(18,f1*r),t+len);o.connect(this.chain(g,pan,t,len));o.start(t);o.stop(t+len);}
  play(n,pos,lis,k=1){if(!this.ctx)return;const now=this.ctx.currentTime,gap={hit:.035,clank:.05,block:.04,eshot:.05,glass:.05,step:.1,boom:.05,break:.05}[n]||.01;if(now-(this.last[n]||0)<gap)return;this.last[n]=now;
    const{g:v,pan}=this.at(pos,lis),g=v*k;if(g<.02)return;const N=(...a)=>this.noise(...a),T=(...a)=>this.tone(...a),j=rnd(.92,1.08);
    switch(n){
      case'smg':N(.5*g,.13,5200*j,500,pan);T(.5*g,.09,240*j,60,pan,'square');N(.2*g,.03,9000,6000,pan,'highpass');break;
      case'shotgun':N(1*g,.34,4200,180,pan);T(.9*g,.24,170,34,pan);N(.25*g,.05,3000,2000,pan,'bandpass',3,.34);N(.25*g,.05,2200,1800,pan,'bandpass',3,.44);break;
      case'rotary':N(.5*g,.1,3600*j,400,pan);T(.5*g,.08,160*j,50,pan,'sawtooth');break;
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
      case'tele':T(.25*g,.35,180,1300,pan,'sawtooth');break;
      case'beat':T(.5,.12,62,40);T(.35,.12,52,34,0,'sine',.16);break;
    }}
  // Simple 16-step industrial sequencer; `heat` 0..1 follows the fight.
  music(){const c=this.ctx;if(!c)return;const h=this.heat;
    while(this.next<c.currentTime+.12){const s=this.step%16,b=(this.step>>4)%8,t=this.next,sp=60/118/4*(this.ts<.6?1.5:1);
      const root=[41.2,41.2,49,36.7,41.2,41.2,55,49][b];
      const o=(f,g,l,ty,dst)=>{const x=c.createOscillator(),a=c.createGain();x.type=ty;x.frequency.value=f;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+.008);a.gain.exponentialRampToValueAtTime(.001,t+l);x.connect(a);a.connect(dst);x.start(t);x.stop(t+l+.02);return x;};
      const nz=(g,l,f)=>{const x=c.createBufferSource(),a=c.createGain(),q=c.createBiquadFilter();x.buffer=this.nb;q.type='highpass';q.frequency.value=f;a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.001,t+l);x.connect(q);q.connect(a);a.connect(this.mg);x.start(t,Math.random());x.stop(t+l);};
      if(h>.25){if(s%4===0){const k=o(120,.9,.2,'sine',this.mg);k.frequency.setValueAtTime(140,t);k.frequency.exponentialRampToValueAtTime(40,t+.11);}
        if(s%8===4)nz(.35,.16,1400);if(s%2===0||h>.7)nz(s%4===2?.14:.06,.045,7500);
        if([1,0,1,1,0,1,0,1,1,0,1,0,1,1,0,1][s]){o(root*(s===7||s===13?2:1),.5,.13,'sawtooth',this.dist);}
        if(h>.7&&[0,3,6,10,12].includes(s))o(root*8*[1,1.2,1.5,1.2,1.78][[0,3,6,10,12].indexOf(s)],.05,.16,'square',this.mg);}
      else{if(s===0)o(root*2,.16,2.1,'triangle',this.mg);if(s===0)o(root,.28,2.1,'sawtooth',this.dist);if(s%8===6)o(root*12,.03,.5,'sine',this.mg);}
      this.bf.frequency.setTargetAtTime(260+h*900,t,.1);this.next+=sp;this.step++;}}
}
