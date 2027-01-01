// assign each triangle to a joint. Writes out/<n>.json with J = joint per triangle, in game axes (x left, y up, z front)
import fs from 'fs';
const n=process.argv[2],d=JSON.parse(fs.readFileSync(`out/${n}.json`));
if(!d.game){for(const A of[d.P,d.N])for(let i=0;i<A.length;i+=3){const x=A[i],z=A[i+2];A[i]=-z;A[i+2]=x;}d.game=1;}
const T=d.I.length/3,ctr=t=>{const c=[0,0,0];for(let k=0;k<3;k++)for(let a=0;a<3;a++)c[a]+=d.P[d.I[t*3+k]*3+a]/3;return c;};
const comp=new Map();for(let t=0;t<T;t++){const c=d.C[t];let o=comp.get(c);if(!o)comp.set(c,o={t:[],mn:[9,9,9],mx:[-9,-9,-9],c:[0,0,0]});o.t.push(t);const q=ctr(t);for(let a=0;a<3;a++){o.c[a]+=q[a];o.mn[a]=Math.min(o.mn[a],q[a]);o.mx[a]=Math.max(o.mx[a],q[a]);}}
for(const o of comp.values())o.c=o.c.map(v=>v/o.t.length);
const seg=(p,a,b)=>{const ab=b.map((v,i)=>v-a[i]),ap=p.map((v,i)=>v-a[i]);let k=ab[0]*ab[0]+ab[1]*ab[1]+ab[2]*ab[2];k=Math.max(0,Math.min(1,(ab[0]*ap[0]+ab[1]*ap[1]+ab[2]*ap[2])/k));return Math.hypot(...p.map((v,i)=>v-a[i]-ab[i]*k));};
d.J=new Array(T).fill('');
if(n==='hero'){const B={pelvis:[[-.05,.6,0],[.05,.6,0],1],torso:[[0,.69,0],[0,.84,0],.62],head:[[0,.92,0],[0,.97,0],.9]};
  for(const[s,k]of[[1,'L'],[-1,'R']])Object.assign(B,{['ua'+k]:[[s*.18,.79,0],[s*.215,.715,0],1],['fa'+k]:[[s*.255,.665,0],[s*.38,.55,.02],1],['th'+k]:[[s*.09,.54,0],[s*.18,.4,0],1],['sh'+k]:[[s*.2,.33,0],[s*.205,.16,0],1],['ft'+k]:[[s*.21,.06,-.05],[s*.21,.05,.09],1]});
  const b=p=>{let m=9,r;for(const k in B){const q=seg(p,B[k][0],B[k][1])*B[k][2];if(q<m){m=q;r=k;}}return r;};
  for(const o of comp.values()){const size=Math.max(...o.mx.map((v,i)=>v-o.mn[i])),J=b(o.c);for(const t of o.t)d.J[t]=J;if(size>.25)console.log('big',o.t.length,J,o.c.map(v=>v.toFixed(2)).join(),size.toFixed(2));}}
else{for(const o of comp.values())if(o.t.length>90)console.log(o.t.length,o.c.map(v=>v.toFixed(2)).join(),'mn',o.mn.map(v=>v.toFixed(2)).join(),'mx',o.mx.map(v=>v.toFixed(2)).join());}
const cn={};d.J.forEach(j=>cn[j]=(cn[j]||0)+1);console.log(cn);fs.writeFileSync(`out/${n}R.json`,JSON.stringify(d));
