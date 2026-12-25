// Música e efeitos do Caça no ar, sintetizados na hora. As melodias são próprias.
const hz=m=>440*Math.pow(2,(m-69)/12);
// Cada tema: tom, andamento, acordes (raiz, menor?) por compasso e melodia em semicolcheias [passo, nota, duração] a cada 4 compassos
const TEMAS=[
  {bpm:150,ac:[[40,1],[36,0],[43,0],[38,0],[40,1],[36,0],[38,0],[40,1]],mel:[[0,76,3],[3,79,3],[6,83,6],[12,81,2],[14,79,2],[16,79,3],[19,76,3],[22,72,8],[32,74,3],[35,79,3],[38,83,6],[44,86,4],[48,85,3],[51,81,3],[54,78,8]]},
  {bpm:146,ac:[[43,1],[43,1],[39,0],[41,0],[43,1],[46,0],[39,0],[38,0]],mel:[[0,67,2],[3,70,2],[6,74,5],[12,72,2],[14,70,2],[16,67,3],[19,70,3],[22,75,8],[32,74,2],[35,72,2],[38,70,2],[40,72,4],[45,69,3],[48,70,3],[51,74,3],[54,66,8]]},
  {bpm:142,ac:[[36,0],[36,0],[34,0],[34,0],[41,0],[41,0],[36,0],[43,0]],mel:[[0,72,2],[2,76,2],[4,79,4],[10,82,2],[12,79,3],[16,77,2],[18,74,2],[20,70,4],[26,74,2],[28,77,3],[32,77,2],[34,81,2],[36,84,4],[42,81,2],[44,77,3],[48,79,2],[50,76,2],[52,74,2],[54,72,8]]},
  {bpm:138,ac:[[45,1],[45,1],[41,0],[43,0],[45,1],[38,1],[41,0],[40,0]],mel:[[0,69,2],[3,72,2],[6,76,2],[8,74,4],[13,72,3],[16,69,2],[19,72,2],[22,77,8],[32,76,2],[35,74,2],[38,72,2],[40,74,4],[45,71,3],[48,67,3],[51,71,3],[54,74,8]]},
  {bpm:158,ac:[[38,1],[41,0],[36,0],[43,1],[38,1],[34,0],[36,0],[45,0]],mel:[[0,74,2],[2,77,2],[4,81,6],[11,79,2],[13,77,3],[16,77,3],[19,81,3],[22,84,6],[28,82,4],[32,79,3],[35,76,3],[38,72,6],[44,74,4],[48,74,3],[51,79,3],[54,82,8]]},
  {bpm:168,ac:[[40,1],[40,1],[41,0],[41,0],[43,1],[43,1],[41,0],[39,0]],mel:[[0,76,1],[2,76,1],[4,77,1],[6,76,1],[8,71,4],[16,76,1],[18,76,1],[20,79,1],[22,77,1],[24,72,4],[32,79,1],[34,79,1],[36,82,1],[38,79,1],[40,74,4],[48,77,2],[50,76,2],[52,75,2],[54,74,8]]}];
