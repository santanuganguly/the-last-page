const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),path=require('node:path')
global.window=global;global.self=global;global.THREE=require(path.resolve('three.js'))
vm.runInThisContext(fs.readFileSync('meshopt_decoder.js','utf8'))
vm.runInThisContext(fs.readFileSync('dogloader.js','utf8'))
const old=fs.readFileSync('tests/weather-ground.cjs','utf8')
vm.runInThisContext(old.slice(old.indexOf('function strip('),old.indexOf('async function main')))
const T=THREE,V=T.Vector3,scene=new T.Scene(),decoration=new T.Group();scene.add(decoration)
let now=0
const c=vm.createContext({T,V,Math,assert,console,scene,decoration,rockMap:new T.Texture(),performance:{now:()=>now+=17},location:{search:''},URLSearchParams,mode:'walk',Stream:{track(p){this.pending=p;return p}},clock:0})
const t=fs.readFileSync('trail.js','utf8'),a=fs.readFileSync('ascent.js','utf8'),e=fs.readFileSync('expedition.js','utf8'),life=fs.readFileSync('life.js','utf8')
vm.runInContext(`
 const {sin,cos,abs,min,max,hypot}=Math,pi=Math.PI,clamp=(v,a,b)=>min(b,max(a,v))
 const smooth=(a,b,v)=>{let u=clamp((v-a)/(b-a),0,1);return u*u*(3-2*u)}
 let at,eventNow,dist=0
 const solid=[]
 const trailPhysics={add(o){solid.push(o)}},boxCollider=(x,z,hx,hz,a,obj)=>({x,z,hx,hz,a,obj})
`+t.slice(t.indexOf('const course='),t.indexOf('const load='))+a.slice(a.indexOf('let flights=[]'),a.indexOf('function buildStairs')),c)
vm.runInContext(`
 for(const [theme,task] of [[4,'tea'],[4,'wheel'],[7,'packs'],[6,'tonglu'],[6,'jaubari'],[8,'shops']]){
  at=theme;eventNow={task};grade(at);planHouseSites(theme,task)
  assert(housePlots.length>0)
  for(const p of housePlots){
   assert(p.x+p.rx<25&&p.d-p.rz>-10&&p.d+p.rz<100,'house contained in real terrain')
   for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
    const lx=p.hx*i/4,lz=p.hz*j/4,X=p.x+lx*p.c+lz*p.s,D=p.d+lx*p.s-lz*p.c
    assert(Math.abs(height(X,D,true)-p.y)<.002,'entire rotated house footprint is level')
    assert(X-course(D)>1.85,'house footprint does not occupy walk corridor')
   }
   assert(siteClear(p.x,p.d,.2),'no grass or large tree can occupy foundation')
  }
  for(let d=0;d<62;d+=.25)for(const r of [-1,0,1]){const X=course(d)+r;assert.equal(height(X,d),height(X,d,false,false,true))}
 }
 at=14;eventNow={task:'tent'};grade(at);planHouseSites(at,'tent')
`,c)
async function load(f){
 const b=strip(fs.readFileSync(f));return new Promise((ok,no)=>new TrailLoader().setMeshoptDecoder(MeshoptDecoder).parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'',ok,no))
}
(async()=>{
 const avatar=await load('models/chars/arjun.glb'),anim=await load('models/anims/male.glb')
 const g=avatar.scene,gbox=new T.Box3().setFromObject(g)
 const clips=Object.fromEntries(anim.animations.map(x=>[x.name,x]))
 const asset={scene:g,size:gbox.getSize(new V()),box:gbox,center:gbox.getCenter(new V())}
 c.M3D={load:async()=>asset,loadAnims:async()=>clips,placeModel(){},safeDispose(){}}
 c.trackAsset=(p)=>c.Stream.track(p)
 vm.runInContext(fs.readFileSync('cast.js','utf8'),c)
 // Only the tent functions plus actual world-location helper, not gameplay.
 vm.runInContext(e.slice(0,e.indexOf('function board'))+e.slice(e.indexOf('const campShape='),e.indexOf('function buildExpedition'))+life.slice(life.indexOf('function campActionPose('),life.indexOf('function pitchFrame(')),c)
 vm.runInContext(`
  const hero=human(0,'Arjun');scene.add(hero)
  const site=tentSite(9.2)
  assert(!site.pieces.some(p=>p.visible))
  assert.equal(site.hoops.length,3)
  assert.equal(site.guys.length,4)
  for(const line of site.guys)assert.equal(line.stake.length,3)
  const geo=site.fabric.geometry
  assert(geo.attributes.position.count<500,'lightweight tent cloth')
  assert(geo.attributes.normal.array.every(Number.isFinite))
  pitchTentPart(site,2,.5)
  assert(geo.drawRange.count>0&&geo.drawRange.count<geo.index.count)
  completeTent(site);assert.equal(geo.drawRange.count,geo.index.count)
  assert(site.guys.every(o=>o.g.visible));assert(site.hoops.every(o=>Math.abs(o.rotation.x)<1e-6))
 `,c)
 await c.Stream.pending
 vm.runInContext(`
  const model=hero.getObjectByName('RocketboxAvatar')
  assert(model&&model.getObjectByProperty('isSkinnedMesh',true),'actual Rocketbox mesh loaded')
  const pelvis=hero.userData.pelvisBone
  assert(pelvis)
  let movement=0
  for(let i=0;i<4;i++){
   let error=0,peak=0,last=null,phase=0
   for(let j=0;j<=20;j++){
    const u=j/20,f=smooth(.04,.92,u)
    pitchTentPart(site,i,f)
    const plan=campActionPose(site,i,f,u)
    const delta=last?plan.origin.clone().sub(last):new V();delta.y=0;const travelled=delta.length()
    last=plan.origin.clone();phase+=travelled*2*pi/.95;plan.travel=travelled/.18;plan.phase=phase;plan.moveDir=travelled>.00001?delta.normalize():null
    hero.position.copy(plan.origin);hero.rotation.y=plan.heading
    hero.userData.setGrip(null);hero.userData.setCampPose(plan);hero.pose(phase,plan.travel>.09?.48:0,u)
    const pos=hero.getObjectByName('WristR').getWorldPosition(new V())
    const q=pelvis.getWorldPosition(new V())
    assert(pos.toArray().every(Number.isFinite)&&q.toArray().every(Number.isFinite))
    if(j>=3&&j<=18){
     const rerr=pos.distanceTo(plan.right),lerr=hero.getObjectByName('WristL').getWorldPosition(new V()).distanceTo(plan.left)
     const e=max(rerr,lerr);error+=e;peak=max(peak,e)
    }
    movement+=j?pos.distanceTo(prev):0
    var prev=pos
   }
   console.log('Camp stage',i+1,'mean worst-palm target error metres', (error/16).toFixed(3),'max',peak.toFixed(3))
   assert(error/16<.18&&peak<.30,'both hands remain close to the real tent targets')
  }
  assert(movement>1,'actual palm follows moving targets')
  hero.userData.setCampPose(null);hero.pose(0,0,1)
  assert(pelvis.getWorldPosition(new V()).toArray().every(Number.isFinite))
  console.log('Level house plots, trail clearance, four tent stages, real skinned skeleton and low-cost flysheet passed.')
 `,c)
})().catch(e=>{console.error(e);process.exitCode=1})
