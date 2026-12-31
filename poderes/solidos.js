// Peças sólidas: malhas geradas por código e o movimento de cada pedaço.
const R=Math.random,TAU=Math.PI*2,lim=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const quat=(x,y,z,a)=>{const l=Math.hypot(x,y,z)||1,s=Math.sin(a/2)/l;return[x*s,y*s,z*s,Math.cos(a/2)]};
export const vezes=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
export const sorte=()=>quat(R()-.5,R()-.5,R()-.5,R()*TAU);
export const naDir=(dx,dy)=>quat(0,0,1,Math.atan2(dy,dx));
const nv=(a,b,c)=>{const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;return n.map(x=>x/l)};
class Malha{constructor(){this.p=[];this.n=[]}tri(a,b,c,na,nb,nc){const n=nv(a,b,c);this.p.push(...a,...b,...c);this.n.push(...(na||n),...(nb||n),...(nc||n))}quad(a,b,c,d,na,nb,nc,nd){this.tri(a,b,c,na,nb,nc);this.tri(a,c,d,na,nc,nd)}
  // prisma ao longo de x, com lados n e raios nas pontas; liso arredonda
  prisma(n,x0,r0,x1,r1,liso=false,tampa=3){for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU,P=(x,r,g)=>[x,Math.cos(g)*r,Math.sin(g)*r],N=g=>liso?[0,Math.cos(g),Math.sin(g)]:null;this.quad(P(x0,r0,a),P(x0,r0,b),P(x1,r1,b),P(x1,r1,a),N(a),N(b),N(b),N(a));if(tampa&1&&r0)this.tri([x0,0,0],P(x0,r0,b),P(x0,r0,a));if(tampa&2&&r1)this.tri([x1,0,0],P(x1,r1,a),P(x1,r1,b))}return this}}
export function malhas(M){const ok=(n,m)=>M.malha(n,m.p,m.n);
  {const m=new Malha;m.prisma(6,-.5,.30,-.46,.34,false,1);m.prisma(6,-.46,.34,-.24,.34,false,0);m.prisma(6,-.24,.34,-.22,.31,false,2);let x=-.22;m.prisma(16,x,.155,-.05,.155,true,0);x=-.05;for(let i=0;i<9;i++){m.prisma(14,x,.135,x+.025,.165,true,0);m.prisma(14,x+.025,.165,x+.05,.135,true,0);x+=.05}m.prisma(14,x,.135,x+.04,.10,true,2);ok('parafuso',m)}
  {const m=new Malha,n=18,h=.17,c=g=>{const k=TAU/6,a=((g%k)+k)%k-k/2;return .5*Math.cos(k/2)/Math.cos(a)};for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU,O=(g,z)=>[Math.cos(g)*c(g+1e-4*(g===b?-1:1)),Math.sin(g)*c(g+1e-4*(g===b?-1:1)),z],I=(g,z)=>[Math.cos(g)*.25,Math.sin(g)*.25,z];m.quad(O(a,-h),O(b,-h),O(b,h),O(a,h));m.quad(I(b,-h),I(a,-h),I(a,h),I(b,h));m.quad(O(a,h),O(b,h),I(b,h),I(a,h));m.quad(O(b,-h),O(a,-h),I(a,-h),I(b,-h))}ok('porca',m)}
  {const m=new Malha,n=48,h=.09;for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU,r=(i>>1)%2?.5:.41,O=(g,z)=>[Math.cos(g)*r,Math.sin(g)*r,z],I=(g,z)=>[Math.cos(g)*.16,Math.sin(g)*.16,z];m.quad(O(a,-h),O(b,-h),O(b,h),O(a,h));m.quad(I(b,-h),I(a,-h),I(a,h),I(b,h));m.quad(O(a,h),O(b,h),I(b,h),I(a,h));m.quad(O(b,-h),O(a,-h),I(a,-h),I(b,-h));if(i%2){const r2=(((i+1)%n)>>1)%2?.5:.41;m.quad([Math.cos(b)*r,Math.sin(b)*r,-h],[Math.cos(b)*r2,Math.sin(b)*r2,-h],[Math.cos(b)*r2,Math.sin(b)*r2,h],[Math.cos(b)*r,Math.sin(b)*r,h])}}ok('engrenagem',m)}
  {const m=new Malha,h=.045,P=[[-.5,-.10],[.18,-.13],[.5,.02],[.16,.12],[-.5,.10]],Q=P.map(([x,y])=>[x*.86-.02,y*.45]);P.forEach((a,i)=>{const j=(i+1)%P.length,b=P[j];for(const s of[1,-1]){const A=[...a,0],B=[...b,0],C=[...Q[j],h*s],D=[...Q[i],h*s];s>0?m.quad(A,B,C,D):m.quad(B,A,D,C);s>0?m.tri([0,0,h],D,C):m.tri([0,0,-h],C,D)}});ok('lamina',m)}
  {const m=new Malha;const k=[.5,.44,.52,.46,.50,.43],P=(x,r,i)=>{const a=(i%6)/6*TAU+.2;return[x,Math.cos(a)*r*k[i%6]*2,Math.sin(a)*r*k[(i+2)%6]*2]};for(let i=0;i<6;i++){m.quad(P(0,.42,i),P(0,.42,i+1),P(.12,.5,i+1),P(.12,.5,i));m.quad(P(.12,.5,i),P(.12,.5,i+1),P(.70,.36,i+1),P(.70,.36,i));m.tri(P(.70,.36,i),P(.70,.36,i+1),[1,.05,.03]);m.tri([0,0,0],P(0,.42,i+1),P(0,.42,i))}ok('cristal',m)}
  for(let v=0;v<4;v++){const m=new Malha,n=7+v%3,h=.16+.05*v,f=[],t=[],e=[];for(let i=0;i<n;i++){const a=(i+R()*.6)/n*TAU,r=.36+R()*.18;f.push([Math.cos(a)*r,Math.sin(a)*r,h]);const q=.75+R()*.35;e.push([Math.cos(a)*r*1.04,Math.sin(a)*r*1.04,h*(.1+R()*.4)]);t.push([Math.cos(a)*r*q,Math.sin(a)*r*q,-h*(.6+R()*.7)])}for(let i=0;i<n;i++){const j=(i+1)%n;m.tri([0,0,h],f[i],f[j],[0,0,1],[0,0,1],[0,0,1]);m.quad(e[i],e[j],f[j],f[i]);m.quad(t[i],t[j],e[j],e[i]);m.tri([0,0,-h*1.2],t[j],t[i])}ok('pedaco'+v,m)}
  {const m=new Malha,c=x=>.10*Math.sin(x*3),w=[0,.13,.20,.17,.08,0];for(let i=0;i<5;i++){const x0=-.5+i*.2,x1=x0+.2;for(const s of[1,-1]){const a=[x0,0,c(x0)],b=[x1,0,c(x1)],d=[x0,s*w[i],c(x0)+w[i]*.5],e=[x1,s*w[i+1],c(x1)+w[i+1]*.5];s>0?m.quad(a,b,e,d):m.quad(b,a,d,e)}}ok('folha',m)}
}
export const METAIS=['parafuso','porca','engrenagem','lamina','lamina','parafuso'];

