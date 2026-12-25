// Horizontal swept-disc collision for the trail's terrain-following actors.
// Buildings/vehicles have oriented footprints; no mesh raycasts or physics
// engine in the render loop. A spatial hash keeps static queries local.
const COLLISION_PAD=.012
class TrailCollisionWorld {
 constructor(cell=4){this.cell=cell;this.grid=new Map();this.items=[]}
 clear(){this.grid.clear();this.items.length=0}
 index(c){
  const extX=c.kind==='box'?Math.abs(c.ca)*c.hx+Math.abs(c.sa)*c.hz:c.r
  const extZ=c.kind==='box'?Math.abs(c.sa)*c.hx+Math.abs(c.ca)*c.hz:c.r
  for(let u=Math.floor((c.x-extX)/this.cell);u<=Math.floor((c.x+extX)/this.cell);u++)
   for(let v=Math.floor((c.z-extZ)/this.cell);v<=Math.floor((c.z+extZ)/this.cell);v++){
    const key=u+','+v;if(!this.grid.has(key))this.grid.set(key,[]);this.grid.get(key).push(c)
   }
 }
 add(c){if(!Number.isFinite(c.x+c.z)||!Number.isFinite(c.kind==='box'?c.hx+c.hz:c.r))return;this.items.push(c);this.index(c);return c}
 prune(keep){this.items=this.items.filter(keep);this.grid.clear();for(const c of this.items)this.index(c)}
 candidates(x,z,dx,dz,r){
  const out=new Set()
  for(let u=Math.floor((Math.min(x,x+dx)-r)/this.cell);u<=Math.floor((Math.max(x,x+dx)+r)/this.cell);u++)
   for(let v=Math.floor((Math.min(z,z+dz)-r)/this.cell);v<=Math.floor((Math.max(z,z+dz)+r)/this.cell);v++){
    const bucket=this.grid.get(u+','+v)
    if(bucket)for(const c of bucket)out.add(c)
   }
  return out
 }
}
const trailPhysics=new TrailCollisionWorld()
const circleCollider=(x,z,r,obj=null)=>({kind:'circle',x,z,r,obj})
function boxCollider(x,z,hx,hz,angle,obj=null){
 return {kind:'box',x,z,hx,hz,ca:Math.cos(angle),sa:Math.sin(angle),obj}
}
function toBox(c,x,z){const X=x-c.x,Z=z-c.z;return [c.ca*X+c.sa*Z,-c.sa*X+c.ca*Z]}
function boxNormal(c,x,z){return [c.ca*x-c.sa*z,c.sa*x+c.ca*z]}
function penetration(c,x,z,r){
 if(c.kind==='circle'){
  const dx=x-c.x,dz=z-c.z,d=Math.hypot(dx,dz),R=r+c.r+COLLISION_PAD
  if(d>=R)return null
  return d<1e-8?[R,0]:[dx*(R/d-1),dz*(R/d-1)]
 }
 const [px,pz]=toBox(c,x,z),hx=c.hx+r+COLLISION_PAD,hz=c.hz+r+COLLISION_PAD
 if(Math.abs(px)>=hx||Math.abs(pz)>=hz)return null
 const X=hx-Math.abs(px),Z=hz-Math.abs(pz)
 return X<Z?boxNormal(c,(px<0?-1:1)*X,0):boxNormal(c,0,(pz<0?-1:1)*Z)
}
function sweep(c,x,z,dx,dz,r){
 if(c.kind==='circle'){
  const mx=x-c.x,mz=z-c.z,R=c.r+r+COLLISION_PAD,a=dx*dx+dz*dz,b=mx*dx+mz*dz
  if(a<1e-12||b>=0)return null
  const disc=b*b-a*(mx*mx+mz*mz-R*R)
  if(disc<0)return null
  const t=(-b-Math.sqrt(disc))/a
  if(t<-.00001||t>1)return null
  const nx=mx+dx*Math.max(0,t),nz=mz+dz*Math.max(0,t),n=Math.hypot(nx,nz)
  return n>0?{t:Math.max(0,t),nx:nx/n,nz:nz/n}:null
 }
 const [px,pz]=toBox(c,x,z),vx=c.ca*dx+c.sa*dz,vz=-c.sa*dx+c.ca*dz
 let near=-Infinity,far=Infinity,nx=0,nz=0
 for(const [p,v,h,axis] of [[px,vx,c.hx+r+COLLISION_PAD,0],[pz,vz,c.hz+r+COLLISION_PAD,1]]){
  if(Math.abs(v)<1e-10){if(Math.abs(p)>h)return null;continue}
  let t1=(-h-p)/v,t2=(h-p)/v,sign=-1
  if(t1>t2){[t1,t2]=[t2,t1];sign=1}
  if(t1>near){near=t1;nx=axis===0?sign:0;nz=axis===1?sign:0}
  far=Math.min(far,t2)
  if(near>far)return null
 }
 if(near<-.00001||near>1||far<0)return null
 const [N,M]=boxNormal(c,nx,nz)
 if(dx*N+dz*M>=0)return null
 return {t:Math.max(0,near),nx:N,nz:M}
}
// Project away initial overlap and sweep continuously; remaining motion slides
// along the surface rather than teleporting to the far side of an obstacle.
function solveTrailMotion(world,x,z,tx,tz,r,extra=[],active=()=>true){
 let dx=tx-x,dz=tz-z
 const nearby=(a,b)=>[...world.candidates(x,z,a,b,r),...extra].filter(active)
 for(let pass=0;pass<5;pass++){
  let altered=false
  for(const c of nearby(0,0)){
   const p=penetration(c,x,z,r)
   if(p){x+=p[0];z+=p[1];altered=true}
  }
  if(!altered)break
 }
 for(let i=0;i<4&&Math.hypot(dx,dz)>1e-6;i++){
  let hit=null
  for(const c of nearby(dx,dz)){
   const v=sweep(c,x,z,dx,dz,r)
   if(v&&(!hit||v.t<hit.t))hit=v
  }
  if(!hit){x+=dx;z+=dz;break}
  const t=Math.max(0,hit.t-.0001)
  x+=dx*t;z+=dz*t
  dx*=1-t;dz*=1-t
  const inward=dx*hit.nx+dz*hit.nz
  if(inward<0){dx-=inward*hit.nx;dz-=inward*hit.nz}
  else break
 }
 return {x,z}
}
function colliderAttached(c,root){
 if(!c.obj)return true
 for(let o=c.obj;o;o=o.parent)if(o===root)return true
 return false
}
function colliderInScene(c,root,exclude=null){
 if(c.obj===exclude&&exclude)return false
 if(!c.obj)return true
 for(let o=c.obj;o;o=o.parent){if(!o.visible)return false;if(o===root)return true}
 return false
}
function registerSolidModel(holder,url,asset,scale,model){
 if(!/models\/(?:env\/(?:house_|market_|farmstead|jeep|truck|vehicle)|props\/(?:bench|barrel|crate|jeep|truck|vehicle|tent_ridge)|posed\/12_donkey)/i.test(url))return
 if(!scene||!colliderAttached({obj:holder},scene))return
 holder.updateWorldMatrix(true,false)
 const local=asset.center.clone().multiplyScalar(scale).add(model.position)
 const c=holder.localToWorld(local),m=holder.matrixWorld.elements
 const sx=Math.hypot(m[0],m[2]),sz=Math.hypot(m[8],m[10])
 const angle=Math.atan2(m[2],m[0])
 const hx=Math.max(.09,asset.size.x*scale*sx*.5),hz=Math.max(.09,asset.size.z*scale*sz*.5)
 trailPhysics.add(boxCollider(c.x,c.z,hx,hz,angle,holder))
}
function registerFenceSolids(parent,url,instances,asset,opts={}){
 if(!/models\/props\/fence\.glb/.test(url)||!scene||!colliderInScene({obj:parent},scene))return
 // Use the same height normalization and size as the rendered GLB batch.
 const normal=opts.rawScale?1:1/Math.max(asset.size.y,1e-4)
 for(const i of instances){
  const sx=i.sx??i.scale??1,sz=i.sz??i.scale??1
  trailPhysics.add(boxCollider(i.x,i.z,Math.max(.1,asset.size.x*normal*sx*.5),Math.max(.10,asset.size.z*normal*sz*.5),-(i.rotY||0),parent))
 }
}
function collisionActors(exclude=null,includePlayer=false,includeDog=true){
 const v=expedition,actors=[]
 if(!v)return actors
 const add=(obj,r,world=false)=>{
  if(!obj||obj===exclude||!colliderInScene({obj},scene))return
  const p=world?obj.getWorldPosition(v.collisionPos??=new V()):obj.position
  actors.push(circleCollider(p.x,p.z,r,obj))
 }
 if(includePlayer)actors.push(circleCollider(x,-dist,.42))
 for(const {obj,r} of v.colliders||[])add(obj,r,true)
 for(const h of v.team||[])if(h?.physicsReady)add(h.p,.43)
 for(const o of v.people||[])if(o.physicsReady)add(o.p,.43)
 if(includeDog&&v.dog?.base)add(v.dog.base,.32)
 return actors
}
function moveSolid(x,z,tx,tz,r,exclude=null,includePlayer=false,includeDog=true){
 return solveTrailMotion(trailPhysics,x,z,tx,tz,r,collisionActors(exclude,includePlayer,includeDog),c=>colliderInScene(c,scene,exclude))
}

