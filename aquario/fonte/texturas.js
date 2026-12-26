// Recorta os peixes, separa a nadadeira peitoral e deixa rocha, areia e corais sem emenda.
// uso: node texturas.js <pasta das imagens geradas> ../arte   (precisa do pacote sharp)
const sharp=require('sharp'),fs=require('fs');const[,,DE,PARA]=process.argv;
const lim=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),suave=(a,b,x)=>{x=lim((x-a)/(b-a));return x*x*(3-2*x)};
const img=n=>`${DE}/image-20261226-${n}-01.jpg`;
const bruto=async f=>{const{data,info}=await sharp(f).removeAlpha().raw().toBuffer({resolveWithObject:true});return{d:data,w:info.width,h:info.height}};
// corpo: [x, cima, baixo] em pixels, sem as nadadeiras. pol: contorno da peitoral; raiz: onde ela prende
const K=2.15,c=(p,oy=61,k=K)=>p.map(([x,a,b])=>[x*k,(a-oy)*k,(b-oy)*k]),z=(p,x,y,l)=>p.map(([a,b])=>[x+a*l/600,y+b*l/600]);
const PEIXES={
 palhaco:{com:'092442',sem:'092714',fundo:'m',corpo:c([[90,234,241],[110,205,262],[130,190,281],[170,170,307],[230,153,318],[280,148,317],[320,148,314],[370,158,308],[410,177,286],[445,207,263],[480,210,258],[495,210,256]]),pol:z([[60,250],[110,190],[240,90],[330,60],[440,80],[500,180],[510,270],[480,350],[420,420],[340,480],[260,495],[180,460],[110,420],[70,340]],440,320,260),raiz:z([[95,340]],440,320,260)[0]},
 patela:{com:'092545',sem:'092737',fundo:'g',corpo:c([[88,262,272],[110,232,290],[140,190,305],[180,155,320],[230,136,330],[290,131,332],[350,137,322],[410,160,297],[460,196,262],[500,209,240],[520,209,238]]),pol:z([[20,520],[60,430],[130,280],[190,170],[250,100],[265,180],[285,270],[300,420],[300,560],[250,640],[120,680],[40,620]],400,220,260),raiz:z([[70,560]],400,220,260)[0]},
 amarelo:{com:'092556',sem:'092754',fundo:'b',corpo:c([[65,300,315],[100,280,325],[125,220,337],[150,170,350],[200,126,373],[260,106,381],[330,110,372],[390,145,340],[440,200,295],[470,236,272],[490,245,264],[505,245,264]],0,1.867),pol:z([[95,465],[150,390],[220,270],[300,180],[380,135],[450,125],[455,200],[440,330],[420,480],[380,600],[300,640],[200,620],[120,540]],330,330,260),raiz:z([[150,520]],330,330,260)[0]},
 grama:{com:'092604',sem:'092604',cobre:-128,fundo:'g',corpo:c([[72,262,274],[95,232,292],[130,190,310],[180,152,322],[240,136,325],[300,138,320],[360,155,305],[410,185,285],[450,200,272],[490,205,268],[505,204,268]]),pol:z([[350,150],[420,165],[600,75],[700,20],[730,60],[700,200],[640,330],[520,330],[450,290],[380,250]],240,350,320),raiz:z([[400,210]],240,350,320)[0]},
 cromis:{com:'092612',sem:'092830',fundo:'m',corpo:c([[62,736,745],[90,705,763],[130,670,781],[180,645,798],[240,632,806],[300,634,801],[360,655,783],[410,685,745],[450,695,735],[490,692,735],[505,690,737]],541),pol:z([[85,180],[140,170],[260,110],[400,40],[505,20],[500,100],[440,200],[340,290],[230,300],[170,280],[100,210]],340,340,320),raiz:z([[130,200]],340,340,320)[0]}};
const chave={m:(r,g,b)=>Math.min(r,b)-g,g:(r,g,b)=>g-Math.max(r,b),b:(r,g,b)=>b-Math.max(r,g)};
function recorta({d,w,h},f){const o=Buffer.alloc(w*h*4),k=chave[f],ref=k(d[0],d[1],d[2]),fr=d[0],fg=d[1],fb=d[2];
  for(let i=0;i<w*h;i++){let r=d[i*3],g=d[i*3+1],b=d[i*3+2];const s=k(r,g,b)/ref;const dist=Math.hypot(r-fr,g-fg,b-fb)/255;let a=lim(1-suave(.12,.72,s));if(dist<.13)a=0;
    // tira a cor do fundo que sobrou nas partes translúcidas
    if(a>0&&a<1){r=lim((r-fr*(1-a))/a,0,255);g=lim((g-fg*(1-a))/a,0,255);b=lim((b-fb*(1-a))/a,0,255)}
    if(f==='m'&&s>.05){const m=Math.min(r,b);if(m>g){const e=m-g;r-=e*.85;b-=e*.85}}if(f==='g'&&g>Math.max(r,b))g=Math.max(r,b);if(f==='b'&&b>Math.max(r,g))b=Math.max(r,g);
    o[i*4]=r;o[i*4+1]=g;o[i*4+2]=b;o[i*4+3]=a*255}
  // fica só a maior mancha: remove sujeira do fundo
  const vis=new Int32Array(w*h),pilha=[];let melhor=0,id=0,tm=0;for(let i=0;i<w*h;i++)if(!vis[i]&&o[i*4+3]>40){id++;let n=0;pilha.push(i);vis[i]=id;while(pilha.length){const j=pilha.pop();n++;const x=j%w;for(const q of[x?j-1:-1,x<w-1?j+1:-1,j-w,j+w])if(q>=0&&q<w*h&&!vis[q]&&o[q*4+3]>40){vis[q]=id;pilha.push(q)}}if(n>tm){tm=n;melhor=id}}
  for(let i=0;i<w*h;i++)if(vis[i]!==melhor)o[i*4+3]=0;
  // espalha a cor para fora do contorno, para o mipmap não puxar o fundo
  let borda=[];const ok=new Uint8Array(w*h);for(let i=0;i<w*h;i++)if(o[i*4+3]>150)ok[i]=1;
  for(let p=0;p<24;p++){const nova=[];for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(ok[i])continue;let n=0,R=0,G=0,B=0;for(const q of[i-1,i+1,i-w,i+w])if(ok[q]){n++;R+=o[q*4];G+=o[q*4+1];B+=o[q*4+2]}if(n)nova.push([i,R/n,G/n,B/n])}for(const[i,R,G,B]of nova){o[i*4]=R;o[i*4+1]=G;o[i*4+2]=B;ok[i]=1}}
  return{d:o,w,h}}
