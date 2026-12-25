const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const c=vm.createContext({assert,console,Math,Number,Set,Map})
vm.runInContext(fs.readFileSync('collision.js','utf8'),c)
vm.runInContext(`
 const centre=d=>2.7*Math.sin(d*.129+4)+1.15*Math.sin(d*.23)
 const w=new TrailCollisionWorld(),r=.43
 // Actual curved trail: rail segments on both sides, a few rocks on the shoulders.
 for(let d=0;d<35;d+=1){
  const a=centre(d),b=centre(d+1),angle=Math.atan2(-(1),b-a)
  for(const side of [-1,1])w.add(boxCollider((a+b)/2+side*2.3,-d-.5,.63,.10,angle))
 }
 const inLane=p=>Math.abs(p.x-centre(-p.z))<=NPC_LANE_LIMIT+1e-7
 for(const sign of [-1,1]){
  let p={x:centre(4),z:-4}
  for(let d=4;d<28;d+=.12){
   p=solveNPCMotion(w,p.x,p.z,centre(d)+sign*12,-d,r,centre)
   assert(inLane(p),'even a target beyond a rail remains in the trail')
   assert([...w.candidates(p.x,p.z,0,0,r)].every(c=>!penetration(c,p.x,p.z,r)))
  }
  assert(-p.z>25)
 }
 // Nearby player has no special lane-changing effect.
 for(const offset of [-.9,0,.9]){
  const d=12,actorX=centre(d),playerD=9.5
  const q=solveNPCMotion(w,actorX,-d,centre(d+.1),-d-.1,r,centre,[circleCollider(centre(playerD)+offset,-playerD,.42)])
  assert(Math.abs(q.x-centre(d+.1))<.001)
  assert(Math.abs(q.z+d+.1)<.001)
 }
 // Player and another NPC temporarily block the shoulder. Recovery cannot
 // push the hiker past the lane boundary.
 let p={x:centre(14)+.99,z:-14}
 for(let i=0;i<30;i++){
  const other=[circleCollider(centre(14)+.51,-14,.42),circleCollider(centre(14)-.63,-14,.43)]
  p=solveNPCMotion(w,p.x,p.z,centre(14)+4,-14,r,centre,other)
  assert(inLane(p))
 }
 console.log('Curved rail corridor, both edge targets, no proximity-driven sidesteps and crowded shoulder recovery passed.')
`,c)
