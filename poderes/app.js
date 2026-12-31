// Liga tudo: telas, câmera, escolha do poder, mouse e o relógio dos quadros.
import {Motor} from './motor.js';
import {Olhos,Leitor} from './olhos.js';
import {Poderes,PODERES} from './poderes.js';
import {criarSom} from './som.js';
const $=i=>document.getElementById(i),lim=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const cel=matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<900;
const ICONE={raio:'M13 2 5 13.500h6L9.500 22 19 9.500h-6.500z',laser:'M3 12h11M17.500 12h.01M15 7.500l2-3M15 16.500l2 3M18.500 9l3-1.500M18.500 15l3 1.500',fogo:'M12 21.500c-4 0-6.500-2.700-6.500-6.200 0-4.300 4.200-6 4.700-12.800 3.600 2 5.300 5 5 7.800 1-.5 1.600-1.300 1.800-2.300 1 1.800 1.500 4.200 1.500 6.800 0 4-2.500 6.700-6.500 6.700z',gelo:'M12 2v20M3.300 7l17.400 10M20.700 7 3.300 17M12 5.500 9.500 3.500M12 5.500l2.500-2M12 18.500l-2.500 2M12 18.500l2.500 2',vento:'M3 9h11.500a3 3 0 1 0-3-3M3 13h15.500a3 3 0 1 1-3 3M3 17h7a2.300 2.300 0 1 1-2.300 2.300',metal:'M12 2.800 20 7.400v9.200l-8 4.600-8-4.600V7.400zM12 8.200a3.800 3.800 0 1 0 0 7.600 3.800 3.800 0 0 0 0-7.600z',telecinese:'M12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM4 7.500C6 4.800 8.800 3.300 12 3.300s6 1.500 8 4.200M20 16.500c-2 2.700-4.800 4.200-8 4.200s-6-1.500-8-4.200'};
const ERROS={NotAllowedError:'O navegador bloqueou a câmera. Libere a câmera no cadeado ao lado do endereço e tente de novo.',NotFoundError:'Nenhuma câmera encontrada. Conecte uma câmera ou use o mouse.',NotReadableError:'A câmera está em uso por outro programa. Feche o outro programa e tente de novo.',SemImagem:'A câmera abriu, mas não mandou imagem. Desconecte e conecte de novo, ou escolha outra.'};

