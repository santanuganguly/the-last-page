let expedition=null
function trailGroup(name,d,offset){
 const X=course(d)+offset
 return joint(decoration,name,X,height(X,d),-d)
}
function board(parent,text,x,y,z,w,h,col='#224039'){
 const tex=paint(768,160,c=>{
  c.fillStyle=col;c.fillRect(0,0,768,160)
  c.strokeStyle=c.fillStyle='#fff1c0';c.lineWidth=4;c.strokeRect(8,8,752,144)
  c.textAlign='center';c.font='78px Bold';c.fillText(text,384,108,704)
 })
 let m=put(parent,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}),x,y,z)
 m.userData.ownMap=true;return m
}
function contact(parent,x,z,w,h){
 let m=put(parent,new T.PlaneGeometry(w,h),shadowMat,x,.024,z);m.rotation.x=-pi/2
}
function villager(parent,id,x,z,coat){
 const p=human(id,id===4?'Tea seller':'Shopkeeper')
 const packNode=p.getObjectByName('Pack');if(packNode)packNode.visible=false
 const harnNode=p.getObjectByName('Harness');if(harnNode)harnNode.visible=false
 p.userData.role=p.name;p.rotation.y=-.34;p.position.set(x,.015,z)
 p.scale.multiplyScalar(1.0)
 parent.add(p);expedition.colliders.push({obj:p,r:.40});contact(parent,x,z,.92,.61);p.getObjectByName('Lamp')?.removeFromParent();equipLocal(p,id);expedition.locals.push(p)
}
function shop(d,label,offset,index){
 const h=trailGroup('Tea house',d,offset)
 const stall=houseSite('Stall'+index),homeSite=houseSite('ShopHouse'+index)
 h.rotation.y=-.58
 if(stall){
  const c=cos(h.rotation.y),s=sin(h.rotation.y)
  h.position.set(stall.x-.55*c-.15*s,stall.y+.035,-stall.d+.55*s-.15*c)
  M3D.placeModel(h,'models/env/market_winter.glb',{
   groundFoundation:true,name:stall.name,x:.55,y:0,z:.15,height:stall.h,rotY:stall.angle-h.rotation.y,sink:0,doubleSide:true
  })
 }
 if(homeSite){
  const g=joint(decoration,homeSite.name,homeSite.x,homeSite.y+.035,-homeSite.d)
  M3D.placeModel(g,'models/env/'+homeSite.model+'.glb',{
   groundFoundation:true,name:homeSite.name,height:homeSite.h,rotY:homeSite.angle,sink:0,doubleSide:true
  })
 }
 M3D.placeModel(h,'models/props/barrel.glb',{x:-1.1,y:0,z:.82,height:.84,prop:true,sink:.18})
 M3D.placeModel(h,'models/props/crate.glb',{x:1.95,y:0,z:.95,height:.54,rotY:.4,prop:true,sink:.18})
 M3D.placeModel(h,'models/props/kettle.glb',{x:.82,y:.84,z:.82,height:.28,prop:true})
 M3D.placeModel(h,'models/props/lantern.glb',{x:1.95,y:.54,z:.95,height:.32,rotY:.9,prop:true,emissive:0xffa030,emissiveIntensity:.55})
 // shop sign removed per user request
 const lamp=new T.PointLight(0xffb454,11,12,1.4);lamp.position.set(.55,2.05,1.55);h.add(lamp)
 // shop lamp cone mesh removed per user request
 // Vintage tabletop radio on the shop counter
 const rGrp=new T.Group();rGrp.position.set(1.38,.92,.85);rGrp.rotation.y=-.25
 const rBody=new T.Mesh(new T.BoxGeometry(.36,.22,.18),new T.MeshStandardMaterial({color:0x4a2e1b,roughness:.75}))
 const rDial=new T.Mesh(new T.BoxGeometry(.22,.055,.01),new T.MeshBasicMaterial({color:0xffbe55}))
 rDial.position.set(0,.04,.092)
 const rSpk=new T.Mesh(new T.BoxGeometry(.22,.09,.01),new T.MeshStandardMaterial({color:0x221a12,roughness:.95}))
 rSpk.position.set(0,-.04,.092)
 rGrp.add(rBody,rDial,rSpk);h.add(rGrp)
 const rx=h.position.x+1.38*Math.cos(h.rotation.y)+.85*Math.sin(h.rotation.y)
 const rz=h.position.z-1.38*Math.sin(h.rotation.y)+.85*Math.cos(h.rotation.y)
 window.shopRadios=window.shopRadios||[]
 window.shopRadios.push({x:rx,y:h.position.y+1.0,z:rz,type:'nepal',label:'Radio Nepal'})
}
function grassland(){
 const ferns=[],bushes=[]
 let seed5=1276
 const rand=()=>((seed5=Math.imul(seed5,1664525)+1013904223>>>0)/4294967296)
 for(let i=0;i<(software?180:360);i++){
  let d=rand()*62,r=(rand()<.56?-1:1)*(2.15+rand()**1.5*10),X=course(d)+r
  if(at===8&&r>0&&d<24||siteClear(X,d,.35))continue
  let Y=height(X,d)-.03
  if(rand()<.68)ferns.push({x:X,y:Y,z:-d,scale:.16+.16*rand(),rotY:rand()*6.28})
  else bushes.push({x:X,y:Y,z:-d,scale:.42+.52*rand(),rotY:rand()*6.28})
 }
 M3D.scatterInstanced(decoration,'models/env/fern_0ad.glb',ferns,{foliage:true,tint:0x9fc274,castShadow:false})
 M3D.scatterInstanced(decoration,'models/env/bush_0ad.glb',bushes,{foliage:true,tint:0x88b060,castShadow:true})
 expedition.wind={value:0}
}
// A small, coherent four-season tunnel tent. The groundsheet, hoops,
// flysheet and guys are built from one set of measured dimensions.
const campShape={w:1.10,l:1.36,top:1.48,hem:.10}
function campArch(u,z,bulge=0){
 const {w,top,hem}=campShape
 return [-w*cos(u),hem+(top-hem)*Math.pow(max(0,sin(u)),.88)+bulge*sin(u),z]
}
function campCloth(steps=18,rows=20){
 const pos=[],indices=[],colors=[],uv=[]
 for(let j=0;j<=rows;j++)for(let k=0;k<=steps;k++){
  const z=-campShape.l+2*campShape.l*j/rows,u=pi*k/steps
  const fold=.028*sin(pi*j/rows)*sin(4*u)*sin(u)
  const p=campArch(u,z,fold)
  pos.push(...p);uv.push(k/steps,j/rows)
  const tone=.83+.16*sin(u)+.045*cos(j*1.9+k*.78)
  colors.push(tone,tone*.96,tone*.86)
  if(j<rows&&k<steps){const i=j*(steps+1)+k;indices.push(i,i+steps+1,i+1,i+1,i+steps+1,i+steps+2)}
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere()
 return {geo,steps,rows}
}
function campPanel(z,front=false){
 const pos=[0,campShape.hem,z],indices=[],steps=22
 for(let i=0;i<=steps;i++)pos.push(...campArch(i*pi/steps,z))
 for(let i=0;i<steps;i++)indices.push(0,i+1,i+2)
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(indices);geo.computeVertexNormals()
 const mat=new T.MeshStandardMaterial({color:front?0x9e5626:0x6e4935,side:T.DoubleSide,roughness:.91})
 return new T.Mesh(geo,mat)
}
function campWorld(site,p){return site.t.localToWorld(new V(...p))}
function tentSite(d=9.2){
 const t=trailGroup('Camp',d,0),{w,l,top,hem}=campShape
 // Place the floor on a level, low stone/earth pad, including on snow.
 let level=-Infinity
 for(const X of [-w-.15,0,w+.15])for(const Z of [-l-.15,0,l+.15])
  level=max(level,height(t.position.x+X,d-Z,true))
 t.position.y=level+.035
 const pieces=Array.from({length:4},(_,i)=>joint(t,'Pitch '+i))
 const ground=block3(pieces[0],new T.MeshStandardMaterial({color:0x293239,roughness:.94}),0,.025,0,2*w+.10,.05,2*l+.10)
 const roll=cyl(pieces[0],0x3c454b,0,.08,-l,.075,2*w+.10);roll.rotation.z=pi/2
 // Level top and buried sides support the floor rather than floating.
 const pad=joint(pieces[0],'Camp pad'),verts=[],uv=[],idx=[]
 const rim=[[-w-.14,-l-.14],[w+.14,-l-.14],[w+.14,l+.14],[-w-.14,l+.14]]
 for(let i=0;i<4;i++){
  const a=rim[i],b=rim[(i+1)%4],start=verts.length/3
  for(let j=0;j<=6;j++){
   const f=j/6,X=a[0]+(b[0]-a[0])*f,Z=a[1]+(b[1]-a[1])*f
   verts.push(X,-.012,Z,X,min(-.07,height(t.position.x+X,d-Z,true)-t.position.y-.09),Z)
   uv.push(f*3,1,f*3,0)
   if(j<6){const k=start+j*2;idx.push(k,k+2,k+1,k+2,k+3,k+1)}
  }
 }
 const padGeo=new T.BufferGeometry()
 padGeo.setAttribute('position',new T.Float32BufferAttribute(verts,3));padGeo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));padGeo.setIndex(idx);padGeo.computeVertexNormals()
 const padMesh=new T.Mesh(padGeo,new T.MeshLambertMaterial({color:0x696969,map:rockMap,side:T.DoubleSide}));pad.add(padMesh)
 const cap=new T.Mesh(new T.PlaneGeometry(2*w+.28,2*l+.28),new T.MeshLambertMaterial({color:0x696969,map:rockMap}))
 cap.rotation.x=-pi/2;cap.position.y=-.012;cap.receiveShadow=true;pad.add(cap)
 const hoops=[]
 for(const z of [-l+.06,0,l-.06]){
  const group=joint(pieces[1],'Tent hoop',0,hem,z)
  const points=Array.from({length:17},(_,j)=>{const p=campArch(pi*j/16,0);p[1]-=hem;return p})
  cord(group,0xbdad83,points,.018);hoops.push(group)
 }
 const {geo,steps,rows}=campCloth(),fabric=new T.Mesh(geo,new T.MeshStandardMaterial({
  color:0xd4974e,vertexColors:true,side:T.DoubleSide,roughness:.88,metalness:0
 }))
 fabric.name='Weatherproof flysheet';fabric.castShadow=true;fabric.receiveShadow=true;pieces[2].add(fabric)
 const rear=campPanel(-l-.008),front=campPanel(l+.008,true);pieces[2].add(rear,front)
 const seamGroup=joint(pieces[2],'Seams and entrance')
 for(const z of [-l,0,l]){
  const coords=Array.from({length:17},(_,j)=>campArch(pi*j/16,z,0.015))
  cord(seamGroup,0x6d5038,coords,.012)
 }
 // Arched two-panel zipped entrance, with contrasting dark weather skirt.
 const zipper=[]
 for(let j=0;j<=20;j++){const u=pi*j/20;zipper.push([-.69*cos(u),.10+1.08*sin(u),l+.022])}
 cord(seamGroup,0x382f28,zipper,.018)
 cord(seamGroup,0x473a2e,[[0,.11,l+.025],[0,1.16,l+.025]],.011)
 const fabricRoll=cyl(pieces[2],0xc49450,0,top+.04,-l,.075,1.60);fabricRoll.rotation.z=pi/2
 const guys=[]
 for(const sign of [-1,1])for(const zsign of [-1,1]){
  const ax=sign*.92,az=zsign*(l-.06),X=sign*1.72,Z=zsign*(l+.65)
  const groundY=height(t.position.x+X,d-Z,true)-t.position.y
  const attach=[ax,.10+(top-.10)*Math.pow(Math.sqrt(1-(ax/w)**2),.88),az]
  const topPeg=[X,groundY+.095,Z]
  const g=joint(pieces[3],'Anchored guy line')
  cord(g,0xcfc2a1,[attach,topPeg],.010)
  const peg=cyl(g,0x77736d,X,groundY+.075,Z,.018,.25);peg.rotation.z=sign*.16
  guys.push({g,peg,at:attach,stake:topPeg,groundY})
 }
 const light=new T.PointLight(0xff9a44,0,7.5,1.4)
 light.position.set(0,.70,l+.20);t.add(light)
 lantern(pieces[3],0,.08,l+.32)
 trailPhysics.add(boxCollider(t.position.x,t.position.z,w,l,0,pieces[2]))
 const site={pieces,l:light,t,ground,roll,pad,hoops,fabric,steps,rows,front,rear,seamGroup,fabricRoll,guys}
 pieces.forEach(g=>g.visible=false)
 return site
}
function pitchTentPart(site,i,f){
 const {w,l,top}=campShape
 f=clamp(f,0,1)
 if(i===0){
  site.ground.scale.z=(2*l+.10)*max(.015,f)
  site.ground.position.z=-l+(l*f)
  site.roll.position.z=-l+2*l*f;site.roll.visible=f<.99
  site.pad.visible=true
 }else if(i===1){
  // Raise each already-bent hoop around its own ground crossbar.
  site.hoops.forEach((g,j)=>{g.rotation.x=-(1-smooth(j*.10,.73+j*.10,f))*pi/2})
 }else if(i===2){
  const count=Math.max(0,Math.min(site.rows,Math.floor(site.rows*f)))
  site.fabric.geometry.setDrawRange(0,count*site.steps*6)
  site.fabricRoll.position.z=-l+2*l*f
  site.fabricRoll.visible=f<.995;site.rear.visible=f>.12;site.front.visible=f>.965
  site.seamGroup.visible=f>.965
 }else if(i===3){
  site.guys.forEach((g,j)=>{g.g.visible=j===3||f>=(j+1)*.22;if(j===3)g.peg.position.y=g.groundY+.075+.12*(1-f)})
  site.l.intensity=smooth(.76,1,f)*3.3
 }
}
function completeTent(site){
 site.pieces.forEach((g,i)=>{g.visible=true;pitchTentPart(site,i,1)})
 site.l.intensity=3.8
}
function buildExpedition(e){
 window.shopRadios=[]
 // Place the old man on a bench listening to Nepali news right at the start of the trail
 const obX=course(4.5)+2.6,obY=height(obX,4.5),obZ=-4.5
 M3D.placeModel(decoration,'models/props/bench.glb',{name:'StartBench',x:obX,y:obY,z:obZ,height:.82,rotY:-1.25,prop:true,sink:.1})
 const om=human(10,'Shopkeeper');om.name='StartOldMan';om.position.set(obX-.15,obY,obZ+.12);om.rotation.y=-1.25
 if(om.pose)om.pose(0,0,0,true)
 decoration.add(om)
 const sr=new T.Group();sr.position.set(obX-.16,obY+.44,obZ+.56);sr.rotation.y=-1.25;sr.scale.setScalar(.62)
 const srb=new T.Mesh(new T.BoxGeometry(.54,.34,.26),new T.MeshStandardMaterial({color:0x6b3e22,roughness:.62}))
 const srRim=new T.Mesh(new T.BoxGeometry(.50,.30,.02),new T.MeshStandardMaterial({color:0xd8c39a,roughness:.55}));srRim.position.set(0,0,.132)
 const srd=new T.Mesh(new T.BoxGeometry(.42,.085,.015),new T.MeshBasicMaterial({color:0xffcf6e}));srd.position.set(0,.08,.142)
 const srNeedle=new T.Mesh(new T.BoxGeometry(.015,.085,.018),new T.MeshBasicMaterial({color:0xcc2222}));srNeedle.position.set(-.06,.08,.145)
 const srs=new T.Mesh(new T.CylinderGeometry(.095,.095,.016,18),new T.MeshStandardMaterial({color:0x221a12,roughness:.92}));srs.rotation.x=Math.PI/2;srs.position.set(-.10,-.055,.142)
 const srK1=new T.Mesh(new T.CylinderGeometry(.032,.032,.035,12),new T.MeshStandardMaterial({color:0xc9a86a,metalness:.55,roughness:.35}));srK1.rotation.x=Math.PI/2;srK1.position.set(.10,-.055,.148)
 const srK2=srK1.clone();srK2.position.set(.19,-.055,.148)
 const srAnt=new T.Mesh(new T.CylinderGeometry(.008,.012,.68,8),new T.MeshStandardMaterial({color:0xd8dde5,metalness:.85,roughness:.25}));srAnt.position.set(.21,.46,-.04);srAnt.rotation.z=-.24
 const srHandle=new T.Mesh(new T.BoxGeometry(.34,.025,.025),new T.MeshStandardMaterial({color:0x2b1d12,roughness:.7}));srHandle.position.set(0,.22,0)
 sr.add(srb,srRim,srd,srNeedle,srs,srK1,srK2,srAnt,srHandle);decoration.add(sr)
 window.shopRadios.push({x:obX+.28,y:obY+.5,z:obZ-.22,type:'nepal',label:'Radio Nepal'})
 const v=expedition={oldMan:om,locals:[],animals:[],stops:[],now:null,colliders:[{obj:om,r:.65}]}
 trailLife(e)
 winterTrail(e,v)
 mountainDog(v,e)
 const stop=(d,label,fn,required=false)=>v.stops.push({d,label,fn,required})
 const view=(d,name,caption)=>{
  const post=trailGroup('Lookout',d,-2.37)
  trailPhysics.add(circleCollider(post.position.x,post.position.z,.12,post))
  cyl(post,0x624026,0,.75,0,.065,1.66);board(post,name,0,1.71,.08,1.8,.41)
  stop(d,'Look out  ·  '+name,()=>{
   aimX=-1.07;aimY=.21;chime();message(caption);messageUntil=clock+6;remember(name+' · '+caption)
   if(frames7.length)showFilm7(Math.floor(({TONGLU:.08,TUMLING:.23,JAUBARI:.37,GAIRIBAS:.52,KALIPOKHRI:.70,"BIKHEY RIDGE":.89}[name]||0)*Math.max(0,frames7.length-6)),Math.min(6,frames7.length),"Trail memories  /  Episode 4")
  })
 }
 if(greenTrail()||e.task==='jaubari')grassland()
 highCountry(v,e)
 // One small landmark per relevant village rather than new duplicated
 // geometry everywhere. Familiar silhouettes make the altitude change visible.
 const landmark=e.task==='wheel'?['Chitrey stone building','models/env/house_stone.glb',22,6.7,3.6]:
  e.task==='jaubari'?['Jaubari farmstead','models/env/farmstead_himalaya.glb',34,7.8,3.8]:
  e.task==='packs'?['Meghma timber lodge','models/env/house_timber.glb',37,7.4,4.1]:null
 if(landmark){
  const [name,url,d,offset,h]=landmark,plot=houseSite(name),g=trailGroup(name,d,offset)
  if(plot)g.position.set(plot.x,plot.y+.035,-plot.d)
  M3D.placeModel(g,url,{name,height:h,rotY:-.48,sink:0,groundFoundation:true})
 }
 if(at===6){
  valley()
  if(e.task==='jaubari'){
   const fringe=[]
   for(let i=0;i<25;i++){
    const z=32+i*1.15
    fringe.push({x:course(z)+(i%2?1:-1)*(3.2+1.2*sin(i*15)**2),d:z,s:5+4*sin(i*5)**2})
   }
   const before=scene.children.length
   addForest(fringe,false)
   for(const o of scene.children.slice(before))decoration.add(o)
  }
  scene.fog.density=trailIdentity(at,e.task).density
  if(e.task==='tonglu'){
   $('world').style.filter='sepia(.17) saturate(1.32) brightness(1.02)'
  }else $('world').style.filter='saturate(1.13)'
 }
 if(at===4||at===8){
  if(at===8){
   const shelter=trailGroup('Rest stop',36,1.88)
   shelter.rotation.y=-.42
   M3D.placeModel(shelter,'models/props/bench.glb',{height:.85,y:0,prop:true})
   stop(35,'Rest at the bend',()=>{game.stamina=100;message('The wind eases. Stamina restored.');note(395,1,.06)})
  }
  shop(8,at===4?'CHAI   •   MOMOS':'LAMEYDHURA   •   TEA',at===4?3.9:3.65,0)
  shop(21,'RIDGE PROVISIONS',4.05,1)
  villager(trailGroup('Host',6,1.68),4,0,0,0x864128)
  villager(trailGroup('Porter',18,1.68),5,0,0,0x304872)
  packDonkey(7.46);packDonkey(20.3)
  stop(6,'Greet the tea seller',()=>{expedition.locals[0].userData.greet=clock;message('“Warm your hands first. The tea can wait.”   +8 warmth');game.warm=min(100,game.warm+8);chime()})
  stop(18,'Buy trail biscuits',()=>{expedition.locals[1].userData.greet=clock;game.stamina=100;message('The shopkeeper slips an extra packet into your bag.');if(!has(6))game.bag.push(6);chime()})
 }
 if(e.task==='tonglu'){view(16,'TONGLU','Clouds lift over the Singalila Ridge.');view(41,'TUMLING','The Sleeping Buddha rises above the valley.')}
 if(e.task==='jaubari'){view(13,'JAUBARI','The trail follows the India–Nepal border.');view(43,'GAIRIBAS','Forest takes over below the ridge.')}
 if(e.task==='pond')view(30,'KALIPOKHRI','Prayer flags mark the dark water below.')
 if(e.task==='climb')view(43,'BIKHEY RIDGE','A last look down the switchbacks before sunrise.')
 if(e.task==='wood'){
  grove();lampOn=true;lampUI()
  const pitched=tentSite(43.6)
  completeTent(pitched)
  markers.forEach(o=>o.tag.parent.visible=false)
  for(let i=0;i<4;i++){
   const d=[5,14,24,34][i],wood=trailGroup('Supply cache',d,(i%2?1:-1)*.91)
   for(let j=0;j<5;j++)cyl(wood,0x714526,(j%3-1)*.15,.14+Math.floor(j/3)*.14,0,.082,.72).rotation.x=pi/2
   M3D.placeModel(wood,'models/props/crate.glb',{x:.48,y:0,z:-.2,height:.46,rotY:.3,prop:true})
   M3D.placeModel(wood,'models/props/lantern.glb',{x:.48,y:.46,z:-.2,height:.30,prop:true,emissive:0xffb84d,emissiveIntensity:.7})
   const light=new T.PointLight(0xffb147,3.2,4.5);light.position.set(0,.97,0);wood.add(light)
   stop(d,'Pick up wood  ·  '+(i+1)+' / 4',()=>{wood.visible=false;crunch();message(i===3?'Four bundles. Return to camp.':'Firewood collected  ·  '+(i+1)+' / 4')},true)
  }
 }
 if(e.task==='tent'){
  const site=tentSite()
  lampOn=true;lampUI()
  ;['Spread the groundsheet','Raise the poles','Fit the flysheet','Stake the guy lines'].forEach((label,i)=>{
   stop(6.5,label,()=>setupCamp(site,i),true)
  })
 }
}
function checkStops(){
 const v=expedition
 v.now=null
 if(v.storm?.locked)return stormAction(v)
 for(const item of v.stops){
  if(item.used)continue
  if(item.required&&dist>item.d-1.5){let old=dist;dist=item.d-1.5;x+=course(dist)-course(old)}
  if(dist>=item.d-3.3&&dist<=item.d+.8){v.now=item;break}
 }
 visitTourists(v)
 if(v.build){v.now=null;$('use').hidden=true}
 if(v.now){$('use').hidden=false;if($('use').textContent!==v.now.label)$('use').textContent=v.now.label}
 if(v.wind)v.wind.value=clock
 if(eventNow.task==='wood'&&v.stops.every(o=>o.used))$('hint').textContent='Four bundles collected. Carry them to the lit tent.'
 if(eventNow.task==='tent'&&v.stops.every(o=>o.used))$('hint').textContent='Walk up to the entrance.'
 
 v.locals.forEach((p,i)=>{
  const distance=abs(dist-(i?18:6))
  p.visible=distance<=budget().radius
  if(!p.visible)return
  if(distance>7&&clock-(p.userData.lastWork??-1)<1/budget().hz)return
  p.userData.lastWork=clock
  workLocal(p,i,clock+i*1.17)
 })
 v.animals.forEach((p,i)=>{if(clock-(p.userData.lastAnimate??-1)<1/(renderQuality()===2?24:12))return;p.userData.lastAnimate=clock;p.userData.animate(clock+i*1.71)})
 wildlifeFrame(v.wild)

}

