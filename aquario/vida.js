// A vida do aquário: água, bactérias, equipamentos, peixes e corais. Não depende da tela.
// Tempo em segundos simulados; taxas em unidades por dia. Concentrações em mg/L, nitrogênio como N.
const lim=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const faixa=(x,a,b)=>lim((x-a)/(b-a));               // 0 em a, 1 em b
const fora=(x,min,max,folga)=>x<min?lim((min-x)/folga,0,3):x>max?lim((x-max)/folga,0,3):0;
export const DIA=86400,VOL=380,COPO=1000,RESERVA=25,NO3=4.43,NO2=3.28; // litros; mL do copo; L de água doce
export const GX=32,GY=16;                             // grade da alga no vidro

// racao: g de comida seca por dia; massa em g; tam: comprimento em dm; territ: briga com outro da mesma espécie
export const PEIXES={
  palhaco:{nome:'Peixe-palhaço',latim:'Amphiprion ocellaris',racao:.12,massa:14,tam:.78,resist:1.3,nota:'Resistente. Vive em casal, perto da anêmona.'},
  patela:{nome:'Cirurgião-patela',latim:'Paracanthurus hepatus',racao:.5,massa:75,tam:1.6,resist:.75,pasta:.5,territ:1,nota:'Nada o dia todo e come alga. Sensível a íctio.'},
  amarelo:{nome:'Cirurgião-amarelo',latim:'Zebrasoma flavescens',racao:.42,massa:60,tam:1.35,resist:.9,pasta:1,territ:1,nota:'Pasta a alga da rocha. Não aceita outro da espécie.'},
  grama:{nome:'Grama-real',latim:'Gramma loreto',racao:.1,massa:10,tam:.7,resist:1.2,territ:1,nota:'Mora numa toca e defende o lugar.'},
  cromis:{nome:'Crômis-verde',latim:'Chromis viridis',racao:.08,massa:7,tam:.62,resist:1,nota:'Vive em cardume. Sozinho, fica com medo.'}};
// par: luz que aceita [mínimo, máximo]; fluxo: corrente que aceita; calc: consumo de alcalinidade (dKH/dia); sens: sensibilidade
export const CORAIS={
  acropora:{nome:'Acrópora',latim:'Acropora sp.',par:[190,430],fluxo:[.45,1.1],calc:.1,sens:1.6,cresce:.006,nota:'Exige luz forte, corrente e água estável.'},
  mesa:{nome:'Acrópora-mesa',latim:'Acropora hyacinthus',par:[180,430],fluxo:[.45,1.1],calc:.1,sens:1.5,cresce:.006,nota:'Cresce em plataforma. Exige água estável.'},
  montipora:{nome:'Montípora',latim:'Montipora capricornis',par:[120,330],fluxo:[.35,1],calc:.09,sens:1.15,cresce:.008,nota:'Placas em espiral. Mostra logo a falta de cálcio.'},
  cerebro:{nome:'Coral-cérebro',latim:'Platygyra sp.',par:[70,220],fluxo:[.2,.75],calc:.05,sens:.8,cresce:.003,nota:'Luz média. À noite abre tentáculos para comer.'},
  tocha:{nome:'Coral-tocha',latim:'Euphyllia glabrescens',par:[70,210],fluxo:[.2,.7],calc:.05,sens:.95,cresce:.004,nota:'Tentáculos longos que queimam os vizinhos.'},
  zoantideo:{nome:'Zoantídeos',latim:'Zoanthus sp.',par:[50,260],fluxo:[.15,.9],calc:0,sens:.5,cresce:.01,nota:'Fácil. Não toque sem luva: alguns têm veneno.'},
  couro:{nome:'Coral-couro',latim:'Sarcophyton sp.',par:[60,260],fluxo:[.25,.9],calc:0,sens:.5,cresce:.006,nota:'Mole e resistente. Recolhe os pólipos ao ser tocado.'},
  anemona:{nome:'Anêmona-bolha',latim:'Entacmaea quadricolor',par:[110,300],fluxo:[.25,.85],calc:0,sens:1.2,cresce:.004,nota:'Casa do peixe-palhaço. Pede aquário maduro.'}};
// lugares da rocha (mesma ordem de recife.bin): fração da luz que chega e da corrente
export const LUGARES=[[.93,1],[.72,.9],[.6,.8],[.75,1],[.52,.85],[.62,.95],[.45,.6],[.42,.6],[.5,.7],[.58,.75],[.85,.8],[.55,.75],[.68,.7],[.68,.8]];

let semente=1;const sorte=()=>{semente=(semente*16807)%2147483647;return semente/2147483647};

