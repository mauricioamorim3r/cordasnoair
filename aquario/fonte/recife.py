# Modela a rocha viva e os corais ramificados e grava ../arte/recife.bin
# uso: blender -b --python recife.py -- ../arte
import bpy, sys, json, math, random, struct, os
import numpy as np
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree
SAI=os.path.abspath(sys.argv[sys.argv.index('--')+1])
# unidade: decímetro. Blender (x,y,z) vira three.js (x,z,-y): z para cima, a frente do vidro em y=-2.75

def limpa():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def malha(nome,V,F):
    m=bpy.data.meshes.new(nome);m.from_pydata(V,[],F);m.update();o=bpy.data.objects.new(nome,m);bpy.context.scene.collection.objects.link(o);return o

def ico(sub):
    import bmesh
    b=bmesh.new();bmesh.ops.create_icosphere(b,subdivisions=sub,radius=1);b.verts.ensure_lookup_table()
    v=np.array([x.co[:] for x in b.verts]);f=[[q.index for q in x.verts] for x in b.faces];b.free();return v,f
ICO=ico(3)

def uniao(bolhas,voxel,nome):
    V=[];F=[];n=0;v0,f0=ICO
    for c,r in bolhas:
        v=v0*np.array(r)+np.array(c);V+=v.tolist();F+=[[i+n for i in f] for f in f0];n+=len(v)
    o=malha(nome,V,F);aplica(o,'REMESH',mode='VOXEL',voxel_size=voxel,use_smooth_shade=True);return o

def aplica(o,tipo,**k):
    m=o.modifiers.new('m',tipo)
    for a,b in k.items():setattr(m,a,b)
    d=bpy.context.evaluated_depsgraph_get();e=o.evaluated_get(d);nova=bpy.data.meshes.new_from_object(e);o.modifiers.clear();o.data=nova

def desloca(o,f):
    me=o.data;n=[v.normal.copy() for v in me.vertices]
    for v,k in zip(me.vertices,n):v.co+=k*f(v.co,k)
    me.update()

def reduz(o,alvo):
    me=o.data;me.calc_loop_triangles();t=len(me.loop_triangles)
    if t>alvo:aplica(o,'DECIMATE',ratio=alvo/t)

def dirs(n):
    g=math.pi*(3-math.sqrt(5));r=[]
    for i in range(n):
        z=1-(i+.5)/n;a=i*g;s=math.sqrt(1-z*z);r.append(Vector((s*math.cos(a),s*math.sin(a),z)))
    return r

def oclusao(o,arvore,alcance,n=40):
    D=dirs(n);s=[]
    for v in o.data.vertices:
        k=v.normal;q=k.to_track_quat('Z','Y');p=v.co+k*.012;h=0;w=0
        for d in D:
            r=q@d;c=d.z;w+=c;hit=arvore.ray_cast(p,r,alcance)
            if hit[0] is not None:h+=c*(1-hit[3]/alcance)**.6
        s.append(max(0,1-h/w))
    return np.array(s)

