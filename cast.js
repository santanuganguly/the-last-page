const names=['Arjun','Meera','Kabir','Nisha','Pemba','Dawa']
const coats=[0xcc4523,0xf0ac21,0x196b96,0x984675,0x16645e,0x9fab43]
const unitBox=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,16,12)
const materials=new Map()
function surface(c){
 if(typeof c==='object')return c
 if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.78}))
 return materials.get(c)
}
function put(parent,geo,col,x,y,z){
 let o=new T.Mesh(geo,surface(col));o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o
}
function block3(p,c,x,y,z,w,h,d){let o=put(p,unitBox,c,x,y,z);o.scale.set(w,h,d);return o}
function oval(p,c,x,y,z,w,h,d){let o=put(p,sphere,c,x,y,z);o.scale.set(w,h,d);return o}
function joint(p,name,x=0,y=0,z=0){let g=new T.Group();g.name=name;g.position.set(x,y,z);p.add(g);return g}
function cyl(p,c,x,y,z,r,h,r2=r){return put(p,new T.CylinderGeometry(r,r2,h,16),c,x,y,z)}
function cord(p,c,pts,r){
 const curve=new T.CatmullRomCurve3(pts.map(v=>new V(...v)))
 return put(p,new T.TubeGeometry(curve,pts.length*3,r,7),c,0,0,0)
}
function shell(parent,c,rings,x=0,y=0,z=0,seams=0){
 let pos=[],ind=[],colors=[],N=24,H=seams?seams*6:rings.length-1
 for(let j=0;j<=H;j++){
  let h=j/H*(rings.length-1),a=rings[Math.floor(h)],b=rings[min(rings.length-1,Math.ceil(h))],q=h%1
  let [Y,R,D,Z=0]=a.map((v,k)=>v*(1-q)+b[k]*q)
  for(let i=0;i<N;i++){
   let theta=i*2*pi/N,loft=seams?abs(sin(j*pi/6))**.44:1
   let w=.92+.08*loft
   pos.push(R*w*cos(theta),Y,D*w*sin(theta)+Z)
   let tint=.72+.28*loft;colors.push(tint,tint,tint)
   if(j>0){let u=(j-1)*N+i,v=(j-1)*N+(i+1)%N;ind.push(u,u+N,v,v,u+N,v+N)}
  }
 }
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(ind);g.computeVertexNormals()
 let m=surface(c).clone();m.vertexColors=true;m.side=T.DoubleSide
 return put(parent,g,m,x,y,z)
}
function lantern(parent,x,y,z,hang=false){
 let l=joint(parent,'Lamp',x,y,z)
 // Real textured copper hurricane kerosene lantern (wire handle bail centered in curled palm grip)
 M3D.placeModel(l,'models/props/lantern.glb',{height:.29,y:hang?-.278:0,prop:true,frustumCulled:false,emissive:0xff9a28,emissiveIntensity:.32})
 const bulb=new T.Mesh(new T.SphereGeometry(.034,8,6),new T.MeshBasicMaterial({color:0xffe59c}))
 bulb.position.set(0,hang?-.18:.10,0);l.add(bulb)
 return l
}

// Each character maps to a distinct, textured, rigged Microsoft Rocketbox avatar (MIT License)
// with shared 25-clip mocap animations and 67 ARKit/Viseme facial blendshapes.
const portraits={
 Arjun:        {file:'models/chars/arjun.glb',      gender:'male',   height:1.00, width:1.00, pack:'models/props/backpack.glb', packRotY:pi, packTint:0xe0c8b0},
 Meera:        {file:'models/chars/meera.glb',      gender:'female', height:0.95, width:0.99, pack:'models/props/backpack.glb', packRotY:pi, packTint:0xd8a88a},
 Kabir:        {file:'models/chars/kabir.glb',      gender:'male',   height:1.03, width:1.02, pack:'models/props/rucksack.glb', packRotY:0,  packTint:0x9eb8cc},
 Nisha:        {file:'models/chars/nisha.glb',      gender:'female', height:0.96, width:0.98, pack:'models/props/rucksack.glb', packRotY:0,  packTint:0xc4b0c8},
 Pemba:        {file:'models/chars/pemba.glb',      gender:'female', height:0.94, width:1.03, pack:'models/props/rucksack.glb', packRotY:0,  packTint:0xc8b49c},
 Dawa:         {file:'models/chars/dawa.glb',       gender:'male',   height:0.99, width:1.00, pack:'models/props/rucksack.glb', packRotY:0,  packTint:0xb0bc98},
 Tara:         {file:'models/chars/tara.glb',       gender:'female', height:0.97, width:0.98, pack:'models/props/backpack.glb', packRotY:pi, packTint:0xd8b094},
 Dev:          {file:'models/chars/dev.glb',        gender:'male',   height:0.99, width:0.98, pack:'models/props/rucksack.glb', packRotY:0,  packTint:0x9ab0b5},
 Mira:         {file:'models/chars/mira.glb',       gender:'female', height:0.94, width:1.00, pack:'models/props/backpack.glb', packRotY:pi, packTint:0xd2b8cc},
 'Tea seller': {file:'models/chars/tea_seller.glb', gender:'female', height:0.96, width:0.99, pack:null},
 Shopkeeper:   {file:'models/chars/shopkeeper.glb', gender:'male',   height:0.97, width:1.04, pack:null}
}