function peixe(esp,id,t){return{id,esp,saude:1,fome:.45,reserva:1,estresse:.05,ictio:0,chegou:t,vivo:true}}
function coral(esp,lugar,id,t,tam=.8){return{id,esp,lugar,saude:.95,cor:1,tam,chegou:t,toque:-1e9,vivo:true}}

export function novo(modo='maduro',hora=12){
  const m=modo==='maduro';
  const e={v:1,modo,t:0,desloc:hora,id:1,
    a:{vol:VOL,sal:35*VOL,temp:25.4,nh:.01,n2:.005,n3:m?1.3:.2,po4:m?.05:.01,doc:m?1.1:.2,alk:8.6,ca:425,mg:1320,o2:6.6,co2:1},
    b1:m?1100:.4,b2:m?1100:.1,det:m?1.5:0,rocha:m?.05:0,coralina:m?.85:.04,vidro:Array(GX*GY).fill(0),
    eq:{energia:true,retorno:true,skimmer:true,circ:true,forca:.7,aquec:true,alvo:25.5,cooler:true,ato:true,luz:true,liga:9,desliga:21,branco:55,azul:80,dosa:m,doseAlk:.45,alimAuto:false},
    amb:25,lama:m?250:0,colar:m?.15:0,meia:{idade:m?1.2:0,sujo:m?1.5:0},reserv:m?21:RESERVA,carvao:m?6:0,resina:m?6:0,
    balde:null,peixes:[],corais:[],caracois:m?4:0,chegando:[],hospital:[],
    ult:{comida:m?-5*3600:-1e9,troca:m?-4*DIA:0,teste:-1e9,vidro:m?-2*DIA:0},alimHoje:-1,testes:[],diario:[],mortes:0};
  if(m){for(const s of['palhaco','palhaco','patela','amarelo','grama','cromis','cromis','cromis','cromis','cromis'])e.peixes.push(peixe(s,e.id++,-30*DIA));
    [['acropora',0,.95],['zoantideo',1,.9],['cerebro',2,.9],['mesa',3,.9],['tocha',4,1],['montipora',5,.9],['couro',6,.9],['zoantideo',7,.8],['anemona',9,1]].forEach(([s,l,t])=>e.corais.push(coral(s,l,e.id++,-90*DIA,t)));
    for(let y=0;y<GY;y++)for(let x=0;x<GX;x++)e.vidro[y*GX+x]=.05+.05*sorte()}
  return e}

export const sal=e=>e.a.sal/e.a.vol;
export const horaDe=e=>((e.t/3600+e.desloc)%24+24)%24;
export function luz(e,h=horaDe(e)){ // {b: branco, z: azul, par: na superfície, lua}
  const q=e.eq,dur=((q.desliga-q.liga)%24+24)%24||24,p=((h-q.liga)%24+24)%24,r=Math.min(1,dur/3);
  const k=q.luz&&q.energia?(dur===24?1:p<dur?Math.min(1,p/r,(dur-p)/r):0):0,z=q.luz&&q.energia?(dur===24?1:p<dur?Math.min(1,p/r*2.2,(dur-p)/r*2.2):0):0;
  const b=k*q.branco/100,a=z*q.azul/100;return{b,z:a,par:230*b+255*a,lua:q.energia&&q.luz&&a<.02?1:0}}
export function fluxo(e){const q=e.eq;return q.energia?(q.circ?q.forca:0)+(bombaPuxa(e)?.18:0):0}
export const bombaPuxa=e=>e.eq.energia&&e.eq.retorno&&e.a.vol>VOL-28;    // com pouca água no sump a bomba puxa ar
export const saturacao=(T,S)=>(14.16-.394*T+.007714*T*T-.0000646*T*T*T)*(1-.0055*S);
export function pH(e){return lim(8.24+Math.log10(Math.max(.5,e.a.alk)/8.5)*.9-Math.log10(e.a.co2),6.8,8.9)}
export function nh3(e){return e.a.nh/(1+Math.pow(10,9.3-.03*(e.a.temp-25)-pH(e)))}   // só a parte tóxica
export const turva=e=>lim((e.det-3)/30)*.6+lim((e.a.doc-2.5)/9)*.5+lim((e.a.nh-.4)/2)*.35;
export const amarela=e=>lim((e.a.doc-1)/7);
export const filme=e=>e.vidro.reduce((s,v)=>s+v,0)/e.vidro.length;
export const nivelBomba=e=>lim((e.a.vol-(VOL-32))/40,0,1.2);          // altura da água na câmara da bomba

function anota(e,txt,tipo='nota'){e.diario.unshift({t:e.t,txt,tipo});e.diario.length=Math.min(e.diario.length,60)}

