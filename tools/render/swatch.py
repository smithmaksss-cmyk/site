import bpy, math, sys, os, json, random
from mathutils import Vector, noise
sys.path.insert(0,'.')
F=json.load(open('fabrics.json')); only=sys.argv[1].split(',') if len(sys.argv)>1 and sys.argv[1] else None
W=int(sys.argv[2]) if len(sys.argv)>2 else 960; SPP=int(sys.argv[3]) if len(sys.argv)>3 else 40
def srgb(h):
    h=h.lstrip('#'); v=[int(h[i:i+2],16)/255 for i in (0,2,4)]; return [((x+0.055)/1.055)**2.4 if x>0.04045 else x/12.92 for x in v]+[1]
def run(f):
    bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; S.render.engine='CYCLES'; c=S.cycles; c.samples=SPP; c.use_denoising=True; c.adaptive_threshold=.03; c.transparent_max_bounces=12; c.max_bounces=6; c.sample_clamp_indirect=4
    S.render.resolution_x=W; S.render.resolution_y=int(W*.75); S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.view_settings.exposure=.35
    k=f['kind']; T=k=='tulle'; amp=.055 if T else .085; folds=9 if T else 5; w=1.7; h=1.35; nx,nz=folds*44,70; r=random.Random(f['seed'])
    v=[];fc=[];uv=[]; ph=[0]
    for i in range(folds): ph.append(ph[-1]+1+r.uniform(-.2,.2))
    am=[r.uniform(.7,1.25) for _ in range(folds+2)]
    for j in range(nz+1):
        t=j/nz
        for i in range(nx+1):
            s=i/nx;q=s*folds;ki=min(int(q),folds-1);fr=q-ki;p=(ph[ki]+(ph[ki+1]-ph[ki])*fr)/ph[-1];a=amp*(am[ki]*(1-fr)+am[ki+1]*fr);th=q*2*math.pi
            x=(p-.5)*w+.2*(w/folds)*math.sin(2*th)+.02*noise.noise(Vector((s*4,t*1.4,f['seed'])))+ (t-.5)*.05*math.sin(s*3)
            v.append((x,a*math.sin(th)+.012*noise.noise(Vector((s*9,t*3,1.7+f['seed']))),h/2-h*t)); uv.append((s*w*1.9,(1-t)*h))
    n1=nx+1
    for j in range(nz):
        for i in range(nx): a=j*n1+i; fc.append((a,a+1,a+n1+1,a+n1))
    m=bpy.data.materials.new('m'); m.use_nodes=True; n=m.node_tree.nodes; L=m.node_tree.links; b=next(x for x in n if x.type=='BSDF_PRINCIPLED'); o=next(x for x in n if x.type=='OUTPUT_MATERIAL')
    u=n.new('ShaderNodeUVMap'); im=n.new('ShaderNodeTexImage'); im.image=bpy.data.images.load(os.path.abspath(f'tex/{f["slug"]}.png')); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(f.get('su',1.6),f.get('sv',1.6),1); L.new(u.outputs[0],mp.inputs[0]); L.new(mp.outputs[0],im.inputs[0])
    hm=n.new('ShaderNodeTexImage'); hm.image=bpy.data.images.load(os.path.abspath(f'tex/{f["slug"]}-h.png')); hm.image.colorspace_settings.name='Non-Color'; L.new(mp.outputs[0],hm.inputs[0])
    bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=f.get('bump',.5); bp.inputs['Distance'].default_value=.004; L.new(hm.outputs[0],bp.inputs['Height'])
    if T:
        n.remove(b); d=n.new('ShaderNodeBsdfDiffuse'); tl=n.new('ShaderNodeBsdfTranslucent'); tr=n.new('ShaderNodeBsdfTransparent'); a1=n.new('ShaderNodeMixShader'); a2=n.new('ShaderNodeMixShader'); a1.inputs[0].default_value=.45
        for q in (d,tl): L.new(im.outputs[0],q.inputs[0]); L.new(bp.outputs[0],q.inputs['Normal'])
        lw=n.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.4; mr=n.new('ShaderNodeMapRange'); mr.inputs[3].default_value=.0; mr.inputs[4].default_value=.55; L.new(lw.outputs['Facing'],mr.inputs[0]); ad=n.new('ShaderNodeMath'); ad.use_clamp=True; L.new(mr.outputs[0],ad.inputs[0]); L.new(im.outputs[1],ad.inputs[1])
        L.new(ad.outputs[0],a2.inputs[0]); L.new(d.outputs[0],a1.inputs[1]); L.new(tl.outputs[0],a1.inputs[2]); L.new(tr.outputs[0],a2.inputs[1]); L.new(a1.outputs[0],a2.inputs[2]); L.new(a2.outputs[0],o.inputs[0])
    else:
        L.new(im.outputs[0],b.inputs['Base Color']); L.new(bp.outputs[0],b.inputs['Normal']); b.inputs['Roughness'].default_value=f.get('rough',.85); b.inputs['Sheen Weight'].default_value=f.get('sheen',.15); b.inputs['Sheen Roughness'].default_value=.3; b.inputs['Specular IOR Level'].default_value=f.get('spec',.25); b.inputs['Sheen Tint'].default_value=srgb(f['hex'])
    me=bpy.data.meshes.new('c'); me.from_pydata(v,[],fc); me.materials.append(m); l=me.uv_layers.new(name='UV')
    for lp in me.loops: l.data[lp.index].uv=uv[lp.vertex_index]
    me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); ob=bpy.data.objects.new('c',me); S.collection.objects.link(ob)
    wd=bpy.data.worlds.new('w'); S.world=wd; wd.use_nodes=True; bg=next(x for x in wd.node_tree.nodes if x.type=='BACKGROUND'); bg.inputs[0].default_value=(.80,.84,.90,1) if T else (.9,.86,.84,1); bg.inputs[1].default_value=.55 if T else .32
    def area(loc,tgt,sx,pw,col):
        q=bpy.data.lights.new('a','AREA'); q.size=sx; q.energy=pw; q.color=col; z=bpy.data.objects.new('a',q); S.collection.objects.link(z); z.location=loc; z.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); z.visible_camera=False
    if T:
        pl=bpy.data.meshes.new('p'); pl.from_pydata([(-3,1.6,-2),(3,1.6,-2),(3,1.6,2),(-3,1.6,2)],[],[(0,1,2,3)]); pm=bpy.data.materials.new('p'); pm.use_nodes=True; nn=pm.node_tree.nodes; nn.clear(); g=nn.new('ShaderNodeTexGradient'); tc=nn.new('ShaderNodeTexCoord'); ma=nn.new('ShaderNodeMapping'); ma.inputs['Rotation'].default_value=(0,math.radians(90),0); ma.inputs['Scale'].default_value=(.4,.4,.4); ma.inputs['Location'].default_value=(.5,0,0); cr=nn.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color=srgb('#AECAD8'); cr.color_ramp.elements[1].color=srgb('#B3C8B4'); em=nn.new('ShaderNodeEmission'); em.inputs[1].default_value=1.15; oo=nn.new('ShaderNodeOutputMaterial'); q=pm.node_tree.links; q.new(tc.outputs['Object'],ma.inputs[0]); q.new(ma.outputs[0],g.inputs[0]); q.new(g.outputs[0],cr.inputs[0]); q.new(cr.outputs[0],em.inputs[0]); q.new(em.outputs[0],oo.inputs[0]); pl.materials.append(pm); S.collection.objects.link(bpy.data.objects.new('p',pl))
        area((-1.6,1.3,.9),(0,0,0),1.2,85,(1,.97,.93)); area((-2.2,-1.6,.8),(0,0,0),.9,62,(1,.97,.94))
    else: area((-2.4,-1.1,.9),(0,0,0),.7,62,(1,.965,.92)); area((2.2,-2.2,.4),(0,0,0),1.6,24,(.95,.96,1))
    ca=bpy.data.cameras.new('c'); q=bpy.data.objects.new('cam',ca); S.collection.objects.link(q); S.camera=q; ca.lens=62; q.location=(0,-2.35,0); q.rotation_euler=(math.radians(90),0,0)
    S.render.image_settings.file_format='PNG'; S.render.filepath=os.path.abspath(f'out/{f["slug"]}.png'); bpy.ops.render.render(write_still=True)
for f in F:
    if only is None or f['slug'] in only: run(f)
