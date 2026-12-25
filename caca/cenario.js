// O chão que passa embaixo: pintado uma vez por fase numa textura que emenda, com prédios e árvores em relevo e nuvens.
import * as THREE from 'three';
import {Enxame,TEX} from './efeitos.js';
export const ZC=-14;
const NOISE=`
float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13+p.y);}
// ruído que se repete a cada P células em y
float vn(vec2 p,float P){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=mod(i.y,P),b=mod(i.y+1.,P);return mix(mix(h2(vec2(i.x,a)),h2(vec2(i.x+1.,a)),f.x),mix(h2(vec2(i.x,b)),h2(vec2(i.x+1.,b)),f.x),f.y);}
float fbm(vec2 p,float P){float s=0.,a=.5;for(int i=0;i<OIT;i++){s+=a*vn(p+float(i)*vec2(17.3,0.),P);p*=2.;P*=2.;a*=.5;}return s;}
vec3 celula(vec2 p,float P){vec2 i=floor(p),f=fract(p);float d=9.,d2=9.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=i+g;c.y=mod(c.y,P);vec2 o=vec2(h2(c),h2(c+vec2(51.7,0.)));float q=length(g+o-f);if(q<d){d2=d;d=q;id=h2(c+vec2(9.1,0.));}else if(q<d2)d2=q;}return vec3(d,d2-d,id);}`;
const PINTA=`precision highp float;varying vec2 v;uniform vec2 uTam;uniform float uMask;
${NOISE.replace('OIT','6')}
#define LY uTam.y
const float TAU=6.28318;
// voltas inteiras por textura, para emendar em y
#define Y(k) (p.y/LY*TAU*float(k))
float suave(vec2 p,float P){return .72*vn(p,P)+.28*vn(p*2.+9.,P*2.);}
#if TIPO==0||TIPO==2
// distância à praia: negativa no mar
float costa(vec2 p){
#if TIPO==0
  return p.x+4.2*sin(Y(1)-2.36)+1.5*sin(Y(2)+1.3)+(fbm(p*.125+4.,LY*.125)-.5)*6.;
#else
  return -p.x-4.6*cos(Y(1)-1.57)+1.1*sin(Y(3))+(fbm(p*.125+14.,LY*.125)-.5)*5.;
#endif
}
#endif
#if TIPO==1
float rio(vec2 p){return abs(p.x-4.*(1.-cos(Y(1)-.785))-.7*sin(Y(3)-2.36))-1.25;}
#endif
#if TIPO==3
float meio(vec2 p){return p.x-4.6*(1.-cos(Y(1)-1.57))-.9*sin(Y(3)-4.7);}
float rio(vec2 p){float a=abs(meio(p))-2.9-1.1*vn(p*.25,LY*.25),b=abs(p.x+5.5+2.2*sin(Y(2)+1.)+.8*sin(Y(5)))-.45-.4*vn(p*.25+7.,LY*.25);return min(a,b);}
#endif
#if TIPO==4
float lago(vec2 p){float d=9.;for(int i=-1;i<=1;i++)d=min(d,length((p-vec2(-.5,12.+float(i)*LY))/vec2(9.5,6.8)));return (d-1.)*6.+(fbm(p*.25+7.,LY*.25)-.5)*7.;}
#endif
float altura(vec2 p){
#if TIPO==0
  float c=costa(p),t=smoothstep(.4,3.,c)*.25+smoothstep(4.5,9.,c)*(.3+3.4*pow(fbm(p*.25+9.,LY*.25),1.8)),i=fbm(p*.125+31.,LY*.125);t+=smoothstep(.6,.76,i)*smoothstep(-2.5,-4.5,c)*1.6;return t+fbm(p,LY)*.06;
#elif TIPO==1
  return .1*fbm(p,LY);
#elif TIPO==2
  float c=costa(p),r=1.-abs(2.*suave(p*vec2(.25,.5)+3.,LY*.5)-1.);return .3*smoothstep(.2,4.,c)+1.25*r*r*smoothstep(3.6,5.,c);
#elif TIPO==3
  float r=rio(p);vec3 k=celula(p*1.5,LY*1.5);return smoothstep(0.,.9,r)*((1.-k.x)*.42*(.6+.8*k.z)+.5*fbm(p*.25,LY*.25)+.12*fbm(p*4.,LY*4.));
#else
  return .9*pow(fbm(p*.125+3.,LY*.125),2.)+.05*fbm(p*2.,LY*2.);
#endif
}
vec3 quadra(vec2 p,float f){float a=h2(floor(p*3.2)),b=h2(floor(p*3.2)+31.);return mix(mix(vec3(.50,.48,.45),vec3(.58,.55,.51),a),vec3(.54,.39,.31),step(f,b)*.8);}
void main(){vec2 p=(v-vec2(.5,0.))*uTam;float e=uTam.x/900.,h=altura(p);vec2 g=vec2(altura(p+vec2(e,0.))-h,altura(p+vec2(0.,e))-h)/e;vec3 n=normalize(vec3(-g*.9,1.));float luz=clamp(dot(n,normalize(vec3(-.6,-.45,.66))),0.,1.);
  float f1=fbm(p*.5,LY*.5),f2=fbm(p*2.+5.,LY*2.),agua=0.,tipo=0.;vec3 c;
  // ruas a cada 1,25 unidade
  vec2 a=abs(fract(p*.8)-.5);float rua=smoothstep(.40,.43,max(a.x,a.y)),traco=step(.485,max(a.x,a.y))*step(.5,fract((a.x>a.y?p.y:p.x)*2.));vec3 asf=mix(vec3(.25,.26,.28),vec3(.72,.70,.60),traco);
#if TIPO==0
  float q=costa(p),il=smoothstep(.58,.66,fbm(p*.125+31.,LY*.125))*smoothstep(-2.5,-4.5,q),t=max(q,il*6.-1.);
  vec3 mar=mix(vec3(.01,.13,.30),vec3(.02,.33,.47),clamp(smoothstep(-8.,-.8,t)+.5*(f1-.5),0.,1.));mar=mix(mar,vec3(.13,.58,.62),smoothstep(-1.7,-.1,t));
  vec3 areia=mix(vec3(.90,.80,.60),vec3(.98,.91,.75),f2);{vec3 k=celula(p*3.,LY*3.);if(k.x<.2&&k.z>.45&&q<.95)areia=k.z>.8?vec3(.90,.22,.16):k.z>.62?vec3(.98,.80,.12):vec3(.12,.42,.75);}
  vec3 mata=mix(vec3(.05,.19,.08),vec3(.16,.36,.11),f2);mata=mix(mata,mix(vec3(.36,.33,.29),vec3(.52,.48,.42),f2),smoothstep(.7,1.25,length(g)));
  // calçadão de ondas, avenida e quadras
  float cid=smoothstep(1.6,1.62,q)*(1.-smoothstep(5.4,6.4,q+2.6*(f1-.5)));vec3 ter=areia;
  float onda=step(0.,sin(q*21.+2.*sin(Y(80))));ter=mix(ter,mix(vec3(.10),vec3(.93),onda),step(.95,q));vec3 av=mix(vec3(.23,.24,.26),vec3(.95),step(abs(q-1.45),.018)*step(.5,fract(p.y*1.5)));ter=mix(ter,av,step(1.28,q));
  vec3 tr=mix(mata,mix(quadra(p,.55),asf,rua),cid);ter=mix(ter,tr,step(1.62,q));if(il>.01&&q<.0)ter=mix(areia,mata,smoothstep(.5,1.,t));
  c=mix(mar,ter,smoothstep(-.06,.06,t));float esp=smoothstep(.16,.0,abs(t+.18+.12*sin(Y(40)+f1*9.)))+.7*smoothstep(.1,.0,abs(t+.75+.2*sin(Y(23)+f1*7.)));c=mix(c,vec3(.95,.98,1.),clamp(esp,0.,1.)*.75*step(t,.05));
  agua=1.-smoothstep(-.1,.02,t);c*=mix(.42+.88*luz,1.,agua);agua*=mix(.35,1.,smoothstep(0.,-3.,t));tipo=q>1.75&&cid>.5&&rua<.5?.5:(t>1.2&&cid<.3&&f1>.42&&length(g)<1.?1.:0.);
#elif TIPO==1
  float q=rio(p),pk=smoothstep(.60,.62,fbm(p*.125+21.,LY*.125)+.02*f2)*step(1.6,q);vec3 par=mix(vec3(.10,.27,.09),vec3(.26,.44,.15),f2);
  c=mix(quadra(p,.72),asf,rua);c=mix(c,par,pk);float x=abs(p.x+4.4);vec3 av=mix(vec3(.21,.22,.24),vec3(.93),step(abs(abs(x)-.36),.016)*step(.5,fract(p.y*1.2)));av=mix(av,vec3(.62,.16,.13),step(x,.09));c=mix(c,av,step(x,.72)*step(1.4,q));c=mix(c,vec3(.75,.73,.69),step(abs(x-.76),.045)*step(1.4,q));
  vec3 mg=mix(vec3(.23,.24,.25),vec3(.93),step(abs(fract((q-.25)*3.6)-.5),.05)*step(.5,fract(p.y*1.2))*step(.32,q)*step(q,1.25));mg=mix(mg,vec3(.86,.70,.20),step(abs(q-.79),.022));c=mix(c,mg,step(q,1.35));c=mix(c,par,step(q,.24));
  c=mix(mix(vec3(.17,.20,.15),vec3(.24,.27,.20),f1),c,smoothstep(-.03,.03,q));agua=(1.-smoothstep(-.1,.0,q))*.55;tipo=pk>.5?(f2>.45?1.:0.):q>1.5&&rua<.5&&x>.95?.5:0.;c*=.62+.5*luz;
#elif TIPO==2
  float t=costa(p);vec3 mar=mix(vec3(.0,.24,.45),vec3(.02,.52,.62),clamp(smoothstep(-9.,-2.5,t)+.6*(f1-.5),0.,1.));mar=mix(mar,vec3(.30,.83,.78),smoothstep(-3.4,-.2,t));
  float rec=smoothstep(.5,.62,f2*.55+f1*.5)*smoothstep(.9,.2,abs(t+4.2+1.2*sin(Y(4))));mar=mix(mar,vec3(.28,.33,.24),rec*.8);mar=mix(mar,vec3(1.),smoothstep(.12,.0,abs(t+5.2+1.2*sin(Y(4))+.4*(f2-.5)))*.7);
  vec3 areia=mix(vec3(.95,.88,.73),vec3(1.,.96,.86),f2);{vec3 k=celula(p*2.4,LY*2.4);if(k.x<.2&&k.z>.6&&t>.25&&t<1.2)areia=k.z>.85?vec3(.90,.22,.16):k.z>.72?vec3(.98,.80,.12):vec3(.12,.42,.75);}
  // falésias, coqueiral e dunas com lagoas
  float fal=smoothstep(.50,.54,fbm(p*.125+40.,LY*.125))*step(2.,t)*(1.-smoothstep(2.9,3.,t));float r=1.-abs(2.*suave(p*vec2(.25,.5)+3.,LY*.5)-1.);
  vec3 ver=mix(vec3(.24,.42,.14),vec3(.42,.56,.22),f2),dun=areia*(.97+.03*sin(p.y*16.+r*14.+p.x*3.));float lag=smoothstep(.36,.32,r)*smoothstep(4.4,5.,t);vec3 ter=mix(areia,ver,smoothstep(1.25,1.6,t+.5*(f2-.5))*(1.-smoothstep(3.6,4.5,t+(f1-.5)*2.)));ter=mix(ter,mix(vec3(.80,.38,.20),vec3(.93,.60,.36),f2),fal);ter=mix(ter,dun,smoothstep(3.6,4.5,t+(f1-.5)*2.));
  ter=mix(ter,mix(vec3(.05,.52,.60),vec3(.35,.80,.72),smoothstep(.18,.36,r)),lag);c=mix(mar,ter,smoothstep(-.06,.06,t));float esp=smoothstep(.16,.0,abs(t+.16+.12*sin(Y(40)+f1*9.)))+.6*smoothstep(.1,.0,abs(t+.8+.2*sin(Y(19)+f1*7.)));c=mix(c,vec3(1.),clamp(esp,0.,1.)*.75*step(t,.05));
  agua=1.-smoothstep(-.1,.02,t);c*=mix(vec3(.62,.60,.58)+vec3(.58,.57,.54)*luz,vec3(1.),max(agua,lag));agua=max(agua*mix(.35,1.,smoothstep(0.,-3.,t)),lag*.9);tipo=t>1.5&&t<4.&&fal<.1&&f1>.44?1.:0.;
#elif TIPO==3
  float r=rio(p);vec3 k=celula(p*1.5,LY*1.5);vec3 mata=mix(vec3(.035,.14,.05),vec3(.14,.33,.09),k.z*.7+f2*.4);mata=mix(mata,vec3(.40,.47,.10),step(.93,k.z)*.7);mata=mix(mata,vec3(.62,.28,.42),step(.985,k.z));mata*=.55+.45*smoothstep(0.,.3,k.y);
  // encontro das águas: rio Negro escuro, Solimões barrento
  float enc=meio(p)+1.1*sin(Y(7)+f1*5.)*.5+.7*(f1-.5);vec3 ag=mix(mix(vec3(.05,.06,.06),vec3(.09,.09,.08),f1),mix(vec3(.50,.38,.21),vec3(.62,.49,.29),f1),smoothstep(-.08,.08,enc+.25*(f2-.5)));if(p.x<-3.&&abs(meio(p))>4.5)ag=mix(vec3(.13,.11,.08),vec3(.19,.16,.10),f1);
  c=mix(ag,mix(vec3(.78,.66,.46),mata,smoothstep(.12,.5,r+.35*(f2-.5))),smoothstep(-.05,.05,r));agua=1.-smoothstep(-.12,.0,r);c*=mix(.38+1.05*luz,1.,agua);agua*=.7;tipo=r>1.&&k.z>.5?1.:0.;
#else
  vec2 cel=vec2(4.,6.),id=floor(p/cel),f=fract(p/cel);float s=h2(vec2(id.x,mod(id.y,LY/cel.y))+3.),campo=step(.45,h2(vec2(id.x,mod(id.y,LY/cel.y))+8.));vec3 solo=mix(vec3(.55,.27,.15),vec3(.70,.41,.22),f1),gra=mix(vec3(.30,.42,.15),vec3(.45,.54,.22),f2);
  c=mix(solo,gra,smoothstep(.40,.56,f2*.5+f1*.5));vec2 m=min(f,1.-f)*cel;float bo=min(m.x,m.y);
  // superquadras: gramado, faixa de árvores e vias
  c=mix(c,mix(gra,gra*1.12,step(.5,fract(p.x*2.))),campo);c=mix(c,vec3(.27,.26,.28),campo*step(bo,.2));c=mix(c,vec3(.86,.80,.70),campo*step(abs(bo-.24),.035));
  float x=abs(p.x+5.6);vec3 ex=mix(vec3(.24,.23,.25),vec3(.95,.90,.75),step(abs(fract(x*1.7)-.5),.045)*step(.5,fract(p.y)));ex=mix(ex,gra,step(abs(x-1.05),.13));c=mix(c,ex,step(x,1.7));
  float lg=lago(p);agua=1.-smoothstep(-.06,.06,lg);c=mix(c,mix(vec3(.80,.62,.42),gra,step(.35,lg)),step(lg,.6)*(1.-step(x,1.7)));c=mix(c,mix(vec3(.10,.26,.38),vec3(.20,.38,.46),f1),agua);c*=mix(.55+.65*luz,1.,agua);c=c*vec3(1.08,.92,.86)+vec3(.02,.0,.02);
  tipo=agua>.05||x<1.9?0.:campo>.5?(bo>.9&&s>.15?.5:bo>.34&&bo<.75?1.:0.):(f2>.55?1.:0.);
#endif
  if(uMask>.5)gl_FragColor=vec4(agua,tipo,h*.3,1.);else gl_FragColor=vec4(c,1.-agua);}`;
