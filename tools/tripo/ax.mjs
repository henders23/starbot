// turn a decoded model so that x is left, z is front
import fs from 'fs';const n=process.argv[2],f=`out/${n}.json`,d=JSON.parse(fs.readFileSync(f));if(!d.game){for(const A of[d.P,d.N])for(let i=0;i<A.length;i+=3){const x=A[i],z=A[i+2];A[i]=-z;A[i+2]=x;}d.game=1;fs.writeFileSync(f,JSON.stringify(d));}
