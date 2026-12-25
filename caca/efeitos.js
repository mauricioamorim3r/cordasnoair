// Tiros, explosões, fumaça e nuvens: muitos quadrados desenhados de uma vez.
import * as THREE from 'three';
const TAU=Math.PI*2;
function tela(n,fn){const c=document.createElement('canvas');c.width=c.height=n;fn(c.getContext('2d'),n);const t=new THREE.CanvasTexture(c);return t}
const radial=(x,n,ps)=>{const g=x.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);ps.forEach(([p,c])=>g.addColorStop(p,c));x.fillStyle=g;x.fillRect(0,0,n,n)};
function fofo(n,qtd,forca){return tela(n,(x)=>{for(let i=0;i<qtd;i++){const a=Math.random()*TAU,d=Math.sqrt(Math.random())*n*.27,r=n*(.1+Math.random()*.13),cx=n/2+Math.cos(a)*d,cy=n/2+Math.sin(a)*d,g=x.createRadialGradient(cx,cy,0,cx,cy,r),k=Math.random()<.35?150:255;g.addColorStop(0,`rgba(${k},${k},${k},${forca})`);g.addColorStop(1,`rgba(${k},${k},${k},0)`);x.fillStyle=g;x.fillRect(0,0,n,n)}})}
export const TEX={
  traco:()=>tela(64,(x,n)=>{x.save();x.translate(n/2,n/2);x.scale(.34,1);x.translate(-n/2,-n/2);radial(x,n,[[0,'#fff'],[.35,'#fff'],[.62,'rgba(255,255,255,.4)'],[1,'rgba(255,255,255,0)']]);x.restore()}),
  // r = cor do tiro, g = miolo branco, b = contorno escuro, para o tiro inimigo aparecer em qualquer fundo
  bola:()=>tela(64,(x,n)=>radial(x,n,[[0,'#fff'],[.34,'#fff'],[.46,'#f00'],[.7,'#f00'],[.76,'#000'],[.88,'rgba(0,0,0,.8)'],[1,'rgba(0,0,0,0)']])),
  brilho:()=>tela(128,(x,n)=>radial(x,n,[[0,'#fff'],[.18,'rgba(255,255,255,.75)'],[.45,'rgba(255,255,255,.2)'],[1,'rgba(255,255,255,0)']])),
  anel:()=>tela(128,(x,n)=>radial(x,n,[[0,'rgba(255,255,255,0)'],[.7,'rgba(255,255,255,0)'],[.88,'rgba(255,255,255,.9)'],[.93,'#fff'],[1,'rgba(255,255,255,0)']])),
  fumaca:()=>fofo(128,46,.2),
  nuvem:()=>tela(256,(x,n)=>{for(let i=0;i<120;i++){const a=Math.random()*TAU,d=Math.sqrt(Math.random()),r=n*(.05+Math.random()*.11)*(1.15-d*.6),cx=n/2+Math.cos(a)*d*n*.33,cy=n/2+Math.sin(a)*d*n*.2,g=x.createRadialGradient(cx-r*.2,cy-r*.25,0,cx,cy,r);g.addColorStop(0,'rgba(255,255,255,.26)');g.addColorStop(.6,'rgba(226,234,246,.12)');g.addColorStop(1,'rgba(200,214,236,0)');x.fillStyle=g;x.fillRect(0,0,n,n)}})};
