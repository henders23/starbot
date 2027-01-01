"""Step 2: simulate a hull's break-ups with Physika (pip install physika, no Blender needed) and pack them for the game.
python bake.py <pieces.json> <out.js> [clip,clip]
Clips: guns / reactor / engine snap the ship at that point, each side part comes off on its own, end:<section> is the final blast."""
import json,sys,os,zlib,base64,shutil,math,tempfile
import numpy as np, physika as pk
K=62.                                   # simulate a 62 m ship: same motion, sizes the solver likes
CUTS=dict(guns=.2,reactor=-.04,engine=-.29)
src,out=sys.argv[1:3];only=sys.argv[3].split(',') if len(sys.argv)>3 else None
P=json.load(open(src));C=np.array([p['c'] for p in P])*K;SEC=[p['sec'] for p in P];side=sorted(set(SEC)-{'bow','fore','aft','tail'})
ORDER=['bow','fore','aft','tail'];FPS=24

def hull(p):
    """collider: the plate's own points, drawn in a little, with one point behind it so flat plates have depth"""
    v=np.array(p['v'])*K;c=np.array(p['c'])*K;v=c+(v-c)*.82
    if len(v)>40:
        d=np.random.default_rng(len(v)).normal(size=(26,3));v=v[np.unique((v@d.T).argmax(0))]
    inward=np.array([c[0],c[1]*.6,c[2]*.6])-c;n=np.linalg.norm(inward)or 1;e=np.ptp(v,axis=0).max()*.22+.15
    back=c+inward/n*e;v=np.vstack([v,back,back+[e*.4,0,0],back+[0,e*.4,0]])-c
    t=[(0,i,i+1) for i in range(1,len(v)-1)]
    return v,t,max(.3,np.ptp(v,axis=0).prod()**(2/3))

def run(name,dyn,fixed,weak,strong,blasts,push,frames,spin=(0,0,0)):
    """dyn: pieces that can move. fixed: neighbours that hold still. weak(i,j): break force of a join"""
    s=pk.Scene(fps=FPS,gravity=(0,0,0),substeps=6,iterations=8);body={};mass={}
    for i in sorted(dyn|fixed):
        v,t,m=hull(P[i]);mass[i]=m
        body[i]=s.mesh(f'p{i:04d}',v,t,position=tuple(C[i]),mass=m,static=i in fixed,material=pk.Material(friction=.3,restitution=.25,linear_damping=0,angular_damping=.02))
    n=0
    for i in body:
        for j in P[i]['n']:
            if j in body and not(i in fixed and j in fixed):
                f=weak(i,j)
                if f<=0: continue
                n+=1;s.joint(f'j{n:05d}',body[i],body[j],break_force=f)
    move=[body[i] for i in sorted(dyn)];M=sum(mass[i] for i in dyn if i in strong)or 1
    for k,(t,x,y,z,r,a) in enumerate(blasts):  # a blast shoves everything within r outward for a tenth of a second
        # (the force language has no comparisons, so a pulse is a clamped ramp up and down)
        s.force(move,f'min(1,max(0,(.06-abs(p.time-{t+.06:.3f}))*50))*inputs.a*max(0,1-length(p.position-inputs.o)/inputs.r)*normalize(p.position-inputs.o+float3(0.001,0.002,0.001))/p.inverseMass',inputs=dict(a=float(a),o=(float(x),float(y),float(z)),r=float(r)),name=f'blast{k}')
    if push is not None:
        core=[body[i] for i in sorted(strong)]
        s.force(core,f'min(1,max(0,(1.2-p.time)*20))*inputs.a/p.inverseMass',torque='min(1,max(0,(1.2-p.time)*20))*inputs.w',inputs=dict(a=tuple(map(float,push)),w=tuple(map(float,spin))),name='push')
    d=tempfile.mkdtemp();take=s.bake(d+'/t.vsim',frames=frames)
    ids=None;pos=[];rot=[]
    for k in range(frames):
        q=take.poses(k)
        if ids is None:
            ids=sorted(q);order=sorted(body)
            assert len(ids)==len(order),(len(ids),len(order))
        pos.append([q[i][0] for i in ids]);rot.append([q[i][1] for i in ids])
    rep=take.inspect()['report'];shutil.rmtree(d)
    pos=np.array(pos,float);rot=np.array(rot,float);err=np.abs(pos[0]-C[order]).max()
    print(name,len(dyn),'pieces',n,'joins, broken',rep.get('broken'),'start error %.3f'%err,'travel max %.1f'%np.linalg.norm(pos[-1]-pos[0],axis=1).max())
    return order,pos,rot

