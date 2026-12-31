// Sons dos poderes, sintetizados amostra por amostra. Nenhum arquivo de áudio.
const TAU=Math.PI*2,R=Math.random,W=()=>R()*2-1,lim=(x,a,b)=>Math.min(b,Math.max(a,x));
class Filtro2{constructor(){this.a=this.b=0}p(x,f,q,sr){const g=2*Math.sin(Math.PI*Math.min(f,sr*.16)/sr);this.b+=g*this.a;this.h=x-this.b-this.a/q;this.a+=g*this.h;return this} get lp(){return this.b}get bp(){return this.a}get hp(){return this.h}}
const lento=(fr,sr)=>{let v=0,a=0;const k=1-Math.exp(-TAU*fr/sr),g=Math.sqrt(1/k);return()=>{a+=(W()-a)*k;v+=(a-v)*k;return v*g*1.2}};
const marrom=()=>{let b=0;return()=>{b=(b+.02*W())/1.02;return b*3.5}};
// soma um tinido: parciais que morrem
function tine(d,i,sr,f,razoes,amp,dur){razoes.forEach((r,k)=>{const w=TAU*f*r/sr,fa=R()*TAU,g=amp/(1+k*.55),q=Math.exp(-1/(sr*dur/(1+k*.45))),n=Math.min(d.length-i,sr*dur*5|0);let e=g;for(let j=0;j<n;j++){d[i+j]+=Math.sin(fa+w*j)*e*Math.min(1,j/22);e*=q}})}
function estalo(d,i,sr,f,amp,dur){const F=new Filtro2,n=Math.min(d.length-i,sr*dur*6|0),q=Math.exp(-1/(sr*dur));let e=amp;for(let j=0;j<n;j++){d[i+j]+=F.p(W()*e,f,2.2,sr).bp;e*=q}}
const chuva=(d,sr,porSeg,fn)=>{let i=0;for(;;){i+=-Math.log(1-R())*sr/porSeg;if(i>=d.length-10)return;fn(i|0)}};
const VIDRO=[1,2.32,4.25,5.6],SINO=[1,1.47,2.09,2.56,3.39,4.07,5.2];