const CHAO=`precision highp float;uniform sampler2D t,r;uniform float uT,uD;uniform vec2 uTam;uniform vec3 uSol;varying vec2 v;varying vec2 w;
void main(){vec4 c=texture2D(t,vec2(v.x,v.y+uD));vec2 p=vec2(w.x,w.y+uD*uTam.y);float ag=1.-c.a;vec3 k=c.rgb;
  float a=texture2D(r,p*.055+vec2(uT*.012,uT*.02)).r,b=texture2D(r,p*.083-vec2(uT*.017,uT*.006)).r,d=texture2D(r,p*.31).r;k*=mix(.86+.28*d,1.,ag);
  float o=a+b-1.;k+=ag*(o*.16*k+uSol*pow(clamp(1.-abs(o)*2.6,0.,1.),9.)*.13);gl_FragColor=vec4(k*.9,1.);}`;
const R=Math.random;
// Pontos conhecidos, modelados no Blender (pasta blender/): folha 2x2 por fase; cada um com largura, centro acima da base e se fica na água
export const LUGARES=[
  {arq:'rio',m:[['Pão de Açúcar',7.4,.8,1],['Cristo Redentor',6.8,.9,0],['Maracanã',6.2,.3,0],['Arcos da Lapa',7.2,.75,0]]},
  {arq:'saopaulo',m:[['Ponte Estaiada',8.2,.9,1],['MASP',6.6,.75,0],['Edifício Copan',6.8,1,0],['Farol Santander',6.6,1.35,0]]},
  {arq:'nordeste',m:[['Jangadas',6,.45,1],['Morro Dois Irmãos',7.2,.85,1],['Farol da Barra',6.6,1,0],['Elevador Lacerda',7.2,1.1,0]]},
  {arq:'amazonia',m:[['Barco regional',6.2,.5,1],['Vitórias-régias',5.8,.05,1],['Teatro Amazonas',6.6,.95,0],['Aldeia',6.6,.4,0]]},
  {arq:'brasilia',m:[['Ponte JK',10,.5,1],['Congresso Nacional',7.4,.85,0],['Catedral',6,1,0],['Museu Nacional',6.6,.5,0]]}];