const dentro=(p,x,y)=>{let r=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if(p[i][1]>y!==p[j][1]>y&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])r=!r;return r};
const borda=(p,x,y)=>{let m=1e9;for(let i=0,j=p.length-1;i<p.length;j=i++){const[ax,ay]=p[j],[bx,by]=p[i],t=lim(((x-ax)*(bx-ax)+(y-ay)*(by-ay))/((bx-ax)**2+(by-ay)**2));m=Math.min(m,Math.hypot(x-ax-t*(bx-ax),y-ay-t*(by-ay)))}return m};
// cobre a peitoral com a pele logo acima dela
function cobre(a,pol,dy){const s=Buffer.from(a.d);for(let y=0;y<a.h;y++)for(let x=0;x<a.w;x++){const f=dentro(pol,x,y),b=borda(pol,x,y),k=f?1:suave(26,6,b);if(!f&&b>26)continue;const i=(y*a.w+x)*3,j=((y+dy)*a.w+x)*3;for(let c=0;c<3;c++)a.d[i+c]=s[i+c]*(1-k)+s[j+c]*k}}
async function semEmenda(n,sai,lado=1024,q=82){const{d,w,h}=await bruto(img(n)),o=Buffer.alloc(w*h*3),F=.22;
  // mistura a imagem com ela mesma deslocada de meia volta, só perto das bordas
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const e=Math.min(x/w,1-x/w,y/h,1-y/h),i=(y*w+x)*3,j=(((y+h/2|0)%h)*w+(x+w/2|0)%w)*3;const l=(d[i]+d[i+1]-d[j]-d[j+1])/510,k=suave(.02,F,e+l*.06);for(let c=0;c<3;c++)o[i+c]=d[i+c]*k+d[j+c]*(1-k)}
  await sharp(o,{raw:{width:w,height:h,channels:3}}).resize(lado).webp({quality:q}).toFile(`${PARA}/${sai}.webp`)}
(async()=>{const meta={};
  await Promise.all(Object.entries(PEIXES).map(async([n,p])=>{const a=await bruto(img(p.com)),sm=await bruto(img(p.sem));if(p.cobre)cobre(sm,p.pol,p.cobre);const b=recorta(sm,p.fundo);const{w,h}=b;let x0=w,x1=0,y0=h,y1=0;for(let i=0;i<w*h;i++)if(b.d[i*4+3]>60){const x=i%w,y=i/w|0;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
    x0-=6;y0-=6;x1+=6;y1+=6;const L=x1-x0,A=y1-y0;await sharp(b.d,{raw:{width:w,height:h,channels:4}}).extract({left:x0,top:y0,width:L,height:A}).webp({quality:88,alphaQuality:90,exact:true}).toFile(`${PARA}/${n}.webp`);
    const xs=p.pol.map(q=>q[0]),ys=p.pol.map(q=>q[1]),fx=Math.floor(Math.min(...xs)),fy=Math.floor(Math.min(...ys)),fw=Math.ceil(Math.max(...xs))-fx,fh=Math.ceil(Math.max(...ys))-fy,o=Buffer.alloc(fw*fh*4);
    for(let y=0;y<fh;y++)for(let x=0;x<fw;x++){const X=x+fx,Y=y+fy,i=(Y*a.w+X)*3,j=(y*fw+x)*4;o[j]=a.d[i];o[j+1]=a.d[i+1];o[j+2]=a.d[i+2];o[j+3]=dentro(p.pol,X,Y)?suave(0,14,borda(p.pol,X,Y))*235:0}
    await sharp(o,{raw:{width:fw,height:fh,channels:4}}).webp({quality:85,exact:true}).toFile(`${PARA}/${n}-nad.webp`);
    // medidas em comprimentos do peixe: x cresce para a cauda, y para cima, origem no meio do corpo
    const cx=(x0+x1)/2,cy=p.corpo.reduce((s,q)=>s+(q[1]+q[2])/2,0)/p.corpo.length,u=v=>+v.toFixed(4);
    meta[n]={asp:u(L/A),y0:u((cy-y1)/L),y1:u((cy-y0)/L),corpo:p.corpo.map(([x,t,b])=>[u((x-cx)/L),u((cy-t)/L),u((cy-b)/L)]),nad:[u((fx-cx)/L),u((cy-fy-fh)/L),u((fx+fw-cx)/L),u((cy-fy)/L)],raiz:[u((p.raiz[0]-cx)/L),u((cy-p.raiz[1])/L)]}}));
  await Promise.all([semEmenda('092620','rocha'),semEmenda('092629','areia'),semEmenda('092848','cerebro',768),semEmenda('092857','montipora',768),sharp(img('092637')).webp({quality:86}).toFile(PARA+'/zoantideos.webp')]);
  fs.writeFileSync(PARA+'/peixes.json',JSON.stringify(meta));console.log(Object.keys(meta))})();
