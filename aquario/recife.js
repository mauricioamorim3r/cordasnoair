// Rocha viva, areia e corais.
import * as THREE from 'three';
import {molha,U,TQ,RUIDO} from './agua.js';
const u=v=>({value:v}),V=(x,y,z)=>new THREE.Vector3(x,y,z),lim=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
let sem=3;const az=()=>(sem=(sem*16807)%2147483647)/2147483647;

export async function carrega(url){const b=await(await fetch(url)).arrayBuffer(),n=new DataView(b).getUint32(0,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),o=4+n,malhas={};
  for(const[k,m]of Object.entries(j.malhas)){const g=new THREE.BufferGeometry(),q=new Uint16Array(b,o+m.pos[0],m.n*4),p=new Float32Array(m.n*3);for(let i=0;i<m.n;i++)for(let c=0;c<3;c++)p[i*3+c]=m.min[c]+(m.max[c]-m.min[c])*q[i*4+c]/65535;
    g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(b,o+m.pos[1],m.n*4),4,true));g.setAttribute('ex',new THREE.BufferAttribute(new Uint8Array(b,o+m.pos[2],m.n*4),4,true));
    g.setIndex(new THREE.BufferAttribute(m.u32?new Uint32Array(b,o+m.pos[3],m.i):new Uint16Array(b,o+m.pos[3],m.i),1));g.computeBoundingSphere();g.computeBoundingBox();malhas[k]=g}
  return{malhas,lugares:j.lugares,grade:{d:j.grade.d,v:new Uint8Array(b,o+j.grade.pos,j.grade.d[0]*j.grade.d[1]*j.grade.d[2])}}}

export class Relevo{ // altura da rocha vista de cima, com distância até ela para os peixes desviarem
  constructor(g,grade){const W=this.W=300,D=this.D=138,h=this.h=new Float32Array(W*D),p=g.attributes.position.array,I=g.index.array;
    for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,X=i=>(p[i]+6)/12*W,Z=i=>(p[i+2]+2.75)/5.5*D,ax=X(a),bx=X(b),cx=X(c),az=Z(a),bz=Z(b),cz=Z(c),den=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(Math.abs(den)<1e-6)continue;
      for(let j=Math.max(0,Math.ceil(Math.min(az,bz,cz)));j<=Math.min(D-1,Math.max(az,bz,cz));j++)for(let i=Math.max(0,Math.ceil(Math.min(ax,bx,cx)));i<=Math.min(W-1,Math.max(ax,bx,cx));i++){const l=((bz-cz)*(i-cx)+(cx-bx)*(j-cz))/den,m=((cz-az)*(i-cx)+(ax-cx)*(j-cz))/den;if(l<-.01||m<-.01||l+m>1.01)continue;const y=l*p[a+1]+m*p[b+1]+(1-l-m)*p[c+1];if(y>h[j*W+i])h[j*W+i]=y}}
    const[nx,ny,nz]=this.d=grade.d,N=nx*ny*nz,d=this.dist=new Float32Array(N).fill(99),passo=[12/nx,6/ny,5.5/nz];let f=[];for(let i=0;i<N;i++)if(grade.v[i]){d[i]=0;f.push(i)}
    // distância aproximada em decímetros, por ondas a partir da rocha
    for(let r=0;r<14&&f.length;r++){const n=[];for(const i of f){const x=i%nx,z=(i/nx|0)%nz,y=i/(nx*nz)|0;for(const[a,b,c,k]of[[1,0,0,0],[-1,0,0,0],[0,1,0,1],[0,-1,0,1],[0,0,1,2],[0,0,-1,2]]){const X=x+a,Y=y+b,Z=z+c;if(X<0||Y<0||Z<0||X>=nx||Y>=ny||Z>=nz)continue;const q=(Y*nz+Z)*nx+X,v=d[i]+passo[k];if(v<d[q]-1e-4){d[q]=v;n.push(q)}}}f=n}}
  topo(x,z){const i=Math.round((x+6)/12*this.W),j=Math.round((z+2.75)/5.5*this.D);return i<0||j<0||i>=this.W||j>=this.D?0:this.h[j*this.W+i]}
  longe(x,y,z){const[a,b,c]=this.d,X=lim((x+6)/12*a-.5,0,a-1.001),Y=lim(y/6*b-.5,0,b-1.001),Z=lim((z+2.75)/5.5*c-.5,0,c-1.001),i=X|0,j=Y|0,k=Z|0,f=X-i,g=Y-j,h=Z-k,q=(p,o,r)=>this.dist[((j+o)*c+k+r)*a+i+p];const m=(p,r)=>(q(0,p,r)*(1-f)+q(1,p,r)*f);return(m(0,0)*(1-g)+m(1,0)*g)*(1-h)+(m(0,1)*(1-g)+m(1,1)*g)*h}
}
export const nivelAreia=(x,z)=>.36+.07*Math.sin(x*.9+1)*Math.cos(z*1.1)+.035*Math.sin(x*2.7+z*1.9)+.05*lim(-z/2.75);

