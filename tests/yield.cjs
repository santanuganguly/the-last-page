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
    tx=>solveNPCMotion(w,npc.x,-npc.d,tx,-npc.d,.43,centre,[circleCollider(playerX,-playerD,r)]).x,.05,true,NPC_LANE_LIMIT,direction,direction)
   const nx=approachValue(npc.x,centre(npc.d)+(side??0),NPC_YIELD_SPEED*.05)
   const step=solveNPCMotion(w,npc.x,-npc.d,nx,-npc.d,.43,centre,[circleCollider(playerX,-playerD,r)])
   npc.x=step.x;npc.d=-step.z
   assert(Math.abs(npc.x-centre(npc.d))<=.95,'minimum body clearance, not an extreme sidestep')
   assert(Math.hypot(npc.x-playerX,npc.d-playerD)>=r+.43-1e-6)
   if(direction*(playerD-4)>4)break
  }
  assert(direction*(playerD-4)>3.5,'NPC steps aside and player passes')
  assert.equal(state.yieldPlan,null,'NPC releases yield after player passes')
 }
 // Left shoulder has a wall, so the hiker must use the open right shoulder.
 const wall=w.add(boxCollider(-1, -4,.35,3,0))
 const state={}
 const side=planYield(state,0,4,0,2,d=>0,
   tx=>solveTrailMotion(w,0,-4,tx,-4,.43).x,.05,true)
 assert(side>=.89&&side<=.94,'choose the closest clear shoulder')
 const same=planYield(state,.1,4,.15,2.1,d=>0,tx=>tx,.05,true)
 assert.equal(same,side,'hold chosen shoulder, not oscillate')
 assert.equal(planYield(state,.90,4,0,4.55,d=>0,tx=>tx,.05,true),side,'hold until fully passed')
 assert.equal(planYield(state,.90,4,0,5.2,d=>0,tx=>tx,.05,true),null)
 // No response to a player in front, alongside, far away or standing still.
 const straight=d=>0
 for(const [pd,intent,dir] of [[5,-1,1],[4,1,1],[1,1,1],[2.5,0,1],[2.5,-1,1],[3,1,-1],[4,-1,-1]]){
  const still={}
  assert.equal(planYield(still,0,4,0,pd,straight,x=>x,.05,true,NPC_LANE_LIMIT,dir,intent),null)
  assert.equal(still.yieldPlan,undefined)
 }
 assert.equal(planYield({},.97,4,0,2.5,straight,tx=>tx,.05),null,'already enough room')
 const downhill={}
 assert(Math.abs(planYield(downhill,0,4,0,5.5,straight,tx=>tx,.05,true,NPC_LANE_LIMIT,-1,-1))<=.94)
 assert(Math.abs(passingHeading(.1,Math.PI,true)-.1)<=.38+1e-8)
 assert.equal(passingHeading(.2,Math.PI,false),.2)
 // Phone output does not collapse below one CSS pixel, even at Low/adapted.
 for(const [width,height] of [[390,844],[844,390],[360,780],[915,412]]){
  const low=sharpPixelRatio(width,height,3,true,false,0,.64)
  const high=sharpPixelRatio(width,height,3,true,false,2,1)
  assert(low>=1.1&&high>=low)
  assert(sharpPixelRatio(width,height,1,true,false,0,.64)===1)
 }
 console.log('Small rear-only passing in both travel directions, stable shoulder, no front/idle reaction, reduced turning and sharp phone rendering passed.')
`,c)