export const LACOS={
  raio(d,sr){const H=new Filtro2,g=lento(9,sr),g2=lento(2,sr);let f=0;for(let i=0;i<d.length;i++){const t=i/sr;f=(f+(118+g2()*3)/sr)%1;const p=Math.exp(-f*26)-Math.exp(-((f+.5)%1)*30)*.7,a=Math.max(0,.45+g()*.8);d[i]=H.p(p*a+W()*.16*a*a,900,.9,sr).hp*.55+Math.sin(TAU*59*t)*.10+Math.tanh(Math.sin(TAU*118*t)*2)*.05}
    chuva(d,sr,85,i=>estalo(d,i,sr,1500+R()*5200,Math.pow(R(),3)*3.2+.15,.0006+R()*.004))},
  laser(d,sr){const B=new Filtro2,C=new Filtro2,v=lento(3,sr);let a=0,b=0,c=0,m=0;for(let i=0;i<d.length;i++){const t=i/sr;a=(a+82.4/sr)%1;b=(b+82.9/sr)%1;c=(c+164.1/sr)%1;m+=TAU*(1180+v()*30+Math.sin(TAU*31*t)*190)/sr;const s=Math.tanh((a+b+c*.7-1.35)*2.4),r=Math.sin(m)*(.55+.45*Math.sin(TAU*82.4*t));d[i]=B.p(s,1500+v()*200,1.1,sr).lp*.42+r*.17+C.p(W(),5200,2,sr).bp*.12+Math.sin(TAU*41.2*t)*.16}},
  fogo(d,sr){const L=new Filtro2,M=new Filtro2,b=marrom(),f1=lento(7,sr),f2=lento(13,sr),f3=lento(1.4,sr);for(let i=0;i<d.length;i++){const a=Math.pow(lim(.62+f1()*.5+f3()*.25,0,1.6),2),c=Math.pow(lim(.5+f2()*.55,0,1.5),2);d[i]=L.p(b(),240+a*260,.8,sr).lp*a*1.35+M.p(W(),620+c*420,.8,sr).bp*c*.17}
    chuva(d,sr,15,i=>estalo(d,i,sr,900+R()*3400,Math.pow(R(),2)*2.4,.001+R()*.007))},
  gelo(d,sr){const H=new Filtro2,B=new Filtro2,a=lento(2,sr),b=lento(.8,sr);for(let i=0;i<d.length;i++){const k=lim(.6+a()*.4,0,1.4);d[i]=H.p(W(),5600,.8,sr).hp*.055*k+B.p(W(),2900+b()*700,9,sr).bp*.035}
    chuva(d,sr,15,i=>tine(d,i,sr,1900+R()*3600,VIDRO,.03+R()*R()*.10,.03+R()*.16));chuva(d,sr,2.2,i=>{const f=700+R()*1300,n=5+R()*16|0;let j=i;for(let k=0;k<n;k++){j+=sr*(.002+R()*.011)*(1+k*.10)|0;if(j<d.length-9)estalo(d,j,sr,f*(1+k*.03),1.3*R()+.3,.0016)}})},
  vento(d,sr){const A=new Filtro2,B=new Filtro2,L=new Filtro2,b=marrom(),T=d.length/sr,on=(k,f)=>Math.sin(TAU*k*f+k*1.7);for(let i=0;i<d.length;i++){const f=i/d.length,w=W(),x=on(2,f)*.5+on(5,f)*.3+on(11,f)*.2,y=on(3,f)*.5+on(7,f)*.35+on(13,f)*.2;d[i]=A.p(w,430*Math.pow(2,x*1.1),11,sr).bp*.115*(1+x*.6)+B.p(w,1150*Math.pow(2,y*.8),16,sr).bp*.055*(1+y*.8)+L.p(b(),260,.7,sr).lp*.75*(1+x*.35)}},
  metal(d,sr){const M=lento(1.2,sr);const P=[311,523,831,1247,1719,2310].map(f=>({f,a:lento(1.1,sr),p:R()*9}));for(let i=0;i<d.length;i++){const t=i/sr,h=.6*Math.sin(TAU*49*t)+.4*Math.sin(TAU*49.6*t)+.8*Math.sin(TAU*98.3*t);let s=Math.tanh(h*1.3)*.085*(1+M()*.2);for(const q of P)s+=Math.sin(TAU*q.f*t+q.p+Math.sin(TAU*5.1*t)*.6)*Math.max(0,q.a())*.105;d[i]=s}
    chuva(d,sr,8,i=>tine(d,i,sr,700+R()*1900,SINO,.02+R()*R()*.09,.03+R()*.12))},
  telecinese(d,sr){const F1=new Filtro2,F2=new Filtro2,F3=new Filtro2,l=lento(.9,sr);let a=0,b=0,c=0;const T=d.length;for(let i=0;i<T;i++){const t=i/sr,f=i/T,on=Math.sin(TAU*3*f),vib=1+.006*Math.sin(TAU*5.2*t);a=(a+110*vib/sr)%1;b=(b+164.8*vib/sr)%1;c=(c+116.5/vib/sr)%1;const s=a+b*.7+c*.8-1.25+W()*.12,re=Math.pow((f*4)%1,3);d[i]=(F1.p(s,520+on*170,7,sr).bp+F2.p(s,1080+on*260,9,sr).bp*.6)*.24*(.55+re)+Math.sin(TAU*38*t)*.11*(1+.35*Math.sin(TAU*2.7*t))+Math.sin(TAU*57.3*t)*.07+F3.p(W(),240+l()*50,2,sr).bp*.10}}};
