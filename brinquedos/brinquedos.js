// Brinquedos 3D montados por código, nas proporções do que a pessoa desenhou.
// Unidades: o maior lado do desenho vale 1. Base em y=0. O brinquedo olha para +X.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {tintas,pelagem} from './materiais.js';
const lim=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,PI=Math.PI;
const vec=(x,y,z)=>new THREE.Vector3(x,y,z);

// nome, artigo, proporção altura/largura aceita, cor de fábrica, jeito de andar, tamanho máximo em metros, ação
export const TIPOS={
  carro:{nome:'carrinho',cor:'#e5322d',a:[.3,.58],jeito:'roda',tam:.20,acao:'Buzinar'},
  caminhonete:{nome:'caminhonete',fem:1,cor:'#ffc21a',a:[.42,.8],jeito:'roda',tam:.22,acao:'Empinar'},
  onibus:{nome:'ônibus',cor:'#ff8a1f',a:[.34,.6],jeito:'roda',tam:.24,acao:'Buzinar'},
  trem:{nome:'trem',cor:'#1f7a4d',a:[.38,.7],jeito:'roda',tam:.24,acao:'Apitar'},
  aviao:{nome:'avião',cor:'#2f7de0',a:[.26,.5],jeito:'roda',voa:1,tam:.24,acao:'Pirueta'},
  helicoptero:{nome:'helicóptero',cor:'#e8502e',a:[.4,.68],jeito:'roda',voa:1,tam:.22,acao:'Pirueta'},
  disco:{nome:'disco voador',cor:'#8a94a6',a:[.3,.6],jeito:'roda',voa:1,tam:.20,acao:'Raio'},
  barco:{nome:'barco',cor:'#d63a3a',a:[.6,1.35],jeito:'roda',tam:.20,acao:'Apitar'},
  boneco:{nome:'boneco',cor:'#2f6fe0',a:[1.25,3.2],jeito:'pe',tam:.20,acao:'Pular'},
  neve:{nome:'boneco de neve',cor:'#e2433f',a:[1.3,2.3],jeito:'pe',tam:.20,acao:'Pular'},
  urso:{nome:'ursinho',cor:'#b5763d',a:[1.05,1.7],jeito:'pe',tam:.18,acao:'Pular'},
  cachorro:{nome:'cachorro',cor:'#c98a4b',a:[.6,1.05],jeito:'pe',tam:.17,acao:'Latir'},
  gato:{nome:'gato',cor:'#f0953a',a:[.6,1.1],jeito:'pe',tam:.16,acao:'Miar'},
  coelho:{nome:'coelho',cor:'#d9cfc6',a:[.8,1.4],jeito:'pe',tam:.16,acao:'Pular'},
  cavalo:{nome:'cavalo',cor:'#8a5230',a:[.7,1.15],jeito:'pe',tam:.21,acao:'Relinchar'},
  pato:{nome:'pato',cor:'#ffd02e',a:[.6,1.1],jeito:'pe',tam:.15,acao:'Grasnar'},
  bola:{nome:'bola',fem:1,cor:'#ef3e4a',a:[1,1],jeito:'bola',tam:.11,acao:'Quicar'},
  caixa:{nome:'caixa surpresa',fem:1,cor:'#7a4fd0',a:[.7,1.3],jeito:'solto',tam:.12,acao:'Abrir'},
  outro:{nome:'invenção',fem:1,cor:'#19b38c',a:[.3,3],jeito:'pe',tam:.18,acao:'Pular'}
};

const tom=(c,l,s=1)=>{const k=new THREE.Color(c),h={};k.getHSL(h);return k.setHSL(h.h,lim(h.s*s,0,1),lim(h.l*l,0,1))};
const contraste=c=>{const h={};new THREE.Color(c).getHSL(h);return h.l>.62?new THREE.Color('#2b3350'):new THREE.Color('#fff3dc')};

// ---------- peças ----------
const add=(G,g,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;G.add(o);pelagem(o);return o};
const caixa=(w,h,d,r)=>new RoundedBoxGeometry(w,h,d,4,Math.min(r,w/2.01,h/2.01,d/2.01));
const esf=(r,a=28)=>new THREE.SphereGeometry(r,a,Math.round(a*.7));
const cil=(r1,r2,h,n=28)=>new THREE.CylinderGeometry(r1,r2,h,n);
const cap=(r,l)=>new THREE.CapsuleGeometry(r,Math.max(l,.001),8,18);
function perfil(pts,prof,b=.02,curvo=false){const s=new THREE.Shape();if(curvo)s.setFromPoints(new THREE.CatmullRomCurve3(pts.map(p=>vec(p[0],p[1],0)),true,'catmullrom',.35).getPoints(60).map(p=>new THREE.Vector2(p.x,p.y)));else s.setFromPoints(pts.map(p=>new THREE.Vector2(...p)));
  const g=new THREE.ExtrudeGeometry(s,{depth:Math.max(prof-2*b,.001),bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelOffset:-b,bevelSegments:4,curveSegments:16});g.translate(0,0,-(prof-2*b)/2);return g}
// cantos arredondados num polígono
function redondo(p,r){const o=[];for(let i=0;i<p.length;i++){const a=p[(i+p.length-1)%p.length],b=p[i],c=p[(i+1)%p.length],u=[a[0]-b[0],a[1]-b[1]],v=[c[0]-b[0],c[1]-b[1]],U=Math.hypot(...u),W=Math.hypot(...v),k=Math.min(r,U*.45,W*.45);
    const A=[b[0]+u[0]/U*k,b[1]+u[1]/U*k],C=[b[0]+v[0]/W*k,b[1]+v[1]/W*k];for(let t=0;t<=1.001;t+=.2)o.push([(1-t)**2*A[0]+2*t*(1-t)*b[0]+t*t*C[0],(1-t)**2*A[1]+2*t*(1-t)*b[1]+t*t*C[1]])}return o}

function roda(T,r,larg,cor){const G=new THREE.Group(),p=T.m('#19191b',.92),me=T.m(cor||'#c9cdd4',.22,cor?{tx:'pintura'}:{metalness:1}),e=T.m('#26272b',.5),ch=T.m('#d5d8de',.18,{metalness:1});
  const pneu=[];for(let i=0;i<=12;i++){const a=-PI/2+PI*i/12;pneu.push(new THREE.Vector2(r*(.79+.21*Math.pow(Math.max(0,Math.cos(a)),.38)),Math.sin(a)*larg/2))}
  const g=new THREE.LatheGeometry([new THREE.Vector2(r*.62,-larg*.40),new THREE.Vector2(r*.66,-larg*.47),...pneu,new THREE.Vector2(r*.66,larg*.47),new THREE.Vector2(r*.62,larg*.40)],36);g.rotateX(PI/2);add(G,g,p);
  // sulcos da banda de rodagem
  const n=22,bl=new RoundedBoxGeometry(r*.17,r*.05,larg*.30,1,r*.012),gomo=new THREE.InstancedMesh(bl,p,n*2),mm=new THREE.Matrix4(),q=new THREE.Quaternion();for(let i=0;i<n*2;i++){const a=(i>>1)/n*PI*2+(i&1?PI/n:0);q.setFromAxisAngle(vec(0,0,1),a-PI/2);mm.compose(vec(Math.cos(a)*r*.985,Math.sin(a)*r*.985,(i&1?1:-1)*larg*.17),q,vec(1,1,1));gomo.setMatrixAt(i,mm)}G.add(gomo);
  const ar=new THREE.LatheGeometry([[.50,-.30],[.60,-.44],[.655,-.47],[.67,-.42],[.60,-.30],[.60,.30],[.67,.42],[.655,.47],[.60,.44],[.50,.30]].map(q=>new THREE.Vector2(q[0]*r,q[1]*larg)),32);ar.rotateX(PI/2);add(G,ar,me);
  const d=cil(r*.56,r*.56,larg*.40,28);d.rotateX(PI/2);add(G,d,e);
  for(let i=0;i<5;i++){const f=caixa(r*.46,r*.15,larg*.74,r*.035);f.translate(r*.33,0,0);const o=add(G,f,me);o.rotation.z=i*PI*.4}
  const c=cil(r*.17,r*.17,larg*.84,18);c.rotateX(PI/2);add(G,c,me);const z=cil(r*.09,r*.11,larg*.92,6);z.rotateX(PI/2);add(G,z,ch);return G}
// quatro rodas (ou mais) nas posições desenhadas
function rodas(G,T,xs,r,larg,z,cor){const o=[];for(const x of xs)for(const s of[1,-1]){const w=roda(T,r,larg,cor);w.position.set(x,r,s*z);G.add(w);o.push(w)}return o}
function olhos(G,T,x,y,z,r,dz,vira=0,iris){const o=[],p=T.m('#0b0807',.1,{tx:'olho'}),b=iris&&T.m('#f4efe8',.2,{tx:'olho'}),ir=iris&&T.m(iris,.2,{tx:'olho'});for(const s of[1,-1]){const e=new THREE.Group();e.position.set(x,y,z+s*dz);
    if(iris){add(e,esf(r,20),b).scale.set(.8,1,1);add(e,esf(r*.60,16),ir,r*.36,0,0);add(e,esf(r*.34,14),p,r*.66,0,0)}else add(e,esf(r*.92,18),p);e.rotation.y=-s*vira;G.add(e);o.push(e)}
  let t=1+Math.random()*3;return dt=>{t-=dt;if(t<-.12)t=1.5+Math.random()*3.5;const k=t<0?.12:1;for(const e of o)e.scale.y=k}}

