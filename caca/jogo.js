import * as THREE from 'three';
import {Fabrica} from './modelos.js';
import {Cenario,ZC} from './cenario.js';
import {Efeitos,Enxame,TEX} from './efeitos.js';
import {Piloto,Camera,OSSOS,ALCANCE} from './maos.js';
import {criarSom} from './som.js';

const $=id=>document.getElementById(id),TAU=Math.PI*2,R=Math.random;
const lim=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k,perto=(a,b,v,dt)=>a+(b-a)*(1-Math.exp(-v*dt));
const MY=11,FOV=30,DC=MY/Math.tan(FOV/2*Math.PI/180),K=(DC-ZC)/DC; // metade da altura do jogo, câmera e escala do chão
const AVIOES={
  gripen:{nome:'F-39E Gripen',vel:27,esc:'Rápido, com mísseis que perseguem',esp:'Especial: salva de 12 mísseis',turb:[[0,-1.5]]},
  tigre:{nome:'F-5EM Tiger',vel:23,esc:'Tiro aberto em leque',esp:'Especial: onda de choque',turb:[[-.1,-1.42],[.1,-1.42]]},
  tucano:{nome:'A-29 Super Tucano',vel:18,esc:'Mais lento, com o tiro mais forte',esp:'Especial: tapete de bombas',turb:[]}};
const NOMES=Object.keys(AVIOES);
// quatro tipos de tiro por avião, um por item coletado; o primeiro nome é o tiro de saída
const TIROS={gripen:['Canhão duplo','Canhão quádruplo','Mísseis teleguiados','Feixe perfurante','Salva total'],
  tigre:['Canhão duplo','Leque de três','Leque de cinco','Onda de choque','Tempestade'],
  tucano:['Metralhadoras','Canhão pesado','Foguetes','Tiros laterais','Bombas de fragmentação']};
const BLINDAGEM=3; // acertos até o avião ser destruído
const FASES=[{nome:'Rio de Janeiro',chefe:'albatroz',nc:'Albatroz de Ferro',hp:1700,v:5},{nome:'São Paulo',chefe:'gaviao',nc:'Gavião de Aço',hp:1800,v:5.5},{nome:'Praias do Nordeste',chefe:'arraia',nc:'Arraia Negra',hp:1950,v:5.5},{nome:'Amazônia',chefe:'sucuri',nc:'Sucuri Blindada',hp:2100,v:5.5},{nome:'Brasília',chefe:'eclipse',nc:'Eclipse',hp:2600,v:6}];
const TIPO={drone:{hp:2,r:.5,p:100,g:.7},cacador:{hp:5,r:.72,p:300,g:1},heli:{hp:14,r:.8,p:500,g:1.2},bombardeiro:{hp:46,r:1.15,p:1500,g:1.9},base:{hp:14,r:.72,p:600,g:1.1,chao:1},lancha:{hp:18,r:.8,p:700,g:1.2,chao:1},
  albatroz:{r:1.1,p:20000,g:3,partes:[[0,1.4,.8],[0,-.6,.8],[-1.7,.4,.75],[1.7,.4,.75],[-3.2,-.1,.6],[3.2,-.1,.6]]},sucuri:{r:1.5,p:30000,g:3,partes:[[0,.8,1.5],[0,-1,1.5],[-3.1,1.7,.8],[3.1,1.7,.8],[-3.1,-1.6,.8],[3.1,-1.6,.8]]},eclipse:{r:1.5,p:50000,g:3.4,partes:[[0,.3,1.2],[-1.6,-.2,.8],[1.6,-.2,.8],[-3,-1,.6],[3,-1,.6]]},
  gaviao:{r:1.4,p:25000,g:3,partes:[[0,1.7,.8],[0,.4,.8],[0,-1,.8],[-1.7,.2,.7],[1.7,.2,.7]]},arraia:{r:1.4,p:28000,g:3,partes:[[0,.9,1.1],[0,-.5,.9],[-1.6,.2,.9],[1.6,.2,.9],[-2.9,-.5,.6],[2.9,-.5,.6]]}};
const COR={rosa:[1,.13,.42],laranja:[1,.42,.04],roxo:[.62,.2,1]};

