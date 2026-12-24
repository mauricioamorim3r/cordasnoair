// Mede a profundidade de uma foto da câmera, neste aparelho, fora da linha principal para não travar a imagem.
// Modelo: Depth Anything V2 Small (Apache 2.0), 27 MB, baixado uma vez e guardado no navegador.
const ORT='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/',MOD='https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/main/onnx/model_quantized.onnx';
let ort,s;
async function abrir(){ort=await import(ORT+'ort.wasm.min.mjs');ort.env.wasm.wasmPaths=ORT;ort.env.wasm.numThreads=self.crossOriginIsolated?Math.min(4,navigator.hardwareConcurrency||1):1;
  const c=self.caches?await caches.open('cordas-v1').catch(()=>null):null;let r=c&&await c.match(MOD),b;if(r)b=await r.arrayBuffer();
  else{r=await fetch(MOD);if(!r.ok)throw Error('modelo '+r.status);const T=+r.headers.get('content-length')||27258801,l=r.body.getReader(),p=[];let n=0;for(;;){const{done,value}=await l.read();if(done)break;p.push(value);n+=value.length;postMessage({carga:Math.min(1,n/T)})}b=await new Blob(p).arrayBuffer();c?.put(MOD,new Response(b)).catch(()=>{})}
  s=await ort.InferenceSession.create(b,{executionProviders:['wasm'],graphOptimizationLevel:'all'});postMessage({pronto:true})}
const pronto=abrir().catch(e=>postMessage({erro:String(e?.message||e)}));
onmessage=async({data:{id,w,h,px}})=>{await pronto;if(!s)return postMessage({id,erro:'sem modelo'});
  try{const x=new Float32Array(3*w*h),m=[.485,.456,.406],e=[.229,.224,.225];for(let c=0;c<3;c++)for(let i=0;i<w*h;i++)x[c*w*h+i]=(px[i*4+c]/255-m[c])/e[c];
    const o=await s.run({[s.inputNames[0]]:new ort.Tensor('float32',x,[1,3,h,w])}),t=o[s.outputNames[0]],[,H,W]=t.dims,d=Float32Array.from(t.data);postMessage({id,m:{w:W,h:H,d}},[d.buffer])}catch(e){postMessage({id,erro:String(e?.message||e)})}};
