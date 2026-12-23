// Todos os astros são calculados na placa de vídeo: não há imagens nem modelos para baixar.
export const RUIDO=`
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p,int o){float a=.5,s=0.;for(int i=0;i<7;i++){if(i>=o)break;s+=a*vn(p);p=p*2.03+vec3(17.1,3.7,9.2);a*=.5;}return s;}
`;

// Fundo: a imagem da câmera, iluminada pelos astros e dobrada pela gravidade dos buracos negros.
export const FUNDO={
v:`varying vec2 p;uniform vec2 uVista;void main(){p=position.xy*uVista*.5;gl_Position=vec4(position.xy,1.,1.);}`,
f:`precision highp float;varying vec2 p;
uniform sampler2D uVid;uniform float uTem,uAmb,uEstrelas,uTempo,uClarao,uEsp;uniform vec2 uVista,uCorte;
uniform vec3 uLente[3];uniform vec3 uLuz[5];uniform vec3 uCor[5];uniform vec4 uOnda[2];
${RUIDO}
vec3 ceu(vec2 q){
 vec3 c=vec3(.012,.010,.030)+vec3(.10,.035,.12)*pow(fbm(vec3(q*.28,3.),4),2.6)*1.6+vec3(.01,.07,.09)*pow(fbm(vec3(q*.33,9.),4),3.)*1.6;
 for(int k=0;k<3;k++){float e=2.4+float(k)*2.6;vec2 g=q*e,i=floor(g);vec3 r=h33(vec3(i,float(k)*7.+1.));
  float d=length(fract(g)-.2-.6*r.xy);float b=step(.72,r.z)*(.35+.65*fract(r.z*91.));
  c+=mix(vec3(1.,.82,.62),vec3(.68,.82,1.),r.x)*b*smoothstep(.075,0.,d)*(.75+.25*sin(uTempo*(1.+3.*r.y)+r.x*40.));}
 return c;}
void main(){
 vec2 q=p;
 for(int i=0;i<3;i++){vec2 d=q-uLente[i].xy;float R=uLente[i].z;float r2=dot(d,d)+1e-4;if(R>0.){q-=d*min(R*R/r2,1.9)*smoothstep(R*7.,R*1.2,sqrt(r2));}}
 for(int i=0;i<2;i++){vec2 d=p-uOnda[i].xy;float r=length(d)+1e-4;float w=(r-uOnda[i].z)/(.35+uOnda[i].z*.12);q-=d/r*uOnda[i].w*exp(-w*w)*w;}
 vec3 luz=vec3(uAmb);
 for(int i=0;i<5;i++){if(uLuz[i].z<=0.)continue;float d=length(p-uLuz[i].xy)/uLuz[i].z;luz+=uCor[i]/(1.+d*d*.32);}
 vec3 c=vec3(0.);
 if(uTem>.5){vec2 uv=q/uVista*uCorte;uv.x*=uEsp;uv=clamp(uv+.5,0.,1.);vec3 v=texture2D(uVid,uv).rgb;c=v*luz;c=c/(1.+max(c-.8,0.)*.7);}
 float e=max(uEstrelas,1.-uTem);
 if(e>.003){vec3 s=ceu(q);c=c+s*e*(uTem>.5?clamp(1.2-dot(c,vec3(.6)),.0,1.):1.);if(uTem<.5)c+=(luz-uAmb)*vec3(.05,.04,.06);}
 for(int i=0;i<2;i++){float w=(length(p-uOnda[i].xy)-uOnda[i].z)/(.12+uOnda[i].z*.05);c+=vec3(1.,.78,.6)*abs(uOnda[i].w)*.35*exp(-w*w);}
 c=mix(c,vec3(1.,.97,.9),uClarao);
 gl_FragColor=vec4(c,1.);}`};

