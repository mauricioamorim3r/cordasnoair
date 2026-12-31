// O que a página enxerga: mãos, recorte da pessoa e relevo do lugar. Tudo é calculado no aparelho.
import {Filtro,forma} from '../brinquedos/maos.js';
import {Camera as Base,dobrados} from '../caca/maos.js';
import {Camera as Larga} from '../aquario/maos.js';
const MP='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14',PESSOA='https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter_landscape/float16/latest/selfie_segmenter_landscape.tflite';
const lim=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),meio=(l,L)=>{let x=0,y=0;for(const i of L){x+=l[i][0];y+=l[i][1]}return[x/L.length,y/L.length]};

// Por mão: pontos no espaço da tela, palma c, tamanho, direção dos dedos e gesto (aberta, punho ou aponta)
export class Leitor{
  constructor(){this.m=[]}
  passo(res,t,razao,M){const novas=(res?.landmarks||[]).map((l,i)=>{const W=res.worldLandmarks?.[i],p=l.map(q=>M.daCamera(M.espelho?1-q.x:q.x,q.y)),D=(a,b)=>Math.hypot(p[a][0]-p[b][0],p[a][1]-p[b][1]);
      const L=W?Math.hypot(W[9].x-W[0].x,W[9].y-W[0].y,W[9].z-W[0].z)||.09:1;return{p,W,tam:Math.max(D(0,9),D(5,17)*1.4),d:dobrados(l,W,razao),f:forma(l,W,razao),fuga:W?lim((W[9].z-W[0].z)/L,-1,1):0,c:meio(p,[0,5,9,13,17])}}).filter(m=>m.tam>.05);
    for(const v of this.m)v.uso=false;for(const n of novas){let v=null,dm=n.tam*1.8+.12;for(const o of this.m){const d=Math.hypot(o.c[0]-n.c[0],o.c[1]-n.c[1]);if(!o.uso&&d<dm){dm=d;v=o}}
      if(!v){v={id:Math.random(),fi:new Filtro(2.4,2.8),gesto:'',cand:'',nc:0,desde:t,troca:t,v:[0,0],cresc:0,tam:n.tam,tl:n.tam,t:t-.033};this.m.push(v)}
      v.uso=true;const dt=Math.max(.008,t-v.t);v.visto=v.t=t;const p=v.fi.passo(n.p,t,n.tam).map(q=>[q[0],q[1]]),c=meio(p,[0,5,9,13,17]);
      if(v.c){v.v[0]+=((c[0]-v.c[0])/dt-v.v[0])*.4;v.v[1]+=((c[1]-v.c[1])/dt-v.v[1])*.4}v.p=p;v.c=c;v.tam+=(n.tam-v.tam)*.45;v.fuga=n.fuga;
      // mão empurrada para a câmera cresce depressa na imagem
      const ta=v.tl;v.tl+=(n.tam-v.tl)*Math.min(1,dt*9);v.cresc=(n.tam-ta)/ta;
      const g=n.d>=4||n.d===3&&(v.gesto==='punho'||!n.f.aponta)?'punho':n.d>=2&&n.f.aponta?'aponta':n.d<=1?'aberta':v.gesto||'aberta';
      if(g===v.gesto)v.nc=0;else if(g===v.cand){if(++v.nc>=2||!v.gesto){v.antes=v.gesto;v.gesto=g;v.nc=0;v.troca=t}}else{v.cand=g;v.nc=1}
      const a=p[0],b=v.gesto==='aberta'?meio(p,[8,12,16]):v.gesto==='aponta'?p[8]:p[9],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,k=Math.min(1,dt*14);if(!v.dir)v.dir=[dx/l,dy/l];v.dir[0]+=(dx/l-v.dir[0])*k;v.dir[1]+=(dy/l-v.dir[1])*k;const m=Math.hypot(...v.dir)||1;v.dir=[v.dir[0]/m,v.dir[1]/m]}
    return this.vivas(t)}
  vivas(t){this.m=this.m.filter(v=>t-v.visto<.28);return this.m.filter(v=>v.gesto)}
}