const TOM=[{agua:[1,.98,.86],nuvem:[1,1,1],luz:[1,1,.97]},{agua:[.8,.8,.7],nuvem:[.93,.94,.97],luz:[.96,.96,.98]},{agua:[1,1,.92],nuvem:[1,1,1],luz:[1.04,1.02,.97]},{agua:[.9,.8,.55],nuvem:[.95,1,.98],luz:[.98,1,.92]},{agua:[1,.66,.4],nuvem:[1,.80,.72],luz:[1.08,.93,.84]}];
const GRANDE=1.25,INCL=.55; // quanto a altura sobe na tela, para ver a frente dos prédios
const LUZ=`vec3 luz(vec3 n){return vec3(.42,.46,.54)+vec3(.74,.69,.60)*max(0.,dot(n,normalize(vec3(-.55,-.5,.7))));}`;
const PREDIO={v:'varying vec3 n,q,c,t;void main(){n=normal;vec3 e=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));q=(position+vec3(.5,.5,0.))*e;t=e;c=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
  f:`varying vec3 n,q,c,t;uniform vec3 uL;${LUZ}void main(){vec3 k=c;if(n.z>.5){vec2 b=min(q.xy,t.xy-q.xy);k*=min(b.x,b.y)<.035?1.12:.86;vec2 m=q.xy/t.xy;if(t.z>.9&&m.x>.3&&m.x<.62&&m.y>.35&&m.y<.7)k*=.72;}else{float a=abs(n.x)>.5?q.y:q.x;vec2 j=fract(vec2(a*7.,q.z*5.));if(j.x>.3&&j.y>.4&&q.z<t.z-.07)k=mix(k,vec3(.16,.21,.27),.78);}gl_FragColor=vec4(k*luz(n)*uL,1.);}`};
