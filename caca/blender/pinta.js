// Pintura dos aviões vista de cima: cor e relevo, projetados sobre o modelo no Blender. Uso: node pinta.js pasta-de-saida
const {chromium}=require('playwright'),fs=require('fs'),out=process.argv[2]||'tex';
function noNavegador(nome){
const S=3.4,N=3072,TAU=Math.PI*2,mk=()=>{const c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');x.translate(N/2,N/2);x.scale(N/S,-N/S);x.lineJoin=x.lineCap='round';return x};
const C=mk(),B=mk();B.fillStyle='#808080';B.fillRect(-S/2,-S/2,S,S);
const semente=s=>()=>(s=(s*16807)%2147483647)/2147483647;
const cam=(x,ps)=>{x.beginPath();ps.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p))};
const esp=ps=>[ps,ps.map(p=>[-p[0],p[1]])];
const poli=(ps,c)=>{cam(C,ps);C.closePath();C.fillStyle=c;C.fill()};
const poli2=(ps,c)=>esp(ps).forEach(q=>poli(q,c));
const linha=(ps,l=.0075,a=.62)=>{cam(C,ps);C.strokeStyle=`rgba(12,18,24,${a})`;C.lineWidth=l;C.stroke();cam(B,ps);B.strokeStyle='#202020';B.lineWidth=l*1.3;B.stroke();
  C.save();C.translate(.006,-.006);cam(C,ps);C.strokeStyle='rgba(255,255,255,.16)';C.lineWidth=l*.8;C.stroke();C.restore()};
const linha2=(ps,l,a)=>esp(ps).forEach(q=>linha(q,l,a));
const rebites=(a,b,n)=>{for(const[p,q]of[[a,b],[[-a[0],a[1]],[-b[0],b[1]]]])for(let i=0;i<=n;i++){const x=p[0]+(q[0]-p[0])*i/n,y=p[1]+(q[1]-p[1])*i/n;C.fillStyle='rgba(12,18,24,.4)';C.beginPath();C.arc(x,y,.0042,0,TAU);C.fill();B.fillStyle='#b8b8b8';B.beginPath();B.arc(x,y,.006,0,TAU);B.fill()}};
const caixa=(x,y,l,a,c)=>{for(const s of[1,-1]){if(c){C.fillStyle=c;C.fillRect(s*x-l/2,y-a/2,l,a)}linha([[s*x-l/2,y-a/2],[s*x+l/2,y-a/2],[s*x+l/2,y+a/2],[s*x-l/2,y+a/2],[s*x-l/2,y-a/2]],.006)}};
const camufla=(cor,ms,sem)=>{const R=semente(sem);C.fillStyle=cor;for(const[cx,cy,r,al=1.5,g=0]of ms){const k=9,f=Array.from({length:k},()=>r*(.7+R()*.55));C.beginPath();for(let j=0;j<=k*8;j++){const a=j/(k*8)*TAU,q=j/8,u=f[Math.floor(q)%k],v=f[(Math.floor(q)+1)%k],w=(1-Math.cos((q%1)*Math.PI))/2,d=u+(v-u)*w,X=Math.cos(a)*d*al,Y=Math.sin(a)*d;C.lineTo(cx+X*Math.cos(g)-Y*Math.sin(g),cy+X*Math.sin(g)+Y*Math.cos(g))}C.fill()}};
const uso=(sem,n=900)=>{const R=semente(sem);for(let i=0;i<n;i++){C.fillStyle=`rgba(${R()<.55?'10,14,18':'255,255,255'},${R()*.055})`;C.fillRect((R()-.5)*S,(R()-.5)*S,.006+R()*.02,.04+R()*.28)}
  for(let i=0;i<120;i++){const x=(R()-.5)*S,y=(R()-.5)*S,r=.05+R()*.22,g=C.createRadialGradient(x,y,0,x,y,r),k=R()<.5?'10,16,22':'235,240,245';g.addColorStop(0,`rgba(${k},.09)`);g.addColorStop(1,`rgba(${k},0)`);C.fillStyle=g;C.fillRect(x-r,y-r,2*r,2*r)}};
