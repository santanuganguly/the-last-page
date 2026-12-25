// Lightweight scene identity and social atmosphere. Reuse the game's own
// scenery and sound material; no extra downloads or full-scene render pass.
function trailIdentity(theme,task){
 if(theme===14)return {key:'night-camp',fog:0x101f39,density:.048,sky:0x88aae0,sun:0x88aae0,wind:.065,cover:0.65,forest:'winter'}
 if(theme===11||theme===15)return {key:'whiteout',fog:0x58718a,density:.058,sky:0x7fa4cc,sun:0xb8d0ee,wind:.13,cover:.60,forest:'winter'}
 if(theme===17)return {key:'summit',fog:0xf0c592,density:.022,sky:0xe3c5a1,sun:0xffbe70,wind:.09,cover:.18,forest:'winter'}
 if(task==='jaubari')return {key:'border-pasture',fog:0xb6c8bb,density:.018,sky:0xc8e5df,sun:0xffe0af,wind:.065,cover:.86,forest:'pasture'}
 if(task==='tonglu')return {key:'tonglu-ridge',fog:0xbacbdb,density:.024,sky:0xd4e4ee,sun:0xffe1b7,wind:.09,cover:.47,forest:'winter'}
 if(task==='panda')return {key:'singalila-forest',fog:0x9aafa3,density:.031,sky:0xb9d2c2,sun:0xe4edc7,wind:.025,cover:1.22,forest:'dense'}
 if(theme===8)return {key:'lameydhura',fog:0xd5c9b3,density:.017,sky:0xffe1b4,sun:0xffd79b,wind:.025,cover:.75,forest:'village'}
 if(theme===7)return {key:'meghma',fog:0xbbc8c3,density:.026,sky:0xd5e6e2,sun:0xece6c7,wind:.048,cover:1.02,forest:'dense'}
 return {key:'manebhanjan',fog:0xdcc8ac,density:.020,sky:0xffe2b5,sun:0xffcf8f,wind:.022,cover:.85,forest:'village'}
}
function trailFootSurface(theme,task,d,offset,steps){
 if(steps&&Math.abs(offset)<1.45)return 'stone'
 if(theme>=11||['tonglu','pond','flags'].includes(task))return 'snow'
 return 'soil'
}
// Adjust existing wind and footstep effects rather than adding new synthesized
// recordings. Gain values are kept gentle so dialogue remains intelligible.
const trailFootMix={
 stone:{filter:1.15,level:.78,tail:.75},
 soil:{filter:.72,level:.73,tail:.80},
 snow:{filter:1.0,level:.88,tail:1}
}
function updateTrailWind(){
 if(!ac||!wind)return
 const active=save.sound&&!paused&&mode==='walk'&&!document.hidden&&expedition
 const identityKey=at+':'+eventNow?.task
 if(updateTrailWind.key!==identityKey){updateTrailWind.key=identityKey;updateTrailWind.profile=trailIdentity(at,eventNow?.task)}
 const climate=active?expedition.airClimate:null
 const level=active?updateTrailWind.profile.wind*(.75+.45*(climate?.wind??.35))+
   (climate?.storm??expedition.storm?.power??0)*.07:0
 if(Math.abs((updateTrailWind.last??-1)-level)>.009){
  wind.setTargetAtTime(level,ac.currentTime,.45);updateTrailWind.last=level
 }
}
// Occasional short text exchanges between companions. Non-blocking and
// cancelled immediately for required actions or a nearby player.
const trailChatLines=Object.freeze([
 ['Look at that ridge.','Worth the climb, isn’t it?'],
 ['Let’s take it easy here.','We’ve got plenty of trail ahead.'],
 ['The clouds are moving fast.','Look how the light changes.'],
 ['Just listen for a moment.','It’s so quiet up here.']
])
function chooseTrailPair(team,playerD){
 const ready=team.filter(h=>h?.physicsReady&&!h.action&&Math.abs(h.d-playerD)>1.65&&Math.abs(h.d-playerD)<9)
 for(let i=0;i<ready.length;i++)for(let j=i+1;j<ready.length;j++){
  if(Math.abs(ready[i].d-ready[j].d)<4.2)return [ready[i],ready[j]]
 }
 return null
}
function updateTrailSocial(v,dt){
 const state=v.social??={next:8,count:0,chat:null}
 const caption=$('trailChatter')
 const clear=()=>{
  if(state.chat)for(const h of state.chat.pair)h.scenicPause=false
  state.chat=null;caption.hidden=true
 }
 if(v.storm?.locked||v.build||v.breakTime||onTimer||v.talk||v.now?.required){clear();return}
 if(state.chat){
  const ch=state.chat
  if(ch.pair.some(h=>h.action||Math.abs(h.d-dist)<1.55||Math.abs(h.d-dist)>11)){clear();state.next=10;return}
  ch.age+=dt
  if(ch.age>=4.2){clear();state.next=13;return}
  const actor=ch.pair[ch.age<2.05?0:1],line=ch.lines[ch.age<2.05?0:1]
  const text=(actor.p.name||'Hiker')+ ': '+line
  if(caption.textContent!==text)caption.textContent=text
  if(caption.hidden)caption.hidden=false
 }else if((state.next-=dt)<=0){
  const pair=chooseTrailPair(v.team||[],dist)
  if(!pair){state.next=3;return}
  state.chat={pair,age:0,lines:trailChatLines[state.count++%trailChatLines.length]}
  for(const h of pair)h.scenicPause=true
 }
}
function scenicHeading(h,normal){
 if(!h.scenicPause)return normal
 const other=expedition?.social?.chat?.pair.find(o=>o!==h)
 if(other?.p&&Math.abs(other.d-h.d)<2.3)return Math.atan2(other.p.position.x-h.p.position.x,other.p.position.z-h.p.position.z)
 // Briefly face the open valley if the other walker is farther ahead.
 return -Math.PI/2
}

