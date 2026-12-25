// Aviões, inimigos e chefes: malhas feitas por código e pintadas em canvas, vistas de cima (nariz em +y, z para a câmera).
import * as THREE from 'three';
const TAU=Math.PI*2;

// ---------- peças ----------
// casco: seções [y, meia largura, meia altura, z, x] ligadas em anéis
function casco(secs,n=14){const P=[],anel=secs.map(([y,rx,rz,z=0,x=0])=>Array.from({length:n},(_,i)=>{const a=i/n*TAU;return[x+Math.cos(a)*rx,y,z+Math.sin(a)*rz]}));
  const tri=(a,b,c)=>P.push(...a,...b,...c);
  for(let s=0;s<anel.length-1;s++)for(let i=0;i<n;i++){const j=(i+1)%n,a=anel[s][i],b=anel[s][j],c=anel[s+1][i],d=anel[s+1][j];tri(a,b,c);tri(b,d,c)}
  for(const[s,inv]of[[0,1],[anel.length-1,0]]){const c=[secs[s][4]||0,secs[s][0],secs[s][3]||0];for(let i=0;i<n;i++){const j=(i+1)%n;inv?tri(c,anel[s][j],anel[s][i]):tri(c,anel[s][i],anel[s][j])}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));return suaviza(g)}
// normais suaves em malha sem índice: soma por posição
function suaviza(g){g.computeVertexNormals();const p=g.attributes.position,n=g.attributes.normal,m=new Map(),k=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*1e3)).join();
  for(let i=0;i<p.count;i++){const q=k(i),a=m.get(q)||[0,0,0];a[0]+=n.getX(i);a[1]+=n.getY(i);a[2]+=n.getZ(i);m.set(q,a)}
  for(let i=0;i<p.count;i++){const a=m.get(k(i)),L=Math.hypot(...a)||1;n.setXYZ(i,a[0]/L,a[1]/L,a[2]/L)}return g}
function chapa(pts,z,esp){const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],p[1])));const g=new THREE.ExtrudeGeometry(s,{depth:esp,bevelEnabled:true,bevelThickness:esp*.45,bevelSize:esp*.5,bevelSegments:1,curveSegments:8});g.translate(0,0,z-esp/2);return g}
const asas=(pts,z=0,esp=.035)=>[chapa(pts,z,esp),chapa(pts.map(p=>[-p[0],p[1]]).reverse(),z,esp)];
// deriva: contorno em (y,z), espessura em x; incl = inclinação para fora
function deriva(pts,x=0,incl=0,esp=.03){const g=chapa(pts,0,esp);const M=new THREE.Matrix4().makeBasis(new THREE.Vector3(0,1,0),new THREE.Vector3(0,0,1),new THREE.Vector3(1,0,0));g.applyMatrix4(M);if(incl)g.rotateY(incl);g.translate(x,0,0);return g}
const par=f=>[f(1),f(-1)];
function caixa(x,y,z,l,c,a){const g=new THREE.BoxGeometry(l,c,a);g.translate(x,y,z);return g}
const tubo=(x,y0,y1,r,z=0)=>casco([[y0,r*.35,r*.35,z,x],[y0-(y0-y1)*.12,r,r,z,x],[y1+(y0-y1)*.08,r,r,z,x],[y1,r*.6,r*.6,z,x]],8);

function junta(gs,S){const P=[],N=[];for(let g of gs.flat(3)){if(g.index)g=g.toNonIndexed();P.push(g.attributes.position.array);N.push(g.attributes.normal.array)}
  const t=P.reduce((a,p)=>a+p.length,0),p=new Float32Array(t),n=new Float32Array(t),uv=new Float32Array(t/3*2);let o=0;P.forEach((q,i)=>{p.set(q,o);n.set(N[i],o);o+=q.length});
  for(let i=0;i<t/3;i++){uv[i*2]=p[i*3]/S+.5;uv[i*2+1]=p[i*3+1]/S+.5}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(n,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));return g}

