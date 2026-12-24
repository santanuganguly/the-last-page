const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
for(const [innerWidth,innerHeight] of [[390,844],[844,390]]){
 const events={},elements={}
 for(const id of ['stick','runKey','centerKey','lookPad']){
  const attrs={};elements[id]={attrs,firstChild:{style:{}},setAttribute(k,v){attrs[k]=v},setPointerCapture(){},
   getBoundingClientRect(){return {left:12,top:innerHeight-112,width:100,height:100}},closest(sel){return id==='lookPad'?null:this}}
 }
 const c=vm.createContext({assert,innerWidth,innerHeight,Math,mode:'walk',visual:'trail',paused:false,joy:[0,0],drag:null,yaw:0,pitch:0,
  max:Math.max,min:Math.min,hypot:Math.hypot,sin:Math.sin,cos:Math.cos,pi:Math.PI,
  clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),
  $:id=>elements[id],matchMedia:()=>({matches:true}),navigator:{maxTouchPoints:2},addEventListener:(type,fn)=>events[type]=fn,
  document:{hidden:false,addEventListener:(type,fn)=>events[type]=fn}})
 const src=fs.readFileSync('trail.js','utf8')
 vm.runInContext(src.slice(src.indexOf('let touch=null,touchRun=false')),c)
 const evt=(pointerId,x,y,target)=>({pointerId,clientX:x,clientY:y,target,pointerType:'touch',preventDefault(){}})
 const e1=evt(1,62,innerHeight-100,elements.stick)
 elements.stick.onpointerdown(e1)
 assert(c.joy[1]>.5)
 events.pointerdown(evt(2,innerWidth*.75,innerHeight*.5,elements.lookPad))
 events.pointermove(evt(2,innerWidth*.75+80,innerHeight*.5-40,elements.lookPad))
 assert(vm.runInContext('Math.abs(aimX)>.2 && Math.abs(aimY)>.1',c))
 assert(c.joy[1]>.5,'look pointer must not cancel movement')
 elements.stick.onpointerup(e1)
 assert(c.joy.every(n=>n===0))
 assert(vm.runInContext('drag[0]===2',c))
 c.onpointerup(evt(2,0,0,elements.lookPad))
 assert(vm.runInContext('drag===null',c))
 elements.runKey.onclick()
 assert.strictEqual(elements.runKey.attrs['aria-pressed'],'true')
 events.orientationchange()
 assert.strictEqual(elements.runKey.attrs['aria-pressed'],'false')
 assert(c.joy.every(n=>n===0))
 elements.centerKey.onclick()
 assert(vm.runInContext('aimX===0 && aimY===0',c))
 console.log(innerWidth+'x'+innerHeight+' independent joystick / look, cancellation, orientation and run control passed')
}
