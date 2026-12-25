const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),T=require('../three.js')
const scene=new T.Scene(),decoration=new T.Group();scene.add(decoration)
const sunLight=new T.DirectionalLight(0xffe2a0,4.2),cam=new T.PerspectiveCamera();cam.position.set(0,2,-5)
const c=vm.createContext({assert,console,T,V:T.Vector3,Math,scene,decoration,sunLight,sunDir:new T.Vector3(-.64,.58,-.42).normalize(),cam,
 at:8,eventNow:{task:'shops'},elapsed:0,dist:5,course:d=>.6*Math.sin(d*.1),height:(x,d)=>.08*d+.02*x,
 save:{sound:false,quality:2},mode:'walk',paused:false,document:{hidden:false},
 ac:null,matchMedia:()=>({matches:false})})
vm.runInContext(fs.readFileSync('atmosphere.js','utf8'),c)
vm.runInContext(fs.readFileSync('performance.js','utf8'),c)
vm.runInContext(fs.readFileSync('weather-effects.js','utf8'),c)
vm.runInContext(`
 const v={};assert.equal(chooseDeviceQuality({mobile:true,touch:5,shortEdge:390,cores:8,memory:4}).quality,0)
 assert.equal(chooseDeviceQuality({coarse:true,touch:5,shortEdge:768,cores:8,memory:8}).quality,1)
 assert.equal(chooseDeviceQuality({touch:10,shortEdge:768,cores:8,memory:16}).quality,2)
 assert.equal(chooseDeviceQuality({mobile:false}).kind,'desktop')
 save.qualityMode='auto';assert.equal(selectedQuality(),2)
 save.qualityMode='manual';save.quality=1;assert.equal(renderQuality(),1)
 const rain=cinematicClimate(8,'shops',4),calm=cinematicClimate(4,'tea',4),storm=cinematicClimate(6,'tonglu',4,1)
 assert(rain.storm>0&&storm.wind>calm.wind&&calm.storm===0)
 const state={seed:17,t:0,nextFlash:2,flashAge:9,thunderAt:Infinity}
 let pulses=0,rumbles=0,lastStrike=-100
 for(let i=0;i<3000;i++){
  const l=lightningState(state,rain,.02)
  assert(l.flash>=0&&l.flash<=.52)
  if(l.strike){assert(state.t-lastStrike>=12.99);lastStrike=state.t;pulses++}
  if(l.thunder)rumbles++
 }
 assert(pulses>1&&rumbles>=pulses-1&&rumbles<=pulses)
 const reduced=lightningState({seed:11,t:0,nextFlash:0,flashAge:9,thunderAt:Infinity},storm,.01,true)
 assert.equal(reduced.flash,0)
 const m=windTreeMaterial(new T.MeshStandardMaterial(),new T.Matrix4())
 const shader={uniforms:{},vertexShader:'#include <project_vertex>\\n#include <worldpos_vertex>'}
 m.onBeforeCompile(shader)
 assert.equal(shader.uniforms.trailWindTime,trailAir.time)
 assert(shader.vertexShader.includes('branch*branch*trailWindStrength'))
 assert(shader.vertexShader.includes('worldPosition.xyz += trailBend'))
 for(let q=0;q<3;q++){
  save.quality=q
  for(let i=0;i<360;i++){elapsed+=.033;updateCinematicWeather(v,.033)}
  assert(v.cinematic.leafMesh.count===[14,30,56][q])
  assert(v.cinematic.leafMesh.instanceMatrix.array.every(Number.isFinite))
  assert(v.cinematic.shafts.filter(a=>a.beam.visible).length<=[2,4,6][q])
  assert(v.cinematic.shafts.every(a=>a.beam.quaternion.toArray().every(Number.isFinite)))
 }
 assert.equal(decoration.children.filter(o=>o.name==='Windborne leaves').length,1)
 placeLightning(v.cinematic)
 assert.equal(v.cinematic.bolt.geometry.drawRange.count,26)
 assert(v.cinematic.bolt.geometry.attributes.position.array.every(Number.isFinite))
 resetCinematicWeather();assert.equal(sunLight.intensity,4.2)
 console.log('Device detection, automatic/manual graphics, storm timing, no strobe, tree shader, tier-limited leaves and world-space light shafts passed.')
`,c)