def qmul(a,b):
    ax,ay,az,aw=np.moveaxis(a,-1,0);bx,by,bz,bw=np.moveaxis(b,-1,0)
    return np.stack([aw*bx+ax*bw+ay*bz-az*by,aw*by-ax*bz+ay*bw+az*bx,aw*bz+ax*by-ay*bx+az*bw,aw*bw-ax*bx-ay*by-az*bz],-1)
def qrot(q,v):
    u=q[...,:3];w=q[...,3:];t=2*np.cross(u,v);return v+w*t+np.cross(u,t)
def i16(a,s): return np.clip(np.round(a*s),-32767,32767).astype('<i2')
def pack(a):  # frame-to-frame differences squeeze well: most pieces barely move at first
    a=np.array(a);d=a.copy();d[1:]=a[1:]-a[:-1];c=zlib.compressobj(9,zlib.DEFLATED,-15);return base64.b64encode(c.compress(d.transpose(1,2,0).astype('<i2').tobytes())+c.flush()).decode()
def save(order,pos,rot,core,step,ev):
    """core: pieces that stay one rigid section. Its motion is stored once; pieces that left it are stored one by one"""
    idx={p:k for k,p in enumerate(order)};k=slice(None,None,step);r=dict(fps=FPS/step,ev=ev);f=range(len(order));pos=pos[k];rot=rot[k]
    fix=np.sign((rot[1:]*rot[:-1]).sum(-1));fix[fix==0]=1;rot[1:]*=np.cumprod(fix,0)[...,None]
    if core:
        # the piece whose motion most others share leads the section
        co=[idx[i] for i in core];best=None
        for a in co[::max(1,len(co)//25)]:
            rel=np.linalg.norm(pos[-1,a]+qrot(rot[-1,a][None],pos[0,co]-pos[0,a])-pos[-1,co],axis=1);n=(rel<.25).sum()
            if best is None or n>best[0]: best=(n,a)
        n,a=best;ride=pos[:,a][:,None]+qrot(rot[:,a][:,None],pos[0][None]-pos[0,a]);off=np.linalg.norm(ride-pos,axis=2).max(0);joined=[i for i in co if off[i]<.35];js=set(joined)
        r['lead']=P[order[a]]['k'];r['cp']=pack(i16(pos[:,[a]]/K,16000));r['cr']=pack(i16(rot[:,[a]],32767));f=[i for i in f if i not in js];print('   section keeps',len(joined),'of',len(co))
    f=[i for i in f if np.linalg.norm(pos[:,i]-pos[0,i],axis=1).max()>.05]
    r.update(n=len(pos),k=[P[order[i]]['k'] for i in f],p=pack(i16(pos[:,f]/K,16000)),r=pack(i16(rot[:,f],32767)));return r

clips={};rg=np.random.default_rng(5)
want=lambda n:only is None or n in only
for name,x in CUTS.items():
    if not want(name): continue
    i=ORDER.index({'guns':'bow','reactor':'fore','engine':'aft'}[name]);tail=name=='engine';X=x*K
    host={s:(C[[k for k in range(len(P)) if SEC[k]==s],0].mean()>X) for s in side}
    go=set(ORDER[i+1:] if tail else ORDER[:i+1])|{s for s in side if host[s]!=tail}
    mv={k for k in range(len(P)) if SEC[k] in go};near={k for k in range(len(P)) if abs(C[k,0]-X)<4.2};dyn=mv|near
    fixed={j for k in dyn for j in P[k]['n']}-dyn;strong={k for k in mv if abs(C[k,0]-X)>3.6}
    c=C[list(near)];mid=c.mean(0);ring=[(t,X,mid[1]+math.cos(a)*c[:,1].std()*1.3,mid[2]+math.sin(a)*c[:,2].std()*1.2) for t,a in zip((0,.25,.5,.8,1.2,1.7),rg.uniform(0,6.28,6))]
    bl=[(t,a,b,z,5.5,rg.uniform(22,40)) for t,a,b,z in ring];sg=-1 if tail else 1
    def weak(i,j):
        cross=(i in mv)!=(j in mv)
        if cross: return 0 if rg.random()<.55 else 6
        return math.inf if i in strong and j in strong else 14
    o,p,r=run(name,dyn,fixed,weak,strong,bl,(sg*.62,-.1,.12),FPS*9,(0,0,0))
    clips[name]=save(o,p,r,strong&mv,4,[[round(b[0],2),*[round(q/K,4) for q in b[1:4]],.045] for b in bl]);
for s in side:
    if not want(s): continue
    mv={k for k in range(len(P)) if SEC[k]==s};sg=np.sign(C[list(mv),2].mean());zc=min(abs(C[k,2]) for k in mv);near={k for k in range(len(P)) if SEC[k]!=s and any(j in mv for j in P[k]['n'])}|{k for k in mv for j in P[k]['n'] if SEC[j]!=s};dyn=mv|near
    fixed={j for k in dyn for j in P[k]['n']}-dyn;strong=mv-near;c=C[list(near)];m=c.mean(0)
    bl=[(t,*(m+rg.normal(size=3)*c.std(0)*.8),4.,rg.uniform(20,34)) for t in(0,.3,.7,1.1)]
    weak=lambda i,j:(0 if rg.random()<.5 else 5) if (i in mv)!=(j in mv) else math.inf if i in strong and j in strong else 12
    o,p,r=run(s,dyn,fixed,weak,strong,bl,(rg.uniform(-.1,.1),.22,sg*.6),FPS*8)
    clips[s]=save(o,p,r,strong,4,[[round(b[0],2),*[round(float(q)/K,4) for q in b[1:4]],.04] for b in bl])
# the end. Each section goes up by itself, because by then they may be far apart
for s in ORDER:
    if not want('end:'+s): continue
    grp={s}|{q for q in side if s=='aft'};dyn={k for k in range(len(P)) if SEC[k] in grp};c=C[list(dyn)];m=c.mean(0);T=3.6
    pts=c[rg.choice(len(c),9,replace=False)];bl=[(t,*q,rg.uniform(4,7),rg.uniform(16,34)) for t,q in zip(np.sort(rg.uniform(0,T-.2,9)),pts)]
    core=m.copy();core[1]-=1;big=[(T,*core,70,62.),(T+.1,*(core+[3,1,2]),16,60.),(T+.12,*(core-[3,0,2]),16,60.)]
    o,p,r=run('end:'+s,dyn,set(),lambda i,j:rg.uniform(5,16),set(),bl+big,None,FPS*8)
    clips['end:'+s]=save(o,p,r,None,3,[[round(float(b[0]),2),*[round(float(q)/K,4) for q in b[1:4]],round(float(min(b[4],7))*.9/K,4)] for b in bl]+[[T,*[round(float(q)/K,4) for q in core],.2]])
old={}
if only and os.path.exists(out): old=json.loads(open(out).read()[len('export default'):].rstrip(';\n'))
old.update(clips);open(out,'w').write('export default'+json.dumps(old,separators=(',',':'))+';\n');print(out,os.path.getsize(out)//1024,'KB')