export const GOLPES={
  raio:[3.2,(d,sr)=>{const L=new Filtro2,H=new Filtro2,b=marrom(),g=lento(6,sr);const cr=[0,.018,.045,.09,.15].map(x=>[(x+R()*.02)*sr|0,.5+R()*.6]);cr[0]=[0,1.3];for(let i=0;i<d.length;i++){const t=i/sr;let c=0;for(const[q,k]of cr)if(i>=q)c+=k*Math.exp(-(i-q)/sr*70);d[i]=H.p(W()*c,700,.8,sr).hp*1.1+L.p(W()*.5+b()*1.2,2600*Math.exp(-t*3.2)+95,.8,sr).lp*Math.exp(-t*1.35)*(1+g()*.55)*1.3+Math.sin(TAU*(44-t*4)*t)*Math.exp(-t*2.2)*.8}}],
  laser:[1.1,(d,sr)=>{let f=0,s=0;const L=new Filtro2;for(let i=0;i<d.length;i++){const t=i/sr;f+=TAU*(2900*Math.exp(-t*8)+72)/sr;s+=TAU*(2920*Math.exp(-t*7.6)+110)/sr;d[i]=Math.tanh((Math.sin(f)+Math.sin(s)*.7)*2.2)*Math.exp(-t*4)*.62+L.p(W(),4200*Math.exp(-t*5)+100,.8,sr).lp*Math.exp(-t*6)*.8}}],
  fogo:[2.2,(d,sr)=>{const L=new Filtro2,b=marrom(),g=lento(16,sr);for(let i=0;i<d.length;i++){const t=i/sr,e=Math.min(1,t/.05)*Math.exp(-t*2.1);d[i]=L.p(W()*.55+b(),(180+2300*Math.exp(-Math.pow((t-.10)*5,2))),.8,sr).lp*e*(1+g()*.5)*1.35+Math.sin(TAU*(34*t+5*(1-Math.exp(-t*9))))*Math.exp(-t*3.6)*.9}}],
  gelo:[2.2,(d,sr)=>{const H=new Filtro2;for(let i=0;i<d.length;i++){const t=i/sr;d[i]=H.p(W(),3600,.8,sr).hp*(Math.exp(-t*34)*.8+Math.exp(-t*5)*.13)+Math.sin(TAU*(70*t+3*(1-Math.exp(-t*30))))*Math.exp(-t*13)*.8}for(let k=0;k<95;k++)tine(d,Math.pow(R(),2.3)*1.2*sr|0,sr,1500+R()*5200,VIDRO,.02+R()*.12,.02+R()*.17)}],
  vento:[2.4,(d,sr)=>{const A=new Filtro2,L=new Filtro2,b=marrom();for(let i=0;i<d.length;i++){const t=i/sr,e=Math.pow(Math.sin(Math.PI*Math.min(1,t/2.4)),1.6)*Math.exp(-t*.9)*2.2;d[i]=A.p(W(),260+1500*Math.exp(-Math.pow((t-.42)*2.7,2)),2.2,sr).bp*e*.42+L.p(b(),320,.8,sr).lp*e*.9}}],
  metal:[2.4,(d,sr)=>{for(const[f,a]of[[196,.42],[311,.30],[467,.20]])tine(d,0,sr,f,SINO,a,.5);for(let i=0;i<sr*.09;i++)d[i]+=W()*Math.exp(-i/sr*90)*.8;chuva(d.subarray(0,sr*.8|0),sr,26,i=>tine(d,i,sr,700+R()*2100,SINO,.04+R()*.09,.05))}],
  telecinese:[2.6,(d,sr)=>{const L=new Filtro2,b=marrom();for(let i=0;i<d.length;i++){const t=i/sr;d[i]=L.p(b()+W()*.3,130+1500*Math.exp(-t*7),.8,sr).lp*Math.exp(-t*2.6)*1.5+Math.sin(TAU*(31*t+4*(1-Math.exp(-t*12))))*Math.exp(-t*4)*1.1}for(let k=0;k<130;k++){const x=Math.pow(R(),1.5)*1.9;estalo(d,x*sr|0,sr,180+R()*1500,(2.4*R()+.3)*Math.exp(-x),.003+R()*.012)}}],
  tinir:[.8,(d,sr)=>{tine(d,0,sr,980,SINO,.34,.09);for(let i=0;i<sr*.01;i++)d[i]+=W()*Math.exp(-i/sr*500)*.5}],
  caco:[.7,(d,sr)=>{tine(d,0,sr,2700,VIDRO,.30,.05);estalo(d,0,sr,3800,2.4,.004)}],
  pedra:[.6,(d,sr)=>{estalo(d,0,sr,340,5,.02);estalo(d,sr*.03|0,sr,900,2.4,.008);estalo(d,sr*.07|0,sr,600,1.6,.01)}],
  lente:[1.4,(d,sr)=>{const L=new Filtro2;for(let i=0;i<d.length;i++){const t=i/sr;d[i]=L.p(W(),3000*Math.exp(-t*20)+60,.8,sr).lp*Math.exp(-t*9)*1.5+Math.sin(TAU*52*t)*Math.exp(-t*8)*.8}for(let k=0;k<26;k++)tine(d,R()*R()*.4*sr|0,sr,2100+R()*4200,VIDRO,.04+R()*.10,.04)}],
  escolhe:[.5,(d,sr)=>{for(let i=0;i<d.length;i++){const t=i/sr;d[i]=Math.sin(TAU*(220*t+16*t*t*10))*Math.sin(Math.PI*Math.min(1,t/.5))*.25}}]};