export const TOQUE=`uniform float uSaude,uCor,uExt,uFluo;`;
// cor do coral vivo: branqueia sem alga simbiótica e escurece quando adoece
const VIVO=`{vec3 c=diffuseColor.rgb;float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(.86,.84,.8)*(.55+l*.7),c,smoothstep(0.,.9,uCor));c=mix(mix(vec3(l),vec3(.32,.29,.22),.6)*.8,c,smoothstep(.0,.6,uSaude));diffuseColor.rgb=c;}`;
const BRILHO=`{float f=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.);totalEmissiveRadiance+=diffuseColor.rgb*diffuseColor.rgb*uAzul*uFluo*(.35+f)*uCor*uSaude;}`;

export function rocha(g,tex){const m=molha(new THREE.MeshStandardMaterial({roughness:.93}),'rocha',{u:{tR:u(tex.rocha)},vc:'attribute vec4 ex;varying float vAo;varying vec3 vO,vN;\n',v:'vAo=ex.x;vO=position;vN=normal.xyz;',fc:'uniform sampler2D tR;varying float vAo;varying vec3 vO,vN;float gH;float alt(vec3 p,vec3 n){return dot(tri(tR,p*.62,n).rgb,vec3(.2))+dot(tri(tR,p*2.3+.4,n).rgb,vec3(.133));}\n',
    cor:`{vec3 n=normalize(vN);vec3 a=tri(tR,vO*.62,n).rgb,b=tri(tR,vO*2.3+.4,n).rgb;vec3 c=a*(.42+b*1.25);float roxo=smoothstep(.0,.13,(a.r+a.b)*.5-a.g);gH=dot(a,vec3(.33))*.6+dot(b,vec3(.33))*.4;
      vec3 nua=vec3(.62,.57,.48)*(.35+gH*1.5);float manchas=smoothstep(.62,.3,fb(vO*1.1)+.25*(1.-uCoralina));c=mix(nua,c,smoothstep(0.,1.,uCoralina*1.1)*mix(manchas,1.,uCoralina));c=mix(c,c*vec3(1.12,.8,1.08),roxo*.5*uCoralina);
      float topo=n.y*.5+.5,mt=fb(vO*2.6+9.),al=smoothstep(.75-uAlga*1.15,.95-uAlga*.9,mt*.75+topo*.3);vec3 fio=mix(vec3(.10,.16,.03),vec3(.24,.30,.07),rd(vO*vec3(38.,9.,38.)));c=mix(c,fio*(.6+gH),al*step(.004,uAlga));gH+=al*rd(vO*vec3(30.,8.,30.))*.6*step(.004,uAlga);
      diffuseColor.rgb=c*(.38+.62*vAo);}`,nor:'{vec3 n=normalize(vN),a=dFdx(vO),b=dFdy(vO);float s=max(1.,.011/max(1e-6,length(a)+length(b))),h=alt(vO,n);normal=relevoP(normal,h,h+(alt(vO+a*s,n)-h)/s,h+(alt(vO+b*s,n)-h)/s,.075);}',ao:'vAo*vAo'});
  const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;return o}

