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
const PINTA=`precision highp float;varying vec2 v;uniform vec2 uTam;uniform int uTipo;uniform float uMask;
${NOISE.replace('OIT','6')}
#define LY uTam.y
const float TAU=6.28318;
float costa(vec2 p){float y=p.y/LY*TAU;return p.x+3.5*sin(y)+2.2*sin(y*2.+1.3)+(fbm(p*.125+4.,LY*.125)-.5)*9.;}
float rio(vec2 p){float y=p.y/LY*TAU;return abs(p.x-3.6*sin(y+.6)-1.8*sin(y*3.))-1.7-1.2*vn(p*.25,LY*.25);}
float altura(vec2 p){
  if(uTipo==0){float c=costa(p);float t=smoothstep(.4,7.,c)*(.35+2.6*pow(fbm(p*.25+9.,LY*.25),2.));float i=fbm(p*.125+31.,LY*.125);t+=smoothstep(.62,.8,i)*smoothstep(-1.5,-3.5,c)*1.2;return t+fbm(p,LY)*.06;}
  if(uTipo==1){float r=rio(p);vec3 k=celula(p*1.5,LY*1.5);float cp=(1.-k.x)*.42*(.6+.8*k.z);return smoothstep(0.,.9,r)*(cp+.5*fbm(p*.25,LY*.25)+.12*fbm(p*4.,LY*4.));}
  return 1.3*pow(fbm(p*.125+3.,LY*.125),2.)+.05*fbm(p*2.,LY*2.);}
void main(){vec2 p=(v-vec2(.5,0.))*uTam;float e=uTam.x/900.,h=altura(p);vec2 g=vec2(altura(p+vec2(e,0.))-h,altura(p+vec2(0.,e))-h)/e;vec3 n=normalize(vec3(-g*.9,1.));float luz=clamp(dot(n,normalize(vec3(-.55,.6,.62))),0.,1.);
  float f1=fbm(p*.5,LY*.5),f2=fbm(p*2.+5.,LY*2.),agua=0.,tipo=0.;vec3 c;
  if(uTipo==0){float q=costa(p),il=smoothstep(.6,.68,fbm(p*.125+31.,LY*.125))*smoothstep(-1.5,-3.5,q);float t=max(q,il*6.-1.);
    vec3 mar=mix(vec3(.015,.15,.29),vec3(.03,.36,.44),clamp(smoothstep(-7.,-.8,t)+.5*(f1-.5),0.,1.));mar=mix(mar,vec3(.16,.62,.60),smoothstep(-1.6,-.1,t));
    vec3 areia=mix(vec3(.86,.76,.56),vec3(.95,.87,.70),f2);vec3 mata=mix(vec3(.07,.20,.09),vec3(.17,.33,.11),f2);mata=mix(mata,vec3(.42,.40,.33),smoothstep(.55,1.1,length(g))*.8);
    float cid=smoothstep(1.2,1.5,q)*(1.-smoothstep(4.6,5.4,q+2.*(f1-.5)))*smoothstep(.42,.5,fbm(p*.125+50.,LY*.125)+.06);
    vec2 b=fract(p*vec2(.8,.8)),a=abs(b-.5);float rua=smoothstep(.40,.43,max(a.x,a.y));vec3 cc=mix(mix(vec3(.50,.47,.43),vec3(.66,.52,.42),h2(floor(p*3.2)+vec2(0.,0.))),vec3(.24,.25,.27),rua);
    vec3 ter=mix(areia,mix(mata,cc,cid),smoothstep(.75,1.15,t+.3*(f2-.5)));c=mix(mar,ter,smoothstep(-.06,.06,t));agua=1.-smoothstep(-.1,.02,t);c*=mix(.45+.85*luz,1.,agua);agua*=mix(.35,1.,smoothstep(0.,-3.,t));tipo=cid*(1.-rua)>.5?.5:(t>1.6&&f1>.5?1.:0.);}
  else if(uTipo==1){float r=rio(p);vec3 k=celula(p*1.5,LY*1.5);vec3 mata=mix(vec3(.035,.13,.05),vec3(.13,.30,.09),k.z*.7+f2*.4);mata=mix(mata,vec3(.36,.42,.10),step(.93,k.z)*.7);mata=mix(mata,vec3(.50,.24,.36),step(.985,k.z));mata*=.55+.45*smoothstep(0.,.3,k.y);
    vec3 ag=mix(vec3(.23,.17,.09),vec3(.33,.25,.13),f1);c=mix(ag,mix(vec3(.74,.62,.42),mata,smoothstep(.12,.5,r+.35*(f2-.5))),smoothstep(-.05,.05,r));agua=1.-smoothstep(-.12,.0,r);c*=mix(.38+1.05*luz,1.,agua);agua*=.7;tipo=r>1.2&&k.z>.6?1.:0.;}
  else{vec2 q=p+vec2(0.);vec2 cel=vec2(4.,6.),id=floor(q/cel),f=fract(q/cel);float s=h2(vec2(id.x,mod(id.y,LY/cel.y))+3.);vec3 solo=mix(vec3(.50,.27,.15),vec3(.64,.40,.20),f1);vec3 cer=mix(solo,vec3(.36,.36,.14),smoothstep(.42,.62,f2*.6+f1*.4));
    vec3 lav=s<.3?vec3(.55,.46,.17):s<.55?vec3(.24,.38,.12):s<.75?vec3(.58,.31,.17):vec3(.70,.60,.30);float lin=.5+.5*sin((s<.5?p.x:p.y)*26.);lav*=.9+.12*lin;vec2 a=min(f,1.-f)*cel;float borda=smoothstep(.08,.14,min(a.x,a.y));
    float campo=step(.5,h2(vec2(id.x,mod(id.y,LY/cel.y))+8.));c=mix(cer,mix(vec3(.66,.42,.26),lav,borda),campo);
    vec2 cc=(f-.5)*cel;float rr=length(cc);if(campo>.5&&s>.62&&rr<1.85){c=mix(vec3(.13,.36,.13),vec3(.20,.44,.15),.5+.5*sin(rr*34.));c*=abs(atan(cc.y,cc.x)-s*4.+2.)<.03?1.4:1.;c=mix(vec3(.66,.42,.26),c,smoothstep(1.85,1.78,rr));}
    float x=abs(p.x+5.2+1.2*sin(p.y/LY*TAU));c=mix(vec3(.22,.21,.23),c,smoothstep(.34,.38,x));c=mix(vec3(.9,.75,.3),c,smoothstep(.025,.04,x));
    float lg=fbm(p*.125+77.,LY*.125)-.60;agua=smoothstep(.0,.012,lg);c=mix(c,mix(vec3(.30,.26,.34),vec3(.55,.36,.32),f1),agua);c*=mix(.5+.75*luz,1.,agua);c=c*vec3(1.08,.86,.80)+vec3(.02,.0,.03);tipo=campo<.5&&agua<.1&&x>.8?(s>.8?.5:1.):0.;}
  if(uMask>.5)gl_FragColor=vec4(agua,tipo,h*.3,1.);else gl_FragColor=vec4(c,1.-agua);}`;
