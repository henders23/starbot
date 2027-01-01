import{C}from './cfg.mjs';export{C};
const M=(k,o)=>Object.assign(C[k],o);
M('trooper',{fix:(p,j)=>j.startsWith('sh')&&p[1]<.085?'ft'+j[2]:j});
M('hunter',{fix:(p,j)=>p[1]>.8&&(p[2]<-.045&&Math.abs(p[0])>.06||j==='head'&&Math.abs(p[0])>.072)?'torso':j.startsWith('sh')&&p[1]<.085?'ft'+j[2]:j});
M('reaper',{fix:(p,j)=>j.startsWith('sh')&&p[1]<.085?'ft'+j[2]:j});
M('heavy',{fix:(p,j)=>j==='torso'&&p[1]>.885&&Math.abs(p[0])<.075&&p[2]>-.13?'head':j.startsWith('sh')&&p[1]<.115?'ft'+j[2]:j});
M('crusher',{fix:(p,j)=>j==='torso'&&p[1]>.755&&p[1]<.9&&Math.abs(p[0])<.05&&p[2]>.07?'head':j.startsWith('sh')&&p[1]<.105?'ft'+j[2]:j});
M('foreman',{fix:(p,j)=>j==='torso'&&p[1]>.815&&Math.abs(p[0])<.07&&p[2]>-.075?'head':j.startsWith('sh')&&p[1]<.12?'ft'+j[2]:j});
M('marauder',{knee:[.2,.385,-.1],ank:[.27,.13,.02],fix:(p,j)=>p[1]>.64&&!/gun|pack/.test(j)?'torso':/^(th|sh)/.test(j)?(p[1]<.125?'ft':p[1]>.405||p[2]>0&&p[1]>.345&&Math.abs(p[0])<.34&&p[1]>.345+(p[2]<.06?.02:0)?'th':'sh')+j[2]:/^ft/.test(j)&&p[1]>.14?'sh'+j[2]:j,lit:p=>p[1]>.7&&p[1]<.8&&Math.abs(p[0])<.14&&p[2]>.1,rad:{th:.09,sh:.08}});
C.heavy.xt={launcher:['faL',t=>t[1]<.9&&t[2]>.09&&t[0]>.255,{o:[.335,.683,.09],tip:[.335,.683,.36],up:[0,1,0],k:2.1,at:[0,-.33,.1]}]};
C.foreman.xt={mortar:['faR',()=>1,{o:[-.264,.66,-.07],tip:[-.45,.35,.24],up:[0,1,0],k:1.45,at:[0,-.16,.08]}],blade:['saw',()=>1,{disc:1,k:1.15,at:[0,0,0]}]};C.foreman.disc=['saw'];
C.marauder.xt={cannon:['gunL',()=>1,{o:[.31,.765,0],tip:[.45,.765,.44],up:[0,1,0],k:1.9,at:[0,-.3,.08]}]};
// gunship: modelled nose down, so level it first
C.wasp={S:3.3,pre(d){const a=27*Math.PI/180,c=Math.cos(a),s=Math.sin(a);for(const[A,o]of[[d.P,.45],[d.N,0]])for(let i=0;i<A.length;i+=3){const y=A[i+1]-o,z=A[i+2];A[i+1]=y*c+z*s;A[i+2]=-y*s+z*c;}},
  by(o){const[x,y,z]=o.c,n=o.t.length,s=x>0?'L':'R';if(Math.abs(x)>.27)return(n<300?'r':'w')+s;if(Math.abs(x)<.05&&z>.37&&y<0)return'gat';return'body';},
  custom(F,frame){F.body=frame([0,0,0]);F.wL=frame([.34,.08,-.07]);F.wR=frame([-.34,.08,-.07]);},rot:{rL:'wL',rR:'wR'},
  joints:rel=>({body:['',0,0,0],wL:['body',...rel('wL','body')],wR:['body',...rel('wR','body')],rL:['wL',...rel('rL','wL')],rR:['wR',...rel('rR','wR')],gat:['body',...rel('gat','body')]}),
  xt:{barrel:['gat',()=>1,{pca:1,k:2.5,at:[0,-.46,0]}]},lit:p=>p[2]>.25&&Math.abs(p[0])<.08,glow:[110,1.7]};
C.smg={S:1,by:()=>'body',custom(F,frame){F.body=frame([0,0,0]);},joints:()=>({body:['',0,0,0]}),xt:{smg:['body',()=>1,{o:[.27,.1,-.29],tip:[-.354+.01,.1,.499],up:[0,1,0],k:.66,at:[0,-.4,-.03]}]}};
