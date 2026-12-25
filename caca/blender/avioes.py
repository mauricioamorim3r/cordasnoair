# Modela os três aviões e renderiza cada um em 13 inclinações. Uso: python avioes.py pasta-tex pasta-saida [avião] [quadros: todos|um] [amostras]
import bpy,sys,math,os
from mathutils import Vector,Matrix
TEX,OUT=os.path.abspath(sys.argv[1]),os.path.abspath(sys.argv[2]);QUEM=sys.argv[3] if len(sys.argv)>3 else 'todos';MODO=sys.argv[4] if len(sys.argv)>4 else 'todos';AM=int(sys.argv[5]) if len(sys.argv)>5 else 48
S=3.4;TAU=math.tau
def cr(a,b,c,d,t):return .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3)
def malha(nome,V,F,mat,sub=0,liso=True):
    m=bpy.data.meshes.new(nome);m.from_pydata(V,[],F);m.update();o=bpy.data.objects.new(nome,m);bpy.context.collection.objects.link(o);m.materials.append(mat)
    import bmesh;b=bmesh.new();b.from_mesh(m);bmesh.ops.remove_doubles(b,verts=b.verts,dist=1e-5);bmesh.ops.recalc_face_normals(b,faces=b.faces);b.to_mesh(m);b.free()
    if liso:
        for p in m.polygons:p.use_smooth=True
    return o
# casco: seções [y, meia largura, meia altura, z, x, expoente]; 'dur' liga reto, sem curva
def casco(nome,secs,mat,n=40,passos=5,reto=False):
    s=[(list(q)+[0,0,2.])[:3]+[(q[3] if len(q)>3 else 0),(q[4] if len(q)>4 else 0),(q[5] if len(q)>5 else 2.)] for q in secs];R=[]
    for i in range(len(s)-1):
        a,b,c,d=s[max(0,i-1)],s[i],s[i+1],s[min(len(s)-1,i+2)]
        for k in range(1 if reto else passos):
            t=k/passos;R.append([b[0]+(c[0]-b[0])*t]+[ (max(.002,cr(a[j],b[j],c[j],d[j],t)) if j<3 else cr(a[j],b[j],c[j],d[j],t)) for j in range(1,6)])
    R.append(s[-1]);V=[];F=[]
    for y,rx,rz,z,x,e in R:
        for i in range(n):
            a=i/n*TAU;c,q=math.cos(a),math.sin(a);V.append((x+rx*math.copysign(abs(c)**(2/e),c),y,z+rz*math.copysign(abs(q)**(2/e),q)))
    for r in range(len(R)-1):
        for i in range(n):j=(i+1)%n;F.append((r*n+i,r*n+j,(r+1)*n+j,(r+1)*n+i))
    F.append(tuple(range(n)));F.append(tuple((len(R)-1)*n+i for i in range(n)));return malha(nome,V,F,mat)
PERF=[(0,0),(.02,.35),(.07,.62),(.18,.9),(.35,1),(.55,.86),(.8,.45),(1,.06)]
# asa: estações [x, y do bordo de ataque, y do bordo de fuga, z, espessura]
def asa(nome,est,mat,vert=False,dx=0,incl=0):
    os_=[]
    for lado in ([1] if vert else [1,-1]):
        V=[];F=[];pf=PERF+[(u,-t*.7) for u,t in PERF[::-1][:-1]][0:];n=len(pf)
        E=est+[[est[-1][0]+.006,est[-1][1]-.012,est[-1][2]+.004,est[-1][3],est[-1][4]*.3]]
        for x,le,te,z,t in E:
            for u,h in pf:
                p=Vector((x*lado,le+(te-le)*u,z+h*t/2))
                if vert:p=Matrix.Rotation(incl,4,'Y')@Vector((h*t/2,le+(te-le)*u,x));p.x+=dx
                V.append(tuple(p))
        for r in range(len(E)-1):
            for i in range(n):j=(i+1)%n;F.append((r*n+i,r*n+j,(r+1)*n+j,(r+1)*n+i))
        F.append(tuple(range(n)));F.append(tuple((len(E)-1)*n+i for i in range(n)));os_.append(malha(nome,V,F,mat))
    return os_
