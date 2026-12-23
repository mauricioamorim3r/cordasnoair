// Prende os astros ao lugar real. Reconhece pontos da imagem da câmera, compara com vistas guardadas
// e descobre quanto a câmera andou, girou ou se aproximou. Trabalha numa imagem cinza pequena.
//
// Uma pose é uma semelhança plana {a,b,x,y}: ponto na imagem = (a+bi)*(ponto no lugar) + (x+yi).
export const NADA={a:1,b:0,x:0,y:0};
export const aplicar=(p,x,y)=>[p.a*x-p.b*y+p.x,p.b*x+p.a*y+p.y];
export const compor=(p,q)=>({a:p.a*q.a-p.b*q.b,b:p.a*q.b+p.b*q.a,x:p.a*q.x-p.b*q.y+p.x,y:p.b*q.x+p.a*q.y+p.y}); // primeiro q, depois p
export const inversa=p=>{const d=p.a*p.a+p.b*p.b,a=p.a/d,b=-p.b/d;return{a,b,x:-(a*p.x-b*p.y),y:-(b*p.x+a*p.y)}};
export const escala=p=>Math.hypot(p.a,p.b);

const BITS=256,PARES=new Int8Array(BITS*4);
{let s=12345;const r=()=>{s=(s*16807)%2147483647;return s/2147483647},g=()=>Math.max(-11,Math.min(11,Math.round((r()+r()+r()-1.5)*11)));for(let i=0;i<PARES.length;i++)PARES[i]=g()}
const cont=v=>{v-=(v>>>1)&0x55555555;v=(v&0x33333333)+((v>>>2)&0x33333333);return(((v+(v>>>4))&0x0f0f0f0f)*0x01010101)>>>24};

function borrar(g,w,h){const t=new Float32Array(w*h),o=new Float32Array(w*h);
  for(let y=0;y<h;y++)for(let x=2,i=y*w+2;x<w-2;x++,i++)t[i]=(g[i-2]+g[i+2]+4*(g[i-1]+g[i+1])+6*g[i])/16;
  for(let y=2;y<h-2;y++)for(let x=2,i=y*w+2;x<w-2;x++,i++)o[i]=(t[i-2*w]+t[i+2*w]+4*(t[i-w]+t[i+w])+6*t[i])/16;return o}
function reduzir(g,w,h,k){const W=w/k|0,H=h/k|0,o=new Float32Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const X=Math.min(x*k,w-2),Y=Math.min(y*k,h-2),i=X|0,j=Y|0,u=X-i,v=Y-j,n=j*w+i;o[y*W+x]=(g[n]*(1-u)+g[n+1]*u)*(1-v)+(g[n+w]*(1-u)+g[n+w+1]*u)*v}return{g:o,w:W,h:H}}

// cantos mais marcados, no máximo um por célula, com uma assinatura de 256 bits cada
function nivel(g,w,h,k,cel,fora,pts,desc){
  const b=borrar(g,w,h),B=14;
  for(let cy=B;cy<h-B;cy+=cel)for(let cx=B;cx<w-B;cx+=cel){
    let m=0,mx=0,my=0;
    for(let y=cy;y<Math.min(cy+cel,h-B);y+=1)for(let x=cx+(y&1);x<Math.min(cx+cel,w-B);x+=2){
      let xx=0,yy=0,xy=0;const c=y*w+x;
      // rejeição rápida de áreas lisas
      if(Math.abs(b[c-3]-b[c+3])+Math.abs(b[c-3*w]-b[c+3*w])+Math.abs(b[c-3-3*w]+b[c+3+3*w]-2*b[c])<5)continue;
      for(let j=-2;j<=2;j+=2)for(let i=-2;i<=2;i+=2){const n=c+j*w+i,dx=b[n+1]-b[n-1],dy=b[n+w]-b[n-w];xx+=dx*dx;yy+=dy*dy;xy+=dx*dy}
      const r=(xx+yy)/2-Math.sqrt((xx-yy)*(xx-yy)/4+xy*xy);if(r>m){m=r;mx=x;my=y}}
    if(m<28)continue;const X=mx*k,Y=my*k;if(fora.some(f=>X>f[0]&&X<f[2]&&Y>f[1]&&Y<f[3]))continue;
    pts.push(X,Y);const c=my*w+mx;
    for(let q=0;q<8;q++){let v=0;for(let i=0;i<32;i++){const n=(q*32+i)*4;if(b[c+PARES[n]+PARES[n+1]*w]<b[c+PARES[n+2]+PARES[n+3]*w])v|=1<<i}desc.push(v)}}}
