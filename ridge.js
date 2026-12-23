// Singalila scenery. Build each stand of trees in a single indexed buffer.
let lamp, lampOn, smoke, windows, flagCloth=[], shadowAtlas, pineNeedles, frost, lastStorm
const plank=texture('weathered_planks.jpg'),earth=texture('forest_ground_04.jpg')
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
 if(!pineNeedles){pineNeedles=tuft(false);frost=tuft(true)}
 let v=[],uv=[],col=[],indices=[]
 let trunks=new T.InstancedMesh(new T.CylinderGeometry(.014,.153,1,7),new T.MeshLambertMaterial({color:0x493a31}),trees.length)
 const dummy=new T.Object3D()
 for(let [i,o] of trees.entries()){
  let {x:X,d,s}=o,y=height(X,d)-.33
  dummy.position.set(X,y+s*.5,-d);dummy.scale.set(s*.12,s,s*.12);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix)
  let n=software&&save.quality<2&&abs(X-course(d))>8?9:s>6?17:13,phase=random()*6.28,spread=.16+random()*.065
  for(let j=0;j<n;j++){
   let b=1-(1-j/n)**1.39,radius=s*spread*(1-b*.88),by=y+s*(.16+.84*b)
   let count=n===9?4:j>n-3?5:7
   for(let k=0;k<count;k++){
    let a=phase+2*pi*k/count+j*2.39+random()*.35,dx=cos(a),dz=sin(a),r=radius*(.77+.34*random()),w=r*.62
    let drop=(.33+.49*random())*r,lift=s*(.017+.04*random())
    let light=(.58+.54*b+random()*.26)*(.88-.39*dx)
    let base=v.length/3
    for(let t of [0,.58,1]){
     let cx=X+t*dx*r,cz=-d+t*dz*r,cy=by+lift-(t===0?0:t<1?drop*.91:drop)
     for(let m of [-1,0,1]){
      v.push(cx-dz*w*m*(1-.25*t),cy-abs(m)*w*.46,cz+dx*w*m*(1-.25*t))
      uv.push((m+1)/2,t)
      let f=light*(.42+.7*t)
      col.push(f,f,f)
     }
    }
    for(let n of [0,1,3,4]){
     let l=base+n
     indices.push(l,l+1,l+3,l+3,l+1,l+4)
    }
   }
  }
 }
 scene.add(trunks)
 let geo=new T.BufferGeometry()
 for(let [key,data,size] of [['position',v,3],['uv',uv,2],['color',col,3]])geo.setAttribute(key,new T.Float32BufferAttribute(data,size))
 geo.setIndex(indices)
 mesh(geo,new T.MeshBasicMaterial({map:snowfall?frost:pineNeedles,side:T.DoubleSide,alphaTest:.41,vertexColors:true}),0,0,0)
}
function floorCover(){
 let pos=[],colors=[]
 for(let i=0;i<1250;i++){
  let d=random()*(mission.length+12),X=course(d)+(random()<.5?-1:1)*(1.42+random()*4.6),h=.06+.34*random()**2
  if(at===4&&X>2&&d>6&&d<16)continue
  if(at>7&&random()<.73)continue
  for(let j=0;j<12;j++){
   let a=X+(random()-.5)*.48,b=d+random()*.43,y=height(a,b)-.065,r=h*(.54+.7*random()),w=.008+random()*.013
   pos.push(a-w,y,-b,a+w,y,-b+.012,a+(random()-.26)*r,y+r,-b+random()*.1)
   let k=.094+.32*random()
   colors.push(.035,.025,.012,.09,.07,.02,k,k*.76,k*.4)
  }
 }
 let geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),0,0,0)
}
function groundShader(plane){
 if(shadowAtlas)shadowAtlas.dispose()
 shadowAtlas=paint(1024,2048,c=>{
  c.fillStyle='white';c.fillRect(0,0,1024,2048);c.scale(1024/50,2048/110);c.translate(25,65)
  for(let o of objects){
   let {x:X,d,s}=o
   c.save();c.translate(X,-d);c.rotate(.47)
   c.fillStyle='#142a4270';c.beginPath();c.ellipse(0,0,s*(o.n===4?1:.21),s*(o.n===4?.9:.19),0,0,7);c.fill()
   if(o.n===3){
    c.fillStyle='#253c558c';c.fillRect(0,-.11,s*1.45,.22)
    for(let j=0;j<30;j++){
     let t=.15+j/36
     c.beginPath();c.moveTo(t*s*1.43,0)
     for(let i=-8;i<=8;i++)c.lineTo(t*s*1.43+(.07+random()*.1-abs(i)*.03)*s,i*(1-t)*.035*s)
     c.fill()
    }
   }
   c.restore()
  }
  if(at===4){c.fillStyle='#142337a0';c.fillRect(2,-14.1,10,7)}
 })
 shadowAtlas.colorSpace=T.NoColorSpace
 let m=new T.MeshPhongMaterial({map:snowMap,specular:0x070809,normalMap:bump,normalScale:new T.Vector2(.65,.65),vertexColors:true})
 let earthAmount=greenTrail()?1:eventNow?.task==='jaubari'?.48:.025
 m.onBeforeCompile=shader=>{
  shader.uniforms.route={value:at};shader.uniforms.earthTex={value:earth};shader.uniforms.shadowsTex={value:shadowAtlas};shader.uniforms.earthAmount={value:earthAmount}
  shader.fragmentShader='uniform sampler2D earthTex,shadowsTex;uniform float earthAmount,route;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 v=vMapUv*3.;
   vec3 peat=texture2D(earthTex,vMapUv*1.18).rgb;
   float a=texture2D(earthTex,vMapUv*.32).r;
   float mixFactor=smoothstep(.23,.42,a+earthAmount*.24+peat.r*.31);
   float crystals=texture2D(earthTex,vMapUv*9.).g;
   vec3 ice=diffuseColor.rgb*vec3(.87,.945,1.)*(.97+.12*crystals)+vec3(.034,.041,.052);
   vec3 soil=peat*vec3(1.25,1.3,.85);
   float settled=smoothstep(.16,.52,peat.r+a*.58+earthAmount*.35);
   diffuseColor.rgb=mix(ice,soil,earthAmount>.7?.96:mixFactor*min(earthAmount*2.12,1.));
   float verge=smoothstep(1.25,2.3,abs(v.x-(2.7*sin(v.y*.129+route)+1.15*sin(v.y*.23))));
   if(earthAmount>.9)diffuseColor.rgb*=mix(vec3(1.),vec3(.54,1.56,.46),verge);
   diffuseColor.rgb+=vec3(.2)*smoothstep(.32,.5,crystals)*(1.-settled);
   float shade=texture2D(shadowsTex,(v+vec2(25.,45.))/vec2(50.,110.)).r;
   diffuseColor.rgb*=mix(vec3(.11,.21,.35),vec3(1.),shade);
  `)
 }
 mesh(plane,m,0,0,0)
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
  origin.position.set(5.8,2.02,-12.4);origin.rotation.y=-.48
  let fillLight=new T.PointLight(0xffac59,13,7,1.6)
  fillLight.position.set(3.3,3.92,-7.5);scene.add(fillLight)
  let edge=0x4b3023
  box(0,-.5,0,6.4,1.25,5.28,0x574e43,plain)
  for(let j=0;j<20;j++){
   let w=j<13?6.22:6.22-(j-12)*.81
   box(0,.21+j*.229,0,w,.225,5.14,j%3===0?0x9b6c43:0xb38355)
  }
  for(let x of [-1,1]){
   box(x*1.8,3.87,0,4.28,.2,6.47,0x4b3730,timber,-x*.51)
   box(x*1.8,4.01,0,4.3,.15,6.5,0xf6f6f4,plain,-x*.51)
   box(x*3,1.49,2.6,.18,3,.19,edge)
   box(x*2.84,1.3,3.74,.16,2.66,.16,edge)
   box(x*1.79,1.66,2.64,1.5,1.49,.16,edge)
   for(let i of [-1,1])for(let j of [-1,1])box(x*1.79+i*.326,1.66+j*.312,2.73,.58,.55,.03,j>0?0xffdb83:0xffa240,lit)
   box(x*1.8,.91,2.74,1.72,.1,.35,edge)
   box(x*1.8,.97,2.74,1.64,.05,.32,0xf9ffff,plain)
   for(let z of [-1.28,1.28]){
    box(x*3.16,1.65,z,.14,1.45,1.39,edge)
    for(let i of [-1,1])for(let j of [-1,1])box(x*3.24,1.65+j*.31,z+i*.3,.025,.54,.52,0xffb34f,lit)
   }
  }
  box(0,.04,3.26,6.4,.22,1.45,edge);box(0,2.79,3.15,6.8,.16,2.09,0x634331,timber,0,.21)
  box(0,2.9,3.15,6.8,.085,2.09,0xeeeeef,plain,0,.21)
  box(0,1.28,2.62,1.36,2.45,.16,edge);box(0,1.26,2.73,1.08,2.23,.12,0x376364)
  box(.38,1.27,2.81,.09,.09,.05,0xffc663,lit)
  for(let j=0;j<4;j++)box(0,.05-.17*j,4+j*.32,2.1,.21,.35,0x875235)
  box(1.52,4.78,-1.5,.54,2.44,.62,0x67433a);box(1.52,6,-1.5,.72,.16,.78,edge)
  smoke=new V(1.52,6,-1.5).applyMatrix4(origin.matrix)
 }
 origin.position.set(0,0,0);origin.rotation.y=0
 let end=mission.length
 for(let d=1;d<end-3;d+=2.45){
  if(at===6||at===14)continue
  if(d%23>14)continue
  let a=course(d)-2.89,b=course(d+2.45)-2.89,h=height(a,d),h2=height(b,d+2.45)
  box(a,h+.34,-d,.149,1.58,.15,0x856040)
  if((d+2.45)%23>14||d+2.45>=end-3)box(b,h2+.34,-d-2.45,.149,1.58,.15,0x856040)
  box(a,h+1.15,-d,.167,.064,.17,0xeaf1ff,plain)
  for(let off of [.52,.96]){
   let turn=-Math.atan2(b-a,2.45)
   box((a+b)/2,(h+h2)/2+off,-d-1.225,.078,.103,hypot(b-a,h2-h,2.45)+.175,0x9a754d,timber,0,Math.atan2(h2-h,2.45),turn)
   origin.rotation.y=0
  }
 }
 let d=at===4?5:at>=11?33:at===6?53:at===8?33:7,X=course(d)+(at===4?-2.45:2.4),y=height(X,d)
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
 lamp.intensity=lampOn?42:0
 for(let [j,o] of flagCloth.entries())o.rotation.x=-.32+.29*sin(elapsed*4+j*.64)+.1*sin(elapsed*10+j)
}
function panorama(){
 $('vista').hidden=true
}
// Morning at the ridge guesthouse
let room,eye,flame,stars,lastRoomFrame=-1000,pointerX=0,pointerY=0
addEventListener('pointermove',e=>{
 pointerX=e.clientX/innerWidth-.5;pointerY=e.clientY/innerHeight-.5
})
const peaks=texture('range.png'),memory=texture('range.png')
memory.repeat.set(.72,1);memory.offset.set(.14,0)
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
function lodgeFrame(ms){
 if(!peaks.image||!plank.image||!memory.image||!rendererReady()){
  if(mode==='menu'||at===9)world.hidden=true
  
  return
 }
 if(mode==='menu'&&software){world.hidden=true;return}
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