def missil(x,y0,y1,r,z,mat,al=1):
    casco('missil',[[y0,.002,.002,z,x],[y0-r*2.2,r*.8,r*.8,z,x],[y0-r*4,r,r,z,x],[y1+r,r,r,z,x],[y1,r*.8,r*.8,z,x]],mat,16,3)
    for a in (0,90) if al else ():
        c=Matrix.Rotation(math.radians(45+a),3,'Y')
        for yy,k in((y1+r*1.2,2.6),(y0-r*6,1.7)):
            V=[c@Vector(v) for v in((-r*k,0,-.003),(r*k,0,-.003),(r*.8,r*3,-.003),(-r*.8,r*3,-.003),(-r*k,0,.003),(r*k,0,.003),(r*.8,r*3,.003),(-r*.8,r*3,.003))]
            malha('aleta',[(v.x+x,v.y+yy,v.z+z) for v in V],[(0,1,2,3),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],mat,liso=False)
def mat(nome,cor,met=0,rug=.5,**k):
    m=bpy.data.materials.new(nome);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*cor,1);b.inputs['Metallic'].default_value=met;b.inputs['Roughness'].default_value=rug
    for a,v in k.items():b.inputs[a.replace('_',' ')].default_value=v
    return m
def pintura(n):
    m=mat('pintura',(1,1,1),.0,.42);t=m.node_tree;b=t.nodes['Principled BSDF'];b.inputs['Coat Weight'].default_value=.25;b.inputs['Coat Roughness'].default_value=.25
    g=t.nodes.new('ShaderNodeTexCoord');p=t.nodes.new('ShaderNodeMapping');p.inputs['Scale'].default_value=(1/S,1/S,0);p.inputs['Location'].default_value=(.5,.5,0);t.links.new(g.outputs['Object'],p.inputs['Vector'])
    i=[]
    for q in('cor','relevo'):
        k=t.nodes.new('ShaderNodeTexImage');k.image=bpy.data.images.load(f'{TEX}/{n}-{q}.png');k.interpolation='Cubic';t.links.new(p.outputs['Vector'],k.inputs['Vector']);i.append(k)
    i[1].image.colorspace_settings.name='Non-Color';u=t.nodes.new('ShaderNodeBump');u.inputs['Strength'].default_value=.55;u.inputs['Distance'].default_value=.006;t.links.new(i[1].outputs['Color'],u.inputs['Height']);t.links.new(u.outputs['Normal'],b.inputs['Normal'])
    a=t.nodes.new('ShaderNodeAmbientOcclusion');a.inputs['Distance'].default_value=.16;x=t.nodes.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs[0].default_value=.75;t.links.new(i[0].outputs['Color'],x.inputs[6]);t.links.new(a.outputs['Color'],x.inputs[7]);t.links.new(x.outputs[2],b.inputs['Base Color']);return m
def limpa():
    for c in(bpy.data.objects,bpy.data.meshes,bpy.data.materials):
        for o in list(c):c.remove(o)
def cabine(secs,tinta,aros):
    v=mat('vidro',tinta,.35,.08,Coat_Weight=1.);casco('cabine',secs,v,40,7);e=mat('aro',(.05,.055,.06),.1,.5)
    for y,esc in aros:
        s=min(range(len(secs)-1),key=lambda i:0 if secs[i][0]>=y>=secs[i+1][0] else 1);a,b=secs[s],secs[s+1];t=(a[0]-y)/(a[0]-b[0]);q=[a[k]+(b[k]-a[k])*t for k in range(1,4)];casco('aro',[[y+.012,q[0]*1.05+.002,q[1]*1.05+.002,q[2]],[y-.012,q[0]*1.05+.002,q[1]*1.05+.002,q[2]]],e,40,1)
