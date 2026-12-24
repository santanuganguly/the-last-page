let cutKey='',take=null,gate=0,markers=[]
function direct(X,d,y){
 const partner=[story[pc-1],story[pc+1]].find(e=>e?.ch===eventNow.ch&&typeof e.who==='number'&&e.who!==focus&&!e.test)?.who??(focus===0?1:0)
 const age=performanceLine?cueTime(performanceLine):clock-shotAt
 const duration=performanceLine?.length||0
 const portrait=innerWidth<innerHeight
 const opener=previewing||story[pc-1]?.style!=='cast'||duration>4.4
 const wide=opener&&age<min(1.94,duration*.42)
 const reaction=!wide&&duration>6&&age>duration*.58&&age<duration*.58+1.33
 const subject=reaction?partner:focus,other=reaction?focus:partner
 const s=subject<other?1:-1
 const sit=eventNow.ch>=4&&eventNow.ch<=6&&eventNow.task!=='loop'&&(eventNow.ch>4||pc>story.findIndex(e=>e.task==='loop'))
 const gap=portrait?.54:.82
 for(const id of [subject,other]){
  const sign=id===subject?s:-s
  positionActor(id,X-sign*gap,d,sign*(wide?1.05:1.15),0,0,sit)
  if(party[id].userData?.setAction)party[id].userData.setAction(sit?'sit':id===focus?'talk':'listen')
  perform(party[id],id,id===focus,sign,clock)
 }
 const center=X-s*gap,h=party[subject].position.y+party[subject].scale.y*(sit?1.18:1.6)
 const drift=smooth(0,max(1,duration),age)
 if(wide){
  cam.position.set(X+s*(.55-.35*drift),y+(sit?1.23:1.62),-d+(portrait?3.36:3.12)-.49*drift)
  cam.lookAt(X,y+(sit?.87:1.04),-d)
  cam.fov=portrait?53:41
 }else{
  const tight=reaction||sit||pc%3!==0
  const distance=(tight?1.25:1.72)-.115*drift
  cam.position.set(center+s*distance*.84,h+.03+.025*sin(clock*.8),-d+distance*.55)
  cam.lookAt(center+s*(portrait?.045:.122),h-(tight?.076:.135),-d+.035)
  cam.fov=portrait?44:tight?31:36
 }
 scenery.style.filter=wide?"blur(1px)":"blur(4px)"
 cutKey=[subject,other,wide,reaction,sit,pc%3].join('-')
 cam.updateProjectionMatrix();panorama()
}
function grove(){
 const group=joint(decoration,'Singalila bamboo grove')
 // Real textured bamboo clusters (Objaverse + 0 A.D.) flanking the misty forest trail
 const clumpsA=[],clumpsB=[]
 let state=357
 const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 for(let side of [-1,1])for(let i=0;i<34;i++){
  let z=i*.92-2,X=course(z)+side*(2.05+rand()*2.8)
  let y=height(X,z)-.18
  const h=5.5+rand()*4.5
  const entry={x:X,y,z:-z,sx:h*.9,sy:h,sz:h*.9,rotY:rand()*6.28}
  if(i%3===0)clumpsB.push(entry)
  else clumpsA.push(entry)
 }
 M3D.scatterInstanced(group,'models/env/bamboo_ob.glb',clumpsA,{foliage:true,nature:true,sink:.06})
 M3D.scatterInstanced(group,'models/env/bamboo_0ad.glb',clumpsB,{foliage:true,nature:true,sink:.06})
 gate=0;markers=[]
 for(const [i,z] of [6,13,20].entries()){
  const side=[-1,1,-1][i],X=course(z)+side*1.42
  let post=joint(group,'Blaze',X,height(X,z),-z)
  cyl(post,0x392c1f,0,.77,0,.055,1.7)
  let tag=block3(post,new T.MeshBasicMaterial({color:0xffb534}),0,1.34,0,.27,.33,.12)
  block3(post,0x392d25,0,1.34,.07,.058,.19,.02)
  markers.push({z,side,tag})
 }
 scene.fog.density=.052
}
function findBlaze(){
 let m=markers[gate]
 if(!m||dist<m.z-2.4)return
 dist=min(dist,m.z-.89)
 const ok=(x-course(dist))*m.side>.34
 if(ok){
  m.tag.material.color.setHex(0x73f9c0);gate++;chime()
  message(gate===3?'The ridge opens up ahead.':'Trail mark  '+gate+' / 3')
 }else message('Step '+(m.side<0?'left  ·  A':'right  ·  D')+' toward the amber mark')
}
function interlude(e){
 visual='activity';if(!prepare(e.task==='tea'?4:15))return
 const kind=e.task,tea=kind==='tea',fire=kind==='fire',fall=kind==='fall'
 const d=fall?5:tea?10:9.08,X=course(d),y=height(X,d)
 const root=joint(decoration,'Close detail',X,y+.84,-d)
 const light=new T.PointLight(0xffbd78,tea?3:1.5,4)
 light.position.set(-.51,.86,.63);root.add(light)
 const wood=new T.MeshStandardMaterial({map:plank,color:0x966744})
 const obj=take={kind,t:0,score:0,level:0,done:false,root,light,d,X,y,parts:[]}
 $('speaker').textContent=e.who;$('words').textContent=e.line
 if(fall){
  positionActor(1,X,d,2.8)
  positionActor(3,X+1.13,d+.49,-.78)
  return
 }
 if(!fire)for(let i=-4;i<=4;i++)block3(root,wood,0,-.061,i*.196,3,.115,.191)
 if(tea){
  obj.pour=joint(root,'Kettle',-.31,.44,0)
  const steel=0x506370
  cyl(obj.pour,steel,-.22,.015,0,.126,.21,.163)
  cyl(obj.pour,0x21252a,-.22,.131,0,.114,.035)
  cyl(obj.pour,0xab8043,-.22,.163,0,.034,.04)
  cord(obj.pour,0x18171a,[[-.36,.02,0],[-.44,.15,0],[-.32,.27,0],[-.17,.28,0],[-.08,.11,0]],.017)
  cord(obj.pour,steel,[[-.13,-.044,0],[-.046,.02,0],[0,.1,0]],.026)
  obj.jet=cyl(root,0xd98d49,0,.31,0,.008,.36)
  for(let i=0;i<3;i++){
   const cup=joint(root,'Enamel',.31*(i-1),0,0)
   cyl(cup,[0xc1482f,0x17534e,0xe0b151][i],0,.073,0,.093,.14,.075)
   put(cup,new T.TorusGeometry(.093,.006,8,32),0xfff1cf,0,.144,0).rotation.x=pi/2
   put(cup,new T.TorusGeometry(.043,.009,8,24),0xf0d9ad,.093,.075,0)
   obj.parts.push(cyl(cup,0x272323,0,.145,0,.088,.004))
  }
 }else if(fire){
  root.position.y=y+.07
  for(let i=0;i<10;i++)oval(root,0x5b5955,.43*cos(i*pi/5),.06,.43*sin(i*pi/5),.14,.114,.113)
  M3D.placeModel(root,'models/props/campfire.glb',{name:'CampfireLogs',x:0,y:.02,z:0,height:.52,prop:true,emissive:0xff4408,emissiveIntensity:.35})
  const emberMap=paint(96,128,c=>{
   const g=c.createRadialGradient(48,82,0,48,82,48)
   g.addColorStop(0,'#fffbec');g.addColorStop(.42,'#ffb85fb5');g.addColorStop(1,'#f0590700')
   c.fillStyle=g;c.fillRect(0,0,96,128)
  })
  for(let i=0;i<26;i++){
   let m=new T.SpriteMaterial({map:emberMap,color:i%3?0xff7c2c:0xffd787,transparent:true,opacity:.78,blending:T.AdditiveBlending,depthWrite:false})
   const p=new T.Sprite(m)
   p.position.set(.17*sin(13*i),0,.12*cos(i*7));root.add(p);obj.parts.push(p)
   if(!i)p.userData.ownMap=true
  }
  light.position.set(0,.54,.09)
 }else{
  cyl(root,0x303843,-.37,.126,0,.092,.96,.14).rotation.z=pi/2
  oval(root,0x4e3024,.22,.149,0,.157,.121,.123)
  oval(root,0x60422a,.28,.28,0,.124,.178,.121)
  block3(root,0x1d1d21,.397,.22,0,.05,.479,.241)
  for(let k=0;k<5;k++)cord(root,0xd5b483,[[.145,.17+.04*k,-.08],[.13,.18+.04*k,0],[.158,.17+.04*k,.09]],.006)
  for(let side of [-1,1])block3(root,wood,-.12,.135,side*.124,.72,.046,.032)
  for(let i=0;i<4;i++){
   let wrap=cyl(root,has(3)?0xeee9cc:0xad5151,-.32+.11*i,.135,0,.155,.124)
   wrap.rotation.z=pi/2+(i%2?-.1:.1);wrap.visible=false;obj.parts.push(wrap)
  }
 }
 obj.meter=document.createElement('div');obj.meter.className='skillbar'
 obj.meter.innerHTML='<i></i><b></b>'
 $('words').after(obj.meter)
 obj.button=btn('choices',tea?'Pour tea':fire?'Strike a spark':'Hold to wrap',kind==='wrap'?()=>{}:act)
 obj.caption=document.createElement('span');obj.caption.className='skillCaption'
 obj.caption.textContent=obj.button.textContent;obj.button.before(obj.caption)
 obj.button.classList.add('skillKey');obj.button.textContent='E'
 if(kind==='wrap'){
  obj.button.onpointerdown=e=>{e.preventDefault();obj.button.setPointerCapture(e.pointerId);obj.holding=true}
  obj.button.onpointerup=releaseWrap
  obj.button.onpointercancel=()=>{obj.holding=false;obj.level=0}
 }
}
function releaseWrap(){
 if(!take?.holding)return
 take.holding=false;act();take.level=0
}
function act(){
 const o=take
 if(!o||o.done||paused||o.flash>(o.kind==="tea"?0:.2)||o.kind==='fall')return
 const tea=o.kind==='tea',fire=o.kind==='fire'
 if(abs(o.level-o.target)>.14){
  $('words').textContent=tea?'Steady the kettle. Press E in the gold band.':fire?'Wait for the gold band to strike again.':'Too loose or too tight. Aim for the gold band.'
  note(130,.2,.1);return
 }

 if(o.kind==='wrap')o.parts[o.score].visible=true
 o.score++;o.flash=.57;chime()
 if(fire)o.caption.textContent='Feed the flame'
 o.done=o.score===(tea?3:4)
 $('words').textContent=o.done?(tea?'Three cups. Three warm hands.':fire?'The embers catch. Everyone moves closer.':'The splint holds. Meera squeezes your hand.'):o.score+' / '+(tea?3:4)+'   ·   '+(tea?'Next cup':fire?'Feed the embers':'Secure the next turn')
 if(o.done){
  o.caption.hidden=o.button.hidden=o.meter.hidden=true
  game.warm=min(100,game.warm+6);remember(eventNow.who+' · '+$('words').textContent)
  o.finish=o.t+(fire?3:1.65)
 }
}
function detailFrame(dt){
 const o=take
 if(!o)return
 o.t+=dt
 const {X,y,d,t,kind}=o
 const tea=kind==='tea',fire=kind==='fire'
 cam.fov=innerWidth<innerHeight?62:41
 cam.updateProjectionMatrix()
 if(kind==='fall'){
  const u=smooth(.55,1.35,t),p=party[1]
  p.pose(t*5,1-u,clock)
  p.position.y=y+.025-.53*u;p.position.x=X-.28*u
  p.rotation.z=.65*u;p.rig.torso.rotation.x=.38*u
  p.rig.limbs.forEach(({s,arm,thigh,shin})=>{arm.rotation.z=s*(.15+sin(pi*u)*1.45+.53*u);thigh.rotation.x=-u*(1.42+s*.36);shin.rotation.x=u*(.59+s*.45)})
  party[3].rig.torso.rotation.x=.47*u
  cam.position.set(X-1.2,y+1.65-.73*u,-d+3.42-.86*u)
  cam.lookAt(X,y+.98-.39*u,-d)
  if(t>1.1&&!o.hit){o.hit=true;crunch()}
  if(t>2.45){p.rotation.z=0;advance();return}
 }else{
  o.flash=max(0,(o.flash||0)-dt)
  o.target=tea?.72:fire?[.31,.64,.48,.75][min(3,o.score)]:[.55,.32,.68,.48][min(3,o.score)]
  o.level=kind==='wrap'?(o.holding?min(1,o.level+dt*.51):0):.5-.48*cos(t*2.24)
  o.meter.firstChild.style.left=(o.target-.14)*100+'%'
  o.meter.lastChild.style.left=o.level*100+'%'
  cam.position.set(X+.09*sin(t*.63),o.root.position.y+(fire?.95:.87),-d+(innerWidth<innerHeight?1.92:1.36))
  cam.lookAt(X,o.root.position.y+(fire?.23:tea?.17:.094),-d)
  if(tea){
   const pouring=o.flash>0,n=min(2,o.score-Number(pouring))
   const progress=1-o.flash/.57
   const tilt=smooth(0,.28,progress)*(1-smooth(.74,1,progress))
   const angle=o.pour.rotation.z=-.25-.76*tilt
   const center=(n-1)*.31
   o.pour.position.x+=(center+.1*sin(angle)-o.pour.position.x)*(1-Math.exp(-18*dt))
   const tip=o.pour.position.y+.1*cos(angle)
   o.jet.visible=tilt>.4
   o.jet.position.set(o.pour.position.x-.1*sin(angle),(tip+.145)/2,0)
   o.jet.scale.set(tilt,(tip-.145)/.36,tilt)
   if(pouring&&progress>.2)o.parts[n].material=surface(0xc37936)
   if(!pouring&&o.score)o.parts[o.score-1].material=surface(0xc37936)
  }
  if(fire){
   let strength=.25*o.score
   o.light.intensity=.2+strength*(3+.55*sin(t*18))
   o.parts.forEach((p,i)=>{
    let u=(i*.618+t*(.95+i%4*.16))%1
    p.position.y=.24+u*strength*(i>20?.93:.34)
    p.position.x=.17*sin(13*i)*(1-.75*u)+.04*sin(i+t*5)*u
    const f=strength*(1-u*.88)
    p.scale.set(i>20?.019*f:.23*f,i>20?.048*f:.56*f,1)
    p.material.rotation=.27*sin(i+t*5)
    p.material.opacity=strength*(1-u)*.85
   })
  }
  if(o.done&&t>o.finish){advance();return}
 }
 updateDetail()
 ren.render(scene,cam)
}
