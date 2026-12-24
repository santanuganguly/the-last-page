const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const n={breakList:{hidden:true,children:[],appendChild(x){this.children.push(x)}},breakToggle:{setAttribute(){}},actionKey:{style:{setProperty(){}}},use:{offsetWidth:80}}
function q(){return {copy(){return this},invert(){return this},multiply(){return this}}}
function actor(){return {quaternion:q(),getObjectByName(){return {getWorldQuaternion:q}},rig:{head:{rotation:{y:0}}},userData:{setAction(a){this.action=a},setGrip(p){this.grip=p}}}}
const party=[actor(),actor()],expedition={}
const ctx=vm.createContext({assert,Math,console,party,expedition,paused:false,mode:'walk',onTimer:null,x:0,dist:0,pi:Math.PI,clock:0,sin:Math.sin,
 $:id=>n[id],document:{createElement:()=>({})},ResizeObserver:class{observe(){}},
 positionActor(){},cyl(){},joint(parent,name){return {parent,name,quaternion:q(),scale:{x:0,setScalar(x){this.x=x}},rotateX(){},visible:false}},T:{Quaternion:q},
 clamp:(n,a,b)=>Math.max(a,Math.min(b,n)),smooth:(a,b,n)=>{const t=Math.max(0,Math.min(1,(n-a)/(b-a)));return t*t*(3-2*t)}})
const src=fs.readFileSync('ridgewalk.js','utf8')
vm.runInContext(src.slice(src.indexOf('const trailKeys='),src.indexOf('function trailBreakFrame(')),ctx)
vm.runInContext(`
 assert.equal(trailActionKeys.join(','),'h,y')
 assert.equal($('breakList').children.map(b=>b.title).join(','),'Drink water,Wave hello')
 for(const k of 'pgctm'){
  startBreak(k);assert(!expedition.breakTime)
  assert.equal(makeBreak(expedition,1,k),null)
 }
 for(const k of trailActionKeys){
  startBreak(k);assert.equal(expedition.breakTime.k,k)
  const a=expedition.breakTime
  gesture(expedition,a,1)
  assert.equal(party[0].userData.action,k==='h'?'drink':'wave')
  gesture(expedition,a,4)
  assert.equal(party[0].userData.action,null)
  expedition.breakTime=null
 }
 for(let i=0;i<12;i++)assert(['h','y'].includes(pickTrailAction(i)))
 const h={next:-1,turn:0}
 companionBreak(expedition,h,1,0,.1,false);assert.equal(h.action.k,'h')
 companionBreak(expedition,h,1,0,4,false);assert.equal(h.action,null)
 h.next=-1;companionBreak(expedition,h,1,0,.1,false);assert.equal(h.action.k,'y')
 assert([...breakProps.keys()].every(k=>k.endsWith('h')))
 console.log('Only the two allowed menu, keyboard, player and NPC actions remain; both actuate and reset correctly.')
`,ctx)
