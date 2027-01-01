import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pickle, numpy as np, bpy, math
from base import *
from scipy.spatial import cKDTree
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from PIL import Image
H=pickle.load(open(OUT+'h.pkl','rb')); v=H['v']; G=H['G']; F=H['F']; FU=H['FU']; vt=H['vt']; S=.1; floor=v[:13380,1].min(); n=len(v)
def B(p): p=np.atleast_2d(p); return np.stack([p[:,0],-p[:,2],p[:,1]-floor],1)*S
def BD(p): return np.stack([p[:,0],-p[:,2],p[:,1]],1)*S
J=lambda b,e='head': B(H['J'][H['bones'][b][e]])[0]
bpy.ops.wm.open_mainfile(filepath=OUT+'stage3.blend'); sc=bpy.context.scene
tunic,scarf=bpy.data.objects['tunic'],bpy.data.objects['scarf']; bpy.data.objects.remove(bpy.data.objects['body'])
def act(*o): bpy.ops.object.select_all(action='DESELECT'); [x.select_set(True) for x in o]; bpy.context.view_layer.objects.active=o[0]
V=B(v); rs=np.random.RandomState(4)
ex=H['ex']; L=lambda k:ex['eye-left-'+k]+ex['eye-right-'+k]
def brows(k): return ex['eyebrows-left-'+k]+ex['eyebrows-right-'+k]
morphs={'jawOpen':ex['mouth-open'],'wide':ex['mouth-retraction']*.7+ex['mouth-corner-puller']*.2,'pucker':ex['mouth-pursing']*.8+ex['mouth-protusion']*.4,
 'lipsApart':ex['mouth-part-later'],'press':ex['mouth-compression']*.8,'smile':ex['mouth-corner-puller']*.7,'blink':L('closure'),'browUp':brows('up')*.8+brows('inner-up')*.4}
rest=BD(L('opened-up')*.22+ex['mouth-corner-puller']*.10+brows('inner-up')*.12); V=V+rest
for q_ in {g for g in G if 'eyelashes' in g}:
    ii=np.unique([i for k,f in enumerate(F) if G[k]==q_ for i in f]); e_=B(H['J'][H['bones']['eye.L' if '-l-' in q_ else 'eye.R']['head']])[0]; dd=V[ii]-e_; r_=np.linalg.norm(dd,axis=1); V[ii]=e_+dd*(r_.min()*1.004+(r_-r_.min())*.32)[:,None]/r_[:,None]
morphs={k:BD(d) for k,d in morphs.items()}
# ---------- eyes, fitted the way MakeHuman's .mhclo files describe ----------
def fit(path,obj):
    ev,evt,ef,efu,_=load_obj(obj); rows=[]; sc_={}; on=False
    for l in open(path):
        p=l.split()
        if not p or p[0]=='#': continue
        if p[0] in('x_scale','y_scale','z_scale'): sc_[p[0][0]]=(int(p[1]),int(p[2]),float(p[3]))
        elif p[0]=='verts': on=True
        elif on and (p[0].isdigit()): rows.append([float(x) for x in p])
        elif on: on=False
    s=[abs(v[sc_[k][0]][i]-v[sc_[k][1]][i])/sc_[k][2] for i,k in enumerate('xyz')]; o=[]
    for r in rows:
        if len(r)==1: o.append(v[int(r[0])])
        else: i=[int(x) for x in r[:3]]; o.append(sum(v[a]*w for a,w in zip(i,r[3:6]))+np.array(r[6:9])*s)
    return np.array(o),evt,ef,efu
E=D+'eyes/high-poly/high-poly'; ev,evt,ef,efu=fit(E+'.mhclo',E+'.obj'); ev=B(ev)
def make(name,verts,faces,uv=None,fuv=None,smooth=True):
    m=bpy.data.meshes.new(name); m.from_pydata([tuple(p) for p in verts],[],[tuple(f) for f in faces]); 
    if uv is not None:
        l=m.uv_layers.new(name='UVMap'); l.data.foreach_set('uv',np.array([uv[i] for f in fuv for i in f],float).ravel())
    m.polygons.foreach_set('use_smooth',[smooth]*len(faces)); m.update(); o=bpy.data.objects.new(name,m); sc.collection.objects.link(o); return o
# drop the clear outer lens: its texture area is transparent
im_=np.array(Image.open(D+'eyes/materials/brown_eye.png').convert('RGBA'))
def alpha_at(uv): return im_[int((1-uv[1])*(im_.shape[0]-1)),int(uv[0]*(im_.shape[1]-1)),3]
par=list(range(len(ev)))
def root_(a):
    while par[a]!=a: par[a]=par[par[a]]; a=par[a]
    return a
for f in ef:
    for i in f[1:]: par[root_(i)]=root_(f[0])