// ---------- modelos ----------
// d: {w,h} (maior lado = 1), r: rodas do desenho [{x,y,r}] ou [], cab: [início,fim] da cabine
const M={
  carro(G,T,d,c){const{w,h}=d,W=.44*w,rr=d.r[0]?lim(d.r.reduce((s,q)=>s+q.r,0)/d.r.length,h*.17,h*.32):h*.235,xs=eixos(d,2,rr),cc=T.m(c,.22),es=T.m('#24262e',.5),vi=T.m('#9fd4ea',.08,{metalness:.2}),cl=T.m(contraste(c),.4);
    const b=rr*.62,mt=h*.60,[a0,a1]=d.cab||[-.24*w,.20*w],f=w/2;
    add(G,perfil(redondo([[-f,b],[f,b],[f,mt*.80],[f-.06*w,mt*.97],[-f+.05*w,mt],[-f,mt*.86]],.05*w),W,.035*w),cc);
    add(G,perfil(redondo([[a0-.05*w,mt*.93],[a1+.11*w,mt*.93],[a1,h*.96],[a0+.03*w,h*.96]],.05*w),W*.80,.03*w),vi);
    add(G,caixa(Math.max(.1,a1-a0-.03*w),h*.07,W*.80,.02),cc,(a0+a1+.03*w)/2,h*.965,0);
    for(const s of[1,-1]){add(G,caixa(.028*w,h*.36,.02,.006),cc,(a0+a1)/2,mt*1.17,s*W*.398)}
    add(G,caixa(w*.985,h*.075,W*.985,.015),es,0,b*1.1,0);add(G,caixa(w*.93,h*.014,W*1.004,.003),cl,0,mt*.74,0);
    for(const s of[1,-1]){const l=add(G,esf(h*.075,16),T.m('#fff6cf',.2,{emissive:'#ffdf80',emissiveIntensity:.6}),f-.012*w,mt*.70,s*W*.33);l.scale.x=.45;add(G,caixa(.03*w,h*.09,W*.2,.01),T.m('#c01622',.3,{emissive:'#ff1a1a',emissiveIntensity:.35}),-f+.008*w,mt*.70,s*W*.33)}
    const cr=T.m('#d5d8de',.18,{metalness:1});add(G,caixa(.016*w,h*.13,W*.44,.008),es,f-.002*w,mt*.66,0);for(let i=-1;i<2;i++)add(G,caixa(.02*w,h*.014,W*.43,.003),cr,f+.001*w,mt*.66+i*h*.036,0);
    for(const e of[1,-1]){add(G,caixa(.045*w,h*.07,W*.97,.012),cr,e*(f+.002*w),b*1.35,0);add(G,caixa(.008*w,h*.06,W*.24,.002),T.m('#f2f2ee',.5),e*(f+.027*w),b*1.38,0)}
    for(const s of[1,-1]){for(const x of[a0+.04*w,(a0+a1)/2+.01*w,a1+.07*w])add(G,caixa(.005*w,mt*.60,.006,.001),es,x,mt*.63,s*W*.4995);for(const x of[(a0+a1)/2-.045*w,a1-.0*w])add(G,caixa(.05*w,h*.022,.014,.004),cr,x,mt*.86,s*W*.502);
      add(G,caixa(.03*w,h*.085,W*.10,.012),cc,a1+.045*w,mt*1.10,s*W*.50);add(G,caixa(.004*w,h*.065,W*.08,.002),cr,a1+.028*w,mt*1.10,s*W*.50)}
    for(const x of xs){const a=cil(rr*1.22,rr*1.22,W*1.006,28);a.rotateX(PI/2);add(G,a,es,x,rr*1.02,0)}
    return{W:W*1.12,rodas:rodas(G,T,xs,rr,W*.24,W*.46),rr}},

  caminhonete(G,T,d,c){const{w,h}=d,W=.62*w,rr=lim(d.r[0]?d.r.reduce((s,q)=>s+q.r,0)/d.r.length:h*.3,h*.25,h*.33),xs=eixos(d,2,rr),K=new THREE.Group();G.add(K);const cc=T.m(c,.2),es=T.m('#23252d',.5),me=T.m('#b9bec8',.25,{metalness:.6}),vi=T.m('#8fc4de',.08,{metalness:.2}),cl=T.m(contraste(c),.4);
    const f=w/2,b=rr*1.25,mt=mix(b,h,.52),B=W*.66;let[a0,a1]=d.cab||[-.06*w,.2*w];if(a1-a0>.5*w){a0=-.08*w;a1=.2*w}
    add(K,caixa(w*.80,h*.06,B*.6,.01),es,0,b*.92,0);
    add(K,perfil(redondo([[-f*.98,b],[f*.98,b],[f*.98,mt*.93],[f*.84,mt],[-f*.98,mt]],.04*w),B,.03*w),cc);
    add(K,caixa(Math.max(.08,a0+f*.92),.02,B*.78,.006),es,(a0-f*.92)/2,mt+.004,0);
    for(const s of[1,-1])add(K,caixa(Math.max(.08,a0+f*.96),h*.09,B*.09,.012),cc,(a0-f*.96)/2,mt+h*.035,s*B*.45);
    add(K,caixa(.03*w,h*.09,B*.98,.012),cc,-f*.95,mt+h*.035,0);
    add(K,perfil(redondo([[a0,mt*.96],[a1+.12*w,mt*.96],[a1,h*.97],[a0+.015*w,h*.97]],.035*w),B*.88,.025*w),vi);
    add(K,caixa(a1-a0,h*.06,B*.88,.02),cc,(a0+a1)/2,h*.965,0);for(const s of[1,-1])add(K,caixa(.03*w,h-mt,.02,.006),cc,a0+.02*w,(h+mt)/2,s*B*.435);
    for(let i=0;i<4;i++)add(K,esf(h*.045,14),T.m('#fff6cf',.2,{emissive:'#ffdf80',emissiveIntensity:.7}),a0+.02*w,h*1.02,(i-1.5)*B*.22);
    for(const s of[1,-1]){const l=add(K,esf(h*.06,16),T.m('#fff6cf',.2,{emissive:'#ffdf80',emissiveIntensity:.6}),f*.97,mix(b,mt,.62),s*B*.34);l.scale.x=.5;add(K,caixa(.02,h*.06,B*.14,.006),T.m('#c01622',.3,{emissive:'#ff1a1a',emissiveIntensity:.35}),-f*.98,mix(b,mt,.6),s*B*.34);
      add(K,perfil([[f*.55,mix(b,mt,.35)],[f*.86,mix(b,mt,.5)],[f*.2,mix(b,mt,.78)],[f*.42,mix(b,mt,.58)],[-f*.25,mix(b,mt,.62)],[f*.18,mix(b,mt,.42)]],.012,.002),cl,0,0,s*B*.5)}
    for(const s of[1,-1]){for(const x of[a0+.01*w,a1+.075*w])add(K,caixa(.005*w,(mt-b)*.8,.006,.001),es,x,mix(b,mt,.5),s*B*.5);add(K,caixa(.045*w,h*.02,.014,.004),me,a0+.055*w,mix(b,mt,.84),s*B*.503);add(K,caixa(.03*w,h*.085,B*.10,.01),es,a1+.06*w,mt*1.07,s*B*.52)}
    add(K,caixa(.03*w,h*.11,B*.42,.01),me,f*.985,mix(b,mt,.42),0);add(K,caixa(.05*w,h*.05,B*.95,.015),me,f*1.0,b*1.02,0);
    for(const x of xs){const e=cil(.018*w,.018*w,W*.8,12);e.rotateX(PI/2);add(G,e,me,x,rr,0);for(const s of[1,-1]){const m=add(K,cil(.022*w,.022*w,b*.55,10),T.m('#ffcf33',.3),x,b*.82,s*B*.3);m.rotation.x=s*.25}}
    let y=0,vy=0;return{W,rodas:rodas(G,T,xs,rr,W*.28,W*.39,'#e9e6dd'),rr,vivo(s,dt){vy+=(-420*y-16*vy+(s.batida||0)*-6+Math.abs(s.v)*Math.sin(s.t*31)*1.2)*dt;y=lim(y+vy*dt,-.05,.05);K.position.y=y;K.rotation.z=lim(s.ac*.05,-.09,.09);K.rotation.x=lim(s.giro*s.v*.05,-.1,.1)}}},

  onibus(G,T,d,c){const{w,h}=d,W=.42*w,rr=lim(d.r[0]?d.r.reduce((s,q)=>s+q.r,0)/d.r.length:h*.18,h*.13,h*.22),xs=eixos(d,2,rr),cc=T.m(c,.25),es=T.m('#23252d',.5),vi=T.m('#a9d8ea',.08,{metalness:.2}),cl=T.m(contraste(c),.4),b=rr*.7;
    add(G,caixa(w,h*.98-b,W,.06*w),cc,0,(h*.98+b)/2,0);add(G,caixa(w*.93,h*.05,W*.9,.02),cl,0,h*.985,0);add(G,caixa(w*1.002,h*.05,W*1.012,.01),cl,0,h*.47,0);add(G,caixa(w*.98,h*.08,W*.99,.02),es,0,b*1.05,0);
    const n=Math.max(3,Math.round(w*.84/(h*.34))),p=w*.86/n;for(let i=0;i<n;i++)add(G,caixa(p*.82,h*.27,W*1.02,.012),vi,-w*.45+p*(i+.5),h*.71,0);
    add(G,caixa(.03*w,h*.36,W*.86,.02),vi,w*.492,h*.69,0);add(G,caixa(.02*w,h*.07,W*.5,.008),T.m('#ffe07a',.3,{emissive:'#ffb52e',emissiveIntensity:.5}),w*.497,h*.915,0);
    for(const s of[1,-1]){add(G,esf(h*.05,14),T.m('#fff6cf',.2,{emissive:'#ffdf80',emissiveIntensity:.6}),w*.49,h*.3,s*W*.36);add(G,caixa(.015*w,h*.08,W*.12,.006),T.m('#c01622',.3),-w*.497,h*.32,s*W*.36);add(G,esf(h*.045,12),es,w*.52,h*.66,s*W*.52)}
    const cr=T.m('#d5d8de',.18,{metalness:1});for(const e of[1,-1])add(G,caixa(.03*w,h*.06,W*.96,.012),cr,e*w*.497,b*1.25,0);for(let i=0;i<4;i++)add(G,caixa(.012*w,h*.014,W*.40,.003),cr,w*.5,h*(.24+i*.03),0);
    add(G,caixa(w*.09,h*.5,.02,.01),es,w*.36,h*.42,W*.502);add(G,caixa(w*.005,h*.46,.024,.002),cr,w*.36,h*.42,W*.502);
    for(const x of xs){const a=cil(rr*1.2,rr*1.2,W*1.016,26);a.rotateX(PI/2);add(G,a,es,x,rr,0)}
    return{W,rodas:rodas(G,T,xs,rr,W*.22,W*.43),rr}},

  trem(G,T,d,c){const{w,h}=d,W=.40*w,rr=h*.17,cc=T.m(c,.25),es=T.m('#22242c',.45),ou=T.m('#e8b23a',.25,{metalness:.5}),vm=T.m('#c9322c',.3),vi=T.m('#a9d8ea',.1),f=w/2,b=rr*1.3;
    add(G,caixa(w*.94,h*.09,W*.82,.015),es,0,b,0);const c0=-f*.96,c1=-f*.30;add(G,caixa(c1-c0,h*.60,W*.92,.03),cc,(c0+c1)/2,b+h*.32,0);add(G,caixa((c1-c0)*1.18,h*.06,W*1.08,.02),vm,(c0+c1)/2,h*.89,0);
    for(const s of[1,-1])add(G,caixa((c1-c0)*.55,h*.2,.02,.01),vi,(c0+c1)/2,h*.70,s*W*.46);
    const l=f*.80-c1,k=cil(h*.215,h*.215,l,30);k.rotateZ(PI/2);add(G,k,cc,c1+l/2,b+h*.27,0);for(const x of[.12,.5,.9]){const a=cil(h*.222,h*.222,.022,30);a.rotateZ(PI/2);add(G,a,ou,c1+l*x,b+h*.27,0)}
    const n=cil(h*.19,h*.215,.05,30);n.rotateZ(-PI/2);add(G,n,es,f*.83,b+h*.27,0);const y1=h*.99,ch=f*.55;add(G,cil(h*.085,h*.055,y1-b-h*.45,20),es,ch,(y1+b+h*.45)/2,0);add(G,cil(h*.1,h*.1,.025,20),vm,ch,y1,0);add(G,esf(h*.09,18),ou,f*.12,b+h*.47,0);
    add(G,esf(h*.06,14),T.m('#fff6cf',.2,{emissive:'#ffdf80',emissiveIntensity:.8}),f*.88,b+h*.27,0).scale.x=.6;add(G,perfil([[f*.80,rr*.4],[f*1.0,rr*.35],[f*.82,b+.01]],W*.7,.006),vm);
    const xs=[-.62*f,-.1*f,.42*f],R=rodas(G,T,xs,rr,W*.13,W*.44,'#c9322c'),bi=[];for(const s of[1,-1]){const o=add(G,caixa(xs[2]-xs[0]+.04,h*.045,.018,.006),ou,(xs[0]+xs[2])/2,rr,s*W*.53);bi.push(o)}
    return{W,rodas:R,rr,chamine:vec(ch,y1,0),vivo(s){const a=R[0].rotation.z;for(const o of bi){o.position.x=(xs[0]+xs[2])/2+Math.cos(a)*rr*.45;o.position.y=rr+Math.sin(a)*rr*.45}}}},

  aviao(G,T,d,c){const{w,h}=d,cc=T.m(c,.22),cl=T.m('#fbf7ee',.3),es=T.m('#23252d',.5),vi=T.m('#8fc4de',.08,{metalness:.2}),R=lim(h*.30,.09,.16),y=R+h*.17,W=.98*w,f=w/2;
    const p=[];for(let i=0;i<=26;i++){const t=i/26,x=-f+w*.95*t;p.push(new THREE.Vector2(R*Math.pow(Math.sin(PI*Math.pow(lim(t*.93+.07,0,1),.62)),.6)*(t<.4?mix(.42,1,Math.pow(t/.4,.8)):1)+.002,x))}
    const g=new THREE.LatheGeometry(p,30);g.rotateZ(-PI/2);add(G,g,cc,0,y,0);
    const asa=(c0,c1,e,x,yy,m,k=.02)=>{const g=perfil(redondo([[-c0/2,0],[c0/2,0],[c1/2-.05*w,e],[-c1/2-.05*w,e]],.04*w),k,k*.45);for(const s of[1,-1]){const o=add(G,g,m,x,yy,0);o.rotation.x=s*PI/2+(s>0?-.07:.07);o.scale.y=1}};
    asa(.25*w,.16*w,W/2,.07*w,y-R*.35,cl);asa(.14*w,.09*w,.2*w,-f*.84,y+R*.2,cl,.016);
    add(G,perfil(redondo([[-f*1.0,y+R*.2],[-f*.60,y+R*.45],[-f*.80,h*.99],[-f*1.0,h*.99]],.03*w),.022,.009),cc);
    const cb=add(G,esf(R*.72,22),vi,.17*w,y+R*.62,0);cb.scale.set(1.5,.8,.85);for(let i=0;i<4;i++)for(const s of[1,-1])add(G,esf(.016,10),vi,-.05*w-i*.07*w,y+R*.25,s*R*.93);
    const H=new THREE.Group();H.position.set(f*.97,y,0);G.add(H);add(H,esf(R*.3,16),T.m('#ffcf33',.3));for(let i=0;i<3;i++){const b=add(H,caixa(.014,R*1.25,.045,.006),es);b.geometry.translate(0,R*.7,0);b.rotation.x=i*PI*2/3}
    const rr=y*.32;const o=[[.2*w,W*.13],[.2*w,-W*.13],[-.36*w,0]].map(([x,z])=>{const k=roda(T,rr,.035);k.position.set(x,rr,z);G.add(k);add(G,cil(.008,.008,y-rr-R*.3,8),es,x,(y+rr-R*.3)/2,z);return k});
    return{W,rodas:o,rr,apoios:[[.2,.13],[.2,-.13],[-.36,.04],[-.36,-.04]],vivo(s,dt){H.rotation.x+=dt*(s.motor?s.voando?48:9+Math.abs(s.v)*20:0)}}},

  helicoptero(G,T,d,c){const{w,h}=d,cc=T.m(c,.22),cl=T.m('#fbf7ee',.35),es=T.m('#23252d',.45),vi=T.m('#8fc4de',.08,{metalness:.2}),R=lim(h*.33,.12,.24),y=R+h*.14,cx=.17*w,W=.40*w,f=w/2;
    const b=add(G,esf(R,30),cc,cx,y,0);b.scale.set(1.25,1,.92);const v=add(G,esf(R*.93,30),vi,cx+R*.42,y+R*.14,0);v.scale.set(1.0,.88,.9);
    const l=cx+f*.93,t=cil(R*.13,R*.38,l,20);t.rotateZ(PI/2);add(G,t,cc,-f*.93+l/2,y+R*.22,0);add(G,perfil(redondo([[-f,y+R*.1],[-f*.78,y+R*.25],[-f*.92,y+R*1.15],[-f*1.02,y+R*1.15]],.02),.03,.01),cl);
    add(G,cil(.022,.03,h-y-R*.75,14),es,cx-R*.1,(h+y+R*.75)/2,0);const H=new THREE.Group();H.position.set(cx-R*.1,h*.985,0);G.add(H);add(H,cil(.04,.05,.035,18),es);const L=Math.min(.40*w+.06,.46);for(let i=0;i<4;i++){const p=add(H,caixa(L,.01,.05,.004),i%2?es:cl);p.geometry.translate(L/2,0,0);p.rotation.y=i*PI/2}
    const K=new THREE.Group();K.position.set(-f*.95,y+R*.62,.035);G.add(K);for(let i=0;i<3;i++){const p=add(K,caixa(.022,R*.6,.008,.003),es);p.geometry.translate(0,R*.3,0);p.rotation.z=i*PI*2/3}
    for(const s of[1,-1]){const e=cap(.016,.46*w);e.rotateZ(PI/2);add(G,e,es,cx-.02,.017,s*W*.42);for(const x of[-.11,.11]){const p=add(G,cil(.01,.01,y*.75,8),es,cx+x*w,y*.36,s*W*.34);p.rotation.x=-s*.32}}
    add(G,caixa(R*1.1,.03,W*.66,.012),cl,cx-R*.25,y-R*.2,0);
    let g=0;return{W:W*1.0,rodas:[],rr:1,apoios:[[.38,.42],[.38,-.42],[-.1,.42],[-.1,-.42]],vivo(s,dt){g=mix(g,s.motor?s.voando?34:16:0,1-Math.exp(-dt*2));H.rotation.y+=g*dt;K.rotation.z+=g*1.4*dt}}},

  disco(G,T,d,c){const{w,h}=d,me=T.m(tom(c,1.25),.26,{metalness:1}),es=T.m('#2a2d3a',.35,{metalness:.3}),vi=T.m('#b7f5e6',.05,{transparent:true,opacity:.42}),v=T.m('#6fd64a',.4),R=w/2,m=h*.36;
    add(G,new THREE.LatheGeometry([[.001,h*.06],[R*.34,h*.07],[R*.72,m*.72],[R*.97,m*.94],[R,m],[R*.97,m*1.08],[R*.62,m*1.42],[R*.44,m*1.6],[.001,m*1.6]].map(p=>new THREE.Vector2(...p)),48),me);
    add(G,cil(R*.46,R*.46,h*.04,40),es,0,m*1.62,0);const q=add(G,new THREE.SphereGeometry(R*.43,30,16,0,PI*2,0,PI/2),vi,0,m*1.62,0);q.scale.y=(h-m*1.62)/(R*.43);q.castShadow=false;q.renderOrder=3;
    const A=new THREE.Group();A.position.y=m*1.62;G.add(A);const hh=h-m*1.62;add(A,esf(hh*.26,20),v,0,hh*.5,0).scale.set(1,1.1,1.15);add(A,cil(hh*.1,hh*.2,hh*.35,16),v,0,hh*.14,0);const pi=olhos(A,T,hh*.19,hh*.54,0,hh*.08,hh*.12);
    const lz=[];for(let i=0;i<10;i++){const a=i*PI/5,l=T.m('#fff',.3,{emissive:new THREE.Color().setHSL(i/10,.95,.55),emissiveIntensity:1});l.color.set(l.emissive);lz.push(l);add(G,esf(R*.06,12),l,Math.cos(a)*R*.83,m*1.18,Math.sin(a)*R*.83)}
    for(let i=0;i<3;i++){const a=i*PI*2/3+.5;add(G,cil(.016,.022,h*.16,10),es,Math.cos(a)*R*.5,h*.09,Math.sin(a)*R*.5);add(G,esf(.03,12),es,Math.cos(a)*R*.5,.02,Math.sin(a)*R*.5)}
    return{W:w,rodas:[],rr:1,tomba:.22,apoios:[[.27,.27],[.27,-.27],[-.27,.27],[-.27,-.27]],raio:vec(0,h*.06,0),vivo(s,dt){pi(dt);A.rotation.y=Math.sin(s.t*.8)*.7;lz.forEach((l,i)=>l.emissiveIntensity=.25+1.6*Math.pow(.5+.5*Math.sin(s.t*7-i*.63*2),3))}}},

  barco(G,T,d,c){const{w,h}=d,W=.36*w,cc=T.m(c,.25),ma=T.m('#a8713f',.6,{tx:'madeira'}),ve=T.m('#f6efe0',.7,{side:THREE.DoubleSide,tx:'vela'}),v2=T.m(tom(c,1.05),.7,{side:THREE.DoubleSide,tx:'vela'}),es=T.m('#23252d',.5),f=w/2,rr=.055,cas=Math.min(h*.3,.26),y0=rr*.7;
    const g=perfil(redondo([[-f*.80,y0],[f*.55,y0],[f*1.0,y0+cas],[-f*.96,y0+cas]],.05),W,.05);{const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)/f,k=x>0?Math.sqrt(Math.max(.02,1-x*x*.97)):1-.12*x*x;p.setZ(i,p.getZ(i)*k)}g.computeVertexNormals()}add(G,g,cc);
    add(G,caixa(f*1.45,.014,W*.7,.005),ma,-f*.16,y0+cas,0);const mx=-.02*w,y1=y0+cas;add(G,cil(.013,.018,h-y1,12),ma,mx,(h+y1)/2,0);
    const V_=(p,m)=>{const g=new THREE.PlaneGeometry(1,1,12,12),a=g.attributes.position;for(let i=0;i<a.count;i++){const u=a.getX(i)+.5,v=a.getY(i)+.5,k=u*(1-v),x=p[0][0]*(1-k-v)+p[1][0]*k+p[2][0]*v,y=p[0][1]*(1-k-v)+p[1][1]*k+p[2][1]*v;a.setXYZ(i,x,y,Math.sin(PI*lim(k+v*.5,0,1))*.07*(1-v))}g.computeVertexNormals();return add(G,g,m)};
    const e1=V_([[mx-.02,y1+.06],[-f*.92,y1+.06],[mx-.02,h*.97]],ve),e2=V_([[mx+.02,y1+.05],[f*.86,y1+.05],[mx+.02,h*.88]],v2);add(G,caixa(.13,.06,.004,.002),T.m('#ffcf33',.5),mx-.06,h*1.0,0);
    for(const s of[1,-1])for(const x of[-.35,0,.35]){const q=new THREE.TorusGeometry(.026,.009,8,18);add(G,q,ve,x*w*.8,y0+cas*.62,s*W*(x>.2?.43:.5))}
    const o=rodas(G,T,[-.27*w,.22*w],rr,.04,W*.36);return{W,rodas:o,rr,chamine:null,vivo(s){e1.rotation.y=e2.rotation.y=Math.sin(s.t*1.7)*.05;G.children[0].parent.rotation.x=s.motor?Math.sin(s.t*2.1)*.035:0}}},

  boneco(G,T,d,c){const{w,h}=d,cc=T.m(c,.9,{tx:'tecido'}),ca=T.m('#2c3d5e',.9,{tx:'tecido'}),pe=T.m('#e8b48c',.5,{tx:'pele'}),cb=T.m('#4a2a1a',.6,{tx:'cabelo'}),es=T.m('#23252d',.5),R=lim(h*.135,.1,.17),q=h*.42,om=h-2*R-h*.03,B=lim(w*.17,.07,.13);
    const X=new THREE.Group();G.add(X);const N=new THREE.Group();N.position.y=q;X.add(N);const t=add(N,cap(B,om-q-B*.7),cc,0,(om-q)/2,0);t.scale.set(.78,1,1.12);add(N,cap(B*.92,.01),ca,0,.0,0).scale.set(.8,.7,1.12);
    const Hd=new THREE.Group();Hd.position.y=om-q+R*.92;N.add(Hd);add(N,cil(R*.3,R*.34,R*.4,14),pe,0,om-q,0);add(Hd,esf(R,28),pe);const k=add(Hd,new THREE.SphereGeometry(R*1.06,28,16,0,PI*2,0,PI*.52),cb,-R*.06,R*.06,0);k.rotation.z=.42;
    const pi=olhos(Hd,T,R*.80,R*.05,0,R*.15,R*.34,.35,'#5b3a20');const s=add(Hd,new THREE.TorusGeometry(R*.4,R*.05,8,18,PI),T.m('#a63d3a',.5),R*.86,-R*.22,0);s.rotation.set(0,PI/2,PI);for(const z of[1,-1]){add(Hd,esf(R*.17,12),pe,0,0,z*R);const f=add(Hd,esf(R*.14,12),T.m('#f09a86',.6),R*.80,-R*.24,z*R*.55);f.scale.x=.3}
    const mem=(L,r,m,mp,p)=>{const A=new THREE.Group(),a=L*.5;add(A,cap(r,a-r*.6),m,0,-a/2,0);const C=new THREE.Group();C.position.y=-a;A.add(C);add(C,cap(r*.9,a-r*.8),m,0,-a/2,0);if(p){const s=add(C,caixa(r*3.1,r*1.5,r*2.1,r*.7),mp,r*.6,-a+r*.35,0)}else add(C,esf(r*1.25,14),mp,0,-a,0);return{A,C}};
    const Lb=lim(Math.max((w/2-B)*1.05,h*.27),h*.2,h*.4),br=[1,-1].map(z=>{const m=mem(Lb,B*.34,cc,pe);m.A.position.set(0,om-q-B*.5,z*B*1.05);N.add(m.A);return m}),pr=[1,-1].map(z=>{const m=mem(q,B*.42,ca,es,1);m.A.position.set(0,q,z*B*.55);X.add(m.A);return m});
    let f=0,a=0;return{W:Math.max(w*.62,B*3.4),L:B*2.6,frontal:1,rodas:[],rr:1,vivo(s,dt){pi(dt);f+=dt*(3+Math.abs(s.v)*5)*(Math.abs(s.v)>.04||Math.abs(s.giro)>.3?1:0);a=mix(a,s.chao?lim(Math.abs(s.v)*1.6+Math.abs(s.giro)*.3,0,.85):1.2,1-Math.exp(-dt*9));const S=Math.sin(f*2),C=Math.cos(f*2);
        pr[0].A.rotation.z=S*a;pr[1].A.rotation.z=-S*a;pr[0].C.rotation.z=-Math.max(0,C)*a*1.1;pr[1].C.rotation.z=-Math.max(0,-C)*a*1.1;const ac=s.acao>0?1:0,ar=s.chao?0:1;
        br.forEach((b,i)=>{const z=i?-1:1;b.A.rotation.z=mix(-S*z*a*.9,0,Math.max(ac,ar));b.A.rotation.x=mix(-z*.22,-z*(2.5+Math.sin(s.t*14)*.35),Math.max(i?ar:ac,ar));b.C.rotation.z=.35+a*.4});X.position.y=Math.abs(C)*a*.03*h;N.rotation.y=S*a*.18;N.rotation.z=-a*.08;Hd.rotation.y=-N.rotation.y+Math.sin(s.t*.6)*.25*(1-a);N.position.y=q+Math.sin(s.t*2.4)*.006}}},

  neve(G,T,d,c){const{w,h}=d,ne=T.m('#f7f9ff',.9,{tx:'neve'}),ca=T.m('#ff8a26',.5),es=T.m('#1f1f26',.5),cc=T.m(c,.9,{tx:'tecido'}),ma=T.m('#6a4527',.8,{tx:'madeira'});const R1=h*.235,R2=h*.17,R3=h*.125,X=new THREE.Group();G.add(X);
    add(X,esf(R1,34),ne,0,R1*.93,0);const y2=R1*1.86+R2*.66,B=new THREE.Group();B.position.y=y2;X.add(B);add(B,esf(R2,30),ne);const Hd=new THREE.Group();Hd.position.y=R2*.86+R3*.8;B.add(Hd);add(Hd,esf(R3,28),ne);const pi=olhos(Hd,T,R3*.84,R3*.22,0,R3*.14,R3*.36,.3);
    const n=new THREE.ConeGeometry(R3*.17,R3*.95,16);n.rotateZ(-PI/2);add(Hd,n,ca,R3*1.35,-R3*.08,0);for(let i=-2;i<=2;i++)add(Hd,esf(R3*.065,8),es,R3*.9*Math.cos(i*.2),-R3*.42+Math.abs(i)*R3*.08,i*R3*.17);
    for(const y of[.45,0,-.45])add(B,esf(R2*.09,12),es,R2*Math.cos(Math.asin(y))*.99,R2*y,0);const k=add(B,new THREE.TorusGeometry(R3*.92,R3*.24,12,30),cc,0,R2*.88,0);k.rotation.x=PI/2;const po=add(B,caixa(R3*.2,R2*.9,R3*.42,.015),cc,R2*.78,R2*.36,R3*.6);po.rotation.z=.35;
    add(Hd,cil(R3*1.2,R3*1.2,R3*.12,28),es,0,R3*.72,0);add(Hd,cil(R3*.72,R3*.78,R3*1.0,28),es,0,R3*1.2,0);add(Hd,cil(R3*.79,R3*.79,R3*.22,28),cc,0,R3*.9,0);
    const br=[1,-1].map(z=>{const A=new THREE.Group();A.position.set(0,R2*.2,z*R2*.85);const L=Math.max(w*.5-R2*.6,h*.16);const g=add(A,cil(.009,.014,L,8),ma,0,0,z*L/2);g.rotation.x=PI/2;for(const a of[.6,-.5]){const f=add(A,cil(.006,.008,L*.3,6),ma,0,a*L*.12,z*L*.92);f.rotation.x=z*(PI/2-a)}B.add(A);return A});
    let f=0;return{W:R1*2,L:R1*1.9,frontal:1,rodas:[],rr:1,vivo(s,dt){pi(dt);const m=lim(Math.abs(s.v)*3+Math.abs(s.giro),0,1);f+=dt*9*m;const k=Math.sin(f);X.rotation.x=k*.13*m;X.position.y=Math.abs(k)*.03*m;X.scale.y=1+(s.chao?Math.sin(s.t*2.2)*.008:.05);Hd.rotation.y=Math.sin(s.t*.7)*.3;br.forEach((a,i)=>{const z=i?-1:1;a.rotation.x=-z*(.35+(s.acao>0||!s.chao?.8+Math.sin(s.t*15)*.25:Math.sin(s.t*2+i)*.1))})}}},

  urso(G,T,d,c){const{w,h}=d,cc=T.m(c,.9,{tx:'pelo',pelo:[.034,58]}),cl=T.m(tom(c,1.45,.7),.9,{tx:'pelo',pelo:[.018,70]}),es=T.m('#241812',.3),la=T.m('#b3262a',.5,{tx:'tecido'}),R=h*.225,B=h*.235,X=new THREE.Group();G.add(X);const y=h*.14+B*.95;
    const N=new THREE.Group();N.position.y=y;X.add(N);add(N,esf(B,30),cc).scale.set(.85,1.05,.95);add(N,esf(B*.74,26),cl,B*.28,-B*.05,0).scale.set(.85,.95,.9);const H=new THREE.Group();H.position.y=B*.85+R*.72;N.add(H);add(H,esf(R,30),cc).scale.set(.92,.93,1.05);
    for(const z of[1,-1]){const o=add(H,esf(R*.36,20),cc,-R*.05,R*.78,z*R*.72);o.scale.x=.6;add(H,esf(R*.23,16),cl,R*.12,R*.78,z*R*.72).scale.x=.5}add(H,esf(R*.44,22),cl,R*.66,-R*.2,0).scale.set(.85,.78,1);add(H,esf(R*.14,14),es,R*1.05,-R*.06,0).scale.set(.7,.8,1.2);const pi=olhos(H,T,R*.76,R*.22,0,R*.12,R*.38,.4);
    for(const z of[1,-1]){const g=new THREE.ConeGeometry(R*.24,R*.42,18);g.rotateX(z*PI/2);add(N,g,la,B*.66,B*.76,-z*R*.24)}add(N,esf(R*.12,12),la,B*.72,B*.76,0);
    const br=[1,-1].map(z=>{const A=new THREE.Group();A.position.set(0,B*.5,z*B*.8);add(A,cap(B*.27,B*.62),cc,0,-B*.42,0);add(A,esf(B*.2,14),cl,B*.12,-B*.85,0);N.add(A);return A}),pr=[1,-1].map(z=>{const A=new THREE.Group();A.position.set(0,y-B*.55,z*B*.5);const L=y-B*.55;add(A,cap(B*.33,Math.max(.01,L-B*.6)),cc,0,-L/2,0);const p=add(A,esf(B*.36,16),cc,B*.18,-L+B*.27,0);p.scale.set(1.25,.75,1);X.add(A);return A});
    let f=0,a=0;return{W:B*2.3,L:B*2.0,frontal:1,rodas:[],rr:1,vivo(s,dt){pi(dt);a=mix(a,s.chao?lim(Math.abs(s.v)*2+Math.abs(s.giro)*.4,0,.7):.7,1-Math.exp(-dt*8));f+=dt*(5+Math.abs(s.v)*5);const S=Math.sin(f);pr[0].rotation.z=S*a*.8;pr[1].rotation.z=-S*a*.8;X.rotation.x=Math.cos(f)*a*.14;const v=s.acao>0||!s.chao;br.forEach((b,i)=>{const z=i?-1:1;b.rotation.x=-z*(v?2.3+Math.sin(s.t*13)*.3:.38);b.rotation.z=v?0:-S*z*a});H.rotation.x=Math.sin(s.t*.9)*.08;H.rotation.y=Math.sin(s.t*.5)*.3*(1-a);N.scale.y=1+Math.sin(s.t*2.2)*.012}}},

  cachorro:(G,T,d,c)=>quadrupede(G,T,d,c,{orelha:'caida',focinho:1,rabo:'fino',perna:.40,pescoco:.12,cabeca:.20,pelo:.020}),
  gato:(G,T,d,c)=>quadrupede(G,T,d,c,{orelha:'ponta',focinho:.35,rabo:'longo',perna:.36,pescoco:.06,cabeca:.21,listra:1,pelo:.022}),
  cavalo:(G,T,d,c)=>quadrupede(G,T,d,c,{orelha:'ponta',focinho:1.7,rabo:'crina',perna:.48,pescoco:.34,cabeca:.13,crina:1,pelo:.008,fio:95}),
  coelho:(G,T,d,c)=>quadrupede(G,T,d,c,{orelha:'longa',focinho:.3,rabo:'pompom',perna:.2,pescoco:.04,cabeca:.20,salta:1,pelo:.026}),

  pato(G,T,d,c){const{w,h}=d,cc=T.m(c,.3,{tx:'pele'}),bi=T.m('#f07a1c',.35,{tx:'pele'}),X=new THREE.Group();G.add(X);const pr=[1,-1].map(z=>{const A=new THREE.Group();A.position.set(-.02,h*.17,z*w*.12);add(A,cil(.018,.018,h*.15,8),bi,0,-h*.08,0);const p=add(A,caixa(.15*w,.025,.11*w,.012),bi,.03,-h*.155,0);G.add(A);return A});
    const by=h*.38,B=add(X,esf(.5,34),cc,-.06*w,by,0);B.scale.set(w*.80,h*.48,w*.52);const ra=new THREE.ConeGeometry(.11*w,.26*w,20);ra.rotateZ(PI/2-.75);const rb=add(X,ra,cc,-.45*w,by+h*.15,0);rb.scale.z=1.3;
    const R=lim(h*.20,.12,.2),H=new THREE.Group();H.position.set(.23*w,h-R*1.02,0);X.add(H);add(X,cil(R*.62,R*.95,h*.26,22),cc,.20*w,h*.62,0);add(H,esf(R,28),cc);const b1=add(H,esf(R*.45,18),bi,R*1.05,-R*.1,0);b1.scale.set(1.15,.32,.95);const b2=add(H,esf(R*.4,18),bi,R*.98,-R*.26,0);b2.scale.set(1.05,.25,.85);const pi=olhos(H,T,R*.62,R*.32,0,R*.17,R*.55,.75);
    const as=[1,-1].map(z=>{const A=new THREE.Group();A.position.set(.02,by+h*.07,z*w*.24);const a=add(A,esf(.5,22),cc,-.10*w,-h*.03,0);a.scale.set(w*.44,h*.26,w*.09);X.add(A);return A});
    let f=0,a=0;return{W:w*.55,L:w*.86,rodas:[],rr:1,vivo(s,dt){pi(dt);a=mix(a,lim(Math.abs(s.v)*2.4+Math.abs(s.giro)*.4,0,.75),1-Math.exp(-dt*8));f+=dt*(7+Math.abs(s.v)*6);const S=Math.sin(f);X.rotation.x=S*a*.2;X.rotation.y=S*a*.1;pr[0].rotation.z=S*a;pr[1].rotation.z=-S*a;b2.rotation.z=s.acao>0?-.35*(.5+.5*Math.sin(s.t*26)):0;const v=!s.chao||s.acao>0?1:0;as.forEach((x,i)=>x.rotation.x=(i?1:-1)*(v*(.7+Math.sin(s.t*32)*.6)+.05));H.position.x=.23*w+Math.cos(f*2)*a*.03;rb.rotation.x=Math.sin(s.t*9)*.12}}},

  bola(G,T,d,c){const e=document.createElement('canvas');e.width=512;e.height=256;const x=e.getContext('2d'),k=[c,'#fff8ea',tom(c,.7).getStyle(),'#fff8ea','#ffc72e','#fff8ea'];k.forEach((q,i)=>{x.fillStyle=q;x.fillRect(i*512/6,0,512/6+1,256)});x.fillStyle='#fff8ea';x.fillRect(0,0,512,20);x.fillRect(0,236,512,20);
    const t=new THREE.CanvasTexture(e);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;const o=add(G,esf(.5,40),T.m('#ffffff',.25,{map:t}),0,.5,0);o.rotation.set(.5,0,.4);return{W:1,L:1,rodas:[],rr:1}},

  caixa(G,T,d,c){const{w,h}=d,cc=T.m(c,.45),fi=T.m('#ffcf33',.35),es=T.m('#2a2136',.8),e=.04,H=h*.82;for(const[a,b,x,y,z]of[[w,e,0,e/2,0]])add(G,caixa(a,b,w,.01),cc,x,y,z);
    for(const s of[1,-1]){add(G,caixa(w,H,e,.012),cc,0,H/2,s*(w-e)/2);add(G,caixa(e,H,w,.012),cc,s*(w-e)/2,H/2,0);add(G,caixa(w*.16,H,.012,.004),fi,0,H/2,s*w*.503);add(G,caixa(.012,H,w*.16,.004),fi,s*w*.503,H/2,0)}add(G,caixa(w*.92,.01,w*.92,.003),es,0,H*.5,0);
    const P=new THREE.Group();P.position.set(-w/2,H,0);G.add(P);add(P,caixa(w*1.05,h*.15,w*1.05,.02),cc,w/2,h*.075,0);add(P,caixa(w*.16,h*.155,w*1.06,.012),fi,w/2,h*.076,0);add(P,caixa(w*1.06,h*.155,w*.16,.012),fi,w/2,h*.076,0);for(const s of[1,-1]){const l=add(P,new THREE.TorusGeometry(w*.1,w*.035,10,20),fi,w/2,h*.2,s*w*.1);l.rotation.y=PI/2;l.rotation.x=s*.5}
    const S=new THREE.Group();S.position.y=H*.5;G.add(S);const mo=[];for(let i=0;i<7;i++){const t=add(S,new THREE.TorusGeometry(w*.13,w*.022,8,22),T.m('#c9ccd6',.25,{metalness:.7}),0,0,0);t.rotation.x=PI/2;mo.push(t)}const C=new THREE.Group();S.add(C);const R=w*.24;add(C,esf(R,24),T.m('#ffe3cf',.5));add(C,esf(R*.25,14),T.m('#e8302a',.3),R,0,0);const pi=olhos(C,T,R*.78,R*.3,0,R*.17,R*.36,.3),cb=T.m('#ff5a2e',.9);for(const z of[1,-1])add(C,esf(R*.5,14),cb,-R*.1,R*.35,z*R*.9);const ch=new THREE.ConeGeometry(R*.5,R*1.0,20);add(C,ch,cc,0,R*1.25,0);add(C,esf(R*.18,10),fi,0,R*1.8,0);const bo=add(C,new THREE.TorusGeometry(R*.45,R*.08,8,18,PI),T.m('#c0282a',.4),R*.80,-R*.2,0);bo.rotation.set(0,PI/2,PI);
    let x=0,vx=0,p=0;S.visible=false;return{W:w,L:w,rodas:[],rr:1,vivo(s,dt){pi(dt);const al=s.aberta?1:0;p=mix(p,al,1-Math.exp(-dt*(al?14:7)));P.rotation.z=p*1.9;for(let q=0;q<2;q++){vx+=((al?1:0)-x)*170*dt/2-vx*(al?4.2:16)*dt/2;x+=vx*dt/2}x=lim(x,0,1.7);S.visible=x>.03;C.position.y=.08+x*h*.95;C.position.x=Math.sin(s.t*7)*.05*x;C.scale.setScalar(lim(.4+x*.8,.4,1));mo.forEach((m,i)=>{const k=(i+.5)/7;m.position.y=k*(C.position.y-R*.8*x);m.position.x=C.position.x*k*k})}}}
};

