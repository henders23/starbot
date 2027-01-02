// Puts handmade rooms next to each other. join() picks a side of each room for the way out, runs a corridor from it
// and sets the next room at the far end, so the same rooms give a different ship every time.
import {ROOMS,Spot} from './rooms.js';
import {Chaos} from './chaos.js';
import {mats} from './parts.js';
const DIR={E:[1,0],W:[-1,0],N:[0,-1],S:[0,1]},BACK={E:'W',W:'E',N:'S',S:'N'},YAW={E:Math.PI/2,W:-Math.PI/2,N:Math.PI,S:0};
export const wake=w=>{w.cables=[];w.chaos=new Chaos(w);mats(w);};

// keys: room names in order. R: random numbers from 0 to 1, so one seed always gives the same ship.
// Returns the rooms in order, each with in/out doors, the spot where you enter and which outer walls are clear.
export function join(w,keys,R=Math.random,L=10){
  let A=null;for(let n=0;n<80&&!A;n++)A=plan(keys,R,L);if(!A)throw new Error('No layout for '+keys);
  let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const q of[...A.rooms,...A.halls]){x0=Math.min(x0,q.x);z0=Math.min(z0,q.z);x1=Math.max(x1,q.x+q.w);z1=Math.max(z1,q.z+q.d);}
  w.size(x0-2,z0-2,x1-x0+4,z1-z0+4);wake(w);
  for(const q of A.rooms){const d=ROOMS[q.key];q.room=w.room(d.name,q.x,q.z,q.w,q.d,d.size[2],d.theme);}
  for(const h of A.halls){h.room=w.room('Passage',h.x,h.z,h.w,h.d,4,'hall');const E=!!DIR[h.dir][0];for(const c of[h.a,h.b])for(const s of[-1,1])E?w.edge(c,h.c+s,'open'):w.edge(h.c+s,c,'open');
    const m=Math.min(h.a,h.b);for(let i=3;i<L-2;i+=2)for(const s of[-4,4])E?w.edge(m+i,h.c+s,'window'):w.edge(h.c+s,m+i,'window');}
  w.begin();
  A.rooms.forEach((q,i)=>{q.sides=(i?BACK[A.halls[i-1].dir]:q.first)+(A.halls[i]?.dir||'');const s=new Spot(w,q.room,{sx:R()<.5?-1:1,sz:R()<.5?-1:1,open:q.sides,R});ROOMS[q.key].build(s);q.spot=s;
    q.clear=[...'ENSW'].filter(k=>!q.sides.includes(k));const k=i?A.halls[i-1].dir:BACK[q.first],[dx,dz]=DIR[k];q.entry={x:s.cx-dx*(q.w/2-3),z:s.cz-dz*(q.d/2-3),yaw:YAW[k]};});
  A.halls.forEach((h,i)=>{const E=!!DIR[h.dir][0],c=h.room,mx=c.x+c.w/2,mz=c.z+c.d/2,door=(at,lock)=>E?w.door(at,h.c,1,4,lock,'hall'):w.door(h.c,at,0,4,lock,'hall');A.rooms[i].out=door(h.a,true);A.rooms[i+1].in=door(h.b,false);
    w.lampAt(mx,mz,3.5,0xfff0dc,1.8,8);w.prop('ammobox',E?mx+1:mx+2.9,w.defH('ammobox'),E?mz+2.9:mz+1);});
  w.start=A.rooms[0].entry;w.stops=A.rooms;return A.rooms;}

function plan(keys,R,L){const rooms=[],halls=[],hit=(a,b)=>a.x<b.x+b.w+4&&b.x<a.x+a.w+4&&a.z<b.z+b.d+4&&b.z<a.z+a.d+4;
  for(let i=0;i<keys.length;i++){const[W,D]=ROOMS[keys[i]].size;if(!i){rooms.push({key:keys[0],x:-W/2,z:-D/2,w:W,d:D});continue;}
    const p=rooms[i-1],cx=p.x+p.w/2,cz=p.z+p.d/2,T=[...'EENSW'].sort(()=>R()-.5);let ok=false;
    for(const k of T){const[dx,dz]=DIR[k];if(halls[i-2]&&BACK[halls[i-2].dir]===k)continue;
      const a=dx?cx+dx*p.w/2:cz+dz*p.d/2,b=a+(dx||dz)*L,m=Math.min(a,b),h={dir:k,a,b,c:dx?cz:cx,...(dx?{x:m,z:cz-4,w:L,d:8}:{x:cx-4,z:m,w:8,d:L})},q={key:keys[i],x:dx?(dx>0?b:b-W):cx-W/2,z:dz?(dz>0?b:b-D):cz-D/2,w:W,d:D};
      if([...rooms.slice(0,-1),...halls].some(o=>hit(o,q)||hit(o,h)&&o!==halls[i-2]))continue;rooms.push(q);halls.push(h);ok=true;break;}
    if(!ok)return null;}
  rooms[0].first=halls[0]?BACK[halls[0].dir]:'W';return{rooms,halls};}

// one room by itself, with its two long lanes kept free
export function alone(w,key){const[W,D,H]=ROOMS[key].size;w.size(-W/2-2,-D/2-2,W+4,D+4);wake(w);const r=w.room(ROOMS[key].name,-W/2,-D/2,W,D,H,ROOMS[key].theme);w.begin();ROOMS[key].build(new Spot(w,r,{open:'WE'}));w.start={x:-W/2+3.5,z:0,yaw:Math.PI/2};}
