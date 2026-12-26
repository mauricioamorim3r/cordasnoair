// Água: cáusticas, luz que atravessa a coluna, véu de turbidez e acabamento da imagem.
import * as THREE from 'three';
export const TQ={x:6,y:5.6,z:2.75};                  // meio tanque, em decímetros; y é o nível da água
const u=v=>({value:v});
export const U={uT:u(0),uCaus:u(null),uForcaC:u(1),uVeu:u(new THREE.Color(.01,.05,.12)),uAbs:u(new THREE.Vector3(.035,.012,.008)),uEsp:u(.02),uAmarela:u(new THREE.Color(1,1,1)),uAzul:u(1),uEspelho:u(0),uCorrente:u(new THREE.Vector3(.3,0,0)),uMao:u(new THREE.Vector4(0,0,0,0)),uAlga:u(0),uCoralina:u(1),uDet:u(0)};
export const RUIDO=`
float h31(vec3 p){p=fract(p*.3183099+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float rd(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return rd(p)*.5+rd(p*2.03+7.)*.27+rd(p*4.1+3.)*.15+rd(p*8.3)*.08;}`;
const CAB=`
uniform float uT,uForcaC,uEsp,uAzul,uEspelho,uAlga,uCoralina,uDet;uniform sampler2D uCaus;uniform vec3 uVeu,uAbs,uAmarela;varying vec3 vMundo;
${RUIDO}
float caustica(vec3 p){float f=max(0.,${TQ.y.toFixed(2)}-p.y);vec2 q=(p.xz+f*vec2(-.12,.16))/4.2;float b=clamp(f*.12,0.,.55);
  float c=texture2D(uCaus,q).r*.62+texture2D(uCaus,q*1.37+vec2(.37,.11)).r*.38;return mix(1.,mix(c,1.,b*.45),uForcaC*smoothstep(0.,.9,f));}
vec3 naAgua(vec3 c,vec3 p){float d=distance(cameraPosition,p),k=clamp((${TQ.z.toFixed(2)}-p.z)/max(.001,cameraPosition.z-p.z),0.,1.),l=d*k;float claro=.35+.65*smoothstep(0.,5.6,p.y);
  c*=exp(-uAbs*(l+max(0.,${TQ.y.toFixed(2)}-p.y)*.6))*mix(vec3(1.),uAmarela,clamp(l*.18,0.,1.));return mix(uVeu*claro,c,exp(-uEsp*l));}
vec3 relevo(vec3 n,float h,float k){vec3 s=dFdx(-vViewPosition),t=dFdy(-vViewPosition),r1=cross(t,n),r2=cross(n,s);float d=dot(s,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(d)*n-g*k);}
vec3 relevoP(vec3 n,float h,float hx,float hy,float k){vec3 s=dFdx(-vViewPosition),t=dFdy(-vViewPosition),r1=cross(t,n),r2=cross(n,s);float d=dot(s,r1);vec3 g=sign(d)*((hx-h)*r1+(hy-h)*r2);vec3 q=abs(d)*n-g*k;float m=dot(q,q);return m>1e-24?q/sqrt(m):n;}
vec4 tri(sampler2D t,vec3 p,vec3 n){vec3 w=pow(abs(n),vec3(5.));w/=w.x+w.y+w.z;return texture2D(t,p.zy)*w.x+texture2D(t,p.xz)*w.y+texture2D(t,p.xy)*w.z;}
`;
const LUZES=THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );\n directLight.color*=caustica(vMundo);');
if(!LUZES.includes('caustica'))console.warn('aquário: a versão do three mudou o trecho de luz direcional');
// veste um material padrão com a água. vc/fc: variáveis; v: posição; cor: albedo; nor: normal; bri: brilho próprio
export function molha(m,chave,o={}){
  if('rocha areia corte fundo preto'.includes(chave))m.userData.env=.45;if(o.env!=null)m.userData.env=o.env;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,o.u||{});
    s.vertexShader=('varying vec3 vMundo;uniform float uT,uEspelho;uniform vec3 uCorrente;uniform vec4 uMao;\n'+(o.vc||'')+s.vertexShader).replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+(o.vn||'')).replace('#include <begin_vertex>','#include <begin_vertex>\n'+(o.v||'')).replace('#include <project_vertex>',`#include <project_vertex>
      {vec4 q=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      q=instanceMatrix*q;
      #endif
      vMundo=(modelMatrix*q).xyz;if(uEspelho>.5)vMundo.y=${(TQ.y*2).toFixed(2)}-vMundo.y;}`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>').replace('void main() {',CAB+(o.fc||'')+'\nvoid main() {').replace('#include <map_fragment>',(o.semMapa?'':'#include <map_fragment>\n')+(o.cor||'')).replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+(o.nor||'')).replace('#include <emissivemap_fragment>',(o.bri||'')).replace('#include <lights_fragment_begin>',o.liso?'#include <lights_fragment_begin>':LUZES)
      .replace('#include <aomap_fragment>',o.ao?`{float ao=${o.ao};reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao*ao;reflectedLight.directDiffuse*=mix(1.,ao,.45);}`:'').replace('#include <opaque_fragment>','outgoingLight=naAgua(outgoingLight,vMundo);\n#include <opaque_fragment>')};
  m.customProgramCacheKey=()=>'aq-'+chave;return m}

// ---------- ondas ----------
const ONDAS=(()=>{const r=[];let s=7;const a=()=>(s=(s*16807)%2147483647)/2147483647;for(const[n,k]of[[3,2],[4,4],[5,7],[4,11]])for(let i=0;i<n;i++){const g=a()*6.283,x=Math.round(Math.cos(g)*k),y=Math.round(Math.sin(g)*k);if(x||y)r.push([x,y,.0105/Math.hypot(x,y)*(.7+a()*.6),a()*6.283])}return r})();
export const ALTURA=`vec3 onda(vec2 p,float t){vec3 r=vec3(0.);${ONDAS.map(([x,y,a,f])=>`{float s=6.28318*dot(p,vec2(${x}.,${y}.))+${f.toFixed(3)}+t*${(Math.sqrt(Math.hypot(x,y))*1.25).toFixed(3)};r+=${a.toFixed(5)}*vec3(sin(s),cos(s)*6.28318*vec2(${x}.,${y}.));}`).join('')}return r;}`;
const TELA='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';

export class Imagem{ // cáusticas, brilho, feixes de luz e tom final
  constructor(rd,cel){this.rd=rd;this.cel=cel;this.orto=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.quad.frustumCulled=false;this.cq=new THREE.Scene();this.cq.add(this.quad);
    const lado=cel?256:512;this.caus=new THREE.WebGLRenderTarget(lado,lado,{type:THREE.HalfFloatType,format:THREE.RGBAFormat,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,anisotropy:4});U.uCaus.value=this.caus.texture;
    // malha da superfície: cada raio desce refratado, e a área que ele ocupa no fundo dá o brilho
    const n=cel?150:240;this.uAg=u(1);this.mCaus=new THREE.Mesh(new THREE.PlaneGeometry(1.5,1.5,n,n),new THREE.ShaderMaterial({uniforms:{uT:U.uT,uAg:this.uAg},depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,side:THREE.DoubleSide,
      vertexShader:`${ALTURA}uniform float uT,uAg;varying vec2 a,b;void main(){vec2 p=position.xy+.5;vec3 o=onda(p,uT);a=p;b=p-o.yz*.205*uAg;gl_Position=vec4(b*2.-1.,0.,1.);}`,
      fragmentShader:`varying vec2 a,b;void main(){float A=length(cross(vec3(dFdx(a),0.),vec3(dFdy(a),0.))),B=length(cross(vec3(dFdx(b),0.),vec3(dFdy(b),0.)));float c=clamp(A/max(B,1e-9),0.,9.);gl_FragColor=vec4(vec3(min(c,7.)*.82),1.);}`}));this.mCaus.frustumCulled=false;this.cc=new THREE.Scene();this.cc.add(this.mCaus);
    const P=(f,un)=>new THREE.ShaderMaterial({uniforms:un,vertexShader:TELA,fragmentShader:f,depthTest:false,depthWrite:false});
    this.desce=P(`uniform sampler2D t;uniform vec2 px;uniform float corte;varying vec2 v;void main(){vec3 c=vec3(0.);for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2)c+=min(texture2D(t,v+vec2(i,j)*px).rgb,vec3(12.));c=c*.25;float l=max(c.r,max(c.g,c.b));c*=smoothstep(corte,corte*2.6+.001,l);gl_FragColor=vec4(c,1.);}`,{t:u(null),px:u(new THREE.Vector2),corte:u(0)});
    this.sobe=P(`uniform sampler2D t,o;uniform vec2 px;varying vec2 v;void main(){vec3 c=vec3(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)c+=texture2D(t,v+vec2(i,j)*px).rgb*float((2-abs(i))*(2-abs(j)));gl_FragColor=vec4(c/16.*.72+texture2D(o,v).rgb,1.);}`,{t:u(null),o:u(null),px:u(new THREE.Vector2)});
    this.feixe=P(`${CAB.replace('varying vec3 vMundo;','').replace(/vec3 relevo[\s\S]*$/,'')}uniform sampler2D prof;uniform mat4 inv;uniform vec3 olho,uLuzC;uniform float passos;varying vec2 v;
      void main(){vec4 q=inv*vec4(v*2.-1.,texture2D(prof,v).r*2.-1.,1.);vec3 p=q.xyz/q.w,d=p-olho;float t0=(${TQ.z.toFixed(2)}-olho.z)/d.z;vec3 a=olho+d*t0;if(t0>1.||a.y>${TQ.y.toFixed(2)}||a.y<0.){gl_FragColor=vec4(0.);return;}
      float j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))),s=0.;j=.25+j*.5;for(float i=0.;i<passos;i++){vec3 r=mix(a,p,(i+j)/passos);float f=${TQ.y.toFixed(2)}-r.y;if(f<0.)continue;vec2 c=(r.xz+f*vec2(-.12,.16))/4.2;s+=max(0.,texture2D(uCaus,c*.7,3.6).r-.62)*exp(-f*.42)*smoothstep(0.,.5,f);}
      gl_FragColor=vec4(uLuzC*s/passos*distance(a,p)*(.012+uEsp*.16),1.);}`,Object.assign({prof:u(null),inv:u(new THREE.Matrix4),olho:u(new THREE.Vector3),uLuzC:u(new THREE.Color),passos:u(cel?11:16)},U));
    this.fim=P(`uniform sampler2D t,b,f;uniform float uT,exp0,nit;uniform vec2 px;varying vec2 v;${RUIDO}
      vec3 agx(vec3 c){const mat3 M=mat3(.842479,.0423283,.0423757,.0784336,.878469,.0784336,.0792237,.0791661,.879143);c=M*c;c=clamp(log2(max(c,1e-9)),-12.47393,4.026069);c=(c+12.47393)/16.5;vec3 x=c*c,y=x*x;return 15.5*y*x-40.14*y*c+31.96*y-6.868*x*c+.4298*x+.1191*c-.00232;}
      vec3 desagx(vec3 c){const mat3 M=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);return M*c;}
      void main(){vec3 c=texture2D(t,v).rgb;vec3 m=(texture2D(t,v+vec2(px.x,0.)).rgb+texture2D(t,v-vec2(px.x,0.)).rgb+texture2D(t,v+vec2(0.,px.y)).rgb+texture2D(t,v-vec2(0.,px.y)).rgb)*.25;c=max(c+clamp((c-m)*nit,-.25,.25),0.);
      {vec2 e=1.5/vec2(textureSize(f,0));c+=(texture2D(f,v).rgb*2.+texture2D(f,v+e*vec2(1.,.4)).rgb+texture2D(f,v+e*vec2(-.4,1.)).rgb+texture2D(f,v+e*vec2(-1.,-.4)).rgb+texture2D(f,v+e*vec2(.4,-1.)).rgb)/6.;}c+=texture2D(b,v).rgb*.055;c*=exp0;vec2 q=v-.5;c*=1.-dot(q,q)*.42;c=agx(c);float l=dot(c,vec3(.2126,.7152,.0722));c=pow(max(c,0.),vec3(1.16));c=l+(c-l)*1.36;c=desagx(c);
      c+=(h31(vec3(gl_FragCoord.xy,mod(uT*24.,97.)))-.5)*.009;gl_FragColor=vec4(clamp(c,0.,1.),1.);}`,{t:u(null),b:u(null),f:u(null),uT:U.uT,exp0:u(1),nit:u(.45),px:u(new THREE.Vector2)});
  }
  tamanho(w,h,am){if(this.w===w&&this.h===h&&this.am===am)return;this.w=w;this.h=h;this.am=am;this.solta();const T=(a,b,o={})=>new THREE.WebGLRenderTarget(Math.max(1,a|0),Math.max(1,b|0),{type:THREE.HalfFloatType,depthBuffer:false,...o});
    const dt=new THREE.DepthTexture(w,h);dt.type=THREE.UnsignedIntType;this.cena=T(w,h,{depthBuffer:true,samples:am,depthTexture:dt});
    this.meia=T(w/(this.cel?3:2),h/(this.cel?3:2));this.pir=[];this.vol=[];let a=w/2,b=h/2;const base=Math.max(1,Math.round(h/1100));a/=base;b/=base;for(let i=0;i<6&&b>6;i++,a/=2,b/=2){this.pir.push(T(a,b));this.vol.push(T(a,b))}}
  solta(){for(const x of[this.cena,this.meia,...(this.pir||[]),...(this.vol||[])])if(x){x.depthTexture?.dispose();x.dispose()}}
  passa(m,alvo){this.quad.material=m;this.rd.setRenderTarget(alvo);this.rd.render(this.cq,this.orto)}
  causticas(){this.rd.setRenderTarget(this.caus);this.rd.setClearColor(0,1);this.rd.clear();this.rd.render(this.cc,this.orto)}
  termina(cam,luz,feixes,exp0,destino=null){const d=this.desce.uniforms,s=this.sobe.uniforms,f=this.fim.uniforms;let de=this.cena;
    this.pir.forEach((p,i)=>{d.t.value=de.texture;d.px.value.set(.5/p.width,.5/p.height);d.corte.value=i?0:.85;this.passa(this.desce,p);de=p});
    let ac=this.pir[this.pir.length-1];for(let i=this.pir.length-2;i>=0;i--){s.t.value=ac.texture;s.o.value=this.pir[i].texture;s.px.value.set(1/ac.width,1/ac.height);this.passa(this.sobe,this.vol[i]);ac=this.vol[i]}
    const q=this.feixe.uniforms;q.prof.value=this.cena.depthTexture;q.inv.value.copy(cam.matrixWorld).multiply(cam.projectionMatrixInverse);q.olho.value.copy(cam.position);q.uLuzC.value.copy(luz).multiplyScalar(feixes);this.passa(this.feixe,this.meia);
    f.t.value=this.cena.texture;f.b.value=ac.texture;f.f.value=this.meia.texture;f.exp0.value=exp0;f.px.value.set(1/this.w,1/this.h);this.passa(this.fim,destino)}
}
