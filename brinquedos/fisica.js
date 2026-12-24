// Física dos brinquedos: corpos rígidos com pontos de apoio (rodas, pés e casco).
// Cada ponto só recebe apoio onde existe superfície embaixo dele. Por isso o brinquedo
// tomba na borda da mesa e cai, em vez de "escorregar para fora" de repente.
import * as THREE from 'three';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),lim=(x,a,b)=>Math.max(a,Math.min(b,x));
export const G=8.2,PASSO=1/300,ESP=.05; // ESP: espessura útil do tampo

// ---------- superfícies ----------
// Grade de células sobre um plano horizontal: 0 vazio, 1 apoio, 2 obstáculo com altura.
export class Superficie{
  constructor(y,n=160,c=.02,cx=0,cz=0){this.y=y;this.n=n;this.c=c;this.x0=cx-n*c/2;this.z0=cz-n*c/2;this.est=new Uint8Array(n*n);this.alt=new Float32Array(n*n);this.fundo=new Uint8Array(n*n);this.versao=0;this.infinita=false}
  idx(x,z){const i=Math.floor((x-this.x0)/this.c),j=Math.floor((z-this.z0)/this.c);return i<0||j<0||i>=this.n||j>=this.n?-1:j*this.n+i}
  contem(x,z){if(this.infinita)return true;const k=this.idx(x,z);return k>=0&&this.est[k]>0}
  livre(x,z){const k=this.idx(x,z);return k<0?this.infinita:this.est[k]===1||(this.infinita&&this.est[k]===0)}
  // chamar depois de mexer nas células: mede a que distância cada célula de obstáculo está do lado livre
  pronta(){const {n,est,fundo}=this;fundo.fill(0);let fila=[];
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i;if(est[k]===2){if(i===0||j===0||i===n-1||j===n-1||est[k-1]!==2||est[k+1]!==2||est[k-n]!==2||est[k+n]!==2){fundo[k]=1;fila.push(k)}}}
    for(let d=2;fila.length&&d<200;d++){const p=[];for(const k of fila)for(const q of[k-1,k+1,k-n,k+n])if(est[q]===2&&!fundo[q]){fundo[q]=d;p.push(q)}fila=p}
    this.versao++;return this}
  // dentro de um obstáculo: para que lado sair, quanto falta e a altura dele
  bloqueio(x,z){const k=this.idx(x,z);if(k<0||this.est[k]!==2)return null;const f=this.fundo,n=this.n,i=k%n,j=k/n|0;if(!i||!j||i===n-1||j===n-1)return null;
    // olha duas células em volta para o empurrão sair reto na face, sem serrilhado
    let gx=0,gz=0;for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++){const q=k+b*n+a;if(q>=0&&q<f.length&&f[q]<f[k]){gx+=a;gz+=b}}
    const g=Math.hypot(gx,gz)||1;return{nx:gx/g,nz:gz/g,pen:f[k]*this.c,h:this.alt[k]}}
}