// ---------- pintura, em unidades do modelo ----------
function tela(S,px,fn){const c=document.createElement('canvas');c.width=c.height=px;const x=c.getContext('2d');x.translate(px/2,px/2);x.scale(px/S,-px/S);x.lineJoin='round';fn(x,S);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
const semente=s=>()=>(s=(s*16807)%2147483647)/2147483647;
const chao=(x,S,c)=>{x.fillStyle=c;x.fillRect(-S/2,-S/2,S,S)};
function poli(x,pts,c,esp){x.beginPath();pts.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));if(esp){x.strokeStyle=c;x.lineWidth=esp;x.stroke()}else{x.closePath();x.fillStyle=c;x.fill()}}
const dos=(pts,f)=>{f(pts);f(pts.map(p=>[-p[0],p[1]]))};
function camufla(x,S,cor,n,r,sem){const R=semente(sem);x.fillStyle=cor;for(let i=0;i<n;i++){const cx=(R()-.5)*S,cy=(R()-.5)*S,k=7,f=Array.from({length:k},()=>r*(.55+R()*.75));x.beginPath();for(let j=0;j<=k*6;j++){const a=j/(k*6)*TAU,q=j/6,u=f[Math.floor(q)%k],v=f[(Math.floor(q)+1)%k],w=(1-Math.cos((q%1)*Math.PI))/2,d=u+(v-u)*w;x.lineTo(cx+Math.cos(a)*d*1.5,cy+Math.sin(a)*d)}x.fill()}}
function sujeira(x,S,sem,f=.05){const R=semente(sem);for(let i=0;i<260;i++){x.fillStyle=`rgba(${R()<.5?'0,0,0':'255,255,255'},${R()*f})`;x.fillRect((R()-.5)*S,(R()-.5)*S,.01+R()*.03,.05+R()*.3)}}
function linhas(x,S,passo,c='rgba(10,16,24,.34)'){x.strokeStyle=c;x.lineWidth=.009;for(let y=-S/2;y<S/2;y+=passo){x.beginPath();x.moveTo(-S/2,y);x.lineTo(S/2,y);x.stroke()}for(let k=passo*1.3;k<S/2;k+=passo*1.7)for(const s of[1,-1]){x.beginPath();x.moveTo(s*k,-S/2);x.lineTo(s*k,S/2);x.stroke()}}
// cocar nacional: estrela de cinco pontas verde e amarela com disco azul de borda branca
export function cocar(x,cx,cy,r){x.save();x.translate(cx,cy);const P=i=>{const a=Math.PI/2-i*Math.PI/5,q=i%2?r*.42:r;return[Math.cos(a)*q,Math.sin(a)*q]};
  x.beginPath();for(let i=0;i<10;i++)x.lineTo(...P(i));x.closePath();x.strokeStyle='#fff';x.lineWidth=r*.16;x.stroke();
  for(let i=0;i<10;i++){x.beginPath();x.moveTo(0,0);x.lineTo(...P(i));x.lineTo(...P(i+1));x.closePath();x.fillStyle=i%2?'#ffd400':'#009440';x.fill()}
  x.beginPath();x.arc(0,0,r*.42,0,TAU);x.fillStyle='#fff';x.fill();x.beginPath();x.arc(0,0,r*.34,0,TAU);x.fillStyle='#12308c';x.fill();
  x.fillStyle='#fff';for(const[a,b]of[[0,.18],[0,-.2],[-.13,.02],[.13,.04],[.05,-.05]]){x.beginPath();x.arc(a*r,b*r,r*.035,0,TAU);x.fill()}x.restore()}
function vidro(x,y0,y1,l){const g=x.createLinearGradient(0,y0,0,y1);g.addColorStop(0,'#0d1b26');g.addColorStop(.45,'#38586b');g.addColorStop(.55,'#c98f2f');g.addColorStop(1,'#141d24');x.beginPath();x.ellipse(0,(y0+y1)/2,l,(y0-y1)/2,0,0,TAU);x.fillStyle=g;x.fill();x.strokeStyle='rgba(8,12,16,.8)';x.lineWidth=.016;x.stroke();x.beginPath();x.moveTo(-l,(y0+y1)/2+.08);x.lineTo(l,(y0+y1)/2+.08);x.stroke();x.fillStyle='rgba(255,255,255,.55)';x.beginPath();x.ellipse(-l*.4,y0-(y0-y1)*.33,l*.14,(y0-y1)*.16,0,0,TAU);x.fill()}
const faixa=(x,y,l)=>{x.fillStyle='#009440';x.fillRect(-l,y,l*2,.05);x.fillStyle='#ffd400';x.fillRect(-l,y-.05,l*2,.05)};

const fosco=(map,o={})=>new THREE.MeshStandardMaterial({map,roughness:.52,metalness:.28,...o});
function peca(S,px,gs,pinta,o){const g=junta(gs,S);g.computeBoundingSphere();return{geo:g,mat:fosco(tela(S,px,pinta),o),S}}

