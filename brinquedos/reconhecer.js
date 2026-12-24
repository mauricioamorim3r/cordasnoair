// Reconhece o desenho neste aparelho, sem enviar nada. Rede pequena treinada com desenhos
// do Quick, Draw! (Google, CC BY 4.0). Também mede rodas, cabine e para que lado o desenho aponta.
const N=40,U=34;
// traços: lista de listas de [x,y] na tela (y para baixo)
export function rasterizar(tr){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const t of tr)for(const[x,y]of t){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
  const e=U/Math.max(x1-x0,y1-y0,1e-3),cx=(x0+x1)/2,cy=(y0+y1)/2,o=new Float32Array(N*N);
  for(const t of tr){let ax,ay;t.forEach((p,i)=>{const x=(p[0]-cx)*e+N/2,y=(p[1]-cy)*e+N/2;if(!i){ax=x;ay=y}const dx=x-ax,dy=y-ay,L=dx*dx+dy*dy;
      for(let Y=Math.max(0,Math.trunc(Math.min(y,ay)-2));Y<=Math.min(N-1,Math.trunc(Math.max(y,ay)+2));Y++)for(let X=Math.max(0,Math.trunc(Math.min(x,ax)-2));X<=Math.min(N-1,Math.trunc(Math.max(x,ax)+2));X++){
        const k=L<1e-9?0:Math.min(1,Math.max(0,((X+.5-ax)*dx+(Y+.5-ay)*dy)/L)),v=Math.min(1,1.4-Math.hypot(X+.5-ax-k*dx,Y+.5-ay-k*dy));if(v>o[Y*N+X])o[Y*N+X]=v}
      ax=x;ay=y})}
  return o}

let rede=null;
export async function carregarRede(base=import.meta.url){if(rede)return rede;const [j,b]=await Promise.all([fetch(new URL('rede.json',base)).then(r=>r.json()),fetch(new URL('rede.bin',base)).then(r=>r.arrayBuffer())]);return rede=preparar(j,b)}
export function preparar(j,b){const q=new Int8Array(b);let p=0;const cam=j.camadas.map(c=>{const n=c.o*c.i*c.k*c.k,w=new Float32Array(n);for(let a=0;a<c.o;a++){const m=n/c.o;for(let i=0;i<m;i++)w[a*m+i]=q[p++]*c.e[a]}return{...c,w,b:Float32Array.from(c.b)}});return rede={classes:j.classes,cam}}
function conv(x,ci,S,c){const{o:co,k,w,b}=c,r=k>>1,y=new Float32Array(co*S*S);
  for(let a=0;a<co;a++){const base=a*S*S;for(let i=0;i<ci;i++)for(let v=0;v<k;v++)for(let u=0;u<k;u++){const q=w[((a*ci+i)*k+v)*k+u];if(!q)continue;const dv=v-r,du=u-r,j0=Math.max(0,-dv),j1=Math.min(S,S-dv),i0=Math.max(0,-du),i1=Math.min(S,S-du),en=i*S*S;for(let j=j0;j<j1;j++){let s=en+(j+dv)*S+i0+du,d=base+j*S+i0;for(let h=i0;h<i1;h++)y[d++]+=q*x[s++]}}
    const t=b[a];for(let h=base;h<base+S*S;h++){const z=y[h]+t;y[h]=z>0?z:0}}return y}
function pool(x,c,S){const H=S>>1,y=new Float32Array(c*H*H);for(let a=0;a<c;a++)for(let j=0;j<H;j++)for(let i=0;i<H;i++){const s=a*S*S+2*j*S+2*i;y[(a*H+j)*H+i]=Math.max(x[s],x[s+1],x[s+S],x[s+S+1])}return y}
export function classificar(tr){const{cam,classes}=rede;let x=rasterizar(tr),c=1,S=N;for(const k of cam.slice(0,-1)){x=conv(x,c,S,k);c=k.o;if(k.pool){x=pool(x,c,S);S>>=1}}
  const f=new Float32Array(2*c);for(let a=0;a<c;a++){let s=0,m=0;for(let h=a*S*S;h<(a+1)*S*S;h++){s+=x[h];if(x[h]>m)m=x[h]}f[a]=s/(S*S);f[c+a]=m}
  const l=cam.at(-1),z=[];for(let a=0;a<l.o;a++){let s=l.b[a];for(let i=0;i<l.i;i++)s+=l.w[a*l.i+i]*f[i];z.push(s)}const M=Math.max(...z),e=z.map(v=>Math.exp(v-M)),T=e.reduce((a,b)=>a+b);
  return classes.map((t,i)=>({t,p:e[i]/T})).sort((a,b)=>b.p-a.p)}

