// Os sete poderes: o que cada mão faz com cada um e o que acontece onde ele bate.
import {Pecas,malhas,METAIS,quat,vezes,sorte,naDir} from './solidos.js';
const R=Math.random,TAU=Math.PI*2,lim=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k,sg=()=>(R()+R()+R()-1.5)/1.5;
export const PODERES=[
  {id:'raio',nome:'Raio',cor:[.30,.47,1],dica:'Os raios saltam dos dedos para a parede e para o metal.'},
  {id:'laser',nome:'Laser',cor:[1,.10,.05],dica:'O feixe derrete o que toca. Mova a mão para riscar.'},
  {id:'fogo',nome:'Fogo',cor:[1,.42,.10],dica:'A chama queima a parede e continua acesa. O vento e o gelo apagam.'},
  {id:'gelo',nome:'Gelo',cor:[.55,.80,1],dica:'O gelo se espalha e cria cristais. O calor derrete e vira vapor.'},
  {id:'vento',nome:'Vento',cor:[.80,.90,.95],dica:'O vento empurra fumaça, folhas e chamas.'},
  {id:'metal',nome:'Metal',cor:[.62,.70,.82],dica:'Feche a mão para puxar o metal. Abra para cravar na parede.'},
  {id:'telecinese',nome:'Telecinese',cor:[.80,.28,.95],dica:'Feche a mão para arrancar um pedaço da parede. Abra para arremessar.'}];
const TIPO={raio:0,laser:1,fogo:2,gelo:3,vento:4,metal:5,telecinese:6},COR=Object.fromEntries(PODERES.map(p=>[p.id,p.cor]));

// caminho quebrado de um raio entre dois pontos
function quebra(a,b,des,n=6){let L=[a,b];for(let k=0;k<n;k++){const M=[L[0]];for(let i=1;i<L.length;i++){const p=L[i-1],q=L[i],dx=q[0]-p[0],dy=q[1]-p[1],s=sg()*des;M.push([(p[0]+q[0])/2-dy*s,(p[1]+q[1])/2+dx*s],q)}L=M}return L}

export class Poderes{
  constructor(M,olhos,som){this.M=M;this.o=olhos;this.som=som;this.pc=new Pecas;malhas(M);this.atual='raio';this.c=new Map;this.pt=[];this.raios=[];this.jatos=[];this.un=null;this.t=0;this.ativo=0;this.maxPt=M.leve?900:3200;this.nMetal=M.leve?26:52}
  get som2(){return this.som||{canal(){},golpe(){},cala(){}}}
  troca(id){if(id===this.atual)return;this.atual=id;this.un=null;for(const c of this.c.values()){c.k=0;c.carga=0}for(const s of this.pc.l)if(s.modo==='orbita'||s.modo==='mao'){s.modo='livre';s.g=1.3;s.chao=.04+R()*.16;s.vida=Math.min(s.vida,6)}}
  pan(x){return(x/this.M.A*2-1)*.8}
  limpa(){this.pc.l=[];this.pt=[];this.raios=[];for(const c of this.c.values()){c.carga=0;c.k=0}}