export function areia(rel,tex){const nx=220,nz=100,g=new THREE.PlaneGeometry(12,5.5,nx,nz);g.rotateX(-Math.PI/2);const p=g.attributes.position,ao=new Float32Array(p.count);
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,nivelAreia(x,z));let s=0,n=0;for(let a=0;a<8;a++)for(const r of[.12,.3,.6]){const h=rel.topo(x+Math.cos(a*.785)*r,z+Math.sin(a*.785)*r);s+=lim((h-.35)/(r*1.6));n++}ao[i]=1-.8*s/n}
  g.computeVertexNormals();g.setAttribute('ao',new THREE.BufferAttribute(ao,1));
  const cor=`{vec2 q=vO.xz/1.35;vec3 a=texture2D(tA,q+vO.y*vec2(.3,.7)).rgb,b=texture2D(tA,q*.31+.2).rgb;vec3 c=a*(.55+.55*b);gH=dot(a,vec3(.33));float s=smoothstep(.95-uDet*.8,1.02-uDet*.45,fb(vec3(vO.x*1.4,3.,vO.z*1.9))*1.25+.25*(1.-vAo));c=mix(c,vec3(.17,.12,.07)*(.5+gH),s*step(.01,uDet)*.85);c=mix(c,c*vec3(.62,.72,.38),smoothstep(.45,.75,fb(vO*2.2))*min(1.,uAlga*1.4));diffuseColor.rgb=c*(.35+.65*vAo);}`;
  const m=molha(new THREE.MeshStandardMaterial({roughness:.95}),'areia',{u:{tA:u(tex.areia)},vc:'attribute float ao;varying float vAo;varying vec3 vO;\n',v:'vAo=ao;vO=position;',fc:'uniform sampler2D tA;varying float vAo;varying vec3 vO;float gH;\n',cor,nor:'{vec3 da=dFdx(vO),db=dFdy(vO);float s=max(1.,.009/max(1e-6,length(da)+length(db)));vec3 a=vO+da*s,b=vO+db*s;normal=relevoP(normal,gH,gH+(dot(texture2D(tA,a.xz/1.35+a.y*vec2(.3,.7)).rgb,vec3(.33))-gH)/s,gH+(dot(texture2D(tA,b.xz/1.35+b.y*vec2(.3,.7)).rgb,vec3(.33))-gH)/s,.035);}',ao:'vAo'});
  const G=new THREE.Group(),o=new THREE.Mesh(g,m);o.receiveShadow=true;G.add(o);
  // corte da areia encostado no vidro da frente
  const f=new THREE.PlaneGeometry(12,1,nx,1),q=f.attributes.position,a2=new Float32Array(q.count);for(let i=0;i<q.count;i++){const x=q.getX(i);q.setY(i,q.getY(i)>0?nivelAreia(x,2.75):0);q.setZ(i,2.748);a2[i]=q.getY(i)>0?1:.55}f.setAttribute('ao',new THREE.BufferAttribute(a2,1));
  const mf=molha(new THREE.MeshStandardMaterial({roughness:1}),'corte',{u:{tA:u(tex.areia)},vc:'attribute float ao;varying float vAo;varying vec3 vO;\n',v:'vAo=ao;vO=position;',fc:'uniform sampler2D tA;varying float vAo;varying vec3 vO;float gH;\n',cor:'{vec3 a=texture2D(tA,vO.xy/.9).rgb;diffuseColor.rgb=a*a*(.3+.5*vAo)*mix(vec3(1.),vec3(.7,.62,.45),smoothstep(.3,.0,vO.y)*.6);}'});
  G.add(new THREE.Mesh(f,mf));return G}

// ---------- corais ----------
const comum=()=>({uSaude:u(1),uCor:u(1),uExt:u(1),uFluo:u(.6)});
function ramificado(g,t){const c=comum(),pal=t.pal,m=molha(new THREE.MeshStandardMaterial({roughness:.62}),'ramo',{u:{...c,cA:u(new THREE.Color(pal[0])),cB:u(new THREE.Color(pal[1]))},vc:'attribute vec4 ex;varying vec4 vE;varying vec3 vO;\n',v:'vE=ex;vO=position;',fc:TOQUE+'uniform vec3 cA,cB;varying vec4 vE;varying vec3 vO;float gH;float alt(vec3 p){return smoothstep(.35,.8,rd(p*62.));}\n',
    cor:`{float p=rd(vO*62.),q=smoothstep(.35,.8,p);gH=q;vec3 c=mix(cA*(.62+.5*q),cB,pow(max(0.,vE.y),1.5));c+=cB*q*.18*uExt;diffuseColor.rgb=c*(.3+.7*vE.x);}`+VIVO,nor:'normal=relevoP(normal,gH,alt(vO+dFdx(vO)),alt(vO+dFdy(vO)),.014);',bri:BRILHO,ao:'vE.x'});
  const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;return{o,u:c}}

