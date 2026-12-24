// Superfícies do lugar real. Dois caminhos:
//  - Realidade aumentada (Chrome no Android): planos e profundidade medidos pelo aparelho.
//  - Câmera comum: a pessoa toca na superfície e uma rede de profundidade (olho3d.js) separa tampo, borda e objetos.
import * as THREE from 'three';
import {Superficie} from './fisica.js';
const MESA=.75; // altura suposta da mesa até o chão, em metros

// ---------- câmera comum ----------
// A rede de profundidade dá um mapa de "proximidade" sem escala. Num plano, esse valor varia em linha
// reta pela imagem: acha-se a reta que passa pelo ponto tocado e o que sobra é objeto (mais perto) ou vazio (mais longe).
export function acharPlano({w,h,d},u0,v0){let mi=1e9,ma=-1e9;for(const x of d){if(x<mi)mi=x;if(x>ma)ma=x}const R=ma-mi||1,lim=.022*R,P=[],pas=Math.max(1,Math.round(Math.max(w,h)/90));
  for(let j=0;j<h;j+=pas)for(let i=0;i<w;i+=pas){const u=i/w,v=j/h,q=Math.hypot(u-u0,v-v0);P.push([u,v,d[j*w+i],Math.exp(-q*q*7),q])}
  const perto=P.filter(p=>p[4]<.5),sem=P.filter(p=>p[4]<.05).map(p=>p[2]).sort((a,b)=>a-b),d0=sem.length?sem[sem.length>>1]:d[(v0*h|0)*w+(u0*w|0)];let bom=null,bs=-1;let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let t=0;t<500;t++){const p=perto[rnd()*perto.length|0],q=perto[rnd()*perto.length|0],x1=p[0]-u0,y1=p[1]-v0,x2=q[0]-u0,y2=q[1]-v0,D=x1*y2-x2*y1;if(Math.abs(D)<.004)continue;const z1=p[2]-d0,z2=q[2]-d0,a=(z1*y2-z2*y1)/D,b=(x1*z2-x2*z1)/D;if(b<0)continue;// mais embaixo na imagem = mais perto
    let n=0;for(const e of P)if(Math.abs(e[2]-(a*(e[0]-u0)+b*(e[1]-v0)+d0))<lim)n+=e[3];if(n>bs){bs=n;bom=[a,b,d0-a*u0-b*v0]}}
  if(!bom)return null;for(let r=0;r<4;r++){let S=[0,0,0,0,0,0,0,0,0];for(const[u,v,z,k]of P){if(Math.abs(z-(bom[0]*u+bom[1]*v+bom[2]))>lim)continue;S[0]+=k*u*u;S[1]+=k*u*v;S[2]+=k*u;S[3]+=k*v*v;S[4]+=k*v;S[5]+=k;S[6]+=k*u*z;S[7]+=k*v*z;S[8]+=k*z}
    const[A,B,C_,E,F,G,x,y,z]=S,D=A*(E*G-F*F)-B*(B*G-F*C_)+C_*(B*F-E*C_);if(Math.abs(D)<1e-9)break;bom=[(x*(E*G-F*F)-B*(y*G-F*z)+C_*(y*F-E*z))/D,(A*(y*G-F*z)-x*(B*G-F*C_)+C_*(B*z-y*C_))/D,(A*(E*z-y*F)-B*(B*z-y*C_)+x*(B*F-E*C_))/D]}
  return{p:bom,lim}}
