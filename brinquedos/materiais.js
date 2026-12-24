// Materiais dos brinquedos: pintura, vidro, borracha, tecido, madeira, neve, metal e pelo.
// O relevo é calculado na hora, na posição da peça, e não precisa de imagens nem de coordenadas de textura.
import * as THREE from 'three';
const RUIDO=`
float hs(vec3 p){p=fract(p*.3183099+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
vec3 hs3(vec3 p){return vec3(hs(p),hs(p+31.7),hs(p+71.3));}
float rd(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
// some com o detalhe quando ele fica menor que um ponto da tela, para não cintilar
float nit(float f){return 1.-smoothstep(.35,1.1,length(fwidth(vP))*f);}
`;
// cor: muda diffuseColor. rug: muda roughnessFactor. alt: altura do relevo, em unidades do brinquedo
const TIPO={
  pintura:{cor:'diffuseColor.rgb*=.97+.06*rd(vP*7.);',rug:'roughnessFactor+=.10*rd(vP*13.);',alt:'nit(260.)*.00035*rd(vP*260.)'},
  plastico:{cor:'diffuseColor.rgb*=.96+.07*rd(vP*9.);',rug:'roughnessFactor*=.85+.4*rd(vP*21.);',alt:'nit(120.)*.0007*rd(vP*120.)'},
  borracha:{cor:'diffuseColor.rgb*=.8+.5*rd(vP*30.);',rug:'',alt:'nit(90.)*.0022*rd(vP*90.)'},
  tecido:{cor:'float tr=sin((vP.x+vP.z)*230.)*sin(vP.y*230.);diffuseColor.rgb*=(.93+.13*rd(vP*24.))*(1.+.16*tr*nit(75.));',rug:'roughnessFactor=.92;',alt:'(nit(75.)*.0022*sin((vP.x+vP.z)*230.)*sin(vP.y*230.)+.006*rd(vP*11.))'},
  vela:{cor:'float tr=sin((vP.x+vP.z)*560.)*sin(vP.y*560.);diffuseColor.rgb*=(.93+.13*rd(vP*24.))*(1.+.16*tr*nit(180.));',rug:'roughnessFactor=.92;',alt:'(nit(180.)*.0008*sin((vP.x+vP.z)*560.)*sin(vP.y*560.)+.004*rd(vP*11.))'},
  madeira:{cor:'float ve=rd(vec3(vP.x*5.,vP.y*46.,vP.z*46.)+3.*rd(vP*4.));diffuseColor.rgb*=mix(vec3(.62,.55,.48),vec3(1.12,1.08,1.),ve);',rug:'roughnessFactor=.45+.3*ve;',alt:'.003*rd(vec3(vP.x*6.,vP.y*60.,vP.z*60.))'},
  neve:{cor:'diffuseColor.rgb*=mix(vec3(.80,.87,.97),vec3(1.),.35+.65*rd(vP*16.));',rug:'roughnessFactor=mix(.95,.12,step(.985,hs(floor(vP*150.)))*nit(150.));',alt:'(.014*rd(vP*20.)+.007*rd(vP*52.)+nit(130.)*.0028*rd(vP*130.))'},
  metal:{cor:'diffuseColor.rgb*=.9+.14*rd(vP*6.);',rug:'roughnessFactor+=.16*rd(vec3(length(vP.xz)*150.,vP.y*30.,1.))*nit(150.);',alt:'nit(150.)*.0006*rd(vec3(length(vP.xz)*150.,2.,1.))'},
  cabelo:{cor:'float fi=rd(vec3(atan(vP.z,vP.y)*26.,vP.x*7.,1.));diffuseColor.rgb*=.55+.95*fi;',rug:'',alt:'.010*rd(vec3(atan(vP.z,vP.y)*26.,vP.x*7.,1.))'},
  pele:{cor:'diffuseColor.rgb*=vec3(1.,.985,.97)*(.97+.05*rd(vP*18.));',rug:'',alt:'nit(130.)*.0006*rd(vP*130.)'},
  fio:{cor:'diffuseColor.rgb*=.42+.25*rd(vP*30.);',rug:'',alt:'.004*rd(vP*50.)'},
  liso:{cor:'',rug:'',alt:''}
};
const celular=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches,camadas={value:celular?9:14},peles=new Set();
// aparelho lento: menos camadas de pelo
export function poupar(){camadas.value=6;for(const g of peles)g.instanceCount=6}