from collections import defaultdict
al=defaultdict(list)
for f,fu in zip(ef,efu): al[root_(f[0])].append(alpha_at(np.mean([evt[i] for i in fu],0)))
print('eye parts',{k:(len(a),round(float(np.mean(a)))) for k,a in al.items()})
kp=[i for i,f in enumerate(ef) if np.mean(al[root_(f[0])])>128]; ef=[ef[i] for i in kp]; efu=[efu[i] for i in kp]
eyes=make('eyes',ev,ef,evt,efu)
# ---------- visible skin only ----------
hz=V[:,2]; wr={s:J(f'wrist.{s}') for s in 'LR'}; el={s:J(f'lowerarm01.{s}') for s in 'LR'}
neckz=J('upperarm01.L')[2]-.03
def sel(f):
    c=V[f].mean(0)
    if c[2]>neckz and abs(c[0])<.13: return True
    if c[2]<.36: return True
    s='L' if c[0]>0 else 'R'; d=(wr[s]-el[s]); d/=np.linalg.norm(d); return np.linalg.norm(c-wr[s])<.24 and (c-wr[s])@d>-.05
keep=[i for i,f in enumerate(F) if G[i]=='body' and sel(f)]
def sub(idx,name,uvs=True):
    used=np.unique([i for k in idx for i in F[k]]); mp={a:b for b,a in enumerate(used)}
    o=make(name,V[used],[[mp[i] for i in F[k]] for k in idx],vt,[FU[k] for k in idx]); return o,used
skin,su=sub(keep,'skin')
teeth,tu=sub([i for i in range(len(F)) if G[i] in('helper-upper-teeth','helper-lower-teeth')],'teeth'); tong,gu=sub([i for i in range(len(F)) if G[i]=='helper-tongue'],'tongue')
lash,lu=sub([i for i in range(len(F)) if 'eyelashes' in G[i]],'lashes')
# ---------- masks from the shape targets themselves ----------
def mag(*t):
    o=np.zeros(n)
    for k in t:
        i,x=target(k); o[i]=np.maximum(o[i],np.linalg.norm(x,axis=1)); 
    return np.clip(o/np.percentile(o[o>0],85),0,1)
lips=mag('mouth/mouth-lowerlip-volume-incr','mouth/mouth-upperlip-volume-incr')
eL,eR=J('eye.L'),J('eye.R'); mouth=V[lips>.6].mean(0); nose=V[:13380][np.abs(V[:13380,0])<.01]; nose=nose[(nose[:,2]<eL[2])&(nose[:,2]>mouth[2]+.01)]; tip=nose[nose[:,1].argmin()]
ss=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
X,Y,Z=V.T; ax=np.abs(X)
line=mouth[2]+.012+ss(.03,.068,ax)*.055     # beard line rises toward the ears
beard=ss(0,.012,line-Z)*ss(mouth[2]-.088,mouth[2]-.060,Z)*(1-ss(.35,.6,lips))*ss(.075,.03,Y-tip[1]-.045)
mo=ss(tip[2]-.012,tip[2]-.018,Z)*ss(mouth[2]-.002,mouth[2]+.004,Z)*ss(.036,.026,ax)*(1-ss(.3,.55,lips))*(Y<tip[1]+.035); beard=np.maximum(beard,np.clip(mo*1.25,0,1))
beard*=1-ss(.012,.006,np.hypot(ax,(Z-(mouth[2]-.013))*.8))*.25
lp=V[:13380][lips[:13380]>.45]; co_=lp[np.abs(lp[:,0]).argmax()]; crn=np.array([abs(co_[0]),co_[1],co_[2]]); dc=np.linalg.norm(np.c_[ax,Y,Z]-crn,axis=1); beard*=ss(.006,.012,dc)
_t=BVHTree.FromPolygons([Vector(p) for p in V],[tuple(f) for k,f in enumerate(F) if G[k]=='body'])
for i in np.where((ax<.04)&(np.abs(Z-mouth[2])<.022)&(beard>0)&(np.arange(n)<13380))[0]:
    if _t.ray_cast(Vector(V[i])+Vector((0,-.0015,0)),Vector((0,-1,0)),.05)[0] is not None: beard[i]=0