// Poeira do universo. uT percorre 0 a 10: ponto, explosão, galáxia girando, colapso.
export const POEIRA={
v:`attribute vec4 a;attribute vec3 dir;uniform float uT,uGiro,uEsc,uPx,uGrao;uniform vec3 uC1,uC2,uC3;varying vec4 cor;
void main(){
 float t=max(uT-.6,0.);
 float e=1.-exp(-1.5*t);
 float g=t*.22+a.w*.3;vec3 ex=dir*(.3+6.2*pow(a.x,.7))*e*(1.+.1*t);ex.xz=mat2(cos(g),-sin(g),sin(g),cos(g))*ex.xz;
 float r=.35+5.2*pow(a.y,.8)+1.3*pow(a.y,6.)*a.x;
 float cl=smoothstep(6.2+a.x*1.5,8.6+a.x*1.1,uT);
 float o=fract(a.z*2.)*2.-1.;float solto=step(.72,fract(a.x*57.3+a.w*13.7));
 float th=floor(a.z*2.)*3.14159-log(r+.2)*1.9+mix(o*pow(abs(o),.55)*.95,o*1.5708,solto)+uGiro*1.9/pow(r+.35,.85)+cl*cl*(3.+4./(r+.5));
 float alt=(a.w-.5)*(.95*exp(-r*.45)+.12);
 r*=mix(1.,.13,cl*cl);alt*=1.-cl*.7;
 vec3 d=vec3(cos(th)*r,alt,-sin(th)*r);
 float k=1.02;d.yz=mat2(cos(k),-sin(k),sin(k),cos(k))*d.yz;float z=-.32;d.xy=mat2(cos(z),-sin(z),sin(z),cos(z))*d.xy;
 float m=smoothstep(1.7+a.z*1.1,4.3+a.z*1.1,uT);
 vec3 q=mix(ex,d,m);
 vec4 mv=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*mv;
 float quente=exp(-t*1.1);
 vec3 c=mix(mix(uC1,uC2,smoothstep(.28,.60,a.w+.16*sin(th*2.+r*1.7))),uC3,smoothstep(2.4,.5,r)*m);
 c=mix(c,vec3(1.,.93,.8),clamp(quente+cl*.35,0.,1.));
 float brilho=.35+.65*pow(a.x,3.);
 float al=smoothstep(.58,.64,uT)*(1.-smoothstep(9.05+a.z*.35,9.6+a.z*.35,uT));
 cor=vec4(c*brilho,al);
 gl_PointSize=clamp(uGrao*(.45+1.5*pow(a.w,5.)+quente*1.2)*uEsc*uPx/-mv.z,1.,180.);
}`,
f:`precision mediump float;varying vec4 cor;uniform float uForca,uMole;void main(){float d=length(gl_PointCoord-.5)*2.;float g=mix(exp(-d*d*5.)+.7*exp(-d*d*28.),pow(max(1.-d,0.),2.),uMole);gl_FragColor=vec4(cor.rgb*cor.a*g*uForca*step(d,1.),1.);}`};

const VQ=`varying vec2 q;uniform float uL;void main(){q=position.xy*uL;gl_Position=projectionMatrix*modelViewMatrix*vec4(position.xy*uL,position.z,1.);}`;
export const BRILHO={v:VQ,
f:`precision highp float;varying vec2 q;uniform float uI,uL,uRisco;uniform vec3 uC;void main(){float r=length(q);float b=smoothstep(uL,uL*.35,r);
 float g=.22/(r*r+.12)+.06/(r+.12);float s=exp(-abs(q.y)*16.)*exp(-abs(q.x)*.55)*uRisco;
 vec3 c=uC*(g+s)+vec3(1.)*exp(-r*r*7.);gl_FragColor=vec4(c*uI*b,1.);}`};