// ---------- os três aviões ----------
const gripen=()=>peca(3.2,1024,[
  casco([[1.52,.012,.012,-.01],[1.3,.06,.06,-.005],[1.02,.115,.12],[.7,.155,.16,.01],[.42,.18,.18],[.36,.27,.17],[-.1,.29,.18],[-.6,.26,.18],[-1.0,.2,.18],[-1.24,.165,.165]]),
  casco([[-1.22,.15,.15],[-1.34,.145,.145],[-1.46,.115,.115]]),
  casco([[1.04,.02,.02,.1],[.9,.075,.075,.12],[.68,.1,.11,.13],[.42,.085,.08,.13],[.1,.04,.03,.14]]),
  asas([[.2,.42],[.42,.02],[.86,-.72],[.88,-.98],[.2,-1.06]],-.02,.04),
  asas([[.17,.72],[.52,.4],[.55,.27],[.2,.34]],.07,.028),
  deriva([[-.45,.14],[-1.02,.72],[-1.3,.74],[-1.26,.14]]),
  par(s=>tubo(s*.91,-.42,-1.12,.03,-.02)),par(s=>tubo(s*.55,.02,-.72,.035,-.1))],
 (x,S)=>{chao(x,S,'#8d99a3');camufla(x,S,'#6d7a86',16,.36,77);linhas(x,S,.24);sujeira(x,S,5);
  dos([[.86,-.72],[.88,-.98],[.2,-1.06],[.2,-.94]],p=>poli(x,p,'rgba(40,50,60,.28)'));dos([[.24,.36],[.44,-.0],[.88,-.71]],p=>poli(x,p,'#aab4bc',.028));
  x.fillStyle='#4b5661';x.beginPath();x.moveTo(-.2,1.6);x.lineTo(.2,1.6);x.lineTo(.2,1.24);x.lineTo(-.2,1.24);x.fill();x.fillStyle='#20262b';x.fillRect(-.16,-1.6,.32,.38);x.fillStyle='#7a5a3a';x.fillRect(-.16,-1.3,.32,.03);
  vidro(x,1.05,.36,.095);cocar(x,.55,-.66,.2);cocar(x,-.55,-.66,.2);faixa(x,-1.12,.19);dos([[.88,-.4],[.94,-.4],[.94,-.5],[.88,-.5]],p=>poli(x,p,'#ffd400'))});

const tigre=()=>peca(3.2,1024,[
  casco([[1.56,.01,.012,-.03],[1.3,.05,.055,-.02],[.98,.095,.105],[.6,.13,.14],[.3,.15,.15],[.2,.215,.14],[-.3,.225,.15],[-.8,.215,.15],[-1.22,.19,.13]]),
  par(s=>casco([[-1.18,.09,.1,0,s*.095],[-1.4,.075,.08,0,s*.095]],10)),
  casco([[1.06,.015,.02,.07],[.92,.06,.07,.1],[.68,.08,.1,.12],[.4,.065,.07,.12],[.0,.03,.03,.12]]),
  asas([[.12,.62],[.24,.16],[.74,-.24],[.76,-.56],[.18,-.6]],-.04,.034),
  asas([[.17,-.96],[.5,-1.2],[.5,-1.38],[.17,-1.32]],-.05,.028),
  deriva([[-.6,.12],[-.98,.6],[-1.26,.6],[-1.24,.12]]),
  par(s=>tubo(s*.79,.06,-.72,.034,-.04)),par(s=>casco([[.3,.01,.01,-.12,s*.42],[.1,.05,.05,-.12,s*.42],[-.5,.05,.05,-.12,s*.42],[-.75,.012,.012,-.12,s*.42]],10))],
 (x,S)=>{chao(x,S,'#6f7f78');camufla(x,S,'#46584c',15,.34,31);camufla(x,S,'#8c979a',7,.24,9);linhas(x,S,.22);sujeira(x,S,8);
  x.fillStyle='#23292c';x.fillRect(-.2,1.28,.4,.4);x.fillRect(-.2,-1.6,.4,.36);vidro(x,1.06,.4,.078);cocar(x,.48,-.3,.17);cocar(x,-.48,-.3,.17);faixa(x,-1.06,.2);dos([[.18,-.5],[.75,-.46]],p=>poli(x,p,'rgba(10,16,24,.5)',.014))});

