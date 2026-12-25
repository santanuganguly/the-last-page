// Game-weather effects: one tree vertex deformation, one leaf instance batch
// and a bounded group of world-space light shafts. No raymarch, postprocess
// render target, extra asset download or per-tree CPU animation.
const trailAir={time:{value:0},strength:{value:.15}}
const trailWetness={value:0}
function cinematicClimate(theme,task,t,whiteout=0){
 const wet=['shops','jaubari','wood','tent'].includes(task)
 const wave=.5+.5*Math.sin(t*.113+theme*.67)
 const storm=Math.max(whiteout,wet?.72+.26*wave:theme===11||theme===15?.56+.21*wave:0)
 const cloud=Math.min(1,Math.max(.14+.25*wave,storm*.88+.17,wet?.88+.12*wave:0))
 const rain=wet?.65+.35*wave:0
 const gust=.5+.5*Math.sin(t*.63+.55*Math.sin(t*.23))
 const wind=Math.min(1,.17+.25*gust+storm*(.34+.24*gust))
 const winter=theme>=11||['tonglu','pond','flags'].includes(task)
 return {wet,storm,wind,gust,winter,cloud,rain}
}
// Time-lapse the sun along a bounded daytime arc. The story keeps its
// named time of day: night stays night, the summit sunrise rises slowly.
function solarArc(base,t,theme,out){
 if(theme===14)return out.copy(base)
 const p=Math.max(0,Math.min(1,t/180)),azimuth=Math.atan2(base.x,-base.z)+1.20*p
 const elevation=Math.max(.12,Math.asin(Math.max(-1,Math.min(1,base.y)))+(theme===17?.32*p:.18*Math.sin(Math.PI*p)-.12*p))
 return out.set(Math.sin(azimuth)*Math.cos(elevation),Math.sin(elevation),-Math.cos(azimuth)*Math.cos(elevation))
}
function windTreeMaterial(mat,local){
 const m=mat.clone(),previous=mat.onBeforeCompile
 m.userData.clonedOwned=true
 m.onBeforeCompile=(shader,renderer)=>{
  previous?.call(m,shader,renderer)
  shader.uniforms.trailWindTime=trailAir.time;shader.uniforms.trailWindStrength=trailAir.strength
  shader.uniforms.trailTreeLocal={value:local}
  shader.vertexShader='uniform float trailWindTime,trailWindStrength;uniform mat4 trailTreeLocal;\n'+shader.vertexShader
  // Calculate one world-scaled bend after instance placement. Normalized
  // height keeps each trunk rooted, and nearby trees receive different phases.
  shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',T.ShaderChunk.project_vertex.replace('mvPosition = modelViewMatrix * mvPosition;',`
    float h=clamp((trailTreeLocal*vec4(transformed,1.)).y,0.,1.);
    float branch=max(.0,h-.09);
    float phase=trailWindTime*1.7+mvPosition.x*.32+mvPosition.z*.19;
    float wave=.65+.25*sin(phase)+.1*sin(phase*2.4);
    vec3 trailBend=vec3(.64,.0,.24)*branch*branch*trailWindStrength*wave;
    mvPosition.xyz+=trailBend;
    mvPosition = modelViewMatrix * mvPosition;
  `))
  shader.vertexShader=shader.vertexShader.replace('#include <worldpos_vertex>',T.ShaderChunk.worldpos_vertex.replace('worldPosition = modelMatrix * worldPosition;','worldPosition.xyz += trailBend;\n worldPosition = modelMatrix * worldPosition;'))
 }
 m.customProgramCacheKey=()=> 'sandakphu-rooted-wind-v1'
 return m
}
function leafGeometry(){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute([0,-.5,0,-.27,-.05,.045,-.18,.26,.03,0,.52,-.015,.22,.25,.05,.28,-.06,.06,0,0,-.035],3))
 g.setIndex([6,0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0]);g.computeVertexNormals()
 return g
}
function makeCinematicWeather(v){
 const leafMesh=new T.InstancedMesh(leafGeometry(),new T.MeshLambertMaterial({side:T.DoubleSide,color:0xffffff}),56)
 leafMesh.name='Windborne leaves';leafMesh.frustumCulled=false;leafMesh.castShadow=false;leafMesh.receiveShadow=false
 leafMesh.count=0;leafMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);decoration.add(leafMesh)
 const leaves=[],colors=[0x956d3a,0x99643b,0x625b35,0x777d49,0xb08c49,0x54704a]
 const pose=new T.Object3D()
 for(let i=0;i<56;i++)leafMesh.setColorAt(i,new T.Color(colors[i%colors.length]))
 const shafts=[],profile=trailIdentity(at,eventNow?.task)
 for(let i=0;i<6;i++){
  const d=5+i*8.6, X=course(d)+(i%2?2.45:-2.35)+.65*Math.sin(i*4.1)
  const width=1.2+(i%3)*.55,length=8.6+(i%3)*1.5
  const m=new T.ShaderMaterial({
   uniforms:{strength:{value:0},tint:{value:new T.Color(profile.sun)},phase:{value:i*.9}},
   transparent:true,depthTest:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
   vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 v;uniform float strength,phase;uniform vec3 tint;
    void main(){float edge=pow(max(0.,sin(v.x*3.14159265)),2.6);
    float endFade=smoothstep(0.,.21,v.y)*(1.-smoothstep(.68,1.,v.y));
    float rays=.62+.23*sin(v.x*15.+phase)+.15*cos(v.x*27.-phase*1.7);
    gl_FragColor=vec4(tint,strength*edge*endFade*rays);}`
  })
  const beam=new T.Mesh(new T.PlaneGeometry(width,length),m)
  beam.name='Feathered volumetric sun shaft';beam.renderOrder=3;beam.visible=false
  const bottom=new V(X,height(X,d,true)+.18,-d),axis=sunDir.clone().normalize()
  beam.position.copy(bottom).addScaledVector(axis,length*.5)
  decoration.add(beam);shafts.push({beam,axis,bottom,length})
 }
 // A distant bolt is a handful of world-space line segments, not a
 // flashing overlay. Mountains and buildings naturally hide it.
 const boltGeometry=new T.BufferGeometry()
 const boltPoints=new T.Float32BufferAttribute(new Float32Array(16*3*2),3)
 boltPoints.setUsage(T.DynamicDrawUsage);boltGeometry.setAttribute('position',boltPoints);boltGeometry.setDrawRange(0,0)
 const bolt=new T.LineSegments(boltGeometry,new T.LineBasicMaterial({color:0xd6e6ff,transparent:true,opacity:0,depthWrite:false}))
 bolt.name='Distant lightning';bolt.visible=false;bolt.frustumCulled=false;decoration.add(bolt)
 const baseSun=scene.userData.cinematicSunBase??=sunLight.intensity
 const baseDirection=scene.userData.cinematicSunDirection??=sunDir.clone()
 const baseColor=scene.userData.cinematicSunColor??=sunLight.color.clone()
 const baseFog=scene.fog?.color.clone()
 const fogDensity=scene.fog?.density||0
 if(baseFog)scene.userData.cinematicFogBase={color:baseFog,density:fogDensity}
 const hemi=scene.children.find(o=>o.isHemisphereLight)
 const hemiColor=hemi?.color.clone(),hemiBase=hemi?.intensity
 if(hemi)scene.userData.cinematicHemiBase={hemi,color:hemiColor,intensity:hemiBase}
 return {leafMesh,leaves,pose,shafts,bolt,baseSun,baseDirection,baseColor,baseFog,fogDensity,hemi,hemiColor,hemiBase,cloudTint:new T.Color(0x9aaac2),fogTint:new T.Color(0x536476),seed:at*1247+631,t:0,nextFlash:4.8+at*.18,flashAge:9,thunderAt:Infinity,
  axes:new T.Matrix4(),toward:new V(),right:new V(),normal:new V()}

}
function climateRandom(s){return ((s.seed=Math.imul(1664525,s.seed)+1013904223>>>0)/4294967296)}
function spawnLeaf(s,wind,winter){
 const r=()=>climateRandom(s),D=dist+(r()-.44)*25,side=r()<.5?-1:1
 const X=course(D)+side*(1.6+r()*6.0),ground=height(X,D,true)
 return {x:X,y:ground+1.3+r()*4.9,z:-D,ground,age:0,life:3.5+r()*4.2,phase:r()*6.28,
  size:(winter?.05:.10)+r()*.085,fall:.35+r()*.55,drift:.7+r()*.8,spin:(r()-.5)*3}
}
// Original thunder sound effect, using the already allocated weather-noise
// buffer. Filter and envelope it into a distant rolling thunder clap.
function distantThunder(power){
 if(!ac||!save.sound||paused||document.hidden||mode!=='walk')return
 const now=ac.currentTime
 for(const [filter,level,attack,tail] of [[115,.19,.13,2.65],[360,.075,.035,.68]]){
  const [src,g]=noise(filter)
  src.loop=true;g.setValueAtTime(.0001,now)
  g.linearRampToValueAtTime(level*power,now+attack)
  g.exponentialRampToValueAtTime(.0001,now+tail)
  src.start(now,Math.random()*1.5);src.stop(now+tail+.04)
 }
}
function lightningState(s,climate,dt,reduced=false){
 s.t+=dt
 let thunder=false,strike=false
 if(climate.storm>.35&&s.t>=s.nextFlash){
  s.flashAge=0;strike=true;s.nextFlash=s.t+13+climateRandom(s)*14
  s.thunderAt=s.t+1.15+climateRandom(s)*1.8
 }
 s.flashAge+=dt
 if(s.t>=s.thunderAt){s.thunderAt=Infinity;thunder=true}
 // A single soft lighting pulse (rather than screen-white strobe).
 const flash=reduced?0:Math.max(0,1-s.flashAge/.58)*Math.min(.52,climate.storm*.68)
 return {flash,thunder,strike}
}
function placeLightning(s){
 const r=()=>climateRandom(s),sign=r()<.5?-1:1
 const X=course(dist)+sign*(32+r()*38),Z=-dist-45-r()*36,Y=height(course(dist),dist)+45+r()*15
 const p=s.bolt.geometry.attributes.position
 let px=X,py=Y,pz=Z,index=0
 const add=(ax,ay,az,bx,by,bz)=>{p.setXYZ(index++,ax,ay,az);p.setXYZ(index++,bx,by,bz)}
 for(let i=0;i<9;i++){
  const nx=px+(r()-.5)*6,ny=py-3.2-r()*2.7,nz=pz+(r()-.5)*2.6
  add(px,py,pz,nx,ny,nz)
  if(i===2||i===5){const ex=nx+sign*(3+r()*5);add(nx,ny,nz,ex,ny-4,nz+1.8);add(ex,ny-4,nz+1.8,ex+sign*3,ny-9,nz+2.1)}
  px=nx;py=ny;pz=nz
 }
 s.bolt.geometry.setDrawRange(0,index);p.needsUpdate=true
}
function updateCinematicWeather(v,dt){
 if(!v||!decoration||!scene||!sunLight)return
 const s=v.cinematic??=makeCinematicWeather(v)
 const c=cinematicClimate(at,eventNow.task,elapsed,v.storm?.power||0)
 solarArc(s.baseDirection,elapsed,at,sunDir)
 const q=renderQuality(),reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
 trailAir.time.value=elapsed;trailAir.strength.value=reduced?c.wind*.35:c.wind
 trailWetness.value=c.rain
 v.airClimate=c
 const {flash,thunder,strike}=lightningState(s,c,dt,reduced)
 if(strike&&!reduced)placeLightning(s)
 s.bolt.visible=flash>.14;s.bolt.material.opacity=Math.min(.84,flash*1.45)
 // Weather, sky, sun, ambient fill and visibility share this envelope.
 sunLight.intensity=s.baseSun*Math.max(.06,1-.63*c.cloud-.31*c.storm)+flash*3.2
 sunLight.color.copy(s.baseColor).lerp(s.cloudTint,c.cloud*.62)
 if(s.hemi){s.hemi.color.copy(s.hemiColor).lerp(s.cloudTint,c.storm*.28);s.hemi.intensity=s.hemiBase*(1-.43*c.storm)+flash*.32}
 if(scene.fog&&s.baseFog&&!(v.storm?.power>0||v.storm?.locked)&&eventNow.task!=='loop'){
  scene.fog.color.copy(s.baseFog).lerp(s.fogTint,Math.min(.8,c.cloud*.33+c.storm*.42))
  scene.fog.density=s.fogDensity+.009*c.cloud+.019*c.storm
 }
 if(typeof skyClimate!=='undefined'){
  skyClimate.cloud.value=c.cloud;skyClimate.storm.value=c.storm;skyClimate.time.value=elapsed
  skyClimate.flash.value=flash;skyClimate.sun.value.copy(sunDir);skyClimate.detail.value=q
 }
 if(thunder)distantThunder(c.storm)
 // Keep the storm leaves and trees responding to the same gust.
 const count=(c.winter?[5,11,20]:[14,30,56])[q]
 s.leafMesh.count=reduced?0:count
 if(!reduced){
  for(let i=0;i<count;i++){
   let a=s.leaves[i]
   if(!a){a=s.leaves[i]=spawnLeaf(s,c.wind,c.winter);a.age=i/count*a.life*.7}
   a.age+=dt
   const flutter=Math.sin(elapsed*2.2+a.phase)
   a.x+=dt*(.45+2.1*c.wind)*a.drift+dt*.21*flutter
   a.z+=dt*(.18+.87*c.wind)*a.drift
   a.y-=dt*(a.fall+.12*flutter)
   if(a.age>=a.life||a.y<a.ground||Math.abs(a.z+dist)>23)a=s.leaves[i]=spawnLeaf(s,c.wind,c.winter)
   const fade=Math.min(1,a.age*3,(a.life-a.age)*2)
   s.pose.position.set(a.x,a.y,a.z);s.pose.rotation.set(a.phase+elapsed*a.spin,elapsed*.8+a.phase,flutter*.85+a.phase)
   s.pose.scale.setScalar(a.size*Math.max(0,fade));s.pose.updateMatrix();s.leafMesh.setMatrixAt(i,s.pose.matrix)
  }
  s.leafMesh.instanceMatrix.needsUpdate=true
 }
 // Soft scene-space shafts occlude behind actual 3D geometry and are captured
 // by photo mode. More distant shafts are culled, Low uses only two.
 const {axes,toward,right,normal}=s
 const available=[2,4,6][q],daylight=at===14?.12:at===17?.87:1
 for(let i=0;i<s.shafts.length;i++){
  const {beam,axis,bottom,length}=s.shafts[i]
  axis.copy(sunDir);beam.position.copy(bottom).addScaledVector(axis,length*.5)
  const distance=beam.position.distanceTo(cam.position)
  beam.visible=i%Math.max(1,Math.ceil(6/available))===0&&distance<24
  if(!beam.visible)continue
  toward.copy(cam.position).sub(beam.position).normalize();right.crossVectors(axis,toward)
  if(right.lengthSq()<1e-6)right.set(1,0,0);else right.normalize()
  normal.crossVectors(right,axis).normalize();axes.makeBasis(right,axis,normal)
  beam.quaternion.setFromRotationMatrix(axes)
  beam.material.uniforms.strength.value=(q===0?.042:.075)*daylight*(1-.88*c.cloud)*Math.min(1,(24-distance)/6)
 }
}
function resetCinematicWeather(){
 trailAir.strength.value=.15;trailWetness.value=0
 if(typeof scene!=='undefined'&&scene?.userData?.cinematicSunBase!==undefined&&typeof sunLight!=='undefined'&&sunLight)
  {sunLight.intensity=scene.userData.cinematicSunBase; if(scene.userData.cinematicSunColor)sunLight.color.copy(scene.userData.cinematicSunColor)
   if(scene.userData.cinematicSunDirection){sunDir.copy(scene.userData.cinematicSunDirection);sunLight.position.copy(sunLight.target.position).addScaledVector(sunDir,55);if(typeof skyClimate!=='undefined')skyClimate.sun.value.copy(sunDir)}
  }
 if(typeof scene!=='undefined'&&scene?.userData){
  const f=scene.userData.cinematicFogBase,h=scene.userData.cinematicHemiBase
  if(f&&scene.fog){scene.fog.color.copy(f.color);scene.fog.density=f.density}
  if(h){h.hemi.color.copy(h.color);h.hemi.intensity=h.intensity}
 }
}
