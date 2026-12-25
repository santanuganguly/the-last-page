const T=THREE,V=T.Vector3,pi=Math.PI,{sin,cos,abs,min,max,hypot}=Math,clamp=(v,a,b)=>min(b,max(a,v))
let software=false,ren,scene,cam,mission,goal,dist,x,yaw,pitch,elapsed,step,lastStep,pack,warm,near,keys={},drag,joy=[0,0],seed,objects,animal,signal,noticeTime=0,active=false,fallback
const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const course=d=>2.7*sin(d*.129+at)+1.15*sin(d*.23)
function height(x,d,ground=false,continuous=false,natural=false){
 const r=x-course(d),a=abs(r),edge=max(0,a-2.12)
 const step=onSteps(d)
 let floor=elevation(d,true)
 let center=step&&!continuous?elevation(d):floor
 if(ground){
  let recess=0
  for(const f of flights)recess=max(recess,smooth(f.start-.34,f.start+.16,d)*(1-smooth(f.end-.21,f.end+.15,d)))
  center=floor-recess*.154
 }
 // Snow settles into a continuous slope beside the discrete stone treads.
 let bankFloor=.026*d-(at===6&&eventNow?.task==="jaubari"?.126*d:0)
 for(const f of flights){
  bankFloor+=f.rise*clamp((d-f.start)/f.depth+.5,0,f.n)-.026*clamp(d-f.start,0,f.end-f.start)
 }
 const bankBlend=smooth(1.12,1.72,a)
 center+=(bankFloor-center)*bankBlend
 floor+=(bankFloor-floor)*bankBlend
 const mix=smooth(1.19,1.92,a)
 const ripple=.12*sin(x*2.3+d*.74)+.09*cos(2.65*x-d)+.074*cos(d*2)
 let y=center+(floor-center+ripple+.13)*mix+min(3,edge)*(.14+.09*cos(d*.66+x)+.05*sin(d*3.2))+(r>0?.38:-.89)*max(0,edge-1.4)
 if(at===6&&r<0)y-=smooth(2,8,a)*(2.7+.95*sin(.22*d))
 if(at===4){
  const terrace=clamp((x-1.18)*1.16,0,1)*clamp((8-abs(d-12))/2.8,0,1)
  y+=(1.76-y)*terrace
 }
 if(!natural&&housePlots.length&&a>1.85){
  let weight=0,level=y
  for(const site of housePlots){
   const dx=x-site.x,dd=d-site.d
   if(abs(dx)>site.rx+1.7||abs(dd)>site.rz+1.7)continue
   const lx=dx*site.c+dd*site.s,lz=dx*site.s-dd*site.c
   const outside=max(abs(lx)-site.hx-.67,abs(lz)-site.hz-.67)
   const blend=(1-smooth(0,1.55,outside))*smooth(1.85,2.45,a)
   if(blend>weight){weight=blend;level=site.y}
  }
  y+=(level-y)*weight
 }
 return y
}
// Conservative projected footprint ratios measured from the actual GLBs.
// One world-space plot is used by terrain, building placement and vegetation.
const houseRatios={
 house_wood_ob:[1.295,1.349],market_winter:[1.458,1.500],
 house_mountain:[.866,1.022],house_himalaya:[1.503,1.415],
 house_stone:[.799,.870],house_timber:[1.044,1.025],
 farmstead_himalaya:[1.413,1.476]
}
let housePlots=[]
function houseSite(name){return housePlots.find(site=>site.name===name)}
function siteClear(X,d,extra=0){
 return housePlots.some(site=>{
  const dx=X-site.x,dd=d-site.d
  if(abs(dx)>site.rx+extra||abs(dd)>site.rz+extra)return false
  return abs(dx*site.c+dd*site.s)<site.hx+extra&&abs(dx*site.s-dd*site.c)<site.hz+extra
 })
}
function reserveHouseSite(name,model,X,d,h,angle){
 const [w,depth]=houseRatios[model],hx=w*h*.5,hz=depth*h*.5,c=cos(angle),s=sin(angle)
 const rx=abs(c)*hx+abs(s)*hz,rz=abs(s)*hx+abs(c)*hz
 // Keep roofs, walls, and terrace transitions outside the walking corridor.
 let edge=-Infinity
 for(let t=d-rz-1;t<=d+rz+1;t+=.30)edge=max(edge,course(t))
 X=max(X,edge+2.65+rx)
 // Separate neighboring buildings; rear houses can sit on the same slope
 // without the wall or roof of one cutting through another.
 for(let i=0;i<housePlots.length+2;i++){
  const overlap=housePlots.find(p=>abs(d-p.d)<rz+p.rz+.8&&abs(X-p.x)<rx+p.rx+.8)
  if(!overlap)break
  X=overlap.x+overlap.rx+rx+.9
 }
 // If a very wide lodge would exceed the terrain's 50m width, move it
 // farther along the ridge instead of beyond the ground mesh.
 if(X+rx+1.15>25){
  const oldD=d
  for(let n=1;n<=24;n++){
   d=oldD+(n%2?1:-1)*Math.ceil(n/2)*2.6
   if(d<3||d>66)continue
   edge=-Infinity
   for(let t=d-rz-1;t<=d+rz+1;t+=.30)edge=max(edge,course(t))
   X=edge+2.65+rx
   if(X+rx+1.15<=25&&!housePlots.some(p=>abs(d-p.d)<rz+p.rz+.8&&abs(X-p.x)<rx+p.rx+.8))break
  }
 }
 const site={name,model,x:X,d,h,angle,hx,hz,rx,rz,c,s,y:height(X,d,true,true,true)}
 housePlots.push(site);return site
}
function planHouseSites(theme,task){
 housePlots=[]
 if(theme===4||theme===8){
  for(let i=0;i<2;i++){
   const d=i?21:8,off=i?4.05:theme===4?3.9:3.65
   const stall=reserveHouseSite('Stall'+i,'market_winter',course(d)+off+.55,d,2.95,-.58+(i?.16:-.06))
   reserveHouseSite('ShopHouse'+i,i?'house_mountain':'house_stone',stall.x+5.4,stall.d+3.7,4.4,-.8)
  }
 }
 if(theme===4)reserveHouseSite('ManebhanjanLodge','house_wood_ob',18.5,13.8,4.8,-.48)
 if(task==='wheel')reserveHouseSite('Chitrey stone building','house_stone',course(22)+6.7,22,3.6,-.48)
 if(task==='jaubari')reserveHouseSite('Jaubari farmstead','farmstead_himalaya',course(34)+7.8,34,3.8,-.48)
 if(task==='packs')reserveHouseSite('Meghma timber lodge','house_timber',course(37)+7.4,37,4.1,-.48)
 if(task==='tonglu')for(let i=0;i<3;i++){
  const d=34+i*9,model=['house_himalaya','house_mountain','house_stone'][i]
  reserveHouseSite('RidgeLodge'+i,model,course(d)+6,d,4.6+i*.4,-pi/2+.2*(i-1))
 }
 return housePlots
}
const load=new T.TextureLoader()
function texture(f,normal=false){
 let t;Stream.track(new Promise((ok,no)=>{t=load.load(f,ok,undefined,no)}),f);if(!normal)t.colorSpace=T.SRGBColorSpace
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t
}
let snowMap,bump,rockMap,transcoder
async function gpuTextures(){
 await Stream.script('vendor/ktx.js')
 return transcoder??=new TrailKTX().setTranscoderPath('vendor/basis/').setWorkerLimit(2).detectSupport(ren)
}
function groundTexture(name){
 const target=new T.CompressedTexture()
 Stream.track(gpuTextures().then(loader=>loader.loadAsync('textures/'+name+'.ktx2')).then(source=>{
  target.copy(source)
  target.colorSpace=T.SRGBColorSpace
  target.wrapS=target.wrapT=T.RepeatWrapping
  target.anisotropy=software?1:4
  target.needsUpdate=true
 }),name)
 return target
}
function resize(){
 flakes.width=innerWidth;flakes.height=innerHeight
 if(ren){
  const q=renderQuality(),mobile=currentDeviceQuality().kind==='mobile'
  ren.setPixelRatio(sharpPixelRatio(innerWidth,innerHeight,devicePixelRatio,mobile,software,q,resolutionScale))
  ren.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<1?78:66;cam.updateProjectionMatrix()
 }
 if(fallback){world.width=innerWidth;world.height=innerHeight}
 if(typeof photoActive!=='undefined'&&photoActive&&ren&&scene)ren.render(scene,cam)
}
onresize=resize;resize()
function mesh(geo,mat,x,y,d){
 let o=new T.Mesh(geo,mat)
 o.position.set(x,y,-d);scene.add(o);return o
}
function pole(a,b,r,mat){
 let o=mesh(new T.CylinderGeometry(r,r, a.distanceTo(b),7),mat,0,0,0)
 o.position.lerpVectors(a,b,.5);o.quaternion.setFromUnitVectors(new V(0,1,0),b.clone().sub(a).normalize());return o
}
function flags(d){
 let y=height(course(d),d),mat=new T.MeshLambertMaterial({color:0x4d3727}),x=course(d)
 for(let sign of [-1,1]){pole(new V(x+sign*3.2,y-1,-d),new V(x+sign*3.3,y+3.3,-d),.059,mat);trailPhysics.add(circleCollider(x+sign*3.2,-d,.10,scene))}
 let a=new V(x-3.3,y+3.3,-d)
 for(let j=1;j<=23;j++){
 let b=new V(x-3.3+6.6*j/23,y+3.3-.57*sin(j*pi/23),-d)
 pole(a,b,.01,mat)
 let col=[0x274e98,0xe7e4ca,0xb22b20,0x21855c,0xfbb627][j%5]
 let geo=new T.PlaneGeometry(.27,.33+random()*.13,5,6),p=geo.attributes.position
 for(let i=0;i<p.count;i++)p.setZ(i,.04*cos(35*p.getX(i)+.5*p.getY(i)))
 geo.computeVertexNormals()
 let o=mesh(geo,new T.MeshLambertMaterial({color:col,side:T.DoubleSide}),(a.x+b.x)/2,b.y-.19,d)
 o.rotation.x=-random()*.7;o.rotation.z=random()*.22;flagCloth.push(o);a=b
 }
}
function rendererReady(reportError=true){
 if(fallback)return false
 if(!ren){
 try{
 const probe=world.getContext('webgl2',{alpha:true,antialias:renderQuality()===2,powerPreference:'high-performance'})
 if(!probe){if(reportError)Stream.fail('WebGL 2 required. Enable hardware acceleration and retry.');return false}
 if(probe){
  const info=probe.getExtension('WEBGL_debug_renderer_info')
  software=info&&/swiftshader|llvmpipe/i.test(probe.getParameter(info.UNMASKED_RENDERER_WEBGL))
 }
 ren=new T.WebGLRenderer({canvas:world,context:probe,alpha:true,antialias:renderQuality()===2,powerPreference:'high-performance'})
 ren.shadowMap.enabled=!!budget().shadow
 ren.shadowMap.type=T.PCFSoftShadowMap
 ren.toneMapping=T.ACESFilmicToneMapping
 ren.toneMappingExposure=1.22
 cam=new T.PerspectiveCamera(66,1,.045,100)}
 catch{if(reportError)Stream.fail('Unable to start WebGL 2');return false}
 let gl=ren.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info')
 software=info&&/swiftshader|llvmpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
 resize()
 }
 return !!ren
}
let sunLight,sunDir=new V(-.52,.62,-.38).normalize()
function initScene(){
 if(!rendererReady())return
 loadMountainAssets() // begin the downloads before the CPU builds the terrain
 snowMap??=groundTexture('snow');bump??=texture('normal.jpg',true);rockMap??=groundTexture('rock')
 earth??=groundTexture('forest_ground_04');plank??=texture('textures/planks.webp')
 if(scene){party.forEach(o=>o.removeFromParent())}
 if(scene){
  sunLight?.shadow.dispose()
  M3D.safeDispose(scene)
  M3D.releaseScenery()
 }
 detailBatches=[];lastDetailX=Infinity
 trailPhysics.clear()
 scene=new T.Scene();flagCloth=[];smoke=null
 let storm=at>=11&&at<=15,late=at===17
 const identity=trailIdentity(at,eventNow?.task)
 scene.fog=new T.FogExp2(identity.fog,identity.density)
 scene.add(new T.HemisphereLight(identity.sky,storm?0x333c4a:identity.forest==='dense'?0x384c3c:0x4b4236,storm?.54:.92))
 let sun=sunLight=new T.DirectionalLight(identity.sun,storm?1.0:4.2)
 const rimLight=new T.DirectionalLight(storm?0x7fa8dc:0xaecdf5,storm?.55:1.25)
 rimLight.position.set(-18,14,-24);scene.add(rimLight)
 sunDir.set(late?-.32:-.64,late?.34:.58,late?-.88:-.42).normalize()
 sun.position.copy(sunDir).multiplyScalar(55)
 M3D.setupSunLight(sun,storm,at===14)
 scene.add(sun);scene.add(sun.target)
 lampOn=storm;lamp=new T.SpotLight(0xffda98,0,22,.62,.68,1.25);scene.add(lamp,lamp.target);lampUI()
 if(at===14){
  scene.fog.color.setHex(0x101f39);scene.fog.density=.048
  sun.intensity=.34;sun.color.setHex(0x88aae0);scene.children[0].intensity=.36
 }
 let shadeSpots=objects.filter(o=>o.n===4)
 const tq=renderQuality(),cols=software||tq===0?92:tq===1?128:184,rows=software||tq===0?190:tq===1?256:365
 let plane=new T.PlaneGeometry(50,110,cols,rows),p=plane.attributes.position,colors=[],uv=plane.attributes.uv
 for(let i=0;i<p.count;i++){
 let X=p.getX(i),d=p.getY(i)+45,R=X-course(d),y=height(X,d,true)
 if(!greenTrail()&&!siteClear(X,d,.65)){
  const edge=abs(R)-(1.11+.12*sin(d*.79)+.065*sin(d*2.13))
  const drift=Math.exp(-Math.pow((edge-.48)/.58,2))*(.075+.055*sin(d*.71+R)+.03*cos(d*1.83))
  y+=max(0,drift)*smooth(.02,.36,edge)
 }
 p.setXYZ(i,X,y,-d);uv.setXY(i,X/3,d/3)
 let k=.93+.07*sin(X+d*.36)
 k*=.87+.13*random()
 if(abs(R)<1.35)k*=.84+.1*random()
 if(abs(R)>2.9)k*=.78
 for(const o of shadeSpots){
 let dz=d-o.d;if(abs(dz)>o.s*1.85)continue
 let dx=X-o.x
 let rr=(dx*dx+dz*dz)/(o.s*o.s)
 if(rr<3.4)k*=.4+.6*clamp((rr-.65)/2.75,0,1)
 }
 colors.push(k**1.46,k**1.12,k)
 }
 plane.setAttribute('color',new T.Float32BufferAttribute(colors,3));plane.computeVertexNormals()
 floorLOD=terrainLevels(plane,plane.parameters.widthSegments,plane.parameters.heightSegments)
 groundShader(plane)
 buildTrailGrass(plane)
 if(software){snowMap.anisotropy=1;rockMap.anisotropy=1;bump.anisotropy=1}
 // Real textured granite boulders & rocks (0 A.D. + Objaverse CC-BY/CC-BY-SA)
 const rockGroups={big:[],large:[],med:[],small:[],alt:[]}
 for(let o of objects){
  let {n,x:X,d,s}=o
  if(n!==4)continue
  const y=height(X,d)-(s>1.0?.58:.36)*s
  const entry={x:X,y,z:-d,sx:s*1.25,sy:s*.92,sz:s*1.12,rotY:random()*6.28}
  trailPhysics.add(circleCollider(X,-d,max(.25,s*.72)))
  if(s>1.5)rockGroups.big.push(entry)
  else if(s>1.0)rockGroups.large.push(entry)
  else if(s>0.6)rockGroups.med.push(entry)
  else if(random()<.5)rockGroups.small.push(entry)
  else rockGroups.alt.push(entry)
 }
 const rockTint=greenTrail()?0x9a9c8e:0xcbd6e2
 M3D.scatterInstanced(scene,'models/env/granite_boulder.glb',rockGroups.big,{nature:true,tint:rockTint,sink:.16})
 M3D.scatterInstanced(scene,'models/env/granite_large.glb',rockGroups.large,{nature:true,tint:rockTint,sink:.16})
 M3D.scatterInstanced(scene,'models/env/granite_med.glb',rockGroups.med,{nature:true,tint:rockTint,sink:.14})
 M3D.scatterInstanced(scene,'models/env/granite_small.glb',rockGroups.small,{nature:true,tint:rockTint,sink:.12})
 M3D.scatterInstanced(scene,'models/env/rock_ob.glb',rockGroups.alt,{nature:true,tint:rockTint,sink:.14})
 // Two staggered boot prints at each bend lead to the next person.
 const prints=new T.MeshLambertMaterial({color:greenTrail()?0x675746:0x7588a1})
 const printMatrices=[],printDummy=new T.Object3D()
 for(let d=.4,i=0;d<mission.length-1;d+=.66,i++){
 if(onSteps(d))continue
 let l=course(d)+.13*(i%2?1:-1)+.32*sin(.6*d)+mission.side*clamp((d-mission.length+7)/6,0,1)
 printDummy.position.set(l,height(l,d)+.006,-d)
 printDummy.scale.set(.058,.013,.145);printDummy.rotation.y=-(course(d+.1)-course(d))/.1
 printDummy.rotation.x=(height(l,d+.1)-height(l,d-.1))/.2
 printDummy.updateMatrix();printMatrices.push(printDummy.matrix.clone())
 }
 if(printMatrices.length){
  const batch=new T.InstancedMesh(new T.SphereGeometry(1,5,3),prints,printMatrices.length)
  printMatrices.forEach((matrix,i)=>batch.setMatrixAt(i,matrix))
  batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();scene.add(batch)
 }
 if(!storm&&at!==6)flags(at===17?mission.length:at===4?17:11)
 let trees=objects.filter(o=>o.n===3&&(o.d<3||o.x>course(o.d)+2||o.x<course(o.d)-8&&o.d<28)&&!(at===17&&o.d>27))
 addForest(trees.filter((o,i)=>at>7||i%5===0),!greenTrail())
 if(at<=7)addForest(trees.filter((o,i)=>i%5!==0),false)
 floorCover();lodges();buildStairs();buildSky()
}
function buildTrail(theme,length){
 at=theme;grade(theme);mission={length,side:0};seed=theme*611;dist=pitch=yaw=0;x=course(0);objects=[]
 planHouseSites(theme,eventNow?.task)
 const identity=trailIdentity(theme,eventNow?.task)
 for(let i=0;i<Math.round((software?70:104)*(identity.forest==='dense'?1.20:identity.forest==='pasture'?.75:1));i++){
 let d=random()*(mission.length+23)-6,sign=random()<.54?1:-1,X=course(d)+sign*(3.9+random()*10)
 if(at===17&&d>40||at===4&&((sign===1&&d<17&&d>1)||(sign===-1&&d>6&&d<19)))continue
 if(at===6&&(sign<0||i%5))continue
 if(sign===-1&&d%24>8&&at!==11)continue
 objects.push({n:3,x:X,d,s:min(4+random()*9,(abs(X-course(d))-1.45)*2.1)})
 }
 if(at===4)for(let j=0;j<6;j++){
 let d=5+j*1.9
 objects.push({n:3,x:-8.3-random()*6,d,s:6.5+random()*5})
 }
 for(let i=0;i<74;i++){
 let d=random()*(mission.length+20),right=random()<.64,X=course(d)+(right?1:-1)*(3.3+random()*4)
 if(at===6||at===8&&d<27||at===4&&d<27)continue;objects.push({n:4,x:X,d,s:min(abs(X-course(d))-2.35,right?.5+random()*2.1:.23+random()*.9)})
 }
 for(let d=8;d<mission.length-5;d+=at===17?6:8.5){
 let X=course(d)+(random()<.5?-1:1)*((at>=11)?.58:1.65)
 if(![6,8,14].includes(at)&&!onSteps(d))objects.push({n:4,x:course(d)+(X>course(d)?1:-1)*2.49,d,s:.54,block:true})
 }
 objects=objects.filter(o=>!siteClear(o.x,o.d,o.n===3?Math.min(2.5,o.s*.24):Math.max(.65,o.s*.8)))
 obstacles.cells.clear()
 for(const o of objects)obstacles.add(o,o.x,-o.d)
 initScene();resize()
}
let touch=null,touchRun=false
const touchUI=()=>matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0
function resetTouchControls(){
 touch=null;drag=null;joy=[0,0];touchRun=false
 $('stick').firstChild.style.transform=''
 $('runKey').setAttribute('aria-pressed','false')
}
$('runKey').onclick=()=>{touchRun=!touchRun;$('runKey').setAttribute('aria-pressed',String(touchRun))}
$('centerKey').onclick=centerLook
$('stick').onpointerdown=e=>{
 if(touch!==null||!canLook())return
 e.preventDefault();touch=e.pointerId;$('stick').setPointerCapture(touch);moveStick(e)
}
function moveStick(e){
 let b=$('stick').getBoundingClientRect(),x=(e.clientX-b.left)*2/b.width-1,y=(e.clientY-b.top)*2/b.height-1,k=max(hypot(x,y),1)
 joy=[x/k,-y/k];$('stick').firstChild.style.transform='translate('+joy[0]*31+'px,'+(-joy[1]*31)+'px)'
}
function releaseStick(e){
 if(e.pointerId!==touch)return
 touch=null;joy=[0,0];$('stick').firstChild.style.transform=''
}
$('stick').onlostpointercapture=releaseStick
$('stick').onpointerup=releaseStick
$('stick').onpointercancel=releaseStick
// Mouse position controls the orbit. Touch uses a second finger beside the joystick.
let aimX=0,aimY=0
function centerLook(){
 aimX=aimY=yaw=pitch=0
 drag=null
}
function canLook(){
 return !paused&&(mode==='walk'||['still','cast','dawn'].includes(visual))
}
function smoothLook(dt){
 if(!canLook())return
 const blend=1-Math.exp(-15*dt)
 yaw+=Math.atan2(sin(aimX-yaw),cos(aimX-yaw))*blend
 yaw=Math.atan2(sin(yaw),cos(yaw))
 pitch+=(aimY-pitch)*blend
}
addEventListener('pointerdown',e=>{
 if(e.pointerType!=='mouse'&&canLook()&&e.pointerId!==touch&&!drag&&!e.target.closest('button,#stick,#overlay')){
  drag=[e.pointerId,e.clientX,e.clientY]
  if(e.target===$('lookPad')){e.preventDefault();$('lookPad').setPointerCapture(e.pointerId)}
 }
})
addEventListener('pointermove',e=>{
 if(!canLook())return
 if(e.pointerId===touch){moveStick(e);return}
 if(e.pointerType==='mouse'){
  if(e.target.closest('button,#overlay'))return
  const mx=e.clientX*2/innerWidth-1;aimX=mode==='walk'?clamp(mx*(.92+mx*mx*2.65),-pi,pi):mx*1.06
  aimY=(1-2*e.clientY/innerHeight)*(mode==='walk'?.92:.55)
 }else if(drag&&drag[0]===e.pointerId){
  const factor=clamp(360/Math.min(innerWidth,innerHeight),.65,1.2)
  const turn=aimX+(e.clientX-drag[1])*.007*factor
  aimX=mode==='walk'?Math.atan2(sin(turn),cos(turn)):clamp(turn,-1.06,1.06)
  aimY=clamp(aimY-(e.clientY-drag[2])*.005*factor,-1.0,1.0)
  drag=[e.pointerId,e.clientX,e.clientY]
 }
})
onpointerup=onpointercancel=e=>{
 if(drag&&drag[0]===e.pointerId)drag=null
 if(e.pointerId===touch)releaseStick(e)
}
$('lookPad').onlostpointercapture=e=>{if(drag&&drag[0]===e.pointerId)drag=null}
addEventListener('orientationchange',resetTouchControls)
document.addEventListener('visibilitychange',()=>{if(document.hidden)resetTouchControls()})
