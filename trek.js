// Contact points stay in world space until toe-off, including through bends.
function trailContact(root,key,phase,stride,side,lead,weight){
 const u=phase-Math.floor(phase),stance=.56
 const k=clamp((u-stance)/(1-stance),0,1)
 const z=lead+stride*(stance/2-u+smooth(0,1,k))*weight
 const state=root.userData.contacts??={}
 const c=state[key]??={point:new V(),local:new V(),cycle:null}
 const cycle=Math.floor(phase)
 root.updateWorldMatrix(true,false)
 if(k>0||weight<.85||cycle!==c.cycle||c.point.distanceToSquared(root.position)>3){
  c.point.set(side,0,z).applyMatrix4(root.matrixWorld)
  c.point.y=elevation(-c.point.z)
  c.cycle=cycle
 }
 root.worldToLocal(c.local.copy(c.point))
 c.local.y+=weight*Math.sin(pi*k)**2*(onSteps(-root.position.z)?.18:.095)
 return c.local
}

// The posed exports have no skin attributes. Build a compact, shared GPU skin
// in their existing pose, keeping the wrist neutral. Joint 4 rotates only the shaft around the grip.
function bindHiker(root,model,female,grip,wrist,pack){
 const joints=Array.from({length:15},()=>new T.Bone())
 const [body,head,upper,lower,shaft,free,fore,...legs]=joints
 const cuff=joints[13],bend=joints[14]
 model.add(...joints)
 model.updateMatrixWorld(true)
 const sk=new T.Skeleton(joints)
 const meshes=[]
 model.traverse(o=>{if(o.isMesh)meshes.push(o)})
 const hip=female?.923:.895,knee=.497,ankle=.1
 const shoulder=new V(female?-.172:-.21,female?1.38:1.43,female?-.061:-.025)
 const elbow=new V(female?-.25:-.29,1.175,female?.065:.108)
 const gripAt=female?new V(-.25,.963,.28):new V(-.303,.965,.349)
 const tip=female?new V(-.262,-.0045,.25):new V(-.319,-.0045,.316)
 const lamp=root.name==='Pemba'
 for(const mesh of meshes){
  let branch=mesh
  while(branch.parent!==model&&!branch.name.includes("PackRig"))branch=branch.parent
  const pole=branch.name.includes('TrekkingPole'),bag=branch.name.includes('PackRig')
  if(pole)root.userData.poleMesh=branch
  if(bag)root.userData.packMesh=branch
  const lantern=mesh.name.includes("Lamp")
  const geo=mesh.geometry,pos=geo.attributes.position
  if(!geo.attributes.skinIndex){
   const idx=new Uint16Array(pos.count*4),wt=new Float32Array(pos.count*4)
   for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
    let a=0,b=0,w=0
    if(pole)a=4
    else if(bag||lantern)a=0
    else if(y>1.48){b=1;w=smooth(1.48,1.57,y)}
    else if(x<-(female?.175:.194)&&y>.86){
     a=2;b=3;w=1-smooth(1.10,1.24,y)
     // The exported fist is already closed. Keep it rigid with the forearm.
     if(z>gripAt.z-.12&&y<1.13){a=3;b=3;w=0}
     if(y>1.27){b=0;w=smooth(1.28,shoulder.y+.04,y)}
    }else if(x>.2&&y>.86&&!lamp){
     const dx=x-(female?.36:.416),dy=y-(female?1.21:1.23)
     const along=.69*dx-.72*dy
     a=5;b=14;w=smooth(-.105,0,along)
     if(along>0){a=14;b=6;w=smooth(0,.105,along)}
     if(along>.135){a=6;b=13;w=smooth(.135,.255,along)}
     if(x<(female?.25:.30)){a=0;b=5;w=smooth(.20,female?.25:.30,x)}
    }else if(y<hip+.04){
     a=x<0?7:9;b=a+1;w=1-smooth(.42,.57,y)
     if(y<.18){a=b;b=x<0?11:12;w=1-smooth(.08,.18,y)}
     if(y>hip-.11){b=0;w=smooth(hip-.11,hip+.04,y)}
    }
    idx[i*4]=a;idx[i*4+1]=b;wt[i*4]=1-w;wt[i*4+1]=w
   }
   geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(idx,4))
   geo.setAttribute('skinWeight',new T.Float32BufferAttribute(wt,4))
  }
  const skin=new T.SkinnedMesh(geo,mesh.material)
  T.Mesh.prototype.copy.call(skin,mesh,false)
  skin.bind(sk,mesh.matrixWorld)
  skin.frustumCulled=false
  mesh.parent.add(skin)
  if(root.userData.poleMesh===mesh)root.userData.poleMesh=skin
  if(root.userData.packMesh===mesh)root.userData.packMesh=skin
  mesh.removeFromParent()
 }
 // Remove only the empty export hierarchy. Body meshes share its parent.
 const unused=[]
 model.traverse(o=>{
  if(o.name.includes('Pelvis')&&!o.getObjectByProperty('isMesh',true))unused.push(o)
 })
 for(const o of unused)o.removeFromParent()
 root.add(model)
 root.userData.dirtyLayer=true
 const temp=new V(),v=new V(),dir=new V(),mid=new V(),end=new V(),origin=new V(),offset=new V()
 function pivot(b,from,to){
  b.position.copy(temp.copy(from).applyQuaternion(b.quaternion).negate().add(to))
 }
 function segment(b,a,c,start,finish){
  b.quaternion.setFromUnitVectors(v.subVectors(c,a).normalize(),dir.subVectors(finish,start).normalize())
  pivot(b,a,start)
 }
 const hips=[-1,1].map(s=>new V(s*.09,hip,0))
 const knees=[-1,1].map(s=>new V(s*.106,knee,female?-.032:.016))
 const feet=[-1,1].map(s=>new V(s*.116,ankle,female?-.063:-.015))
 const left=new V(-shoulder.x,shoulder.y,shoulder.z),hinge=new V(female?.36:.416,female?1.21:1.23,female?-.063:-.019)
 const handBase=female?new V(.524,1.063,.031):new V(.588,1.046,.081)
 const foreAxis=handBase.clone().sub(hinge).normalize()
 const twist=new T.Quaternion()
 const handLift=new T.Quaternion(),forwardAxis=new V(0,0,1)
 const neck=new V(0,female?1.52:1.58,0),center=new V(0,hip,0)
 return (phase,w,sit,act)=>{
  const cycle=phase/(2*pi),stride=root.userData.stride||1.2
  const mode=grip.breakMode,u=grip.breakU,f=smooth(0,.26,u)*(1-smooth(.76,1,u))
  const pick=mode==='pick'?smooth(.04,.38,u)*(1-smooth(.46,.71,u)):0
  const low=mode==='pick'?pick:mode==='pet'||mode==='feed'?f:0
  const sip=mode==='drink'?smooth(.27,.46,u)*(1-smooth(.64,.79,u)):0
  const inspect=mode==='watch'||mode==='phone'||mode==='pick'
  const lookDown=low*.7+(inspect?.43*f*(1-low):0)
  const dip=sit?.4:low*(mode==='pick'?.42:.24)
  offset.set(-.024*w*sin(phase),-.038*w-.017*w*cos(2*phase)-dip+.002*sin(clock*2),0)
  body.rotation.set(.08*w+.89*low,.078*w*cos(phase),.02*w*sin(phase))
  pivot(body,center,origin.copy(center).add(offset))
  head.rotation.set(lookDown-.28*sip+.018*sin(clock*2),-.24*low+.08*sin(clock*.83)*(1-f),.04*sip)
  pivot(head,neck,origin.copy(neck).applyQuaternion(body.quaternion).add(body.position))
  for(let i=0;i<2;i++){
   const a=hips[i],b=knees[i],c=feet[i]
   origin.copy(a).add(offset)
   end.copy(trailContact(root,i,cycle+i*.5,stride,c.x,c.z,w))
   end.y=ankle+(sit?0:end.y)
   if(sit)end.z+=.39
   const l=a.distanceTo(b),r=b.distanceTo(c)
   dir.subVectors(end,origin)
   const d=clamp(dir.length(),.05,l+r-.001)
   dir.normalize()
   const along=(l*l-r*r+d*d)/(2*d)
   mid.set(0,0,1).addScaledVector(dir,-dir.z).normalize().multiplyScalar(Math.sqrt(max(0,l*l-along*along))).addScaledVector(dir,along).add(origin)
   segment(legs[2*i],a,b,origin,mid)
   segment(legs[2*i+1],b,c,mid,end)
   const boot=legs[4+i],u=(cycle+i*.5)%1
   boot.rotation.x=w*sin(pi*clamp((u-.56)/.44,0,1))*(.5-.65*(u-.56)/.44)
   pivot(boot,c,end)
  }
  const wave=mode==='wave'?f:act==='wave'?smooth(0,.36,clock-(root.userData.waveStart??=clock)):0
  if(act!=='wave')root.userData.waveStart=null
  const sway=sin(clock*6.4)
  const swing=-.32*w*cos(phase)*(1-wave)
  free.rotation.set(swing,-.42*wave,-.7+wave*(1.42+.05*sway))
  pivot(free,left,origin.copy(left).applyQuaternion(body.quaternion).add(body.position))
  fore.rotation.set(swing-.18,-.18*wave,-.65+wave*(2.91+.23*sway))
  // Round the sleeve around the hinge and roll the palm outward along the forearm.
  bend.quaternion.copy(free.quaternion).slerp(fore.quaternion,.5)
  pivot(bend,hinge,origin.copy(hinge).applyQuaternion(free.quaternion).add(free.position))
  cuff.quaternion.copy(fore.quaternion).multiply(twist.setFromAxisAngle(foreAxis,-1.48*wave))
  cuff.quaternion.premultiply(handLift.setFromAxisAngle(forwardAxis,.19*wave))
  fore.quaternion.multiply(twist.setFromAxisAngle(foreAxis,-.57*wave))
  pivot(fore,hinge,origin.copy(hinge).applyQuaternion(free.quaternion).add(free.position))
  pivot(cuff,handBase,origin.copy(handBase).applyQuaternion(fore.quaternion).add(fore.position))
  const holding=grip.poleSide&&!mode&&!sit&&!grip.suppress
  if(root.userData.packMesh)root.userData.packMesh.visible=pack.visible
  if(root.userData.poleMesh)root.userData.poleMesh.visible=!!holding
  const contact=trailContact(root,'pole',cycle+.5,stride,tip.x,tip.z-.17,w)
  const tilt=holding?clamp((.29-contact.z)*.72,-.23,.49):0
  shaft.rotation.set(tilt,0,0)
  end.subVectors(gripAt,tip).applyQuaternion(shaft.quaternion).add(contact)
  if(!holding)end.set(-.28,sit?.68:.88,sit?.34:.14)
  if(mode){
   if(mode==='drink'){
    const angle=1.15*f+.62*sip
    // Match the bottle opening to the moving lower lip.
    v.set(0,female?.009:-.003,female?.067:.108).applyQuaternion(head.quaternion)
    v.add(temp.copy(neck).applyQuaternion(head.quaternion)).add(head.position)
    v.y-=.126*cos(angle)
    v.z+=.126*sin(angle)
   }else if(mode==='watch'){
    v.set(.075,1.245+.036*sin(pi*f),.29)
   }else if(mode==='pick'){
    v.set(-.16,1.22,.32).lerp(root.worldToLocal(temp.copy(grip.breakTarget)),pick)
   }else if(mode==='pet'||mode==='feed'){
    if(grip.breakTarget)root.worldToLocal(v.copy(grip.breakTarget))
    else v.set(-.24,.62,.62)
    if(mode==='pet'){
     v.z+=.095*sin(6*pi*u)
     v.y+=.024*cos(12*pi*u)
    }else{
     v.y+=.025*f
    }
   }else if(mode==='wave'){
    v.set(-.28,.88,.14)
   }else v.set(-.045,1.31,.34)
   end.lerp(v,f)
  }
  wrist.position.copy(end)
  pivot(shaft,gripAt,end)
  origin.copy(shoulder).applyQuaternion(body.quaternion).add(body.position)
  const a=shoulder.distanceTo(elbow),b=elbow.distanceTo(gripAt)
  dir.subVectors(end,origin)
  const d=clamp(dir.length(),.1,a+b-.001),h=(a*a-b*b+d*d)/(2*d)
  dir.normalize()
  mid.set(-.45,-.68,-1)
  if(mode)mid.lerp(v.set(-.53,-1,mode==="drink"?.16:-.32),f)
  mid.addScaledVector(dir,-mid.dot(dir)).normalize().multiplyScalar(Math.sqrt(max(0,a*a-h*h))).addScaledVector(dir,h).add(origin)
  segment(upper,shoulder,elbow,origin,mid)
  segment(lower,elbow,gripAt,mid,end)
  // Keep the grasp point fixed even at full extension.
  pivot(lower,gripAt,end)
  if(mode==='watch'){
   wrist.position.lerp(mid,.31)
   wrist.quaternion.setFromUnitVectors(v.set(0,1,0),dir.subVectors(end,mid).normalize())
  }else wrist.quaternion.identity()
 }
}
