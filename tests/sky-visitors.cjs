const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),T=require('../three.js')
const scene=new T.Scene(),decoration=new T.Group();scene.add(decoration)
scene.fog=new T.FogExp2(0xb6c8bb,.018);scene.add(new T.HemisphereLight(0xe8eeff,0x333333,.9))
const sunLight=new T.DirectionalLight(0xffe0af,4.2),cam=new T.PerspectiveCamera();cam.position.set(0,2,-5)
const c=vm.createContext({assert,console,T,V:T.Vector3,Math,scene,decoration,sunLight,sunDir:new T.Vector3(-.64,.58,-.42).normalize(),cam,
 at:6,eventNow:{task:'jaubari',length:62},elapsed:0,dist:5,course:d=>0,height:()=>0,x:.5,
 save:{sound:false,quality:2},mode:'walk',paused:false,document:{hidden:false},ac:null,matchMedia:()=>({matches:false}),
 rockMap:new T.Texture(),snowMap:new T.Texture(),atob})
vm.runInContext(fs.readFileSync('atmosphere.js','utf8'),c)
vm.runInContext(fs.readFileSync('performance.js','utf8'),c)
vm.runInContext(fs.readFileSync('weather-effects.js','utf8'),c)
const ascent=fs.readFileSync('ascent.js','utf8')
vm.runInContext(`
 const {sin,cos,min,max,abs,hypot}=Math,pi=Math.PI
 const clamp=(n,a,b)=>max(a,min(b,n)),smooth=(a,b,x)=>clamp((x-a)/(b-a),0,1)
 let hillTextures=[new T.Texture(),new T.Texture(),new T.Texture()],tiles=[]
 const mesh=(geo,mat)=>{const t=new T.Mesh(geo,mat);tiles.push(t);return t}
`+ascent.slice(ascent.indexOf('let dawnLevel'),ascent.indexOf('function buildSky'))+ascent.slice(ascent.indexOf('function buildPeaks'),ascent.indexOf('// Each flight')),c)

vm.runInContext(fs.readFileSync('alpine.js','utf8'),c)
vm.runInContext(`
 const base=sunDir.clone()
 const a=solarArc(base,0,6,new V()),b=solarArc(base,90,6,new V()),night=solarArc(base,90,14,new V())
 assert(a.distanceTo(base)<1e-8&&a.distanceTo(b)>.35&&Math.abs(b.length()-1)<1e-8&&b.y>.12)
 assert(night.distanceTo(base)<1e-8)
 const v={};let low=Infinity,high=-Infinity,minCloud=1,maxCloud=0,minRain=1,maxRain=0
 for(let i=0;i<600;i++){
  elapsed=i*.1;updateCinematicWeather(v,.1)
  low=Math.min(low,sunLight.intensity);high=Math.max(high,sunLight.intensity)
  minCloud=Math.min(minCloud,skyClimate.cloud.value);maxCloud=Math.max(maxCloud,skyClimate.cloud.value)
  minRain=Math.min(minRain,v.airClimate.rain);maxRain=Math.max(maxRain,v.airClimate.rain)
  assert.equal(skyClimate.storm.value,v.airClimate.storm)
  assert.equal(skyClimate.cloud.value,v.airClimate.cloud)
  assert(skyClimate.sun.value.distanceTo(sunDir)<1e-6)
 }
 assert(high-low>.3&&maxCloud-minCloud>.05&&maxRain-minRain>.25)
 assert(minCloud>=.88&&minRain>=.65,'heavy downpour stays under thick storm clouds')
 assert(sunDir.distanceTo(base)>.25,'visible time-lapse arc changes directional lighting')
 assert(v.cinematic.shafts.every(s=>s.axis.distanceTo(sunDir)<1e-6))
 assert(trailWetness.value>=.65);resetCinematicWeather();assert.equal(trailWetness.value,0);assert(sunDir.distanceTo(base)<1e-8);assert.equal(sunLight.intensity,4.2);assert.equal(scene.fog.density,.018)
 save.quality=0;buildPeaks(false)
 const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <map_fragment> #include <opaque_fragment>'}
 tiles[0].material.onBeforeCompile(shader)
 assert(shader.vertexShader.includes('vPeakPosition=position'))
 assert(shader.fragmentShader.includes('texture2D(peakRock,grainUV)'))
 assert(shader.fragmentShader.includes('if(peakDetail>.5)'))
 assert.equal(shader.uniforms.peakRock.value,rockMap)
`,c)
const walk=fs.readFileSync('ridgewalk.js','utf8')
vm.runInContext(`
 const pole10=()=>{},boundNPCOffset=o=>clamp(o,-1.05,1.05),approachValue=(v,t,d)=>v+clamp(t-v,-d,d)
 const moveNPCSolid=(a,b,x,z)=>({x,z}),clampActor=(p)=>p
 const finishBreak=()=>{},makeBreak=()=>null,pickTrailAction=()=>null,gesture=()=>false
 let clock=0
`+walk.slice(walk.indexOf('function visitorLookIntent'),walk.indexOf('function visitTourists'))+`
 const person=new T.Group();person.rig={head:new T.Group()};person.userData.setAction=()=>{};person.pose=()=>{}
 person.position.set(.8,0,-7)
 const guest={p:person,side:1,sideOffset:.8,d:7,id:1,name:'Mira',lines:[],step:0,rest:-1,walk:.8,physicsReady:true,shadow:new T.Group()}
 const expedition={clouds:[],birds:[],people:[guest]}
 dist=5.5;x=.8
 let first=guest.d
 for(let i=0;i<50;i++){elapsed+=.02;clock+=.02;ridgeWeather(expedition,.02)}
 assert(guest.d<first-.3,'nearby player does not lock the visitor in place')
 assert(Math.abs(person.rotation.y)<.001,'visitor faces the downhill trail rather than spinning')
 x=-.9;for(let i=0;i<20;i++){elapsed+=.02;ridgeWeather(expedition,.02)}
 assert(Math.abs(person.rotation.y)<.001&&Math.abs(guest.headLook)<=.47)
 assert(Math.abs(guest.sideOffset-1.05)<.05,'visitor stays in natural lane')
 console.log('Weather-driven clouds/sun/fog/rain, textured hill shader and natural visitor heading/gait passed.')
`,c)
