import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {Mundo,Superficie,Corpo,Piloto,G} from './fisica.js';
import {montar,TIPOS} from './brinquedos.js';
import {poupar} from './materiais.js';
import {carregarRede,classificar,medir,alisar} from './reconhecer.js';
import {PADRAO,OSSOS,forma,palma,Filtro,Lapis,Aceno,ajustar,boneco} from './maos.js';
import {lerCena,chaoAbaixo,abrirVisao,LugarAR,Vista} from './ambiente.js';
import {Ancora,NADA,aplicar,inversa,compor,escala} from '../universo/ancora.js';
import {criarSom} from './som.js';

const $=id=>document.getElementById(id),lim=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,suave=(a,b,x)=>{x=lim((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),CIMA=V(0,1,0),RAD=Math.PI/180,girar=a=>new THREE.Quaternion().setFromAxisAngle(CIMA,a);
const celular=matchMedia('(pointer:coarse)').matches,MAX=8;
const CORES=[['','Cor de fábrica'],['#e5322d','Vermelho'],['#ffc21a','Amarelo'],['#19b38c','Verde'],['#2f7de0','Azul'],['#e86fb0','Rosa'],['#f4f1ea','Branco']];
const artigo=t=>(TIPOS[t].fem?'uma ':'um ')+TIPOS[t].nome;

export function iniciar(){
  let rd;try{rd=new THREE.WebGLRenderer({canvas:$('cena'),antialias:true,alpha:true,powerPreference:'high-performance'})}
  catch(e){$('aviso').textContent='Este navegador não abriu os gráficos 3D. Ative a aceleração de hardware ou tente no Chrome.';$('bAbrir').disabled=$('bMesa').disabled=true;return}
  rd.shadowMap.enabled=true;rd.shadowMap.type=THREE.PCFSoftShadowMap;rd.toneMapping=THREE.ACESFilmicToneMapping;rd.setClearColor(0,0);
  const cena=new THREE.Scene(),cam=new THREE.PerspectiveCamera(40,1,.02,30),pm=new THREE.PMREMGenerator(rd),estudio=pm.fromScene(new RoomEnvironment(),.04);cena.environment=estudio.texture;
  const luz=new THREE.DirectionalLight('#fff3df',2.1);luz.castShadow=true;luz.shadow.mapSize.set(celular?1024:2048,celular?1024:2048);Object.assign(luz.shadow.camera,{left:-.9,right:.9,top:.9,bottom:-.9,near:.1,far:5});luz.shadow.bias=-.0006;luz.shadow.normalBias=.004;luz.shadow.radius=5;cena.add(luz,luz.target);
  let W=1,H=1,dpr=Math.min(devicePixelRatio||1,celular?1.75:2);
  const M=new Mundo(),brs=[];let modo='mesa',fase='abertura',sel=null,tempo=0,cor='',vistas=[],som=null,ac=null,mudo=false,foco=V(0,0,0),lugar=null;

  // ---------- projeção ----------
  const pInv=new THREE.Matrix4(),vInv=new THREE.Matrix4(),olho=V(),qOlho=new THREE.Quaternion(),frente=V(),pMat=new THREE.Matrix4();
  function lerOlho(c){c.updateMatrixWorld();vInv.copy(c.matrixWorld).invert();pMat.copy(c.projectionMatrix);pInv.copy(pMat).invert();c.matrixWorld.decompose(olho,qOlho,V());frente.set(0,0,-1).applyQuaternion(qOlho)}
  const tela=p=>{const q=p.clone().applyMatrix4(vInv);if(q.z>-.01)return null;q.applyMatrix4(pMat);return[(q.x+1)/2*W,(1-q.y)/2*H]};
  const raio=(x,y)=>{const d=V(x/W*2-1,1-y/H*2,.5).applyMatrix4(pInv).applyQuaternion(qOlho);return d.multiplyScalar(1/d.dot(frente))}; // 1 de avanço para a frente
  // primeira superfície que o raio encontra
  function tocar(x,y,soFirme=true){const d=raio(x,y);if(d.y>-.03)return null;let m=null;for(const s of M.sup){const z=(s.y-olho.y)/d.y;if(z<.05||z>6)continue;const p=olho.clone().addScaledVector(d,z);if((!soFirme||s.contem(p.x,p.z))&&(!m||z<m.z))m={p,z,s}}return m}
  // lugar livre mais próximo com folga r em volta; se não couber, aceita folga menor
  const VOLTA=[[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]],cabe=(s,x,z,r)=>s.livre(x,z)&&VOLTA.every(([a,b])=>s.livre(x+a*r,z+b*r));
  function maisPerto(p,r=.05){let m=null,md=1e9;for(const s of M.sup){if(s.infinita){if(!m)m=V(p.x,s.y,p.z);continue}for(let k=0;k<s.est.length;k+=3)if(s.est[k]===1){const x=s.x0+(k%s.n+.5)*s.c,z=s.z0+((k/s.n|0)+.5)*s.c,d=(x-p.x)**2+(z-p.z)**2;if(d<md&&cabe(s,x,z,r)){md=d;m=V(x,s.y,z)}}}return md<1e9||r<=.05?m:maisPerto(p,Math.max(.05,r*.6))}

  function medidas(){if(rd.xr.isPresenting){W=innerWidth;H=innerHeight}else{W=innerWidth;H=innerHeight;rd.setPixelRatio(dpr);rd.setSize(W,H,false);cam.aspect=W/H}
    const c=$('risco'),d=Math.min(devicePixelRatio||1,2);c.width=W*d;c.height=H*d;c2.setTransform(d,0,0,d,0,0);if(modo==='camera')lente();else if(modo==='mesa')orbitar();cam.updateProjectionMatrix()}
  const c2=$('risco').getContext('2d');

  // ---------- mesa virtual ----------
  const casa=new THREE.Group(),orb={a:.5,e:.62,d:1.35};cena.add(casa);
  // cada textura sai com a cor e com o relevo, desenhados com o mesmo acaso
  function pintar(w,h,f,rx=1,ry=1){const t=[0,1].map(q=>{const c=document.createElement('canvas');c.width=w;c.height=h;let s=7;f(c.getContext('2d'),q,()=>(s=(s*16807)%2147483647)/2147483647);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;return t});t[0].colorSpace=THREE.SRGBColorSpace;return t}
  const madeira=()=>pintar(2048,1024,(x,q,r)=>{for(let t=0;t<4;t++){const b=[29,26,31,28][t],l=[47,43,50,45][t];x.fillStyle=q?'#999':`hsl(${b} 42% ${l}%)`;x.fillRect(0,t*256,2048,256);x.save();x.beginPath();x.rect(0,t*256,2048,256);x.clip();
      const nx=300+r()*1400,ny=t*256+60+r()*140,no=t%2===0;for(let i=0;i<150;i++){const y=t*256-20+i*2+r()*2,al=.05+r()*.20;x.strokeStyle=q?`rgba(30,30,30,${al})`:`rgba(${r()<.3?'235,190,130':'62,32,12'},${al*.8})`;x.lineWidth=.6+r()*2.4;x.beginPath();for(let X=0;X<=2048;X+=32){const d=(X-nx)/170,e=no?Math.exp(-d*d)*Math.sign(y-ny||1)*34*Math.exp(-Math.abs(y-ny)/70):0;x.lineTo(X,y+Math.sin(X*.0021+t*2+i*.02)*9+e)}x.stroke()}
      for(let i=0;i<900;i++){x.fillStyle=q?'rgba(0,0,0,.35)':'rgba(50,25,8,.28)';x.fillRect(r()*2048,t*256+r()*256,6+r()*26,1)}
      if(no){const g=x.createRadialGradient(nx,ny,2,nx,ny,34);g.addColorStop(0,q?'#333':'rgba(48,24,10,.95)');g.addColorStop(.6,q?'rgba(60,60,60,.5)':'rgba(80,42,18,.6)');g.addColorStop(1,'rgba(80,42,18,0)');x.fillStyle=g;x.beginPath();x.ellipse(nx,ny,40,17,0,0,7);x.fill()}
      x.restore();x.fillStyle=q?'#111':'rgba(30,14,5,.75)';x.fillRect(0,t*256,2048,3)}});
  const trama=(a,b,n)=>pintar(256,256,(x,q,r)=>{x.fillStyle=q?'#555':a;x.fillRect(0,0,256,256);for(let j=0;j<32;j++)for(let i=0;i<32;i++){const v=r();x.fillStyle=q?`rgb(${120+v*135},${120+v*135},${120+v*135})`:`rgba(${b},${.10+v*.28})`;x.beginPath();x.ellipse(i*8+(j&1?6:2),j*8+4,3.6,2.7,.5,0,7);x.fill()}},n,n);
  function montarMesa(){const add=(g,m,x,y,z)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;casa.add(o);return o},P=o=>new THREE.MeshPhysicalMaterial(o),S=o=>new THREE.MeshStandardMaterial(o);
    const[ma,mb]=madeira(),mt=S({map:ma,bumpMap:mb,bumpScale:.6,roughnessMap:mb,roughness:.62}),fatia=t=>{const k=t.clone();k.repeat.set(.18,.6);k.rotation=Math.PI/2;k.offset.set(.30,.02);return k},pe=S({map:fatia(ma),roughness:.6});const g=new RoundedBoxGeometry(1.1,.04,.66,4,.012);{const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/1.1+.5,(p.getZ(i)+p.getY(i))/.70+.5)}add(g,mt,0,-.02,0);
    for(const z of[-.25,.25])add(new RoundedBoxGeometry(.92,.055,.022,2,.004),pe,0,-.066,z);for(const x of[-.48,.48]){add(new RoundedBoxGeometry(.022,.055,.48,2,.004),pe,x,-.066,0);for(const z of[-.27,.27]){const p=add(new THREE.CylinderGeometry(.026,.016,.71,20),pe,x,-.395,z);p.castShadow=true}}
    // chão, tapete e faixa em alturas bem separadas, para uma camada não disputar com a outra
    const[ca]=pintar(1024,1024,(x,q,r)=>{for(let j=0;j<8;j++)for(let i=-1;i<4;i++){const X=i*341+(j&1?170:0),v=r();x.fillStyle=q?'#aaa':`hsl(33 22% ${62+v*7}%)`;x.fillRect(X,j*128,341,128);for(let k=0;k<26;k++){x.fillStyle=q?'rgba(0,0,0,.12)':`rgba(90,60,30,${.03+r()*.07})`;x.fillRect(X,j*128+r()*128,341,1+r()*2)}x.fillStyle=q?'#222':'rgba(50,32,16,.55)';x.fillRect(X,j*128,341,2);x.fillRect(X,j*128,2,128)}},9,9);
    const deita=(g,m,y)=>{const o=new THREE.Mesh(g,m);o.rotation.x=-Math.PI/2;o.position.y=y;o.receiveShadow=true;casa.add(o);return o};deita(new THREE.CircleGeometry(9,64),S({map:ca,roughness:.7}),-.762);
    const[ta]=trama('#a8402f','255,190,160',20),[fa]=trama('#e6dac2','120,95,60',20);deita(new THREE.CircleGeometry(.95,72),S({map:ta,roughness:1}),-.753);deita(new THREE.RingGeometry(.78,.84,72),S({map:fa,roughness:1}),-.7495);
    const lo=P({color:'#28559c',roughness:.35,clearcoat:1,clearcoatRoughness:.06}),p=[[0,.002],[.030,.002],[.033,0],[.037,.003],[.0405,.012],[.042,.03],[.042,.086],[.0412,.0895],[.0395,.0895],[.0385,.086],[.0385,.014],[.034,.007],[0,.006]].map(q=>new THREE.Vector2(...q));add(new THREE.LatheGeometry(p,56),lo,.36,0,-.17);
    const al=new THREE.CatmullRomCurve3([[.040,.074],[.056,.076],[.069,.064],[.070,.044],[.060,.026],[.041,.020]].map(q=>V(q[0],q[1],0)));add(new THREE.TubeGeometry(al,28,.0052,12),lo,.36,0,-.17);const cf=deita(new THREE.CircleGeometry(.0386,40),P({color:'#2a130a',roughness:.12,clearcoat:1}),.074);cf.position.x=.36;cf.position.z=-.17;
    // livro: miolo recuado entre duas capas e a lombada; nenhuma face divide o mesmo plano com outra
    const L=new THREE.Group();L.position.set(-.38,0,-.20);casa.add(L);const[la,lb]=trama('#1f6b52','150,215,185',5),capa=S({map:la,bumpMap:lb,bumpScale:.6,roughness:.85}),[pa,pb]=pintar(8,256,(x,q,r)=>{for(let j=0;j<256;j++){const v=r();x.fillStyle=q?`rgb(${v*255},${v*255},${v*255})`:`hsl(42 38% ${78+v*14}%)`;x.fillRect(0,j,8,1)}}),pg=S({map:pa,bumpMap:pb,bumpScale:.5,roughness:.95}),ou=S({color:'#d9b45c',roughness:.45,metalness:.35});
    const li=(w,h,d,r,m,x,y,z)=>{const o=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,2,r),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;L.add(o)};li(.19,.003,.13,.0012,capa,0,.0016,0);li(.19,.003,.13,.0012,capa,0,.0264,0);li(.005,.0278,.13,.0022,capa,-.0935,.014,0);li(.178,.0214,.120,.001,pg,.0005,.014,0);
    for(const q of[-.050,.050])li(.1534,.0008,.0026,.0003,ou,.004,.0281,q);for(const q of[-.0714,.0794])li(.0026,.0008,.0974,.0003,ou,q,.0281,0);li(.070,.0008,.010,.0003,ou,.004,.0281,-.012);for(const o of L.children.slice(4))o.castShadow=false}
  function supMesa(){const s=new Superficie(0,120,.01);for(let j=0;j<120;j++)for(let i=0;i<120;i++){const x=s.x0+(i+.5)*.01,z=s.z0+(j+.5)*.01,k=j*120+i;if(Math.abs(x)<.55&&Math.abs(z)<.33)s.est[k]=1;if(Math.hypot(x-.36,z+.17)<.042){s.est[k]=2;s.alt[k]=.09}if(Math.abs(x+.38)<.095&&Math.abs(z+.20)<.065){s.est[k]=2;s.alt[k]=.028}}s.pronta();const f=chaoAbaixo(0);return[s,f]}
  function orbitar(){const a=W/H,d=orb.d*Math.max(1,1.18/Math.max(a,.62));cam.fov=a<1?46:38;const e=orb.e;foco.set(0,fase==='abertura'?(a<1?-.02:.0):-.05,0);cam.position.set(foco.x+Math.sin(orb.a)*Math.cos(e)*d,foco.y+Math.sin(e)*d,foco.z+Math.cos(orb.a)*Math.cos(e)*d);cam.lookAt(foco);if(fase==='abertura'&&a>1.1)cam.setViewOffset(W,H,-W*.16,-H*.02,W,H);else cam.clearViewOffset();cam.updateProjectionMatrix()}
  function porSup(l){M.sup=l;for(const v of vistas)v.fim();vistas=modo==='mesa'?[]:l.map(s=>new Vista(cena,s))}

  // ---------- traços ----------
  // ficam presos a um plano no lugar, de frente para a câmera de quando o desenho começou
  let tr=[],aberto=null,plano=null,ultimo=0,automatico=0,transf=null;
  function comecarTraco(id,x,y){if(aberto)return;if(!plano){const t=tocar(x,Math.max(y,H*.55))||tocar(W/2,H*.62),z=lim(t?t.z:.55,.18,2.5);plano={p:olho.clone().addScaledVector(frente,z),n:frente.clone(),cor:cor||'#ffc21a'}}
    aberto={id,l:[],t:[],x,y};tr.push(aberto);riscar(id,x,y)}
  function riscar(id,x,y){if(!aberto||aberto.id!==id)return;const n=aberto.l.length;if(n&&Math.hypot(x-aberto.x,y-aberto.y)<2)return;const d=raio(x,y),k=V().copy(plano.p).sub(olho).dot(plano.n)/d.dot(plano.n);if(!(k>0))return;som?.riscar(Math.hypot(x-aberto.x,y-aberto.y)/12);aberto.l.push(olho.clone().addScaledVector(d,k));aberto.t.push(tempo);aberto.x=x;aberto.y=y;ultimo=tempo}
  function largarTraco(id){if(!aberto||aberto.id!==id)return;if(aberto.l.length<2)tr.pop();aberto=null;ultimo=tempo;automatico=id==='dedo'?4:1.9;som?.riscar(0)}
  function recuar(t){const o=aberto;if(o)while(o.t.length&&o.t.at(-1)>t){o.t.pop();o.l.pop()}}
  const naTela=()=>tr.map(t=>t.l.map(tela).filter(Boolean)).filter(t=>t.length>1);
  function limparTraco(){tr=[];aberto=null;plano=null;som?.riscar(0)}
  function desenharTraco(alfa=1){const g=(l,c,w)=>{c2.strokeStyle=c;c2.lineWidth=w;c2.beginPath();l.forEach((p,i)=>{if(!i)return c2.moveTo(...p);const q=l[i-1];c2.quadraticCurveTo(q[0],q[1],(p[0]+q[0])/2,(p[1]+q[1])/2)});c2.lineTo(...l[l.length-1]);c2.stroke()};c2.lineCap=c2.lineJoin='round';c2.globalAlpha=alfa;const T=naTela();const X=alvoAp.length&&alfa===1?tr.map(t=>[alvoAp.includes(t),t.l.map(tela).filter(Boolean)]).filter(q=>q[0]&&q[1].length>1).map(q=>q[1]):[];for(const l of X)g(l,'#e5322d',19);for(const l of T)g(l,'#1f2140',11);for(const l of T)g(l,plano?.cor||'#ffc21a',7);for(const l of T)g(l,'rgba(255,255,255,.75)',2);c2.globalAlpha=1}

  // ---------- do traço ao brinquedo ----------
  let redeOk=false;const redeP=carregarRede().then(()=>redeOk=true).catch(()=>{});
  function terminar(){if(transf||aberto)largarTraco(aberto?.id);const T=naTela().map(l=>alisar(l,Math.max(3,Math.min(W,H)*.007)));let comp=0;for(const l of T)for(let i=1;i<l.length;i++)comp+=Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]);
    if(comp<70){limparTraco();avisar('Desenhe um pouco maior',2.5);return null}
    const r=redeOk?classificar(T):[{t:'outro',p:1}],tipo=r[0].p>=.34?r[0].t:'outro',o=nascer(tipo,T,r);limparTraco();irPara('brincar');escolher(o);opcoes(o,r);return o}
  function nascer(tipo,T,ordem){if(brs.length>=MAX)remover(brs[0]);const d=medir(T,tipo),b=d.caixa,cx=(b.x0+b.x1)/2,D=Math.max(b.w,b.h);
    let t=tocar(cx,b.y1),base,firme=!!t&&t.s.livre(t.p.x,t.p.z);if(t)base=t.p;else{const q=raio(cx,b.y1),g=maisPerto(olho.clone().addScaledVector(q,.6)),z=g?lim(g.clone().sub(olho).dot(frente),.2,3):.6;t={z};base=olho.clone().addScaledVector(q,z)}
    // o traço passou da borda e a base cairia no chão, mas a mesa está logo atrás do desenho: o brinquedo nasce na mesa
    let na=firme&&!t.s.infinita?t:null;if(!na)for(let y=b.y1;y>b.y0-D*.35&&!na;y-=6){const h=tocar(cx,y);if(h&&!h.s.infinita&&h.s.livre(h.p.x,h.p.z)){na=t=h;firme=false;const q=raio(cx,b.y1);base=olho.clone().addScaledVector(q,h.z)}}
    const S0=D*t.z*2/(pMat.elements[5]*H),k=modo==='mesa'?1.25:M.sup.length===1||lugar?.eChao?3:1.5,S=lim(S0,.05,TIPOS[tipo].tam*k);
    let alvo=null;if(na&&!(firme&&cabe(na.s,na.p.x,na.p.z,S*.5))){alvo=(maisPerto(na.p,S*.55)||na.p.clone()).add(V(0,.03,0));firme=false}
    const o={tipo,des:d,ordem,cor:cor||null,S,S0,fase:'nascendo',t:0,base,firme,alvo,st:{v:0,giro:0,t:Math.random()*9,chao:true,motor:true,ac:0,acao:0,batida:0},sozinho:false,vivoAte:0,escala:1};vestir(o);
    const q=qOlho.clone();if(d.lado<0)q.multiply(girar(Math.PI));if(o.m.frontal)q.multiply(girar(-Math.PI/2));o.q0=q;const f=V(1,0,0).applyQuaternion(q);if(Math.hypot(f.x,f.z)<.25)f.set(0,-1,0).applyQuaternion(qOlho);o.q1=girar(Math.atan2(-f.z,f.x));
    brs.push(o);o.tracos=tr;o.plano=plano;som?.nascer();return o}
  function vestir(o){if(o.m){cena.remove(o.m.G);o.m.fim()}o.m=montar(o.tipo,o.des,o.cor);cena.add(o.m.G);o.m.tinta(o.fase==='vivo'?9:-.1)}
  function corpo(o){const t=TIPOS[o.tipo],S=o.S*o.escala,m=o.m,c=new Corpo({L:m.L*S,H:m.H*S,W:m.W*S,jeito:t.jeito,voa:!!t.voa,apoios:m.apoios,peso:t.jeito==='bola'?.35:t.jeito==='solto'?.8:1,hc:t.jeito==='bola'||t.jeito==='solto'?m.H*S*.5:undefined});c.tomba=m.tomba;c.br=o;return c}
  function assentar(o){const a=o.c;const c=corpo(o),b=a?a.base(V()):o.base.clone(),q=a?a.q.clone():o.q1;if(a){M.corpos.splice(M.corpos.indexOf(a),1);b.y+=.004}c.porBase(b,q);o.c=c;o.p=new Piloto(c);o.p.evita=evita;M.corpos.push(c)}
  function remover(o){const i=brs.indexOf(o);if(i<0)return;brs.splice(i,1);if(o.c)M.corpos.splice(M.corpos.indexOf(o.c),1);cena.remove(o.m.G);o.m.fim();if(o.sc){cena.remove(o.sc);o.sc.material.dispose()}if(pego?.o===o)pego=null;if(sel===o)escolher(brs[brs.length-1]||null)}
  function virar(o,tipo){o.tipo=tipo;const T=o.des.bruto;o.des=T?medir(T,tipo):o.des;const c=o.cor;o.S=lim(o.S0,.05,TIPOS[tipo].tam*(modo==='mesa'?1.25:1.5));o.cor=c;vestir(o);if(o.fase==='vivo'){assentar(o);o.t=.35;o.fase='vivo';o.repinta=0;poeira(o.c.p,10,o.S*.3)}som?.nascer();escolher(o)}

  const qA=new THREE.Quaternion();
  function passoNascer(o,dt){o.t+=dt;const t=o.t,m=o.m,h=m.altura;
    const g=suave(0,.55,t),pin=suave(.35,1.25,t),de=suave(.95,1.5,t);qA.copy(o.q0).slerp(o.q1,de);const S=mix(o.S0,o.S*o.escala,de);
    if(!o.firme){o.alvo=o.alvo||maisPerto(o.base)?.add(V(0,.05,0))||o.base;m.G.position.copy(o.base).lerp(o.alvo,de)}else m.G.position.copy(o.base).addScaledVector(CIMA,Math.sin(Math.PI*de)*.03+.001);
    m.G.quaternion.copy(qA);const f=mix(.03,1,g);m.G.scale.set(S*(m.frontal?f:1),S,S*(m.frontal?1:f));m.tinta(mix(-.12,h+.16,pin));m.vivo(Object.assign(o.st,{v:0,chao:true}),dt*.3);
    if(t>=1.5){o.fase='vivo';m.tinta(9);o.base.copy(m.G.position);assentar(o);if(o.firme)o.c.v.y=.25;poeira(o.base,8,o.S*.25)}}

  // ---------- comandos ----------
  const alav={x:0,y:0,on:false},teclas=new Set();let evita=true,sobe=0,pego=null;
  function comandar(o,x,y){const c=o.c,k=c.cmd,mag=Math.min(1,Math.hypot(x,y));k.freio=mag<.12?1:0;if(k.freio){k.frente=k.giro=0;return}
    const f=V(frente.x,0,frente.z);if(f.lengthSq()<.02)f.set(0,1,0).applyQuaternion(qOlho).setY(0);f.normalize();const d=V(-f.z*x+f.x*y,0,f.x*x+f.z*y),alvo=Math.atan2(-d.z,d.x);
    if(c.jeito==='bola'){c.rumo=alvo;k.frente=mag;k.giro=0;return}const e=c.frente(V()),a=Math.atan2(-e.z,e.x),w=v=>Math.atan2(Math.sin(v),Math.cos(v));let df=w(alvo-a);
    if(c.jeito==='roda'&&!c.voando&&Math.abs(df)>2.35){df=w(df+Math.PI);k.frente=-mag*.8;k.giro=-lim(df*2.2,-1,1)*-1*-1;return}k.giro=lim(df*2.4,-1,1);k.frente=mag*(Math.abs(df)<1.1?1:c.jeito==='roda'?.45:.15)}
  function agir(o){if(!o?.c)return;const c=o.c,s=o.st;s.acao=.9;o.vivoAte=tempo+2.6;som?.voz(o.tipo);const pulo=()=>{if(c.chao>0)c.cmd.pulo=Math.sqrt(2*G*Math.max(.05,c.H*.65))};
    if(['boneco','neve','urso','coelho','outro','bola'].includes(o.tipo))pulo();else if(o.tipo==='caixa'){s.aberta=!s.aberta;s.acao=0;if(s.aberta){c.cmd.pulo=.35;for(const b of M.corpos)if(b!==c){const d=V().copy(b.p).sub(c.p),l=d.length();if(l<c.L*2)b.v.addScaledVector(d.setY(.05).normalize(),.55)}}}
    else if(o.tipo==='caminhonete'&&c.rodas>1){const f=c.frente(V());c.w.addScaledVector(V(f.z,0,-f.x),-3.6*Math.sqrt(.2/c.L));c.v.addScaledVector(f,.25)}
    else if(o.tipo==='aviao'||o.tipo==='helicoptero')o.pir=1;else if(o.tipo==='disco')o.feixe=2.4}

  // ---------- fumaça, poeira e feixe ----------
  const fum=[],gF=new THREE.SphereGeometry(1,10,8);for(let i=0;i<46;i++){const m=new THREE.Mesh(gF,new THREE.MeshStandardMaterial({color:'#fff',roughness:1,transparent:true,opacity:0,depthWrite:false}));m.visible=false;m.renderOrder=4;cena.add(m);fum.push({m,t:9,v:V()})}let iF=0;
  function solta(p,v,r,d,o=.55){const f=fum[iF++%fum.length];f.m.position.copy(p);f.v.copy(v);f.r=r;f.d=d;f.o=o;f.t=0;f.m.visible=true}
  function poeira(p,n,r){for(let i=0;i<n;i++){const a=i/n*6.28+Math.random()*.5;solta(V(p.x+Math.cos(a)*r,p.y+.004,p.z+Math.sin(a)*r),V(Math.cos(a)*.12,.05+Math.random()*.05,Math.sin(a)*.12),r*.18+.003,.55,.4)}}
  const feixe=new THREE.Mesh(new THREE.ConeGeometry(1,1,40,1,true),new THREE.MeshBasicMaterial({color:'#8effc9',transparent:true,opacity:.35,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));feixe.visible=false;feixe.renderOrder=5;cena.add(feixe);
  const anel=new THREE.Mesh(new THREE.RingGeometry(.86,1,56),new THREE.MeshBasicMaterial({color:'#ffc21a',transparent:true,opacity:.95,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));anel.geometry.rotateX(-Math.PI/2);anel.renderOrder=3;anel.visible=false;cena.add(anel);

  // sombra de contato: o escurecido suave logo embaixo do brinquedo
  const txC=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'rgba(0,0,0,.85)');g.addColorStop(.45,'rgba(0,0,0,.55)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})(),gC=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  function contato(o){const c=o.c,s=M.apoio(c.p.x,c.p.y,c.p.z,.02);if(!o.sc){o.sc=new THREE.Mesh(gC,new THREE.MeshBasicMaterial({map:txC,color:0,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));o.sc.renderOrder=2;cena.add(o.sc)}
    const h=s?c.p.y-c.hc-s.y:9,k=.62*(1-suave(0,c.L*.6,h));o.sc.visible=k>.02;if(!o.sc.visible)return;const f=c.frente(V());o.sc.position.set(c.p.x,s.y+.0009,c.p.z);o.sc.rotation.y=Math.atan2(-f.z,f.x);o.sc.scale.set(c.L*1.22,1,c.W*1.3);o.sc.material.opacity=k}

  // ---------- passo dos brinquedos ----------
  function visivel(x,y,z){if(modo==='ar')return Math.hypot(x-olho.x,z-olho.z)<1.8;const p=tela(V(x,y,z));return!!p&&p[0]>W*.05&&p[0]<W*.95&&p[1]>H*.1&&p[1]<H*.96}
  function passoBrinquedos(dt){
    let x=alav.x,y=alav.y;if(teclas.size){x=(teclas.has('ArrowRight')?1:0)-(teclas.has('ArrowLeft')?1:0);y=(teclas.has('ArrowUp')?1:0)-(teclas.has('ArrowDown')?1:0)}
    if(sel?.c&&(Math.hypot(x,y)>.15||sobe)&&sel.sozinho){sel.sozinho=false;botoes()}
    for(const o of brs){if(o.fase!=='vivo')continue;const c=o.c;o.p.evita=evita;if(o.sozinho){o.p.passo(M,dt,visivel);if(o.p.acao){o.p.acao=false;if(o!==sel||Math.random()<.4)o.st.acao=.8}}else if(o===sel){comandar(o,x,y);c.cmd.sobe=sobe}else{c.cmd.frente=c.cmd.giro=c.cmd.sobe=0;c.cmd.freio=1}
      if(o.feixe>0){o.feixe-=dt;for(const b of M.corpos)if(b!==c&&Math.hypot(b.p.x-c.p.x,b.p.z-c.p.z)<c.L*.55&&b.p.y<c.p.y-c.H*.3&&b.p.y>c.p.y-.6){b.v.y+=(G+2.2*(c.p.y-c.H*.75-b.p.y)-b.v.y*3)*dt;b.v.x+=((c.p.x-b.p.x)*14-b.v.x*3)*dt;b.v.z+=((c.p.z-b.p.z)*14-b.v.z*3)*dt}}}
    M.passo(dt);
    for(const b of M.batidas){const o=b.a?.br;if(o)o.st.batida=b.v;if(!(b.a?.ult>tempo-.12)){if(b.a)b.a.ult=tempo;if(b.v>.25)som?.batida(b.v,b.a?.m||1);if(b.queda>.22){poeira(V(b.p.x,b.p.y-(b.a.hc||0),b.p.z),9,b.a.L*.4);if(o&&!o.caiu&&!pego&&b.p.y<(o.yAp??b.p.y)-.1){o.caiu=true;caiu(o)}}}}M.batidas.length=0;for(const o of brs)if(o.c?.chao>0)o.yAp=o.c.p.y; // altura do último apoio: pulo na mesa não é queda
    for(const o of[...brs]){const s=o.st;if(o.fase==='nascendo'){passoNascer(o,dt);continue}
      const c=o.c,S=o.S*o.escala,f=c.frente(V()),vf=c.jeito==='bola'?0:(c.v.x*f.x+c.v.z*f.z)/S;s.ac=mix(s.ac,lim((vf-s.v)/Math.max(dt,.004)*.12,-1.2,1.2),1-Math.exp(-dt*8));s.v=c.rodas||c.voando||c.chao>0?vf:mix(s.v,c.cmd.frente*c.vmax/S,.08);s.giro=c.w.y;s.chao=c.chao>0&&!c.preso;
      // sem comando, o brinquedo fica parado: o tempo dele só corre enquanto anda, voa, cai, é levado ou faz a ação
      const manda=o.sozinho||Math.abs(c.cmd.frente)+Math.abs(c.cmd.giro)>.04||c.voando;if(manda||!s.chao||c.erguendo>0||s.acao>0||o.pir>0||o.feixe>0||c.v.lengthSq()>.0009)o.vivoAte=tempo+1.4;const dv=tempo<o.vivoAte?dt:0;s.t+=dv;s.motor=c.motor&&manda;if(!manda&&s.chao&&!c.preso&&c.v.lengthSq()<4e-4&&c.w.lengthSq()<.01){c.v.multiplyScalar(.6);c.w.multiplyScalar(.6)}s.voando=c.voando;s.acao=Math.max(0,s.acao-dt);
      c.base(o.m.G.position);o.m.G.quaternion.copy(c.q);o.m.G.scale.setScalar(S);contato(o);if(o.repinta!=null){o.repinta+=dt/.8;o.m.tinta(mix(-.1,1.15,o.repinta));if(o.repinta>=1){o.repinta=null;o.m.tinta(9)}}
      o.m.vivo(s,dv);s.batida=0;const D=o.m.G.children[0];if(o.pir>0){o.pir=Math.max(0,o.pir-dt/.85);D.position.y=o.m.altura*.4;D.rotation.x=suave(1,0,o.pir)*0+(1-o.pir)*Math.PI*2;D.position.y=o.m.altura*.45*(1-Math.cos(D.rotation.x));D.position.z=o.m.altura*.45*Math.sin(D.rotation.x)*1;if(!o.pir){D.rotation.x=0;D.position.set(0,0,0)}}
      if(dv&&o.m.chamine&&(o.fu=(o.fu||0)-dt*(.7+Math.abs(s.v)*.6))<0){o.fu=.2;const p=o.m.chamine.clone().multiplyScalar(S).applyQuaternion(c.q).add(o.m.G.position);solta(p,V(c.v.x*.2+(Math.random()-.5)*.02,.09,c.v.z*.2+(Math.random()-.5)*.02),S*.045,1.1,.6)}
      if(c.p.y<(M.sup[0]?.y??0)-3)remover(o)}
    for(const f of fum){if(!f.m.visible)continue;f.t+=dt;const k=f.t/f.d;if(k>=1){f.m.visible=false;continue}f.v.multiplyScalar(Math.exp(-dt*2.5));f.m.position.addScaledVector(f.v,dt);f.m.scale.setScalar(f.r*(1+k*2.6));f.m.material.opacity=f.o*(1-k)}
    const u=brs.find(o=>o.feixe>0);feixe.visible=!!u;if(u){const p=u.m.G.position,s=M.apoio(p.x,p.y,p.z),y0=s?s.y:p.y-.3,h=Math.max(.01,p.y-y0);feixe.scale.set(u.c.L*.5,h,u.c.L*.5);feixe.position.set(p.x,y0+h/2,p.z);feixe.material.opacity=.22+.12*Math.sin(tempo*20)}
    const a=sel?.fase==='vivo'&&fase==='brincar'?sel.c:null;anel.visible=false;if(a){const s=M.apoio(a.p.x,a.p.y,a.p.z,.02);if(s&&a.p.y-s.y<1.2){const r=Math.max(a.L,a.W)*.66;anel.visible=true;anel.position.set(a.p.x,s.y+.0012,a.p.z);anel.scale.setScalar(r)}}
    if(sel?.c&&sel.st.motor)som?.motor(sel.tipo,sel.c.v.length()/sel.c.vmax);else som?.motor('',0)}
  function caiu(o){som?.queda();const t=$('troca');t.innerHTML='';const s=document.createElement('span');s.textContent=`${TIPOS[o.tipo].fem?'A':'O'} ${TIPOS[o.tipo].nome} caiu!`;const b=bot('Trazer de volta',()=>{trazer(o);t.hidden=true});t.append(s,b);t.hidden=false;trocaAte=tempo+7}
  function trazer(o){if(!o.c)return;let t=null;for(let y=H*.62;y>H*.25&&!t;y-=8){const h=tocar(W/2,y);if(h&&!h.s.infinita&&h.s.livre(h.p.x,h.p.z))t=h}const p=maisPerto((t||tocar(W/2,H*.6)||{p:olho.clone().addScaledVector(frente,.6)}).p,o.c.L*.55);if(!p)return;p.y+=.06;const f=o.c.frente(V());o.c.voando=false;o.c.porBase(p,girar(Math.atan2(-f.z,f.x)));o.caiu=false}

  // ---------- telas ----------
  let aviso='',avisoAte=0,trocaAte=0,dicaT=null;
  const avisar=(t,s=3)=>{aviso=t;avisoAte=tempo+s};
  function bot(t,f){const b=document.createElement('button');b.className='ades';b.textContent=t;b.onclick=f;return b}
  function irPara(f){fase=f;$('abertura').hidden=f!=='abertura';$('topo').hidden=f==='abertura';$('pDes').hidden=f!=='desenho';$('pBri').hidden=f!=='brincar';$('pPre').hidden=f!=='preparo';$('chLapis').hidden=true;$('bMenu').hidden=f==='preparo';$('troca').hidden=true;$('menu').hidden=true;$('bMenu').setAttribute('aria-expanded',false);if(f==='desenho'){$('bVolta').hidden=!brs.length;limparTraco()}alav.x=alav.y=0;teclas.clear();sobe=0;pego=null;if(f!=='brincar')som?.motor('',0);if(modo==='mesa')orbitar()}
  function botoes(){const o=sel;$('bAcao').hidden=$('bSo').hidden=$('alav').hidden=!o;if(!o)return;$('bAcao').textContent=TIPOS[o.tipo].acao;$('bSo').setAttribute('aria-pressed',o.sozinho);$('bSo').hidden=o.tipo==='caixa';$('voo').hidden=!TIPOS[o.tipo].voa;$('tam').value=o.escala*100}
  function escolher(o){sel=o;botoes()}
  // o que a rede entendeu, com as outras apostas ao alcance de um toque
  function opcoes(o,r){const t=$('troca');t.innerHTML='';const s=document.createElement('span');s.textContent=o.tipo==='outro'?'Uma invenção sua!':`É ${artigo(o.tipo)}!`;t.append(s);const l=r.filter(q=>q.t!==o.tipo&&q.t!=='outro'&&q.p>.015).slice(0,2).map(q=>q.t);if(o.tipo!=='outro')l.push('outro');for(const q of l)t.append(bot(TIPOS[q].nome,()=>{virar(o,q);opcoes(o,r)}));t.hidden=false;trocaAte=tempo+8}
  function dica(){let t='';if(tempo<avisoAte)t=aviso;else if(fase==='superficie')t=lendo?'Medindo a superfície e os objetos':carga||'Aponte para a mesa, a bancada ou o chão e toque nela';
    else if(fase==='desenho'&&!tr.length)t=modo==='ar'&&!M.sup.length?'Mova o celular devagar, mostrando a mesa e a borda':hl&&!semImg?(dono?(nLapis<4?'Lápis ligado. Desenhe com a ponta do indicador e junte os dedos para desligar':''):'Junte indicador e polegar para ligar o lápis, ou desenhe com o dedo na tela'):'Desenhe com o dedo: carrinho, boneco, bicho, avião, bola';
    else if(fase==='desenho'&&tempo-vistaMao<.5&&!dono&&nApaga<2&&nLapis&&nLapis<6)t='Junte os dedos para continuar. Para apagar, acene com 3 dedos sobre o traço';
    else if(fase==='brincar'&&brs.length&&$('troca').hidden&&nDica<9)t=celular?'Ele espera o seu comando: use a alavanca':'Ele espera o seu comando: use a alavanca ou as setas. Espaço faz a ação';
    if(t!==dicaT){dicaT=t;if(fase==='brincar'&&t)setTimeout(()=>nDica=9,9000);$('dica').textContent=t}
    const lp=fase==='desenho'&&tempo-vistaMao<.5&&!!maos.length;if($('chLapis').hidden===lp)$('chLapis').hidden=!lp;if(lp){const q=dono?'Lápis ligado':maos.some(m=>m.ap)?'Apagador':'Lápis desligado';if($('chLapis').textContent!==q){$('chLapis').textContent=q;$('chLapis').dataset.on=!!dono}}
    if(!$('troca').hidden&&tempo>trocaAte)$('troca').hidden=true;
    const p=fase==='desenho'&&tr.length&&!aberto&&!dono?lim((tempo-ultimo)/automatico,0,1):0;$('bPronto').style.backgroundImage=p?`linear-gradient(90deg,#a81713 ${p*100}%,transparent ${p*100}%)`:'';if(p>=1)terminar()}
  let nDica=0;

  // ---------- toque ----------
  const cv=$('risco'),dedos=new Map();
  const pegavel=(x,y,f=1.35)=>{let m=null,md=1e9;for(const o of brs){if(o.fase!=='vivo')continue;const p=tela(o.c.p);if(!p)continue;const z=o.c.p.clone().sub(olho).dot(frente),r=Math.max(26,o.c.R*pMat.elements[5]*H/2/z*f),d=Math.hypot(p[0]-x,p[1]-y);if(d<r&&z<md){md=z;m=o}}return m};
  function agarrar(o,id,x,y){const s=M.apoio(o.c.p.x,o.c.p.y,o.c.p.z),yb=s?s.y:o.c.p.y-o.c.hc,z=(o.c.p.y-olho.y)/raio(x,y).y,p=olho.clone().addScaledVector(raio(x,y),z>0?z:.5);pego={o,id,x,y,sx:x,sy:y,dx:o.c.p.x-p.x,dz:o.c.p.z-p.z,y:o.c.p.y,yb,t:tempo,moveu:false};escolher(o)}
  function levar(x,y){const p=pego,o=p.o;if(!p.moveu&&Math.hypot(x-p.sx,y-p.sy)<9)return;if(!p.moveu){p.moveu=true;o.c.preso=true;o.c.voando=false;o.c.alvo.copy(o.c.p);o.st.chao=false}const r=raio(x,y);let z=(p.y-olho.y)/r.y;if(!(z>0&&z<4))z=lim(o.c.p.clone().sub(olho).dot(frente),.2,3);const q=olho.clone().addScaledVector(r,z);q.x+=p.dx;q.z+=p.dz;const s=M.apoio(q.x,p.yb+.2,q.z);o.c.alvo.set(q.x,Math.max(p.yb,s?s.y:p.yb)+o.c.hc+.05,q.z)}
  function largar(){const o=pego?.o;if(o&&pego.moveu){o.c.preso=false;if(o.c.v.length()>1.4)o.c.v.setLength(1.4);o.caiu=false}else if(o&&tempo-pego.t<.35){som?.toque()}pego=null}
  let zoom=null,gira=null;
  cv.addEventListener('pointerdown',e=>{try{cv.setPointerCapture(e.pointerId)}catch(_){}const x=e.clientX,y=e.clientY;if(!$('menu').hidden){alternarMenu();return}
    if(fase==='superficie')return tocarSuperficie(x,y);if(fase==='desenho')return comecarTraco(e.pointerId,x,y);if(fase!=='brincar')return;dedos.set(e.pointerId,[x,y]);
    if(dedos.size===2&&sel){const[a,b]=[...dedos.values()];if(pego){largar()}gira=null;zoom={d:Math.max(20,Math.hypot(a[0]-b[0],a[1]-b[1])),e:sel.escala};return}
    const o=pegavel(x,y);if(o)agarrar(o,e.pointerId,x,y);else if(modo==='mesa')gira={id:e.pointerId,x,y}});
  cv.addEventListener('pointermove',e=>{const x=e.clientX,y=e.clientY;if(fase==='desenho'){for(const q of e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e])riscar(e.pointerId,q.clientX,q.clientY);return}if(!dedos.has(e.pointerId))return;dedos.set(e.pointerId,[x,y]);
    if(zoom&&dedos.size>1&&sel){const[a,b]=[...dedos.values()];mudarTam(zoom.e*Math.hypot(a[0]-b[0],a[1]-b[1])/zoom.d)}else if(pego?.id===e.pointerId)levar(x,y);else if(gira?.id===e.pointerId){orb.a-=(x-gira.x)*.006;orb.e=lim(orb.e+(y-gira.y)*.005,.12,1.4);gira.x=x;gira.y=y;orbitar()}});
  const solto=e=>{if(fase==='desenho')largarTraco(e.pointerId);dedos.delete(e.pointerId);if(dedos.size<2)zoom=null;if(pego?.id===e.pointerId)largar();if(gira?.id===e.pointerId)gira=null};cv.addEventListener('pointerup',solto);cv.addEventListener('pointercancel',solto);
  cv.addEventListener('wheel',e=>{e.preventDefault();if(fase!=='brincar')return;const o=pegavel(e.clientX,e.clientY);if(o){escolher(o);mudarTam(o.escala*Math.exp(-e.deltaY*.001))}else if(modo==='mesa'){orb.d=lim(orb.d*Math.exp(e.deltaY*.0008),.7,2.6);orbitar()}},{passive:false});
  function mudarTam(e){if(sel?.fase!=='vivo')return;e=lim(e,.5,2.2);if(Math.abs(e-sel.escala)<.01)return;sel.escala=e;assentar(sel);$('tam').value=e*100}
  // alavanca
  const al=$('alav');const mexer=e=>{const r=al.getBoundingClientRect();let x=(e.clientX-r.left)/r.width*2-1,y=-((e.clientY-r.top)/r.height*2-1);x*=1.35;y*=1.35;const m=Math.hypot(x,y);if(m>1){x/=m;y/=m}alav.x=x;alav.y=y;al.firstElementChild.style.transform=`translate(${x*44}px,${-y*44}px)`};
  al.addEventListener('pointerdown',e=>{al.setPointerCapture(e.pointerId);alav.on=true;mexer(e)});al.addEventListener('pointermove',e=>alav.on&&mexer(e));const zera=()=>{alav.on=false;alav.x=alav.y=0;al.firstElementChild.style.transform=''};al.addEventListener('pointerup',zera);al.addEventListener('pointercancel',zera);
  for(const[b,v]of[['bSobe',1],['bDesce',-1]]){$(b).addEventListener('pointerdown',e=>{$(b).setPointerCapture(e.pointerId);sobe=v});for(const n of['pointerup','pointercancel'])$(b).addEventListener(n,()=>sobe=0)}
  addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;const k={w:'ArrowUp',s:'ArrowDown',a:'ArrowLeft',d:'ArrowRight'}[e.key]||e.key;if(fase==='brincar'){if(k.startsWith('Arrow')){teclas.add(k);e.preventDefault()}else if(k===' '&&e.target.tagName!=='BUTTON'){agir(sel);e.preventDefault()}else if(k==='PageUp'||k==='e')sobe=1;else if(k==='PageDown'||k==='q')sobe=-1}else if(fase==='desenho'&&k==='Enter'&&e.target.tagName!=='BUTTON')terminar()});
  addEventListener('keyup',e=>{const k={w:'ArrowUp',s:'ArrowDown',a:'ArrowLeft',d:'ArrowRight'}[e.key]||e.key;teclas.delete(k);if(['PageUp','PageDown','e','q'].includes(k))sobe=0});addEventListener('blur',()=>{teclas.clear();sobe=0});
  $('ui').addEventListener('beforexrselect',e=>e.preventDefault());

  CORES.forEach(([c,n],i)=>{const b=document.createElement('button');b.setAttribute('role','radio');b.setAttribute('aria-label',n);b.setAttribute('aria-checked',!i);if(c)b.style.setProperty('--c',c);else b.className='auto';b.onclick=()=>{cor=c;if(plano)plano.cor=c||'#ffc21a';[...$('cores').children].forEach(q=>q.setAttribute('aria-checked',q===b))};$('cores').append(b)});
  function alternarMenu(){const m=$('menu');m.hidden=!m.hidden;$('bMenu').setAttribute('aria-expanded',!m.hidden);$('bSup').hidden=modo!=='camera';$('lInc').hidden=modo!=='camera'||!!gq;$('lTam').hidden=$('bApaga').hidden=!sel}
  $('bMenu').onclick=alternarMenu;$('bNovo').onclick=()=>irPara('desenho');$('bVolta').onclick=()=>irPara('brincar');$('bPronto').onclick=()=>tr.length?terminar():avisar('Desenhe primeiro. Pode ser um carrinho',2.5);$('bDesfaz').onclick=()=>{aberto=null;tr.pop();ultimo=tempo+1.5;if(!tr.length)plano=null};
  $('bAcao').onclick=()=>agir(sel);$('bSo').onclick=()=>{if(sel){sel.sozinho=!sel.sozinho;botoes()}};$('bBorda').onclick=()=>{evita=!evita;$('bBorda').setAttribute('aria-pressed',evita);$('bBorda').textContent=evita?'Sozinho, desvia da borda':'Sozinho, pode cair da borda'};
  $('bTraz').onclick=()=>{brs.forEach(trazer);alternarMenu()};$('bApaga').onclick=()=>{if(sel){som?.apaga();remover(sel)}alternarMenu();if(!brs.length)irPara('desenho')};$('bLimpa').onclick=()=>{som?.apaga();[...brs].forEach(remover);irPara('desenho')};$('bSup').onclick=()=>irPara('superficie');
  $('bSom').onclick=()=>{mudo=!mudo;$('bSom').setAttribute('aria-pressed',!mudo);$('bSom').textContent=mudo?'Som desligado':'Som ligado';som?.mestre.gain.setTargetAtTime(mudo?0:.7,ac.currentTime,.03)};$('tam').oninput=e=>mudarTam(e.target.value/100);$('inc').oninput=e=>{incl=+e.target.value;if(semente)reler()};
  function ligarSom(){const C=window.AudioContext||window.webkitAudioContext;if(!C||ac){ac?.resume();return}ac=new C();som=criarSom(ac);ac.resume()}

  // ---------- mãos ----------
  let hl=null,maoFalhou=false,carga='',maos=[],vistaMao=0;
  async function abrirMaos(){try{const{M:T,fs}=await abrirVisao(),op=d=>({baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',delegate:d},runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.5,minHandPresenceConfidence:.5,minTrackingConfidence:.5});
      try{hl=await T.HandLandmarker.createFromOptions(fs,op('GPU'))}catch(e){hl=await T.HandLandmarker.createFromOptions(fs,op('CPU'))}}catch(e){hl=null;maoFalhou=true}}
  let relMP=0,mundoMP=null;function detectar(img){relMP=Math.max(relMP+1,performance.now());try{const q=hl.detectForVideo(img,relMP);mundoMP=q.worldLandmarks;return q.landmarks||[]}catch(e){mundoMP=null;return[]}}
  // o que a pessoa informou no preparo fica só neste aparelho
  let perfil={};try{perfil=JSON.parse(localStorage.getItem('brinquedo-perfil'))||{}}catch(e){}const guardar=()=>{try{localStorage.setItem('brinquedo-perfil',JSON.stringify(perfil))}catch(e){}};
  const gancho={...PADRAO,...(perfil.fecha&&perfil.abre?{fecha:perfil.fecha,abre:perfil.abre}:{})};
  // lm: pontos de 0 a 1; paraTela leva o ponto da imagem à tela. Uma mão que some por instantes volta com o lápis como estava
  let sumidas=[],dono=null,alvoAp=[];
  function lerMaos(L,paraTela,razao,mundo){const ant=[...maos,...sumidas].filter(a=>tempo-a.t<.5),usadas=new Set();maos=L.map((lm,i)=>{const p=lm.map(q=>paraTela(q.x,q.y)),un=palma(p),f=forma(lm,mundo?.[i],razao);let v=null,vd=Math.max(W*.22,un*1.5);
      for(const a of ant){if(usadas.has(a))continue;const d=Math.hypot(a.p[9][0]-p[9][0],a.p[9][1]-p[9][1]);if(d<vd){vd=d;v=a}}if(!v&&L.length===1&&dono){v=ant.find(a=>a.lapis===dono);if(v)v={...v,orig:v,filtro:null}}// a única mão à vista pulou longe: é a mesma que segurava o lápis
      if(v)usadas.add(v.orig||v);
      const m={f,un,t:tempo,filtro:v?.filtro||new Filtro(),lapis:v?.lapis||new Lapis(gancho),aceno:v?.aceno||new Aceno(),wp:v?.wp,tw:v?.tw,garra:v?.garra};m.p=m.filtro.passo(p,tempo,un);m.pinca=f.r<gancho.fecha&&f.firme||!!v?.garra&&f.r<gancho.abre;return m});
    sumidas=ant.filter(a=>!usadas.has(a));if(maos.length)vistaMao=tempo;gestos()}
  const tremer=ms=>{try{navigator.vibrate?.(ms)}catch(e){}};
  function soltarLapis(corte){if(aberto?.id==='dedo'){if(corte!=null)recuar(corte);largarTraco('dedo')}}
  function gestos(){alvoAp=[];
    if(fase==='preparo')return passoMao();
    if(fase==='desenho'){if(dono&&!dono.on)dono=null;if(dono&&![...maos,...sumidas].some(m=>m.lapis===dono)){dono.zera();dono=null;soltarLapis()}for(const m of maos){const[x,y]=m.p[8];if(dono&&dono!==m.lapis)continue;const o=m.lapis.passo(m.f,[x,y],m.un,tempo);
        if(o.liga){dono=m.lapis;ultimo=tempo;som?.lapis(true);tremer(25);nLapis++}
        if(o.desliga){dono=null;soltarLapis(o.corte);ultimo=tempo;som?.lapis(false);tremer(15)}
        if(o.levanta)soltarLapis();if(o.risca){if(aberto&&aberto.id!=='dedo')continue;aberto?riscar('dedo',x,y):comecarTraco('dedo',x,y)}
        if(m.f.tres&&!m.lapis.on){ultimo=Math.max(ultimo,tempo-1);const c=[8,12,16].reduce((a,i)=>[a[0]+m.p[i][0]/3,a[1]+m.p[i][1]/3],[0,0]),raioAp=m.un*.42;m.ap=[c,raioAp];const v=m.aceno.passo(c,m.un,tempo);alvoAp.push(...tocados(m.aceno.h.map(q=>q[1]),raioAp));if(v)apagarTracos(tocados(v,raioAp))}}}
    else if(dono){dono.zera();dono=null}
    M.maos=[];if(fase!=='brincar'){return}
    for(const m of maos){const[x,y]=[(m.p[4][0]+m.p[8][0])/2,(m.p[4][1]+m.p[8][1])/2];if(m.pinca){if(!m.garra){const o=pegavel(x,y,1.1);m.garra=true;if(o&&!pego)agarrar(o,'dedo',x,y)}if(pego?.id==='dedo')levar(x,y)}else{if(m.garra&&pego?.id==='dedo')largar();m.garra=false}
      if(m.garra)continue;const s=M.sup.find(q=>!q.infinita)||M.sup[0];if(!s)continue;const yb=s.y+.03,wp={};for(const i of[4,8,12,16,20,6,10,14,18]){const r=raio(...m.p[i]);if(r.y>-.05)continue;const z=(yb-olho.y)/r.y;if(z<.05||z>3)continue;const p=olho.clone().addScaledVector(r,z),a=m.wp?.[i],dt=Math.max(.02,tempo-(m.tw||0));wp[i]=p;const v=a&&dt<.3?p.clone().sub(a).multiplyScalar(1/dt):V();if(v.length()>1.5)v.setLength(1.5);M.maos.push({p,v,r:.013})}m.wp=wp;m.tw=tempo}
    if(!maos.some(m=>m.pinca)&&pego?.id==='dedo')largar()}
  // traços que o caminho dos dedos alcança
  function tocados(cam_,R){return tr.filter(t=>t!==aberto&&t.l.some(q=>{const a=tela(q);return a&&cam_.some(c=>Math.hypot(c[0]-a[0],c[1]-a[1])<R)}))}
  function apagarTracos(l){if(!l.length)return;tr=tr.filter(t=>!l.includes(t));alvoAp=[];ultimo=tempo+1.5;nApaga++;som?.apaga();tremer(30);if(!tr.length)plano=null}
  let nLapis=0,nApaga=0;
  function desenharMaos(){if(tempo-vistaMao>.5){if(maos.length||sumidas.length||dono){maos=[];sumidas=[];M.maos=[];alvoAp=[];if(dono){dono=null;soltarLapis();if(fase==='desenho')avisar('Perdi a sua mão de vista. Junte os dedos para ligar o lápis de novo',3)}if(pego?.id==='dedo')largar()}return}
    const bola=(x,y,r,c)=>{c2.fillStyle=c;c2.beginPath();c2.arc(x,y,r,0,7);c2.fill();c2.stroke()};
    for(const m of maos){const[x,y]=m.p[8];c2.lineWidth=3;c2.strokeStyle='#1f2140';if(fase==='preparo'){esqueleto(c2,m.p,m.un*.05);continue}
      if(fase==='desenho'){if(m.ap){c2.globalAlpha=.3;bola(...m.ap[0],m.ap[1],'#fffaf0');c2.globalAlpha=1;continue}if(dono&&dono!==m.lapis)continue;
        if(m.lapis.on){bola(x,y,11,plano?.cor||cor||'#ffc21a');bola(x,y,3,'#1f2140')}else{const k=lim((m.f.r-gancho.fecha)/(1-gancho.fecha),0,1),[a,b]=m.p[4];c2.globalAlpha=.75;c2.setLineDash([5,6]);c2.beginPath();c2.moveTo(a,b);c2.lineTo(x,y);c2.stroke();c2.setLineDash([]);c2.globalAlpha=1;bola(a,b,6,'#fffaf0');bola(x,y,8+(1-k)*3,'#fffaf0')}continue}
      bola(x,y,8,m.garra?'#e5322d':'rgba(255,250,240,.75)');for(const i of[4,12,16,20])bola(...m.p[i],5,m.garra?'#e5322d':'rgba(255,250,240,.75)')}}
  function esqueleto(c,p,e){c.lineCap='round';for(const[k,w]of[['#1f2140',e*2.4],['#ffc21a',e]]){c.strokeStyle=k;c.lineWidth=w;c.beginPath();for(const[a,b]of OSSOS){c.moveTo(...p[a]);c.lineTo(...p[b])}c.stroke()}c.fillStyle='#e5322d';for(const i of[4,8,12,16,20]){c.beginPath();c.arc(...p[i],e*1.5,0,7);c.fill()}}

  // ---------- preparo opcional: altura, mãos e ambiente ----------
  let etapa='',preparando=false,pose=0,segura=0,medidasMao=[],tEtapa=0,abertaR=0,antesMao=0;
  const POSES=[['aberta','Abra a mão na frente da câmera',f=>f.aberta&&f.r>.6],['gancho','Junte o indicador e o polegar',f=>f.r<.46&&f.firme],['tres','Mostre três dedos',f=>f.tres]];
  function irEtapa(e){etapa=e;avisoAte=0;$('preBarra').style.width=0;tEtapa=tempo;segura=0;if(fase!=='preparo')irPara('preparo');const n={altura:1,maos:2,ambiente:3}[e];$('preN').textContent=`${n} de 3`;$('fAlt').hidden=e!=='altura';$('preMao').hidden=e!=='maos';$('bPula').hidden=e==='altura';$('bPula').textContent=e==='maos'?'Pular as mãos':'Refazer';$('bSegue').hidden=e==='maos';$('bSegue').disabled=false;
    if(e==='altura'){$('preT').textContent='Qual é a sua altura?';$('preD').textContent='Serve para calcular o tamanho dos brinquedos na câmera comum. Pode deixar em branco.';$('bSegue').textContent=usaAR?'Continuar':'Continuar e ligar a câmera'}
    if(e==='maos'){pose=0;medidasMao=[];mostrarPose()}
    if(e==='ambiente'){$('preT').textContent='O seu ambiente';$('bSegue').textContent='Começar'}}
  function mostrarPose(){segura=0;medidasMao=[];tEtapa=tempo;$('preT').textContent=POSES[pose][1];const c=$('preMao'),x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);const e=c.height*.44;esqueleto(x,boneco(POSES[pose][0]).map(([a,b])=>[c.width*.54+a*e,c.height*.94-b*e]),c.height*.032);textoMao()}
  function textoMao(){const t=segura>0?'Isso. Segure assim':!hl?(maoFalhou?'O leitor de mãos não abriu neste aparelho. Dá para desenhar com o dedo na tela.':'Carregando o leitor de mãos'):semImg?'Este navegador não entrega a imagem da câmera aqui. Dá para desenhar com o dedo na tela.':tempo-tEtapa>9?'Não estou conseguindo ler. Afaste a mão até uns 40 cm e procure mais luz.':['Mantenha a mão a uns 40 cm do celular.','Como um gancho. É assim que o lápis liga e desliga.','Com três dedos, acene sobre um traço para apagar.'][pose];if($('preD').textContent!==t)$('preD').textContent=t;$('preBarra').style.width=Math.min(100,segura/.7*100)+'%';if(!hl&&maoFalhou||semImg)$('bPula').textContent='Continuar'}
  function passoMao(){if(etapa!=='maos')return;const m=maos.find(q=>POSES[pose][2](q.f)),dt=Math.min(.2,tempo-antesMao);antesMao=tempo;if(!m){segura=Math.max(0,segura-dt*2);return}segura+=dt;medidasMao.push(m.f.r);if(segura<.7)return;
    const r=medidasMao.sort((a,b)=>a-b)[medidasMao.length>>1];som?.lapis(true);tremer(25);if(pose===0)abertaR=r;if(pose===1){Object.assign(gancho,ajustar(abertaR,r));perfil.fecha=gancho.fecha;perfil.abre=gancho.abre;guardar()}if(++pose<3)mostrarPose();else fimMaos()}
  function fimMaos(){if(modo==='camera'){irPara('superficie');avisar('Agora aponte para a mesa ou o chão e toque nele',4)}else irEtapa('ambiente')}
  // quanto da superfície já é conhecido, e quantos objetos há em cima
  function resumo(){const L=M.sup.filter(s=>!s.infinita);let m=null,a=0;for(const s of L){let n=0;for(const e of s.est)if(e)n++;if(n*s.c*s.c>a){a=n*s.c*s.c;m=s}}if(!m)return null;const v=new Uint8Array(m.est.length);let ob=0;for(let k0=0;k0<v.length;k0++){if(v[k0]||m.est[k0]!==2)continue;const f=[k0];v[k0]=1;let n=0;while(f.length){const k=f.pop(),i=k%m.n;n++;for(const[q,ok]of[[k-1,i>0],[k+1,i<m.n-1],[k-m.n,k>=m.n],[k+m.n,k<v.length-m.n]])if(ok&&!v[q]&&m.est[q]===2){v[q]=1;f.push(q)}}if(n*m.c*m.c>.0006)ob++}return{a,ob}}
  let tRes=0;function passoPreparo(dt){if(fase!=='preparo')return;if(etapa==='maos')textoMao();if(etapa==='ambiente'&&(tRes-=dt)<0){tRes=.5;const q=resumo(),chao=modo==='ar'?lugar?.eChao&&!q:eChao,ob=q?q.ob===0?'nenhum objeto em cima':q.ob===1?'1 objeto em cima':`${q.ob} objetos em cima`:'';
      const t=chao&&!q?'Achei o chão. Mostre também a mesa, se for brincar nela.':!q?'Mova o celular devagar, mostrando a mesa inteira e as bordas.':`${chao?'Chão':'Superfície'} de ${modo==='ar'?'':'cerca de '}${q.a.toFixed(q.a<.1?2:1).replace('.',',')} m² e ${ob}. ${modo==='ar'?'Continue mostrando as bordas para eu conhecer mais.':'O contorno amarelo é a borda.'}`;if($('preD').textContent!==t)$('preD').textContent=t;$('bSegue').disabled=!M.sup.length}}
  function comecarPreparo(){demo=null;limparTudo();$('alt').value=perfil.altura||'';for(const q of document.querySelectorAll('[name=jeito]'))q.checked=q.value===(perfil.jeito||'sentado');irEtapa('altura')}
  $('bPreparar').onclick=()=>{ligarSom();comecarPreparo()};
  $('fAlt').onsubmit=e=>{e.preventDefault();$('bSegue').click()};
  $('bSegue').onclick=async()=>{if(etapa==='altura'){let a=parseFloat($('alt').value.replace(',','.'));if(a&&a<3)a*=100;if($('alt').value.trim()&&!(a>=80&&a<=230)){$('preD').textContent='Confira a altura. Exemplo: 170, em centímetros.';$('alt').focus();return}
      perfil.altura=a?Math.round(a):undefined;perfil.jeito=document.querySelector('[name=jeito]:checked').value;guardar();preparando=true;$('bSegue').disabled=true;$('preD').textContent='Abrindo a câmera';await $('bAbrir').onclick();preparando=false;if(modo==='mesa')irPara('abertura')}
    else{etapa='';irPara(brs.length?'brincar':'desenho')}};
  $('bPula').onclick=()=>{if(etapa==='maos')fimMaos();else if(modo==='camera')irPara('superficie');else{lugar?.planos.clear();lugar&&(lugar.sup=[],lugar.sujo=false);porSup([]);tRes=0}};

  // ---------- câmera comum ----------
  const vid=$('vid'),GR=160;let espelho=false,fluxo=null,incl=35,gq=null,prof=null,profOk=false,lendo=false,semente=null,supCam=null,eChao=false,ultimoV=-1,focal=1;
  // celular na altura do peito: em pé, 78% da altura da pessoa; sentado, 26% dela acima do tampo
  const alturaCam=()=>{const h=perfil.altura/100;return!h?eChao?1.25:.45:eChao?h*(perfil.jeito==='pe'?.78:.62):perfil.jeito==='pe'?lim(h*.78-.75,.25,.9):h*.26};
  function quadroVid(){const vw=vid.videoWidth||16,vh=vid.videoHeight||9,e=Math.max(W/vw,H/vh);return{vw,vh,e,x0:(W-vw*e)/2,y0:(H-vh*e)/2}}
  function lente(){const q=quadroVid();focal=q.e*Math.max(q.vw,q.vh)/2/Math.tan(32*RAD);cam.fov=2*Math.atan(H/2/focal)/RAD;cam.clearViewOffset();cam.updateProjectionMatrix()}
  const uvDe=(x,y)=>{const q=quadroVid(),u=(x-q.x0)/(q.vw*q.e);return[espelho?1-u:u,(y-q.y0)/(q.vh*q.e)]},telaDe=(u,v)=>{const q=quadroVid();if(espelho)u=1-u;return[q.x0+u*q.vw*q.e,q.y0+v*q.vh*q.e]};
  async function abrirCam(){fluxo?.getTracks().forEach(t=>t.stop());fluxo=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1280},height:{ideal:720}},audio:false});vid.srcObject=fluxo;vid.hidden=false;await vid.play();const f=fluxo.getVideoTracks()[0].getSettings().facingMode;espelho=f?f==='user':!celular;vid.classList.toggle('espelho',espelho)}
  vid.addEventListener('resize',()=>modo==='camera'&&lente());
  function abrirProf(){if(prof)return;prof=new Worker(new URL('./olho3d.js',import.meta.url),{type:'module'});carga='Baixando o medidor de profundidade (27 MB, só na primeira vez)';prof.onerror=()=>falhou();prof.onmessage=({data:d})=>{if(d.carga!=null)carga=`Baixando o medidor de profundidade: ${Math.round(d.carga*100)}% de 27 MB`;else if(d.pronto){profOk=true;carga=''}else if(d.erro&&d.id==null)falhou();else if(d.id!=null)esperas.get(d.id)?.(d)}}
  let semProf=false;function falhou(){semProf=true;carga='';for(const f of esperas.values())f({erro:1})}
  const esperas=new Map();let nId=0;const olhoC=document.createElement('canvas');
  function medirProf(){const vw=vid.videoWidth,vh=vid.videoHeight,e=(celular?294:364)/Math.max(vw,vh),w=Math.max(14,Math.round(vw*e/14)*14),h=Math.max(14,Math.round(vh*e/14)*14);olhoC.width=w;olhoC.height=h;const x=olhoC.getContext('2d',{willReadFrequently:true});x.drawImage(vid,0,0,w,h);const px=x.getImageData(0,0,w,h).data,id=++nId;return new Promise(r=>{esperas.set(id,d=>{esperas.delete(id);r(d.m||null)});setTimeout(()=>esperas.get(id)?.({}),30000);prof.postMessage({id,w,h,px},[px.buffer])})}
  // guarda a pose da câmera do instante da foto, porque a medida demora
  async function ler(x,y,novo){if(lendo)return false;if(!profOk&&!semProf){avisar(carga||'Só um instante',2);return false}lendo=true;try{
      const P=olho.clone(),Q=qOlho.clone(),pi=pInv.clone(),pr=pMat.clone(),fr=frente.clone(),vi=vInv.clone(),m=semProf?null:await medirProf();if(modo!=='camera')return false;
      const rai=(u,v)=>{const[a,b]=telaDe(u,v),d=V(a/W*2-1,1-b/H*2,.5).applyMatrix4(pi).applyQuaternion(Q);return d.multiplyScalar(1/d.dot(fr))},onde=(a,b,c)=>{const p=V(a,b,c).applyMatrix4(vi);if(p.z>-.03)return null;p.applyMatrix4(pr);return uvDe((p.x+1)/2*W,(1-p.y)/2*H)};
      const[u,v]=uvDe(x,y),d=rai(u,v);if(d.y>-.06){avisar('Aponte a câmera mais para baixo e toque de novo');return false}const z=-P.y/d.y,s=novo?new Superficie(0,GR,eChao?.022:.0125,P.x+d.x*z,P.z+d.z*z):Object.assign(new Superficie(0,GR,supCam.c),{x0:supCam.x0,z0:supCam.z0});let r=null;
      if(m)r=lerCena(m,u,v,rai,onde,P,0,s,{chao:eChao,antes:novo?null:supCam});
      if(!r){if(!novo)return false;if(m){avisar('Não achei uma superfície plana aí. Toque em outro ponto dela');return false}s.est.fill(1);s.pronta();r={sup:s,desce:.75};avisar('Sem o medidor de profundidade, a borda não é detectada',5)}
      supCam=r.sup;semente=V(P.x+d.x*z,0,P.z+d.z*z);const f=new Superficie(-(novo?r.desce:M.sup[1]?-M.sup[1].y:r.desce),2,.02);f.infinita=true;f.pronta();refletir();porSup(eChao?[supCam]:[supCam,f]);mostraSup=novo?2.6:1.2;ultRef=null;return true}finally{lendo=false}}
  // a imagem da câmera, espalhada em volta, vira o que a pintura e o metal refletem; a cor média dela tinge a luz
  let salaR=null;const cvS=document.createElement('canvas');cvS.width=256;cvS.height=128;const xS=cvS.getContext('2d',{willReadFrequently:true}),txS=new THREE.CanvasTexture(cvS);txS.colorSpace=THREE.SRGBColorSpace;
  const sala=new THREE.Scene();{sala.add(new THREE.Mesh(new THREE.SphereGeometry(10,32,16),new THREE.MeshBasicMaterial({map:txS,side:THREE.BackSide})));for(const[x,z,l,f]of[[-3,3,3.2,9],[4,-1,2.4,5],[0,-5,2,4]]){const p=new THREE.Mesh(new THREE.PlaneGeometry(l,l*.6),new THREE.MeshBasicMaterial({color:new THREE.Color(f,f,f*.96),side:THREE.DoubleSide}));p.position.set(x,6,z);p.lookAt(0,0,0);sala.add(p)}}
  function refletir(){if(vid.readyState<2)return;try{for(let i=0;i<4;i++){xS.save();xS.translate(i*64+(i&1?64:0),0);xS.scale(i&1?-1:1,1);xS.drawImage(vid,0,14,64,114);xS.restore()}xS.drawImage(cvS,0,14,256,8,0,0,256,14);
      const d=xS.getImageData(0,0,256,128).data;let R=0,G_=0,B=0;for(let i=0;i<d.length;i+=16){R+=d[i];G_+=d[i+1];B+=d[i+2]}const m=Math.max(R,G_,B,1),lum=Math.pow((R+G_+B)/3/(d.length/16)/255,2.2);sala.children[0].material.color.setScalar(Math.min(1,.22/Math.max(lum,.01)));luz.color.setRGB(mix(1,R/m,.5),mix(.95,G_/m,.5),mix(.87,B/m,.5));
      txS.needsUpdate=true;const a=salaR;salaR=pm.fromScene(sala,.02);cena.environment=salaR.texture;a?.dispose()}catch(e){}}
  function semReflexo(){cena.environment=estudio.texture;luz.color.set('#fff3df')}
  let mostraSup=0,ultRef=null,ultCz=null,tMon=0;
  async function tocarSuperficie(x,y){if(await ler(x,y,true)){som?.toque();const t=$('troca');if(etapa==='ambiente'||etapa==='maos')irEtapa('ambiente');else irPara(brs.length?'brincar':'desenho');t.innerHTML='';const s=document.createElement('span');s.textContent=eChao?'Marcado como chão':'Marcada como mesa';t.append(s,bot(eChao?'É mesa':'É o chão',async()=>{eChao=!eChao;for(const o of[...brs])remover(o);posCam.set(0,alturaCam(),0);cam.position.copy(posCam);cam.updateMatrixWorld();lerOlho(cam);t.hidden=true;await ler(x,y,true)}));t.hidden=false;trocaAte=tempo+7}}
  async function reler(){if(!semente||lendo||modo!=='camera')return;const p=tela(semente);if(p&&p[0]>0&&p[0]<W&&p[1]>0&&p[1]<H)await ler(p[0],p[1],false)}
  // vigia a cena: se algo mudou e a imagem voltou a ficar parada, mede de novo
  const mini=document.createElement('canvas');mini.width=48;mini.height=36;const mx=mini.getContext('2d',{willReadFrequently:true});let claro=.5;
  function vigiar(dt){tMon+=dt;if(tMon<.5||vid.readyState<2)return;tMon=0;mx.drawImage(vid,0,0,48,36);const d=mx.getImageData(0,0,48,36).data,g=new Float32Array(48*36);let s=0;for(let i=0;i<g.length;i++){g[i]=d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11;s+=g[i]}s/=g.length;claro=mix(claro,s/255,.3);
    const dif=(a,b)=>{let n=0;for(let i=0;i<a.length;i++)if(Math.abs(a[i]-b[i])>20)n++;return n/a.length};if(ultCz&&supCam&&!lendo&&fase!=='superficie'){const par=dif(g,ultCz);if(!ultRef)ultRef=g;else if(par<.015&&dif(g,ultRef)>.03&&tempo-vistaMao>.8){ultRef=g;reler()}}ultCz=g}
  // giroscópio dá a direção; o reconhecimento visual do universo/ corrige o deslocamento
  const eu=new THREE.Euler(),deita=new THREE.Quaternion(-Math.SQRT1_2,0,0,Math.SQRT1_2),qz=new THREE.Quaternion(),EZ=V(0,0,1),posCam=V(0,.45,0),posAlvo=V(0,.45,0);
  function girou(e){if(e.alpha==null||e.beta==null||!celular)return;eu.set(e.beta*RAD,e.alpha*RAD,-e.gamma*RAD,'YXZ');gq=(gq||new THREE.Quaternion()).setFromEuler(eu).multiply(deita).multiply(qz.setFromAxisAngle(EZ,-(screen.orientation?.angle||0)*RAD))}
  function ligarGiro(){const D=window.DeviceOrientationEvent;if(!D)return;const l=()=>addEventListener('deviceorientation',girou);D.requestPermission?D.requestPermission().then(r=>r==='granted'&&l()).catch(()=>{}):l()}
  const anc=new Ancora(),ca=document.createElement('canvas'),cx=ca.getContext('2d',{willReadFrequently:true});let ref=null,gq0=null,gp0=NADA,tAnc=0;
  function acompanhar(dt){// só com o celular na mão; notebook parado não precisa
    if(!gq||!semente||(tAnc+=dt)<.07||vid.readyState<2)return;tAnc=0;const vw=vid.videoWidth,vh=vid.videoHeight,w=vw>=vh?256:Math.round(256*vw/vh),h=vw>=vh?Math.round(256*vh/vw):256,q=quadroVid(),k=w/(vw*q.e),im=(x,y)=>[(x-q.x0)*k,(y-q.y0)*k];if(ca.width!==w||ca.height!==h){ca.width=w;ca.height=h;anc.zerar();ref=null}
    cx.drawImage(vid,0,0,w,h);const d=cx.getImageData(0,0,w,h).data,g=new Uint8Array(w*h);for(let i=0;i<g.length;i++)g[i]=(d[i*4]*77+d[i*4+1]*150+d[i*4+2]*29)>>8;
    let prev=null;if(gq0){const f=focal*k,rel=gq.clone().invert().multiply(gq0),vai=(x,y)=>{const a=V(x-w/2,-(y-h/2),-f).applyQuaternion(rel);return a.z>-f*.15?null:[-a.x*f/a.z+w/2,a.y*f/a.z+h/2]},a=vai(w/2-40,h/2),b=vai(w/2+40,h/2);if(a&&b){const T={a:(b[0]-a[0])/80,b:(b[1]-a[1])/80,x:0,y:0},n=Math.hypot(T.a,T.b)||1;T.a/=n;T.b/=n;const[ux,uy]=aplicar(T,w/2,h/2);T.x=(a[0]+b[0])/2-ux;T.y=(a[1]+b[1])/2-uy;prev=compor(T,gp0)}}
    const fora=maos.map(m=>{const X=m.p.map(p=>im(...p));return[Math.min(...X.map(p=>p[0]))-14,Math.min(...X.map(p=>p[1]))-14,Math.max(...X.map(p=>p[0]))+14,Math.max(...X.map(p=>p[1]))+14]});
    const e=anc.quadro(g,w,h,fora,prev);gq0=gq.clone();gp0=anc.pose;if(!ref){if(e!=='firme')return;const p=tela(semente);if(!p)return;ref={l:aplicar(inversa(anc.pose),...im(...p)),e:escala(anc.pose),d:semente.distanceTo(olho)};return}
    if(e!=='firme')return;// põe a câmera onde o ponto tocado cai no lugar certo da imagem
    const[ix,iy]=aplicar(anc.pose,...ref.l),sx=ix/k+q.x0,sy=iy/k+q.y0,r=V((sx-W/2)/focal,-(sy-H/2)/focal,-1).normalize().applyQuaternion(gq);if(r.y>-.05)return;const dist=lim(ref.d*ref.e/escala(anc.pose),.12,4);posAlvo.copy(semente).addScaledVector(r,-dist);if(posAlvo.y<.06)posAlvo.y=.06}
  function poseCam(dt){if(gq)cam.quaternion.copy(gq);else cam.quaternion.setFromAxisAngle(V(1,0,0),-incl*RAD);if(ref){const d=posCam.distanceTo(posAlvo);posCam.lerp(posAlvo,d>.6?1:1-Math.exp(-dt*(7+d*60)))}cam.position.copy(posCam)}

  // ---------- realidade aumentada (Chrome no Android) ----------
  let semCam=0,xr=null,refXR=null,fonteHit=null,ligacao=null,semImg=false,tProf=0,tRef=0,tMao=0,alvoImg=null,quadroImg=null,camImg=null;
  const temAR=navigator.xr?.isSessionSupported?.('immersive-ar').catch(()=>false)||Promise.resolve(false);
  async function abrirAR(){xr=await navigator.xr.requestSession('immersive-ar',{requiredFeatures:['hit-test','dom-overlay'],optionalFeatures:['plane-detection','depth-sensing','camera-access','local-floor'],domOverlay:{root:$('ui')},depthSensing:{usagePreference:['cpu-optimized'],dataFormatPreference:['luminance-alpha','float32']}});
    rd.xr.enabled=true;rd.xr.setReferenceSpaceType('local');await rd.xr.setSession(xr);lugar=new LugarAR();semImg=false;semCam=0;xr.addEventListener('end',()=>{xr=null;fonteHit=null;ligacao=null;lugar=null;rd.xr.enabled=false;$('ui').classList.remove('ar');voltar()});
    const v=await xr.requestReferenceSpace('viewer');fonteHit=await xr.requestHitTestSource({space:v}).catch(()=>null)}
  function passoAR(f,agora,dt){refXR=rd.xr.getReferenceSpace();const p=f.getViewerPose(refXR);if(!p)return;const view=p.views[0];lugar.lerPlanos(f,refXR);
    if(!lugar.temPlanos&&fonteHit)for(const h of f.getHitTestResults(fonteHit).slice(0,1)){const q=h.getPose(refXR);if(q&&q.transform.matrix[5]>.9){const t=q.transform.position;lugar.semear(t.x,t.y,t.z)}}
    if((tProf+=dt)>.16&&f.getDepthInformation){tProf=0;try{lugar.lerProfundidade(f.getDepthInformation(view),view,agora)}catch(e){}}
    if(lugar.sujo&&(tRef+=dt)>.4){tRef=0;const antes=M.sup;lugar.refazer(olho);if(antes.length!==lugar.sup.length||antes.some((s,i)=>s!==lugar.sup[i])){porSup(lugar.sup);if(!antes.length&&lugar.sup.length)mostraSup=3}else vistas.forEach(v=>v.refazer())}
    // o dedo no ar depende de o navegador liberar a imagem da câmera; o toque na tela funciona sempre
    if(hl&&!view.camera&&(semCam+=dt)>3)semImg=true;if(hl&&!semImg&&view.camera&&(tMao+=dt)>.066){tMao=0;try{const i=imagemXR(view);if(i)lerMaos(detectar(i),(u,v)=>[u*W,v*H],i.width/i.height,mundoMP)}catch(e){semImg=true}}}
  function imagemXR(view){const gl=rd.getContext();ligacao=ligacao||new XRWebGLBinding(xr,gl);const t=ligacao.getCameraImage(view.camera);if(!t)return null;const w=view.camera.width>=view.camera.height?320:Math.round(320*view.camera.width/view.camera.height),h=Math.round(w*view.camera.height/view.camera.width);
    if(!alvoImg||alvoImg.width!==w){alvoImg=new THREE.WebGLRenderTarget(w,h);const tx=new THREE.Texture();quadroImg={tx,s:new THREE.Scene(),c:new THREE.OrthographicCamera(-1,1,1,-1,0,1),px:new Uint8Array(w*h*4),im:new ImageData(w,h)};quadroImg.s.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:{t:{value:tx}},vertexShader:'varying vec2 v;void main(){v=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 v;uniform sampler2D t;void main(){gl_FragColor=texture2D(t,v);}',depthTest:false})))}
    const q=quadroImg,pr=rd.properties.get(q.tx);pr.__webglTexture=t;pr.__webglInit=true;const a=rd.getRenderTarget(),e=rd.xr.enabled,sa=rd.shadowMap.autoUpdate;rd.xr.enabled=false;rd.shadowMap.autoUpdate=false;rd.setRenderTarget(alvoImg);rd.render(q.s,q.c);rd.readRenderTargetPixels(alvoImg,0,0,w,h,q.px);rd.setRenderTarget(a);rd.xr.enabled=e;rd.shadowMap.autoUpdate=sa;q.im.data.set(q.px);return q.im}

  // ---------- entrar e sair ----------
  function limparTudo(){for(const o of[...brs])remover(o);limparTraco()}
  function entrar(m){limparTudo();semReflexo();demo=null;modo=m;casa.visible=m==='mesa';vid.hidden=m!=='camera';$('ui').classList.toggle('ar',m==='ar');document.body.style.background=m==='ar'?'transparent':'';if(m==='mesa')porSup(supMesa());else porSup([]);preparando?irEtapa('maos'):irPara(m==='camera'?'superficie':'desenho');medidas();navigator.wakeLock?.request('screen').catch(()=>{});hl||m!=='mesa'&&abrirMaos()}
  function voltar(){if(xr){xr.end();return}semReflexo();fluxo?.getTracks().forEach(t=>t.stop());fluxo=null;semente=supCam=ref=null;maos=[];sumidas=[];dono=null;etapa='';M.maos=[];limparTudo();modo='mesa';casa.visible=true;vid.hidden=true;document.body.style.background='';porSup(supMesa());irPara('abertura');medidas();iniciarDemo()}
  const erroCam=e=>e.name==='NotAllowedError'?'A câmera está bloqueada. Libere a permissão no cadeado ao lado do endereço e tente de novo, ou brinque na mesa virtual.':e.name==='NotFoundError'?'Não encontrei uma câmera neste aparelho. Dá para brincar na mesa virtual.':e.name==='Sem'?'O navegador só libera a câmera em endereço https. Abra pelo link do app, ou brinque na mesa virtual.':'A câmera não abriu. Feche outros programas que a estejam usando e tente de novo.';
  async function comum(){ligarSom();ligarGiro();const b=$('bAbrir');b.disabled=$('bCam').disabled=true;$('aviso').textContent='Abrindo a câmera';try{if(!navigator.mediaDevices?.getUserMedia)throw{name:'Sem'};await abrirCam();eChao=false;posCam.set(0,alturaCam(),0);ref=null;anc.zerar();entrar('camera');abrirProf();$('aviso').textContent=AVISO}catch(e){$('aviso').textContent=erroCam(e)}finally{b.disabled=$('bCam').disabled=false}}
  const AVISO=$('aviso').textContent;let usaAR=false;temAR.then(s=>{usaAR=!!s;if(s){$('bAbrir').textContent='Brincar no lugar real';$('bCam').hidden=false}});
  $('bAbrir').onclick=async()=>{if(!usaAR)return comum();ligarSom();$('bAbrir').disabled=true;try{await abrirAR();entrar('ar');$('aviso').textContent=AVISO}catch(e){xr?.end?.();xr=null;rd.xr.enabled=false;$('aviso').textContent=e.name==='NotAllowedError'?'A realidade aumentada foi recusada. Toque de novo e permita, ou use a câmera comum.':'A realidade aumentada não abriu neste aparelho. Use a câmera comum.'}$('bAbrir').disabled=false};
  $('bCam').onclick=comum;$('bMesa').onclick=()=>{ligarSom();entrar('mesa')};$('bSair').onclick=voltar;
  document.addEventListener('visibilitychange',()=>{document.hidden?ac?.suspend():ac?.resume()});

  // ---------- demonstração na abertura: desenha sozinho e o brinquedo nasce ----------
  const arco=(cx,cy,rx,ry,a,b,n=20)=>Array.from({length:n+1},(_,i)=>{const t=(a+(b-a)*i/n)*RAD;return[cx+Math.cos(t)*rx,cy+Math.sin(t)*ry]});
  const DEMOS=[[[[0,62],[2,42],[18,36],[36,14],[88,12],[108,36],[138,42],[140,62],[0,62]],arco(32,64,13,13,-80,285),arco(108,64,13,13,-80,285)],
    [arco(50,16,15,15,-90,275),[[50,32],[50,82]],[[50,46],[24,66]],[[50,46],[77,64]],[[50,82],[30,122]],[[50,82],[71,122]]],
    [[[8,34],[6,20],[24,14],[34,2],[38,18],[46,36],[104,38],[118,16]],[[104,38],[108,58],[108,92],[98,92],[96,62],[52,62],[52,92],[42,92],[40,54],[24,40],[8,34]]],
    [arco(50,20,17,17,-90,275),arco(50,62,26,26,-90,275),arco(50,122,36,36,-90,275),[[33,2],[67,2]],[[40,2],[40,-16],[60,-16],[60,2]]]];
  let demo=null,nDemo=0;function iniciarDemo(){demo={t:-.6,i:0}}
  function passoDemo(dt){if(!demo||!redeOk)return;const D=DEMOS[nDemo%DEMOS.length];demo.t+=dt;if(demo.t<0)return;if(demo.fim){if(demo.t>demo.fim){nDemo++;while(brs.length>3)remover(brs[0]);iniciarDemo()}return}
    const e=Math.min(W,H)*(W>H?.0024:.0026),q=tela([V(-.17,0,.12),V(.14,0,.16),V(.02,0,.2),V(-.08,0,.0)][nDemo%4]);if(!q)return;const X=D.flat().map(p=>p[0]),Y=D.flat().map(p=>p[1]),px=p=>[q[0]+(p[0]-(Math.min(...X)+Math.max(...X))/2)*e,q[1]+(p[1]-Math.max(...Y))*e];
    let l=demo.t*330,k=0;for(const t of D){for(let i=1;i<t.length;i++){const s=Math.hypot(t[i][0]-t[i-1][0],t[i][1]-t[i-1][1]);const id='d'+D.indexOf(t);if(l<=0){return}if(k===demo.i){if(!aberto)comecarTraco(id,...px(t[i-1]));riscar(id,...px(t[i]));demo.i++;if(i===t.length-1)largarTraco(id)}k++;l-=s}l-=22}
    if(l>60&&tr.length){const T=naTela(),r=classificar(T),o=nascer(r[0].p>.3?r[0].t:'outro',T,r);limparTraco();demo.t=0;demo.fim=6.5}}

  // ---------- laço ----------
  let ant=0,soma=0,qt=0;
  function quadro(agora,dt,f){tempo+=dt;
    if(modo==='camera'){poseCam(dt);lerOlho(cam);acompanhar(dt);vigiar(dt);if(hl&&vid.readyState>=2&&vid.currentTime!==ultimoV){ultimoV=vid.currentTime;lerMaos(detectar(vid),(u,v)=>telaDe(u,v),vid.videoWidth/vid.videoHeight,mundoMP)}}
    else if(modo==='ar'&&xr&&f){const c=rd.xr.getCamera();if(c.cameras.length)c.projectionMatrix.copy(c.cameras[0].projectionMatrix);lerOlho(c.cameras[0]||c);passoAR(f,agora,dt)}
    else{if(fase==='abertura'&&!matchMedia('(prefers-reduced-motion:reduce)').matches){orb.a=.5+Math.sin(tempo*.12)*.22;orbitar()}lerOlho(cam)}
    if(fase==='abertura')passoDemo(dt);
    passoPreparo(dt);passoBrinquedos(dt);mostraSup=Math.max(0,mostraSup-dt);const vz=fase==='superficie'?0:fase==='preparo'?1:Math.max(suave(0,.8,mostraSup),fase==='desenho'?.35:0);for(const v of vistas)v.mostrar(vz,tempo);
    // a luz e a sombra acompanham os brinquedos
    const a=sel?.c?.p||(semente&&modo==='camera'?semente:modo==='ar'?olho.clone().addScaledVector(frente,.7):foco);luz.target.position.lerp(V(a.x,(M.sup[0]?.y||0),a.z),modo==='mesa'?0:.05);luz.position.copy(luz.target.position).add(V(-.55,1.7,.75));rd.toneMappingExposure=modo==='camera'?mix(.55,1,suave(.05,.6,claro)):1.05;
    c2.clearRect(0,0,W,H);if(tr.length)desenharTraco();
    for(const o of brs)if(o.fase==='nascendo'&&o.tracos&&o.t<.7){const t=tr,p=plano;tr=o.tracos;plano=o.plano;desenharTraco(1-suave(.15,.7,o.t));tr=t;plano=p}
    if(modo!=='mesa'||maos.length)desenharMaos();dica();rd.render(cena,cam)}
  function laco(agora,f){const real=(agora-ant)/1000;ant=agora;if(!(real>0))return;quadro(agora,Math.min(real,.08),f);if(real<.5&&!rd.xr.isPresenting){soma+=real;if(++qt===45){if(soma/qt>.030&&dpr>.8){dpr=Math.max(.8,dpr*.8);poupar();medidas()}soma=qt=0}}}
  addEventListener('resize',medidas);montarMesa();porSup(supMesa());medidas();iniciarDemo();
  // prepara os materiais aos poucos, em segundo plano, para o primeiro brinquedo de cada tipo não engasgar
  const quentes=[];(async()=>{for(const t of['carro','boneco','urso','trem','neve','barco','disco','bola','outro']){await new Promise(f=>setTimeout(f,350));const m=montar(t,{w:1,h:1,rodas:[],tracos:[[[-.3,.1],[.3,.1],[.3,.8],[-.3,.8],[-.3,.1]]]});quentes.push(m);try{await rd.compileAsync(m.G,cam,cena)}catch(e){}}})();
  if('serviceWorker' in navigator&&location.hostname.endsWith('github.io'))navigator.serviceWorker.register('../sw.js').catch(()=>{});
  const teste=new URLSearchParams(location.search).has('teste');if(teste)window.app={rd,quadro,M,brs,entrar,comum,ler,terminar,nascer,classificar,naTela,comecarTraco,riscar,largarTraco,tela,tocar,irPara,escolher,agir,alav,cam,lerMaos,gancho,perfil,get dono(){return dono},get tr(){return tr},get etapa(){return etapa},get pose(){return pose},alturaCam,telaDe,uvDe,redeP,orb,orbitar,remover,trazer,virar,abrirAR,DEMOS,V,get sel(){return sel},get fase(){return fase},get modo(){return modo},get tempo(){return tempo},get lugar(){return lugar},get hl(){return hl},get profOk(){return profOk},get semProf(){return semProf},get supCam(){return supCam},set incl(v){incl=v},set gq(v){gq=v},pausar(){rd.setAnimationLoop(null)}};
  rd.setAnimationLoop(laco)}
