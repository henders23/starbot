"""A 1 km warship driven through the starbase, simulated with Physika (pip install physika, no Blender needed).
node pieces.mjs starbase base.json && python ram.py base.json ../../ships/starbase_break.js
The bow touches the outer ring at t=0. Order of events: ring, spokes, keep, bow out of the far side, blasts, everything drawn in, the end."""
import json,sys,math,zlib,base64,shutil,tempfile,os,time
import numpy as np, physika as pk
src,out=sys.argv[1:3];T=float(sys.argv[3]) if len(sys.argv)>3 else 12.
# QUIET=1 leaves out the ship and the blasts: then nothing at all should break
K=62.;U=K/2500;FPS=24;STEP=3;F=int(T*FPS)//STEP*STEP+1              # U: simulation units in a metre
IN,END=6.35,7.1;V=330.                                             # when it draws in, when it goes; speed of the ship in m/s
P=json.load(open(src));C=np.array([p['c'] for p in P])*K;SEC=[p['sec'] for p in P];N=len(P);rg=np.random.default_rng(11)
def hull(p):
    v=np.array(p['v'])*K;c=np.array(p['c'])*K;v=c+(v-c)*.62;v=np.vstack([v,c]) if len(v)<4 else v
    if len(v)>30:
        d=np.random.default_rng(len(v)).normal(size=(22,3));v=v[np.unique((v@d.T).argmax(0))]
    e=np.ptp(v,axis=0).max()*.12+.1;o=v.mean(0);v=np.vstack([v,o+[e,0,0],o+[0,e,0],o+[0,0,e],o-[0,e,0]])-c
    return v,[(0,i,i+1) for i in range(1,len(v)-1)],float(np.clip(np.ptp(v,axis=0).prod()**(2/3),.4,9))
s=pk.Scene(fps=FPS,gravity=(0,0,0),substeps=int(os.environ.get('SS',6)),iterations=int(os.environ.get('IT',8)));body=[];mass=[]
for i,p in enumerate(P):
    v,t,m=hull(p);mass.append(m);body.append(s.mesh(f'p{i:04d}',v,t,position=tuple(C[i]),mass=m,material=pk.Material(friction=.2,restitution=.15,linear_damping=0,angular_damping=.05)))
# the ship: a wedge, heavy enough to shrug the ring off. Its bow is 500 m ahead of its middle
sv=np.array([(x,y*a,z*b) for x,a,b in((500,40,45),(300,60,110),(0,80,120),(-120,110,130),(-500,90,140)) for y in(-1,1) for z in(-1,1)])*U
ship=s.mesh('ship',sv,[(0,i,i+1) for i in range(1,len(sv)-1)],position=((-1185-500)*U,0,0),mass=float(os.environ.get('SM',9000)),material=pk.Material(friction=.1,restitution=.05,linear_damping=.03,angular_damping=.6))
if not os.environ.get('QUIET'): s.force([ship],'min(1,max(0,(.05-p.time)*1000))*inputs.a/p.inverseMass',inputs=dict(a=(V*U/.05,0.,0.)),name='thrust')
# towers stand inside platforms, so many shapes overlap at rest. Joined pieces don't collide with each other: join those as well
Q=[hull(p)[0]+np.array(p['c'])*K for p in P];lo=np.array([q.min(0) for q in Q]);hi=np.array([q.max(0) for q in Q]);have={(min(i,j),max(i,j)) for i in range(N) for j in P[i]['n']}
lap=[(i,j) for i in range(N) for j in range(i+1,N) if (lo[i]<hi[j]).all() and (lo[j]<hi[i]).all() and (i,j) not in have]
for i,j in lap: P[i]['n'].append(j)
print(len(lap),'overlaps joined')
# what stands in the ship's way starts loose. Hit through its joints, the shock would run on and unpick the whole base at once
BF=float(os.environ.get('BF',3));way=[bool(lo[i][0]/U<760 and hi[i][1]/U>-118 and lo[i][1]/U<118 and hi[i][2]/U>-148 and lo[i][2]/U<148) for i in range(N)]
print(sum(way),'pieces in the way');n=0
for i in range(N):
    for j in P[i]['n']:
        a,b=SEC[i],SEC[j];r='ring' in a and 'ring' in b
        f=(rg.uniform(90,160) if a==b else rg.uniform(14,40)) if r else 9. if 'ring' in a+b else rg.uniform(14,30) if 'web' in(a,b) else 60. if a==b else 40.
        if way[i] or way[j]: continue
        s.joint(f'j{n:05d}',body[i],body[j],break_force=float(f)*BF);n+=1
