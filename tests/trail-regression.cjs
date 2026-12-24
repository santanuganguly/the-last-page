const fs=require('node:fs')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const path=require('node:path')
global.window=global
global.self=global
global.THREE=require(path.resolve('three.js'))
vm.runInThisContext(fs.readFileSync('meshopt_decoder.js','utf8'))
vm.runInThisContext(fs.readFileSync('dogloader.js','utf8'))
// Strip only textures from an in-memory copy; the published GLB is unchanged.
// This exercises its actual Meshopt geometry, bones and animation without a GPU.
function geometryOnly(bytes){
 const oldLen=bytes.readUInt32LE(12),j=JSON.parse(bytes.subarray(20,20+oldLen))
 for(const m of j.materials){
  for(const k of Object.keys(m.pbrMetallicRoughness||{}))if(k.endsWith('Texture'))delete m.pbrMetallicRoughness[k]
  for(const k of Object.keys(m))if(k.endsWith('Texture'))delete m[k]
 }
 delete j.textures;delete j.images;delete j.samplers
 for(const key of ['extensionsUsed','extensionsRequired'])if(j[key])
  j[key]=j[key].filter(x=>!x.includes('basisu')&&!x.includes('texture_transform'))
 let json=Buffer.from(JSON.stringify(j));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,0x20)])
 const rest=bytes.subarray(20+oldLen),h=Buffer.from(bytes.subarray(0,20))
 h.writeUInt32LE(json.length,12);h.writeUInt32LE(h.length+json.length+rest.length,8)
 return Buffer.concat([h,json,rest])
}
async function main(){
 const bytes=geometryOnly(fs.readFileSync('traildog.glb'))
 const gltf=await new Promise((resolve,reject)=>new TrailLoader().setMeshoptDecoder(MeshoptDecoder)
  .parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'',resolve,reject))
 const c=vm.createContext({T:THREE,V:THREE.Vector3,gltf,assert,console,Math,save:{quality:2},mode:'walk',Stream:{busy:false,track(p){this.pending=p}},ren:null,resize(){}})
 vm.runInContext(fs.readFileSync('performance.js','utf8'),c)
 vm.runInContext(`
  let {abs,min,max,hypot,sin,cos}=Math
  const clamp=(n,a,b)=>min(b,max(a,n))
  let x=0,dist=0,clock=0,expedition={},party=[new T.Group()]
  const course=d=>.35*sin(d*.5),height=(x,d)=>d*.07+x*.03
  const decoration=new T.Group()
  const joint=(parent,name)=>{const o=new T.Group();o.name=name;parent.add(o);return o}
  const trailGroup=(name,d,x)=>{const o=joint(decoration,name);o.position.set(course(d)+x,height(course(d)+x,d),-d);return o}
  const contact=()=>{}
  const loadChai=async()=>gltf
  assert.equal(renderQuality(),2)
  for(let i=0;i<4;i++)adaptFrame(.5)
  assert.equal(renderQuality(),1)
  for(let i=0;i<4;i++)adaptFrame(.5)
  assert.equal(renderQuality(),0)
  assert.equal(budget().shadow,0)
  assert(separateCircle(0,0,0,0,1)[0]===1)
  assert.equal(separateCircle(2,0,0,0,1),null)
  save.quality=1;applyQuality();assert.equal(renderQuality(),1);assert.equal(budget().shadow,768)
 `,c)
 const src=fs.readFileSync('ridgewalk.js','utf8')
 vm.runInContext(src.slice(src.indexOf('function safeDogDrawable('),src.indexOf('// Read the central directory')),c)
 vm.runInContext('mountainDog(expedition,{})',c)
 await c.Stream.pending
 vm.runInContext(`
  assert(expedition.dog.crown && expedition.dog.nose)
  assert(expedition.dog.safeBody.pairs.length>0)
  for(const pair of expedition.dog.safeBody.pairs){
   assert(pair.src.visible===false)
   assert(pair.proxy.visible===true)
   assert(!pair.proxy.isSkinnedMesh)
   assert(pair.pos.array.every(Number.isFinite))
   assert(pair.pos.array.every(n=>Math.abs(n)<1.8))
   const mat=new T.Matrix4().copy(expedition.dog.base.matrixWorld).invert().multiply(pair.src.matrixWorld)
   for(let i=0;i<pair.pos.count;i+=Math.max(1,Math.floor(pair.pos.count/21))){
    const expected=pair.src.getVertexPosition(i,new V()).applyMatrix4(mat)
    const actual=new V().fromBufferAttribute(pair.pos,i)
    assert(expected.distanceTo(actual)<.005)
   }
  }
  for(let i=0;i<100;i++){
   if(i===45)expedition.reverse=true
   clock+=.05;dist+=expedition.reverse?-.12:.12
   x=course(dist)+.85*sin(clock*1.4)
   expedition.dog.update(.05)
   const p=expedition.dog.base.position
   assert(p.toArray().every(Number.isFinite))
   assert(hypot(p.x-x,p.z+dist)>=1.15-1e-6)
   assert(abs(p.y-height(p.x,-p.z))<.06)
   if(i%10===0){
    const bounds=new T.Box3().setFromObject(expedition.dog.dog,true).getSize(new V())
    assert(bounds.toArray().every(Number.isFinite))
    assert(bounds.y>.35&&bounds.y<1.0)
    assert(Math.max(bounds.x,bounds.z)<1.45)
   }
  }
  expedition.pet={id:0};party[0].position.set(x,height(x,dist),-dist-1)
  for(let i=0;i<40;i++)expedition.dog.update(.05)
  for(const pair of expedition.dog.safeBody.pairs){
   assert(!pair.src.visible)
   assert(pair.proxy.visible)
   assert(pair.pos.array.every(n=>Number.isFinite(n)&&Math.abs(n)<1.8))
  }
  assert(expedition.dog.base.position.toArray().every(Number.isFinite))
 `,c)
 console.log('Adaptive quality, coincident collision, Chai rig, walking/turning clearance, terrain grounding and pet movement passed.')
}
main().catch(e=>{console.error(e);process.exitCode=1})