export class Enxame{
  constructor(cena,tex,max,{soma=false,bola=false,ordem=10}={}){this.max=max;this.n=0;const g=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(1,1);g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv);
    this.a=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4);this.b=new THREE.InstancedBufferAttribute(new Float32Array(max*2),2);this.c=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4);for(const k of'abc'){this[k].setUsage(THREE.DynamicDrawUsage);g.setAttribute('i'+k,this[k])}
    const m=new THREE.ShaderMaterial({uniforms:{t:{value:tex}},transparent:true,depthWrite:false,depthTest:ordem<8,blending:soma?THREE.AdditiveBlending:THREE.NormalBlending,
      vertexShader:'attribute vec4 ia;attribute vec2 ib;attribute vec4 ic;varying vec2 v;varying vec4 k;void main(){v=uv;k=ic;float c=cos(ia.w),s=sin(ia.w);vec2 p=position.xy*ib;gl_Position=projectionMatrix*viewMatrix*vec4(ia.xyz+vec3(c*p.x-s*p.y,s*p.x+c*p.y,0.),1.);}',
      fragmentShader:bola?'uniform sampler2D t;varying vec2 v;varying vec4 k;void main(){vec4 q=texture2D(t,v);gl_FragColor=vec4(mix(k.rgb*q.r,vec3(1.),q.g),q.a*k.a);}':'uniform sampler2D t;varying vec2 v;varying vec4 k;void main(){gl_FragColor=texture2D(t,v)*k;}'});
    this.m=new THREE.Mesh(g,m);this.m.frustumCulled=false;this.m.renderOrder=ordem;cena.add(this.m)}
  limpa(){this.n=0}
  poe(x,y,z,l,a,rot,r,g,b,o){const i=this.n;if(i>=this.max)return;this.n++;const A=this.a.array,B=this.b.array,C=this.c.array,q=i*4;A[q]=x;A[q+1]=y;A[q+2]=z;A[q+3]=rot;B[i*2]=l;B[i*2+1]=a;C[q]=r;C[q+1]=g;C[q+2]=b;C[q+3]=o}
  manda(){this.m.geometry.instanceCount=this.n;this.m.visible=this.n>0;this.a.needsUpdate=this.b.needsUpdate=this.c.needsUpdate=true}
}
const mix=(a,b,k)=>a+(b-a)*k;
// Partículas: cada uma tem vida, velocidade, tamanho inicial e final e cor inicial e final
export class Efeitos{
  constructor(cena){this.fum=new Enxame(cena,TEX.fumaca(),420,{ordem:11});this.luz=new Enxame(cena,TEX.brilho(),700,{soma:true,ordem:12});this.anel=new Enxame(cena,TEX.anel(),30,{soma:true,ordem:12});this.l=[]}
  solta(o){if(this.l.length<1000)this.l.push({t:0,x:0,y:0,z:.4,vx:0,vy:0,a:0,va:0,atr:1.5,...o})}
  boom(x,y,g=1,z=.4){const R=Math.random;this.solta({q:'luz',x,y,z,vida:.16,s0:4.5*g,s1:2*g,c0:[1,.95,.8,1],c1:[1,.6,.2,0]});this.solta({q:'anel',x,y,z,vida:.36+.1*g,s0:.4*g,s1:4.4*g,c0:[1,.85,.6,.8],c1:[1,.4,.1,0]});
    const n=Math.min(26,7+g*7|0);for(let i=0;i<n;i++){const a=R()*TAU,v=(.4+R()*2.2)*g;this.solta({q:'fum',x:x+Math.cos(a)*.2*g,y:y+Math.sin(a)*.2*g,z,vx:Math.cos(a)*v,vy:Math.sin(a)*v-.8,a:R()*TAU,va:R()*2-1,vida:.5+R()*.6+g*.12,s0:(.5+R()*.5)*g,s1:(1.2+R()*.9)*g,c0:[1,.86+R()*.14,.5,1],c1:[.2,.18,.19,0],meio:i%3?[1,.5,.12,.85]:[.3,.25,.24,.8]})}
    for(let i=0;i<n*1.2;i++){const a=R()*TAU,v=(3+R()*7)*Math.sqrt(g);this.solta({q:'luz',x,y,z,vx:Math.cos(a)*v,vy:Math.sin(a)*v,vida:.25+R()*.45,s0:.34,s1:.05,c0:[1,.85,.45,1],c1:[1,.3,.05,0],atr:3})}}
  faisca(x,y,c=[1,.9,.6]){for(let i=0;i<3;i++){const a=Math.random()*TAU,v=2+Math.random()*4;this.solta({q:'luz',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,vida:.16,s0:.32,s1:.05,c0:[...c,1],c1:[...c,0]})}}
  passo(dt){this.fum.limpa();this.luz.limpa();this.anel.limpa();let j=0;for(const p of this.l){p.t+=dt;if(p.t>=p.vida)continue;this.l[j++]=p;const f=Math.exp(-p.atr*dt);p.vx*=f;p.vy*=f;p.x+=p.vx*dt;p.y+=p.vy*dt;p.a+=p.va*dt;const k=p.t/p.vida,s=mix(p.s0,p.s1,1-(1-k)*(1-k));let A=p.c0,B=p.c1,u=k;if(p.meio){if(k<.3){B=p.meio;u=k/.3}else{A=p.meio;u=(k-.3)/.7}}this[p.q].poe(p.x,p.y,p.z,s,s,p.a,mix(A[0],B[0],u),mix(A[1],B[1],u),mix(A[2],B[2],u),mix(A[3],B[3],u))}this.l.length=j;this.fum.manda();this.luz.manda();this.anel.manda()}
}
