const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const c=vm.createContext({assert,console,Math,Number,Set,Map,save:{quality:2}})
vm.runInContext(fs.readFileSync('collision.js','utf8'),c)
vm.runInContext(fs.readFileSync('performance.js','utf8'),c)
vm.runInContext(`
 const w=new TrailCollisionWorld(),r=.42
 const centre=d=>.18*Math.sin(d*.25)
 // Directly approach a stationary hiker, including reverse walking.
 for(const direction of [1,-1]){
  const npc={x:centre(4),d:4},state={}
  let playerD=direction===1?0:8,playerX=centre(playerD)
  for(let frame=0;frame<300;frame++){
   const oldD=playerD,nextD=playerD+direction*.08
   const desiredX=centre(nextD)
   const q=solveTrailMotion(w,playerX,-playerD,desiredX,-nextD,r,[circleCollider(npc.x,-npc.d,.43)])
   playerX=q.x;playerD=-q.z
   const side=planYield(state,npc.x,npc.d,playerX,playerD,centre,
    tx=>solveNPCMotion(w,npc.x,-npc.d,tx,-npc.d,.43,centre,[circleCollider(playerX,-playerD,r)]).x,.05,true)
   const nx=approachValue(npc.x,centre(npc.d)+(side??0),.0825)
   const step=solveNPCMotion(w,npc.x,-npc.d,nx,-npc.d,.43,centre,[circleCollider(playerX,-playerD,r)])
   npc.x=step.x;npc.d=-step.z
   assert(Math.abs(npc.x-centre(npc.d))<=NPC_LANE_LIMIT+1e-7)
   assert(Math.hypot(npc.x-playerX,npc.d-playerD)>=r+.43-1e-6)
   if(direction*(playerD-4)>4)break
  }
  assert(direction*(playerD-4)>3.5,'NPC steps aside and player passes')
  assert.equal(state.yieldPlan,null,'NPC releases yield after player passes')
 }
 // Left shoulder has a wall, so the hiker must use the open right shoulder.
 const wall=w.add(boxCollider(-1, -4,.35,3,0))
 const state={}
 const side=planYield(state,0,4,0,1,d=>0,
   tx=>solveTrailMotion(w,0,-4,tx,-4,.43).x,.05,true)
 assert(side>1&&side<=NPC_LANE_LIMIT,'choose unobstructed shoulder rather than clipping wall')
 const same=planYield(state,.1,4,0,1.1,d=>0,tx=>tx,.05,true)
 assert(same>1&&same<=NPC_LANE_LIMIT,'hold chosen shoulder, not oscillate')
 assert.equal(planYield(state,1.42,4,0,9,d=>0,tx=>tx,.05,true),null)
 // Phone output does not collapse below one CSS pixel, even at Low/adapted.
 for(const [width,height] of [[390,844],[844,390],[360,780],[915,412]]){
  const low=sharpPixelRatio(width,height,3,true,false,0,.64)
  const high=sharpPixelRatio(width,height,3,true,false,2,1)
  assert(low>=1.1&&high>=low)
  assert(sharpPixelRatio(width,height,1,true,false,0,.64)===1)
 }
 console.log('NPC yields, player passes in both directions, blocked-side selection, stable lane and sharp portrait/landscape pixel floor passed.')
`,c)