function placas(tex){const P=[],N=[],I=[],E=[],na=110,nr=16;let base=0;
  for(const[y0,r0,giro,cx,cz]of[[.05,.82,0,0,0],[.26,.62,1.9,.12,-.1],[.44,.42,3.7,-.05,-.06]])for(const lado of[1,-1]){for(let j=0;j<=nr;j++)for(let i=0;i<=na;i++){const t=j/nr,a=i/na*6.2832,on=1+.13*Math.sin(a*3+giro)+.07*Math.sin(a*7+giro*2),r=(.07+t*r0)*on,y=y0+.3*t*t*r0+.045*Math.sin(a*5+giro+t*3)*t+(lado>0?0:-.028*(1-t*.75));P.push(cx+Math.cos(a+giro)*r,y,cz+Math.sin(a+giro)*r);E.push(t,lado)}
      for(let j=0;j<nr;j++)for(let i=0;i<na;i++){const a=base+j*(na+1)+i,b=a+1,c=a+na+1,d=c+1;lado>0?I.push(a,b,c,b,d,c):I.push(a,c,b,b,c,d)}base+=(nr+1)*(na+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('ex',new THREE.Float32BufferAttribute(E,2));g.setIndex(I);g.computeVertexNormals();
  const c=comum(),m=molha(new THREE.MeshStandardMaterial({roughness:.7,side:THREE.DoubleSide}),'placa',{u:{...c,tM:u(tex.montipora)},vc:'attribute vec2 ex;varying vec2 vE;varying vec3 vO;\n',v:'vE=ex;vO=position;',fc:TOQUE+'uniform sampler2D tM;varying vec2 vE;varying vec3 vO;float gH;\n',
    cor:`{vec3 a=texture2D(tM,vO.xz*1.15).rgb;gH=a.g*2.;vec3 c=a*vec3(.8,.62,.7);c=mix(c,vec3(.95,.72,.62),smoothstep(.93,1.,vE.x)*.85);c*=.45+.55*smoothstep(0.,.5,vE.x);if(vE.y<0.)c*=.45;diffuseColor.rgb=c;}`+VIVO,nor:'normal=relevoP(normal,gH,texture2D(tM,(vO+dFdx(vO)).xz*1.15).g*2.,texture2D(tM,(vO+dFdy(vO)).xz*1.15).g*2.,.012);',bri:BRILHO,ao:'(.35+.65*smoothstep(0.,.6,vE.x))'});
  const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;return{o,u:c}}

function cupula(tex){const g=new THREE.SphereGeometry(.55,96,48,0,6.2832,0,1.9),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.07*Math.sin(x*5+1)*Math.cos(z*4.3)+.05*Math.sin(y*6+x*3);p.setXYZ(i,x*k*1.15,y*k*.72,z*k)}g.computeVertexNormals();
  const c=comum(),m=molha(new THREE.MeshStandardMaterial({roughness:.45}),'cerebro',{u:{...c,tC:u(tex.cerebro)},vc:'varying vec3 vO,vN;\n',v:'vO=position;vN=normal;',fc:TOQUE+'uniform sampler2D tC;varying vec3 vO,vN;float gH;\n',cor:`{vec3 n=normalize(vN);vec3 a=tri(tC,vO*1.15+.3,n).rgb;gH=a.g;vec3 c=mix(a*vec3(.55,.75,.9),a*vec3(.75,1.,.62),smoothstep(.2,.6,a.g));diffuseColor.rgb=c*(.4+.6*smoothstep(-.1,.35,vO.y));}`+VIVO,nor:'{vec3 n=normalize(vN);normal=relevoP(normal,gH,tri(tC,(vO+dFdx(vO))*1.15+.3,n).g,tri(tC,(vO+dFdy(vO))*1.15+.3,n).g,.05);}',bri:BRILHO,ao:'smoothstep(-.15,.4,vO.y)'});
  const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;return{o,u:c}}

// tentáculos: tubo com base e direção por instância; balança com a corrente e recolhe ao toque
function tentaculos(L,perfil,pal,fluo,cel){const seg=cel?10:20,lados=cel?7:12,g=new THREE.InstancedBufferGeometry(),b=new THREE.CylinderGeometry(1,1,1,lados,seg,false);b.translate(0,.5,0);{const p=b.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setY(i,1-Math.pow(1-y,1.7))}}g.index=b.index;g.setAttribute('position',b.attributes.position);g.setAttribute('normal',b.attributes.normal);
  const B=[],D=[],R=[];for(const t of L){B.push(...t.b);D.push(...t.d);R.push(t.l,t.r,az()*6.283,az())}g.setAttribute('iB',new THREE.InstancedBufferAttribute(new Float32Array(B),3));g.setAttribute('iD',new THREE.InstancedBufferAttribute(new Float32Array(D),3));g.setAttribute('iR',new THREE.InstancedBufferAttribute(new Float32Array(R),4));g.instanceCount=L.length;
  const c=comum();c.uFluo.value=fluo;const raio=perfil==='bolha'?'(.62-.2*h+1.5*exp(-pow((h-.87)/.10,2.)))*sqrt(max(0.,1.-pow(max(0.,h-.88)/.12,2.)))':perfil==='tocha'?'(.72-.28*h+.75*smoothstep(.86,.93,h))*sqrt(max(0.,1.-pow(max(0.,h-.93)/.07,2.)))':'(1.-.55*h)*(1.-smoothstep(.93,1.,h)*.6)';
  const m=molha(new THREE.MeshStandardMaterial({roughness:.32,side:THREE.FrontSide}),'tent-'+perfil,{u:{...c,cA:u(new THREE.Color(pal[0])),cB:u(new THREE.Color(pal[1]))},vc:TOQUE+'attribute vec3 iB,iD;attribute vec4 iR;varying float vH,vS;varying vec3 vNb;mat3 base(vec3 d){vec3 a=normalize(cross(d,abs(d.y)<.95?vec3(0.,1.,0.):vec3(1.,0.,0.)));return mat3(a,d,cross(a,d));}float perf(float h){return '+raio+';}\n',
    vn:'mat3 M=base(iD);{float h=position.y,g=(perf(min(1.,h+.012))-perf(max(0.,h-.012)))/(min(1.,h+.012)-max(0.,h-.012))*iR.y/iR.x;vec2 q=normalize(position.xz+1e-5);objectNormal=M*(h>.985?vec3(q.x*.3,1.,q.y*.3):normalize(vec3(q.x,-clamp(g,-6.,6.),q.y)));}',
    v:`float h=position.y,e=mix(.22,1.,uExt*(.85+.15*sin(uT*.23+iR.z))),r=iR.y*perf(h)*mix(1.35,1.,uExt);vH=h;vS=iR.w;vec3 w=(modelMatrix*vec4(iB,1.)).xyz;
      transformed=iB+M*vec3(position.x*r,h*iR.x*e,position.z*r);float a=uT*1.15-w.x*.9+iR.z*.7,k=h*h*iR.x*e;vec3 c=uCorrente;
      vec3 s=c*(.55+.5*sin(a))+vec3(sin(uT*.8+iR.z*2.),0.,cos(uT*.67+iR.z*3.))*(.14+.12*length(c));vec3 dm=w-uMao.xyz;s+=uMao.w*vec3(dm.xy,0.)/(.3+dot(dm.xy,dm.xy))*.35;transformed+=s*k*.62;transformed.y-=dot(s,s)*k*.12;`,
    fc:TOQUE+'uniform vec3 cA,cB;varying float vH,vS;\n',cor:`{float t=${perfil==='tocha'?'smoothstep(.86,.95,vH)':perfil==='bolha'?'smoothstep(.45,.95,vH)':'vH'};vec3 c=mix(cA*(.35+.75*vH),cB,t);c*=.8+.4*vS;diffuseColor.rgb=c;}`+VIVO,
    bri:`{float f=pow(1.-abs(dot(normalize(vViewPosition),normal)),1.6);totalEmissiveRadiance+=diffuseColor.rgb*uAzul*uFluo*(.3+f)*uCor*uSaude;}`,ao:'(.25+.75*vH)'});
  const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.receiveShadow=true;return{o,u:c}}