const fuligem=(x,y0,y1,l,a=.55)=>{const g=C.createLinearGradient(0,y0,0,y1);g.addColorStop(0,'rgba(16,14,13,0)');g.addColorStop(1,`rgba(16,14,13,${a})`);C.fillStyle=g;C.fillRect(x-l,y1,2*l,y0-y1)};
const cocar=(cx,cy,r)=>{const x=C;x.save();x.translate(cx,cy);const P=(i,e=1)=>{const a=Math.PI/2-i*Math.PI/5,q=(i%2?r*.42:r)*e;return[Math.cos(a)*q,Math.sin(a)*q]};
  x.beginPath();for(let i=0;i<10;i++)x.lineTo(...P(i));x.closePath();x.strokeStyle='#fff';x.lineWidth=r*.17;x.lineJoin='miter';x.stroke();x.lineJoin='round';
  for(let i=0;i<10;i++){x.beginPath();x.moveTo(0,0);x.lineTo(...P(i));x.lineTo(...P(i+1));x.closePath();x.fillStyle=i%2?'#ffd400':'#009a44';x.fill()}
  x.beginPath();x.arc(0,0,r*.43,0,TAU);x.fillStyle='#fff';x.fill();x.beginPath();x.arc(0,0,r*.35,0,TAU);x.fillStyle='#14369c';x.fill();
  x.fillStyle='#fff';for(const[a,b]of[[0,.2],[0,-.21],[-.14,.02],[.14,.04],[.05,-.06]]){x.beginPath();x.arc(a*r,b*r,r*.04,0,TAU);x.fill()}x.restore()};