const tucano=()=>peca(3.2,1024,[
  casco([[1.18,.05,.05,-.01],[1.1,.095,.1,-.01],[.86,.125,.14],[.5,.14,.16],[0,.13,.16],[-.5,.085,.12],[-1.1,.045,.07],[-1.34,.02,.04]]),
  casco([[1.3,.008,.008],[1.22,.045,.045],[1.12,.06,.06]],10),
  casco([[.56,.02,.02,.12],[.42,.085,.09,.14],[.1,.1,.12,.15],[-.22,.08,.08,.14],[-.45,.03,.03,.12]]),
  asas([[.1,.42],[1.18,.26],[1.3,.2],[1.3,.04],[.1,-.1]],-.04,.045),
  asas([[.04,-1.0],[.46,-1.08],[.48,-1.26],[.04,-1.3]],.02,.028),
  deriva([[-.8,.06],[-1.12,.52],[-1.32,.52],[-1.34,.04]]),
  par(s=>tubo(s*.5,.42,-.06,.05,-.13)),par(s=>tubo(s*.82,.4,-.02,.045,-.13)),par(s=>tubo(s*.3,.62,.2,.016,-.04))],
 (x,S)=>{chao(x,S,'#5d6d57');camufla(x,S,'#3a4a3c',16,.34,52);camufla(x,S,'#7c8478',6,.22,17);linhas(x,S,.23);sujeira(x,S,3);
  x.fillStyle='#1d2322';x.fillRect(-.1,.82,.2,.32);x.fillStyle='#d8dcd6';x.fillRect(-.1,1.14,.2,.3);vidro(x,.56,-.32,.09);x.fillStyle='rgba(14,18,20,.8)';x.fillRect(-.1,.1,.2,.03);cocar(x,.9,.12,.15);cocar(x,-.9,.12,.15);faixa(x,-.98,.09);dos([[1.22,.4],[1.36,.4],[1.36,0],[1.22,0]],p=>poli(x,p,'#ffd400'))});

// ---------- inimigos: esquadrão fictício, grafite com laranja ----------
const G1='#6a6270',G2='#4a4350',LAR='#ff6a1f',VERM='#d6263a';
const olho=(x,cx,cy,r,c=LAR)=>{x.fillStyle='#14151b';x.beginPath();x.arc(cx,cy,r*1.4,0,TAU);x.fill();x.fillStyle=c;x.beginPath();x.arc(cx,cy,r,0,TAU);x.fill();x.fillStyle='#ffe9c2';x.beginPath();x.arc(cx-r*.2,cy+r*.2,r*.4,0,TAU);x.fill()};
const drone=()=>peca(1.6,256,[asas([[0,.42],[.62,-.3],[.6,-.46],[.24,-.2],[0,-.34]],0,.07),casco([[.4,.03,.03,.02],[.2,.12,.09,.05],[-.15,.12,.08,.05],[-.3,.05,.05,.03]])],
 (x,S)=>{chao(x,S,'#756b78');dos([[.62,-.3],[.6,-.46],[.42,-.33],[.46,-.12]],p=>poli(x,p,LAR));linhas(x,S,.2);olho(x,0,.12,.07)});
const cacador=()=>peca(2.6,512,[casco([[1.12,.01,.01],[.85,.07,.07],[.5,.12,.13],[.15,.2,.14],[-.5,.22,.14],[-.95,.17,.12]]),par(s=>casco([[-.9,.08,.08,0,s*.1],[-1.08,.06,.06,0,s*.1]],8)),
  casco([[.72,.02,.02,.08],[.5,.07,.08,.11],[.2,.05,.05,.12]]),asas([[.16,.3],[.92,.12],[.98,-.02],[.6,-.42],[.18,-.5]],0,.04),asas([[.16,-.7],[.5,-.92],[.48,-1.06],[.16,-1.0]],0,.03),par(s=>deriva([[-.5,.1],[-.8,.45],[-1.0,.45],[-.98,.1]],s*.17,s*.25))],
 (x,S)=>{chao(x,S,G1);camufla(x,S,G2,9,.3,21);linhas(x,S,.2);dos([[.92,.14],[1.02,-.04],[.8,-.24],[.74,.18]],p=>poli(x,p,LAR));x.fillStyle=VERM;x.fillRect(-.2,-.62,.4,.07);x.fillStyle='#16171c';x.fillRect(-.3,-1.2,.6,.24);vidro(x,.76,.18,.065)});