function quadrupede(G,T,d,c,o){const{w,h}=d,F={tx:'pelo',pelo:[o.pelo,o.fio||66]},cc=T.m(c,.9,F),cl=T.m(tom(c,1.45,.7),.9,{tx:'pelo',pelo:[o.pelo*.8,o.fio||66]}),cd=T.m(tom(c,.5),.9,{tx:'pelo',pelo:[o.pelo*(o.crina?3.2:1),o.fio||66]}),es=T.m('#1f1a1c',.35),la=T.m('#a82226',.45),X=new THREE.Group();G.add(X);
  const pl=h*o.perna,R=lim(h*.17,.09,.19)*(o.salta?1.35:1),bw=w*.50,yb=pl+R*.75,N=new THREE.Group();N.position.y=yb;X.add(N);
  const b=cap(R,Math.max(.02,bw-R*.9));b.rotateZ(PI/2);add(N,b,cc,-w*.06,0,0).scale.set(1,1,.92);const q=add(N,esf(R*.86,22),cl,-w*.04,-R*.24,0);q.scale.set(bw/R*.62,.84,.86);
  const r=lim(h*o.cabeca,.1,.24),H=new THREE.Group(),hx=w*.5-r*(.7+o.focinho*.75),hy=h-yb-r*(o.orelha==='longa'?2.1:o.orelha==='ponta'?1.38:1.05);H.position.set(hx,hy,0);N.add(H);
  {const a=vec(w*.16,R*.15,0),e=vec(hx-r*.15,hy-r*.2,0),l=a.distanceTo(e),m=add(N,cil(r*.62,R*.78,l,20),cc,(a.x+e.x)/2,(a.y+e.y)/2,0);m.rotation.z=Math.atan2(e.y-a.y,e.x-a.x)-PI/2;const k=add(N,new THREE.TorusGeometry(r*.70,r*.13,10,26),la,mix(a.x,e.x,.72),mix(a.y,e.y,.72),0);k.rotation.set(PI/2,0,0);k.rotateY(-(m.rotation.z));if(!o.crina)add(N,esf(r*.18,12),T.m('#ffcf33',.25,{metalness:.5}),mix(a.x,e.x,.72)+r*.68,mix(a.y,e.y,.72)-r*.16,0)
    if(o.crina)for(let i=0;i<7;i++){const t=i/6;add(N,esf(r*.34,12),cd,mix(a.x-.02,e.x-r*.45,t)-R*.45*(1-t)-r*.12,mix(a.y+R*.35,e.y+r*.7,t),0).scale.set(1,1,.55)}}
  add(H,esf(r,28),cc).scale.set(1,.96,.95);const f=o.focinho,fx=r*(.62+f*.32),fo=add(H,cap(r*(f>1.2?.56:.46),r*f*.62),f>1.2?cc:cl,fx,-r*.26,0);fo.rotation.z=PI/2-(f>1.2?.42:.06);const nx=fx+r*(.42+f*.34),ny=-r*(f>1.2?.62:.12);if(f<=1.2)add(H,esf(r*.17,14),o.orelha==='longa'||o.orelha==='ponta'?T.m('#e88a92',.4):es,nx,ny,0).scale.set(.8,.75,1.15);else for(const z of[1,-1])add(H,esf(r*.09,10),es,nx-r*.02,ny,z*r*.24);
  const pi=olhos(H,T,r*.70,r*.26,0,r*(f>1.2?.17:.2),r*(f>1.2?.62:.44),f>1.2?.9:.5),bc=add(H,esf(r*.2,12),T.m('#c8565c',.5),fx+r*.12,-r*.62,0);bc.scale.set(1.3,.5,.9);bc.visible=f<=1.2;
  const or=[1,-1].map(z=>{const A=new THREE.Group();A.position.set(-r*.12,r*.72,z*r*.52);if(o.orelha==='caida'){const e=add(A,esf(r*.5,18),cd,0,-r*.36,z*r*.38);e.scale.set(.62,1.1,.3)}else if(o.orelha==='longa'){add(A,cap(r*.24,r*1.3),cc,0,r*.8,0).scale.x=.6;add(A,cap(r*.14,r*1.05),T.m('#f0a7ad',.7),r*.1,r*.8,0).scale.x=.5;A.rotation.x=z*.18}else{const e=new THREE.ConeGeometry(r*.32,r*.68,4+14);add(A,e,cc,0,r*.3,0).scale.x=.55;const i=new THREE.ConeGeometry(r*.2,r*.48,16);add(A,i,T.m('#f0a7ad',.7),r*.08,r*.24,0).scale.x=.45;A.rotation.x=z*.2}H.add(A);return A});
  if(o.listra){for(const x of[-.2,-.08,.04]){const t=add(N,new THREE.TorusGeometry(R*.93,R*.075,8,26,PI*.9),cd,x*w,0,0);t.rotation.set(0,PI/2,0);t.rotateZ(PI*.05);t.scale.set(.95,1.09,1)}for(const z of[1,-1])for(const k of[-.1,.12]){const b=add(H,cil(.004,.004,r*.9,5),T.m('#ffffff',.6),r*.85,-r*.22+k*r,z*r*.75);b.rotation.set(PI/2+k*z*1.5,0,0)}}
  const pr=[[.17,1],[.17,-1],[-.27,1],[-.27,-1]].map(([x,z],i)=>{const A=new THREE.Group();A.position.set(x*w,pl+R*.25,z*R*.55);const L=pl+R*.25,e=R*(f>1.2?.26:.34)*(o.salta?.85:1);add(A,cap(e,Math.max(.005,L-e*2)),cc,0,-L/2,0);const p=add(A,esf(e*1.25,14),f>1.2?es:cl,e*.4,-L+e*.8,0);p.scale.set(o.salta&&i>1?2:1.25,.72,1);X.add(A);if(o.salta&&i>1)add(A,esf(R*.6,18),cc,0,R*.05,0).scale.set(1.1,1.1,.6);return A});
  const Rb=new THREE.Group();Rb.position.set(-w*.06-bw/2-R*.25,R*.45,0);N.add(Rb);const seg=[];
  if(o.rabo==='pompom')add(Rb,esf(R*.42,18),T.m('#fffaf2',.9,{tx:'pelo',pelo:[.03,60]}),-R*.2,0,0);
  else if(o.rabo==='crina'){for(let i=0;i<6;i++)add(Rb,esf(R*(.42-.03*i),12),cd,-R*(.15+.28*Math.sin(i*.45)),R*(.12-i*.34),0)}
  else{let p=Rb;const n=o.rabo==='longo'?9:5,l=(o.rabo==='longo'?h*.52:h*.26)/n;for(let i=0;i<n;i++){const s=new THREE.Group();s.position.y=i?l:0;add(s,cap(R*(.24-.012*i),l*.8),i===n-1&&o.listra?cd:cc,0,l/2,0);p.add(s);seg.push(s);p=s}seg[0].rotation.z=o.rabo==='longo'?1.0:.75}
  let t=0,a=0;return{W:R*2.2,L:w*.86,rodas:[],rr:1,vivo(s,dt){pi(dt);a=mix(a,s.chao?lim(Math.abs(s.v)*1.5+Math.abs(s.giro)*.25,0,.8):.5,1-Math.exp(-dt*9));t+=dt*(4+Math.abs(s.v)*7);const S=Math.sin(t*1.6);
      if(o.salta){const j=Math.max(0,S)*Math.min(1,a*2.2);X.position.y=j*h*.16;X.rotation.z=Math.cos(t*1.6)*a*.32;pr[0].rotation.z=pr[1].rotation.z=S*a*1.1;pr[2].rotation.z=pr[3].rotation.z=-S*a*1.2}
      else{pr[0].rotation.z=S*a;pr[3].rotation.z=S*a*.95;pr[1].rotation.z=-S*a;pr[2].rotation.z=-S*a*.95;X.position.y=Math.abs(Math.cos(t*1.6))*a*.03*h}
      H.rotation.z=Math.sin(t*3.2)*a*.09+(s.acao>0?.28+Math.sin(s.t*24)*.1:Math.sin(s.t*1.1)*.05);H.rotation.y=Math.sin(s.t*.55)*.4*(1-a);bc.position.y=-r*(.55+(s.acao>0?.16*(1+Math.sin(s.t*24)):0));
      or.forEach((e,i)=>{const z=i?-1:1;e.rotation.z=(o.orelha==='longa'?.18:0)+Math.sin(t*3.2+.6)*a*.25+(s.chao?0:.5);});
      if(o.rabo==='fino')seg.forEach((g,i)=>g.rotation.x=Math.sin(s.t*13-i*.5)*.22);else if(o.rabo==='longo')seg.forEach((g,i)=>{g.rotation.x=Math.sin(s.t*2-i*.55)*.13;if(i)g.rotation.z=-.20+Math.sin(s.t*1.4-i*.4)*.1});else Rb.rotation.x=Math.sin(s.t*3)*.25}}}

