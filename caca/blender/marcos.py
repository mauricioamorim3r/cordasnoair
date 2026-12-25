# Modela pontos conhecidos do Brasil e renderiza em vista inclinada, com sombra. Uso: python marcos.py saida [fase ou marco] [amostras] [px]
import bpy,sys,math,os,random
from mathutils import Vector,Matrix,noise
OUT=os.path.abspath(sys.argv[1]);QUEM=sys.argv[2] if len(sys.argv)>2 else 'todos';AM=int(sys.argv[3]) if len(sys.argv)>3 else 48;PX=int(sys.argv[4]) if len(sys.argv)>4 else 640
TAU=math.tau;INC=math.radians(42);_m={}
def hx(c):
    v=[int(c[i:i+2],16)/255 for i in(1,3,5)];return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in v)
def M(c,rug=.7,met=0):
    k=(c,rug,met)
    if k not in _m:
        m=bpy.data.materials.new(c);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*hx(c),1);b.inputs['Roughness'].default_value=rug;b.inputs['Metallic'].default_value=met;_m[k]=m
    return _m[k]
# duas cores: 'jan' = janelas em grade, 'faixa' = faixas por altura, 'raio' = gomos em volta do eixo, 'ruido' = manchas, 'gram' = listras em x
def D(tipo,a,b,*p):
    k=(tipo,a,b,*p)
    if k in _m:return _m[k]
    m=bpy.data.materials.new(tipo);m.use_nodes=True;t=m.node_tree;s=t.nodes['Principled BSDF'];s.inputs['Roughness'].default_value=.55;N=t.nodes.new;L=t.links.new
    c=N('ShaderNodeTexCoord');x=N('ShaderNodeSeparateXYZ');L(c.outputs['Object'],x.inputs[0])
    def op(o,u,v=None,w=None):
        q=N('ShaderNodeMath');q.operation=o
        for i,e in enumerate((u,v,w)):
            if e is None:continue
            if isinstance(e,(int,float)):q.inputs[i].default_value=e
            else:L(e,q.inputs[i])
        return q.outputs[0]
    X,Y,Z=x.outputs
    if tipo=='jan':
        h=op('GREATER_THAN',op('FRACT',op('MULTIPLY',op('ADD',X,Y),p[0])),p[2] if len(p)>2 else .4);v=op('GREATER_THAN',op('FRACT',op('MULTIPLY',Z,p[1])),.42);g=N('ShaderNodeNewGeometry');n=N('ShaderNodeSeparateXYZ');L(g.outputs['Normal'],n.inputs[0]);f=op('MULTIPLY',op('MULTIPLY',h,v),op('LESS_THAN',op('ABSOLUTE',n.outputs[2]),.5))
    elif tipo=='faixa':f=op('GREATER_THAN',op('FRACT',op('ADD',op('MULTIPLY',Z,p[0]),p[1] if len(p)>1 else 0)),p[2] if len(p)>2 else .5)
    elif tipo=='raio':f=op('GREATER_THAN',op('FRACT',op('MULTIPLY',op('ARCTAN2',Y,X),p[0]/TAU)),p[1] if len(p)>1 else .5)
    elif tipo=='gram':f=op('GREATER_THAN',op('FRACT',op('MULTIPLY',X,p[0])),.5)
    else:
        q=N('ShaderNodeTexNoise');q.inputs['Scale'].default_value=p[0];q.inputs['Detail'].default_value=8;L(c.outputs['Object'],q.inputs['Vector']);f=op('MULTIPLY_ADD',q.outputs[0],p[1] if len(p)>1 else 3,-(p[1] if len(p)>1 else 3)/2+.5);w=N('ShaderNodeClamp');L(f,w.inputs[0]);f=w.outputs[0];s.inputs['Roughness'].default_value=.9
    r=N('ShaderNodeMix');r.data_type='RGBA';L(f,r.inputs[0]);r.inputs[6].default_value=(*hx(a),1);r.inputs[7].default_value=(*hx(b),1);L(r.outputs[2],s.inputs['Base Color']);_m[k]=m;return m
def obj(V,F,m,liso=False,loc=(0,0,0),rz=0):
    import bmesh;me=bpy.data.meshes.new('m');me.from_pydata(V,[],F);b=bmesh.new();b.from_mesh(me);bmesh.ops.remove_doubles(b,verts=b.verts,dist=1e-5);bmesh.ops.recalc_face_normals(b,faces=b.faces);b.to_mesh(me);b.free()
    o=bpy.data.objects.new('o',me);bpy.context.collection.objects.link(o);me.materials.append(m);o.location=loc;o.rotation_euler=(0,0,rz)
    if liso:
        for p in me.polygons:p.use_smooth=True
    return o