// raio(u,v): direção na cena com 1 de avanço para a frente da câmera. onde(x,y,z): [u,v] na imagem ou null.
export function lerCena(m,u0,v0,raio,onde,olho,y,s,{chao=false,antes=null}={}){const F=acharPlano(m,u0,v0);if(!F)return null;const{w,h,d}=m,[a,b,c]=F.p,{n,est,alt}=s,T=n*n;
  // escala e desvio do mapa: proximidade = e/distância + t, ajustado sobre o próprio plano
  let sx=0,sy=0,sxx=0,sxy=0,k=0;for(let j=0;j<20;j++)for(let i=0;i<20;i++){const u=(i+.5)/20,v=(j+.5)/20,q=d[(v*h|0)*w+(u*w|0)],z=a*u+b*v+c;if(Math.abs(q-z)>F.lim)continue;const r=raio(u,v);if(r.y>-.02)continue;const x=r.y/(y-olho.y);sx+=x;sy+=z;sxx+=x*x;sxy+=x*z;k++}
  const e=(k*sxy-sx*sy)/(k*sxx-sx*sx),t=(sy-e*sx)/k;if(!(e>0)||k<12)return null;
  const classe=(u,v)=>{const q=d[Math.min(h-1,v*h|0)*w+Math.min(w-1,u*w|0)]-(a*u+b*v+c);return Math.abs(q)<F.lim?1:q>0?2:0};
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const q=onde(s.x0+(i+.5)*s.c,y,s.z0+(j+.5)*s.c);const g=j*n+i,naImg=q&&q[0]>=0&&q[1]>=0&&q[0]<1&&q[1]<1;if(naImg){est[g]=classe(q[0],q[1])?1:0;alt[g]=0}else{est[g]=antes?antes.est[g]:q?1:0;alt[g]=antes?antes.alt[g]:0}} // fora da imagem vale o que já se sabia
  ligado(s,s.idx(...pontoEm(raio(u0,v0),olho,y)));
  // o que está abaixo do tampo diz a que distância fica o chão
  const baixo=[];for(let j=0;j<h;j+=2)for(let i=0;i<w;i+=2){const u=(i+.5)/w,v=(j+.5)/h;if(classe(u,v))continue;const r=raio(u,v),pl=a*u+b*v+c-t;if(r.y>-.02||pl<=0)continue;const Y=olho.y+r.y*(y-olho.y)/r.y*pl/Math.max(d[j*w+i]-t,1e-6);if(y-Y>.2&&y-Y<3)baixo.push(y-Y)}
  objetos(m,classe,raio,olho,y,s);
  if(chao)for(let g=0;g<T;g++)if(!est[g]){est[g]=2;alt[g]=.6}
  baixo.sort((p,q)=>p-q);s.pronta();let area=0;for(const x of est)if(x)area++;return{sup:s,area:area*s.c*s.c,desce:baixo.length>w*h*.02?Math.max(.4,Math.min(1,baixo[baixo.length>>1])):MESA}}
const pontoEm=(r,o,y)=>{const z=(y-o.y)/Math.min(r.y,-.02);return[o.x+r.x*z,o.z+r.z*z]};
// fica só o pedaço de superfície ligado ao ponto tocado
function ligado(s,k){const{n,est}=s,T=n*n;if(k<0)return;if(!est[k]){let m=1e9,q=-1;for(let h=0;h<T;h++)if(est[h]){const d=(h%n-k%n)**2+((h/n|0)-(k/n|0))**2;if(d<m){m=d;q=h}}k=q}if(k<0)return;
  const v=new Uint8Array(T),f=[k];v[k]=1;while(f.length){const h=f.pop(),i=h%n,j=h/n|0;for(const[q,ok]of[[h-1,i>0],[h+1,i<n-1],[h-n,j>0],[h+n,j<n-1]])if(ok&&est[q]&&!v[q]){v[q]=1;f.push(q)}}est.set(v);
  // falhas pequenas no meio do tampo são ruído
  const vis=new Uint8Array(T);for(let h0=0;h0<T;h0++){if(est[h0]||vis[h0])continue;const f=[h0],cel=[];vis[h0]=1;while(f.length){const h=f.pop(),i=h%n,j=h/n|0;cel.push(h);for(const[q,ok]of[[h-1,i>0],[h+1,i<n-1],[h-n,j>0],[h+n,j<n-1]])if(ok&&!est[q]&&!vis[q]){vis[q]=1;f.push(q)}}if(cel.length<16)for(const h of cel)est[h]=1}}