// The path is about 2.5m wide, with a narrow curb/shoulder. Reserve
// space for the hiker's body, backpack and railing rather than treating
// the entire terrain as a passing lane. The player can still explore.
const NPC_LANE_LIMIT=1.05
function boundNPCOffset(offset,limit=NPC_LANE_LIMIT){
 return Math.max(-limit,Math.min(limit,offset))
}
function boundNPCX(X,Z,centre,limit=NPC_LANE_LIMIT){
 const base=centre(-Z)
 return base+boundNPCOffset(X-base,limit)
}
function solveNPCMotion(world,x,z,tx,tz,r,centre,extra=[],active=()=>true,limit=NPC_LANE_LIMIT){
 const bounded=(X,Z)=>({x:boundNPCX(X,Z,centre,limit),z:Z})
 const valid=p=>{
  if(Math.abs(p.x-centre(-p.z))>limit+1e-7)return false
  for(const c of [...world.candidates(p.x,p.z,0,0,r),...extra]){
   if(!active(c))continue
   const p2=penetration(c,p.x,p.z,r)
   if(p2&&Math.hypot(...p2)>1e-6)return false
  }
  return true
 }
 const start=bounded(x,z),target=bounded(tx,tz)
 const tryMove=(a,b)=>solveTrailMotion(world,a.x,a.z,b.x,b.z,r,extra,active)
 const result=tryMove(start,target)
 if(valid(result))return result
 // The collision solver can otherwise push an overlapping hiker through
 // a fence or outside the trail. Retry along the inside edge, and if
 // blocked, wait rather than climbing around the rail.
 const edge=bounded(result.x,result.z)
 const retry=tryMove(start,edge)
 if(valid(retry))return retry
 if(valid(start))return start
 // Rare initial overlap (e.g. a scene spawns hikers next to one another):
 // recover only to a nearby free position on the track, not over the rail.
 const options=[]
 for(const dz of [0,-.24,.24,-.48,.48,-.72,.72,-.96,.96]){
  const Z=z+dz,base=centre(-Z)
  for(const off of [0,-limit,limit,-limit*.5,limit*.5]){
   const p={x:base+off,z:Z}
   if(valid(p))options.push(p)
  }
 }
 options.sort((a,b)=>Math.hypot(a.x-start.x,a.z-start.z)-Math.hypot(b.x-start.x,b.z-start.z))
 return options[0]||start
}
function moveNPCSolid(x,z,tx,tz,r,exclude=null){
 return solveNPCMotion(trailPhysics,x,z,tx,tz,r,course,
  collisionActors(exclude,true),c=>colliderInScene(c,scene,exclude))
}

