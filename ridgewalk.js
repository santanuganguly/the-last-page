function independentWalk(e,id,i,dt){
 const v=expedition,rand=(a,b)=>a+Math.random()*(b-a)
 const end=e.length+1.48+Math.floor(i/2)*1.27
 const fixed=e.task==='tea'&&id===1
 const lane=i%2?-.78:.78
 const team=v.team??=[]
 let h=team[i]??={d:fixed?e.length+1.08:4+i*1.97,side:lane,speed:0,
  pace:rand(1.01,1.43),stride:rand(.92,1.13),arms:rand(.72,1.21),bob:rand(.72,1.27),
  phase:Math.random(),wait:rand(0,.74),until:0,drift:0,tempo:1}
 if(!fixed){
  h.wait-=dt;h.until-=dt
  if(h.until<=0){
   h.until=rand(2.6,6.7);h.drift=rand(-.28,.27);h.tempo=rand(.78,1.17)
   if(h.speed>.6&&Math.random()<.23)h.wait=rand(.65,2.35)
  }
  const cap=i>=2?team[i-2].d-1.27:end
  let goal=h.pace*h.tempo*(onSteps(h.d)?.84:1)*clamp((cap-h.d)*1.6,0,1)
  if(h.action||h.wait>0||v.storm?.locked)goal=0

  h.speed+=clamp(goal-h.speed,-3*dt,2.7*dt)
  h.d=min(end,cap,h.d+h.speed*dt)
  const width=(at===8||at===4)&&h.d<24?.85:1
  h.side+=((lane+h.drift)*width-h.side)*min(1,dt*h.speed*.78)
 }else h.side=-.86
 const d=h.d,angle=pi-Math.atan2(course(d+1)-course(d),1)
 trekPose(id,d,course(d)+h.side,angle,dt,h)
 companionBreak(v,h,id,i,dt,fixed)
}
const dogURL='traildog.glb'
function mountainDog(v,e){

 const d=1.6
 const base=trailGroup('Chai',d,-1.08)
 new TrailLoader().load(dogURL,g=>{
  if(expedition!==v)return
  const dog=g.scene
  const mixer=new T.AnimationMixer(dog)
  const action=k=>mixer.clipAction(g.animations.find(a=>a.name.includes(k)))
  const idle=action('standing'),shake=action('shake'),sit=action('sitting')
  idle.play();mixer.update(.01)
  let box=new T.Box3().setFromObject(dog,true)
  const scale=.68/(box.max.y-box.min.y)
  const pivot=joint(base,'Dog pivot')
  pivot.scale.setScalar(scale)
  pivot.add(dog)
  const c=box.getCenter(new V())
  dog.position.sub(new V(c.x,box.min.y,c.z))
  base.rotation.y=.37
  dog.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.material.color.multiply(new T.Color(0xe0c5ab));o.material.roughness=.89;if(o.material.map){o.material.emissiveMap=o.material.map;o.material.emissive.setScalar(.24)}}})
  contact(base,0,0,.67,1.05)
  const bones=[]
  dog.traverse(o=>{if(/(hip|shoulder|tail_1|knee)_jnt/.test(o.name))bones.push(o)})
  let phase=0,rest=0,active=idle,side=1
  let crown;dog.traverse(o=>{if(o.name.includes("head_jnt"))crown=o})
  v.dog={base,dog,crown,mixer,update(dt){
   const pet=v.pet,owner=pet&&party[pet.id],pos=base.position
   if(abs(x-course(dist))>.52)side=x>course(dist)?-1:1
   const target=owner?owner.localToWorld(new V(-.23,0,.98)):new V(course(dist+1.55)+side*.83,0,-dist-1.55)
   if(v.build||v.storm?.locked){target.x=course(dist)-1.16;target.z=-dist+.65}
   const dx=target.x-pos.x,dz=target.z-pos.z,len=hypot(dx,dz)
   const speed=min(5.2,len*(owner?6:3.2)),f=min(1,speed*1.7)
   const u=min(1,dt*speed/max(.001,len))
   pos.x+=dx*u;pos.z+=dz*u
   phase+=dt*min(19,speed*9)
   pos.y=elevation(-pos.z,true)+.019+.031*f*abs(sin(phase))
   const dest=owner?owner.position:new V(x,0,-dist)
   const angle=len>.32?Math.atan2(dx,dz):Math.atan2(dest.x-pos.x,dest.z-pos.z)
   base.rotation.y+=Math.atan2(sin(angle-base.rotation.y),cos(angle-base.rotation.y))*min(1,dt*8)
   rest=len<.12?rest+dt:0
   const next=rest>3&&!pet?sit:idle
   if(next!==active){next.reset().play();active.crossFadeTo(next,.33,false);active=next}
   for(const o of bones)if(o.saved)o.quaternion.copy(o.saved)
   mixer.update(dt)
   for(const o of bones){
    o.saved=o.quaternion.clone()
    if(o.name.includes('tail')){o.rotation.z+=sin(clock*(pet?15:7))*(pet?.55:.25);continue}
    const step=sin(phase)*(o.name.startsWith('L')?1:-1)*(o.name.includes('shoulder')?-1:1)
    const axis=new V(1,0,0).applyQuaternion(base.quaternion).applyQuaternion(o.parent.getWorldQuaternion(new T.Quaternion()).invert())
    o.rotateOnWorldAxis(axis,f*(o.name.includes('knee')?.4*max(0,step):.54*step))
   }
  }}
 },undefined,err=>console.error('Dog loading failed',err))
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

