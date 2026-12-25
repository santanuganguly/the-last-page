// Polar terrain tiles. Positions are fixed in the world so that foothills pass
// in front of the distant summits when looking around or moving up the trail.
let hillTextures,mountainsReady
// Native binary terrain and external WebP maps replace the 3.5 MB JS/data-URI
// mountain bundle. All heights are byte-for-byte identical to the original.
const mountainDimensions=[[1536,120,225,650],[768,56,117,303],[512,48,77,166]]
function loadMountainAssets(){
 if(mountainsReady)return mountainsReady
 const small=currentDeviceQuality().kind==='mobile'||software
 const folder='textures/mountains/'
 const maps=mountainDimensions.map((_,i)=>new Promise((ok,no)=>{
  const name='peak-'+i+(i===0&&small?'-mobile':'')+'.webp'
  const t=load.load(folder+name,ok,undefined,no)
  t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=small?2:4
 }))
 const heights=fetch(folder+'heights.bin').then(r=>{
  if(!r.ok)throw Error('Mountain height data '+r.status)
  return r.arrayBuffer()
 }).then(buffer=>{
  const expected=mountainDimensions.reduce((n,[w,h])=>n+w*(h+1)*2,0)
  if(buffer.byteLength!==expected)throw Error('Incomplete mountain height data')
  const view=new DataView(buffer)
  let offset=0
  return mountainDimensions.map(row=>{
   const samples=new Int16Array(row[0]*(row[1]+1))
   for(let i=0;i<samples.length;i++,offset+=2)samples[i]=view.getInt16(offset,true)
   return [...row,samples]
  })
 })
 mountainsReady=Promise.all([heights,Promise.all(maps)]).then(([data,textures])=>{
  hillTextures=textures
  return data
 }).catch(e=>{mountainsReady=null;throw e})
 // initScene starts this work before constructing terrain; the current
 // loading batch still awaits it and displays a useful error if it fails.
 mountainsReady.catch(()=>{})
 return mountainsReady
}
let dawnLevel={value:1},alpineSun
let skyClimate={cloud:{value:.20},storm:{value:0},time:{value:0},flash:{value:0},detail:{value:1},sun:{value:new V(-.64,.58,-.42).normalize()}}
function buildSky(){
 cam.far=1320;cam.updateProjectionMatrix()
 const dark=at===11||at===15
 dawnLevel={value:at===17?.2:1}
 const start=typeof cinematicClimate==='function'?cinematicClimate(at,eventNow?.task,0,0):{storm:dark?.7:0,cloud:dark?.85:.22}
 skyClimate={cloud:{value:start.cloud},storm:{value:start.storm},time:{value:0},flash:{value:0},detail:{value:renderQuality()},sun:{value:sunDir.clone().normalize()}}
 const sky=new T.Mesh(new T.SphereGeometry(990,48,24),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  uniforms:{dawn:dawnLevel,storm:skyClimate.storm,cloud:skyClimate.cloud,airTime:skyClimate.time,flash:skyClimate.flash,sunDirection:skyClimate.sun},
  vertexShader:`varying vec3 ray;
  void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
  varying vec3 ray; uniform float dawn,storm,cloud,airTime,flash;uniform vec3 sunDirection;
  float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.103,.137,.097));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float noise(vec2 v){vec2 a=floor(v),t=fract(v);t=t*t*(3.-2.*t);
    return mix(mix(hash(a),hash(a+vec2(1,0)),t.x),mix(hash(a+vec2(0,1)),hash(a+1.),t.x),t.y);}
  void main(){
    vec3 n=normalize(ray);
    float h=clamp(n.y,0.,1.);
    vec3 sunny=mix(vec3(.89,.82,.70),vec3(.10,.32,.58),smoothstep(-.04,.88,h));
    vec3 col=mix(sunny,vec3(.075,.10,.15)+vec3(.12,.12,.13)*(1.-h),storm*.92);
    vec3 sun=normalize(sunDirection);
    float d=length(n-sun);
    col=mix(col,vec3(.022,.047,.12)+vec3(.43,.15,.06)*exp(-4.*h),1.-dawn);
    // Wind carries the same cloud field continuously across the sky. Cover
    // controls thickness and blocking of the sun rather than a flat tint.
    vec2 p=n.xz/max(.12,h+.10)*vec2(2.1,5.4)+vec2(airTime*.018,airTime*.007);
    float c=.52*noise(p)+.27*noise(2.17*p)+.13*noise(4.24*p)+.08*noise(9.4*p);
    float threshold=mix(.72,.17,cloud);
    float cover=smoothstep(threshold-.13,threshold+.13,c);
    float cloudLight=smoothstep(.27,.77,c);
    vec3 cloudColor=mix(vec3(.77,.81,.82),vec3(.98,.94,.85),cloudLight);
    cloudColor=mix(cloudColor,vec3(.065,.085,.13)+.11*cloudLight,storm*.94);
    cloudColor=mix(cloudColor,vec3(.11,.15,.24),1.-dawn);
    col=mix(col,cloudColor,cover*mix(.60,.97,cloud));
    float visibility=(1.-cover*.93)*(1.-storm*.85);
    col+=vec3(1.,.56,.24)*(exp(-d*4.)*.46+exp(-d*19.)*1.5)*visibility*dawn;
    col+=vec3(2.1,1.75,1.18)*(1.-smoothstep(.021,.029,d))*visibility*dawn;
    col+=flash*vec3(.45,.58,.77)*(.40+.60*cover);
    float star=smoothstep(.993,.9999,hash(floor(n.xz*330.)))*smoothstep(.1,.55,h);
    float moon=length(n-normalize(vec3(-.25,.54,-1.)));
    vec3 night=vec3(.003,.009,.032)+vec3(.019,.036,.068)*(1.-h)+vec3(.46,.68,1.)*(star+.28*exp(-moon*6.)+1.-smoothstep(.032,.035,moon))*(1.-cover*.87)+cover*vec3(.055,.075,.11)+flash*vec3(.32,.42,.62);
    col=mix(night,col,smoothstep(.04,.2,dawn));
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
  }`
 }))
 sky.renderOrder=-50;sky.frustumCulled=false
 sky.onBeforeRender=()=>sky.position.copy(cam.position)
 scene.add(sky)
 const owner=scene
 Stream.track(loadMountainAssets().then(data=>{
  if(scene!==owner)return
  buildPeaks(dark,data)
 }),'mountains')
}
function buildPeaks(dark,data=alpineData){
 const q=renderQuality(),jump=q===0?4:software||q===1?2:1
 const previous=buildPeaks.cache
 if(previous&&previous.jump!==jump)for(const g of previous.tiles)g.dispose()
 const cache=previous?.jump===jump?previous:{jump,tiles:[]}
 buildPeaks.cache=cache
 data.forEach(([width,rows,r0,r1,bytes],tier)=>{
  const sample=typeof bytes==='string'?new Int16Array(Uint8Array.from(atob(bytes),c=>c.charCodeAt(0)).buffer):bytes
  // Real-time lit StandardMaterial so Himalayan peaks receive directional sun/dawn/storm lighting
  const mat=new T.MeshStandardMaterial({map:hillTextures[tier],roughness:.95,metalness:0,side:T.DoubleSide,fog:false})
  mat.onBeforeCompile=sh=>{
   sh.uniforms.dawn=dawnLevel;sh.uniforms.storm=typeof skyClimate==='undefined'?{value:dark?1:0}:skyClimate.storm;sh.uniforms.cloud=typeof skyClimate==='undefined'?{value:.2}:skyClimate.cloud;sh.uniforms.haze={value:.055+(2-tier)*.028};sh.uniforms.peakDetail=typeof skyClimate==='undefined'?{value:0}:skyClimate.detail
   sh.uniforms.peakRock={value:typeof rockMap==='undefined'?null:rockMap};sh.uniforms.peakSnow={value:typeof snowMap==='undefined'?null:snowMap}
   sh.vertexShader='varying vec3 vPeakPosition;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vPeakPosition=position;')
   sh.fragmentShader='uniform float dawn,storm,cloud,haze,peakDetail;uniform sampler2D peakRock,peakSnow;varying vec3 vPeakPosition;\n'+sh.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    // Keep the original mountain photograph's rock/snow boundaries while
    // layering the game's own repeating terrain textures in metre-space.
    // One extra filtered lookup on Low; a second on Medium/High.
    vec2 grainUV=vec2(vPeakPosition.x*.083+vPeakPosition.z*.037,
                     vPeakPosition.y*.11-vPeakPosition.z*.041);
    float rockGrain=dot(texture2D(peakRock,grainUV).rgb,vec3(.299,.587,.114));
    float snowGrain=rockGrain;
    if(peakDetail>.5)snowGrain=dot(texture2D(peakSnow,grainUV*.57).rgb,vec3(.299,.587,.114));
    float snowMask=smoothstep(.22,.72,dot(diffuseColor.rgb,vec3(.299,.587,.114)));
    float detail=mix(rockGrain,snowGrain,snowMask);
    diffuseColor.rgb*=.80+.39*detail;
    diffuseColor.rgb*=mix(vec3(.24,.30,.48),vec3(1.08),dawn);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.38,.47),storm*.38);
   `).replace('#include <opaque_fragment>',`
    // A little aerial perspective lifts remote shaded ridges out of black.
    outgoingLight=mix(outgoingLight,vec3(.32,.41,.48)*mix(.15,1.,dawn),clamp(haze+cloud*.12+storm*.09,0.,.36));
    #include <opaque_fragment>
   `)
  }
  // Radial samples govern the profile of steep slopes. Keep twice as many
  // on Low to avoid tall, stretched cliff faces while thinning angular detail.
  const radialJump=Math.min(2,jump)
  for(let sector=0;sector<16;sector++){
   const a=sector*width/16,b=a+width/16,cols=(b-a)/jump
   const index=tier*16+sector
   let g=cache.tiles[index]
   if(!g){
   g=new T.PlaneGeometry(1,1,cols,rows/radialJump)
   const p=g.attributes.position,uv=g.attributes.uv,n=g.attributes.normal
   const point=(u,v,out)=>{
    const r=r0+(r1-r0)*v/rows,angle=2*pi*u/width
    return out.set(r*sin(angle),sample[v*width+((u%width+width)%width)]/90,-r*cos(angle))
   }
   const left=new V(),right=new V(),inside=new V(),outside=new V(),normal=new V()
   for(let i=0;i<p.count;i++){
    const u=a+(i%(cols+1))*jump,v=Math.floor(i/(cols+1))*radialJump
    let r=r0+(r1-r0)*v/rows,angle=2*pi*u/width
    p.setXYZ(i,r*sin(angle),sample[v*width+(u%width)]/90,-r*cos(angle))
    uv.setXY(i,u/width,1-v/rows)
    // Use the same adjacent height samples on either side of a tile seam.
    // This avoids the vertical lighting stripes caused by per-tile normals.
    point(u-jump,v,left);point(u+jump,v,right)
    point(u,max(0,v-radialJump),inside);point(u,min(rows,v+radialJump),outside)
    normal.crossVectors(right.sub(left),outside.sub(inside)).normalize()
    n.setXYZ(i,normal.x,normal.y,normal.z)
   }
   g.computeBoundingSphere();cache.tiles[index]=g
   }
   const tile=mesh(g,mat,0,0,20)
   tile.userData.sharedPeakGeometry=true
   tile.rotation.y=at===17?0:at===4?-.04:at===6?(eventNow.task==='tonglu'?-.62:1.34):at===8?-.28:.38
   tile.name=['Glacial summit','Far ridge','Valley spur'][tier]
  }
 })
}
// Each flight has a matching walk surface. The camera rounds the vertical edge
// over a short distance, while boots land on the actual stone tread.
let flights=[]
function grade(theme){
 flights=[]
 const spans=theme===6?(eventNow?.task==="jaubari"?[]:[[4,4],[31,5]]):theme===14?[[17,5],[29,4]]:theme===8?[[2,5],[32,9]]:theme===4?[[1.65,11],[15.5,9],[24,12]]:
  theme===17?[[1.4,15],[11,12],[19.8,12],[29,12],[38.5,12],[49,8]]:
  theme===11?[[3,7],[11,6]]:[[1.8,12],[10.6,10],[18,11],[26,9],[36,14],[47,10]]
 for(const [start,n] of spans){
  const depth=theme===17?.49:.54,rise=theme===17?.176:.145
  flights.push({start,n,depth,rise,end:start+n*depth})
 }
}
function elevation(d,rounded=false){
 let level=.026*d-(at===6&&eventNow?.task==="jaubari"?.126*d:0)
 for(const f of flights){
  const u=(d-f.start)/f.depth
  if(u<-.5)break
  const index=Math.floor(u+.5)
  const count=rounded?index+smooth(-.44,.44,u-index):Math.floor(u)+1
  level+=f.rise*clamp(count,0,f.n)-.026*clamp(d-f.start,0,f.end-f.start)
 }
 return level
}
function onSteps(d){return flights.some(f=>d>=f.start&&d<f.end)}
function buildStairs(){
 const position=[],uv=[],colors=[],snowiness=[]
 function face(points,k,snow,wall=false){
  for(const i of [0,1,2,0,2,3]){
   const [x,y,z]=points[i]
   position.push(x,y,z)
   uv.push((x+z*.19)*.68,wall?y*1.4:-z*.65)
   let v=k*(wall&&i<2?.51:1)
   colors.push(v*.96,v*.99,v*1.03)
   snowiness.push(snow)
  }
 }
 // Bevel the four corners and top edge of each irregular slab.
 function slab(l,r,d,end,Y,curb){
  const cuts=Array.from({length:8},()=>.018+random()**2*(curb?.084:.144))
  const tilt=(random()-.5)*.064,tiltZ=(random()-.5)*.062
  const edge=(j,off,dy)=>{
   let a=l+off,b=r-off,c=d+off,e=end-off
   const t=[[a+cuts[0],c],[b-cuts[1],c],[b,c+cuts[2]],[b,e-cuts[3]],[b-cuts[4],e],[a+cuts[5],e],[a,e-cuts[6]],[a,c+cuts[7]]][j]
   return [course(t[1])+t[0],Y+dy+tilt*(t[0]-l)+tiltZ*(t[1]-d),-t[1]]
  }
  const h=.012+random()*.022,v=.46+.64*random()
  const snow=greenTrail()?.025:at===6?.87:clamp((curb?.94:.19)+.14*random()+(at>=11?.22:0)+max(0,abs((l+r)/2)-.62)*.39,0,1)
  const center=[course((d+end)/2)+(l+r)/2,Y+.006,-(d+end)/2]
  for(let j=0;j<8;j++){
   const m=(j+1)%8
   face([edge(j,0,-.33),edge(m,0,-.33),edge(m,0,-h),edge(j,0,-h)],v*.57,.02,true)
   face([edge(j,0,-h),edge(m,0,-h),edge(m,h,0),edge(j,h,0)],v*.94,snow*.73)
   face([edge(j,h,0),edge(m,h,0),center,center],v,snow)
  }
 }
 for(const f of flights){
  for(let i=0;i<f.n;i++){
   const d=f.start+i*f.depth,Y=elevation(d+.02),end=d+f.depth
   let width=1.25+.042*sin(d*.93)
   const count=3+Math.floor(random()*2)
   let l=-width
   for(let j=1;j<=count;j++){
    const r=j===count?width:width*(2*j/count-1)+.28*(random()-.5)
    let broken=random()<.14
    if(broken){
     let split=(l+r)/2
     slab(l+.008,split-.012,d+.034,end-.027,Y-.061,false)
     slab(split+.004,r-.01,d+.009,end-.017,Y-.018,false)
    }else slab(l+.008,r-.008,d+random()*.032,end-.007,Y+.037*random(),false)
    l=r
   }
   for(let side of [-1,1]){
    if(random()<.19)continue
    let w=.15+random()*.17
    slab(side<0?-width-w:width,side<0?-width:width+w,d+.004,end-.004,Y+.055+random()*.045,true)
   }
  }
 }
 if(!position.length)return
 const geo=new T.BufferGeometry()
 for(const [k,arr,n] of [['position',position,3],['uv',uv,2],['color',colors,3],['frost',snowiness,1]])
  geo.setAttribute(k,new T.Float32BufferAttribute(arr,n))
 geo.computeVertexNormals()
 const mat=new T.MeshStandardMaterial({map:rockMap,normalMap:bump,normalScale:new T.Vector2(.45,.45),roughness:.88,metalness:0,vertexColors:true,side:T.DoubleSide})
 mat.onBeforeCompile=s=>{
  s.uniforms.ice={value:snowMap};s.uniforms.wear={value:earth}
  s.vertexShader='attribute float frost; varying float white;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwhite=frost;')
  s.fragmentShader='varying float white; uniform sampler2D ice,wear;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   float f=texture2D(wear,vMapUv*.53).r;
   vec3 stone=diffuseColor.rgb*vec3(1.18,1.22,1.25)+.04;
   vec3 powder=texture2D(ice,vMapUv*1.16).rgb;
   diffuseColor.rgb=mix(stone,powder,smoothstep(.29,.44,white-f*1.24+.094));
  `)
 }
 const stairs=mesh(geo,mat,0,0,0)
 stairs.name='Stone stair flights';stairs.receiveShadow=true;stairs.castShadow=true
}