const VE=`varying vec3 N,P,W;varying vec2 u;void main(){u=uv;P=position;N=normalize(normalMatrix*normal);W=normalize(-(modelViewMatrix*vec4(position,1.)).xyz);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

export const SOL={v:VE,
f:`precision highp float;varying vec3 N,P,W;uniform float uTempo,uVida;${RUIDO}
void main(){float mu=max(dot(normalize(N),normalize(W)),0.);float t=uTempo;
 vec3 w=P*2.6;vec3 des=vec3(fbm(w+t*.10,3),fbm(w+7.-t*.09,3),fbm(w+13.,3));
 float n=fbm(P*4.2+des*2.2+vec3(0.,t*.06,0.),5);
 float gr=vn(P*24.+des*5.+t*.35)*.6+vn(P*46.-t*.5)*.4;
 float faixa=smoothstep(.50,.72,n);float mancha=smoothstep(.33,.25,n);
 vec3 c=mix(vec3(1.,.68,.02),vec3(1.,.86,.10),smoothstep(.28,.56,n));
 c=mix(c,vec3(1.,.97,.60),faixa*.85);c*=.88+.26*gr;c=mix(c,vec3(.93,.42,.0),mancha*.6);
 c*=.62+.46*pow(mu,.55);c+=vec3(1.,.55,.08)*pow(1.-mu,3.)*.65;
 c=mix(vec3(1.,.95,.88)*1.25,c,uVida);
 gl_FragColor=vec4(c,1.);}`};
export const COROA={v:VQ,
f:`precision highp float;varying vec2 q;uniform float uTempo,uVida,uL;${RUIDO}
void main(){float r=length(q);if(r<.90)discard;vec2 d=q/r;float t=uTempo;
 float f=fbm(vec3(d*2.1,r*.55-t*.16),4);float f2=fbm(vec3(d*5.5,r*1.4-t*.34),4);
 float x=max(r-.97,0.);float raio=pow(f,1.6)*2.1*exp(-x*1.75)+pow(f2,2.5)*2.6*exp(-x*4.2);
 float arco=smoothstep(.50,.66,f2)*exp(-x*7.);
 vec3 c=vec3(1.,.66,.16)*raio*.75+vec3(1.,.86,.42)*exp(-x*9.)*.75+vec3(1.,.34,.10)*arco*.9+vec3(1.,.55,.12)*.13/(x+.35);
 gl_FragColor=vec4(c*smoothstep(uL,uL*.42,r)*uVida,1.);}`};

export const ESTRELA={v:VQ,
f:`precision highp float;varying vec2 q;uniform float uTempo,uVida,uL;${RUIDO}
void main(){float r=length(q);float t=uTempo;float a=atan(q.y,q.x);
 float pulso=.92+.08*sin(t*2.1)+.05*sin(t*5.3);
 float nuc=smoothstep(.50,.36,r);float halo=.17/(r*r+.10)+.05/(r+.05);
 vec2 k=abs(q);float cruz=(exp(-k.y*30.)*exp(-k.x*1.05)+exp(-k.x*30.)*exp(-k.y*1.05));
 vec2 z=abs(mat2(.7071,-.7071,.7071,.7071)*q);cruz+=.42*(exp(-z.y*34.)*exp(-z.x*2.3)+exp(-z.x*34.)*exp(-z.y*2.3));
 float raios=pow(vn(vec3(a*7.,t*.25,2.)),3.)*exp(-r*1.5)*.9;
 float gr=fbm(vec3(q*7.,t*.4),4);
 vec3 c=vec3(.36,.58,1.)*(halo+raios)+vec3(.78,.88,1.)*cruz*1.05+mix(vec3(.62,.80,1.),vec3(1.),gr*1.35)*nuc;
 float anel=exp(-pow((r-1.35)*7.,2.))*.05;c+=vec3(.5,.4,1.)*anel;
 gl_FragColor=vec4(c*pulso*uVida*smoothstep(uL,uL*.4,r),1.);}`};

// Superfície da lua e dos planetas, desenhada uma vez por astro (rgb = cor, a = relevo).
export const SUPERFICIE={
v:`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,
f:`precision highp float;varying vec2 u;uniform float uTipo;uniform vec3 uSem;${RUIDO}
float crateras(vec3 p,float e,float den){vec3 g=p*e,i=floor(g);float h=0.;
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 c=i+vec3(x,y,z);vec3 r=h33(c+uSem);if(r.x>den)continue;
  float R=.22+.48*fract(r.x*37.7+r.y);float d=length(g-c-.2-.6*r)/R;
  if(d<1.6){float f=smoothstep(.95,.25,d);h+=R*(-.55*f+.34*exp(-pow((d-1.)*5.,2.))+.05*exp(-d*d*60.));}}
 return h/e;}
void main(){float lo=u.x*6.2831853,la=(u.y-.5)*3.14159265;vec3 p=vec3(-cos(lo)*cos(la),sin(la),sin(lo)*cos(la));vec3 s=p+uSem;vec3 c;float h;
 if(uTipo<.5){
  float mar=smoothstep(.47,.60,fbm(s*1.7+fbm(s*3.,3)*.6,4));
  h=crateras(p,2.2,.42)*(1.-mar*.75)+crateras(p,5.,.5)*(1.-mar*.45)+crateras(p,12.,.55)+crateras(p,26.,.5)+(fbm(s*9.,5)-.5)*.05-mar*.03;
  c=mix(vec3(.80,.785,.75),vec3(.44,.44,.46),mar)*(.80+.42*fbm(s*14.,5))+h*.55;
 }else if(uTipo<1.5){
  float n=fbm(s*1.75+.9*fbm(s*3.5,4),7);float m=smoothstep(.60,.612,n);float gelo=smoothstep(.80,.90,abs(p.y)+.12*(fbm(s*5.,4)-.5));
  vec3 mar=mix(vec3(.012,.10,.30),vec3(.03,.38,.55),smoothstep(.49,.605,n));
  vec3 terra=mix(vec3(.13,.36,.12),vec3(.62,.51,.29),smoothstep(.42,.60,fbm(s*4.+5.,4)+.10*(1.-abs(p.y)*2.)));terra=mix(terra,vec3(.52,.47,.42),smoothstep(.70,.78,n));
  c=mix(mar,terra,m);c=mix(c,vec3(.93,.97,1.),gelo);h=m*(n-.55)*.55;
 }else if(uTipo<2.5){
  float o=fbm(s*vec3(3.,1.,3.),4);float y=p.y*9.+o*1.3+uSem.x;float b=.5+.5*sin(y)+.28*sin(y*2.7+1.);float fi=fbm(vec3(p.x*3.,p.y*26.,p.z*3.)+o*2.,5);
  c=mix(vec3(.60,.36,.20),vec3(.96,.85,.65),clamp(b*.75+fi*.4-.1,0.,1.));
  vec3 mc=normalize(vec3(.55,-.36,.75));vec3 dm=(p-mc)*vec3(1.,2.1,1.);float dd=length(dm);c=mix(c,vec3(.80,.32,.16)*(.8+.5*fi),smoothstep(.36,.22,dd+.05*o));h=0.;
 }else{
  float n=fbm(s*2.2+.7*fbm(s*5.,4),7);c=mix(vec3(.36,.13,.07),vec3(.86,.47,.25),smoothstep(.36,.66,n));
  float cal=smoothstep(.86,.93,abs(p.y)+.08*(fbm(s*6.,4)-.5));c=mix(c,vec3(.95,.92,.9),cal);
  float can=abs(fbm(s*2.6+20.,5)-.5);h=n*.12-.05*smoothstep(.03,.0,can)+crateras(p,6.,.3)*.7;c*=.7+.3*smoothstep(.0,.05,can);}
 gl_FragColor=vec4(c,h);}`};