const COPA={v:'varying vec3 n,c;void main(){n=normal;c=instanceColor*(.62+.5*position.z);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',f:`varying vec3 n,c;uniform vec3 uL;${LUZ}void main(){gl_FragColor=vec4(c*luz(normalize(n))*uL,1.);}`};
// coqueiro: tronco e folhas em estrela, altura 1
function coqueiro(){const p=[],T=(...a)=>a.forEach(v=>p.push(...v)),w=.035;T([-w,0,0],[w,0,0],[w,0,1],[-w,0,0],[w,0,1],[-w,0,1]);for(let i=0;i<9;i++){const a=i/9*6.283,c=Math.cos(a),s=Math.sin(a),n=[-s*.15,c*.15],A=[0,0,1.04],B=[c*.42+n[0],s*.42+n[1],1.06],C=[c*.42-n[0],s*.42-n[1],1.0],D=[c*.85,s*.85,.82];T(A,C,B,B,C,D)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.computeVertexNormals();const n=g.attributes.normal;for(let i=0;i<n.count;i++)if(n.getZ(i)<0)n.setXYZ(i,-n.getX(i),-n.getY(i),-n.getZ(i));return g}
export class Cenario{
  constructor(cena,rd){this.rd=rd;this.cena=cena;this.g=new THREE.Group();cena.add(this.g);this.d=0;this.t=0;this.folhas={};
    this.rel=new THREE.Group();this.rel.matrixAutoUpdate=false;this.rel.matrix.set(1,0,0,0, 0,1,INCL,0, 0,0,1,ZC, 0,0,0,1);this.g.add(this.rel);
    this.nuvBaixa=new Enxame(cena,TEX.nuvem(),16,{ordem:3});this.nuvens=[];
    const n=256,px=new Uint8Array(n*n*4);const vals=[8,16,32,64].map(P=>Array.from({length:P*P},R));for(let y=0;y<n;y++)for(let x=0;x<n;x++){let s=0,a=.5;[8,16,32,64].forEach((P,q)=>{const u=x/n*P,w=y/n*P,i=u|0,j=w|0,f=u-i,g=w-j,F=f*f*(3-2*f),G=g*g*(3-2*g),V=(a,b)=>vals[q][(b%P)*P+a%P];s+=a*((V(i,j)*(1-F)+V(i+1,j)*F)*(1-G)+(V(i,j+1)*(1-F)+V(i+1,j+1)*F)*G);a*=.5});const k=Math.max(0,Math.min(255,(s/.94-.5)*1.7*255+128));px.set([k,k,k,255],(y*n+x)*4)}
    this.ruido=new THREE.DataTexture(px,n,n);this.ruido.wrapS=this.ruido.wrapT=THREE.RepeatWrapping;this.ruido.magFilter=THREE.LinearFilter;this.ruido.minFilter=THREE.LinearMipmapLinearFilter;this.ruido.generateMipmaps=true;this.ruido.needsUpdate=true}
  folha(i){const l=LUGARES[i];if(!l)return null;return this.folhas[i]||=new THREE.TextureLoader().load(new URL(`arte/${l.arq}.webp`,import.meta.url).href,t=>{t.anisotropy=4;this.rd.initTexture(t)},undefined,()=>{this.folhas[i].falhou=true})}
  // larg: largura visível do chão, em unidades
  monta(tipo,larg,leve){if(tipo!==this.tipo)this.d=-58;this.tipo=tipo;this.larg=larg;this.leve=leve;this.desmonta();const T=new THREE.Vector2(Math.max(24,Math.ceil(larg*1.08)),96);this.T=T;
    const teto=Math.min(4096,this.rd.capabilities.maxTextureSize),w=T.x>32&&!leve?2048:1024,h=Math.min(teto,T.x>32?(leve?2048:4096):4096);
    const pinta=(w,h,mask,mip)=>{const rt=new THREE.WebGLRenderTarget(w,h,{depthBuffer:false,wrapT:THREE.RepeatWrapping,generateMipmaps:mip,minFilter:mip?THREE.LinearMipmapLinearFilter:THREE.NearestFilter,anisotropy:4});const m=new THREE.ShaderMaterial({uniforms:{uTam:{value:T},uMask:{value:mask}},defines:{TIPO:tipo},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:PINTA,depthTest:false});
      const s=new THREE.Scene(),q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),m);q.frustumCulled=false;s.add(q);this.rd.setRenderTarget(rt);this.rd.render(s,new THREE.Camera());return[rt,m]};
    const[rt,m1]=pinta(w,h,0,true);this.rt=rt;const mw=96,mh=Math.round(mw*T.y/T.x),[rm,m2]=pinta(mw,mh,1,false),px=new Uint8Array(mw*mh*4);this.rd.readRenderTargetPixels(rm,0,0,mw,mh,px);this.rd.setRenderTarget(null);rm.dispose();m1.dispose();m2.dispose();this.px=px;this.mw=mw;this.mh=mh;
    this.mat=new THREE.ShaderMaterial({uniforms:{t:{value:rt.texture},r:{value:this.ruido},uT:{value:0},uD:{value:0},uTam:{value:T},uSol:{value:new THREE.Color(...TOM[tipo].agua)}},vertexShader:'varying vec2 v,w;uniform vec2 uTam;void main(){v=vec2(uv.x,uv.y);w=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:CHAO,depthWrite:true});
    this.plano=new THREE.Mesh(new THREE.PlaneGeometry(T.x,T.y),this.mat);this.plano.position.z=ZC;this.plano.renderOrder=0;this.g.add(this.plano);this.enfeita();
    this.nuvens=Array.from({length:7},(_,i)=>({x:(R()-.5)*larg,y:(i/7-.5)*52,z:-9+R()*5,s:7+R()*9,a:.16+R()*.24,r:(R()-.5)*.5}))}
  desmonta(){const solta=o=>{o.geometry?.dispose();o.material?.dispose()};this.plano&&(solta(this.plano),this.g.remove(this.plano));this.rel.traverse(solta);this.rel.clear();this.rt?.dispose();this.inst=[];this.vagas=[]}
  // o que há no chão em (x, y da textura): água 0 a 1 e tipo (0 livre, .5 cidade, 1 mata)
  olha(x,y){const u=x/this.T.x+.5,v=((y/this.T.y)%1+1)%1;if(u<0||u>=1)return[0,0];const i=((v*this.mh|0)*this.mw+(u*this.mw|0))*4;return[this.px[i]/255,this.px[i+1]/255,this.px[i+2]/255/.3]}
  // água no ponto da tela (coordenadas do jogo levadas ao chão)
  agua(x,y,k){return this.olha(x*k,y*k+this.T.y/2+this.d)[0]>.5}
  // quatro vagas por volta, a cada 24 unidades: procura o melhor lugar para cada ponto conhecido
  reserva(){const f=this.folha(this.tipo);this.folha(this.tipo+1);this.vagas=LUGARES[this.tipo].m.map(([nome,l,s0,mar],i)=>{const w=l*GRANDE,sobe=s0*GRANDE;let m=-1,x=0,y=0;for(let a=-3;a<=3;a+=.5)for(let b=5;b<=19;b+=1){let n=0,k=0;for(let u=-1;u<=1;u+=.25)for(let q=-1;q<=1;q+=.25)if(u*u+q*q<=1){k++;if((this.olha(a+u*w*.42,i*24+b+q*w*.3)[0]>.2)===!!mar)n++}const t=n/k-Math.abs(a)*.012-Math.abs(b-12)*.006;if(t>m){m=t;x=a;y=i*24+b}}
      const g=new THREE.PlaneGeometry(w,w),uv=g.attributes.uv;for(let q=0;q<4;q++)uv.setXY(q,(uv.getX(q)+i%2)/2,(uv.getY(q)+(i<2?1:0))/2);const s=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{t:{value:f},uL:{value:new THREE.Vector3(...TOM[this.tipo].luz)}},transparent:true,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D t;uniform vec3 uL;varying vec2 v;void main(){vec4 c=texture2D(t,v);gl_FragColor=vec4(c.rgb*uL,c.a);}'}));
      s.renderOrder=2;s.position.set(x,0,.03);s.visible=false;this.rel.add(s);return{nome,w,sobe,x,y,s,inst:[]}})}
  enfeita(){this.reserva();const Ty=this.T.y,tp=this.tipo,pr=[],ar=[],max=(this.leve?520:1300)*(tp===1?1.7:1),cores=[['#efe8da','#d9cfbf','#c98f6c','#a9bac4','#f7f3ea','#e3c9a0'],['#c9c3b8','#aeb3b8','#d8d0c2','#8f989f','#bfae98','#e2ddd2'],['#f5efe0'],['#8a6a45'],['#f4f0e6','#e6dfd2','#dcd8cf']][tp];
    const vaga=(x,y)=>this.vagas.findIndex(v=>{let d=y-v.y;d-=Math.round(d/Ty)*Ty;return Math.abs(x-v.x)<v.w*.52&&d>-v.w*.5&&d<v.w*.5+v.sobe});
    for(let i=0;i<14000&&pr.length+ar.length<max;i++){let x=(R()-.5)*this.T.x,y=R()*Ty;const[a,t]=this.olha(x,y);if(a>.05)continue;if(t>.3&&t<.7&&pr.length<max*.75){if(tp===4){x=Math.round(x*1.2)/1.2;y=Math.round(y*.9)/.9}else{x=(Math.floor(x*.8)+.28+.44*(R()<.5?0:1))/.8;y=(Math.floor(y*.8)+.28+.44*(R()<.5?0:1))/.8}
        if(this.olha(x,y)[0]>.05)continue;const h=tp===4?.45:tp===1?.5+Math.pow(R(),1.9)*4.4:.4+Math.pow(R(),2.4)*2.3,d=R()<.5;pr.push([x,y,tp===4?(d?.95:.26):.36+R()*.16,tp===4?(d?.26:.95):.36+R()*.16,h,cores[R()*cores.length|0],vaga(x,y)])}else if(t>.7&&ar.length<max*(tp===2?.22:.5))ar.push([x,y,tp===2?.5+R()*.35:.17+R()*.24*(tp===3?1.5:1),R(),0,0,vaga(x,y)])}
    const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),EZ=new THREE.Vector3(0,0,1),P=new THREE.Vector3(),S=new THREE.Vector3(),C=new THREE.Color(),uL={value:new THREE.Vector3(...TOM[tp].luz).multiplyScalar(.9)};
    // o que está numa vaga fica em malha própria, que some quando o ponto conhecido aparece
    const faz=(geo,mat,todos,fn,ord)=>{for(let g=-1;g<this.vagas.length;g++){const l=todos.filter(e=>e[6]===g);if(!l.length)continue;const c=g<0?2:1,m=new THREE.InstancedMesh(geo,mat,l.length*c);m.frustumCulled=false;m.renderOrder=ord;l.forEach((e,i)=>{for(let k=0;k<c;k++){Q.identity();fn(e);P.y+=g<0?(k-1)*Ty:0;M.compose(P,Q,S);m.setMatrixAt(i*c+k,M);m.setColorAt(i*c+k,C)}});this.rel.add(m);g<0?this.inst.push(m):this.vagas[g].inst.push(m)}};
    const sg=new THREE.BufferGeometry();{const v=[],a=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]];for(const[q,w]of[[0,1],[1,2],[2,3],[3,0]]){const A=a[q],B=a[w];v.push(...A,0,...B,0,...B,1,...A,0,...B,1,...A,1)}v.push(-.5,-.5,1,.5,-.5,1,.5,.5,1,-.5,-.5,1,.5,.5,1,-.5,.5,1);sg.setAttribute('position',new THREE.Float32BufferAttribute(v,3))}
    const sm=new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexShader:'void main(){vec4 p=instanceMatrix*vec4(position.xy,0.,1.);p.xy+=vec2(.6,.5)*position.z*length(instanceMatrix[2].xyz);p.z=.02;gl_Position=projectionMatrix*modelViewMatrix*p;}',fragmentShader:'void main(){gl_FragColor=vec4(.03,.05,.09,.40);}',transparent:true,depthWrite:true,depthFunc:THREE.LessDepth});
    const pred=e=>{P.set(e[0],e[1],0);S.set(e[2],e[3],e[4]);C.set(e[5]).convertLinearToSRGB()},arv=e=>{P.set(e[0],e[1],0);S.setScalar(e[2]);if(tp===2){Q.setFromAxisAngle(EZ,e[3]*6);C.setRGB(.20+e[3]*.14,.42+e[3]*.12,.14)}else if(tp===4)C.setRGB(.30+e[3]*.14,.42+e[3]*.10,.16);else C.setRGB(.10+e[3]*.11,.27+e[3]*.13,.09)};
    const cx=new THREE.BoxGeometry(1,1,1);cx.translate(0,0,.5);const mat=(s,o)=>new THREE.ShaderMaterial({uniforms:{uL},vertexShader:s.v,fragmentShader:s.f,...o});faz(sg,sm,pr,pred,1);faz(cx,mat(PREDIO),pr,pred,1);
    let cop,som;if(tp===2){cop=coqueiro();som=cop}else{cop=new THREE.IcosahedronGeometry(1,1);cop.scale(1,1,.85);cop.translate(0,0,.75);som=new THREE.CircleGeometry(.95,10);som.translate(0,0,.7)}faz(som,sm,ar,arv,1);faz(cop,mat(COPA,{side:THREE.DoubleSide}),ar,arv,1)}
  passo(dt,v){this.t+=dt;this.d+=v*dt;if(!this.mat)return;const Ty=this.T.y;this.mat.uniforms.uT.value=this.t;this.mat.uniforms.uD.value=(this.d/Ty)%1;const o=((this.d%Ty)+Ty)%Ty;for(const m of this.inst)m.position.y=Ty/2-o;
    for(let i=0;i<this.vagas.length;i++){const g=this.vagas[i],n=Math.ceil((this.d+Ty/2-24-g.y)/Ty),y=n*Ty-Ty/2-this.d,on=((n+i)%2+2)%2===0&&!g.s.material.uniforms.t.value.falhou;g.s.visible=on&&g.y+y<26;g.s.position.y=g.y+y+g.sobe;for(const m of g.inst){m.visible=!on;m.position.y=y}g.tela=on?g.y+y:99}
    // os prédios moram em y de 0 a Ty da textura; o plano mostra o trecho que começa em d
    this.nuvBaixa.limpa();const tom=TOM[this.tipo].nuvem;for(const n of this.nuvens){n.y-=(v*1.25+1)*dt;if(n.y<-28){n.y=28+R()*6;n.x=(R()-.5)*this.larg}this.nuvBaixa.poe(n.x,n.y,n.z,n.s*1.5,n.s,n.r,...tom,n.a)}this.nuvBaixa.manda()}
}