// ---------- o que cada bicho sente ----------
export function incomodo(e,p){ // causas de estresse de um peixe, da pior para a menor
  const a=e.a,r=PEIXES[p.esp].resist,S=sal(e),c=[];const poe=(v,txt)=>{v/=r;if(v>.04)c.push([v,txt])};
  poe(faixa(nh3(e),.012,.09)*2.2,'amônia na água');poe(faixa(a.n2*NO2,6,40),'nitrito alto');poe(faixa(a.n3*NO3,60,220)*.8,'nitrato alto');
  poe(faixa(-a.o2,-4.6,-2)*2.4,'falta de oxigênio');poe(fora(a.temp,23,28,2.6),a.temp<23?'água fria':'água quente');
  poe(fora(S,30,37.5,4),S<30?'salinidade baixa':'salinidade alta');poe(fora(pH(e),7.75,8.6,.5),pH(e)<8?'pH baixo':'pH alto');
  poe(p.fome>.95?.25+.6*(1-p.reserva):0,'fome');poe(p.ictio*.9,'íctio (pontos brancos)');
  const iguais=e.peixes.filter(o=>o.vivo&&o.esp===p.esp).length;if(PEIXES[p.esp].territ&&iguais>1)poe(.4,'briga por território');if(p.esp==='cromis'&&iguais<3)poe(.18,'cardume pequeno');
  poe(faixa(e.peixes.filter(o=>o.vivo).length,14,24)*.8,'aquário lotado');poe((p.susto||0)*.6,'susto');
  return c.sort((x,y)=>y[0]-x[0])}
export function carencia(e,c){ // causas de estresse de um coral
  const a=e.a,k=CORAIS[c.esp],S=sal(e),L=LUGARES[c.lugar],r=[];const poe=(v,txt)=>{v*=k.sens;if(v>.05)r.push([v,txt])};
  const m=c.par??200,f=c.fl??.5;poe(m<k.par[0]?(1-m/k.par[0])*1.1:0,'pouca luz');poe(m>k.par[1]?(m/k.par[1]-1)*2:0,'luz forte demais');
  poe(f<k.fluxo[0]?(1-f/k.fluxo[0])*.8:0,'pouca corrente');poe(f>k.fluxo[1]?(f/k.fluxo[1]-1):0,'corrente forte demais');
  if(k.calc){poe(fora(a.alk,7,11,2.5),a.alk<7?'alcalinidade baixa':'alcalinidade alta');poe(fora(a.ca,370,500,90),a.ca<370?'cálcio baixo':'cálcio alto');poe(fora(a.mg,1180,1500,250),'magnésio fora da faixa')}
  poe(fora(a.temp,23.5,27.6,1.9)*1.2,a.temp<24?'água fria':'água quente');poe(fora(S,32,37,3),S<32?'salinidade baixa':'salinidade alta');
  poe(faixa(a.nh,.15,1.2),'amônia na água');poe(faixa(a.n3*NO3,k.sens>1.3?22:45,120),'nitrato alto');poe(faixa(a.po4,k.sens>1.3?.16:.35,1.2),'fosfato alto');poe(faixa(e.rocha,.35,.9)*.7,'alga por cima');
  poe((c.irrita||0)*.7,'manuseio');return r.sort((x,y)=>y[0]-x[0])}