// Todo material do brinquedo começa como massinha clara; a tinta sobe de baixo para cima e, nos bichos, o pelo cresce junto.
export function tintas(){const u={uTinta:{value:-1},uInv:{value:new THREE.Matrix4()},uEsc:{value:1}},lista=[];
  const BORDA='float bordaT(vec3 l){return l.y+.05*sin(l.x*19.+uTinta*9.)+.03*sin(l.z*31.+l.x*43.)-uTinta;}\n';
  const ligar=(k,tx,pelo)=>{const D=TIPO[tx];
    k.onBeforeCompile=s=>{Object.assign(s.uniforms,u,pelo?{uPelo:{value:pelo[0]},uDens:{value:pelo[1]},uCam:camadas}:{});
      const med='vec3 esc=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz))/uEsc;vP=position*esc;';
      s.vertexShader='varying vec3 vLoc,vP;uniform mat4 uInv;uniform float uEsc,uTinta;\n'+(pelo?'varying float vH;uniform float uPelo,uCam;\n'+BORDA:'')+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+med+(pelo?`
        vH=(float(gl_InstanceID)+1.)/uCam;vec3 l0=(uInv*modelMatrix*vec4(position,1.)).xyz;float cr=uTinta<2.?smoothstep(.06,-.10,bordaT(l0)):1.;
        vec3 mundoY=normalize((vec4(0.,1.,0.,0.)*modelMatrix).xyz);transformed+=(normal*vH-mundoY*vH*vH*.34)*uPelo*cr/esc;if(cr<.02)transformed*=.5;`:''))
        .replace('#include <project_vertex>','#include <project_vertex>\nvLoc=(uInv*modelMatrix*vec4(transformed,1.)).xyz;');
      let f='varying vec3 vLoc,vP;uniform float uTinta,uEsc;\n'+(pelo?'varying float vH;uniform float uDens;\n':'')+BORDA+RUIDO+s.fragmentShader;
      if(pelo)f=f.replace('#include <color_fragment>',`#include <color_fragment>
        {vec3 q=vP*uDens+1.3*vec3(rd(vP*9.),rd(vP*9.+7.),rd(vP*9.+13.))*vH,c=floor(q),a=hs3(c)*.5+.25;float d=length(fract(q)-a),t=.35+.65*hs(c+5.);if(d>.52*(1.-vH/t)+.03||vH>t)discard;
        diffuseColor.rgb*=mix(.34,1.16,vH)*(.80+.34*hs(c+9.))*(.88+.22*rd(vP*7.));}`);
      else{f=f.replace('#include <color_fragment>','#include <color_fragment>\n'+D.cor).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+D.rug);
        if(D.alt)f=f.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        {float al=${D.alt}*uEsc;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float de=dot(sx,r1)*faceDirection;vec3 gr=sign(de)*(dFdx(al)*r1+dFdy(al)*r2);normal=normalize(abs(de)*normal-gr);}`)}
      s.fragmentShader=f.replace('#include <dithering_fragment>',`#include <dithering_fragment>
        gl_FragColor.rgb*=mix(.72,1.,smoothstep(-.02,.20,vLoc.y)); // sujeira de sombra perto do chão
        if(uTinta<2.){float e=bordaT(vLoc);float l=dot(gl_FragColor.rgb,vec3(.3,.5,.2));
        vec3 massa=vec3(.90,.87,.82)*(.45+.6*smoothstep(0.,.9,l+.25));gl_FragColor.rgb=mix(gl_FragColor.rgb,massa,smoothstep(0.,.02,e));gl_FragColor.a=mix(gl_FragColor.a,1.,smoothstep(0.,.02,e));gl_FragColor.rgb+=vec3(1.,.85,.4)*exp(-e*e*900.)*.7;}`)};
    k.customProgramCacheKey=()=>'b2'+tx+(pelo?'P':'');lista.push(k);return k};
  // tx: textura. Sem tx, é escolhida pelo brilho pedido
  const m=(cor,rug=.38,ex={})=>{let{tx,pelo,...r}=ex;const met=r.metalness>=.5;tx=tx||(r.map||r.transparent||r.emissive?'liso':met?'metal':rug<=.1?'vidro':rug<=.26?'pintura':rug>=.8?'borracha':'plastico');
    if(tx==='vidro')return ligar(new THREE.MeshPhysicalMaterial({color:new THREE.Color(cor).multiplyScalar(.16),roughness:.04,metalness:.1,clearcoat:1,clearcoatRoughness:.02,envMapIntensity:1.5}),'liso');
    if(tx==='pintura')return ligar(new THREE.MeshPhysicalMaterial({color:cor,roughness:.42,metalness:.12,clearcoat:1,clearcoatRoughness:.05,...r}),tx);
    if(met)return ligar(new THREE.MeshStandardMaterial({color:cor,roughness:Math.min(rug,.26),...r,metalness:.95}),tx);
    if(tx==='tecido'||tx==='vela')return ligar(new THREE.MeshPhysicalMaterial({color:cor,roughness:.95,sheen:.5,sheenRoughness:.6,sheenColor:new THREE.Color(cor).lerp(new THREE.Color('#fff'),.5),...r}),tx);
    if(tx==='pele'||tx==='olho')return ligar(new THREE.MeshPhysicalMaterial({color:cor,roughness:tx==='olho'?.1:.55,clearcoat:tx==='olho'?1:.18,clearcoatRoughness:tx==='olho'?.02:.4,...r}),tx==='olho'?'liso':tx);
    if(tx==='pelo'){const k=ligar(new THREE.MeshStandardMaterial({color:cor,roughness:1,...r}),'fio');k.userData.pelo=ligar(new THREE.MeshStandardMaterial({color:cor,roughness:.95}),'fio',pelo||[.03,62]);return k}
    return ligar(new THREE.MeshStandardMaterial({color:cor,roughness:rug,metalness:0,...r}),TIPO[tx]?tx:'liso')};
  return{m,u,lista}}

// pelo: a mesma peça desenhada em camadas, cada uma um pouco maior e com menos fios
export function pelagem(o){const k=o.material.userData.pelo;if(!k)return;const a=o.geometry,g=new THREE.InstancedBufferGeometry();g.index=a.index;for(const n of['position','normal','uv'])if(a.attributes[n])g.setAttribute(n,a.attributes[n]);g.instanceCount=camadas.value;peles.add(g);g.addEventListener('dispose',()=>peles.delete(g));g.boundingSphere=a.boundingSphere;const s=new THREE.Mesh(g,k);s.receiveShadow=true;s.frustumCulled=false;o.add(s)}