def pulse(t,w,a,o,r,who,name): # a clamped ramp up and down, because the force language has no comparisons. a<0 draws in
    if os.environ.get('QUIET') or (os.environ.get('ONLY') and name not in os.environ['ONLY'].split(',')): return
    o=[q*U for q in o];s.force(who,f'min(1,max(0,({w/2:.3f}-abs(p.time-{t+w/2:.3f}))*50))*inputs.a*max(0,1-length(p.position-inputs.o)/inputs.r)*normalize(p.position-inputs.o+float3(0.001,0.002,0.001))/p.inverseMass',inputs=dict(a=float(a),o=tuple(map(float,o)),r=float(r*U)),name=name)
ev=[]
def blast(t,x,y,z,r,a): pulse(t,.12,a,(x,y,z),r,body,f'b{len(ev)}');ev.append([round(t,2),*[round(q/2500,4) for q in(x,y,z)],round(r*.5/2500,4)])
blast(.02,-1100,0,0,230,70)
for t,x in((.75,-900),(1.5,-650),(2.1,-450)): blast(t,x,rg.uniform(-30,30),rg.uniform(-60,60),170,45)
blast(2.75,-240,20,0,300,70);blast(3.3,-60,120,40,260,40)
blast(4.1,230,20,0,300,80)                                         # bow comes out of the far side
for t in(4.6,4.95,5.25,5.5,5.7,5.85,6.0):                          # the ammunition on board goes, and it runs up the keep
    a=rg.uniform(0,6.28);r=rg.uniform(60,330);blast(t,math.sin(a)*r,rg.uniform(-150,520),math.cos(a)*r,210,45)
for t,i in((4.9,1),(5.3,3),(5.6,6),(5.9,4)):
    a=(i+.5)*math.pi/4;blast(t,math.sin(a)*1100,0,math.cos(a)*1100,260,42)
pulse(IN,END-IN-.05,-13,(0,60,0),900,body,'in')
pulse(END,.14,26,(0,40,0),3200,body,'end0');pulse(END+.02,.12,95,(0,40,0),620,body,'end1')
for k in range(16):                                                # uneven, so whole lengths of ring tumble away instead of a neat shell
    a=k*2.4;q=rg.uniform(250,1150);pulse(END+rg.uniform(.05,.7),.12,rg.uniform(45,95),(math.sin(a)*q,rg.uniform(-190,160),math.cos(a)*q),rg.uniform(260,520),body,f'late{k}')
ev.append([END,0,.02,0,.3])
t0=time.time();d=tempfile.mkdtemp();take=s.bake(d+'/t.vsim',frames=F);pos=[];rot=[]
for k in range(0,F,STEP):
    q=take.poses(k);ids=sorted(q);pos.append([q[i][0] for i in ids]);rot.append([q[i][1] for i in ids])
print('joins',n,'broken',take.inspect()['report'].get('broken'),'%.0f s'%(time.time()-t0));shutil.rmtree(d)
pos=np.array(pos,float);rot=np.array(rot,float);assert pos.shape[1]==N+1,pos.shape
si=int(np.abs(pos[0]-np.array([(-1685)*U,0,0])).sum(1).argmin());o=[i for i in range(N+1) if i!=si];sp,sr=pos[:,si],rot[:,si];pos,rot=pos[:,o],rot[:,o]
print('start error %.3f'%np.abs(pos[0]-C).max())
np.savez('/tmp/ram.npz',pos=pos/U,rot=rot,sp=sp/U,sr=sr,sec=SEC)
fx=np.sign((rot[1:]*rot[:-1]).sum(-1));fx[fx==0]=1;rot[1:]*=np.cumprod(fx,0)[...,None]
def pack(a,g):
    a=(np.clip(np.round(a/g),-32767//g,32767//g)*g).astype('<i2');d=a.copy();d[1:]=a[1:]-a[:-1];c=zlib.compressobj(9,zlib.DEFLATED,-15);return base64.b64encode(c.compress(d.transpose(1,2,0).astype('<i2').tobytes())+c.flush()).decode()
r=dict(fps=FPS/STEP,n=len(pos),ev=ev,end=END,draw=IN,k=[p['k'] for p in P],p=pack(pos/K*16000,8),r=pack(rot*32767,128),ship=[[round(float(v),1) for v in q/U] for q in sp],shipq=[[round(float(v),4) for v in q] for q in sr])
open(out,'w').write('export default'+json.dumps({'ram':r},separators=(',',':'))+';\n');print(out,os.path.getsize(out)//1024,'KB')
for k in range(0,len(pos),4): print('%.1f'%(k*STEP/FPS),'ship x %.0f'%(sp[k,0]/U),'moved>20m',int((np.linalg.norm(pos[k]-pos[0],axis=1)/U>20).sum()),'far %.0f'%(np.linalg.norm(pos[k],axis=1).max()/U))