export class Mundo{
  constructor(){this.sup=[];this.corpos=[];this.maos=[];this.resto=0;this.batidas=[]}
  // superfície mais alta que ainda está abaixo do ponto
  apoio(x,y,z,folga=.03){let m=null;for(const s of this.sup)if(s.y<=y+folga&&s.contem(x,z)&&(!m||s.y>m.y))m=s;return m}
  passo(dt){this.resto=Math.min(this.resto+dt,.05);while(this.resto>=PASSO){this.resto-=PASSO;this.sub(PASSO)}}
  sub(h){for(const c of this.corpos){if(c.preso)c.levado(h);else c.forcas(this,h)}
    this.pares();this.empurroes(h);
    for(const c of this.corpos)if(!c.preso)c.integrar(h)}
  // brinquedo contra brinquedo: esferas ao longo do corpo
  pares(){const C=this.corpos;for(let i=0;i<C.length;i++)for(let j=i+1;j<C.length;j++){const a=C[i],b=C[j];if(a.p.distanceToSquared(b.p)>(a.R+b.R)**2)continue;
      for(const s of a.esf)for(const t of b.esf){_d.copy(t.w).sub(s.w);const r=s.r+t.r,q=_d.lengthSq();if(q>=r*r||q<1e-10)continue;const d=Math.sqrt(q);_d.multiplyScalar(1/d);
        a.velEm(s.w,_a);b.velEm(t.w,_b);const vn=_b.sub(_a).dot(_d),m=a.m*b.m/(a.m+b.m),f=Math.max(0,m*(3200*(r-d)-22*vn));if(!f)continue;if(vn<-.35)this.batidas.push({v:-vn,p:t.w.clone(),a,b});
        _f.copy(_d).multiplyScalar(f);if(!b.preso)b.aplicar(_f,t.w);if(!a.preso)a.aplicar(_f.negate(),s.w)}}}
  // dedos reais diante da câmera empurram os brinquedos
  empurroes(){for(const d of this.maos)for(const c of this.corpos){if(c.preso)continue;for(const s of c.esf){_d.copy(s.w).sub(d.p);const r=s.r+d.r,q=_d.lengthSq();if(q>=r*r||q<1e-10)continue;const e=Math.sqrt(q);_d.y*=.15;_d.normalize();
        c.velEm(s.w,_a).sub(d.v);const f=Math.max(0,c.m*lim(900*(r-e)-14*_a.dot(_d),0,60));c.aplicar(_f.copy(_d).multiplyScalar(f),s.w);c.tocado=.5}}}
}

const _a=V(),_b=V(),_d=V(),_f=V(),_r=V(),_t=V(),_u=V(),_x=V(),_w=V(),_q=new THREE.Quaternion(),CIMA=V(0,1,0);

