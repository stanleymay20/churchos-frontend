import sys; sys.path.insert(0,'work/character')
import pickle, numpy as np, bpy, math
from skimage.measure import marching_cubes
from base import *
from scipy.spatial import cKDTree
H=pickle.load(open('work/character/h.pkl','rb')); v=H['v']; G=H['G']; F=H['F']
S=.1  # decimetres -> metres; Blender is Z up, so (x,y,z)->(x,-z,y)
floor=v[:13380,1].min()
def B(p): p=np.atleast_2d(p); return np.stack([p[:,0],-p[:,2],p[:,1]-floor],1)*S
J={k:B(H['J'][b])[0] for k,b in ((k,H['bones'][k]['head']) for k in H['bones'])}
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
def mesh(name,verts,faces):
    m=bpy.data.meshes.new(name); m.from_pydata([tuple(p) for p in verts],[],[tuple(f) for f in faces]); m.update()
    o=bpy.data.objects.new(name,m); sc.collection.objects.link(o); return o
body=mesh('body',B(v),[f for f,g in zip(F,G) if g=='body'])
# --- tunic as a signed distance field ---
res=.0125; lo=np.array([-.62,-.55,.02]); hi=np.array([.62,.45,1.56]); ax=[np.arange(lo[i],hi[i],res) for i in range(3)]
X,Y,Z=np.meshgrid(*ax,indexing='ij'); P=np.stack([X,Y,Z],-1).reshape(-1,3).astype(np.float32)
def cone(a,b,ra,rb,sx=1,sy=1):
    a=np.array(a);b=np.array(b); d=b-a; t=np.clip(((P-a)@d)/(d@d),0,1); q=P-(a+t[:,None]*d); q=q/np.array([sx,sy,1]); return np.linalg.norm(q,axis=1)-(ra+(rb-ra)*t)
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
hip=J['spine05'][2]; waist=J['spine04'][2]+.02; shz=J['upperarm01.L'][2]; cy=J['spine03'][1]
d=cone([0,cy+.005,waist],[0,cy+.02,shz-.085],.155,.165,1.12,.86)           # chest
d=smin(d,cone([0,cy,waist],[0,cy+.01,.12],.158,.27,1.08,.92),.05)            # skirt
for s in ('L','R'):
    a,e,w=J[f'upperarm01.{s}'],J[f'lowerarm01.{s}'],J[f'wrist.{s}']; sx=1 if s=='L' else -1
    d=smin(d,cone(np.array([sx*.07,cy+.01,shz+.015]),a+[0,0,-.005],.075,.078),.05)
    d=smin(d,cone(a+[0,0,-.01],e,.082,.085),.035); d=smin(d,cone(e,w+(w-e)*-.02,.085,.105),.03)
d=smin(d,cone([0,cy+.03,shz],[0,cy+.02,shz+.075],.078,.062),.03)            # collar
vol=d.reshape(X.shape); vol[P.reshape(X.shape+(3,))[...,2]<.075]=1
vs,fs,_,_=marching_cubes(vol,0,spacing=(res,)*3); vs=vs+lo
# open the hem, neck and cuffs
c=vs[fs].mean(1); keep=(c[:,2]>.083)&~((c[:,2]>shz+.052)&(np.abs(c[:,0])<.09))
for s in ('L','R'):
    w,e=J[f'wrist.{s}'],J[f'lowerarm01.{s}']; dr=(w-e)/np.linalg.norm(w-e); near=np.linalg.norm(c-w,axis=1)<.16; keep&=~(near&((c-w)@dr>-.022))