const fib=(i,n)=>{const z=1-(i+.5)/n,a=i*2.39996,s=Math.sqrt(1-z*z);return[s*Math.cos(a),z,s*Math.sin(a)]};
function pedra(r,h){const g=new THREE.CylinderGeometry(r*.92,r*.7,h,28,6),p=g.attributes.position;for(let i=0;i<p.count;i++){const k=1+.12*Math.sin(p.getX(i)*21)*Math.cos(p.getZ(i)*19+p.getY(i)*9);p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k)}g.computeVertexNormals();const o=new THREE.Mesh(g,molha(new THREE.MeshStandardMaterial({color:'#5b4a3c',roughness:.95}),'pedra',{fc:'float gH;\n',cor:'gH=fb(vMundo*9.);diffuseColor.rgb*=.4+gH*1.1;',nor:'normal=relevoP(normal,gH,fb((vMundo+dFdx(vMundo))*9.),fb((vMundo+dFdy(vMundo))*9.),.05);'}));o.position.y=-h/2+.02;o.castShadow=o.receiveShadow=true;return o}

function tocha(cel){const G=new THREE.Group(),L=[],us=[];for(const[x,z,r,y]of[[0,0,.27,.16],[.42,.1,.2,.05],[-.38,.16,.22,.07],[.05,-.4,.2,.1]]){const p=pedra(r,.34);p.position.set(x,y-.17,z);G.add(p);const n=Math.round((cel?55:100)*r/.27);for(let i=0;i<n;i++){const k=Math.sqrt((i+.5)/n),a=i*2.39996,d=V(Math.cos(a)*k*1.15,1.05-.55*k,Math.sin(a)*k*1.15).normalize();L.push({b:[x+Math.cos(a)*k*r*.85,y-.02*k,z+Math.sin(a)*k*r*.85],d:[d.x,d.y,d.z],l:.5+az()*.22,r:.0215})}}
  const t=tentaculos(L,'tocha',['#5c6b2a','#8dffb0'],.55,cel);G.add(t.o);us.push(t.u);return{o:G,u:t.u}}