// ---------- corpo ----------
// jeito: 'roda' (carros), 'pe' (bonecos e bichos), 'bola', 'solto' (caixa)
export class Corpo{
  constructor({L,H,W,jeito='roda',peso=1,apoios,voa=false,hc}){
    Object.assign(this,{L,H,W,jeito,voa,m:peso,hc:hc??H*.36});
    this.p=V();this.q=new THREE.Quaternion();this.v=V();this.w=V();this.F=V();this.T=V();
    const m=this.m;this.I=jeito==='bola'?V(1,1,1).multiplyScalar(.4*m*(H/2)**2):V(H*H+W*W,L*L+W*W,L*L+H*H).multiplyScalar(m/11);
    this.R=Math.hypot(L,H,W)/2;this.preso=false;this.alvo=V();this.chao=0;this.noAr=0;this.tocado=0;this.virado=0;this.erguendo=0;this.queda=0;this.sup=null;
    // comandos: frente (-1..1), giro (-1..1), sobe (-1..1), vmax em m/s
    this.cmd={frente:0,giro:0,sobe:0,pulo:0};this.vmax=jeito==='pe'?.12+1.7*Math.max(L,H):.12+2.1*L;this.gmax=2.6;this.motor=true;this.voando=false;this.yAlvo=0;
    const hc_=this.hc;this.pts=[];
    if(jeito==='bola'){this.esf=[{l:V(),w:V(),r:H/2}]}
    else{const ap=apoios||[[.36,.42],[.36,-.42],[-.36,.42],[-.36,-.42]];for(const[x,z]of ap)this.pts.push({l:V(x*L,-hc_,z*W),tipo:jeito==='roda'?1:2});
      const vao=jeito==='roda'?H*.13:jeito==='pe'?H*.10:0;
      for(const x of[-.5,-.25,0,.25,.5])for(const z of[-.5,0,.5])this.pts.push({l:V(x*L*.96,-hc_+(vao||.0),z*W*.96),tipo:0});
      for(const x of[-.42,0,.42])for(const z of[-.42,.42])this.pts.push({l:V(x*L,H-hc_,z*W),tipo:0});
      const r=Math.min(H,Math.max(W,.3*L))/2,n=Math.max(1,Math.round(L/(r*1.7)));this.esf=[];for(let i=0;i<n;i++)this.esf.push({l:V(n>1?(i/(n-1)-.5)*(L-2*r*.9):0,H/2-hc_,0),w:V(),r})}
    for(const p of this.pts)p.w=V()}
  // posição do pé (origem do desenho 3D) para a cena
  base(o){return o.set(0,-this.hc,0).applyQuaternion(this.q).add(this.p)}
  porBase(p,q){this.q.copy(q);this.p.set(0,this.hc,0).applyQuaternion(q).add(p);this.v.set(0,0,0);this.w.set(0,0,0);this.pontos()}
  frente(o){return o.set(1,0,0).applyQuaternion(this.q)}
  pontos(){for(const s of this.esf)s.w.copy(s.l).applyQuaternion(this.q).add(this.p)}
  velEm(p,o){return o.copy(p).sub(this.p).cross(this.w).negate().add(this.v)}
  aplicar(f,p){this.F.add(f);this.T.add(_x.copy(p).sub(this.p).cross(f))}
  torque(t){this.T.add(t)}
  levado(h){this.v.copy(this.alvo).sub(this.p).multiplyScalar(12);if(this.v.lengthSq()>9)this.v.setLength(3);this.p.addScaledVector(this.v,h);
    _a.set(1,0,0).applyQuaternion(this.q);_q.setFromAxisAngle(CIMA,Math.atan2(-_a.z,_a.x));this.q.slerp(_q,1-Math.exp(-h*8));this.w.set(0,0,0);this.pontos();this.chao=0;this.noAr=0}
  forcas(M,h){
    const m=this.m,F=this.F.set(0,-G*m,0),T=this.T.set(0,0,0),c=this.cmd;this.pontos();this.tocado=Math.max(0,this.tocado-h);
    _u.set(0,1,0).applyQuaternion(this.q);const ereto=_u.y;let rodas=0,cascos=0,bate=0;const fr=this.frente(_t).clone();fr.y=0;fr.normalize();
    const parado=!this.motor;
    if(this.jeito==='bola')this.bola(M,h,fr);
    else for(const p of this.pts){
      p.w.copy(p.l).applyQuaternion(this.q).add(this.p);let N=0;this.velEm(p.w,_a);
      for(const s of M.sup){const pen=s.y-p.w.y;if(pen>0&&pen<(s.infinita?1:ESP)&&s.contem(p.w.x,p.w.z)){const f=m*(p.tipo?1500:2600)*pen-m*(p.tipo?24:16)*_a.y;if(f>N){N=f;this.sup=s}if(_a.y<-.7)bate=Math.max(bate,-_a.y)}
        if(p.w.y>s.y-.004){const b=s.bloqueio(p.w.x,p.w.z);if(b){const topo=s.y+b.h-p.w.y;
            if(topo>0&&topo<.03&&b.pen>topo)N=Math.max(N,m*1500*topo-m*24*_a.y);
            else if(topo>0){const vn=_a.x*b.nx+_a.z*b.nz,f=Math.max(0,m*lim(700*b.pen-16*vn,0,45));this.aplicar(_f.set(b.nx*f,0,b.nz*f),p.w);if(vn<-.18)M.batidas.push({v:-vn,p:p.w.clone(),a:this});this.barrado=.25}}}}
      if(N<=0)continue;N=Math.min(N,m*90);
      if(p.tipo)rodas++;else cascos++;
      _f.set(0,N,0);const mu=p.tipo===1?1.0:p.tipo===2?.9:.42;
      if(p.tipo&&ereto>.35){// roda ou pé: agarra de lado, anda para a frente
        const vf=_a.x*fr.x+_a.z*fr.z,lx=-fr.z,lz=fr.x,vl=_a.x*lx+_a.z*lz,vd=parado?0:c.frente*this.vmax,k=this.jeito==='roda'&&parado?1.2:7;
        let a=m*k*(vd-vf),b=-m*16*vl;const L_=mu*N/Math.max(1e-6,Math.hypot(a,b));if(L_<1){a*=L_;b*=L_}_f.x+=fr.x*a+lx*b;_f.z+=fr.z*a+lz*b}
      else{const vt=Math.hypot(_a.x,_a.z),k=Math.min(m*12,mu*N/Math.max(vt,1e-5));_f.x-=_a.x*k;_f.z-=_a.z*k}
      this.aplicar(_f,p.w)}
    this.rodas=rodas;const toca=rodas+cascos>0||this.jeito==='bola'&&this.chao>0;
    if(this.jeito!=='bola'){if(toca){this.chao=.08;if(this.noAr>.18&&bate)M.batidas.push({v:bate,p:this.p.clone(),a:this,queda:this.noAr});this.noAr=0}else{this.chao=Math.max(0,this.chao-h);this.noAr+=h}}
    this.barrado=Math.max(0,(this.barrado||0)-h);
    const I=this.I.y;
    if(this.voa&&this.motor&&(this.voando||c.sobe>.05)&&!this.erguendo)this.voo(M,h,fr);
    else if(rodas>=1&&this.jeito!=='bola'){
      let g=c.giro*this.gmax;if(this.jeito==='roda')g*=lim(Math.abs(this.v.x*fr.x+this.v.z*fr.z)/(this.vmax*.45),.35,1)*(c.frente<-.05?-1:1); // carro quase não gira parado; de ré, inverte
      if(parado)g=0;T.y+=lim((g-this.w.y)*I*14,-I*70,I*70)*Math.min(1,rodas/2);
      if(this.jeito==='pe'&&M.apoio(this.p.x,this.p.y,this.p.z)&&ereto>.3){_x.copy(_u).cross(CIMA);T.addScaledVector(_x,this.I.x*170);T.x-=this.w.x*this.I.x*16;T.z-=this.w.z*this.I.x*16}
      if(c.pulo&&this.chao>0){this.v.y+=c.pulo;c.pulo=0;this.chao=0}}
    if(c.pulo&&this.jeito==='bola'&&this.chao>0){this.v.y+=c.pulo;c.pulo=0}
    // caiu de lado e parou: depois de um instante, se levanta sozinho
    if(this.jeito!=='bola'){
      if(this.erguendo>0){this.erguendo-=h;_x.copy(_u).cross(CIMA);if(ereto<-.92)_x.copy(fr);T.addScaledVector(_x,this.I.z*260);T.addScaledVector(this.w,-this.I.z*22)}
      else if(toca&&ereto<.6&&this.v.lengthSq()<.02&&!this.tocado){this.virado+=h;if(this.virado>1.3){this.virado=0;this.erguendo=.75;this.v.y=Math.sqrt(2*G*(this.L*.35+.01))}}else this.virado=0}
  }
  bola(M,h,fr){const r=this.H/2,m=this.m;let N=0,sup=null;
    for(const s of M.sup){const pen=s.y-(this.p.y-r);if(pen>0&&pen<r+ESP&&this.p.y>s.y-ESP){
        if(s.contem(this.p.x,this.p.z)){N=m*1500*pen-m*9*this.v.y;sup=s}
        else{// rola sobre a quina: procura o ponto de apoio mais próximo
          let mx=0,mz=0,md=r;for(let a=0;a<12;a++)for(const e of[.4,.75]){const x=this.p.x+Math.cos(a*.5236)*r*e,z=this.p.z+Math.sin(a*.5236)*r*e;if(r*e<md&&s.contem(x,z)){md=r*e;mx=x;mz=z}}
          if(md<r){_d.set(this.p.x-mx,this.p.y-s.y,this.p.z-mz);const d=_d.length();if(d<r&&d>1e-4){_d.multiplyScalar(1/d);const f=Math.max(0,m*1500*(r-d)-m*9*this.v.dot(_d));this.aplicar(_f.copy(_d).multiplyScalar(f),this.p);this.chao=.08}}}}
      if(this.p.y-r<s.y+.5&&this.p.y>s.y)for(let a=0;a<8;a++){const x=this.p.x+Math.cos(a*.7854)*r*.9,z=this.p.z+Math.sin(a*.7854)*r*.9,b=s.bloqueio(x,z);if(b&&this.p.y<s.y+b.h+r*.3){const vn=this.v.x*b.nx+this.v.z*b.nz,f=Math.max(0,m*lim(500*b.pen-3*vn,0,60));if(vn<-.18)M.batidas.push({v:-vn,p:this.p.clone(),a:this});this.F.x+=b.nx*f;this.F.z+=b.nz*f;this.barrado=.25}}}
    if(N>0){this.sup=sup;if(this.noAr>.12&&this.v.y<-.4)M.batidas.push({v:-this.v.y,p:this.p.clone(),a:this,queda:this.noAr});this.chao=.08;this.noAr=0;N=Math.min(N,m*120);this.F.y+=N;
      _r.set(this.p.x,this.p.y-r,this.p.z);this.velEm(_r,_a);const vt=Math.hypot(_a.x,_a.z),k=Math.min(m*14,.8*N/Math.max(vt,1e-5));this.aplicar(_f.set(-_a.x*k,0,-_a.z*k),_r);
      this.T.addScaledVector(this.w,-this.I.x*(this.motor&&Math.abs(this.cmd.frente)<.05?1.6:.5));
      if(this.motor){const c=this.cmd;this.rumo=(this.rumo||0)+c.giro*3*h;const vd=c.frente*this.vmax*1.3;if(Math.abs(c.frente)>.05){this.F.x+=m*lim(6*(Math.cos(this.rumo)*vd-this.v.x),-2.2,2.2);this.F.z+=m*lim(6*(-Math.sin(this.rumo)*vd-this.v.z),-2.2,2.2)}else if(c.freio){this.F.x-=m*lim(8*this.v.x,-2.5,2.5);this.F.z-=m*lim(8*this.v.z,-2.5,2.5)}}}
    else{this.chao=Math.max(0,this.chao-h);this.noAr+=h}}
  // avião, helicóptero e disco: mantêm a altura escolhida e inclinam nas curvas
  voo(M,h,fr){const c=this.cmd,m=this.m;if(!this.voando){this.voando=true;this.yAlvo=this.p.y}
    const s=M.apoio(this.p.x,this.p.y,this.p.z,.1),piso=(s?s.y:-9)+this.hc;this.yAlvo=lim(this.yAlvo+c.sobe*h*.35,piso+.0,(M.teto??1.2));this.yAlvo=lim(this.yAlvo,this.p.y-.12,this.p.y+.12);
    if(c.sobe<0&&this.p.y<piso+.012&&this.chao>0){this.voando=false;return}
    this.F.y+=G*m+m*(60*(this.yAlvo-this.p.y)-12*this.v.y);const vd=c.frente*this.vmax*1.5;
    this.F.x+=m*5*(fr.x*vd-this.v.x);this.F.z+=m*5*(fr.z*vd-this.v.z);
    const lado=_r.set(-fr.z,0,fr.x),alvo=_d.set(0,1,0).addScaledVector(lado,-c.giro*.35).addScaledVector(fr,(this.tomba??.12)*c.frente).normalize();
    _x.copy(_u).cross(alvo);this.T.addScaledVector(_x,this.I.z*120);this.T.addScaledVector(this.w,-this.I.z*14);this.T.y+=(c.giro*this.gmax*.8)*this.I.y*14}
  integrar(h){const m=this.m,v=this.v.addScaledVector(this.F,h/m),w=this.w;if(v.lengthSq()>36)v.setLength(6);
    _q.copy(this.q).invert();_t.copy(this.T).applyQuaternion(_q);_t.set(_t.x/this.I.x,_t.y/this.I.y,_t.z/this.I.z).applyQuaternion(this.q);w.addScaledVector(_t,h);w.multiplyScalar(1-h*.4);if(w.lengthSq()>1600)w.setLength(40);
    this.p.addScaledVector(v,h);const a=w.length()*h;if(a>1e-9){_q.setFromAxisAngle(_t.copy(w).normalize(),a);this.q.premultiply(_q).normalize()}
    if(!Number.isFinite(this.p.x+this.q.x)){this.p.set(0,.3,0);this.q.identity();v.set(0,0,0);w.set(0,0,0)}}
}