// Photo mode freezes movement, timers and interaction state while leaving the
// scene visible. Only the world/weather canvases are exported, never the HUD.
let photoActive=false,photoDrag=null,photoRenderPending=false
function renderPhotoView(){
 if(!photoActive||photoRenderPending)return
 photoRenderPending=true;requestAnimationFrame(()=>{
  photoRenderPending=false;if(photoActive)ren.render(scene,cam)
 })
}
function bindPhotoControls(){
 const pad=$('photoLook')
 pad.onpointerdown=e=>{
  if(!photoActive||photoDrag)return
  e.preventDefault();photoDrag={id:e.pointerId,x:e.clientX,y:e.clientY}
  pad.setPointerCapture?.(e.pointerId)
 }
 pad.onpointermove=e=>{
  if(!photoActive||photoDrag?.id!==e.pointerId)return
  e.preventDefault()
  const dx=e.clientX-photoDrag.x,dy=e.clientY-photoDrag.y
  photoDrag.x=e.clientX;photoDrag.y=e.clientY
  const factor=.0045
  cam.rotation.order='YXZ'
  cam.rotation.y-=dx*factor
  cam.rotation.x=Math.max(-1.35,Math.min(1.25,cam.rotation.x-dy*factor))
  cam.rotation.z=0;renderPhotoView()
 }
 const clear=e=>{if(photoDrag?.id===e.pointerId)photoDrag=null}
 pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=clear
 $('photoSave').onclick=captureTrailPhoto
 $('photoExit').onclick=()=>leavePhotoMode()
}
function enterPhotoMode(){
 if(mode!=='walk'||Stream.busy||!ren||!scene||expedition?.breakTime||expedition?.build||expedition?.storm?.locked)return
 resetTouchControls();keys={};closeBreaks();paused=true;pauseLine()
 photoActive=true;document.body.classList.add('photo-mode')
 $('overlay').hidden=true;$('photoControls').hidden=$('photoLook').hidden=false
 $('photoStatus').textContent='Drag to frame the view. Save a clean landscape without the HUD.'
 $('photoSave').focus()
}
function leavePhotoMode(resume=true){
 if(!photoActive)return
 photoActive=false;document.body.classList.remove('photo-mode')
 $('photoControls').hidden=$('photoLook').hidden=true;photoDrag=null;resetTouchControls();keys={}
 if(resume){paused=false;resumeLine();lastTime=performance.now()}
}
function captureTrailPhoto(){
 if(!photoActive||!ren||!scene)return
 const status=$('photoStatus')
 try{
  // Redraw just when the user requests a picture; WebGL drawing buffers
  // need not be retained on every frame, which protects mobile performance.
  ren.render(scene,cam)
  const src=$('world'),out=document.createElement('canvas')
  out.width=src.width;out.height=src.height
  const ctx=out.getContext('2d')
  const filter=getComputedStyle(src).filter
  if(filter&&filter!=='none')ctx.filter=filter
  ctx.drawImage(src,0,0,out.width,out.height);ctx.filter='none'
  ctx.drawImage($('flakes'),0,0,out.width,out.height)
  out.toBlob(blob=>{
   if(!blob){status.textContent='Could not save this photo. Please try again.';return}
   const url=URL.createObjectURL(blob),a=document.createElement('a')
   a.href=url;a.download='sandakphu-'+trailIdentity(at,eventNow?.task).key+'-'+Date.now()+'.jpg'
   document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
   status.textContent='Photo ready. Check your device downloads.'
  },'image/jpeg',.94)
 }catch(err){status.textContent='Your browser could not save the photo. You can still take a screenshot.'}
}