// Right hand and telescoping pole. The shaft swings forward on the left step.
let walkingRig,grip
function equipPole(){
 walkingRig=joint(decoration,'Hiker')
 grip=joint(walkingRig,'Right glove')
 const nylon=0x182431,rubber=0x26313a
 const sleeve=joint(grip,'Shell sleeve',.025,-.027,.056)
 sleeve.rotation.set(-.93,-.23,.36)
 shell(sleeve,coats[0],[[-.32,.09,.088],[-.18,.078,.083],[-.072,.072,.071],[-.022,.057,.059]],0,0,0,4)
 cyl(sleeve,nylon,0,-.014,0,.057,.044,.054)
 cyl(sleeve,0x4b5355,0,-.021,0,.058,.006)
 const pole=joint(grip,'Pole')
 cyl(pole,0xa69c89,0,-.704,0,.007,1.18,.01)
 cyl(pole,0xb15523,0,-.244,0,.011,.20)
 for(const n of [-.147,-.177,-.317])cyl(pole,nylon,0,n,0,.0115,.012)
 shell(pole,rubber,[[-.15,.014,.014],[-.102,.022,.027],[-.063,.019,.024],[.025,.021,.029],[.065,.025,.032],[.08,.023,.029]])
 oval(pole,nylon,0,.076,0,.027,.011,.033)
 cyl(pole,0xcf6c2b,0,.066,0,.025,.005)
 oval(grip,nylon,.024,-.007,.012,.042,.063,.049)
 for(let j=0;j<4;j++){
  const y=.032-j*.024
  oval(grip,rubber,.003,y,-.027,.038,.016,.022)
  oval(grip,nylon,-.023,y,.003,.016,.015,.036).rotation.y=-.19
 }
 oval(grip,0x303b41,-.008,.013,.033,.019,.046,.021).rotation.z=.66
 cord(grip,0x0e181e,[[.008,.067,.024],[-.014,.028,.059],[.015,-.074,.073],[.069,-.062,.027],[.02,.055,0]],.005)
}
function swingPole(p,gait){
 walkingRig.visible=gait>.02
 if(!walkingRig.visible)return
 walkingRig.position.copy(cam.position);walkingRig.quaternion.copy(cam.quaternion)
 // Move the grip and glove together. Recover the pole on the upswing.
 const u=(p/(2*pi)+.5)%1,k=clamp((u-.56)/.44,0,1)
 const push=(.28-u+smooth(0,1,k))*gait
 const lift=sin(pi*k)**2*gait
 const reach=.53+.24*push,edge=Math.tan(cam.fov*pi/360)*reach
 grip.position.set(min(.40,edge*cam.aspect*.79),-edge*(1.27-.51*gait-.14*lift+.035*sin(p*2)), -reach)
 grip.rotation.set(.76*push-.13,-.13+.045*cos(p),.04+.04*sin(p))
}