// Cada peça: posição p, velocidade v, rotação q, giro w (eixo+vel), escala e, matéria m
export class Pecas{
  constructor(){this.l=[]}
  nova(o){const s={p:[0,0,.2],v:[0,0,0],q:sorte(),w:[R()-.5,R()-.5,R()-.5,R()*6],e:[.03,.03,.03],m:0,vida:9,g:0,x:[0,0,R(),0],modo:'livre',id:R(),...o};if(this.l.length>420)this.l.splice(this.l.findIndex(k=>k.modo==='livre'||k.modo==='preso'),1);this.l.push(s);return s}
  passo(dt,chao,aoBater){for(const s of this.l){s.vida-=dt;if(s.modo==='preso'){if(s.cresce!==undefined&&s.cresce<1)s.cresce=Math.min(1,s.cresce+dt*s.pressa);continue}
      if(s.modo==='livre'){s.v[1]-=s.g*dt;const a=Math.exp(-dt*(s.arr??.4));s.v[0]*=a;s.v[1]*=a;s.v[2]*=a}
      s.p[0]+=s.v[0]*dt;s.p[1]+=s.v[1]*dt;s.p[2]=lim(s.p[2]+s.v[2]*dt,-.5,1.1);s.q=vezes(quat(s.w[0],s.w[1],s.w[2],s.w[3]*dt),s.q);{const l=Math.hypot(...s.q)||1;s.q=s.q.map(k=>k/l)}
      if(s.modo==='livre'&&s.g>0&&s.chao!==undefined&&s.p[1]<s.chao&&s.v[1]<0){const f=-s.v[1];s.p[1]=s.chao;s.v[1]=f*(s.pula??.28);s.v[0]*=.55;s.w[3]*=.45;if(f>.35)aoBater?.(s,f);if(f<.12){s.modo='preso';s.vida=Math.min(s.vida,7)}}}
    this.l=this.l.filter(s=>s.vida>0&&s.p[1]>-.4)}
  desenha(M){for(const s of this.l){const k=lim(s.vida*1.6)*(s.cresce===undefined?1:1-Math.pow(1-s.cresce,3)),e=s.e;M.solido(s.n,s.p[0],s.p[1],s.p[2],s.m,s.q,e[0]*(s.m===1?k:Math.min(1,k+.0)),e[1]*k,e[2]*k,...s.x);if(s.som!==0)M.sombra(s.p[0]+.012+s.p[2]*.06,s.p[1]-.018-s.p[2]*.09,Math.max(e[0],e[1])*(.75+Math.max(0,s.p[2])*1.2)*k,.42*k*lim(1.1-s.p[2]*1.3,.12))}}
}