export function pontos(g,w,h,fora=[]){const p=[],d=[];nivel(g,w,h,1,13,fora,p,d);const r=reduzir(g,w,h,1.45);nivel(r.g,r.w,r.h,1.45,13,fora,p,d);return{n:p.length/2,p:Float32Array.from(p),d:Int32Array.from(d)}}

// casa pontos de A com pontos de B; com previsão, só procura perto de onde cada ponto deve estar
function casar(A,B,prev,jan){const o=[];
  for(let i=0;i<A.n;i++){let m1=999,m2=999,k=-1,px=0,py=0;if(prev)[px,py]=aplicar(prev,A.p[2*i],A.p[2*i+1]);
    for(let j=0;j<B.n;j++){if(prev&&(Math.abs(B.p[2*j]-px)>jan||Math.abs(B.p[2*j+1]-py)>jan))continue;
      let s=0;for(let q=0;q<8&&s<m2;q++)s+=cont(A.d[i*8+q]^B.d[j*8+q]);
      if(s<m1){if(k<0||Math.hypot(B.p[2*k]-B.p[2*j],B.p[2*k+1]-B.p[2*j+1])>4)m2=m1;m1=s;k=j}else if(s<m2&&Math.hypot(B.p[2*k]-B.p[2*j],B.p[2*k+1]-B.p[2*j+1])>4)m2=s}
    if(k>=0&&m1<62&&m1<.82*m2)o.push([A.p[2*i],A.p[2*i+1],B.p[2*k],B.p[2*k+1]])}
  return o}
const dentro=(M,T,e)=>M.filter(m=>{const[x,y]=aplicar(T,m[0],m[1]);return(x-m[2])**2+(y-m[3])**2<e*e});
function ajustar(M){let n=M.length,ax=0,ay=0,bx=0,by=0;for(const m of M){ax+=m[0];ay+=m[1];bx+=m[2];by+=m[3]}ax/=n;ay/=n;bx/=n;by/=n;
  let c=0,s=0,d=0;for(const m of M){const x=m[0]-ax,y=m[1]-ay,u=m[2]-bx,v=m[3]-by;c+=x*u+y*v;s+=x*v-y*u;d+=x*x+y*y}if(d<1)return null;const a=c/d,b=s/d;return{a,b,x:bx-(a*ax-b*ay),y:by-(b*ax+a*ay)}}
const plausivel=T=>{const e=escala(T);return e>.45&&e<2.2&&Math.abs(Math.atan2(T.b,T.a))<.7};
// a câmera só andou se pontos espalhados pela imagem andaram juntos; um braço ou uma manga não bastam
function espalhado(D,w,h){const f=k=>{const v=D.map(m=>m[k]).sort((a,b)=>a-b);return v[v.length*.92|0]-v[v.length*.08|0]},x=f(2)/w,y=f(3)/h;return x>.42||y>.52||x*y>.13}
function estimar(M,min,w,h){if(M.length<min)return null;let bom=null,bn=0;
  for(let i=0;i<110;i++){const p=M[Math.random()*M.length|0],q=M[Math.random()*M.length|0];if((p[0]-q[0])**2+(p[1]-q[1])**2<900)continue;const T=ajustar([p,q]);if(!T||!plausivel(T))continue;let n=0;for(const m of M){const x=T.a*m[0]-T.b*m[1]+T.x-m[2],y=T.b*m[0]+T.a*m[1]+T.y-m[3];if(x*x+y*y<9)n++}if(n>bn){bn=n;bom=T}}
  if(bn<min)return null;for(let i=0;i<3;i++){const D=dentro(M,bom,i?2.2:3);if(D.length<min)break;bom=ajustar(D)||bom}
  const D=dentro(M,bom,2.5);return D.length>=min&&espalhado(D,w,h)?{T:bom,n:D.length}:null}

