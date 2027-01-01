// Deck maps. Fills a ship's real outline with rooms, names them, and finds a walking route for each mission type.
import {OUT} from './outlines.js';
export const DECKS=['Upper deck','Main deck','Lower deck'];
// kind: [name, what happens there, is a version of it already in the game]
export const ROOM={
  bay:['Launch bay','Parked fighters, fuel tanks and hanging containers. Most boarding fights start here.',1],
  foundry:['Foundry','Molten metal channels and a plasma core. Robots are built here, so they never run short of them.',1],
  bridge:['Bridge','The captain’s deck, with windows on every side. Take it and the ship is yours.',1],
  guns:['Main battery','The ship’s big guns. Break the loaders and the whole row goes up.'],
  cargo:['Cargo hold','Stacks of containers ten high. Cut a cable and they all come down.'],
  reactor:['Reactor','Four coolant towers. Break them all and you have ninety seconds to leave.'],
  vault:['Vault','What you came for. Get it without waking the ship, or don’t bother being quiet.'],
  window:['Long gallery','Floor-to-ceiling glass along the hull. The quickest way out of the ship.'],
  core:['Control core','The room you have to keep. Turrets go on the doors around it.',1],
  shield:['Shield room','Shoot the coils and the hull is open to space on this side.'],
  engine:['Engine room','Hot, loud and full of things that explode.'],
  racks:['Robot racks','Rows of robots, switched off. Wreck them now or meet them later.'],
  ammo:['Ammunition store','Refill here, then shoot it on your way out.'],
  work:['Workshop','Spare parts and half-built robots. Some of them still try.'],
  cool:['Cooling plant','Burst a pipe and everything in the room freezes.'],
  guard:['Guard post','A few heavies and a locked door.'],
  lift:['Lift shaft','Ride it, or blow the floor out and drop.'],
  cut:['Your cut','Where you burn through the hull. Pick the spot, and you pick the first room.']};
const ROUTE={capture:[[1,'bay'],[1,'foundry'],[0,'guns'],[0,'bridge']],ram:[[1,'bay'],[0,'bridge'],[0,'shield'],[1,'window']],wreck:[[1,'bay'],[2,'cargo'],[2,'reactor'],[1,'window']],infiltrate:[[1,'cut'],[1,'racks'],[2,'vault'],[1,'cut']],defend:[[1,'core']],maze:[[1,'racks'],[2,'cargo'],[2,'reactor'],[1,'window']],trojan:[[2,'cargo'],[1,'bay'],[1,'foundry'],[1,'window']],train:[[1,'bay'],[1,'cargo2'],[1,'foundry'],[1,'bridge1']],zombie:[[1,'bay'],[1,'racks'],[0,'shield'],[2,'reactor']],kraken:[[1,'core'],[0,'guns'],[2,'cargo'],[1,'window']],franken:[[1,'bay'],[1,'foundry'],[0,'bridge'],[2,'reactor']],heist:[[1,'bay'],[0,'shield'],[2,'vault'],[1,'window']]};
// what a room is for on a given mission
export const STOP={maze:{racks:['Where it finds you','It drops through the ceiling. Run.'],cargo:['Trap: cargo lift','Get it underneath, then cut the cables.'],reactor:['Trap: coolant','Burst the pipes as it passes and it freezes solid.'],window:['Trap: airlock','Break the glass and hold on to something.']},
  trojan:{cargo:['Your crate','Hold still. They are checking labels.'],bay:['The hangar','Burst out here, in the middle of everyone.'],foundry:['Cut the supply','Stop more of them being built.'],window:['Out','Take one of their fighters, or the quick way.']},
  zombie:{bay:['The quiet bay','Wrecked robots everywhere. Too many.'],racks:['They get up','Everything you passed is now behind you.'],shield:['Light the furnace','Burn the pieces so they stay pieces.'],reactor:['The virus core','Hold the room while it burns out.']},
  kraken:{core:['Your own ship','Every alarm goes off at once.'],guns:['First arm','It is holding the guns shut. Blow the joint.'],cargo:['Second arm','It is pulling the floor out from under you.'],window:['The eye','Go out through the glass and finish it.']},
  franken:{bay:['The captain','It goes down far too easily.'],foundry:['It gets up','It has been shopping in the scrap you made.'],bridge:['Bigger again','Burn the wreckage before it reaches it.'],reactor:['For good','Nothing left to build with.']},
  heist:{bay:['Front door','Loud is fine.'],shield:['Kill the locks','Three switches, three waves.'],vault:['The vault','A captured star. Pick it up.'],window:['The getaway','Carry it out. It is heavy.']},
  train:{bay:['Last car','Get your balance.'],cargo2:['Cargo cars','Uncouple them behind you.'],foundry:['Armoured car','Go over it or through it.'],bridge1:['The engine','Stop it, or ride it through the jump.']},
  ram:{bay:['Get aboard','The crew thinks this is an ordinary boarding. Let them.'],bridge:['The helm','Take the control panel, aim at the starbase, full thrusters. Then smash it.'],shield:['Cut the override','There is a second set of controls. Smash that too.'],window:['Get off','Out through the glass before the starbase arrives.']},
  wreck:{window:['Your way out','Dive through the glass and light the thrusters.']},infiltrate:{racks:['Sleeping robots','Hundreds of them. Walk softly.']}};