  // ---------- peças comuns ----------
  p(x,y,vx,vy,cor,tipo,tam,vida,o={}){if(this.pt.length<this.maxPt)this.pt.push({x,y,vx,vy,cor,tipo,tam,vida,v0:vida,g:0,arr:.6,turb:0,...o})}
  faiscas(x,y,n,cor,vel=1.2,dx=0,dy=.3){const ch=y-.08-R()*.22;for(let i=0;i<n;i++){const a=R()*TAU,v=vel*(.15+R()*R()*1.1);this.p(x,y,Math.cos(a)*v+dx*v,Math.sin(a)*v+dy*v,cor,0,.0011+R()*.0014,.35+R()*.9,{g:1.9,arr:.9,chao:ch-R()*.05,esfria:1})}}
  brasas(x,y,n,r=.04,vy=.3){for(let i=0;i<n;i++)this.p(x+sg()*r,y+sg()*r,sg()*.25,vy*(.4+R()),[5,1.6,.25],0,.0011+R()*.0012,.8+R()*1.8,{g:-.18,arr:1.1,turb:1.5,esfria:1})}
  raio(a,b,larg=.010,vida=.13,forca=1,ramos=2,cor=COR.raio){const d=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d<.004)return;const n=d>.35?7:d>.1?5:4,pts=quebra(a,b,.23,n);this.raios.push({pts,larg,vida,v0:vida,f:forca,cor,fa:.15});for(let i=0;i<ramos;i++){const k=(.15+R()*.65)*pts.length|0,p=pts[k],an=Math.atan2(b[1]-a[1],b[0]-a[0])+sg()*1.3,l=d*(.12+R()*.34);this.raios.push({pts:quebra(p,[p[0]+Math.cos(an)*l,p[1]+Math.sin(an)*l],.26,n-2),larg:larg*.5,vida:vida*.8,v0:vida*.8,f:forca*.55,cor,fa:.9})}if(this.raios.length>70)this.raios.splice(0,this.raios.length-70)}
  luz(x,y,z,raio,cor,k){this.M.luz(x,y,z,raio,cor[0]*k,cor[1]*k,cor[2]*k)}
  // calor derrete cristais por perto e solta vapor
  aquece(x,y,r,k){for(const s of this.pc.l)if(s.m===1&&s.modo==='preso'&&Math.hypot(s.p[0]-x,s.p[1]-y)<r){s.vida=Math.min(s.vida,.9*(1-k)+.25);if(R()<.25)this.M.fluido(s.p[0],s.p[1],s.p[0],s.p[1],.022,0,.2,[0,0,14,0])}}
  cristais(x,y,n,r,tam,z=.03){for(let i=0;i<n;i++){const a=R()*TAU,q=Math.sqrt(R())*r,px=x+Math.cos(a)*q,py=y+Math.sin(a)*q;if(this.o.pessoa(px,py)>.4)continue;const f=tam*(.45+R()*.9)*(1.15-q/r*.6),dx=Math.cos(a)*q/r+sg()*.35,dy=Math.sin(a)*q/r+.25+sg()*.3,az=Math.atan2(dy,dx),in_=.35+R()*.75;const Q=vezes(quat(0,0,1,az),quat(0,1,0,-in_));this.pc.nova({n:'cristal',m:1,p:[px,py,z],q:Q,e:[f,f*(.22+R()*.12),f*(.22+R()*.12)],modo:'preso',cresce:0,pressa:1.6+R()*2.6,vida:16+R()*14})}
    const L=this.pc.l.filter(s=>s.m===1&&s.modo==='preso');if(L.length>150)for(const s of L.slice(0,L.length-150))s.vida=Math.min(s.vida,.6)}
  impacto(x,y,f){this.M.onda(x,y,f);this.M.treme(f*.8)}

  // palma para a câmera, dedos para cima: o poder se dobra para o lado livre e acerta a sala, em vez de sair pelo alto da tela
  rumo(h,c){const d=h.dir;if(h.alvo||h.gesto==='aponta')return d;const e=Math.atan2(d[0],d[1]),a=Math.abs(e);if(a>1.5)return d;if(!c.lado||a>.55)c.lado=a>.55?Math.sign(e):this.livre(h);const n=c.lado*(1.27+Math.max(0,e*c.lado)*.17);return[Math.sin(n),Math.cos(n)]}
  livre(h){const u=this.ult?.find(q=>q!==h&&q.id!==h.id);if(u)return Math.sign(h.c[0]-u.c[0])||1;let e=0,r=0;for(let i=1;i<9;i++){e+=this.o.pessoa(h.c[0]-h.tam*1.2-i*.05,h.c[1]);r+=this.o.pessoa(h.c[0]+h.tam*1.2+i*.05,h.c[1])}return Math.abs(e-r)>.6?(e>r?1:-1):h.c[0]<this.M.A/2?1:-1}

  // ---------- quadro ----------
  passo(dt,t,maos){this.t=t;this.ult=maos;const M=this.M,S=this.som2,P=this.atual,vis=new Set;let ativo=0;this.jatos=[];
    M.maos=[-9,-9,-9,-9];M.raioMao=.2;maos.forEach((h,i)=>{if(i<2){M.maos[i*2]=h.c[0];M.maos[i*2+1]=h.c[1];M.raioMao=i?Math.max(M.raioMao,h.tam):Math.max(.08,h.tam)}});if(maos.length===1){M.maos[2]=M.maos[0];M.maos[3]=M.maos[1]}
    const un=this.uniao(maos,dt);
    maos.slice(0,2).forEach((h,i)=>{vis.add(h.id);let c=this.c.get(h.id);if(!c){c={k:0,carga:0,i,desde:t,ac:0,gest:h.gesto,mx:h.c[0],my:h.c[1],tl:-9};this.c.set(h.id,c)}c.i=i;
      const dir=h.rumo=this.rumo(h,c),o=h.gesto==='aponta'&&h.p?h.p[8]:[h.c[0]+dir[0]*h.tam*.30,h.c[1]+dir[1]*h.tam*.30],m=h.alvo||this.o.mira(o,dir,h.fuga||0);
      // o alvo desliza, para o feixe não pular
      if(!c.m||Math.hypot(c.m.x-m.x,c.m.y-m.y)>.5)c.m={...m};else{const q=1-Math.exp(-dt*16);c.ax=c.m.x;c.ay=c.m.y;c.m={...m,x:mix(c.m.x,m.x,q),y:mix(c.m.y,m.y,q)}}c.o=o;
      const punho=h.gesto==='punho',jorra=(h.gesto==='aberta'||h.gesto==='aponta')&&!h.menu&&!un&&t-c.desde>.30;
      if(punho&&c.gest!=='punho')this.fecha(h,c);
      if(!punho&&c.gest==='punho'&&!un){if(c.carga>.22)this.solta(h,c);c.carga=0}c.gest=h.gesto;
      c.carga=punho&&!un?Math.min(1,c.carga+dt/1.5):un?0:c.carga;c.k+=((jorra?1:0)-c.k)*(1-Math.exp(-dt*(jorra?5:11)));if(c.k<.01)c.k=0;c.fino=h.gesto==='aponta';
      if(c.k>.02)this.jorra(h,c,dt);if(c.carga>.02)this.carrega(h,c,dt);if(!c.k&&!c.carga&&!un)this.repouso(h,c,dt);
      ativo=Math.max(ativo,c.k,c.carga*.8);S.canal(P,i,Math.max(c.k*(c.fino?.8:1),c.carga*.62),this.pan(h.c[0]),punho?.72+c.carga*.5:1);
      if(h.gesto==='aberta'&&h.cresc>.16&&t-c.desde>.7&&t-c.tl>2.2){c.tl=t;this.lente(h)}});
    for(const[k]of this.c)if(!vis.has(k))this.c.delete(k);
    for(let i=0;i<2;i++)if(!maos[i])S.canal(P,i,0);for(const q of PODERES)if(q.id!==P)for(const i of[0,1])S.canal(q.id,i,0);S.canal(P,2,un?.4+un.k*.8:0,un?this.pan(un.x):0,un?.8+un.k*.45:1);if(un)ativo=Math.max(ativo,.4+un.k*.6);
    this.ativo+=(ativo-this.ativo)*(1-Math.exp(-dt*5));M.ambAlvo=mix(1,{raio:.50,laser:.52,fogo:.60,gelo:.80,vento:.88,metal:.84,telecinese:.62}[P],lim(this.ativo));M.corC=COR[P];
    this.vivo(dt)}

  // ---------- duas mãos juntas: uma esfera cresce entre elas ----------
  uniao(m,dt){const a=m[0],b=m[1];let u=this.un;if(!a||!b||!a.p||!b.p){if(u&&(u.fora=(u.fora||0)+dt)>.35)this.un=u=null;return u}const tam=(a.tam+b.tam)/2,d=Math.hypot(a.c[0]-b.c[0],a.c[1]-b.c[1]),ab=a.gesto!=='punho'&&b.gesto!=='punho';
    if(!u&&ab&&d<tam*2.3)u=this.un={k:0,t:0};if(!u)return null;u.fora=0;u.x=(a.c[0]+b.c[0])/2;u.y=(a.c[1]+b.c[1])/2+tam*.12;u.d=d;u.t+=dt;
    if(d>tam*3.3||!ab&&u.k<.2){if(u.k>.3)this.explode(u,a,b);this.un=null;return null}
    u.k=Math.min(1,u.k+dt/2.4);const r=lim(d*.34,.03,.22)*(.45+u.k*.75),P=this.atual,M=this.M;u.r=r;M.orbe(u.x,u.y,r,TIPO[P],.35+u.k*.85);this.luz(u.x,u.y,.30,.55,COR[P],(2+u.k*7)*(P==='gelo'||P==='metal'||P==='vento'?.35:1)*(.85+R()*.3));if(u.k>.5)M.treme(u.k*.18);
    if(P==='raio'&&R()<dt*26)for(const h of[a,b]){const q=h.p[[4,8,12,16,20][R()*5|0]];this.raio(q,[u.x+sg()*r*.5,u.y+sg()*r*.5],.006+.004*u.k,.09,.8,1)}
    if(P==='fogo'){M.fluido(u.x,u.y,u.x,u.y,r*.55,0,.25,[2.6*u.k,.1,0,0]);if(R()<dt*20)this.brasas(u.x,u.y,2,r)}
    if(P==='gelo'){M.fluido(u.x,u.y,u.x,u.y,r*.7,0,-.12,[0,0,2.2,0]);this.neve(u.x,u.y,dt*50,r)}
    if(P==='vento'||P==='telecinese'){M.fluido(u.x,u.y,u.x,u.y,r*2.2,P==='vento'?2.6:.8,0,[0,0,0,P==='vento'?.9:.15],2);if(P==='vento')this.folhas(u.x,u.y,dt*16,r*3)}
    if(P==='laser'&&R()<dt*40)this.faiscas(u.x,u.y,2,[6,.8,.3],.7);if(P==='metal')this.metal(u.x,u.y);
    if(P==='telecinese'&&R()<dt*14)this.poeirinha(u.x+sg()*.3,u.y-.2);return u}
  explode(u,a,b){const f=.6+u.k*.8,P=this.atual,M=this.M,S=this.som2,x=u.x,y=u.y;this.impacto(x,y,f);S.golpe(P,1.1,this.pan(x),.82);M.flash(P==='vento'||P==='metal'?.05:.45*f,COR[P]);
    const an=[];for(let i=0;i<14;i++)an.push(i/14*TAU+sg()*.3);const alvo=q=>{const m=this.o.mira([x+Math.cos(q)*.1,y+Math.sin(q)*.1],[Math.cos(q),Math.sin(q)],.5);return m};
    if(P==='raio')for(const q of an){const m=alvo(q);this.raio([x,y],[m.x,m.y],.016,.34+R()*.2,1.3,4);if(m.bate)this.bateRaio(m,1)}
    else if(P==='laser'){for(const q of an.slice(0,9)){const m=alvo(q);M.fita([[x,y],[m.x,m.y]],.05,COR.laser,3.2);if(m.bate){M.marca(m.x,m.y,m.x,m.y,.035,{calor:2,fuligem:.5,prof:m.prof});this.faiscas(m.x,m.y,26,[7,2,.6],1.5)}}M.fluido(x,y,x,y,.12,9,0,[6,2,0,0],1)}
    else if(P==='fogo'){M.fluido(x,y,x,y,.10*f+.03,18*f,0,[10,7,0,0],1);this.brasas(x,y,130,.12,.7);this.faiscas(x,y,70,[6,2,.4],1.9);for(const q of an.slice(0,7)){const m=alvo(q);if(m.bate)M.marca(m.x,m.y,m.x,m.y,.10,{calor:1.3,fuligem:.45,prof:m.prof})}}
    else if(P==='gelo'){M.fluido(x,y,x,y,.13*f,9,0,[0,0,16,0],1);this.neve(x,y,170,.16,1.4);for(const q of an){const m=alvo(q);if(m.bate){M.marca(m.x,m.y,m.x,m.y,.11,{gelo:1,prof:m.prof});this.cristais(m.x,m.y,7,.09,.10)}}}
    else if(P==='vento'){M.fluido(x,y,x,y,.22,22,0,[0,0,0,9],1);this.folhas(x,y,60,.2,2.2);for(const s of this.pc.l)this.empurra(s,x,y,2.6);M.treme(1)}
    else if(P==='metal'){for(const s of this.pc.l)if(s.modo==='orbita'){const q=R()*TAU,m=alvo(q);this.lanca(s,m,3.4)}}
    else{M.fluido(x,y,x,y,.2,15,0,[0,0,0,4],1);const L=an.slice(0,4).map(alvo).filter(m=>m.bate);for(const m of L)this.arranca(m,null,8);for(const s of this.pc.l)this.empurra(s,x,y,1.8)}}
  empurra(s,x,y,f){const dx=s.p[0]-x,dy=s.p[1]-y,d=Math.hypot(dx,dy)+.05;if(s.m===1&&s.modo==='preso'||d>1.1)return;s.modo='livre';s.g=s.m===3?.25:1.6;s.chao??=.03+R()*.18;s.v=[dx/d*f*(.5+R()*.7),dy/d*f*(.5+R()*.6)+.4,(R()-.2)*.8];s.w[3]=8+R()*14;s.vida=Math.min(s.vida,9)}

  // ---------- pequenos ingredientes ----------
  neve(x,y,n,r,vel=.12){n=n+R()|0;for(let i=0;i<n;i++){const a=R()*TAU;this.p(x+sg()*r,y+sg()*r,Math.cos(a)*vel*R(),Math.sin(a)*vel*R(),[.62,.78,1],1,.0012+R()*.0026,.7+R()*1.6,{g:.10,arr:1.6,turb:.7,pisca:1,luzLoc:1})}}
  poeirinha(x,y){this.p(x,y,sg()*.05,.12+R()*.25,[.20,.18,.16],2,.0014+R()*.002,.8+R()*1.4,{g:-.12,turb:.6})}
  folhas(x,y,n,r,vel=.5){n=n+R()|0;for(let i=0;i<n;i++){if(this.pc.l.filter(s=>s.m===3).length>90)return;const a=R()*TAU,e=.024+R()*.020;this.pc.nova({n:'folha',m:3,p:[x+Math.cos(a)*r*R(),y+Math.sin(a)*r*R(),.05+R()*.45],v:[Math.cos(a)*vel,Math.sin(a)*vel,0],w:[R()-.5,R()-.5,R()-.5,5+R()*9],e:[e,e,e],g:.22,arr:.9,vida:4+R()*4,chao:.02+R()*.15,pula:0})}}
  metal(x,y){const n=this.pc.l.filter(s=>s.modo==='orbita').length;if(n<this.nMetal)for(let i=0;i<2;i++){const l=R()<.5?-.08:this.M.A+.08,e=(.017+R()*.022)*(this.M.leve?1.15:1);const nm=METAIS[R()*METAIS.length|0],k=nm==='lamina'?1.9:nm==='engrenagem'?1.5:1;this.pc.nova({n:nm,m:0,p:[l,R()*.8+.1,.1+R()*.5],v:[0,0,0],e:[e*k,e*k,e*k],modo:'orbita',o:[R()*TAU,R()*TAU,.35+R()*.9,1.2+R()*2.2],vida:60,x:[0,0,R(),R()]})}}

  // ---------- mão sem fazer força: o poder respira nos dedos ----------
  repouso(h,c,dt){const P=this.atual,M=this.M,cor=COR[P];if(!h.p)return;const pt=[4,8,12,16,20];
    if(P==='raio'&&R()<dt*9){const i=R()*4|0;this.raio(h.p[pt[i]],h.p[pt[i+1]],.0035,.07,.6,0)}
    if(P==='raio'||P==='laser'||P==='fogo')this.luz(h.c[0],h.c[1],.30,.22,cor,.5+R()*.2)}

  // ---------- punho: junta energia ----------
  carrega(h,c,dt){const P=this.atual,M=this.M,k=c.carga,x=h.c[0],y=h.c[1],r=h.tam*(.42+k*.30);if(k>.7)M.treme((k-.6)*.22);
    if(P!=='metal'&&P!=='telecinese')M.orbe(x,y,r*(P==='laser'?.62:1),TIPO[P],k*(P==='gelo'?.6:.95));this.luz(x,y,.30,.34+k*.2,COR[P],(1+k*4)*(P==='gelo'||P==='vento'||P==='metal'?.3:P==='telecinese'?.4:1)*(.8+R()*.4));
    if(P==='raio'&&R()<dt*(10+k*30)){const a=R()*TAU,q=h.p?h.p[1+(R()*20|0)]:[x,y];this.raio(q,[x+Math.cos(a)*r*2*(.5+R()),y+Math.sin(a)*r*2*(.5+R())],.004+k*.004,.08,.9,1)}
    if(P==='fogo'){M.fluido(x,y,x,y,r*.55,0,.35,[3.4*k,.15,0,0]);if(R()<dt*18*k)this.brasas(x,y,1,r)}
    if(P==='gelo'){M.fluido(x,y,x,y,r*.7,0,-.10,[0,0,2*k,0]);this.neve(x,y,dt*34*k,r)}
    if(P==='vento'){M.fluido(x,y,x,y,r*1.9,2.4*k,0,[0,0,0,.8*k],2);this.folhas(x,y,dt*7*k,r*3)}
    if(P==='laser'&&R()<dt*30*k){const a=R()*TAU,d=r*(2+R()*2);this.p(x+Math.cos(a)*d,y+Math.sin(a)*d,-Math.cos(a)*d*3,-Math.sin(a)*d*3,[5,.4,.2],0,.0012,.3)}
    if(P==='metal')this.metal(x,y);if(P==='telecinese'&&R()<dt*16)this.poeirinha(c.gx??c.m.x+sg()*.12,(c.gy??c.m.y)+sg()*.1)}
  fecha(h,c){const P=this.atual;c.carga=0;if(P==='metal'){for(const s of this.pc.l)if(s.m===0&&s.modo!=='orbita'){s.modo='orbita';s.dono=null;s.vida=60;s.o=[R()*TAU,R()*TAU,.35+R()*.9,1.2+R()*2.2]}this.som2.golpe('metal',.35,this.pan(h.c[0]),1.35)}
    if(P==='telecinese'){const m=c.m;if(m&&m.bate&&!this.pc.l.some(s=>s.modo==='mao'&&s.dono===h.id))this.arranca(m,h,12)}}
  // pedaços da própria imagem da parede se soltam
  arranca(m,h,n){const M=this.M,r=h?.115:.085;M.fotografa();M.furo(m.x,m.y,r);M.treme(.45);this.som2.golpe('telecinese',h?.8:.5,this.pan(m.x),1.2);const G=h?{x:m.x,y:m.y}:null;
    for(let i=0;i<n;i++){const a=i*2.4,q=Math.sqrt((i+.4)/n)*r*.86,x=m.x+Math.cos(a)*q,y=m.y+Math.sin(a)*q,e=r*(.42+R()*.26);this.pc.nova({n:'pedaco'+(i%4),m:2,p:[x,y,.03+R()*.02],q:[0,0,0,1],e:[e,e,e*(.7+R()*.5)],x:[x,y,R(),0],w:[R()-.5,R()-.5,R()-.5,.5+R()*1.1],vida:h?40:7,modo:h?'mao':'livre',dono:h?.id,rel:[Math.cos(a)*q*1.25,Math.sin(a)*q*1.25,sg()*.10],v:h?[0,0,0]:[sg()*.8,.5+R()*.8,.3+R()*.5],g:1.9,chao:.03+R()*.16,nasc:this.t,G})}
    M.fluido(m.x,m.y,m.x,m.y,r*.8,1.6,0,[0,.6,0,16],1);for(let i=0;i<34;i++)this.p(m.x+sg()*r,m.y+sg()*r,sg()*.4,R()*.5,[.20,.18,.16],2,.0016+R()*.0025,.7+R(),{g:1.1,arr:.8})}

  // ---------- punho que abre: descarrega de uma vez ----------
  solta(h,c){const P=this.atual,M=this.M,S=this.som2,k=c.carga,m=c.m,o=c.o,d=h.rumo,f=.4+k*.9;S.golpe(P,.55+k*.6,this.pan(h.c[0]),1.12-k*.3);M.treme(.25+k*.7);M.onda(o[0],o[1],.35*f);if(P!=='vento'&&P!=='metal')M.flash(.30*f,COR[P]);
    if(P==='raio'){const n=3+k*6|0;for(let i=0;i<n;i++){const b={...m,x:m.x+sg()*.12,y:m.y+sg()*.12};this.raio(o,[b.x,b.y],.012+k*.010,.25+R()*.25,1.4,4);if(b.bate)this.bateRaio(b,1)}}
    if(P==='laser'){c.pulso=.45+k*.5;if(m.bate){this.impacto(m.x,m.y,f);M.marca(m.x,m.y,m.x,m.y,.045+.05*k,{calor:2.2,fuligem:.8,prof:m.prof});this.faiscas(m.x,m.y,60+90*k|0,[8,2.4,.7],2);M.fluido(m.x,m.y,m.x,m.y,.06,8*f,0,[10,14,0,0],1)}}
    if(P==='fogo')for(let i=0;i<4;i++)this.pc.nova({n:'folha',m:3,p:[o[0],o[1],.2],v:[d[0]*(1.5+i*.22)+sg()*.1,d[1]*(1.5+i*.22)+sg()*.1,-.2],e:[1e-4,1e-4,1e-4],modo:'bola',alvo:m,k:f,vida:1.6,som:0,o0:[o[0],o[1]]});
    if(P==='gelo'){for(let i=0;i<9+k*12;i++){const e=.035+R()*.045;this.pc.nova({n:'cristal',m:1,p:[o[0]+sg()*.03,o[1]+sg()*.03,.3],v:[d[0]*3+sg()*.35,d[1]*3+sg()*.35,-.4],q:naDir(d[0],d[1]),w:[d[0],d[1],0,9],e:[e,e*.24,e*.24],modo:'tiro',alvo:{...m,x:m.x+sg()*.10,y:m.y+sg()*.10},o0:[o[0],o[1]],vida:3,g:0})}M.fluido(o[0],o[1],o[0]+d[0]*.1,o[1]+d[1]*.1,.07,d[0]*3,d[1]*3,[0,0,20,0])}
    if(P==='vento'){for(let i=0;i<4;i++)M.fluido(o[0]+d[0]*i*.12,o[1]+d[1]*i*.12,o[0]+d[0]*(i+1)*.12,o[1]+d[1]*(i+1)*.12,.12,d[0]*5.5*f,d[1]*5.5*f,[0,0,0,5]);c.raj=.7+k*.6;M.onda(o[0]+d[0]*.2,o[1]+d[1]*.2,.8*f);this.folhas(o[0],o[1],22,.1,.4)}
    if(P==='metal'){for(const s of this.pc.l)if(s.modo==='orbita'&&(s.dono===h.id||s.dono==null))this.lanca(s,{...m,x:m.x+sg()*.21,y:m.y+sg()*.19},3+k*2)}
    if(P==='telecinese')for(const s of this.pc.l)if(s.modo==='mao'&&s.dono===h.id)this.lanca(s,{...m,x:m.x+sg()*.10,y:m.y+sg()*.10},2.2+k*1.6)}
  lanca(s,m,v){const dx=m.x-s.p[0],dy=m.y-s.p[1],l=Math.hypot(dx,dy)||1;s.modo='tiro';s.alvo=m;s.o0=[s.p[0],s.p[1]];s.v=[dx/l*v,dy/l*v,-(s.p[2])*v/l];s.w[3]=5+R()*12;s.vida=3}

  // ---------- mão aberta: jorra enquanto estiver aberta ----------
  jorra(h,c,dt){const P=this.atual,M=this.M,k=c.k,o=c.o,m=c.m,d=[m.x-o[0],m.y-o[1]],L=Math.hypot(...d)||1,u=[d[0]/L,d[1]/L],fi=c.fino,cor=COR[P],T=h.p&&!fi?[8,12,16,20,4].map(i=>h.p[i]):[o],bx=c.ax??m.x,by=c.ay??m.y;
    this.jatos.push({o,u,L,k,P});
    if(P==='raio'){c.ac-=dt;if(c.ac<=0){c.ac=.028+R()*.06;const n=fi?1:1+(R()*2.4|0);for(let i=0;i<n;i++){let b={...m,x:m.x+sg()*(fi?.02:.10),y:m.y+sg()*(fi?.02:.10)};
          // metal por perto atrai a descarga
          const met=this.pc.l.filter(s=>s.m===0&&Math.hypot(s.p[0]-b.x,s.p[1]-b.y)<.28);if(met.length&&R()<.8){const s=met[R()*met.length|0];b={...b,x:s.p[0],y:s.p[1],metal:1};for(let q=0;q<2&&met.length>1;q++){const z=met[R()*met.length|0];this.raio([s.p[0],s.p[1]],[z.p[0],z.p[1]],.005,.12,.9,0)}}
          this.raio(T[R()*T.length|0],[b.x,b.y],fi?.012:.010,.09+R()*.08,k,fi?3:2);if(b.bate)this.bateRaio(b,.35*k)}if(R()<.25)M.treme(.16)}
      if(R()<dt*20&&T.length>1)this.raio(T[R()*5|0],T[R()*5|0],.004,.06,.7,0);const z=.6+R()*.9;this.luz(o[0],o[1],.26,.40,cor,3.6*k*z);this.luz(m.x,m.y,m.prof>0?m.prof*.55+.10:.18,.42,cor,5.5*k*(.4+R()*1.1))}
    if(P==='laser'){c.pulso=Math.max(0,(c.pulso||0)-dt);const w=(fi?.020:.036)*(1+c.pulso*2.2),q=k*(1+c.pulso*1.4);M.fita([o,[mix(o[0],m.x,.5),mix(o[1],m.y,.5)],[m.x,m.y]],w,cor,2+q);this.luz(o[0],o[1],.24,.24,cor,3*q);for(const f of[.35,.7])this.luz(mix(o[0],m.x,f),mix(o[1],m.y,f),.20,.22,cor,1.6*q);
      if(m.bate){const r=(fi?.0085:.014)*(1+c.pulso);M.marca(m.x,m.y,bx,by,r,{calor:dt*22*q,fuligem:dt*1.2,prof:m.prof,irreg:.5});M.marca(m.x,m.y,bx,by,r*2.6,{gelo:-dt*4,calor:dt*.9,prof:m.prof});this.luz(m.x,m.y,m.prof>0?m.prof*.55+.07:.14,.30,[1,.35,.14],7*q*(.8+R()*.4));if(R()<dt*60*k)this.faiscas(m.x,m.y,3,[8,2.6,.7],1.3,-u[0]*.3,.35);M.fluido(m.x,m.y,m.x,m.y,.016,-u[0]*.2,.35,[2.4*k,3.4*k,0,0]);this.aquece(m.x,m.y,.07,1);M.treme(.05)}
      M.orbe(o[0],o[1],h.tam*.17*(1+c.pulso),1,k)}
    if(P==='fogo'){const v=2.3,r=fi?.020:Math.max(.036,h.tam*.21),l=Math.min(L,.20);M.fluido(o[0],o[1],o[0]+u[0]*l,o[1]+u[1]*l,r,u[0]*v*k,u[1]*v*k,[21*k,.3,0,0]);if(!fi)for(const p of T.slice(0,3))M.fluido(p[0],p[1],p[0],p[1],.012,u[0]*1.4,u[1]*1.4,[9*k,0,0,0]);if(L>.3)M.fluido(o[0]+u[0]*l,o[1]+u[1]*l,o[0]+u[0]*Math.min(L*.8,.5),o[1]+u[1]*Math.min(L*.8,.5),r*1.4,u[0]*v*.8*k,u[1]*v*.8*k,[6.5*k,.3,0,0]);
      const z=.75+R()*.5;this.luz(o[0]+u[0]*.12,o[1]+u[1]*.12,.26,.42,cor,5*k*z);this.luz(mix(o[0],m.x,.8),mix(o[1],m.y,.8),.22,.45,cor,5*k*(.7+R()*.6));if(R()<dt*34*k)this.brasas(o[0]+u[0]*L*R(),o[1]+u[1]*L*R(),1,.05,.5);
      if(m.bate){c.q=Math.min(1,(c.q||0)+dt*.9);M.fluido(m.x-.03,m.y,m.x+.03,m.y,fi?.02:.05,u[0]*.5,.55,[6*k,.2,0,0]);M.marca(m.x,m.y,bx,by,(fi?.04:.085)*(.5+c.q*.6),{calor:dt*2.1*k,fuligem:dt*.16,gelo:-dt*1.6,prof:m.prof,irreg:1.3});this.aquece(m.x,m.y,.16,.8)}else c.q=0}
    if(P==='gelo'){const v=2,r=fi?.022:Math.max(.034,h.tam*.17),l=Math.min(L*.8,.30);M.fluido(o[0],o[1],o[0]+u[0]*l,o[1]+u[1]*l,r,u[0]*v*k,u[1]*v*k,[0,0,2.3*k,0]);for(let i=0;i<dt*150*k;i++){const a=.5+R()*1.6;this.p(o[0]+sg()*r,o[1]+sg()*r,u[0]*a+sg()*.22,u[1]*a+sg()*.22,[.62,.80,1.05],1,.0011+R()*.0027,.4+R()*1.0,{g:.12,arr:1.1,turb:.8,pisca:1,luzLoc:1})}
      this.luz(o[0],o[1],.28,.34,cor,1.0*k);this.luz(m.x,m.y,.24,.36,cor,1.1*k);if(m.bate){M.marca(m.x,m.y,bx,by,(fi?.03:.07),{gelo:1,calor:-dt*3,prof:m.prof});c.ac-=dt;if(c.ac<=0){c.ac=.16+R()*.14;this.cristais(m.x,m.y,fi?1:3,fi?.03:.085,fi?.05:.075);if(R()<.35)this.som2.golpe('caco',.16,this.pan(m.x),.7+R()*.7)}}
      if(h.p&&R()<dt*8)M.fluido(h.c[0],h.c[1],h.c[0],h.c[1],h.tam*.3,0,-.15,[0,0,5,0])}
    if(P==='vento'){c.raj=Math.max(0,(c.raj||0)-dt);const v=(3.1+c.raj*3)*(.8+.35*Math.sin(this.t*7+c.i)),l=Math.min(L,.55),r=fi?.05:.11;M.fluido(o[0],o[1],o[0]+u[0]*l,o[1]+u[1]*l,r,u[0]*v*k,u[1]*v*k,[0,0,0,1.5*k]);if(R()<dt*4)M.fluido(o[0]+u[0]*l,o[1]+u[1]*l,o[0]+u[0]*l,o[1]+u[1]*l,.12,sg()*7,0,[0,0,0,1],2);
      this.folhas(o[0]-u[0]*.1,o[1]-u[1]*.1,dt*30*k,.16,.3);for(let i=0;i<dt*90*k;i++){const a=1.2+R()*2.6;this.p(o[0]+sg()*r*1.6+u[0]*R()*.3,o[1]+sg()*r*1.6+u[1]*R()*.3,u[0]*a,u[1]*a,[.55,.50,.42],1,.0008+R()*.0013,.4+R()*.7,{arr:.5,turb:2.4,luzLoc:1})}
      if(m.bate)M.marca(m.x,m.y,m.x,m.y,.16,{calor:-dt*2.6*k,prof:-1});M.treme(.05*k)}
    if(P==='metal'){this.metal(h.c[0],h.c[1]);c.ac-=dt;if(c.ac<=0){c.ac=fi?.10:.055;const s=this.pc.l.find(s=>s.modo==='orbita'&&(s.dono===h.id||s.dono==null)&&Math.hypot(s.p[0]-h.c[0],s.p[1]-h.c[1])<h.tam*2.6);if(s&&k>.6)this.lanca(s,{...m,x:m.x+sg()*(fi?.03:.11),y:m.y+sg()*(fi?.03:.11)},3.3)}this.luz(h.c[0],h.c[1],.3,.3,cor,.6*k)}
    if(P==='telecinese'){M.orbe(o[0]+u[0]*.03,o[1]+u[1]*.03,h.tam*.42,6,.22*k);this.luz(o[0],o[1],.28,.30,cor,1.6*k);M.fluido(m.x,m.y,m.x,m.y,.12,0,.35*k,[0,0,0,.35*k]);if(R()<dt*30*k)this.poeirinha(m.x+sg()*.14,m.y+sg()*.14);c.ac-=dt;if(c.ac<=0&&m.bate){c.ac=.55;M.onda(m.x,m.y,.10);if(!c.fino&&(c.nt=(c.nt||0)+1)%4===2)this.arranca(m,null,6)}
      // força aberta também segura no ar o que está solto
      for(const s of this.pc.l)if(s.modo==='livre'||s.modo==='preso'&&s.m!==1){const q=Math.hypot(s.p[0]-m.x,s.p[1]-m.y);if(q<.30){s.modo='livre';s.v[1]+=(2.6-s.v[1]*2)*dt;s.v[0]+=(m.x-s.p[0])*dt*3;s.w[3]=Math.max(s.w[3],1.2);s.vida=Math.max(s.vida,3)}}}}
  bateRaio(m,k){const M=this.M;if(m.metal){this.faiscas(m.x,m.y,5,[6,5.4,5],1.1);return}M.marca(m.x,m.y,m.x+sg()*.03,m.y+sg()*.03,.010+.016*k,{calor:.55+k,fuligem:.22+k*.4,gelo:-.4,prof:m.prof,irreg:1.6});this.faiscas(m.x,m.y,4+k*26|0,[7,6,5.4],1+k);M.fluido(m.x,m.y,m.x,m.y,.018,0,.3,[4,16*k+4,0,0]);this.aquece(m.x,m.y,.05,1);
    // na água o choque se espalha
    if(k>.6)this.impacto(m.x,m.y,.35)}

  // ---------- mão empurrada na direção da câmera ----------
  lente(h){const P=this.atual,M=this.M,x=h.c[0],y=h.c[1];M.bateLente({gelo:1,fogo:3,vento:4}[P]||2,x,y);M.onda(x,y,1.2);M.treme(1);M.flash(P==='vento'?.05:.5,COR[P]);this.som2.golpe('lente',.9,this.pan(x));this.som2.golpe(P,.7,this.pan(x),1.1);if(P==='fogo')M.fluido(x,y,x,y,.16,9,0,[9,3,0,0],1);if(P==='gelo')this.neve(x,y,90,.2,1)}

  // ---------- tudo o que está no ar ----------
  vivo(dt){const M=this.M,S=this.som2,t=this.t,vivas=new Map(this.ult?.map(h=>[h.id,h]));
    for(const r of this.raios)r.vida-=dt;this.raios=this.raios.filter(r=>r.vida>0);for(const r of this.raios){const f=r.vida/r.v0;M.fita(r.pts,r.larg*(1.6+f),r.cor,Math.min(1,r.f*Math.pow(f,.7)*(.55+R()*.6)),r.fa)}
    // vento move o que é leve
    const sopra=(x,y,vx,vy,k)=>{for(const j of this.jatos)if(j.P==='vento'){const qx=x-j.o[0],qy=y-j.o[1],a=qx*j.u[0]+qy*j.u[1];if(a<-.1||a>1.1)continue;const l=Math.abs(-qx*j.u[1]+qy*j.u[0]),w=Math.exp(-l*l/.03)*j.k*k;vx+=(j.u[0]*3-vx)*w;vy+=(j.u[1]*3-vy)*w}return[vx,vy]},venta=this.jatos.some(j=>j.P==='vento');
    const bm=M.amb;for(const p of this.pt){p.vida-=dt;p.vy-=p.g*dt;const a=Math.exp(-dt*p.arr);p.vx*=a;p.vy*=a;if(p.turb){const f=p.turb*dt;p.vx+=Math.sin(p.y*23+t*2.1+p.tam*9e3)*f;p.vy+=Math.cos(p.x*21-t*1.7+p.tam*7e3)*f}if(venta)[p.vx,p.vy]=sopra(p.x,p.y,p.vx,p.vy,dt*7);p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.chao!==undefined&&p.y<p.chao&&p.vy<0){p.y=p.chao;p.vy*=-.32;p.vx*=.6}
      const f=lim(p.vida/p.v0);let[r,g,b]=p.cor;if(p.esfria){const q=f*f;g*=.35+.65*q;b*=q;r*=.3+.7*f}let al=Math.min(1,f*3);if(p.pisca)al*=.35+1.3*Math.pow(.5+.5*Math.sin(t*(9+p.tam*3e3)+p.x*70),6);if(p.luzLoc)al*=.55*bm;M.ponto(p.x,p.y,p.vx,p.vy,r,g,b,p.tipo,p.tam,al)}
    this.pt=this.pt.filter(p=>p.vida>0&&p.x>-.2&&p.x<M.A+.2&&p.y>-.2&&p.y<1.3);
    // peças comandadas pela mão
    const orb=[];for(const s of this.pc.l){
      if(venta&&s.modo==='livre'&&(s.m===3||s.m===0)){const v=sopra(s.p[0],s.p[1],s.v[0],s.v[1],dt*(s.m===3?6:1.2));s.v[0]=v[0]+sg()*dt*9*(s.m===3);s.v[1]=v[1]+sg()*dt*9*(s.m===3)}
      if(venta&&s.modo==='preso'&&s.m===3)s.modo='livre';
      if(s.modo==='orbita')orb.push(s);
      else if(s.modo==='mao'){const h=vivas.get(s.dono);if(!h||this.atual!=='telecinese'){s.modo='livre';s.vida=6;continue}const x=h.c[0]+(h.rumo||h.dir)[0]*h.tam*1.35,y=h.c[1]+(h.rumo||h.dir)[1]*h.tam*1.35,k=lim((t-s.nasc)*1.1);const tx=mix(s.G.x+s.rel[0],x+s.rel[0],k*k*(3-2*k)),ty=mix(s.G.y+s.rel[1],y+s.rel[1]+Math.sin(t*1.7+s.id*9)*.012,k*k*(3-2*k)),f=Math.min(1,dt*60);for(const[i,q]of[[0,tx],[1,ty],[2,.36*k+s.rel[2]+.03]])s.v[i]+=((q-s.p[i])*70-s.v[i]*13)*dt*f;if(s.id<.12)this.luz(s.p[0],s.p[1],.40,.20,COR.telecinese,.25)}
      else if(s.modo==='tiro'||s.modo==='bola'){const a=s.alvo,L=Math.hypot(a.x-s.o0[0],a.y-s.o0[1]),q=Math.hypot(s.p[0]-s.o0[0],s.p[1]-s.o0[1]);
        if(s.modo==='bola'){M.fluido(s.p[0]-s.v[0]*dt,s.p[1]-s.v[1]*dt,s.p[0],s.p[1],.050*s.k,s.v[0]*.7,s.v[1]*.7,[15*s.k,.6,0,0]);this.luz(s.p[0],s.p[1],.24,.5,COR.fogo,3.4*s.k);if(R()<dt*40)this.brasas(s.p[0],s.p[1],1,.03,.2)}
        else if(s.m===1&&R()<dt*20)M.fluido(s.p[0],s.p[1],s.p[0],s.p[1],.02,s.v[0]*.4,s.v[1]*.4,[0,0,9,0]);
        if(q>=L-.01){if(a.bate)this.bate(s,a);else s.vida=0}}}
    for(const s of orb){let h=s.dono!=null&&vivas.get(s.dono);if(!h){h=[...vivas.values()].sort((a,b)=>Math.hypot(a.c[0]-s.p[0],a.c[1]-s.p[1])-Math.hypot(b.c[0]-s.p[0],b.c[1]-s.p[1]))[0];s.dono=h?.id??null}if(!h||this.atual!=='metal'){s.modo='livre';s.g=1.6;s.chao=.03+R()*.18;s.vida=8;s.w[3]=4+R()*6;continue}
      const u=this.un,cx=u?u.x:h.c[0],cy=u?u.y:h.c[1],c=this.c.get(h.id),ap=1-.45*(c?.carga||0),r=(u?Math.max(.08,u.d*.42):h.tam*.95)*s.o[2]*ap,a=s.o[0]+t*s.o[3]*(1+(c?.carga||0)*1.6),i=s.o[1],x=cx+Math.cos(a)*r*Math.cos(i)-Math.sin(a)*r*.45*Math.sin(i),y=cy+Math.cos(a)*r*Math.sin(i)+Math.sin(a)*r*.45*Math.cos(i),z=.42+Math.sin(a)*r*1.1;for(const[k,q]of[[0,x],[1,y],[2,z]])s.v[k]+=((q-s.p[k])*60-s.v[k]*9)*Math.min(dt,.03);s.w[3]=2.5+(c?.carga||0)*7}
    this.pc.passo(dt,0,(s,f)=>S.golpe(s.m===0?'tinir':s.m===1?'caco':'pedra',lim(f*.28,0,.4),this.pan(s.p[0]),.7+R()*.7));this.pc.desenha(M)}
  bate(s,a){const M=this.M,S=this.som2,x=a.x,y=a.y,pan=this.pan(x);
    if(s.modo==='bola'){s.vida=0;if(this.t-(this.tb||-9)>.35){this.tb=this.t;S.golpe('fogo',.9,pan,.85);this.impacto(x,y,.8*s.k);M.flash(.28,COR.fogo);M.fluido(x,y,x,y,.085*s.k,13,0,[8,5,0,0],1)}M.marca(x,y,x,y,.10*s.k,{calor:1.1,fuligem:.4,gelo:-1,prof:a.prof,irreg:1.5});this.brasas(x,y,26,.07,.5);this.faiscas(x,y,18,[6,2,.4],1.5);this.aquece(x,y,.25,1);return}
    if(s.m===0){s.modo='preso';s.vida=16+R()*6;s.p=[x,y,.03];s.v=[0,0,0];const d=Math.atan2(y-s.o0[1],x-s.o0[0]);s.q=vezes(naDir(Math.cos(d+sg()*.35),Math.sin(d+sg()*.35)),quat(0,1,0,.55+R()*.4));M.marca(x,y,x,y,.012,{fuligem:.28,prof:a.prof});this.faiscas(x,y,7,[7,3.4,1.2],1.1);if(R()<.4)this.p(x,y,0,0,[.12,.11,.10],2,.012,.5);S.golpe('tinir',.42,pan,.55+R()*.9);M.treme(.10);return}
    if(s.m===1){s.vida=0;S.golpe('caco',.5,pan,.7+R()*.5);M.marca(x,y,x,y,.075,{gelo:1,calor:-1,prof:a.prof});this.cristais(x,y,3,.06,.085);this.neve(x,y,9,.02,.7);M.fluido(x,y,x,y,.05,1.6,0,[0,0,5,0],1);if(this.t-(this.tg||-9)>.5){this.tg=this.t;S.golpe('gelo',.6,pan);this.impacto(x,y,.45)}return}
    // pedaço de parede se parte
    const g=s.e[0];s.vida=0;if(this.t-(this.tp||-9)>.25){this.tp=this.t;S.golpe('telecinese',.9,pan,.9);this.impacto(x,y,.75);M.marca(x,y,x,y,.06,{fuligem:.35,prof:a.prof,irreg:2})}S.golpe('pedra',.5,pan,.6+R()*.8);M.fluido(x,y,x,y,.06,2.6,0,[0,.5,0,18],1);
    for(let i=0;i<5;i++){const e=g*(.25+R()*.32);this.pc.nova({n:'pedaco'+(R()*4|0),m:2,p:[x+sg()*.03,y+sg()*.03,.08],e:[e,e,e],x:[s.x[0]+sg()*.03,s.x[1]+sg()*.03,R(),0],v:[-s.v[0]*.18+sg()*.7,-s.v[1]*.18+R()*.8,.4*R()],w:[R()-.5,R()-.5,R()-.5,5+R()*12],g:2.1,chao:Math.max(.02,y-.10-R()*.35),vida:7+R()*3})}
    for(let i=0;i<10;i++)this.p(x,y,sg()*.8,sg()*.6+.2,[.20,.18,.16],2,.0018+R()*.003,.5+R()*.7,{g:1.3,arr:.9})}
}
