// Leitura da mão: forma dos dedos, filtro do tremor, lápis ligado pelo gancho e apagador de 3 dedos.
// Os limites foram medidos em 425 fotos de mãos (HaGRID) lidas pelo mesmo rastreador.
export const PADRAO={fecha:.34,abre:.50};
export const OSSOS=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
const lim=(x,a,b)=>Math.min(b,Math.max(a,x)),med=l=>[...l].sort((a,b)=>a-b)[l.length>>1];

// lm: 21 pontos na imagem (0 a 1). mundo: os mesmos em metros, quando houver. razao: largura/altura da imagem
export function forma(lm,mundo,razao){const D=(a,b)=>Math.hypot((lm[a].x-lm[b].x)*razao,lm[a].y-lm[b].y),M=mundo||null,E=M?(a,b)=>Math.hypot(M[a].x-M[b].x,M[a].y-M[b].y,M[a].z-M[b].z):D;
  const reto=[8,12,16,20].map(t=>E(t-3,t)/(E(t-3,t-2)+E(t-2,t-1)+E(t-1,t)||1)),longe=[8,12,16,20].map(t=>E(0,t)/(E(0,t-2)||1)),P=E(0,9)||1;
  const up=i=>reto[i]>.88&&longe[i]>1.15,r=D(4,8)/(Math.max(D(0,9),D(5,17)*1.4)||1);
  return{r, // distância entre as pontas do polegar e do indicador, em palmas
    firme:reto[0]>.62&&(!M||E(4,8)/P<.85), // no punho fechado as pontas também se encostam, mas o indicador está dobrado
    dobrado:reto[0]<.6,aberta:up(0)&&up(1)&&up(2)&&longe[3]>1.2,aponta:up(0)&&!up(1)&&!up(2),
    tres:up(0)&&up(1)&&(up(2)?longe[3]<1.25||reto[3]<.86:longe[2]<1.12&&longe[3]<1.12&&E(4,9)/P>.66)}}
export const palma=p=>Math.max(Math.hypot(p[0][0]-p[9][0],p[0][1]-p[9][1]),Math.hypot(p[5][0]-p[17][0],p[5][1]-p[17][1])*1.4,1);

// Filtro de um euro: segura o tremor com a mão devagar e solta quando ela corre. Velocidade medida em palmas por segundo
export class Filtro{constructor(corte=1.5,ganho=1.7){this.c=corte;this.g=ganho;this.p=null}
  passo(p,t,un){if(!this.p||t-this.t>.5){this.p=p.map(q=>[...q]);this.v=p.map(()=>0);this.t=t;return this.p}const dt=Math.max(.008,t-this.t),k=f=>1/(1+1/(2*Math.PI*f*dt));this.t=t;
    this.p=p.map((q,i)=>{const a=this.p[i],d=Math.hypot(q[0]-a[0],q[1]-a[1])/un/dt;this.v[i]+=(d-this.v[i])*k(1.5);const c=k(this.c+this.g*Math.max(0,this.v[i]-.25));return[a[0]+(q[0]-a[0])*c,a[1]+(q[1]-a[1])*c]});return this.p}}