// key parts: destroy one and the hull parts company at that point along the ship (x, bow is +.5)
export const PARTS={guns:{n:'Main battery',cut:.2,does:'The shells cook off and the bow tears away.'},reactor:{n:'Reactor',cut:-.04,does:'Breaks the ship’s back. The two halves drift apart.'},engine:{n:'Engine room',cut:-.29,does:'The tail comes off and the whole ship starts to roll.'}};
const G=.006,N=268,at=(x,z)=>Math.round((z+.804)/G)*N+Math.round((x+.804)/G),X=i=>(i%N)*G-.804,Z=i=>Math.floor(i/N)*G-.804;
const rng=s=>{let a=[...s].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};};
const inside=(P,x,z)=>{let c=false;for(const p of P)for(let i=0,j=p.length-1;i<p.length;j=i++)if(p[i][1]>z!==p[j][1]>z&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c;};
const shrink=(m,n)=>{let a=m;for(let k=0;k<n;k++){const b=a.slice();for(let i=N;i<N*N-N;i++)if(a[i]&&!(a[i-1]&&a[i+1]&&a[i-N]&&a[i+N]))b[i]=0;a=b;}return a;};
const cache={};
export function deckPlan(q){if(cache[q.id])return cache[q.id];
  const R=rng(q.id),P=OUT[q.hull],full=new Uint8Array(N*N);for(let i=0;i<N*N;i++)full[i]=inside(P,X(i),Z(i))?1:0;
  const D=[5,2,4].map(n=>({m:shrink(full,n),rooms:[]}));
  D.forEach((d,k)=>{const sum=new Int32Array((N+1)*(N+1));for(let z=0;z<N;z++)for(let x=0;x<N;x++)sum[(z+1)*(N+1)+x+1]=d.m[z*N+x]+sum[z*(N+1)+x+1]+sum[(z+1)*(N+1)+x]-sum[z*(N+1)+x];
    const cov=(a,b,c,e)=>{a|=0;b|=0;c|=0;e|=0;return(sum[e*(N+1)+c]-sum[b*(N+1)+c]-sum[e*(N+1)+a]+sum[b*(N+1)+a])/((c-a)*(e-b));};
    // split the floor into rooms with corridors between them; a=left b=top c=right e=bottom, in cells
    const cut=(a,b,c,e,dep)=>{const w=c-a,h=e-b;if(w<5||h<5)return;const f=cov(a,b,c,e);if(!f)return;const big=dep<9&&R()<.5?26:17;
      if(f===1&&w<=big*1.25&&h<=big){d.rooms.push({x:(a+c)/2*G-.804-G/2,z:(b+e)/2*G-.804-G/2,w:w*G,h:h*G,k:'racks',deck:k});return;}
      if(Math.max(w,h)<11)return;const g=dep<2?4:2;
      if(w>h*(f<1&&h>14?1:.85)){const s=a+Math.round(w*(.38+R()*.24))-(g>>1);cut(a,b,s,e,dep+1);cut(s+g,b,c,e,dep+1);}else{const s=dep?b+Math.round(h*(.38+R()*.24))-(g>>1):b+(h-g)/2;cut(a,b,c,s,dep+1);cut(a,s+g,c,e,dep+1);}};
    cut(0,0,N,N/2-2,1);cut(0,N/2+2,N,N,1);
    // what is left between the rooms is corridor; keep the largest connected part
    const c=d.c=d.m.slice();for(const r of d.rooms)for(let z=Math.round((r.z-r.h/2+.804)/G);z<Math.round((r.z+r.h/2+.804)/G);z++)for(let x=Math.round((r.x-r.w/2+.804)/G);x<Math.round((r.x+r.w/2+.804)/G);x++)c[z*N+x]=0;
    let best=[],seen=new Uint8Array(N*N);for(let i=0;i<N*N;i++)if(c[i]&&!seen[i]){const s=[i];seen[i]=1;for(let n=0;n<s.length;n++)for(const o of[1,-1,N,-N]){const j=s[n]+o;if(c[j]&&!seen[j]){seen[j]=1;s.push(j);}}if(s.length>best.length)best=s;}
    d.c=new Uint8Array(N*N);for(const i of best)d.c[i]=1;
    for(const r of d.rooms){let b=-1,bd=9;const s=Math.round((Math.max(r.w,r.h)/2)/G)+4,ci=Math.round((r.x+.804)/G),cj=Math.round((r.z+.804)/G);for(let z=cj-s;z<=cj+s;z++)for(let x=ci-s;x<=ci+s;x++){const i=z*N+x;if(d.c[i]){const l=Math.max(Math.abs(X(i)-r.x)-r.w/2,0)+Math.max(Math.abs(Z(i)-r.z)-r.h/2,0)+Math.hypot(X(i)-r.x,Z(i)-r.z)*.05;if(l<bd){bd=l;b=i;}}}r.door=bd<.02?b:-1;}
  });
  // hand out the named rooms, biggest first
  const min=Math.min(...P.flat().map(p=>p[0])),used=new Set(),take=(k,kind,f)=>{const L=D[k].rooms.filter(r=>!used.has(r)&&r.door>=0);const r=L.sort((a,b)=>f(b)-f(a))[0];if(r){r.k=kind;used.add(r);r.key=true;}return r;},A=r=>r.w*r.h*80;
  const K={};K.core=take(1,'core',r=>A(r)-Math.hypot(r.x,r.z)*9);K.bay=take(1,'bay',r=>A(r)+r.x*2.6);K.foundry=take(1,'foundry',r=>A(r)-r.x*1.6);K.window=take(1,'window',r=>A(r)*.4+Math.abs(r.z)*6-Math.abs(r.x));K.cut=take(1,'cut',r=>A(r)*.2+Math.abs(r.z)*4+r.x*.8);
  K.bridge=take(0,'bridge',r=>A(r)*1.4-Math.hypot(r.x+.12,r.z)*3);K.guns=take(0,'guns',r=>A(r)+r.x*3);K.shield=take(0,'shield',r=>A(r)*.5-r.x);K.reactor=take(2,'reactor',r=>A(r)*1.4-Math.hypot(r.x+.2,r.z)*3);K.cargo=take(2,'cargo',r=>A(r)+r.x*2.4);K.vault=take(2,'vault',r=>A(r)*.5-Math.abs(r.x));
  const fill=['racks','ammo','work','cool','guard','cargo','racks','guard'];for(const d of D)for(const r of d.rooms)if(!used.has(r))r.k=r.x<min+.13?'engine':fill[R()*fill.length|0];
  K.racks=take(1,'racks',r=>-Math.hypot(r.x-.05,r.z)*2);
  K.cargo2=take(1,'cargo',r=>A(r)+(r.x>0?1:0));K.bridge1=take(1,'bridge',r=>r.x);
  const lifts=[];for(const tx of[-.16,.12]){let b=-1,bd=9;for(let i=0;i<N*N;i++)if(D[0].c[i]&&D[1].c[i]&&D[2].c[i]){const l=Math.hypot(X(i)-tx,Z(i));if(l<bd){bd=l;b=i;}}if(b>=0)lifts.push(b);}
  const walk=(k,a,b)=>{const c=D[k].c,prev=new Int32Array(N*N).fill(-1),s=[a];prev[a]=a;for(let n=0;n<s.length&&prev[b]<0;n++)for(const o of[1,-1,N,-N]){const j=s[n]+o;if(c[j]&&prev[j]<0){prev[j]=s[n];s.push(j);}}if(prev[b]<0)return[[X(a),Z(a)],[X(b),Z(b)]];const L=[b];while(L[L.length-1]!==a)L.push(prev[L[L.length-1]]);return L.reverse().filter((i,n)=>n===0||n===L.length-1||L[n+1]-i!==i-L[n-1]).map(i=>[X(i),Z(i)]);};
  const route=t=>{const S=ROUTE[t].map(([,k])=>K[k]).filter(Boolean),pts=[];let p=null;
    if(t==='defend'){const c=K.core,ways=[[.9,0],[-.9,0],[0,.9],[0,-.9]].map(([x,z])=>{let b=-1,bd=9;for(let i=0;i<N*N;i++)if(D[1].c[i]){const l=Math.hypot(X(i)-x,Z(i)-z);if(l<bd){bd=l;b=i;}}return walk(1,b,c.door).concat([[c.x,c.z]]).map(([x,z])=>[x,1,z]);});return{stops:S,ways};}
    const add=(k,L)=>L.forEach(([x,z])=>pts.push([x,k,z]));
    for(const r of S){if(!p){pts.push([r.x,r.deck,r.z]);p=r;continue;}let from=p.door;if(p.deck!==r.deck&&lifts.length){const l=lifts.reduce((a,b)=>Math.abs(X(a)-X(from))+Math.abs(X(a)-r.x)<Math.abs(X(b)-X(from))+Math.abs(X(b)-r.x)?a:b);add(p.deck,walk(p.deck,from,l));pts.push([X(l),r.deck,Z(l)]);from=l;}add(r.deck,walk(r.deck,from,r.door));pts.push([r.x,r.deck,r.z]);p=r;}
    return{stops:S,ways:[pts]};};
  return cache[q.id]={decks:D,key:K,lifts:lifts.map(i=>[X(i),Z(i)]),route,outline:P,rooms:D.flatMap(d=>d.rooms)};}