const bombardeiro=()=>peca(4.4,512,[casco([[1.5,.03,.03],[1.3,.16,.16],[.9,.24,.24],[-.6,.24,.24],[-1.4,.1,.14],[-1.6,.03,.06]]),asas([[.2,.5],[1.9,.05],[2.0,-.12],[1.95,-.3],[.2,-.35]],.02,.08),asas([[.08,-1.1],[.75,-1.32],[.74,-1.55],[.08,-1.5]],.04,.05),
  deriva([[-1.0,.15],[-1.35,.8],[-1.62,.8],[-1.58,.1]],0,0,.05),[.68,1.3].map(k=>par(s=>casco([[.62-k*.18,.09,.09,-.03,s*k],[.5-k*.18,.14,.14,-.03,s*k],[-.3,.1,.1,-.02,s*k],[-.5,.03,.03,0,s*k]],10))),casco([[.35,.1,.02,.24],[.2,.15,.13,.25],[-.05,.1,.02,.24]])],
 (x,S)=>{chao(x,S,'#6f6874');camufla(x,S,'#514a58',9,.45,63);linhas(x,S,.28);dos([[1.6,.3],[2.05,.2],[2.05,-.4],[1.6,-.4]],p=>poli(x,p,LAR));x.fillStyle=VERM;x.fillRect(-.3,-.95,.6,.1);vidro(x,1.4,1.02,.14);olho(x,0,.16,.09)});
const heli=()=>peca(2.8,512,[casco([[.95,.05,.05],[.75,.17,.17],[.3,.22,.22],[-.2,.18,.2],[-.45,.07,.1],[-1.25,.035,.05]]),asas([[.12,.22],[.62,.12],[.62,-.08],[.12,-.06]],-.03,.05),par(s=>tubo(s*.58,.34,-.2,.07,-.06)),asas([[.02,-1.1],[.26,-1.16],[.26,-1.3],[.02,-1.28]],.02,.03),deriva([[-1.05,0],[-1.25,.35],[-1.38,.35],[-1.3,0]]),casco([[.14,.06,.02,.24],[.05,.09,.09,.26],[-.1,.05,.02,.24]])],
 (x,S)=>{chao(x,S,'#77705f');camufla(x,S,'#575143',9,.28,14);linhas(x,S,.2);x.fillStyle=LAR;x.fillRect(-.3,-.62,.6,.07);x.fillRect(-.3,-.74,.6,.05);vidro(x,.88,.36,.14)});
const base=()=>peca(2.2,256,[caixa(0,0,0,1.0,1.25,.3),par(s=>caixa(s*.56,0,-.02,.26,1.45,.3))],
 (x,S)=>{chao(x,S,'#5a574c');camufla(x,S,'#403e36',7,.3,88);for(const s of[1,-1]){x.fillStyle='#1d1d1f';x.fillRect(s*.56-.13,-.75,.26,1.5);x.fillStyle='#3b3b3e';for(let y=-.72;y<.72;y+=.1)x.fillRect(s*.56-.13,y,.26,.05)}x.fillStyle=LAR;x.fillRect(-.4,-.58,.8,.08)});
const lancha=()=>peca(3.2,256,[casco([[1.35,.03,.08],[1.0,.24,.16],[.3,.4,.2],[-1.0,.38,.2],[-1.25,.32,.16]]),caixa(0,-.62,.24,.46,.6,.24)],
 (x,S)=>{chao(x,S,'#6c727a');x.fillStyle='#8f5a3a';x.fillRect(-.28,-.2,.56,1.2);linhas(x,S,.12,'rgba(20,14,10,.3)');x.fillStyle='#3a3f48';x.fillRect(-.23,-.92,.46,.6);x.fillStyle=LAR;x.fillRect(-.23,-.4,.46,.08)});
const torre=()=>peca(1.8,256,[casco([[.3,.2,.08],[.18,.3,.16],[-.2,.3,.16],[-.32,.18,.08]],12),par(s=>tubo(s*.09,.85,.2,.045,.05))],(x,S)=>{chao(x,S,'#3a3c44');x.fillStyle='#1a1b20';x.fillRect(-.2,.62,.4,.3);olho(x,0,-.02,.1)});

