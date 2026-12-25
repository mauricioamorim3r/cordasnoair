// A mão pilota: a palma leva o avião; fechar a mão (qualquer uma das duas) dispara o especial.
import {Filtro,OSSOS} from '../brinquedos/maos.js';
export {OSSOS};
const MP='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const MODELO='https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const lim=(x,a,b)=>Math.min(b,Math.max(a,x));
export const ALCANCE={curto:[.36,.30],medio:[.50,.42],longo:[.66,.58]}; // parte da imagem que cobre a tela toda

// quantos dos 4 dedos estão dobrados. mundo: pontos em metros, que não mudam com o ângulo da mão
export function dobrados(lm,mundo,razao){const I=(a,b)=>Math.hypot((lm[a].x-lm[b].x)*razao,lm[a].y-lm[b].y),M=mundo?(a,b)=>Math.hypot(mundo[a].x-mundo[b].x,mundo[a].y-mundo[b].y,mundo[a].z-mundo[b].z):I;
  // a imagem só confirma quando a medida em metros fica em dúvida: dedo apontado para a câmera também parece curto nela
  return[8,12,16,20].filter(t=>{const m=M(0,t)/M(0,t-2);return m<1.06||m<1.25&&I(0,t)/I(0,t-2)<1}).length}
// centro da palma: não anda quando os dedos fecham
const centro=lm=>{let x=0,y=0;for(const i of[0,5,9,13,17]){x+=lm[i].x;y+=lm[i].y}return[x/5,y/5]};

class Punho{constructor(){this.fechada=false;this.n=0;this.pronta=0}
  passo(d,t){const quer=d>=4||d===3&&this.fechada;if(quer!==this.fechada){if(++this.n>=2){this.fechada=quer;this.n=0;if(quer){const ok=this.pronta&&t-this.pronta>.15;this.pronta=0;return ok}}}else this.n=0;if(!this.fechada&&d<=1&&!this.pronta)this.pronta=t;return false}}

export class Piloto{
  constructor(){this.alcance='medio';this.meio=[.5,.5];this.zera()}
  zera(){this.p=null;this.visto=-9;this.punhos=[new Punho,new Punho];this.filtro=new Filtro(2.2,2.6);this.maos=[];this.v=[0,0];this.x=this.y=.5;this.desde=null}
  // a mão em repouso põe o avião no terço de baixo da tela, com mais curso para cima
  centrar(){if(this.p)this.base=[...this.p];const b=this.base||[.5,.6],[ax,ay]=ALCANCE[this.alcance],q=(v,a)=>lim(v,.04+a/2,.96-a/2);this.meio=[q(b[0],ax),q(b[1]-ay*.22,ay)]}
  // res: resposta do rastreador; razao: largura/altura do vídeo; t em segundos. Devolve true quando uma mão acaba de fechar
  passo(res,t,razao,espelho=true){const L=(res?.landmarks||[]).map((lm,i)=>{const p=lm.map(q=>({x:espelho?1-q.x:q.x,y:q.y,z:q.z})),c=centro(p);return{lm:p,c,tam:Math.hypot((p[0].x-p[9].x)*razao,p[0].y-p[9].y),d:dobrados(lm,res.worldLandmarks?.[i],razao)}}).filter(m=>m.tam>.045);
    this.maos=L;if(!L.length){if(t-this.visto>.5){this.p=null;this.desde=null;this.punhos=[new Punho,new Punho]}return false}
    // quem pilota é a mão mais perto de onde ela estava; na primeira vez, a maior
    L.sort(this.p?(a,b)=>Math.hypot(a.c[0]-this.p[0],a.c[1]-this.p[1])-Math.hypot(b.c[0]-this.p[0],b.c[1]-this.p[1]):(a,b)=>b.tam-a.tam);
    if(!this.p){this.filtro=new Filtro(2.2,2.6);this.desde=t}
    const m=L[0],dt=Math.max(.008,t-this.visto),q=this.filtro.passo([[m.c[0]*razao,m.c[1]]],t,m.tam)[0],n=[q[0]/razao,q[1]];
    if(this.p&&dt<.3)for(const i of[0,1])this.v[i]+=((n[i]-this.p[i])/dt-this.v[i])*.5;else this.v=[0,0];
    this.p=n;this.visto=t;const[ax,ay]=ALCANCE[this.alcance],ad=.035; // adianta 35 ms para compensar o atraso da câmera
    this.x=lim((n[0]+this.v[0]*ad-this.meio[0])/ax+.5,0,1);this.y=lim((n[1]+this.v[1]*ad-this.meio[1])/ay+.5,0,1);
    let f=this.punhos[0].passo(m.d,t);if(L[1])f=this.punhos[1].passo(L[1].d,t)||f;else this.punhos[1]=new Punho;return f}
  some(t){return t-this.visto}
}

// Câmera e rastreador
export class Camera{
  constructor(vid){this.vid=vid;this.frente=true;this.hl=null;this.estado='';this.ultimo=-1;this.rel=0;this.falhas=0;this.ms=0}
  async abrir(){this.fluxo?.getTracks().forEach(t=>t.stop());this.fluxo=await navigator.mediaDevices.getUserMedia({video:{facingMode:this.frente?'user':'environment',width:{ideal:640},height:{ideal:480},frameRate:{ideal:30}},audio:false});this.vid.srcObject=this.fluxo;await this.vid.play();const f=this.fluxo.getVideoTracks()[0].getSettings().facingMode;if(f)this.frente=f!=='environment'}
  async rastrear(){if(this.hl)return;const M=await import(MP+'/vision_bundle.mjs'),fs=await M.FilesetResolver.forVisionTasks(MP+'/wasm');this.cria=d=>M.HandLandmarker.createFromOptions(fs,{baseOptions:{modelAssetPath:MODELO,delegate:d},runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.5,minHandPresenceConfidence:.5,minTrackingConfidence:.5});
    try{this.hl=await this.cria('GPU')}catch(e){this.hl=await this.cria('CPU')}}
  get razao(){return(this.vid.videoWidth||4)/(this.vid.videoHeight||3)}
  // só trabalha quando há quadro novo; undefined = nada novo
  ler(){const v=this.vid;if(!this.hl||v.readyState<2||v.currentTime===this.ultimo)return;this.ultimo=v.currentTime;this.rel=Math.max(this.rel+1,performance.now());
    try{const a=performance.now(),r=this.hl.detectForVideo(v,this.rel);this.ms+=(performance.now()-a-this.ms)*.1;this.falhas=0;return r}
    catch(e){if(++this.falhas<=5)return;const c=this.cria;this.cria=null;this.hl=null;if(!c)this.estado='falhou';else c('CPU').then(h=>{this.hl=h;this.falhas=0}).catch(()=>{this.estado='falhou'})}}
  fechar(){this.fluxo?.getTracks().forEach(t=>t.stop());this.fluxo=null;this.vid.srcObject=null}
}
