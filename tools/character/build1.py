import sys; sys.path.insert(0,'work/character')
import json, numpy as np, bpy, math, pickle
from base import *
v,vt,F,FU,G=load_obj(D+'3dobjs/base.obj'); G=np.array(G); n=len(v); raw=v.copy()
M='macrodetails/'
# One man in his fifties, a blend chosen to look Near Eastern / North-East African
for race,w in (('african',.45),('caucasian',.55)):
    apply(v,f'{M}{race}-male-young',w*.42); apply(v,f'{M}{race}-male-old',w*.58)
for m,a in (('averagemuscle-averageweight',.8),('maxmuscle-averageweight',.2)):
    apply(v,f'{M}universal-male-young-{m}',a*.42); apply(v,f'{M}universal-male-old-{m}',a*.58)
for t,w in {'nose/nose-hump-incr':.45,'nose/nose-scale-vert-incr':.25,'nose/nose-point-down':.2,'nose/nose-scale-horiz-decr':.25,'cheek/l-cheek-bones-incr':.4,'cheek/r-cheek-bones-incr':.4,
 'cheek/l-cheek-volume-decr':.35,'cheek/r-cheek-volume-decr':.35,'chin/chin-width-incr':.2,'head/head-oval':.35,'head/head-age-incr':.25,'eyes/l-eye-bag-incr':.2,'eyes/r-eye-bag-incr':.2,'eyes/l-eye-scale-incr':.1,'eyes/r-eye-scale-incr':.1,
 'forehead/forehead-scale-vert-incr':.15}.items(): apply(v,t,w)
E='expression/units/caucasian/'
names=[f.split('/')[-1][:-7] for f in glob.glob(D+'targets/'+E+'*.target')]
ex={k:(delta(E+k,n)*.55+delta('expression/units/african/'+k,n)*.45) for k in names}
# skeleton joints = mean of joint-cube vertices
sk=json.load(open(D+'rigs/default.mhskel')); J={k:v[idx].mean(0) for k,idx in sk['joints'].items()}
bones=sk['bones']; W=json.load(open(D+'rigs/default_weights.mhw'))['weights']
def wt(names_):
    o=np.zeros(n)
    for b in names_:
        for i,w in W.get(b,[]): o[i]+=w
    return o
def desc(root):
    out=[root]
    for b,d in bones.items():
        if d['parent'] in out and b not in out: out.append(b)
    ch=True
    while ch:
        ch=False
        for b,d in bones.items():
            if d['parent'] in out and b not in out: out.append(b); ch=True
    return out
def rot(axis,a):
    axis=np.array(axis,float); axis/=np.linalg.norm(axis); K=np.array([[0,-axis[2],axis[1]],[axis[2],0,-axis[0]],[-axis[1],axis[0],0]]); return np.eye(3)+math.sin(a)*K+(1-math.cos(a))*K@K
def bend(bone,R):
    global v
    w=wt(desc(bone))[:,None]; p=J[bones[bone]['head']]; t=(v-p)@R.T+p; v=v*(1-w)+t*w
    ds=desc(bone)
    for b in ds:
        for e in ('head','tail'):
            j=bones[b][e]
            if j in done: continue
            J[j]=(J[j]-p)@R.T+p; done.add(j)
sh=J[bones['upperarm01.L']['head']]; el=J[bones['lowerarm01.L']['head']]; ang=math.atan2(sh[1]-el[1],abs(el[0]-sh[0])); print('arm angle below horizontal',math.degrees(ang))
drop=math.radians(76)-ang
for s,b in ((1,'L'),(-1,'R')):
    done=set(); bend(f'upperarm01.{b}',rot([0,0,1],-s*drop))
    done=set(); bend(f'lowerarm01.{b}',rot([1,0,0],math.radians(12)))
pickle.dump(dict(v=v,vt=vt,F=F,FU=FU,G=G,ex=ex,J={k:J[k] for k in J},bones=bones,head=wt(desc('head')),neck=wt(['neck01','neck02','neck03']),spine=wt(desc('spine03')) ,armR=wt(desc('upperarm01.R')),foreR=wt(desc('lowerarm01.R')),jaw=wt(desc('jaw')),raw=raw),open('work/character/h.pkl','wb'))
print('height m',(v[:13380,1].max()-v[:13380,1].min())/10, {k:np.round(J[bones[k]['head']],2) for k in ('head','neck01','spine03','upperarm01.L','lowerarm01.L','wrist.L','eye.L')})
print(sorted(names))
