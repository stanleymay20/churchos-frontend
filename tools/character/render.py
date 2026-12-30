import bpy, sys, math
def studio(path,out,views,res=620,samples=24):
    bpy.ops.wm.open_mainfile(filepath=path); sc=bpy.context.scene
    sc.render.engine='CYCLES'; sc.cycles.samples=samples; sc.cycles.transparent_max_bounces=40; sc.cycles.use_denoising=True; sc.cycles.device='CPU'; sc.render.resolution_x=res; sc.render.resolution_y=int(res*1.25)
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.55,.5,.45,1); w.node_tree.nodes['Background'].inputs[1].default_value=.7
    s=bpy.data.lights.new('s','AREA'); s.energy=90; s.size=1.2; so=bpy.data.objects.new('s',s); so.location=(1.6,-2.2,2.7); sc.collection.objects.link(so)
    import mathutils
    so.rotation_euler=(mathutils.Vector((0,0,1.4))-so.location).to_track_quat('-Z','Y').to_euler()
    h=bpy.data.objects.get('hair')
    if h:
        nt=h.data.materials[0].node_tree; b=next(x for x in nt.nodes if x.type=='BSDF_PRINCIPLED'); t=next(x for x in nt.nodes if x.type=='TEX_IMAGE'); vc=nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name='Color'; m=nt.nodes.new('ShaderNodeMath'); m.operation='MULTIPLY'; g=nt.nodes.new('ShaderNodeMath'); g.operation='GREATER_THAN'; g.inputs[1].default_value=.42
        nt.links.new(t.outputs[1],m.inputs[0]); nt.links.new(vc.outputs[1],m.inputs[1]); nt.links.new(m.outputs[0],g.inputs[0]); nt.links.new(g.outputs[0],b.inputs['Alpha'])
    for i,(loc,tgt,lens) in enumerate(views):
        c=bpy.data.cameras.new('c'); c.lens=lens; co=bpy.data.objects.new('c',c); co.location=loc; co.rotation_euler=(mathutils.Vector(tgt)-mathutils.Vector(loc)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(co); sc.camera=co
        sc.render.filepath=f'{out}{i}.png'; bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    studio(sys.argv[1],sys.argv[2],[((0,-4.2,1.2),(0,0,.92),60),((2.6,-3.0,1.3),(0,0,.95),60),((.18,-1.15,1.66),(0,0,1.6),70)])
