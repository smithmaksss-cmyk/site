import bpy, math, random, sys, os
from mathutils import Vector, noise
A=dict(a.split('=') for a in sys.argv[1:])
MODE=A.get('mode','day'); FAB=A.get('fab','matte'); W=int(A.get('w',900)); SPP=int(A.get('spp',48)); OUT=A.get('out','/tmp/r.png'); PASS=A.get('pass','beauty')
H=int(W*0.5)
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene; S.render.engine='CYCLES'; c=S.cycles; c.samples=SPP; c.use_adaptive_sampling=True; c.adaptive_threshold=0.02
c.max_bounces=8; c.transparent_max_bounces=16; c.diffuse_bounces=4; c.sample_clamp_indirect=4; c.caustics_reflective=False; c.caustics_refractive=False
S.render.threads_mode='AUTO'; S.render.resolution_x=W; S.render.resolution_y=H; S.render.resolution_percentage=100
S.view_settings.view_transform='AgX' if A.get('vt','agx')=='agx' else 'Standard'
try: S.view_settings.look='AgX - Medium High Contrast'
except Exception as e: print(e)
def srgb(h):
    h=h.lstrip('#'); v=[int(h[i:i+2],16)/255 for i in (0,2,4)]; return [((x+0.055)/1.055)**2.4 if x>0.04045 else x/12.92 for x in v]+[1]
