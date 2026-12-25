const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),T=require('../three.js')
const scene=new T.Scene(),sunLight=new T.DirectionalLight(0xffffff,4.2),cam=new T.PerspectiveCamera()
const c=vm.createContext({assert,console,T,Math,scene,sunLight,cam,at:6,eventNow:{task:'jaubari'},software:false,
 save:{quality:0,qualityMode:'manual'},course:d=>2.7*Math.sin(d*.129+6)+1.15*Math.sin(d*.23),
 trailAir:{time:{value:0},strength:{value:.3}}})
vm.runInContext(fs.readFileSync('performance.js','utf8'),c)
vm.runInContext(fs.readFileSync('trail-grass.js','utf8'),c)
vm.runInContext(`
 const plane=new T.PlaneGeometry(50,110,92,190),p=plane.attributes.position
 const ground=(x,d)=>.12*x+.03*d+1
 for(let i=0;i<p.count;i++){const x=p.getX(i),d=p.getY(i)+45;p.setXYZ(i,x,ground(x,d),-d)}
 for(const x of [-8,0,9])for(const d of [-2,0,24,62])
  assert(Math.abs(sampleTrailGround(plane,x,d)-ground(x,d))<1e-5)
 const look=trailGrassLook(6,'jaubari')
 const points=trailGrassPoints(plane,0,9,look,2500,6,'jaubari',course)
 assert.equal(points.length,2500)
 assert(points.every(b=>Math.abs(b.x-course(-b.z))>=1.66))
 assert(points.every(b=>Math.abs(b.y-ground(b.x,-b.z)+.035)<1e-5))
 assert.equal(trailGrassLook(17,'climb'),null)
 assert(trailGrassLook(6,'tonglu').count<look.count/5)
 const shader={uniforms:{},vertexShader:'#include <common> #include <beginnormal_vertex> #include <begin_vertex>',fragmentShader:'#include <common> #include <color_fragment> #include <emissivemap_fragment>'}
 const chunk=createTrailGrassChunk({points,sharedUniforms:{uTime:trailAir.time,uWindStrength:trailAir.strength},sunLight,segments:3,look})
 chunk.material.onBeforeCompile(shader)
 assert(shader.vertexShader.includes('float gy = iPos.y;'))
 assert(shader.vertexShader.includes('windOff'))
 assert(shader.fragmentShader.includes('mix(uColorBase, uColorTip, vT)'))
 assert.equal(chunk.mesh.geometry.attributes.iPos.count,points.length)
 assert.equal(chunk.mesh.geometry.index.count,18)
 assert(chunk.mesh.geometry.boundingSphere.radius>1)
 buildTrailGrass(plane)
 cam.position.set(0,2,-8)
 updateTrailGrass(true)
 let field=scene.userData.trailGrass
 assert.equal(field.quality,0)
 assert(field.chunks.length<field.slots.length,'far grass is not allocated at startup')
 const initialChunks=field.chunks.length
 cam.position.z=-45;updateTrailGrass(true)
 assert(field.chunks.length>initialChunks,'grass prepares before distant chunks enter view')
 cam.position.z=-8;updateTrailGrass(true)
 const low=field.chunks.reduce((s,c)=>s+c.mesh.geometry.instanceCount,0)
 assert(low>0&&low<12000)
 save.quality=2;updateTrailGrass(true)
 field=scene.userData.trailGrass
 const high=field.chunks.reduce((s,c)=>s+c.mesh.geometry.instanceCount,0)
 assert(field.quality===2&&high>low&&high<60000)
 adaptiveTier=0;updateTrailGrass(true)
 assert(field.chunks.reduce((s,c)=>s+c.mesh.geometry.instanceCount,0)<=low)
 console.log('MIT grass port: terrain height, clear walkable path, shader uniforms, regional vegetation and quality-budget rebuild passed.')
`,c)