function makeMorphDriver(meshes){
 const entries=[]
 for(const m of meshes){
  const dict=m.morphTargetDictionary,infl=m.morphTargetInfluences
  if(dict&&infl)entries.push({dict,infl})
 }
 const set=(name,val)=>{
  const v=clamp(val,0,1)
  for(const {dict,infl} of entries){const idx=dict[name];if(idx!==undefined)infl[idx]=v}
 }
 return (ph,blink,lift,frown,smile,glance,tired)=>{
  if(!entries.length)return
  const open=clamp(ph?.open||0,0,1),round=clamp(ph?.round||0,0,1),wide=clamp(ph?.wide||0,0,1)
  const seal=clamp(ph?.seal||0,0,1),lip=clamp(ph?.lip||0,0,1)
  set('AK_25_JawOpen',open*0.82)
  set('AA_VI_10_aa',open*0.68*(1-round))
  set('AA_VI_13_O',round*0.64)
  set('AA_VI_12_I',wide*0.52)
  set('AA_VI_01_PP',seal*0.68)
  set('AA_VI_02_FF',lip*0.62)
  set('AK_32_MouthFunnel',round*0.42)
  set('AK_38_MouthPucker',round*0.30)
  set('AK_09_EyeBlinkLeft',blink)
  set('AK_10_EyeBlinkRight',blink)
  set('AK_03_BrowInnerUp',lift*0.55)
  set('AK_01_BrowDownLeft',frown*0.50)
  set('AK_02_BrowDownRight',frown*0.50)
  set('AK_44_MouthSmileLeft',smile*0.60)
  set('AK_45_MouthSmileRight',smile*0.60)
  set('AK_30_MouthFrownLeft',tired*0.35)
  set('AK_31_MouthFrownRight',tired*0.35)
  const g=clamp(glance*2.0,-1,1)
  set('AK_13_EyeLookInLeft',max(0,-g)*0.5)
  set('AK_15_EyeLookOutLeft',max(0,g)*0.5)
  set('AK_14_EyeLookInRight',max(0,g)*0.5)
  set('AK_16_EyeLookOutRight',max(0,-g)*0.5)
 }
}