// Beyond the walkable edge, add a second sloping shoulder and cultivated folds.
function valley(){
 const land=new T.PlaneGeometry(1,1,92,132),p=land.attributes.position,c=[]
 for(let i=0;i<p.count;i++){
  const u=p.getX(i)+.5,d=35+175*p.getY(i),X=-7-112*u
  const knee=sin(.095*d+u*5),rise=sin(u*16+.04*d)
  let z=height(-7,d,true)-.63
  z+=( -23-13*sin(u*4)+knee*7+rise*6+5*cos(d*.044+3*u)-z)*smooth(0,.25,u)
  z+=smooth(.45,1,u)*(9+3*sin(.095*d))
  z-=max(0.,u-.54)*71+max(0,abs(d-30)-30)*.6
  z+=smooth(0,.26,u)*(.81*sin(.4*d+u*24)+.52*sin(.81*d-u*73)+.27*cos(1.9*d+u*9))
  p.setXYZ(i,X,z,-d)
  const k=.45+.15*knee+.095*rise+.064*sin(z*4)
  c.push(.18*k,.29*k,.13*k)
 }
 land.computeVertexNormals();land.setAttribute('color',new T.Float32BufferAttribute(c,3))
 put(decoration,land,new T.MeshStandardMaterial({vertexColors:true,roughness:.96,metalness:0,side:T.DoubleSide}),0,0,0)
 const vTrees=[]
 for(let i=0;i<(software?90:180);i++){
  let ix=94+((i*719)%130)*93+5+(i*11%38)
  let h=4.5+abs(sin(7.1*i))*4.5
  vTrees.push({x:p.getX(ix),y:p.getY(ix)-.2,z:p.getZ(ix),sx:h*.95,sy:h,sz:h*.95,rotY:i*2.3})
 }
 M3D.scatterInstanced(decoration,'models/env/fir_tree.glb',vTrees,{foliage:true,nature:true,canopy:true,castShadow:false,receiveShadow:true})
 const snowPeaks=[
  {x:-110,y:-8,z:-215,sx:9.5,sy:9.5,sz:9.5,rotY:.4},
  {x:-38,y:-6,z:-235,sx:10.5,sy:10.8,sz:10.5,rotY:1.9},
  {x:42,y:-7,z:-225,sx:9.8,sy:10.0,sz:9.8,rotY:3.4},
  {x:115,y:-9,z:-205,sx:8.8,sy:9.0,sz:8.8,rotY:5.1},
 ]
 M3D.scatterInstanced(decoration,'models/env/snow_mountain.glb',snowPeaks,{castShadow:false,receiveShadow:false})
 // Procedural blade grass removed per user request in favor of rough rocky snow-dusted terrain
}