// mede só acima de uns 200 Hz: é o que alto-falante de notebook e celular toca
const nivel=(d,alvo,pico=.95)=>{let s=0,m=0,g=0;for(const x of d){g+=(x-g)*.026;s+=(x-g)*(x-g);m=Math.max(m,Math.abs(x))}const k=Math.min(alvo/Math.sqrt(s/d.length||1),pico/(m||1)*1.6);for(let i=0;i<d.length;i++)d[i]=Math.tanh(d[i]*k)};
export function geraLaco(n,sr,seg=6){const N=sr*seg|0,X=sr*.35|0,t=new Float32Array(N+X);LACOS[n](t,sr);const d=t.slice(0,N);for(let i=0;i<X;i++){const k=i/X;d[i]=t[i]*Math.sqrt(k)+t[N+i]*Math.sqrt(1-k)}nivel(d,.12);return d}
export function geraGolpe(n,sr){const[s,f]=GOLPES[n],d=new Float32Array(sr*s|0);f(d,sr);const X=sr*.06|0;for(let i=0;i<X;i++)d[d.length-1-i]*=i/X;let m=0;for(const x of d)m=Math.max(m,Math.abs(x));for(let i=0;i<d.length;i++)d[i]=Math.tanh(d[i]/m*1.5)*.95;return d}

// raio e gelo são feitos de estalos: precisam de mais ganho para soar tão altos quanto os outros
const NIVEL={raio:1.7,gelo:1.7,vento:.85};
export async function criarSom(ctx,aoAndar){
  const sr=ctx.sampleRate,buf=d=>{const b=ctx.createBuffer(1,d.length,sr);b.copyToChannel(d,0);return b},folga=()=>new Promise(r=>setTimeout(r));
  const L={},G={},nl=Object.keys(LACOS),ng=Object.keys(GOLPES);let n=0;for(const k of nl){L[k]=buf(geraLaco(k,sr));aoAndar?.(++n/(nl.length+ng.length));await folga()}for(const k of ng){G[k]=[buf(geraGolpe(k,sr))];if(GOLPES[k][0]>1.5)G[k].push(buf(geraGolpe(k,sr)));aoAndar?.(++n/(nl.length+ng.length));await folga()}
  const mestre=ctx.createGain(),comp=ctx.createDynamicsCompressor(),seco=ctx.createGain(),sala=ctx.createConvolver(),env=ctx.createGain();comp.threshold.value=-12;comp.ratio.value=8;comp.attack.value=.002;comp.release.value=.22;env.gain.value=.34;
  {const N=sr*2.1|0,b=ctx.createBuffer(2,N,sr);for(let c=0;c<2;c++){const d=b.getChannelData(c);let l=0;for(let i=0;i<N;i++){const t=i/sr,k=Math.exp(-t*2.9);l+=(W()-l)*(.75*Math.exp(-t*2)+.08);d[i]=l*k*Math.min(1,t/.012)}for(let k=0;k<9;k++)d[(.007+R()*.06)*sr|0]+=(R()-.5)*1.4}sala.buffer=b}
  seco.connect(mestre);seco.connect(env).connect(sala).connect(mestre);mestre.connect(comp).connect(ctx.destination);
  const vozes={},ult={};
  function voz(p,i){const k=p+i;if(vozes[k])return vozes[k];const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),q=ctx.createStereoPanner();s.buffer=L[p];s.loop=true;f.type='lowpass';f.frequency.value=900;g.gain.value=0;s.connect(f).connect(g).connect(q).connect(seco);s.start(0,R()*4);return vozes[k]={s,f,g,q,k:0}}
  return{ctx,saida:mestre,
    // força contínua de um poder numa das mãos (0 a 1,3)
    canal(p,i,k,pan=0,tom=1){const t=ctx.currentTime;if(k<.01&&!vozes[p+i])return;const v=voz(p,i);v.usado=t;v.g.gain.setTargetAtTime(k*.85*(NIVEL[p]||1),t,k>v.k?.05:.16);v.f.frequency.setTargetAtTime(700+15000*Math.min(1,k*k*1.1),t,.08);v.s.playbackRate.setTargetAtTime(tom,t,.09);v.q.pan.setTargetAtTime(lim(pan,-.85,.85),t,.06);v.k=k},
    golpe(n,vol=1,pan=0,tom=1){const t=ctx.currentTime;if(ctx.state!=='running'||t-(ult[n]??-9)<(n.length===5&&n!=='laser'&&n!=='vento'&&n!=='lente'?.045:.09))return;ult[n]=t;const s=ctx.createBufferSource(),g=ctx.createGain(),q=ctx.createStereoPanner();s.buffer=G[n][R()*G[n].length|0];s.playbackRate.value=tom*(.94+R()*.12);g.gain.value=vol;q.pan.value=lim(pan,-.85,.85);s.connect(g).connect(q).connect(seco);s.start()},
    cala(){const t=ctx.currentTime;for(const k in vozes){const v=vozes[k];if(v.k>0){v.g.gain.setTargetAtTime(0,t,.12);v.k=0}else if(t-v.usado>4){try{v.s.stop()}catch(e){}v.q.disconnect();delete vozes[k]}}},
    volume(l){mestre.gain.setTargetAtTime(l?1:0,ctx.currentTime,.05)}}}