// ---------- um passo de tempo ----------
function passo(e,dt){
  const d=dt/DIA,a=e.a,q=e.eq,V=a.vol,L=luz(e),F=fluxo(e),puxa=bombaPuxa(e),on=q.energia,h=horaDe(e);e.t+=dt;
  const vivos=e.peixes.filter(p=>p.vivo);
  // temperatura: ambiente, bombas, luz, aquecedor e cooler
  const amb=e.amb+1.2*Math.sin((h-9)/24*6.283);let w=(on?18+(q.circ?10:0)+(q.skimmer?8:0):0)+55*(L.b+L.z)/2;
  if(on&&q.aquec&&puxa){if(a.temp<q.alvo-.15)e.aq=1;if(a.temp>q.alvo+.05)e.aq=0;if(e.aq)w+=300}else e.aq=0;
  if(on&&q.cooler){if(a.temp>q.alvo+.7)e.vent=1;if(a.temp<q.alvo+.35)e.vent=0;if(e.vent)w-=140}else e.vent=0;
  a.temp+=((amb-a.temp)*25+w)*dt/(V*4186);
  // evaporação leva só água doce: a salinidade sobe se ninguém repõe
  const ev=(3.4+Math.max(0,a.temp-amb)*.35+(e.vent?3:0))*d;a.vol-=ev;
  if(on&&q.ato&&a.vol<VOL&&e.reserv>0){const x=Math.min(VOL-a.vol,e.reserv,60*d+ev);a.vol+=x;e.reserv-=x}
  // resíduos: detrito apodrece e vira amônia, fosfato e matéria orgânica
  const T=Math.pow(1.07,a.temp-25),ox=a.o2/(a.o2+1.2),podre=(e.det*.38+e.meia.sujo*.2)*T*ox*d;
  const kd=e.det*.38*T*ox*d;e.det-=kd;const km=e.meia.sujo*.2*T*ox*d;e.meia.sujo-=km;
  let N=podre*48,O=podre*900,P=podre*8,D=podre*160; // mg
  for(const p of vivos){const k=PEIXES[p.esp];N+=k.massa*.055*d;if(p.dig){const y=p.dig*(1-Math.exp(-d*5));p.dig-=y;N+=y}O+=k.massa*6.2*d*T*(1+.6*p.estresse);P+=k.massa*.006*d;D+=k.massa*.05*d} // metabolismo de base
  // bactérias nitrificantes: crescem com a comida que têm e com oxigênio; circulação leva o alimento até elas
  const cir=.25+.75*lim(F/.5),n1=a.nh/(a.nh+.05),n2=a.n2/(a.n2+.05),teto=6000;
  const r1=Math.min(a.nh*V*.7,e.b1*n1*ox*cir*T*d),r2=Math.min(a.n2*V*.7,e.b2*n2*ox*cir*T*d);
  e.b1+=e.b1*(.44*n1*ox*T*(1-e.b1/teto)-.03)*d+.01*d;e.b2+=e.b2*(.36*n2*ox*T*(1-e.b2/teto)-.027)*d+.004*d;O+=r1*3.2+r2*1.1;
  // luz faz alga e coral consumirem nutriente e soltarem oxigênio
  const foto=lim(L.par/260),nC=e.corais.filter(c=>c.vivo).length,verde=.5+e.rocha*3+filme(e)*1.5+nC*.22;
  const uso=Math.min(a.n3*.5,(foto*verde*.012*faixa(a.n3,0,.8)+.022*a.n3*e.coralina*cir)*d);a.n3+=r2/V-uso;a.n2+=(r1-r2)/V;a.nh+=(N-r1)/V;
  const pu=(foto*verde*.006*faixa(a.po4,0,.05)+a.po4*(.1+(e.resina>0&&puxa?.55*faixa(e.resina,0,8)+.1:0)))*d;a.po4=Math.max(0,a.po4+P/V-pu);
  if(e.resina>0&&puxa)e.resina-=d*.05*(1+a.po4*30)*1.2;
  // skimmer tira orgânicos enquanto o copo tem espaço
  const cheio=e.lama>=COPO,sk=on&&q.skimmer&&puxa&&!cheio?(1-.65*e.colar)*lim((V-(VOL-24))/12):0;e.sk=sk;
  const dk=a.doc*.42*sk*d;a.doc+=D/V-dk-a.doc*(.05+(e.carvao>0&&puxa?.3*faixa(e.carvao,0,12):0))*d;a.nh-=a.nh*.02*sk*d;e.lama=Math.min(COPO,e.lama+(dk*V*.55+18*d*sk+e.det*.25*sk*d*10));e.colar=lim(e.colar+.07*sk*d);if(e.carvao>0&&puxa)e.carvao-=d;
  // a meia segura o detrito em suspensão até entupir
  e.meia.idade+=d;const ent=lim(e.meia.sujo/14);if(puxa){const x=e.det*.55*(1-ent)*lim(F/.4)*d;e.det-=x;e.meia.sujo+=x}
  // oxigênio e CO2 trocam com o ar pela superfície agitada
  const kt=(.1+.55*lim(F)+(puxa?.35:0)+.35*sk)*24*d,sat=saturacao(a.temp,sal(e));O-=foto*verde*620*d;O+=(nC*70+e.rocha*400+250)*T*d;
  const eq=O/V/Math.max(1e-9,kt);a.o2=sat-eq+(a.o2-sat+eq)*Math.exp(-kt);a.o2=lim(a.o2,0,sat*1.25);
  const co=1.22-.42*foto+Math.max(0,O/V/d)*.012;a.co2+=(co-a.co2)*(1-Math.exp(-(.12+.5*lim(F)+(puxa?.3:0)+.4*sk)*12*d));
  // cálcio e alcalinidade viram esqueleto; a dosadora repõe
  let calc=.03*e.coralina;for(const c of e.corais)if(c.vivo)calc+=CORAIS[c.esp].calc*c.saude*c.tam*(.3+1.4*foto)*faixa(a.alk,4,7.5);
  const ka=calc*d;a.alk=Math.max(1,a.alk-ka-r1*2/V/17.9*.5);a.ca-=ka*7.15;a.mg-=ka*.8;
  if(on&&q.dosa&&V>0){a.alk+=q.doseAlk*d;a.ca+=q.doseAlk*7.15*d;a.mg+=q.doseAlk*.8*d}
  e.coralina=lim(e.coralina+(faixa(a.alk,6.5,8)*faixa(a.ca,350,410)*.012*(foto*2)*(1-e.coralina)-faixa(-a.alk,-6,-4)*.02*e.coralina)*d);
  // algas: luz mais nutriente; caracóis e cirurgiões pastam
  const nut=faixa(a.n3*NO3,.5,30)*.6+faixa(a.po4,.01,.3)*.8,pasto=e.caracois*.011+vivos.reduce((s,p)=>s+(PEIXES[p.esp].pasta||0)*.035,0);
  e.rocha=lim(e.rocha+(foto*nut*.075*(e.rocha+.05)*(1-e.rocha)*3-pasto*e.rocha/(e.rocha+.12)*.55)*d);
  const cv=foto*(.02+nut*.075)*d*2,lesma=e.caracois*.0035*d;for(let i=0;i<e.vidro.length;i++){const y=(i/GX|0)/GY;e.vidro[i]=lim(e.vidro[i]+cv*(.75+.5*y)*(1.02-e.vidro[i])*(.7+.6*((i*7919%97)/97))-lesma)}
  // comida automática: duas vezes por dia, direto para os peixes
  if(on&&q.alimAuto){const vez=Math.floor((e.t/3600+e.desloc)/24)*2+(h>=18?1:h>=11?0:-1);if(vez>e.alimHoje){e.alimHoje=vez;const g=vivos.reduce((s,p)=>s+PEIXES[p.esp].racao,0)*.52;for(const p of vivos)come(e,p,PEIXES[p.esp].racao*.47);e.det+=g*.1;e.ult.comida=e.t}}
  // peixes
  for(const p of e.peixes){if(!p.vivo){p.morto=(p.morto||0)+dt;if(!p.retirado){const x=Math.min(p.massa??PEIXES[p.esp].massa*.12,PEIXES[p.esp].massa*.12*d*.5);e.det+=x;}continue}
    const k=PEIXES[p.esp];p.fome=lim(p.fome+d*(k.pasta?1.15-lim(e.rocha*4)*.5:1.15));p.susto=Math.max(0,(p.susto||0)-d*30);
    p.reserva=lim(p.reserva+(p.fome>.98?-d/17:p.fome<.8?d/5:0));
    const inc=incomodo(e,p),alvo=lim(inc.reduce((s,c)=>s+c[0],0)+.03,0,2.4);p.estresse+=(alvo-p.estresse)*(1-Math.exp(-dt/5400));
    // íctio aparece quando o peixe já está fraco e piora com o tempo; some devagar se tudo vai bem
    if(p.ictio<=0&&p.estresse>.55&&sorte()<d*.12/k.resist)p.ictio=.05;if(p.ictio>0)p.ictio=lim(p.ictio+(p.estresse-p.ictio*.9>.42?.13:-.09)*d,0,1.4);
    const dano=(Math.max(0,p.estresse-.62)**1.7)*1.3+(p.reserva<=.01?.5:0)+(a.o2<2?14:0)+faixa(nh3(e),.12,.5)*9;p.saude=lim(p.saude+(dano>0?-dano:.09*(1-p.estresse))*d);
    if(p.saude<=0){p.vivo=false;p.morto=0;p.causa=(inc[0]||[0,'causa desconhecida'])[1];e.mortes++;anota(e,`${k.nome} morreu. Causa provável: ${p.causa}.`,'morte')}}
  // corais: média de luz e corrente nas últimas 24 h
  for(const c of e.corais){if(!c.vivo){c.morto=(c.morto||0)+dt;continue}const k=CORAIS[c.esp],l=LUGARES[c.lugar],mm=1-Math.exp(-d*1.2);
    c.dose=(c.dose??200*l[0]*.4)+(L.par*l[0]*Math.exp(-turva(e)*.8)*(1-.35*filme(e)*0)-(c.dose??200*l[0]*.4))*mm;c.par=c.dose/.42;c.fl=(c.fl??F*l[1])+(F*l[1]-(c.fl??F*l[1]))*(1-Math.exp(-d*8));c.irrita=Math.max(0,(c.irrita||0)-d*6);
    const s=carencia(e,c).reduce((x,y)=>x+y[0],0);c.est=s;c.saude=lim(c.saude+(s>.3?-((s-.3)**1.2)*.11:.05*(1-s*2))*d);
    const calor=Math.max(0,a.temp-28.6)*.09+(c.par>k.par[1]*1.25?.06:0)*k.sens;c.cor=lim(c.cor+(calor>0?-calor*k.sens:(c.saude>.5?.03:-.05*(1-c.saude)))*d);
    if(c.saude>.6&&k.par&&s<.3)c.tam=Math.min(1.5,c.tam+k.cresce*c.saude*(1-c.tam/1.6)*d);
    if(c.saude<=0){c.vivo=false;c.morto=0;e.det+=2;anota(e,`${k.nome} morreu. Causa provável: ${(carencia(e,c)[0]||[0,'causa desconhecida'])[1]}.`,'morte')}}
  if(e.caracois&&(sal(e)<29||sal(e)>40||a.n3*NO3>160||nh3(e)>.1)&&sorte()<d*.5){e.caracois--;e.det+=.4;anota(e,'Um caracol morreu.','morte')}
  // recém-chegados e hospital
  for(const c of[...e.chegando])if(e.t>=c.ate){e.chegando.splice(e.chegando.indexOf(c),1);entra(e,c.esp,.12)}
  for(const c of[...e.hospital])if(e.t>=c.ate){e.hospital.splice(e.hospital.indexOf(c),1);const p={...c.p,ictio:0,saude:Math.max(.7,c.p.saude),fome:.4,reserva:1,estresse:.2};e.peixes.push(p);anota(e,`${PEIXES[p.esp].nome} voltou do aquário-hospital, sem parasita.`)}
  if(e.balde){const b=e.balde;b.temp+=((b.aq?25.5:amb)-b.temp)*(1-Math.exp(-dt/2400));if(!b.pronta&&e.t>=b.ate){b.pronta=true;anota(e,'A água nova está misturada.')}}
}
function entra(e,esp,choque){const p=peixe(esp,e.id++,e.t);p.estresse=choque+.15;p.susto=.5;p.saude=lim(1-choque*.9);if(choque>.4&&sorte()<.5)p.ictio=.08;e.peixes.push(p);anota(e,`${PEIXES[esp].nome} entrou no aquário.`);return p}