function anemona(cel){const n=cel?120:260,L=[];for(let i=0;i<n;i++){const k=Math.sqrt((i+.5)/n),a=i*2.39996,d=V(Math.cos(a)*k*1.35,1.05-.72*k,Math.sin(a)*k*1.35).normalize();L.push({b:[Math.cos(a)*k*.42,.12+.07*k*k,Math.sin(a)*k*.42],d:[d.x,d.y,d.z],l:.40+az()*.26,r:.026})}
  const G=new THREE.Group(),t=tentaculos(L,'bolha',['#5f5532','#ff9c88'],.5,cel),p=pedra(.33,.4);p.material=p.material.clone();molha(p.material,'pe',{fc:'float gH;\n',cor:'gH=fb(vMundo*6.);diffuseColor.rgb=vec3(.45,.16,.12)*(.5+gH);'});p.position.y=-.16;const di=new THREE.Mesh(new THREE.SphereGeometry(.44,40,12,0,6.2832,0,1.6).scale(1,.34,1),p.material);di.position.y=.03;di.receiveShadow=true;G.add(p,di,t.o);for(const c of G.children){c.position.y-=.14;c.position.z-=.14};return{o:G,u:t.u}}
function couro(cel){const g=new THREE.SphereGeometry(.6,90,30,0,6.2832,0,1.75),p=g.attributes.position;const f=(a,k)=>{const s=.1*Math.sin(a*5+.6)+.06*Math.sin(a*9);return[(.6+s*k*.8)*k,.42+.13*Math.cos(k*1.6)+s*k*k*1.1-.22*Math.max(0,k-.85)*4]};
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),fi=Math.acos(lim(y/.6,-1,1))/1.75;const[r,h]=f(a,Math.min(1,fi*1.18)),dob=fi>.85?(fi-.85)/.15:0;p.setXYZ(i,Math.cos(a)*r*(1-dob*.35),h-dob*.06,Math.sin(a)*r*(1-dob*.35))}g.computeVertexNormals();
  const c=comum();c.uFluo.value=.18;const m=molha(new THREE.MeshStandardMaterial({roughness:.75}),'couro',{u:c,fc:TOQUE+'float gH;\n',cor:'gH=rd(vMundo*30.);diffuseColor.rgb=vec3(.52,.42,.27)*(.72+.3*gH);'+VIVO,nor:'normal=relevoP(normal,gH,rd((vMundo+dFdx(vMundo))*30.),rd((vMundo+dFdy(vMundo))*30.),.008);',bri:BRILHO});const cap=new THREE.Mesh(g,m);cap.castShadow=cap.receiveShadow=true;
  const n=cel?320:760,L=[];for(let i=0;i<n;i++){const k=Math.sqrt((i+.5)/n)*.98,a=i*2.39996,[r,h]=f(a,k);L.push({b:[Math.cos(a)*r,h-.005,Math.sin(a)*r],d:(()=>{const d=V(Math.cos(a)*k*.7,1,Math.sin(a)*k*.7).normalize();return[d.x,d.y,d.z]})(),l:.075+az()*.05,r:.0085})}
  const t=tentaculos(L,'fino',['#8b7446','#e9dcae'],.2,cel);t.u.uSaude=c.uSaude;const pe=new THREE.Mesh(new THREE.CylinderGeometry(.36,.3,.5,30,4,true),m);pe.position.y=.2;pe.castShadow=true;const G=new THREE.Group();G.add(pe,cap,t.o);return{o:G,u:c,u2:t.u}}

