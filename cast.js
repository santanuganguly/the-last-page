const names=['Arjun','Meera','Kabir','Nisha','Pemba','Dawa']
const coats=[0xcc4523,0xf0ac21,0x196b96,0x984675,0x16645e,0x9fab43]
const skinMaps=['man','woman','guide'].map(f=>texture(f+'.png'))
const unitBox=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,20,14)
const materials=new Map()
function surface(c){
 if(typeof c==='object')return c
 if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.78}))
 return materials.get(c)
}
function put(parent,geo,col,x,y,z){
 let o=new T.Mesh(geo,surface(col));o.position.set(x,y,z);parent.add(o);return o
}
function block3(p,c,x,y,z,w,h,d){let o=put(p,unitBox,c,x,y,z);o.scale.set(w,h,d);return o}
function oval(p,c,x,y,z,w,h,d){let o=put(p,sphere,c,x,y,z);o.scale.set(w,h,d);return o}
function joint(p,name,x=0,y=0,z=0){let g=new T.Group();g.name=name;g.position.set(x,y,z);p.add(g);return g}
function cyl(p,c,x,y,z,r,h,r2=r){return put(p,new T.CylinderGeometry(r,r2,h,24),c,x,y,z)}
function cord(p,c,pts,r){
 const curve=new T.CatmullRomCurve3(pts.map(v=>new V(...v)))
 return put(p,new T.TubeGeometry(curve,pts.length*3,r,7),c,0,0,0)
}
function shell(parent,c,rings,x=0,y=0,z=0,seams=0){
 let pos=[],ind=[],colors=[],N=32,H=seams?seams*8:rings.length-1
 for(let j=0;j<=H;j++){
  let h=j/H*(rings.length-1),a=rings[Math.floor(h)],b=rings[min(rings.length-1,Math.ceil(h))],q=h%1
  let [Y,R,D,Z=0]=a.map((v,k)=>v*(1-q)+b[k]*q)
  for(let i=0;i<N;i++){
   let theta=i*2*pi/N,loft=seams?abs(sin(j*pi/8))**.44:1
   let w=.92+.08*loft+.016*sin(theta*8+j*.26)+.012*cos(theta*5-j*.42)
   pos.push(R*w*cos(theta),Y+.0016*sin(theta*6+j*.3),D*w*sin(theta)+Z)
   let tint=.63+.37*loft;colors.push(tint,tint,tint)
   if(j>0){let u=(j-1)*N+i,v=(j-1)*N+(i+1)%N;ind.push(u,u+N,v,v,u+N,v+N)}
  }
 }
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(ind);g.computeVertexNormals()
 let m=surface(c).clone();m.vertexColors=true;m.side=T.DoubleSide
 return put(parent,g,m,x,y,z)
}
function lantern(parent,x,y,z){
 let l=joint(parent,'Lamp',x,y,z),rim=0xa77536
 cyl(l,rim,0,0,0,.066,.055,.082);cyl(l,new T.MeshStandardMaterial({color:0xffd57a,emissive:0xff9023,emissiveIntensity:1.2}),0,.107,0,.049,.14)
 cyl(l,rim,0,.199,0,.045,.061,.084)
 for(let s of [-1,1])cyl(l,rim,.065*s,.11,0,.006,.179)
 cord(l,rim,[[-.068,.17,0],[0,.29,0],[.068,.17,0]],.006)
 return l
}
function human(id){
 let root=new T.Group();root.name=names[id]
 let base=joint(root,'Pelvis',0,.93,0),torso=joint(base,'Chest'),head=joint(torso,'Head',0,.669,.043)
 const girl=[1,3,4].includes(id),f=faces[id],ink=0x18212c,belt=0x31363b,c=coats[id],hat=[0x303846,0xe6ce94,0x951d23,0x293240,0x792832,0x343e29][id]
 root.scale.setScalar([1,.94,1.035,.96,.91,.98][id])
 let faceGeo=new T.BufferGeometry()
 faceGeo.setAttribute('position',new T.Float32BufferAttribute(f.p.map(n=>n*.00001),3));faceGeo.setAttribute('uv',new T.Float32BufferAttribute(f.t.map(n=>n/65535),2));faceGeo.setIndex(f.f);faceGeo.computeVertexNormals()
 let flesh=new T.MeshStandardMaterial({map:skinMaps[id===4?2:girl?1:0],color:[0xca926f,0xe2aa87,0xb78165,0xcb9271,0xe0ac89,0xeab792][id],roughness:.7})
 let visage=put(head,faceGeo,flesh,0,0,0);visage.name='Face'
 const eyes=[],brows=[];let [ex,ey,ez]=f.eye
 for(let k of [-1,1]){
  let eye=joint(head,'Eye'+k,k*ex,ey,ez);eyes.push(eye)
  oval(eye,0xeaded0,0,0,0,.0129,.0129,.0129)
  oval(eye,0x301a12,0,0,.0115,.0066,.0066,.002)
  oval(eye,0x100e10,0,0,.013,.0033,.0033,.001)
  oval(eye,0xffffff,.002,.002,.014,.0011,.0011,.0011)
  let brow=[]
  for(let j=0;j<=10;j++){
   let X=k*(.011+.046*j/10),Y=ey+.017+.005*sin(pi*j/10)-.002*j/10
   let hit=new T.Raycaster(new V(X,Y,.3),new V(0,0,-1)).intersectObject(visage)[0]
   brow.push([X,Y,hit?hit.point.z:ez+.018])
  }
  let b=cord(head,0x39241c,brow,.0027);b.userData.side=k;brows.push(b)
  if(id===2||id===3){
   put(head,new T.TorusGeometry(.024,.00185,8,36),ink,k*ex,ey,ez+.026)
   cord(head,ink,[[k*.054,ey,ez+.026],[k*.073,ey+.003,.036],[k*.082,ey,-.012]],.002)
  }
 }
 if(id===2||id===3)block3(head,ink,0,ey+.006,ez+.026,.017,.003,.003)
 let hair=id===4?0x483630:0x241b1b
 oval(head,hair,0,.051,-.045,.088,.11,.077)
 if(girl){
  for(let s of [-1,1]){
   oval(head,hair,.076*s,.043,.014,.013,.056,.04)
   if(id===1)cord(head,hair,[[s*.072,.082,.035],[s*.074,.036,.056],[s*.071,-.043,.048],[s*.077,-.068,.069]],.004)
  }
  if(id!==4)for(let i=0;i<9;i++)oval(torso,hair,.105+.009*sin(i*2.3),.64-i*.032,.025+min(.16,i*.039),.029-i*.001,.044,.029)
 }
 if(id===0||id===2||id===5){
  for(let k of [-1,1])oval(head,hair,k*.074,.058,.013,.012,.039,.034)
 }
 let cap=joint(head,'Beanie',0,ey+.056,-.004)
 cap.rotation.x=-.17
 shell(cap,hat,[[-.025,.098,.119],[-.006,.101,.124],[.016,.101,.123],[.022,.096,.117],[.058,.092,.111],[.087,.068,.089],[.096,.04,.056],[.104,.001,.001]])
 shell(cap,hat,[[-.021,.101,.123],[-.019,.103,.126],[.009,.102,.125],[.013,.099,.124]],0,0,0,0)
 block3(cap,0xa8703b,.022,-.003,.124,.032,.023,.003)
 if(id===1||id===2)oval(cap,hat,0,.12,-.02,.038,.037,.038)
 let hip=girl?.166:.185, shoulder=girl?.182:.205
 shell(torso,c,[[-.095,hip,.144],[-.056,hip+.016,.155],[.10,hip,.144],[.24,hip-.01,.139],[.38,shoulder,.157],[.474,shoulder,.144],[.53,.167,.113],[.554,.092,.093]],0,0,0,8)
 oval(torso,ink,0,-.052,0,.188,.106,.134)
 oval(torso,c,0,.488,-.078,.212,.103,.154)
 shell(torso,c,[[.47,.15,.148],[.51,.149,.154],[.566,.124,.137],[.589,.104,.119]],0,0,.013,2)
 shell(torso,id===4?0xdf7c40:ink,[[.584,.107,.109],[.597,.112,.116],[.612,.103,.106]],0,0,.018,3)
 cord(torso,belt,[[0,-.08,.15],[0,.17,.142],[0,.38,.16],[0,.52,.167],[0,.595,.15]],.006)
 block3(torso,0xccccbd,0,.516,.175,.011,.034,.008)
 let pack=joint(torso,'Pack',0,.238,-.209)
 let bag=[0x2a4447,0x67362b,0x373437,0x355361,0x705436,0x3b4551][id]
 shell(pack,bag,[[-.283,.126,.074],[-.25,.185,.112],[-.148,.19,.129],[.159,.18,.119],[.25,.158,.103],[.27,.1,.05]])
 oval(pack,bag,0,.24,0,.193,.096,.133)
 shell(pack,bag,[[-.208,.119,.038],[-.18,.142,.062],[.061,.129,.066],[.081,.111,.046]],0,0,-.111,1)
 block3(pack,0xd59d58,0,0,-.179,.064,.043,.006)
 let roll=cyl(pack,id===0?0xcd7d33:ink,0,-.24,-.115,.064,.438);roll.rotation.z=pi/2
 const straps=joint(torso,"Harness")
 let limbs=[]
 for(let s of [-1,1]){
  cord(straps,ink,[[s*.145,.31,-.173],[s*.143,.554,-.04],[s*.138,.518,.111],[s*.133,.34,.146],[s*.146,.142,.105],[s*.184,.036,-.086]],.026)
  block3(straps,belt,s*.134,.324,.166,.049,.064,.018)
  block3(pack,ink,s*.098,.083,-.153,.034,.365,.013)
  block3(pack,0x7c7b6d,s*.098,.125,-.166,.044,.046,.014)
  put(pack,new T.TorusGeometry(.065,.011,8,20),ink,.139*s,-.24,-.115).rotation.y=pi/2
  if(s===1){cyl(pack,0x819599,.18,-.078,0,.043,.218);cyl(pack,ink,.18,.046,0,.035,.041)}
  const suffix=s<0?'R':'L'
  let thigh=joint(base,'Thigh'+suffix,.103*s,-.025),shin=joint(thigh,'Shin'+suffix,0,-.412,0),foot=joint(shin,'Foot'+suffix,0,-.416,0)
  shell(thigh,0x29313c,[[-.439,.079,.086],[-.39,.083,.094],[-.26,.091,.11],[-.09,.104,.119],[.013,.102,.105]],0,0,0,3)
  oval(shin,0x212d39,0,0,0,.081,.09,.089)
  shell(shin,0x222b33,[[-.384,.066,.07],[-.312,.073,.074],[-.252,.078,.08],[-.13,.084,.092],[-.029,.077,.085]],0,0,0,4)
  oval(foot,0x4a372d,0,.01,0,.071,.101,.099)
  oval(foot,0x403329,0,-.019,.054,.074,.064,.149)
  oval(foot,0x131b21,0,-.067,.05,.079,.036,.161)
  for(let j=0;j<4;j++)block3(foot,0x95745a,0,.043+j*.012,.098-j*.012,.09,.009,.014)
  let arm=joint(torso,'Arm'+suffix,(shoulder+.01)*s,.425,0),elbow=joint(arm,'Elbow'+suffix,0,-.317,0)
  oval(arm,c,0,-.021,0,.092,.118,.105)
  shell(arm,c,[[-.354,.079,.087],[-.257,.082,.094],[-.16,.091,.102],[-.04,.092,.099],[.032,.08,.082]],0,0,0,5)
  shell(elbow,c,[[-.298,.057,.058],[-.264,.067,.071],[-.127,.08,.084],[-.05,.079,.086],[.035,.077,.08]],0,0,0,4)
  const hand=glove(elbow,s,suffix)
  if(id===4&&s===1)lantern(elbow,0,-.637,.018)
  limbs.push({s,thigh,shin,foot,arm,elbow,hand})
 }
 if(id===1){
  block3(torso,ink,0,.276,.209,.196,.13,.081)
  cyl(torso,0x222627,0,.274,.273,.06,.112).rotation.x=pi/2
  for(let s of [-1,1])cord(torso,ink,[[.099*s,.266,.206],[.084*s,.426,.164],[.101*s,.561,.12]],.008)
 }
 if(id===3){
  block3(pack,0xb92923,0,-.071,-.178,.142,.108,.022)
  for(let j of [0,1])block3(pack,0xffffff,0,-.071,-.193,j?.026:.072,j?.072:.026,.006)
 }
 if(id===4)for(let i=0;i<5;i++)cyl(pack,0x896544,(i-2)*.055,.167,-.146,.026,.56+i*.02).rotation.z=.25
 root.rig={head,torso,base,limbs,facePose:attachExpression(id,head,visage,eyes,brows)}
 root.pose=(phase,stride=0,t=0,sitting=false)=>{
  base.position.x=0; base.position.y=.93-.039*stride*abs(cos(phase))-(sitting?.42:0)
  torso.rotation.set(.067+stride*.09+.012*sin(t*2+id),.095*stride*cos(phase),.023*stride*sin(phase))
  head.rotation.set(-.069+.024*sin(1.7*t),.123*sin(t*.78+id),.019*cos(t+id))
  for(let {s,thigh,shin,foot,arm,elbow,hand} of limbs){
   let q=s*cos(phase),r=s*sin(phase)
   thigh.rotation.x=sitting?-1.49:stride*(-.49*q-.15)
   shin.rotation.x=sitting?1.38:stride*(.14+.72*max(0,r))
   foot.rotation.x=-shin.rotation.x*.54
   hand(id===4&&s===1?.02:.21,0,0,false)
   arm.rotation.y=elbow.rotation.y=elbow.rotation.z=0
   arm.rotation.z=s*.09;arm.rotation.x=.12+.37*q*stride
   elbow.rotation.x=id===4&&s===1?-.77:-.35-.12*stride
  }
 }
 root.pose(0);return root
}