def cx(x,y,z,l,c,h,m,rz=0):
    a,b=l/2,c/2;V=[(i*a,j*b,k*h) for k in(0,1) for i,j in((-1,-1),(1,-1),(1,1),(-1,1))];return obj(V,[(0,1,2,3),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m,False,(x,y,z),rz)
# torno: perfil [(raio, z)], com escala em y e raio modulado
def torno(x,y,z,pf,m,n=48,ey=1,liso=True,rz=0,f=None,tampa=True):
    V=[];F=[]
    for r,h in pf:
        for i in range(n):a=i/n*TAU;k=f(a,h) if f else 1;V.append((r*k*math.cos(a),r*k*math.sin(a)*ey,h))
    for q in range(len(pf)-1):
        for i in range(n):j=(i+1)%n;F.append((q*n+i,q*n+j,(q+1)*n+j,(q+1)*n+i))
    if tampa and pf[0][0]>.001:F.append(tuple(range(n)))
    if tampa and pf[-1][0]>.001:F.append(tuple((len(pf)-1)*n+i for i in range(n)))
    return obj(V,F,m,liso,(x,y,z),rz)
cil=lambda x,y,z,r,h,m,n=32,**k:torno(x,y,z,[(r,0),(r,h)],m,n,liso=False,**k)
def cabo(a,b,r,m):
    a,b=Vector(a),Vector(b);d=b-a;q=d.to_track_quat('Z','Y');V=[];n=8
    for p in(a,b):V+=[tuple(p+q@Vector((r*math.cos(i/n*TAU),r*math.sin(i/n*TAU),0))) for i in range(n)]
    return obj(V,[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]+[tuple(range(n)),tuple(range(n,2*n))],m,True)
def trilha(P,r,m):
    for a,b in zip(P,P[1:]):cabo(a,b,r,m)
# recorte: contornos em (x, z) com furos, extrudado em y
def recorte(cs,esp,m,loc=(0,0,0),rz=0):
    c=bpy.data.curves.new('c','CURVE');c.dimensions='2D';c.fill_mode='BOTH';c.extrude=esp/2
    for pts in cs:
        s=c.splines.new('POLY');s.points.add(len(pts)-1);s.use_cyclic_u=True
        for p,q in zip(s.points,pts):p.co=(q[0],q[1],0,1)
    o=bpy.data.objects.new('r',c);bpy.context.collection.objects.link(o);c.materials.append(m);o.matrix_world=Matrix.Translation(loc)@Matrix.Rotation(rz,4,'Z')@Matrix.Rotation(math.pi/2,4,'X');return o
arco=lambda x,z,l,h,n=10:[(x-l/2,z),(x+l/2,z)]+[(x+l/2*math.cos(i/n*math.pi),z+h-l/2+l/2*math.sin(i/n*math.pi)) for i in range(n+1)]
# morro: malha de altura h(x,y); some onde h<=0
def morro(R,h,m,n=110,loc=(0,0,0)):
    V=[];F=[];S={}
    for j in range(n+1):
        for i in range(n+1):
            x,y=(i/n*2-1)*R,(j/n*2-1)*R;z=h(x,y);S[i,j]=len(V);V.append((x,y,max(z,-.02)))
    for j in range(n):
        for i in range(n):
            q=(S[i,j],S[i+1,j],S[i+1,j+1],S[i,j+1])
            if max(V[k][2] for k in q)>0:F.append(q)
    return obj(V,F,m,True,loc)
rui=lambda x,y,s=0:noise.fractal(Vector((x,y,s)),1.,2.,5)
def mata(pts,r=.16,cores=('#2f5a2a','#3d6e30','#27502a')):
    for x,y,z in pts:
        k=r*random.uniform(.7,1.25);torno(x,y,z,[(.01,0),(k*.8,k*.3),(k,k*.8),(k*.75,k*1.35),(.01,k*1.65)],M(random.choice(cores),.9),9,f=lambda a,h:1+.12*math.sin(a*3+x*9))
def coqueiro(x,y,h=.75,z=0):
    d=random.uniform(-.12,.12);cabo((x,y,z),(x+d,y,z+h),.018,M('#8a6c4a'))
    for i in range(9):
        a=i/9*TAU+x*7;P=[Vector((x+d,y,z+h))+Vector((math.cos(a)*u*.4,math.sin(a)*u*.4,.1*math.sin(u*2.6)-.16*u*u)) for u in(0,.35,.7,1)];n=Vector((-math.sin(a),math.cos(a),0))
        V=[tuple(p+n*w*s) for p,w in zip(P,(.012,.05,.045,.004)) for s in(1,-1)];obj(V,[(k*2,k*2+1,k*2+3,k*2+2) for k in range(3)],M(('#3f7a32','#4c8a38')[i%2],.6),True)
def casa(x,y,l,c,h,cor,z=0,rz=0,telha='#b4573a'):
    cx(x,y,z,l,c,h,D('jan',cor,'#4a4038',5/l*.8,2/h,.62),rz);a,b,t=l/2+.03,c/2+.03,h*.38;obj([(-a,-b,0),(a,-b,0),(a,b,0),(-a,b,0),(-a,0,t),(a,0,t)],[(0,1,5,4),(2,3,4,5),(0,4,3),(1,2,5)],M(telha,.85),False,(x,y,z+h),rz)
GRAN=lambda:D('ruido','#5f594f','#938a7c',2.2,3.5)
# ---------- Rio de Janeiro ----------
def cristo():
    def h(x,y):
        d=math.hypot(x,y*1.05);return 2.7*math.exp(-(d/1.35)**2)+.5*max(0,1-d/3.1)+.5*rui(x*.9,y*.9,3)*min(1,d)*max(0,1.25-d/2.6)-.28*max(0,d-2.2)
    morro(3.4,h,D('ruido','#2f4f25','#557a3a',1.6,3));random.seed(2)
    P=[]
    for _ in range(700):
        x,y=random.uniform(-3,3),random.uniform(-3,3);z=h(x,y)
        if z>.12 and math.hypot(x,y)>.75:P.append((x,y,z-.05))
    mata(P,.13);z=h(0,0)-.12;b=M('#e9e4d6',.55);cil(0,0,z,.62,.12,M('#b9b2a2'));cx(0,0,z+.1,.42,.42,.34,M('#5b5650',.4));z+=.44
    torno(0,0,z,[(.21,0),(.2,.2),(.17,.6),(.175,1.0),(.2,1.22),(.15,1.36),(.07,1.42)],b,28,.72,f=lambda a,q:1+.05*math.sin(a*9)*(q<1))
    for s in(1,-1):
        V=[];n=10;est=[(.08,.17,.13),(.45,.135,.1),(.85,.12,.085),(1.02,.075,.05),(1.14,.04,.03)]
        for x,r,t in est:V+=[(s*x,t*math.cos(i/n*TAU),z+1.2+(r*math.sin(i/n*TAU) if math.sin(i/n*TAU)>0 else r*1.35*math.sin(i/n*TAU))) for i in range(n)]
        obj(V,[(k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i) for k in range(4) for i in range(n)]+[tuple(4*n+i for i in range(n))],b,True)
    torno(0,-.015,z+1.38,[(.05,0),(.085,.07),(.095,.15),(.075,.24),(.01,.28)],b,18);return 6.8,.9
def pao():
    def h(x,y):
        a=math.hypot((x-.9)/1.05,(y-.1)/.95);b=math.hypot((x+1.75)/1.15,(y+.45)/.7);r=rui(x*1.3,y*1.3,1)
        return max(3.3*max(0,1-a**3.4)**.62 if a<1 else 0,1.35*max(0,1-b**3)**.6 if b<1 else 0)+r*.10+max(-.4,.34-.17*math.hypot(x*.62,y*1.05)**1.6+.25*r)
    o=morro(3.6,h,GRAN(),170);v=o.data;v.materials.append(D('ruido','#2d5226','#4c7636',2,3))
    for p in v.polygons:
        if p.normal.z>.72:p.material_index=1
    random.seed(4);P=[]
    for _ in range(900):
        x,y=random.uniform(-3.3,3.3),random.uniform(-2.4,2.4);z=h(x,y)
        if .06<z<.62 or(z>1.2 and h(x+.1,y)-z>-.05 and h(x,y-.1)-z>-.07 and random.random()<.6):P.append((x,y,z-.05))
    mata(P,.11);a=(-1.6,-.45,h(-1.6,-.45)+.08);b=(.75,.0,h(.75,0)+.08);cx(*a,.34,.24,.16,M('#e8e4da'));cx(*b,.36,.26,.18,M('#e8e4da'))
    for s in(-.035,.035):cabo((a[0],a[1]+s,a[2]+.14),(b[0],b[1]+s,b[2]+.14),.011,M('#1b1b1b'))
    u=.52;p=[a[i]+(b[i]-a[i])*u for i in range(3)];torno(p[0],p[1],p[2]-.02,[(.05,0),(.12,.04),(.13,.1),(.09,.16)],M('#e2b21c',.3),16);return 7.4,.8
def maracana():
    cil(0,0,0,2.75,.05,M('#a9a294'),64,ey=.86);g=torno(0,0,.05,[(2.35,0),(2.45,.55),(2.4,.62)],D('jan','#d9d4c8','#6d6a66',4,3.2),72,.84,tampa=False);torno(0,0,.5,[(2.5,.12),(2.44,.2),(1.5,.34),(1.46,.31),(2.44,.12),(2.5,.12)],D('raio','#f7f7f4','#d3d7d9',60,.86),144,.84,tampa=False)
    torno(0,0,.06,[(2.2,.5),(1.35,.08),(1.3,.06)],D('raio','#2f6fb0','#e9c531',30,.5),90,.82,tampa=False);cx(0,0,.1,1.9,1.24,.03,D('gram','#3f8f3a','#53a548',4.2));w=M('#ffffff')
    for x,y,l,c in((0,.58,1.8,.02),(0,-.58,1.8,.02),(.9,0,.02,1.16),(-.9,0,.02,1.16),(0,0,.02,1.16),(.68,0,.02,.6),(-.68,0,.02,.6),(.79,.3,.24,.02),(.79,-.3,.24,.02),(-.79,.3,.24,.02),(-.79,-.3,.24,.02)):cx(x,y,.131,l,c,.004,w)
    torno(0,0,.131,[(.2,0),(.2,.004),(.18,.004),(.18,0)],w,32,tampa=False);return 6.2,.3
def lapa():
    w=M('#f1ede2',.6);n=11;l=.56;L=n*l/2+.1;cs=[[(-L,0),(L,0),(L,1.75),(-L,1.75)]]
    for i in range(n):
        x=(i-(n-1)/2)*l;cs+=[arco(x,.06,.36,.72),arco(x,.94,.34,.62)]
    recorte(cs,.34,w,(0,0,0));cx(0,0,1.75,2*L+.06,.42,.07,M('#d8d2c4'));cx(0,0,1.82,2*L,.12,.02,M('#5a5650'));cx(.9,0,1.84,.62,.2,.2,D('jan','#e0a51c','#3a3a3a',7,3));cx(.9,0,2.04,.64,.22,.03,M('#f4f0e4'))
    cx(0,-.9,0,2*L,1.0,.02,M('#b9b1a0'));random.seed(5);mata([(random.uniform(-L,L),random.choice((-1.5,.75))+random.uniform(-.12,.12),0) for _ in range(26)],.19);return 7.2,.75
# ---------- São Paulo ----------
def masp():
    r=M('#c3221c',.45);cx(0,0,0,6,2.9,.05,M('#b8b2a6'));cx(0,0,.05,5,1.6,.02,M('#8c877e'))
    for s in(1,-1):
        for t in(1,-1):cx(s*2.35,t*.62,.05,.26,.26,2.12,r)
    for t in(1,-1):cx(0,t*.62,2.12,4.96,.28,.24,r)
    cx(0,0,.98,4.42,1.5,.98,D('jan','#cfd3d2','#2f4350',3,1.02,.12));cx(0,0,1.96,4.42,1.5,.05,M('#dedbd2'));cx(0,0,.88,4.42,1.5,.1,M('#a49f95'))
    random.seed(1);mata([(random.uniform(-2.8,2.8),1.3+random.uniform(-.1,.1),0) for _ in range(12)],.2);mata([(s*2.8,y,0) for s in(1,-1) for y in(-1.1,-.6,0)],.17)
    for _ in range(26):cil(random.uniform(-2.1,2.1),random.uniform(-1.3,.5),.06,.022,.11,M(random.choice(('#d6552f','#2f64b0','#e8e4da','#2c2c30','#e0b51f'))),8)
    return 6.6,.75
def estaiada():
    c=M('#cfccc4',.6);am=M('#e8b818',.4);H=3.9
    for s in(1,-1):
        P=[(s*1.0,0,0),(s*.12,0,1.75),(-s*.12,0,2.1),(-s*.55,0,H)]
        for a,b in zip(P,P[1:]):
            a,b=Vector(a),Vector(b);d=(b-a).normalized();n=Vector((d.z,0,-d.x))*.13;V=[tuple(p+n*i+Vector((0,.15*j+.012*s,0))) for p in(a,b) for i,j in((-1,-1),(1,-1),(1,1),(-1,1))];obj(V,[(0,1,2,3),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],c)
    cx(0,0,1.02,1.3,.3,.12,c)
    for s in(1,-1):
        z=.62 if s>0 else 1.12;f=lambda u:Vector((u*3.9,s*(.95*u*u*1.1-.22)+(.0),z+.0))
        P=[f(-1+2*i/28) for i in range(29)];V=[]
        for p in P:V+=[(p.x,p.y-.24,p.z),(p.x,p.y+.24,p.z),(p.x,p.y+.24,p.z+.07),(p.x,p.y-.24,p.z+.07)]
        obj(V,[(i*4+k,i*4+(k+1)%4,i*4+4+(k+1)%4,i*4+4+k) for i in range(28) for k in range(4)],M('#6f7074'));
        for e in(-.24,.24):trilha([tuple(p+Vector((0,e,.1))) for p in P],.022,M('#e6e3da'))
        for i in range(1,12):
            for q in(1,-1):
                p=f(q*(.16+i*.062));k=2.3+i*.13;cabo((q*(.12+(k-2.1)/(H-2.1)*.43),0,k),(p.x,p.y+s*.2,p.z+.08),.013,am)
        for u in(-.93,.93):p=f(u);cx(p.x,p.y,0,.16,.3,p.z,c)
    return 8.2,.9
def copan():
    n=60;P=[];
    for i in range(n+1):
        t=i/n;x=(t-.5)*5;P.append((x,.55*math.sin(t*TAU*1.02)))
    for z in range(24):
        for esp,h,c in((.36,.07,'#ddd6c8'),(.29,.05,'#7d776d')):
            V=[];zz=z*.12+(0 if h==.07 else .07)
            for i,(x,y) in enumerate(P):
                a,b=P[max(0,i-1)],P[min(n,i+1)];d=Vector((b[0]-a[0],b[1]-a[1],0)).normalized();q=Vector((-d.y,d.x,0))*esp;V+=[(x-q.x,y-q.y,zz),(x+q.x,y+q.y,zz),(x+q.x,y+q.y,zz+h),(x-q.x,y-q.y,zz+h)]
            obj(V,[(i*4+k,i*4+(k+1)%4,i*4+4+(k+1)%4,i*4+4+k) for i in range(n) for k in range(4)]+[(0,1,2,3),tuple(n*4+k for k in range(4))],M(c,.7))
    for x,y,l in((-1.5,.3,.7),(.3,0,.5),(1.7,-.25,.6)):cx(x,y,2.86,l,.34,.22,M('#cfc8ba'))
    random.seed(8)
    for x,y,l,c,h in((-2.6,1.6,.9,.8,1.5),(-1.4,1.75,.9,.7,2.0),(2.4,1.3,1.0,.9,1.7),(1.0,1.6,.9,.8,1.2),(-2.5,-1.5,.9,.7,.7),(2.5,-1.5,.8,.7,.9)):cx(x,y,0,l,c,h,D('jan',random.choice(('#c9c3b6','#b3aca0','#9fa8ad','#d5cdbf')),'#3b444c',5,6))
    return 6.8,1.0
def altino():
    j=D('jan','#ece6d8','#5d6468',6,5.2,.5);w=M('#f1ecdf')
    for l,h0,h in((2.0,0,1.3),(1.5,1.3,1.0),(1.1,2.3,.8),(.72,3.1,.42)):cx(0,0,h0,l,l*.8,h,j);cx(0,0,h0+h,l+.06,l*.8+.06,.05,w)
    cil(0,0,3.57,.2,.34,w,20);cil(0,0,3.91,.12,.2,w,16);cabo((0,0,4.1),(0,0,4.95),.018,M('#dddddd'));V=[(0,0,4.6),(.62,0,4.56),(.62,0,4.93),(0,0,4.95)];obj(V,[(0,1,2,3)],D('faixa','#101010','#f6f6f6',13));cx(.1,-.01,4.82,.2,.02,.12,M('#c8211c'))
    random.seed(3)
    for x,y,l,c,h in((-1.9,.7,.9,1.0,1.9),(-1.8,-.6,1.0,.9,1.1),(1.9,.6,1.0,.9,2.2),(1.85,-.6,.9,1.0,1.4),(-.6,1.6,1.0,.8,1.5),(.8,1.6,1.0,.8,1.1),(-.7,-1.6,1.0,.7,.5),(.7,-1.6,1.0,.7,.7)):cx(x,y,0,l,c,h,D('jan',random.choice(('#b9b2a5','#c8bca8','#9aa2a6','#a89f93')),'#39424a',5,6));cx(x+.1,y,h,l*.3,c*.3,.12,M('#8d877c'))
    return 6.6,1.35
# ---------- Nordeste ----------
def lacerda():
    c=M('#e6d3a6',.6);j=D('faixa','#e9d8ae','#c9b27e',4.5,0,.82);h=lambda x,y:max(-.05,1.75*min(1,max(0,(y-.55+.25*rui(x*1.2,y,2))/.35)))-(.5 if abs(x)>3.05 or y>2.6 else 0)
    morro(3.2,h,D('ruido','#59703a','#8a6a45',1.8,3),130);cx(0,-.35,0,.62,.62,2.5,j);cx(0,-.35,2.5,.8,.8,.3,c);cx(0,-.35,2.8,.62,.62,.12,c)
    for s in(-.2,0,.2):cx(s,-.665,.15,.08,.03,2.2,M('#6d5c3a'))
    cx(0,.35,2.0,.46,1.2,.32,D('jan','#e6d3a6','#5a5340',5,3.2,.5));cx(0,.75,0,.5,.4,2.4,j);random.seed(6);k=['#d8543c','#e9b83a','#4d8fc0','#6fae6a','#e58ba0','#f2ead8','#8c6fb0','#e07b34']
    for i in range(6):casa(-2.7+i*.62-(0 if i<3 else -1.5),1.25,.56,.5,random.uniform(.5,.72),k[i],1.72)
    for i in range(8):casa(-2.6+i*.72,2.05,.62,.5,random.uniform(.5,.75),k[(i*3+1)%8],1.72)
    for i in range(3):casa(-2.5+i*.7,-.15,.6,.5,.5,k[(i+5)%8]);casa(1.1+i*.7,-.15,.6,.5,.5,k[(i+2)%8])
    return 7.2,1.1
def farol():
    w=M('#f3efe4',.6);p=[(1.9 if i%2==0 else 1.25) for i in range(12)];V=[];n=12
    def anel(r,z):return[(r*q*math.cos(i/n*TAU+.26),r*q*math.sin(i/n*TAU+.26)*.86,z) for i,q in enumerate(p)]
    morro(3.1,lambda x,y:.22-.028*(x*x+1.2*y*y)+.12*rui(x*1.1,y*1.1,7),D('ruido','#6f7d3f','#a08a63',2.4,3))
    V=anel(1.1,0)+anel(1.02,.75)+anel(.93,.75)+anel(.93,.55);obj(V,[(r*n+i,r*n+(i+1)%n,r*n+n+(i+1)%n,r*n+n+i) for r in range(3) for i in range(n)]+[tuple(3*n+i for i in range(n))],w)
    casa(-.55,.35,.9,.5,.42,'#f3efe4',.5);casa(.65,.3,.5,.8,.42,'#f3efe4',.5);cx(0,-.05,.5,.62,.62,.3,w);torno(0,-.05,.8,[(.24,0),(.19,2.0)],D('faixa','#f7f5ee','#1c1c20',1.52,.35),32,liso=True);cil(0,-.05,2.8,.27,.05,M('#1c1c20'));cil(0,-.05,2.85,.13,.24,M('#bfe3ea',.1),20);torno(0,-.05,3.09,[(.17,0),(.1,.1),(.01,.16)],M('#1c1c20'),20)
    random.seed(9)
    for a in(.2,.9,2.4,3.3,4.0,5.6):coqueiro(2.35*math.cos(a),2.0*math.sin(a),.8,.1)
    return 6.6,1.0
def jangadas():
    random.seed(3)
    for x,y,c,c2,r in((-1.5,.6,'#f4efe0','#e0452f',.15),(1.1,1.1,'#ffd23a','#f4efe0',-.1),(.1,-.9,'#f4efe0','#2f77c0',.05),(2.1,-.9,'#e8552f','#f4efe0',.2)):
        for i in range(6):
            o=cabo((x-.62,y-.19+i*.075,.05),(x+.62,y-.19+i*.075,.05),.042,M('#a67c4e'))
        cx(x-.35,y,.09,.2,.34,.12,M('#8a6238'));cabo((x+.18,y,.08),(x+.12,y,1.62),.02,M('#7a5630'));V=[(x+.14,y,1.6)]
        n=8
        for i in range(n+1):u=i/n;V.append((x+.16-1.0*u,y-.16*math.sin(u*math.pi)-.05,.28+.08*u+.0))
        obj(V,[(0,i,i+1) for i in range(1,n+1)],M(c,.7),True);V=[tuple(Vector(V[0]).lerp(Vector(q),.42)+Vector((0,-.012,0))) for q in V[1:]]+[tuple(Vector(V[0]).lerp(Vector(q),.6)+Vector((0,-.012,0))) for q in V[1:]]
        obj(V,[(i,i+1,n+2+i,n+1+i) for i in range(n)],M(c2,.7),True);torno(x-.1,y+.05,.1,[(.06,0),(.07,.12),(.04,.2)],M('#c8452e'),10);torno(x-.1,y+.05,.3,[(.05,0),(.05,.06),(.01,.1)],M('#6a4630'),10)
    return 6.0,.45
def irmaos():
    def h(x,y):
        z=-.35+.75*max(0,1-math.hypot(x*.36,y*.62)**2);r=rui(x*1.4,y*1.4,4)
        for px,py,a,b in((-.95,.1,2.7,.78),(.95,-.05,2.9,.82)):
            d=math.hypot((x-px)/b,(y-py)/(b*.86));z=max(z,a*max(0,1-d**1.7)**.8) if d<1 else z
        return z+r*.24
    o=morro(3.4,h,D('ruido','#4d4a42','#857a66',2,3.5),170);v=o.data;v.materials.append(D('ruido','#3b6b2c','#6d9140',2,3))
    for p in v.polygons:
        if p.normal.z>.6:p.material_index=1
    random.seed(2);mata([(x,y,z-.05) for x,y in((random.uniform(-3,3),random.uniform(-2,2)) for _ in range(500)) for z in(h(x,y),) if .08<z<.7],.11);return 7.2,.85
# ---------- Amazônia ----------
def teatro():
    ro=D('jan','#d98f86','#f4eee2',3.4,2.1,.55);w=M('#f6f1e4',.55);cx(0,0,0,4.6,4.0,.06,D('ruido','#b9b0a0','#8f877a',3,2));cx(0,.25,.06,2.7,2.6,.95,ro);cx(0,.25,1.01,2.8,2.7,.08,w);cx(0,.35,1.09,2.0,2.0,.5,ro);cx(0,.35,1.59,2.1,2.1,.06,w)
    cx(0,-1.25,.06,2.0,.5,.95,w)
    for i in range(7):
        for z in(.12,.62):cil(-.9+i*.3,-1.55,z,.045,.42,w,12)
    for z in(.06,.56,1.04):cx(0,-1.52,z,2.05,.22,.06,w)
    a=1.05;obj([(-a,-.28,0),(a,-.28,0),(a,.28,0),(-a,.28,0),(0,-.28,.42),(0,.28,.42)],[(0,1,4),(2,3,5),(1,2,5,4),(0,3,5,4)],M('#e4a59b'),False,(0,-1.25,1.1))
    cil(0,.35,1.65,.78,.26,w,32);torno(0,.35,1.91,[(.84,0),(.82,.25),(.7,.55),(.48,.82),(.2,1.0),(.16,1.04)],D('raio','#1f8f4a','#f0c419',16),64);torno(0,.35,2.3,[(.795,-.12),(.72,.12)],D('raio','#244fa8','#f0c419',32),64);cil(0,.35,2.94,.15,.2,w,16);torno(0,.35,3.14,[(.19,0),(.1,.12),(.01,.3)],M('#f0c419'),16)
    random.seed(4);mata([(s*random.uniform(2.35,2.75),random.uniform(-1.9,1.9),0) for s in(1,-1) for _ in range(16)],.24);return 6.6,.95
def vitoria():
    random.seed(12);P=[]
    for _ in range(900):
        x,y,r=random.gauss(0,1.25),random.gauss(0,.95),random.uniform(.24,.62)
        if abs(x)<2.6 and abs(y)<2.1 and all(math.hypot(x-a,y-b)>r+c+.03 for a,b,c in P):P.append((x,y,r))
    for x,y,r in P:
        torno(x,y,.01,[(.01,.02),(r*.92,.02),(r,.09),(r*1.015,.09),(r*.97,.0)],D('raio','#5e9a35','#79b244',18,.9),40,rz=random.random()*6);torno(x,y,.012,[(r*1.0,.085),(r*1.02,.095),(r*1.02,.03)],M('#9c4a4f'),40,tampa=False)
    for x,y in((-.9,.75),(.75,-.35),(1.7,.9),(-1.7,-.8),(.1,1.5)):
        for k,(n,r,c) in enumerate(((10,.17,'#f6d3de'),(8,.12,'#ee8fb0'),(6,.07,'#f7c7d6'))):
            for i in range(n):a=i/n*TAU+k*.3;d=Vector((math.cos(a),math.sin(a),0));q=Vector((-d.y,d.x,0))*.045;c0=Vector((x,y,.12+k*.03));obj([tuple(c0),tuple(c0+d*r*.6+q),tuple(c0+d*r+Vector((0,0,.07+k*.04))),tuple(c0+d*r*.6-q)],[(0,1,2,3)],M(c,.5))
        torno(x,y,.18,[(.04,0),(.01,.06)],M('#f0c419'),8)
    return 5.8,.05
def barco():
    w=M('#f4f3ee',.4);az=M('#1f5fae',.4);n=26;V=[]
    for z,k in((0,.8),(.34,1)):
        for i in range(n):
            a=i/n*TAU;c,s=math.cos(a),math.sin(a);x=2.35*c*(1.12 if c>0 else 1);V.append((x*k if c>0 else x,.52*k*math.copysign(abs(s)**.55,s)*(1-.35*max(0,c)**3),z+(.16*max(0,c)**3 if z else 0)))
    obj(V,[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],az);obj(V[n:],[tuple(range(n))],M('#b98f5c'))
    for q,z in enumerate((.36,.86)):
        cx(-.25,0,z,3.5-q*.35,.78,.42,D('jan','#f4f3ee','#35506a',2.6,2.3,.45));cx(-.2,0,z+.42,3.85-q*.35,1.0,.06,w)
        for s in(1,-1):
            cabo((-2.0,s*.47,z+.18),(1.6-q*.3,s*.47,z+.18),.014,az)
            for i in range(9):cabo((-2+i*.45*(1-q*.08),s*.47,z),(-2+i*.45*(1-q*.08),s*.47,z+.42),.013,w)
    cx(1.0,0,1.34,.6,.56,.32,D('jan','#f4f3ee','#35506a',6,3));cx(1.0,0,1.66,.7,.66,.04,az);cil(-1.4,0,1.34,.09,.4,az,16)
    for i,c in enumerate(('#e0452f','#ffd23a','#39a05a','#e0452f','#ffd23a')):torno(-1.0+i*.42,0,1.36,[(.07,0),(.09,.1),(.05,.18)],M(c),10)
    return 6.2,.5
def maloca():
    pal=D('ruido','#8a6d3f','#c2a062',9,3);cil(0,0,0,2.7,.03,D('ruido','#a9774a','#c4915c',2,2),48,ey=.9)
    def oca(x,y,r,h):torno(x,y,0,[(r*1.02,0),(r,.16*h),(r*.86,.45*h),(r*.55,.78*h),(r*.16,.98*h),(.02,1.04*h)],pal,40,f=lambda a,z:1+.012*math.sin(a*30));torno(x,y,h*.98,[(r*.17,0),(r*.1,.12),(.01,.2)],M('#6b5230'),14);recorte([arco(0,0,r*.36,h*.36)],.05,M('#2a1e12'),(x,y-r*.985,0))
    oca(0,.55,1.05,1.7);oca(-1.75,-.35,.68,1.1);oca(1.75,-.3,.7,1.15);oca(-.65,-1.35,.52,.85);oca(.8,-1.4,.55,.9);random.seed(7);mata([(2.75*math.cos(a)*random.uniform(.97,1.1),2.5*math.sin(a)*random.uniform(.97,1.1),0) for a in [random.random()*TAU for _ in range(70)]],.26,('#234d22','#2f6129','#3c7231'));return 6.6,.4
# ---------- Brasília ----------
def congresso():
    w=M('#f7f6f1',.35);cx(0,0,0,7.0,3.6,.02,D('ruido','#4f8a3c','#69a04c',2,2));cx(0,-1.45,.02,5.6,.5,.015,M('#3d7f9a',.05));cx(0,.0,.02,5.4,1.35,.42,D('jan','#eceae2','#2f3f4a',2.4,2.2,.1));cx(0,0,.44,5.6,1.55,.08,w);cx(0,-1.05,.02,.7,1.0,.2,w)
    torno(-1.65,0,.52,[(.62,0),(.58,.16),(.45,.32),(.24,.43),(.01,.47)],w,48);torno(1.65,0,.52,[(.3,0),(.62,.17),(.86,.42),(.9,.5),(.84,.5),(.55,.3),(.01,.22)],w,48)
    for s in(1,-1):cx(s*.24,.55,.02,.3,.85,3.1,D('jan','#f7f6f1','#4b6572',14,7,.18))
    cx(0,.55,1.35,.2,.45,.42,w);return 7.4,.85
def catedral():
    w=M('#f8f7f2',.35);cil(0,0,0,2.7,.03,M('#cfc7b5'),64,ey=1);torno(0,0,.03,[(1.95,0),(1.95,.02),(1.5,.02)],M('#2f7f9e',.05),64);r=lambda z:.58+1.0*((z-1.75)/1.75)**2*(1 if z<1.75 else .55)
    torno(0,0,0,[(r(z/20*2.3)*.95,z/20*2.3) for z in range(21)],D('raio','#7fc4d6','#3f8fae',48),96)
    for i in range(16):
        a=i/16*TAU;P=[(Vector((math.cos(a),math.sin(a),0))*(r(z)+(.04 if z<2.3 else .04)),z) for z in [k/22*2.95 for k in range(23)]];V=[]
        for k,(p,z) in enumerate(P):
            g=.13*(1-.72*k/22);d=Vector((math.cos(a),math.sin(a),0));q=Vector((-d.y,d.x,0))*.05;V+=[tuple(p-d*.02-q+Vector((0,0,z))),tuple(p-d*.02+q+Vector((0,0,z))),tuple(p+d*g+q+Vector((0,0,z))),tuple(p+d*g-q+Vector((0,0,z)))]
        obj(V,[(k*4+j,k*4+(j+1)%4,k*4+4+(j+1)%4,k*4+4+j) for k in range(22) for j in range(4)]+[(88,89,90,91)],w)
    cil(0,0,2.25,.6,.06,w,32);cabo((0,0,2.3),(0,0,3.35),.025,w);cabo((-.2,0,3.1),(.2,0,3.1),.025,w)
    for i in range(4):x=-.75+i*.5;cx(x,-2.35,0,.18,.18,.12,w);torno(x,-2.35,.12,[(.08,0),(.06,.4),(.07,.5),(.05,.6),(.01,.68)],M('#4b4a45',.4),12)
    return 6.0,1.0
def jk():
    w=M('#f5f5f1',.35);d=M('#77787a');f=lambda x:.42*math.sin(x*.42);P=[(x/10,f(x/10)) for x in range(-44,45)];V=[]
    for x,y in P:V+=[(x,y-.34,.46),(x,y+.34,.46),(x,y+.34,.55),(x,y-.34,.55)]
    obj(V,[(i*4+k,i*4+(k+1)%4,i*4+4+(k+1)%4,i*4+4+k) for i in range(len(P)-1) for k in range(4)],d)
    for e in(-.35,.35):trilha([(x,y+e,.58) for x,y in P],.035,w)
    trilha([(x,y,.56) for x,y in P[::4]],.018,M('#f0c419'))
    for c,s in((-2.35,1),(0,-1),(2.35,1)):
        Q=[]
        for i in range(25):
            t=i/24;x=c+(t-.5)*2.35;Q.append(Vector((x,f(c)+s*(t-.5)*1.7,.02+1.85*math.sin(t*math.pi)**.85)))
        trilha([tuple(q) for q in Q],.075,w)
        for i in range(4,21,2):
            q=Q[i]
            for e in(-.33,.33):cabo(tuple(q),(q.x,f(q.x)+e,.56),.009,M('#dddddd'))
        for x in(c-1.17,c+1.17):cil(x,f(x),-.02,.2,.48,w,16)
    [torno(q*4.35,f(q*4.35),-.02,[(.62,0),(.5,.3),(.3,.42),(.01,.46)],D('ruido','#4f7a35','#a08a63',2.4,3),24,f=lambda a,h:1+.12*math.sin(a*3)) for q in(1,-1)];return 10,.5
def museu():
    w=M('#f8f7f2',.35);cil(0,0,0,3.0,.03,M('#d5cebe'),64,ey=.85);cil(1.9,-1.5,.03,.55,.015,M('#3d8aa8',.05),32);torno(-.2,.2,.03,[(1.75,0),(1.72,.25),(1.6,.62),(1.35,1.02),(.95,1.38),(.5,1.6),(.01,1.68)],w,64)
    P=[]
    for i in range(33):a=-.75+i/32*2.0;P.append((-.2+2.45*math.cos(a-1.0),.2+2.45*math.sin(a-1.0)))
    V=[]
    for i,(x,y) in enumerate(P):
        d=Vector((x+.2,y-.2,0)).normalized();z=.62;V+=[(x-d.x*.16,y-d.y*.16,z),(x+d.x*.16,y+d.y*.16,z),(x+d.x*.16,y+d.y*.16,z+.1),(x-d.x*.16,y-d.y*.16,z+.1)]
    obj(V,[(i*4+k,i*4+(k+1)%4,i*4+4+(k+1)%4,i*4+4+k) for i in range(32) for k in range(4)]+[(0,1,2,3),(128,129,130,131)],w)
    for q in(P[0],P[-1]):cabo((q[0],q[1],.67),(-.2+(q[0]+.2)*.6,.2+(q[1]-.2)*.6,.67),.09,w)
    cx(-.2,-1.55,.03,.5,1.1,.06,M('#c9c1b0'));random.seed(1)
    for _ in range(14):cil(random.uniform(-2,2),random.uniform(-2.1,-1.6),.03,.025,.12,M(random.choice(('#d6552f','#2f64b0','#2c2c30','#e0b51f'))),8)
    return 6.6,.5
FASES={'rio':[pao,cristo,maracana,lapa],'saopaulo':[estaiada,masp,copan,altino],'nordeste':[jangadas,irmaos,farol,lacerda],'amazonia':[barco,vitoria,teatro,maloca],'brasilia':[jk,congresso,catedral,museu]}
def cena():
    c=bpy.context.scene;w=bpy.data.worlds.new('ceu');c.world=w;w.use_nodes=True;b=w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground');b.inputs[0].default_value=(.62,.76,1,1);b.inputs[1].default_value=.55
    l=bpy.data.lights.new('sol','SUN');l.energy=3.1;l.color=(1,.93,.8);l.angle=math.radians(1.5);o=bpy.data.objects.new('sol',l);c.collection.objects.link(o);o.rotation_euler=Vector((-5,-4,8)).to_track_quat('Z','Y').to_euler()
def main():
    c=bpy.context.scene;r=c.render
    for f,ms in FASES.items():
        for m in ms:
            if QUEM not in('todos',f,m.__name__):continue
            bpy.ops.wm.read_factory_settings(use_empty=True);_m.clear();c=bpy.context.scene;r=c.render;r.engine='CYCLES';c.cycles.samples=AM;c.cycles.use_denoising=True;r.film_transparent=True;r.resolution_x=r.resolution_y=PX;r.image_settings.color_mode='RGBA';c.view_settings.view_transform='Standard';c.view_settings.look='None';c.cycles.max_bounces=4
            esc,sobe=m();cena();p=cx(0,0,-.03,40,40,.02,M('#888888'));p.is_shadow_catcher=True
            k=bpy.data.cameras.new('cam');k.type='ORTHO';k.ortho_scale=esc;o=bpy.data.objects.new('cam',k);d=Vector((0,-math.sin(INC),math.cos(INC)));u=Vector((0,math.cos(INC),math.sin(INC)));o.location=d*20+u*sobe;o.rotation_euler=(INC,0,0);c.collection.objects.link(o);c.camera=o
            r.filepath=f'{OUT}/{f}-{m.__name__}.png';bpy.ops.render.render(write_still=True);print('MARCO',f,m.__name__,esc,sobe,flush=True)
if __name__=='__main__':main()