// posições dos eixos: usa as rodas desenhadas quando fazem sentido
function eixos(d,n,rr){const f=d.w/2-rr*1.02;let x=d.r.map(q=>q.x).sort((a,b)=>a-b);if(x.length>=2){x=x.length>3&&n===2?[x[0],x[x.length-1]]:x.slice(0,3);x=x.map(q=>lim(q,-f,f));if(x[x.length-1]-x[0]>rr*2.6&&x.every((q,i)=>!i||q-x[i-1]>rr*2.02))return x}return[-d.w*.29,d.w*.29]}

// ---------- invenção: infla a silhueta desenhada, como um balão, com os traços por cima ----------
function inflar(G,T,d,c,des){const{w,h}=d,N=64,cc=new THREE.Color(c),cv=document.createElement('canvas');cv.width=cv.height=512;const x=cv.getContext('2d'),E=512/N;
  // coordenadas do desenho (0..1 no maior lado) para a grade, com margem
  const mg=5,e=(N-2*mg),px=p=>[(p[0]+w/2)*e+mg+(1-w)*e/2,(h-p[1])*e+mg+(1-h)*e/2],tr=des.map(t=>t.map(px));
  const g=document.createElement('canvas');g.width=g.height=N;const y=g.getContext('2d',{willReadFrequently:true});y.lineWidth=2.6;y.lineCap=y.lineJoin='round';y.strokeStyle='#fff';for(const t of tr){y.beginPath();t.forEach((p,i)=>i?y.lineTo(...p):y.moveTo(...p));if(t.length===1)y.lineTo(t[0][0]+.1,t[0][1]);if(t.length>8&&Math.hypot(t[0][0]-t.at(-1)[0],t[0][1]-t.at(-1)[1])<9)y.closePath();y.stroke()}
  const a=y.getImageData(0,0,N,N).data,m=new Float32Array(N*N).fill(1),fila=[0];m[0]=0;while(fila.length){const k=fila.pop(),i=k%N,j=k/N|0;for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=i+u,Y=j+v,q=Y*N+X;if(X<0||Y<0||X>=N||Y>=N||!m[q]||a[q*4+3]>110)continue;m[q]=0;fila.push(q)}}
  // distância até a borda → espessura
  const D=new Float32Array(N*N);for(let k=0;k<N*N;k++)D[k]=m[k]?99:0;const R2=Math.SQRT2;for(let r=0;r<2;r++){for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){const k=j*N+i;D[k]=Math.min(D[k],D[k-1]+1,D[k-N]+1,D[k-N-1]+R2,D[k-N+1]+R2)}for(let j=N-2;j>0;j--)for(let i=N-2;i>0;i--){const k=j*N+i;D[k]=Math.min(D[k],D[k+1]+1,D[k+N]+1,D[k+N+1]+R2,D[k+N-1]+R2)}}
  let F=new Float32Array(N*N);for(let k=0;k<N*N;k++)F[k]=D[k]>0?Math.sqrt(1-(1-Math.min(D[k]/11,1))**2)*.13+.012:0;for(let r=0;r<3;r++){const B=F.slice();for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){const k=j*N+i;if(D[k])F[k]=(B[k]*4+B[k-1]+B[k+1]+B[k-N]+B[k+N])/8}}
  // vértices das células cheias; a borda é suavizada
  const id=new Int32Array(N*N).fill(-1),P=[],U=[],I=[];const viz=(i,j)=>{let sx=0,sy=0,n=0;for(let v=-2;v<=2;v++)for(let u=-2;u<=2;u++){const q=(j+v)*N+i+u;if(D[q]>0){sx+=u;sy+=v;n++}}return[n<24?sx/n*.9:0,n<24?sy/n*.9:0]};let n=0;
  for(let j=2;j<N-2;j++)for(let i=2;i<N-2;i++){const k=j*N+i;if(!(D[k]>0))continue;const[u,v]=viz(i,j),X=i+.5+u,Y=j+.5+v;id[k]=n++;P.push((X-mg-(1-w)*e/2)/e-w/2,h-(Y-mg-(1-h)*e/2)/e,F[k]);U.push(X/N,1-Y/N)}
  const nn=n;for(let i=0;i<nn;i++){P.push(P[i*3],P[i*3+1],-P[i*3+2]);U.push(U[i*2],U[i*2+1])}
  for(let j=2;j<N-3;j++)for(let i=2;i<N-3;i++){const A=id[j*N+i],B=id[j*N+i+1],C=id[(j+1)*N+i],E_=id[(j+1)*N+i+1];const f=(a,b,c)=>{if(a<0||b<0||c<0)return;I.push(a,c,b,a+nn,b+nn,c+nn)};if(A>=0&&E_>=0){f(A,B,E_);f(A,E_,C)}else{f(A,B,C);f(B,E_,C)}}
  // costura da borda: une frente e verso nas arestas usadas uma vez só
  const ar=new Map();for(let i=0;i<I.length;i+=6){const t=[I[i],I[i+1],I[i+2]];for(let q=0;q<3;q++){const a=t[q],b=t[(q+1)%3],k=a<b?a*1e5+b:b*1e5+a;ar.set(k,ar.has(k)?null:[a,b])}}for(const v of ar.values())if(v)I.push(v[0],v[0]+nn,v[1],v[1],v[0]+nn,v[1]+nn);
  const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(P,3));ge.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));ge.setIndex(I);ge.computeVertexNormals();
  x.fillStyle='#'+cc.getHexString();x.fillRect(0,0,512,512);x.lineWidth=11;x.lineCap=x.lineJoin='round';x.strokeStyle=tom(c,.45).getStyle();for(const t of tr){x.beginPath();t.forEach((p,i)=>i?x.lineTo(p[0]*E,p[1]*E):x.moveTo(p[0]*E,p[1]*E));x.stroke()}
  const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=4;const X=new THREE.Group();G.add(X);const pe=Math.min(.1,h*.14),corpo=new THREE.Group();corpo.scale.set(1,(h-pe)/h,1);corpo.position.y=pe;X.add(corpo);if(nn>8)add(corpo,ge,T.m('#ffffff',.4,{map:tx,side:THREE.DoubleSide}));
  // olhos no trecho mais largo da metade de cima
  let bx=0,by=h*.7,bd=0;for(let j=2;j<N*.62;j++)for(let i=2;i<N-2;i++){const k=j*N+i,v=D[k]-j*.05;if(v>bd){bd=v;bx=(i+.5-mg-(1-w)*e/2)/e-w/2;by=h-(j+.5-mg-(1-h)*e/2)/e;var bz=F[k]}}
  const O=new THREE.Group();O.rotation.y=-PI/2;O.position.set(bx,by,(bz||.05));corpo.add(O);const ro=lim(bd/N*.42,.03,.075),pi=olhos(O,T,0,0,0,ro,ro*1.15);
  const bs=T.m(tom(c,.5),.6),pr=[1,-1].map(s=>{const A=new THREE.Group();// a perna sobe até encontrar o corpo; se não há corpo em cima do pé, procura o ponto mais próximo que tenha
    let ax=0,ay=h,q=1e9;for(let i=2;i<N-2;i++){let j=N-3;while(j>2&&!(D[j*N+i]>1.4))j--;if(j<=2)continue;const X=(i+.5-mg-(1-w)*e/2)/e-w/2,Y=h-(j-mg-(1-h)*e/2)/e,v=Math.abs(X-s*Math.min(.14,w*.2))+Math.max(0,Y-.02)*.9;if(X*s>.03&&v<q){q=v;ax=X;ay=Y}}if(q>1e8){ax=s*.05;ay=.02}
    ay=ay*(h-pe)/h+pe+.03;A.position.set(ax,ay,0);const pb=cil(.018,.018,ay-pe*.2,10);pb.translate(0,-(ay-pe*.2)/2,0);add(A,pb,bs);const p=add(A,esf(pe*.42,14),bs,0,-ay+pe*.25,pe*.2);p.scale.set(1,.6,1.5);X.add(A);return A});
  let f=0,q=0;return{W:Math.min(w,1)*.8,L:.26,frontal:1,rodas:[],rr:1,vivo(s,dt){pi(dt);q=mix(q,lim(Math.abs(s.v)*2.2+Math.abs(s.giro)*.4,0,.8),1-Math.exp(-dt*8));f+=dt*(6+Math.abs(s.v)*5);const S=Math.sin(f);pr[0].rotation.x=S*q;pr[1].rotation.x=-S*q;X.rotation.z=S*q*.12;corpo.scale.y=(h-pe)/h*(1+Math.sin(s.t*3)*.015+(s.chao?0:.06));X.position.y=Math.abs(Math.cos(f))*q*.03}}}

