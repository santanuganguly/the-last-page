function independentWalk(e,id,i,dt){
 const v=expedition,rand=(a,b)=>a+Math.random()*(b-a)
 const end=e.length+1.48+Math.floor(i/2)*1.27
 const fixed=e.task==='tea'&&id===1
 const lane=i%2?-.78:.78
 const team=v.team??=[]
 let h=team[i]??={d:fixed?e.length+1.08:4+i*1.97,side:lane,speed:0,
  pace:[1,1.13,1.36,1.23,.99,1.29][id]*rand(.96,1.04),stride:[1,.96,1.11,1,.9,1.06][id],arms:[1,.82,1.16,.94,.7,1.04][id],bob:[1,.88,1.2,1.04,.76,.91][id],
  phase:Math.random(),wait:rand(0,.74),until:0,drift:0,tempo:1}
 const actor=party[id]
 h.p=actor
 if(!fixed){
  h.wait-=dt;h.until-=dt
  if(h.until<=0){
   h.until=rand(2.6,6.7);h.drift=rand(-.28,.27);h.tempo=rand(.78,1.17)
   if(h.speed>.6&&Math.random()<.23)h.wait=rand(.65,2.35)
  }
  const cap=i>=2?team[i-2].d-1.27:end
  let goal=h.pace*h.tempo*(onSteps(h.d)?.84:1)*clamp((cap-h.d)*1.6,0,1)
  if(h.action||h.wait>0||v.storm?.locked||h.scenicPause)goal=0

  h.speed+=clamp(goal-h.speed,-3*dt,2.7*dt)
  h.d=min(end,cap,h.d+h.speed*dt)
  const width=(at===8||at===4)&&h.d<24?.85:1
  h.side=approachValue(h.side,(lane+h.drift)*width,dt*.58)
 }else h.side=approachValue(h.side,-.86,dt*.58)
 const proposedX=course(h.d)+boundNPCOffset(h.side),proposedZ=-h.d
 const oldX=h.physicsReady?actor.position.x:proposedX,oldZ=h.physicsReady?actor.position.z:proposedZ
 const resolved=moveNPCSolid(oldX,oldZ,proposedX,proposedZ,.43,actor)
 h.d=clamp(-resolved.z,0,end);resolved.x=course(h.d)+boundNPCOffset(resolved.x-course(-resolved.z));h.side=resolved.x-course(h.d)
 h.physicsReady=true
 if(Math.hypot(resolved.x-oldX,resolved.z-oldZ)<.01&&h.speed>.1)h.speed=Math.max(0,h.speed-dt*3)
 const d=h.d,dx=resolved.x-oldX,dz=-d-oldZ
 const angle=scenicHeading(h,pi-Math.atan2(course(d+1)-course(d),1))
 actor.position.set(resolved.x,height(resolved.x,d),-d)
 actor.rotation.y=v.walkers[id]?.angle??angle
 if(!h.scenicPause)companionBreak(v,h,id,i,dt,fixed)
 const distance=abs(d-dist)
 if(distance>budget().radius&&!h.action){actor.visible=false;groundDiscs[id].visible=false;return}
 h.poseAge=(h.poseAge||0)+dt
 if(distance>8&&!h.action&&h.poseAge<1/budget().hz)return
 trekPose(id,d,actor.position.x,angle,h.poseAge,h);h.poseAge=0
}
async function loadChai(){
 const [dogTextures]=await Promise.all([gpuTextures(),MeshoptDecoder.ready])
 return new TrailLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(dogTextures).loadAsync('traildog.glb?v=meshopt1')
}
// Mobile GPUs can misrender the quantized skinned dog at a huge scale.
// Render the same decoded body in metre-space from the CPU skin, never the
// original GPU-skinned drawable. Bones remain animated for pet/feed targets.
function safeDogDrawable(base,dog){
 const pairs=[],matrix=new T.Matrix4(),inv=new T.Matrix4(),prefix=new T.Matrix4()
 dog.traverse(src=>{
  if(!src.isSkinnedMesh)return
  const geometry=src.geometry.clone()
  geometry.deleteAttribute('skinIndex');geometry.deleteAttribute('skinWeight')
  geometry.morphAttributes={}
  const pos=new T.BufferAttribute(new Float32Array(src.geometry.attributes.position.count*3),3)
  pos.setUsage(T.DynamicDrawUsage);geometry.setAttribute('position',pos)
  geometry.deleteAttribute('normal')
  const proxy=new T.Mesh(geometry,src.material)
  proxy.name='Chai visible body';proxy.castShadow=true;proxy.receiveShadow=true
  proxy.visible=false;src.visible=false;src.castShadow=false
  proxy.userData.chapterTexture=true
  geometry.boundingSphere=new T.Sphere(new V(0,.35,0),1.3)
  const raw=src.geometry.attributes.position,idx=src.geometry.attributes.skinIndex,wt=src.geometry.attributes.skinWeight
  const points=new Float32Array(pos.array.length),indices=new Uint16Array(raw.count*4),weights=new Float32Array(raw.count*4),used=new Set()
  for(let i=0,j=0,k=0;i<raw.count;i++,j+=3,k+=4){
   points[j]=raw.getX(i);points[j+1]=raw.getY(i);points[j+2]=raw.getZ(i)
   indices.set([idx.getX(i),idx.getY(i),idx.getZ(i),idx.getW(i)],k)
   weights.set([wt.getX(i),wt.getY(i),wt.getZ(i),wt.getW(i)],k)
   for(let q=k;q<k+4;q++)if(weights[q])used.add(indices[q])
  }
  const boneMatrices=Array.from({length:src.skeleton.bones.length},()=>new T.Matrix4())
  pairs.push({src,proxy,pos,points,indices,weights,used,boneMatrices,staging:new Float32Array(pos.array.length)})
 })
 for(const {proxy} of pairs)base.add(proxy)
 let age=Infinity
 function refresh(dt,force=false){
  age+=dt
  const hz=typeof renderQuality==='function'?[8,12,18][renderQuality()]:12
  if(!force&&age<1/hz)return
  age=0
  base.updateMatrixWorld(true)
  inv.copy(base.matrixWorld).invert()
  for(const {src,proxy,pos,points,indices,weights,used,boneMatrices,staging} of pairs){
   // Precompute each skin joint matrix once per pose rather than four full
   // matrix multiplications per vertex. Same skin math as getVertexPosition.
   prefix.multiplyMatrices(inv,src.matrixWorld).multiply(src.bindMatrixInverse)
   for(const i of used){
    matrix.multiplyMatrices(src.skeleton.bones[i].matrixWorld,src.skeleton.boneInverses[i]).multiply(src.bindMatrix)
    boneMatrices[i].multiplyMatrices(prefix,matrix)
   }
   let valid=true
   for(let i=0,j=0,k=0;i<pos.count;i++,j+=3,k+=4){
    const x=points[j],y=points[j+1],z=points[j+2]
    let X=0,Y=0,Z=0
    for(let q=k;q<k+4;q++){
     const w=weights[q];if(!w)continue
     const m=boneMatrices[indices[q]].elements
     X+=w*(m[0]*x+m[4]*y+m[8]*z+m[12])
     Y+=w*(m[1]*x+m[5]*y+m[9]*z+m[13])
     Z+=w*(m[2]*x+m[6]*y+m[10]*z+m[14])
    }
    if(!Number.isFinite(X+Y+Z)||Math.max(Math.abs(X),Math.abs(Y),Math.abs(Z))>1.8){valid=false;break}
    staging[j]=X;staging[j+1]=Y;staging[j+2]=Z
   }
   if(!valid)continue // Never upload a stretched/invalid limb. Keep last good pose.
   pos.array.set(staging);pos.needsUpdate=true;proxy.geometry.computeVertexNormals()
   proxy.visible=true
  }
 }
 refresh(0,true)
 return {refresh,pairs}
}
function mountainDog(v,e){

 const d=1.6
 const base=trailGroup('Chai',d,1.08)
 Stream.track(loadChai().then(g=>{
  if(expedition!==v)return
  const dog=g.scene
  const mixer=new T.AnimationMixer(dog)
  const action=k=>mixer.clipAction(g.animations.find(a=>a.name.includes(k)))
  const idle=action('standing'),shake=action('shake'),sit=action('sitting')
  idle.play();mixer.update(.01);dog.updateMatrixWorld(true)
  let box=new T.Box3().setFromObject(dog,true)
  const size=box.max.y-box.min.y
  if(!Number.isFinite(size)||size<10||size>150)throw Error('Unexpected Chai rig size')
  const scale=.68/size
  const pivot=joint(base,'Dog pivot')
  pivot.scale.setScalar(scale)
  pivot.add(dog)
  const c=box.getCenter(new V())
  dog.position.sub(new V(c.x,box.min.y,c.z))
  base.rotation.y=.37
  dog.traverse(o=>{if(o.isMesh){o.userData.chapterTexture=true;o.frustumCulled=false;o.castShadow=true;o.receiveShadow=true;o.material.color.multiply(new T.Color(0xe0c5ab));o.material.roughness=.86;if(o.material.map){o.material.emissiveMap=o.material.map;o.material.emissive.setScalar(.035)}}})
  const safeBody=safeDogDrawable(base,dog)
  contact(base,0,0,.67,1.05)
  const bones=[]
  dog.traverse(o=>{if(/(hip|shoulder|tail_1|knee)_jnt/.test(o.name))bones.push(o)})
  let phase=0,rest=0,active=idle,side=1
  let crown,nose;dog.traverse(o=>{if(o.name.includes("nose_jnt"))nose=o;if(o.name.includes("head_jnt"))crown=o})
  const axis=new V(),inverse=new T.Quaternion(),target=new V(),player=new V()
 v.dog={base,dog,crown,nose,mixer,safeBody,update(dt){
   const pet=v.pet,owner=pet&&party[pet.id],pos=base.position
   // Keep Chai fully ahead of the first-person camera; avoid crossing its near plane.
   const ahead=dist+(v.reverse?-2.35:2.35),offset=x-course(dist)
   if(abs(offset)>.85&&hypot(pos.x-x,pos.z+dist)>2.2)side=offset>0?-1:1
   if(owner)owner.localToWorld(target.set(-.23,0,pet.feed?1.07:.98))
   else target.set(course(ahead)+clamp(offset+side*1.05,-1.55,1.55),0,-ahead)
   if(v.build||v.storm?.locked){target.x=course(dist)-1.16;target.z=-dist+.65}
   const dx=target.x-pos.x,dz=target.z-pos.z,len=hypot(dx,dz)
   const speed=min(5.2,len*(owner?6:3.2)),f=min(1,speed*1.7)
   const u=min(1,dt*speed/max(.001,len))
   if(!owner&&typeof moveSolid==='function'){
    const resolved=moveSolid(pos.x,pos.z,pos.x+dx*u,pos.z+dz*u,.30,base,true,false)
    pos.x=resolved.x;pos.z=resolved.z
   }else{pos.x+=dx*u;pos.z+=dz*u}
   if(!owner){
    const clear=separateCircle(pos.x,pos.z,x,-dist,1.15)
    if(clear){pos.x=clear[0];pos.z=clear[1]}
   }
   phase+=dt*min(15,speed*7)
   pos.y=height(pos.x,-pos.z)+.015+.015*f*abs(sin(phase))
   const dest=owner?owner.position:player.set(x,0,-dist)
   const angle=len>.32?Math.atan2(dx,dz):Math.atan2(dest.x-pos.x,dest.z-pos.z)
   base.rotation.y+=Math.atan2(sin(angle-base.rotation.y),cos(angle-base.rotation.y))*min(1,dt*8)
   rest=len<.12?rest+dt:0
   if(pet?.fed)pos.y-=.02*abs(sin(clock*13))
   const next=rest>3&&!pet?sit:idle
   if(next!==active){next.reset().play();active.crossFadeTo(next,.33,false);active=next}
   for(const o of bones)if(o.saved)o.quaternion.copy(o.saved)
   mixer.update(dt)
   for(const o of bones){
    (o.saved??=new T.Quaternion()).copy(o.quaternion)
    if(o.name.includes('tail')){o.rotation.z+=sin(clock*(pet?15:7))*(pet?.55:.25);continue}
    const step=sin(phase)*(o.name.startsWith('L')?1:-1)*(o.name.includes('shoulder')?-1:1)
    axis.set(1,0,0).applyQuaternion(base.quaternion).applyQuaternion(o.parent.getWorldQuaternion(inverse).invert())
    o.rotateOnWorldAxis(axis,f*(o.name.includes('knee')?.24*max(0,step):.32*step))
   }
   safeBody.refresh(dt)
  }}
 }), 'Chai')
}

