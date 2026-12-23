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
 p.getObjectByName('Pack').visible=false;p.getObjectByName('Harness').visible=false
 const body=p.rig.torso
 body.traverse(o=>{
  if(o.material?.color?.getHex()===coats[id]){o.material=o.material.clone();o.material.color.setHex(coat)}
 })
 p.userData.role=p.name;p.rotation.y=-.34;p.position.set(x,.015,z)
 p.scale.multiplyScalar(.99)
 shell(body,0x70432a,[[.50,.159,.158],[.56,.15,.157],[.61,.114,.13]],0,0,.01,3)
 parent.add(p);contact(parent,x,z,.92,.61);p.getObjectByName('Lamp')?.removeFromParent();equipLocal(p,id);expedition.locals.push(p)
}
function shop(d,label,offset,index){
 const h=trailGroup('Tea house',d,offset)
 h.rotation.y=-.54
 const paintColor=[0x286768,0x933f26,0x426442][index]
 const oak=new T.MeshStandardMaterial({map:plank,color:0xbf8b5a}),dark=0x482e20
 block3(h,oak,0,.55,-.85,3.36,3.6,2.3)
 block3(h,dark,0,2.16,-.72,3.85,.18,3.48).rotation.x=-.105
 for(let i=-13;i<=13;i++)block3(h,paintColor,i*.14,2.27,-.72,.135,.088,3.48).rotation.x=-.105
 for(let k of [-1,1]){
  block3(h,paintColor,k*1.56,1,.79,.13,2.3,.13)
  block3(h,oak,k*1.17,.8,.46,.54,1.9,.32)
  for(let j=0;j<4;j++)block3(h,dark,k*1.17,.51+j*.37,.69,.57,.034,.25)
  for(let j=0;j<3;j++)for(let m=0;m<3;m++)
   cyl(h,[0xbc4427,0xb89f3b,0x355e47][(j+m)%3],k*1.17+(m-1)*.15,.64+.37*j,.72,.064,.226)
 }
 board(h,label,0,1.94,.95,3.11,.54,index===1?'#70291d':'#164844')
 block3(h,dark,0,1.13,.36,1.86,1.43,.12)
 for(let j=0;j<4;j++)block3(h,new T.MeshBasicMaterial({color:0xffc166}),-.66+.44*j,1.22,.437,.38,.85,.04)
 block3(h,paintColor,0,.45,.85,1.94,.88,.62);block3(h,oak,0,.93,.86,2.09,.086,.76)
 for(let j=0;j<6;j++)cyl(h,0xece2c9,-.76+j*.162,1.045,1.012,.058,.132)
 cyl(h,0x585a60,.61,1.14,.985,.15,.33);oval(h,dark,.61,1.32,.985,.14,.041,.14)
 const lamp=new T.PointLight(0xffae51,2.5,3.5);lamp.position.set(0,1.63,1.42);h.add(lamp)
}
function grassland(){
 const pos=[],colors=[],bend=[],indices=[]
 let seed5=1276
 const rand=()=>((seed5=Math.imul(seed5,1664525)+1013904223>>>0)/4294967296)
 for(let i=0;i<(software?9400:21700);i++){
  let d=rand()*62,r=(rand()<.56?-1:1)*(1.31+rand()**1.6*9),X=course(d)+r
  if(at===8&&r>0&&d<24)continue
  let Y=height(X,d)-.069,h=(.18+.46*rand())*(eventNow.task==='jaubari'?.48:1),hue=rand()
  for(let j=0;j<4;j++){
   let x=X+rand()*.29,z=-d+rand()*.26,w=.015+rand()*.022,l=h*(.65+.46*rand()),n=pos.length/3
   pos.push(x-w,Y,z,x+w,Y,z,x+.31*(rand()-.5),Y+l,z+.16*(rand()-.5))
   let a=.048+.24*hue,b=.17+.23*hue
   colors.push(a*.35,b*.38,.026,a*.35,b*.38,.026,a*1.3,b*1.23,.063)
   bend.push(0,0,l);indices.push(n,n+1,n+2)
  }
 }
 let geo=new T.BufferGeometry()
 for(const [name,arr,num] of [['position',pos,3],['color',colors,3],['bend',bend,1]])geo.setAttribute(name,new T.Float32BufferAttribute(arr,num))
 geo.setIndex(indices)
 const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 let gust=expedition.wind={value:0}
 m.onBeforeCompile=s=>{
  s.uniforms.wind=gust
  s.vertexShader='uniform float wind;attribute float bend;\n'+s.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  transformed.x+=bend*(.24+.24*sin(wind*2.8+position.z*.97+position.x*.46)+.13*sin(wind*5.+position.x*3.));
  transformed.y-=.06*bend*sin(wind*3.+position.z);
  `)
 }
 put(decoration,geo,m,0,0,0)
}
function tentSite(d=9.2){
 const t=trailGroup('Camp',d,0)
 const pieces=[]
 for(let i=0;i<4;i++)pieces.push(joint(t,'Pitch '+i))
 block3(pieces[0],0x202b36,0,.061,0,2.29,.08,2.45)
 for(let sign of [-1,1]){
  let pts=[]
  for(let i=0;i<=18;i++){let u=i*pi/18;pts.push([1.1*cos(u),.09+1.44*sin(u),sign*1.13*cos(u)])}
  cord(pieces[1],0xf7bd66,pts,.027)
 }
 const g=new T.PlaneGeometry(1,1,36,20),p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const a=(p.getX(i)+.5)*pi,z=p.getY(i)*2.28
  p.setXYZ(i,1.095*cos(a),.085+sin(a)*(1.39-.118*z*z+.018*sin(a*12)),z)
 }
 g.computeVertexNormals()
 put(pieces[2],g,new T.MeshStandardMaterial({color:0xe48a29,side:T.DoubleSide,roughness:.84,emissive:0x522000}),0,0,0)
 for(let sign of [-1,1]){
  let door=oval(pieces[2],0x9c491a,0,.087,sign*1.123,1.085,1.25,.025)
  oval(pieces[2],0x162637,0,.085,sign*1.152,.62,1.06,.023)
  for(let k of [-1,1]){
   cord(pieces[3],0xf4d598,[[sign*.75,.967,k*.95],[sign*1.6,.06,k*1.41]],.012)
   cyl(pieces[3],0xbca288,sign*1.6,.08,k*1.41,.029,.19)
  }
 }
 pieces.forEach(g=>g.visible=false)
 const l=new T.PointLight(0xff9437,0,4)
 l.position.set(0,.75,1.48);t.add(l)
 lantern(pieces[3],0,.09,1.37)
 return {pieces,l,t}
}
function buildExpedition(e){
 const v=expedition={locals:[],animals:[],stops:[],now:null}
 trailLife(e)
 winterTrail(e,v)
 mountainDog(v,e)
 const stop=(d,label,fn,required=false)=>v.stops.push({d,label,fn,required})
 const view=(d,name,caption)=>{
  const post=trailGroup('Lookout',d,-2.37)
  cyl(post,0x624026,0,.75,0,.065,1.66);board(post,name,0,1.71,.08,1.8,.41)
  stop(d,'Look out  ·  '+name,()=>{
   aimX=-1.07;aimY=.21;chime();message(caption);messageUntil=clock+6;remember(name+' · '+caption)
   if(frames7.length)showFilm7(Math.floor(({TONGLU:.08,TUMLING:.23,JAUBARI:.37,GAIRIBAS:.52,KALIPOKHRI:.70,"BIKHEY RIDGE":.89}[name]||0)*Math.max(0,frames7.length-6)),Math.min(6,frames7.length),"Trail memories  /  Episode 4")
  })
 }
 if(greenTrail()||e.task==='jaubari')grassland()
 highCountry(v,e)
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
  scene.fog.density=.012
  if(e.task==='tonglu'){
   $('world').style.filter='sepia(.17) saturate(1.32) brightness(1.02)'
  }else $('world').style.filter='saturate(1.13)'
 }
 if(at===4||at===8){
  if(at===8){
   const shelter=trailGroup('Rest stop',36,1.88)
   shelter.rotation.y=-.42
   block3(shelter,0x644029,0,.43,0,1.87,.1,.5)
   for(const sign of [-1,1])block3(shelter,0x3b2c1b,sign*.72,.182,0,.117,.58,.39)
   stop(35,'Rest at the bend',()=>{game.stamina=100;message('The wind eases. Stamina restored.');note(395,1,.06)})
  }
  shop(8,at===4?'CHAI   •   MOMOS':'LAMEYDHURA   •   TEA',at===4?3.5:3.02,0)
  shop(21,'RIDGE PROVISIONS',3.37,1)
  villager(trailGroup('Host',6,1.53),4,0,0,0x864128)
  villager(trailGroup('Porter',18,1.53),5,0,0,0x304872)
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
  pitched.pieces.forEach(o=>o.visible=true);pitched.l.intensity=3.8
  markers.forEach(o=>o.tag.parent.visible=false)
  for(let i=0;i<4;i++){
   const d=[5,14,24,34][i],wood=trailGroup('Supply cache',d,(i%2?1:-1)*.91)
   for(let j=0;j<7;j++)cyl(wood,0x714526,(j%3-1)*.146,.14+Math.floor(j/3)*.144,0,.084,.72).rotation.x=pi/2
   cyl(wood,0x8c6038,0,.54,-.37,.037,1.13)
   const light=new T.PointLight(0xffb147,1.55,2.85);light.position.set(0,.97,0);wood.add(light)
   oval(wood,new T.MeshBasicMaterial({color:0xffdb82}),0,.95,-.34,.086,.13,.086)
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
 if(v.now){$('use').hidden=false;$('use').textContent=v.now.label}
 if(v.wind)v.wind.value=clock
 if(eventNow.task==='wood'&&v.stops.every(o=>o.used))$('hint').textContent='Four bundles collected. Carry them to the lit tent.'
 if(eventNow.task==='tent'&&v.stops.every(o=>o.used))$('hint').textContent='Walk up to the entrance.'
 
 v.locals.forEach((p,i)=>workLocal(p,i,clock+i*1.17))
 v.animals.forEach((p,i)=>p.userData.animate(clock+i*1.71))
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
 put(decoration,land,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),0,0,0)
 const tops=new T.InstancedMesh(new T.ConeGeometry(1,1,7),new T.MeshLambertMaterial({color:0x294332}),670)
 const a=new T.Object3D()
 for(let i=0;i<670;i++){
  let ix=94+((i*719)%130)*93+5+(i*11%38)
  let h=1.43+sin(7.1*i)*.74
  a.position.set(p.getX(ix),p.getY(ix)+h*.28,p.getZ(ix))
  a.scale.set(.32*h,1.27*h,.32*h);a.updateMatrix();tops.setMatrixAt(i,a.matrix)
 }
 decoration.add(tops)
}
