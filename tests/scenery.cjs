const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const T=require(require('node:path').resolve('three.js'))
const c=vm.createContext({T,V:T.Vector3,assert,console,Math,save:{quality:0},atob})
vm.runInContext(fs.readFileSync('performance.js','utf8'),c)
vm.runInContext(`
 const q=budget(), distant=Array.from({length:100},(_,i)=>({x:4,z:-48-i*.15}))
 assert(distant.some((item,i)=>scatterVisible(item,i,0,0,{canopy:true,foliage:true},q)), 'forest edge still visible at startup in Low')
 assert(distant.every((item,i)=>!scatterVisible(item,i,0,0,{foliage:true},q)), 'far small cover still culled')
 assert(scatterVisible({x:0,z:-15},99,0,0,{canopy:true,foliage:true},q))
 assert(scatterVisible({x:0,z:-4},99,0,0,{foliage:true},q))
 assert(!scatterVisible({x:0,z:-140},0,0,0,{canopy:true},q))
 const scene=new T.Scene(),cam={position:new T.Vector3()}
 const nearMesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),2)
 scene.add(nearMesh)
 registerScatter(nearMesh,[{x:0,z:0},{x:0,z:1}],{foliage:true})
 assert.equal(detailBatches.length,1);assert.equal(nearMesh.count,2)
 scene.remove(nearMesh);updateDetail(true);assert.equal(detailBatches.length,0)
`,c)
vm.runInContext(fs.readFileSync('alpine.js','utf8'),c)
const src=fs.readFileSync('ascent.js','utf8')
vm.runInContext(`
 const {sin,cos,min,max}=Math,pi=Math.PI
 let at=6,eventNow={task:'jaubari'},software=false,dawnLevel={value:1},hillTextures=[null,null,null],tiles=[]
 const mesh=(geo,mat)=>{const tile=new T.Mesh(geo,mat);tiles.push(tile);return tile}
`+src.slice(src.indexOf('function buildPeaks'),src.indexOf('// Each flight'))+`
 buildPeaks(false)
 assert.equal(tiles.length,48)
 for(let tier=0;tier<3;tier++){
  const [width,rows]=alpineData[tier],cols=width/16/4,steps=rows/2
  for(let s=0;s<16;s++){
   const t=tiles[tier*16+s].geometry, next=tiles[tier*16+(s+1)%16].geometry
   assert.equal(t.attributes.position.count,(cols+1)*(steps+1))
   for(let v=0;v<=steps;v++){
    const a=v*(cols+1)+cols,b=v*(cols+1)
    const p=new V().fromBufferAttribute(t.attributes.position,a),p2=new V().fromBufferAttribute(next.attributes.position,b)
    const n=new V().fromBufferAttribute(t.attributes.normal,a),n2=new V().fromBufferAttribute(next.attributes.normal,b)
    assert(p.distanceTo(p2)<.001,'tile edges must meet')
    assert(n.distanceTo(n2)<.001,'tile normals must match')
    assert(n.toArray().every(Number.isFinite))
    assert(Math.abs(n.length()-1)<.001)
   }
  }
 }
 const first=tiles.slice()
 tiles.length=0;buildPeaks(false)
 assert(tiles.every((tile,i)=>tile.geometry===first[i].geometry),'repeated scene reuses mountain geometry')
 assert(tiles.every(tile=>tile.userData.sharedPeakGeometry))
 console.log('Low graphics retains distant forest landmarks, culls small cover, releases old batches and stitches mountain tiles without lighting seams.')
`,c)