brow=ss(.0062,.0022,np.abs(Z-(eL[2]+.0215-ss(.03,.055,ax)*.007+ss(.012,.03,ax)*.004)))*ss(.010,.017,ax)*ss(.058,.046,ax)*(Y<eL[1]+.03)
cheek=np.exp(-(((ax-.043)/.018)**2+((Z-(tip[2]+.008))/.02)**2)); nos=np.exp(-((np.linalg.norm(V-tip,axis=1))/.018)**2); under=np.exp(-(((ax-.031)/.016)**2+((Z-(eL[2]-.017))/.007)**2))
beard*=SPEC['beard']; c=np.tile(np.array([.262,.128,.068])*SPEC['skin'],(n,1))
def mix(c,m,col): return c*(1-m[:,None])+np.array(col)*m[:,None]
c=mix(c,cheek*.35,[.31,.125,.07]); c=mix(c,nos*.4,[.33,.13,.075]); c=mix(c,under*.45,[.17,.078,.05]); c=mix(c,ss(.2,.8,lips)*.75,[.235,.082,.06]); c=mix(c,beard*.72,[.045,.032,.026]); c=mix(c,brow*.85,[.022,.015,.012])
def colour(o,used,arr):
    a=o.data.color_attributes.new('paint','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.c_[arr[used],np.ones(len(used))].astype(np.float32).ravel())
colour(skin,su,c)
# ---------- skin detail baked to textures ----------
def bake(o,size,name,rough,build):
    m=bpy.data.materials.new(name+'_b'); m.use_nodes=True; nt=m.node_tree; bs=next(x for x in nt.nodes if x.type=='BSDF_PRINCIPLED'); o.data.materials.clear(); o.data.materials.append(m); build(nt,bs)
    sc.render.engine='CYCLES'; sc.cycles.samples=4; sc.cycles.device='CPU'; act(o); res={}
    for kind in('DIFFUSE','NORMAL'):
        im=bpy.data.images.new(name+kind,size,size,alpha=False,float_buffer=False); 
        if kind=='NORMAL': im.colorspace_settings.name='Non-Color'
        tn=nt.nodes.new('ShaderNodeTexImage'); tn.image=im; nt.nodes.active=tn
        kw=dict(type=kind,margin=12); 
        if kind=='DIFFUSE': kw['pass_filter']={'COLOR'}
        bpy.ops.object.bake(**kw); im.filepath_raw=f'{OUT}{name}_{kind.lower()}.png'; im.file_format='PNG'; im.save(); res[kind]=im
    fm=bpy.data.materials.new(name); fm.use_nodes=True; ft=fm.node_tree; fb=next(x for x in ft.nodes if x.type=='BSDF_PRINCIPLED'); t1=ft.nodes.new('ShaderNodeTexImage'); t1.image=res['DIFFUSE']; ft.links.new(t1.outputs[0],fb.inputs['Base Color'])
    t2=ft.nodes.new('ShaderNodeTexImage'); t2.image=res['NORMAL']; nm=ft.nodes.new('ShaderNodeNormalMap'); ft.links.new(t2.outputs[0],nm.inputs['Color']); ft.links.new(nm.outputs[0],fb.inputs['Normal']); fb.inputs['Roughness'].default_value=rough
    o.data.materials.clear(); o.data.materials.append(fm)
def skinnodes(nt,bs):
    N=nt.nodes.new; K=nt.links.new; at=N('ShaderNodeVertexColor'); at.layer_name='paint'; tc=N('ShaderNodeTexCoord')
    def noise(sc_,det): x=N('ShaderNodeTexNoise'); x.inputs['Scale'].default_value=sc_; x.inputs['Detail'].default_value=det; K(tc.outputs['Object'],x.inputs['Vector']); return x
    blot=noise(38,4); fine=noise(420,3); mx=N('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='OVERLAY'; mx.inputs[0].default_value=.38; K(at.outputs[0],mx.inputs[6]); K(blot.outputs['Fac'],mx.inputs[7])
    m2=N('ShaderNodeMix'); m2.data_type='RGBA'; m2.blend_type='OVERLAY'; m2.inputs[0].default_value=.22; K(mx.outputs[2],m2.inputs[6]); K(fine.outputs['Fac'],m2.inputs[7]); K(m2.outputs[2],bs.inputs['Base Color'])
    vo=N('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value=620; K(tc.outputs['Object'],vo.inputs['Vector']); wr_=noise(95,6)
    b1=N('ShaderNodeBump'); b1.inputs['Strength'].default_value=.30; b1.inputs['Distance'].default_value=.0009; K(vo.outputs['Distance'],b1.inputs['Height'])
    b2=N('ShaderNodeBump'); b2.inputs['Strength'].default_value=.35; b2.inputs['Distance'].default_value=.0022; K(wr_.outputs['Fac'],b2.inputs['Height']); K(b1.outputs[0],b2.inputs['Normal']); K(b2.outputs[0],bs.inputs['Normal'])
bake(skin,2048,'skin',.56,skinnodes)
def flat(o,name,col,rough,metal=0,img=None,alpha=False,double=False):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if img:
        t=m.node_tree.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(img); m.node_tree.links.new(t.outputs[0],b.inputs['Base Color'])
        if alpha: m.node_tree.links.new(t.outputs[1],b.inputs['Alpha'])
    m.use_backface_culling=not double; o.data.materials.clear(); o.data.materials.append(m); return m
flat(eyes,'eyes',(1,1,1),.12,0,D+'eyes/materials/brown_eye.png'); flat(teeth,'teeth',(.62,.55,.44),.35); flat(tong,'tongue',(.3,.09,.08),.5); flat(lash,'lashes',(.05,.03,.022),.9,double=True)
# ---------- beard, moustache and brows: layered hair ----------
size=512; T=4; atlas=np.zeros((size*T,size*T,4),np.uint8); yy,xx=np.mgrid[0:size,0:size]/size
cx,cy,ln,tone=rs.rand(4,11500); 
for k in range(T*T):
    im=np.zeros((size,size)); col=np.zeros((size,size)); t=k/(T*T); r=1 if t>.25 else 2
    for a,b_,l,g_ in zip(cx,cy,ln,tone):
        if l<t*.93: continue
        x=int((a+.012*math.sin(t*3+g_*9)*t)*size)%size; y=int((b_+.02*t)*size)%size; ys=slice(max(0,y-r-1),y+r+1); xs=slice(max(0,x-r+1),x+r); im[ys,xs]=255; col[ys,xs]=g_
    grey=(col>.66); base=np.where(grey[...,None],[150,140,128],[58,43,34])*(.55+.55*t); u,w=k%T,k//T
    atlas[w*size:(w+1)*size,u*size:(u+1)*size,:3]=np.clip(base,0,255); atlas[w*size:(w+1)*size,u*size:(u+1)*size,3]=im
Image.fromarray(atlas).resize((1024,1024),Image.LANCZOS).save(OUT+'hair.png')
nr=np.zeros((n,3)); 
for k,f in enumerate(F):
    if G[k]=='body': p=V[f]; nn=np.cross(p[1]-p[0],p[2]-p[0]); nr[f]+=nn/(np.linalg.norm(nn)+1e-12)
nr/=np.linalg.norm(nr,axis=1)[:,None]+1e-9
hv,hf,huv,hsrc,halpha=[],[],[],[],[]
def shells(mask,layers,length,fall,fwd):
    fs=[f for k,f in enumerate(F) if G[k]=='body' and mask[f].max()>.22 and V[f].mean(0)[2]>neckz]
    ids=np.unique(fs); mp={a:b_ for b_,a in enumerate(ids)}
    for q in range(layers):
        t=(q+1)/layers; k=min(T*T-1,int(t*(T*T-1))); b0=len(hv)
        m_=np.clip(mask[ids],0,1)[:,None]; p=V[ids]+m_*(nr[ids]*(.0012+length*.55*t)+np.array([0,-fwd,-fall])*length*t**1.5)-(1-m_)*nr[ids]*.003
        hv.extend(p); hsrc.extend(ids); halpha.extend(np.clip(mask[ids]*1.35-.18*t,0,1))
        for f in fs:
            hf.append([b0+mp[i] for i in f]); P=V[f]; uv=np.stack([np.arctan2(P[:,0],-(P[:,1]-.02))*.075/.05,P[:,2]/.05],1); uv-=np.floor(uv.mean(0)); uv=np.clip(uv,.004,.996)
            u,w=k%T,k//T; huv.append(np.stack([(u+uv[:,0])/T,1-(w+1-uv[:,1])/T],1))
(shells(beard,16,.020,.42,.16) if SPEC['beard'] else None); nb=len(hf); shells(brow*.8,2,.0022,-.1,.0)
hair=make('hair',hv,hf); l=hair.data.uv_layers.new(name='UVMap'); l.data.foreach_set('uv',np.concatenate(huv).ravel()); hsrc=np.array(hsrc)
ha=hair.data.color_attributes.new('Color','FLOAT_COLOR','POINT'); ha.data.foreach_set('color',np.c_[np.ones((len(halpha),3)),np.array(halpha)].astype(np.float32).ravel()); hair.data.color_attributes.active_color=ha
hm=flat(hair,'hair',(1,1,1),.72,0,OUT+'hair.png',alpha=True,double=True)
# ---------- cloth: weave scale UVs, ambient shading, belt, cord ----------
def boxuv(o,s):
    act(o); me=o.data; 
    if not me.uv_layers: me.uv_layers.new(name='UVMap')
    co=np.array([p.co for p in me.vertices]); a=np.empty((len(me.loops),2)); 
    for p in me.polygons:
        q=co[list(p.vertices)]; th=np.arctan2(q[:,0],-(q[:,1]+.02)); 
        if th.max()-th.min()>3: th=np.where(th<0,th+2*np.pi,th)
        a[list(p.loop_indices)]=np.stack([th*.17*s,q[:,2]*s],1)
    me.uv_layers[0].data.foreach_set('uv',a.ravel())
# ---------- sleeves that follow the arm instead of hanging like wings ----------
def fit_sleeves(o,ease=.020,slack=.30):
    co=np.array([p.co for p in o.data.vertices]); new=co.copy(); mix=np.zeros(len(co)); body=V[:13380]
    ed0=np.array([tuple(x.vertices) for x in o.data.edges]); net=csr_matrix((np.linalg.norm(co[ed0[:,0]]-co[ed0[:,1]],axis=1),(ed0[:,0],ed0[:,1])),shape=(len(co),len(co)))
    for s in 'LR':
        pts=[J('upperarm01.'+s),J('lowerarm01.'+s),J('wrist.'+s)]; sg=1 if s=='L' else -1
        def along(P):
            best=np.full(len(P),9.); par=np.zeros(len(P)); foot=np.zeros((len(P),3))
            for k in(0,1):
                a,b=pts[k],pts[k+1]; ab=b-a; t=((P-a)@ab)/(ab@ab); t=np.clip(t,0 if k==0 else 0,1.35 if k==1 else 1); f=a+t[:,None]*ab; d=np.linalg.norm(P-f,axis=1); u=d<best; best[u]=d[u]; par[u]=(k+t)[u]; foot[u]=f[u]
            return best,par,foot
        bd,bp,_=along(body); near=(bd<.11)&(body[:,0]*sg>.17); bins=np.linspace(.2,2.0,19); rad=np.array([np.percentile(bd[near&(np.abs(bp-b)<.08)],97) if (near&(np.abs(bp-b)<.08)).sum()>4 else np.nan for b in bins]); ok=~np.isnan(rad); rad=np.interp(bins,bins[ok],rad[ok])
        d,par,foot=along(co); want=np.interp(par,bins,rad)+ease+.012*ss(1.5,2.1,par); out_=co[:,0]*sg; cuff=np.where(np.linalg.norm(co-pts[2],axis=1)<.13)[0]; geo=dijkstra(net,directed=False,indices=cuff,min_only=True)   # how far along the cloth from the cuff: the hip is near in space but far along the robe
        w=ss(.22,.62,par)*ss(.14,.20,out_)*ss(.52,.40,geo); w=np.maximum(w,ss(.55,.8,par)*ss(.20,.25,out_)*ss(.72,.62,geo)*ss(.20,.15,d))   # and the loose cloth under the elbow
        r=np.where(d>want,want+(d-want)*slack*ss(.0,.25,d-want+.1),d); tgt=foot+(co-foot)*(r/np.maximum(d,1e-6))[:,None]; new=new*(1-w[:,None])+tgt*w[:,None]; mix=np.maximum(mix,w)
    e=np.array([tuple(x.vertices) for x in o.data.edges]); deg=np.bincount(e.ravel(),minlength=len(co))[:,None]+1.0
    for _ in range(9):                  # the edge of the fitted part shares its smoothing with the cloth beside it, so no corner is left standing out
        m_=mix.copy(); np.maximum.at(m_,e[:,0],mix[e[:,1]]*.9); np.maximum.at(m_,e[:,1],mix[e[:,0]]*.9); mix=m_
    for _ in range(26):
        avg=new.copy()
        for k in range(3): avg[:,k]+=np.bincount(e[:,0],new[e[:,1],k],len(co))+np.bincount(e[:,1],new[e[:,0],k],len(co))
        new=new+(avg/deg-new)*(mix*.6)[:,None]
    o.data.vertices.foreach_set('co',new.ravel()); o.data.update(); print('sleeves moved',int((mix>.5).sum()),'by',round(float(np.linalg.norm(new-co,axis=1).max()),3))
fit_sleeves(tunic)
def tuck(o,over,lim=.150):   # the head cloth falls down the back, inside the shoulders, so an arm can move without dragging it
    co=np.array([p.co for p in o.data.vertices]); top=J('upperarm01.L')[2]; w=ss(top+.05,top-.06,co[:,2]); x_=np.abs(co[:,0]); nx=np.where(x_>lim,lim+(x_-lim)*.10,x_); co[:,0]=np.sign(co[:,0])*(x_*(1-w)+nx*w)
    e=np.array([tuple(q.vertices) for q in o.data.edges]); deg=np.bincount(e.ravel(),minlength=len(co))[:,None]+1.0; t_=BVHTree.FromPolygons([q.co for q in over.data.vertices],[tuple(q.vertices) for q in over.data.polygons])
    for turn in range(14):
        a_=co.copy()
        for k in range(3): a_[:,k]+=np.bincount(e[:,0],co[e[:,1],k],len(co))+np.bincount(e[:,1],co[e[:,0],k],len(co))
        co=co+(a_/deg-co)*(w*.7)[:,None]
        for i in np.where(w>.02)[0]:
            q,nn,_,_=t_.find_nearest(Vector(co[i]))
            if q is not None and (Vector(co[i])-q).dot(nn)<.007 and (Vector(co[i])-q).length<.14: co[i]=np.array(q+nn*.008)
    o.data.vertices.foreach_set('co',co.ravel()); o.data.update()
tuck(scarf,tunic)
tt=BVHTree.FromPolygons([p.co for p in tunic.data.vertices],[tuple(p.vertices) for p in tunic.data.polygons])
for _ in range(2):
    for p in scarf.data.vertices:
        if p.co.z>J('head')[2]: continue
        h_=tt.find_nearest(p.co,.06)
        if h_[0] is not None and (p.co-h_[0]).dot(h_[1])<.004: p.co=h_[0]+h_[1]*.005
boxuv(tunic,14); boxuv(scarf,16)
flat(tunic,'tunic',tuple(SPEC['tunic']),.95,double=True); flat(scarf,'scarf',tuple(SPEC['scarf']),.95,double=True)
belt=J('spine04')[2]+.03; tc_=np.array([p.co for p in tunic.data.vertices])
def ring(z,out,h,name,pts,src,flatness=1):
    A=np.linspace(0,2*np.pi,72,endpoint=False); c0=src.mean(0)[:2]; R=[]
    for a in A:
        d=np.array([np.sin(a),-np.cos(a)]); pr=(src[:,:2]-c0)@d; per=np.abs((src[:,:2]-c0)@np.array([d[1],-d[0]])); R.append(np.percentile(pr[(per<.022)&(pr>0)],96) if ((per<.022)&(pr>0)).any() else np.nan)
    R=np.array(R); R=np.where(np.isnan(R),np.nanmean(R),R); R=(R+np.roll(R,1)+np.roll(R,-1))/3+out; vs,fs=[],[]
    for i,a in enumerate(A):
        for w in range(pts):
            t=2*np.pi*w/pts; rr=R[i]+math.cos(t)*h*.32*flatness; vs.append((c0[0]+math.sin(a)*rr,c0[1]-math.cos(a)*rr,z+math.sin(t)*h/2+.003*math.sin(a*2)))
    for i in range(72):
        for w in range(pts): fs.append((i*pts+w,((i+1)%72)*pts+w,((i+1)%72)*pts+(w+1)%pts,i*pts+(w+1)%pts))
    return make(name,vs,fs)
sash=ring(belt,.0015,.044,'sash',10,tc_[(np.abs(tc_[:,2]-belt)<.02)&(np.abs(tc_[:,0])<.19)],.28); boxuv(sash,18); flat(sash,'sash',tuple(SPEC['sash']),.95)
sc_=np.array([p.co for p in scarf.data.vertices]); cz=eL[2]+.068; band=sc_[(np.abs(sc_[:,2]-cz)<.012)&(np.abs(sc_[:,0])<.105)&(sc_[:,1]<.13)]; cord=ring(cz,.0025,.0075,'cord',6,band); boxuv(cord,30); flat(cord,'cord',(.12,.055,.03),.85)
deps=bpy.context.evaluated_depsgraph_get(); allv,allf=[],[]
for o in (tunic,scarf,skin,sash):
    b0=len(allv); allv+= [tuple(p.co) for p in o.data.vertices]; allf+=[tuple(b0+i for i in p.vertices) for p in o.data.polygons]
tree=BVHTree.FromPolygons(allv,allf); dirs=rs.normal(size=(40,3)); dirs/=np.linalg.norm(dirs,axis=1)[:,None]
def ao(o,lo_):
    out=[]
    for p in o.data.vertices:
        nn=np.array(p.normal); h=0
        if o in(tunic,scarf): 
            pass
        for d in dirs:
            d=d if d@nn>0 else -d; hit=tree.ray_cast(p.co+Vector(nn)*.004,Vector(d),.35); h+=0 if hit[0] is None else max(0,1-hit[3]/.35)
        out.append(max(lo_,1-h/len(dirs)*1.15))
    a=o.data.color_attributes.new('Color','BYTE_COLOR','POINT'); q=np.array(out)**1.1; a.data.foreach_set('color',np.c_[q,q,q,np.ones(len(q))].astype(np.float32).ravel()); o.data.color_attributes.active_color=a; o.data.color_attributes.render_color_index=o.data.color_attributes.find('Color')
ao(tunic,.25); ao(scarf,.25)
skin.data.color_attributes.remove(skin.data.color_attributes['paint'])
# ---------- expressions ----------
def keys(o,src):
    o.shape_key_add(name='Basis'); base=np.array([p.co for p in o.data.vertices])
    for k,d in morphs.items():
        if np.abs(d[src]).max()<1e-5: continue
        s=o.shape_key_add(name=k); s.value=0; s.data.foreach_set('co',(base+d[src]).ravel())
for o,u in((skin,su),(teeth,tu),(tong,gu),(lash,lu),(hair,hsrc)): keys(o,u)
# ---------- skeleton ----------
ad=bpy.data.armatures.new('rig'); rig=bpy.data.objects.new(PERSON,ad); sc.collection.objects.link(rig); act(rig); bpy.ops.object.mode_set(mode='EDIT')
def bone(nm,h,t,p=None): b=ad.edit_bones.new(nm); b.head=h; b.tail=t; b.parent=ad.edit_bones[p] if p else None
hipZ=J('upperleg01.L')[2]
bone('root',(0,0,0),(0,0,.2)); bone('hips',(0,J('spine05')[1],hipZ),J('spine04'),'root'); bone('chest',J('spine04'),J('spine01'),'hips'); bone('neck',J('neck01'),J('head'),'chest'); bone('head',J('head'),J('head')+np.array([0,0,.18]),'neck')
for s in 'LR':
    bone('arm'+s,J('upperarm01.'+s),J('lowerarm01.'+s),'chest'); bone('fore'+s,J('lowerarm01.'+s),J('wrist.'+s),'arm'+s); kn=np.mean([J(f'finger{i}-1.'+s) for i in(2,3,4,5)],0); md=np.mean([J(f'finger{i}-2.'+s) for i in(2,3,4,5)],0); en=np.mean([J(f'finger{i}-3.'+s,'tail') for i in(2,3,4,5)],0)
    bone('hand'+s,J('wrist.'+s),kn,'fore'+s); 
    for i in(1,2,3,4,5):   # every finger has its own three joints: f21L is the first joint of the left index finger, f1 is the thumb
        for j in(1,2,3): bone(f'f{i}{j}{s}',J(f'finger{i}-{j}.{s}'),J(f'finger{i}-{j+1}.{s}') if j<3 else J(f'finger{i}-3.{s}','tail'),'hand'+s if j==1 else f'f{i}{j-1}{s}')
    bone('thigh'+s,J('upperleg01.'+s),J('lowerleg01.'+s),'hips'); bone('shin'+s,J('lowerleg01.'+s),J('foot.'+s),'thigh'+s); bone('foot'+s,J('foot.'+s),J('foot.'+s)+np.array([0,-.12,-.05]),'shin'+s)
bpy.ops.object.mode_set(mode='OBJECT')
wh=np.clip(H['head'],0,1); wn=np.clip(H['neck'],0,1); W0=pickle.load(open(OUT+'w.pkl','rb')) if False else None
import json
WJ=json.load(open(D+'rigs/default_weights.mhw'))['weights']
def grp(root):
    B_=H['bones']; names={root}; ch=True
    while ch:
        ch=False
        for b_,d in B_.items():
            if d['parent'] in names and b_ not in names: names.add(b_); ch=True
    o=np.zeros(n)
    for b_ in names:
        for i,w in WJ.get(b_,[]): o[i]+=w
    return o
A={s:grp('upperarm01.'+s) for s in 'LR'}; Fo={s:grp('lowerarm01.'+s) for s in 'LR'}
full={'head':wh,'neck':wn}; 
def many(*r): return np.clip(sum(grp(x) for x in r),0,1)
for s in 'LR':
    hd=grp('wrist.'+s); digits=np.zeros(n)
    for i in(1,2,3,4,5):
        a_,b_,c_=(grp(f'finger{i}-{j}.{s}') for j in(1,2,3)); full[f'f{i}1{s}']=np.clip(a_-b_,0,1); full[f'f{i}2{s}']=np.clip(b_-c_,0,1); full[f'f{i}3{s}']=c_; digits+=a_
    full['hand'+s]=np.clip(hd-digits,0,1); full['fore'+s]=np.clip(Fo[s]-hd,0,1); full['arm'+s]=np.clip(A[s]-Fo[s],0,1)
    lg,sh_,ft=grp('upperleg01.'+s),grp('lowerleg01.'+s),grp('foot.'+s); full['foot'+s]=ft; full['shin'+s]=np.clip(sh_-ft,0,1); full['thigh'+s]=np.clip(lg-sh_,0,1)
low=ss(J('spine05')[2],J('spine04')[2]+.12,V[:,2]); rem=np.clip(1-sum(full.values()),0,1); full['chest']=rem*low; full['hips']=rem*(1-low)
DIG=[f'f{i}{j}' for i in(1,2,3,4,5) for j in(1,2,3)]
ROBE=[]; bt=cKDTree(V[:13380])
def weights(o,src=None,force=None):
    co=np.array([p.co for p in o.data.vertices])
    if force: W_={force:np.ones(len(co))}
    elif src is not None: W_={k:w[src] for k,w in full.items()}
    else:
        d,i=bt.query(co,k=12); q=1/(d+.004)**2; q/=q.sum(1)[:,None]; W_={k:(w[:13380][i]*q).sum(1) for k,w in full.items()}
        if o in(scarf,sash):
            hold=ss(J('neck01')[2]-.02,J('head')[2]+.03,co[:,2])*(o is scarf); d,i=cKDTree(ROBE[0]).query(co,k=8); q=1/(d+.004)**2; q/=q.sum(1)[:,None]
            W_={k:(w[i]*q).sum(1)*(1-hold) for k,w in ROBE[1].items()}; W_['head']=W_.get('head',0)+hold
            for k in list(W_):   # the ends of a head cloth lie on the back. They do not follow an arm
                if k[:3] in('arm','for','han') or k[0]=='f' and k[1].isdigit(): W_['chest']=W_['chest']+W_[k]; W_[k]=W_[k]*0
        if o is tunic:
            # Upper cloth follows the body it touches. The skirt hangs from the hips and is pushed by each leg in turn.
            hz_,kz=J('upperleg01.L')[2]+.02,J('lowerleg01.L')[2]; mid=np.abs(co[:,0])<.44; sk=ss(hz_+.04,hz_-.16,co[:,2])*mid
            left=ss(-.10,.10,co[:,0]); sh_=ss(kz+.13,kz-.13,co[:,2]); depth=.90
            armsum=sum(W_[k+s] for s in 'LR' for k in('arm','fore','hand',*DIG)); torso=ss(.20,.15,np.abs(co[:,0]))*ss(J('spine04')[2]+.16,J('spine04')[2]+.06,co[:,2])
            for s in 'LR':
                W_['fore'+s]=W_['fore'+s]+sum(W_[k+s] for k in('hand',*DIG))
                for k in('hand',*DIG): W_[k+s]=W_[k+s]*0
                for k in('arm','fore'): W_['hips']=W_['hips']+torso*W_[k+s]; W_[k+s]=(1-torso)*W_[k+s]
            W_['chest']=W_['chest']+W_['head']+W_['neck']; W_['head']=W_['head']*0; W_['neck']=W_['neck']*0
            for s in 'LR': W_['hips']=W_['hips']+W_['thigh'+s]+W_['shin'+s]+W_['foot'+s]; W_['foot'+s]=W_['foot'+s]*0
            arm_=sum(W_[k+s] for s in 'LR' for k in('arm','fore')); body_=1-np.clip(arm_,0,1)
            for s,w_ in(('L',left),('R',1-left)): W_['thigh'+s]=body_*sk*w_*(1-sh_)*depth; W_['shin'+s]=body_*sk*w_*sh_*depth
            W_['chest']=W_['chest']*(1-sk); W_['hips']=np.clip(body_-W_['chest']-sum(W_[k+s] for s in 'LR' for k in('thigh','shin')),0,1)
    if o in(tunic,scarf):   # blend across neighbouring threads, so no seam can tear
        ed_=np.array([tuple(e.vertices) for e in o.data.edges]); deg=np.bincount(ed_.ravel(),minlength=len(co))+1.0
        for k in W_:
            w=np.broadcast_to(np.asarray(W_[k],float),(len(co),)).copy()
            for _ in range(26): w=(w+np.bincount(ed_[:,0],w[ed_[:,1]],len(co))+np.bincount(ed_[:,1],w[ed_[:,0]],len(co)))/deg
            W_[k]=w
        if o is tunic: ROBE[:]=[co,{k:w for k,w in W_.items()}]
    tot=sum(W_.values())+1e-9
    for k,w in W_.items():
        g=o.vertex_groups.get(k) or o.vertex_groups.new(name=k)
        for i in np.where(w/tot>.01)[0]: g.add([int(i)],float(w[i]/tot[i]),'REPLACE')
    o.parent=rig; md=o.modifiers.new('rig','ARMATURE'); md.object=rig
for o in (tunic,scarf): 
    for g in list(o.vertex_groups): o.vertex_groups.remove(g)
weights(skin,su); weights(teeth,force='head'); weights(tong,force='head'); weights(lash,force='head'); weights(eyes,force='head'); weights(hair,force='head'); (weights(cord,force='head') if SPEC['cord'] else bpy.data.objects.remove(cord)); weights(tunic); weights(scarf); weights(sash)
def export(path,keys_):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in sc.objects if o.type in('MESH','ARMATURE')]
    bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',use_selection=True,export_morph=keys_,export_morph_normal=keys_,export_skins=True,export_apply=False,export_animations=False,export_vertex_color='ACTIVE',export_image_format='AUTO')
bpy.ops.wm.save_as_mainfile(filepath=OUT+'stage4.blend')
print('PERSON',PERSON,{o.name:len(o.data.polygons) for o in sc.objects if o.type=='MESH'},'height',round(float(V[:13380,2].max()),2))
def thin(o,tris):
    act(o); m=o.modifiers.new('d','DECIMATE'); m.ratio=min(1,tris/max(1,sum(len(p.vertices)-2 for p in o.data.polygons))); bpy.ops.object.modifier_move_to_index(modifier='d',index=0); bpy.ops.object.modifier_apply(modifier='d')
thin(tunic,15000); thin(scarf,7000)
if not SPEC.get('lodOnly'): export(OUT+'raw.glb',True)
# A light copy for people in the distance: no expressions, few triangles
for o in (teeth,tong,lash,hair): bpy.data.objects.remove(o)
for o,k in ((tunic,1500),(scarf,500),(skin,1500),(eyes,160),(sash,120)):
    if o.data.shape_keys: act(o); bpy.ops.object.shape_key_remove(all=True)
    thin(o,k)
export(OUT+'lod.glb',False)