export const ROCHA={v:VE,
f:`precision highp float;varying vec3 N,P,W;varying vec2 u;uniform sampler2D uTex;uniform float uTipo,uTempo,uVida,uRelevo;uniform vec3 uSolDir,uSolCor,uAr;uniform mat3 uGira;${RUIDO}
void main(){vec4 s=texture2D(uTex,u);vec3 n=normalize(N);vec3 c=s.rgb;vec2 e=vec2(1./1024.,1./512.);
 float hx=texture2D(uTex,u+vec2(e.x,0.)).a-texture2D(uTex,u-vec2(e.x,0.)).a,hy=texture2D(uTex,u+vec2(0.,e.y)).a-texture2D(uTex,u-vec2(0.,e.y)).a;
 vec3 pn=normalize(P);float cl=max(length(pn.xz),.12);vec3 L=vec3(pn.z,0.,-pn.x)/cl;vec3 No=cross(pn,L);
 vec3 t=uGira*L,b=uGira*No;vec3 nn=normalize(n-(t*hx/cl+b*hy)*uRelevo);
 float dif=max(dot(nn,uSolDir),0.);float dia=smoothstep(-.12,.25,dot(n,uSolDir));float mu=max(dot(n,normalize(W)),0.);
 float nuv=0.;if(uTipo>.5&&uTipo<1.5){vec3 q=P*2.4+vec3(uTempo*.02,0.,0.);nuv=smoothstep(.50,.72,fbm(q+1.3*fbm(q*1.8,3),5));
  float agua=step(c.r,c.b*.62);vec3 H=normalize(uSolDir+normalize(W));c+=agua*(1.-nuv)*pow(max(dot(n,H),0.),70.)*.8;}
 vec3 luz=uSolCor*dif*dia*1.28+vec3(.030,.034,.06);vec3 o=c*luz;o=mix(o,uSolCor*(.06+1.02*max(dot(n,uSolDir),0.)),nuv*.9);
 o+=uAr*pow(1.-mu,2.6)*(.06+1.15*max(dot(n,uSolDir)+.15,0.));
 o=mix(vec3(1.,.42,.12)*(.4+fbm(P*5.,4)*1.3),o,uVida);
 gl_FragColor=vec4(o,1.);}`};