export function avanca(e,seg,maximo=120){while(seg>1e-6){const x=Math.min(seg,maximo);passo(e,x);seg-=x}return e}
export function come(e,p,g){const k=PEIXES[p.esp],cabe=p.fome*k.racao*1.15,x=Math.min(g,cabe);p.fome=lim(p.fome-x/k.racao/1.15);e.det+=(g-x)+x*.16;p.dig=(p.dig||0)+x*30;e.a.po4+=x*4/e.a.vol;e.a.doc+=x*70/e.a.vol;return x} // devolve quanto comeu

// ---------- cuidados ----------
export const cuidar={
  comidaCaiu(e,g){e.ult.comida=e.t},
  sobra(e,g){e.det+=g},
  limpaVidro(e,x,y,r=.08,razao=2){let n=0;const rx=r,ry=r*razao;for(let j=0;j<GY;j++)for(let i=0;i<GX;i++){const k=((i+.5)/GX-x)/rx,l=((j+.5)/GY-y)/ry,q=k*k+l*l;if(q<1){const o=j*GX+i,v=e.vidro[o],t=v*(1-.55*(1-q));n+=v-t;e.vidro[o]=t<.015?0:t}}e.det+=n*.012;if(n>.01)e.ult.vidro=e.t;return n},
  sifao(e,k=.05){const x=Math.min(e.det,(e.det*1.2+.4)*k);e.det-=x;const v=k*.8;e.a.sal-=sal(e)*v;e.a.vol-=v;return x},
  prepara(e,L,S=35,aq=true){e.balde={L,sal:S,temp:e.amb,aq,ate:e.t+3600,pronta:false};anota(e,`${L} L de água nova a ${S} ppt em mistura.`)},
  troca(e){const b=e.balde;if(!b)return null;const a=e.a,f=lim(b.L/a.vol,0,.9),m=(k,v)=>{a[k]=a[k]*(1-f)+v*f};const t0=a.temp,s0=sal(e);for(const k of['nh','n2','n3','po4','doc'])m(k,0);m('alk',8.6);m('ca',430);m('mg',1330);a.sal=a.sal*(1-f)+b.sal*b.L*(b.pronta?1:.85);a.temp=a.temp*(1-f)+b.temp*f;a.vol=a.vol*(1-f)+b.L;e.det*=1-f*.6;e.balde=null;e.ult.troca=e.t;
    const ch=Math.abs(a.temp-t0)/2.5+Math.abs(sal(e)-s0)/3;if(ch>.15)for(const p of e.peixes)if(p.vivo)p.susto=lim((p.susto||0)+ch);anota(e,`Troca de ${b.L} L de água (${Math.round(f*100)}%).`);return{f,dt:a.temp-t0,ds:sal(e)-s0}},
  esvaziaCopo(e){const v=e.lama;e.lama=0;e.colar=0;anota(e,`Copo do skimmer lavado (${Math.round(v)} mL).`);return v},
  trocaMeia(e){const v=e.meia.sujo;e.meia={idade:0,sujo:0};anota(e,'Meia filtrante trocada.');return v},
  encheReserva(e){e.reserv=RESERVA;anota(e,'Reservatório de água doce cheio.')},
  completa(e,L){const x=L??Math.max(0,VOL-e.a.vol);const s0=sal(e);e.a.vol+=x;if(Math.abs(sal(e)-s0)>1.5)for(const p of e.peixes)if(p.vivo)p.susto=.5;anota(e,`${x.toFixed(1)} L de água doce no lugar da que evaporou.`);return x},
  carvao(e){e.carvao=30;anota(e,'Carvão ativado novo.')},
  resina(e){e.resina=30;anota(e,'Resina para fosfato nova.')},
  dose(e,k){const v={alk:1,ca:20,mg:50}[k];e.a[k]+=v;if(k==='alk')for(const c of e.corais)if(c.vivo)c.irrita=lim((c.irrita||0)+.12*Math.max(0,e.a.alk-9));anota(e,{alk:'Dose de alcalinidade: +1 dKH.',ca:'Dose de cálcio: +20 mg/L.',mg:'Dose de magnésio: +50 mg/L.'}[k])},
  bacterias(e){e.b1+=6;e.b2+=2;anota(e,'Bactérias nitrificantes adicionadas.')},
  amonia(e){e.a.nh+=2;anota(e,'Fonte de amônia adicionada para iniciar o ciclo (2 mg/L).')},
  teste(e){const a=e.a,r=(v,p)=>Math.max(0,Math.round(v*(1+(sorte()-.5)*.04)/p)*p),x={t:e.t,nh:r(a.nh,.05),no2:r(a.n2*NO2,.05),no3:r(a.n3*NO3,1),po4:r(a.po4,.01),alk:r(a.alk,.1),ca:r(a.ca,5),mg:r(a.mg,10),ph:Math.round(pH(e)*20)/20,sal:Math.round(sal(e)*2)/2,o2:r(a.o2,.1)};e.testes.push(x);if(e.testes.length>40)e.testes.shift();e.ult.teste=e.t;return x},
  compra(e,esp,ja=false){if(PEIXES[esp]){if(ja)return entra(e,esp,.55);e.chegando.push({esp,ate:e.t+2700});anota(e,`${PEIXES[esp].nome} em aclimatação por gotejamento.`);return null}if(esp==='caracol'){e.caracois++;return null}
    const uso=new Set(e.corais.map(c=>c.lugar)),k=CORAIS[esp],P=luz(e,(e.eq.liga+3)%24).par*.9;let m=-1,nota=-1;LUGARES.forEach((l,i)=>{if(uso.has(i))return;const v=1-Math.abs(P*l[0]-(k.par[0]+k.par[1])/2)/200;if(v>nota){nota=v;m=i}});if(m<0)return false;const c=coral(esp,m,e.id++,e.t,.55);c.irrita=.5;e.corais.push(c);anota(e,`${k.nome} fixado na rocha.`);return c},
  soltaJa(e,i){const c=e.chegando.splice(i,1)[0];if(c){const falta=lim((c.ate-e.t)/2700);return entra(e,c.esp,.12+.45*falta)}},
  retira(e,id){const i=e.peixes.findIndex(p=>p.id===id);if(i>=0){const p=e.peixes.splice(i,1)[0];anota(e,`${PEIXES[p.esp].nome} retirado${p.vivo?' e doado':''}.`);return p}const j=e.corais.findIndex(c=>c.id===id);if(j>=0){const c=e.corais.splice(j,1)[0];anota(e,`${CORAIS[c.esp].nome} retirado.`);return c}},
  hospital(e,id){const i=e.peixes.findIndex(p=>p.id===id&&p.vivo);if(i<0)return;const p=e.peixes.splice(i,1)[0];e.hospital.push({p,ate:e.t+14*DIA});anota(e,`${PEIXES[p.esp].nome} no aquário-hospital por 14 dias, com cobre.`)},
  toca(e,c){c.toque=e.t;c.irrita=lim((c.irrita||0)+.06)},
  susto(e,k=.3){for(const p of e.peixes)if(p.vivo)p.susto=lim((p.susto||0)+k)}
};

