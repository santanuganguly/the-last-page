// Budgets use world metres. Near foliage always survives thinning.
const budgets = [
  {shadow:0, radius:24, density:.32, hz:6, near:9, far:23},
  {shadow:1024, radius:42, density:.66, hz:12, near:16, far:36},
  {shadow:2048, radius:72, density:1, hz:24, near:25, far:56}
]
const budget = () => budgets[save.quality] || budgets[1]
let resolutionScale=1, frameCount=0, frameSum=0
function adaptFrame(seconds){
  if(mode!=='walk'||Stream.busy||seconds<=0||seconds>.25)return
  frameSum+=seconds
  if(++frameCount<90)return
  const avg=frameSum/frameCount
  frameSum=frameCount=0
  const next=clamp(resolutionScale+(avg>.038?-.1:avg<.021?.05:0),.7,1)
  if(Math.abs(next-resolutionScale)>.001){resolutionScale=next;resize()}
}
function applyQuality(){
  frameCount=frameSum=0
  resolutionScale=1
  if(ren){
    ren.shadowMap.enabled=!!budget().shadow
    if(sunLight){
      sunLight.shadow.dispose()
      sunLight.shadow.map=null
      M3D.setupSunLight(sunLight,false,at===14)
    }
    resize()
    shotKey=''
    updateDetail(true)
  }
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
function registerScatter(mesh,instances,opts){
  if(!opts.nature&&!opts.foliage)return
  // Preserve the full bounding sphere and original transforms for return journeys.
  mesh.computeBoundingSphere()
  const source=mesh.instanceMatrix.array.slice(), colors=mesh.instanceColor?.array.slice()
  const update=(cx,cz)=>{
    const q=budget()
    let count=0
    for(let i=0;i<instances.length;i++){
      const item=instances[i], d2=(item.x-cx)**2+(item.z-cz)**2
      if(d2>q.radius*q.radius)continue
      if(opts.foliage&&d2>100&&((i+1)*.618034)%1>q.density)continue
      mesh.instanceMatrix.array.set(source.subarray(16*i,16*i+16),16*count)
      if(colors)mesh.instanceColor.array.set(colors.subarray(i*3,i*3+3),count*3)
      count++
    }
    mesh.count=count
    mesh.visible=count>0
    mesh.castShadow=opts.castShadow!==false&&(!opts.foliage||save.quality===2)
    mesh.instanceMatrix.needsUpdate=true
    if(colors)mesh.instanceColor.needsUpdate=true
  }
  detailBatches.push(update)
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
  for(const update of detailBatches)update(x,z)
}

// Keep the first shadow pass of each shot. Reuse it on alternate walking
// frames at Medium while continuing to animate the characters every frame.
let previousShadowScene, shadowPhase=0
function updateShadows(){
  const reuse=save.quality===1 && mode==='walk' && !Stream.busy &&
    scene===previousShadowScene && !expedition?.breakTime
  ren.shadowMap.autoUpdate=!reuse
  if(reuse)ren.shadowMap.needsUpdate=(shadowPhase++%2===0)
  else shadowPhase=0
  previousShadowScene=scene
}