export function iniciar(){
  let rd;const falha=m=>{$('notaCam').textContent=m;$('bIniciar').disabled=$('bSem').disabled=true};
  try{rd=new THREE.WebGLRenderer({canvas:$('cena'),antialias:true,powerPreference:'high-performance'})}catch(e){falha('Este navegador não abriu os gráficos 3D. Ative a aceleração de hardware ou tente no Chrome.');return}
  const celular=matchMedia('(pointer:coarse)').matches,calmo=matchMedia('(prefers-reduced-motion:reduce)').matches;
  let dpr=Math.min(devicePixelRatio||1,celular?1.75:2),W=1,H=1,LX=5,VX=5;
  const cena=new THREE.Scene(),cam=new THREE.PerspectiveCamera(FOV,1,5,90);cam.position.z=DC;
  const ceu=new THREE.HemisphereLight(0xdfeeff,0x6a5a4a,2.1),sol=new THREE.DirectionalLight(0xfff2d8,2.6);sol.position.set(-5,6,9);cena.add(ceu,sol);
  const fab=new Fabrica(rd),cen=new Cenario(cena,rd),fx=new Efeitos(cena);
  const qTiro=new Enxame(cena,TEX.traco(),260,{soma:true,ordem:9}),qBola=new Enxame(cena,TEX.bola(),420,{bola:true,ordem:14}),qItem=new Enxame(cena,TEX.brilho(),40,{soma:true,ordem:8});
  const cam2=new Camera($('vid')),pil=new Piloto();
  let ac=null,som=null,comSom=true;
  const S={estado:'abertura',t:0,rel:0,avioes:'gripen',nivel:'recruta',fase:0,pontos:0,vidas:3,nivelTiro:0,cargas:3,semP:0,ritmo:1,inim:[],tiros:[],bolas:[],mis:[],itens:[],fila:[],grupos:{},tf:0,modo:'toque',tToque:-9,abates:0};
  let recorde=+(ler('caca-recorde')||0);function ler(k){try{return localStorage.getItem(k)}catch(e){return null}}function guarda(k,v){try{localStorage.setItem(k,v)}catch(e){}}

  // ---------- tela ----------
  let larguraFeita=0;
  function medir(){W=innerWidth;H=innerHeight;rd.setPixelRatio(dpr);rd.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();VX=MY*W/H;LX=Math.min(VX-.5,10.5);const l=VX*2*K*1.02;if(l>larguraFeita||l<larguraFeita*.6){larguraFeita=l;cen.monta(cen.tipo??0,l,celular)}}
  medir();
  // ao girar a tela, o campo pode ficar mais estreito: traz o avião e o alvo para dentro
  addEventListener('resize',()=>{medir();P.x=lim(P.x,-LX+.7,LX-.7);P.alvo[0]=lim(P.alvo[0],-LX+.7,LX-.7)});
  const px2u=()=>2*MY/H;

  // ---------- jogador ----------
  const P={x:0,y:-6,vx:0,blin:BLINDAGEM,dano:0,alvo:[0,-6],inv:0,roda:0,tiro:0,tm:0,vivo:true,m:null};
  function vestir(n){if(P.m){cena.remove(P.m.g,P.m.somb);P.m.fim()}P.n=n;P.m=fab.cria(n);cena.add(P.m.g,P.m.somb)}
  vestir('gripen');

  const poeMalha=(m,x,y,z,esc,rz,ry,chao)=>{if(chao){m.g.position.set(x*K,y*K,ZC+.32);m.g.scale.setScalar(esc*K);m.somb.position.set(x*K+.25,y*K-.25,ZC+.08);m.somb.scale.setScalar(esc*K)}else{m.g.position.set(x,y,z);m.g.scale.setScalar(esc);m.somb.position.set(x*1.06+1.5,y*1.06-1.7,ZC+3.4);m.somb.scale.set(esc*Math.max(.4,Math.cos(ry)),esc,1)}m.g.rotation.set(0,0,rz);m.vira(ry);m.somb.rotation.z=rz};
  const tira=e=>{cena.remove(e.m.g,e.m.somb);e.m.fim();if(e.t2){cena.remove(e.t2.g);e.t2.fim()}};

  // ---------- inimigos ----------
  const fogo=()=>S.nivel==='recruta'?.72:1;
  function bola(x,y,a,v,cor='rosa',s=1){if(S.bolas.length<400)S.bolas.push({x,y,vx:Math.cos(a)*v*fogo(),vy:Math.sin(a)*v*fogo(),c:COR[cor],s,t:0})}
  const mira=e=>Math.atan2(P.y-e.y,P.x-e.x);
  const leque=(e,n,ab,v,cor,a=mira(e),dx=0,dy=0)=>{for(let i=0;i<n;i++)bola(e.x+dx,e.y+dy,a+(n>1?(i/(n-1)-.5)*ab:0),v,cor)};
  const roda=(e,n,v,cor,a0=0,s=1)=>{for(let i=0;i<n;i++)bola(e.x,e.y,a0+i/n*TAU,v,cor,s)};
  function nasce(tp,o){const d=TIPO[tp],m=fab.cria(tp);cena.add(m.g,m.somb);const e={tp,d,m,x:0,y:MY+1.5,t:0,hp:d.hp*(1+S.fase*.14),r:d.r,esc:1,rz:Math.PI,ry:0,dano:0,x0:0,...o};e.x0=o.x??0;e.hp0=e.hp;if(tp==='base'||tp==='lancha'){e.t2=fab.cria('torre');cena.add(e.t2.g);cena.remove(e.t2.somb)}e.tir=.6+R()*.9;S.inim.push(e);return e}
  const MOVE={
    seno(e,dt){e.y-=5.2*dt;e.x=e.x0+Math.sin(e.t*2.1+(e.f||0))*(e.amp??1.6);e.ry=Math.cos(e.t*2.1+(e.f||0))*.5},
    arco(e,dt){const k=e.t*.62,l=e.lado;e.x=l*(LX+1.5-k*k*1.2-k*LX*1.15);e.y=7.5-Math.sin(k*1.9)*5.4+(k>1.6?(k-1.6)*9:0);const vx=l*(-2.4*k-LX*1.15),vy=-Math.cos(k*1.9)*10.3+(k>1.6?9:0);e.rz=Math.atan2(vy,vx)-Math.PI/2;e.ry=l*.5},
    ataca(e,dt){if(e.t<1.1)e.y=mix(MY+1.5,e.alto??5.5,1-Math.pow(1-e.t/1.1,2));else if(e.t<3){e.x+=Math.sin(e.t*2+e.x0)*dt*1.2;e.ry=Math.sin(e.t*2+e.x0)*.35;e.tir-=dt;if(e.tir<0&&e.y>P.y+2){e.tir=.5;leque(e,S.fase>2?3:1,.4,6.4,'rosa')}}else{const s=e.x0<0?-1:1;e.vs=(e.vs||0)+14*dt;e.y-=e.vs*dt;e.x+=s*e.vs*.45*dt;e.ry=perto(e.ry,-s*.8,4,dt)}},
    mergulha(e,dt){if(e.t<.7)e.y-=5*dt;else{e.vs=Math.min(15,(e.vs||5)+13*dt);const d=lim(P.x-e.x,-1,1);e.vx=perto(e.vx||0,d*4.2,2,dt);e.x+=e.vx*dt;e.y-=e.vs*dt;e.ry=-e.vx*.14}},
    pesado(e,dt){e.y=e.t<2?mix(MY+2.5,e.alto??6.4,1-Math.pow(1-e.t/2,2)):e.t>13?e.y+4*dt:e.y;e.x=e.x0+Math.sin(e.t*.6)*1.1;e.ry=Math.cos(e.t*.6)*.12;if(e.t>1.6&&e.t<13&&(e.tir-=dt)<0){e.tir=1.9;leque(e,5,1.2,5,'laranja',mira(e),0,-.8)}},
    ronda(e,dt){e.y=e.t<1?mix(MY+1.5,e.alto??6,e.t):e.t>9?e.y-7*dt:e.y+Math.sin(e.t*1.7)*dt;const x=Math.sin(e.t*.95+(e.f||0))*(LX-1);e.x=e.t<1?mix(e.x0,x,e.t):x;const c=Math.cos(e.t*.95+(e.f||0));e.ry=c*.4;e.rz=Math.PI+c*.25;if(e.t>1&&(e.tir-=dt)<0){e.tir=1.15;leque(e,2,.26,6.2,'rosa')}},
    solo(e,dt){e.y-=FASES[S.fase].v/K*dt*vChao;if(e.t2)e.ta=mira(e)-Math.PI/2;if(e.y<9.5&&e.y>P.y+3&&(e.tir-=dt)<0){e.tir=2.1;leque(e,2,.16,5.4,'laranja')}}};
  const CHEFE={
    albatroz(e,dt){const f=e.hp/e.hp0;e.x=Math.sin(e.t*.5)*Math.max(0,LX-3.9);e.ry=Math.cos(e.t*.5)*.1;if((e.a-=dt)<0){e.a=f>.6?1.5:1.15;leque(e,f>.35?5:7,1.1,5.2,'laranja',mira(e),0,1)}if((e.b-=dt)<0){e.b=f>.5?.42:.3;const s=(e.n++%2)*2-1;bola(e.x+s*2.1*e.esc,e.y,-Math.PI/2,6.2,'rosa');bola(e.x+s*3.05*e.esc,e.y,-Math.PI/2+s*.12,6.2,'rosa')}if(f<.5&&(e.c-=dt)<0){e.c=3.4;roda(e,18,4,'roxo',R())}},
    sucuri(e,dt){const f=e.hp/e.hp0;e.x=Math.sin(e.t*.7)*Math.max(0,LX-3.7);e.y=5.6+Math.sin(e.t*1.1)*.6;e.ry=Math.cos(e.t*.7)*.12;if((e.a-=dt)<0){e.a=.13;e.g=(e.g||0)+.31;if(e.t%6<3.4){bola(e.x-3*e.esc,e.y+1.4*e.esc,-Math.PI/2+Math.sin(e.g)*.95,5,'roxo');bola(e.x+3*e.esc,e.y+1.4*e.esc,-Math.PI/2-Math.sin(e.g)*.95,5,'roxo')}}if((e.b-=dt)<0){e.b=f>.5?1.4:.95;leque(e,3,.34,7,'rosa',mira(e),0,1.4)}if(f<.6&&(e.c-=dt)<0){e.c=5.5;for(const s of[-1,1])nasce('drone',{x:s*(LX-.6),mov:'mergulha'})}},
    gaviao(e,dt){const f=e.hp/e.hp0,L=Math.max(0,LX-2.6);e.x=Math.sin(e.t*.8)*L*(.7+.3*Math.sin(e.t*.31));e.y=5.8+Math.sin(e.t*1.5)*.5;e.ry=-Math.cos(e.t*.8)*.22;if((e.a-=dt)<0){e.a=.16;e.g=(e.g||0)+.36;if(e.t%5<3)for(const s of[1,-1])bola(e.x,e.y+s*1.55*e.esc,s*e.g,4.7,s>0?'laranja':'rosa')}if((e.b-=dt)<0){e.b=f>.5?1.3:.95;for(const s of[-1,1])leque(e,2,.16,7,'rosa',mira(e),s*1.7*e.esc,.3)}if(f<.5&&(e.c-=dt)<0){e.c=3.2;leque(e,11,2.6,4.4,'roxo',-Math.PI/2)}},
    arraia(e,dt){const f=e.hp/e.hp0;e.x=Math.sin(e.t*.42)*Math.max(0,LX-3.4);e.y=5.7+Math.sin(e.t*.84)*.8;e.ry=Math.cos(e.t*.42)*.16;if((e.a-=dt)<0){e.a=f>.5?1.15:.85;const n=Math.max(7,Math.round(LX*1.7)),furo=Math.floor(R()*(n-1));for(let i=0;i<n;i++)if(i!==furo&&i!==furo+1)S.bolas.length<400&&bola(-LX+.4+i*(2*LX-.8)/(n-1),e.y-.4+Math.abs(i/(n-1)-.5)*1.6,-Math.PI/2,4,'roxo')}if((e.b-=dt)<0){e.b=1.7;leque(e,5,.8,6,'rosa',mira(e),0,.8)}if(f<.45&&(e.c-=dt)<0){e.c=2.6;roda(e,12,3.4,'laranja',R(),1.5)}},
    eclipse(e,dt){const f=e.hp/e.hp0,ft=f>.66?0:f>.33?1:2;e.x=Math.sin(e.t*.45)*Math.max(.4,LX-4);e.y=5.6+Math.sin(e.t*.9)*.5;e.ry=Math.cos(e.t*.45)*.1;
      if(ft===0){if((e.a-=dt)<0){e.a=.95;roda(e,14,4.4,e.n++%2?'roxo':'rosa',e.n*.22)}}else if(ft===1){if((e.a-=dt)<0){e.a=.1;e.g=(e.g||0)+.27;for(const s of[0,Math.PI])bola(e.x,e.y,e.g+s,4.6,'roxo')}}else if((e.a-=dt)<0){e.a=.17;e.g=(e.g||0)+.19;for(let i=0;i<3;i++)bola(e.x,e.y,-e.g*1.3+i*TAU/3,4.8,'rosa')}
      if((e.b-=dt)<0){e.b=ft>1?1.5:1.8;for(const s of[-1,1])leque(e,3,.3,6.4,'laranja',mira(e),s*1.6*e.esc,-.2)}}};
  function grupo(n,cai){const id=R();S.grupos[id]={n,cai};return id}
  const ondas={
    fila(tp,n,x,mov,o={}){const g=grupo(n,o.cai);for(let i=0;i<n;i++)S.fila.push([S.tf+i*(o.passo??.32),()=>nasce(tp,{x:x*LX,mov,g,...o,lado:o.lado})])},
    asa(tp,n,mov,o={}){const g=grupo(n,o.cai);for(let i=0;i<n;i++){const u=n>1?i/(n-1)*2-1:0;S.fila.push([S.tf+Math.abs(u)*.35,()=>nasce(tp,{x:u*LX*.72,mov,g,alto:6.6-Math.abs(u)*1.2,...o})])}},
    solo(n){for(let i=0;i<n;i++)S.fila.push([S.tf+i*.75,()=>{let x=0,ag=false;for(let k=0;k<14;k++){x=(R()*2-1)*(LX-.9);ag=cen.agua(x,MY+1.6,K);if(S.fase!==3||ag||k>9)break}nasce(ag?'lancha':'base',{x,y:MY+1.6,mov:'solo'})}])}};
  const o=ondas;
  const ROTEIRO=[
    [[1.5,()=>o.fila('drone',5,-.45,'seno',{cai:'P'})],[5,()=>o.fila('drone',5,.45,'seno')],[9,()=>o.asa('cacador',3,'ataca')],[13,()=>o.solo(3)],[16,()=>{o.fila('drone',5,0,'arco',{lado:1,passo:.24});o.fila('drone',5,0,'arco',{lado:-1,passo:.24,cai:'P'})}],[21,()=>nasce('bombardeiro',{x:0,mov:'pesado',cai:'P'})],[27,()=>o.asa('cacador',4,'mergulha')],[31,()=>o.solo(4)],[34,()=>o.fila('drone',7,0,'seno',{amp:LX*.7,cai:'B'})],[39,()=>o.asa('cacador',3,'ataca')],[43,()=>nasce('bombardeiro',{x:-LX*.4,mov:'pesado',cai:'P'})],[46,()=>nasce('bombardeiro',{x:LX*.4,mov:'pesado',alto:8.2,cai:'B'})],[52,()=>o.asa('cacador',4,'mergulha')]],
    [[1.5,()=>o.asa('cacador',3,'ataca',{cai:'P'})],[5.5,()=>o.fila('drone',6,-.4,'seno',{amp:2})],[8.5,()=>o.solo(4)],[12,()=>{nasce('heli',{x:-LX,mov:'ronda',cai:'P'})}],[17,()=>{o.fila('drone',5,0,'arco',{lado:1,passo:.22});o.fila('drone',5,0,'arco',{lado:-1,passo:.22})}],[21,()=>o.asa('cacador',4,'mergulha',{cai:'E'})],[25,()=>nasce('bombardeiro',{x:0,mov:'pesado',cai:'P'})],[30,()=>o.solo(5)],[33,()=>{nasce('heli',{x:LX,mov:'ronda'});nasce('heli',{x:-LX,mov:'ronda',f:2.5,alto:8,cai:'P'})}],[39,()=>o.asa('cacador',5,'ataca')],[44,()=>o.fila('drone',8,0,'seno',{amp:LX*.7,passo:.24,cai:'B'})],[49,()=>nasce('bombardeiro',{x:LX*.35,mov:'pesado',cai:'P'})],[54,()=>o.asa('cacador',4,'mergulha')]],
    [[1.5,()=>{o.fila('drone',5,0,'arco',{lado:-1,passo:.24,cai:'P'})}],[5,()=>o.solo(4)],[8,()=>o.asa('cacador',4,'mergulha')],[12,()=>o.fila('drone',7,0,'seno',{amp:LX*.7,passo:.24,cai:'P'})],[17,()=>nasce('bombardeiro',{x:-LX*.35,mov:'pesado',cai:'E'})],[21,()=>o.asa('cacador',4,'ataca')],[26,()=>o.solo(5)],[29,()=>{nasce('heli',{x:-LX,mov:'ronda',cai:'P'});o.fila('drone',5,.6,'seno',{amp:.8})}],[35,()=>o.asa('cacador',5,'mergulha')],[39,()=>{nasce('bombardeiro',{x:LX*.4,mov:'pesado',cai:'P'});nasce('bombardeiro',{x:-LX*.4,mov:'pesado',alto:8.3})}],[46,()=>{o.fila('drone',6,0,'arco',{lado:1,passo:.2});o.solo(3)}],[51,()=>o.asa('cacador',5,'ataca',{cai:'B'})]],
    [[1.5,()=>o.fila('drone',6,.4,'seno',{cai:'P'})],[5,()=>nasce('heli',{x:-LX,mov:'ronda',cai:'E'})],[9,()=>o.solo(4)],[12,()=>o.asa('cacador',4,'ataca',{cai:'P'})],[17,()=>{nasce('heli',{x:LX,mov:'ronda',f:2});nasce('heli',{x:-LX,mov:'ronda',f:0,alto:8,cai:'P'})}],[23,()=>{o.fila('drone',6,0,'arco',{lado:-1,passo:.22});o.solo(3)}],[27,()=>nasce('bombardeiro',{x:0,mov:'pesado',cai:'B'})],[32,()=>o.asa('cacador',5,'mergulha')],[36,()=>o.solo(5)],[39,()=>{nasce('heli',{x:0,mov:'ronda',cai:'P'});o.fila('drone',6,0,'arco',{lado:1,passo:.22})}],[45,()=>{nasce('bombardeiro',{x:-LX*.45,mov:'pesado',cai:'P'});nasce('bombardeiro',{x:LX*.45,mov:'pesado',alto:8.3,cai:'E'})}],[53,()=>o.asa('cacador',5,'ataca')]],
    [[1.5,()=>o.asa('cacador',4,'mergulha',{cai:'P'})],[4.5,()=>{o.fila('drone',6,0,'arco',{lado:1,passo:.2});o.fila('drone',6,0,'arco',{lado:-1,passo:.2,cai:'P'})}],[9,()=>o.asa('cacador',4,'ataca')],[13,()=>o.solo(5)],[16,()=>{nasce('bombardeiro',{x:0,mov:'pesado',cai:'P'});o.fila('drone',5,-.7,'seno',{amp:.7})}],[22,()=>{nasce('heli',{x:-LX,mov:'ronda'});nasce('heli',{x:LX,mov:'ronda',f:3,alto:8,cai:'B'})}],[28,()=>o.asa('cacador',5,'ataca',{cai:'P'})],[33,()=>o.solo(4)],[35,()=>o.asa('cacador',5,'mergulha')],[39,()=>{nasce('bombardeiro',{x:-LX*.45,mov:'pesado',cai:'P'});nasce('bombardeiro',{x:LX*.45,mov:'pesado',alto:8.3,cai:'E'})}],[46,()=>o.fila('drone',9,0,'seno',{amp:LX*.75,passo:.22})],[50,()=>{o.asa('cacador',4,'ataca');o.solo(3)}],[55,()=>o.asa('cacador',5,'mergulha',{cai:'B'})]]];

  // ---------- tiro do jogador ----------
  // o tiro muda com n (itens coletados, 0 a 4): fura atravessa, area atinge em volta, abre alarga no caminho
  const AZUL=[.5,.85,1],CIANO=[.25,1,1],VERDE=[.45,1,.55],LIMAO=[.85,1,.3],AMBAR=[1,.78,.3],FOGO=[1,.5,.2];
  function atira(dt){const n=S.nivelTiro;if((P.tiro-=dt)<0){P.tiro=.092;P.nt=(P.nt||0)+1;som?.tiro();const cor=P.n==='gripen'?AZUL:P.n==='tigre'?VERDE:AMBAR,t=(x,a=0,d=1,o)=>S.tiros.push({x:P.x+x,y:P.y+1.1,vx:Math.sin(a)*30,vy:Math.cos(a)*30,a:-a,d,l:.42,h:1.5,c:cor,...o});
      if(P.n==='gripen'){const feixe={fura:new Set(),l:.62,h:2.7,c:CIANO};if(n<3){t(-.2);t(.2);if(n>0){t(-.52,0,.7);t(.52,0,.7)}}else if(n===3){t(0,0,1.9,feixe);t(-.5);t(.5)}else{t(-.24,0,1.5,feixe);t(.24,0,1.5,{...feixe,fura:new Set()});t(-.66,-.05,.8);t(.66,.05,.8)}}
      else if(P.n==='tigre'){const q=[2,3,5,5,7][n],ab=[.06,.34,.62,.62,.95][n];for(let i=0;i<q;i++){const u=i/(q-1)-.5;t(u*.6,u*ab,n?.85:1)}if(n>2&&P.nt%4===0)t(0,0,n>3?5:4,{fura:new Set(),abre:5,l:1.3,h:1,c:LIMAO,r:.6})}
      else{t(-.3,0,1.2,{l:.46});t(.3,0,1.2,{l:.46});if(n>0)t(0,0,1.7,{l:.8,h:1.7,c:FOGO,r:.24});if(n>2)for(const s of[-1,1])t(s*.8,s*.32,1);if(n>3&&P.nt%7===0)t(0,0,5,{l:1.1,h:1.1,c:FOGO,r:.3,area:2.1})}}
    if(P.n==='gripen'&&n>1&&(P.tm-=dt)<0){P.tm=n>3?.8:.9;for(const s of n>3?[-1,1,-1.9,1.9]:[-1,1])missil(P.x+s*.55,P.y,s*4,2,7)}
    if(P.n==='tucano'&&n>1&&(P.tm-=dt)<0){P.tm=.62;for(const s of[-1,1])missil(P.x+s*.62,P.y+.2,s*.5,6,8,{reto:1,area:1.3})}}
  function missil(x,y,vx,vy,d,o){S.mis.push({x,y,vx,vy,d,t:0,...o})}
  function estoura(x,y,r,d,menos){fx.boom(x,y,r*.55);for(const q of[...S.inim])if(q!==menos&&!q.fim&&toca(q,x,y,r))fere(q,d)}
  let efeitoEsp=null;
  function especial(){if(S.estado!=='voo'||!P.vivo||efeitoEsp||S.ritmo<.5)return;if(S.cargas<1){return}S.cargas--;hud();som?.especial();navigator.vibrate?.(60);P.inv=Math.max(P.inv,2.2);for(const b of S.bolas)fx.faisca(b.x,b.y,b.c);S.bolas=[];efeitoEsp={t:0,n:0,n0:P.n,x:P.x,y:P.y,ja:new Set()}}
  function passoEsp(dt){const e=efeitoEsp;if(!e)return;e.t+=dt;S.bolas=S.bolas.filter(b=>{const f=e.n0!=='tigre'||Math.hypot(b.x-e.x,b.y-e.y)<e.t*24;if(f)fx.faisca(b.x,b.y,b.c);return!f});
    if(e.n0==='gripen'){while(e.n<12&&e.t>e.n*.05){const s=e.n%2?1:-1;missil(P.x+s*.5,P.y,s*(3+e.n*.8),-2+e.n*.5,42);e.n++}if(e.t>1.3)efeitoEsp=null}
    else if(e.n0==='tigre'){if(!e.n){e.n=1;for(let i=0;i<2;i++)fx.solta({q:'anel',x:e.x,y:e.y,vida:1.1+i*.12,s0:1,s1:52-i*6,c0:[[1,.8,.2,.5],[.2,.8,.35,.42]][i],c1:[1,.7,.1,0],atr:0})}const r=e.t*24;for(const i of S.inim)if(!e.ja.has(i)&&Math.hypot(i.x-e.x,i.y-e.y)<r){e.ja.add(i);fere(i,240);fx.boom(i.x,i.y,.8)}if(e.t>1.3)efeitoEsp=null}
    else{while(e.n<11&&e.t>.12+e.n*.085){const y=P.y+1.5+e.n*1.7;for(let i=-2;i<=2;i++){const x=P.x+i*1.8+(R()-.5)*.5;fx.boom(x,y+R(),1.15);for(const q of[...S.inim])if(toca(q,x,y,1.5))fere(q,30)}som?.boom(1.3);e.n++}if(e.t>1.5)efeitoEsp=null}}
  const toca=(e,x,y,r)=>{if(e.d.partes)return e.d.partes.some(p=>Math.hypot(e.x-p[0]*e.esc-x,e.y-p[1]*e.esc-y)<p[2]*e.esc+r);return Math.hypot(e.x-x,e.y-y)<e.r*e.esc+r};

  function fere(e,d){if(e.fim||e.y>MY+.6)return;if(e.chefe&&e.t<0)return;e.hp-=d;e.dano=.07;if(e.hp<=0)abate(e)}
  function abate(e){e.fim=true;S.abates++;S.pontos+=e.d.p;fx.boom(e.x,e.y,e.d.g);som?.boom(e.d.g);
    if(e.chefe){vencer(e);return}if(e.d.g>1.5)treme=.35;
    if(e.d.chao||R()<.12)solta('M',e.x,e.y);const g=S.grupos[e.g];if(g&&--g.n===0){if(g.cai)solta(g.cai,e.x,e.y);else solta('M',e.x,e.y);S.pontos+=500}else if(!g&&e.cai)solta(e.cai,e.x,e.y)}

  // ---------- itens ----------
  const rot={};for(const[k,c,tx]of[['P','#ff4a2e','TIRO'],['E','#ffd400','ESP'],['M','#009440','★']]){const v=document.createElement('canvas');v.width=v.height=128;const x=v.getContext('2d');x.beginPath();if(k==='M')x.arc(64,64,54,0,TAU);else x.roundRect(8,24,112,80,12);x.fillStyle=c;x.fill();x.lineWidth=8;x.strokeStyle='#fff';x.stroke();x.fillStyle=k==='E'?'#1b1600':'#fff';x.font=k==='M'?'700 76px sans-serif':'700 40px "Saira Condensed",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(tx,64,k==='M'?62:66);const t=new THREE.CanvasTexture(v);t.colorSpace=THREE.SRGBColorSpace;rot[k]=new THREE.SpriteMaterial({map:t,depthTest:false})}
  function solta(k,x,y){if(k==='B')k='E';const s=new THREE.Sprite(rot[k]);s.renderOrder=13;s.scale.setScalar(k==='M'?.85:1.35);cena.add(s);const l=R()<.5?-1:1;S.itens.push({k,x:lim(x,-LX+.9,LX-.9),y,s,t:0,vx:l*(1.3+R()*.8),vy:k==='M'?2.5:1.9});if(k==='P')S.semP=0}
  function pega(i){if(i.k==='M'){S.pontos+=500;som?.medalha()}else{som?.item();S.pontos+=1000;if(i.k==='P'){S.semP=0;if(S.nivelTiro<4){S.nivelTiro++;$('rod').classList.remove('novo');void $('rod').offsetWidth;$('rod').classList.add('novo')}else S.pontos+=3000}else S.cargas=Math.min(6,S.cargas+1)}fx.solta({q:'anel',x:i.x,y:i.y,vida:.3,s0:.4,s1:3,c0:[1,.9,.4,1],c1:[1,.9,.4,0]});hud()}

  // ---------- andamento ----------
  let treme=0,chefe=null,avisoT=0,vChao=1,fimFase=0;
  function aviso(t,p='',seg=2.4,risco=false){const a=$('aviso');a.hidden=!t;a.textContent=t;a.className='est'+(risco?' risco':'');if(p){const s=document.createElement('small');s.textContent=p;a.append(s)}avisoT=seg}
  function limpaCampo(){S.inim.forEach(tira);S.itens.forEach(i=>cena.remove(i.s));S.inim=[];S.itens=[];S.tiros=[];S.bolas=[];S.mis=[];S.fila=[];S.grupos={};chefe=null;$('chefe').hidden=true;efeitoEsp=null}
  function tomFase(){const t=[[0xdfeeff,0x5a4a3a,0xfff2d8],[0xe4e8f0,0x4a4a50,0xfff0e0],[0xe6f4ff,0x7a6a50,0xfff6e0],[0xdff2e4,0x2f3a22,0xfff0c8],[0xffd9c9,0x4a2c3a,0xffc08a]][S.fase];ceu.color.set(t[0]);ceu.groundColor.set(t[1]);sol.color.set(t[2])}
  function comecaFase(i){limpaCampo();S.fase=i;S.tf=0;S.rot=ROTEIRO[i].slice();fimFase=0;if(cen.tipo!==i)cen.monta(i,larguraFeita,celular);tomFase();aviso(FASES[i].nome,'Fase '+(i+1)+' de '+FASES.length,2.6);som?.musica(i);P.y=-MY-2;P.alvo=[0,-6];P.inv=2.5;P.blin=BLINDAGEM;S.semP=0;hud()}
  function decola(){S.pontos=0;S.vidas=S.nivel==='recruta'?5:3;S.nivelTiro=0;S.cargas=3;S.abates=0;S.ritmo=1;P.vivo=true;P.x=0;vestir(S.avioes);tiraHangar();mostra('voo');som?.decola();pil.centrar();comecaFase(0);hud()}
  function vemChefe(){const f=FASES[S.fase];som?.alerta();som?.musica(5);aviso('Alerta',f.nc+' se aproxima',2.6,true);chefe=nasce(f.chefe,{x:0,y:MY+5,mov:null});chefe.chefe=f.chefe;chefe.esc=Math.min(1.05,LX/5.6);chefe.hp=chefe.hp0=f.hp*(S.nivel==='recruta'?.8:1);Object.assign(chefe,{a:1.5,b:2.2,c:3,n:0,t:-3});$('nChefe').textContent=f.nc}
  function vencer(e){S.bolas.forEach(b=>fx.faisca(b.x,b.y,b.c));S.bolas=[];$('chefe').hidden=true;chefe=null;som?.musica(null);treme=1;for(let i=0;i<14;i++)S.fila.push([S.tf+i*.13,()=>{fx.boom(e.x+(R()-.5)*7*e.esc,e.y+(R()-.5)*4,1.4+R()*1.6);som?.boom(2)}]);for(const q of[...S.inim])if(q!==e&&!q.fim){q.fim=true;fx.boom(q.x,q.y,q.d.g)}
    fimFase=.01;const b=S.vidas*2000+S.cargas*1000;S.fila.push([S.tf+2,()=>{S.pontos+=b;som?.vitoria();aviso('Fase cumprida','Bônus de '+b.toLocaleString('pt-BR')+' pontos',3.4);hud()}])}
  function apanha(){if(P.inv>0||!P.vivo||fimFase)return;P.dano=1;
    if(--P.blin>0){P.inv=1.2;fx.boom(P.x,P.y,.6);som?.boom(.7);treme=Math.max(treme,.3);navigator.vibrate?.(70);hud();return}
    P.vivo=false;P.volta=1.3;S.vidas--;S.nivelTiro=0;S.semP=7;S.cargas=Math.max(2,S.cargas);fx.boom(P.x,P.y,1.8);som?.toma();treme=.6;navigator.vibrate?.(180);S.bolas=[];hud();if(S.vidas<=0)S.fila.push([S.tf+1.6,()=>fim(false)])}
  function fim(v){const rec=S.pontos>recorde;if(rec){recorde=S.pontos;guarda('caca-recorde',recorde)}som?.musica(null);S.armado=S.rel+1.2;folha(v?'Missão cumprida':'Fim de voo',S.pontos.toLocaleString('pt-BR')+' pontos'+(rec?', novo recorde. ':'. Recorde: '+recorde.toLocaleString('pt-BR')+'. ')+(S.modo==='mao'?'Feche a mão para '+(v?'voar de novo.':'continuar.'):''),v?'Voar de novo':'Continuar da fase '+(S.fase+1),v?'vitoria':'fim')}
  function folha(t,p,b,est){S.estado=est;$('fT').textContent=t;$('fP').textContent=p;$('bSegue').textContent=b;$('folha').hidden=false;$('cAlc').hidden=$('bCam').hidden=S.modo!=='mao';$('bEsp').hidden=true;$('bSegue').focus({preventScroll:true})}
  function segue(){som?.escolhe();if(S.estado==='pausa'){mostra('voo');som?.baixo(false)}else if(S.estado==='vitoria')decola();else if(S.estado==='fim'){S.pontos=0;S.vidas=S.nivel==='recruta'?5:3;S.nivelTiro=0;S.cargas=3;P.vivo=true;P.x=0;S.ritmo=1;mostra('voo');comecaFase(S.fase);hud()}}
  function pausa(p='O jogo espera por você.'){if(S.estado!=='voo')return;som?.baixo(true);S.armado=S.rel+.8;folha('Pausa',p,'Voltar ao voo','pausa')}
  function mostra(e){S.estado=e;$('abertura').hidden=e!=='abertura';$('hangar').hidden=e!=='hangar';$('painel').hidden=e!=='voo';$('folha').hidden=true;$('direita').hidden=e==='abertura';$('bPausa').hidden=e!=='voo';$('espelho').hidden=S.modo!=='mao';$('bEsp').hidden=e!=='voo'}
  let hudV='';
  function hud(){const v=[S.pontos,S.vidas,S.cargas,S.nivelTiro,P.blin,P.n].join();if(v===hudV)return;hudV=v;$('pontos').textContent=S.pontos.toLocaleString('pt-BR');if($('vidas').childElementCount!==Math.max(0,S.vidas)){$('vidas').replaceChildren(...Array.from({length:Math.max(0,S.vidas)},()=>document.createElement('i')));$('vidas').setAttribute('aria-label',S.vidas+' vidas')}$('nEsp').textContent=S.cargas;$('bEsp').dataset.n=S.cargas;$('blin').dataset.n=P.blin;$('blin').setAttribute('aria-label','Blindagem: '+P.blin+' de '+BLINDAGEM);[...$('blin').children].forEach((i,k)=>i.classList.toggle('on',k<P.blin));$('nTiro').textContent=TIROS[P.n][S.nivelTiro];[...$('nivel').children].forEach((i,k)=>i.classList.toggle('on',k<S.nivelTiro))}

  // ---------- hangar ----------
  let expo=[];
  function abreHangar(){som?.musica(null);som?.baixo(false);limpaCampo();S.armado=S.rel+.8;P.m.g.visible=P.m.somb.visible=false;if(!expo.length)expo=NOMES.map(n=>{const m=fab.cria(n);cena.add(m.g,m.somb);return{n,m,k:0}});mostra('hangar');escolhe(S.avioes,true)}
  function tiraHangar(){expo.forEach(e=>{cena.remove(e.m.g,e.m.somb);e.m.fim()});expo=[];P.m.g.visible=P.m.somb.visible=true}
  function escolhe(n,q){if(n===S.avioes&&!q)return;S.avioes=n;if(!q)som?.escolhe();[...$('avioes').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.n===n));$('fEsp').textContent=AVIOES[n].esc;$('fComo').textContent=AVIOES[n].esp+(S.modo==='mao'?'. Feche a mão para decolar.':'.')}
  for(const n of NOMES){const b=document.createElement('button');b.dataset.n=n;b.textContent=AVIOES[n].nome;b.onclick=()=>escolhe(n);$('avioes').append(b)}

  // ---------- entradas ----------
  function ligaSom(){if(ac){ac.resume();return}try{ac=new(window.AudioContext||window.webkitAudioContext)();som=criarSom(ac,ac.destination)}catch(e){}}
  function entra(){S.nivel=document.querySelector('[name=nivel]:checked').value;navigator.wakeLock?.request('screen').catch(()=>{});abreHangar()}
  $('bSem').onclick=()=>{ligaSom();S.modo='toque';entra()};
  $('bIniciar').onclick=async()=>{ligaSom();const b=$('bIniciar');b.disabled=true;b.textContent='Abrindo a câmera';
    try{if(!navigator.mediaDevices?.getUserMedia)throw{name:'Sem'};await cam2.abrir();S.modo='mao';entra();cam2.estado='baixando';cam2.rastrear().then(()=>cam2.estado='pronto',()=>{cam2.estado='falhou'})}
    catch(e){$('notaCam').textContent=e?.name==='NotAllowedError'?'A câmera está bloqueada para este site. Libere no cadeado ao lado do endereço e tente de novo, ou jogue no toque.':e?.name==='NotFoundError'||e?.name==='Sem'?'Não encontrei uma câmera neste aparelho. Você pode jogar no toque.':'A câmera não abriu. Feche outros apps que a usam e tente de novo, ou jogue no toque.'}
    b.disabled=false;b.textContent='Pilotar com a mão'};
  $('bDecola').onclick=decola;$('bSegue').onclick=segue;$('bPausa').onclick=()=>pausa();$('bHangar').onclick=abreHangar;
  $('bEsp').addEventListener('pointerdown',e=>{e.preventDefault();especial()});$('bEsp').onclick=e=>{if(!e.detail)especial()};
  $('bSom').onclick=()=>{comSom=!comSom;som?.volume(comSom);$('bSom').textContent=comSom?'Desligar som':'Ligar som'};
  $('bCam').onclick=async()=>{cam2.frente=!cam2.frente;try{await cam2.abrir()}catch(e){cam2.frente=!cam2.frente;try{await cam2.abrir()}catch(e){}}pil.zera()};
  const alc=ler('caca-alcance');if(ALCANCE[alc]){pil.alcance=alc;document.querySelector(`[name=alc][value=${alc}]`).checked=true}
  document.querySelectorAll('[name=alc]').forEach(i=>i.onchange=()=>{pil.alcance=i.value;pil.p=null;pil.centrar();guarda('caca-alcance',i.value)});
  const dedos=new Map();$('cena').addEventListener('pointerdown',e=>{if(S.estado!=='voo')return;if(dedos.size)especial();dedos.set(e.pointerId,[e.clientX,e.clientY]);try{$('cena').setPointerCapture(e.pointerId)}catch(x){}S.tToque=S.rel});
  $('cena').addEventListener('pointermove',e=>{const a=dedos.get(e.pointerId);if(!a||S.estado!=='voo')return;if(e.pointerId!==[...dedos.keys()][0])return;const k=px2u()*1.3;P.alvo[0]+=(e.clientX-a[0])*k;P.alvo[1]-=(e.clientY-a[1])*k;prende();a[0]=e.clientX;a[1]=e.clientY;S.tToque=S.rel});
  for(const n of['pointerup','pointercancel'])$('cena').addEventListener(n,e=>dedos.delete(e.pointerId));
  const teclas=new Set();addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(S.estado==='voo'){if(/^arrow/.test(k)||k===' '&&e.target.tagName!=='BUTTON')e.preventDefault();if((k===' '||k==='x')&&!e.repeat&&e.target.tagName!=='BUTTON')especial();if(k==='escape'||k==='p')pausa()}else if(S.estado==='pausa'&&(k==='escape'||k==='p')&&!e.repeat)segue();else if(S.estado==='hangar'&&/arrow(left|right)/.test(k))escolhe(NOMES[(NOMES.indexOf(S.avioes)+(k.endsWith('t')&&k!=='arrowleft'?1:2))%3]);teclas.add(k)});addEventListener('keyup',e=>teclas.delete(e.key.toLowerCase()));addEventListener('blur',()=>teclas.clear());
  function prende(){P.alvo[0]=lim(P.alvo[0],-LX+.7,LX-.7);P.alvo[1]=lim(P.alvo[1],-MY+1.5,MY-2.2)}
  document.addEventListener('visibilitychange',()=>{if(document.hidden){pausa();ac?.suspend()}else{ac?.resume();if(S.estado!=='abertura')navigator.wakeLock?.request('screen').catch(()=>{})}});

  function maos(){if(S.modo!=='mao')return;const r=cam2.ler();if(r===undefined)return;const t=performance.now()/1000,fechou=pil.passo(r,t,cam2.razao,cam2.frente);espelho();
    if(!pil.p)return;const livre=S.rel-S.tToque>1.2;
    if(S.estado==='voo'){if(livre&&pil.some(t)<.1){P.alvo[0]=(pil.x-.5)*2*LX;P.alvo[1]=(.5-pil.y)*2*(MY-1.5);prende()}if(fechou)especial()}
    else if(S.estado==='hangar'){const i=NOMES.indexOf(S.avioes),u=pil.x*3,n=lim(Math.floor(u),0,2);if(n!==i&&Math.abs(u-(i+.5))>.62)escolhe(NOMES[n]);if(fechou&&S.rel>S.armado)decola()}
    else if(fechou&&S.rel>S.armado&&S.estado!=='abertura')segue()}
  const esp=$('espelho'),ex=esp.getContext('2d');
  function espelho(){const w=esp.width,h=Math.round(w/cam2.razao);if(Math.abs(esp.height-h)>2)esp.height=h;ex.save();if(cam2.frente){ex.translate(w,0);ex.scale(-1,1)}ex.drawImage(cam2.vid,0,0,w,h);ex.restore();ex.fillStyle='rgba(8,22,38,.28)';ex.fillRect(0,0,w,h);
    const[ax,ay]=ALCANCE[pil.alcance];ex.strokeStyle='rgba(244,241,230,.6)';ex.lineWidth=1.5;ex.strokeRect((pil.meio[0]-ax/2)*w,(pil.meio[1]-ay/2)*h,ax*w,ay*h);
    pil.maos.forEach((m,i)=>{ex.strokeStyle=m.d>=4?'#ff4a2e':i?'#f4f1e6':'#ffd400';ex.lineWidth=2.5;ex.beginPath();for(const[a,b]of OSSOS){ex.moveTo(m.lm[a].x*w,m.lm[a].y*h);ex.lineTo(m.lm[b].x*w,m.lm[b].y*h)}ex.stroke()})}

  // ---------- passo do jogo ----------
  let semMao=false;
  function ritmo(dt){let q=1;if(S.estado==='voo'&&S.modo==='mao'&&S.rel-S.tToque>2.5&&!teclas.size){const f=pil.some(performance.now()/1000),nunca=cam2.estado==='baixando';if(cam2.estado==='falhou'){if(!semMao){semMao=true;S.modo='toque';aviso('Jogue no toque','O rastreamento da mão não abriu',3)}}else if(f>.6||nunca){q=0;if(!semMao){semMao=true;aviso(nunca?'Preparando':'Mostre a mão',nunca?'Baixando o rastreamento da mão':'O jogo continua quando ela aparecer',9e9)}}}
    if(q&&semMao&&S.modo==='mao'){semMao=false;aviso('');P.inv=Math.max(P.inv,1.4)}S.ritmo=q?perto(S.ritmo,1,3,dt):Math.max(0,S.ritmo-dt*3);if(!q&&S.ritmo<.02)S.ritmo=0}
  function voo(dt){S.tf+=dt;P.inv-=dt;const av=AVIOES[P.n];
    if(teclas.size){const v=av.vel*.62*dt/(1-Math.exp(-15*dt)),q=(a,b)=>+(teclas.has(a)||teclas.has(b)),dx=q('arrowright','d')-q('arrowleft','a'),dy=q('arrowup','w')-q('arrowdown','s');if(dx||dy){P.alvo[0]=P.x+dx*v;P.alvo[1]=P.y+dy*v;prende();S.tToque=S.rel}}
    if(P.vivo){let dx=P.alvo[0]-P.x,dy=P.alvo[1]-P.y;const L=Math.hypot(dx,dy),p=L*(1-Math.exp(-15*dt)),m=Math.min(p,av.vel*dt);if(L>1e-4){dx*=m/L;dy*=m/L;P.x+=dx;P.y+=dy}if(fimFase>3.6)P.y+=(fimFase-3.6)*34*dt,P.alvo[1]=P.y;P.vx=perto(P.vx,dx/Math.max(dt,.001),10,dt);if(!fimFase)atira(dt)}
    else if(S.vidas>0&&(P.volta-=dt)<0){P.vivo=true;P.blin=BLINDAGEM;P.inv=3;P.y=-MY-1.5;P.x=lim(P.alvo[0],-LX+1,LX-1)}
    while(S.rot?.length&&S.rot[0][0]<=S.tf)S.rot.shift()[1]();
    if(S.fila.length){const q=S.fila.filter(f=>f[0]<=S.tf);S.fila=S.fila.filter(f=>f[0]>S.tf);q.forEach(f=>f[1]())}
    if(S.rot&&!S.rot.length&&!chefe&&!fimFase&&!S.fila.length&&(!S.inim.length||S.tf>72)){S.rot=null;vemChefe()}
    passoEsp(dt);
    // reposição: sem item de tiro na tela há muito tempo, um aparece pairando
    if(S.nivelTiro<4&&P.vivo&&!fimFase&&!S.itens.some(i=>i.k==='P')&&(S.semP+=dt)>13)solta('P',(R()*2-1)*(LX-1.5),MY-.5);
    P.dano=Math.max(0,P.dano-dt*3);if(P.vivo&&P.blin<BLINDAGEM&&R()<dt*(P.blin===1?26:10))fx.solta({q:'fum',x:P.x+(R()-.5)*.4,y:P.y-.6,vy:-5,vida:.6,s0:.3,s1:1.1,c0:P.blin===1?[1,.55,.2,.8]:[.7,.7,.72,.5],c1:[.12,.12,.13,0]});
    for(const t of S.tiros){t.x+=t.vx*dt;t.y+=t.vy*dt;if(t.y>MY+1||Math.abs(t.x)>VX+1){t.fim=1;continue}for(const e of S.inim)if(!e.fim&&!t.fura?.has(e)&&toca(e,t.x,t.y,t.r||.16)){fere(e,t.d);fx.faisca(t.x,t.y+.2,t.c);som?.acerta();if(t.area)estoura(t.x,t.y,t.area,t.d,e);if(t.fura)t.fura.add(e);else{t.fim=1;break}}if(t.abre){t.l+=t.abre*dt;t.r+=t.abre*dt*.42}}S.tiros=S.tiros.filter(t=>!t.fim);
    for(const m of S.mis){m.t+=dt;let al=null,d=99;if(!m.reto)for(const e of S.inim)if(!e.fim&&e.y<MY){const q=Math.hypot(e.x-m.x,e.y-m.y)-(e.chefe?3:0);if(q<d){d=q;al=e}}const v=Math.min(26,9+m.t*28),a=al?Math.atan2(al.y-m.y,al.x-m.x):Math.PI/2,k=1-Math.exp(-(2+m.t*9)*dt);m.vx+=(Math.cos(a)*v-m.vx)*k;m.vy+=(Math.sin(a)*v-m.vy)*k;m.x+=m.vx*dt;m.y+=m.vy*dt;fx.solta({q:'fum',x:m.x,y:m.y,vida:.35,s0:.22,s1:.6,c0:[1,.9,.75,.6],c1:[.8,.8,.85,0]});for(const e of S.inim)if(!e.fim&&toca(e,m.x,m.y,.25)){m.fim=1;fere(e,m.d);m.area?estoura(m.x,m.y,m.area,m.d*.6,e):fx.boom(m.x,m.y,m.d>20?.75:.35);som?.boom(.5);break}if(m.t>3||m.y>MY+3)m.fim=1}S.mis=S.mis.filter(m=>!m.fim);
    for(const e of[...S.inim]){if(e.fim)continue;e.t+=dt;e.dano-=dt;if(e.chefe){if(e.t<0)e.y=mix(5.8,MY+5,Math.pow(-e.t/3,2));else{CHEFE[e.chefe](e,dt);$('chefe').hidden=false;$('vChefe').style.transform=`scaleX(${Math.max(0,e.hp/e.hp0)})`}if(e.hp<e.hp0*.4&&R()<dt*9)fx.solta({q:'fum',x:e.x+(R()-.5)*5*e.esc,y:e.y+(R()-.5)*2,vy:3,vida:.9,s0:.5,s1:1.8,c0:[.9,.4,.1,.8],c1:[.1,.1,.1,0]})}else MOVE[e.mov](e,dt);
      if(!e.fim&&!e.d.chao&&P.vivo&&P.inv<=0&&toca(e,P.x,P.y,.1)){apanha();if(!e.chefe)fere(e,40)}
      if(!e.chefe&&(e.y<-MY-2.5||e.t>2&&(e.y>MY+3.5||Math.abs(e.x)>VX+3)))e.fora=1}
    S.inim=S.inim.filter(e=>{if(e.fim||e.fora){tira(e);return false}return true});
    for(const b of S.bolas){b.t+=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;if(Math.abs(b.x)>VX+1||Math.abs(b.y)>MY+1){b.fim=1;continue}if(P.vivo&&P.inv<=0&&Math.hypot(b.x-P.x,b.y-P.y)<.13*b.s+.17){apanha();break}}S.bolas=S.bolas.filter(b=>!b.fim);
    for(const i of S.itens){i.t+=dt;const d=Math.hypot(P.x-i.x,P.y-i.y);if(P.vivo&&d<2.4){i.x+=(P.x-i.x)*dt*7;i.y+=(P.y-i.y)*dt*7}else if(i.k==='M'){i.y-=i.vy*dt;i.x+=Math.sin(i.t*2.2)*dt*1.1}else{i.x+=i.vx*dt;i.y-=i.vy*dt;if(Math.abs(i.x)>LX-.8)i.vx=-Math.sign(i.x)*Math.abs(i.vx);if(i.t<12){if(i.y<-MY+4)i.vy=-Math.abs(i.vy);else if(i.y>MY-3&&i.t>1)i.vy=Math.abs(i.vy)}else i.vy=Math.min(5,Math.abs(i.vy)+dt*2);i.s.visible=i.t<10||Math.sin(i.t*18)>-.3}if(P.vivo&&d<.95){pega(i);i.fim=1}if(i.y<-MY-1)i.fim=1}S.itens=S.itens.filter(i=>{if(i.fim)cena.remove(i.s);return!i.fim});
    if(fimFase){fimFase+=dt;$('cena').style.opacity=fimFase>5?Math.max(0,1-(fimFase-5)*2.2):1;if(fimFase>5.6){$('cena').style.opacity=1;if(S.fase<FASES.length-1)comecaFase(S.fase+1);else{fimFase=0;aviso('');fim(true)}}}
    hud()}

  function desenha(dt,dtJ){const t=S.t;
    if(S.estado==='abertura'){P.x=Math.sin(t*.5)*Math.min(2.4,LX*.35);P.y=(W>H?2.4:4.2)+Math.sin(t*.8)*.5;P.vx=Math.cos(t*.5)*7}
    if(!expo.length){const inc=lim(P.vx*.055,-.95,.95);P.roda=perto(P.roda,inc,9,dt);const vis=P.vivo&&(P.inv<=0||S.estado!=='voo'||Math.sin(t*34)>-.25);P.m.g.visible=vis;P.m.somb.visible=P.vivo;const esc=S.estado==='abertura'?1.9:1.1;poeMalha(P.m,P.x,P.y,.3,esc,0,P.roda);P.m.pisca(P.dano);P.m.rot.forEach(h=>h.rotation.z=t*41);
      if(vis){for(const[x,y]of AVIOES[P.n].turb){const s=(.34+R()*.1)*esc,cx=P.x+x*esc*Math.cos(P.roda),cy=P.y+y*esc;luzes.push([cx,cy-.12*esc,s,s*2.6,[1,.62,.22,1]],[cx,cy,s*.6,s*1.3,[.8,.9,1,1]])}if(P.tiro>.05&&S.estado==='voo'&&!fimFase)luzes.push([P.x,P.y+1.5,.4,.55,[1,.85,.4,.7]])}}
    expo.forEach((e,i)=>{const on=e.n===S.avioes;e.k=perto(e.k,on?1:0,8,dt);const larg=Math.min(W,1050)*px2u()/3,s=Math.min(larg/2.75,2.1)*(.82+.22*e.k);poeMalha(e.m,(i-1)*larg,1.6+Math.sin(t*1.6+i)*.12+e.k*.3,.3,s,0,Math.sin(t*1.3+i)*(.1+.45*e.k));e.m.rot.forEach(h=>h.rotation.z=t*41);for(const[x,y]of AVIOES[e.n].turb)luzes.push([(i-1)*larg+x*s,1.5+y*s+e.k*.3,.5*s,(.7+.5*e.k+R()*.2)*s,[1,.62,.22,1]])});
    for(const e of S.inim){poeMalha(e.m,e.x,e.y,0,e.esc,e.rz,e.ry,e.d.chao);e.m.rot.forEach((h,i)=>h.rotation.z=t*(i%2?-23:23));e.m.mat.emissive.setHex(e.dano>.045?(e.chefe?0x2c1a10:0x8a5a3a):0);if(e.t2){e.t2.g.position.set(e.x*K,e.y*K,ZC+.75);e.t2.g.scale.setScalar(K*.8);e.t2.g.rotation.z=e.ta||0}}
    qTiro.limpa();for(const b of S.tiros){if(b.abre){for(let i=-4;i<=4;i++){const u=i/4;qTiro.poe(b.x+u*b.l*.8,b.y-u*u*b.l*.28,.35,.62,.95,-u*.9,...b.c,.9)}continue}qTiro.poe(b.x,b.y,.35,b.l*1.5,b.h,b.a,...b.c,1);qTiro.poe(b.x,b.y,.35,b.l*.45,b.h*.7,b.a,1,1,1,.8)}for(const m of S.mis)qTiro.poe(m.x,m.y,.35,.5,.95,Math.atan2(m.vy,m.vx)-Math.PI/2,1,.9,.7,1);for(const[x,y,l,a,c]of luzes)qTiro.poe(x,y,.34,l*1.6,a,0,...c);luzes.length=0;qTiro.manda();
    qBola.limpa();for(const b of S.bolas){const s=(.58+Math.sin(b.t*16)*.05)*b.s;qBola.poe(b.x,b.y,.5,s,s,0,...b.c,1)}qBola.manda();
    qItem.limpa();for(const i of S.itens){i.s.position.set(i.x,i.y,.45);const s=(i.k==='M'?1.6:2.7)*(1+.12*Math.sin(i.t*7));qItem.poe(i.x,i.y,.4,s,s,0,1,.85,.4,.55)}qItem.manda();
    treme=Math.max(0,treme-dt*1.4);const q=calmo?0:treme*treme*.5;cam.position.x=(R()-.5)*q;cam.position.y=(R()-.5)*q;fx.passo(dtJ);rd.render(cena,cam)}
  const luzes=[];

  function passo(dt){S.rel+=dt;maos();ritmo(dt);const parado=S.estado==='pausa',dj=parado?0:dt*S.ritmo;S.t+=dj;if(avisoT<1e9&&(avisoT-=dt)<0&&!$('aviso').hidden)$('aviso').hidden=true;
    if(S.estado==='voo'&&dj)voo(dj);cen.passo(dj,FASES[S.fase].v*vChao);desenha(dt,dj);som?.passo()}
  let ant=0,lento=0;function quadro(a){requestAnimationFrame(quadro);const dt=Math.min(.05,(a-ant)/1000||.016);const cru=a-ant;ant=a;if(cru>26&&cru<200)lento++;else lento=Math.max(0,lento-.5);if(lento>70&&dpr>.9){dpr=Math.max(.85,dpr*.8);lento=0;medir()}if(!document.hidden&&!J.manual)passo(dt)}
  const J={S,P,solta,apanha,pil,cam:cam2,passo,especial,comecaFase,vemChefe,fere,decola,rd,cen,manual:false,get chefe(){return chefe},get LX(){return LX}};
  tomFase();requestAnimationFrame(quadro);return J;
}
