// Todo o som é sintetizado na hora. Funciona também com OfflineAudioContext.
export function criarSom(ctx,destino){
  const sr=ctx.sampleRate;
  const mestre=ctx.createGain();mestre.gain.value=.8;
  const comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.knee.value=10;comp.ratio.value=5;comp.attack.value=.004;comp.release.value=.3;
  const teto=ctx.createWaveShaper(),cv=new Float32Array(1025);for(let i=0;i<1025;i++){const x=i/512-1;cv[i]=Math.tanh(x*1.25)*.86}teto.curve=cv;
  mestre.connect(comp).connect(teto).connect(destino);
  const ruido=(()=>{const b=ctx.createBuffer(1,sr*4,sr),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b})();
  const eco=ctx.createConvolver();{const n=sr*4|0,b=ctx.createBuffer(2,n,sr);for(let c=0;c<2;c++){const d=b.getChannelData(c);let y=0;for(let i=0;i<n;i++){const k=i/n;y+=((Math.random()*2-1)-y)*(.55-.45*k);d[i]=y*Math.pow(1-k,2.6)}}eco.buffer=b}
  const eg=ctx.createGain();eg.gain.value=.55;eco.connect(eg).connect(mestre);

  function cadeia(volume,reverb,x=0){const g=ctx.createGain();g.gain.value=volume;const p=ctx.createStereoPanner();p.pan.value=x;g.connect(p);p.connect(mestre);const s=ctx.createGain();s.gain.value=reverb;p.connect(s).connect(eco);return{g,p}}
  // envelope: [[segundos, valor], ...] a partir de t0
  function env(par,t0,pts){par.cancelScheduledValues(t0);par.setValueAtTime(pts[0][1],t0+pts[0][0]);for(let i=1;i<pts.length;i++)par.linearRampToValueAtTime(pts[i][1],t0+pts[i][0])}
  function osc(tipo,f,t0,dur,sai,pts,lista){const o=ctx.createOscillator(),g=ctx.createGain();o.type=tipo;o.frequency.setValueAtTime(f,t0);g.gain.value=0;env(g.gain,t0,pts);o.connect(g).connect(sai);o.start(t0);o.stop(t0+dur);lista.push(o);return o}
  function sopro(t0,dur,sai,pts,filtro,lista){const s=ctx.createBufferSource();s.buffer=ruido;s.loop=true;const f=ctx.createBiquadFilter();f.type=filtro.tipo;f.Q.value=filtro.q||.7;f.frequency.setValueAtTime(filtro.f[0][1],t0);for(let i=1;i<filtro.f.length;i++)f.frequency.exponentialRampToValueAtTime(filtro.f[i][1],t0+filtro.f[i][0]);const g=ctx.createGain();g.gain.value=0;env(g.gain,t0,pts);s.connect(f).connect(g).connect(sai);s.start(t0,Math.random()*3);s.stop(t0+dur);lista.push(s)}
  function sino(f,t,vol,sai,lista,dur=3){[[1,1],[2.01,.35],[3.02,.16],[4.9,.07]].forEach(([m,v])=>osc('sine',f*m,t,dur,sai,[[0,0],[.008,vol*v],[dur*.25,vol*v*.3],[dur,0]],lista))}

  function bigBang(t0,sai,L){
    // 0,0 a 0,6 s: o ar é sugado para um ponto
    sopro(t0,.6,sai,[[0,0],[.5,.42],[.56,0]],{tipo:'bandpass',q:1.4,f:[[0,220],[.55,4200]]},L);
    osc('sine',70,t0,.58,sai,[[0,0],[.5,.3],[.56,0]],L).frequency.exponentialRampToValueAtTime(420,t0+.55);
    // 0,6 s: explosão, com médios fortes para soar também em alto-falante de celular
    const b=t0+.6;
    osc('sine',125,b,5,sai,[[0,0],[.006,1],[.7,.62],[4.9,0]],L).frequency.exponentialRampToValueAtTime(27,b+2.6);
    osc('triangle',250,b,2.4,sai,[[0,0],[.005,.5],[2.3,0]],L).frequency.exponentialRampToValueAtTime(48,b+1.1);
    sopro(b,4.4,sai,[[0,0],[.004,.95],[.35,.5],[4.3,0]],{tipo:'lowpass',q:.6,f:[[0,11000],[.5,1900],[4,110]]},L);
    sopro(b,1.2,sai,[[0,0],[.003,.4],[1.1,0]],{tipo:'bandpass',q:.8,f:[[0,2600],[1,300]]},L);
    // 1 a 10 s: a galáxia gira ao redor da cabeça, cada vez mais rápido
    const gira=ctx.createStereoPanner(),gg=ctx.createGain();gg.connect(gira).connect(sai);L.nos.push(gira);
    let fase=0;for(let i=0;i<=94;i++){const s=i*.1,v=.28+Math.pow(s/9.4,2.6)*2.9;fase+=v*.1*Math.PI*2;gira.pan.linearRampToValueAtTime(Math.sin(fase)*.85,b+.01+s)}
    sopro(b+.6,8.8,gg,[[0,0],[2,.2],[6,.3],[8.3,.62],[8.75,0]],{tipo:'bandpass',q:1.1,f:[[0,170],[4,420],[7,900],[8.6,3400]]},L);
    sopro(b+.6,8.8,gg,[[0,0],[2,.34],[7,.4],[8.7,0]],{tipo:'lowpass',q:.8,f:[[0,90],[8.6,210]]},L);
    // acorde aberto que clareia conforme a matéria se organiza
    const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.Q.value=2;lp.frequency.setValueAtTime(180,b);lp.frequency.exponentialRampToValueAtTime(700,b+5);lp.frequency.exponentialRampToValueAtTime(3200,b+9.3);lp.connect(sai);
    [73.42,110,146.83,220,293.66].forEach((f,i)=>[-5,5].forEach(c=>{const o=osc('sawtooth',f,b+.8,8.7,lp,[[0,0],[3+i*.5,.052],[8.2,.085],[8.65,0]],L);o.detune.value=c}));
    // estrelas nascendo
    const esc=[587.33,659.26,880,987.77,1174.66,1318.5,1760,1975.5];
    for(let i=0;i<34;i++){const s=1.6+Math.pow(Math.random(),.75)*7;const p=ctx.createStereoPanner();p.pan.value=Math.random()*1.8-.9;p.connect(sai);sino(esc[Math.random()*esc.length|0]*(Math.random()<.3?2:1),b+s,.035+Math.random()*.03,p,L,1.6)}
    // colapso: subida até a ignição
    osc('sine',110,b+6,3.2,sai,[[0,0],[2.6,.2],[3.1,0]],L).frequency.exponentialRampToValueAtTime(880,b+9.1);
    // 10 s: ignição e repouso em ré maior
    const f=t0+9.72;
    osc('sine',92,f,2.6,sai,[[0,0],[.01,.62],[2.5,0]],L).frequency.exponentialRampToValueAtTime(55,f+.8);
    sopro(f,2.2,sai,[[0,0],[.02,.24],[2.1,0]],{tipo:'lowpass',f:[[0,5200],[2,300]]},L);
    [146.83,220,293.66,369.99,440,587.33].forEach((n,i)=>{sino(n,f+.02*i,.13,sai,L,4.6);osc('triangle',n,f,5,sai,[[0,0],[.5,.045],[4.9,0]],L)});
  }
  const curto={
    lua(t,s,L){[293.66,440,554.37,659.26].forEach((n,i)=>sino(n*2,t+.5+i*.85,.10,s,L,3.4));sopro(t,4.6,s,[[0,0],[1.5,.12],[4.5,0]],{tipo:'bandpass',q:3,f:[[0,500],[4.4,1500]]},L);for(let i=0;i<9;i++)sopro(t+.6+i*.36+Math.random()*.1,.2,s,[[0,0],[.004,.3-.02*i],[.18,0]],{tipo:'lowpass',f:[[0,700],[.15,120]]},L);sino(146.83,t+4.4,.24,s,L,4)},
    planeta(t,s,L){sopro(t,5,s,[[0,0],[2.6,.32],[4.4,.3],[5,0]],{tipo:'bandpass',q:.9,f:[[0,160],[2.5,620],[4.8,320]]},L);[110,164.81,220,329.63,415.3].forEach((n,i)=>osc('triangle',n,t+.3*i,6.2-.3*i,s,[[0,0],[2.2,.085],[4.4,.09],[6.1-.3*i,0]],L));sino(659.26,t+4.4,.14,s,L,4);sino(110,t+4.4,.28,s,L,4)},
    estrela(t,s,L){[587.33,739.99,880,1108.7,1318.5,1760,2217.5].forEach((n,i)=>sino(n,t+.3+i*.52-i*i*.015,.07+.012*i,s,L,2.4));osc('sine',220,t,4.5,s,[[0,0],[4,.18],[4.45,0]],L).frequency.exponentialRampToValueAtTime(1760,t+4.4);sopro(t+4.4,1.8,s,[[0,0],[.01,.34],[1.7,0]],{tipo:'highpass',f:[[0,1500],[1.6,6000]]},L);[293.66,587.33,880,1174.66].forEach(n=>sino(n,t+4.42,.15,s,L,4))},
    buraco(t,s,L){osc('sawtooth',880,t,4.6,s,[[0,0],[.6,.07],[4.2,.12],[4.5,0]],L).frequency.exponentialRampToValueAtTime(36,t+4.3);osc('sine',330,t,4.6,s,[[0,0],[1,.25],[4.3,.4],[4.5,0]],L).frequency.exponentialRampToValueAtTime(30,t+4.3);sopro(t,4.5,s,[[0,0],[4.2,.55],[4.4,0]],{tipo:'bandpass',q:1.6,f:[[0,3800],[4.3,90]]},L);
      osc('sine',88,t+4.45,4.2,s,[[0,0],[.01,.95],[4.1,0]],L).frequency.exponentialRampToValueAtTime(24,t+6.5);osc('triangle',146,t+4.45,3,s,[[0,0],[.01,.34],[2.9,0]],L).frequency.exponentialRampToValueAtTime(55,t+6);sopro(t+4.45,3,s,[[0,0],[.01,.5],[2.9,0]],{tipo:'lowpass',f:[[0,1600],[2.6,70]]},L)}
  };
  // som contínuo e baixo de cada astro enquanto ele existe
  const zumbido={
    sol(s,L,t){[73.42,110,146.83,220].forEach((f,i)=>{const o=ctx.createOscillator(),g=ctx.createGain(),l=ctx.createOscillator(),lg=ctx.createGain();o.type='triangle';o.frequency.value=f*(1+i*.0012);g.gain.value=[.26,.17,.10,.045][i];l.frequency.value=.11+.07*i;lg.gain.value=g.gain.value*.45;l.connect(lg).connect(g.gain);o.connect(g).connect(s);o.start(t);l.start(t);L.push(o,l)})},
    lua(s,L,t){[293.66,440].forEach((f,i)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=f+i*.4;g.gain.value=.045;o.connect(g).connect(s);o.start(t);L.push(o)})},
    planeta(s,L,t){const n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),l=ctx.createOscillator(),lg=ctx.createGain(),g=ctx.createGain();n.buffer=ruido;n.loop=true;f.type='bandpass';f.frequency.value=420;f.Q.value=2.2;l.frequency.value=.13;lg.gain.value=180;l.connect(lg).connect(f.frequency);g.gain.value=.26;n.connect(f).connect(g).connect(s);n.start(t);l.start(t);L.push(n,l)},
    estrela(s,L,t){const o=ctx.createOscillator(),g=ctx.createGain(),l=ctx.createOscillator(),lg=ctx.createGain();o.frequency.value=880;g.gain.value=.035;l.frequency.value=2.1;lg.gain.value=.03;l.connect(lg).connect(g.gain);o.connect(g).connect(s);o.start(t);l.start(t);L.push(o,l)},
    buraco(s,L,t){[36.7,55.4,110.6].forEach((f,i)=>{const o=ctx.createOscillator(),g=ctx.createGain(),l=ctx.createOscillator(),lg=ctx.createGain();o.type=i?'triangle':'sine';o.frequency.value=f;g.gain.value=[.45,.22,.08][i];l.frequency.value=.31+i*.13;lg.gain.value=g.gain.value*.5;l.connect(lg).connect(g.gain);o.connect(g).connect(s);o.start(t);l.start(t);L.push(o,l)})}
  };
  function apagar(c,L,seg){const n=ctx.currentTime;c.g.gain.cancelScheduledValues(n);c.g.gain.setTargetAtTime(0,n,seg/4);L.forEach(o=>{try{o.stop(n+seg)}catch(e){}});setTimeout(()=>c.p.disconnect(),(seg+4.5)*1000)}
  return{mestre,
    nascer(tipo,t0=ctx.currentTime+.02,x=0){const c=cadeia(tipo==='sol'?.62:.7,.5,x*.5),L=[];L.nos=[];tipo==='sol'?bigBang(t0,c.g,L):curto[tipo](t0,c.g,L);return{parar:()=>apagar(c,L,.5)}},
    manter(tipo,t0=ctx.currentTime,x=0){const c=cadeia(0,.25,x),L=[];zumbido[tipo](c.g,L,t0);c.g.gain.setValueAtTime(0,t0);c.g.gain.linearRampToValueAtTime(.2,t0+2.5);return{mover:v=>c.p.pan.setTargetAtTime(v,ctx.currentTime,.1),parar:()=>apagar(c,L,1)}},
    largar(x=0){const c=cadeia(.5,.8,x),L=[],t=ctx.currentTime+.01;sino(440,t,.16,c.g,L,1.8);sino(659.26,t+.09,.12,c.g,L,2)},
    escolher(){const c=cadeia(.4,.3),L=[];sino(880,ctx.currentTime+.01,.12,c.g,L,.7)},
    engolir(x=0){const c=cadeia(.8,.5,x),L=[],t=ctx.currentTime+.01;osc('sine',700,t,1.7,c.g,[[0,0],[.2,.3],[1.4,.5],[1.65,0]],L).frequency.exponentialRampToValueAtTime(28,t+1.4);sopro(t,1.6,c.g,[[0,0],[1.2,.4],[1.5,0]],{tipo:'bandpass',q:2,f:[[0,3000],[1.4,80]]},L)}
  };
}
