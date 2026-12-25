// Budgets use world metres. Near foliage always survives thinning.
const budgets = [
  {shadow:0, radius:25, density:.36, forestRadius:84, forestDensity:.33, hz:5, near:9, far:20},
  {shadow:768, radius:42, density:.68, forestRadius:100, forestDensity:.68, hz:10, near:12, far:30},
  {shadow:2048, radius:76, density:1, forestRadius:135, forestDensity:1, hz:24, near:24, far:51}
]
let adaptiveTier=2, resolutionScale=1, frameCount=0, frameSum=0, fastWindows=0
// Browser capability hints, not screen orientation, select the automatic
// asset budget. Touchscreen PCs with fine pointers stay desktop by default.
function chooseDeviceQuality({mobile=false,coarse=false,touch=0,shortEdge=1080,cores=0,memory=0}={}){
 const handheld=mobile||coarse&&touch>0&&shortEdge<=1200
 if(!handheld)return {kind:'desktop',quality:2}
 const strong=cores>=6&&memory>=6&&shortEdge>=430
 return {kind:'mobile',quality:strong?1:0}
}
let detectedDevice
function currentDeviceQuality(){
 if(detectedDevice)return detectedDevice
 if(typeof navigator==='undefined')return {kind:'desktop',quality:2}
 const n=navigator,screenSize=typeof screen==='undefined'?{width:innerWidth,height:innerHeight}:screen
 return detectedDevice=chooseDeviceQuality({
  mobile:!!n.userAgentData?.mobile||/Android|iPhone|iPad|iPod/i.test(n.userAgent||'')||(n.platform==='MacIntel'&&n.maxTouchPoints>1),
  coarse:typeof matchMedia==='function'&&matchMedia('(pointer: coarse)').matches,
  touch:n.maxTouchPoints||0,shortEdge:Math.min(screenSize.width,screenSize.height),
  cores:n.hardwareConcurrency||0,memory:n.deviceMemory||0
 })
}
const selectedQuality=()=>save.qualityMode==='auto'?currentDeviceQuality().quality:Math.max(0,Math.min(2,save.quality|0))
const renderQuality = () => Math.min(adaptiveTier, selectedQuality())
const budget = () => budgets[renderQuality()]
function sharpPixelRatio(width,height,dpr,mobile,software,q,scale=1){
 const area=Math.max(1,width*height)
 const target=mobile?[420000,700000,1100000][q]:[550000,1000000,2200000][q]
 const longEdge=software?[720,900,1300][q]:mobile?[1000,1400,1800][q]:[1100,1700,2400][q]
 const chosen=scale*Math.min(dpr,[1,1.25,1.55][q],longEdge/Math.max(width,height),Math.sqrt(target/area))
 const floor=Math.min(dpr,mobile?1.1:.85)
 return Math.max(floor,chosen)
}
function syncGraphics(){
  if(!ren)return
  const enabled=!!budget().shadow
  if(ren.shadowMap.enabled!==enabled)ren.shadowMap.enabled=enabled
  if(sunLight){
    const oldSize=sunLight.shadow.mapSize.x
    M3D.setupSunLight(sunLight,false,at===14)
    if(!enabled||oldSize!==sunLight.shadow.mapSize.x){
      sunLight.shadow.dispose();sunLight.shadow.map=null
    }
    ren.shadowMap.needsUpdate=true
  }
  if(typeof applyTerrainQuality==='function')applyTerrainQuality()
  resize()
  shotKey=''
  updateDetail(true)
}
function adaptFrame(seconds){
  if(mode!=='walk'||Stream.busy||!Number.isFinite(seconds)||seconds<=0)return
  // Extremely slow frames must count too, not be discarded by the controller.
  frameSum+=Math.min(seconds,.5)
  if(++frameCount<18&&(frameCount<4||frameSum<.9))return
  const avg=frameSum/frameCount, before=renderQuality(), old=resolutionScale
  frameSum=frameCount=0
  if(avg>.045){
    fastWindows=0
    // Drop scene complexity before reducing clarity. The renderer enforces a
    // full CSS-pixel floor on phones, so nearby people remain legible.
    if(before>0&&avg>.045){adaptiveTier=before-1;resolutionScale=1}
    else if(resolutionScale>.92)resolutionScale=Math.max(.92,resolutionScale-.04)
  }else if(avg<.022){
    if(++fastWindows>=6){
      resolutionScale=Math.min(1,resolutionScale+.04)
      fastWindows=0
    }
  }else fastWindows=0
  if(before!==renderQuality())syncGraphics()
  else if(Math.abs(old-resolutionScale)>.001)resize()
}
function applyQuality(){
  frameCount=frameSum=fastWindows=0
  adaptiveTier=2;resolutionScale=1
  syncGraphics()
}
// Stable planar separation, including coincident centres.
function separateCircle(x,z,ox,oz,r){
 const dx=x-ox,dz=z-oz,d2=dx*dx+dz*dz
 if(d2>=r*r)return null
 if(d2<1e-8)return [ox+r,oz]
 const k=r/Math.sqrt(d2)
 return [ox+dx*k,oz+dz*k]
}
class TrailGrid {
  constructor(size){this.size=size;this.cells=new Map()}
  key(x,z){return x*65536+z}
  add(o,x,z){
    const k=this.key(Math.floor(x/this.size),Math.floor(z/this.size))
    if(!this.cells.has(k))this.cells.set(k,[])
    this.cells.get(k).push(o)
  }
  *near(x,z){
    const i=Math.floor(x/this.size), j=Math.floor(z/this.size)
    for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
      const bucket=this.cells.get(this.key(a,b))
      if(bucket)yield* bucket
    }
  }
}
const obstacles=new TrailGrid(6)
let detailBatches=[], floorLOD, lastDetailX=Infinity,lastDetailZ=Infinity
// Keep the silhouette of the forest and the forest-edge destination even
// when the phone cannot afford all the nearby ground cover.
function scatterVisible(item,i,cx,cz,opts,q){
 const d2=(item.x-cx)**2+(item.z-cz)**2
 const sample=((i+1)*.618034)%1
 if(opts.canopy){
  if(d2<=18*18)return true
  return d2<=q.forestRadius*q.forestRadius&&sample<=q.forestDensity
 }
 if(d2>q.radius*q.radius)return false
 return !opts.foliage||d2<=12*12||sample<=q.density
}
function registerScatter(mesh,instances,opts){
  if(!opts.nature&&!opts.foliage)return
  // Preserve the full bounding sphere and original transforms for return journeys.
  mesh.computeBoundingSphere()
  const source=mesh.instanceMatrix.array.slice(), colors=mesh.instanceColor?.array.slice()
  const update=(cx,cz)=>{
    const q=budget()
    let count=0
    for(let i=0;i<instances.length;i++){
      const item=instances[i]
      if(!scatterVisible(item,i,cx,cz,opts,q))continue
      mesh.instanceMatrix.array.set(source.subarray(16*i,16*i+16),16*count)
      if(colors)mesh.instanceColor.array.set(colors.subarray(i*3,i*3+3),count*3)
      count++
    }
    mesh.count=count
    mesh.visible=count>0
    mesh.castShadow=opts.castShadow!==false&&(!opts.foliage||renderQuality()===2)
    mesh.instanceMatrix.needsUpdate=true
    if(colors)mesh.instanceColor.needsUpdate=true
  }
  detailBatches.push({mesh,update})
  update(cam.position.x,cam.position.z)
}
// Stitch adjacent rows using their actual column positions. All levels share
// vertex heights, normals and UVs, including the final partial row/column.
function terrainLevels(geometry,cols,rows){
  const index=geometry.index, stride=cols+1
  index.setUsage(T.DynamicDrawUsage)
  return (_,cz)=>{
    let n=0
    const q=budget()
    const step=row=>{
      const distance=Math.abs(100-110*row/rows+cz)
      return distance<q.near?1:distance<q.far?2:4
    }
    for(let top=0;top<rows;){
      const a=step(top), bottom=Math.min(rows,top+a), b=step(bottom)
      let i=0,j=0
      while(i<cols||j<cols){
        const u=top*stride+i,v=bottom*stride+j
        index.array[n++]=u;index.array[n++]=v
        if(j===cols||(i<cols&&i+a<=j+b)){
          i=Math.min(cols,i+a);index.array[n++]=top*stride+i
        }else{
          j=Math.min(cols,j+b);index.array[n++]=bottom*stride+j
        }
      }
      top=bottom
    }
    geometry.setDrawRange(0,n)
    index.needsUpdate=true
  }
}
function updateDetail(force=false){
  if(!cam||!scene)return
  const {x,z}=cam.position
  if(!force&&Math.abs(x-lastDetailX)<2&&Math.abs(z-lastDetailZ)<2)return
  lastDetailX=x;lastDetailZ=z
  floorLOD?.(x,z)
  detailBatches=detailBatches.filter(({mesh,update})=>{
  // Decorations are replaced between scenes even when the terrain is reused.
  let owner=mesh;while(owner.parent)owner=owner.parent
  if(owner!==scene)return false
  update(x,z);return true
 })
}