def exporta(o,extra,nome,partes,meta):
    me=o.data;me.calc_loop_triangles()
    P=np.array([v.co[:] for v in me.vertices],np.float32);N=np.array([v.normal[:] for v in me.vertices],np.float32)
    P=np.stack([P[:,0],P[:,2],-P[:,1]],1);N=np.stack([N[:,0],N[:,2],-N[:,1]],1)
    I=np.array([t.vertices[:] for t in me.loop_triangles],np.uint32).ravel()
    # ordem de primeira aparição: ajuda o cache da placa de vídeo
    _,p=np.unique(I,return_index=True);ordem=I[np.sort(p)];inv=np.zeros(len(P),np.uint32);inv[ordem]=np.arange(len(ordem));I=inv[I];P=P[ordem];N=N[ordem];extra=[e[ordem] for e in extra]
    a=P.min(0);b=P.max(0);q=np.round((P-a)/(b-a)*65535).astype(np.uint16);q=np.concatenate([q,np.zeros((len(q),1),np.uint16)],1)
    nn=np.concatenate([np.round(np.clip(N,-1,1)*127).astype(np.int8),np.zeros((len(N),1),np.int8)],1)
    ex=np.zeros((len(P),4),np.uint8)
    for i,e in enumerate(extra):ex[:,i]=np.round(np.clip(e,0,1)*255)
    blocos=[q.tobytes(),nn.tobytes(),ex.tobytes(),I.astype(np.uint16 if len(P)<65536 else np.uint32).tobytes()];pos=[]
    for x in blocos:
        x+=b'\0'*(-len(x)%4);pos.append(sum(map(len,partes)));partes.append(x)
    meta['malhas'][nome]=dict(n=len(P),i=len(I),u32=len(P)>=65536,min=a.tolist(),max=b.tolist(),pos=pos);print('MALHA',nome,len(P),len(I)//3)

# ---------- rocha ----------
def rocha():
    random.seed(11);B=[]
    def monte(cx,cy,alt,larg,prof,n):
        for i in range(n):
            t=(i/n);h=alt*t**.9;f=1-.62*t;a=random.uniform(0,6.283);r=random.random()**.5*f
            x=cx+math.cos(a)*r*larg;y=cy+math.sin(a)*r*prof;s=random.uniform(.42,.78)*(1.05-.35*t)
            B.append(((x,y,.35+h),(s*random.uniform(.9,1.45),s*random.uniform(.85,1.2),s*random.uniform(.6,.95))))
    monte(-3.0,.55,3.0,1.85,1.15,34);monte(3.15,.5,2.05,1.55,1.05,24)
    # ponte que forma a passagem entre as duas ilhas
    for i in range(9):
        t=i/8;x=-1.9+4.1*t;z=2.35+.55*math.sin(t*3.14)-.75*t;B.append(((x,.95+.12*math.sin(i*2.1),z),(.55,.5,.36+.08*math.sin(i*1.7))))
    # prateleiras para os corais
    for x,y,z,a,b,c in[(-3.9,-.45,2.35,.85,.65,.26),(-2.1,-.5,1.75,.8,.65,.26),(-3.0,-.2,3.35,.8,.62,.25),(2.5,-.45,1.5,.85,.62,.25),(3.9,-.25,1.9,.75,.6,.24),(3.1,.1,2.5,.75,.6,.25),(-4.5,-.7,1.1,.7,.6,.35),(4.3,-.75,.85,.7,.55,.35)]:B.append(((x,y,z),(a,b,c)))
    # soltas na areia
    for x,y,s in[(-.7,-1.0,.34),(.5,-1.35,.24),(-5.1,-1.3,.28),(1.35,-.95,.3),(5.2,-1.2,.3),(-1.4,-1.5,.2)]:B.append(((x,y,.42),(s*1.3,s,s*.8)))
    o=uniao(B,.05,'rocha')
    def f(p,n):
        g=noise.fractal(p*.95,1,2,4)*.2+noise.fractal(p*3.1+Vector((7,1,3)),.9,2.1,4)*.085
        d=noise.voronoi(p*1.75)[0];buraco=max(0,1-d[0]/.42)**1.6
        d2=noise.voronoi(p*5.2+Vector((3,9,1)))[0];poro=max(0,1-d2[0]/.38)**1.5
        return g-.17*buraco-.06*poro
    desloca(o,f);aplica(o,'REMESH',mode='VOXEL',voxel_size=.04,use_smooth_shade=True)
    desloca(o,lambda p,n:noise.fractal(p*8,.8,2.2,3)*.022-.03*max(0,1-noise.voronoi(p*9.5)[0][0]/.35))
    # nada abaixo do fundo
    import bmesh
    b=bmesh.new();b.from_mesh(o.data);bmesh.ops.delete(b,geom=[v for v in b.verts if v.co.z<.12],context='VERTS');b.to_mesh(o.data);b.free()
    reduz(o,86000);return o

# ---------- coral ramificado ----------
# cada ramo é um tubo com ponta arredondada, coberto de coralitos (os copinhos de onde saem os pólipos)
def acropora(nome,seed,niveis,abre,comp,raio,nb,plano=0.,bases=5):
    random.seed(seed);R=[]
    def ramo(p,d,r,l,k):
        n=max(5,int(l/.034));q=p.copy();C=[]
        for i in range(n+1):
            t=i/n;C.append((q.copy(),r*(1-.34*t)))
            d=(d+Vector((random.uniform(-1,1),random.uniform(-1,1),random.uniform(-.4,.9)))*.06+Vector((0,0,.05*(1-plano)+(.10*plano if k==niveis else 0)))).normalized();q=q+d*(l/n)
            if k<niveis and n*.25<i<n-1 and random.random()<nb/n:
                e=Vector((random.uniform(-1,1),random.uniform(-1,1),random.uniform(-.1,.6)*(1-plano)+plano*.3)).normalized();ramo(q,(d+e*abre).normalized(),max(.026,r*.74),l*random.uniform(.55,.85),k+1)
        R.append(C)
        if k<niveis:
            for _ in range(2):
                e=Vector((random.uniform(-1,1),random.uniform(-1,1),random.uniform(0,.5))).normalized();ramo(q,(d+e*abre*.8).normalized(),max(.026,r*.66),l*random.uniform(.6,.8),k+1)
    for a in range(bases):
        an=a*6.2832/bases+random.uniform(-.3,.3);ramo(Vector((0,0,-.04)),Vector((math.cos(an)*abre*.9,math.sin(an)*abre*.9,.8)).normalized(),raio,comp*random.uniform(.85,1.1),0)
    V=[];F=[];L=9
    def tubo(C,lados):
        n0=len(V);u=None
        for i,(c,r) in enumerate(C):
            d=(C[min(i+1,len(C)-1)][0]-C[max(i-1,0)][0]).normalized()
            u=(d.orthogonal() if u is None else u-d*u.dot(d)).normalized();w=d.cross(u)
            for j in range(lados):
                g=j*6.2832/lados;V.append(c+(u*math.cos(g)+w*math.sin(g))*r)
            if i:
                for j in range(lados):
                    a=n0+(i-1)*lados+j;b=n0+(i-1)*lados+(j+1)%lados;F.append([a,b,b+lados,a+lados])
        V.append(C[-1][0]+d*C[-1][1]*.35);m=len(V)-1;e=n0+(len(C)-1)*lados
        for j in range(lados):F.append([e+j,e+(j+1)%lados,m])
    pontas=[]
    for C in R:
        d=(C[-1][0]-C[-2][0]).normalized();c,r=C[-1];pontas.append(c+d*r)
        tubo(C+[(c+d*r*.55,r*.86),(c+d*r*.95,r*.52)],L)
        for i in range(1,len(C)):
            p,r=C[i];d=(C[i][0]-C[i-1][0]).normalized();u=d.orthogonal().normalized();w=d.cross(u);m=5 if r>.045 else 4
            for j in range(m):
                g=(j+.5*(i%2)+random.uniform(-.2,.2))*6.2832/m;x=u*math.cos(g)+w*math.sin(g);b=p+x*r*.86+d*random.uniform(-.01,.01);z=(x+d*.85).normalized();h=random.uniform(.020,.034)
                tubo([(b,.0125),(b+z*h,.0105)],5)
    o=malha(nome,[tuple(v) for v in V],F)
    for g in o.data.polygons:g.use_smooth=True
    from mathutils.kdtree import KDTree
    kd=KDTree(len(pontas))
    for i,p in enumerate(pontas):kd.insert(p,i)
    kd.balance();return o,np.array([max(0,1-kd.find(v.co)[2]/.13) for v in o.data.vertices])

limpa();partes=[];meta=dict(malhas={},lugares=[])
r=rocha();arv=BVHTree.FromObject(r,bpy.context.evaluated_depsgraph_get());exporta(r,[oclusao(r,arv,1.3)],'rocha',partes,meta)
# lugares onde um coral pode ser fixado: [x, frente(-y)]
for x,y in[(-3.0,-.35),(-3.95,-.6),(-2.1,-.65),(3.1,-.1),(2.45,-.6),(3.95,-.4),(-4.5,-.9),(4.3,-.9),(.1,.75),(-1.15,.55),(-3.4,.7),(1.4,.8),(-2.45,.35),(3.6,.6)]:
    h=arv.ray_cast(Vector((x,y,6)),Vector((0,0,-1)))
    if h[0]:
        ns=Vector((0,0,0))
        for dx,dy in[(0,0),(.15,0),(-.15,0),(0,.15),(0,-.15)]:
            g=arv.ray_cast(Vector((x+dx,y+dy,6)),Vector((0,0,-1)))
            if g[0]:ns+=g[1]
        ns=(ns.normalized()+Vector((0,-.15,.8))).normalized();p=h[0];meta['lugares'].append([round(q,3) for q in(p.x,p.z,-p.y,ns.x,ns.z,-ns.y)])
# mapa de altura visto de cima e da frente, para os peixes desviarem da rocha
nx,ny,nz=60,30,28;G=np.zeros((ny,nz,nx),np.uint8)
for i in range(nx):
    for k in range(nz):
        x=-6+12*(i+.5)/nx;yb=-2.75+5.5*(k+.5)/nz;o=Vector((x,yb,7));H=[]
        while True:
            h=arv.ray_cast(o,Vector((0,0,-1)))
            if h[0] is None:break
            H.append((h[0].z,h[1].z));o=h[0]-Vector((0,0,.004))
            if len(H)>30:break
        for j in range(ny):
            y=6*(j+.5)/ny;c=0
            for z,nz_ in H:
                if z>y:c+=1 if nz_>0 else -1
            G[j,nz-1-k,i]=1 if c>0 else 0
partes.append(G.tobytes()+b'\0'*(-G.size%4));meta['grade']=dict(pos=sum(map(len,partes[:-1])),d=[nx,ny,nz])
for nome,a in[('acropora',(5,2,.62,.40,.066,2.4,0.,6)),('mesa',(9,2,1.0,.36,.05,3.0,.75,8))]:
    o,t=acropora(nome,*a);av=BVHTree.FromObject(o,bpy.context.evaluated_depsgraph_get());exporta(o,[oclusao(o,av,.45,28),t],nome,partes,meta)
j=json.dumps(meta).encode();j+=b' '*(-len(j)%4)
open(SAI+'/recife.bin','wb').write(struct.pack('<I',len(j))+j+b''.join(partes));print('BYTES',4+len(j)+sum(map(len,partes)),len(meta['lugares']),G.mean())