def gripen():
    p=pintura('gripen');metal=mat('metal',(.10,.09,.085),.9,.32);esc=mat('escuro',(.012,.013,.015),0,.6);br=mat('branco',(.8,.82,.84),0,.35);cz=mat('cinza',(.33,.37,.41),0,.4)
    casco('corpo',[[1.56,.004,.004,-.03],[1.46,.03,.03,-.025],[1.3,.066,.066,-.015],[1.02,.115,.115,0],[.7,.148,.15,.01],[.42,.165,.165,.01],[.1,.185,.175,0],[-.3,.2,.175,0],[-.7,.195,.17,0],[-1.0,.18,.165,0],[-1.24,.16,.155,0]],p,48,6)
    for s in(1,-1):
        casco('entrada',[[.54,.085,.125,-.015,s*.2,3.2],[.3,.1,.135,-.015,s*.2,3.],[-.1,.105,.13,-.01,s*.19,2.8],[-.6,.085,.11,-.01,s*.17,2.4],[-1.0,.04,.07,0,s*.14,2.]],p,40,6);casco('boca',[[.548,.07,.108,-.015,s*.202,3.2],[.5,.068,.105,-.015,s*.202,3.2]],esc,32,1)
        casco('trilho',[[-.52,.01,.012,-.02,s*.885],[-.6,.016,.02,-.02,s*.885],[-1.0,.016,.02,-.02,s*.885],[-1.06,.01,.012,-.02,s*.885]],cz,12,2);missil(s*.93,-.36,-1.14,.026,-.02,br);missil(s*.6,.0,-.72,.034,-.12,br)
    casco('dorso',[[.42,.06,.05,.13],[.1,.07,.06,.15],[-.4,.06,.05,.15],[-.9,.04,.04,.13],[-1.15,.02,.02,.12]],p,24,4)
    casco('bocal',[[-1.22,.152,.148],[-1.34,.146,.142],[-1.46,.112,.11],[-1.5,.1,.098]],metal,40,4);casco('fogo',[[-1.47,.094,.094],[-1.505,.09,.09]],esc,32,1)
    asa('asa',[[.12,.56,-1.07,-.03,.075],[.27,.36,-1.06,-.03,.065],[.42,.03,-1.05,-.028,.05],[.87,-.71,-.99,-.02,.022]],p);asa('canard',[[.13,.74,.33,.06,.03],[.2,.7,.33,.065,.03],[.53,.4,.25,.09,.014]],p)
    asa('deriva',[[.1,-.36,-1.24,0,.05],[.3,-.62,-1.27,0,.04],[.72,-1.03,-1.31,0,.018]],mat('deriva',(.33,.4,.46),0,.42),True)
    cabine([[1.08,.012,.012,.085],[1.0,.055,.05,.1],[.86,.085,.09,.112],[.66,.094,.105,.115],[.48,.075,.08,.12],[.34,.03,.03,.13]],(.16,.10,.025),[(.93,1),(.5,1)])
