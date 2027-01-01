// scanned CC0 surfaces -> game textures: colour (neutral, tinted in game), m = (bare metal, roughness, 0), normal
const S=require('/root/conv/node_modules/sharp'),Z=1024,o='/home/user/starbot/tex/';require('fs').mkdirSync(o,{recursive:true});
const rd=async f=>S('t/'+f).resize(Z,Z).removeAlpha().toColourspace('srgb').raw().toBuffer();
(async()=>{const raw={raw:{width:Z,height:Z,channels:3}};
const sets={hull:['PaintedMetal012_1K-JPG_Color','PaintedMetal012_1K-JPG_Metalness','PaintedMetal012_1K-JPG_Roughness','PaintedMetal012_1K-JPG_NormalGL'],armor:['PaintedMetal004_1K-JPG_Color','PaintedMetal004_1K-JPG_Metalness','PaintedMetal004_1K-JPG_Roughness','PaintedMetal004_1K-JPG_NormalGL'],floor:['metal_plate_02_diff_1k','metal_plate_02_metal_1k','metal_plate_02_rough_1k','metal_plate_02_nor_gl_1k'],grate:['metal_plate_diff_1k','metal_plate_metal_1k','metal_plate_rough_1k','metal_plate_nor_gl_1k'],rust:['rusty_metal_04_diff_1k','rusty_metal_04_metal_1k','rusty_metal_04_rough_1k','rusty_metal_04_nor_gl_1k']};
for(const k in sets){const[c,m,r,n]=await Promise.all(sets[k].map(f=>rd(f+'.jpg')));const C=Buffer.alloc(Z*Z*3),M=Buffer.alloc(Z*Z*3);let s=0;
 const tot=[0,0,0];for(let i=0;i<Z*Z;i++)for(let a=0;a<3;a++)tot[a]+=c[i*3+a]/Z/Z;const L=tot[0]*.3+tot[1]*.59+tot[2]*.11;
 for(let i=0;i<Z*Z;i++){let R=c[i*3],G=c[i*3+1],B=c[i*3+2];const me=m[i*3];
  if(k==='armor'){const p=1-me/255;const g=R*.92;R=G*(1-p)+g*p;B=B*(1-p)+g*p;G=G*(1-p)+g*p;}
  else if(k!=='hull'){const f=150/L,l=(R*.3+G*.59+B*.11);const d=.55;R=(R*(1-d)+l*d)*f;G=(G*(1-d)+l*d)*f;B=(B*(1-d)+l*d)*f;}
  C[i*3]=Math.min(255,R);C[i*3+1]=Math.min(255,G);C[i*3+2]=Math.min(255,B);M[i*3]=me;M[i*3+1]=r[i*3];}
 await S(C,raw).webp({quality:80}).toFile(o+k+'_c.webp');await S(M,raw).webp({quality:78,smartSubsample:true}).toFile(o+k+'_m.webp');await S(n,raw).webp({quality:84,smartSubsample:true}).toFile(o+k+'_n.webp');console.log(k,tot.map(v=>v|0));}})();