// ---------- montagem ----------
// des: {w,h,rodas,cab,tracos} já normalizado (reconhecer.js). Devolve o modelo pronto para a cena.
export function montar(tipo,des,cor){const t=TIPOS[tipo],T=tintas(),G=new THREE.Group(),D=new THREE.Group(),A=lim(des.h/des.w,...t.a),w=A>1?1/A:1,h=A>1?1:A,kx=w/des.w,ky=h/des.h;cor=cor||t.cor;
  const d={w,h,r:(des.rodas||[]).map(q=>({x:q.x*kx,r:q.r*Math.min(kx,ky)})),cab:des.cab?des.cab.map(q=>q*kx):null};
  const m=tipo==='outro'?inflar(D,T,d,cor,des.tracos.map(l=>l.map(p=>[p[0]*kx,p[1]*ky]))):M[tipo](D,T,d,cor);
  // modelos de frente são construídos olhando para +X também, menos a invenção, que é plana em XY
  if(tipo==='outro')D.rotation.y=PI/2;G.add(D);
  const situar=()=>{G.updateWorldMatrix(true,false);T.u.uInv.value.copy(G.matrixWorld).invert();T.u.uEsc.value=G.scale.y||1};
  const L=m.L??w;return{G,tipo,cor,largura:w,altura:h,L,W:m.W,H:h,frontal:!!m.frontal,apoios:m.apoios,rodas:m.rodas,rr:m.rr,tomba:m.tomba,chamine:m.chamine,raio:m.raio,
    tinta(v){T.u.uTinta.value=v;situar()},
    vivo(s,dt){situar();for(const r of m.rodas)r.rotation.z-=s.v*dt/m.rr;m.vivo?.(s,dt)},
    fim(){G.traverse(o=>{o.geometry?.dispose()});for(const k of T.lista){k.map?.dispose();k.dispose()}}}}
