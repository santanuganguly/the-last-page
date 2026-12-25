// Singalila scenery. Build each stand of trees in a single indexed buffer.
let lamp, lampOn, smoke, windows, flagCloth=[], shadowAtlas, pineNeedles, frost, lastStorm
let plank,earth
function paint(width,height,fn){
 let el=document.createElement('canvas');el.width=width;el.height=height
 fn(el.getContext('2d'))
 let map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;return map
}
function tuft(frosted){
 return paint(384,256,c=>{
 function twig(x,y,X,Y,w,style){
  c.strokeStyle=style;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()
 }
 c.lineCap='round'
 for(let j=0;j<28;j++){
  let t=j/28,l=(1-t)*120+32
  for(let side of [-1,1]){
   let x=192+6*sin(21*t),y=245-t*220,dx=side*l*(.62+.36*random()),dy=-30-32*random()
   twig(x,y,x+dx,y+dy,5,'#384135')
   let white=frosted&&random()<.44
   for(let k=0;k<36;k++){
    let q=k/37,xx=x+dx*q,yy=y+dy*q,tx=xx+side*(6+22*random()),ty=yy-(4+random()*27)*(k%2?1:-.4)
    twig(xx,yy,tx,ty,5+random()*4,white?'#819897':k%3?'#193c32':'#273d2d')
    for(let leaf=0;leaf<9;leaf++){
     let r=random(),u=xx+(tx-xx)*r,v=yy+(ty-yy)*r
     twig(u,v,u+side*random()*13,v-random()*14,1+random()*2,white?['#d8e6ec','#b4cbda','#f6ffff'][leaf%3]:['#395a43','#254b3a','#64794b','#3f6746'][leaf%4])
    }
   }
  }
 }
 })
}
function addForest(trees,snowfall){
 if(!trees.length)return
 // Replace alpha-cutout billboard tufts with real textured 3D conifer, cedar & birch GLBs
 const buckets=snowfall
  ?{'models/env/fir_winter.glb':[],'models/env/spruce.glb':[],'models/env/cedar.glb':[]}
  :{'models/env/fir_tree.glb':[],'models/env/pine_tall.glb':[],'models/env/pine_aleppo.glb':[],'models/env/cedar.glb':[],'models/env/birch.glb':[],'models/env/fir_sapling.glb':[]}
 const identity=trailIdentity(at,eventNow?.task)
 const keys=Object.keys(buckets)
 for(let [i,o] of trees.entries()){
  let {x:X,d,s}=o,y=height(X,d)-.28
  if(siteClear(X,d,Math.min(2.8,s*.25)))continue
  const variant=(i*7+Math.floor(abs(X*3+d)))%keys.length
  const k=!snowfall&&identity.forest==='dense'&&i%3===0?'models/env/cedar.glb':!snowfall&&identity.forest==='pasture'&&i%3===0?'models/env/fir_sapling.glb':keys[variant]
  const h=max(3.6,s*(k.includes('sapling')?.72:k.includes('cedar')?.96:k.includes('birch')?.84:1.05))
  trailPhysics.add(circleCollider(X,-d,max(.17,min(.48,h*.045)),scene))
  buckets[k].push({x:X,y,z:-d,sx:h*(.92+random()*.18),sy:h,sz:h*(.92+random()*.18),rotY:random()*6.28})
 }
 for(const [url,list] of Object.entries(buckets)){
  if(list.length)M3D.scatterInstanced(scene,url,list,{foliage:true,nature:true,canopy:true,sink:.04,tint:snowfall&&url.includes('cedar')?0xb7c9db:snowfall&&url.includes('spruce')?0xc8d9ea:null})
 }
}
function floorCover(){
 const ferns=[],bushes=[],stones=[]
 for(let i=0;i<Math.round((software?180:360)*trailIdentity(at,eventNow?.task).cover);i++){
  let d=random()*(mission.length+12),X=course(d)+(random()<.5?-1:1)*(2.25+random()*5.8)
  if(at===4&&X>1.5&&d>5&&d<24||siteClear(X,d,.35))continue
  if(at>7&&random()<.55)continue
  let y=height(X,d)-.03
  const r=random()
  if(r<.42)ferns.push({x:X,y,z:-d,scale:.17+.15*random(),rotY:random()*6.28})
  else if(r<.72)bushes.push({x:X,y,z:-d,scale:.42+.48*random(),rotY:random()*6.28})
  else stones.push({x:X,y:y-.02,z:-d,scale:.15+.28*random(),rotY:random()*6.28})
 }
 const tint=greenTrail()?0x9eb878:0x9fb0ba
 M3D.scatterInstanced(scene,'models/env/fern_0ad.glb',ferns,{foliage:true,tint,castShadow:false})
 M3D.scatterInstanced(scene,'models/env/bush_0ad.glb',bushes,{foliage:true,tint:greenTrail()?0x8da66e:0xa8bac7,castShadow:true})
 M3D.scatterInstanced(scene,'models/env/rock_gray.glb',stones,{nature:true,tint:greenTrail()?0x8b8e80:0xc5d2de,castShadow:false})
}
let terrainMaterials
function applyTerrainQuality(){
 if(terrainMaterials)terrainMaterials.mesh.material=renderQuality()===0?terrainMaterials.low:terrainMaterials.full
}
function groundShader(plane){
 if(terrainMaterials){terrainMaterials.low.dispose();terrainMaterials.full.dispose();terrainMaterials=null}
 if(shadowAtlas)shadowAtlas.dispose()
 shadowAtlas=paint(512,1024,c=>{
  c.fillStyle='white';c.fillRect(0,0,512,1024);c.scale(512/50,1024/110);c.translate(25,65)
  for(let o of objects){
   let {x:X,d,s}=o
   c.save();c.translate(X,-d);c.rotate(.47)
   c.fillStyle='#5f748855';c.beginPath();c.ellipse(0,0,s*(o.n===4?.85:.24),s*(o.n===4?.78:.24),0,0,7);c.fill()
   c.restore()
  }
 })
 shadowAtlas.colorSpace=T.NoColorSpace
 let m=new T.MeshStandardMaterial({map:snowMap,roughness:.98,metalness:0,normalMap:bump,normalScale:new T.Vector2(1.45,1.45),vertexColors:true})
 const pasture=eventNow?.task==='jaubari'
 let earthAmount=greenTrail()?.62:pasture?.42:.04
 m.onBeforeCompile=shader=>{
  shader.uniforms.trailWetness=trailWetness;shader.uniforms.route={value:at};shader.uniforms.earthTex={value:earth};shader.uniforms.shadowsTex={value:shadowAtlas};shader.uniforms.earthAmount={value:earthAmount};shader.uniforms.pasture={value:pasture?1:0}
  shader.fragmentShader='uniform sampler2D earthTex,shadowsTex;uniform float trailWetness,earthAmount,route,pasture;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 v=vMapUv*3.;
   vec3 peat=texture2D(earthTex,vMapUv*1.18).rgb;
   float a=texture2D(earthTex,vMapUv*.32).r;
   // Metre-based coverage follows the winding footpath, with irregular thaw edges.
   float centre=2.7*sin(v.y*.129+route)+1.15*sin(v.y*.23);
   float side=abs(v.x-centre);
   float grain=texture2D(earthTex,vMapUv*7.7).g;
   float drift=texture2D(earthTex,vMapUv*.67+vec2(.31,.17)).g;
   float edge=1.04+.11*sin(v.y*.79)+.08*sin(v.y*2.13)+.24*(a-.45)+.13*(grain-.5);
   float shoulder=smoothstep(edge-.22,edge+.45,side);
   float fleck=smoothstep(.52,.71,grain*.64+a*.5);
   float settled=clamp(shoulder*.94+(1.-shoulder)*fleck*.28,0.,1.);
   if(earthAmount>.5)settled=clamp(settled*.72+smoothstep(.56,.78,drift*.7+a*.45)*.38,0.,1.);
   vec3 ice=vec3(.86,.90,.94)*(.90+.14*grain+.08*drift);
   vec3 soil=max(peat,vec3(.22,.20,.17))*vec3(.86,.80,.72)*(.82+.32*grain);
   float grit=(1.-smoothstep(.0,.52,abs(side-edge)))*(1.-fleck);
   vec3 dirty=mix(ice,vec3(.32,.30,.27),grit*.46);
   // The border trail is an open pasture, not an uninterrupted snowfield.
   vec3 meadow=mix(soil,peat*vec3(.66,.92,.48)+vec3(.07,.12,.025),shoulder);
   diffuseColor.rgb=mix(mix(soil,dirty,settled),meadow,pasture)*max(diffuseColor.rgb,vec3(.74,.74,.74));
   float shade=texture2D(shadowsTex,(v+vec2(25.,45.))/vec2(50.,110.)).r;
   diffuseColor.rgb*=mix(vec3(.62,.69,.78),vec3(1.),shade);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.67,.72),trailWetness);
  `).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.42,trailWetness*.7);')
 }
 // Low trades ground shader complexity (normal map and multiple samples)
 // for crisp screen-space resolution. Character materials are unchanged.
 // Keep the path and shoulder contrast in Low, using only two texture
 // reads, no normal map, shadow atlas, or multi-frequency noise.
 const low=new T.MeshLambertMaterial({map:snowMap,vertexColors:true,color:0xffffff})
 low.onBeforeCompile=shader=>{
  shader.uniforms.trailWetness=trailWetness
  shader.uniforms.earthTex={value:earth}
  shader.uniforms.route={value:at}
  shader.uniforms.green={value:greenTrail()?1:0}
  shader.uniforms.pasture={value:pasture?1:0}
  shader.fragmentShader='uniform sampler2D earthTex;uniform float trailWetness,route,green,pasture;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 v=vMapUv*3.;
   vec3 peat=texture2D(earthTex,vMapUv*1.18).rgb;
   float centre=2.7*sin(v.y*.129+route)+1.15*sin(v.y*.23);
   float side=abs(v.x-centre);
   float edge=1.10+.22*(peat.g-.48)+.16*sin(v.y*.41+v.x*.63)+.08*sin(v.y*1.91+v.x*.79);
   float shoulder=smoothstep(edge-.24,edge+.68,side);
   vec3 soil=max(peat,vec3(.18,.15,.11))*vec3(.86,.80,.72);
   vec3 meadow=mix(soil,peat*vec3(.66,.92,.48)+vec3(.07,.12,.025),shoulder);
   vec3 frost=mix(soil,diffuseColor.rgb,shoulder*(1.-green*.58));
   diffuseColor.rgb=mix(frost,meadow,pasture);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.67,.72),trailWetness);
  `)
 }
 const floorMesh=mesh(plane,m,0,0,0)
 terrainMaterials={mesh:floorMesh,low,full:m};applyTerrainQuality()
 floorMesh.receiveShadow=true;floorMesh.castShadow=false
}
function lodges(){
 let unit=new T.BoxGeometry(),timber=new T.MeshLambertMaterial({map:plank}),plain=new T.MeshLambertMaterial(),lit=new T.MeshBasicMaterial()
 let sets=new Map([[timber,[]],[plain,[]],[lit,[]]])
 let origin=new T.Group()
 function box(x,y,z,w,h,d,color,mat=timber,angle=0,tilt=0,turn=0){
  let dummy=new T.Object3D()
  dummy.position.set(x,y,z);dummy.rotation.set(tilt,turn,angle,"YXZ");dummy.scale.set(w,h,d);dummy.updateMatrix()
  origin.updateMatrix()
  sets.get(mat).push([dummy.matrix.premultiply(origin.matrix),new T.Color(color)])
 }
 if(at===4){
  // Real textured Himalayan timber mountain lodge replacing primitive boxes
  const lodge=houseSite('ManebhanjanLodge')
  if(lodge)M3D.placeModel(scene,'models/env/house_wood_ob.glb',{
   groundFoundation:true,name:lodge.name,x:lodge.x,y:lodge.y+.035,z:-lodge.d,height:lodge.h,rotY:lodge.angle,sink:0
  })
  // Removed the unoccupied bench beside the lodge.
  M3D.placeModel(scene,'models/props/barrel.glb',{x:4.4,y:height(4.4,9.2),z:-9.2,height:.88,prop:true})
  M3D.placeModel(scene,'models/props/crate.glb',{x:5.1,y:height(5.1,9.0),z:-9.0,height:.55,rotY:.3,prop:true})
  M3D.placeModel(scene,'models/props/lantern.glb',{x:5.1,y:height(5.1,9.0)+.55,z:-9.0,height:.32,rotY:1.1,prop:true,emissive:0xffa838,emissiveIntensity:.55})
  let fillLight=new T.PointLight(0xffac59,15,11,1.5)
  fillLight.position.set(3.8,3.6,-9.4);scene.add(fillLight)
  smoke=new V(6.6,7.5,-13.0)
 }
 origin.position.set(0,0,0);origin.rotation.y=0
 let end=mission.length
 const fenceList=[]
 for(let d=1;d<end-3;d+=2.45){
  if(at===6||at===14)continue
  if(d%23>14)continue
  let a=course(d)-2.89,b=course(d+2.45)-2.89,h=height(a,d),h2=height(b,d+2.45)
  let turn=Math.atan2(b-a,-2.45)+pi/2
  fenceList.push({x:(a+b)/2,y:min(h,h2)-.05,z:-d-1.225,sx:1.42,sy:1.05,sz:1.05,rotY:turn})
 }
 if(fenceList.length)M3D.scatterInstanced(scene,'models/props/fence.glb',fenceList,{prop:true,sink:.06})
 let d=at===4?5:at>=11?33:at===6?53:at===8?33:7,X=course(d)+(at===4?-2.45:2.4),y=height(X,d)
 trailPhysics.add(circleCollider(X,-d,.13,scene))
 box(X,y+.81,-d,.14,2.44,.155,0x735137)
 box(X,y+1.68,-d,1.84,.52,.11,0x402d1f);box(X,y+1.96,-d,1.87,.063,.17,0xf2f8ff,plain)
 let label=paint(640,160,c=>{
 c.fillStyle='#251913';c.fillRect(0,0,640,160);c.strokeStyle=c.fillStyle='#ffedba';c.lineWidth=3;c.strokeRect(10,10,620,140);c.font='84px Bold';c.textAlign='center';c.fillText('SANDAKPHU',275,109)
 c.lineWidth=13;c.beginPath();c.moveTo(501,82);c.lineTo(588,82);c.moveTo(555,50);c.lineTo(590,82);c.lineTo(555,114);c.stroke()
 })
 label.anisotropy=4;let sign=mesh(new T.PlaneGeometry(1.76,.46),new T.MeshBasicMaterial({map:label}),X,y+1.68,d-.101)
 sign.userData.ownMap=true
 for(let [mat,list] of sets){
 if(!list.length)continue
 let batch=new T.InstancedMesh(unit,mat,list.length)
 list.forEach(([matrix,color],i)=>{batch.setMatrixAt(i,matrix);batch.setColorAt(i,color)})
 scene.add(batch)
 }
}
function lampUI(){
 $('headlamp').innerHTML='<svg viewBox="0 0 24 24"><path d="M11 5h4q6 1 6 7t-6 7h-4ZM4 6l4 2m-6 4h6m-4 6 4-2"/></svg>'
 $('headlamp').classList.toggle('lit',lampOn)
 $('headlamp').title='Toggle headlamp (F)'
}
function toggleLamp(){lampOn=!lampOn;lampUI();note(890,.08,.055)}
$('headlamp').onclick=toggleLamp
function drawLight(flash){
 lamp.position.copy(cam.position);lamp.position.y+=.14
 lamp.target.position.set(0,-.336,-1).applyQuaternion(cam.quaternion).add(lamp.position)
 lamp.intensity=lampOn?48:0
 if(typeof sunLight!=='undefined'&&sunLight)M3D.updateSunTarget(sunLight,cam.position,sunDir)
 const gust=expedition?.airClimate?.wind??.25
 for(let [j,o] of flagCloth.entries())o.rotation.x=-.26+(.13+.29*gust)*sin(elapsed*4+j*.64)+.08*gust*sin(elapsed*10+j)
}
function panorama(){
 $('vista').hidden=true
}
// Morning at the ridge guesthouse
let room,eye,flame,stars,lastRoomFrame=-1000,pointerX=0,pointerY=0
addEventListener('pointermove',e=>{
 pointerX=e.clientX/innerWidth-.5;pointerY=e.clientY/innerHeight-.5
})
let peaks,memory
function buildRoom(){
 room=new T.Scene();room.background=new T.Color(0x426d97);eye=new T.PerspectiveCamera(52,innerWidth/innerHeight,.02,70)
 const make=(geo,mat,x,y,z)=>{
  let m=new T.Mesh(geo,mat);m.position.set(x,y,z);room.add(m);return m
 }
 let cache=new Map()
 function mat(c){
  if(typeof c!=='string')return c
  if(!cache.has(c))cache.set(c,c.startsWith('w')?new T.MeshStandardMaterial({map:plank,color:'#'+c.slice(1)}):new T.MeshStandardMaterial({color:c,roughness:.55}))
  return cache.get(c)
 }
 const block=(x,y,z,w,h,d,c)=>make(new T.BoxGeometry(w,h,d),mat(c),x,y,z)
 const sheet=(x,y,z,w,h,map)=>make(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z)
 const cylinder=(x,y,z,r,R,h,c)=>make(new T.CylinderGeometry(r,R,h,40),mat(c),x,y,z)
 const ring=(x,y,z,r,t,c)=>make(new T.TorusGeometry(r,t,12,40),mat(c),x,y,z)
 const rust='wbd8154',dark='w593a29',frame='w92532d',metal='#252c30',brass='#ba8446'
 let broad=plank.clone();broad.repeat.set(1.5,1.5);broad.needsUpdate=true
 block(-2.57,1.35,0,4.56,4.1,.16,new T.MeshStandardMaterial({map:broad,color:0xce995f}))
 for(let i=0;i<12;i++)block(-2.54,i*.32-.01,.088,4.5,.013,.026,dark)
 block(-1.93,1.41,.09,.19,3.5,.17,frame)
 block(1.2,.38,0,3,1.28,.17,frame)
 block(1.2,3.34,0,3,1.58,.17,frame)
 block(3.36,1.43,0,2.42,4,.17,dark)
 for(let X of [-.3,2.17]){
  block(X,1.84,0,.162,3.54,.3,rust)
  block(X+.03,1.86,.15,.063,3.5,.058,frame)
 }
 block(.93,1.065,.045,2.64,.118,.34,frame)
 block(.93,1.007,.15,2.87,.082,.43,rust)
 block(.93,2.49,0,2.74,.2,.25,frame)
 block(.93,2.39,.04,2.67,.06,.26,rust)
 block(1.63,1.76,-.023,.056,1.38,.11,frame)
 block(.94,2.18,-.046,2.44,.04,.068,frame)
 sheet(5.56,1.83,-16,29.4,12.66,peaks)
 // strung prayer flags on the far side of the window
 let A=new V(-1,2.36,-.65)
 for(let j=0;j<18;j++){
  let B=new V(-1+.23*(j+1),2.36+.23*((j+1)/18)-.38*sin((j+1)/18*pi),-.65)
  let q=make(new T.CylinderGeometry(.005,.005,A.distanceTo(B),6),mat('#433728'),0,0,0)
  q.position.lerpVectors(A,B,.5);q.quaternion.setFromUnitVectors(new V(0,1,0),B.clone().sub(A).normalize())
  let f=block(q.position.x,q.position.y-.115,-.66,.202,.236,.006,['#2566a4','#ffeddb','#dd3a19','#34845b','#f7bd29'][j%5])
  f.rotation.set(-.15-.43*random(),.33*random(),.24*cos(j*.27))
  A=B
 }
 // Worn pine counter
 for(let i=0;i<5;i++)block(0,.77,.22+i*.224,6,.105,.221,i%2?'wbd8e64':'wc59568')
 block(0,.65,1.067,5,.18,.12,dark)
 const halo=paint(192,192,c=>{
  let g=c.createRadialGradient(96,96,0,96,96,96)
  g.addColorStop(0,'#fff');g.addColorStop(.18,'#fffd');g.addColorStop(.5,'#fff4');g.addColorStop(1,'#fff0')
  c.fillStyle=g;c.fillRect(0,0,192,192)
 })
 function shadow(x,z,w,d){
  let plane=sheet(x,.824,z,w,d,halo);plane.material.transparent=true;plane.material.color.set(0x080503);plane.material.opacity=.94;plane.rotation.x=-pi/2
 }
 // Kerosene lantern
 let X=.075,Z=.58
 shadow(X,Z,.68,.5)
 cylinder(X,.886,Z,.138,.171,.125,metal);cylinder(X,.958,Z,.123,.148,.03,brass)
 cylinder(X,1.106,Z,.089,.1,.268,new T.MeshBasicMaterial({color:0xffe796}))
 cylinder(X,1.262,Z,.095,.162,.081,metal);cylinder(X,1.34,Z,.067,.091,.099,metal);cylinder(X,1.407,Z,.047,.114,.045,metal)
 for(let s of [-1,1])cylinder(X+s*.138,1.12,Z,.014,.014,.369,metal)
 ring(X,1.302,Z,.173,.008,brass)
 ring(X,1.426,Z,.042,.009,metal)
 let glow=new T.Sprite(new T.SpriteMaterial({map:halo,color:0xff8128,blending:T.AdditiveBlending,opacity:.74,depthWrite:false}))
 glow.position.set(X,1.12,Z+.16);glow.scale.set(.88,.88,1);room.add(glow)
 flame=new T.PointLight(0xff9437,2,3.9,1.82);flame.position.set(X-.1,1.16,Z+.1);room.add(flame)
 // Enamel cup with tea and rolled trail map
 shadow(.56,.87,.42,.34)
 cylinder(.56,.902,.87,.091,.075,.155,'#286574')
 cylinder(.56,.979,.87,.086,.086,.006,'#361407')
 ring(.56,.981,.87,.091,.006,'#d7d0b2').rotation.x=pi/2
 ring(.655,.905,.868,.052,.012,'#1d4c5b')
 let carto=paint(640,450,c=>{
  c.fillStyle='#ecdcb0';c.fillRect(0,0,640,450)
  c.strokeStyle='#87715499'
  for(let i=0;i<90;i++){c.beginPath();for(let j=0;j<=640;j+=4)c.lineTo(j,i*6+28*sin(i*.17+j/53)+11*sin(i*.24+j*.06)+4*sin(j/7));c.stroke()}
  c.fillStyle='#513120';c.font='36px Bold';c.fillText('SINGALILA RIDGE',36,52)
  c.lineWidth=7;c.strokeStyle='#96310e';c.setLineDash([13,8]);c.beginPath();c.moveTo(90,408);c.bezierCurveTo(55,250,545,296,512,44);c.stroke()
 })
 let paper=sheet(.154,.829,.939,.621,.427,carto);paper.rotation.set(-pi/2,0,.21);paper.material.color.set(0xb69b6d)
 // Dev's camera
 let C=1.176,D=.678
 shadow(C,D,.72,.66)
 block(C,.956,D,.424,.258,.159,metal);block(C,1.07,D,.437,.06,.178,'#879090')
 block(C,1.124,D,.176,.082,.139,metal)
 block(C+.167,.947,D+.074,.107,.215,.093,'#1d2023')
 cylinder(C-.146,1.124,D,.042,.042,.042,metal)
 for(let i=0;i<8;i++)cylinder(C,.96,D+.09+.024*i,.119-(i%2)*.006,.118,.025,i===6?'#73301c':metal).rotation.x=pi/2
 cylinder(C,.96,D+.285,.087,.087,.01,'#10253b').rotation.x=pi/2
 ring(C,.96,D+.292,.08,.005,'#4b5663')
 // Instant photo propped beside the packs
 let pic=new T.Group();room.add(pic)
 let paperFrame=block(0,0,0,.475,.362,.008,'#f9f1dd'),photo=sheet(0,.027,.006,.444,.252,memory)
 pic.add(paperFrame,photo);pic.position.set(.64,1.007,.44);pic.rotation.set(-.27,-.12,-.09)
 // Dust catching the early sun
 let dust=new T.BufferGeometry(),points=[]
 for(let i=0;i<220;i++)points.push(random()*4-2,random()*2+.6,random()*1.7)
 dust.setAttribute('position',new T.Float32BufferAttribute(points,3))
 stars=new T.Points(dust,new T.PointsMaterial({color:0xffd49b,size:.006,transparent:true,opacity:.48}));room.add(stars)
 room.add(new T.HemisphereLight(0xd1e6ff,0x79634f,1.03))
 let daylight=new T.DirectionalLight(0xffecd1,2.1);daylight.position.set(3,6,-6);room.add(daylight)
 let bounce=new T.PointLight(0xffd7a6,2.2,5,2)
 bounce.position.set(-.79,2.17,1.28);room.add(bounce)
 let fill=new T.PointLight(0x99caff,1.1,4,2);fill.position.set(1.49,1.58,1.97);room.add(fill)
 // Seams and studs in the wall, metal fittings and the lens glass
 for(let i=1;i<10;i++)for(let j of [-1.84,-.45]){
  make(new T.SphereGeometry(.013,10,6),mat(metal),j,.086+i*.32,.168)
 }
 for(let j of [1,-1])cylinder(X,1.109+j*.107,Z,.103,.103,.012,metal)
 {for(let k=0;k<3;k++)cylinder(X,.847+k*.021,Z,.17-k*.004,.17-k*.004,.009,brass)
 }
 for(let j=0;j<48;j++){
  let a=j*pi/24
  block(C+.12*sin(a),.96+.12*cos(a),D+.167,.006,.006,.127,'#252326').rotation.z=-a
 }
 for(let i=0;i<4;i++)ring(C,.96,D+.295,.051+i*.006,.002,metal)
 make(new T.SphereGeometry(.051,32,18),new T.MeshPhongMaterial({color:0x051a2e,specular:0x669bd5,shininess:86}),C,.96,D+.292).scale.z=.38
 let badge=paint(256,64,c=>{c.fillStyle='#211e18';c.fillRect(0,0,256,64);c.fillStyle='#fffbe3';c.font='45px Bold';c.textAlign='center';c.fillText('EVEREST',128,50)})
 sheet(C,1.124,D+.072,.156,.039,badge)
 for(let j=0;j<6;j++)cylinder(C-.146,1.105+j*.007,D,.043,.043,.002,brass)
 let tea=new T.MeshBasicMaterial({color:0x32180a})
 cylinder(.56,.981,.87,.084,.084,.005,tea)
 for(let i=0;i<3;i++)cylinder(.56,.959-i*.009,.87,.091,.091,.004,'#d2c7a2')
 // Rohan's green notebook
 block(-.39,.861,.83,.426,.077,.54,'#163d32').rotation.y=.14
 block(-.39,.863,.83,.42,.053,.535,'#d2c59e').rotation.y=.14
 block(-.39,.907,.83,.431,.017,.546,'#184339').rotation.y=.14
 let script=paint(440,580,c=>{c.fillStyle='#163d31';c.fillRect(0,0,440,580);c.fillStyle='#f8d799';c.font='66px Pen';c.textAlign='center';c.fillText('Sandakphu',220,188);c.font='45px Pen';c.fillText('23 December',220,267);c.fillText('Rohan',220,493)})
 sheet(-.39,.917,.83,.424,.534,script).rotation.set(-pi/2,.0,.14)
 for(let i=0;i<4;i++){
 let X=[-.99,-.72,.91,1.34][i],Z=[.86,.55,.535,1.02][i]
 shadow(X,Z,.41,.32);cylinder(X,.903,Z,.088,.076,.154,['#927542','#af4631','#d1c8b4','#537351'][i])
 cylinder(X,.98,Z,.084,.084,.005,tea);ring(X,.981,Z,.088,.005,'#d8c6a9').rotation.x=pi/2;ring(X-.096,.90,Z,.048,.011,'#a69e8b')
 }
}
function prepareLodgeTextures(){
 if(!peaks){
  plank??=texture('textures/planks.webp')
  peaks=texture('textures/vista.webp');memory=peaks.clone()
  memory.repeat.set(.72,1);memory.offset.set(.14,0)
 }
}
function lodgeFrame(ms){
 if(mode==='menu'){world.hidden=true;return}
 prepareLodgeTextures()
 if(!peaks.image||!plank.image||!memory.image||!rendererReady()){
  if(mode==='menu'||at===9)world.hidden=true
  
  return
 }
 if(!room)buildRoom()
 if(world.hidden)resize()
 if(mode==="film")film.hidden=true
 if(!world.hidden&&ms-lastRoomFrame<(software?105:30))return
 lastRoomFrame=ms;world.hidden=false;weather=0
 let time=ms*.001,night=mode==='film'
 eye.aspect=innerWidth/innerHeight
 eye.fov=eye.aspect<1?70:eye.aspect<1.5?59:52
 eye.updateProjectionMatrix()
 eye.position.x+=((eye.aspect<1?.35:night?.58:0)+.036*sin(time*.32)+pointerX*.15-eye.position.x)*.094
 eye.position.y=1.566+.007*cos(time*.53)-pointerY*.047
 eye.position.z=night?2.55:2.66
 eye.rotation.x=night?-.253:-.128
 eye.rotation.y=-.015*sin(time*.28)-pointerX*.022
 flame.intensity=2.86+.12*sin(time*6)+.08*cos(time*15)
 stars.position.y=.18*sin(time*.45)
 ren.render(room,eye)
}