// Read the central directory only. Decode one JPEG/PNG/WebP at a time.
let frames7=[]
async function readFrames7(file){
 const read=async(pos,len)=>new DataView(await file.slice(pos,pos+len).arrayBuffer())
 const start=Math.max(0,file.size-65557),tail=await read(start,65557)
 let k=tail.byteLength-22
 while(k>=0&&tail.getUint32(k,true)!==0x06054b50)k--
 if(k<0)throw Error('Invalid ZIP')
 const size=tail.getUint32(k+12,true)
 if(size>32000000)throw Error('Split the ZIP into smaller parts.')
 const cd=await read(tail.getUint32(k+16,true),size),rows=[]
 for(let j=0;j<size;){
  if(cd.getUint32(j,true)!==0x02014b50)throw Error('Invalid ZIP directory')
  const n=cd.getUint16(j+28,true),method=cd.getUint16(j+10,true),length=cd.getUint32(j+20,true),off=cd.getUint32(j+42,true)
  const name=new TextDecoder().decode(new Uint8Array(cd.buffer,j+46,n))
  if(!name.includes('__MACOSX')&&/\.(jpe?g|webp|png)$/i.test(name)&&[0,8].includes(method)&&cd.getUint32(j+24,true)<20000000){
   rows.push({name,async get(){
    const h=await read(off,30),p=off+30+h.getUint16(26,true)+h.getUint16(28,true)
    const b=file.slice(p,p+length)
    return method===0?b:new Response(b.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob()
   }})
  }
  j+=46+n+cd.getUint16(j+30,true)+cd.getUint16(j+32,true)
 }
 return rows
}
function import7(){
 const input=document.createElement('input');input.type='file';input.multiple=true;input.accept='.zip,image/jpeg,image/png,image/webp'
 input.onchange=async()=>{
  try{
   const rows=[]
   for(const f of input.files)rows.push(...(/\.zip$/i.test(f.name)?await readFrames7(f):[{name:f.name,get:()=>f}]))
   if(!rows.length)throw Error('Choose a ZIP containing JPEG, PNG or WebP frames.')
   frames7=rows.sort((a,b)=>a.name.localeCompare(b.name,'en',{numeric:true}))
   showFilm7(0,frames7.length,'Sandakphu  /  Episode 4')
  }catch(e){alert(e.message)}
 }
 input.click()
}
function showFilm7(first,count,label){
 const dialog=document.createElement('dialog'),back=paused
 paused=true;keys={};joy=[0,0]
 dialog.style.cssText='background:#05090f;color:white;border:none;padding:0;width:100vw;height:100dvh;max-width:none;max-height:none'
 dialog.innerHTML='<img style="width:100%;height:100%;object-fit:contain"><footer style="position:absolute;bottom:0;width:100%;display:flex;align-items:center;gap:12px;padding:16px;background:#08131de0;flex-wrap:wrap"><strong style="color:#ffc779"></strong><span></span><input aria-label="Frame" type="range" style="flex:1;min-width:80px"><button>Pause</button><button>Return</button></footer>'
 const img=dialog.querySelector('img'),bar=dialog.querySelector('input'),[toggle,exit]=dialog.querySelectorAll('button')
 dialog.querySelector('strong').textContent=label
 let pos=first,playing=true,timer,url,gen=0
 bar.min=first;bar.max=first+count-1
 async function draw(){
  clearTimeout(timer)
  const token=++gen
  bar.value=pos
  try{
   const blob=await frames7[pos].get()
   if(token!==gen)return
   if(url)URL.revokeObjectURL(url)
   img.src=url=URL.createObjectURL(blob)
   await img.decode()
   if(token!==gen)return
   dialog.querySelector('span').textContent=(pos+1)+' / '+frames7.length
   if(playing)timer=setTimeout(()=>{if(++pos>=first+count)dialog.close();else draw()},1000)
  }catch{if(token===gen)dialog.querySelector('span').textContent='Cannot decode frame. Drag to skip.'}
 }
 toggle.onclick=()=>{playing=!playing;toggle.textContent=playing?'Pause':'Play';draw()}
 bar.oninput=()=>{pos=+bar.value;draw()}
 exit.onclick=()=>dialog.close()
 dialog.onkeydown=e=>e.stopPropagation()
 dialog.onclose=()=>{gen++;clearTimeout(timer);if(url)URL.revokeObjectURL(url);dialog.remove();paused=back;keys={}}
 document.body.append(dialog);dialog.showModal();draw()
}

function trailSnowDrifts(length,centre,terrain,seed){
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const rows=[[],[],[]]
 for(const side of [-1,1]){
  for(let d=.45+rand();d<length;d+=.75+rand()*2.8){
   // Sparse accumulations merge into the existing terrain. Each side has
   // its own spacing, profile, depth and direction.
   const offset=side*(1.65+rand()*.85), X=centre(d)+offset
   const a=.26+rand()*.46, b=.055+rand()*.11,c=.48+rand()*1.12
   rows[side<0?0:rand()<.63?1:2].push([X,terrain(X,d,true)-.022-rand()*.035,-d,a,b,c,(rand()-.5)*.85])
  }
 }
 return rows
}
function winterTrail(e,v){
 const ridge=e.task==='tonglu'
 if(!ridge&&!['packs','panda','pond','flags','climb'].includes(e.task))return
 if(ridge||e.task==='packs'&&Math.random()<.35){
  const atD=23+Math.random()*6,site=tentSite(atD+3.6)
  site.t.visible=false
  v.storm={atD,site,step:0,wait:6,power:0}
 }
 if(greenTrail())return
 // Hand-estimated swatches from the trek frames, clustered by RGB distance.
 const samples=['869cb6','9faec4','879bb5','acbbcf','c8d6e5','c1d2e6','cbdbea','ebf1f9','f4f6fa','dfeaf7'].map(h=>h.match(/../g).map(x=>parseInt(x,16)))
 let centers=[samples[0],samples[4],samples[7]]
 for(let i=0;i<6;i++){
  const groups=[[],[],[]]
  for(const a of samples){
   const ds=centers.map(c=>c.reduce((sum,x,j)=>sum+(x-a[j])**2,0))
   groups[ds.indexOf(Math.min(...ds))].push(a)
  }
  centers=groups.map(g=>g[0].map((_,j)=>g.reduce((s,a)=>s+a[j],0)/g.length))
 }
 const [shade,ice,sun]=centers.map(c=>c.reduce((s,x)=>s*256+Math.round(x),0))
 const stamps=trailSnowDrifts(e.length,course,height,at*113)
 stamps.forEach((rows,i)=>{
  if(!rows.length)return
  const mesh=new T.InstancedMesh(new T.SphereGeometry(1,12,8),surface([shade,ice,sun][i]),rows.length)
  const pose=new T.Object3D()
  rows.forEach(([x,y,z,a,b,c,rot],j)=>{
   pose.position.set(x,y,z);pose.scale.set(a,b,c);pose.rotation.y=rot;pose.updateMatrix();mesh.setMatrixAt(j,pose.matrix)
  })
  decoration.add(mesh)
 })
 if(!ridge)return
 // Existing roadside markers stay spaced, but caps have different depths
 // and offsets instead of identical white cylinders marching along the bank.
 for(let d=3;d<53;d+=3){
  const g=trailGroup('Snow cap',d,-2)
  block3(g,0x818991,0,.2,0,.4,.83,.85)
  const v=.5+.5*sin(d*2.73)
  oval(g,sun,.055*sin(d*1.47),.60+v*.035,.07*cos(d*.93),.28+.055*v,.09+.07*v,.46+.1*v)
 }
 const sign=trailGroup('Tonglu pass',7,1.94)
 sign.rotation.y=-.42
 for(const k of [-.82,.82])for(let i=0;i<6;i++)block3(sign,i%2?0xffffff:0x232933,k,.2+i*.32,0,.075,.32,.075)
 const tex=paint(800,600,c=>{
  c.fillStyle='#106142';c.fillRect(0,0,800,600)
  c.strokeStyle=c.fillStyle='white';c.lineWidth=7;c.strokeRect(10,10,780,580)
  c.font='bold 65px sans-serif';c.textAlign='center';c.fillText('TONGLU',400,83)
  c.font='34px sans-serif';c.fillText('Altitude  3 070 m',400,131);c.fillRect(12,151,776,5)
  ;['PHALUT','SANDAKPHU','TUMLING','DHOTREY'].forEach((name,i)=>{
   c.font='bold 46px sans-serif';c.textAlign='left';c.fillText(name,48,225+i*82);c.fillText(i===3?'↱':'↑',480,225+i*82);c.fillText(['41','20','02','06'][i]+' KM',578,225+i*82)
  })
  c.textAlign='center';c.font='32px sans-serif';c.fillText('PWD DARJEELING DIV.',400,548)
 })
 put(sign,new T.PlaneGeometry(2.14,1.605),new T.MeshBasicMaterial({map:tex}),0,1.84,.06).userData.ownMap=true
 const wires=[]
 const lodgeModels=['models/env/house_himalaya.glb','models/env/house_mountain.glb','models/env/house_stone.glb']
 for(let i=0;i<3;i++){
  const d=34+i*9,g=trailGroup('Ridge lodge',d,6),plot=houseSite('RidgeLodge'+i)
  if(plot)g.position.set(plot.x,plot.y+.035,-plot.d)
  M3D.placeModel(g,lodgeModels[i%3],{
   groundFoundation:true,name:'RidgeLodge'+i,x:0,y:0,z:0,height:4.6+i*.4,rotY:-pi/2+.2*(i-1),sink:0
  })
  const wl=new T.PointLight(0xffb45c,6,9,1.5);wl.position.set(-2.5,2.2,0);g.add(wl)
  const pole=trailGroup('Power line',d,2.75)
  trailPhysics.add(circleCollider(pole.position.x,pole.position.z,.12,pole))
  cyl(pole,0x514641,0,2,0,.068,5)
  block3(pole,0x514641,0,4.35,0,1.35,.09,.09)
  wires.push(pole.position)
 }
 for(let i=1;i<3;i++)for(const dx of [-.52,0,.52]){
  const a=wires[i-1],b=wires[i]
  cord(decoration,0x303540,Array.from({length:13},(_,j)=>{let p=a.clone().lerp(b,j/12);return [p.x+dx,p.y+4.4-.5*sin(j*pi/12),p.z]}),.014)
 }
}
function clearSquall(s){
 s.site.t.visible=false;s.locked=false;s.done=true;s.power=0
 scene.fog.density=s.density;scene.fog.color.copy(s.color)
 if(ac&&wind&&save.sound)wind.setTargetAtTime(0,ac.currentTime,.3)
}
function stormTick(s,dt){
 if(!s||s.done)return
 if(!s.locked){
  if(dist<s.atD){
   s.power=.42*smooth(s.atD-6,s.atD,dist)
   if(s.power>.04&&!s.warned){message('Snow blowing across the trail. Find shelter.');s.warned=true}
   return
  }
  s.locked=true;s.site.t.visible=true;s.hint=$('hint').textContent
  s.density=scene.fog.density;s.color=scene.fog.color.clone()
  expedition.reverse=false;centerLook();$('reverseTrail').textContent='↶ Turn around'
 }
 if(s.step===4&&!expedition.build){
  s.wait=max(0,s.wait-dt);s.power=smooth(0,4,s.wait)
 }else s.power=min(1,s.power+dt*.45)
 scene.fog.density=s.density+.13*s.power
 scene.fog.color.copy(s.color).lerp(new T.Color(0xd5e3f0),s.power)
}
function stormAction(v){
 const s=v.storm
 $('use').hidden=true
 if(v.build)return
 if(s.step===4&&s.wait>0){$('hint').textContent='Sheltered · Waiting for visibility · '+Math.ceil(s.wait)+' s';s.site.l.intensity=3;return}
 $('hint').textContent=s.step<4?'Whiteout · Stop and pitch camp.':'The wind has dropped. The trail is clear.'
 v.now={label:['1/4  Lay groundsheet','2/4  Raise poles','3/4  Fit flysheet','4/4  Secure stakes','Pack up & resume'][s.step],fn(){
  if(s.step<4)setupCamp(s.site,s.step++)
  else{clearSquall(s);$('hint').textContent=s.hint;message('Camp packed. Keep moving.')}
 }}
 $('use').textContent=v.now.label;$('use').hidden=false
}
// Each snowflake has a separate phase, speed, depth, and lateral drift.
// Randomized initial positions avoid the repeating golden-ratio lattice.
function stormFlakes(t,w,h,p,q){
 const count=Math.min(particles.length,Math.round([290,490,760][q]*(.28+.72*p)))
 const groups=[[],[],[]],gust=Math.sin(t*1.31)*.08+Math.sin(t*.49)*.10
 const wrap=n=>n-Math.floor(n)
 for(let i=0;i<count;i++){
  const [a,b,r,phase]=particles[i],j=Math.min(2,Math.floor(r*3))
  const depth=.22+r*r, waver=Math.sin(t*(.75+r)+phase),cross=Math.cos(t*.87+phase)
  const x=wrap(a+t*(.12+.55*depth)+.04*waver+gust*depth)*w
  const y=wrap(b+t*(.055+.20*depth)+.018*cross)*h
  const unit=Math.min(1.35,Math.max(.55,h/680)),length=unit*(1.0+7.5*r*r)*(.65+.4*p)
  const dx=length*(.65+.24*waver+.14*gust),dy=length*(.53+.33*cross)
  groups[j].push([x,y,dx,dy])
 }
 return groups
}
function blowingSnow(t,w,h,p){
 snow.clearRect(0,0,w,h)
 snow.fillStyle='rgba(206,224,242,'+p*(.11+.035*sin(t*1.4))+')';snow.fillRect(0,0,w,h)
 const groups=stormFlakes(t,w,h,p,renderQuality())
 snow.lineCap='round'
 for(let j=0;j<3;j++){
  snow.beginPath();snow.lineWidth=[.85,1.22,1.75][j]
  snow.strokeStyle='rgba(245,249,255,'+p*[.23,.40,.60][j]+')'
  for(const [x,y,dx,dy] of groups[j]){
   snow.moveTo(x,y);snow.lineTo(x+dx,y+dy)
  }
  snow.stroke()
 }
 snow.lineCap='butt'
 return true
}

const trailKeys=Object.freeze({h:'Drink',y:'Wave'})
const trailActionKeys=Object.freeze(Object.keys(trailKeys))
const isTrailAction=k=>trailActionKeys.includes(k)
const pickTrailAction=i=>trailActionKeys[((i%trailActionKeys.length)+trailActionKeys.length)%trailActionKeys.length]
const breakProps=new Map()
function closeBreaks(){
 $('breakList').hidden=true;$('breakToggle').setAttribute('aria-expanded','false')
}
$('breakToggle').onclick=()=>{
 if(!$('breakList').hidden)return closeBreaks()
 $('breakList').hidden=false;$('breakToggle').setAttribute('aria-expanded','true')
}
for(const [key,name] of Object.entries(trailKeys)){
 const b=document.createElement('button')
 b.innerHTML=key.toUpperCase()+'<small>'+name+'</small>'
 b.title=({h:'Drink water',y:'Wave hello'})[key]
 b.onclick=()=>startBreak(key);$('breakList').appendChild(b)
}
new ResizeObserver(()=>{$('actionKey').style.setProperty('--offset',($('use').offsetWidth/2-48)+'px')}).observe($('use'))
function resetBreaks(){
 closeBreaks()
 for(const [key,prop] of breakProps){
  prop.visible=false
  if(key.startsWith('guest'))breakProps.delete(key)
 }
 for(const p of party||[])p.userData.setGrip({breakMode:null,breakU:0,breakTarget:null})
}
// Only the optional drinking bottle is created, and only when used.
function propFor(id,actor=party[id]){
 const key=id+'h'
 if(breakProps.has(key))return breakProps.get(key)
 const wrist=actor.getObjectByName('WristR'),g=joint(wrist,'Water bottle',0,0,0)
 cyl(g,0x2296a9,0,0,0,.045,.20)
 cyl(g,0xe6f2f7,0,.11,0,.023,.032)
 cyl(g,0x193541,0,-.088,0,.047,.025)
 breakProps.set(key,g)
 return g
}
function makeBreak(v,id,k,actor=party[id]){
 if(!isTrailAction(k))return null
 return {actor,id,k,t:0,duration:3+Math.random()*.75}
}
function finishBreak(v,a){
 if(!a)return
 const prop=breakProps.get(a.id+a.k)
 if(prop)prop.visible=false
 const p=a.actor
 p?.userData?.setAction?.(null)
 p?.userData?.setGrip?.({breakMode:null,breakU:0,breakTarget:null})
}
function gesture(v,a,dt){
 if(!a||!isTrailAction(a.k)){finishBreak(v,a);return true}
 const {id,k,actor:p}=a
 a.t+=dt
 const u=a.t/a.duration,f=smooth(0,.26,u)*(1-smooth(.76,1,u))
 if(k==='y'){
  p.userData.setGrip({breakMode:p.userData.posed?'wave':null,breakU:u,breakTarget:null})
  p.userData.setAction('wave')
  if(u>=1)finishBreak(v,a)
  return u>=1
 }
 p.userData.setAction('drink')
 p.userData.setGrip({breakMode:'drink',breakU:clamp(u,0,1),breakTarget:null})
 const sip=smooth(.24,.44,u)*(1-smooth(.66,.82,u))
 const prop=propFor(id,p)
 prop.scale.setScalar(smooth(.04,.17,u)*(1-smooth(.82,.97,u)))
 prop.visible=prop.scale.x>0
 prop.quaternion.copy(prop.parent.getWorldQuaternion(new T.Quaternion()).invert()).multiply(p.quaternion)
 prop.rotateX(-1.15*f-.62*sip)
 if(u>=1){finishBreak(v,a);return true}
 return false
}
function companionBreak(v,h,id,i,dt,fixed){
 const p=party[id]

 if(v.storm?.locked||v.build){
  if(h.action)finishBreak(v,h.action)
  h.action=null;return
 }
 h.next??=2+i*2.2+Math.random()*2
 h.next-=dt
 p.rig.head.rotation.y+=.48*sin(clock*.72+id*3)*smooth(.25,.84,sin(clock*.53+id))
 if(!h.action&&h.next<0){
  h.turn??=id%trailActionKeys.length
  h.action=makeBreak(v,id,pickTrailAction(h.turn++))
  h.next=9+Math.random()*6
 }
 if(h.action&&gesture(v,h.action,dt))h.action=null
}
function startBreak(k){
 if(!isTrailAction(k))return
 const v=expedition
 if(!v||paused||mode!=='walk'||v.build||v.breakTime||v.storm?.locked||onTimer)return
 closeBreaks()
 positionActor(0,x,dist,pi)
 v.breakTime=makeBreak(v,0,k)
 v.idle=0
}
function trailBreakFrame(v,dt,moving){
 const blocked=v.build||v.storm?.locked||onTimer
 $('breakBar').hidden=!!(blocked||v.breakTime)
 if(blocked){closeBreaks();if(v.breakTime){finishBreak(v,v.breakTime);v.breakTime=null}return}
 v.idle=moving||v.breakTime||v.now||near||!$('breakList').hidden?0:(v.idle||0)+dt
 if(v.idle>14&&eventNow.task!=='loop'){startBreak('h');if(v.breakTime)v.breakTime.auto=true}
 const a=v.breakTime
 if(a){
  $('use').hidden=true;walkingRig.visible=false
  const p=party[0]
  // Run gesture FIRST so breakMode/breakU are set BEFORE positionActor calls p.pose() in the SAME frame!
  const eye=cam.position.clone(),view=cam.quaternion.clone()
  const ended=gesture(v,a,dt)
  positionActor(0,x,dist,pi)
  const zoom=(cam.aspect<.85?1.52:1)*(a.k==="y"?.93:.68)
  cam.position.copy(p.position).add(new V((a.k==="y"?.66:1.52)*zoom,1.68,-1.65*zoom))
  cam.lookAt(p.position.clone().add(new V(.1,a.k==="y"?1.29:1.39,-.24)))
  const blend=smooth(0,.42,a.t)*(1-smooth(a.duration-.43,a.duration,a.t))
  cam.position.lerp(eye,1-blend)
  cam.quaternion.slerp(view,1-blend)
  if(ended)v.breakTime=null
  return
 }
}

let lastGreen
function greenTrail(){
 const task=eventNow?.task
 return eventNow?.theme<=8&&!['tonglu','jaubari','panda','pond','flags'].includes(task)
}
function loadStag(o){
 o.stag=true
 const v=expedition
 Stream.track(new TrailLoader().loadAsync('stag.glb').then(g=>{
  if(v!==expedition)return
  const animal=g.scene,box=new T.Box3().setFromObject(animal),size=box.getSize(new V()),c=box.getCenter(new V())
  animal.position.sub(new V(c.x,box.min.y,c.z))
  const scale=1.73/size.y
  o.root.scale.setScalar(scale);o.root.add(animal);o.motion={value:0}
  animal.traverse(m=>{
   if(!m.isMesh)return
   m.userData.chapterTexture=true;m.castShadow=true;m.receiveShadow=true
   const pos=m.geometry.attributes.position,normalised=[]
   for(let i=0;i<pos.count;i++){
    const pt=m.localToWorld(new V().fromBufferAttribute(pos,i))
    normalised.push(...o.root.worldToLocal(pt).toArray())
   }
   m.geometry.setAttribute('body',new T.Float32BufferAttribute(normalised,3))
   const matrix=new T.Matrix4().extractRotation(m.matrixWorld).invert()
   const inv=new T.Matrix3().setFromMatrix4(matrix)
   inv.multiplyScalar(scale/m.getWorldScale(new V()).x)
   m.material.onBeforeCompile=sh=>{
    sh.uniforms.beat=o.motion;sh.uniforms.localDelta={value:inv}
    sh.vertexShader='attribute vec3 body;uniform float beat;uniform mat3 localDelta;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     float neck=smoothstep(.62,.95,body.y)*smoothstep(.0,.31,body.z);
     vec3 q=body-vec3(0.,.75,.21);
     float a=.30*sin(.83*beat),b=.14+.16*sin(beat*1.23);
     vec3 dir=q;
     dir.yz=mat2(cos(b),sin(b),-sin(b),cos(b))*q.yz;
     dir.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*dir.xz;
     transformed+=localDelta*((dir-q)*neck+vec3(0.,.009*sin(beat*2.5)*smoothstep(.3,.7,body.y),0.));
    `)
   }
  })
  contact(o.root,0,0,.65,1.2)
 }), 'stag')
}
function stagFrame(o){
 const X=course(o.d)-1.73
 o.root.position.set(X,height(X,o.d)+.02,-o.d);o.root.rotation.y=1.1
 if(o.motion)o.motion.value=clock
 if(!o.start&&o.motion&&dist>=o.d-6){o.start=true;message('A stag at the meadow’s edge.')}
}
function pole10(p,phase,walking){
 p.userData.setGrip({poleSide:-1,polePhase:phase,poleWalk:walking,lantern:p.name==='Pemba'})
}
function highCountry(v,e){
 v.people=[];v.birds=[];v.clouds=[]
 if(at>=11&&at!==17)return
 const mist=paint(512,180,c=>{
  for(let j=0;j<240;j++){
   const a=Math.random(),r=12+Math.random()*41,X=54+a*404,Y=103+(Math.random()-.63)*91*sin(pi*a)
   const grad=c.createRadialGradient(X,Y,0,X,Y,r)
   grad.addColorStop(0,'rgba(242,248,255,.32)');grad.addColorStop(.53,'rgba(223,234,243,.18)');grad.addColorStop(1,'rgba(200,220,240,0)')
   c.fillStyle=grad;c.fillRect(X-r,Y-r,r*2,r*2)
  }
 })
 for(let i=0;i<14;i++){
  const o=new T.Sprite(new T.SpriteMaterial({map:mist,fog:false,transparent:true,depthWrite:false}))
  o.visible=false;o.userData.ownMap=i===0;decoration.add(o);v.clouds.push(o)
  o.scale.set(82+31*sin(i),19+6*cos(i*4),1)
 }
 for(let i=0;i<8;i++){
  const g=joint(decoration,'Hill swift')
  M3D.placeModel(g,'models/animals/bird.glb',{height:.28,y:0,character:true,castShadow:false,receiveShadow:false,frustumCulled:false})
  v.birds.push(g)
 }
 if(at===17||e.task==='panda')return
 const hikers=[
  ['Tara',3,0x227f89,'First time here? I came from Pune with my camera.','I waited ten minutes for a gap in the clouds. There was a whole ridge behind them!','I’m taking the long way up. I keep stopping for the birds.'],
  ['Dev',2,0xb65c28,'Hi! I’m on a little walking holiday from Kolkata.','The best view so far was behind me. Turn around at the next bend.','My sister and I are walking to Sandakphu. She’s already a bend ahead.'],
  ['Mira',1,0x6760a4,'Namaste! I promised myself a week away from the city.','I saw a stag near the grass earlier. I stood very still.','I’m here for the sunrise. I even packed a flask of ginger tea.']
 ]
 for(let j=0;j<2;j++){
  const [name,id,tint,...lines]=hikers[(j+Math.max(0,e.ch||0))%3]
  const p=human(id,name);decoration.add(p)
  const d=j?e.length-3:e.task==='shops'?11:6.4
  v.people.push({p,d,id,name,lines,side:j?-1:1,step:0,rest:j?1:3,walk:0,shadow:put(decoration,new T.PlaneGeometry(.8,.65),shadowMat,0,0,0)})
 }
}
function visitorLookIntent(actorX,actorD,playerX,playerD,heading){
 const dx=playerX-actorX,dz=actorD-playerD,distance=Math.hypot(dx,dz)
 const rel=Math.atan2(Math.sin(Math.atan2(dx,dz)-heading),Math.cos(Math.atan2(dx,dz)-heading))
 return {near:distance<2.45,head:distance<2.8?Math.max(-.72,Math.min(.72,rel))*.65:0}
}
function ridgeWeather(v,dt){
 const t=elapsed
 v.clouds.forEach(o=>{o.visible=false})
 v.birds.forEach((g,i)=>{
  g.visible=i<[2,4,8][renderQuality()]
  if(!g.visible)return
  const a=t*.213+i*.048-1.13,r=18+i*.82
  g.position.set(cam.position.x+r*sin(a),cam.position.y+3.65+1.2*sin(i*3+t*.68),cam.position.z-r*cos(a))
  g.rotation.set(.08+.12*sin(t*11+i),pi/2-a,.22*cos(t+i))
 })
 for(const o of v.people){
  const {p,side}=o
  o.animationTime=(o.animationTime||0)+dt
  const distance=abs(o.d-dist)
  const skip=distance>9&&o.animationTime<1/budget().hz
  o.shadow.visible=p.visible=distance<=budget().radius&&!(v.breakTime&&abs(o.d-dist)<3)
  if(abs(o.d-dist)>3.2)o.bye=false
  o.sideOffset??=side*1.06
  o.sideOffset=approachValue(o.sideOffset,side*1.06,dt*.58)
  if((o.rest-=dt)<-7)o.rest=2.4+Math.random()*3
  const walk=!o.action&&!v.storm?.locked&&o.rest<0&&o.d>-.8
  o.walk+=(Number(walk)-o.walk)*min(1,dt*7)
  const pace={Tara:.91,Dev:.84,Mira:.71}[o.name]
  o.d-=dt*pace*o.walk
  p.userData.stride=1.18*p.scale.y
  const wantedX=course(o.d)+boundNPCOffset(o.sideOffset),wantedZ=-o.d
  const oldX=o.physicsReady?p.position.x:wantedX,oldZ=o.physicsReady?p.position.z:wantedZ
  const resolved=moveNPCSolid(oldX,oldZ,wantedX,wantedZ,.43,p)
  o.d=clamp(-resolved.z,-.8,eventNow.length+1.5);resolved.x=course(o.d)+boundNPCOffset(resolved.x-course(-resolved.z));o.physicsReady=true
  o.sideOffset=resolved.x-course(o.d)
  const moved=hypot(resolved.x-oldX,resolved.z-oldZ)
  o.step+=moved*2*pi/p.userData.stride
  const actualGait=clamp(moved/max(.005,dt)/.9,0,1)
  o.gait=(o.gait||0)+(actualGait-(o.gait||0))*(1-Math.exp(-dt*8))
  const poseWalk=o.gait,X=resolved.x
  p.position.set(X,height(X,o.d),-o.d)
  o.shadow.position.copy(p.position);o.shadow.position.y+=.023;o.shadow.rotation.x=-pi/2
  const normal=Math.atan2(course(o.d-1)-course(o.d),1)
  // Face the direction of travel, never pivot the whole body toward
  // the camera whenever the player walks forward or backward.
  p.rotation.y+=Math.atan2(sin(normal-p.rotation.y),cos(normal-p.rotation.y))*(1-Math.exp(-dt*4.5))
  const look=visitorLookIntent(X,o.d,x,dist,p.rotation.y)
  const greet=look.near&&!v.storm?.locked&&o.bye!==true
  o.headLook=(o.headLook||0)+(look.head-(o.headLook||0))*(1-Math.exp(-dt*4))

  if(skip||!p.visible&&!o.action)continue
  o.animationTime=0
  pole10(p,o.step,poseWalk)
  p.rig.head.rotation.set(0,0,0)
  p.rig.head.rotation.y+=o.headLook+.09*sin(t*.88+side)
  if(greet&&!o.wasNear)o.hello=t
  o.wasNear=greet
  const age=t-(o.hello??-20)
  const wave=greet&&poseWalk<.12&&!o.action?smooth(0,.62,age)*(1-smooth(2.15,3.04,age)):0
  const ease=1-Math.exp(-dt*8)
  o.waving=(o.waving||0)+(wave-(o.waving||0))*ease
  const busy=v.storm?.locked||!p.visible
  if(busy&&o.action){finishBreak(v,o.action);o.action=null}
  if(!busy&&o.rest>0&&o.walk<.1&&!o.rested){
   o.rested=true
   o.turn??=o.id
   o.action=makeBreak(v,'guest'+p.id,pickTrailAction(o.turn++),p)
  }
  if(o.rest<=0)o.rested=false
  if(o.action){
   if(gesture(v,o.action,dt))o.action=null
  }else p.userData.setAction(o.waving>.25&&age<2.4?'wave':null)
  p.pose(o.step,poseWalk,clock)
 }
}
function visitTourists(v){
 if(v.now||v.build||v.breakTime||near||onTimer)return
 const o=v.people.find(a=>!a.bye&&a.physicsReady&&Math.hypot(a.p.position.x-x,a.d-dist)<2.45)
 if(!o)return
 v.now={label:'Say hi to '+o.name,fn:()=>{
  audio();keys={};joy=[0,0];closeBreaks()
  const sceneState=v.talk={o,hidden:[],d:dist,filter:$('world').style.filter,visitorPosition:o.p.position.clone(),visitorHeading:o.p.rotation.y}
  for(const item of [...party,...groundDiscs,...v.people.flatMap(a=>[a.p,a.shadow]),walkingRig,v.dog?.base]){
   if(item?.visible){sceneState.hidden.push(item);item.visible=false}
  }
  mode='film';visual='tourist';document.body.dataset.mode=mode
  document.body.classList.add('cinema')
  $('walk').hidden=true;$('dialog').hidden=$('sceneLabel').hidden=false
  $('sceneLabel').textContent='On the trail  /  '+o.name
  o.p.userData?.setGrip?.(null)
  function sayTourist(id,line,next){
   sceneState.actor=id;sceneState.start=clock;sceneState.choose=false
   $('speaker').textContent=id===0?'Arjun':o.name
   $('words').textContent=line
   $('choices').replaceChildren()
   playDialogue(line,next)
  }
  function finish(){
   stopLine();autoNext=null;autoDelay=0
   for(const p of [party[0],o.p]){
    p.visible=false;p.rig.facePose(zeros,0,0,0,0,0,0);p.pose(0)
   }
   for(const item of sceneState.hidden)item.visible=true
   o.p.position.copy(sceneState.visitorPosition);o.p.rotation.y=sceneState.visitorHeading
   o.bye=true;o.rest=-1;o.waving=0;o.checking=0;o.wasNear=false
   v.talk=null;visual='trail';mode='walk';document.body.dataset.mode=mode
   document.body.classList.remove('cinema')
   $('walk').hidden=false;$('dialog').hidden=$('sceneLabel').hidden=$('skipLine').hidden=true
   $('world').style.filter=sceneState.filter
   keys={};joy=[0,0];centerLook()
  }
  function topics(){
   stopLine();sceneState.choose=true
   $('speaker').textContent='Arjun';$('words').textContent=''
   $('choices').replaceChildren()
   const ask=(index,line)=>sayTourist(0,line,()=>sayTourist(o.id,o.lines[index],topics))
   btn('choices','1 · How’s the view?',()=>ask(1,'How’s the view up ahead?'))
   btn('choices','2 · What brings you here?',()=>ask(2,'What brings you to the trail?'))
   btn('choices','3 · Happy trekking!',()=>sayTourist(0,'Happy trekking! See you up there.',finish))
  }
  sayTourist(0,'Hi! How’s the trek going?',()=>sayTourist(o.id,o.lines[0],topics))
 }}
}
function touristFrame(){
 const q=expedition.talk,{o,d}=q,t=clock-q.start
 const portrait=cam.aspect<1,wide=q.choose||$('words').textContent==='Hi! How’s the trek going?'&&!portrait
 const actor=q.actor,age=performanceLine?cueTime(performanceLine):t
 const reaction=!wide&&actor!==0&&age>2.35&&age<3.27&&performanceLine?.length>3.8
 const gap=portrait?.53:.76,X=course(d),y=elevation(d,true)
 for(const p of [party[0],o.p]){
  const id=p===party[0]?0:o.id,sign=id?-1:1
  p.visible=true;p.position.set(X-sign*gap,y,-d);p.rotation.y=sign*(wide?1.03:1.23)
  p.pose(0,0,clock)
  perform(p,id,!q.choose&&actor===id,sign,clock)
  if(!q.choose&&actor!==id)p.rig.head.rotation.x+=.075*sin(age*4.3)*smooth(.25,.7,age)
  if(!id&&!q.choose&&$('words').textContent.startsWith('Happy trekking!')){
   helloGesture(p.rig.limbs[0],smooth(0,.55,age)*(1-smooth(1.55,2.25,age)),age)
   if(p.userData?.setAction)p.userData.setAction('wave')
  }
 }
 const drift=smooth(0,4,t)
 if(wide){
  cam.position.set(X+.12-.18*drift,y+1.57,-d+(portrait?3.35:2.74)-.12*drift)
  cam.lookAt(X,y+1.23,-d)
  cam.fov=portrait?54:39
 }else{
  const guest=!!actor!==reaction,sign=guest?-1:1
  const p=guest?o.p:party[0],h=y+1.59*p.scale.y
  const distance=(portrait?1.66:1.44)-.105*drift
  cam.position.set(p.position.x+sign*.79*distance,h+.043,-d+.62*distance)
  cam.lookAt(p.position.x+sign*(portrait?.048:.125),h-.122,-d+.035)
  cam.fov=portrait?45:35
 }
 cam.updateProjectionMatrix()
 drawLight(false);lamp.intensity=0
 ren.render(scene,cam)
}
