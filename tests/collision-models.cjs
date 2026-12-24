const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path')
global.window=global;global.self=global;global.THREE=require(path.resolve('three.js'))
vm.runInThisContext(fs.readFileSync('meshopt_decoder.js','utf8'))
vm.runInThisContext(fs.readFileSync('dogloader.js','utf8'))
// Decode same geometry as runtime, omit image decoding in GPU-less test.
function strip(bytes){
 const n=bytes.readUInt32LE(12),j=JSON.parse(bytes.subarray(20,20+n))
 for(const m of j.materials||[]){
  for(const k of Object.keys(m.pbrMetallicRoughness||{}))if(k.endsWith('Texture'))delete m.pbrMetallicRoughness[k]
  for(const k of Object.keys(m))if(k.endsWith('Texture'))delete m[k]
 }
 delete j.textures;delete j.images;delete j.samplers
 for(const key of ['extensionsUsed','extensionsRequired'])if(j[key])j[key]=j[key].filter(x=>!x.includes('basisu')&&!x.includes('texture_transform'))
 let json=Buffer.from(JSON.stringify(j));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,0x20)])
 const rest=bytes.subarray(20+n),h=Buffer.from(bytes.subarray(0,20))
 h.writeUInt32LE(json.length,12);h.writeUInt32LE(h.length+json.length+rest.length,8)
 return Buffer.concat([h,json,rest])
}
async function main(){
 const T=THREE,V=T.Vector3,scene=new T.Scene()
 const ctx=vm.createContext({T,V,scene,assert,console,Math})
 vm.runInContext(fs.readFileSync('collision.js','utf8'),ctx)
 for(const [url,height,angle] of [
  ['models/env/house_wood_ob.glb',6.4,-.48],
  ['models/env/market_winter.glb',2.95,.16],
  ['models/env/house_mountain.glb',4.4,-.22],
  ['models/posed/12_donkey_with_panniers.glb',1.35,.84],
  ['models/props/truck.glb',2.45,-.18]
 ]){
  const b=strip(fs.readFileSync(url))
  const g=await new Promise((ok,no)=>new TrailLoader().setMeshoptDecoder(MeshoptDecoder).parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'',ok,no))
  const model=g.scene;model.updateMatrixWorld(true)
  const box=new T.Box3().setFromObject(model),size=box.getSize(new V()),center=box.getCenter(new V()),scale=height/size.y
  const parent=new T.Group();parent.position.set(3,1,-5);parent.rotation.y=.4;scene.add(parent)
  const holder=new T.Group();holder.rotation.y=angle;holder.position.set(1,0,-2);parent.add(holder)
  model.scale.setScalar(scale);model.position.set(-center.x*scale,-box.min.y*scale,-center.z*scale);holder.add(model)
  Object.assign(ctx,{holder,url,asset:{box,size,center},scale,model})
  const result=vm.runInContext(`(()=>{
   trailPhysics.clear();registerSolidModel(holder,url,asset,scale,model)
   assert.equal(trailPhysics.items.length,1)
   const o=trailPhysics.items[0]
   assert(o.hx>0&&o.hz>0)
   for(const [dx,dz] of [[o.ca,o.sa],[-o.ca,-o.sa],[-o.sa,o.ca],[o.sa,-o.ca]]){
    const q=solveTrailMotion(trailPhysics,o.x-20*dx,o.z-20*dz,o.x+20*dx,o.z+20*dz,.42)
    assert((q.x-o.x)*dx+(q.z-o.z)*dz<0)
    assert(!penetration(o,q.x,q.z,.42))
   }
   return {width:2*o.hx,depth:2*o.hz}
  })()`,ctx)
  console.log(url,'meters',result)
  parent.removeFromParent()
 }
}
main().catch(e=>{console.error(e);process.exitCode=1})