// ---------- chefes ----------
const albatroz=()=>peca(8.8,1024,[casco([[3.0,.05,.05],[2.7,.3,.3],[2.0,.5,.48],[-1.2,.52,.5],[-2.4,.28,.34],[-3.1,.06,.1]],18),asas([[.4,1.25],[2.4,.7],[4.1,.0],[4.2,-.35],[2.3,-.45],[.4,-.7]],.05,.16),asas([[.2,-2.1],[1.6,-2.5],[1.6,-2.95],[.2,-2.8]],.08,.09),
  par(s=>deriva([[-2.1,.1],[-2.6,1.0],[-3.0,1.0],[-2.95,.1]],s*1.3,0,.07)),[1.15,2.1,3.05].map(k=>par(s=>casco([[1.45-k*.3,.16,.16,-.02,s*k],[1.25-k*.3,.25,.25,-.02,s*k],[-.3-k*.05,.2,.2,0,s*k],[-.75,.06,.06,.02,s*k]],12))),casco([[1.3,.2,.05,.48],[1.0,.3,.2,.5],[.5,.3,.2,.5],[.2,.2,.05,.48]]),casco([[-.6,.16,.04,.48],[-.8,.24,.18,.5],[-1.2,.24,.18,.5],[-1.4,.16,.04,.46]])],
 (x,S)=>{chao(x,S,'#4b4e5b');camufla(x,S,'#343742',14,.8,41);linhas(x,S,.42,'rgba(8,10,16,.45)');sujeira(x,S,4,.08);dos([[3.5,.6],[4.4,.3],[4.4,-.6],[3.5,-.6]],p=>poli(x,p,LAR));dos([[3.2,.6],[3.38,.6],[3.38,-.6],[3.2,-.6]],p=>poli(x,p,LAR));x.fillStyle=VERM;x.fillRect(-.7,-1.85,1.4,.2);vidro(x,2.86,2.2,.26);olho(x,0,.76,.22);olho(x,0,-1,.16,VERM)});
const sucuri=()=>peca(8.8,1024,[chapa([[-1.3,2.7],[1.3,2.7],[2.0,1.6],[2.2,-1.7],[1.4,-2.7],[-1.4,-2.7],[-2.2,-1.7],[-2.0,1.6]],0,.5),casco([[1.8,.4,.1,.35],[1.3,.8,.4,.35],[-.6,.8,.4,.35],[-1.3,.4,.1,.35]]),par(s=>caixa(s*2.9,.1,.05,1.6,.4,.22)),
  [1.7,-1.6].map(y=>par(s=>{const g=new THREE.TorusGeometry(.95,.16,10,28);g.translate(s*3.1,y,.05);return g})),par(s=>caixa(s*2.5,1.7,0,1.1,.26,.16)),par(s=>caixa(s*2.5,-1.6,0,1.1,.26,.16)),par(s=>tubo(s*.9,3.2,1.9,.13,.2))],
 (x,S)=>{chao(x,S,'#4a5146');camufla(x,S,'#333a31',14,.8,19);linhas(x,S,.44,'rgba(6,10,8,.5)');sujeira(x,S,6,.08);x.fillStyle=LAR;for(let i=-5;i<5;i++)poli(x,[[i*.4,-2.2],[i*.4+.2,-2.2],[i*.4+.34,-1.95],[i*.4+.14,-1.95]],i%2?'#17181c':LAR);vidro(x,1.75,1.0,.42);olho(x,0,0,.3);olho(x,1.55,.1,.14,VERM);olho(x,-1.55,.1,.14,VERM)});
const eclipse=()=>peca(9.6,1024,[asas([[0,2.6],[1.0,1.5],[4.4,-1.2],[4.5,-1.6],[3.2,-1.25],[2.2,-2.0],[1.1,-1.2],[0,-2.1]],0,.22),casco([[2.2,.1,.05,.1],[1.5,.6,.3,.12],[.2,.95,.46,.15],[-.9,.7,.32,.12],[-1.5,.2,.08,.1]],20),par(s=>casco([[.9,.12,.05,.1,s*1.5],[.5,.32,.2,.12,s*1.6],[-.8,.32,.18,.12,s*1.7],[-1.2,.1,.05,.1,s*1.7]],12)),par(s=>deriva([[-.7,.1],[-1.2,.8],[-1.6,.8],[-1.5,.1]],s*2.6,s*.35,.07))],
 (x,S)=>{chao(x,S,'#24252f');camufla(x,S,'#191a22',14,.9,71);linhas(x,S,.46,'rgba(120,130,170,.16)');dos([[0,2.6],[1.0,1.5],[4.4,-1.2]],p=>poli(x,p,VERM,.1));dos([[4.5,-1.6],[3.2,-1.25],[2.2,-2.0],[1.1,-1.2],[0,-2.1]],p=>poli(x,p,LAR,.07));vidro(x,1.9,1.1,.3);olho(x,0,.1,.42,VERM);olho(x,1.62,-.2,.16);olho(x,-1.62,-.2,.16)});

