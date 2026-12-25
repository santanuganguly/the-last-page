// All positions use metres, Y up and +Z forward. Imported texture coordinates
// follow glTF conventions. Each animal gets independent deformation buffers.
const skins={}
function animalModel(parent,name){
 const [src,meshes]=faunaMeshes[name]
 if(!skins[name]){
  let tex;Stream.track(new Promise((ok,no)=>{tex=load.load(src,ok,undefined,no)}),name);tex.flipY=false;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;skins[name]=tex
 }
 const decode=(s,Type)=>new Type(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer)
 const root=joint(parent,name)
 const poses=meshes.map(([v,u,f],i)=>{
  const g=new T.BufferGeometry()
  const rest=decode(v,Float32Array),pos=new T.BufferAttribute(rest.slice(),3)
  g.setAttribute('position',pos);g.setAttribute('uv',new T.BufferAttribute(decode(u,Float32Array),2))
  g.setIndex(new T.BufferAttribute(decode(f,Uint16Array),1));g.computeVertexNormals()
  const mat=meshes.length>1&&i===0?new T.MeshStandardMaterial({color:0x16110c,roughness:.23}):new T.MeshStandardMaterial({map:skins[name],roughness:.86,side:T.DoubleSide})
  put(root,g,mat,0,0,0)
  const donkey=name==='donkey',neck=donkey?.42:.24,high=donkey?1.16:.21
  const mask=[]
  for(let j=0;j<rest.length;j+=3){
   let x=rest[j],y=rest[j+1],z=rest[j+2]
   let q=smooth(neck-.18,neck+.21,z)*smooth(high-.36,high+.03,y)
   let tail=smooth(donkey?.88:.23,donkey?1.08:.53,-z)
   if(q||tail)mask.push(j,x,y,z,q,tail)
  }
  return t=>{
   const angle=(donkey?.23:.11)*(.58+.56*sin(t*1.17)+.25*cos(t*2.54)),turn=.12*sin(t*1.44),flick=sin(t*3)*sin(t*.73)
   for(let i=0;i<mask.length;i+=6){
    const j=mask[i],x=mask[i+1],y=mask[i+2],z=mask[i+3],w=mask[i+4],h=mask[i+5]
    let a=angle*w,b=turn*w,l=(y-high)*sin(a)+(z-neck)*cos(a)
    pos.array[j]=x*cos(b)+l*sin(b)+flick*h*.13
    pos.array[j+1]=high+(y-high)*cos(a)-(z-neck)*sin(a)+h*.038*sin(t*2)
    pos.array[j+2]=neck+l*cos(b)-x*sin(b)
   }
   pos.needsUpdate=true
  }
 })
 root.userData.animate=t=>poses.forEach(fn=>fn(t))
 return root
}
function packDonkey(d){
 const p=trailGroup('Pack donkey',d,-1.67)
 p.rotation.y=.84

 // Real textured Rocketbox donkey with smooth wool saddle blanket, beveled leather panniers & belly girth
 // baked directly inside models/animals/donkey.glb as 'SaddleGear' weighted to donkey Spine1!
 const animal=M3D.placeModel(p,'models/posed/12_donkey_with_panniers.glb',{
  name:'DonkeyMesh',height:1.35,rotY:0,character:true,castShadow:true,receiveShadow:true,frustumCulled:false
 })
 // Keep hooves grounded on the trail with subtle breathing motion instead of tilting whole body
 animal.userData.animate=t=>{
  animal.scale.y=1+.014*sin(t*2.1)
  animal.rotation.y=.025*sin(t*.65)
 }
 contact(p,0,0,1.2,2.1)
 expedition.animals.push(animal)
}
// A stride has a planted phase and a shorter recovery. The ground targets
// stay fixed in trail coordinates during stance. Solve the two leg links.
function trekPose(id,path,X,heading,dt,gait){
 const p=party[id],scale=p.scale.y,{base,limbs,head,torso}=p.rig
 let state=expedition.walkers[id]??={path,X,angle:heading,phase:gait.phase,blend:0}
 const delta=path-state.path,travel=(Math.sign(delta)||1)*hypot(delta,X-state.X)
 const reset=abs(delta)>2||abs(X-state.X)>2
 const steep=onSteps(path)
 const length=scale*gait.stride*(steep?1.08:1.26)*(1+.032*sin(id*7))
 if(reset){state.phase=gait.phase;state.angle=heading;state.blend=0}
 else state.phase+=travel/length
 p.userData.stride=length
 state.path=path;state.X=X
 state.blend+=((reset?0:clamp(abs(travel)/max(.005,dt)/.54,0,1))-state.blend)*(1-Math.exp(-11*dt))
 state.angle+=Math.atan2(sin(heading-state.angle),cos(heading-state.angle))*(1-Math.exp(-6*dt))
 const a=state.angle,f=state.blend,t=state.phase*2*pi
 if(!gait.action)pole10(p,t,f)
 positionActor(id,X,path,a,f,t)
 p.position.y=height(X,path)
 const playerNear=abs(path-dist)<2.8&&!gait.action
 const look=playerNear?Math.atan2(sin(Math.atan2(x-X,path-dist)-a),cos(Math.atan2(x-X,path-dist)-a)):0
 p.rig.head.rotation.set(-.03+.03*sin(clock*1.1+id),clamp(look,-.65,.65)*.7+.12*sin(clock*.85+id*2),0)

}
function equipLocal(p,id){
 if(id===4){
  // KettleRig is now baked directly inside models/chars/tea_seller.glb (weighted 100% to Bip01 R Hand)!
  // Zero lag, zero detachment, wooden handle locked inside her curled right fist!
  p.userData.work=null
  p.userData.setGrip?.({kettle:true,pour:0})
 }else{
  // Real textured straightened broom.glb (shaft strictly at X=0,Z=0 from Y=0 to Y=1.35)
  const broomRig=joint(p,'BroomRig',0,0,0)
  M3D.placeModel(broomRig,'models/props/broom.glb',{name:'ShopBroom',scale:1.35,noCenter:true,noGround:true,x:0,y:0,z:0,prop:true,frustumCulled:false,onLoad:()=>{p.userData.dirtyLayer=true}})
  p.userData.work=broomRig
  p.userData.setGrip?.({broom:true,sweep:0})
 }
}
function workLocal(p,i,t){
 const {head,facePose}=p.rig
 const near=abs(dist-(i?18:6))<3.2
 const cycle=(t*.215+i)%1,reach=smooth(.07,.32,cycle)*(1-smooth(.63,.89,cycle)),pour=smooth(.26,.42,cycle)*(1-smooth(.56,.69,cycle))
 const age=clock-(p.userData.greet??-10),wave=smooth(0,.42,age)*(1-smooth(1.6,2.5,age))
 const sweep=sin(t*2.56)*(1-wave)
 if(p.userData?.setAction)p.userData.setAction(wave>.25?'wave':'work')
 if(p.userData?.setGrip){
  if(wave>.25)p.userData.setGrip(null)
  else if(i)p.userData.setGrip({broom:true,sweep})
  else p.userData.setGrip({kettle:true,pour})
 }
 p.rotation.y=i?-.75+.16*sweep:-.76+.14*reach
 head.rotation.set(near?-.04:.12,near?.22*sin(t*.61):i?.12*sweep:.06,0)
 if(near)facePose(zeros,smooth(.85,1,cos(t*1.62))**4,.12,0,.3,0,.1)
 p.pose(0,0,t)
 const prop=p.userData.work
 if(!prop)return
 if(!i){
  // Keep kettle upright below the curled fist with subtle forward pouring tilt
  const holder=prop.parent
  if(holder){
   holder.updateWorldMatrix(true,false)
   const qInv=holder.getWorldQuaternion(new T.Quaternion()).invert()
   prop.quaternion.copy(qInv.multiply(p.quaternion))
   prop.rotateX(.26*pour)
   prop.rotateZ(.05*sin(t*1.7))
  }
 }else if(p.userData.broomPose){
  const {bot,dir}=p.userData.broomPose
  prop.position.copy(bot)
  prop.quaternion.setFromUnitVectors(new V(0,1,0),dir)
 }
}
function setupCamp(site,i){
 const p=party[0]
 p.visible=true;p.getObjectByName('Harness').visible=p.getObjectByName('Pack').visible=false
 p.userData?.setGrip?.(null)
 const wrist=p.getObjectByName('WristR')
 const hammer=joint(wrist,'Peg hammer',0,0,0)
 cyl(hammer,0x91552c,0,.088,0,.022,.35)
 cyl(hammer,0x384351,0,.25,0,.049,.18).rotation.z=pi/2
 hammer.visible=i===3
 expedition.build={site,i,t:0,hammer,hit:-1}
 site.pieces[i].visible=true;pitchTentPart(site,i,0)
 crunch()
}
function restBuilder(){
 if(!expedition?.build)return
 const p=party[0]
 p.userData?.setCampPose?.(null)
 const hammer=expedition.build.hammer
 hammer.removeFromParent();M3D.safeDispose(hammer)
 p.visible=false;p.getObjectByName('Harness').visible=p.getObjectByName('Pack').visible=true
 expedition.build=null
}
function campActionPose(site,i,f,u){
 const {w,l,top}=campShape,z=-l+2*l*f
 let origin,heading,crouch,lean,right,left,drop=.39
 const world=p=>campWorld(site,p)
 if(i===0){
  // Move with the rolled edge of the groundsheet at the side, not through it.
  origin=world([w+.28,0,z]);heading=-pi/2;crouch=1;lean=.91;drop=.60
  right=world([w-.03,.13,z-.15]);left=world([w-.03,.13,z+.15])
 }else if(i===1){
  const hoop=site.hoops[2],a=campArch(pi/2+.25,0),b=campArch(pi/2-.25,0)
  right=hoop.localToWorld(new V(a[0],a[1]-campShape.hem,0));left=hoop.localToWorld(new V(b[0],b[1]-campShape.hem,0))
  const midpoint=right.clone().lerp(left,.5)
  origin=midpoint.clone().add(new V(0,0,.40));heading=pi;crouch=1*(1-f);lean=.88*(1-f);drop=.59
 }else if(i===2){
  origin=world([w+.40,0,z]);heading=-pi/2;crouch=.24;lean=.25
  const a=campArch(pi*.78,z),b=campArch(pi*.78,z-.23)
  right=world(b);left=world(a)
 }else{
  const peg=site.guys[3].stake,drive=Math.pow(.5+.5*cos(6*pi*(u-1/6)),2)
  origin=world([peg[0]+.29,0,peg[2]+.24]);heading=Math.atan2(-.29,-.24);crouch=.89;lean=.72;drop=.49
  right=world([peg[0]+.02,peg[1]+.21+.38*(1-drive),peg[2]-.04])
  // Brace the free hand on the forward knee, safely clear of the hammer.
  left=null
 }
 // The actor stands on the actual ground. The tent floor is above that
 // ground on its small pad, hence independent of the actor's foot height.
 origin.y=height(origin.x,-origin.z,true)
 if(i>0&&abs(origin.x-site.t.position.x)<w+.13&&abs(origin.z-site.t.position.z)<l+.13){const raised=max(0,site.t.position.y+.045-origin.y);origin.y+=raised;if(i===1)drop=min(.72,drop+raised/max(.25,crouch))}
 if(!left)left=origin.clone().add(new V(.22,.46,.18).applyAxisAngle(new V(0,1,0),heading))
 return {origin,heading,crouch,lean,drop,right,left,reach:smooth(0,.10,u)*(1-.15*smooth(.94,1,u))}
}
function pitchFrame(dt){
 const b=expedition.build
 if(!b)return
 b.t+=dt
 const {site,i}=b,p=party[0]
 const u=clamp(b.t/[3.6,3.8,4.2,4.6][i],0,1),f=smooth(.04,.92,u)
 pitchTentPart(site,i,f)
 const pose=campActionPose(site,i,f,u)
 const delta=b.lastOrigin?pose.origin.clone().sub(b.lastOrigin):new V()
 delta.y=0;const travel=delta.length()
 b.lastOrigin=pose.origin.clone();b.phase=(b.phase||0)+travel*2*pi/.95
 pose.travel=dt>0?travel/dt:0;pose.phase=b.phase;pose.moveDir=travel>.00001?delta.normalize():null
 p.visible=true;p.position.copy(pose.origin);p.rotation.y=pose.heading
 p.userData.setGrip(null);p.userData.setCampPose(pose);p.pose(b.phase,pose.travel>.09?.48:0,clock)
 if(i===3){
  const wrist=p.getObjectByName('WristR'),target=campWorld(site,site.guys[3].stake)
  wrist.updateWorldMatrix(true,false)
  const aim=wrist.worldToLocal(target.clone())
  if(aim.lengthSq()>.0001)b.hammer.quaternion.setFromUnitVectors(new V(0,1,0),aim.normalize())
  const strike=Math.floor(u*3+.51)
  if(strike>b.hit){b.hit=strike;if(strike){crunch();note(285,.14,.14)}}
 }
 // Keep the working hands, the full tent and the contact point in frame.
 const focus=pose.right.clone().lerp(pose.left,.5).lerp(site.t.getWorldPosition(new V()).add(new V(0,.8,0)),.32)
 const portrait=innerWidth<innerHeight
 const cameraOffset=i===3?new V(3.8,1.65,2.7):new V(3.85,2.1,3.5)
 if(portrait)cameraOffset.multiplyScalar(1.22)
 cam.fov=portrait?68:48;cam.updateProjectionMatrix()
 cam.position.copy(site.t.getWorldPosition(new V()).add(cameraOffset))
 cam.lookAt(focus)
 $('use').hidden=true
 $('hint').textContent=['Arjun unrolls the groundsheet…','Raising the three flexible hoops…','Pulling the flysheet over the frame…','Driving in the stakes…'][i]
 if(u===1){
  pitchTentPart(site,i,1);restBuilder()
  $('hint').textContent='Secure the next section.'
  if(i===3){game.warm=min(100,game.warm+12);message('Shelter ready.   +12 warmth');chime()}
 }
}
function weatherFX(t){
 if(mode!=='walk'||!expedition)return false
 const w=flakes.width,h=flakes.height
 if(expedition.storm?.power)return blowingSnow(t,w,h,expedition.storm.power)
 const wet=['shops','jaubari','tent','wood'].includes(eventNow.task)
 const gust=.5+.5*sin(t*.91+.75*sin(t*1.46))
 if(expedition.wind)expedition.wind.value=t+.39*sin(t*1.17)
 if(!wet)return false
 snow.clearRect(0,0,w,h)
 const amount=expedition.airClimate?.rain??.85
 // A single existing 2D canvas; three depth bands with varied speed, length,
 // opacity and wind. Counts are bounded per graphics tier (not per drop mesh).
 const count=Math.min(particles.length,Math.round([460,780,1120][renderQuality()]*amount))
 const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
 const total=reduced?Math.round(count*.35):count
 const wind=expedition.airClimate?.wind??.65
 const slant=.18+wind*.42+gust*.19
 for(let band=0;band<3;band++){
  const reach=[.58,1,1.48][band],scale=Math.max(.55,h/730)
  snow.strokeStyle=['rgba(155,177,198,.22)','rgba(188,209,228,.36)','rgba(215,228,243,.47)'][band]
  snow.lineWidth=[.64,.92,1.26][band]*Math.min(1.6,scale)
  snow.beginPath()
  for(let i=band;i<total;i+=3){
   const [a,b,r,phase]=particles[i]
   const l=(9+23*r)*reach*scale
   const speed=(.66+.55*r)*reach
   const tick=t*(.17+.22*wind)*reach+.025*Math.sin(t*.91+phase)
   const x=(a+tick)%1*w,y=(b+t*speed)%1*h
   snow.moveTo(x,y);snow.lineTo(x+l*slant,y+l)
  }
  snow.stroke()
 }
 if(ac&&expedition.rain)expedition.rain.setTargetAtTime(amount*(.09+.065*gust),ac.currentTime,.2)
 return true
}
function trailLife(e){
 const v=expedition
 v.walkers={}
 if(['shops','jaubari','tent','wood'].includes(e.task)){
  if(ac){
   let [src,level]=noise(3600)
   src.loop=true;level.value=.001;src.start()
   v.rain=level;v.shower=src
  }
  scene.fog.density=trailIdentity(at,e.task).density+.009
  $('world').style.filter='saturate(.84) brightness(.91)'
 }
 if(e.task==='panda'||e.task==='wood'){
  const root=trailGroup('Red panda',10,-1.5)
  Stream.track(Stream.script('animals.js').then(()=>{
   if(v!==expedition)return
   const panda=animalModel(root,'panda')
   panda.rotation.y=1.11;panda.position.y=1.61
   v.animals.push(panda)
  }),'red panda')
  cord(root,0x493122,[[-1,0,0],[-.76,1.49,0],[.02,1.57,0],[.79,1.53,-.15]],.084)
 }
 if(e.task==='tonglu'||e.task==='jaubari'||e.task==='wheel'||e.task==='tea'){
  const d=e.task==='tea'?14:11
  v.wild={d,root:trailGroup('Wildlife',d,0),legs:[]}
  if(e.task==='jaubari'||e.task==='wheel')loadStag(v.wild)
  else pheasant(v.wild)
 }
}
function pheasant(o){
 o.name='Blood pheasant'
 let p=o.root
 // Real textured Rocketbox bird (MIT License) tinted crimson-sage for Himalayan blood pheasant
 M3D.placeModel(p,'models/animals/pheasant.glb',{
  name:'PheasantMesh',height:.46,y:0,character:true,tint:0xd28578,castShadow:true,receiveShadow:true,frustumCulled:false
 })
 o.head=joint(p,'Head',0,.29,.12)
 o.legs=[]
 // Find real skeleton leg bones inside pheasant.glb so legs visibly step as it walks
 setTimeout(()=>{
  p.traverse(b=>{
   if(b.isBone&&/leg|thigh|foot|shin|calf/i.test(b.name))o.legs.push(b)
  })
 },600)
}
function wildlifeFrame(o,dt){
 if(!o)return
 if(o.stag)return stagFrame(o)
 if(dist>=o.d-6&&!o.start){o.start=clock;message(o.name+'  ·  On the trail')}
 let age=o.start?clock-o.start:0,u=smooth(.5,9.5,age)
 const x=course(o.d)-1.86+3.94*u
 o.root.position.set(x,height(x,o.d)+.01,-o.d)
 o.root.rotation.y=1.27+.3*u
 const stride=sin(pi*u)
 o.head.rotation.set(.2+.49*(1-stride)*sin(clock*2.3),-.77*(1-stride),0)
 if(o.legs.length)o.legs.forEach((l,i)=>l.rotation.x=.48*stride*sin(u*(o.legs.length<=2?42:28)+[0,pi,pi,0][i%4]))
 o.root.rotation.z=.09*stride*sin(u*32)
 o.root.rotation.x=.05*stride*abs(sin(u*32))
 o.root.position.y+=.028*stride*abs(sin(u*32))
}