const CHAO=`precision highp float;uniform sampler2D t,r;uniform float uT,uD;uniform vec2 uTam;uniform vec3 uSol;varying vec2 v;varying vec2 w;
void main(){vec4 c=texture2D(t,vec2(v.x,v.y+uD));vec2 p=vec2(w.x,w.y+uD*uTam.y);float ag=1.-c.a;vec3 k=c.rgb;
  float a=texture2D(r,p*.055+vec2(uT*.012,uT*.02)).r,b=texture2D(r,p*.083-vec2(uT*.017,uT*.006)).r,d=texture2D(r,p*.31).r;k*=mix(.86+.28*d,1.,ag);
  float o=a+b-1.;k+=ag*(o*.16*k+uSol*pow(clamp(1.-abs(o)*2.6,0.,1.),9.)*.30);gl_FragColor=vec4(k,1.);}`;
const R=Math.random;
export class Cenario{
  constructor(cena,rd){this.rd=rd;this.cena=cena;this.g=new THREE.Group();cena.add(this.g);this.d=0;this.t=0;
    this.nuvBaixa=new Enxame(cena,TEX.nuvem(),16,{ordem:3});this.nuvens=[];
    const n=256,px=new Uint8Array(n*n*4);const vals=[8,16,32,64].map(P=>Array.from({length:P*P},R));for(let y=0;y<n;y++)for(let x=0;x<n;x++){let s=0,a=.5;[8,16,32,64].forEach((P,q)=>{const u=x/n*P,w=y/n*P,i=u|0,j=w|0,f=u-i,g=w-j,F=f*f*(3-2*f),G=g*g*(3-2*g),V=(a,b)=>vals[q][(b%P)*P+a%P];s+=a*((V(i,j)*(1-F)+V(i+1,j)*F)*(1-G)+(V(i,j+1)*(1-F)+V(i+1,j+1)*F)*G);a*=.5});const k=Math.max(0,Math.min(255,(s/.94-.5)*1.7*255+128));px.set([k,k,k,255],(y*n+x)*4)}
    this.ruido=new THREE.DataTexture(px,n,n);this.ruido.wrapS=this.ruido.wrapT=THREE.RepeatWrapping;this.ruido.magFilter=THREE.LinearFilter;this.ruido.minFilter=THREE.LinearMipmapLinearFilter;this.ruido.generateMipmaps=true;this.ruido.needsUpdate=true}
  // larg: largura visível do chão, em unidades
  monta(tipo,larg,leve){this.tipo=tipo;this.larg=larg;this.leve=leve;this.desmonta();const T=new THREE.Vector2(Math.max(24,Math.ceil(larg*1.08)),96);this.T=T;
    const teto=Math.min(4096,this.rd.capabilities.maxTextureSize),w=T.x>32&&!leve?2048:1024,h=Math.min(teto,T.x>32?(leve?2048:4096):4096);
    const pinta=(w,h,mask,mip)=>{const rt=new THREE.WebGLRenderTarget(w,h,{depthBuffer:false,wrapT:THREE.RepeatWrapping,generateMipmaps:mip,minFilter:mip?THREE.LinearMipmapLinearFilter:THREE.NearestFilter,anisotropy:4});const m=new THREE.ShaderMaterial({uniforms:{uTam:{value:T},uTipo:{value:tipo},uMask:{value:mask}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:PINTA,depthTest:false});
      const s=new THREE.Scene(),q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),m);q.frustumCulled=false;s.add(q);this.rd.setRenderTarget(rt);this.rd.render(s,new THREE.Camera());return[rt,m]};
    const[rt,m1]=pinta(w,h,0,true);this.rt=rt;const mw=96,mh=Math.round(mw*T.y/T.x),[rm,m2]=pinta(mw,mh,1,false),px=new Uint8Array(mw*mh*4);this.rd.readRenderTargetPixels(rm,0,0,mw,mh,px);this.rd.setRenderTarget(null);rm.dispose();m1.dispose();m2.dispose();this.px=px;this.mw=mw;this.mh=mh;
    this.mat=new THREE.ShaderMaterial({uniforms:{t:{value:rt.texture},r:{value:this.ruido},uT:{value:0},uD:{value:0},uTam:{value:T},uSol:{value:new THREE.Color(...[[1,.98,.86],[.9,.8,.55],[1,.62,.36]][tipo])}},vertexShader:'varying vec2 v,w;uniform vec2 uTam;void main(){v=vec2(uv.x,uv.y);w=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:CHAO,depthWrite:true});
    this.plano=new THREE.Mesh(new THREE.PlaneGeometry(T.x,T.y),this.mat);this.plano.position.z=ZC;this.plano.renderOrder=0;this.g.add(this.plano);this.enfeita();
    this.nuvens=Array.from({length:9},(_,i)=>({x:(R()-.5)*larg,y:(i/9-.5)*52,z:-9+R()*5,s:7+R()*9,a:.35+R()*.4,r:(R()-.5)*.5}))}
  desmonta(){this.g.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});this.g.clear();this.rt?.dispose();this.inst=[]}
  // o que há no chão em (x, y da textura): água 0 a 1 e tipo (0 livre, .5 cidade, 1 mata)
  olha(x,y){const u=x/this.T.x+.5,v=((y/this.T.y)%1+1)%1;if(u<0||u>=1)return[0,0];const i=((v*this.mh|0)*this.mw+(u*this.mw|0))*4;return[this.px[i]/255,this.px[i+1]/255,this.px[i+2]/255/.3]}
  // água no ponto da tela (coordenadas do jogo levadas ao chão)
  agua(x,y,k){return this.olha(x*k,y*k+this.T.y/2+this.d)[0]>.5}
  enfeita(){const Ty=this.T.y,pr=[],ar=[],max=this.leve?420:1100,cores=[['#e9e2d4','#cfc6b8','#b9896a','#8fa3b0','#f3efe6'],['#8a6a45','#a58a60'],['#efe9df','#d9d2ca','#c0b3aa']][this.tipo];
    for(let i=0;i<9000&&pr.length+ar.length<max;i++){let x=(R()-.5)*this.T.x,y=R()*Ty;const[a,t]=this.olha(x,y);if(a>.05)continue;if(t>.3&&t<.7&&pr.length<max*.6){x=(Math.floor(x*.8)+.28+.44*(R()<.5?0:1))/.8;y=(Math.floor(y*.8)+.28+.44*(R()<.5?0:1))/.8;const h=this.tipo===2?.4+R()*1.2:.5+Math.pow(R(),2.6)*4.6;pr.push([x,y,.34+R()*.2,.34+R()*.2,h,cores[R()*cores.length|0]])}else if(t>.7&&ar.length<max*.5)ar.push([x,y,.22+R()*.34*(this.tipo===1?1.4:1),R()])}
    const sol=[[-.45,.5],[-.45,.5],[-1.3,.5]][this.tipo],M=new THREE.Matrix4(),Q=new THREE.Quaternion(),P=new THREE.Vector3(),S=new THREE.Vector3(),C=new THREE.Color();
    const faz=(geo,mat,l,fn,ord)=>{if(!l.length)return;const m=new THREE.InstancedMesh(geo,mat,l.length*2);m.frustumCulled=false;m.renderOrder=ord;l.forEach((e,i)=>{for(const k of[0,1]){fn(e,P,S,C,Q.identity());P.y+=(k-1)*Ty;M.compose(P,Q,S);m.setMatrixAt(i*2+k,M);if(mat.color)m.setColorAt(i*2+k,C)}});this.g.add(m);this.inst.push(m)};
    // sombra: losango puxado para o lado oposto do sol
    const sg=new THREE.BufferGeometry();{const v=[],a=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]];for(const[q,w]of[[0,1],[1,2],[2,3],[3,0]]){const A=a[q],B=a[w];v.push(...A,0,...B,0,...B,1,...A,0,...B,1,...A,1)}v.push(-.5,-.5,1,.5,-.5,1,.5,.5,1,-.5,-.5,1,.5,.5,1,-.5,.5,1);sg.setAttribute('position',new THREE.Float32BufferAttribute(v,3))}
    const sm=new THREE.ShaderMaterial({uniforms:{s:{value:new THREE.Vector2(...sol)}},side:THREE.DoubleSide,vertexShader:'uniform vec2 s;void main(){vec4 p=instanceMatrix*vec4(position.xy,0.,1.);float h=position.z*length(instanceMatrix[2].xyz);p.xy-=s*h;p.z=.02;gl_Position=projectionMatrix*modelViewMatrix*p;}',fragmentShader:'void main(){gl_FragColor=vec4(.03,.05,.09,.42);}',transparent:true,depthWrite:true,depthFunc:THREE.LessDepth});
    const cx=new THREE.BoxGeometry(1,1,1);cx.translate(0,0,.5);faz(sg,sm,pr,(e,P,S)=>{P.set(e[0],e[1],0);S.set(e[2],e[3],e[4])},1);
    faz(cx,new THREE.MeshLambertMaterial({color:0xffffff}),pr,(e,P,S,C)=>{P.set(e[0],e[1],0);S.set(e[2],e[3],e[4]);C.set(e[5])},1);
    const cop=new THREE.IcosahedronGeometry(1,1);faz(cop,new THREE.MeshLambertMaterial({color:0xffffff}),ar,(e,P,S,C)=>{P.set(e[0],e[1],e[2]*.6);S.set(e[2],e[2],e[2]*.8);this.tipo===2?C.setHSL(.17+e[3]*.06,.35,.2+e[3]*.08):C.setHSL(.27+e[3]*.07,.5,.13+e[3]*.13)},1)}
  passo(dt,v){this.t+=dt;this.d+=v*dt;if(!this.mat)return;const Ty=this.T.y;this.mat.uniforms.uT.value=this.t;this.mat.uniforms.uD.value=(this.d/Ty)%1;const o=((this.d%Ty)+Ty)%Ty;for(const m of this.inst)m.position.set(0,Ty/2-o,ZC);
    // os prédios moram em y de 0 a Ty da textura; o plano mostra o trecho que começa em d
    this.nuvBaixa.limpa();const tom=[[1,1,1],[.95,1,.98],[1,.78,.70]][this.tipo];for(const n of this.nuvens){n.y-=(v*1.25+1)*dt;if(n.y<-28){n.y=28+R()*6;n.x=(R()-.5)*this.larg}this.nuvBaixa.poe(n.x,n.y,n.z,n.s*1.5,n.s,n.r,...tom,n.a)}this.nuvBaixa.manda()}
}
