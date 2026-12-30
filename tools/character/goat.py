"""A goat, modelled from rounded shapes and split at the joints so it can walk, graze and look up. Our own work."""
import sys, numpy as np, bpy
from skimage.measure import marching_cubes
def ss(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def cap(p, a, b, ra, rb):
    a, b = np.array(a, float), np.array(b, float); d = b-a; t = np.clip(((p-a)@d)/(d@d), 0, 1); return np.linalg.norm(p-a-t[..., None]*d, axis=-1)-(ra+(rb-ra)*t)
def ell(p, c, r): q = (p-np.array(c))/np.array(r); return (np.linalg.norm(q, axis=-1)-1)*min(r)
def smin(a, b, k): h = np.clip(.5+.5*(b-a)/k, 0, 1); return b*(1-h)+a*h-k*h*(1-h)
def join(k, *ds):
    o = ds[0]
    for d in ds[1:]: o = smin(o, d, k)
    return o
# y runs forward, z up. Shoulder height about 0.66 m
def body(p):
    d = join(.07, ell(p, (0, .20, .55), (.145, .20, .18)), ell(p, (0, -.06, .545), (.165, .26, .175)), ell(p, (0, -.30, .57), (.135, .17, .165)), cap(p, (0, .30, .60), (0, .46, .80), .105, .066))
    d = join(.03, d, cap(p, (0, -.44, .68), (0, -.51, .76), .03, .012), ell(p, (0, .10, .43), (.11, .20, .08)))
    d = join(.05, d, ell(p, (0, -.02, .41), (.135, .33, .10)))  # long belly hair
    for s in (-1, 1): d = join(.06, d, cap(p, (s*.085, .23, .50), (s*.085, .22, .38), .062, .045), cap(p, (s*.09, -.29, .53), (s*.09, -.27, .40), .078, .048))
    lock = np.sin(p[..., 1]*88+np.sin(p[..., 2]*21)*1.6+p[..., 0]*17)*.5+np.sin(p[..., 1]*47-p[..., 2]*13)*.5  # hair hangs in locks, longer lower down
    return d+lock*(.004+.011*ss(.60, .40, p[..., 2]))-.016*ss(.46, .34, p[..., 2])*(lock < 0)
def head(p):
    d = join(.035, ell(p, (0, .50, .87), (.062, .085, .068)), cap(p, (0, .55, .855), (0, .69, .79), .048, .032), cap(p, (0, .60, .815), (0, .67, .772), .034, .026), cap(p, (0, .46, .83), (0, .44, .79), .06, .064))
    d = join(.012, d, cap(p, (0, .655, .755), (0, .645, .675), .017, .004))
    for s in (-1, 1): d = join(.012, d, cap(p, (s*.055, .475, .895), (s*.118, .45, .815), .022, .014), cap(p, (s*.028, .47, .93), (s*.05, .39, 1.03), .017, .012), cap(p, (s*.05, .39, 1.03), (s*.075, .30, 1.02), .012, .004))
    return d
def leg(x, y, top, back):
    k = -.028 if back else .012
    return lambda p: join(.02, cap(p, (x, y, top), (x, y+k, .22), .040, .021), cap(p, (x, y+k, .22), (x, y+.005, .05), .0205, .016), cap(p, (x, y+.005, .045), (x, y+.02, .012), .021, .025))
PARTS = {'body': (body, (0, 0, 0)), 'head': (head, (0, .43, .80)), 'legFL': (leg(.085, .22, .40, 0), (.085, .22, .42)), 'legFR': (leg(-.085, .22, .40, 0), (-.085, .22, .42)), 'legBL': (leg(.09, -.27, .42, 1), (.09, -.27, .44)), 'legBR': (leg(-.09, -.27, .42, 1), (-.09, -.27, .44))}
bpy.ops.wm.read_factory_settings(use_empty=True); rs = np.random.RandomState(4)
for name, (f, pivot) in PARTS.items():
    res = .011; lo, hi = np.array([-.26, -.60, -.01]), np.array([.26, .78, 1.08]); n = ((hi-lo)/res).astype(int)
    g = np.stack(np.meshgrid(*[lo[i]+np.arange(n[i])*res for i in range(3)], indexing='ij'), -1); v, t, _, _ = marching_cubes(f(g), 0, spacing=(res,)*3); v = v+lo
    m = bpy.data.meshes.new(name); m.from_pydata((v-np.array(pivot)).tolist(), [], t[:, ::-1].tolist()); m.update(); o = bpy.data.objects.new(name, m); o.location = pivot; bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
    mod = o.modifiers.new('d', 'DECIMATE'); mod.ratio = {'body': 2600, 'head': 1300}.get(name, 180)/len(t); bpy.ops.object.modifier_apply(modifier='d'); m = o.data; m.polygons.foreach_set('use_smooth', [True]*len(m.polygons))
    c = m.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); w = np.array([list(x.co) for x in m.vertices])+np.array(pivot)
    base = np.array([[.075, .055, .045]])*(1+.35*np.sin(w[:, 1:2]*31+w[:, 2:]*23)*.4); belly = ss(.46, .36, w[:, 2])[:, None]*(name == 'body'); base = base*(1-belly*.5)
    if name == 'head': horn = (ss(.925, .94, w[:, 2])*(w[:, 1] < .5))[:, None]; muzzle = ss(.61, .68, w[:, 1])[:, None]; ear = ss(.075, .10, np.abs(w[:, 0]))[:, None]*(w[:, 2:] < .92); base = base*(1-horn)+np.array([[.23, .19, .14]])*horn; base = base*(1-muzzle*.6)+np.array([[.32, .26, .2]])*muzzle*.6; base = base*(1-ear*.3)
    if name.startswith('leg'): hoof = ss(.045, .03, w[:, 2])[:, None]; base = base*(1-hoof)+np.array([[.02, .017, .015]])*hoof
    c.data.foreach_set('color', np.c_[base, np.ones(len(w))].astype(np.float32).ravel()); mt = bpy.data.materials.get('coat') or bpy.data.materials.new('coat'); o.data.materials.append(mt)
def eye(s):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=.0125, location=(0, 0, 0)); e = bpy.context.object; e.name = 'eye'+('L' if s > 0 else 'R'); e.parent = bpy.data.objects['head']; e.location = (s*.053, .115, .078); mt = bpy.data.materials.get('eye') or bpy.data.materials.new('eye'); e.data.materials.append(mt)
eye(1); eye(-1)
bpy.ops.export_scene.gltf(filepath=sys.argv[-1], export_format='GLB', export_vertex_color='ACTIVE', export_animations=False)
print({o.name: len(o.data.polygons) for o in bpy.data.objects})