def tigre():
    p=pintura('tigre');metal=mat('metal',(.11,.10,.09),.9,.32);esc=mat('escuro',(.012,.013,.015),0,.6);br=mat('branco',(.8,.82,.84),0,.35);ve=mat('tanque',(.25,.31,.28),0,.4)
    casco('sonda',[[1.68,.004,.004,-.03],[1.54,.007,.007,-.03]],esc,10,1)
    casco('corpo',[[1.58,.006,.006,-.03],[1.46,.03,.034,-.025],[1.26,.058,.065,-.015],[.98,.098,.105,0],[.6,.128,.138,0],[.2,.145,.145,0],[-.2,.15,.145,0],[-.6,.165,.14,0,0,2.4],[-1.0,.185,.13,0,0,3.],[-1.22,.185,.115,0,0,3.4]],p,48,6)
    for s in(1,-1):
        casco('entrada',[[.3,.052,.095,0,s*.165,2.6],[.1,.062,.105,0,s*.165,2.6],[-.4,.06,.1,0,s*.155,2.4],[-.9,.03,.06,0,s*.15,2.]],p,32,6);casco('boca',[[.306,.042,.082,0,s*.167,2.6],[.27,.04,.08,0,s*.167,2.6]],esc,24,1)
        casco('bocal',[[-1.18,.09,.098,0,s*.096],[-1.32,.082,.086,0,s*.096],[-1.42,.068,.07,0,s*.096]],metal,32,4);casco('fogo',[[-1.4,.056,.058,0,s*.096],[-1.426,.055,.056,0,s*.096]],esc,24,1)
        missil(s*.815,.1,-.72,.026,-.04,br);casco('tanque',[[.34,.004,.004,-.13,s*.45],[.22,.036,.036,-.13,s*.45],[.02,.056,.056,-.13,s*.45],[-.44,.056,.056,-.13,s*.45],[-.66,.034,.034,-.13,s*.45],[-.8,.004,.004,-.13,s*.45]],ve,24,4)
    casco('dorso',[[.42,.055,.05,.1],[.1,.055,.055,.12],[-.5,.045,.045,.12],[-1.1,.03,.03,.1]],p,24,4)
    asa('asa',[[.1,.68,-.6,-.04,.055],[.17,.5,-.6,-.04,.055],[.25,.17,-.6,-.04,.045],[.76,-.25,-.58,-.04,.02]],p);asa('prof',[[.12,-.93,-1.36,-.05,.034],[.5,-1.2,-1.4,-.055,.014]],p);asa('deriva',[[.08,-.55,-1.24,0,.045],[.6,-.99,-1.28,0,.016]],mat('deriva',(.17,.25,.2),0,.42),True)
    cabine([[1.1,.01,.01,.06],[1.02,.045,.04,.078],[.88,.07,.08,.088],[.7,.078,.094,.092],[.54,.062,.07,.1],[.4,.028,.03,.11]],(.03,.06,.08),[(.95,1),(.56,1)])
def tucano():
    p=pintura('tucano');esc=mat('escuro',(.012,.013,.015),0,.6);br=mat('spinner',(.75,.77,.75),.2,.25);ve=mat('bomba',(.13,.17,.11),0,.45);cz=mat('cinza',(.3,.33,.3),.3,.4);lat=mat('latao',(.12,.1,.08),.8,.35)
    casco('spinner',[[1.36,.004,.004,-.01],[1.31,.03,.03,-.01],[1.22,.056,.056,-.01],[1.14,.068,.068,-.01]],br,32,5)
    casco('corpo',[[1.15,.072,.074,-.01],[1.08,.095,.1,-.015],[.86,.118,.135,-.01],[.5,.132,.155,0],[.1,.13,.16,0],[-.4,.09,.125,.01],[-.9,.055,.085,.02],[-1.3,.018,.045,.03]],p,48,6)
    for s in(1,-1):
        casco('escape',[[.9,.02,.028,.02,s*.115],[.82,.028,.034,.02,s*.13],[.72,.022,.028,.02,s*.15],[.67,.016,.02,.02,s*.16]],lat,16,3)
        casco('cano',[[.7,.009,.009,-.04,s*.3],[.36,.011,.011,-.04,s*.3]],esc,10,1)
        for x,y,r in((.5,.46,.046),(.8,.4,.04)):casco('bomba',[[y,.004,.004,-.14,s*x],[y-.1,r,r,-.14,s*x],[y-.34,r,r,-.14,s*x],[y-.5,r*.4,r*.4,-.14,s*x]],ve,20,4);casco('cinta',[[y-.16,r*1.03,r*1.03,-.14,s*x],[y-.185,r*1.03,r*1.03,-.14,s*x]],mat('amarelo',(.8,.6,.02)),20,1)
    asa('asa',[[.06,.45,-.13,-.05,.085],[.12,.43,-.12,-.05,.08],[1.18,.265,-.01,.0,.04],[1.26,.245,.0,.005,.034],[1.31,.19,.03,.01,.02]],p);asa('prof',[[.02,-.98,-1.31,.03,.04],[.44,-1.08,-1.29,.035,.022],[.48,-1.12,-1.27,.035,.014]],p);asa('deriva',[[.06,-.72,-1.36,0,.045],[.25,-.98,-1.38,0,.035],[.52,-1.13,-1.36,0,.018]],mat('deriva',(.2,.26,.16),0,.42),True)
    cabine([[.6,.012,.012,.1],[.5,.055,.05,.115],[.34,.084,.095,.125],[.1,.092,.112,.13],[-.14,.082,.095,.13],[-.32,.05,.055,.12],[-.46,.014,.014,.11]],(.025,.05,.065),[(.4,1),(.12,1),(-.2,1)])