export const HALO={v:VQ,
f:`precision highp float;varying vec2 q;uniform vec3 uAr,uSolDir;uniform float uVida;void main(){float r=length(q);float x=max(r-1.,0.);float l=.25+.75*max(dot(q/r,normalize(uSolDir.xy+1e-4))*.6+.4,0.);gl_FragColor=vec4(uAr*exp(-x*13.)*step(.985,r)*l*.62*uVida,1.);}`};
export const ANEL={
v:`varying vec3 P;void main(){P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
f:`precision highp float;varying vec3 P;uniform vec3 uSolCor,uSolLoc;uniform float uVida;${RUIDO}
void main(){float r=length(P.xy);float k=(r-1.35)/1.0;if(k<0.||k>1.)discard;
 float b=.35+.65*vn(vec3(r*34.,1.,1.));b*=.55+.45*vn(vec3(r*110.,3.,1.));b*=smoothstep(0.,.06,k)*smoothstep(1.,.93,k);b*=1.-.92*smoothstep(.028,.012,abs(k-.62));
 float pr=dot(P,uSolLoc);float som=pr<0.?smoothstep(.93,1.05,length(P-uSolLoc*pr)):1.;
 gl_FragColor=vec4(mix(vec3(.62,.50,.38),vec3(.97,.88,.74),vn(vec3(r*17.,5.,2.)))*uSolCor*(.12+.88*som),b*.93*uVida);}`};

// Buraco negro: cada raio de luz é curvado passo a passo (geodésica de Schwarzschild), por isso o disco aparece por cima e por baixo.
export const BURACO={v:VQ,
f:`precision highp float;varying vec2 q;uniform float uTempo,uVida,uL;${RUIDO}
void main(){
 vec2 s=q/.262;if(length(q)>uL)discard;vec3 x=vec3(s,11.),v=vec3(0.,0.,-1.);
 float inc=.20;vec3 nd=normalize(vec3(.26,cos(inc),sin(inc)));vec3 e1=normalize(cross(nd,vec3(0.,0.,1.))),e2=cross(nd,e1);
 vec3 hh=cross(x,v);float h2=dot(hh,hh);vec3 c=vec3(0.);float a=0.;float cap=0.;float ant=dot(x,nd);float mn=99.;
 for(int i=0;i<90;i++){float r=length(x);mn=min(mn,r);if(r<1.02){cap=1.;break;}if(x.z<-11.||a>.985||(r>14.&&dot(x,v)>0.))break;
  float dt=clamp(r*.115,.045,.9);v+=-1.5*h2*x/pow(r,5.)*dt;vec3 y=x+v*dt;float cur=dot(y,nd);
  if(ant*cur<0.){vec3 z=mix(x,y,ant/(ant-cur));float R=length(z);
   if(R>2.35&&R<7.2){float ph=atan(dot(z,e2),dot(z,e1));float om=2.6/pow(R,1.5);float an=ph+uTempo*om*1.8;
    float f=fbm(vec3(cos(an)*R*1.1,sin(an)*R*1.1,R*2.2-uTempo*.12),5);float fa=.45+.9*pow(f,1.6)*2.2;fa*=.7+.5*vn(vec3(R*7.,1.,2.));
    vec3 tg=normalize(cross(nd,z));float dop=pow(1./(1.-dot(tg,-normalize(v))*.50/sqrt(R*.55)),2.6);
    float te=pow(2.35/R,.9);vec3 co=mix(vec3(.95,.26,.05),vec3(1.,.66,.26),smoothstep(.25,.62,te));co=mix(co,vec3(1.,.95,.86),smoothstep(.55,1.,te*sqrt(dop)));
    float dn=smoothstep(2.35,2.75,R)*smoothstep(7.2,4.2,R)*fa;float al=clamp(dn*1.1,0.,1.);c+=(1.-a)*co*dn*dop*te*1.05;a+=(1.-a)*al*.86;}}
  ant=cur;x=y;}
 float anel=(1.-cap)*exp(-pow((mn-1.55)*7.,2.));c+=(1.-a)*vec3(1.,.83,.6)*anel*.8;
 a=max(a,cap);float bo=smoothstep(uL,uL*.8,length(q));c=1.-exp(-c*1.15);
 gl_FragColor=vec4(c*uVida*bo,a*uVida*bo);}`};
