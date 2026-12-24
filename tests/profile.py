import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':480,'height':300})
 p.on('pageerror',lambda e:print('ERROR',e,e.stack[:220],flush=True))
 p.on('console',lambda m:print(m.text[:140],flush=True) if m.type=='error' else None)
 p.add_init_script("""localStorage.setItem('lastPageV12',JSON.stringify({sound:false,quality:1}));window.times=[];let raf=requestAnimationFrame;window.requestAnimationFrame=f=>raf(t=>{if(f.name==='tick')times.push(t);f(t)})""")
 p.goto(os.getenv('GAME_URL','http://localhost:4111/'),wait_until='commit')
 p.wait_for_function("document.querySelector('#actions button') && !document.querySelector('#loaderOverlay')?.offsetWidth",timeout=90000)
 print('menu',p.evaluate('[performance.now(),performance.getEntriesByType("resource").reduce((s,e)=>s+e.encodedBodySize,0)]'),flush=True)
 p.evaluate("document.querySelectorAll('#actions button')[1].click()")
 p.wait_for_function("typeof ren!=='undefined'&&ren&&mode==='walk'&&expedition?.dog&&ren.info.render.frame>=10&&!document.querySelector('#loaderOverlay')?.offsetWidth",timeout=120000)
 p.evaluate('times.length=0')
 p.wait_for_function('times.length>=12',timeout=180000)
 print(p.evaluate('[ren.info.render,ren.info.memory,times.slice(1).map((t,i)=>t-times[i]),performance.getEntriesByType("resource").filter(e=>e.name.includes("chars/")).map(e=>e.name)]'))
 # Estimate unique allocated geometry and texture payloads, excluding driver overhead.
 print(p.evaluate("""()=>{
  const buffers=new Set(),maps=new Set()
  scene.traverse(o=>{
   const g=o.geometry
   if(g) for(const attr of [g.index,...Object.values(g.attributes),...Object.values(g.morphAttributes).flat(),o.instanceMatrix,o.instanceColor]){
     if(attr)buffers.add(attr.array.buffer)
   }
   for(const mat of [o.material].flat())if(mat){
    for(const value of Object.values(mat))if(value?.isTexture)maps.add(value)
   }
   if(o.skeleton?.boneTexture)maps.add(o.skeleton.boneTexture)
  })
  let bytes=0
  for(const tex of maps){
    if(tex.isCompressedTexture)bytes+=tex.mipmaps.reduce((n,m)=>n+m.data.byteLength,0)
    else if(tex.image)bytes+=tex.image.data?.byteLength||tex.image.width*tex.image.height*4*(tex.generateMipmaps?4/3:1)
  }
  return {bufferBytes:[...buffers].reduce((n,b)=>n+b.byteLength,0),textureBytes:Math.round(bytes)}
 }"""))
