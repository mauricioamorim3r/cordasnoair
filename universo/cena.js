import * as THREE from 'three';
import * as S from './shaders.js';
import {criarSom} from './som.js';
import {Ancora,NADA,aplicar,inversa,compor,escala} from './ancora.js';

const $=id=>document.getElementById(id);
const MP='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const MODELO='https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const ALT=10;                 // altura da cena em unidades 3D
const DUR={sol:10,lua:4.5,planeta:4.5,estrela:4.5,buraco:4.5}; // segundos de formação
const NOME={sol:'o sol',lua:'a lua',planeta:'o planeta',estrela:'a estrela',buraco:'o buraco negro'};
const PARADA=.9;              // segundos de mão aberta e parada para começar
const MAX=9,MAXBN=3;
const calmo=matchMedia('(prefers-reduced-motion:reduce)').matches;
const celular=matchMedia('(pointer:coarse)').matches;
const lim=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,suave=(a,b,x)=>{x=lim((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const V=(x,y,z=0)=>new THREE.Vector3(x,y,z);

export function iniciar(){
  // ---------- cena ----------
  let rd;
  try{rd=new THREE.WebGLRenderer({canvas:$('cena'),antialias:true,powerPreference:'high-performance'})}
  catch(e){$('aviso').textContent='Este navegador não abriu os gráficos 3D. Ative a aceleração de hardware ou tente no Chrome.';$('bIniciar').disabled=$('bSem').disabled=true;return}
  rd.outputColorSpace=THREE.LinearSRGBColorSpace;rd.autoClear=true;
  let dpr=Math.min(devicePixelRatio||1,celular?1.6:2);
  const cena=new THREE.Scene(),cam=new THREE.PerspectiveCamera(32,1,.1,100);cam.position.z=ALT/2/Math.tan(16*Math.PI/180);
  const vista=new THREE.Vector2(10,10);let W=1,H=1;
  const mat=(s,u,o={})=>new THREE.ShaderMaterial(Object.assign({vertexShader:s.v,fragmentShader:s.f,uniforms:u,depthWrite:false,transparent:true},o));
  const SOMA={blending:THREE.AdditiveBlending,depthTest:false};
  const u=v=>({value:v});
  const vazio=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);vazio.needsUpdate=true;
  const fu={uVid:u(vazio),uTem:u(0),uAmb:u(1),uEstrelas:u(1),uTempo:u(0),uClarao:u(0),uEsp:u(1),uVista:u(vista),uCorte:u(new THREE.Vector2(1,1)),
    uLente:u([V(0,0),V(0,0),V(0,0)]),uLuz:u([0,1,2,3,4].map(()=>V(0,0))),uCor:u([0,1,2,3,4].map(()=>V(0,0))),uOnda:u([new THREE.Vector4(),new THREE.Vector4()])};
  const quad=new THREE.PlaneGeometry(2,2),esfera=new THREE.SphereGeometry(1,72,48);
  const fundo=new THREE.Mesh(quad,mat(S.FUNDO,fu,{depthTest:false,transparent:false}));fundo.frustumCulled=false;fundo.renderOrder=-10;cena.add(fundo);

  function medir(){W=innerWidth;H=innerHeight;rd.setPixelRatio(dpr);rd.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();vista.set(ALT*W/H,ALT);
    const c=$('maos'),d=Math.min(devicePixelRatio||1,2);c.width=W*d;c.height=H*d;c.getContext('2d').setTransform(d,0,0,d,0,0);corte()}
  const vid=$('vid');
  function corte(){const vw=vid.videoWidth||16,vh=vid.videoHeight||9,e=Math.max(W/vw,H/vh);fu.uCorte.value.set(W/(vw*e),H/(vh*e))}
  addEventListener('resize',medir);vid.addEventListener('resize',corte);
  const raioMax=()=>Math.min(vista.x*.21,1.9),raioTeto=()=>Math.min(vista.x*.42,3.6),raioPadrao=()=>Math.min(vista.x*.17,1.25);

  // ---------- poeira ----------
  function pontos(n){const g=new THREE.BufferGeometry(),a=new Float32Array(n*4),d=new Float32Array(n*3);
    for(let i=0;i<n;i++){for(let k=0;k<4;k++)a[i*4+k]=Math.random();const z=Math.random()*2-1,f=Math.random()*6.283,r=Math.sqrt(1-z*z);d.set([r*Math.cos(f),r*Math.sin(f),z],i*3)}
    g.setAttribute('position',new THREE.BufferAttribute(d,3));g.setAttribute('dir',new THREE.BufferAttribute(d,3));g.setAttribute('a',new THREE.BufferAttribute(a,4));return g}
  const gFina=pontos(celular?9000:20000),gNuvem=pontos(celular?170:300);
  const CORES={sol:['#ff4f7d','#4d7dff','#ffd08a'],lua:['#8f94a8','#c9c3b4','#ffffff'],planeta:['#2f8fd6','#4fc98e','#ffe2b0'],estrela:['#5a6bff','#7fc8ff','#ffffff'],buraco:['#ff5a1f','#7b3cff','#ffc27a']};
  function poeira(tipo){const c=CORES[tipo].map(x=>{const k=new THREE.Color();k.setStyle(x,THREE.LinearSRGBColorSpace);return k});
    const uT=u(0),uGiro=u(0),uEsc=u(1),uPx=u(1);const f=(grao,forca,mole)=>({uT,uGiro,uEsc,uPx,uGrao:u(grao),uForca:u(forca),uMole:u(mole),uC1:u(c[0]),uC2:u(c[1]),uC3:u(c[2])});
    const G=new THREE.Group(),A=new THREE.Points(gFina,mat(S.POEIRA,f(.085,.62,0),SOMA)),B=new THREE.Points(gNuvem,mat(S.POEIRA,f(1.9,.10,1),SOMA));
    const bu={uI:u(0),uL:u(7),uRisco:u(0),uC:u(V(1,.72,.5))},C=new THREE.Mesh(quad,mat(S.BRILHO,bu,SOMA));
    [B,A,C].forEach(m=>{m.frustumCulled=false;m.renderOrder=5;G.add(m)});
    return{G,bu,ajustar(t,giro,esc){uT.value=t;uGiro.value=giro;uEsc.value=esc;uPx.value=H*dpr/2/Math.tan(16*Math.PI/180)},fim(){[A,B,C].forEach(m=>m.material.dispose())}}}

  // ---------- astros ----------
  const orto=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  function superficie(tipo){const rt=new THREE.WebGLRenderTarget(1024,512,{type:THREE.HalfFloatType,wrapS:THREE.RepeatWrapping,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,depthBuffer:false,anisotropy:4});
    const m=mat(S.SUPERFICIE,{uTipo:u(tipo),uSem:u(V(Math.random()*40,Math.random()*40,Math.random()*40))},{transparent:false,depthTest:false});
    const s=new THREE.Scene(),q=new THREE.Mesh(quad,m);q.frustumCulled=false;s.add(q);rd.setRenderTarget(rt);rd.render(s,orto);rd.setRenderTarget(null);m.dispose();return rt}
  let proxPlaneta=1;
  function corpo(tipo){
    const G=new THREE.Group(),uTempo=u(Math.random()*50),uVida=u(0),desc=[];let passo=()=>{};
    const placa=(s,L,ex,o)=>{const m=new THREE.Mesh(quad,mat(s,Object.assign({uTempo,uVida,uL:u(L)},ex),o));m.renderOrder=6;m.frustumCulled=false;G.add(m);desc.push(m.material);return m};
    if(tipo==='sol'){const m=new THREE.Mesh(esfera,mat(S.SOL,{uTempo,uVida},{transparent:false,depthWrite:true}));m.renderOrder=2;m.rotation.z=.2;G.add(m);desc.push(m.material);placa(S.COROA,3.4,{},SOMA);passo=dt=>{m.rotation.y+=dt*.07}}
    else if(tipo==='estrela')placa(S.ESTRELA,4.2,{},SOMA);
    else if(tipo==='buraco')placa(S.BURACO,2.1,{},{blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,depthTest:false});
    else{
      const k=tipo==='lua'?0:proxPlaneta;if(k)proxPlaneta=proxPlaneta%3+1;
      const rt=superficie(k),dir=u(V(-.5,.55,.68).normalize()),cor=u(V(1,.97,.9)),loc=u(V(0,0,1)),gira=u(new THREE.Matrix3());
      const ar=u([V(0,0,0),V(.30,.60,1),V(.55,.40,.22),V(.75,.38,.24)][k]),esc=k===2?.74:1;
      const m=new THREE.Mesh(esfera,mat(S.ROCHA,{uTex:u(rt.texture),uTipo:u(k),uTempo,uVida,uRelevo:u([15,9,0,11][k]),uSolDir:dir,uSolCor:cor,uAr:ar,uGira:gira},{transparent:false,depthWrite:true}));
      m.renderOrder=2;m.scale.setScalar(esc);const eixo=new THREE.Group();eixo.rotation.set(.18,0,[.1,.38,.42,.3][k]);eixo.add(m);G.add(eixo);desc.push(m.material,rt);
      if(k&&k!==2)placa(S.HALO,1.5,{uAr:ar,uSolDir:dir},SOMA).renderOrder=3;
      let an;if(k===2){an=new THREE.Mesh(new THREE.RingGeometry(1.35,2.35,160,1),mat(S.ANEL,{uSolCor:cor,uSolLoc:loc,uVida},{side:THREE.DoubleSide}));an.scale.setScalar(esc);an.rotation.x=-1.25;an.renderOrder=3;eixo.add(an);desc.push(an.material,an.geometry)}
      const mw=new THREE.Matrix4(),qt=new THREE.Quaternion();
      passo=(dt,o)=>{m.rotation.y+=dt*(k===0?.10:.17);
        // a luz vem do sol ou da estrela mais próxima que você colocou
        let melhor=null,d=1e9;for(const s of astros)if(s!==o&&(s.tipo==='sol'||s.tipo==='estrela')&&s.vida>.3){const x=s.pos.distanceTo(o.pos);if(x<d){d=x;melhor=s}}
        const alvo=melhor?V(melhor.pos.x-o.pos.x,melhor.pos.y-o.pos.y,0).normalize().multiplyScalar(.86).setZ(.5).normalize():V(-.5,.55,.68).normalize();
        dir.value.lerp(alvo,1-Math.exp(-dt*4)).normalize();cor.value.lerp(melhor?(melhor.tipo==='sol'?V(1.08,.96,.76):V(.82,.92,1.12)):V(1,.97,.9),1-Math.exp(-dt*4));
        m.updateWorldMatrix(true,false);mw.extractRotation(m.matrixWorld);gira.value.setFromMatrix4(mw);
        if(an){an.updateWorldMatrix(true,false);an.getWorldQuaternion(qt).invert();loc.value.copy(dir.value).applyQuaternion(qt)}}}
    return{G,uVida,passo(dt,o){uTempo.value+=dt;passo(dt,o)},fim(){desc.forEach(x=>x.dispose())}}}

  // ---------- estado ----------
  const astros=[];let sel='sol',tempo=0,ligado=false,largou=-99,movidos=0,som=null,ac=null,semSom=false;
  const ondas=[{t:9,x:0,y:0,f:0},{t:9,x:0,y:0,f:0}];let io=0,clarao=0,amb=1,est=1;
  function onda(o,f){Object.assign(ondas[io++%2],{t:0,x:o.pos.x,y:o.pos.y,f:f*(calmo?.4:1)})}
  const px=o=>lim(o.pos.x/(vista.x/2),-1,1);
  function nascer(tipo,dono,x,y,raio){
    if(astros.length>=MAX)remover(astros.find(a=>a.estado==='solto')||astros[0]);
    if(tipo==='buraco'&&astros.filter(a=>a.tipo==='buraco').length>=MAXBN)remover(astros.find(a=>a.tipo==='buraco'));
    const p=poeira(tipo),c=corpo(tipo),G=new THREE.Group();G.add(p.G,c.G);cena.add(G);
    const o={tipo,estado:'formando',dono,t:0,G,p,c,pos:V(x,y),alvo:V(x,y),raio,ralvo:raio,vida:0,marcos:0};astros.push(o);
    if(som)o.voz=som.nascer(tipo,undefined,px(o));sel=null;pintarSel();return o}
  function remover(o){const i=astros.indexOf(o);if(i<0)return;astros.splice(i,1);cena.remove(o.G);o.p?.fim();o.c.fim();o.voz?.parar();o.zum?.parar();for(const m of maos)if(m.astro===o)m.astro=null;if(toque?.astro===o)toque=null}
  // guarda onde o astro está no lugar real, e não na tela
  function fixar(o){const [x,y]=paraImagem(o.pos.x,o.pos.y),i=inversa(pose);o.lugar=aplicar(i,x,y);o.rlugar=o.ralvo*escala(i)}
  function soltar(o){o.dono=null;o.zoom=null;o.vx=o.vy=0;fixar(o);if(o.estado==='formando')return;
    o.estado='solto';largou=tempo;som?.largar(px(o));
  }
  // ---------- gravidade do buraco negro ----------
  const ALCANCE=5;            // em raios do buraco negro
  function puxao(o){if(o.tipo==='buraco')return null;let m=null,d=1e9;for(const b of astros)if(b.tipo==='buraco'&&b.vida>.9&&b.estado!=='caindo'){const x=b.pos.distanceTo(o.pos)/b.raio;if(x<ALCANCE&&x<d){d=x;m=b}}return m&&{b:m,d}}
  function gravidade(o,dt){const p=puxao(o);if(!p){o.vx*=Math.exp(-dt*2);o.vy*=Math.exp(-dt*2);if(Math.hypot(o.vx,o.vy)<.01)return}
    else{const {b,d}=p,ux=(b.pos.x-o.pos.x)/(d*b.raio||1),uy=(b.pos.y-o.pos.y)/(d*b.raio||1);
      if(d<.75){o.estado='caindo';o.t=0;o.bn=b;o.dx=o.pos.clone().sub(b.pos);som?.engolir(px(o));return}
      const g=b.raio*Math.min(3.4/(d*d)+.22,6)*suave(ALCANCE,ALCANCE*.8,d),giro=.55*suave(.8,2.2,d),f=Math.exp(-dt*(.5+1.6/d));
      o.vx=(o.vx+(ux-uy*giro)*g*dt)*f;o.vy=(o.vy+(uy+ux*giro)*g*dt)*f}
    o.pos.x+=o.vx*dt;o.pos.y+=o.vy*dt;fixar(o)}
  const perto=(x,y,k=1)=>{let m=null,d=1e9;for(const o of astros){if(o.estado==='caindo')continue;const e=Math.hypot(o.pos.x-x,o.pos.y-y);if(e<o.raio*k&&e<d){d=e;m=o}}return m};

  function passoAstro(o,dt){
    if(!o.dono&&o.estado!=='caindo'&&o.lugar){// acompanha o lugar real conforme a câmera se move
      const [x,y]=paraCena(...aplicar(pose,...o.lugar));o.pos.set(x,y,0);o.alvo.copy(o.pos);o.ralvo=o.raio=o.rlugar*escala(pose);
      if(o.estado==='solto')gravidade(o,dt)}
    else if(o.dono){const p=o.estado==='na mao'&&puxao(o),a=o.alvo.clone();if(p)a.lerp(p.b.pos,.3*suave(ALCANCE*.7,1,p.d)); // na mão, só repuxa
      o.pos.lerp(a,1-Math.exp(-dt*14))}o.raio=mix(o.raio,o.ralvo,1-Math.exp(-dt*5));
    const boia=o.estado==='solto'&&!calmo?Math.sin(tempo*.9+o.pos.x)*.05:0;
    let esc=1;
    if(o.estado==='formando'){
      o.t+=dt;const D=DUR[o.tipo],T=o.tipo==='sol'?Math.min(o.t,10):2.3+Math.min(o.t/D,1)*7.7;
      o.p.ajustar(T,o.tipo==='sol'?Math.max(T-.6,0):o.t*1.7,o.raio);
      const b=o.p.bu;
      if(o.tipo==='sol'){
        const f=Math.max(T-.6,0);
        b.uI.value=T<.6?Math.pow(T/.6,3)*.5:2.6*Math.exp(-f*2.1)+.34*suave(1.2,3.5,T)*(1-suave(9.2,9.9,T))+.9*suave(7,9.3,T)*(1-suave(9.4,10,T));
        b.uRisco.value=T<.6?T:1.4*Math.exp(-f*1.3)+.8*suave(8.6,9.5,T)*(1-suave(9.5,10,T));
        if(!o.marcos&&T>=.6){o.marcos=1;onda(o,1.5);clarao=calmo?.12:.9}
        if(o.marcos===1&&T>=9.7){o.marcos=2;onda(o,.55)}
      }else{b.uI.value=.5*suave(0,1,o.t)*(1-suave(D-.5,D,o.t))+(o.tipo==='estrela'||o.tipo==='buraco'?1.3*Math.exp(-Math.pow((o.t-D+.35)*3.2,2)):0);b.uRisco.value=o.tipo==='estrela'?suave(2,4,o.t):.2;
        if(!o.marcos&&o.t>D-.15){o.marcos=1;onda(o,o.tipo==='buraco'?-1.1:.35)}}
      const n=T/10;
      o.vida=o.tipo==='sol'?suave(.90,1,n):suave(.86,1,n);
      esc=o.tipo==='sol'?suave(.74,.97,n)*(1+.10*Math.sin(suave(.93,1,n)*Math.PI)):suave(.72,1,n);
      if(o.t>=D){o.estado=o.dono?'na mao':'solto';o.vida=1;esc=1;o.G.remove(o.p.G);o.p.fim();o.p=null;if(som)o.zum=som.manter(o.tipo,undefined,px(o))}
    }
    if(o.estado==='caindo'&&!astros.includes(o.bn)){o.estado='solto';o.vx=o.vy=0;fixar(o)}
    if(o.estado==='caindo'){o.t+=dt;const k=Math.min(o.t/1.5,1),a=k*k*9,r=Math.pow(1-k,1.3);o.pos.set(o.bn.pos.x+(o.dx.x*Math.cos(a)-o.dx.y*Math.sin(a))*r,o.bn.pos.y+(o.dx.x*Math.sin(a)+o.dx.y*Math.cos(a))*r,0);o.alvo.copy(o.pos);esc=Math.max(1-k*k,.02);if(k>=1){onda(o.bn,-.5);return remover(o)}}
    // perto do buraco negro o astro é esticado na direção dele
    const pg=o.estado==='caindo'?{b:o.bn,d:.6}:o.p?null:puxao(o),k=pg?1+.55*suave(2.6,.7,pg.d)+(o.estado==='caindo'?o.t*.7:0):1,an=pg?Math.atan2(pg.b.pos.y-o.pos.y,pg.b.pos.x-o.pos.x):0;
    o.G.position.set(o.pos.x,o.pos.y+boia,0);o.G.rotation.z=an;o.c.G.rotation.z=-an;o.G.scale.set(o.raio*k,o.raio/k,o.raio);o.c.G.scale.setScalar(esc);o.c.G.visible=esc>.01;o.c.uVida.value=o.vida;o.esc=esc;
    o.c.passo(dt,o);o.zum?.mover(px(o))}

  function passo(dt){
    tempo+=dt;fu.uTempo.value=tempo%1000;for(const o of [...astros])passoAstro(o,dt);
    const form=astros.find(o=>o.estado==='formando'&&(o.tipo!=='sol'||o.t<9.8));
    const aA=form?(form.tipo==='sol'?.10:.26):astros.length?.50:1,aE=form?(form.tipo==='sol'?1:.7):astros.length?.22:0;
    amb=mix(amb,aA,1-Math.exp(-dt*(form?3.2:1.4)));est=mix(est,ligado?aE:1,1-Math.exp(-dt*1.6));fu.uAmb.value=amb;fu.uEstrelas.value=est;
    clarao*=Math.exp(-dt*4.2);fu.uClarao.value=clarao;
    let i=0,l=0;for(const v of fu.uLente.value)v.z=0;for(const v of fu.uLuz.value)v.z=0;
    for(const o of astros){if(o.tipo==='buraco'&&i<3)fu.uLente.value[i++].set(o.pos.x,o.pos.y,o.raio*1.25*(o.esc||0));
      if(l<5&&(o.tipo==='sol'||o.tipo==='estrela'||o.estado==='formando')){let f=o.vida,c=o.tipo==='estrela'?[.55,.72,1]:[1,.78,.42];if(o.estado==='formando'){f=Math.max(f,Math.min(o.p.bu.uI.value*.8,1.6));if(o.vida<.3)c=[1,.72,.66]}
        fu.uCor.value[l].set(c[0]*f*1.15,c[1]*f*1.15,c[2]*f*1.15);fu.uLuz.value[l++].set(o.pos.x,o.pos.y,o.raio*1.5)}}
    ondas.forEach((w,k)=>{w.t+=dt;fu.uOnda.value[k].set(w.x,w.y,w.f<0?Math.max(4-w.t*5,0):w.t*6.5,w.t>2.2?0:w.f*Math.exp(-w.t*1.9)*(w.f<0?suave(0,.3,w.t)*suave(.8,.6,w.t):1))})
  }

  // ---------- abertura: galáxia girando ----------
  let vitrine=poeira('sol');cena.add(vitrine.G);
  function mostrarVitrine(){if(!vitrine)return;const e=Math.min(vista.x*.12,1.25),r=vista.x>vista.y;vitrine.G.scale.setScalar(e);vitrine.G.position.set(r?vista.x*.2:0,r?.6:1.9,0);vitrine.ajustar(5.7,4+tempo*(calmo?.05:.35),e);vitrine.bu.uI.value=.45}

  // ---------- mãos ----------
  let hl=null,fluxo=null,frente=true,ultimoV=-1,toque=null,maos=[],visto=0,relogio=0,temCam=false;
  const E=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
  const paraMundo=(x,y)=>[(x/W-.5)*vista.x,(.5-y/H)*vista.y];
  function reta(w,a,b,c){const p=w[a],q=w[b],r=w[c],x=[q.x-p.x,q.y-p.y,q.z-p.z],y=[r.x-q.x,r.y-q.y,r.z-q.z];return(x[0]*y[0]+x[1]*y[1]+x[2]*y[2])/((Math.hypot(...x)*Math.hypot(...y))||1)}
  // 1 = dedo esticado, -1 = dobrado, 0 = dúvida. Usa o ângulo das juntas em 3D: vale com a palma de frente ou virada para cima
  function dedos(w){const d=(a,b)=>Math.hypot(w[a].x-w[b].x,w[a].y-w[b].y,w[a].z-w[b].z);
    return[[5,6,8],[9,10,12],[13,14,16],[17,18,20]].map(([a,b,c])=>{const k=reta(w,a,b,c),r=d(0,c)/(d(0,b)||1);return k>.5&&r>1.06?1:k<.35||r<.97?-1:0})}
  function lerMaos(res,agora){
    const vw=vid.videoWidth,vh=vid.videoHeight,e=Math.max(W/vw,H/vh);
    const novas=res.landmarks.map((lm,i)=>{const pts=lm.map(q=>({x:W/2+(frente?.5-q.x:q.x-.5)*vw*e,y:H/2+(q.y-.5)*vh*e})),w=res.worldLandmarks[i],d=dedos(w);
      const c={x:0,y:0};for(const k of [0,5,9,13,17]){c.x+=pts[k].x/5;c.y+=pts[k].y/5}
      const D=(a,b)=>Math.hypot(pts[a].x-pts[b].x,pts[a].y-pts[b].y);
      return{pts,cru:lm,c,tam:Math.max(D(0,9),D(5,17)*1.25,20),n:d.filter(x=>x>0).length,f:d.filter(x=>x<0).length,aponta:d[0]>0&&d[2]<1&&d[3]<1,pinca:Math.hypot(w[4].x-w[8].x,w[4].y-w[8].y,w[4].z-w[8].z)/(Math.hypot(w[0].x-w[9].x,w[0].y-w[9].y,w[0].z-w[9].z)||1)}});
    const livres=new Set(maos);
    for(const n of novas){let m=null,d=1e9;for(const h of livres){const x=Math.hypot(h.c.x-n.c.x,h.c.y-n.c.y);if(x<d){d=x;m=h}}
      if(m&&d<n.tam*2.2)livres.delete(m);else{m={c:n.c,ps:{...n.c},tam:n.tam,parado:0,fechada:0,vel:9,astro:null};maos.push(m)}
      const dt=lim((agora-(m.vista||agora-33))/1000,.005,.2),a=1-Math.exp(-dt*14);const ax=m.ps.x,ay=m.ps.y;
      m.ps.x=mix(ax,n.c.x,a);m.ps.y=mix(ay,n.c.y,a);m.tam=mix(m.tam,n.tam,.25);m.vel=mix(m.vel,Math.hypot(m.ps.x-ax,m.ps.y-ay)/m.tam/dt,.3);
      m.pts=n.pts;m.cru=n.cru;m.c=n.c;m.n=n.n;m.f=n.f;m.pinca=n.pinca;m.aponta=n.aponta;m.vista=agora;gesto(m,dt)}
    for(const h of livres)if(agora-h.vista>550){if(h.astro)soltar(h.astro);h.fora=true}
    maos=maos.filter(h=>!h.fora);if(novas.length)visto=agora}
  function gesto(m,dt){
    const aberta=m.n>=4,fechada=m.f>=3;m.fechada=fechada?m.fechada+dt:0;
    const [x,y]=paraMundo(m.ps.x,m.ps.y),t=m.tam/H*ALT;m.wx=x;m.wy=y;m.mx=x;m.my=y+t*.12;m.raio=lim(t*.62,.35,raioMax());
    // fechar a mão ou juntar polegar e indicador = agarrar; abrir = largar
    let agarrou=false;const quer=!m.aponta&&(m.f>=3||m.pinca<.26),abriu=m.f<=1&&m.pinca>(m.n>=4?.29:.42);
    m.quer=quer?(m.quer||0)+dt:0;m.abriu=abriu?(m.abriu||0)+dt:0;
    if(!m.preso&&m.quer>.09){m.preso=true;agarrou=true}else if(m.preso&&m.abriu>.09)m.preso=false;
    const o=m.astro;
    if(o&&m.modo==='palma'){m.parado=0;
      // ao começar a fechar a mão o astro já não a segue, para não ser arrastado
      if(m.f<2){o.alvo.set(m.mx,m.my,0);o.ralvo=m.raio}
      // fechar a mão larga o astro; durante a formação ele continua se formando
      if(m.fechada>.28&&o.estado!=='formando'){soltar(o);m.astro=null}
      return}
    if(o){m.parado=0;if(!m.preso){m.astro=null;if(o.estado!=='formando'||o.dono===m)soltar(o);return}
      if(!o.zoom)o.alvo.set(x+m.dx,y+m.dy,0);return}
    if(agarrou){const [ix,iy]=paraMundo((m.pts[4].x+m.pts[8].x)/2,(m.pts[4].y+m.pts[8].y)/2);
      const outra=maos.find(h=>h!==m&&h.astro&&h.modo==='garra'&&h.preso&&!h.astro.zoom);
      if(outra){const q=outra.astro;q.zoom={a:outra,b:m,d:Math.max(Math.hypot(outra.wx-x,outra.wy-y),.4),r:q.ralvo,ox:q.pos.x-(outra.wx+x)/2,oy:q.pos.y-(outra.wy+y)/2};som?.escolher();m.parado=0;return}
      const q=perto(x,y,1.35)||perto(ix,iy,1.25);
      if(q&&!q.dono){pegar(q,m);m.modo='garra';m.dx=q.pos.x-x;m.dy=q.pos.y-y;m.parado=0;return}}
    if(m.preso){m.parado=0;return}
    const p=m.pts[8],noMenu=menuEm(p.x,p.y,18);
    if(noMenu&&m.aponta){m.parado=0;mirar(noMenu,dt,m);return}
    if(aberta&&!menuEm(m.ps.x,m.ps.y,0)&&!perto(m.mx,m.my,1.15)&&m.vel<.75){m.parado+=dt}else m.parado=Math.max(0,m.parado-dt*(aberta?1.2:4));
    if(m.parado>=PARADA){m.parado=0;
      if(sel){m.astro=nascer(sel,m,m.mx,m.my,m.raio);m.modo='palma'}}}
  function pegar(o,d){o.dono=d;o.alvo.copy(o.pos);if(o.estado==='solto')o.estado='na mao';d.astro=o;movidos++;som?.escolher()}
  // com o astro numa mão, a outra mão fechada estica ou encolhe
  function passoZoom(){for(const o of astros){const z=o.zoom;if(!z)continue;if(!maos.includes(z.a)||!maos.includes(z.b)||!z.a.preso||!z.b.preso||z.a.astro!==o){o.zoom=null;if(o.dono===z.a){z.a.dx=o.pos.x-z.a.wx;z.a.dy=o.pos.y-z.a.wy}continue}
      o.ralvo=lim(z.r*Math.hypot(z.a.wx-z.b.wx,z.a.wy-z.b.wy)/z.d,.25,raioTeto());o.alvo.set((z.a.wx+z.b.wx)/2+z.ox,(z.a.wy+z.b.wy)/2+z.oy,0)}}

  // ---------- menu ----------
  const bots=[...document.querySelectorAll('#astros button')];let mira=null;
  function menuEm(x,y,f){for(const b of bots){const r=b.getBoundingClientRect();if(r.width&&x>r.left-4&&x<r.right+4&&y>r.top-f*3&&y<r.bottom+f)return b}return null}
  function mirar(b,dt,m){if(b.dataset.a===sel){return}if(mira?.b!==b){if(mira)mira.b.style.removeProperty('--p');mira={b,t:0}}mira.q=tempo;mira.t+=dt;b.style.setProperty('--p',Math.min(mira.t/.7,1));if(mira.t>=.7)escolher(b.dataset.a)}
  function pintarSel(){bots.forEach(b=>{b.setAttribute('aria-pressed',b.dataset.a===sel);b.style.removeProperty('--p')});mira=null}
  function escolher(a){sel=a;pintarSel();som?.escolher()}
  bots.forEach(b=>b.addEventListener('click',()=>escolher(b.dataset.a)));

  // ---------- lugar real ----------
  // a imagem da câmera, em cinza e pequena, diz para onde ela se moveu; o giroscópio cobre quando a imagem não basta
  const ancora=new Ancora(),olho=document.createElement('canvas'),ox=olho.getContext('2d',{willReadFrequently:true});let pose=NADA,aw=320,ah=180,bruta=NADA;
  function paraImagem(x,y){const u=x/vista.x*fu.uCorte.value.x*fu.uEsp.value,v=-y/vista.y*fu.uCorte.value.y;return[(u+.5)*aw,(v+.5)*ah]}
  function paraCena(x,y){return[(x/aw-.5)/fu.uCorte.value.x*fu.uEsp.value*vista.x,-(y/ah-.5)/fu.uCorte.value.y*vista.y]}
  let gq=null,gq0=null,gp0=NADA;const eu=new THREE.Euler(),Z=V(0,0,1),deita=new THREE.Quaternion(-Math.SQRT1_2,0,0,Math.SQRT1_2),qz=new THREE.Quaternion(),G=Math.PI/180;
  function girou(e){if(e.alpha==null||e.beta==null)return;eu.set(e.beta*G,e.alpha*G,-e.gamma*G,'YXZ');gq=(gq||new THREE.Quaternion()).setFromEuler(eu).multiply(deita).multiply(qz.setFromAxisAngle(Z,-(screen.orientation?.angle||0)*G))}
  function ligarGiro(){const D=window.DeviceOrientationEvent;if(!D)return;const l=()=>addEventListener('deviceorientation',girou);D.requestPermission?D.requestPermission().then(r=>r==='granted'&&l()).catch(()=>{}):l()}
  // desloca a última pose firme pelo giro do aparelho desde então
  function prever(){if(!gq||!gq0||!celular)return null;const f=Math.max(aw,ah)*.80,s=frente?-1:1,rel=gq.clone().invert().multiply(gq0),
      vai=(x,y)=>{const d=V(s*(x-aw/2),-(y-ah/2),-s*f).applyQuaternion(rel),k=-s*f/d.z;return d.z*-s<=f*.15?null:[s*d.x*k+aw/2,-d.y*k+ah/2]};
    const a=vai(aw/2-40,ah/2),b=vai(aw/2+40,ah/2);if(!a||!b)return null;const T={a:(b[0]-a[0])/80,b:(b[1]-a[1])/80,x:0,y:0},n=Math.hypot(T.a,T.b)||1;T.a/=n;T.b/=n;const[mx,my]=aplicar(T,aw/2,ah/2);T.x=(a[0]+b[0])/2-mx;T.y=(a[1]+b[1])/2-my;return compor(T,gp0)}
  function olhar(){
    if(!astros.length){if(ancora.vistas.length){ancora.zerar();pose=bruta=NADA}gq0=null;return}
    const vw=vid.videoWidth,vh=vid.videoHeight;if(!vw)return;const w=vw>=vh?320:Math.round(320*vw/vh),h=vw>=vh?Math.round(320*vh/vw):320;
    if(w!==aw||h!==ah||olho.width!==w){// a câmera mudou de formato (ex.: celular girou): mantém os astros onde estão na tela
      aw=w;ah=h;olho.width=w;olho.height=h;ancora.zerar();pose=bruta=NADA;gq0=null;for(const o of astros)if(!o.dono)fixar(o)}
    ox.drawImage(vid,0,0,w,h);const d=ox.getImageData(0,0,w,h).data,g=new Uint8Array(w*h);for(let i=0,j=0;i<g.length;i++,j+=4)g[i]=(d[j]*77+d[j+1]*150+d[j+2]*29)>>8;
    // as mãos se mexem por conta própria, então ficam fora da conta
    const fora=maos.filter(m=>m.cru).map(m=>{const X=m.cru.map(q=>q.x*w),Y=m.cru.map(q=>q.y*h);// inclui o antebraço, que fica do lado do punho oposto aos dedos
      X.push(X[0]+(X[0]-X[9])*2.2);Y.push(Y[0]+(Y[0]-Y[9])*2.2);return[Math.min(...X)-14,Math.min(...Y)-14,Math.max(...X)+14,Math.max(...Y)+14]});
    const e=ancora.quadro(g,w,h,fora,prever());bruta=ancora.pose;if(gq){gq0=gq.clone();gp0=bruta}}
  function passoPose(dt){const d=Math.hypot(...[aplicar(bruta,aw/2,ah/2),aplicar(pose,aw/2,ah/2)].reduce((a,b)=>[a[0]-b[0],a[1]-b[1]])),k=1-Math.exp(-dt*(16+d*12));pose={a:mix(pose.a,bruta.a,k),b:mix(pose.b,bruta.b,k),x:mix(pose.x,bruta.x,k),y:mix(pose.y,bruta.y,k)}}

  // ---------- toque e mouse (também sem câmera) ----------
  const tela=$('cena'),dedosTela=new Map();
  tela.addEventListener('pointerdown',e=>{if(!ligado)return;try{tela.setPointerCapture(e.pointerId)}catch(_){}const [x,y]=paraMundo(e.clientX,e.clientY);dedosTela.set(e.pointerId,[x,y]);
    if(dedosTela.size===2){// segundo dedo: pinça para mudar o tamanho
      const [p,q]=[...dedosTela.values()],o=toque?.astro||perto((p[0]+q[0])/2,(p[1]+q[1])/2,1.6);
      if(o&&(!o.dono||o.dono===toque)){if(!toque)toque={id:e.pointerId};if(!toque.astro)pegar(o,toque);toque.z={d:Math.max(Math.hypot(p[0]-q[0],p[1]-q[1]),.2),r:o.ralvo,ox:o.pos.x-(p[0]+q[0])/2,oy:o.pos.y-(p[1]+q[1])/2}}return}
    if(toque||dedosTela.size>2)return;const o=perto(x,y,1.15);toque={id:e.pointerId,x,y,sx:e.clientX,sy:e.clientY,t:0,astro:null};if(o){const d=o.dono;if(d)d.astro=null;pegar(o,toque);toque.dx=o.pos.x-x;toque.dy=o.pos.y-y}});
  tela.addEventListener('pointermove',e=>{const [x,y]=paraMundo(e.clientX,e.clientY);if(dedosTela.has(e.pointerId))dedosTela.set(e.pointerId,[x,y]);else if(e.pointerType==='mouse'){tela.style.cursor=perto(x,y,1.15)?'grab':'';return}
    if(!toque)return;const o=toque.astro;
    if(toque.z&&dedosTela.size>=2&&o){const [p,q]=[...dedosTela.values()];o.ralvo=lim(toque.z.r*Math.hypot(p[0]-q[0],p[1]-q[1])/toque.z.d,.25,raioTeto());o.alvo.set((p[0]+q[0])/2+toque.z.ox,(p[1]+q[1])/2+toque.z.oy,0);return}
    if(e.pointerId!==toque.id)return;if(!o&&Math.hypot(e.clientX-toque.sx,e.clientY-toque.sy)>14){toque.t=0;toque.sx=e.clientX;toque.sy=e.clientY}toque.x=x;toque.y=y;if(o)o.alvo.set(x+(toque.dx||0),y+(toque.dy||0),0)});
  const larga=e=>{dedosTela.delete(e.pointerId);if(!toque)return;const o=toque.astro;
    if(dedosTela.size&&o){// sobrou um dedo: segue arrastando com ele
      const [id,[x,y]]=[...dedosTela][0];Object.assign(toque,{id,x,y,z:null,dx:o.alvo.x-x,dy:o.alvo.y-y});return}
    if(!dedosTela.size||e.pointerId===toque.id){if(o){o.pos.copy(o.alvo);soltar(o)}toque=null}};
  tela.addEventListener('pointerup',larga);tela.addEventListener('pointercancel',larga);
  tela.addEventListener('wheel',e=>{e.preventDefault();const o=perto(...paraMundo(e.clientX,e.clientY),1.3);if(!o)return;const k=Math.exp(-lim(e.deltaY,-120,120)*.0018);o.ralvo=lim(o.ralvo*k,.25,raioTeto());if(!o.dono)o.rlugar=o.ralvo*escala(inversa(pose))},{passive:false});
  function passoToque(dt){if(!toque||toque.astro||!sel||dedosTela.size>1)return;toque.t+=dt;if(toque.t>=PARADA*.7)toque.astro=nascer(sel,toque,toque.x,toque.y,raioPadrao())}

  // ---------- desenho das mãos e dicas ----------
  const c2=$('maos').getContext('2d');let limpo=true;
  function anel(x,y,r,p){c2.lineWidth=5;c2.strokeStyle='rgba(255,246,224,.28)';c2.beginPath();c2.arc(x,y,r,0,7);c2.stroke();c2.strokeStyle='#fff6e0';c2.lineCap='round';c2.beginPath();c2.arc(x,y,r,-Math.PI/2,-Math.PI/2+p*Math.PI*2);c2.stroke()}
  function desenhar(){if(!limpo)c2.clearRect(0,0,W,H);limpo=true;
    // aro em volta do astro que a mão pode pegar ou está movendo
    for(const m of maos){const o=m.modo==='garra'&&m.astro||!m.astro&&!m.aponta&&perto(m.wx,m.wy,1.35);if(!o)continue;limpo=false;const q=m.astro?1:.6;c2.strokeStyle=`rgba(89,214,200,${q})`;c2.lineWidth=m.astro?4:2.5;c2.setLineDash(m.astro?[]:[10,8]);c2.beginPath();c2.arc((o.pos.x/vista.x+.5)*W,(.5-o.pos.y/vista.y)*H,o.raio*1.28/ALT*H,0,7);c2.stroke();c2.setLineDash([])}
    for(const m of maos){if(m.astro||!m.pts)continue;limpo=false;c2.strokeStyle='rgba(255,246,224,.30)';c2.lineWidth=1.5;c2.beginPath();for(const[a,b]of E){c2.moveTo(m.pts[a].x,m.pts[a].y);c2.lineTo(m.pts[b].x,m.pts[b].y)}c2.stroke();
      c2.fillStyle='rgba(255,246,224,.9)';for(const k of [4,8,12,16,20]){c2.beginPath();c2.arc(m.pts[k].x,m.pts[k].y,k===8&&m.aponta?7:3,0,7);c2.fill()}
      if(m.parado>.12)anel(m.ps.x,m.ps.y,m.tam*.55,m.parado/PARADA)}
    if(toque&&!toque.astro&&sel&&toque.t>.08){limpo=false;anel(toque.sx,toque.sy,44,toque.t/(PARADA*.7))}}
  let dicaT='';
  function dica(){let t='';const f=astros.find(o=>o.estado==='formando'),h=astros.find(o=>o.estado==='na mao');
    if(!ligado)return;
    if(f)t=f.tipo==='sol'?(f.t<.6?'':f.t<3?'Do nada, tudo':f.t<6.8?'A matéria gira e se junta':'O centro acende'):'';
    else if(h)t=h.dono===toque?`Arraste e solte ${NOME[h.tipo]} onde quiser`:h.dono?.modo==='garra'?`Abra a mão para largar ${NOME[h.tipo]}`:`Feche a mão para largar ${NOME[h.tipo]} no ar`;
    else if(ancora.estado==='perdido'&&astros.length)t='Volte a câmera para onde você deixou os astros';
    else if(astros.length&&tempo-largou<7&&movidos<4)t=temCam?'Feche a mão sobre o astro para mover. Com as duas fechadas, mude o tamanho':celular?'Arraste para mover. Use dois dedos para mudar o tamanho':'Arraste para mover. Use a roda do mouse para mudar o tamanho';
    else if(!sel)t=temCam?'Aponte o indicador para o próximo astro, lá em cima':'Escolha o próximo astro, lá em cima';
    else if(temCam&&!hl)t=carga;
    else if(temCam&&relogio-visto>1800)t='Mostre a mão para a câmera';
    else if(temCam)t=sel==='sol'?'Abra a mão e segure parada':`Abra a mão e segure parada para criar ${NOME[sel]}`;
    else t=`Pressione e segure na tela para criar ${NOME[sel]}`;
    if(t!==dicaT){dicaT=t;$('dica').textContent=t}}

  // ---------- câmera ----------
  let carga='Carregando o rastreamento das mãos (8 MB na primeira vez)';
  async function abrirCam(){fluxo?.getTracks().forEach(t=>t.stop());
    fluxo=await navigator.mediaDevices.getUserMedia({video:{facingMode:frente?'user':'environment',width:{ideal:1280},height:{ideal:720}},audio:false});
    vid.srcObject=fluxo;await vid.play();const f=fluxo.getVideoTracks()[0].getSettings().facingMode;if(f)frente=f!=='environment';
    fu.uVid.value?.isVideoTexture&&fu.uVid.value.dispose();const t=new THREE.VideoTexture(vid);t.colorSpace=THREE.NoColorSpace;fu.uVid.value=t;fu.uTem.value=1;fu.uEsp.value=frente?-1:1;ultimoV=-1;corte()}
  async function abrirMaos(){try{const M=await import(MP+'/vision_bundle.mjs'),fs=await M.FilesetResolver.forVisionTasks(MP+'/wasm');
      const op=d=>({baseOptions:{modelAssetPath:MODELO,delegate:d},runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.5,minHandPresenceConfidence:.5,minTrackingConfidence:.5});
      const cria=d=>M.HandLandmarker.createFromOptions(fs,op(d));
      try{hl=await cria('GPU')}catch(e){hl=await cria('CPU')}
      let falhas=0,trocando=false;hl.ler=t=>{if(trocando)return null;try{const r=hl.detectForVideo(vid,t);falhas=0;return r}catch(e){if(++falhas>5){trocando=true;const ler=hl.ler;cria('CPU').then(n=>{n.ler=ler;hl=n;trocando=false;falhas=-1e9}).catch(()=>{carga='O rastreamento das mãos falhou. Toque e segure na tela para criar.';hl=null})}return null}};
    }catch(e){carga='Não consegui baixar o rastreamento das mãos. Confira a internet e recarregue, ou toque e segure na tela.'}}
  function ligarSom(){const C=window.AudioContext||window.webkitAudioContext;if(!C||ac)return;ac=new C();som=criarSom(ac,ac.destination);ac.resume()}
  function entrar(){ligado=true;$('abertura').hidden=true;['astros','dica','barra'].forEach(i=>$(i).hidden=false);$('bCam').hidden=!temCam;if(vitrine){cena.remove(vitrine.G);vitrine.fim();vitrine=null}pintarSel();navigator.wakeLock?.request('screen').catch(()=>{})}
  $('bIniciar').onclick=async()=>{ligarSom();ligarGiro();const b=$('bIniciar');b.disabled=true;b.textContent='Abrindo a câmera';
    try{if(!navigator.mediaDevices?.getUserMedia)throw{name:'Sem'};await abrirCam();temCam=true;entrar();abrirMaos()}
    catch(e){b.disabled=false;b.textContent='Tentar de novo';$('aviso').textContent=e.name==='NotAllowedError'?'A câmera está bloqueada. Libere a permissão no cadeado ao lado do endereço e tente de novo, ou use sem câmera.':e.name==='NotFoundError'?'Não encontrei uma câmera neste aparelho. Você pode usar sem câmera.':e.name==='Sem'?'O navegador só libera a câmera em endereço https. Abra pelo link do app, ou use sem câmera.':'A câmera não abriu. Feche outros programas que a estejam usando e tente de novo.'}};
  $('bSem').onclick=()=>{ligarSom();entrar()};
  $('bCam').onclick=async()=>{const antes=frente;frente=!frente;maos.forEach(m=>m.astro&&soltar(m.astro));maos=[];const recomeca=()=>{ancora.zerar();pose=bruta=NADA;gq0=null;for(const o of astros)if(!o.dono)fixar(o)};try{await abrirCam();recomeca()}catch(e){frente=antes;try{await abrirCam()}catch(_){}}};
  $('bSom').onclick=()=>{semSom=!semSom;$('bSom').setAttribute('aria-pressed',!semSom);$('bSom').textContent=semSom?'Ligar som':'Desligar som';som?.mestre.gain.setTargetAtTime(semSom?0:.8,ac.currentTime,.05)};
  $('bLimpar').onclick=()=>{[...astros].forEach(remover);sel='sol';pintarSel()};
  document.addEventListener('visibilitychange',()=>{if(!ac)return;document.hidden?ac.suspend():ac.resume();if(!document.hidden&&ligado)navigator.wakeLock?.request('screen').catch(()=>{})});

  if('serviceWorker' in navigator&&location.hostname.endsWith('github.io'))navigator.serviceWorker.register('../sw.js').catch(()=>{});

  // ---------- laço ----------
  let ant=0,soma=0,qt=0;
  function quadro(agora,dt){relogio=agora;
    if(hl&&vid.readyState>=2&&vid.currentTime!==ultimoV){ultimoV=vid.currentTime;const r=hl.ler(agora);if(r)lerMaos(r,agora);olhar()}
    else if(!hl&&temCam&&vid.readyState>=2&&vid.currentTime!==ultimoV){ultimoV=vid.currentTime;olhar()}
    passoPose(dt);passoZoom();
    if(mira&&tempo-mira.q>.25){mira.b.style.removeProperty('--p');mira=null}
    passoToque(dt);passo(dt);mostrarVitrine();desenhar();dica();rd.render(cena,cam)}
  function laco(agora){requestAnimationFrame(laco);const real=(agora-ant)/1000;ant=agora;quadro(agora,Math.min(real,.1));
    // se o aparelho não acompanha, reduz a resolução em vez de travar
    if(real<.5){soma+=real;if(++qt===45){if(soma/qt>.030&&dpr>.8){dpr=Math.max(.8,dpr*.8);medir()}soma=qt=0}}}
  medir();pintarSel();
  if(new URLSearchParams(location.search).has('teste'))window.universo={quadro,nascer,soltar,astros,pegar,entrar,escolher,get maos(){return maos},get som(){return som},get sel(){return sel},fu,ancora,prever,girou,olhar,get pose(){return pose},medir,fixarDpr(v){dpr=v;medir()}};
  if(!window.universo||!location.search.includes('manual'))requestAnimationFrame(t=>{ant=t;laco(t)});
}