function zoas(tex,rel,lug,semente,cel){sem=semente*97+5;const n=cel?46:78,g=new THREE.CircleGeometry(1,28);const p=g.attributes.position;{const r=new THREE.RingGeometry(.001,1,30,5);g.copy(r)}const q=g.attributes.position;for(let i=0;i<q.count;i++){const r=Math.hypot(q.getX(i),q.getY(i));q.setZ(i,.22*r*r-.16*Math.max(0,r-.75)*4)}g.computeVertexNormals();g.rotateX(-Math.PI/2);
  const c=comum();c.uFluo.value=.75;const tipos=[[0,3,6],[1,7,4],[2,5,8]][semente%3],qual=new Float32Array(n*2),m=molha(new THREE.MeshStandardMaterial({roughness:.5,side:THREE.DoubleSide,alphaTest:.35}),'zoa',{u:{...c,tZ:u(tex.zoa)},vc:TOQUE+'attribute vec2 qual;varying vec2 vQ;varying vec2 vP;\n',v:'vQ=qual;vP=position.xz;{float r=length(position.xz);transformed.xz*=mix(.34,1.,uExt);transformed.y+=(1.-uExt)*r*.8+sin(uT*1.3+qual.y*9.+position.x*2.)*.05*r;}',fc:TOQUE+'uniform sampler2D tZ;varying vec2 vQ,vP;\n',
    cor:`{vec2 c=vec2(mod(vQ.x,3.),floor(vQ.x/3.));vec2 k=vec2(.18+c.x*.3125,1.-(.193+c.y*.311));vec4 t=texture2D(tZ,k+vP*vec2(.143,-.143));float l=max(t.r,max(t.g,t.b));diffuseColor=vec4(t.rgb*t.rgb*.85+t.rgb*.1,smoothstep(.06,.24,l));}`+VIVO,bri:BRILHO});
  const o=new THREE.InstancedMesh(g,m,n),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),cima=V(0,1,0);let k=0;const feitos=[];for(let t=0;t<n*14&&k<n;t++){const a=az()*6.283,r=Math.sqrt(az())*.72,x=lug[0]+Math.cos(a)*r,z=lug[2]+Math.sin(a)*r*.85,y=rel.topo(x,z);if(Math.abs(y-lug[1])>.42||y<.4)continue;const e=.062+az()*.034;if(feitos.some(f=>Math.hypot(f[0]-x,f[1]-y,f[2]-z)<(f[3]+e)*.88))continue;feitos.push([x,y,z,e]);
      const nn=V(rel.topo(x-.05,z)-rel.topo(x+.05,z),.13,rel.topo(x,z-.05)-rel.topo(x,z+.05)).normalize().lerp(V(0,.8,.55),.5).normalize();Q.setFromUnitVectors(cima,nn);M.compose(V(x-lug[0],y-lug[1]+.035,z-lug[2]),Q,V(e,e,e));o.setMatrixAt(k,M);qual[k*2]=tipos[Math.min(2,Math.floor((Math.sin(x*3.1+semente)+1)*1.5))];qual[k*2+1]=az();k++}
  o.count=k;g.setAttribute('qual',new THREE.InstancedBufferAttribute(qual,2));o.receiveShadow=true;o.frustumCulled=false;return{o,u:c}}

