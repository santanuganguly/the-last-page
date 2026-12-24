const fs=require('node:fs')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const context=vm.createContext({save:{quality:1},assert})
vm.runInContext(fs.readFileSync('performance.js','utf8'),context)
vm.runInContext(`
const grid=new TrailGrid(6)
grid.add('left',-6.1,0)
grid.add('right',5.9,0)
assert.deepEqual([...grid.near(-.2,0)],['left','right'])
const T={DynamicDrawUsage:1}
for(const [cols,rows] of [[92,190],[128,256],[184,365]]){
 const index={array:new Uint32Array(cols*rows*6),setUsage(){}}
 const g={index,setDrawRange(_,count){this.count=count}}
 const update=terrainLevels(g,cols,rows)
 for(const quality of [0,1,2])for(const z of [0,-15,-37,-62]){
  save.quality=quality
  update(0,z)
  assert(g.count<index.array.length)
  let total=0
  for(let i=0;i<g.count;i+=3){
   const [a,b,c]=index.array.subarray(i,i+3)
   const x=n=>n%(cols+1),y=n=>Math.floor(n/(cols+1))
   const area=(y(b)-y(a))*(x(c)-x(a))-(x(b)-x(a))*(y(c)-y(a))
   assert(area>0)
   total+=area
  }
  assert.equal(total,cols*rows*2)
 }
}
`,context)
const bytes=fs.readFileSync('traildog.glb')
const dog=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)))
assert.equal(dog.skins[0].joints.length,191)
const clips=['play_dead','rollover','shake','sitting','standing']
const channels=[359,353,289,221,224]
const lengths=[8+11/24,8,6+11/24,12,12]
assert.equal(dog.animations.length,clips.length)
dog.animations.forEach((clip,i)=>{
 assert(clip.name.includes(clips[i]))
 assert.equal(clip.channels.length,channels[i])
 const duration=Math.max(...clip.samplers.map(s=>dog.accessors[s.input].max[0]))
 assert(Math.abs(duration-lengths[i])<.00001)
})
console.log('Grid boundaries, terrain coverage and Chai clip checks passed.')