function winterTrail(e,v){
 const ridge=e.task==='tonglu'
 if(!ridge&&!['packs','panda'].includes(e.task))return
 if(ridge||e.task==='packs'&&Math.random()<.35){
  const atD=23+Math.random()*6,site=tentSite(atD+3.6)
  site.t.visible=false
  site.t.position.y+=.14
  oval(site.t,0xe6eff9,0,-.25,0,2.3,.28,2.25)
  v.storm={atD,site,step:0,wait:6,power:0}
 }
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
 const stamps=[[],[],[]]
 for(let i=0;i<e.length*2;i++){
  const d=i*.5,X=course(d)+(i%2?.12:-.12)+.045*sin(i)
  stamps[0].push([X,height(X,d)+.016,-d,.085,.023,.157])
  for(const k of [-1,1]){
   const x=course(d)+k*(1.73+.14*sin(d*1.5))
   stamps[k===1?2:1].push([x,height(x,d)-.05,-d,.42,.21+.14*Math.random(),.65])
  }
 }
 stamps.forEach((rows,i)=>{
  const mesh=new T.InstancedMesh(new T.SphereGeometry(1,9,6),surface([shade,ice,sun][i]),rows.length)
  rows.forEach(([x,y,z,a,b,c],j)=>mesh.setMatrixAt(j,new T.Matrix4().makeScale(a,b,c).setPosition(x,y,z)))
  decoration.add(mesh)
 })
 if(!ridge)return
 for(let d=3;d<53;d+=3){
  const g=trailGroup('Snow cap',d,-2)
  block3(g,0x818991,0,.2,0,.4,.83,.85)
  oval(g,sun,0,.64,0,.31,.18,.57)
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
 for(let i=0;i<3;i++){
  const d=34+i*9,g=trailGroup('Ridge lodge',d,6)
  block3(g,[0x245696,0x337c68,0xd69a3f][i],0,1,0,4,4,4)
  block3(g,0xbc522b,0,.2,0,4.04,1,4.04)
  for(const k of [-1,1]){
   block3(g,sun,k*1.15,3.58,0,2.68,.24,4.7).rotation.z=-k*.49
   block3(g,0x734131,k*.52,3.39,0,1.24,.8,4).rotation.z=-k*.49
   for(const side of [0,1]){
    const window=joint(g,'Window',side?-2:k,1.94,side?k:2)
    window.rotation.y=side?-pi/2:0
    block3(window,sun,0,0,0,1.18,1.39,.11)
    for(const j of [-1,1])block3(window,0x253c50,j*.25,0,.06,.45,1.17,.04)
   }
  }
  const pole=trailGroup('Power line',d,2.75)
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
 if(ac&&wind&&save.sound)wind.setTargetAtTime(.09,ac.currentTime,.3)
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
function blowingSnow(t,w,h,p){
 snow.clearRect(0,0,w,h)
 snow.fillStyle='rgba(206,224,242,'+p*(.24+.07*sin(t*3))+')';snow.fillRect(0,0,w,h)
 for(let j=1;j<=3;j++){
  snow.beginPath();snow.lineWidth=j*.73;snow.strokeStyle='rgba(255,255,255,'+p*.68+')'
  for(let i=0;i<410;i++){
   const x=((i*.61803+t*(.55+j*.21+.06*sin(i))+sin(t*2)*.12)%1)*w
   const y=((i*.31791+j*.13+t*(.16+.06*cos(i)))%1)*h
   snow.moveTo(x,y);snow.lineTo(x+5*j,y+1.6*j)
  }
  snow.stroke()
 }
 if(ac&&wind&&save.sound)wind.setTargetAtTime(.09+p*(.32+.09*sin(t*3)),ac.currentTime,.3)
 return true
}

const trailKeys={p:'Pet',g:'Pick',h:'Drink',t:'Watch',m:'Phone'}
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
 b.title=({p:'Pet Chai',g:'Pick a flower',h:'Drink water',t:'Check watch',m:'Check phone'})[key]
 b.onclick=()=>startBreak(key);$('breakList').appendChild(b)
}
new ResizeObserver(()=>{$('actionKey').style.setProperty('--offset',($('use').offsetWidth/2-48)+'px')}).observe($('use'))
function resetBreaks(){
 closeBreaks()
 for(const prop of breakProps.values())prop.visible=false
}
function flower(parent){
 const g=joint(parent,'Wildflower')
 cyl(g,0x53834d,0,.08,0,.005,.17)
 for(let i=0;i<7;i++)oval(g,0xed5b85,.032*sin(i*.898),.17,.032*cos(i*.898),.024,.014,.024)
 oval(g,0xffc745,0,.188,0,.023,.018,.023)
 return g
}
function propFor(id,k){
 const key=id+k
 if(breakProps.has(key))return breakProps.get(key)
 const wrist=party[id].getObjectByName('WristR'),g=joint(wrist,'Trail item',.028,-.068,.041)
 if(k==='h'){
  cyl(g,0x2296a9,0,0,0,.045,.21)
  cyl(g,0xe6f2f7,0,.116,0,.023,.034)
  cyl(g,0x193541,0,-.089,0,.047,.026)
 }else if(k==='m'){
  block3(g,0x172432,0,.035,0,.088,.164,.018)
  block3(g,new T.MeshBasicMaterial({color:0x75d6ef}),0,.035,-.011,.078,.14,.003)
 }else if(k==='g')flower(g)
 else if(k==='t'){
  g.position.set(0,.022,0)
  cyl(g,0x172a36,0,0,0,.071,.044)
  cyl(g,0xffcf73,0,0,.067,.037,.017).rotation.x=pi/2
 }
 breakProps.set(key,g);return g
}
function makeBreak(v,id,k){
 const a={id,k,t:0,duration:k==='p'?4.1:k==='g'?3.5:3+Math.random()*.75}
 if(k==='p')v.pet=a
 if(k==='g'){
  const pt=party[id].localToWorld(new V(-.23,0,.52))
  a.bloom=flower(decoration);a.bloom.position.set(pt.x,party[id].position.y,pt.z)
 }
 return a
}
function finishBreak(v,a){
 if(a===v.pet)v.pet=null
 if(a.bloom)a.bloom.removeFromParent()
 const prop=breakProps.get(a.id+a.k)
 if(prop)prop.visible=false
}
function gesture(v,a,dt){
 const {id,k}=a,p=party[id],{limbs,base,head,torso}=p.rig
 a.t+=dt
 const u=a.t/a.duration,f=smooth(0,.29,u)*(1-smooth(.76,1,u)),t=a.t
 const {arm,elbow,hand}=limbs.find(l=>l.s<0)
 const low=k==='p'||k==='g'
 const bend=k==='g'?smooth(.06,.4,u)*(1-smooth(.47,.78,u)):k==='p'?f:0
 torso.rotation.x+=bend*(k==='g'?1.08:.83)
 head.rotation.x+=f*(low?.25:k==='h'?-.29:.43)
 head.rotation.y-=.21*f
 base.position.y-=bend*(k==='g'?.39:.19)
 for(const l of limbs){
  l.thigh.rotation.x-=bend*(k==='g'?1:.68)
  l.shin.rotation.x+=bend*(k==='g'?2:1.36)
  l.foot.rotation.x-=bend*(k==='g'?1:.68)
 }
 const lift={h:-1.17,m:-.86,t:-.72,g:-.92,p:-1.09}[k]
 arm.rotation.x+=(lift-arm.rotation.x)*f+bend*.85+(k==='p'?.135*sin(t*9)*f:0)
 arm.rotation.z+=f*(low?.08:k==='t'?.62:.35)
 elbow.rotation.x+=(({h:-2.28,m:-1.72,t:-1.65,g:-1.65,p:-.45}[k])-elbow.rotation.x)*f+ (k==='g'?1.45*bend:0)
 let goal,reach=f
 if(k==='p'&&v.dog?.crown){
  goal=v.dog.crown.getWorldPosition(new V())
  goal.y+=.086+.012*sin(t*9);goal.z+=.065*cos(t*8)
  reach=smooth(.18,.4,u)*(1-smooth(.76,1,u))
 }else if(k==='h')goal=head.localToWorld(new V(-.06,-.079,.263))
 else if(k==='m')goal=torso.localToWorld(new V(-.09,.44,.43))
 else if(k==='t')goal=torso.localToWorld(new V(.042,.34,.34))
 else if(k==='g'){
  goal=torso.localToWorld(new V(-.15,.38,.44)).lerp(a.bloom.position.clone().add(new V(0,.095,0)),bend)
 }
 if(goal){
  const delta=torso.worldToLocal(goal).sub(arm.position),length=clamp(delta.length(),.08,.653)
  const dir=delta.normalize(),side=new V(-.64,-1,-.16)
  side.addScaledVector(dir,-side.dot(dir)).normalize()
  const along=(length*length+.317**2-.34**2)/(2*length)
  const upper=dir.clone().multiplyScalar(along).addScaledVector(side,Math.sqrt(max(0,.317**2-along**2)))
  const down=new V(0,-1,0),lower=dir.multiplyScalar(length).sub(upper)
  const qa=new T.Quaternion().setFromUnitVectors(down,upper.normalize())
  const qb=new T.Quaternion().setFromUnitVectors(down,lower.normalize())
  arm.quaternion.slerp(qa,reach)
  elbow.quaternion.slerp(qa.clone().invert().multiply(qb),reach)
 }
 hand(k==='p'?.08:.84*f,0,0,false)
 if(k!=='p'){
  const prop=propFor(id,k)
  prop.visible=u>.1&&u<.92&&(k!=='g'||u>.435)
  if(a.bloom)a.bloom.visible=u<=.435
  if(k!=='t')prop.quaternion.copy(prop.parent.getWorldQuaternion(new T.Quaternion()).invert()).multiply(p.quaternion)
  if(k==='h')prop.rotateX(-1.39*f)
  if(k==='m')prop.rotateX(.34)
 }
 if(u>=1){finishBreak(v,a);return true}
 return false
}
function companionBreak(v,h,id,i,dt,fixed){
 const p=party[id]
 if(fixed)return
 if(v.storm?.locked||v.build){
  if(h.action)finishBreak(v,h.action)
  h.action=null;return
 }
 h.next??=2+i*2.2+Math.random()*2
 h.next-=dt
 p.rig.head.rotation.y+=.48*sin(clock*.72+id*3)*smooth(.25,.84,sin(clock*.53+id))
 if(!h.action&&h.next<0){
  const nearDog=v.dog&&!v.pet&&v.dog.base.position.distanceTo(p.position)<1.8
  h.action=makeBreak(v,id,nearDog?'p':'ghtm'[Math.floor(Math.random()*4)])
  h.next=11+Math.random()*10
  h.speed=0
 }
 if(h.action&&gesture(v,h.action,dt))h.action=null
}
function startBreak(k){
 const v=expedition
 if(!v||paused||mode!=='walk'||v.build||v.breakTime||v.storm?.locked||onTimer)return
 if(k==='p'){
  if(!v.dog)return message('Chai is catching up…')
  if(v.pet){finishBreak(v,v.pet);for(const h of v.team||[])if(h.action?.k==='p')h.action=null}
 }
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
 if(v.idle>14&&eventNow.task!=='loop'){startBreak('htm'[Math.floor(Math.random()*3)]);if(v.breakTime)v.breakTime.auto=true}
 const a=v.breakTime
 if(!a)return
 $('use').hidden=true;walkingRig.visible=false
 positionActor(0,x,dist,pi)
 const p=party[0],low='pg'.includes(a.k)
 const ended=gesture(v,a,dt)
 const zoom=(cam.aspect<.85?1.52:1)*(low?1.14:.88)
 cam.position.copy(p.position).add(new V(1.52*zoom,low?1.06:1.52,-1.65*zoom))
 cam.lookAt(p.position.clone().add(new V(.1,low?.8:1.27,-.24)))
 if(ended)v.breakTime=null
}
