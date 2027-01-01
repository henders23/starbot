// Silly ways for robots to go, and the things they say about it.
import {clamp,damp,rnd,pick} from './util.js';
import {P} from './fx.js';
export const LINES={
  alert:['Intruder!','It has guns!','Who let that in?','Oh no. That one.','Threat level: eek'],
  head:['I can see my house!','Has anyone seen my head?','Wheee!','Body? BODY?','404: body not found'],
  chicken:['Who turned off the lights?','Marco!','*running noises*','I meant to do that'],
  jet:['Not the jetpack!','Too much thrust!','How do I land?','To infinity and OW'],
  swell:['I feel bloated','Pressure... nominal?','Uh oh','Stand back'],
  dance:['Error! Error! Boogie!','Does not compute!','I regret my firmware','Who pressed shuffle?'],
  plank:['Installing update 1 of 847','Low battery','Shutting down. Rude.','Please restart me','Nap time'],
  legs:['Legs, come back!','Legs out!','Freedom!','I quit!'],
  melt:['I\'ll be... ow ow ow','Warm! Warm!','Tell my toaster I love her','Is it hot in here?'],
  space:['In space, no oneeee','So long!','I forgot my keys!','Taxi!'],
  float:['I believe I can fly','Put me down!','Whoa, whoa!','I skipped this training'],
  ice:['C-c-cold','Chill, dude'],gun:['My gun!','That was expensive!','Fists it is','Plan B! PLAN B!'],leg:['My leg!','That one was my favourite','I have spares','Still standing!'],
  bonk:['Who put that there?','Ow','Brakes! BRAKES!','Stars...'],spin:['Mayday! Mayday!','I\'m getting dizzy','Left! No, LEFT!','Abandon me!'],flip:['Little help?','Not the belly!','I am a dead bug'],zap:['Bzzzzzt','Shocking!','My hair!'],hack:['I work for you now!','Changing sides!','New boss, who dis?','Sorry, friends!','I never liked them'],disco:['Is that... funk?','My legs! They\'re grooving!','Boogie protocol engaged','I can\'t stop!','Best. Battle. Ever.'],well:['Nooooooo','Is that a hole?','Physics, why!','This sucks!'],punch:['You ran out of bullets?','Hey!']};

const sing=(G,e)=>G.sound('whoa',e);
export function comedy(e,k){const G=e.G,r=e.r;e.com={k,t:0};e.ice=0;e.zap=0;e.topple=undefined;e.air=false;e.float=0;G.bark(e,k);G.stats.gags++;
  const c=e.com;switch(k){
    case'chicken':r.hide.head=true;G.flyHead(e);c.T=rnd(1.8,2.9);c.a=rnd(6.28);e.flail=true;break;
    case'jet':c.T=3;e.flail=true;e.fly2=true;e.vy=3;G.sound('rocket',e);break;
    case'swell':c.T=1.5;e.vx=e.vz=0;G.sound('inflate',e);break;
    case'dance':c.T=1.9;e.vx=e.vz=0;sing(G,e);break;
    case'plank':c.T=3;e.tx=Math.sin(e.yaw)*pick([1,-1]);e.tz=Math.cos(e.yaw)*(e.tx*Math.sin(e.yaw)>0?1:-1);e.vx=e.vz=0;G.sound('shutdown',e);break;
    case'legs':{const J=['torso','head','uaL','faL','uaR','faR'];G.pieces(e,J,e.vx,4.5,e.vz);for(const j of J)r.hide[j]=true;G.fx.sparks(e.x,e.y+1,e.z,0,1,0,22);c.T=rnd(2,3.2);c.a=rnd(6.28);break;}
    case'melt':c.T=2.4;e.vx=e.vz=0;e.flail=true;G.sound('sizzle',e);break;
    case'spin':c.T=4;c.vy=2;sing(G,e);break;
    case'roll':c.T=2.8;c.a=e.yaw;G.sound('rev',e);break;
    case'boss':c.T=2.6;e.vx=e.vz=0;G.hitStop=.35;break;
    case'flip':c.T=2.3;c.d=pick([-1,1]);G.sound('land',e);break;}}
