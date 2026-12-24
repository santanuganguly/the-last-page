const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const elements={},draws=[],classes=new Set(),downloads=[]
function element(id){return elements[id]??={id,hidden:true,textContent:'',focus(){this.focused=true},setPointerCapture(){}}}
element('world').width=390;element('world').height=844
const c=vm.createContext({assert,console,Math,Date,Number,performance:{now:()=>123},mode:'walk',at:6,eventNow:{task:'jaubari'},paused:false,
 expedition:{},clock:1,dist:0,keys:{w:true},Stream:{busy:false},save:{sound:true},ac:{currentTime:0},wind:{setTargetAtTime(...a){draws.push(['wind',...a])}},
 ren:{render(){draws.push(['render'])}},scene:{},cam:{rotation:{x:0,y:0,z:0}},getComputedStyle:()=>({filter:'none'}),
 resetTouchControls(){},closeBreaks(){},pauseLine(){},resumeLine(){},requestAnimationFrame:fn=>fn(),setTimeout(){},
 $:element,URL:{createObjectURL:()=> 'blob:photo',revokeObjectURL(){}},
 document:{hidden:false,body:{classList:{add:k=>classes.add(k),remove:k=>classes.delete(k)},append(){}},createElement(tag){
  if(tag==='canvas')return {getContext(){return{drawImage(...args){draws.push(['draw',...args])}}},toBlob(f,type,quality){draws.push(['encode',type,quality]);f({})}}
  return {click(){downloads.push(this.download)},remove(){}}
 }},
 onTimer:null,lastTime:0,draws,downloads,classes})
vm.runInContext(fs.readFileSync('atmosphere.js','utf8'),c)
vm.runInContext(`
 const profiles=[[4,'tea'],[7,'packs'],[8,'shops'],[6,'tonglu'],[6,'jaubari'],[7,'panda'],[11,'loop'],[14,'tent'],[17,'climb']].map(a=>trailIdentity(...a))
 assert.equal(new Set(profiles.map(p=>p.key)).size,9)
 assert.equal(new Set(profiles.map(p=>p.fog)).size,9)
 assert(profiles.every(p=>p.wind>=0&&p.wind<.2&&p.cover>0))
 assert.equal(trailFootSurface(4,'tea',3,0,true),'stone')
 assert.equal(trailFootSurface(4,'tea',3,0,false),'soil')
 assert.equal(trailFootSurface(6,'tonglu',3,0,false),'snow')
 assert.equal(trailFootSurface(6,'jaubari',3,0,false),'soil')
 const team=[{d:3,p:{name:'Meera',position:{x:1,z:-3}},physicsReady:true},{d:5,p:{name:'Kabir',position:{x:0,z:-5}},physicsReady:true}]
 const v={team}
 updateTrailSocial(v,9)
 assert(v.social.chat&&team.every(h=>h.scenicPause))
 updateTrailSocial(v,1)
 assert(!$('trailChatter').hidden&&$('trailChatter').textContent.startsWith('Meera:'))
 updateTrailSocial(v,1.3)
 assert($('trailChatter').textContent.startsWith('Kabir:'))
 dist=3;updateTrailSocial(v,.1)
 assert(!v.social.chat&&team.every(h=>!h.scenicPause)&&$('trailChatter').hidden)
 dist=0;updateTrailSocial(v,11);assert(v.social.chat)
 team[0].yieldPlan={sign:1};updateTrailSocial(v,.1)
 assert(!v.social.chat&&team.every(h=>!h.scenicPause),'yield cancels conversation')
 updateTrailWind();assert(draws.at(-1)[0]==='wind'&&draws.at(-1)[1]>0)
 bindPhotoControls();enterPhotoMode()
 assert(photoActive&&paused&&classes.has('photo-mode')&&!$('photoControls').hidden&&!$('photoLook').hidden)
 updateTrailWind();assert(draws.at(-1)[1]===0)
 $('photoLook').onpointerdown({pointerId:7,clientX:100,clientY:100,preventDefault(){}})
 $('photoLook').onpointermove({pointerId:7,clientX:160,clientY:90,preventDefault(){}})
 assert(cam.rotation.y<0&&cam.rotation.x>0)
 captureTrailPhoto()
 assert(draws.filter(a=>a[0]==='draw').map(a=>a[1].id).join(',')==='world,flakes')
 assert(downloads[0].startsWith('sandakphu-border-pasture-')&&downloads[0].endsWith('.jpg'))
 leavePhotoMode()
 assert(!photoActive&&!paused&&!classes.has('photo-mode')&&$('photoControls').hidden)
 expedition.storm={locked:true};enterPhotoMode()
 assert(!photoActive&&!paused,'required storm interaction cannot be frozen by photo mode')
 console.log('Nine distinct environments, surface mix, ambient companion exchanges, yield cancellation, photo pause/frame/capture/resume, wind pause and storm guard passed.')
`,c)