tunic=mesh('tunic',vs,fs[keep][:,::-1])
def act(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
act(tunic); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.delete_loose(); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
r=tunic.modifiers.new('r','REMESH') if False else None
sm=tunic.modifiers.new('s','SMOOTH'); sm.iterations=6; bpy.ops.object.modifier_apply(modifier='s')
# body collider, slightly inflated and simplified
col=body.copy(); col.data=body.data.copy(); col.name='collider'; sc.collection.objects.link(col); act(col)
dm=col.modifiers.new('d','DISPLACE'); dm.strength=.004; dm.mid_level=0; bpy.ops.object.modifier_apply(modifier='d')
cm=col.modifiers.new('Collision','COLLISION'); col.collision.thickness_outer=.006; col.collision.cloth_friction=12
co=np.array([p.co for p in tunic.data.vertices])
g=tunic.vertex_groups.new(name='pin')
for i,p in enumerate(co):
    w=np.clip((p[2]-(shz+.0))/.05,0,1)
    if abs(p[0])<.17: g.add([i],float(w),'REPLACE')
# gather at the waist, where the belt sits
belt_z=waist+.01; sh=tunic.vertex_groups.new(name='shrink')
for i,p in enumerate(co):
    if abs(p[0])<.24: sh.add([i],float(np.exp(-((p[2]-belt_z)/.03)**2)),'REPLACE')
cl=tunic.modifiers.new('Cloth','CLOTH'); st=cl.settings; st.quality=8; st.mass=.35; st.tension_stiffness=22; st.compression_stiffness=18; st.shear_stiffness=6; st.bending_stiffness=.35
st.vertex_group_mass='pin'; st.pin_stiffness=1; st.vertex_group_shrink='shrink'; st.shrink_min=-.10; st.shrink_max=.22
cl.collision_settings.collision_quality=4; cl.collision_settings.distance_min=.004; cl.collision_settings.use_self_collision=False; cl.point_cache.frame_end=70
sc.frame_end=70
for f in range(1,71): sc.frame_set(f)
act(tunic); bpy.ops.object.modifier_apply(modifier='Cloth')
print('tunic',len(tunic.data.vertices),[round(x,3) for x in tunic.dimensions])
# --- head cloth: a square of linen laid over the head and tied with a cord ---
hd=np.array([p.co for p in body.data.vertices]); eye=(J['eye.L']+J['eye.R'])/2; top=hd[:13380,2].max()
hairz=eye[2]+.062; hc=J['head'].copy(); hc[2]=hairz
N=78; W=1.02; gx=np.linspace(-W/2,W/2,N); gy=np.linspace(0,W*.9,N); 
front=-hd[(np.abs(hd[:,2]-hairz)<.01)&(np.abs(hd[:,0])<.03)][:,1].max() if False else hd[:13380][(np.abs(hd[:13380,2]-hairz)<.008)&(np.abs(hd[:13380,0])<.03)][:,1].min()
print('eye',eye,'top',top,'front',front)
q=[];
for j in range(N):
    for i in range(N): q.append((gx[i],front-.012+gy[j]*1.0,top+.03))
fa=[(j*N+i,j*N+i+1,(j+1)*N+i+1,(j+1)*N+i) for j in range(N-1) for i in range(N-1)]
scarf=mesh('scarf',q,fa); cm2=tunic.modifiers.new('Collision','COLLISION'); tunic.collision.thickness_outer=.008; tunic.collision.cloth_friction=20
pg=scarf.vertex_groups.new(name='pin')
for i in range(N):
    if abs(gx[i])<.055: pg.add([i,N+i],1,'REPLACE')
for k in range(5): pass
cl=scarf.modifiers.new('Cloth','CLOTH'); st=cl.settings; st.quality=8; st.mass=.25; st.tension_stiffness=15; st.compression_stiffness=15; st.shear_stiffness=5; st.bending_stiffness=.12; st.vertex_group_mass='pin'
cl.collision_settings.collision_quality=4; cl.collision_settings.distance_min=.004; cl.collision_settings.use_self_collision=True; cl.collision_settings.self_distance_min=.004; cl.point_cache.frame_start=1; cl.point_cache.frame_end=90
sc.frame_end=90
for f in range(1,91): sc.frame_set(f)
act(scarf); bpy.ops.object.modifier_apply(modifier='Cloth')
for o in (tunic,scarf):
    act(o)
    if o is tunic: bpy.ops.object.modifier_remove(modifier='Collision')
bpy.data.objects.remove(col)
bpy.ops.wm.save_as_mainfile(filepath='work/character/stage2.blend')