const letras=(t,x,y,h,c,rot=0)=>{C.save();C.translate(x,y);C.rotate(rot);C.scale(1,-1);C.fillStyle=c;C.font=`700 ${h}px "DejaVu Sans Condensed",sans-serif`;C.textAlign='center';C.textBaseline='middle';C.save();C.scale(.01,.01);C.font=`700 ${h*100}px "DejaVu Sans Condensed",sans-serif`;C.fillText(t,0,0);C.restore();C.restore()};
const faixa=(y,l)=>{C.fillStyle='#009a44';C.fillRect(-l,y,l*2,.055);C.fillStyle='#ffd400';C.fillRect(-l,y-.055,l*2,.055)};
const fundo=c=>{C.fillStyle=c;C.fillRect(-S/2,-S/2,S,S)};
({
gripen(){fundo('#a9b5bf');camufla('#7d8b99',[[.62,-.55,.27,1.5,.6],[-.42,-.28,.25,1.5,-.5],[-.75,-.86,.16,1.8,0],[.14,.98,.15,1,.4],[-.1,.45,.17,1.2,.2],[.16,-.98,.2,1.1,1],[.5,.38,.12,1.6,.2],[-.1,-.62,.13,1.3,.8],[0,1.36,.12,1,0]],77);uso(5);
  // asa: bordo de ataque, elevons, emendas
  poli2([[.24,.4],[.42,.05],[.87,-.72],[.84,-.75],[.4,-.0],[.24,.3]],'#c3ccd3');linha2([[.27,.2],[.41,-.03],[.83,-.76]]);
  poli2([[.22,-.92],[.55,-.885],[.55,-1.05],[.22,-1.09]],'rgba(70,84,98,.35)');poli2([[.57,-.883],[.86,-.855],[.88,-1.0],[.57,-1.045]],'rgba(70,84,98,.35)');
  linha2([[.2,-.92],[.87,-.855]],.012,.8);linha2([[.56,-.88],[.56,-1.06]],.012,.8);linha2([[.3,-.2],[.62,-.52],[.86,-.8]]);linha2([[.29,-.55],[.78,-.62]]);linha2([[.45,-.12],[.45,-.9]]);linha2([[.66,-.4],[.66,-.87]]);
  rebites([.31,-.23],[.84,-.79],22);rebites([.29,-.58],[.76,-.65],18);rebites([.24,-.9],[.85,-.835],26);rebites([.47,-.16],[.47,-.86],24);rebites([.68,-.45],[.68,-.84],14);
  caixa(.38,-.42,.09,.12,'rgba(60,72,84,.28)');caixa(.56,-.72,.12,.07,'rgba(230,236,240,.25)');
  // canard
  linha2([[.24,.6],[.5,.36]]);rebites([.22,.6],[.47,.35],10);
  // fuselagem
  for(const y of[1.24,1.08,.3,.08,-.14,-.42,-.68,-.9,-1.08])linha([[-.32,y],[.32,y]]);for(const y of[.26,-.18,-.64])rebites([.02,y],[.24,y],10);
  linha2([[.13,.28],[.14,-.4],[.12,-1.08]]);linha([[0,1.24],[0,1.52]],.006);caixa(.07,-.27,.08,.14,'rgba(60,72,84,.3)');caixa(.19,-.02,.07,.1,'rgba(230,236,240,.28)');caixa(.07,.17,.07,.1);
  poli([[-.2,1.7],[.2,1.7],[.2,1.24],[-.2,1.24]],'#5d6a77');C.fillStyle='#23292f';C.fillRect(-.2,-1.7,.4,.46);C.fillStyle='#8a6a48';C.fillRect(-.2,-1.29,.4,.04);fuligem(0,-.85,-1.24,.18,.4);
  cocar(.56,-.42+-.08,.155);cocar(-.56,-.5,.155);letras('FAB',.62,-.76,.075,'#3c4854');letras('4100',-.62,-.76,.075,'#3c4854');faixa(-1.13,.2);poli2([[.21,1.02],[.3,1.02],[.3,.92],[.21,.92]],'#c8332b');
  poli2([[.86,-.35],[1.0,-.35],[1.0,-1.3],[.86,-1.3]],'#e9edf0');C.fillStyle='#ffd400';for(const s of[1,-1])C.fillRect(s*.93-.07,-.62,.14,.05)},
tigre(){fundo('#8fa19b');camufla('#5c7065',[[.5,-.3,.2,1.6,.4],[-.3,-.12,.19,1.5,-.4],[-.68,-.45,.13,1.4,.3],[.08,1.0,.15,1,.5],[-.08,.5,.16,1.2,0],[.12,.05,.17,1,.7],[-.1,-.7,.18,1.1,.3],[.4,-1.22,.12,1.4,0],[.1,-1.3,.1,1.2,0]],31);uso(8);
  poli2([[.14,.62],[.26,.18],[.75,-.24],[.73,-.28],[.24,.1],[.14,.45]],'#aebcb7');linha2([[.24,.11],[.73,-.29]]);
  linha2([[.2,-.42],[.76,-.43]],.012,.8);linha2([[.48,-.43],[.48,-.6]],.012,.8);poli2([[.5,-.44],[.76,-.44],[.77,-.57],[.5,-.585]],'rgba(40,54,48,.32)');linha2([[.24,-.12],[.74,-.38]]);linha2([[.4,-.04],[.4,-.42]]);linha2([[.6,-.2],[.6,-.42]]);
  rebites([.25,-.15],[.73,-.4],20);rebites([.22,-.4],[.74,-.41],22);rebites([.42,-.06],[.42,-.4],12);rebites([.62,-.22],[.62,-.4],8);caixa(.32,-.28,.08,.1,'rgba(40,54,48,.3)');
  linha2([[.2,-1.24],[.5,-1.28]]);rebites([.2,-1.16],[.46,-1.24],9);
  for(const y of[1.26,1.1,.36,.18,-.04,-.3,-.56,-.8,-1.02,-1.16])linha([[-.24,y],[.24,y]]);for(const y of[.14,-.34,-.84])rebites([.02,y],[.2,y],9);linha2([[.1,.3],[.11,-1.16]]);linha([[0,-.2],[0,-1.2]],.006);caixa(.06,-.18,.06,.12,'rgba(40,54,48,.35)');caixa(.16,-.68,.05,.14,'rgba(225,235,230,.22)');
  poli([[-.2,1.75],[.2,1.75],[.2,1.28],[-.2,1.28]],'#39423f');C.fillStyle='#2a2d2e';C.fillRect(-.24,-1.7,.48,.5);C.fillStyle='#7d6550';C.fillRect(-.22,-1.26,.44,.05);fuligem(.1,-.9,-1.22,.1,.45);fuligem(-.1,-.9,-1.22,.1,.45);
  cocar(.5,-.22-.02,.125);cocar(-.5,-.24,.125);letras('FAB',.34,-.5,.07,'#24302b');letras('4856',-.34,-.5,.07,'#24302b');faixa(-1.06,.22);poli2([[.14,.82],[.24,.82],[.24,.74],[.14,.74]],'#c8332b');
  poli2([[.755,.12],[.9,.12],[.9,-.8],[.755,-.8]],'#e9edf0');C.fillStyle='#ffd400';for(const s of[1,-1])C.fillRect(s*.82-.07,-.16,.14,.05)},
tucano(){fundo('#8d9b80');camufla('#4f6249',[[.75,.2,.2,1.7,.2],[-.45,.12,.2,1.7,-.3],[-1.12,.2,.13,1.3,0],[.28,.05,.12,1.4,.4],[0,.72,.17,1,.4],[.03,-.45,.17,.8,1],[-.02,-1.02,.12,1,0],[.34,-1.15,.1,1.5,0]],52);camufla('#a9b1a0',[[.5,.3,.09,1.7,.3],[-.8,.08,.1,1.7,0],[-.25,-1.16,.08,1.6,0]],17);uso(3);
  poli2([[.1,.44],[1.18,.28],[1.3,.21],[1.3,.17],[1.18,.225],[.1,.37]],'#a8b29f');linha2([[.12,.365],[1.18,.22],[1.29,.17]]);
  linha2([[.12,.02],[1.29,.075]],.012,.8);linha2([[.66,.045],[.66,-.08]],.012,.8);poli2([[.68,.045],[1.29,.075],[1.3,.02],[.68,-.03]],'rgba(38,50,36,.3)');linha2([[.12,.2],[1.29,.13]]);for(const x of[.3,.5,.82,1.02])linha2([[x,.36-(x-.1)*.13],[x,.03]]);
  rebites([.14,.17],[1.27,.11],44);rebites([.14,.04],[1.27,.095],44);for(const x of[.32,.84])rebites([x,.31-(x-.1)*.1],[x,.06],9);caixa(.4,.12,.1,.08,'rgba(38,50,36,.32)');
  linha2([[.06,-1.19],[.47,-1.2]],.011,.8);rebites([.08,-1.1],[.44,-1.13],12);
  for(const y of[1.06,.9,.7,-.42,-.62,-.84,-1.04])linha([[-.17,y],[.17,y]]);for(const y of[.86,-.46,-.88])rebites([.01,y],[.11,y],7);linha2([[.07,1.06],[.075,.6]]);
  C.fillStyle='#20262a';C.fillRect(-.055,.58,.11,.5);C.fillStyle='#e4e8e4';C.fillRect(-.12,1.13,.24,.4);C.fillStyle='#c8332b';C.fillRect(-.12,1.17,.24,.035);for(const s of[1,-1]){C.fillStyle='#2a2622';C.fillRect(s*.135-.03,.72,.06,.16)}fuligem(.13,.72,.3,.035,.4);fuligem(-.13,.72,.3,.035,.4);
  cocar(.92,.15,.115);cocar(-.92,.15,.115);letras('FAB',.58,.1,.08,'#2b3828');letras('5700',-.6,.1,.08,'#2b3828');faixa(-.94,.1);poli2([[1.24,.4],[1.4,.4],[1.4,-.05],[1.24,-.05]],'#ffd400')}
})[nome]();
return[C.canvas.toDataURL('image/png'),B.canvas.toDataURL('image/png')]}
(async()=>{const b=await chromium.launch(),p=await b.newPage();fs.mkdirSync(out,{recursive:true});for(const n of['gripen','tigre','tucano']){const[c,r]=await p.evaluate(noNavegador,n);fs.writeFileSync(`${out}/${n}-cor.png`,Buffer.from(c.split(',')[1],'base64'));fs.writeFileSync(`${out}/${n}-relevo.png`,Buffer.from(r.split(',')[1],'base64'))}await b.close()})();
