// Motor de imagem: junta a câmera, o relevo do ambiente e os poderes em um quadro só.
import * as G from './shaders.js';
const lim=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const MAXP=5000,MAXV=60000,MAXS=260;

export class Motor{
  constructor(cv,leve){this.cv=cv;this.leve=leve;const gl=this.gl=cv.getContext('webgl2',{alpha:false,antialias:false,depth:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
    if(!gl)throw Error('sem WebGL2');if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float'))throw Error('sem alvo HDR');gl.getExtension('OES_texture_float_linear');
    this.vazio=gl.createVertexArray();this.t=0;this.q=leve?.62:1;this.temProf=this.temMasc=false;this.espelho=true;this.camera=null;
    this.estouros=[];this.flu=[];this.mar=[];this.luzes=[];this.orbes=[];this.ondas=[];this.furos=[];this.lente={f:0,x:.8,y:.5,tipo:0};this.tr=0;this.clarao=0;this.amb=1;this.ambAlvo=1;this.corC=[1,1,1];this.maos=[-9,-9,-9,-9];this.raioMao=.2;
    const P=(f,v=G.VS)=>this.prog(v,f);
    this.p={cena:P(G.CENA),geo:P(G.GEO),sup:P(G.SUPER),vel:P(G.VEL),rot:P(G.ROT),div:P(G.DIV),pre:P(G.PRE),grad:P(G.GRAD),tinta:P(G.TINTA),luz:P(G.LUZ),ener:P(G.ENER),desce:P(G.DESCE),sobe:P(G.SOBE),risco:P(G.RISCO),fim:P(G.FIM),furo:P(G.FURO),copia:P(G.COPIA),fita:P(G.FITA_F,G.FITA_V),part:P(G.PART_F,G.PART_V),somb:P(G.SOMB_F,G.PART_V),sol:P(G.SOL_F,G.SOL_V)};
    const tx=(w,h,px)=>{const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,w,h,0,gl.RED,gl.UNSIGNED_BYTE,px);this.par(gl.LINEAR);return x};gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
    this.tCam=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.tCam);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([20,22,26,255]));this.par(gl.LINEAR);this.vw=16;this.vh=9;
    this.tMasc=tx(1,1,new Uint8Array([0]));this.tProf=tx(1,1,new Uint8Array([60]));
    // fitas
    this.fd=new Float32Array(MAXV*8);this.fn=0;this.vF=gl.createVertexArray();this.bF=gl.createBuffer();gl.bindVertexArray(this.vF);gl.bindBuffer(gl.ARRAY_BUFFER,this.bF);gl.bufferData(gl.ARRAY_BUFFER,this.fd.byteLength,gl.DYNAMIC_DRAW);[[0,2,0],[1,2,8],[2,4,16]].forEach(([l,n,o])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,32,o)});
    // partículas: x,y,vx,vy | r,g,b,tipo | tamanho,alfa
    this.pd=new Float32Array(MAXP*10);this.pn=0;this.sd=new Float32Array(400*10);this.sn=0;const vp=()=>{const v=gl.createVertexArray(),b=gl.createBuffer();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,MAXP*40,gl.DYNAMIC_DRAW);[[0,4,0],[1,4,16],[2,2,32]].forEach(([l,n,o])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,40,o);gl.vertexAttribDivisor(l,1)});return{v,b}};this.vP=vp();
    this.malhas={};gl.bindVertexArray(null);this.tamanho()}
  prog(v,f){const gl=this.gl,p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h);p['s'+t]=h}gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error('shader: '+(gl.getShaderInfoLog(p['s'+gl.FRAGMENT_SHADER])||gl.getShaderInfoLog(p['s'+gl.VERTEX_SHADER])||gl.getProgramInfoLog(p)));
    const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i),k=a.name.replace('[0]','');u[k]={l:gl.getUniformLocation(p,a.name),t:a.type}}return{p,u}}
  par(f,mip){const gl=this.gl;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip||f);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,f);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)}
  alvo(w,h,fmt='RGBA16F',mip=false){const gl=this.gl;w=Math.max(2,w|0);h=Math.max(2,h|0);const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,mip?1+Math.floor(Math.log2(Math.max(w,h))):1,gl[fmt],w,h);this.par(gl.LINEAR,mip?gl.LINEAR_MIPMAP_LINEAR:0);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);return{t,f,w,h}}
  par2(...a){return{a:this.alvo(...a),b:this.alvo(...a),troca(){[this.a,this.b]=[this.b,this.a]}}}
  solta(o){if(!o)return;if(o.a){this.solta(o.a);this.solta(o.b);return}this.gl.deleteTexture(o.t);this.gl.deleteFramebuffer(o.f)}
  tamanho(){const gl=this.gl,d=Math.min(devicePixelRatio||1,2),lw=innerWidth*d,lh=innerHeight*d,k=Math.min(1,Math.sqrt((this.leve?1.0e6:2.6e6)/(lw*lh)))*this.q,W=Math.max(320,Math.round(lw*k)),H=Math.max(240,Math.round(lh*k));if(W===this.W&&H===this.H)return;
    this.W=W;this.H=H;this.A=W/H;this.cv.width=W;this.cv.height=H;const T=this.T||{};for(const k in T)Array.isArray(T[k])?T[k].forEach(x=>this.solta(x)):this.solta(T[k]);
    const A=this.A,hs=this.leve?112:176,hd=this.leve?320:640,m=Math.min(1,900/H);this.T={cena:this.alvo(W,H,'RGBA16F',true),geo:this.alvo(W/2,H/2),sup:this.par2(W*m*.75,H*m*.75),furo:this.par2(W*m*.75,H*m*.75,'R16F'),vel:this.par2(hs*A,hs,'RG16F'),rot:this.alvo(hs*A,hs,'R16F'),div:this.alvo(hs*A,hs,'R16F'),pre:this.par2(hs*A,hs,'R16F'),tinta:this.par2(hd*A,hd),luz:this.alvo(W/3,H/3),E:this.alvo(W,H),sol:this.alvo(W,H),somb:this.alvo(W/4,H/4,'R16F'),foto:this.alvo(W,H,'RGBA16F'),ris:this.alvo(W/4,H/4),ris2:this.alvo(W/4,H/4),bl:[]};
    let w=W,h=H;for(let i=0;i<7;i++){w/=2;h/=2;if(h<4)break;this.T.bl.push(this.par2(w,h,'RGBA16F'))}
    if(this.ms){gl.deleteFramebuffer(this.ms.f);gl.deleteRenderbuffer(this.ms.c);gl.deleteRenderbuffer(this.ms.d)}const n=Math.min(4,Math.max(...gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES),0)),f=gl.createFramebuffer(),c=gl.createRenderbuffer(),z=gl.createRenderbuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.bindRenderbuffer(gl.RENDERBUFFER,c);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,gl.RGBA16F,W,H);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,c);gl.bindRenderbuffer(gl.RENDERBUFFER,z);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,gl.DEPTH_COMPONENT24,W,H);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,z);this.ms={f,c,d:z}}
  // parte da imagem da câmera que cobre a tela, sem deformar
  get esc(){const r=(this.vw/this.vh)/this.A;return r>1?[1/r,1]:[1,r]}
  daCamera(x,y){const[a,b]=this.esc;return[((x-.5)/a+.5)*this.A,1-((y-.5)/b+.5)]} // 0..1 na imagem já espelhada → espaço p
  paraCamera(px,py){const[a,b]=this.esc;let x=(px/this.A-.5)*a+.5;if(this.espelho)x=1-x;return[x,(.5-py)*b+.5]}
  imagem(v){const gl=this.gl,w=v.videoWidth||v.naturalWidth||v.width,h=v.videoHeight||v.naturalHeight||v.height;if(!w)return;gl.bindTexture(gl.TEXTURE_2D,this.tCam);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,v);this.vw=w;this.vh=h}
  cinza(tex,w,h,px){const gl=this.gl;gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,w,h,0,gl.RED,gl.UNSIGNED_BYTE,px)}
  mascara(w,h,px){this.cinza(this.tMasc,w,h,px);this.temMasc=true}
  profundidade(w,h,px){this.cinza(this.tProf,w,h,px);this.temProf=true}

  // ---------- o que os poderes pedem a cada quadro ----------
  fluido(x0,y0,x1,y1,r,vx,vy,cor=[0,0,0,0],modo=0){if(modo===1&&!this.noEstouro){this.estouros.push({a:[x0,y0,x1,y1,r],f:vx,cor,t:0});return}if(this.flu.length<G.N_FLU)this.flu.push([x0,y0,x1,y1,r,vx,vy,modo,...cor])} // modo 1: expande com força vx; 2: gira
  marca(x,y,x0,y0,r,{gelo=0,calor=0,fuligem=0,agua=0,prof=-1,irreg=1}){if(this.mar.length<G.N_MAR)this.mar.push([x,y,x0,y0,r,prof,irreg,0,gelo,calor,fuligem,agua])}
  luz(x,y,z,raio,r,g,b){if(this.luzes.length<G.N_LUZ)this.luzes.push([x,y,z,raio,r,g,b])}
  orbe(x,y,r,tipo,k){if(this.orbes.length<G.N_ORB)this.orbes.push([x,y,r,tipo,k])}
  onda(x,y,f=1){this.ondas.push({x,y,r:.02,f});if(this.ondas.length>G.N_ONDA)this.ondas.shift()}
  furo(x,y,r){this.furos.push([x,y,r,Math.random()*90])}
  treme(k){this.tr=Math.max(this.tr,k)}
  flash(k,cor){this.clarao=Math.max(this.clarao,k);this.corC=cor}
  bateLente(tipo,x=.5*this.A,y=.5){this.lente={f:1,x,y,tipo}}
  // fita de pontos [x,y]; modo<=1: raio com esse brilho; >=2: feixe
  fita(pts,larg,cor,forca,afina=0){let L=0;const n=pts.length;if(n<2||this.fn+n*6>MAXV)return;const D=this.fd;let o=this.fn*8,ant=null;const po=(p,s,w,c)=>{D[o++]=p[0]+c[0]*s*w;D[o++]=p[1]+c[1]*s*w;D[o++]=s;D[o++]=L;D[o++]=cor[0];D[o++]=cor[1];D[o++]=cor[2];D[o++]=forca};
    for(let i=0;i<n;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(n-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,c=[-dy/l,dx/l],w=larg*(1-afina*i/(n-1));if(ant){const L0=L;L+=Math.hypot(pts[i][0]-ant.p[0],pts[i][1]-ant.p[1]);const L1=L;L=L0;po(ant.p,-1,ant.w,ant.c);po(ant.p,1,ant.w,ant.c);L=L1;po(pts[i],-1,w,c);po(pts[i],-1,w,c);L=L0;po(ant.p,1,ant.w,ant.c);L=L1;po(pts[i],1,w,c);this.fn+=6}ant={p:pts[i],w,c}}}
  ponto(x,y,vx,vy,r,g,b,tipo,tam,alfa){if(this.pn>=MAXP)return;const o=this.pn++*10,D=this.pd;D[o]=x;D[o+1]=y;D[o+2]=vx;D[o+3]=vy;D[o+4]=r;D[o+5]=g;D[o+6]=b;D[o+7]=tipo;D[o+8]=tam;D[o+9]=alfa}
  sombra(x,y,r,k){if(this.sn>=400)return;const o=this.sn++*10,D=this.sd;D.fill(0,o,o+10);D[o]=x;D[o+1]=y;D[o+7]=2;D[o+8]=r;D[o+9]=k}
  malha(nome,pos,nor){const gl=this.gl,v=gl.createVertexArray();gl.bindVertexArray(v);const b=d=>{const x=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,x);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW)};b(new Float32Array(pos));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);b(new Float32Array(nor));gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,0,0);
    const ib=gl.createBuffer(),d=new Float32Array(MAXS*16);gl.bindBuffer(gl.ARRAY_BUFFER,ib);gl.bufferData(gl.ARRAY_BUFFER,d.byteLength,gl.DYNAMIC_DRAW);for(let i=0;i<4;i++){gl.enableVertexAttribArray(2+i);gl.vertexAttribPointer(2+i,4,gl.FLOAT,false,64,i*16);gl.vertexAttribDivisor(2+i,1)}gl.bindVertexArray(null);this.malhas[nome]={v,ib,d,n:0,c:pos.length/3}}
  // sólido: posição, matéria, rotação (quatérnio), escala e 4 extras
  solido(nome,x,y,z,mat,q,sx,sy,sz,e0=0,e1=0,e2=0,e3=0){const m=this.malhas[nome];if(m.n>=MAXS)return;const o=m.n++*16,d=m.d;d[o]=x;d[o+1]=y;d[o+2]=z;d[o+3]=mat;d.set(q,o+4);d[o+8]=sx;d[o+9]=sy;d[o+10]=sz;d[o+11]=0;d[o+12]=e0;d[o+13]=e1;d[o+14]=e2;d[o+15]=e3}
  // guarda a parede como está agora, para os pedaços arrancados
  fotografa(){this.quad(this.p.copia,this.T.foto,{T:this.T.cena})}
  limpa(){const gl=this.gl;gl.clearColor(0,0,0,0);for(const k of['sup','furo','vel','pre','tinta'])for(const x of[this.T[k].a,this.T[k].b]){gl.bindFramebuffer(gl.FRAMEBUFFER,x.f);gl.clear(gl.COLOR_BUFFER_BIT)}this.lente.f=0;this.ondas=[]}

  // ---------- desenho ----------
  liga(P,U){const gl=this.gl;gl.useProgram(P.p);let s=0;const S=(k,v)=>{const u=P.u[k];if(!u)return;if(u.t===gl.SAMPLER_2D){gl.activeTexture(gl.TEXTURE0+s);gl.bindTexture(gl.TEXTURE_2D,v.t||v);gl.uniform1i(u.l,s++)}else if(u.t===gl.INT)gl.uniform1i(u.l,v);else if(u.t===gl.FLOAT)gl.uniform1f(u.l,v);else if(u.t===gl.FLOAT_VEC2)gl.uniform2fv(u.l,v);else if(u.t===gl.FLOAT_VEC3)gl.uniform3fv(u.l,v);else gl.uniform4fv(u.l,v)};S('A',this.A);S('t',this.t);S('maos',this.maos);S('raioMao',this.raioMao);S('tela',[this.W,this.H]);for(const k in U)S(k,U[k])}
  quad(P,dest,U){const gl=this.gl;this.liga(P,U);gl.bindFramebuffer(gl.FRAMEBUFFER,dest?dest.f:null);gl.viewport(0,0,dest?dest.w:this.W,dest?dest.h:this.H);gl.bindVertexArray(this.vazio);gl.drawArrays(gl.TRIANGLES,0,3)}
  lista(L,de,n,max){const a=new Float32Array(max*n);L.forEach((x,i)=>{for(let k=0;k<n;k++)a[i*n+k]=x[de+k]});return a}
  quadro(dt){const gl=this.gl,T=this.T,p=this.p;dt=Math.min(dt,.034);this.t+=dt;gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
    const esc=this.esc,esp=this.espelho?1:0;this.quad(p.cena,T.cena,{cam:this.tCam,esc,px:[1/this.vw,1/this.vh],esp});gl.bindTexture(gl.TEXTURE_2D,T.cena.t);gl.generateMipmap(gl.TEXTURE_2D);
    this.quad(p.geo,T.geo,{prof:this.tProf,masc:this.tMasc,cena:T.cena,esc,esp,px:[1/T.geo.w,1/T.geo.h],temProf:+this.temProf,temMasc:+this.temMasc});
    // marcas
    const M=this.mar,mm={n:M.length,a:this.lista(M,0,4,G.N_MAR),b:this.lista(M,4,4,G.N_MAR),c:this.lista(M,8,4,G.N_MAR)};this.ac=(this.ac||0)+dt;let cr=0;if(this.ac>1/60){cr=1;this.ac=Math.min(this.ac-1/60,1/60)}
    this.quad(p.sup,T.sup.b,{S:T.sup.a,geo:T.geo,px:[1/T.sup.a.w,1/T.sup.a.h],dt,cresce:cr,...mm});T.sup.troca();
    this.quad(p.furo,T.furo.b,{T:T.furo.a,dt,cura:.045,n:Math.min(4,this.furos.length),a:this.lista(this.furos.slice(0,4),0,4,4)});T.furo.troca();this.furos=this.furos.slice(4);
    // explosões sopram por alguns quadros, não por um só
    this.noEstouro=true;for(const x of this.estouros){const k=Math.exp(-x.t*16);this.fluido(...x.a,x.f*k,0,x.cor.map(c=>c*k*.42),1);x.t+=dt}this.noEstouro=false;this.estouros=this.estouros.filter(x=>x.t<.22);
    // fluido
    const f=this.flu,ff={n:f.length,fa:this.lista(f,0,4,G.N_FLU),fb:this.lista(f,4,4,G.N_FLU),fc:this.lista(f,8,4,G.N_FLU)};
    this.quad(p.rot,T.rot,{V:T.vel.a});this.quad(p.vel,T.vel.b,{V:T.vel.a,D:T.tinta.a,R:T.rot,geo:T.geo,dt,...ff});T.vel.troca();
    this.quad(p.div,T.div,{V:T.vel.a,...ff});for(let i=0,n=this.leve?14:26;i<n;i++){this.quad(p.pre,T.pre.b,{P:T.pre.a,Q:T.div});T.pre.troca()}this.quad(p.grad,T.vel.b,{P:T.pre.a,V:T.vel.a});T.vel.troca();
    this.quad(p.tinta,T.tinta.b,{V:T.vel.a,D:T.tinta.a,S:T.sup.a,geo:T.geo,dt,...ff});T.tinta.troca();
    // luz
    this.luzes.sort((a,b)=>b[4]+b[5]+b[6]-a[4]-a[5]-a[6]);const L=this.luzes,ll={nl:L.length,la:this.lista(L,0,4,G.N_LUZ),lc:this.lista(L,4,3,G.N_LUZ)};this.quad(p.luz,T.luz,{geo:T.geo,...ll});
    const O=this.orbes,oo={no:O.length,oa:this.lista(O,0,4,G.N_ORB),ob:new Float32Array(G.N_ORB*4)};O.forEach((x,i)=>oo.ob[i*4]=x[4]);
    // energia
    this.quad(p.ener,T.E,{D:T.tinta.a,S:T.sup.a,geo:T.geo,cena:T.cena,V:T.vel.a,...ll,...oo});gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    if(this.fn){this.liga(p.fita,{geo:T.geo});gl.bindVertexArray(this.vF);gl.bindBuffer(gl.ARRAY_BUFFER,this.bF);gl.bufferSubData(gl.ARRAY_BUFFER,0,this.fd,0,this.fn*8);gl.drawArrays(gl.TRIANGLES,0,this.fn)}
    const pontos=(P,d,n)=>{this.liga(P,{geo:T.geo,estica:.022});gl.bindVertexArray(this.vP.v);gl.bindBuffer(gl.ARRAY_BUFFER,this.vP.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,d,0,n*10);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n)};
    if(this.pn)pontos(p.part,this.pd,this.pn);
    // sombras dos sólidos no ambiente
    gl.bindFramebuffer(gl.FRAMEBUFFER,T.somb.f);gl.viewport(0,0,T.somb.w,T.somb.h);gl.clear(gl.COLOR_BUFFER_BIT);if(this.sn)pontos(p.somb,this.sd,this.sn);gl.disable(gl.BLEND);
    // sólidos com suavização
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.ms.f);gl.viewport(0,0,this.W,this.H);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);this.liga(p.sol,{cena:T.cena,foto:T.foto,amb:this.amb,...ll});
    for(const k in this.malhas){const m=this.malhas[k];if(!m.n)continue;gl.bindVertexArray(m.v);gl.bindBuffer(gl.ARRAY_BUFFER,m.ib);gl.bufferSubData(gl.ARRAY_BUFFER,0,m.d,0,m.n*16);gl.drawArraysInstanced(gl.TRIANGLES,0,m.c,m.n);m.n=0}
    gl.disable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,this.ms.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,T.sol.f);gl.blitFramebuffer(0,0,this.W,this.H,0,0,this.W,this.H,gl.COLOR_BUFFER_BIT,gl.NEAREST);
    // brilho
    const B=T.bl;let s=T.E;B.forEach((b,i)=>{this.quad(p.desce,b.a,{T:s,px:[1/s.w,1/s.h],prim:+!i});s=b.a});let u=s;for(let i=B.length-2;i>=0;i--){this.quad(p.sobe,B[i].b,{T:B[i].a,U:u,px:[1/u.w,1/u.h],g:.92});u=B[i].b;if(i===3)this.largo=u}
    this.quad(p.risco,T.ris2,{T:B[1].a,px:1.6/B[1].a.w});this.quad(p.risco,T.ris,{T:T.ris2,px:9/B[1].a.w});
    // montagem
    this.tr*=Math.exp(-dt*5.5);this.clarao*=Math.exp(-dt*9);if(this.clarao<.004)this.clarao=0;const l=this.lente;l.f=Math.max(0,l.f-dt*(l.tipo===2?.16:.2));for(const o of this.ondas){o.r+=dt*(2.4-o.r*.7);o.f*=Math.exp(-dt*2.4)}this.ondas=this.ondas.filter(o=>o.f>.03&&o.r<2.4);this.amb+=(this.ambAlvo-this.amb)*(1-Math.exp(-dt*4));
    const on=new Float32Array(16);this.ondas.forEach((o,i)=>on.set([o.x,o.y,o.r,o.f],i*4));const R=()=>(Math.random()-.5)*this.tr*.018;
    this.quad(p.fim,null,{cena:T.cena,geo:T.geo,S:T.sup.a,D:T.tinta.a,V:T.vel.a,E:T.E,B:B[0].b,B2:this.largo||u,LZ:T.luz,SOL:T.sol,SOM:T.somb,BUR:T.furo.a,RIS:T.ris,on,nn:this.ondas.length,...oo,...ll,lente:[Math.min(1,l.f*1.6),l.x,l.y,l.tipo],treme:[R(),R()],amb:this.amb,clarao:this.clarao,corC:this.corC});
    this.flu=[];this.mar=[];this.luzes=[];this.orbes=[];this.fn=0;this.pn=0;this.sn=0}
}
