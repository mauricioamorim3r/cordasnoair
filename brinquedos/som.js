// Sons gerados na hora, sem arquivos.
export function criarSom(ctx){const M=ctx.createGain();M.gain.value=.7;const C=ctx.createDynamicsCompressor();M.connect(C).connect(ctx.destination);
  const R=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),d=R.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const nota=(f0,f1,dur,g=.2,tipo='sine',em=0,filtro=0)=>{const t=ctx.currentTime+em,o=ctx.createOscillator(),a=ctx.createGain();o.type=tipo;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(g,t+Math.min(.02,dur*.2));a.gain.setValueAtTime(g,t+dur*.6);a.gain.exponentialRampToValueAtTime(.0001,t+dur);let s=o;if(filtro){const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=filtro;f.Q.value=1.2;s=o.connect(f)}s.connect(a).connect(M);o.start(t);o.stop(t+dur+.02)};
  const chiado=(f,dur,g=.2,q=1,em=0,tipo='bandpass')=>{const t=ctx.currentTime+em,n=ctx.createBufferSource(),b=ctx.createBiquadFilter(),a=ctx.createGain();n.buffer=R;n.loop=true;b.type=tipo;b.frequency.value=f;b.Q.value=q;a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0001,t+dur);n.connect(b).connect(a).connect(M);n.start(t,Math.random());n.stop(t+dur+.02)};
  // motor contínuo do brinquedo selecionado
  const mo=ctx.createOscillator(),mf=ctx.createBiquadFilter(),mg=ctx.createGain();mo.type='sawtooth';mo.frequency.value=50;mf.type='lowpass';mf.frequency.value=300;mg.gain.value=0;mo.connect(mf).connect(mg).connect(M);mo.start();
  let rabisco=null;
  const voz={
    carro(){nota(440,438,.16,.12,'square',0,900);nota(554,552,.16,.10,'square',0,1100);nota(440,438,.3,.12,'square',.22,900);nota(554,552,.3,.10,'square',.22,1100)},
    caminhonete(){nota(60,190,.5,.3,'sawtooth',0,300);nota(190,70,.4,.25,'sawtooth',.5,260)},onibus(){nota(233,231,.5,.16,'square',0,600);nota(294,292,.5,.12,'square',0,700)},
    trem(){for(const f of[523,659,784]){nota(f,f*1.01,.55,.07,'triangle');nota(f,f*.94,.8,.07,'triangle',.62)}chiado(2500,.5,.06);chiado(2500,.8,.06,1,.62)},
    aviao(){nota(180,420,.9,.12,'sawtooth',0,700)},helicoptero(){for(let i=0;i<8;i++)chiado(190,.07,.4,2,i*.08)},disco(){for(let i=0;i<6;i++)nota(500+i*90,900+i*90,.13,.08,'sine',i*.11)},barco(){nota(147,145,.9,.2,'square',0,380)},
    boneco(){nota(300,760,.22,.14,'triangle')},neve(){nota(240,520,.25,.14,'sine')},urso(){nota(150,95,.45,.3,'sawtooth',0,420)},
    cachorro(){for(const e of[0,.24]){nota(460,190,.13,.32,'sawtooth',e,800);chiado(900,.07,.12,1,e)}},gato(){nota(520,860,.25,.13,'sawtooth',0,1300);nota(860,430,.42,.13,'sawtooth',.24,1100)},coelho(){nota(700,1100,.08,.08);nota(800,1250,.08,.08,'sine',.12)},
    cavalo(){for(let i=0;i<9;i++)nota(900-i*55,760-i*50,.075,.13,'sawtooth',i*.07,1200)},pato(){for(const e of[0,.2,.4])nota(330,240,.13,.26,'sawtooth',e,1050)},bola(){nota(190,420,.14,.2)},caixa(){for(let i=0;i<5;i++)nota(300+i*110,520+i*150,.1,.12,'triangle',i*.045);nota(180,700,.4,.12,'sine',.1)},outro(){nota(320,900,.18,.12,'triangle');nota(900,500,.2,.12,'triangle',.17)}};
  return{mestre:M,
    voz(t){(voz[t]||voz.outro)()},
    nascer(){[523,659,784,1047,1319].forEach((f,i)=>nota(f,f*1.002,.35,.07,'triangle',i*.085));chiado(5200,.9,.025,.6)},
    batida(v,peso=1){const g=Math.min(.5,v*.22);nota(150/peso+40,50,.12,g);chiado(700,.06,g*.6)},
    queda(){nota(900,160,.5,.09,'sine')},toque(){nota(880,1175,.07,.07,'triangle')},lapis(on){on?(nota(660,665,.06,.08,'triangle'),nota(990,995,.09,.08,'triangle',.07)):(nota(700,695,.06,.07,'triangle'),nota(440,436,.1,.07,'triangle',.07))},apaga(){nota(500,140,.2,.1,'triangle');chiado(1200,.15,.08)},
    riscar(v){if(!rabisco){const n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),a=ctx.createGain();n.buffer=R;n.loop=true;f.type='bandpass';f.frequency.value=2600;f.Q.value=1.4;a.gain.value=0;n.connect(f).connect(a).connect(M);n.start();rabisco={f,a}}rabisco.a.gain.setTargetAtTime(Math.min(.07,v*.07),ctx.currentTime,.03);rabisco.f.frequency.setTargetAtTime(2000+v*900,ctx.currentTime,.05)},
    motor(tipo,v){const t=ctx.currentTime,r={carro:[52,150],caminhonete:[34,110],onibus:[38,90],trem:[30,60],aviao:[95,190],helicoptero:[60,90],disco:[210,330],barco:[40,60]}[tipo];mg.gain.setTargetAtTime(r?.018+Math.min(.075,Math.abs(v)*.1):0,t,.08);if(r){mo.frequency.setTargetAtTime(r[0]+(r[1]-r[0])*Math.min(1.4,Math.abs(v)),t,.09);mf.frequency.setTargetAtTime(220+500*Math.min(1,Math.abs(v)),t,.1)}}}}