// Solve the rendered Rocketbox skeleton, not the legacy guide nodes.
// Foot/hand targets are in world metres and bounded by the actual bones.
function solveCampChain(upper,lower,end,target,pole){
 if(!upper?.parent||!lower?.parent||!end)return false
 const a=upper.getWorldPosition(new V()),b=lower.getWorldPosition(new V()),c=end.getWorldPosition(new V())
 const l1=a.distanceTo(b),l2=b.distanceTo(c)
 if(l1<.025||l2<.025)return false
 const dir=target.clone().sub(a),d=clamp(dir.length(),abs(l1-l2)+.005,l1+l2-.005)
 if(dir.lengthSq()<1e-8)return false
 dir.normalize()
 const bend=pole.clone().addScaledVector(dir,-pole.dot(dir))
 if(bend.lengthSq()<1e-7)bend.set(0,0,1).addScaledVector(dir,-dir.z)
 if(bend.lengthSq()<1e-7)bend.set(1,0,0)
 bend.normalize()
 const projection=(l1*l1+d*d-l2*l2)/(2*d)
 const knee=a.clone().addScaledVector(dir,projection).addScaledVector(bend,Math.sqrt(max(0,l1*l1-projection*projection)))
 const reachable=a.clone().addScaledVector(dir,d)
 const align=(bone,from,to)=>{
  if(from.lengthSq()<1e-8||to.lengthSq()<1e-8)return
  const rotation=new T.Quaternion().setFromUnitVectors(from.normalize(),to.normalize())
  const q=bone.getWorldQuaternion(new T.Quaternion())
  bone.quaternion.copy(bone.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(rotation.multiply(q)))
  bone.updateMatrixWorld(true)
 }
 align(upper,b.clone().sub(a),knee.clone().sub(a))
 const joint=lower.getWorldPosition(new V()),tip=end.getWorldPosition(new V())
 align(lower,tip.sub(joint),reachable.sub(joint))
 return true
}
function restoreCampRig(saved){
 if(!saved)return
 for(const [bone,position,rotation] of saved){bone.position.copy(position);bone.quaternion.copy(rotation)}
}
function applyCampRig(root,bones,plan,armSolver){
 const pelvis=bones['Bip01 Pelvis'],chest=bones['Bip01 Spine1']||bones['Bip01 Spine2']
 if(!pelvis?.parent||!chest?.parent)return null
 const changed=[pelvis,chest]
 const feet=[]
 root.updateMatrixWorld(true)
 for(const side of ['R','L']){
  const thigh=bones['Bip01 '+side+' Thigh'],calf=bones['Bip01 '+side+' Calf'],foot=bones['Bip01 '+side+' Foot']
  if(thigh&&calf&&foot){feet.push({thigh,calf,foot,target:foot.getWorldPosition(new V()),rotation:foot.getWorldQuaternion(new T.Quaternion())});changed.push(thigh,calf,foot)}
  for(const node of ['UpperArm','Forearm','Hand'])if(bones['Bip01 '+side+' '+node])changed.push(bones['Bip01 '+side+' '+node])
 }
 const saved=changed.map(bone=>[bone,bone.position.clone(),bone.quaternion.clone()])
 const crouch=clamp(plan.crouch,0,1),lean=clamp(plan.lean||0,0,.96)
 const forward=new V(0,0,1).transformDirection(root.matrixWorld),right=new V(1,0,0).transformDirection(root.matrixWorld)
 const hip=pelvis.getWorldPosition(new V()).addScaledVector(forward,-.075*crouch)
 hip.y-=(plan.drop??.39)*crouch
 pelvis.position.copy(pelvis.parent.worldToLocal(hip));pelvis.updateMatrixWorld(true)
 const rotation=new T.Quaternion().setFromAxisAngle(right,lean).multiply(chest.getWorldQuaternion(new T.Quaternion()))
 chest.quaternion.copy(chest.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(rotation))
 chest.updateMatrixWorld(true)
 for(const [i,f] of feet.entries()){
  if(plan.moveDir&&plan.travel>.06){
   const phase=(plan.phase||0)+i*pi
   f.target.addScaledVector(plan.moveDir,.12*sin(phase))
   f.target.y+=.065*max(0,cos(phase))
  }
  if(solveCampChain(f.thigh,f.calf,f.foot,f.target,forward)){
   f.foot.quaternion.copy(f.foot.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(f.rotation))
   f.foot.updateMatrixWorld(true)
  }
 }
 const reach=clamp(plan.reach??1,0,1)
 // The wrists and fingers still follow the real mesh after IK. Use the
 // actual prop coordinates, transformed back to the actor's root.
 for(const side of ['R','L']){
  const target=side==='R'?plan.right:plan.left
  if(target)armSolver(side,root.worldToLocal(target.clone()),new V(side==='R'?-.8:.8,-.5,.15),reach)
 }
 root.updateMatrixWorld(true)
 return saved
}
function human(id,role=names[id],lazy=false){
 const look=portraits[role]||portraits[names[id]]||portraits.Arjun
 const root=new T.Group()
 root.name=role
 root.scale.set(look.height*look.width,look.height,look.height)

 // Virtual compatibility rig nodes for legacy references
 const base=joint(root,'Pelvis',0,.92,0)
 const torso=joint(base,'Chest',0,0,0)
 const head=joint(torso,'Head',0,.62,0)
 const harness=joint(root,'Harness')

 // Mount Pack visibility proxy directly under root (baked fitted PackRig lives inside hiker GLBs!)
 const pack=joint(root,'Pack',0,1.24,-.16)
 pack.visible=!!look.pack

 // Mount WristR & WristL directly under root so props follow Bip01 R/L palm grip sockets in root-local coordinates
 const wristR=joint(root,'WristR',-.32,1.02,.10)
 const wristL=joint(root,'WristL',.32,1.02,.10)
 const makeLimb=s=>{
  const suf=s<0?'R':'L'
  const thigh=new T.Group();thigh.name='Thigh'+suf
  const shin=new T.Group();shin.name='Shin'+suf
  const foot=new T.Group();foot.name='Foot'+suf
  const arm=new T.Group();arm.name='Arm'+suf
  const elbow=new T.Group();elbow.name='Elbow'+suf
  arm.add(elbow);thigh.add(shin);shin.add(foot)
  const hand=()=>{}
  return {s,thigh,shin,foot,arm,elbow,hand}
 }
 // limbs[0] = Right (s=-1), limbs[1] = Left (s=1)
 const limbs=[makeLimb(-1),makeLimb(1)]

 // Note: All 9 hikers now have fitted shoulder-strapped backpacks/rucksacks ('PackRig', Bip01 Spine2)
 // AND rigged trekking poles ('PoleRig', Bip01 R Hand); Tea seller has 'KettleRig' (Bip01 R Hand)!
 let bakedPack=null,bakedPole=null,bakedKettle=null
 if(role==='Pemba'){
  // Hang copper hurricane lantern cleanly from her left palm grip (fingers hook wire bail!)
  // Hand-held lantern removed per user request
 }

 // Real Rocketbox character animation, baked pack sync, two-bone arm IK & finger-curl grip state
 let mixer=null,actions={},activeAction=null,activeName='',bones={},morphDriver=()=>{}
 let posed=null,walkPhase=0
 let avatarReady=false,lastUpdateMs=-1,curStride=0,curSitting=false,movingState=false
 let requestedAction=null,headTargetYaw=0,headTargetPitch=0,waveAge=0,campPlan=null,campSaved=null
 let gripState={poleSide:0,polePhase:0,poleWalk:0,kettle:false,pour:0,broom:false,sweep:0,lantern:role==='Pemba',suppress:false,breakMode:null,breakU:0,breakTarget:null}
 const qTmp=new T.Quaternion(),qWorld=new T.Quaternion(),qInv=new T.Quaternion(),qCurl=new T.Quaternion(),qParInv=new T.Quaternion()
 const ikGoal=new V(),ikHint=new V()
 const mRootInv=new T.Matrix4()
 const axUp=new V(0,1,0),axRight=new V(1,0,0),axZ=new V(0,0,1),axThumb=new V(0.35,0.25,0.90).normalize()
 const wp=new V(),vp=new V(),vA=new V(),vB=new V(),vC=new V(),vDir=new V(),vBend=new V(),vElbow=new V(),vCur=new V(),vReq=new V()
 const FINGER_CURLS={
  Finger1:0.95,Finger11:1.30,Finger12:0.88,
  Finger2:1.02,Finger21:1.36,Finger22:0.94,
  Finger3:1.05,Finger31:1.38,Finger32:0.94,
  Finger4:1.08,Finger41:1.36,Finger42:0.92,
  Finger0:0.36,Finger01:0.65,Finger02:0.78
 }

 const fingerAngles=Object.entries(FINGER_CURLS)
 function curlFingers(sideChar,amt=1){
  if(amt<=0.01)return
  const pfx=`Bip01 ${sideChar} `
  for(const [fn,ang] of fingerAngles){
   const b=bones[pfx+fn]
   if(!b)continue
   if(!b.userData.restQ)b.userData.restQ=b.quaternion.clone()
   if(fn.startsWith('Finger0'))qCurl.setFromAxisAngle(axThumb,ang*amt*0.82)
   else qCurl.setFromAxisAngle(axZ,ang*amt)
   b.quaternion.copy(b.userData.restQ).multiply(qCurl)
  }
 }

 function solveArmIK(sideChar,targetRootLocal,poleRootLocal,amt=1){
  if(amt<=0.01)return
  const u=bones[`Bip01 ${sideChar} UpperArm`]
  const f=bones[`Bip01 ${sideChar} Forearm`]
  const h=bones[`Bip01 ${sideChar} Hand`]
  if(!u||!f||!h||!u.parent||!f.parent)return
  root.updateWorldMatrix(true,false)
  const targetW=ikGoal.copy(targetRootLocal).applyMatrix4(root.matrixWorld)
  const poleW=ikHint.copy(poleRootLocal).transformDirection(root.matrixWorld)
  u.getWorldPosition(vA)
  f.getWorldPosition(vB)
  h.getWorldPosition(vC)
  const L1=vA.distanceTo(vB),L2=vB.distanceTo(vC)
  if(L1<0.05||L2<0.05)return
  vDir.copy(targetW).sub(vA)
  const d=clamp(vDir.length(),0.10,L1+L2-0.015)
  vDir.normalize()
  const cosA=clamp((L1*L1+d*d-L2*L2)/(2*L1*d),-1,1)
  const sinA=Math.sqrt(max(0,1-cosA*cosA))
  vBend.copy(poleW).addScaledVector(vDir,-poleW.dot(vDir))
  if(vBend.lengthSq()<1e-6)vBend.set(sideChar==='L'?1:-1,-0.6,0.3)
  vBend.normalize()
  vElbow.copy(vA).addScaledVector(vDir,L1*cosA).addScaledVector(vBend,L1*sinA)

  vCur.copy(vB).sub(vA).normalize()
  vReq.copy(vElbow).sub(vA).normalize()
  qWorld.setFromUnitVectors(vCur,vReq)
  u.getWorldQuaternion(qTmp)
  u.parent.getWorldQuaternion(qParInv).invert()
  qWorld.multiply(qTmp)
  u.quaternion.slerp(qParInv.multiply(qWorld),amt)
  u.updateMatrixWorld(true)

  f.getWorldPosition(vB)
  h.getWorldPosition(vC)
  vCur.copy(vC).sub(vB).normalize()
  vReq.copy(targetW).sub(vB).normalize()
  qWorld.setFromUnitVectors(vCur,vReq)
  f.getWorldQuaternion(qTmp)
  f.parent.getWorldQuaternion(qParInv).invert()
  qWorld.multiply(qTmp)
  f.quaternion.slerp(qParInv.multiply(qWorld),amt)
  f.updateMatrixWorld(true)
 }

 function playClip(name,fade=.32,rate=1){
  if(!mixer||!actions[name])return
  const next=actions[name]
  if(activeAction===next){
   next.timeScale=rate
   return
  }
  next.timeScale=rate
  if(name==='wave'||name==='drink'||name==='phone_text'){
   next.setLoop(T.LoopOnce,1)
   next.clampWhenFinished=name!=='wave'
   next.reset()
   if(name==='wave')waveAge=0
  }else if(!activeAction){
   next.reset()
  }
  next.enabled=true
  next.setEffectiveWeight(1)
  next.play()
  if(activeAction)activeAction.crossFadeTo(next,fade,false)
  activeAction=next;activeName=name
 }

 let mounted=false
 function mount(){
 if(mounted)return
 mounted=true
 const useExports=new URLSearchParams(location.search).get("posed")==="1"
 const original=useExports?Promise.resolve(null):Promise.all([
  M3D.load(look.file,{character:true,castShadow:true,receiveShadow:true}),
  M3D.loadAnims(look.gender)
 ])
 return trackAsset(original.then(result=>{
  if(!result)return mountExport()
  const [asset,clips]=result
  if(!asset.scene.getObjectByProperty('isSkinnedMesh',true)||!clips.walk||!clips.idle)throw Error("Missing locomotion clips")
  let model
  if(asset.scene.userData.mountedOnce){
   model=M3D.cloneSkinned(asset.scene,{character:true,castShadow:true,receiveShadow:true})
  }else{
   model=asset.scene
   asset.scene.userData.mountedOnce=true
  }
  model.name='RocketboxAvatar'
  const morphMeshes=[]
  model.traverse(o=>{
   if(o.isMesh){
    o.frustumCulled=false
    o.userData.sharedAsset=true
    if(o.morphTargetDictionary)morphMeshes.push(o)
    if(o.name&&o.name.includes('PackRig'))bakedPack=o
    if(o.name&&o.name.includes('PoleRig'))bakedPole=o
    if(o.name&&o.name.includes('KettleRig'))bakedKettle=o
   }
   if(o.isBone||o.name?.startsWith('Bip01'))bones[o.name.replaceAll('_',' ')]=o
  })
  if(!bakedPack)bakedPack=model.getObjectByName('PackRig')||null
  if(!bakedPole)bakedPole=model.getObjectByName('PoleRig')||null
  if(!bakedKettle)bakedKettle=model.getObjectByName('KettleRig')||null
  if(bakedPack){
   bakedPack.visible=pack.visible
   bakedPack.frustumCulled=false
   bakedPack.castShadow=true
   bakedPack.receiveShadow=true
   root.userData.packMesh=bakedPack
  }
  if(bakedPole){
   bakedPole.visible=!!gripState.poleSide&&!gripState.suppress
   bakedPole.frustumCulled=false
   bakedPole.castShadow=true
   bakedPole.receiveShadow=true
   root.userData.poleMesh=bakedPole
  }
  if(bakedKettle){
   bakedKettle.visible=true
   bakedKettle.frustumCulled=false
   bakedKettle.castShadow=true
   bakedKettle.receiveShadow=true
   root.userData.kettleMesh=bakedKettle
  }
  if(root.layers?.mask)model.traverse(o=>{o.layers.mask|=root.layers.mask})
  root.add(model)
  morphDriver=makeMorphDriver(morphMeshes)

  const sb=bones['Bip01 Spine2']||bones['Bip01 Spine1']||bones['Bip01 Spine']
  root.userData.spineBone=sb||null
  root.userData.headBone=bones['Bip01 Head']||null
  root.userData.rHandBone=bones['Bip01 R Hand']||null
  root.userData.lHandBone=bones['Bip01 L Hand']||null
  root.userData.pelvisBone=bones['Bip01 Pelvis']||null
  root.userData.dirtyLayer=true

  mixer=new T.AnimationMixer(model)
  for(const [name,clip] of Object.entries(clips)){
   actions[name]=mixer.clipAction(clip)
  }
  avatarReady=true
  movingState=curStride>.16
  const initialClip=curSitting?'sit_chair_idle':movingState?'walk':'idle'
  playClip(initialClip,.01,1)
  if(actions[initialClip]){
   const dur=Math.max(.5,actions[initialClip].getClip().duration)
   actions[initialClip].time=(id*1.37+Math.random()*2)%dur
  }
  mixer.update(0.016)
  syncAttachedNodes()
 }).catch(err=>{if(!useExports)return mountExport();throw err}),role)
 }
 if(lazy){
  let visible=false
  Object.defineProperty(root,'visible',{get:()=>visible,set:value=>{
   visible=value
   if(value)mount()
  }})
 }else mount()
 async function mountExport(){
  const file={"Arjun": "models/posed/01_arjun_holding_pole.glb", "Meera": "models/posed/02_meera_holding_pole.glb", "Kabir": "models/posed/03_kabir_holding_pole.glb", "Nisha": "models/posed/04_nisha_holding_pole.glb", "Pemba": "models/posed/05_pemba_holding_pole_and_lantern.glb", "Dawa": "models/posed/06_dawa_holding_pole.glb", "Tara": "models/posed/07_tara_holding_pole.glb", "Dev": "models/posed/08_dev_holding_pole.glb", "Mira": "models/posed/09_mira_holding_pole.glb", "Tea seller": "models/posed/10_tea_seller_holding_kettle.glb", "Shopkeeper": "models/posed/11_shopkeeper_holding_broom.glb"}[role]
  if(!file)throw Error('Unknown role '+role)
  const asset=await M3D.load(file,{character:true})
  const model=asset.scene.clone(true)
  if(role==='Tea seller'||role==='Shopkeeper'){
   root.add(model)
   if(root.userData.work)root.userData.work.visible=false
   posed=()=>{model.rotation.z=.016*sin(clock*2.4);model.rotation.x=.075*(gripState.pour||0)}
  }else{
   if(role==='Pemba')wristL.clear()
   posed=bindHiker(root,model,look.gender==='female',gripState,wristR,pack)
  }
  root.userData.posed=true
 }

 function syncAttachedNodes(){
  if(!avatarReady)return
  if(bakedPack)bakedPack.visible=pack.visible
  if(bakedPole){
   const hidePole=gripState.suppress||curSitting||!!gripState.breakMode||requestedAction==='drink'||requestedAction==='phone'||requestedAction==='sit'
   bakedPole.visible=!!gripState.poleSide&&!hidePole
  }
  root.updateMatrixWorld(true)
  mRootInv.copy(root.matrixWorld).invert()

  // Sync hands directly to exact PALM GRIP midpoint (between Finger1/2/3 & slightly inward into palm)
  const syncHand=(proxy,sideChar)=>{
   const bone=bones[`Bip01 ${sideChar} Hand`]
   const f1=bones[`Bip01 ${sideChar} Finger1`]
   const f2=bones[`Bip01 ${sideChar} Finger2`]
   const f3=bones[`Bip01 ${sideChar} Finger3`]
   if(!bone)return
   bone.getWorldPosition(wp)
   if(f1&&f2&&f3){
    f1.getWorldPosition(vA)
    f2.getWorldPosition(vB)
    f3.getWorldPosition(vC)
    wp.copy(vA).add(vB).add(vC).multiplyScalar(1/3)
    // Nudge slightly along palm-inward axis (+Y local on Finger2 bone)
    vDir.set(0,1,0).transformDirection(f2.matrixWorld)
    wp.addScaledVector(vDir,0.021)
   }else if(f1){
    f1.getWorldPosition(vp)
    wp.lerp(vp,.55)
   }
   wp.applyMatrix4(mRootInv)
   proxy.position.copy(wp)
  }
  syncHand(wristR,'R')
  syncHand(wristL,'L')

  // Keep Pemba's hanging lantern upright below her left palm grip
  if(role==='Pemba'){
   const lmp=wristL.getObjectByName('Lamp')
   if(lmp){
    wristL.updateWorldMatrix(true,false)
    qInv.copy(wristL.getWorldQuaternion(qTmp)).invert()
    lmp.quaternion.copy(qInv.multiply(root.quaternion))
    lmp.rotateZ(0.05*sin(clock*1.9))
    lmp.rotateX(0.04*cos(clock*1.5))
   }
  }

  if(bones['Bip01 Head']){
   bones['Bip01 Head'].getWorldPosition(wp).applyMatrix4(mRootInv)
   root.userData.headWorldY=wp.y
  }
  // Only the grip proxies changed after the skeleton pass.
  wristL.updateWorldMatrix(false,true)
  wristR.updateWorldMatrix(false,true)
 }

 function stepAnimation(forceDt){
  if(!avatarReady||!mixer)return
  const nowMs=typeof performance!=='undefined'?performance.now():0
  // Guarantee mixer.update() runs AT MOST ONCE per rendered frame!
  if(lastUpdateMs>=0&&nowMs-lastUpdateMs<6){
   return
  }
  if(campSaved){restoreCampRig(campSaved);campSaved=null}
  const maxStep=typeof budget==='function'?Math.max(.06,1/budget().hz):.06
  const dt=forceDt!=null?clamp(forceDt,0,maxStep):lastUpdateMs<0?.016:clamp((nowMs-lastUpdateMs)/1000,0,maxStep)
  lastUpdateMs=nowMs

  // Smooth walk hysteresis prevents choppy crossfade thrashing
  if(curStride>.16)movingState=true
  else if(curStride<.08)movingState=false

  if(requestedAction==='wave')waveAge+=dt
  const act=requestedAction==='wave'&&waveAge>2.35?null:requestedAction
  // If waving while holding a trekking pole in the RIGHT hand, keep the body in idle/walk
  // so the right hand stays planted on the pole while we procedurally wave with the FREE LEFT hand!
  const leftHandWave=act==='wave'&&!!gripState.poleSide&&!gripState.suppress&&!curSitting
  let clip='idle',rate=1,fade=.32
  if(campPlan){clip='idle';fade=.10}
  else if(curSitting||act==='sit'){
   clip='sit_chair_idle';fade=.4
  }else if(gripState.breakMode){
   // Keep torso stable in idle so our crisp 3s procedural break IK hits exact mouth/phone/watch/dog/flower!
   clip='idle';fade=.22
  }else if(act==='wave'&&!leftHandWave){
   clip='wave';fade=.32
  }else if(act==='talk'){
   clip='talk';fade=.35
  }else if(act==='listen'){
   clip='listen';fade=.35
  }else if(act==='drink'){
   clip='drink';fade=.3
  }else if(act==='phone'){
   clip='phone_text';fade=.3
  }else if(act==='work'){
   clip='work_table';fade=.35
  }else if(movingState){
   clip=curStride<.52?'stroll':'walk'
   rate=clamp(curStride*(clip==='stroll'?1.25:.92),.68,1.32)
   fade=.28
  }else{
   clip='idle';fade=.42
  }
  playClip(clip,fade,rate)
  if((clip==='walk'||clip==='stroll')&&activeAction){
   const cycle=walkPhase/(2*pi)
   activeAction.timeScale=0
   activeAction.time=(cycle-Math.floor(cycle))*activeAction.getClip().duration
  }
  mixer.update(dt)
  // Pitch in the actor's facing direction, even when turning back down the trail.
  root.updateWorldMatrix(true,false)
  axRight.set(1,0,0).transformDirection(root.matrixWorld)

  // Additive gentle head look/nod in world coordinates (safe for 3ds Max Biped axes!)
  const hb=bones['Bip01 Head']
  if(hb&&(abs(headTargetYaw)>.01||abs(headTargetPitch)>.01)){
   hb.parent?.getWorldQuaternion(qInv).invert()
   qWorld.setFromAxisAngle(axUp,clamp(headTargetYaw,-.5,.5))
   qTmp.setFromAxisAngle(axRight,clamp(headTargetPitch,-.25,.25))
   qWorld.multiply(qTmp)
   hb.getWorldQuaternion(qTmp)
   qWorld.multiply(qTmp)
   hb.quaternion.copy(qInv.multiply(qWorld))
  }

  // Post-mixer procedural two-bone arm IK & tight finger curl so hands physically catch every prop!
  try{
   const bm=gripState.breakMode
   const bu=gripState.breakU||0
   const busyAction=curSitting||!!bm||act==='drink'||act==='phone'||act==='sit'
   const poleActive=!!gripState.poleSide&&!gripState.suppress&&!busyAction
   if(bakedPole)bakedPole.visible=poleActive
   if(!gripState.suppress&&!curSitting){
    if(bm){
     // Smooth ease-in/out for ALL trail break animations (pet, feed, drink, phone, pick flower, watch)!
     const bf=smooth(0,0.18,bu)*(1-smooth(0.82,1,bu))
     if(bm==='drink'){
      // Raise water bottle straight up to mouth and tilt head slightly back!
      const sip=smooth(0.24,0.44,bu)*(1-smooth(0.66,0.82,bu))
      solveArmIK('R',new V(-0.04,1.48+0.03*sip,0.28-0.04*sip),new V(-0.82,-0.45,-0.25),bf)
      const hbD=bones['Bip01 Head']
      if(hbD&&bf>0.02){
       hbD.parent?.getWorldQuaternion(qInv).invert()
       qWorld.setFromAxisAngle(axRight,-0.26*sip)
       hbD.getWorldQuaternion(qTmp)
       hbD.quaternion.copy(qInv.multiply(qWorld.multiply(qTmp)))
      }
      curlFingers('R',0.90*bf)
     }else if(bm==='phone'){
      // Hold phone clearly in front of chest/eyes and tilt head down to read it!
      solveArmIK('R',new V(-0.08,1.32,0.36),new V(-0.78,-0.40,-0.35),bf)
      const hbP=bones['Bip01 Head']
      if(hbP&&bf>0.02){
       hbP.parent?.getWorldQuaternion(qInv).invert()
       qWorld.setFromAxisAngle(axRight,0.28*bf)
       hbP.getWorldQuaternion(qTmp)
       hbP.quaternion.copy(qInv.multiply(qWorld.multiply(qTmp)))
      }
      curlFingers('R',0.78*bf)
     }else if(bm==='watch'){
      solveArmIK('R',new V(-0.06,1.28,0.32),new V(-0.75,-0.35,-0.45),bf)
      const hbW=bones['Bip01 Head']
      if(hbW&&bf>0.02){
       hbW.parent?.getWorldQuaternion(qInv).invert()
       qWorld.setFromAxisAngle(axRight,0.28*bf)
       hbW.getWorldQuaternion(qTmp)
       hbW.quaternion.copy(qInv.multiply(qWorld.multiply(qTmp)))
      }
      curlFingers('R',0.25*bf)
     }else if(bm==='pet'||bm==='feed'){
      // Gently bend torso forward and reach right hand directly to Chai's head/nose!
      const sp=bones['Bip01 Spine']||bones['Bip01 Spine1']
      if(sp&&sp.parent&&bf>0.01){
       sp.parent.getWorldQuaternion(qInv).invert()
       qWorld.setFromAxisAngle(axRight,0.48*bf)
       sp.getWorldQuaternion(qTmp)
       sp.quaternion.copy(qInv.multiply(qWorld.multiply(qTmp)))
       sp.updateMatrixWorld(true)
      }
      let tLocal=new V(-0.18,0.68+0.04*sin(bu*22),0.48)
      if(gripState.breakTarget){
       mRootInv.copy(root.matrixWorld).invert()
       tLocal.copy(gripState.breakTarget).applyMatrix4(mRootInv)
       if(bm==='pet')tLocal.x+=0.05*sin(bu*20)*bf
       tLocal.y=clamp(tLocal.y,0.45,1.15)
       tLocal.z=clamp(tLocal.z,0.25,0.72)
      }
      solveArmIK('R',tLocal,new V(-0.70,-0.40,-0.50),bf)
      curlFingers('R',(bm==='feed'?0.72:0.32)*bf)
     }else if(bm==='pick'){
      // Smooth bend down to ground -> pluck flower -> rise holding flower clearly in front of chest!
      const dip=smooth(0.06,0.38,bu)*(1-smooth(0.46,0.76,bu))
      const sp=bones['Bip01 Spine']||bones['Bip01 Spine1']
      if(sp&&sp.parent&&dip>0.01){
       sp.parent.getWorldQuaternion(qInv).invert()
       qWorld.setFromAxisAngle(axRight,0.68*dip)
       sp.getWorldQuaternion(qTmp)
       sp.quaternion.copy(qInv.multiply(qWorld.multiply(qTmp)))
       sp.updateMatrixWorld(true)
      }
      const stem=gripState.breakTarget
        ? root.worldToLocal(gripState.breakTarget.clone())
        : new V(-.23,.12,.52)
      const pickGoal=new V(-.14,1.22,.34).lerp(stem,dip)
      solveArmIK('R',pickGoal,new V(-0.72,-0.35,-0.50),bf)
      curlFingers('R',(.32+.56*smooth(.36,.435,bu))*bf)
     }
    }else if(gripState.kettle){
     const pour=gripState.pour||0
     solveArmIK('R',new V(-0.20,0.98+0.07*pour,0.36+0.06*pour),new V(-0.75,-0.35,-0.45),0.96)
     // Align right hand slightly upright so baked KettleRig hangs cleanly below curled fingers
     const hk=bones['Bip01 R Hand'],f2k=bones['Bip01 R Finger2']
     if(hk&&f2k&&hk.parent){
      hk.updateMatrixWorld(true);f2k.updateMatrixWorld(true)
      vCur.set(1,0,0).transformDirection(f2k.matrixWorld).normalize()
      vReq.set(0,-Math.cos(pour*.44),Math.sin(pour*.44)).transformDirection(root.matrixWorld)
      qWorld.setFromUnitVectors(vCur,vReq)
      hk.getWorldQuaternion(qTmp)
      hk.parent.getWorldQuaternion(qParInv).invert()
      qWorld.multiply(qTmp)
      hk.quaternion.slerp(qParInv.multiply(qWorld),0.70)
      hk.updateMatrixWorld(true)
     }
     curlFingers('R',1.0)
    }else if(gripState.broom){
     const sw=gripState.sweep||0
     const bBot=new V(0.18+sw*0.26,0.02,0.50)
     const bTop=new V(-0.22+sw*0.08,1.30,0.30)
     const bDir=bTop.clone().sub(bBot).normalize()
     const gR=bBot.clone().addScaledVector(bDir,0.94)
     const gL=bBot.clone().addScaledVector(bDir,0.68)
     solveArmIK('R',gR,new V(-0.70,-0.45,-0.45),0.98)
     solveArmIK('L',gL,new V(0.70,-0.45,-0.45),0.98)
     curlFingers('R',1.0)
     curlFingers('L',1.0)
     root.userData.broomPose={bot:bBot,dir:bDir}
    }
    if(gripState.lantern&&!gripState.broom&&!leftHandWave){
     solveArmIK('L',new V(0.28,1.02,0.28),new V(0.70,-0.40,-0.40),0.92)
     curlFingers('L',1.0)
    }
    if(poleActive&&!(act==='wave'&&!leftHandWave)){
     const sc=gripState.poleSide>0?'L':'R'
     const sx=gripState.poleSide>0?1:-1
     const contact=trailContact(root,'pole',walkPhase/(2*pi)+.5,root.userData.stride||1.2,sx*.31,.115,curStride)
     const groundRel=contact.y,blendLift=0
     const blendTilt=clamp((.23-contact.z)*.68,-.24,.49)
     const blendZ=contact.z+.98*sin(blendTilt)
     const isFem=look.gender==='female'
     const wristToTip=isFem?0.954:1.006
     const hyInit=groundRel+wristToTip*Math.cos(blendTilt)+blendLift
     const poleHint=new V(sx*0.68,-0.55,-0.38)
     solveArmIK(sc,new V(sx*0.28,hyInit,blendZ),poleHint,1.0)
     // Align Bip01 R Hand using exact Three.js-measured PoleRig local vectors (immune to finger curl)
     const hbGrip=bones[`Bip01 ${sc} Hand`]
     if(hbGrip&&hbGrip.parent){
      const axHand=isFem?new V(0.1721,-0.2214,0.9599):new V(0.0951,-0.2645,0.9597)
      const tipInHand=isFem?new V(-0.0621,0.2374,-0.9219):new V(0.0049,0.2936,-0.9619)
      const alignHand=()=>{
       hbGrip.updateMatrixWorld(true)
       vCur.copy(axHand).transformDirection(hbGrip.matrixWorld).normalize()
       vReq.set(0,Math.cos(blendTilt),Math.sin(blendTilt)).transformDirection(root.matrixWorld).normalize()
       qWorld.setFromUnitVectors(vCur,vReq)
       hbGrip.getWorldQuaternion(qTmp)
       hbGrip.parent.getWorldQuaternion(qParInv).invert()
       qWorld.multiply(qTmp)
       hbGrip.quaternion.copy(qParInv.multiply(qWorld))
       hbGrip.updateMatrixWorld(true)
      }
      alignHand()
      // Exact 1-pass vertical correction so the steel tip lands at EXACTLY groundRel + blendLift!
      hbGrip.getWorldPosition(vB)
      vC.copy(tipInHand).transformDirection(hbGrip.matrixWorld).multiplyScalar(tipInHand.length()*root.scale.y)
      const actualTip=vB.add(vC).applyMatrix4(mRootInv.copy(root.matrixWorld).invert())
      const dzErr=groundRel-actualTip.y,dx=contact.x-actualTip.x,dz=contact.z-actualTip.z
      if(abs(dzErr)+abs(dx)+abs(dz)>0.003){
       solveArmIK(sc,new V(sx*.28+dx,hyInit+dzErr,blendZ+dz),poleHint,1.0)
       alignHand()
      }
     }
     curlFingers(sc,1.0)
     root.updateMatrixWorld(true)
    }
    // Natural LEFT-hand friendly wave (keeps the RIGHT hand calmly holding the planted pole!)
    if(leftHandWave){
     const wf=smooth(0,0.35,waveAge)*(1-smooth(1.85,2.35,waveAge))
     const sway=Math.sin(waveAge*7.0)*0.095*wf
     solveArmIK('L',new V(0.35+sway,1.54+0.03*Math.cos(waveAge*7.0)*wf,0.24),new V(0.86,-0.45,0.08),wf)
     // Relaxed open palm facing forward
     const hl=bones['Bip01 L Hand'],f2l=bones['Bip01 L Finger2']
     if(hl&&f2l&&hl.parent&&wf>0.05){
      hl.updateMatrixWorld(true);f2l.updateMatrixWorld(true)
      vCur.set(1,0,0).transformDirection(f2l.matrixWorld).normalize()
      vReq.set(0.18*Math.sin(waveAge*7.0),0.98,0.12).transformDirection(root.matrixWorld).normalize()
      qWorld.setFromUnitVectors(vCur,vReq)
      hl.getWorldQuaternion(qTmp)
      hl.parent.getWorldQuaternion(qParInv).invert()
      qWorld.multiply(qTmp)
      hl.quaternion.slerp(qParInv.multiply(qWorld),0.75*wf)
      hl.updateMatrixWorld(true)
     }
    }
   }
  }catch(_e){
   console.warn('Grip IK error on',role,_e)
  }
  if(campPlan){
   campSaved=applyCampRig(root,bones,campPlan,solveArmIK)
   curlFingers('R',.72);curlFingers('L',.57)
  }
  syncAttachedNodes()
 }

 root.userData={
  role,
  mount,
  gender:look.gender,
  setAction(name){
   if(name!=='wave'&&requestedAction==='wave')waveAge=0
   requestedAction=name
  },
  setCampPose(plan){
   campPlan=plan
   if(!plan&&campSaved){restoreCampRig(campSaved);campSaved=null;root.updateMatrixWorld(true)}
  },
  setGrip(patch){
   if(patch===null){gripState.suppress=true;return}
   gripState.suppress=false
   Object.assign(gripState,patch)
  },
  tick(dt){stepAnimation(dt)},
  ensureLayer1(){
   if(root.userData.dirtyLayer){
    root.traverse(o=>o.layers.enable(1))
    root.userData.dirtyLayer=false
   }
  }
 }

 let lastFaceAt=0
 root.rig={
  head,torso,base,limbs,
  facePose:(ph,blink,lift,frown,smile,glance,tired)=>{lastFaceAt=performance.now();morphDriver(ph,blink,lift,frown,smile,glance,tired)}
 }

 root.pose=(phase,stride=0,t=0,sitting=false)=>{
  walkPhase=phase
  if(posed){posed(phase,stride,sitting,requestedAction);return}
  curStride=stride;curSitting=sitting
  headTargetYaw=clamp(head.rotation.y*0.55,-.42,.42)
  headTargetPitch=clamp(head.rotation.x*0.30,-.20,.20)
  if(avatarReady&&!requestedAction&&performance.now()-lastFaceAt>250){
   const bPhase=(t+id*1.3)%(3.4+id*.25)
   const bl=bPhase<.16?Math.sin(bPhase/.16*pi):0
   if(typeof zeros!=='undefined'&&(mode!=='film'||visual!=='cast'))morphDriver(zeros,bl,.05,0,.08,0,0)
  }
  stepAnimation(null)
 }
 return root
}