export function criarSom(ctx,destino){
  const sr=ctx.sampleRate,mestre=ctx.createGain();mestre.gain.value=.75;const comp=ctx.createDynamicsCompressor();comp.threshold.value=-16;comp.ratio.value=6;comp.attack.value=.003;comp.release.value=.2;mestre.connect(comp).connect(destino);
  const mus=ctx.createGain(),fx=ctx.createGain();mus.gain.value=.3;fx.gain.value=.8;mus.connect(mestre);fx.connect(mestre);
  const ruido=ctx.createBuffer(1,sr*2,sr);{const d=ruido.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  const env=(p,t,a,v,d)=>{p.setValueAtTime(.0001,t);p.linearRampToValueAtTime(v,t+a);p.exponentialRampToValueAtTime(.0001,t+a+d)};
  function osc(tipo,f0,f1,t,d,v,sai=fx,a=.004){const o=ctx.createOscillator(),g=ctx.createGain();o.type=tipo;o.frequency.setValueAtTime(f0,t);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(f1,t+d);env(g.gain,t,a,v,d);o.connect(g).connect(sai);o.start(t);o.stop(t+a+d+.02)}
  function sopro(tipo,f0,f1,q,t,d,v,sai=fx,a=.003){const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=ruido;s.loop=true;f.type=tipo;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+d);env(g.gain,t,a,v,d);s.connect(f).connect(g).connect(sai);s.start(t,Math.random());s.stop(t+a+d+.02)}
  const ja={};const pode=(k,s)=>{const t=ctx.currentTime;if(ctx.state!=='running'||t-(ja[k]??-9)<s)return 0;ja[k]=t;return t+.005};
  // sequenciador
  let tema=null,passo=0,quando=0;
  function nota(T,s,t){const d=60/T.bpm/4,c=s/16|0,[raiz,men]=T.ac[c%8],k=s%16,vira=c%8===7;
    if(k%4===0)osc('sine',150,42,t,.16,.9,mus);if(k===4||k===12||vira&&k>12){sopro('highpass',1800,900,.6,t,.13,.5,mus);osc('triangle',210,120,t,.08,.4,mus)}if(k%2===0)sopro('highpass',8000,7000,.5,t,k%4===2?.07:.025,.2,mus);
    osc('sawtooth',hz(raiz+(k%4===3?12:0)),hz(raiz+(k%4===3?12:0)),t,d*1.1,.26,mus);
    const arp=[0,men?3:4,7,12][(k*3+(k>>2))%4];osc('square',hz(raiz+24+arp),hz(raiz+24+arp),t,d*.8,.055,mus);
    if(k===0)for(const n of[0,men?3:4,7])osc('sawtooth',hz(raiz+24+n),hz(raiz+24+n),t,d*15,.045,mus,.05);
    const r=s%64;for(const[p,n,l]of T.mel)if(p===r&&(s<64||s>=64)){osc('square',hz(n),hz(n),t,l*d*1.15,.12,mus,.008);osc('sawtooth',hz(n)*1.006,hz(n)*1.006,t,l*d*1.15,.09,mus,.012)}}
  return{
    musica(i){tema=i==null?null:TEMAS[i];passo=0;quando=ctx.currentTime+.08},
    passo(){if(!tema||ctx.state!=='running')return;if(quando<ctx.currentTime-.3)quando=ctx.currentTime+.05;const d=60/tema.bpm/4;while(quando<ctx.currentTime+.18){nota(tema,passo,quando);passo=(passo+1)%128;quando+=d}},
    baixo(k){mus.gain.setTargetAtTime(k?.09:.3,ctx.currentTime,.15)},
    tiro(){const t=pode('tiro',.085);if(t){osc('square',1300,320,t,.05,.045);sopro('bandpass',3200,1200,1,t,.04,.07)}},
    acerta(){const t=pode('acerta',.06);if(t)sopro('bandpass',5200,2600,3,t,.03,.1)},
    boom(g=1){const t=pode('boom'+(g>1.5),.05);if(!t)return;sopro('lowpass',2600/g+700,70,.7,t,.28+.3*g,Math.min(.95,.38+.22*g));osc('sine',150,30,t,.22+.25*g,Math.min(.9,.32*g));if(g>1.5)sopro('lowpass',900,50,.7,t+.16,1.2,.6)},
    item(){const t=pode('item',.05);if(t)[72,79,84].forEach((n,i)=>osc('square',hz(n),hz(n),t+i*.055,.12,.1))},
    medalha(){const t=pode('med',.04);if(t){osc('sine',hz(88),hz(88),t,.08,.16);osc('sine',hz(93),hz(93),t+.06,.2,.16)}},
    especial(){const t=pode('esp',.2);if(!t)return;sopro('bandpass',300,5200,1.2,t,.5,.5,fx,.05);osc('sawtooth',90,700,t,.4,.2);sopro('lowpass',4000,60,.6,t+.35,1.3,.95);osc('sine',120,26,t+.35,1.1,.8)},
    alerta(){const t=pode('alerta',.5);if(t)for(let i=0;i<4;i++){osc('sawtooth',440,620,t+i*.5,.22,.14);osc('sawtooth',620,440,t+i*.5+.24,.2,.14)}},
    toma(){const t=pode('toma',.3);if(!t)return;osc('sawtooth',600,50,t,.7,.3);sopro('lowpass',5000,80,.7,t,.9,.9)},
    escolhe(){const t=pode('esc',.05);if(t)osc('square',hz(76),hz(76),t,.05,.1)},
    decola(){const t=pode('dec',.3);if(t){sopro('bandpass',200,3600,.8,t,1.5,.6,fx,.7);osc('sawtooth',60,240,t,1.6,.16,fx,.5)}},
    vitoria(){const t=pode('vit',1);if(t)[[0,67],[.14,72],[.28,76],[.42,79],[.7,76],[.84,84]].forEach(([q,n],i)=>{osc('square',hz(n),hz(n),t+q,i===5?.9:.16,.13);osc('sawtooth',hz(n-12),hz(n-12),t+q,i===5?.9:.16,.1)})},
    volume(l){mestre.gain.setTargetAtTime(l?.75:0,ctx.currentTime,.05)}
  }}
