// All positions use metres, Y up and +Z forward. Imported texture coordinates
// follow glTF conventions. Each animal gets independent deformation buffers.
const skins={}
function animalModel(parent,name){
 const [src,meshes]=faunaMeshes[name]
 if(!skins[name]){
  const tex=load.load(src);tex.flipY=false;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;skins[name]=tex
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
 let animal=animalModel(p,'donkey')
 animal.scale.setScalar(.97)
 animal.traverse(o=>{if(o.material?.map){o.material.emissiveMap=o.material.map;o.material.emissive.setScalar(.38)}})
 contact(p,0,0,1.37,2.77)
 const leather=0x522e1c
 for(const sign of [-1,1]){
  const bag=joint(p,'Pannier',sign*.318,1.01,-.085)
  bag.rotation.z=-sign*.13
  shell(bag,0x935836,[[-.166,.075,.246],[-.15,.11,.3],[.128,.106,.293],[.175,.083,.264],[.185,.001,.001]])
  for(let k of [-1,1])block3(bag,leather,0,.003,.17*k,.215,.348,.038)
  for(let k of [-1,1])block3(bag,0xcda660,sign*.111,.034,.17*k,.012,.051,.049)
 }
 const rug=joint(p,'Wool saddle blanket',0,1.239,-.076)
 for(let i=-5;i<=5;i++)block3(rug,i%3?0x78312b:0xd6904b,0,0,i*.061,.684,.054,.062)
 cyl(rug,0x81745b,0,.116,0,.121,.74).rotation.z=pi/2
 for(let k of [-1,1])cyl(rug,leather,k*.196,.116,0,.124,.046).rotation.z=pi/2
 expedition.animals.push(animal)
}
// A stride has a planted phase and a shorter recovery. The ground targets
// stay fixed in trail coordinates during stance. Solve the two leg links.
function trekPose(id,path,X,heading,dt,gait){
 const p=party[id],scale=p.scale.y,{base,limbs,head,torso}=p.rig
 let state=expedition.walkers[id]??={path,X,angle:heading,phase:gait.phase,blend:0}
 const delta=path-state.path,travel=Math.sign(delta)*hypot(delta,X-state.X)
 const reset=abs(delta)>2
 const steep=onSteps(path)
 const length=scale*gait.stride*(steep?1.08:1.26)*(1+.032*sin(id*7))
 if(!reset)state.phase+=travel/length
 state.path=path;state.X=X
 state.blend+=(clamp(abs(travel)/max(.005,dt)/1.1,0,1)-state.blend)*(1-Math.exp(-11*dt))
 state.angle+=Math.atan2(sin(heading-state.angle),cos(heading-state.angle))*(1-Math.exp(-6*dt))
 const a=state.angle,f=state.blend,t=state.phase*2*pi
 positionActor(id,X,path,a)
 const Y=elevation(path,true)
 p.position.y=Y
 const stride=.55,reach=length*stride*.5
 let pelvis=.916-.037*f-.017*gait.bob*f*cos(2*t)+.003*sin(clock*2.1+id)
 const feet=limbs.map(l=>{
  const u=(state.phase+(l.s>0?.5:0))%1
  const r=(u+1)%1,k=clamp((r-stride)/(1-stride),0,1)
  const along=reach*(1-2*min(r/stride,1)+2*smooth(0,1,k))*f
  const atD=path-along*cos(a),up=elevation(atD)
  const lift=f*sin(pi*k)*(steep?.184:.126)
  const h=(up-Y+lift)/scale+.102
  const z=along/scale
  pelvis=min(pelvis,h+.025+Math.sqrt(max(.01,.824**2-z*z)))
  return {l,h,z,k}
 })
 base.position.set(.032*sin(t+.55)*f,pelvis,0)
 torso.rotation.set(.077+f*(steep?.158:.089)+.014*sin(clock*2.3+id),.117*cos(t+.34)*f,.034*f*sin(t+.45))
 head.rotation.set(-.06+.056*sin(clock*1.07+id)-.039*f*cos(2*t),.145*sin(clock*.91+id*2),-.027*sin(t)*f)
 for(const {l:{thigh,shin,foot,arm,elbow,s,hand},h,z,k} of feet){
  const dy=pelvis-.025-h,dist2=z*z+dy*dy
  const knee=Math.acos(clamp((dist2-.412**2-.416**2)/(2*.412*.416),-1,1))
  thigh.rotation.x=-Math.atan2(z,dy)-Math.atan2(.416*sin(knee),.412+.416*cos(knee))
  shin.rotation.x=knee
  foot.rotation.x=-thigh.rotation.x-knee+f*sin(pi*k)*(.33-.57*k)
  arm.rotation.y=elbow.rotation.y=elbow.rotation.z=0
  const lantern=id===4&&s===1
  arm.rotation.x=.083+.34*gait.arms*s*f*cos(t-.38)*(lantern?.3:1)
  arm.rotation.z=s*(.108+.034*sin(t+s))
  elbow.rotation.x=lantern?-.74:-.44-.16*f*(1-s*cos(t-.56))
  hand(lantern?.03:.25+.053*sin(clock*1.9+id),.03,0,false)
 }
}
function equipLocal(p,id){
 const {torso,limbs}=p.rig
 const apron=joint(torso,'Apron',0,.18,.158)
 block3(apron,id===4?0x364651:0x615042,0,.028,0,.303,.51,.027)
 block3(apron,0x39302a,0,-.083,.02,.327,.036,.018)
 for(let j of [-1,1])cord(apron,0x423023,[[j*.115,.25,0],[j*.096,.355,-.07],[j*.104,.35,-.2]],.011)
 let holder=limbs[0].elbow.getObjectByName('WristR')
 const prop=joint(holder,'Work',.024,-.109,.057)
 prop.rotation.x=1.54
 if(id===4){
  const kettle=joint(prop,'Kettle',.008,-.105,.028)
  cyl(kettle,0x667079,0,0,0,.09,.129,.114)
  cyl(kettle,0x2a3539,0,.07,0,.094,.023)
  cord(kettle,0x25252a,[[0,.04,-.1],[0,.135,-.05],[0,.135,.067],[0,.05,.1]],.012)
  cord(kettle,0x989996,[[0,-.021,.088],[0,.018,.154],[0,.091,.19]],.021)
 }else{
  const broom=joint(prop,'Broom')
  cyl(broom,0x975c31,0,-.16,0,.019,1.32)
  cyl(broom,0xbf9149,0,-.924,0,.04,.325,.174)
  for(let i=0;i<12;i++)cord(broom,0xb3945d,[[0,-.76,0],[.146*sin(i*2.4),-1.095,.145*cos(i*2.4)]],.012)
 }
 p.userData.work=prop
}
function workLocal(p,i,t){
 const {torso,limbs,head,facePose}=p.rig
 const near=abs(dist-(i?18:6))<3.2
 const cycle=(t*.215+i)%1,reach=smooth(.07,.32,cycle)*(1-smooth(.63,.89,cycle)),pour=smooth(.26,.42,cycle)*(1-smooth(.56,.69,cycle))
 const age=clock-(p.userData.greet??-10),wave=smooth(0,.42,age)*(1-smooth(1.6,2.5,age))
 const sweep=sin(t*2.56)*(1-wave)
 p.pose(0,0,t)
 p.rotation.y=i?-.75+.24*sweep:-.76+.23*reach
 torso.rotation.set(i?.21+.057*cos(t*5.12):.07+.096*reach,i?.24*sweep:.13*reach,.032*sin(t))
 head.rotation.set(near?-.065:.23,near?.29*sin(t*.61):i?.17*sweep:.1,-.046*reach)
 head.rotation.x+=wave*(.15+.13*sin(age*6))
 head.rotation.y*=1-wave
 if(near)facePose(zeros,smooth(.85,1,cos(t*1.62))**4,.12,0,.3,0,.1)
 limbs.forEach(({arm,elbow,s,hand})=>{
  arm.rotation.set(i?-.37+.13*s*sweep:s<0?-.24-.57*reach:-.27,-s*(i?.42:.12),s*.146+(i?.27*sweep:0))
  elbow.rotation.x=i?-.7-s*.26:s<0?-1.12+.12*reach:-.95
  if(s>0){arm.rotation.x-=.64*wave;elbow.rotation.x-=wave*(.88+.17*sin(age*8));arm.rotation.z+=.41*wave}
  hand(.055+.51*wave,0,0,false)
 })
 const prop=p.userData.work
 prop.rotation.set(i?.92:1.27+.49*reach+.84*pour,i?.22*sweep:0,i?-.43*sweep:0)
}
function setupCamp(site,i){
 const p=party[0]
 p.visible=true;p.getObjectByName('Harness').visible=p.getObjectByName('Pack').visible=false
 const wrist=p.getObjectByName('WristR')
 const hammer=joint(wrist,'Peg hammer',.015,-.11,.034)
 hammer.rotation.x=-1.56
 cyl(hammer,0x91552c,0,.09,0,.022,.37)
 cyl(hammer,0x384351,0,.246,0,.052,.19).rotation.z=pi/2
 hammer.visible=i===3
 expedition.build={site,i,t:0,hammer,hit:-1}
 site.pieces[i].visible=true
 crunch()
}
function restBuilder(){
 if(!expedition?.build)return
 const p=party[0]
 expedition.build.hammer.removeFromParent()
 p.visible=false;p.getObjectByName('Harness').visible=p.getObjectByName('Pack').visible=true
 p.rig.limbs.forEach(({arm,elbow})=>{arm.rotation.set(0,0,0);elbow.rotation.set(0,0,0)})
 expedition.build=null
}
function reachHand(actor,limb,target){
 const {arm,elbow,s,hand}=limb
 const dir=actor.rig.torso.worldToLocal(target.clone()).sub(arm.position)
 const len=clamp(dir.length(),.15,.66)
 dir.normalize()
 const side=new V(s,-.8,.06)
 side.addScaledVector(dir,-side.dot(dir)).normalize()
 const upper=.317,lower=.351
 const proj=(len*len+upper*upper-lower*lower)/(2*len)
 const bend=dir.clone().multiplyScalar(proj).addScaledVector(side,Math.sqrt(max(0,upper*upper-proj*proj)))
 const axis=new V(0,-1,0)
 arm.quaternion.setFromUnitVectors(axis,bend.clone().normalize())
 elbow.quaternion.setFromUnitVectors(axis,dir.multiplyScalar(len).sub(bend).normalize().applyQuaternion(arm.quaternion.clone().invert()))
 hand(.12,0,0,false)
}
function pitchFrame(dt){
 const b=expedition.build
 if(!b)return
 b.t+=dt
 const {site,i}=b,p=party[0],base=site.t.position,part=site.pieces[i]
 p.visible=true
 const u=clamp(b.t/(i===3?3.4:2.95),0,1),f=smooth(.07,.89,u)
 const drive=i===3?Math.pow(.5+.5*cos(6*pi*u),2):0
 const x=i===3?1.39:i===0?-1+2*f:i===1?.3:.98-1.96*f
 const lift=i===1?.78*f:i===2?.85*sin(pi*f):0
 const z=i===3?1.83:1.59
 p.position.copy(base).add(new V(x,0,z));p.rotation.y=pi
 p.pose(0,0,clock)
 const {torso,head,limbs}=p.rig
 p.rig.base.position.y=.49+.4*smooth(0,.58,lift)
 torso.rotation.x=.83-.58*smooth(0,.6,lift)-.17*drive
 head.rotation.x=-.16+.11*sin(pi*f)
 for(const limb of limbs){
  const {thigh,shin,foot,s}=limb
  let kneel=1-smooth(0,.58,lift)
  thigh.rotation.x=(s>0?-1.51:-.22)*kneel-.14
  shin.rotation.x=(s>0?1.33:2.14)*kneel+.26
  foot.rotation.x=-.42*kneel
  let goal=new V(x-s*.18,.14+lift,1.11)
  if(i===1)goal.set(-s*.156,.18+1.24*f,.99)
  if(i===3)goal.set(s<0?1.6:1.4,.22+(s<0?.46*drive:0),1.43)
  reachHand(p,limb,goal.add(base))
 }
 if(i===0){part.scale.x=.04+.96*f;part.position.x=-1.145*(1-part.scale.x)}
 if(i===1)part.scale.y=.06+.94*f
 if(i===2){part.scale.x=.04+.96*f;part.position.x=1.09*(1-part.scale.x);part.scale.y=.24+.76*smooth(0,.38,f)}
 if(i===3){
  b.hammer.rotation.x=-.44-drive
  const strike=Math.floor(u*3+.51)
  if(strike>b.hit){b.hit=strike;if(strike){crunch();note(285,.14,.14)}}
  part.scale.y=.47+.53*f;site.l.intensity=smooth(.65,1,u)*3.3
 }
 const portrait=innerWidth<innerHeight
 cam.fov=portrait?68:i===3?39:44
 cam.updateProjectionMatrix()
 const pos=i===3?new V(3.52,1.16,1.38):new V(3.18-.54*f,1.42+.72*f,3.62)
 if(portrait)pos.multiplyScalar(1.34)
 cam.position.copy(pos.add(base))
 cam.lookAt(base.clone().add(i===3?new V(1.55,.47,1.49):new V(x*.47,.49+lift*.39,.82)))
 lamp.position.copy(cam.position);lamp.target.position.copy(p.position);lamp.intensity=22
 $('use').hidden=true
 $('hint').textContent=['Arjun unrolls the groundsheet…','Bending the poles into place…','Pulling the flysheet over the frame…','Driving in the stakes…'][i]
 if(u===1){
  part.position.set(0,0,0);part.scale.setScalar(1);restBuilder()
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
 const amount=eventNow.task==='jaubari'?smooth(0,12,dist):1
 snow.strokeStyle='rgba(190,220,241,.33)';snow.lineWidth=.92
 snow.beginPath()
 for(let i=0;i<430*amount;i++){
  let [a,b,r]=particles[i],l=(4+14*r)*h/730
  let x=(a+t*.21+.059*gust)%1*w,y=(b+t*(.61+.53*r))%1*h
  snow.moveTo(x,y);snow.lineTo(x+l*(.24+.59*gust),y+l)
 }
 snow.stroke()
 if(ac&&wind&&save.sound)wind.setTargetAtTime(.09+amount*(.15+gust*.18),ac.currentTime,.3)
 if(ac&&expedition.rain)expedition.rain.setTargetAtTime(amount*(.058+.039*gust),ac.currentTime,.2)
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
  scene.fog.density+=.009
  $('world').style.filter='saturate(.84) brightness(.91)'
 }
 if(e.task==='panda'||e.task==='wood'){
  const root=trailGroup('Red panda',10,-1.5)
  const animal=animalModel(root,'panda')
  animal.rotation.y=1.11;animal.position.y=1.61
  cord(root,0x493122,[[-1,0,0],[-.76,1.49,0],[.02,1.57,0],[.79,1.53,-.15]],.084)
  v.animals.push(animal)
 }
 if(e.task==='tonglu'||e.task==='jaubari'||e.task==='wheel'||e.task==='tea'){
  const d=e.task==='tea'?14:11
  v.wild={d,root:trailGroup('Wildlife',d,0),legs:[]}
  if(e.task==='jaubari'||e.task==='wheel')muntjac(v.wild)
  else pheasant(v.wild)
 }
}
function pheasant(o){
 o.name='Blood pheasant'
 let p=o.root
 const grey=0x798783
 oval(p,grey,0,.221,0,.088,.108,.176)
 oval(p,0x9e3630,0,.21,.075,.07,.086,.111)
 for(let s of [-1,1]){
  oval(p,0x4d665d,s*.066,.245,-.027,.046,.085,.158)
  for(let j=0;j<7;j++)oval(p,0x97a48a,s*.106,.242+.032*cos(j),.043-.019*j,.009,.027,.053).rotation.x=.36
  for(let j=0;j<4;j++)oval(p,j%2?grey:0x444e50,s*.013*j,.279,-.207,.019,.018,.187).rotation.x=.29
  let l=joint(p,'Leg',s*.037,.172,0);o.legs.push(l)
  cyl(l,0xa13819,0,-.08,0,.008,.16)
  oval(l,0x993427,0,-.154,.016,.017,.011,.039)
 }
 o.head=joint(p,'Head',0,.291,.116)
 oval(o.head,grey,0,.035,0,.061,.079,.063)
 oval(o.head,0xb92d18,0,.057,.039,.055,.04,.039)
 for(let s of [-1,1])oval(o.head,0x0b1011,s*.046,.064,.058,.01,.01,.01)
 oval(o.head,0x24272a,0,.042,.072,.019,.018,.042)
 for(let i=-2;i<=2;i++)oval(o.head,0x969794,i*.013,.111,-.032,.009,.022,.078).rotation.x=.36
 p.scale.setScalar(1.21)
}
function muntjac(o){
 o.name='Barking deer'
 const p=o.root,fur=0x9f542a
 oval(p,fur,0,.513,0,.161,.176,.39)
 oval(p,0xad6135,0,.536,-.255,.164,.203,.194)
 oval(p,0xe4ba84,0,.506,-.382,.073,.096,.085)
 oval(p,fur,0,.658,.281,.108,.208,.118).rotation.x=.54
 o.head=joint(p,'Head',0,.791,.374)
 oval(o.head,fur,0,.012,.043,.094,.118,.121)
 oval(o.head,0xb4714b,0,-.041,.138,.065,.067,.116)
 oval(o.head,0x231e1c,0,-.036,.232,.05,.037,.039)
 for(let s of [-1,1]){
  oval(o.head,0x211c19,.081*s,.031,.092,.018,.023,.021)
  oval(o.head,fur,.112*s,.131,-.01,.046,.104,.033).rotation.z=-.65*s
  oval(o.head,0xd39778,.112*s,.131,.007,.031,.076,.017).rotation.z=-.65*s
  cord(o.head,0x392922,[[s*.066,.104,.08],[s*.032,.046,.133],[s*.029,-.012,.17]],.009)
  for(let k of [-1,1]){
   const l=joint(p,'Leg',s*.094,.522,k*.229);o.legs.push(l)
   oval(l,fur,0,-.096,0,.048,.17,.063)
   cyl(l,0x79452c,0,-.332,0,.022,.301,.032)
   oval(l,0x271f1a,0,-.489,.014,.031,.038,.052)
  }
 }
}
function wildlifeFrame(o,dt){
 if(!o)return
 if(dist>=o.d-6&&!o.start){o.start=clock;message(o.name+'  ·  On the trail')}
 let age=o.start?clock-o.start:0,u=smooth(.5,4.45,age)
 const x=course(o.d)-1.86+3.94*u
 o.root.position.set(x,height(x,o.d)+.01,-o.d)
 o.root.rotation.y=1.27+.3*u
 const stride=sin(pi*u)
 o.head.rotation.set(.2+.49*(1-stride)*sin(clock*2.3),-.77*(1-stride),0)
 o.legs.forEach((l,i)=>l.rotation.x=.46*stride*sin(u*(o.legs.length===2?72:32)+[0,pi,pi,0][i]))
 o.root.position.y+=.032*stride*abs(sin(u*32))
}