export class Olhos extends Larga{
  constructor(vid,M){super(vid);this.M=M;this.pes=null;this.rel=null;this.cv=document.createElement('canvas');this.cx=this.cv.getContext('2d',{willReadFrequently:true});this.pv=document.createElement('canvas');this.px=this.pv.getContext('2d',{willReadFrequently:true});this.nq=0;this.estProf='';this.tProf=-9}
  async abrir(id=''){await super.abrir(id);const f=this.fluxo?.getVideoTracks()[0];try{await f?.applyConstraints({width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30}})}catch(e){/* a câmera fica no tamanho que abriu */}this.esquece()}
  esquece(){this.pes=null;this.relv=this.visto=this.pesP=null;this.tProf=-9;this.nProf=0;if(this.M)this.M.temMasc=this.M.temProf=false}
  async rastrear(){await Base.prototype.rastrear.call(this);this.recorte()}
  // o recorte da pessoa entra depois, sem segurar a abertura
  async recorte(){if(!this.sg)try{const X=await import(MP+'/vision_bundle.mjs'),fs=await X.FilesetResolver.forVisionTasks(MP+'/wasm');this.sg=await X.ImageSegmenter.createFromOptions(fs,{baseOptions:{modelAssetPath:PESSOA,delegate:'GPU'},runningMode:'VIDEO',outputCategoryMask:false,outputConfidenceMasks:true})}catch(e){this.sg=null;console.warn('sem recorte da pessoa',e)}}
  // recorte da pessoa: um quadro sim, outro não
  recorta(){const v=this.vid;if(!this.sg||v.readyState<2||(this.nq++&1))return;const w=256,h=144,c=this.cv;if(c.width!==w){c.width=w;c.height=h}this.cx.drawImage(v,0,0,w,h);this.ts=Math.max((this.ts||0)+1,performance.now());
    try{this.sg.segmentForVideo(c,this.ts,r=>{const k=r.confidenceMasks?.[r.confidenceMasks.length-1];if(!k)return;const a=k.getAsFloat32Array(),W=k.width,H=k.height;if(!this.pes||this.pes.d.length!==a.length)this.pes={w:W,h:H,d:new Uint8Array(a.length)};const d=this.pes.d;for(let i=0;i<a.length;i++)d[i]=d[i]*.35+a[i]*165.75;this.M.mascara(W,H,d);r.close?.()})}catch(e){if(++this.errSg>6)this.sg=null}}
  // relevo: caro, então é medido poucas vezes; a sala não muda de lugar
  relevo(t,fonte){if(this.estProf==='falhou'||this.ocup||t-this.tProf<(this.nProf<3?.6:5))return;const v=fonte||this.vid,vw=v.videoWidth||v.naturalWidth,vh=v.videoHeight||v.naturalHeight;if(!vw)return;
    if(!this.wk){this.wk=new Worker(new URL('../brinquedos/olho3d.js',import.meta.url),{type:'module'});this.estProf='baixando';this.wk.onerror=()=>{this.estProf='falhou';this.ocup=false};this.wk.onmessage=({data:d})=>{if(d.carga!==undefined){this.carga=d.carga;return}if(d.pronto){this.estProf='pronto';return}this.ocup=false;if(d.erro){this.estProf='falhou';return}if(d.id===this.idP)this.guarda(d.m)}}
    const r=vw/vh,w=Math.round((r>1?294:210)/14)*14,h=Math.max(112,Math.round(w/r/14)*14);this.pv.width=w;this.pv.height=h;this.px.drawImage(v,0,0,w,h);const px=this.px.getImageData(0,0,w,h).data;this.ocup=true;this.tProf=t;const q=this.pes&&!fonte?this.pes:null;this.pesP=q&&{w:q.w,h:q.h,d:q.d.slice()};this.idP=(this.idP||0)+1;this.wk.postMessage({id:this.idP,w,h,px},[px.buffer])}
  // o corpo se mexe e o relevo é medido de vez em quando: guarda só a sala, com o fundo já visto (ou o vizinho) atrás da pessoa
  guarda(m){const g=this.pesP,W=m.w,H=m.h,nv=!this.visto||this.visto.length!==W*H;if(nv){this.visto=new Uint8Array(W*H);this.relv=null}const vis=this.visto,gente=i=>{if(!g)return false;const x=i%W,y=i/W|0,a=x/W*g.w|0,b=y/H*g.h|0;for(let j=-4;j<=4;j+=2)for(let k=-4;k<=4;k+=2){const c=lim(a+k,0,g.w-1),e=lim(b+j,0,g.h-1);if(g.d[e*g.w+c]>60)return true}return false};
    const s=Float32Array.from(m.d).sort(),a=s[s.length*.02|0],b=s[s.length*.985|0]||a+1,d=new Uint8Array(m.d.length),v=this.relv,k=v&&v.d.length===d.length?.5:1;const f=new Uint8Array(d.length);for(let i=0;i<d.length;i++){if(gente(i)){f[i]=vis[i]?0:1;if(vis[i])d[i]=v.d[i];continue}const x=lim((m.d[i]-a)/(b-a))*255;d[i]=k<1&&vis[i]?v.d[i]*(1-k)+x*k:x;vis[i]=1}
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const o=y*W;if(!f[o+x])continue;let e=x;while(e<W&&f[o+e])e++;const p=x?d[o+x-1]:e<W?d[o+e]:90,q=e<W?d[o+e]:p;for(let i=x;i<e;i++){d[o+i]=p+(q-p)*(i-x+1)/(e-x+1);f[o+i]=0}}
    this.relv={w:m.w,h:m.h,d};this.nProf=(this.nProf||0)+1;this.M.profundidade(m.w,m.h,d)}
  amostra(o,x,y){if(!o)return null;const[u,v]=this.M.paraCamera(x,y),i=lim(Math.round(u*o.w-.5),0,o.w-1),j=lim(Math.round(v*o.h-.5),0,o.h-1);return o.d[j*o.w+i]/255}
  pessoa(x,y){return this.amostra(this.pes,x,y)??0}
  perto(x,y){return this.amostra(this.relv,x,y)}
  // para onde o poder vai: segue os dedos, afunda na sala e para na primeira superfície
  mira(o,dir,fuga=0){const A=this.M.A,plano=Math.sqrt(Math.max(.12,1-fuga*fuga)),alc=.72*plano+.10;let x=o[0],y=o[1];const p0=Math.max(this.perto(x,y)??.7,.62),q=.02;
    for(let s=q;s<2.2;s+=q){x=o[0]+dir[0]*s;y=o[1]+dir[1]*s;if(x<-.05||x>A+.05||y<-.05||y>1.05)return{x,y,s,bate:false,prof:-1};if(s<.10)continue;if(this.pessoa(x,y)>.35)continue;const d=this.perto(x,y);if(d===null){if(s>=alc)return{x,y,s,bate:true,prof:-1};continue}if(p0-(p0/alc)*.92*s<=d&&s>.14)return{x,y,s,bate:true,prof:d}}
    return{x,y,s:2.2,bate:false,prof:-1}}
}