// Keep the first shadow pass of each shot. Reuse it on alternate walking
// frames at Medium while continuing to animate the characters every frame.
let previousShadowScene, shadowPhase=0
function updateShadows(){
  const reuse=renderQuality()===1 && mode==='walk' && !Stream.busy &&
    scene===previousShadowScene && !expedition?.breakTime
  ren.shadowMap.autoUpdate=!reuse
  if(reuse)ren.shadowMap.needsUpdate=(shadowPhase++%3===0)
  else shadowPhase=0
  previousShadowScene=scene
}


// Keep the eye trajectory independent of the boot rig. The authored head bob,
// idle breathing and roll are retained at 1% amplitude; the eye follows the
// continuous stair grade rather than jumping from discrete tread to tread.
const cameraShakeScale=.01
function stableWalkView(state,x,d,dt,phase,stride,time,lookYaw,lookPitch,reverse){
 const ground=height(x,d,false,true)+1.605
 const heading=Math.atan2(course(d+4)-course(d),4)
 const incline=Math.atan2(elevation(d+4,true)-elevation(d,true),4)
 const reset=!Number.isFinite(state.eye)||Math.hypot(x-state.x,d-state.d)>1.7
 const blend=1-Math.exp(-Math.max(0,dt)*14)
 const angular=1-Math.exp(-Math.max(0,dt)*10)
 if(reset){state.eye=ground;state.heading=heading;state.incline=incline}
 else{
  state.eye+=(ground-state.eye)*blend
  const error=heading-state.heading
  state.heading+=Math.atan2(Math.sin(error),Math.cos(error))*angular
  state.incline+=(incline-state.incline)*angular
 }
 state.x=x;state.d=d
 const sway=.034*Math.sin(phase)*stride*cameraShakeScale
 const bob=(.026*Math.sin(phase*2)*stride+.004*Math.sin(time*2.7))*cameraShakeScale
 const roll=.0045*stride*Math.sin(phase)*cameraShakeScale
 return {x:x+sway,y:state.eye+bob,z:-d,
  pitch:Math.max(-1.32,Math.min(1.17,-.14+state.incline*.62*(reverse?-1:1)+lookPitch)),
  yaw:-state.heading-lookYaw+(reverse?Math.PI:0),roll}
}
// Clamp the proposed forward step before moving or rendering. Previously a
// mandatory interaction rewound the player after the camera was placed,
// causing repeated forward/backward movement while the stick was held.
function limitTrailAdvance(from,target,stops){
 if(target<=from)return target
 let limit=target
 for(const item of stops||[]){
  if(item.used||!item.required)continue
  const boundary=item.d-1.5
  if(boundary>=from-1e-6)limit=Math.min(limit,Math.max(from,boundary))
 }
 return limit
}
