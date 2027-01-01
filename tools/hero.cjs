// repaint the hero: white showroom paint -> worn graphite armour with muted red, chipped along the edges
const S=require('/root/conv/node_modules/sharp'),{execSync}=require('child_process'),R='/home/user/starbot/',T='/root/work/herosrc/';require('fs').mkdirSync(T,{recursive:true});
for(const k of['c','m','n'])execSync(`git -C ${R} show d6753a0:models/hero_${k}.webp > ${T}hero_${k}.webp`);
(async()=>{const Z=2048,rd=(f,o={})=>S(f).resize(o.t||Z,o.t||Z).removeAlpha().raw().toBuffer();const c=await rd(T+'hero_c.webp'),m=await rd(T+'hero_m.webp'),n=await rd(T+'hero_n.webp');
const nb=await S(n,{raw:{width:Z,height:Z,channels:3}}).blur(3).raw().toBuffer();const D=683,ac=await rd(R+'tex/armor_c.webp',{t:D}),am=await rd(R+'tex/armor_m.webp',{t:D}),rg=await rd(R+'tex/rust_m.webp',{t:D}),rc=await rd(R+'tex/rust_c.webp',{t:D});
const C=Buffer.alloc(Z*Z*3),M=Buffer.alloc(Z*Z*3),cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x);};
for(let y=0;y<Z;y++)for(let x=0;x<Z;x++){const i=(y*Z+x)*3,t=((y%D)*D+x%D)*3,t2=(((y*2+311)%D)*D+(x*2+97)%D)*3;const r=c[i]/255,g=c[i+1]/255,b=c[i+2]/255,l=.3*r+.59*g+.11*b,mx=Math.max(r,g,b),mn=Math.min(r,g,b),sat=mx>.02?(mx-mn)/mx:0;
 const gl=m[i]/255,metal=m[i+2]/255;let red=ss(.45,.65,sat)*(r>g*1.5&&r>b*1.5?1:0)*ss(.2,.35,mx),white=ss(.45,.68,l)*(1-red);
 // edges: where the normal map bends sharply
 const e=Math.hypot(n[i]-nb[i],n[i+1]-nb[i+1])/255,chip=am[t]/255,gr=rg[t2+1]/255;
 let o=[r,g,b],ro=m[i+1]/255,me=metal;
 const P=[.33*l+.02,.34*l+.022,.34*l+.022],Q=[.5*mx+.03,.085*mx+.012,.06*mx+.01];
 o=o.map((v,k)=>v*(1-white-red)*.8+P[k]*white+Q[k]*red);const paint=cl(white+red);
 const wear=cl(ss(.08,.2,e)*ss(.3,.6,gr+.15)+chip*.75*ss(.45,.7,gr))*paint;const mt=[.43,.42,.4].map(v=>v*(.7+.5*ac[t]/255));
 const dirt=ss(.5,.85,gr)*.45;o=o.map((v,k)=>(v*(1-dirt*.5)+rc[t2+k]/255*.12*dirt)*(1-wear)+mt[k]*wear);ro=cl(ro*.5+.3+gr*.22)*paint+ro*(1-paint);ro=ro*(1-wear)+.34*wear;me=me*(1-paint)+.15*paint;me=me*(1-wear)+.95*wear;
 if(gl>.15){o=[r,g,b];}
 for(let k=0;k<3;k++)C[i+k]=cl(o[k])*255;M[i]=m[i];M[i+1]=ro*255;M[i+2]=me*255;}
const raw={raw:{width:Z,height:Z,channels:3}};await S(C,raw).webp({quality:82}).toFile(R+'models/hero_c.webp');await S(M,raw).resize(1024,1024).webp({quality:80,smartSubsample:true}).toFile(R+'models/hero_m.webp');
for(const k of['hull','armor','floor','grate','rust']){const q=await S(R+'tex/'+k+'_c.webp').stats(),w=await S(R+'tex/'+k+'_m.webp').stats();console.log(k,q.channels.map(v=>v.mean|0),w.channels.map(v=>v.mean|0));}})();
