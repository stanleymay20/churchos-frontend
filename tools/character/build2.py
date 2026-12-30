import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pickle, numpy as np, bpy, math
from skimage.measure import marching_cubes
from base import *
from scipy.spatial import cKDTree
H=pickle.load(open(OUT+'h.pkl','rb')); v=H['v']; G=H['G']; F=H['F']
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
res=.0125; lo=np.array([-.78,-.55,.02]); hi=np.array([.78,.45,1.56]); ax=[np.arange(lo[i],hi[i],res) for i in range(3)]
X,Y,Z=np.meshgrid(*ax,indexing='ij'); P=np.stack([X,Y,Z],-1).reshape(-1,3).astype(np.float32)
def cone(a,b,ra,rb,sx=1,sy=1):
    a=np.array(a);b=np.array(b); d=b-a; t=np.clip(((P-a)@d)/(d@d),0,1); q=P-(a+t[:,None]*d); q=q/np.array([sx,sy,1]); return np.linalg.norm(q,axis=1)-(ra+(rb-ra)*t)*K
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
K=J['upperarm01.L'][2]/1.42
hip=J['spine05'][2]; waist=J['spine04'][2]+.02; shz=J['upperarm01.L'][2]; cy=J['spine03'][1]
d=cone([0,cy+.005,waist],[0,cy+.02,shz-.085*K],.155,.165,1.12,.86)           # chest
d=smin(d,cone([0,cy,waist],[0,cy+.01,.12],.158,.27,1.08,.92),.05)            # skirt
for s in ('L','R'):
    a,e,w=J[f'upperarm01.{s}'],J[f'lowerarm01.{s}'],J[f'wrist.{s}']; sx=1 if s=='L' else -1
    d=smin(d,cone(np.array([sx*.07,cy+.01,shz+.015]),a+[0,0,-.005],.075,.078),.05)
    d=smin(d,cone(a+[0,0,-.01],e,.082,.085),.035); d=smin(d,cone(e,w+(w-e)*-.02,.085,.105),.03)
d=smin(d,cone([0,cy+.03,shz],[0,cy+.02,shz+.075*K],.078,.062),.03)            # collar
vol=d.reshape(X.shape); vol[P.reshape(X.shape+(3,))[...,2]<.075]=1
vs,fs,_,_=marching_cubes(vol,0,spacing=(res,)*3); vs=vs+lo
# open the hem, neck and cuffs
c=vs[fs].mean(1); keep=(c[:,2]>SPEC.get('hem',.083)+.012*np.sin(np.arctan2(c[:,0],c[:,1])*5))&~((c[:,2]>shz+.052)&(np.abs(c[:,0])<.09))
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
act(tunic)
bpy.data.objects.remove(col)
bpy.ops.wm.save_as_mainfile(filepath=OUT+'stage2.blend')
