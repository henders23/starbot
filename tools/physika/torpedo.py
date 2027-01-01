"""The torpedo casing bursting open, simulated with Physika (pip install physika, no Blender needed).
python torpedo.py <out.js> [seed]
Floor at y=0, torpedo standing nose down on the origin, y up. Writes the pieces' shapes and their motion at 30 frames a second."""
import json,sys,os,math,zlib,base64,tempfile,shutil
import numpy as np, physika as pk
out=sys.argv[1];rg=np.random.default_rng(int(sys.argv[2]) if len(sys.argv)>2 else 5)
FPS,N=30,126;Y0,Y1=.1,2.35;rad=lambda y:.66-.06*(y-Y0)/(Y1-Y0);rot=lambda v,a:np.array([v[0]*math.cos(a)+v[2]*math.sin(a),v[1],-v[0]*math.sin(a)+v[2]*math.cos(a)])
P=[]                                       # k kind, c centre, s shape numbers, a angle round the torpedo
for i in range(6):
    a=i*math.pi/3+math.pi/6;cut=[round(float(1.15+.35*(i%2)+rg.uniform(-.14,.14)),3) for _ in range(5)]
    P.append(dict(k='low',i=i,a=a,cut=cut));P.append(dict(k='top',i=i,a=a,cut=cut))
P.append(dict(k='cap',a=0.,c=[0,2.52,0]))
for i in range(4):
    a=i*math.pi/2+.3;P.append(dict(k='fin',i=i,a=a,c=[math.sin(a)*.58,2.55,math.cos(a)*.58]))
for i in range(6):
    a=i*math.pi/3;P.append(dict(k='arm',i=i,a=a,c=[math.sin(a)*.53,1.3,math.cos(a)*.53],s=[.11,.5,.09]))
for i in range(30):
    a=float(rg.uniform(0,6.283));y=float(rg.uniform(.35,2.2));s=[round(float(v),3) for v in rg.uniform([.05,.02,.05],[.24,.05,.17])];P.append(dict(k='bit',a=a,c=[math.sin(a)*(rad(y)-.06),y,math.cos(a)*(rad(y)-.06)],s=s))

s=pk.Scene(fps=FPS,gravity=(0,-9.81,0),substeps=12,iterations=14);body=[]
floor=s.box('floor',(60,1,60),position=(0,-.5,0),static=True,material=pk.Material(friction=.75,restitution=.28))
nose=s.cylinder('nose',radius=.5,height=.16,position=(0,.02,0),orient=(-math.sqrt(.5),0,0,math.sqrt(.5)),static=True)
bot=s.cylinder('bot',radius=.4,height=1.7,position=(0,.95,0),orient=(-math.sqrt(.5),0,0,math.sqrt(.5)),static=True,material=pk.Material(friction=.05))
def hull(v):
    v=np.array(v);return v,[(0,i,i+1) for i in range(1,len(v)-1)]
for n,p in enumerate(P):
    m=pk.Material(friction=.6,restitution=.3,linear_damping=.02,angular_damping=.06);name=f'{n:03d}_{p["k"]}'
    if p['k'] in('low','top'):
        v=[]
        for j,f in enumerate((-.5,-.25,0,.25,.5)):
            b=p['a']+f*math.pi/3*.95;c=p['cut'][j];ya,yb=(Y0+.03,c-.02) if p['k']=='low' else (c+.02,Y1-.02)
            for y in(ya,(ya+yb)/2,yb):
                for r in(rad(y)-.05,rad(y)):v.append([math.sin(b)*r,y,math.cos(b)*r])
        v=np.array(v);p['c']=c=v.mean(0);vv,t=hull(v-c);mass=42. if p['k']=='low' else 30.
        body.append(s.mesh(name,vv,t,position=tuple(c),mass=mass,material=m))
    elif p['k']=='cap': body.append(s.cylinder(name,radius=.48,height=.34,position=tuple(p['c']),orient=(-math.sqrt(.5),0,0,math.sqrt(.5)),mass=55.,material=m))
    else:
        w={'fin':(.06,.62,.42)}.get(p['k']) or tuple(p['s']);body.append(s.box(name,w,position=tuple(map(float,p['c'])),orient=(0,math.sin(p['a']/2),0,math.cos(p['a']/2)),mass={'fin':9.,'arm':12.}.get(p['k'],2.),material=m))
low={p['i']:n for n,p in enumerate(P) if p['k']=='low'};top={p['i']:n for n,p in enumerate(P) if p['k']=='top'};cap=next(n for n,p in enumerate(P) if p['k']=='cap')
ax=lambda a:(lambda h:(0.,math.sin(h/2),0.,math.cos(h/2)))(a+math.pi/2)
for i in range(6):
    a=P[low[i]]['a'];q=ax(a)
    if i%2==0: s.joint(f'hinge{i}',nose,body[low[i]],kind='HINGE',position=(math.sin(a)*.64,Y0+.02,math.cos(a)*.64),orient=q)
    s.joint(f'seam{i}',body[low[i]],body[top[i]],break_force=900. if i%2 else 260.)
for n,p in enumerate(P):
    if p['k']=='fin': s.joint(f'fin{n}',body[cap],body[n],break_force=700. if p['i']%2 else 60.)