// ---------- medidas do desenho ----------
const caixaDe=t=>{let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const[x,y]of t){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}return{x0,x1,y0,y1,w:x1-x0,h:y1-y0}};
// remove tremor: pontos a passo constante com média curta
export function alisar(t,passo=5){if(t.length<3)return t.map(p=>[p[0],p[1]]);const o=[[t[0][0],t[0][1]]];let a=t[0];for(let i=1;i<t.length;i++){const p=t[i];let d=Math.hypot(p[0]-a[0],p[1]-a[1]);while(d>=passo){a=[a[0]+(p[0]-a[0])*passo/d,a[1]+(p[1]-a[1])*passo/d];o.push(a);d=Math.hypot(p[0]-a[0],p[1]-a[1])}}
  const f=t[t.length-1];o.push([f[0],f[1]]);return o.map((p,i)=>i&&i<o.length-1?[(o[i-1][0]+2*p[0]+o[i+1][0])/4,(o[i-1][1]+2*p[1]+o[i+1][1])/4]:p)}
// voltas fechadas e redondas, inclusive no meio de um traço contínuo
function voltas(tr,D){const o=[];for(const t of tr){for(let i=0;i<t.length-6;i++){let s=0,achou=-1;for(let j=i+1;j<t.length;j++){s+=Math.hypot(t[j][0]-t[j-1][0],t[j][1]-t[j-1][1]);if(s>D*1.7)break;if(s>D*.2&&Math.hypot(t[j][0]-t[i][0],t[j][1]-t[i][1])<Math.max(s*.13,D*.012)){achou=j;break}}
      if(achou<0)continue;const l=t.slice(i,achou+1),b=caixaDe(l),r=(b.w+b.h)/4,cx=(b.x0+b.x1)/2,cy=(b.y0+b.y1)/2;if(b.w/b.h<.55||b.w/b.h>1.8)continue;const des=l.reduce((q,p)=>q+Math.abs(Math.hypot(p[0]-cx,p[1]-cy)-r),0)/l.length/r;if(des>.2)continue;o.push({x:cx,y:cy,r});i=achou-1}}
  return o}
export function medir(tr,tipo){const b=caixaDe(tr.flat()),D=Math.max(b.w,b.h,1),cx=(b.x0+b.x1)/2;let w=Math.max(b.w,D*.12)/D,h=Math.max(b.h,D*.12)/D;
  const nor=p=>[(p[0]-cx)/D,(b.y1-p[1])/D],T=tr.map(t=>t.map(nor));
  // rodas: voltas redondas na parte de baixo, sem repetir círculos concêntricos
  let r=voltas(tr,D).map(q=>({x:(q.x-cx)/D,y:(b.y1-q.y)/D,r:q.r/D})).filter(q=>q.y<h*.5&&q.r>.03&&q.r<.24).sort((a,c)=>c.r-a.r),rodas=[];for(const q of r)if(!rodas.some(k=>Math.abs(k.x-q.x)<k.r))rodas.push(q);if(rodas.length>4)rodas=rodas.slice(0,4);
  // perfil do alto, em 32 colunas
  const K=32,al=new Float32Array(K),tinta=new Float32Array(K);for(const t of T)for(let i=1;i<t.length;i++)for(let k=0;k<=6;k++){const x=t[i-1][0]+(t[i][0]-t[i-1][0])*k/6,y=t[i-1][1]+(t[i][1]-t[i-1][1])*k/6,c=Math.min(K-1,Math.max(0,((x/w+.5)*K)|0));al[c]=Math.max(al[c],y);tinta[c]++}
  let a=-1,z=-1;for(let c=0;c<K;c++)if(al[c]>h*.76){if(a<0)a=c;z=c}let cab=a<0?null:[(a/K-.5)*w,((z+1)/K-.5)*w],fr=cab?(cab[1]-cab[0])/w:1,meio=cab?(cab[0]+cab[1])/2/w:0;
  let topo=0;for(let c=1;c<K;c++)if(al[c]>al[topo])topo=c;const xt=(topo+.5)/K-.5;let me=0,md=0;tinta.forEach((v,c)=>c<K/2?me+=v:md+=v);
  let lado=1;if(tipo==='carro')lado=Math.abs(meio)>.035?-Math.sign(meio):1;else if(tipo==='caminhonete')lado=Math.abs(meio)<.03?1:fr>.5?-Math.sign(meio):Math.sign(meio);
  else if(['cachorro','gato','cavalo','coelho','pato'].includes(tipo))lado=Math.abs(xt)>.12?Math.sign(xt):1;else if(tipo==='aviao')lado=Math.abs(xt)>.2?-Math.sign(xt):1;else if(tipo==='helicoptero')lado=Math.abs(me-md)/(me+md)>.12?(md>me?1:-1):1;else if(tipo==='trem')lado=1;
  if(lado<0){rodas.forEach(q=>q.x=-q.x);if(cab)cab=[-cab[1],-cab[0]]}if(!cab||fr>.75||fr<.16||(tipo==='caminhonete'&&fr>.5))cab=null;
  return{w,h,rodas,cab,lado,tracos:T,caixa:b,bruto:tr}}
