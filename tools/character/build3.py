import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pickle, numpy as np, bpy
from base import *
H=pickle.load(open(OUT+'h.pkl','rb')); v=H['v']; S=.1; floor=v[:13380,1].min()
def B(p): p=np.atleast_2d(p); return np.stack([p[:,0],-p[:,2],p[:,1]-floor],1)*S
bpy.ops.wm.open_mainfile(filepath=OUT+'stage2.blend'); sc=bpy.context.scene
tunic=bpy.data.objects['tunic']
def act(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
shz=B(H['J'][H['bones']['upperarm01.L']['head']])[0][2]
act(tunic); gv=tunic.vertex_groups.new(name='calm')
for p in tunic.data.vertices: gv.add([p.index],float(np.clip((p.co.z-(shz-.13))/.09,.12,1)),'REPLACE')
m=tunic.modifiers.new('sm','SMOOTH'); m.iterations=14; m.factor=.5; m.vertex_group='calm'; bpy.ops.object.modifier_apply(modifier='sm')
b=B(v)[:13380]; eyeZ=B(H['J'][H['bones']['eye.L']['head']])[0][2]; hz=eyeZ+.058
# profile over the head, front to back
prof=[]
for a in np.linspace(0,np.pi*1.08,60):
    c=np.array([-.01+(b[(np.abs(b[:,0])<.02)&(b[:,2]>hz-.02)][:,1].mean()),hz-.012]); d=np.array([-np.cos(a),np.sin(a)])
    pts=b[(np.abs(b[:,0])<.012)&(b[:,2]>hz-.09)][:,1:]-c; r=(pts@d).max(); prof.append(c+d*(r+.011))
prof=np.array(prof); 
seg=np.r_[0,np.cumsum(np.linalg.norm(np.diff(prof,axis=0),axis=1))]
N=88; W=1.0; Lg=.95; gx=np.linspace(-W/2,W/2,N); s=np.linspace(0,Lg,N)
def at(d):
    if d<=seg[-1]: return np.array([np.interp(d,seg,prof[:,k]) for k in (0,1)])
    t=prof[-1]-prof[-2]; t=t/np.linalg.norm(t); t=np.array([.75,-.66]); return prof[-1]+t*(d-seg[-1])
half=.076
q=[]
for d in s:
    y,z=at(d)
    for x in gx:
        a=abs(x); drop=max(0,a-half); q.append((np.sign(x)*(min(a,half)+drop*.80),y+drop*.02+(.03*(min(a,half)/half)**2 if d<.1 else 0),z-drop*.60-.006*(min(a,half)/half)**2))
fa=[(j*N+i,j*N+i+1,(j+1)*N+i+1,(j+1)*N+i) for j in range(N-1) for i in range(N-1)]
# the tied part follows the skull
from mathutils.bvhtree import BVHTree
from mathutils import Vector
bb=bpy.data.objects['body'].data; tree=BVHTree.FromPolygons([p.co for p in bb.vertices],[tuple(p.vertices) for p in bb.polygons])
q=np.array(q); held=np.zeros(len(q),bool)
for k in range(len(q)):
    j,i=divmod(k,N)
    if abs(gx[i])<=half*1.12 and s[j]<.27:
        c0=np.array([0,(b[b[:,2]>hz][:,1].min()+b[b[:,2]>hz][:,1].max())/2,hz-.005]); th=min(1,abs(gx[i])/(half*1.12))
        # spread the strip across the dome by angle, not by flat distance
        d=q[k]-c0; d[0]=np.sign(gx[i])*np.linalg.norm(d[1:])*np.tan(th*1.0) if s[j]>.0 else d[0]
        d=d/np.linalg.norm(d); hit=tree.ray_cast(Vector(c0+d*.4),Vector(-d))
        if hit[0]: q[k]=np.array(hit[0])+d*(.011+.0025*np.sin(gx[i]*160+s[j]*30)*np.sin(s[j]*22)); held[k]=True
for k in range(len(q)):
    j,i=divmod(k,N)
    if s[j]<.27 and not held[k]:
        e=max(ii for ii in range(N) if held[j*N+ii]) if gx[i]>0 else min(ii for ii in range(N) if held[j*N+ii])
        a=q[j*N+e]; t=abs(gx[i]-gx[e]); q[k]=a+np.array([np.sign(gx[i])*t*.42,t*.10,-t*.9])
q=[tuple(p) for p in q]
me=bpy.data.meshes.new('scarf'); me.from_pydata(q,[],fa); scarf=bpy.data.objects.new('scarf',me); sc.collection.objects.link(scarf)
pg=scarf.vertex_groups.new(name='pin'); [pg.add([int(k)],1,'REPLACE') for k in np.where(held)[0]]
body=bpy.data.objects['body']; col=body.copy(); col.data=body.data.copy(); sc.collection.objects.link(col); act(col)
dm=col.modifiers.new('d','DISPLACE'); dm.strength=.004; dm.mid_level=0; bpy.ops.object.modifier_apply(modifier='d')
for o in (col,tunic): o.modifiers.new('C','COLLISION'); o.collision.thickness_outer=.006; o.collision.cloth_friction=30
cl=scarf.modifiers.new('Cloth','CLOTH'); st=cl.settings; st.quality=7; st.mass=.22; st.tension_stiffness=18; st.compression_stiffness=18; st.shear_stiffness=6; st.bending_stiffness=.5; st.air_damping=2; st.vertex_group_mass='pin'
cl.collision_settings.distance_min=.004; cl.collision_settings.collision_quality=3; cl.collision_settings.use_self_collision=False; cl.point_cache.frame_end=75; sc.frame_end=75
for f in range(1,76): sc.frame_set(f)
act(scarf); bpy.ops.object.modifier_apply(modifier='Cloth'); m=scarf.modifiers.new('s','SMOOTH'); m.iterations=4; bpy.ops.object.modifier_apply(modifier='s')
bpy.data.objects.remove(col); act(tunic); bpy.ops.object.modifier_remove(modifier='C')
hd_y=lambda b,z:(b[b[:,2]>z][:,1].min()+b[b[:,2]>z][:,1].max())/2
if SPEC['wrap']=='short':   # a wrap that stops at the nape
    import bmesh; bm=bmesh.new(); bm.from_mesh(scarf.data); bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,-.09,eyeZ+.034),plane_no=(0,.42,1),clear_inner=True); mid=Vector((0,hd_y(b,hz),0))
    for p in bm.verts:
        k=max(0,min(1,(eyeZ+.05-p.co.z)/.10)); p.co.x*=1-.10*k; p.co.y=mid.y+(p.co.y-mid.y)*(1-.12*k)
    bm.to_mesh(scarf.data); bm.free()
for o in (tunic,scarf): o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons))
bpy.ops.wm.save_as_mainfile(filepath=OUT+'stage3.blend')