// ---------- o que dá para notar olhando, e o que está na hora de fazer ----------
export function rotina(e){const r=[],d=x=>(e.t-x)/DIA,vivos=e.peixes.filter(p=>p.vivo),L=luz(e);const poe=(id,txt,urg)=>r.push({id,txt,urg});
  if(!e.eq.energia)poe('energia','Religar a energia',3);
  if(e.peixes.some(p=>!p.vivo))poe('morto','Retirar o peixe morto',3);
  const f=vivos.length?vivos.reduce((s,p)=>s+p.fome,0)/vivos.length:0;if(!e.eq.alimAuto&&f>.55&&L.par>20)poe('comida','Dar comida',f>.95?2:1);
  if(e.a.vol<VOL-6)poe('nivel','Repor a água que evaporou',e.a.vol<VOL-20?3:2);if(e.eq.ato&&e.reserv<6)poe('reserva','Encher o reservatório de água doce',e.reserv<2?2:1);
  if(e.lama>COPO*.75)poe('copo','Lavar o copo do skimmer',e.lama>=COPO?2:1);if(e.meia.idade>4||e.meia.sujo>9)poe('meia','Trocar a meia filtrante',e.meia.idade>7?2:1);
  if(filme(e)>.22)poe('vidro','Limpar a alga do vidro',filme(e)>.5?2:1);if(e.det>7)poe('sifao','Sifonar o fundo',e.det>16?2:1);
  if(d(e.ult.troca)>10&&(vivos.length||e.modo==='maduro'))poe('troca','Trocar parte da água',d(e.ult.troca)>21?2:1);if(d(e.ult.teste)>5)poe('teste','Testar a água',1);
  if(e.modo==='maduro'||e.t>40*DIA){if(e.carvao<=0)poe('carvao','Trocar o carvão ativado',1);if(e.resina<=0)poe('resina','Trocar a resina de fosfato',1)}
  return r.sort((a,b)=>b.urg-a.urg)}