// Cada mancha "mais perto que o tampo" é um objeto. O pé dele é o ponto mais baixo da mancha na imagem;
// a altura sai do ponto mais alto. Só se vê a frente, então a profundidade é suposta igual à largura.
function objetos({w,h,d},classe,raio,olho,y,s){const vis=new Uint8Array(w*h),{n,est,alt,c}=s,e=(i,j)=>classe((i+.5)/w,(j+.5)/h)===2;
  for(let k0=0;k0<w*h;k0++){if(vis[k0]||!e(k0%w,k0/w|0))continue;const f=[k0],col=new Map();vis[k0]=1;let N=0;
    while(f.length){const k=f.pop(),i=k%w,j=k/w|0;N++;const o=col.get(i);if(!o)col.set(i,[j,j]);else{if(j<o[0])o[0]=j;if(j>o[1])o[1]=j}for(const[q,ok]of[[k-1,i>0],[k+1,i<w-1],[k-w,j>0],[k+w,j<h-1]])if(ok&&!vis[q]&&e(q%w,q/w|0)){vis[q]=1;f.push(q)}}
    if(N<w*h*.0012)continue;const C=[];for(const[i,[j0,j1]]of col){const r=raio((i+.5)/w,(j1+1)/h);if(r.y>-.05)continue;const z=(y-olho.y)/r.y,x=r.x*z,q=r.z*z,p=Math.hypot(x,q),t=raio((i+.5)/w,(j0+.5)/h);C.push({i,p,ux:x/p,uz:q/p,t:t.y/Math.hypot(t.x,t.z)})}
    if(C.length<3)continue;C.sort((a,b)=>a.p-b.p);const p0=C[C.length*.12|0].p,L=C.map(q=>q.i),l0=Math.min(...L),l1=Math.max(...L),q0=C.find(q=>q.i===l0),q1=C.find(q=>q.i===l1),larg=Math.max(c,Math.hypot(q0.ux-q1.ux,q0.uz-q1.uz)*p0);
    const med=C.map(q=>olho.y-y+q.t*Math.max(p0,Math.min(q.p,p0+larg))).sort((a,b)=>a-b),H=Math.min(.6,med[med.length*.75|0]);if(H<.012)continue;
    for(const q of C){const a=Math.max(p0*.98,Math.min(q.p,p0+larg*.8)),m=(q.i-l0)/Math.max(1,l1-l0)*2-1,F=a+Math.max(c,Math.min(larg,.2)*Math.sqrt(Math.max(0,1-m*m)));for(let p=a;p<=F;p+=c*.5){const k=s.idx(olho.x+q.ux*p,olho.z+q.uz*p);if(k>=0&&est[k]){est[k]=2;alt[k]=Math.max(alt[k],H)}}}}
  // fecha falhas entre raios vizinhos
  for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){const k=j*n+i;if(est[k]===1&&(est[k-1]===2)+(est[k+1]===2)+(est[k-n]===2)+(est[k+n]===2)>2){est[k]=2;alt[k]=Math.max(alt[k-1],alt[k+1],alt[k-n],alt[k+n])}}}

export function chaoAbaixo(y){const f=new Superficie(y-MESA,2,.02);f.infinita=true;return f.pronta()}

// biblioteca do rastreio das mãos (MediaPipe)
const MP='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
let visao=null;export async function abrirVisao(){if(!visao)visao=(async()=>{const M=await import(MP+'/vision_bundle.mjs');return{M,fs:await M.FilesetResolver.forVisionTasks(MP+'/wasm')}})().catch(e=>{visao=null;throw e});return visao}