export class Recife{
  constructor(cena,dados,tex,cel){this.G=new THREE.Group();this.dados=dados;this.tex=tex;this.cel=cel;this.rel=new Relevo(dados.malhas.rocha,dados.grade);this.mapa=new Map;this.toques=new Map;cena.add(this.G);this.G.add(rocha(dados.malhas.rocha,tex),areia(this.rel,tex))}
  lugar(i){return this.dados.lugares[i]}
  faz(c){const l=this.lugar(c.lugar),m=this.dados.malhas,cel=this.cel;let r;switch(c.esp){
      case'acropora':r=ramificado(m.acropora,{pal:c.id%2?['#5a3fa8','#c9b4ff']:['#2f7d6d','#a8ffd8']});r.o.scale.setScalar(.95);break;case'mesa':r=ramificado(m.mesa,{pal:c.id%2?['#3c6fae','#bfe6ff']:['#a8437c','#ffc2e4']});r.o.scale.set(.8,.8,.8);break;
      case'montipora':r=placas(this.tex);break;case'cerebro':r=cupula(this.tex);break;case'tocha':r=tocha(cel);break;case'couro':r=couro(cel);break;case'anemona':r=anemona(cel);break;case'zoantideo':r=zoas(this.tex,this.rel,l,c.lugar+c.id,cel);break}
    const w=new THREE.Group();w.position.set(l[0],l[1]-(c.esp==='zoantideo'?0:.05),l[2]);if(c.esp!=='zoantideo'){const n=V(l[3],l[4],l[5]);w.quaternion.setFromUnitVectors(V(0,1,0),n.lerp(V(0,1,0),.35).normalize());r.o.rotation.y=c.id*1.7}w.add(r.o);w.userData=r;this.G.add(w);return w}
  passo(e,dt,noite){const vivos=new Set;for(const c of e.corais){vivos.add(c.id);let w=this.mapa.get(c.id);if(!w){w=this.faz(c);this.mapa.set(c.id,w)}const q=w.userData,s=(c.esp==='zoantideo'?1:.62+.5*c.tam);w.scale.setScalar(s);
      const lpsNoite=c.esp==='cerebro',toque=Math.max(0,1-(performance.now()/1000-(this.toques.get(c.id)??-99))/14),ab=c.vivo?lim(c.saude*1.5-.25)*(1-toque)*(1-(c.irrita||0)*.5)*(lpsNoite?1:noite?.45:1):0;
      for(const k of[q.u,q.u2])if(k){k.uExt.value+=(ab-k.uExt.value)*(1-Math.exp(-dt*(ab<k.uExt.value?3.5:.35)));k.uSaude.value=c.vivo?c.saude:0;k.uCor.value=c.vivo?c.cor:0}}
    for(const[id,w]of this.mapa)if(!vivos.has(id)){this.G.remove(w);w.traverse(o=>{if(o.material)o.material.dispose()});this.mapa.delete(id)}}
  acha(raio){let m=null,d=1e9;for(const[id,w]of this.mapa){const c=w.getWorldPosition(new THREE.Vector3);c.y+=.35;const x=raio.distanceSqToPoint(c);if(x<.5&&x<d){d=x;m=id}}return m}
}
