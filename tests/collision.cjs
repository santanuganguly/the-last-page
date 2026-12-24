const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path')
const c=vm.createContext({assert,console,Math,Number,Set,Map})
vm.runInContext(fs.readFileSync('collision.js','utf8'),c)
vm.runInContext(`
 const w=new TrailCollisionWorld(4),r=.42
 const wall=w.add(boxCollider(0,0,2,1.2,0))
 let p=solveTrailMotion(w,-8,0,8,0,r)
 assert(p.x< -2.4 && Math.abs(p.z)<.001,'sprint cannot tunnel through building')
 p=solveTrailMotion(w,-8,.4,8,2.6,r)
 assert(!penetration(wall,p.x,p.z,r),'diagonal motion cannot end inside')
 assert(p.z>1.5,'wall contact permits sliding')
 p=solveTrailMotion(w,0,0,0,0,r)
 assert(!penetration(wall,p.x,p.z,r)||Math.hypot(...penetration(wall,p.x,p.z,r))<1e-7,'initial overlap pushes out')
 w.clear()
 const a=Math.PI/3
 const building=w.add(boxCollider(2,-3,3,1.6,a))
 for(let i=0;i<16;i++){
  const theta=i*Math.PI/8,dx=Math.cos(theta),dz=Math.sin(theta)
  p={x:2-10*dx,z:-3-10*dz}
  for(let frame=0;frame<35;frame++){
   p=solveTrailMotion(w,p.x,p.z,p.x+.64*dx,p.z+.64*dz,r)
   const overlap=penetration(building,p.x,p.z,r)
   assert(!overlap||Math.hypot(...overlap)<1e-6,'rotated building remains solid on every step')
  }
 }
 for(const theta of [a,a+Math.PI/2,a+Math.PI,a+Math.PI*1.5]){
  const dx=Math.cos(theta),dz=Math.sin(theta)
  p=solveTrailMotion(w,2-10*dx,-3-10*dz,2+10*dx,-3+10*dz,r)
  assert((p.x-2)*dx+(p.z+3)*dz<0,'direct movement through either wall is blocked')
 }
 w.clear()
 const donkey=w.add(boxCollider(1,3,.42,1.1,.84))
 const ux=Math.cos(.84+Math.PI/2),uz=Math.sin(.84+Math.PI/2)
 p=solveTrailMotion(w,1-6*ux,3-6*uz,1+6*ux,3+6*uz,r)
 assert(!penetration(donkey,p.x,p.z,r))
 assert((p.x-1)*ux+(p.z-3)*uz< -1.4,'donkey is solid across body length')
 w.clear()
 const npc=circleCollider(0,0,.43)
 p=solveTrailMotion(w,-4,0,4,0,r,[npc])
 assert(p.x<-.84,'NPC cannot be walked through')
 p=solveTrailMotion(w,0,0,4,0,r,[npc])
 assert(!penetration(npc,p.x,p.z,r),'coincident player and NPC centres separate')
 p=solveTrailMotion(w,-4,2,4,2,r,[npc])
 assert(Math.abs(p.x-4)<1e-5,'free lane remains walkable')
 const root={visible:true,parent:null},hidden={visible:false,parent:root},detached={visible:true,parent:null}
 assert(colliderInScene({obj:hidden},root)===false)
 assert(colliderAttached({obj:hidden},root)===true)
 assert(colliderAttached({obj:detached},root)===false)
 w.add(boxCollider(0,0,3,1,0,hidden))
 w.add(boxCollider(75,0,1,1,0,detached))
 w.prune(o=>colliderAttached(o,root))
 assert(w.items.length===1)
 for(let i=0;i<1000;i++)w.add(circleCollider(30+i*2,30,.3))
 assert(w.candidates(-2,0,.8,0,r).size<=1,'broadphase excludes distant scenery')
 console.log('Swept building/fence-sized boxes, angled donkey, NPC circles, sliding, overlap recovery and local collision queries passed.')
`,c)
