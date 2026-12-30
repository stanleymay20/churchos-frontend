"""Loads the CC0 MakeHuman base mesh and applies shape targets with numpy."""
import glob, json, os, numpy as np
PERSON=os.environ['PERSON']; SPEC=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'people.json')))[PERSON]
OUT=f'work/{PERSON}/'; os.makedirs(OUT,exist_ok=True)
D='work/makehuman/makehuman/data/'
def load_obj(path):
    v,vt,faces,fuv,groups=[],[],[],[],[]; g='body'
    for l in open(path):
        p=l.split()
        if not p: continue
        if p[0]=='v': v.append([float(x) for x in p[1:4]])
        elif p[0]=='vt': vt.append([float(x) for x in p[1:3]])
        elif p[0]=='g': g=p[1]
        elif p[0]=='f':
            a=[x.split('/') for x in p[1:]]
            faces.append([int(x[0])-1 for x in a]); fuv.append([int(x[1])-1 if len(x)>1 and x[1] else 0 for x in a]); groups.append(g)
    return np.array(v),np.array(vt),faces,fuv,groups
def target(name):
    d={}
    for l in open(D+'targets/'+name+'.target'):
        if l[0]=='#' or not l.strip(): continue
        i,x,y,z=l.split(); d[int(i)]=(float(x),float(y),float(z))
    return np.array(list(d),dtype=int),np.array(list(d.values()),dtype=float).reshape(-1,3)
def apply(v,name,w):
    i,o=target(name); v[i]+=o*w
def delta(name,n):
    o=np.zeros((n,3)); i,x=target(name); o[i]=x; return o