// ---------- realidade aumentada ----------
const C=.025,N=132,VAZIO=-1,chave=(i,j)=>(i+4096)*8192+j+4096;
export class LugarAR{
  constructor(){this.planos=new Map();this.sup=[];this.chao=null;this.t=0;this.temPlanos=false;this.temProf=false;this.m=new THREE.Matrix4();this.v=new THREE.Vector3();this.sujo=false}
  // polígonos dos planos horizontais que o aparelho encontrou
  lerPlanos(frame,ref){const l=frame.detectedPlanes;if(!l)return;this.temPlanos=true;
    for(const p of this.planos.keys())if(!l.has(p)){this.planos.delete(p);this.sujo=true}
    for(const p of l){if(p.orientation&&p.orientation!=='horizontal')continue;const a=this.planos.get(p);const pose=frame.getPose(p.planeSpace,ref);if(!pose)continue;this.m.fromArray(pose.transform.matrix);const y=this.m.elements[13];
      if(a&&a.t===p.lastChangedTime&&Math.abs(a.y-y)<.004)continue;const pol=[...p.polygon].map(q=>{this.v.set(q.x,q.y,q.z).applyMatrix4(this.m);return[this.v.x,this.v.z]});if(pol.length<3)continue;this.planos.set(p,{t:p.lastChangedTime,y,pol,s:a?.s,cel:a&&Math.abs(a.y-y)<.02?a.cel:new Map()});this.sujo=true}}
  // sem planos no navegador: cada ponto tocado pelo raio do aparelho vira um pedaço de superfície
  semear(x,y,z){let a=[...this.planos.values()].find(q=>q.seed&&Math.abs(q.y-y)<.03);if(!a){a={y,seed:[],pol:null,cel:new Map()};this.planos.set({},a)}if(a.seed.some(q=>Math.hypot(q[0]-x,q[1]-z)<.06))return;a.seed.push([x,z]);this.sujo=true}
  // profundidade: cada raio diz, para cada plano, se ali há apoio, se há um objeto em cima ou se o raio passou direto (vazio).
  // O sorteio dentro de cada quadradinho faz as medidas cobrirem todas as células. O vazio é marcado onde o raio cruza o plano, e não onde ele bate: o chão visto por baixo da mesa não abre buraco no tampo
  lerProfundidade(info,view){if(!info?.getDepthInMeters)return;this.temProf=true;const P=view.projectionMatrix,M=this.m.fromArray(view.transform.matrix),K=44,L=[...this.planos.values()],ox=M.elements[12],oy=M.elements[13],oz=M.elements[14];
    for(let j=0;j<K;j++)for(let i=0;i<K;i++){const u=(i+Math.random())/K,v=(j+Math.random())/K,d=info.getDepthInMeters(u,v);if(!(d>.12&&d<4))continue;const nx=u*2-1,ny=1-v*2;const p=this.v.set((nx+P[8])*d/P[0],(ny+P[9])*d/P[5],-d).applyMatrix4(M);
      for(const a of L){const h=p.y-a.y;if(h>.7)continue;if(h>-.04-.015*d)this.ponto(a.cel,p.x,p.z,h);else if(oy>a.y+.05){const t=(oy-a.y)/(oy-p.y);this.ponto(a.cel,ox+(p.x-ox)*t,oz+(p.z-oz)*t,VAZIO)}}}
    this.sujo=true}
  ponto(cel,x,z,h){const k=chave(Math.floor(x/C),Math.floor(z/C));let q=cel.get(k);if(!q){if(cel.size>24000)return;cel.set(k,q={h,n:0,d:0})}
    if(h>.028&&q.h>.028){q.h+=(h-q.h)*(h>q.h?.3:.03);q.n=Math.min(q.n+1,20);q.d=0} // lateral de objeto: vale a parte alta
    // mudou de verdade (alguém pôs ou tirou algo): recomeça a contagem nesta célula
    else if(Math.abs(q.h-h)>.035){if(++q.d>=3){q.h=h;q.n=1;q.d=0}}else{q.h+=(h-q.h)*.3;q.n=Math.min(q.n+1,20);q.d=0}}
  refazer(cam){this.sujo=false;const fora=[];let L=[...this.planos.values()];if(!L.length){this.sup=[];return}
    for(const a of L){let cx=0,cz=0;const pts=a.pol||a.seed;for(const p of pts){cx+=p[0]/pts.length;cz+=p[1]/pts.length}const g=v=>Math.round(v/C)*C;cx=g(cx);cz=g(cz);
      const s=a.s&&Math.abs(a.s.cx-cx)<.6&&Math.abs(a.s.cz-cz)<.6?a.s:Object.assign(new Superficie(a.y,N,C,cx,cz),{cx,cz});a.s=s;s.y=a.y;this.pintar(s,a)}
    L.sort((p,q)=>p.y-q.y);
    // o plano mais baixo é o chão se estiver bem abaixo da câmera; senão, supõe um chão embaixo da mesa
    const b=L[0],eChao=cam.y-b.y>1||L.length>1&&L.at(-1).y-b.y>.3;for(const a of L)a.s.infinita=eChao&&a===b;
    this.sup=L.map(a=>a.s);this.eChao=eChao;if(!eChao){if(!this.chao||Math.abs(this.chao.y-(b.y-MESA))>.02)this.chao=chaoAbaixo(b.y);this.sup.push(this.chao)}}
  pintar(s,a){const{n,c,est,alt}=s,i0=Math.round(s.x0/C),j0=Math.round(s.z0/C);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i,x=s.x0+(i+.5)*c,z=s.z0+(j+.5)*c;let d=a.pol?distPol(a.pol,x,z):Math.min(...a.seed.map(q=>Math.hypot(q[0]-x,q[1]-z)))-.09,e=d<=0?1:0;
      if(d<.35){const q=a.cel.get(chave(i0+i,j0+j));if(q&&q.n>=3){const h=q.h;if(Math.abs(h)<.028)e=1;else if(h>=.028&&h<.7&&d<.05){e=2;alt[k]=h}else if(h<-.05)e=0}}
      est[k]=e}
    // células soltas são ruído da profundidade
    for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){const k=j*n+i,m=est[k];if(!m)continue;let v=0;for(const q of[k-1,k+1,k-n,k+n])if(est[q]===m)v++;if(!v)est[k]=m===2?1:0}
    s.pronta()}
}
function distPol(P,x,z){let d=1e9,dentro=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[a,b]=P[i],[c,e]=P[j];if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)dentro=!dentro;const dx=c-a,dz=e-b,t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz))}return dentro?-d:d}

