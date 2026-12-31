// Tudo o que a placa de vídeo calcula: fluido, superfícies, luz, energia e acabamento de filme.
// Espaço "p": x vai de 0 a A (largura/altura) e y de 0 a 1, com y para cima.
export const N_FLU=28,N_MAR=16,N_LUZ=10,N_ORB=3,N_ONDA=4;
const topo=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
`;
export const VS=topo+`out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
const F=topo+`in vec2 uv;out vec4 o;uniform float A;uniform float t;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
float fbm3(vec3 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn3(p);p=p*2.03+5.1;a*=.5;}return s;}
// distâncias às duas bordas mais próximas de um mosaico irregular
vec2 vor(vec2 p){vec2 n=floor(p),f=fract(p);float a=9.,b=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),r=g+h2(n+g)-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(vec2(a,b));}
float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a,q=p-a;return length(q-d*clamp(dot(q,d)/max(dot(d,d),1e-6),0.,1.));}
// cor de um corpo quente: brasa vermelha, laranja, amarelo e quase branco
vec3 brasa(float T){T=max(T,0.);return vec3(1.,.20,.025)*pow(T,1.7)*1.5+vec3(1.,.52,.10)*pow(T,3.)*2.1+vec3(1.,.86,.55)*pow(T,6.)*1.5;}
`;
// ---------- imagem da câmera, em luz linear, no enquadramento da tela ----------
export const CENA=F+`uniform sampler2D cam;uniform vec2 esc,px;uniform float esp;
vec3 le(vec2 c){return texture(cam,c).rgb;}
void main(){vec2 c=(uv-.5)*esc+.5;if(esp>.5)c.x=1.-c.x;c.y=1.-c.y;vec3 a=le(c),b=(le(c+vec2(px.x,0))+le(c-vec2(px.x,0))+le(c+vec2(0,px.y))+le(c-vec2(0,px.y)))*.25;
a=clamp(a+(a-b)*.35,0.,1.);o=vec4(pow(a,vec3(2.2)),1.);}`;
// ---------- relevo do ambiente: normal, proximidade e recorte da pessoa ----------
export const GEO=F+`uniform sampler2D prof,masc,cena;uniform vec2 esc,px;uniform float esp,temProf,temMasc;
vec2 cc(vec2 u){vec2 c=(u-.5)*esc+.5;if(esp>.5)c.x=1.-c.x;c.y=1.-c.y;return c;}
float M(vec2 u){return temMasc>.5?texture(masc,cc(u)).r:0.;}
float P(vec2 u){float m=smoothstep(.3,.8,M(u));return temProf>.5?mix(texture(prof,cc(u)).r,.78,m):.18+.34*pow(1.-u.y,2.)+m*.4;}
float L(vec2 u){return dot(texture(cena,u).rgb,vec3(.3,.6,.1));}
void main(){vec2 e=vec2(.007/A,.007);
float d=0.,dx=0.,dy=0.;for(int i=0;i<4;i++){vec2 q=(vec2(i&1,i>>1)-.5)*e;d+=P(uv+q);dx+=P(uv+q+vec2(e.x,0))-P(uv+q-vec2(e.x,0));dy+=P(uv+q+vec2(0,e.y))-P(uv+q-vec2(0,e.y));}
vec2 g=vec2(dx,dy)*.25*9.;g=g/(1.+length(g)*.5);
vec2 f=vec2(L(uv+vec2(px.x,0))-L(uv-vec2(px.x,0)),L(uv+vec2(0,px.y))-L(uv-vec2(0,px.y)));f=f/(1.+length(f)*4.);
vec3 n=normalize(vec3(-g-f*1.1,1.));
// recorte acompanha a borda da imagem: vizinhos de cor parecida pesam mais
vec3 c0=texture(cena,uv).rgb;float s=0.,w=0.;for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){vec2 q=uv+vec2(i,j)*px*2.2;vec3 dc=sqrt(texture(cena,q).rgb)-sqrt(c0);float k=exp(-dot(dc,dc)*60.);s+=M(q)*k;w+=k;}
o=vec4(n.xy,d*.25,smoothstep(.28,.72,s/w));}`;
// ---------- marcas no ambiente: r gelo, g calor, b fuligem, a água ----------
export const SUPER=F+`uniform sampler2D S,geo;uniform vec2 px;uniform float dt,cresce;uniform int n;uniform vec4 a[${N_MAR}],b[${N_MAR}],c[${N_MAR}];
void main(){vec2 p=vec2(uv.x*A,uv.y);vec4 s=texture(S,uv),g=texture(geo,uv);
float viz=0.,q=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec4 v=texture(S,uv+vec2(i,j)*px*1.5);viz=max(viz,v.r-(i*j!=0?.0065:0.));q+=v.g;}
// o gelo avança em agulhas: rápido ao longo dos veios, devagar entre eles
float an=vn(p*7.)*12.;vec2 z=mat2(cos(an),-sin(an),sin(an),cos(an))*p;float veio=smoothstep(.05,.55,abs(vn(z*vec2(150.,16.))*2.-1.)),fino=vn(p*18.+3.);
if(cresce>.5)s.r=max(s.r,viz-(.0022+.026*veio*(.25+fino)+.012*fino*fino));
s.g=mix(s.g,q/9.,.10);
for(int i=0;i<n;i++){float d=seg(p,a[i].xy,a[i].zw);d+=(fbm(p*22.+float(i))-.5)*b[i].x*.9*b[i].z;float w=exp(-pow(max(d,0.)/b[i].x,2.)*2.2);
 w*=(1.-g.a)*exp(-abs(g.b-b[i].y)*3.*step(0.,b[i].y));
 if(c[i].x<0.)s.r+=c[i].x*w;else s.r=max(s.r,c[i].x*w);
 s.g=max(0.,s.g+c[i].y*w);s.b+=c[i].z*w;s.a+=c[i].w*w;}
s.g=min(s.g,2.2);float der=min(s.r,s.g*dt*2.2);s.r-=der;s.a+=der*1.2;s.g-=der*.6;
s.b+=max(0.,s.g-.25)*dt*.55;
s.r=max(0.,s.r-dt*.010);s.g*=exp(-dt*(.42+.25*s.a));s.b=min(1.,s.b)*exp(-dt*.007);s.a=clamp(s.a-dt*(.035+.5*s.g),0.,1.);
o=s;}`;
// ---------- fluido ----------
const fontes=`uniform int n;uniform vec4 fa[${N_FLU}],fb[${N_FLU}],fc[${N_FLU}];
float peso(vec2 p,int i){float d=seg(p,fa[i].xy,fa[i].zw);return exp(-d*d/(fb[i].x*fb[i].x));}`;
export const VEL=F+fontes+`uniform sampler2D V,D,R,geo;uniform float dt;
void main(){vec2 p=vec2(uv.x*A,uv.y);vec2 v=texture(V,uv-dt*texture(V,uv).xy/vec2(A,1.)).xy*exp(-dt*.55);
vec4 d=texture(D,uv);v.y+=dt*(d.r*2.3+d.g*.12-d.b*.55);
vec2 e=1./vec2(textureSize(R,0));float l=texture(R,uv-vec2(e.x,0)).r,r=texture(R,uv+vec2(e.x,0)).r,b=texture(R,uv-vec2(0,e.y)).r,u=texture(R,uv+vec2(0,e.y)).r,c=texture(R,uv).r;
vec2 g=vec2(abs(u)-abs(b),abs(l)-abs(r));v+=g/(length(g)+1e-3)*c*dt*.10;
float mat=clamp(d.r+d.g*.4+d.b*.4,0.,1.);v+=((vec2(vn(p*9.+vec2(0,-t*2.2)),vn(p*9.+vec2(50,-t*2.)))-.5)*9.+(vec2(vn(p*23.+vec2(0,-t*5.)),vn(p*23.+vec2(50,-t*5.)))-.5)*11.)*dt*mat;
for(int i=0;i<n;i++){float w=peso(p,i);if(fb[i].w<.5)v=mix(v,fb[i].yz,w*min(1.,dt*16.));else if(fb[i].w>1.5){vec2 q=p-fa[i].xy;v+=vec2(-q.y,q.x)/(length(q)+.02)*fb[i].y*w*dt*9.;}}
o=vec4(clamp(v,-6.,6.),0,1);}`;
export const ROT=F+`uniform sampler2D V;void main(){vec2 e=1./vec2(textureSize(V,0));o=vec4(texture(V,uv+vec2(e.x,0)).y-texture(V,uv-vec2(e.x,0)).y-texture(V,uv+vec2(0,e.y)).x+texture(V,uv-vec2(0,e.y)).x,0,0,1);}`;
export const DIV=F+fontes+`uniform sampler2D V;void main(){vec2 p=vec2(uv.x*A,uv.y),e=1./vec2(textureSize(V,0));
float d=.5*(texture(V,uv+vec2(e.x,0)).x-texture(V,uv-vec2(e.x,0)).x+texture(V,uv+vec2(0,e.y)).y-texture(V,uv-vec2(0,e.y)).y);
for(int i=0;i<n;i++)if(fb[i].w>.5&&fb[i].w<1.5)d-=peso(p,i)*fb[i].y*.045;o=vec4(d,0,0,1);}`;
export const PRE=F+`uniform sampler2D P,Q;void main(){vec2 e=1./vec2(textureSize(P,0));o=vec4((texture(P,uv+vec2(e.x,0)).r+texture(P,uv-vec2(e.x,0)).r+texture(P,uv+vec2(0,e.y)).r+texture(P,uv-vec2(0,e.y)).r-texture(Q,uv).r)*.25,0,0,1);}`;
export const GRAD=F+`uniform sampler2D P,V;void main(){vec2 e=1./vec2(textureSize(P,0));vec2 v=texture(V,uv).xy-.5*vec2(texture(P,uv+vec2(e.x,0)).r-texture(P,uv-vec2(e.x,0)).r,texture(P,uv+vec2(0,e.y)).r-texture(P,uv-vec2(0,e.y)).r)*1.;o=vec4(v,0,1);}`;
// r calor da chama, g fumaça, b névoa fria ou vapor, a poeira
export const TINTA=F+fontes+`uniform sampler2D V,D,S,geo;uniform float dt;
void main(){vec2 p=vec2(uv.x*A,uv.y);vec2 v=texture(V,uv).xy;vec4 d0=texture(D,uv);
float mat=clamp(d0.r*1.5+d0.g*.6+d0.b*.5,0.,1.);float n1=vn(p*34.+vec2(0,-t*3.)),n2=vn(p*34.+vec2(31,-t*3.4));v+=(vec2(n1,n2)-.5)*.30*mat;
vec2 a=uv-dt*v/vec2(A,1.),e=.5/vec2(textureSize(D,0));vec4 d=texture(D,a);
// realça o que a interpolação borrou
vec4 m=(texture(D,a+vec2(e.x*2.,0))+texture(D,a-vec2(e.x*2.,0))+texture(D,a+vec2(0,e.y*2.))+texture(D,a-vec2(0,e.y*2.)))*.25;vec4 lo=min(min(texture(D,a+vec2(e.x*2.,0)),texture(D,a-vec2(e.x*2.,0))),min(texture(D,a+vec2(0,e.y*2.)),texture(D,a-vec2(0,e.y*2.)))),hi=max(max(texture(D,a+vec2(e.x*2.,0)),texture(D,a-vec2(e.x*2.,0))),max(texture(D,a+vec2(0,e.y*2.)),texture(D,a-vec2(0,e.y*2.))));d=clamp(d+(d-m)*.16,min(lo,d),max(hi,d));
float q=d.r;d.r=max(0.,d.r-dt*(.9*d.r*d.r+.75*d.r+.26));d.g+=(q-d.r)*.16*step(.05,q);d.gba*=exp(-dt*vec3(1.05,.80,.95));
for(int i=0;i<n;i++){float w=peso(p,i);float k=vn(p*30.+vec2(float(i)*9.,-t*7.))*.65+vn(p*75.+vec2(float(i)*5.,-t*11.))*.35;d.gba+=fc[i].gba*w*(.45+1.1*k)*dt;d.r+=max(0.,clamp(-.22+2.3*k,.12,1.4)*min(1.,.4+fc[i].x*.05)-d.r)*(1.-exp(-fc[i].x*w*dt*1.6));}
vec4 s=texture(S,uv);float viv=1.-texture(geo,uv).a;
float fogo=smoothstep(.42,.95,s.g)*smoothstep(.36,.70,vn(p*30.+vec2(0,-t*3.)))*(1.-smoothstep(.75,1.,s.b)*.6)*(1.-s.a);d.r+=max(0.,1.02*fogo-d.r)*min(1.,dt*7.)*viv;d.g+=smoothstep(.15,.6,s.g)*dt*.35*viv;d.b+=min(s.a,1.)*smoothstep(.1,.6,s.g)*dt*5.*viv+s.r*dt*.035*viv;
o=min(d,vec4(2.4,2.,1.8,1.6));}`;
// ---------- luz dos poderes sobre o ambiente ----------
const luzes=`uniform int nl;uniform vec4 la[${N_LUZ}];uniform vec3 lc[${N_LUZ}];`;
export const LUZ=F+luzes+`uniform sampler2D geo;
void main(){vec4 g=texture(geo,uv);vec3 n=vec3(g.xy,sqrt(max(0.,1.-dot(g.xy,g.xy)))),P=vec3(uv.x*A,uv.y,g.b*.55),s=vec3(0);
for(int i=0;i<nl;i++){vec3 d=vec3(la[i].xy,la[i].z)-P;float r2=dot(d,d),r=sqrt(r2);float k=max(0.,dot(n,d/r)*.85+.15)/(1.+r2/(la[i].w*la[i].w)*4.);k*=k>.002?1.:0.;
 if(i<4&&k>.004){float so=1.,j=h1(gl_FragCoord.xy+fract(t)*61.);for(int m=1;m<9;m++){float f=(float(m)-j)/9.;vec3 q=P+d*f;vec4 h=texture(geo,vec2(q.x/A,q.y));float alto=h.b*.55-q.z;if(alto>.035&&alto<.30)so-=.17;}k*=max(so,.08);}
 s+=lc[i]*k;}
o=vec4(s,1);}`;
// ---------- energia: chamas, fumaça, névoa, brasa das superfícies e esferas ----------
export const ENER=F+luzes+`uniform sampler2D D,S,geo,cena,V;uniform int no;uniform vec4 oa[${N_ORB}],ob[${N_ORB}];uniform vec4 maos;uniform float raioMao;
float atras(vec2 p,float m){float d=min(length(p-maos.xy),length(p-maos.zw));return 1.-m*smoothstep(raioMao*1.1,raioMao*2.4,d)*.93;}
vec3 esfera(vec2 q,float r,float tp,float k,out float op){float d=length(q)/r;op=0.;if(d>3.2)return vec3(0);float z=sqrt(max(0.,1.-d*d));vec3 P=vec3(q/r,z);float c=cos(t*1.7),s=sin(t*1.7);P.xz=mat2(c,-s,s,c)*P.xz;
 float halo=exp(-max(d-.8,0.)*4.2),n=fbm3(P*2.7+vec3(0,-t*1.6,t*.7)),borda=smoothstep(1.02,.86,d);vec3 e=vec3(0);
 if(tp<.5){float f=pow(1.-abs(n*2.-1.),15.)+pow(1.-abs(fbm3(P*4.6-vec3(t*2.1,0,3.))*2.-1.),20.);e=(vec3(.42,.62,1.)*f*7.+vec3(.8,.9,1.)*pow(max(0.,1.-d),2.)*3.)*borda+vec3(.18,.32,1.)*halo*.7;}
 else if(tp<1.5){e=vec3(1.,.05,.02)*halo*1.5+vec3(1.,.55,.45)*exp(-d*d*4.)*6.+vec3(1.,.12,.05)*borda*pow(n,2.)*5.;}
 else if(tp<2.5){float T=(n*1.5+.35-d*.62);e=brasa(clamp(T,0.,1.25))*2.2*smoothstep(1.5,.7,d)+vec3(1.,.25,.04)*halo*.35;op=borda*.55;}
 else if(tp<3.5){vec2 v=vor(P.xy*3.+P.z);float fa=smoothstep(.08,.0,v.y-v.x);e=(vec3(.55,.80,1.)*(.10+pow(d,5.)*.9)+vec3(.9,.97,1.)*fa*.8)*borda+vec3(.35,.65,1.)*halo*.28;op=borda*.35;}
 else if(tp<4.5){float an=atan(q.y,q.x);float f=pow(.5+.5*sin(an*2.+log(d+.05)*7.-t*13.),5.);e=vec3(.75,.85,.9)*f*halo*.16;}
 else if(tp<5.5){e=vec3(.35,.45,.60)*halo*.10;}
 else{e=(vec3(.72,.10,.85)*pow(d,7.)*1.6+vec3(.9,.35,1.)*pow(1.-abs(n*2.-1.),12.)*1.4)*borda+vec3(.55,.08,.70)*halo*.42;op=borda*.10;}
 return e*k;}
void main(){vec2 p=vec2(uv.x*A,uv.y);vec4 g=texture(geo,uv),s=texture(S,uv);float fr=atras(p,g.a);
vec2 w=(vec2(vn(p*58.+vec2(0,-t*5.)),vn(p*58.+vec2(17,-t*5.)))-.5)*.010;vec4 d=texture(D,uv+w/vec2(A,1.));vec2 e=vec2(.012/A,.012);
{float nz=fbm(p*vec2(17.,21.)+vec2(0,-t*.5)-texture(V,uv).xy*.12);d.gba*=clamp(.15+1.75*nz,0.,1.5);}float dens=d.g*1.15+d.b*.95+d.a*.55;
// luz dentro da fumaça: recebe os poderes e a sala, com sombra própria
vec3 L=textureLod(cena,vec2(.5),9.).rgb*.95;vec2 som=vec2(0,1);float mx=0.;for(int i=0;i<nl;i++){vec2 q=la[i].xy-p;float r2=dot(q,q)+la[i].z*la[i].z*.3;vec3 c=lc[i]/(1.+r2/(la[i].w*la[i].w)*5.);L+=c*.42;float k=dot(c,vec3(.33));if(k>mx){mx=k;som=q/(length(q)+.01);}}
vec4 d2=texture(D,uv+som*e),d3=texture(D,uv+som*e*3.);float bl=exp(-max(0.,(d2.g+d2.b+d2.a+d3.g+d3.b+d3.a)*.75-(d.g+d.b+d.a)*.55));
vec3 alb=(vec3(.17,.16,.155)*d.g*1.15+vec3(1.30,1.42,1.54)*d.b*.95+vec3(.66,.61,.54)*d.a*.55)/max(dens,1e-3);
float op=1.-exp(-dens*1.9);vec3 c=alb*L*(.35+.95*bl)*op;
// chama: filetes nítidos e miolo claro
float T=d.r;float fil=vn(p*vec2(46.,24.)+vec2(0,-t*6.5));float f2=vn(p*vec2(120.,60.)+vec2(0,-t*9.));T=max(0.,T-(1.-smoothstep(.25,1.25,T))*(fil*.44+f2*.20));c+=brasa(min(T,1.12))*.82;op=max(op,smoothstep(.25,.9,T)*.55);
c*=fr;op*=fr;
vec2 vv=texture(V,uv).xy;float vl=length(vv);if(vl>.35){vec2 vd=vv/vl;float a=dot(p,vec2(-vd.y,vd.x)),b=dot(p,vd);float r=pow(vn(vec2(a*70.,b*4.5-t*7.)),4.)+pow(vn(vec2(a*160.+9.,b*8.-t*12.)),6.)*.8;float w=r*smoothstep(.35,2.4,vl)*smoothstep(.02,.35,d.a+d.b*.3)*fr;c+=vec3(.90,.94,1.)*L*w*2.;op=max(op,min(.7,w*.9));}
// superfície em brasa
float gr=fbm(p*70.);float H=s.g*(.62+.75*gr);c+=brasa(clamp(H*.86-.10,0.,.98))*.95*(1.-g.a)*(1.-op*.6);
for(int i=0;i<no;i++){float oo;vec3 q=esfera(p-oa[i].xy,oa[i].z,oa[i].w,ob[i].x,oo);oo*=min(1.,ob[i].x);c=c*(1.-oo)+q;op=max(op,oo);}
o=vec4(c,op);}`;
// ---------- brilho em camadas ----------
export const DESCE=F+`uniform sampler2D T;uniform vec2 px;uniform float prim;vec3 k(vec2 q){vec3 c=texture(T,uv+q*px).rgb;return prim>.5?min(c,vec3(14.)):c;}
void main(){vec3 c=k(vec2(0))*4.+k(vec2(-1,-1))*2.+k(vec2(1,-1))*2.+k(vec2(-1,1))*2.+k(vec2(1,1))*2.+k(vec2(-2,0))+k(vec2(2,0))+k(vec2(0,2))+k(vec2(0,-2));o=vec4(c/16.,1);}`;
export const SOBE=F+`uniform sampler2D T,U;uniform vec2 px;uniform float g;void main(){vec3 c=texture(U,uv).rgb*4.;for(int j=-1;j<=1;j+=2)for(int i=-1;i<=1;i+=2){c+=texture(U,uv+vec2(i,j)*px).rgb*2.;}c+=texture(U,uv+vec2(px.x,0)).rgb+texture(U,uv-vec2(px.x,0)).rgb+texture(U,uv+vec2(0,px.y)).rgb+texture(U,uv-vec2(0,px.y)).rgb;o=vec4(texture(T,uv).rgb+c/16.*g,1);}`;
export const RISCO=F+`uniform sampler2D T;uniform float px;void main(){vec3 c=vec3(0);float w=0.;for(int i=-9;i<=9;i++){float k=exp(-float(i*i)/26.);c+=max(texture(T,uv+vec2(float(i)*px,0)).rgb-.9,0.)*k;w+=k;}o=vec4(c/w,1);}`;
// ---------- montagem final ----------
export const FIM=F+luzes+`uniform sampler2D cena,geo,S,D,V,E,B,B2,LZ,SOL,SOM,BUR,RIS;uniform vec4 on[${N_ONDA}];uniform int nn,no;uniform vec4 oa[${N_ORB}],ob[${N_ORB}];uniform vec4 maos,lente;uniform vec2 treme;uniform float raioMao,amb,clarao,flu,calmo;uniform vec3 corC;
float atras(vec2 p,float m){float d=min(length(p-maos.xy),length(p-maos.zw));return 1.-m*smoothstep(raioMao*1.1,raioMao*2.4,d)*.93;}
float pena(vec2 p,float e,float s){vec2 c=floor(p*e),f=fract(p*e);float m=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),h=h2(c+g+s),q=f-g-h;float a=h.x*6.283+s,co=cos(a),si=sin(a);q=mat2(co,-si,si,co)*q;q.y=abs(q.y);float l=1.-smoothstep(.55,1.05,abs(q.x));float ha=smoothstep(.055,.0,q.y)*1.1;float b=abs(fract((q.x+q.y*.75)*8.)-.5)*2.;float la=smoothstep(.55,1.,b)*smoothstep(.50*(1.-abs(q.x)*.8),.02,q.y);m=max(m,(ha+la*.75)*l);}return m;}
float gelo(vec2 p){return fbm(p*85.)*.40+pena(p,8.5,1.)*.38+pena(p+.37,17.,5.)*.26+pow(vn(p*330.),3.)*.22;}
vec3 ceu(vec2 u,float l){return textureLod(cena,clamp(u,.002,.998),l).rgb;}
float trinca(vec2 q,out float br){float r=length(q),a=atan(q.y,q.x);float k=0.;br=0.;float n=17.;float s=a/6.28318*n;float id=floor(s);for(int i=-1;i<=1;i++){float j=mod(id+float(i),n);float c=(id+float(i)+.5+(h1(vec2(j,3.))-.5)*.8)/n*6.28318+(vn(vec2(r*5.,j*7.))-.5)*.10+(vn(vec2(r*46.,j*3.))-.5)*.012/(.06+r);float d=abs(sin(a-c))*r;float al=.25+h1(vec2(j,8.))*.75;k=max(k,smoothstep(.0022,.0004,d)*step(r,al));br=max(br,smoothstep(.010,.0,d)*step(r,al));}
 for(int i=1;i<5;i++){float R=.045*float(i*i)*.7+.03+(vn(vec2(id,float(i)*4.))-.5)*.05;k=max(k,smoothstep(.0018,.0003,abs(r-R))*step(.42,h1(vec2(id,float(i)))));}return k;}
void main(){vec2 u=uv+treme;vec2 p=vec2(u.x*A,u.y);vec2 D0=vec2(0);
// o ar entorta a imagem: calor, vento, ondas de choque e esferas
vec4 d=texture(D,u);vec2 e=vec2(.006/A,.006);vec2 gT=vec2(texture(D,u+vec2(e.x,0)).r-texture(D,u-vec2(e.x,0)).r,texture(D,u+vec2(0,e.y)).r-texture(D,u-vec2(0,e.y)).r);
float qt=smoothstep(.02,.5,d.r+texture(D,u-vec2(0,.05)).r*.7+texture(D,u-vec2(0,.11)).r*.4);D0+=gT*.006+(vec2(vn(p*32.+vec2(0,-t*4.)),vn(p*32.+vec2(9,-t*4.)))-.5)*.012*qt;
vec2 v=texture(V,u).xy;float vv=length(v);{vec2 vd=v/(vv+.01);float on2=vn(vec2(dot(p,vec2(-vd.y,vd.x))*16.,dot(p,vd)*7.-t*9.))-.5;D0+=vec2(-vd.y,vd.x)*on2*.012*smoothstep(.4,2.2,vv);}
float cz=0.;for(int i=0;i<nn;i++){vec2 q=p-on[i].xy;float r=length(q);float f=(r-on[i].z)/.055;float k=exp(-f*f)*on[i].w;D0+=q/(r+.001)*k*f*.030;cz+=k;}
for(int i=0;i<no;i++){vec2 q=p-oa[i].xy;float r=length(q)/oa[i].z;float tp=oa[i].w;float k=min(1.,ob[i].x);if(tp>5.5)D0-=q*exp(-r*r*.55)*.62*k;else if(tp>2.5&&tp<3.5&&r<1.)D0-=q*.75*pow(r,3.)*k;else if(tp>3.5&&tp<4.5){float a=exp(-r*r*.35)*2.*k;D0+=vec2(-q.y,q.x)*a*.55;}}
float tq=0.,tb=0.;if(lente.x>0.&&lente.w>1.5&&lente.w<2.5){tq=trinca(p-lente.yz,tb)*lente.x;D0+=(p-lente.yz)*tb*.05*lente.x;}
vec2 du=D0/vec2(A,1.);vec2 us=u+du;
vec4 g=texture(geo,us),g0=texture(geo,u);if(g.a>.5&&g0.a<.4){us=u;g=g0;} // sem arrastar a pessoa para o fundo
float ca=.0009+.004*cz+.002*clarao;vec2 cd=(u-.5)*ca*2.;
vec3 c=vec3(ceu(us+cd,0.).r,ceu(us,0.).g,ceu(us-cd,0.).b);vec2 ps=vec2(us.x*A,us.y);
vec4 s=texture(S,us);float bg=1.-g.a;s*=bg;vec3 n=vec3(g.xy,sqrt(max(0.,1.-dot(g.xy,g.xy))));vec3 L=texture(LZ,us).rgb;vec3 lar=texture(B2,us).rgb;
vec3 I=L+lar*1.5*(.75+.25*n.y);
// buraco aberto pela telecinese: parede quebrada por dentro
vec4 bu=texture(BUR,us);float bo=bu.r*bg;
// molhado
if(s.a>.02){c*=1.-.38*s.a;}
// fuligem com borda irregular
float fu=smoothstep(.06,.75,s.b*(.55+.9*fbm(ps*38.)));vec3 car=c*vec3(.055,.048,.045)+vec3(.004)*fbm(ps*120.);c=mix(c,car,fu*.94);
// gelo: branco azulado, translúcido, com cristais que brilham
float ge=smoothstep(.22,.62,s.r);vec3 esp=vec3(0);
if(ge>.001){float k0=gelo(ps),ex=.0022,kx=gelo(ps+vec2(ex,0)),ky=gelo(ps+vec2(0,ex));vec3 ni=normalize(vec3(n.xy*.8+vec2(k0-kx,k0-ky)*1.1,1.));
 vec3 som=ceu(us+ni.xy*.022,2.5),am=ceu(us,6.);float lum=dot(am,vec3(.33));vec3 ice=mix(som*vec3(.80,.95,1.08),vec3(.78,.90,1.)*(lum*2.15+.05),clamp(.30+.62*k0*ge,0.,.94));
 vec3 R=ceu(vec2(.5)+ni.xy*.55,5.);ice+=R*pow(1.-ni.z,1.5)*.9;
 for(int i=0;i<nl;i++){vec3 q=vec3(la[i].xy-ps,la[i].z-.1);float r=length(q);vec3 H=normalize(q/r+vec3(0,0,1));esp+=lc[i]*pow(max(0.,dot(ni,H)),60.)*1.6/(1.+r*r*9.);}
 float ci=step(.985,h1(floor(ps*420.)))*pow(vn(ps*40.+t*.7),4.);esp+=vec3(.9,.97,1.)*ci*(lum*3.+.08);
 c=mix(c,ice,ge*.93);esp*=ge;float bord=ge*(1.-ge)*4.;c+=vec3(.6,.8,1.)*bord*lum*.35;}
if(s.a>.05){for(int i=0;i<nl;i++){vec3 q=vec3(la[i].xy-ps,la[i].z-.1);float r=length(q);vec3 nw=normalize(vec3(n.xy+(vec2(vn(ps*60.),vn(ps*60.+7.))-.5)*.35,1.));esp+=lc[i]*pow(max(0.,dot(nw,normalize(q/r+vec3(0,0,1)))),90.)*s.a*1.2/(1.+r*r*6.);}}
if(bo>.01){float rr=fbm(ps*26.),r2=fbm(ps*90.);vec2 gb=vec2(texture(BUR,us+vec2(.004/A,0)).r-texture(BUR,us-vec2(.004/A,0)).r,texture(BUR,us+vec2(0,.004)).r-texture(BUR,us-vec2(0,.004)).r);vec3 am=ceu(us,6.);float fundo=smoothstep(.35,1.,bo);float cam=smoothstep(.45,.5,abs(fract(ps.y*17.+step(.5,fract(ps.x*3.))*0.)-.5)*1.02),jx=smoothstep(.46,.5,abs(fract(ps.x*7.+.5*mod(floor(ps.y*17.+.5),2.))-.5)*1.02);vec3 pe=mix(vec3(.52,.27,.19),vec3(.50,.47,.43),max(cam,jx)*.85)*(.35+1.1*rr*(.5+r2));pe=mix(vec3(.62,.60,.57)*(.5+r2),pe,smoothstep(.3,.42,bo));vec3 dentro=pe*am*mix(1.25,.42,fundo)*clamp(1.+dot(gb,vec2(-.6,-1.4))*1.6,.12,2.2)*1.3;c=mix(c,dentro,smoothstep(.16,.24,bo));}
float sb=texture(SOM,us).r;c*=1.-min(.72,sb)*(1.-g.a*.4);
// a sala escurece um pouco e recebe a luz do poder
vec3 alb=c+.012;c=c*amb+alb*I+esp;
vec4 so=texture(SOL,u);float fr=atras(p,g0.a);c=mix(c,so.rgb/max(so.a,1e-3),so.a*fr);
// contorno da pessoa aceso por trás
vec2 bm=vec2(texture(geo,u+vec2(.008/A,0)).a-texture(geo,u-vec2(.008/A,0)).a,texture(geo,u+vec2(0,.008)).a-texture(geo,u-vec2(0,.008)).a);c+=texture(B2,u-bm*.10).rgb*length(bm)*g0.a*.9;
vec4 en=texture(E,u);c=c*(1.-en.a)+en.rgb;c+=texture(B,u).rgb*.075+texture(RIS,u).rgb*corC*.10;
c+=clarao*corC*.5;
// lente
if(lente.x>0.){vec2 q=p-vec2(A*.5,.5);float b=length(q/vec2(A*.5,.5));if(lente.w<1.5){float k=gelo(p*.62);float w=smoothstep(1.55-lente.x*1.25,2.0-lente.x*.9,b+k*.75);vec3 bl=ceu(u+(k-.5)*.03,4.);c=mix(c,(bl*.75+.10*dot(bl,vec3(1))+vec3(.035,.05,.065))*(.65+k*.8),w*.93);}
 else if(lente.w<2.5){vec3 bl=ceu(u,3.);c=mix(c,bl*1.5+.22,tq*.85);c*=1.-tb*.10*lente.x;c+=.05*tq;}
 else if(lente.w<3.5){float k=fbm(p*5.);float w=smoothstep(1.35-lente.x*.7,2.1-lente.x*.6,b+k*.8);c=mix(c,c*vec3(.10,.07,.055),w*.9);c+=brasa(smoothstep(.35,.5,w)*smoothstep(.75,.5,w)*lente.x*.75)*.5*vn(p*60.+t);}
 else{float k=fbm(p*9.);float w=smoothstep(1.2-lente.x*.5,2.2-lente.x*.5,b+k*.7);c=mix(c,vec3(.26,.21,.16)*(dot(ceu(u,5.),vec3(.4))+.05),w*.8);}}
// acabamento: curva que preserva a câmera e segura os claros
c*=1.-.30*pow(length((uv-.5)*vec2(1.05,.95))*1.25,3.);vec3 x=max(c,0.);const float a0=.62;vec3 y=a0+(1.-a0)*(1.-exp(-(x-a0)/(1.-a0)));c=mix(x,y,step(a0,x));
c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.3,.59,.11));c=mix(c,c*vec3(.965,1.,1.035),(1.-smoothstep(0.,.45,l))*.8*(1.-amb*.6));
c+=(h1(gl_FragCoord.xy+fract(t*7.)*317.)-.5)*.022*(1.-l*.6);o=vec4(c,1);}`;
export const FURO=F+`uniform sampler2D T;uniform float dt;uniform int n;uniform vec4 a[4];uniform float cura;
void main(){vec2 p=vec2(uv.x*A,uv.y);float s=texture(T,uv).r;s=max(0.,s-dt*cura);for(int i=0;i<n;i++){vec2 e=(p+a[i].w)*46.,n0=floor(e);float bd=9.;vec2 bc=p;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 k=n0+vec2(x,y),z=k+h2(k);float d=length(e-z);if(d<bd){bd=d;bc=z/46.-a[i].w;}}vec2 q=mix(p,bc,.72)-a[i].xy;float r=length(q),g=atan(q.y,q.x);float R=a[i].z*(.80+.42*(vn(vec2(cos(g),sin(g))*1.7+a[i].w)-.3));s=max(s,clamp((R-r)/a[i].z*2.2,0.,1.));}o=vec4(s,0,0,1);}`;
export const COPIA=F+`uniform sampler2D T;void main(){o=texture(T,uv);}`;
// ---------- fitas (raios e feixes) ----------
export const FITA_V=topo+`layout(location=0)in vec2 a;layout(location=1)in vec2 b;layout(location=2)in vec4 cor;uniform float A;out vec2 q;out vec4 k;void main(){q=b;k=cor;gl_Position=vec4(a.x/A*2.-1.,a.y*2.-1.,0,1);}`;
export const FITA_F=topo+`in vec2 q;in vec4 k;out vec4 o;uniform vec4 maos;uniform float raioMao,A,t;uniform sampler2D geo;uniform vec2 tela;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 uv=gl_FragCoord.xy/tela,p=vec2(uv.x*A,uv.y);float m=texture(geo,uv).a,d=min(length(p-maos.xy),length(p-maos.zw));float fr=1.-m*smoothstep(raioMao*1.1,raioMao*2.4,d)*.96;float x=abs(q.x);vec3 c;
if(k.a<1.5){float nu=exp(-x*x*90.),ha=exp(-x*5.2)*(1.-x);c=(mix(k.rgb,vec3(1),.75)*nu*9.+k.rgb*ha*1.15)*k.a;}
else{float w=.75+.5*n(vec2(q.y*34.-t*26.,q.x*2.))+.35*n(vec2(q.y*110.-t*70.,3.));float nu=smoothstep(.30,.10,x),ha=exp(-x*4.4)*(1.-x);c=vec3(1.,.72,.62)*nu*9.*w+k.rgb*ha*3.2*w;c*=(k.a-2.);}
o=vec4(c*fr,0);}`;
// ---------- partículas: faísca, floco, poeira ----------
export const PART_V=topo+`layout(location=0)in vec4 a;layout(location=1)in vec4 b;layout(location=2)in vec2 c;uniform float A,estica;out vec2 q;out vec4 cor;flat out float tipo;
void main(){vec2 e=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;q=e;cor=vec4(b.rgb,c.y);tipo=b.w;vec2 v=a.zw;float l=length(v);vec2 d=l>1e-4?v/l:vec2(1,0);float al=c.x+(tipo<.5?l*estica:tipo<1.5?l*estica*.35:0.);vec2 p=a.xy+d*e.x*al+vec2(-d.y,d.x)*e.y*c.x;gl_Position=vec4(p.x/A*2.-1.,p.y*2.-1.,0,1);}`;
export const PART_F=topo+`in vec2 q;in vec4 cor;flat in float tipo;out vec4 o;uniform vec4 maos;uniform float raioMao,A;uniform sampler2D geo;uniform vec2 tela;
void main(){vec2 uv=gl_FragCoord.xy/tela,p=vec2(uv.x*A,uv.y);float m=texture(geo,uv).a,d=min(length(p-maos.xy),length(p-maos.zw));float fr=1.-m*smoothstep(raioMao*1.1,raioMao*2.4,d)*.96;
float k=tipo<.5?exp(-q.y*q.y*7.)*smoothstep(1.,.3,abs(q.x)):exp(-dot(q,q)*(tipo<1.5?5.:3.))*step(dot(q,q),1.);k*=cor.a*fr;o=vec4(cor.rgb*k,tipo>1.5?k*.6:0.);}`;
// ---------- sólidos: metal, gelo, pedaços de parede e folhas ----------
export const SOL_V=topo+`layout(location=0)in vec3 v;layout(location=1)in vec3 nn;layout(location=2)in vec4 a;layout(location=3)in vec4 r;layout(location=4)in vec4 e;layout(location=5)in vec4 x;uniform float A;out vec3 n,P,ob,no;out vec2 fo;flat out vec4 X;flat out float mat;
vec3 g(vec3 p){return p+2.*cross(r.xyz,cross(r.xyz,p)+r.w*p);}
void main(){vec3 s=v*e.xyz;P=g(s)+a.xyz;n=g(nn/max(e.xyz,vec3(1e-5)));no=nn;ob=v;mat=a.w;X=x;fo=x.xy+s.xy;vec2 c=vec2(A*.5,.5);vec2 q=c+(P.xy-c)*(1.+P.z*.45);gl_Position=vec4(q.x/A*2.-1.,q.y*2.-1.,-P.z*.5,1);}`;
export const SOL_F=topo+`in vec3 n,P,ob,no;in vec2 fo;flat in vec4 X;flat in float mat;out vec4 o;uniform sampler2D cena,foto;uniform float A,amb;uniform vec2 tela;${luzes}
float h(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 E(vec2 u,float l){return textureLod(cena,clamp(u,.01,.99),l).rgb;}
void main(){vec3 N=normalize(n);if(N.z<0.&&mat>2.5)N=-N;vec2 uv=gl_FragCoord.xy/tela;vec3 V=vec3(0,0,1),R=reflect(-V,N);float F=pow(1.-max(0.,N.z),5.);vec3 am=E(uv,7.),c;float br=60.,ks=1.,op=1.;vec3 di=vec3(0),cs=vec3(1);
if(mat<.5){float ri=vn(ob*vec3(9.,90.,90.)+X.z*50.),su=vn(ob*5.+X.z*20.);N=normalize(N+(vec3(ri,vn(ob*40.),0.)-.5)*.10);R=reflect(-V,N);vec3 alvo=mix(vec3(.62,.61,.60),vec3(.48,.47,.47),X.w);vec3 r1=E(vec2(.5)+R.xy*vec2(.48,.48),mix(3.2,5.5,su));float est=.10+1.75*smoothstep(.12,.34,R.y)*(1.-.7*smoothstep(.55,.8,R.y))+1.1*smoothstep(.50,.62,R.x)*smoothstep(.95,.75,R.x)+.25*smoothstep(-.35,-.6,R.y);r1=mix(vec3(dot(r1,vec3(.3,.6,.1))),r1,.45)*mix(est,1.,.12*su);c=r1*mix(alvo,vec3(1),F)*1.55*amb+am*.02;c*=.70+.5*su;di=alvo*.10;cs=alvo;br=mix(120.,30.,su);ks=2.6;}
else if(mat<1.5){float fr=vn(ob*vec3(6.,6.,3.)+X.z*30.),f2=pow(1.-abs(vn(ob*vec3(9.,9.,4.)+X.z*70.)*2.-1.),9.);N=normalize(N+(vec3(vn(ob*22.),vn(ob*22.+9.),0.)-.5)*.16);vec3 b1=E(uv+N.xy*.075,1.6),b2=E(uv-N.xy*.05,3.5);float lum=dot(am,vec3(.33));c=(mix(b1,b2,.4)*vec3(.70,.88,1.02)+vec3(.62,.82,1.)*(lum*.55+.012)*(.35+fr*.8+f2*.9))*mix(.6,1.,amb);c+=E(vec2(.5)+R.xy*.5,4.5)*(F*1.1+.07);di=vec3(.30,.42,.52);br=140.;ks=2.4;op=.93;}
else if(mat<2.5){bool fr=no.z>.8;float g=vn(vec3(ob.xy*7.,ob.z*7.)+X.z*9.),g2=vn(ob*34.+X.z);N=normalize(N+(vec3(vn(ob*28.),vn(ob*28.+5.),0.)-.5)*(fr?.10:.75));vec3 al;if(fr)al=textureLod(foto,vec2(fo.x/A,fo.y),0.).rgb;else al=vec3(.40,.37,.34)*(.35+.6*g+.4*g2)*(dot(am,vec3(.4))+.02)*1.5;float la=.62+.45*dot(N,normalize(vec3(-.25,.75,.6)));c=al*la*amb;di=fr?al*1.2+.01:vec3(.30,.28,.25)*(.4+g);ks=.05;br=12.;}
else{float vei=smoothstep(.05,.0,abs(ob.y))*.3+smoothstep(.06,.0,abs(fract(ob.x*4.-abs(ob.y)*2.)-.5))*.15;vec3 al=mix(vec3(.42,.17,.03),vec3(.50,.33,.05),X.z)*(.65+vei+.4*vn(ob*9.+X.z*30.));c=al*(dot(am,vec3(.4))*2.2+.015)*(.55+.55*abs(N.y))*amb;di=al;ks=.15;br=16.;}
for(int i=0;i<nl;i++){vec3 q=vec3(la[i].xy-P.xy,la[i].z-P.z*.5);float r=length(q);vec3 l=q/r;float at=1./(1.+r*r/(la[i].w*la[i].w)*4.);c+=lc[i]*at*(di*max(0.,dot(N,l)*.8+.2)+cs*ks*pow(max(0.,dot(N,normalize(l+V))),br));}
o=vec4(c*op,op);}`;
export const SOMB_F=topo+`in vec2 q;in vec4 cor;flat in float tipo;out vec4 o;void main(){float d=dot(q,q);o=vec4(exp(-d*3.)*step(d,1.)*cor.a);}`;
