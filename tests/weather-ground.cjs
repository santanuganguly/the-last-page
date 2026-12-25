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
 const T=THREE,V=T.Vector3,scene=new T.Scene();
 const ctx=vm.createContext({T,V,scene,assert,console,Math});
 vm.runInContext(fs.readFileSync('models3d.js','utf8'),ctx)
 const src=fs.readFileSync('ridgewalk.js','utf8')
 vm.runInContext(src.slice(src.indexOf('function trailSnowDrifts('),src.indexOf('function winterTrail(')),ctx)
 vm.runInContext(src.slice(src.indexOf('function stormFlakes('),src.indexOf('function blowingSnow(')),ctx)
 vm.runInContext(`
  let seed=73
  const rng=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const particles=Array.from({length:1250},()=>[rng(),rng(),rng(),rng()*6])
  const terrain=(x,d)=>.25*x+.08*d+.12*Math.sin(d)
  const centre=d=>Math.sin(d*.2)
  const drifts=trailSnowDrifts(55,centre,terrain,341)
  const all=drifts.flat()
  assert(all.length>20&&all.length<90)
  assert(all.every(a=>a[4]<.18&&a[3]<.73))
  assert(new Set(all.map(a=>a[4])).size>20)
  assert.deepEqual(drifts,trailSnowDrifts(55,centre,terrain,341))
  for(const w of [390,1107,1920]){
   for(const q of [0,1,2]){
    const before=stormFlakes(7,w,720,1,q).flat(),after=stormFlakes(7.01,w,720,1,q).flat()
    assert.equal(before.length,[290,490,760][q])
    assert(before.every(a=>a.every(Number.isFinite)&&a[0]>=0&&a[0]<w&&a[1]>=0&&a[1]<720))
    assert(new Set(before.map(a=>a[2].toFixed(2))).size>30,'vary flake length')
    assert(before.every((a,i)=>Math.abs(a[0]-after[i][0])<w*.02||Math.abs(a[0]-after[i][0])>w*.98))
   }
  }
 `,ctx)
 for(const [url,height,angle] of [
  ['models/env/house_wood_ob.glb',6.4,-.48],
  ['models/env/market_winter.glb',2.95,.16],
  ['models/env/house_mountain.glb',4.4,-.22],
  ['models/env/house_himalaya.glb',4.6,-1.77],
  ['models/env/house_stone.glb',4.4,-1.37],
  ['models/env/house_timber.glb',4.1,-.48],
  ['models/env/farmstead_himalaya.glb',3.8,-.48]
 ]){
  const b=strip(fs.readFileSync(url));
  const g=await new Promise((ok,no)=>new TrailLoader().setMeshoptDecoder(MeshoptDecoder).parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'',ok,no))
  const model=g.scene;model.updateMatrixWorld(true)
  const box=new T.Box3().setFromObject(model),size=box.getSize(new V()),center=box.getCenter(new V()),scale=height/size.y
  const parent=new T.Group();parent.position.set(3,1,-5);parent.rotation.y=.4;scene.add(parent)
  const holder=new T.Group();holder.rotation.y=angle;holder.position.set(1,0,-2);parent.add(holder)
  model.scale.setScalar(scale);model.position.set(-center.x*scale,-box.min.y*scale,-center.z*scale);holder.add(model)
  Object.assign(ctx,{holder,asset:{box,size,center},scale,model})
  const n=vm.runInContext(`(()=>{
    const terrain=(X,d)=>-.7*X+.18*d+.11*Math.sin(d*1.3);
    const mesh=M3D.trailFoundation(holder,model,asset,scale,terrain);
    assert(mesh&&mesh.parent===holder)
    const p=mesh.geometry.attributes.position;
    assert(p.count>16&&p.count<=136)
    for(let i=0;i<p.count;i+=2){
      const top=holder.localToWorld(new V().fromBufferAttribute(p,i));
      const bottom=holder.localToWorld(new V().fromBufferAttribute(p,i+1));
      assert(bottom.y<=terrain(bottom.x,-bottom.z)+1e-4,'footing bottom is buried')
      assert(bottom.y<top.y)
      assert(Math.abs(top.y-holder.getWorldPosition(new V()).y-.1)<1e-4,'footing overlaps base')
    }
    return p.count
  })()`,ctx);
  console.log(url,'foundation vertices',n)
  parent.removeFromParent();
 }
 console.log('Random storm particles, irregular snowbanks and seven terrain-grounded buildings passed.')
}
main().catch(e=>{console.error(e);process.exitCode=1})
