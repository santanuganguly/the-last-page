const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const c=vm.createContext({assert,Math,Number,console,at:4,eventNow:{task:'shops'},save:{quality:0}})
const terrain=fs.readFileSync('trail.js','utf8'),ascent=fs.readFileSync('ascent.js','utf8')
vm.runInContext(`
 const {sin,cos,abs,min,max,hypot}=Math,pi=Math.PI
 const clamp=(v,a,b)=>min(b,max(a,v))
 const smooth=(a,b,v)=>{const u=clamp((v-a)/(b-a),0,1);return u*u*(3-2*u)}
`+terrain.slice(terrain.indexOf('const course='),terrain.indexOf('const load='))+
ascent.slice(ascent.indexOf('let flights=[]'),ascent.indexOf('function buildStairs'))+
fs.readFileSync('performance.js','utf8'),c)
vm.runInContext(`
 grade(at)
 assert.equal(cameraShakeScale,.01)
 const bobState={},baseline=stableWalkView(bobState,course(2),2,0,0,0,0,0,0,false)
 for(let i=0;i<180;i++){
  const view=stableWalkView(bobState,course(2),2,1/60,i*.3,1,i/60,0,0,false)
  assert(Math.abs(view.x-baseline.x)<=.00034001)
  assert(Math.abs(view.y-baseline.y)<=.00030001)
  assert(Math.abs(view.roll)<=.00004501)
 }
 // Real stair geometry: slow steps in both directions, including its ends.
 for(const direction of [1,-1])for(const fps of [30,60,120]){
  const state={},dt=1/fps,travel=1.3*dt
  let prev=null,worst=0,rough=0,oldGround
  for(let i=0;i<Math.round(20/travel);i++){
   const d=direction===1?i*travel:20-i*travel,x=course(d)
   const ground=height(x,d)
   const v=stableWalkView(state,x,d,dt,d*4.2,1,i*dt,0,0,direction===-1)
   if(prev){worst=Math.max(worst,Math.abs(v.y-prev.y));rough=Math.max(rough,Math.abs(ground-oldGround))}
   assert(Object.values(v).every(Number.isFinite))
   prev=v;oldGround=ground
  }
  assert(worst<rough*.65,'eye must be smoother than discrete tread height')
 }
 const state={}
 stableWalkView(state,course(45),45,.016,0,0,0,0,0,false)
 const reset=stableWalkView(state,course(0),0,.016,0,0,0,0,0,false)
 assert(Math.abs(reset.y-height(course(0),0,false,true)-1.605)<.001)
 const stops=[{d:9,required:true,used:false},{d:14,required:true,used:false}]
 assert.equal(limitTrailAdvance(7.4,8,stops),7.5)
 assert.equal(limitTrailAdvance(7.5,8,stops),7.5)
 assert.equal(limitTrailAdvance(7.5,6,stops),6)
 stops[0].used=true
 assert.equal(limitTrailAdvance(7.5,9,stops),9)
 console.log('1% head-bob and roll, smooth continuous stair traversal in both directions, distance reset and required-stop clamping passed.')
`,c)