def luzes(cena):
    w=bpy.data.worlds.new('ceu');cena.world=w;w.use_nodes=True;t=w.node_tree;b=t.nodes.get('Background') or t.nodes.new('ShaderNodeBackground')
    g=t.nodes.new('ShaderNodeTexGradient');c=t.nodes.new('ShaderNodeTexCoord');m=t.nodes.new('ShaderNodeMapping');m.inputs['Rotation'].default_value=(0,math.radians(90),0);r=t.nodes.new('ShaderNodeValToRGB')
    s=t.nodes.new('ShaderNodeSeparateXYZ');t.links.new(c.outputs['Generated'],s.inputs[0]);t.links.new(s.outputs['Z'],r.inputs[0]);e=r.color_ramp;e.elements[0].position=0;e.elements[0].color=(.25,.33,.42,1);e.elements[1].position=1;e.elements[1].color=(.55,.68,.9,1);k=e.elements.new(.25);k.color=(.95,.97,1,1);t.links.new(r.outputs[0],b.inputs[0]);b.inputs[1].default_value=.5
    def sol(nome,d,f,cor,ang):
        l=bpy.data.lights.new(nome,'SUN');l.energy=f;l.color=cor;l.angle=math.radians(ang);o=bpy.data.objects.new(nome,l);bpy.context.collection.objects.link(o);o.rotation_euler=Vector(d).to_track_quat('Z','Y').to_euler()
    sol('sol',(-5,6,8),4.3,(1,.95,.86),4);sol('borda',(6,-5,2.5),1.6,(.75,.86,1),12)
def main():
    bpy.ops.wm.read_factory_settings(use_empty=True);c=bpy.context.scene;r=c.render;r.engine='CYCLES';c.cycles.samples=AM;r.film_transparent=True;r.resolution_x=r.resolution_y=512;r.image_settings.file_format='PNG';r.image_settings.color_mode='RGBA'
    try:c.cycles.use_denoising=True;c.cycles.denoiser='OPENIMAGEDENOISE'
    except Exception as e:print('sem redutor',e)
    c.view_settings.view_transform='Standard';c.view_settings.look='None';c.cycles.filter_width=1.1
    for n in(['gripen','tigre','tucano'] if QUEM=='todos' else [QUEM]):
        limpa();globals()[n]();pai=bpy.data.objects.new('pai',None);c.collection.objects.link(pai)
        for o in c.objects:
            if o.type=='MESH':o.parent=pai
        luzes(c);k=bpy.data.cameras.new('cam');k.type='ORTHO';k.ortho_scale=S;o=bpy.data.objects.new('cam',k);o.location=(0,0,8);c.collection.objects.link(o);c.camera=o
        for q in(range(13) if MODO=='todos' else [6,10]):
            pai.rotation_euler=(0,(q-6)*.16,0);r.filepath=f'{OUT}/{n}-{q:02d}.png';bpy.ops.render.render(write_still=True)
main()
