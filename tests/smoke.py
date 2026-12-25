"""Run against a local HTTP server. Use real asset decoders but skip rasterization for route checks."""
from playwright.sync_api import sync_playwright
import os
url=os.getenv('GAME_URL','http://localhost:4111/')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':480,'height':300})
 errors=[]
 p.on('pageerror',lambda e:errors.append(e.stack))
 p.add_init_script("localStorage.setItem('lastPageV12',JSON.stringify({sound:false,quality:1}))")
 p.goto(url)
 p.wait_for_function("document.querySelector('#actions button')")
 assert p.evaluate("typeof ren!=='undefined'&&!ren")
 assert not p.evaluate("performance.getEntriesByType('resource').some(e=>/glb|voices|alpine|animals/.test(e.name))")
 p.evaluate("rendererReady();ren.render=()=>{ren.info.render.frame++}")
 p.evaluate("$('actions').firstChild.click()")
 assert p.evaluate("mode==='film'&&pc===0")
 checkpoint=p.evaluate('JSON.stringify(save.progress)')
 p.evaluate('home()')
 for i in range(18):
  p.evaluate("""i=>{
   home()
   $('actions').children[2].click()
   const button=$('box').querySelectorAll('button')[i]
   console.log(button.textContent)
   button.click()
  }""",i)
  p.wait_for_function("!Stream.busy || !document.getElementById('retryLoad').hidden",timeout=35000)
  print(i,p.evaluate("[eventNow.task,visual,Stream.busy,$('loaderPct').textContent]"),errors,flush=True)
  assert not errors and not p.evaluate('Stream.busy')
  assert p.evaluate('JSON.stringify(save.progress)')==checkpoint
  if i==0:
   assert p.evaluate("!!expedition.dog?.crown && !!expedition.dog.nose")
   p.evaluate('settings()')
   for q,label in [(0,'Low'),(2,'High'),(1,'Medium')]:
    p.locator('#box button').filter(has_text=label).click()
    assert p.evaluate('save.quality')==q
    assert p.evaluate('ren.shadowMap.enabled')==bool(q)
   p.evaluate('closeBox()')
   assert p.evaluate("Array.from(document.querySelectorAll('#breakList button')).map(b=>b.title).join(',')==='Drink water,Wave hello'")
   for k in 'pgctm':
    assert p.evaluate('k=>{startBreak(k);return !expedition.breakTime}',k)
   for k in 'hy':
    assert p.evaluate("""k=>{
      startBreak(k)
      if(!expedition.breakTime)return false
      for(let i=0;i<120&&expedition.breakTime;i++) update(.05)
      return !expedition.breakTime && party[0].position.toArray().every(Number.isFinite)
    }""",k),k
 assert not errors
 p.route('**/traildog.glb*',lambda r:r.abort())
 p.evaluate('home();enterTrailPreview()')
 p.wait_for_function("!document.getElementById('retryLoad').hidden")
 assert p.evaluate("$('loaderPct').textContent.includes('Chai')")
 p.unroute('**/traildog.glb*')
 p.click('#retryLoad')
 p.wait_for_selector('#actions button')
 p.add_init_script("HTMLCanvasElement.prototype.getContext=new Proxy(HTMLCanvasElement.prototype.getContext,{apply:(fn,obj,args)=>args[0]==='webgl2'?null:fn.apply(obj,args)})")
 p.reload()
 p.wait_for_selector('#actions button')
 p.get_by_role('button',name='Try the trail').click()
 p.wait_for_function("document.getElementById('box').textContent.includes('WebGL 2')")
 print('Retry and compatibility OK')