// ---------- piloto automático ----------
// passeia pela superfície, desvia de obstáculos e, se pedido, da borda
export class Piloto{
  constructor(c){this.c=c;this.t=Math.random()*9;this.re=0;this.lado=1;this.pausa=0;this.evita=true}
  bom(M,x,z,vis){const c=this.c,s=c.sup;if(!s)return true;if(this.evita){if(!s.contem(x,z))return false;if(vis&&!vis(x,s.y,z))return false}const b=s.bloqueio(x,z);return!(b&&c.p.y-c.hc<s.y+b.h)&&!M.corpos.some(o=>o!==c&&o.jeito!=='bola'&&Math.abs(o.p.y-c.p.y)<.1&&Math.hypot(o.p.x-x,o.p.z-z)<o.L*.45)}
  passo(M,dt,vis){const c=this.c,k=c.cmd;this.t+=dt;if(c.preso||c.erguendo>0){k.frente=k.giro=0;return}
    if(c.voa){k.sobe=c.p.y<(c.sup?c.sup.y:0)+c.hc+c.L*1.1?.7:c.p.y>(c.sup?c.sup.y:0)+c.hc+Math.max(.3,c.L*1.8)?-.4:Math.sin(this.t*.7)*.25}
    if(c.jeito==='solto'){k.frente=0;return}
    if(c.voa&&c.voando&&vis){// quem voa não tem borda: antes de sair da vista, volta para onde nasceu
      const f=c.frente(V()),e=.22+Math.hypot(c.v.x,c.v.z)*.6;this.lar=this.lar||c.p.clone();if(!vis(c.p.x+f.x*e,c.p.y,c.p.z+f.z*e))this.volta=.8;
      if(this.volta>0){this.volta-=dt;const w=Math.atan2(-(this.lar.z-c.p.z),this.lar.x-c.p.x)-Math.atan2(-f.z,f.x),g=Math.atan2(Math.sin(w),Math.cos(w));k.giro=lim(g*2.4,-1,1);k.frente=Math.abs(g)<1?.55:.12;return}}
    if(this.pausa>0){this.pausa-=dt;k.frente=k.giro=0;return}
    if(c.jeito==='pe'&&Math.random()<dt*.12){this.pausa=.6+Math.random()*1.4;this.acao=true}
    const f=c.jeito==='bola'?V(Math.cos(c.rumo||0),0,-Math.sin(c.rumo||0)):c.frente(V());const a0=Math.atan2(-f.z,f.x),v=Math.hypot(c.v.x,c.v.z),d=c.L*.5+.035+v*.38;
    const ok=(a,e=d)=>{for(const q of[c.L*.4,e])for(const l of[-.5,.5]){const x=c.p.x+Math.cos(a)*q-Math.sin(a)*l*c.W*(q>c.L*.45?1:0),z=c.p.z-Math.sin(a)*q-Math.cos(a)*l*c.W*(q>c.L*.45?1:0);if(!this.bom(M,x,z,vis))return false}return true};
    if(this.re>0){this.re-=dt;const at=ok(a0+Math.PI,c.L*.5+.03);k.frente=at?-.55:0;k.giro=at?.9*this.lado:1*this.lado;if(c.jeito!=='roda')k.frente*=.4;return}
    const quer=Math.sin(this.t*.55)*.55+Math.sin(this.t*.23+2)*.35;
    if(ok(a0+quer*.35)&&ok(a0)){k.frente=.62;k.giro=quer;k.freio=0;return}
    if(!ok(a0,c.L*.5+.02)){k.frente=ok(a0+Math.PI,c.L*.5+.02)?-.45:0;k.giro=(k.frente?-1:1)*this.lado*(c.jeito==='roda'?1:1);if(c.jeito==='bola'){c.rumo+=2.4*this.lado*dt;k.frente=0;k.giro=0;k.freio=1}return}
    k.freio=0;
    for(const a of[.45,.9,1.4])for(const s of[this.lado,-this.lado])if(ok(a0+a*s)){this.lado=s;k.giro=s;k.frente=a>1?.22:.4;return}
    k.frente=0;this.re=.55+Math.random()*.5;if(Math.random()<.35)this.lado*=-1}
}