export function sinais(e){const r=[],vivos=e.peixes.filter(p=>p.vivo);
  if(e.a.o2<4.4&&vivos.length)r.push(['Os peixes respiram depressa, perto da superfície.','Falta oxigênio: confira as bombas e a energia.']);
  if(vivos.some(p=>p.ictio>.15))r.push(['Há pontos brancos em um peixe.','É íctio. Toque no peixe e leve-o ao hospital.']);
  if(turva(e)>.18)r.push(['A água está turva.','Sobra de comida ou detrito. Sifone e dê menos comida.']);if(amarela(e)>.35)r.push(['A água está amarelada.','Matéria orgânica. Troque o carvão e parte da água.']);
  if(e.rocha>.35)r.push(['A rocha está coberta de alga.','Nitrato e fosfato altos alimentam a alga.']);if(e.corais.some(c=>c.vivo&&c.cor<.6))r.push(['Um coral está branqueando.','Calor ou luz forte demais.']);
  if(e.corais.some(c=>c.vivo&&c.saude<.55))r.push(['Um coral está recolhido.','Toque nele para ver o motivo.']);if(!bombaPuxa(e)&&e.eq.energia&&e.eq.retorno)r.push(['A bomba de retorno puxa ar.','Falta água no sump. Reponha com água doce.']);
  if(vivos.some(p=>p.fome>.97&&p.reserva<.6))r.push(['Há peixe magro.','Falta comida há dias.']);return r}
export function ciclo(e){ // etapa do aquário novo
  if(e.modo==='maduro')return null;const c=e.a.nh<.08&&e.a.n2*NO2<.15;if(c&&e.b1>60&&e.b2>60)return{etapa:3,txt:'Ciclo completo. As bactérias já dão conta: pode colocar os primeiros peixes, poucos por vez.'};
  if(e.a.nh<.08&&e.b1<20)return{etapa:0,txt:'Comece o ciclo: adicione a fonte de amônia e as bactérias. Sem isso, peixe nenhum resiste.'};
  if(e.b1<150&&e.a.nh>.3)return{etapa:1,txt:'As bactérias que consomem amônia ainda estão crescendo. Não coloque peixes.'};return{etapa:2,txt:'A amônia cai e o nitrito aparece. Faltam as bactérias que consomem nitrito. Espere.'}}

export function guarda(e){return JSON.stringify(e,(k,v)=>typeof v==='number'?+v.toPrecision(8):v)}
export function recupera(txt){try{const e=JSON.parse(txt);return e&&e.v===1&&Array.isArray(e.vidro)&&e.vidro.length===GX*GY&&isFinite(e.a.vol)?e:null}catch{return null}}
export const semear=n=>{semente=(n|0)||1};
