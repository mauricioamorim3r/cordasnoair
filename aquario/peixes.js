// Peixes: corpo com volume feito da própria silhueta, nado, nadadeiras e comportamento.
import * as THREE from 'three';
import {molha,U,TQ} from './agua.js';
import {PEIXES,come} from './vida.js';
import {nivelAreia} from './recife.js';
const u=v=>({value:v}),lim=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k;
const GORDO={palhaco:.098,patela:.07,amarelo:.062,grama:.098,cromis:.08};

function geometria(m,larg){const P=[],N=[],T=[],F=[],I=[],nx=96,ab=[-1,-.82,-.62],mi=16,vs=[...ab.map(v=>['b',v]),...Array.from({length:mi+1},(_,i)=>['c',-Math.cos(i/mi*Math.PI)]),...ab.map(v=>['t',-v]).reverse()];
  const C=m.corpo,em0=x=>{if(x<=C[0][0])return[C[0][1],C[0][2],0];for(let i=1;i<C.length;i++)if(x<=C[i][0]){let k=(x-C[i-1][0])/(C[i][0]-C[i-1][0]);return[mix(C[i-1][1],C[i][1],k),mix(C[i-1][2],C[i][2],k),1]}const f=C[C.length-1],k=lim((x-f[0])/.06);return[f[1],f[2],1-k]},em=x=>{let a=0,b=0,n=0;for(let i=-4;i<=4;i++){const w=5-Math.abs(i),q=em0(x+i*.009);a+=q[0]*w;b+=q[1]*w;n+=w}return[a/n,b/n,em0(x)[2]]};
  const comp=C[C.length-1][0]-C[0][0],esp=x=>{const t=lim((x-C[0][0])/comp),[a,b,k]=em(x);return larg*Math.pow(Math.sin(Math.PI*Math.pow(t,.62)*.94+.05),.75)*lim((a-b)/.12)*k+.0022};
  for(const l of[1,-1]){const b0=P.length/3;for(let i=0;i<=nx;i++){const x=-.5+i/nx,[t,b]=em(x),z=esp(x),fim=x>C[C.length-1][0];for(const[q,v]of vs){let y,k,f;if(q==='c'){y=mix(b,t,(v+1)/2);k=Math.sqrt(Math.max(0,1-v*v));f=fim?lim((x-C[C.length-1][0])/.05):0}else if(q==='t'){y=mix(t,m.y1,(v-.62)/.38+.02);k=0;f=lim((y-t)/.02)}else{y=mix(b,m.y0,(-v-.62)/.38+.02);k=0;f=lim((b-y)/.02)}
        P.push(x,y,l*(z*k+.0018));const d=(esp(x+.01)-esp(x-.01))/.02;const ch=q==='c'?1-f:0,n=new THREE.Vector3(-d*k*.8*ch,v*.95*ch,l*(ch?Math.max(.12,k):1)).normalize();N.push(n.x,n.y,n.z);T.push(x+.5,(y-m.y0)/(m.y1-m.y0));F.push(f,0)}}
    const w=vs.length;for(let i=0;i<nx;i++)for(let j=0;j<w-1;j++){const a=b0+i*w+j,b=a+1,c=a+w,d=c+1;l>0?I.push(a,c,b,b,c,d):I.push(a,b,c,b,d,c)}}
  const n1=I.length;for(const l of[1,-1]){const b0=P.length/3,[x0,y0,x1,y1]=m.nad,z=esp(m.raiz[0])*.93;for(let i=0;i<=8;i++)for(let j=0;j<=6;j++){P.push(mix(x0,x1,i/8),mix(y0,y1,j/6),l*z);N.push(0,.2,l);T.push(i/8,j/6);F.push(1,l)}for(let i=0;i<8;i++)for(let j=0;j<6;j++){const a=b0+i*7+j;I.push(a,a+7,a+1,a+1,a+7,a+8)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(T,2));g.setAttribute('aF',new THREE.Float32BufferAttribute(F,2));g.setIndex(I);g.addGroup(0,n1,0);g.addGroup(n1,I.length-n1,1);g.boundingSphere=new THREE.Sphere(new THREE.Vector3,.7);return{g,raiz:new THREE.Vector3(m.raiz[0],m.raiz[1],esp(m.raiz[0])*.93)}}

export class Especies{constructor(meta,tex){this.e={};for(const k in meta){const{g,raiz}=geometria(meta[k],GORDO[k]);this.e[k]={g,raiz,t:tex[k],n:tex[k+'Nad']}}}}
const NADO=`uniform float uFase,uAmp,uCurva,uPeit,uBat;uniform vec3 uRaiz;attribute vec2 aF;varying float vF;varying vec2 vUvP;
vec3 nada(vec3 p){float k=p.x+.5,a=uAmp*(.05+.95*k*k);p.z+=sin(k*5.2-uFase)*a+uCurva*(k-.35)*(k-.35);return p;}\n`;
function material(esp,un,peit){return molha(new THREE.MeshPhysicalMaterial({map:peit?esp.n:esp.t,roughness:.6,metalness:0,specularIntensity:.55,alphaTest:.28,alphaToCoverage:true,side:peit?THREE.DoubleSide:THREE.FrontSide}),peit?'peit':'peixe',{env:.3,u:un,vc:NADO,
  vn:'{float k=position.x+.5,a=uAmp*(.05+.95*k*k),d=cos(k*5.2-uFase)*5.2*a+uCurva*2.*(k-.35);objectNormal=normalize(vec3(objectNormal.x-d*objectNormal.z,objectNormal.y,objectNormal.z+d*objectNormal.x));}',
  v:`vF=aF.x;vUvP=uv;if(abs(aF.y)>.5){vec3 r=vec3(uRaiz.xy,uRaiz.z*aF.y),q=position-r;float l=length(q.xy),a=uPeit+uBat*sin(uFase*1.35+aF.y*.9-l*7.);q=vec3(q.x*cos(a),q.y+uBat*.25*l*cos(uFase*1.35+aF.y),aF.y*(q.x*sin(a)+.004));transformed=nada(r+q);}else{transformed=nada(position);transformed.z+=aF.x*.012*sin(position.x*24.-uFase*1.6+position.y*9.)*(.4+uAmp*4.);}`,
  fc:'uniform float uPalido,uPintas;varying float vF;varying vec2 vUvP;float gH;\n',
  cor:`gH=dot(diffuseColor.rgb,vec3(.33));diffuseColor.rgb*=vec3(1.66,1.34,1.38);{float l=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(l)*.85+.05,uPalido);if(uPintas>.02&&vF<.5){vec2 g=vUvP*vec2(46.,26.),i=floor(g),f=fract(g)-.5;float r=h31(vec3(i,3.));vec2 o=vec2(h31(vec3(i,5.)),h31(vec3(i,8.)))*.5-.25;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95),step(1.-uPintas*.55,r)*smoothstep(.2,.12,length(f-o)));}}`,
  nor:`{vec2 a=dFdx(vMapUv),b=dFdy(vMapUv);float s=max(1.,.0011/max(1e-7,length(a)+length(b))),k=vF>.5?.009:.0115;vec3 w=vec3(.33);normal=relevoP(normal,gH,gH+(dot(texture2D(map,vMapUv+a*s).rgb,w)-gH)/s,gH+(dot(texture2D(map,vMapUv+b*s).rgb,w)-gH)/s,k);}`,ao:'(vF>.5?1.:.68+.32*smoothstep(-.85,.45,normal.y))',bri:`totalEmissiveRadiance+=diffuseColor.rgb*vF*.10*uAzul;{float f=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);totalEmissiveRadiance+=diffuseColor.rgb*f*.10*uAzul;}`})}

const v0=new THREE.Vector3,v1=new THREE.Vector3,v2=new THREE.Vector3;
export class Cardume{
  constructor(cena,especies,rel,recife){this.G=new THREE.Group();cena.add(this.G);this.esp=especies;this.rel=rel;this.recife=recife;this.m=new Map;this.comida=[];this.mao=null;this.rosto=0;
    const g=new THREE.IcosahedronGeometry(1,1);this.gr=new THREE.InstancedMesh(g,molha(new THREE.MeshStandardMaterial({color:'#a8502a',roughness:.9}),'racao'),260);this.gr.count=0;this.gr.frustumCulled=false;this.gr.castShadow=true;cena.add(this.gr)}
  novo(p,entrada){const e=this.esp.e[p.esp],un={uFase:u(Math.random()*9),uAmp:u(.05),uCurva:u(0),uPeit:u(.5),uBat:u(.3),uRaiz:u(e.raiz),uPalido:u(0),uPintas:u(0)},o=new THREE.Mesh(e.g,[material(e,un,false),material(e,un,true)]);const tam=PEIXES[p.esp].tam*(.92+((p.id*37)%17)/100);o.scale.setScalar(tam);o.castShadow=true;o.receiveShadow=true;const g=new THREE.Group();g.add(o);g.rotation.order='YZX';this.G.add(g);
    const b={p,g,o,un,tam,pos:new THREE.Vector3(entrada?0:(Math.random()-.5)*8,entrada?TQ.y-.5:2.4+Math.random()*2,entrada?1.2:.6+Math.random()*1.2),vel:new THREE.Vector3(Math.random()-.5,0,0),alvo:new THREE.Vector3,troca:0,rumo:Math.random()*6.28,inc:0,giro:0,vmax:1,q:Math.random()*100,rapido:0};for(let i=0;i<20&&this.rel.longe(b.pos.x,b.pos.y,b.pos.z)<.5;i++)b.pos.set((Math.random()-.5)*9,2+Math.random()*2.6,.8+Math.random()*1.2);b.alvo.copy(b.pos);this.m.set(p.id,b);return b}
  joga(x,z,n,g){for(let i=0;i<n&&this.comida.length<258;i++)this.comida.push({p:new THREE.Vector3(lim(x+(Math.random()-.5)*.7,-5.8,5.8),TQ.y-.02,lim(z+(Math.random()-.5)*.7,-2,2.5)),v:0,g:g/n,t:0,w:.5+Math.random()*1.2,q:Math.random()*6.28,r:.021+Math.random()*.012,no:false})}
  casa(b){const a=[...this.recife.mapa.entries()];const e=this.estado.corais.find(c=>c.esp==='anemona'&&c.vivo&&this.recife.mapa.has(c.id));if(b.p.esp==='palhaco'&&e){const l=this.recife.lugar(e.lugar);return v1.set(l[0],l[1]+.55,l[2]+.35)}if(b.p.esp==='grama')return v1.set(-1.1,1.25,.6);return null}
  escolhe(b,noite){const c=this.casa(b),R=()=>Math.random();if(noite){if(b.p.esp==='palhaco'&&c)b.alvo.copy(c).add(v0.set((R()-.5)*.4,-.1,(R()-.5)*.3));else b.alvo.set(((b.p.id*2.37)%1*2-1)*4.4+(R()-.5)*.4,.95+((b.p.id*.71)%1)*.7,1.15+(R()-.5)*.3);b.troca=14+R()*20;return}
    if(c){b.alvo.copy(c).add(v0.set((R()-.5)*1.7,(R()-.25)*.9,(R()-.2)*.9));b.troca=1.5+R()*4;return}
    if(b.p.esp==='cromis'){if(!this.guia||this.tg<0){this.guia=new THREE.Vector3((R()-.5)*8,3.5+R()*1.2,.3+R()*1.5);this.tg=6+R()*8}b.alvo.copy(this.guia).add(v0.set(Math.sin(b.p.id*2.4)*.85,Math.sin(b.p.id*1.3)*.42,Math.cos(b.p.id*3.1)*.6));b.troca=1+R()*2;return}
    // cirurgiões cruzam o aquário e param para pastar na rocha
    if(R()<.33){const l=this.recife.lugar(R()*8|0);b.alvo.set(l[0]+(R()-.5)*.8,l[1]+.35,l[2]+.55);b.pasta=1;b.troca=4+R()*4}else{b.pasta=0;b.alvo.set((b.pos.x>0?-1:1)*(2.6+R()*2.6),1.3+R()*3.3,.9+R()*1.3);b.troca=5+R()*5}}
  passo(e,dt,noite){this.estado=e;this.tg=(this.tg??0)-dt;const ids=new Set;const t=performance.now()/1000;
    // comida afunda, é levada pela corrente e vira detrito se ninguém come
    for(const c of this.comida){c.t+=dt;if(c.no){continue}c.v+=((c.t<1.2+c.w?0:-.30*c.w)-c.v)*dt*1.5;c.p.y+=c.v*dt;c.p.x+=(U.uCorrente.value.x*.35+Math.sin(t*.7+c.q)*.06)*dt;c.p.z+=Math.cos(t*.6+c.q)*.05*dt;c.p.x=lim(c.p.x,-5.9,5.9);c.p.z=lim(c.p.z,-2.6,2.65);const f=Math.max(nivelAreia(c.p.x,c.p.z),this.rel.topo(c.p.x,c.p.z)>c.p.y+.3?0:this.rel.topo(c.p.x,c.p.z))+.02;if(c.p.y<f){c.p.y=f;c.no=true}}
    this.comida=this.comida.filter(c=>{if(c.comido)return false;if(c.t>75){e.det+=c.g;return false}return true});
    const M=new THREE.Matrix4;this.comida.forEach((c,i)=>{M.makeRotationY(c.q).scale(v0.set(c.r,c.r*.62,c.r)).setPosition(c.p);this.gr.setMatrixAt(i,M)});this.gr.count=this.comida.length;this.gr.instanceMatrix.needsUpdate=true;
    for(const p of e.peixes){ids.add(p.id);const b=this.m.get(p.id)||this.novo(p,this.pronto);this.anda(b,e,dt,noite,t)}this.pronto=true;
    for(const[id,b]of this.m)if(!ids.has(id)){this.G.remove(b.g);b.o.material.forEach(m=>m.dispose());this.m.delete(id)}}
  anda(b,e,dt,noite,t){const p=b.p,un=b.un,L=b.tam,k=PEIXES[p.esp];b.q+=dt;un.uPalido.value+=((p.vivo?lim((p.estresse-.5)*.7,0,.5)+(noite?.12:0):.75)-un.uPalido.value)*dt*.8;un.uPintas.value=lim(p.ictio*1.1);
    if(!p.vivo){ // morto: perde o equilíbrio e boia de lado
      b.vel.multiplyScalar(1-dt);b.vel.y+=((TQ.y-.16-b.pos.y)*.25-b.vel.y)*dt;b.pos.addScaledVector(b.vel,dt);b.pos.y=Math.min(b.pos.y,TQ.y-.14);b.rola=mix(b.rola||0,2.6,dt*.3);un.uAmp.value*=1-dt;un.uBat.value*=1-dt;b.g.position.copy(b.pos);b.g.rotation.set(b.rola,b.rumo,0);return}
    b.troca-=dt;if(b.troca<=0||(b.noite!==noite))this.escolhe(b,noite);b.noite=noite;const v=v0;let vel=(noite?.18:.62+.35*k.tam)*(1-.45*p.estresse)*(p.reserva<.3?.7:1),forca=1.6;
    const sufoca=e.a.o2<4.3;if(sufoca){b.alvo.y=TQ.y-.28;vel*=.6}
    // comida à vista
    let alvo=b.alvo,m=null,md=1e9,boca=b.pos;if(p.fome>.06&&!noite){for(const c of this.comida){if(c.comido)continue;const d=c.p.distanceTo(b.pos);if(d<md&&!(p.esp==='cromis'&&c.no)&&(this.rel.longe(c.p.x,c.p.y,c.p.z)>.08||d<1)){md=d;m=c}}if(m&&md<4+p.fome*8){alvo=m.p;vel=1.3+1.5*p.fome+Math.min(1,md);forca=5;
        const bx=b.pos.x-Math.cos(b.rumo)*L*.46,bz=b.pos.z+Math.sin(b.rumo)*L*.46;boca=v2.set(bx,b.pos.y,bz);if(Math.hypot(m.p.x-bx,m.p.y-b.pos.y,m.p.z-bz)<.13+L*.09){m.comido=true;come(e,p,m.g);this.aoComer?.(b)}}else m=null}
    // mão perto do vidro: parada, desperta curiosidade; rápida, assusta
    const h=this.mao;if(h&&!m){const d=Math.hypot(h.x-b.pos.x,h.y-b.pos.y);if(h.vel>7&&d<3.2){if(b.rapido<.4)p.susto=lim((p.susto||0)+.12);b.rapido=1;b.alvo.set(lim(b.pos.x+(b.pos.x-h.x)*2.2,-5,5),lim(b.pos.y+(Math.random()-.5),1,5),.2);b.troca=1.5;alvo=b.alvo}else if(h.calma>.8&&d<5&&!noite&&p.esp!=='grama'&&(p.susto||0)<.3){alvo=v1.set(h.x+Math.sin(p.id*2.1+t*.3)*.75,h.y+Math.cos(p.id*1.7+t*.23)*.5,TQ.z-.42-((p.id*.37)%1)*.5);vel*=1.15}}
    else if(!m&&this.rosto>.5&&p.fome>.45&&!noite&&p.esp!=='grama'&&(p.id+Math.floor(t/9))%3===0)alvo=v1.set(b.alvo.x*.5,lim(b.alvo.y,2.4,4.4),TQ.z-.6); // reconhece quem dá comida
    b.rapido=Math.max(0,b.rapido-dt*.8);vel+=b.rapido*4.2;forca+=b.rapido*9;
    v.copy(alvo).sub(m?boca:b.pos);const d=v.length();v.multiplyScalar(vel*Math.min(1,d/.55)/Math.max(.001,d));
    // desvia da rocha, do vidro e dos vizinhos
    const r=.16+L*.42,R=(x,y,z)=>this.rel.longe(x,y,z),q=b.pos,lo=R(q.x,q.y,q.z);if(lo<r+.35){const h2=.12,gx=R(q.x+h2,q.y,q.z)-R(q.x-h2,q.y,q.z),gy=R(q.x,q.y+h2,q.z)-R(q.x,q.y-h2,q.z),gz=R(q.x,q.y,q.z+h2)-R(q.x,q.y,q.z-h2)+.03,n=Math.hypot(gx,gy,gz)||1,f=lim((r+.35-lo)/.5)*1.9*(m||b.pasta?.55:1);v.x+=gx/n*f;v.y+=gy/n*f;v.z+=gz/n*f}
    const bord=(x,l,s)=>x>l?-(x-l)*s:x<-l?(-l-x)*s:0;v.x+=bord(q.x,5.75-L*.45,5);v.z+=bord(q.z,2.55-L*.12,5);const teto=TQ.y-.16-L*.2,chao=nivelAreia(q.x,q.z)+.1+L*.22;if(q.y>teto)v.y-=(q.y-teto)*6;if(q.y<chao)v.y+=(chao-q.y)*6;
    for(const o of this.m.values())if(o!==b&&o.p.vivo){const x=q.x-o.pos.x,y=q.y-o.pos.y,z=q.z-o.pos.z,dd=Math.hypot(x,y,z),mn=(L+o.tam)*.46;if(dd<mn&&dd>.001){const f=(mn-dd)/mn*(m?.7:1.3)/dd;v.x+=x*f;v.y+=y*f;v.z+=z*f}}
    v.y=lim(v.y,-1.1,1.1);if(p.ictio>.3&&Math.sin(b.q*.9)>.985){b.rapido=.7}
    b.vel.lerp(v,1-Math.exp(-dt*forca));b.vel.x+=U.uCorrente.value.x*.05*dt;b.pos.addScaledVector(b.vel,dt);b.pos.x=lim(b.pos.x,-5.9,5.9);b.pos.y=lim(b.pos.y,.4,TQ.y-.1);b.pos.z=lim(b.pos.z,-2.6,2.66);
    const pl=Math.hypot(b.vel.x,b.vel.z),sp=b.vel.length();
    // o corpo aponta para onde nada; parado, fica de lado para o vidro
    let quer=b.rumo;if(pl>.09)quer=Math.atan2(b.vel.z,-b.vel.x);let dr=((quer-b.rumo+Math.PI)%6.28318+6.28318)%6.28318-Math.PI;const mg=(2.2+sp*2.4)*(m?1.6:1)+b.rapido*8,g=lim(dr*3.4,-mg,mg);b.giro+=(g-b.giro)*(1-Math.exp(-dt*7));b.rumo+=b.giro*dt;
    const inc=m||pl>.15?Math.atan2(b.vel.y,Math.max(.35,pl)):b.vel.y*.3;b.inc+=(lim(inc,-.75,.75)+(sufoca?.5:0)-b.inc)*(1-Math.exp(-dt*4));
    const bate=noite?.5:1;un.uFase.value+=dt*(2.2+sp*7.2/Math.max(.6,L))*bate*(sufoca?1.7:1);un.uAmp.value+=((.012+lim(sp*.028+b.rapido*.03,0,.075))*(p.esp==='palhaco'?1.35:1)-un.uAmp.value)*dt*4;un.uCurva.value+=(lim(-b.giro*.075,-.32,.32)-un.uCurva.value)*dt*6;
    const len=lim(1-sp/1.4);un.uPeit.value=.32+.5*len;un.uBat.value=.12+.42*len+(p.esp==='palhaco'?.12:0);
    b.g.position.copy(b.pos);b.g.position.y+=Math.sin(b.q*1.3)*.018;b.g.rotation.set(-b.giro*.06+(noite&&p.esp!=='palhaco'?.12*Math.sin(p.id):0)+(p.saude<.35?.35*Math.sin(b.q*.8):0),b.rumo,-b.inc)}
  acha(raio){let m=null,d=1e9;for(const b of this.m.values()){const x=raio.distanceSqToPoint(b.pos);if(x<(b.tam*.45)**2+.03&&b.pos.distanceTo(raio.origin)<d){d=b.pos.distanceTo(raio.origin);m=b.p.id}}return m}
}