export async function iniciar(){
  const cv=$('cena'),vid=$('vid'),q=new URLSearchParams(location.search);let M,X;
  const olhos=new Olhos(vid,null);
  try{M=new Motor(cv,cel);olhos.M=M;X=new Poderes(M,olhos,null)}catch(e){$('nota').textContent='Este navegador não abriu os gráficos 3D. Ative a aceleração de hardware ou use o Chrome ou o Edge atualizado.';$('nota').className='ruim';$('bCam').disabled=$('bSem').disabled=true;console.error(e);return}
  const leitor=new Leitor;let modo='abertura',som=null,ac=null,mudo=false,t0=performance.now(),mouse=null,foto=null,maos=[],pausado=false,rastreia=false;

  // ---------- escolha do poder ----------
  const bar=$('poderes');for(const p of PODERES){const b=document.createElement('button');b.dataset.p=p.id;b.setAttribute('aria-pressed','false');b.style.setProperty('--c',`rgb(${p.cor.map(x=>Math.round(255*Math.pow(x,.55))).join(' ')})`);b.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONE[p.id]}"/></svg><span>${p.nome}</span>`;b.onclick=()=>escolhe(p.id);bar.append(b)}
  const bts=[...bar.children];let tDica=0;const dica=(t,s=6)=>{$('dica').textContent=t;$('dica').hidden=!t;const ac=$('acoes').getBoundingClientRect();if(ac.height)$('dica').style.bottom=innerHeight-ac.top+12+'px';clearTimeout(tDica);if(t&&s)tDica=setTimeout(()=>$('dica').hidden=true,s*1000)};
  function escolhe(id,quieto){X.troca(id);for(const b of bts)b.setAttribute('aria-pressed',b.dataset.p===id);document.documentElement.style.setProperty('--poder',bts.find(b=>b.dataset.p===id).style.getPropertyValue('--c'));if(!quieto){som?.golpe('escolhe',.5);dica(PODERES.find(p=>p.id===id).dica)}}
  escolhe('raio',true);
  // apontar para um poder e esperar também escolhe
  let alvoM=null,nM=0;function porGesto(dt){let b=null,cx,cy;for(const h of maos){h.menu=false;if(!h.p)continue;const p=h.gesto==='aponta'?h.p[8]:null;if(!p)continue;const x=p[0]/M.A*innerWidth,y=(1-p[1])*innerHeight,r=bar.getBoundingClientRect();if(y<r.bottom+34&&x>r.left-20&&x<r.right+20){h.menu=true;for(const k of bts){const s=k.getBoundingClientRect();if(x>s.left-3&&x<s.right+3)b=k}cx=x;cy=y}}
    if(b!==alvoM){alvoM?.style.setProperty('--n',0);alvoM=b;nM=0}if(b&&b.getAttribute('aria-pressed')!=='true'){nM+=dt/.75;b.style.setProperty('--n',lim(nM));if(nM>=1){escolhe(b.dataset.p);b.style.setProperty('--n',0);nM=0}}const c=$('cursor');c.hidden=cx===undefined;if(cx!==undefined)c.style.transform=`translate(${cx}px,${cy}px)`}

  // ---------- som ----------
  async function ligaSom(){if(ac)return ac.resume();try{ac=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});ac.resume();som=await criarSom(ac,k=>carga('som',k));som.volume(!mudo);X.som=som}catch(e){console.warn('sem som',e)}}
  const cg={};function carga(k,v){cg[k]=v;const L=Object.values(cg),s=L.reduce((a,b)=>a+b,0)/L.length;$('barra').style.transform=`scaleX(${s})`;$('carga').hidden=s>=1}

  // ---------- câmera ----------
  const falha=(e,onde)=>{const m=ERROS[e?.name]||'A câmera não abriu. Tente de novo ou use o mouse.';console.warn('câmera',e?.name,e?.message);if(onde==='inicio'){$('nota').textContent=m;$('nota').className='ruim';$('bCam').disabled=$('bSem').disabled=false;$('bCam').textContent='Tentar de novo'}else{$('caido').hidden=false;$('caidoTxt').textContent=m}};
  async function abreCamera(id=''){pausado=true;leitor.m=[];try{await olhos.abrir(id);M.espelho=olhos.frente;$('caido').hidden=true;await listaCameras()}finally{pausado=false}}
  async function listaCameras(){try{const L=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput'),s=$('qual');s.innerHTML='';L.forEach((d,i)=>{const o=document.createElement('option');o.value=d.deviceId;o.textContent=d.label||'Câmera '+(i+1);o.selected=d.deviceId===olhos.id;s.append(o)});$('linhaQual').hidden=L.length<2}catch(e){}}
  olhos.aoCair=()=>{if(modo==='camera')falha({name:'SemImagem'})};
  async function comeca(comCam){$('bCam').disabled=$('bSem').disabled=true;$('carga').hidden=false;carga('som',.02);const ps=ligaSom();
    if(comCam){carga('cam',.1);carga('mao',.05);$('nota').className='';$('nota').textContent='Permita o uso da câmera quando o navegador pedir.';try{await abreCamera()}catch(e){return falha(e,'inicio')}carga('cam',1);$('nota').textContent='Preparando a leitura das mãos. A primeira vez demora mais.';
      try{await olhos.rastrear();if(!olhos.hl)throw Error('sem leitor');rastreia=true}catch(e){console.error(e);$('nota').textContent='A leitura das mãos não carregou. Verifique a internet e tente de novo, ou use o mouse.';$('nota').className='ruim';$('bCam').disabled=$('bSem').disabled=false;$('bCam').textContent='Tentar de novo';olhos.fechar();return}carga('mao',1)}
    await ps;X.limpa();M.limpa();modo=comCam?'camera':'mouse';$('abertura').hidden=true;$('tela').hidden=false;document.body.dataset.modo=modo;escolhe(X.atual,true);
    dica(comCam?'Mostre as mãos. Feche para carregar, abra para soltar.':'Segure o botão do mouse para jorrar. Segure a tecla Espaço para carregar e solte para disparar.',9)}
  $('bCam').onclick=()=>comeca(true);$('bSem').onclick=()=>comeca(false);

  // ---------- botões ----------
  $('bLimpar').onclick=()=>{X.limpa();M.limpa()};$('bSom').onclick=()=>{mudo=!mudo;som?.volume(!mudo);$('bSom').textContent=mudo?'Ligar som':'Desligar som'};
  const aj=$('ajuda'),abreAj=v=>{aj.hidden=!v;$('bAjuda').setAttribute('aria-expanded',v)};$('bAjuda').onclick=()=>abreAj(aj.hidden);$('fechaAj').onclick=()=>abreAj(false);
  const re=async id=>{$('caidoTxt').textContent='Abrindo a câmera.';try{await abreCamera(id)}catch(e){falha(e)}};$('bReinicia').onclick=()=>re(olhos.id);$('bCaido').onclick=()=>re('');$('qual').onchange=e=>re(e.target.value);
  $('bCheia').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();if(!document.documentElement.requestFullscreen)$('bCheia').hidden=true;
  addEventListener('keydown',e=>{if(modo==='abertura'||e.target.tagName==='SELECT')return;const n=+e.key;if(n>=1&&n<=PODERES.length)escolhe(PODERES[n-1].id);if(e.key===' '){e.preventDefault();if(mouse)mouse.punho=true}if(e.key==='Escape')abreAj(false)});addEventListener('keyup',e=>{if(e.key===' '&&mouse)mouse.punho=false});
  // mouse e toque: o poder sai de baixo da tela e vai até o ponteiro
  const pos=e=>[e.clientX/innerWidth*M.A,1-e.clientY/innerHeight];cv.addEventListener('pointermove',e=>{if(modo!=='mouse')return;mouse??={baixo:false,punho:false};mouse.a=pos(e)});cv.addEventListener('pointerdown',e=>{if(modo!=='mouse')return;mouse??={punho:false};mouse.a=pos(e);if(e.pointerType!=='mouse'&&mouse.baixo){mouse.punho=true;return}mouse.baixo=true;mouse.id=e.pointerId;cv.setPointerCapture(e.pointerId)});
  const sobe=e=>{if(!mouse)return;if(e.pointerId===mouse.id)mouse.baixo=false;mouse.punho=false};cv.addEventListener('pointerup',sobe);cv.addEventListener('pointercancel',sobe);
  const falsa=(id,c,alvo,gesto,tam=.17)=>{const dx=alvo[0]-c[0],dy=alvo[1]-c[1],l=Math.hypot(dx,dy)||1;return{id,c,tam,dir:[dx/l,dy/l],gesto,cresc:0,fuga:0,p:null,alvo:{x:alvo[0],y:alvo[1],s:l,bate:true,prof:olhos.perto(...alvo)??-1}}};
  // a abertura mostra os poderes em ação na sala de exemplo
  let ini=0,dT=0;const ordem=['fogo','raio','gelo','laser','telecinese','vento','metal'];function vitrine(dt){dT+=dt;const T=6.4,i=Math.floor(dT/T)%ordem.length,f=dT%T;if(X.atual!==ordem[i]){X.troca(ordem[i]);if(i===0&&dT>T){X.limpa();M.limpa()}}const A=M.A,s=Math.sin(dT*.9),al=[A*(.60+.13*s),.58+.10*Math.cos(dT*1.3)],c=[A*.80,.16];return[falsa(1,c,al,f<1.7?'punho':f<5.6?'aberta':'')]}

  // ---------- quadros ----------
  const tam=()=>M.tamanho();addEventListener('resize',tam);foto=new Image;foto.src='arte/sala.webp';foto.decode().then(()=>{foto.ok=true;if(modo==='abertura'){M.espelho=false;M.imagem(foto)}olhos.relevo(performance.now()/1000,foto)},()=>{});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)ac?.suspend();else{t0=performance.now();ac?.resume()}});
  let lento=0,nq=0,semMao=0,perf={ms:16.7};
  function quadro(agora){requestAnimationFrame(quadro);if(document.hidden)return;const dt0=(agora-t0)/1000,dt=Math.min(.05,dt0);t0=agora;const t=agora/1000;if(dt<=0)return;
    if(modo==='camera'){if(!pausado&&vid.readyState>=2&&vid.currentTime!==olhos.vq){olhos.vq=vid.currentTime;M.espelho=olhos.frente;M.imagem(vid);const r=rastreia&&olhos.ler();if(r)leitor.passo(r,t,olhos.razao,M);olhos.recorta();olhos.relevo(t)}maos=leitor.vivas(t).slice(0,2);if(olhos.estado==='falhou'&&rastreia){rastreia=false;falha({name:'x'});$('caidoTxt').textContent='A leitura das mãos parou. Reinicie a câmera.'}
      semMao=maos.length?0:semMao+dt;if(semMao>7){semMao=-14;dica('Não vejo as mãos. Fique de frente para a luz, com as mãos entre a cintura e o rosto.',6)}}
    else{M.espelho=false;if(foto.ok&&M.vw!==foto.naturalWidth)M.imagem(foto);if(olhos.nProf<1)olhos.relevo(t,foto);maos=modo==='mouse'?(mouse?.a?[falsa(2,[M.A*.5+(mouse.a[0]-M.A*.5)*.25,.20],mouse.a,mouse.punho?'punho':mouse.baixo?'aberta':'')]:[]):vitrine(dt)}
    if(modo!=='abertura')porGesto(dt);X.passo(dt,t,maos);if(!maos.length)som?.cala();M.quadro(dt);
    // baixa a resolução só se o aparelho não acompanhar
    perf.ms+=(dt0*1000-perf.ms)*.04;if(++nq>150&&modo!=='abertura'){if(perf.ms>27&&M.q>.42){M.q*=.84;M.tamanho();nq=0}}}
  if(q.has('teste'))window.T={M,X,olhos,leitor,perf,escolhe,get maos(){return maos},get som(){return som},comeca};
  $('bCam').disabled=$('bSem').disabled=false;requestAnimationFrame(a=>{t0=a;quadro(a+16)})}