const end=e=>{e.flail=false;e.G.shatter(e);};
export function runGag(e,dt){const G=e.G,W=G.world,c=e.com,r=e.r,fx=G.fx;c.t+=dt;
  const fall=()=>{e.vy-=16*dt;e.y+=e.vy*dt;const g=W.ground(e.x,e.z,.25,e.y+.5);if(e.y<g){e.y=g;e.vy=0;return true;}return false;};
  if((c.k==='chicken'||c.k==='legs')&&e.y<.2&&W.inPool(e.x,e.z)){comedy(e,'melt');return;}
  switch(c.k){
    case'chicken':case'legs':{c.a+=Math.sin(c.t*7+e.fa)*dt*6;const s=c.k==='legs'?7.5:6;e.vx=damp(e.vx,Math.sin(c.a)*s,6,dt);e.vz=damp(e.vz,Math.cos(c.a)*s,6,dt);e.yaw=c.a;e.aim.set(Math.sin(c.a),.2,Math.cos(c.a));e.x+=e.vx*dt;e.z+=e.vz*dt;fall();
      const hit=W.push(e,.4,1.6,.5,q=>{if(q.prop&&q.prop.t!=='container'&&q.prop.hp<60){W.hurt(q.prop,60,e.vx,2,e.vz);return true;}return false;});if(hit){c.a+=2.4;c.b=(c.b||0)+1;G.sound('clank',e);}
      if(c.k==='chicken'){if(Math.random()<dt*40)fx.sparks(e.x,e.y+1.75,e.z,0,1,0,2,[.5,.8,1],5);if(Math.random()<dt*7)G.wild(e,c.a+rnd(-2,2));}if(c.t>c.T||c.b>3)end(e);break;}
    case'jet':{e.yaw+=dt*11;e.vy+=dt*9;e.y+=e.vy*dt;e.x+=Math.sin(c.t*6+e.fa)*dt*3.4;e.z+=Math.cos(c.t*6+e.fa)*dt*3.4;W.push(e,.4,1.6,.4);e.tilt=.35;e.tx=Math.sin(c.t*6);e.tz=Math.cos(c.t*6);
      for(let i=0;i<2;i++){fx.add(P.GLOW,e.x,e.y+.5,e.z,rnd(-.6,.6),-5,rnd(-.6,.6),.3,.35,.05,8,4,1);}if(Math.random()<dt*50)fx.add(P.SMOKE,e.x,e.y+.2,e.z,rnd(-.5,.5),-1.5,rnd(-.5,.5),1.4,.25,.8,.3,.3,.3,.5);
      if(e.y+2>(W.roomAt(e.x,e.z)?.h||6)-.3){G.sound('bonk',e);G.shake(.2,e);fx.blast(e.x,e.y+1.6,e.z,1.8);end(e);}break;}
    case'swell':{const k=clamp(c.t/c.T,0,1),w=1+k*k*1.5+Math.sin(c.t*40)*.03*k;r.o.torso.scale.setScalar(w);r.o.head.scale.setScalar(1/w);r.o.pelvis.scale.setScalar(1+k*.25);r.flash=k>.6&&Math.sin(c.t*45)>0?.5:0;e.flail=k>.5;fall();
      if(c.t>c.T){r.o.torso.scale.setScalar(1);r.o.head.scale.setScalar(1);r.o.pelvis.scale.setScalar(1);G.sound('pop',e);G.explode(e.x,e.y+1,e.z,2.6,55,[1,.8,.3]);G.confetti(e.x,e.y+1.2,e.z,34);end(e);}break;}
    case'dance':{c.a=(c.a||0)+dt*(5+c.t*9);e.twist=c.a;e.yaw+=Math.sin(c.t*13)*dt*9;e.tilt=.1*Math.abs(Math.sin(c.t*9));e.y+=0;fall();e.flail=Math.sin(c.t*5)>0;if(Math.random()<dt*16)G.wild(e,e.yaw+c.a);if(Math.random()<dt*25)fx.sparks(e.x,e.y+1.3,e.z,0,1,0,3,[.5,.8,1],6);if(c.t>c.T){e.twist=0;end(e);}break;}
    case'plank':{r.tint=[.45,.55,1.1];if(c.t>.5){c.w=(c.w||0)+dt*dt*260;e.tilt=Math.min(1.06,e.tilt+(.25+c.w)*dt);if(e.tilt>=1.06&&!c.h){c.h=1;e.prone=true;G.sound('bonk',e);G.shake(.1,e);fx.smoke(e.x+e.tx,.1,e.z+e.tz,5,.9,.3);}}fall();if(c.t>c.T)end(e);break;}
    case'melt':{e.sink=(e.sink||0)+dt*.95;e.y=Math.max(0,e.y-dt*3);r.tint=[1+c.t*1.3,.8,.5];if(Math.random()<dt*30)fx.add(P.SPARK,e.x+rnd(-.5,.5),.2,e.z+rnd(-.5,.5),rnd(-1,1),rnd(2,5),rnd(-1,1),.6,.03,.01,9,3,.5,1,8);if(Math.random()<dt*14)fx.smoke(e.x,.5,e.z,1,.9,.14);if(c.t>1.5)e.flail=false,e.aim.set(0,1,.01);if(c.t>c.T)e.gone=true;break;}
    case'spin':{c.w=(c.w||2)+dt*7;e.yaw+=c.w*dt;e.vy-=6*dt;e.x+=Math.sin(c.t*3+e.fa)*6*dt;e.z+=Math.cos(c.t*3+e.fa)*6*dt;e.y+=(e.vy+1.5)*dt;e.tilt=clamp(c.t*.5,0,.7);W.push(e,.8,1,.3);if(Math.random()<dt*50)fx.smoke(e.x,e.y+.3,e.z,1,1.3,.05);if(Math.random()<dt*40)fx.add(P.GLOW,e.x,e.y,e.z,0,1,0,.4,.6,.1,8,3,.6);
      if(e.y<W.ground(e.x,e.z,.5,e.y+.5)+.4||c.t>c.T){const{x,z}=e,y=e.y;end(e);G.explode(x,Math.max(.6,y),z,5,150);}break;}
    case'roll':{ // the wheel wanders off, then settles like a dropped coin
      const k=c.t/c.T,sp=11*(1-k);c.a+=(1+k*9)*dt;e.yaw=c.a;e.x+=Math.sin(c.a)*sp*dt;e.z+=Math.cos(c.a)*sp*dt;e.vx=Math.sin(c.a)*sp;e.vz=Math.cos(c.a)*sp;e.tx=Math.cos(c.a);e.tz=-Math.sin(c.a);e.tilt=k*k*.9+Math.sin(c.t*18)*.06*k;fall();W.push(e,.8,2,.5,q=>{if(q.prop&&!q.prop.armor&&q.prop.t!=='window'){W.hurt(q.prop,120,e.vx,2,e.vz);return q.prop.hp<=0;}c.a+=dt*8;return false;});for(const o of G.enemies)if(o!==e&&o.alive&&!o.boss&&!o.t.fly&&Math.hypot(o.x-e.x,o.z-e.z)<1.3)o.hurt(200,e.vx*4,8,e.vz*4);if(Math.random()<dt*40)fx.sparks(e.x,.1,e.z,0,.5,0,4);
      if(c.t>c.T){const{x,z}=e;end(e);G.explode(x,.7,z,3.8,80);}break;}
    case'boss':{c.n=(c.n||0)-dt;e.flail=true;r.flash=Math.random()<.3?.6:r.flash;if(c.n<0){c.n=rnd(.12,.26);const a=rnd(6.28),q=e.rad*rnd(.2,1);const x=e.x+Math.sin(a)*q,y=e.y+rnd(.6,e.h),z=e.z+Math.cos(a)*q;fx.blast(x,y,z,rnd(1.2,2.6));G.sound('boom',e,.7);G.shake(.22,e);const J=r.k.names.filter(j=>!r.hide[j]&&!/^(body|torso|pelvis|root)$/.test(j));if(J.length&&Math.random()<.5){const j=pick(J);G.pieces(e,[j],rnd(-5,5),rnd(4,9),rnd(-5,5));r.hide[j]=true;}}
      if(c.t>c.T){const{x,z}=e,y=e.y+e.h*.5;end(e);G.explode(x,y,z,9,300);G.confetti(x,y+1,z,60);G.hitStop=.3;}break;}
    case'flip':{e.curl=Math.min(1,(e.curl||0)+dt*2.8);fall();if(Math.random()<dt*10)fx.sparks(e.x,e.y+1,e.z,0,1,0,4,[.6,.8,1],5);if(c.t>c.T){const{x,z}=e;end(e);G.explode(x,.7,z,3.4,70);}break;}
  }}
// choose a gag that suits how the robot died
export function gagFor(e,how,imp){const b=e.r.k.kind;if(e.boss)return null;if(how==='melt')return'melt';if(how==='ice'||how==='space'||how==='disco'||how==='well')return null;
  if(b==='drone')return'spin';if(b==='walker')return'flip';if(b==='wheel')return'roll';if(how==='hack')return pick(['plank','dance','jet','swell','plank']);if(how==='zap')return pick(['dance','dance','plank']);
  const p=Math.random();if(how==='head')return p<.75?'chicken':null;if(imp>34)return p<.3?'legs':null;if(e.n==='heavy')return p<.6?pick(['swell','dance','jet']):null;
  return p<.62?pick(['jet','swell','dance','plank','legs','chicken','plank']):null;}
