const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),T=require('../three.js')
const size=p=>fs.statSync(p).size
const src=fs.readFileSync('ascent.js','utf8')
const legacy=vm.runInNewContext(fs.readFileSync('alpine.js','utf8')+';alpineData')
const binary=fs.readFileSync('textures/mountains/heights.bin')
assert(binary.equals(Buffer.concat(legacy.map(r=>Buffer.from(r[4],'base64')))),'preserve every mountain elevation sample')
const before=size('alpine.js')+size('range.png')+size('weathered_planks.jpg')
const common=size('textures/mountains/heights.bin')+size('textures/mountains/peak-1.webp')+size('textures/mountains/peak-2.webp')+size('textures/vista.webp')+size('textures/planks.webp')
assert(common+size('textures/mountains/peak-0.webp')<before*.27)
assert(common+size('textures/mountains/peak-0-mobile.webp')<before*.20)
async function verifyDevice(kind){
 const requested=[]
 const c=vm.createContext({T,software:false,currentDeviceQuality:()=>({kind}),load:{load(path,ok){
  requested.push(path);assert(fs.existsSync(path));const t=new T.Texture();queueMicrotask(()=>ok(t));return t
 }},fetch:async path=>{requested.push(path);return {ok:true,arrayBuffer:async()=>{const b=fs.readFileSync(path);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}}}})
 vm.runInContext(src.slice(src.indexOf('let hillTextures'),src.indexOf('let dawnLevel')),c)
 const [data,same]=await Promise.all([vm.runInContext('loadMountainAssets()',c),vm.runInContext('loadMountainAssets()',c)])
 assert.equal(data,same);assert.equal(requested.length,4)
 assert(requested.includes('textures/mountains/peak-0'+(kind==='mobile'?'-mobile':'')+'.webp'))
 for(let i=0;i<3;i++){
  const actual=Buffer.from(data[i][4].buffer)
  assert(actual.equals(Buffer.from(legacy[i][4],'base64')))
 }
}
(async()=>{await verifyDevice('mobile');await verifyDevice('desktop');console.log('Exact binary mountain heights, parallel device-specific requests, deduplicated loading and 74–81% smaller scenery payload passed.')})().catch(e=>{console.error(e);process.exitCode=1})
