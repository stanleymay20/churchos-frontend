import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import json, numpy as np, bpy, math, pickle
from base import *
v,vt,F,FU,G=load_obj(D+'3dobjs/base.obj'); G=np.array(G); n=len(v); raw=v.copy()
M='macrodetails/'
# A blend of ages and of African and Caucasian base shapes, chosen to look Near Eastern / North-East African
sex=SPEC['sex']; mus=SPEC.get('muscle',.2)
for race,w in SPEC['races'].items():
    for age,a in SPEC['ages'].items(): apply(v,f'{M}{race}-{sex}-{age}',w*a)
for m,a in (('averagemuscle-averageweight',1-mus),('maxmuscle-averageweight',mus)):
    for age,k in SPEC['ages'].items(): apply(v,f'{M}universal-{sex}-{age}-{m}',a*k)
for t,w in SPEC['targets'].items(): apply(v,t,w)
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
drop=math.radians(50)-ang  # arms held out, so sleeves and robe stay separate cloth
for s,b in ((1,'L'),(-1,'R')):
    done=set(); bend(f'upperarm01.{b}',rot([0,0,1],-s*drop))
    done=set(); bend(f'lowerarm01.{b}',rot([1,0,0],math.radians(12)))
pickle.dump(dict(v=v,vt=vt,F=F,FU=FU,G=G,ex=ex,J={k:J[k] for k in J},bones=bones,head=wt(desc('head')),neck=wt(['neck01','neck02','neck03']),spine=wt(desc('spine03')) ,armR=wt(desc('upperarm01.R')),foreR=wt(desc('lowerarm01.R')),jaw=wt(desc('jaw')),raw=raw),open(OUT+'h.pkl','wb'))
print('height m',(v[:13380,1].max()-v[:13380,1].min())/10, {k:np.round(J[bones[k]['head']],2) for k in ('head','neck01','spine03','upperarm01.L','lowerarm01.L','wrist.L','eye.L')})
print(sorted(names))