up=lambda t,w:f'max(0,min(1,(({t}+{w})-p.time)*60))'
def shove(ns,t,w,acc,tq,name):
    for n in ns:
        a=P[n]['a'];g=acc(n);d=np.array([math.sin(a)*g[0]+math.cos(a)*g[2],g[1],math.cos(a)*g[0]-math.sin(a)*g[2]]);q=np.array([math.cos(a)*tq(n),rg.uniform(-.3,.3)*abs(tq(n)),-math.sin(a)*tq(n)])
        s.force([body[n]],f'{up(t,w)}*inputs.f/p.inverseMass',torque=f'{up(t,w)}*inputs.w',inputs=dict(f=tuple(map(float,d)),w=tuple(map(float,q))),name=f'{name}{n}')
shove(low.values(),0,.09,lambda n:(rg.uniform(34,46),rg.uniform(4,16) if P[n]['i']%2 else 0,rg.uniform(-5,5)),lambda n:rg.uniform(60,130),'low')
shove(top.values(),0,.09,lambda n:(rg.uniform(48,78),rg.uniform(18,42),rg.uniform(-10,10)),lambda n:rg.uniform(30,90),'top')
shove([cap],0,.09,lambda n:(rg.uniform(20,26),88,8),lambda n:40.,'cap')
shove([n for n,p in enumerate(P) if p['k']=='fin'],0,.09,lambda n:(rg.uniform(10,46),rg.uniform(62,86),rg.uniform(-12,12)),lambda n:rg.uniform(2,6),'fin')
shove([n for n,p in enumerate(P) if p['k']=='arm'],0,.09,lambda n:(rg.uniform(26,60),rg.uniform(14,46),rg.uniform(-14,14)),lambda n:rg.uniform(1,4),'arm')
shove([n for n,p in enumerate(P) if p['k']=='bit'],0,.08,lambda n:(rg.uniform(40,120),rg.uniform(10,74),rg.uniform(-30,30)),lambda n:rg.uniform(.02,.2),'bit')
d=tempfile.mkdtemp();take=s.bake(d+'/t.vsim',frames=N);ids=None;pos=[];qs=[]
q0=take.poses(0);ids=sorted(k for k in q0 if str(k)[:3].isdigit()) if all(isinstance(k,str) for k in q0) else sorted(q0)
print('poses',len(q0),list(q0)[:4])
ids=[k for k in ids if str(k) not in('floor','nose','bot')]
for k in range(N):
    q=take.poses(k);pos.append([q[i][0] for i in ids]);qs.append([q[i][1] for i in ids])
shutil.rmtree(d);pos=np.array(pos,float);qs=np.array(qs,float);C=np.array([p['c'] for p in P],float)
if len(ids)!=len(P):  # statics are listed too: match by start position
    m=[int(np.abs(pos[0]-c).sum(1).argmin()) for c in C];pos=pos[:,m];qs=qs[:,m]
# turns are kept relative to the closed casing, so the game can model every piece in place
ax_,ay_,az_,aw_=np.moveaxis(qs,-1,0);bx,by,bz,bw=(qs[:1]*np.array([-1,-1,-1,1])).transpose(2,0,1)
qs=np.stack([aw_*bx+ax_*bw+ay_*bz-az_*by,aw_*by-ax_*bz+ay_*bw+az_*bx,aw_*bz+ax_*by-ay_*bx+az_*bw,aw_*bw-ax_*bx-ay_*by-az_*bz],-1)
print('start error %.3f'%np.abs(pos[0]-C).max());e=pos[-1]
for k in('low','top','cap','fin','arm','bit'):
    j=[n for n,p in enumerate(P) if p['k']==k];r=np.hypot(e[j,0],e[j,2]);print(k,'rest radius %.1f-%.1f'%(r.min(),r.max()),'height %.2f-%.2f'%(e[j,1].min(),e[j,1].max()),'peak %.1f'%pos[:,j,1].max(),'speed at end %.2f'%(np.linalg.norm(pos[-1,j]-pos[-4,j],axis=1).max()*10))
fx=np.sign((qs[1:]*qs[:-1]).sum(-1));fx[fx==0]=1;qs[1:]*=np.cumprod(fx,0)[...,None]
# touchdowns, for dust and clangs: [second, x, z, strength]
hits=[]
for n,p in enumerate(P):
    vy=np.diff(pos[:,n,1])*FPS
    for k in range(2,N-2):
        if vy[k-1]<-1.6 and vy[k]>vy[k-1]+1.5 and p['k']!='bit': hits.append([round(k/FPS,2),round(float(pos[k,n,0]),2),round(float(pos[k,n,2]),2),round(float(min(1,-vy[k-1]/9*(1 if p['k'] in('low','top','cap') else .5))),2)])
hits.sort()
a=np.concatenate([np.round(pos*2000),np.round(qs*32000)],-1).astype(int);a=np.clip(a,-32767,32767);dl=a.copy();dl[1:]=a[1:]-a[:-1];c=zlib.compressobj(9,zlib.DEFLATED,-15)
raw=c.compress(dl.transpose(1,2,0).astype('<i2').tobytes())+c.flush()
for p in P: p['c']=[round(float(v),4) for v in p['c']];p['a']=round(p['a'],4)
open(out,'w').write('export default'+json.dumps(dict(fps=FPS,n=N,pos=2000,rot=32000,pieces=P,hits=hits,d=base64.b64encode(raw).decode()),separators=(',',':'))+';\n');print(len(P),'pieces',len(hits),'landings',os.path.getsize(out)//1024,'KB')