const gaviao=()=>peca(8.8,1024,[casco([[2.9,.08,.08],[2.5,.42,.4],[1.6,.62,.55],[0,.6,.55],[-1.6,.55,.5],[-2.4,.34,.36],[-2.8,.08,.1]],18),asas([[.4,.7],[2.0,.45],[2.1,-.2],[.4,-.35]],-.05,.16),par(s=>casco([[1.0,.1,.1,-.1,s*1.75],[.8,.26,.24,-.1,s*1.75],[-.5,.26,.24,-.1,s*1.75],[-.75,.12,.12,-.1,s*1.75]],14)),par(s=>tubo(s*.3,3.5,2.3,.09,.0)),
  [1.55,-1.55].map(y=>casco([[y+.42,.2,.05,.62],[y+.25,.36,.2,.66],[y-.25,.36,.2,.66],[y-.42,.2,.05,.62]],16)),asas([[.2,-2.0],[1.1,-2.3],[1.1,-2.65],[.2,-2.6]],.1,.08)],
 (x,S)=>{chao(x,S,'#5d6068');camufla(x,S,'#41444d',14,.8,23);linhas(x,S,.42,'rgba(8,10,16,.45)');sujeira(x,S,9,.08);x.fillStyle=LAR;x.fillRect(-.7,-.1,1.4,.12);x.fillRect(-.7,.12,1.4,.12);dos([[1.95,.6],[2.2,.6],[2.2,-.3],[1.95,-.3]],p=>poli(x,p,LAR));vidro(x,2.75,2.0,.34);olho(x,0,.75,.2);olho(x,1.75,.3,.15,VERM);olho(x,-1.75,.3,.15,VERM)});
const arraia=()=>peca(8.8,1024,[asas([[0,2.1],[.55,2.5],[.75,1.9],[2.2,1.0],[4.1,-.7],[4.0,-1.0],[2.4,-.7],[1.0,-1.5],[0,-1.7]],0,.24),casco([[2.0,.2,.06,.1],[1.3,.62,.36,.12],[0,.8,.5,.14],[-1.0,.5,.34,.12],[-1.7,.14,.12,.1]],20),casco([[-1.6,.13,.12,.1],[-2.6,.07,.07,.08],[-3.9,.02,.02,.06]],10),par(s=>casco([[.6,.1,.04,.12,s*1.7],[.3,.26,.18,.14,s*1.75],[-.6,.26,.18,.14,s*1.8],[-.9,.1,.05,.12,s*1.8]],12)),deriva([[-1.2,.2],[-1.6,.8],[-1.9,.8],[-1.8,.15]],0,0,.07)],
 (x,S)=>{chao(x,S,'#2f3a48');camufla(x,S,'#1f2833',14,.8,57);linhas(x,S,.46,'rgba(130,160,190,.16)');dos([[.75,1.9],[2.2,1.0],[4.1,-.7]],p=>poli(x,p,LAR,.09));dos([[4.0,-1.0],[2.4,-.7],[1.0,-1.5]],p=>poli(x,p,VERM,.07));for(let i=0;i<9;i++){const a=i/9*TAU;olho(x,Math.cos(a)*1.25,-.1+Math.sin(a)*.95,.07)}vidro(x,1.75,1.05,.26);olho(x,0,.1,.3,VERM);olho(x,1.76,-.15,.15);olho(x,-1.76,-.15,.15)});

const RECEITA={gaviao,arraia,gripen,tigre,tucano,drone,cacador,bombardeiro,heli,base,lancha,torre,albatroz,sucuri,eclipse};
const GIRO={gaviao:[[0,1.55,.92,2.3],[0,-1.55,.92,2.3]],tucano:[[0,1.2,.02,.5]],heli:[[0,.05,.4,1.25]],sucuri:[[3.1,1.7,.1,.86],[-3.1,1.7,.1,.86],[3.1,-1.6,.1,.86],[-3.1,-1.6,.1,.86]]};

