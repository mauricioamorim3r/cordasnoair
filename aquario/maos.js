// Lê as mãos e o rosto pela câmera. A imagem fica no aparelho.
import {Filtro} from '../brinquedos/maos.js';
import {Camera as Base,dobrados} from '../caca/maos.js';
const MP='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14',ROSTO='https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite';
const lim=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const meio=(lm,L)=>{let x=0,y=0;for(const i of L){x+=lm[i].x;y+=lm[i].y}return[x/L.length,y/L.length]};

export class Maos{ // devolve, por mão: x,y na tela (0..1), vel em telas/s, gesto e calma (0..1)
  constructor(){this.m=[]}
  passo(res,t,razao,espelho=true){const novas=(res?.landmarks||[]).map((l,i)=>{const lm=l.map(q=>({x:espelho?1-q.x:q.x,y:q.y})),tam=Math.hypot((lm[0].x-lm[9].x)*razao,lm[0].y-lm[9].y),d=dobrados(l,res.worldLandmarks?.[i],razao);return{lm,tam,d,pal:meio(lm,[0,5,9,13,17]),pin:Math.hypot((lm[4].x-lm[8].x)*razao,lm[4].y-lm[8].y)/Math.max(tam,.01)}}).filter(m=>m.tam>.05);
    const velhas=this.m;this.m=[];for(const n of novas){let v=null,dm=.35;for(const o of velhas){const d=Math.hypot(o.pal[0]-n.pal[0],o.pal[1]-n.pal[1]);if(!o.uso&&d<dm){dm=d;v=o}}if(v)v.uso=true;
      const o=v||{id:Math.random(),f:new Filtro(1.6,2.2),gesto:'aberta',cand:'',nc:0,calma:0,vel:0,desde:t};o.uso=false;const dt=Math.max(.008,t-(o.t||t-.03));o.t=t;o.pal=n.pal;o.lm=n.lm;
      // pinça tem folga para não abrir sozinha; o gesto só troca depois de dois quadros iguais
      const pinca=n.pin<(o.gesto==='pinca'?.42:.27)&&n.d<4,ponta=n.lm[8],dedo=Math.hypot((n.lm[8].x-n.lm[5].x)*razao,n.lm[8].y-n.lm[5].y)/n.tam;const g=n.d>=4||n.d===3&&dedo<.5&&!pinca?'punho':pinca?'pinca':n.d>=2&&dedo>.55?'aponta':'aberta';
      if(g===o.gesto)o.nc=0;else if(g===o.cand){if(++o.nc>=2){o.gesto=g;o.nc=0;o.troca=t}}else{o.cand=g;o.nc=1}
      const p=o.gesto==='pinca'?[(n.lm[4].x+n.lm[8].x)/2,(n.lm[4].y+n.lm[8].y)/2]:o.gesto==='aponta'?[ponta.x,ponta.y]:n.pal;const e=[lim((p[0]-.5)*1.32+.5),lim((p[1]-.5)*1.4+.5)],q=o.f.passo([[e[0]*razao,e[1]]],t,n.tam)[0],nx=q[0]/razao,ny=q[1];
      if(o.x!==undefined&&t-(o.troca??-9)>.3){const w=Math.hypot(nx-o.x,ny-o.y)/dt;o.vel+=(w-o.vel)*.35}o.x=nx;o.y=ny;o.calma=lim(o.calma+(o.vel<.22?dt*.9:-dt*2.5));this.m.push(o)}
    return this.m}
}
export class Camera extends Base{
  // id: câmera escolhida; vazio = a do navegador. Pede imagem larga no computador, que não corta os lados da webcam
  async abrir(id='',largo=true){this.fechar();const n=this.pedido,quer={width:{ideal:largo?960:640},height:{ideal:largo?540:480},frameRate:{ideal:30}},pede=v=>navigator.mediaDevices.getUserMedia({video:{...quer,...v},audio:false});
    let f;try{f=await pede(id?{deviceId:{exact:id}}:{facingMode:'user'})}catch(x){if(!id||x.name!=='OverconstrainedError'&&x.name!=='NotFoundError')throw x;f=await pede({facingMode:'user'})}
    const cancelado=()=>{if(n!==this.pedido){f.getTracks().forEach(t=>t.stop());throw Object.assign(new Error,{name:'Cancelada'})}};cancelado();
    this.fluxo=f;this.vid.srcObject=f;const trilha=f.getVideoTracks()[0],s=trilha.getSettings();this.frente=s.facingMode!=='environment';this.id=s.deviceId||'';trilha.onended=()=>{if(this.fluxo===f)this.aoCair?.()};
    // câmera presa em outro programa às vezes abre e nunca manda imagem
    let tm;const ok=await Promise.race([this.vid.play().then(()=>true,()=>false),new Promise(r=>tm=setTimeout(r,8000,false))]);clearTimeout(tm);cancelado();if(!ok){this.fechar();throw Object.assign(new Error,{name:'SemImagem'})}
    this.ultimo=-1;this.falhas=0;this.rosto={x:.5,y:.5,tam:0,t:-9}}
  get viva(){return this.fluxo?.getVideoTracks()[0]?.readyState==='live'}
  fechar(){this.pedido=(this.pedido||0)+1;super.fechar()}
  async rastrear(){await super.rastrear();if(this.fd)return;try{const M=await import(MP+'/vision_bundle.mjs'),fs=await M.FilesetResolver.forVisionTasks(MP+'/wasm');this.fd=await M.FaceDetector.createFromOptions(fs,{baseOptions:{modelAssetPath:ROSTO,delegate:'GPU'},runningMode:'VIDEO',minDetectionConfidence:.5})}catch(e){this.fd=null}} // sem rosto, só perde a perspectiva
  olhar(t){const v=this.vid;if(!this.fd||v.readyState<2||(this.nr=(this.nr||0)+1)%3)return this.rosto;this.rf=Math.max((this.rf||0)+1,performance.now());try{const d=this.fd.detectForVideo(v,this.rf).detections.sort((a,b)=>b.boundingBox.width-a.boundingBox.width)[0];if(d){const b=d.boundingBox,x=(b.originX+b.width/2)/v.videoWidth;Object.assign(this.rosto,{x:this.frente?1-x:x,y:(b.originY+b.height*.45)/v.videoHeight,tam:b.width/v.videoWidth,t})}}catch(e){if(++this.falhas>8)this.fd=null}return this.rosto}
}
