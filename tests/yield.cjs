const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const c=vm.createContext({assert,console,Math,Number,Set,Map,save:{quality:2}})
vm.runInContext(fs.readFileSync('collision.js','utf8'),c)
vm.runInContext(fs.readFileSync('performance.js','utf8'),c)
vm.runInContext(`
 const w=new TrailCollisionWorld(),r=.42
 const centre=d=>.18*Math.sin(d*.25)
 // Player must walk around the stationary person; no triggered sidestep.
 for(const direction of [1,-1]){
  const npc={x:0,d:4}
  let playerD=direction===1?0:8,playerX=0
  for(let frame=0;frame<120;frame++){
   const q=solveTrailMotion(w,playerX,-playerD,0,-(playerD+direction*.08),r,[circleCollider(npc.x,-npc.d,.43)])
   playerX=q.x;playerD=-q.z
   assert(Math.hypot(npc.x-playerX,npc.d-playerD)>=r+.43-1e-6)
  }
  assert(direction*(playerD-4)<-.84,'player stopped by NPC')
  for(let i=0;i<20;i++){
   const q=solveTrailMotion(w,playerX,-playerD,Math.min(1.02,playerX+.08),-playerD,r,[circleCollider(npc.x,-npc.d,.43)])
   playerX=q.x;playerD=-q.z
  }
  for(let i=0;i<90;i++){
   const q=solveTrailMotion(w,playerX,-playerD,1.02,-(playerD+direction*.08),r,[circleCollider(npc.x,-npc.d,.43)])
   playerX=q.x;playerD=-q.z
  }
  assert(direction*(playerD-4)>3.5,'player can manually go around the NPC')
 }
 assert.equal(typeof planYield,'undefined')
 assert.equal(typeof npcYield,'undefined')
 // Phone output does not collapse below one CSS pixel, even at Low/adapted.
 for(const [width,height] of [[390,844],[844,390],[360,780],[915,412]]){
  const low=sharpPixelRatio(width,height,3,true,false,0,.64)
  const high=sharpPixelRatio(width,height,3,true,false,2,1)
  assert(low>=1.1&&high>=low)
  assert(sharpPixelRatio(width,height,1,true,false,0,.64)===1)
 }
 console.log('No automatic sidesteps, manual passing in both directions, retained collision and sharp phone rendering passed.')
`,c)