export class Ancora{
  constructor(){this.zerar()}
  zerar(){this.vistas=[];this.pose=NADA;this.ant=null;this.estado='vazio';this.falhas=0;this.vez=0}
  // distância entre a pose atual e a de uma vista: 0 = mesma vista, 1 = uma largura de tela
  dist(v,p,w,h){const T=compor(p,inversa(v.pose)),[x,y]=aplicar(T,w/2,h/2);return Math.max(Math.abs(x-w/2)/w,Math.abs(y-h/2)/h)+Math.abs(Math.log(escala(T)))*.9+Math.abs(Math.atan2(T.b,T.a))*1.2}
  guardar(F,p){this.vistas.push({F,pose:p});if(this.vistas.length>70)this.vistas.splice(1+Math.random()*50|0,1)}
  // prev: pose prevista pelo giroscópio, se houver
  quadro(g,w,h,fora,prev){
    const F=pontos(g,w,h,fora);
    if(!this.vistas.length){this.estado='fraco';if(F.n>=25){this.guardar(F,this.pose);this.ant={F,pose:this.pose};this.estado='firme'}else if(prev)this.pose=prev;return this.estado}
    const p0=prev||this.pose;let r=null;
    const tentar=(v,jan,min,parte)=>{const rel=compor(p0,inversa(v.pose)),M=casar(v.F,F,jan?rel:null,jan);
      if(jan){// na dúvida, a câmera está parada: uma pessoa se mexendo na frente não arrasta os astros
        const pr=compor(this.pose,inversa(v.pose)),q=dentro(M,pr,1.1).length;const e=estimar(M,min,w,h);if(q>=min&&(!e||q>=e.n*.45))return{pose:this.pose,n:q};if(e&&e.n>=M.length*parte)return{pose:compor(e.T,v.pose),n:e.n};return null}
      const e=estimar(M,min,w,h);return e&&e.n>=M.length*parte?{pose:compor(e.T,v.pose),n:e.n}:null};
    if(F.n>=12){
      let d=this.vistas.map((v,i)=>({v,i,d:this.dist(v,p0,w,h)})).sort((x,y)=>x.d-y.d);
      // entre as vistas próximas usa a mais antiga, que acumulou menos erro
      const perto=d.filter(x=>x.d<.30).sort((x,y)=>x.i-y.i);const lista=[];if(perto.length)lista.push(perto[0].v);if(!lista.includes(d[0].v))lista.push(d[0].v);
      if(this.falhas<4){for(const v of lista)if(r=tentar(v,46,12,.28))break;if(!r&&this.ant)r=tentar(this.ant,60,12,.28)}
      if(!r)for(let i=0;i<Math.min(3,this.vistas.length)&&!r;i++)r=tentar(this.vistas[this.vez++%this.vistas.length],0,15,.30);
    }
    if(r){this.falhas=0;this.pose=r.pose;this.estado='firme'}
    else{this.falhas++;if(prev){this.pose=prev;this.estado='sensor'}else this.estado=F.n<25?'fraco':this.falhas>8?'perdido':'firme'}
    if((r||prev&&this.falhas>3)&&F.n>=40){let m=9;for(const v of this.vistas)m=Math.min(m,this.dist(v,this.pose,w,h));if(m>.30)this.guardar(F,this.pose)}
    if(r||prev)this.ant={F,pose:this.pose};
    return this.estado}
}