// ---------- o que se vê da superfície: sombra, oclusão e contorno ----------
export class Vista{
  constructor(cena,s){this.s=s;this.cena=cena;this.G=new THREE.Group();cena.add(this.G);this.v=-1;this.forca=0;
    this.mSom=new THREE.ShadowMaterial({opacity:.34,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});this.mOcl=new THREE.MeshBasicMaterial({colorWrite:false});this.refazer()}
  refazer(){const s=this.s;if(this.v===s.versao&&this.y===s.y&&this.inf===s.infinita)return;this.v=s.versao;this.y=s.y;this.inf=s.infinita;this.limpar();
    const add=(g,m,o)=>{const q=new THREE.Mesh(g,m);q.renderOrder=o;q.frustumCulled=false;this.G.add(q);return q};
    if(s.infinita){const g=new THREE.PlaneGeometry(9,9);g.rotateX(-Math.PI/2);g.translate(s.x0+s.n*s.c/2,s.y,s.z0+s.n*s.c/2);add(g,this.mSom,2).receiveShadow=true}
    const P=[],I=[],Q=[],J=[],{n,c,est,alt,x0,z0,y}=s;const quad=(p,i,a)=>{const b=p.length/3;p.push(...a);i.push(b,b+1,b+2,b,b+2,b+3)};
    for(let j=0;j<n;j++)for(let i=0;i<n;){const e=est[j*n+i];let f=i+1;if(!e){i=f;continue}const h=alt[j*n+i];while(f<n&&est[j*n+f]===e&&(e===1||Math.abs(alt[j*n+f]-h)<.012))f++;const a=x0+i*c,b=x0+f*c,z=z0+j*c,w=z+c;
      if(!s.infinita)quad(P,I,[a,y,z,a,y,w,b,y,w,b,y,z]);if(e===2&&h<.55){const t=y+h;quad(Q,J,[a,t,z,a,t,w,b,t,w,b,t,z]);quad(Q,J,[a,y,w,b,y,w,b,t,w,a,t,w]);quad(Q,J,[b,y,z,a,y,z,a,t,z,b,t,z]);quad(Q,J,[a,y,z,a,y,w,a,t,w,a,t,z]);quad(Q,J,[b,y,w,b,y,z,b,t,z,b,t,w])}i=f}
    const geo=(p,i)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(i);g.computeVertexNormals();return g};
    if(P.length){const g=geo(P,I);add(g,this.mOcl,-3);add(g,this.mSom,2).receiveShadow=true}if(Q.length){this.mOcl.side=THREE.DoubleSide;add(geo(Q,J),this.mOcl,-3)}
    if(!s.infinita){// textura suave da grade: desenha o contorno sem serrilhado
      const d=new Uint8Array(n*n*4);for(let k=0;k<n*n;k++){d[k*4]=est[k]?255:0;d[k*4+1]=est[k]===2?255:0;d[k*4+3]=255}const t=new THREE.DataTexture(d,n,n);t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;
      const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,uniforms:{t:{value:t},f:{value:this.forca},n:{value:n},q:{value:0}},
        vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:`varying vec2 v;uniform sampler2D t;uniform float f,n,q;vec2 s(vec2 p){vec2 o=vec2(0);for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)o+=texture2D(t,p+vec2(i,j)*1.3/n).rg;return o/9.;}
          void main(){vec2 a=s(v);float b=smoothstep(.2,.42,a.r)-smoothstep(.5,.78,a.r),k=smoothstep(.2,.42,a.g)-smoothstep(.5,.78,a.g);vec2 g=fract(v*n/3.)-.5;float p=smoothstep(.20,.12,length(g))*smoothstep(.7,.95,a.r)*(1.-a.g);
          vec3 c=mix(vec3(1.,.82,.2),vec3(.95,.32,.28),step(.02,k));gl_FragColor=vec4(c,(max(b,k)*.95+p*.30*(.6+.4*sin(q*3.+v.x*20.)))*f);
          #include <colorspace_fragment>
          }`});
      const g=new THREE.BufferGeometry(),w=n*c;g.setAttribute('position',new THREE.Float32BufferAttribute([x0,y,z0,x0,y,z0+w,x0+w,y,z0+w,x0+w,y,z0],3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,0,1,1,1,1,0],2));g.setIndex([0,1,2,0,2,3]);this.con=add(g,m,3)}}
  mostrar(f,t){this.forca=f;if(this.con){this.con.visible=f>.01;this.con.material.uniforms.f.value=f;this.con.material.uniforms.q.value=t}}
  limpar(){for(const m of[...this.G.children]){this.G.remove(m);m.geometry.dispose();if(m===this.con){m.material.uniforms.t.value.dispose();m.material.dispose()}}this.con=null}
  fim(){this.limpar();this.mSom.dispose();this.mOcl.dispose();this.cena.remove(this.G)}
}