// Um gancho liga o lápis, outro desliga. Quem prefere segurar o gancho e arrastar também desenha: ao soltar, o lápis desliga.
// passo() devolve o que fazer: liga, desliga (com `corte`: instante a partir do qual a tinta era só o movimento do gesto), risca, levanta
export class Lapis{constructor(per=PADRAO){this.per=per;this.zera()}
  zera(){this.on=false;this.fechado=false;this.modo='';this.h=[];this.nf=0;this.tMuda=-9;this.tres=0;this.dob=0}
  desliga(corte){this.on=false;this.modo='';return{desliga:true,corte}}
  passo(f,p,un,t){const{fecha,abre}=this.per,ant=this.fechado;this.h.push([t,f.r]);while(this.h.length&&t-this.h[0][0]>.7)this.h.shift();
    if(!ant){if(f.r<fecha&&f.firme&&!f.tres)this.nf++;else this.nf=0;if(this.nf>=2||this.nf&&f.r<fecha*.75)this.fechado=true}else if(f.r>abre||f.dobrado&&f.r>fecha)this.fechado=false;
    const clicou=this.fechado&&!ant&&t-this.tMuda>.28;if(!this.fechado)this.nf=f.r<fecha?this.nf:0;
    this.tres=f.tres?this.tres+1:0;if(this.tres===1)this.t3=t;
    if(!this.on){if(clicou){this.on=true;this.modo='gancho';this.p0=p;this.tMuda=t;return{liga:true}}return{}}
    if(this.tres>=2&&this.modo!=='gancho')return this.desliga(this.t3-.12);
    if(this.modo==='gancho'||this.modo==='arrasta'){
      if(this.fechado){if(this.modo==='gancho'&&t-this.tMuda>.4&&Math.hypot(p[0]-this.p0[0],p[1]-this.p0[1])>un*.4)this.modo='arrasta';return this.modo==='arrasta'?{risca:p}:{}}
      if(this.modo==='arrasta'){this.tMuda=t;return this.desliga(this.queda(t,true))}
      this.modo='assenta';this.tAbre=t;this.rA=f.r;return{}}
    // o indicador ainda está subindo depois de soltar o gancho: espera parar para não riscar esse movimento
    if(this.modo==='assenta'){const d=f.r-this.rA;this.rA=f.r;if(t-this.tAbre<.1||d>.04&&t-this.tAbre<.32)return{};this.modo='risca'}
    if(clicou){this.tMuda=t;return this.desliga(this.queda(t))}
    this.dob=f.dobrado?this.dob+1:0;if(this.dob>=3)return{levanta:true};if(f.dobrado)return{}; // mão fechada levanta o lápis sem desligar
    return{risca:p}}
  // quando os dedos começaram a se juntar (ou a se soltar)
  queda(t,abrindo){const H=this.h;if(abrindo){const m=Math.min(...H.map(q=>q[1]));let c=t;for(const[k,r]of H)if(r<=m+.08)c=k;return c}const M=med(H.map(q=>q[1]).filter(r=>r>this.per.fecha).concat(this.per.abre)),alto=Math.max(this.per.abre,M);let c=H[0]?.[0]??t;for(const[k,r]of H)if(r>=alto*.93)c=k;return c}}

// Aceno com 3 dedos: vai e volta. Devolve o caminho varrido quando a mão inverteu o sentido duas vezes
export class Aceno{constructor(){this.zera()}zera(){this.h=[];this.n=0;this.t=-9;this.e=null;this.s=0}
  passo(c,un,t){if(t-this.t>.35)this.zera();this.t=t;this.h.push([t,c]);while(t-this.h[0][0]>1.3)this.h.shift();
    if(!this.e){this.e=c;this.tn=t;return null}if(t-this.tn>1.1){this.n=0;this.d=null;this.e=c;this.tn=t}
    const v=[c[0]-this.e[0],c[1]-this.e[1]],L=Math.hypot(...v);if(!this.d){if(L>un*.4){this.d=[v[0]/L,v[1]/L];this.e=c;this.tn=t}return null}
    const a=v[0]*this.d[0]+v[1]*this.d[1];if(a>0)this.e=c,this.tn=t;else if(a<-un*.4){this.d=[v[0]/L,v[1]/L];this.e=c;this.tn=t;if(++this.n>=2){this.n=1;return this.h.map(q=>q[1])}}return null}}

// Limites do gancho para esta mão, a partir do afastamento com os dedos abertos e fechados
export function ajustar(aberta,fechada){const d=aberta-fechada;if(!(d>.3))return{...PADRAO};const fecha=lim(fechada+d*.2,.30,.46);return{fecha,abre:lim(fechada+d*.4,fecha+.14,.68)}}

// Mão de desenho, para mostrar a pose pedida. pose: 'aberta' | 'gancho' | 'tres' | 'aponta'
export function boneco(pose){const p=[[0,0]],base=[[-.34,.80],[-.10,.95],[.13,.92],[.34,.80]],ang=[-14,-3,8,20],tam=[[.42,.27,.22],[.46,.31,.23],[.42,.29,.22],[.33,.21,.19]],R=Math.PI/180;
  const alto={aberta:[1,1,1,1],gancho:[2,1,1,1],tres:[1,1,1,0],aponta:[1,0,0,0]}[pose];p.push([-.26,.18],[-.52,.40]);if(pose==='aberta')p.push([-.76,.62],[-.95,.80]);else if(pose==='gancho')p.push([-.72,.68],[-.86,.98]);else p.push([-.42,.62],[-.16,.66]);
  base.forEach((b,i)=>{p.push(b);let[x,y]=b;if(alto[i]===1)for(const l of tam[i]){x+=Math.sin(ang[i]*R)*l;y+=Math.cos(ang[i]*R)*l;p.push([x,y])}else if(alto[i]===2)p.push([-.60,1.08],[-.76,1.12],[-.84,1.02]);else p.push([x,y+.16],[x-.03,y-.02],[x-.02,y-.2])});return p}