def mat(name,col,rough=0.6,sheen=0,metal=0,bump=None,spec=0.5):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; b=n.get('Principled BSDF') or next(x for x in n if x.type=='BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value=srgb(col) if isinstance(col,str) else col; b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    b.inputs['Sheen Weight'].default_value=sheen; b.inputs['Sheen Roughness'].default_value=0.35; b.inputs['Specular IOR Level'].default_value=spec
    if bump:
        sc,st=bump; t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=sc; t.inputs['Detail'].default_value=6; bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=st; bp.inputs['Distance'].default_value=0.01
        co=n.new('ShaderNodeTexCoord'); L=m.node_tree.links; L.new(co.outputs['Object'],t.inputs['Vector']); L.new(t.outputs['Fac'],bp.inputs['Height']); L.new(bp.outputs['Normal'],b.inputs['Normal'])
    return m
def emi(name,col,st):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; n.clear(); e=n.new('ShaderNodeEmission'); e.inputs[0].default_value=srgb(col); e.inputs[1].default_value=st; o=n.new('ShaderNodeOutputMaterial'); m.node_tree.links.new(e.outputs[0],o.inputs[0]); return m
def box(x0,x1,y0,y1,z0,z1,m,bev=0,seg=3,sub=0,name='b'):
    bpy.ops.mesh.primitive_cube_add(size=1,location=((x0+x1)/2,(y0+y1)/2,(z0+z1)/2)); o=bpy.context.object; o.scale=(x1-x0,y1-y0,z1-z0); bpy.ops.object.transform_apply(scale=True); o.name=name
    if bev:
        k=o.modifiers.new('b','BEVEL'); k.width=bev; k.segments=seg; bpy.ops.object.shade_smooth()
    if sub:
        k=o.modifiers.new('s','SUBSURF'); k.levels=k.render_levels=sub
    o.data.materials.append(m); return o
def mesh(name,v,f,m,uv=None,smooth=True):
    me=bpy.data.meshes.new(name); me.from_pydata(v,[],f); me.update(); o=bpy.data.objects.new(name,me); S.collection.objects.link(o); me.materials.append(m)
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    if uv:
        l=me.uv_layers.new(name='UV'); 
        for lp in me.loops: l.data[lp.index].uv=uv[lp.vertex_index]
    return o
def curtain(name,x0,x1,ztop,zbot,folds,amp,y,m,seed=0,nx=None,nz=90,loose=1.0,hem=True):
    r=random.Random(seed); nx=nx or folds*22; v=[];f=[];uv=[]; w=x1-x0
    ph=[0]; 
    for i in range(folds): ph.append(ph[-1]+1+r.uniform(-.16,.16))
    amps=[r.uniform(.75,1.2) for _ in range(folds+2)]
    for j in range(nz+1):
        t=j/nz; z=ztop+(zbot-ztop)*t
        spread=1+0.03*loose*t; a=amp*(0.62+0.5*t**.8); 
        for i in range(nx+1):
            s=i/nx; k=s*folds; ki=min(int(k),folds-1); fr=k-ki
            p=(ph[ki]+(ph[ki+1]-ph[ki])*fr)/ph[-1]
            am=amps[ki]*(1-fr)+amps[ki+1]*fr
            th=k*2*math.pi
            wob=noise.noise(Vector((s*5+seed*7,t*1.6,seed)))*0.03*loose*t
            x=x0+w/2+((p-.5)*w+wob+0.23*(w/folds)*math.sin(2*th)*(0.5+.5*t))*spread
            yy=y+a*am*math.sin(th)+0.012*noise.noise(Vector((s*14,t*5,seed+3)))
            v.append((x,yy,z)); uv.append((s*w*2.1,(1-t)*(ztop-zbot)))
    n1=nx+1
    for j in range(nz):
        for i in range(nx): a=j*n1+i; f.append((a,a+1,a+n1+1,a+n1))
    return mesh(name,v,f,m,uv)
def fabric_bump(m,kind):
    n=m.node_tree.nodes; L=m.node_tree.links; b=next(x for x in n if x.type=='BSDF_PRINCIPLED'); uvn=n.new('ShaderNodeUVMap'); 
    mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(260,60,1) if kind=='linen' else (90,90,1)
    t=n.new('ShaderNodeTexNoise'); t.inputs['Detail'].default_value=3; bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.25; bp.inputs['Distance'].default_value=.002
    L.new(uvn.outputs[0],mp.inputs[0]); L.new(mp.outputs[0],t.inputs['Vector']); L.new(t.outputs['Fac'],bp.inputs['Height']); L.new(bp.outputs[0],b.inputs['Normal'])
NIGHT=MODE=='night'
# --- комната
wall=mat('wall','#E3D5D1',.9,bump=(38,.12)); trim=mat('trim','#F3EFEC',.45); ceil=mat('ceil','#F4F0ED',.9)
WX0,WX1,WZ0,WZ1=.42,2.78,.10,2.42; ZC=2.86; T=.24
XL,XR=-4.4,4.6
box(XL,WX0,0,T,0,ZC,wall); box(WX1,XR,0,T,0,ZC,wall); box(WX0,WX1,0,T,WZ1,ZC,wall); box(WX0,WX1,0,T,0,WZ0,wall)
box(XL-.1,XL,-7,T,0,ZC,wall); box(XR,XR+.1,-7,T,0,ZC,wall); box(XL,XR,-7,T,ZC,ZC+.1,ceil); box(XL,XR,-7.1,-7,0,ZC,wall)
box(XL,WX0-.02,-.018,0,0,.13,trim,.004); box(WX1+.02,XR,-.018,0,0,.13,trim,.004)
# молдинги на стене слева и справа
def frame(x0,x1,z0,z1,w=.028):
    for a in [(x0,x1,z0,z0+w),(x0,x1,z1-w,z1),(x0,x0+w,z0,z1),(x1-w,x1,z0,z1)]: box(a[0],a[1],-.014,0,a[2],a[3],wall,.006)
if A.get('mold','0')=='1': frame(-3.95,-.62,.42,2.5); frame(3.5,4.45,.42,2.5)
# окно
fr=mat('fr','#F7F5F3',.35); 
for x in (WX0,WX0+(WX1-WX0)/2-.035,WX1-.07): box(x,x+.07,.10,.17,WZ0,WZ1,fr,.006)
for z in (WZ0,WZ1-.07,WZ0+.62): box(WX0,WX1,.10,.17,z,z+.06,fr,.006)
# пол: паркет ёлочкой упрощённо, доски
fl=bpy.data.materials.new('floor'); fl.use_nodes=True; n=fl.node_tree.nodes; L=fl.node_tree.links; b=next(x for x in n if x.type=='BSDF_PRINCIPLED'); co=n.new('ShaderNodeTexCoord')
br=n.new('ShaderNodeTexBrick'); mp=n.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(0,0,math.pi/2); L.new(co.outputs['Object'],mp.inputs[0]); L.new(mp.outputs[0],br.inputs['Vector'])
br.inputs['Color1'].default_value=srgb('#A67F61'); br.inputs['Color2'].default_value=srgb('#8E6A50'); br.inputs['Mortar'].default_value=srgb('#5A4032'); br.inputs['Scale'].default_value=1; br.inputs['Brick Width'].default_value=1.5; br.inputs['Row Height'].default_value=.17; br.inputs['Mortar Size'].default_value=.0022
wv=n.new('ShaderNodeTexNoise'); m2=n.new('ShaderNodeMapping'); m2.inputs['Scale'].default_value=(30,1.6,1); L.new(co.outputs['Object'],m2.inputs[0]); L.new(m2.outputs[0],wv.inputs['Vector']); wv.inputs['Detail'].default_value=8
mx=n.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=.45; L.new(br.outputs['Color'],mx.inputs[6]); L.new(wv.outputs['Color'],mx.inputs[7]); L.new(mx.outputs[2],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.38
o=box(XL,XR,-7,T,-.1,0,fl)
# потолочный карниз
box(-.12,3.32,-.27,-.03,ZC-.03,ZC,trim,.004)
# --- шторы
if FAB=='velvet': pm=mat('port','#F2F2F2',.55,sheen=.9)
else: pm=mat('port','#EDEDED',.85,sheen=.12)
fabric_bump(pm,'linen')
if FAB=='velvet' : pm.node_tree.nodes['Principled BSDF' if 'Principled BSDF' in pm.node_tree.nodes else pm.node_tree.nodes[0].name]
ztop=ZC-.03
P=[]
NOP=A.get('noport')=='1'
if NIGHT:
    P+= [curtain('p1',-.10,1.62,ztop,.012,12,.078,-.20,pm,3), curtain('p2',1.58,3.30,ztop,.012,12,.078,-.20,pm,8)]
elif not NOP:
    P+= [curtain('p1',-.10,.62,ztop,.012,7,.085,-.20,pm,3), curtain('p2',2.58,3.30,ztop,.012,7,.085,-.20,pm,8)]
tm=bpy.data.materials.new('tul'); tm.use_nodes=True; n=tm.node_tree.nodes; L=tm.node_tree.links; n.clear()
d=n.new('ShaderNodeBsdfDiffuse'); tl=n.new('ShaderNodeBsdfTranslucent'); tr=n.new('ShaderNodeBsdfTransparent'); a1=n.new('ShaderNodeMixShader'); a2=n.new('ShaderNodeMixShader'); out=n.new('ShaderNodeOutputMaterial')
for q in (d,tl): q.inputs[0].default_value=(.93,.93,.92,1)
a1.inputs[0].default_value=.55; L.new(d.outputs[0],a1.inputs[1]); L.new(tl.outputs[0],a1.inputs[2]); a2.inputs[0].default_value=.62
lw=n.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.35; mr=n.new('ShaderNodeMapRange'); mr.inputs[3].default_value=.30; mr.inputs[4].default_value=.86; L.new(lw.outputs['Facing'],mr.inputs[0]); L.new(mr.outputs[0],a2.inputs[0])
L.new(tr.outputs[0],a2.inputs[1]); L.new(a1.outputs[0],a2.inputs[2]); L.new(a2.outputs[0],out.inputs[0])
TU=None
if not NIGHT and A.get('notulle')!='1': TU=curtain('t',.10,3.10,ztop,.02,34,.030,-.065,tm,5,nx=34*16)
# --- мебель: кресло
vel=mat('vel','#CBB9AF',.9,sheen=.12,bump=(140,.5)); cus=mat('cus','#6B2D4C',.75,sheen=.25); leg=mat('leg','#3B2620',.4); brass=mat('brass','#A98F66',.32,metal=1)
def arm(cx,cy,rot):
    os_=[]
    os_.append(box(-.36,.36,-.36,.34,.24,.44,vel,.07,6)); os_.append(box(-.30,.30,-.42,.26,.40,.54,vel,.065,8))
    os_.append(box(-.40,.40,.22,.42,.24,.98,vel,.095,8)); os_.append(box(-.48,-.32,-.38,.36,.22,.66,vel,.078,8)); os_.append(box(.32,.48,-.38,.36,.22,.66,vel,.078,8))
    q=box(-.21,.21,-.10,.05,.55,.93,cus,.07,8); q.rotation_euler=(math.radians(-12),math.radians(7),0); os_.append(q)
    for x in (-.34,.34):
        for y in (-.28,.3):
            bpy.ops.mesh.primitive_cone_add(radius1=.012,radius2=.022,depth=.24,location=(x,y,.12)); q=bpy.context.object; q.data.materials.append(leg); os_.append(q)
    e=bpy.data.objects.new('arm',None); S.collection.objects.link(e)
    for q in os_: q.parent=e
    e.location=(cx,cy,0); e.rotation_euler=(0,0,rot)
arm(3.12,-1.10,math.radians(-30))
# столик, ваза, ветки
def lathe(pts,cx,cy,z,m,seg=48):
    v=[];f=[]
    for r_,h in pts:
        for i in range(seg): a=2*math.pi*i/seg; v.append((cx+r_*math.cos(a),cy+r_*math.sin(a),z+h))
    for j in range(len(pts)-1):
        for i in range(seg): a=j*seg+i;b_=j*seg+(i+1)%seg; f.append((a,b_,b_+seg,a+seg))
    return mesh('l',v,f,m)
tx,ty=2.34,-1.02
top=mat('top','#EFE9E5',.25,bump=(6,.02)); 
lathe([(0,.50),(.225,.50),(.232,.507),(.232,.52),(.225,.527),(0,.527)],tx,ty,0,top); lathe([(.018,.02),(.018,.5)],tx,ty,0,brass); lathe([(0,0),(.15,0),(.15,.012),(.02,.024),(0,.024)],tx,ty,0,brass)
cer=mat('cer','#EDE4DF',.55,bump=(60,.1)); lathe([(0,0),(.05,0),(.078,.05),(.085,.10),(.07,.16),(.036,.205),(.032,.235),(.042,.25),(.036,.25),(.028,.235)],tx-.03,ty+.02,.527,cer)
lf=mat('leaf','#7E8A6E',.7); st=mat('stem','#5E4A38',.7); R=random.Random(4)
for k in range(9):
    a=R.uniform(0,2*math.pi); ln=R.uniform(.34,.58); lean=R.uniform(.12,.5); pts=[]
    for i in range(12):
        t=i/11; pts.append(Vector((tx-.03+math.cos(a)*lean*ln*t**1.5,ty+.02+math.sin(a)*lean*ln*t**1.5*.7,.527+.2+ln*t*(1-.12*t))))
    cu=bpy.data.curves.new('s','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.0022; sp=cu.splines.new('POLY'); sp.points.add(11)
    for i,p in enumerate(pts): sp.points[i].co=(*p,1)
    ob=bpy.data.objects.new('s',cu); S.collection.objects.link(ob); cu.materials.append(st)
    for i in range(3,12):
        for side in (-1,1):
            p=pts[i]; r_=R.uniform(.016,.027); az=a+side*1.3+R.uniform(-.5,.5); el=R.uniform(-.2,.9); u=Vector((math.cos(az)*math.cos(el),math.sin(az)*math.cos(el),math.sin(el))); w_=u.cross(Vector((R.uniform(-1,1),R.uniform(-1,1),1))).normalized(); vv=[];n_=8
            for q in range(n_): an=2*math.pi*q/n_; vv.append(p+u*(r_*(1+math.cos(an)))+w_*(r_*.72*math.sin(an))+u.cross(w_)*(.004*math.cos(2*an)))
            mesh('lf',[tuple(x) for x in vv],[tuple(range(n_))],lf)
# торшер
lx,ly=3.86,-.40
shade=bpy.data.materials.new('sh'); shade.use_nodes=True; n=shade.node_tree.nodes; L=shade.node_tree.links; n.clear(); d=n.new('ShaderNodeBsdfDiffuse'); t2=n.new('ShaderNodeBsdfTranslucent'); m_=n.new('ShaderNodeMixShader'); o_=n.new('ShaderNodeOutputMaterial'); d.inputs[0].default_value=srgb('#F0E3D6'); t2.inputs[0].default_value=srgb('#F5DFC4'); m_.inputs[0].default_value=.5; L.new(d.outputs[0],m_.inputs[1]); L.new(t2.outputs[0],m_.inputs[2]); L.new(m_.outputs[0],o_.inputs[0])
lathe([(.19,1.38),(.155,1.72)],lx,ly,0,shade); lathe([(.011,.02),(.011,1.6)],lx,ly,0,brass); lathe([(0,0),(.14,0),(.14,.015),(.015,.025)],lx,ly,0,brass)
# ковёр
rug=mat('rug','#D8C9C3',.95,sheen=.3,bump=(160,.6)); box(1.0,4.4,-2.3,-.62,0,.014,rug,.005)
# --- свет
wd=bpy.data.worlds.new('w'); S.world=wd; wd.use_nodes=True; bg=next(x for x in wd.node_tree.nodes if x.type=='BACKGROUND'); bg.inputs[0].default_value=(.03,.04,.08,1) if NIGHT else (.55,.68,.85,1); bg.inputs[1].default_value=.3 if NIGHT else 1.0
def area(loc,rot,sx,sy,pw,col):
    l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size=sx; l.size_y=sy; l.energy=pw; l.color=col; ob=bpy.data.objects.new('a',l); S.collection.objects.link(ob); ob.location=loc; ob.rotation_euler=rot; ob.visible_camera=False; return ob
if NIGHT:
    l=bpy.data.lights.new('b','POINT'); l.energy=62; l.color=(1,.74,.48); l.shadow_soft_size=.05; ob=bpy.data.objects.new('b',l); S.collection.objects.link(ob); ob.location=(lx,ly,1.55)
    area((-2.4,-4.2,2.6),(math.radians(48),0,math.radians(-24)),1.8,1.4,64,(1,.84,.70)); area((1.6,-4.5,2.7),(math.radians(52),0,0),2.5,1.2,22,(1,.84,.70))
else:
    # улица за окном: светлое небо и размытая зелень
    g=bpy.data.materials.new('out'); g.use_nodes=True; n=g.node_tree.nodes; L=g.node_tree.links; n.clear(); co=n.new('ShaderNodeTexCoord'); no=n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=1.1; no.inputs['Detail'].default_value=2; sx=n.new('ShaderNodeSeparateXYZ'); L.new(co.outputs['Object'],no.inputs['Vector']); L.new(co.outputs['Object'],sx.inputs[0])
    ad=n.new('ShaderNodeMath'); ad.operation='MULTIPLY_ADD'; ad.inputs[1].default_value=2.2; L.new(no.outputs['Fac'],ad.inputs[0]); L.new(sx.outputs['Z'],ad.inputs[2]); cr=n.new('ShaderNodeValToRGB'); mr=n.new('ShaderNodeMapRange'); mr.inputs[1].default_value=.2; mr.inputs[2].default_value=3.4; L.new(ad.outputs[0],mr.inputs[0]); L.new(mr.outputs[0],cr.inputs[0])
    cr.color_ramp.elements[0].color=srgb('#8FA583'); cr.color_ramp.elements[1].color=srgb('#EAF3FA'); e=cr.color_ramp.elements.new(.45); e.color=srgb('#BCCBAF'); em=n.new('ShaderNodeEmission'); em.inputs[1].default_value=1.7; L.new(cr.outputs[0],em.inputs[0]); o_=n.new('ShaderNodeOutputMaterial'); L.new(em.outputs[0],o_.inputs[0]); OUTP=mesh('out',[(-5,4,-1.5),(9,4,-1.5),(9,4,5),(-5,4,5)],[(0,1,2,3)],g); OUTP.visible_shadow=False; OUTP.visible_diffuse=False
    area(((WX0+WX1)/2,.5,1.4),(math.radians(-90),0,0),2.5,2.5,120,(1,.97,.93))
    area((-3.2,-4.6,2.5),(math.radians(58),0,math.radians(-34)),2.4,1.8,330,(1,.95,.90)); area((2.8,-5.0,2.6),(math.radians(56),0,math.radians(8)),2.2,1.6,95,(1,.96,.92))
    su=bpy.data.lights.new('su','SUN'); su.energy=7; su.angle=.03; su.color=(1,.9,.76); ob=bpy.data.objects.new('su',su); S.collection.objects.link(ob); ob.rotation_euler=(math.radians(-50),0,math.radians(-26))
# камера
ca=bpy.data.cameras.new('c'); co_=bpy.data.objects.new('c',ca); S.collection.objects.link(co_); S.camera=co_; ca.sensor_width=36; ca.lens=26.5; co_.location=(.62,-5.35,1.30); co_.rotation_euler=(math.radians(90),0,0); ca.shift_y=.004
S.view_settings.exposure=float(A.get('ev',.25));
if A.get('box'):
    bx=[float(v) for v in A['box'].split(',')]; S.render.use_border=True; S.render.border_min_x,S.render.border_max_x,S.render.border_min_y,S.render.border_max_y=bx
S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGB'; S.render.image_settings.color_depth='8'; S.render.filepath=OUT
if PASS!='beauty':
    # маска: шторы белым, остальное чёрным, с учётом перекрытий
    wht=emi('wht','#ffffff',1); blk=emi('blk','#000000',1); S.view_settings.view_transform='Raw'; S.view_settings.look='None'; S.view_settings.exposure=0; bg.inputs[1].default_value=0; c.samples=32; c.use_denoising=False
    tgt=set(P) if PASS=='portiere' else {TU}
    for ob in S.objects:
        if ob.type in('MESH','CURVE'):
            ob.data.materials.clear(); ob.data.materials.append(wht if ob in tgt else blk)
        if ob.type=='LIGHT': ob.hide_render=True
        if PASS=='portiere' and ob==TU: ob.hide_render=True
else:
    c.use_denoising=True
    try: c.denoiser='OPENIMAGEDENOISE'
    except Exception as e: print('DN',e)
bpy.ops.render.render(write_still=True)
