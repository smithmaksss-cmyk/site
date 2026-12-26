import bpy, math, os, sys, random
from mathutils import Vector, noise
W=int(sys.argv[1]);SPP=int(sys.argv[2])
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; S.render.engine='CYCLES'; c=S.cycles; c.samples=SPP; c.use_denoising=True; c.max_bounces=5; c.sample_clamp_indirect=4
S.render.resolution_x=W; S.render.resolution_y=int(W*.72); S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.view_settings.exposure=.45
def srgb(h):
    h=h.lstrip('#'); v=[int(h[i:i+2],16)/255 for i in (0,2,4)]; return [((x+0.055)/1.055)**2.4 if x>0.04045 else x/12.92 for x in v]+[1]
def M(col,img=None,h=None,rough=.8,sheen=.2,sc=1.25):
    m=bpy.data.materials.new('m'); m.use_nodes=True; n=m.node_tree.nodes;L=m.node_tree.links; b=next(x for x in n if x.type=='BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value=rough; b.inputs['Sheen Weight'].default_value=sheen; b.inputs['Specular IOR Level'].default_value=.25
    if img:
        u=n.new('ShaderNodeUVMap'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(sc,sc,1); L.new(u.outputs[0],mp.inputs[0])
        t=n.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(os.path.abspath(f'tex/{img}.png')); L.new(mp.outputs[0],t.inputs[0]); L.new(t.outputs[0],b.inputs['Base Color'])
        q=n.new('ShaderNodeTexImage'); q.image=bpy.data.images.load(os.path.abspath(f'tex/{img}-h.png')); q.image.colorspace_settings.name='Non-Color'; L.new(mp.outputs[0],q.inputs[0]); bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.6; bp.inputs['Distance'].default_value=.0012; L.new(q.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],b.inputs['Normal'])
    else: b.inputs['Base Color'].default_value=srgb(col)
    return m
def cloth(cx,cy,rot,z,m,seed,w=.13,h=.17,n=90):
    v=[];uv=[];f=[]; teeth=22
    for j in range(n+1):
        for i in range(n+1):
            s,t=i/n,j/n; x=(s-.5)*w; y=(t-.5)*h
            # зубчатый край, как у ножниц зигзаг
            if i in(0,n): x+= (.0022 if j%4<2 else -.0008)*(1 if i==n else -1)
            if j in(0,n): y+= (.0022 if i%4<2 else -.0008)*(1 if j==n else -1)
            e=max(0,(s-.5)*(t-.35))*4; zz=z+.004*noise.noise(Vector((s*2.2+seed,t*2.2,seed)))+(.018*max(0,s+t-1.55)**1.4*2.2 if seed==5 else 0)+.0035
            v.append((x,y,zz)); uv.append((s*w*4.4+seed*.13,t*h*4.4))
    for j in range(n):
        for i in range(n): a=j*(n+1)+i; f.append((a,a+1,a+n+2,a+n+1))
    me=bpy.data.meshes.new('c'); me.from_pydata(v,[],f); l=me.uv_layers.new(name='UV')
    for lp in me.loops: l.data[lp.index].uv=uv[lp.vertex_index]
    me.polygons.foreach_set('use_smooth',[True]*len(f)); me.materials.append(m); o=bpy.data.objects.new('c',me); S.collection.objects.link(o); o.location=(cx,cy,0); o.rotation_euler=(0,0,rot); k=o.modifiers.new('s','SOLIDIFY'); k.thickness=.0011
L_=[('barhat-seryy',-.155,.03,.42),('kanvas-bezhevyy',-.085,.012,.20),('vetochki-pylnaya-roza',-.01,.0,.02),('haytek-sero-sinyaya',.068,.006,-.17),('barhat-siren',.145,.022,-.36)]
for i,(s,x,y,r) in enumerate(L_): cloth(x,y,r,0.0052*i,M(None,s,sheen=.7 if 'barhat' in s else .15),i+1)
# стол
b=bpy.data.meshes.new('t'); b.from_pydata([(-2,-2,0),(2,-2,0),(2,2,0),(-2,2,0)],[],[(0,1,2,3)]); tm=M('#F0E4E0',rough=.6,sheen=0); b.materials.append(tm); S.collection.objects.link(bpy.data.objects.new('t',b))
# сантиметровая лента
pts=[]; 
for i in range(260):
    t=i/259; a=t*2*math.pi*1.55-.4; r=.055+.018*t; pts.append((  .165+math.cos(a)*r*1.05 if t<.72 else None, -.155+math.sin(a)*r, 0)) 
pts=[p for p in pts if p[0] is not None]; last=Vector(pts[-1]); d=(Vector(pts[-1])-Vector(pts[-2])).normalized()
ang=math.atan2(d.y,d.x)
for i in range(1,150): ang+=(-.012 if i<70 else .008); last=last+Vector((math.cos(ang),math.sin(ang),0))*.0026; pts.append(tuple(last))
im=bpy.data.images.load(os.path.abspath('tex/tape.png')); tm=bpy.data.materials.new('tp'); tm.use_nodes=True; n=tm.node_tree.nodes; q=n.new('ShaderNodeTexImage'); q.image=im; u=n.new('ShaderNodeUVMap'); tm.node_tree.links.new(u.outputs[0],q.inputs[0]); bb=next(x for x in n if x.type=='BSDF_PRINCIPLED'); tm.node_tree.links.new(q.outputs[0],bb.inputs['Base Color']); bb.inputs['Roughness'].default_value=.45
v=[];f=[];uv=[];ln=0
for i,p in enumerate(pts):
    p=Vector(p); q1=Vector(pts[min(i+1,len(pts)-1)]); q0=Vector(pts[max(i-1,0)]); dd=(q1-q0).normalized(); nn=Vector((-dd.y,dd.x,0)); 
    if i: ln+=(p-Vector(pts[i-1])).length
    zz=.003+.0011*(i/60)+.0004; 
    for sd,vv in((-1,0),(1,1)): v.append(tuple(p+nn*.0075*sd+Vector((0,0,zz)))); uv.append((ln/.10,vv))
for i in range(len(pts)-1): a=2*i; f.append((a,a+2,a+3,a+1))
me=bpy.data.meshes.new('tp'); me.from_pydata(v,[],f); l=me.uv_layers.new(name='UV')
for lp in me.loops: l.data[lp.index].uv=uv[lp.vertex_index]
me.materials.append(tm); o=bpy.data.objects.new('tp',me); S.collection.objects.link(o); k=o.modifiers.new('s','SOLIDIFY'); k.thickness=.0006
wd=bpy.data.worlds.new('w'); S.world=wd; wd.use_nodes=True; bg=next(x for x in wd.node_tree.nodes if x.type=='BACKGROUND'); bg.inputs[0].default_value=(.92,.9,.92,1); bg.inputs[1].default_value=.45
def area(loc,sx,pw,col):
    q=bpy.data.lights.new('a','AREA'); q.size=sx; q.energy=pw; q.color=col; z=bpy.data.objects.new('a',q); S.collection.objects.link(z); z.location=loc; z.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler()
area((-.9,.75,.62),.35,15,(1,.95,.88)); area((.9,-.6,.9),.9,3.5,(.95,.96,1))
ca=bpy.data.cameras.new('c'); q=bpy.data.objects.new('cam',ca); S.collection.objects.link(q); S.camera=q; ca.lens=66; q.location=(.01,-.62,.86); q.rotation_euler=(Vector((.012,-.035,0))-q.location).to_track_quat('-Z','Y').to_euler()
S.render.image_settings.file_format='PNG'; S.render.filepath=os.path.abspath('out/samples.png'); bpy.ops.render.render(write_still=True)