// A small passing gap, only when approached from behind in the hiker's
// direction of travel. Lock the chosen shoulder until the player is clear.
const NPC_YIELD_SPEED=.90
function planYield(state,actorX,actorD,playerX,playerD,centre,probe,dt,allowed=true,limit=NPC_LANE_LIMIT,direction=1,intent=direction){
 const rear=(actorD-playerD)*direction
 const offset=playerX-centre(playerD),base=centre(actorD),lane=base+offset
 if(!allowed||rear>3.1||rear< -1.12){state.yieldPlan=null;return null}
 if(state.yieldPlan){
  // Keep the same small offset even if the player changes lanes briefly.
  // If they turn away, release only once there is safe space to recover.
  if(intent*direction<-.12&&rear>1.45){state.yieldPlan=null;return null}
  return state.yieldPlan.side
 }
 if(rear<=.12||rear>2.25||intent*direction<=.12)return null
 const slope=(centre(actorD+.2)-centre(actorD-.2))/.4
 // Convert the two body radii plus just a few centimetres of comfort
 // into the trail's lateral axis. Curves can need a slightly wider gap.
 const clearance=Math.min(1.04,.90*Math.sqrt(1+slope*slope))
 if(Math.abs(actorX-lane)>=clearance)return null
 const candidates=[-1,1].map(sign=>{
  const side=boundNPCOffset(offset+sign*clearance,limit),target=base+side
  const step=Math.abs(target-actorX),reachable=probe(target)
  return {side,step,gap:Math.abs(reachable-lane),blocked:Math.abs(reachable-target)>.07}
 }).filter(c=>c.step<=1.05&&c.gap>=clearance-.035&&!c.blocked).sort((a,b)=>a.step-b.step)
 // Do not slide across the entire track to force a pass. If space on
 // the nearby shoulder is blocked, normal collision lets the player steer.
 if(!candidates.length)return null
 state.yieldPlan={side:candidates[0].side}
 return state.yieldPlan.side
}
function npcYield(state,obj,d,side,dt,allow=true,direction=1){
 const actorX=state.physicsReady?obj.position.x:course(d)+side
 const z=-d
 return planYield(state,actorX,d,x,dist,course,
  target=>moveNPCSolid(actorX,z,target,z,.43,obj).x,
  dt,allow&&state.physicsReady&&!expedition?.storm?.locked&&!expedition?.build&&!expedition?.breakTime,
  NPC_LANE_LIMIT,direction,expedition?.playerTrailIntent??0)
}
function passingHeading(normal,actual,yielding){
 if(!yielding)return normal
 const angle=Math.atan2(Math.sin(actual-normal),Math.cos(actual-normal))
 return normal+Math.max(-.38,Math.min(.38,angle))
}
function approachValue(value,target,maxDelta){
 return value+Math.max(-maxDelta,Math.min(maxDelta,target-value))
}