// Aviões da FAB: 13 inclinações renderizadas no Blender (pasta blender/), em folha 4x4; a malha acima fica de reserva se a imagem não abrir
const FOLHA=['gripen','tigre','tucano'],LADO=3.4;
const FIG={vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform sampler2D t;uniform float q,d,claro;varying vec2 v;vec4 L(float i){vec4 c=texture2D(t,(vec2(mod(i,4.),3.-floor(i/4.))+v)/4.);c.rgb*=c.a;return c;}void main(){float a=floor(q);vec4 c=mix(L(a),L(min(a+1.,12.)),smoothstep(.2,.8,q-a));float o=0.;for(int i=0;i<8;i++){float g=float(i)*.7854;o=max(o,texture2D(t,(vec2(mod(a,4.),3.-floor(a/4.))+clamp(v+vec2(cos(g),sin(g))*.013,.002,.998))/4.).a);}float m=max(c.a,o*.85);if(m<.01)discard;vec3 k=min(c.rgb*claro,vec3(1.));k=(k+vec3(.02,.05,.10)*(m-c.a))/m;gl_FragColor=vec4(mix(k,vec3(1.,.35,.2),d*.7),m);}'};
export class Fabrica{
  constructor(rd){this.rd=rd;this.f={};const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.translate(64,64);
    for(let i=0;i<4;i++){x.rotate(Math.PI/2);const g=x.createConicGradient(0,0,0);g.addColorStop(0,'rgba(235,240,245,.75)');g.addColorStop(.12,'rgba(200,210,220,.14)');g.addColorStop(.25,'rgba(200,210,220,.03)');x.fillStyle=g;x.beginPath();x.moveTo(0,0);x.arc(0,0,62,0,Math.PI/2);x.fill()}
    this.helice=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,side:THREE.DoubleSide});this.disco=new THREE.PlaneGeometry(2,2)}
  folha(n){if(!FOLHA.includes(n))return null;this.fl||={};return this.fl[n]||=new Promise(ok=>new THREE.TextureLoader().load(new URL(`arte/${n}.webp`,import.meta.url).href,t=>{t.anisotropy=4;this.rd.initTexture(t);ok(t)},undefined,()=>ok(null)))}
  pega(n){return this.f[n]||=this.sombra(RECEITA[n]())}
  // silhueta vista de cima, guardada numa textura com mipmaps para sair borrada
  sombra(m){const rt=new THREE.WebGLRenderTarget(128,128,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}),c=new THREE.OrthographicCamera(-m.S*.6,m.S*.6,m.S*.6,-m.S*.6,-10,10),s=new THREE.Scene();s.add(new THREE.Mesh(m.geo,new THREE.MeshBasicMaterial({color:0xffffff})));
    const a=this.rd.getClearAlpha(),k=new THREE.Color();this.rd.getClearColor(k);this.rd.setClearColor(0,0);this.rd.setRenderTarget(rt);this.rd.clear();this.rd.render(s,c);this.rd.setRenderTarget(null);this.rd.setClearColor(k,a);
    m.somb=new THREE.ShaderMaterial({uniforms:{t:{value:rt.texture},f:{value:.4}},transparent:true,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D t;uniform float f;varying vec2 v;void main(){gl_FragColor=vec4(.01,.02,.05,texture2D(t,v,2.2).r*f);}'});m.sg=new THREE.PlaneGeometry(m.S*1.2,m.S*1.2);return m}
  // devolve {g: grupo, corpo, rot: hélices, somb}
  cria(n){const m=this.pega(n),g=new THREE.Group(),mat=m.mat.clone(),corpo=new THREE.Mesh(m.geo,mat);g.add(corpo);const rot=(GIRO[n]||[]).map(([x,y,z,r])=>{const d=new THREE.Mesh(this.disco,this.helice);d.position.set(x,y,z);d.scale.setScalar(r);if(n==='tucano')d.rotation.x=1.12;corpo.add(d);return d});
    const somb=new THREE.Mesh(m.sg,m.somb);somb.renderOrder=2;const o={g,corpo,rot,somb,mat,vira(a){corpo.rotation.y=a},pisca(d){mat.emissive.setRGB(d*.8,d*.2,d*.1)},fim(){mat.dispose();o.fig?.dispose();o.fora=true}};
    this.folha(n)?.then(t=>{if(!t||o.fora)return;const f=o.fig=new THREE.ShaderMaterial({uniforms:{t:{value:t},q:{value:6},d:{value:0},claro:{value:n==='gripen'?1.08:1.26}},transparent:true,depthWrite:false,...FIG}),q=new THREE.Mesh(this.quad||=new THREE.PlaneGeometry(LADO,LADO),f);q.renderOrder=6;corpo.visible=false;g.add(q);for(const d of rot){g.add(d);d.renderOrder=7}
      o.vira=a=>{f.uniforms.q.value=Math.min(12,Math.max(0,a/.16+6))};o.pisca=d=>{f.uniforms.d.value=d}});return o}
}
