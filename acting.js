// Speech timings are measured in 25 ms decoder frames. Keep all animation tied to
// the playing clip, including after an interruption, a replay or a slow frame.
let performanceLine=null,previewing=false
const voiceURL=id=>'voices/'+id+'.mp3'
const player=new Audio()
player.preload='auto'
// The user's first Start or Resume gesture unlocks the shared AudioContext.
// Subsequent lines use its audio clock, including when no buttons are pressed.
const speechCache=new Map()
function speechBuffer(id){
 if(speechCache.has(id))return speechCache.get(id)
 const promise=fetch(voiceURL(id)).then(r=>{
  if(!r.ok)throw Error('Voice unavailable')
  return r.arrayBuffer()
 }).then(bytes=>ac.decodeAudioData(bytes))
 speechCache.set(id,promise)
 if(speechCache.size>10)speechCache.delete(speechCache.keys().next().value)
 promise.catch(()=>speechCache.delete(id))
 return promise
}
function disconnectLine(s){
 if(!s?.node)return
 s.node.onended=null;s.node.stop();s.node.disconnect();s.gain.disconnect();s.node=null
}
function startSpeech(s){
 if(!s.buffer||s!==performanceLine||s.ended||s.hold!=null||s.node)return
 s.node=ac.createBufferSource()
 s.node.buffer=s.buffer
 s.gain=ac.createGain()
 s.gain.gain.value=save.sound&&save.voice?.98:0
 s.node.connect(s.gain).connect(ac.destination)
 s.node.onended=s.done
 s.origin=ac.currentTime-s.offset
 s.node.start(0,s.offset)
}
function stopLine(){
 const old=performanceLine
 performanceLine=null
 disconnectLine(old)
 if(old?.frame)cancelAnimationFrame(old.frame)
 player.pause();player.onended=player.onerror=player.onplaying=null
 if(ac&&mix)mix.gain.setTargetAtTime(save.sound?.72:0,ac.currentTime,.12)
 $('replay').hidden=true
}
function cueTime(s){
 if(!s)return 0
 if(s.web)return s.node?Math.max(0,ac.currentTime-s.origin):s.offset
 return s.silent?Math.max(0,((s.hold??performance.now())-s.start)/1000):player.currentTime
}
function pauseLine(){
 const s=performanceLine
 if(!s||s.hold!=null||s.ended)return
 s.offset=cueTime(s);s.hold=performance.now()
 disconnectLine(s)
 player.pause()
}
function resumeLine(){
 const s=performanceLine
 if(!s||s.ended||s.hold==null||document.hidden||paused)return
 s.start+=performance.now()-s.hold;s.hold=null
 player.muted=!save.sound||!save.voice
 if(ac&&mix)mix.gain.setTargetAtTime(!save.sound?0:save.voice?.19:.72,ac.currentTime,.05)
 if(s.web){startSpeech(s);return}
 if(!s.silent)player.play().catch(()=>{if(performanceLine===s&&s.hold==null)fallbackLine(s)})
}
function fallbackLine(s){
 s.web=false
 s.start=performance.now()-player.currentTime*1000
 s.silent=true
}
document.addEventListener('visibilitychange',()=>document.hidden?pauseLine():resumeLine())
function speakLine(text,after=null){
 stopLine()
 const row=voiceLines[text]
 if(!row)return
 const [id,actor,phones,durations,energy,length]=row
 const s={text,actor,length,energy,start:performance.now(),after,syllables:[],beats:[],ended:false,hold:null,seed:+id}
 performanceLine=s
 let t=0,accent=false
 for(let i=0;i<phones.length;i++){
  const ch=phones[i],duration=durations[i]/40,end=t+duration
  if(ch==='ˈ'||ch==='ˌ')accent=true
  else if(!'ː'.includes(ch)){
   const mid=(t+end)*.5,vowel='aeiouæɑɐɒɛɜɪʌɔəʊɚɝɐɒᵻɨ'.includes(ch)
   if(vowel&&accent){
    if(!s.beats.length||mid-s.beats.at(-1)>.52)s.beats.push(mid)
    accent=false
   }
   s.syllables.push({ch,t,end,vowel})
  }
  t=end
 }
 if(!s.beats.length)s.beats.push(length*.5)
 // Gesture strokes fall on selected stressed syllables. Space them out and let
 // the arm settle between phrases, with a slower cadence for Pemba and Dawa.
 s.strokes=[]
 for(let b of s.beats){
  if(!s.strokes.length||b-s.strokes.at(-1)>[1.7,1.6,.96,1.24,2.4,2][actor])s.strokes.push(b)
 }
 const done=()=>{
  if(s!==performanceLine||s.ended)return
  s.ended=true
  if(mode==='walk'&&s.actor===0)party[0].rig.facePose(zeros,0,0,0,0,0,0)
  if(mix&&ac)mix.gain.setTargetAtTime(save.sound?.72:0,ac.currentTime,.28)
  if(after)after()
 }
 s.done=done;s.offset=0
 if(player.hasAttribute('src'))player.removeAttribute('src')
 player.muted=!save.voice||!save.sound
 player.volume=.98
 player.onended=done
 player.onplaying=()=>{if(s===performanceLine)s.silent=false}
 player.onerror=()=>{if(s===performanceLine)fallbackLine(s)}
 if(ac&&mix&&save.sound&&save.voice)mix.gain.setTargetAtTime(.19,ac.currentTime,.07)
 if(mode==='film'){
  $('replay').hidden=false
  $('replay').onclick=()=>{autoDelay=0;speakLine(text,after)}
 }
 const direct=()=>{
  if(performanceLine!==s||s.ended)return
  s.web=false;player.src=voiceURL(id)
  if(s.hold==null)player.play().catch(()=>{if(s===performanceLine&&s.hold==null)fallbackLine(s)})
 }
 s.started=true;s.start=performance.now()
 if(ac&&ac.state==='running'){
  s.web=true
  speechBuffer(id).then(buffer=>{
   if(performanceLine!==s||s.ended||!s.web)return
   s.buffer=buffer;startSpeech(s)
  }).catch(direct)
  const upcoming=story[pc+1]
  const next=typeof upcoming?.line==='string'&&voiceLines[upcoming.line]
  if(next&&upcoming.ch===eventNow.ch&&!navigator.connection?.saveData)speechBuffer(next[0]).catch(()=>{})
 }else direct()
 if(visual==='cast'&&ren)frameActors()
 const check=()=>{
  if(performanceLine!==s||s.ended)return
  if(!paused&&!document.hidden){
   if(s.silent&&cueTime(s)>=length){done();return}
   if(!s.silent&&performance.now()-s.start>10000&&cueTime(s)===0)fallbackLine(s)
   if(!s.silent&&cueTime(s)>=length+.2)done()
  }
  s.frame=requestAnimationFrame(check)
 }
 check()
}
const sat=x=>Math.max(0,Math.min(1,x))
function smooth(a,b,n){let v=sat((n-a)/(b-a));return v*v*(3-2*v)}
function bell(v,width){return Math.exp(-v*v/(width*width))}
function syllablePose(s,time){
 let jaw=0,round=0,wide=0,lip=0,seal=0,weight=0,stress=0,accent=0,swing=0
 for(const mark of s.beats){
  stress=Math.max(stress,bell(time-mark,.132))
  accent=Math.max(accent,bell(time-mark+.046,.29))
  swing+=bell(time-mark-.08,.16)-bell(time-mark+.09,.18)
 }
 let t=time+.045
 for(const {ch,t:a,end:b,vowel} of s.syllables){
  if(a>t+.115)break
  if(b<t-.11)continue
  let amount=smooth(a-.095,a+.018,t)*(1-smooth(b-.018,b+.105,t))
  weight+=amount
  if('bmp'.includes(ch)){seal=Math.max(seal,smooth(a-.07,a+.008,t)*(1-smooth(b-.032,b+.032,t)));continue}
  if('fv'.includes(ch))lip+=amount
  if('uwʊoɔɒɹʃʒ'.includes(ch))round+=amount
  if('iɪeɛæjsz'.includes(ch))wide+=amount
  jaw+=amount*('aɑʌæɒ'.includes(ch)?1:vowel?'iɪuʊ'.includes(ch)?.46:.74:'lθðɹ'.includes(ch)?.34:'fvtʃzsʒw'.includes(ch)?.18:ch===' '?0:.12)
 }
 let i=Math.floor(time/.03),level=((s.energy[i-1]||0)+2*(s.energy[i]||0)+(s.energy[i+1]||0))*.0025
 let w=1/Math.max(.85,weight),gate=smooth(0,.18,level+.025)
 return {open:sat(jaw*w)*(.48+.5*level+.08*stress)*(1-seal)*gate,round:sat(round*w)*gate,wide:sat(wide*w)*gate,seal,lip:sat(lip*w),accent,stress,swing,level}
}
const zeros={open:0,round:0,wide:0,seal:0,lip:0,accent:0,stress:0,swing:0,level:0}
function attachExpression(id,head,face,eyes,brows){
 const pos=face.geometry.attributes.position,rest=pos.array.slice(),idx=morphIndex[id],table={}
 const indices=new Map()
 idx.forEach((v,i)=>{if(!indices.has(v))indices.set(v,[]);indices.get(v).push(i*3)})
 for(const [key,list] of Object.entries(shapes)){
  const set=[]
  for(let j=0;j<list.length;j+=4)for(const n of indices.get(list[j])||[])set.push(n,list[j+1]*.00001,list[j+2]*.00001,list[j+3]*.00001)
  table[key]=new Float32Array(set)
 }
 const offset=indices.get(520)[0],Y=rest[offset+1],Z=rest[offset+2]
 const mouth=joint(head,'Oral cavity',0,Y,Z)
 if(head.parent.parent.parent.name==="Tea seller")mouth.position.z-=.003
 oval(mouth,0x300f14,0,-.006,-.016,.027,.018,.010)
 const teeth=joint(mouth,'Upper teeth')
 for(let k=-3;k<3;k++){
  const x=(k+.5)*.006
  const tooth=oval(teeth,0xd7c9b6,x,.002,-.005-16*x*x,.0035,.005,.002)
  tooth.rotation.y=x*29
 }
 const tongue=oval(mouth,0x81383a,0,-.011,-.007,.015,.003,.004)
 const reshape=(key,f)=>{
  if(abs(f)<.0001)return
  const a=table[key]
  for(let j=0;j<a.length;j+=4){
   const k=a[j];pos.array[k]+=a[j+1]*f;pos.array[k+1]+=a[j+2]*f;pos.array[k+2]+=a[j+3]*f
  }
 }
 return (ph,blink,lift,frown,smile,glance,tired)=>{
  pos.array.set(rest)
  const opening=ph.open
  reshape('mouth-open',opening*.32)
  reshape('mouth-part-later',opening*.136)
  reshape('mouth-compression',ph.seal*.18)
  reshape('mouth-retraction',ph.wide*.47)
  reshape('mouth-pursing',ph.round*.47)
  reshape('mouth-eversion',ph.lip*.30)
  reshape('mouth-corner-puller',smile)
  reshape('mouth-depression',tired*.26)
  for(let side of ['left','right']){
   reshape('eye-'+side+'-closure',blink)
   reshape('eyebrows-'+side+'-inner-up',lift*.75)
   reshape('eyebrows-'+side+'-down',frown*.65)
  }
  for(let b of brows){b.position.y=.003*lift-.0036*frown;b.rotation.z=b.userData.side*(-.04*lift+.026*frown)}
  for(let g of eyes){
   g.rotation.y=glance
   g.rotation.x=tired*.065
   g.visible=blink<.84
  }
  teeth.position.y=.0017*opening
  tongue.position.y=-.006-.007*opening
  mouth.visible=opening>.04
  pos.needsUpdate=true;face.geometry.computeVertexNormals()
 }
}
// Neutral hand points down. Each finger flexes around its own knuckle.
function glove(parent,s,side){
 const wrist=joint(parent,'Wrist'+side,0,-.271,.008)
 const leather=0x263541,pad=0x1d2933
 // Knit insert bridges the sleeve and palm even when the wrist rolls.
 cyl(parent,0x18232c,0,-.267,.004,.057,.055,.061)
 cyl(parent,0x43515a,0,-.284,.004,.0575,.006)
 oval(wrist,pad,0,-.016,0,.046,.048,.049)
 shell(wrist,leather,[[-.107,.011,.039],[-.094,.026,.052],[-.066,.032,.055],[-.04,.034,.051],[-.016,.036,.045],[.01,.027,.034]])
 oval(wrist,leather,0,-.086,0,.029,.024,.051)
 oval(wrist,pad,-s*.018,-.058,.017,.023,.041,.033)
 const fingers=[]
 for(let j=0;j<4;j++){
  const L=[.082,.09,.083,.068][j],r=[.0136,.014,.0133,.012][j]
  const knuckle=joint(wrist,'Finger'+side+j,0,-.09+(j===3?.007:0),.038-j*.025)
  // Overlapping rounded knuckles preserve the silhouette throughout a grip.
  const middle=joint(knuckle,'Middle'+side+j,0,-L*.45,0)
  const tip=joint(middle,'Tip'+side+j,0,-L*.29,0)
  oval(knuckle,leather,0,-L*.217,0,r*1.12,L*.239+r,r)
  oval(middle,leather,0,-L*.14,0,r,L*.155+r,r*.96)
  oval(tip,pad,0,-L*.115,0,r*.96,L*.134+r*.89,r*.92)
  fingers.push([knuckle,middle,tip])
 }
 const thumb=joint(wrist,'Thumb'+side,-s*.021,-.037,.034)
 oval(thumb,leather,0,-.021,0,.021,.039,.022)
 const thumbTip=joint(thumb,'Thumb tip',0,-.044,0)
 oval(thumbTip,pad,0,-.015,0,.017,.03,.017)
 return (openness,twist,flex,point,roll=0,beat=0)=>{
  const open=clamp(openness,0,1)
  wrist.rotation.set(flex,roll,s*twist,'ZXY')
  thumb.rotation.set(-.35-.72*open,0,-s*(.83-.48*open))
  thumbTip.rotation.set(.7*(1-open),0,-s*.24)
  fingers.forEach(([base,middle,tip],j)=>{
   const spread=(j-1.35)*.09*open
   let curl=clamp((1-open)*(.88+.06*j)+.033*beat*(j-1.5),0,1)
   if(point)curl+=((j?max(curl,.8):.02)-curl)*point
   base.rotation.set(spread,0,-s*(.038+.84*curl))
   middle.rotation.z=-s*(.045+1.08*curl)
   tip.rotation.z=-s*(.03+.62*curl)
  })
 }
}
// The forearm leads, then the wrist and fingers follow through.
function helloGesture(l,weight,t){
 const {arm,elbow,s,hand}=l
 const swing=sin(t*6.1),follow=sin(t*6.1-.52)
 const mix=(x,y)=>x+(y-x)*weight
 arm.rotation.x=mix(arm.rotation.x,-1.02+.046*swing)
 arm.rotation.z=mix(arm.rotation.z,s*(.61+.06*swing))
 arm.rotation.y=mix(arm.rotation.y,-s*.16)
 elbow.rotation.x=mix(elbow.rotation.x,-2.02+.09*cos(t*6.1))
 elbow.rotation.z=mix(elbow.rotation.z,s*(.31*swing-.1))
 elbow.rotation.y=mix(elbow.rotation.y,-s*.44)
 hand(.21+.75*weight,.19*follow*weight,.11*weight*cos(t*6.1),0,-s*1.08*weight,follow*weight)
}
function perform(root,id,speaker,side,t){
 const line=performanceLine
 const voicing=speaker&&line&&line.actor===id&&!line.ended
 let time=voicing?cueTime(line):0
 const p=voicing?syllablePose(line,time):zeros
 const offset=(line?.seed||0)+id*17
 const duration=line?.length||1
 const text=line?.text||''
 const question=text.includes('?')
 const grief=/miss|funeral|died|couldn’t|fault|cry|scared|didn’t mean|alone|waiting|hadn’t|his bike|sorry|angry|wasn’t|whenever|hate|brought him|back tomorrow/i.test(text)
 const firm=/stop|ankle|toes|stay|go back|phone|bags open|no walking|blasts|keep going|talk to her|now what|put it/i.test(text)
 const levity=!grief&&!firm&&(id===2&&eventNow.ch<4||/laugh|emotional|terrible|inconvenient|asked for proof|said we’re sad|knee does|musically/i.test(text))
 const active=voicing?smooth(.02,.42,time)*(1-smooth(duration-.57,duration-.07,time)):0
 let stroke=0,accentHand=0,roll=0
 if(voicing)line.strokes.forEach((mark,i)=>{
  const delta=time-mark,weight=bell(delta,delta<0?.42:.64)
  stroke=Math.max(stroke,weight)
  accentHand+=weight*(i%2?-.13:.06)
  roll+=bell(delta-.16,.42)*(i%2?-.28:.34)
 })
 const energy=active*(.47+.41*stroke+.12*p.accent)
 const inward=grief||id===1&&!question
 const explain=question||id===5||levity
 const {head,torso,base,limbs,facePose}=root.rig
 let beat=(t+id*1.07+offset*.317)%(3.1+id*.19)
 const blink=smooth(.03,.109,beat)*(1-smooth(.133,.24,beat))
 let down=(grief?.56:.06)+.12*(1+cos(t*1.23+id))+(grief?.18:0)*sin(time*1.6)
 const avert=(grief||id===1)?.17*bell(beat-1.1,.53):.07*bell(beat-1,.26)
 const gaze=side*(.092+.024*sin(t*2.1+offset)-avert)
 const lift=sat(.08+(question?.29:0)+p.stress*.19+down*.45)
 const frown=sat((firm?.55:grief?.4:.08)+.08*sin(t*1.4))
 const smile=levity?.4+.12*sin(t*1.6):.056
 facePose(p,blink,lift,frown,smile,gaze,down)
 if(root.userData?.setAction){
  root.userData.setAction(voicing?'talk':'listen')
 }
 let inhalation=sin(t*2.37+id)
 let shift=sin(.97*t+offset)
 base.position.x=.015*shift
 torso.rotation.z=.016*shift+side*.024*energy
 torso.rotation.y=side*(.075*energy+.023*sin(.89*t+id))
 torso.rotation.x=.053+.019*inhalation+.075*down+.048*p.swing
 head.rotation.set(-.073+.193*down+.022*sin(t*1.89+id)+.059*p.swing+(speaker?0:.053*bell(beat-1.32,.26)),side*(.125+.062*shift+.023*p.accent-avert*.55),.027*sin(t*1.4+id)+side*(question?-.082:.024))
 for(let {s,arm,elbow,hand} of limbs){
  let dominant=s===(id===4?-1:offset%2?-1:1)
  const carrying=id===4&&s===1
  let motion=(dominant?1:levity?.93:question?.81:firm?.53:.24)*energy
  motion*=1+(dominant?1:-1)*accentHand
  if(id===4)motion*=.94
  if(carrying)motion=0
  let nearChest=inward&&dominant
  let spread=(explain?.235:nearChest?.025:.102)*motion
  arm.rotation.set(.08-.033*inhalation-motion*(nearChest?.72:explain?.97:.85)-p.swing*.095*motion,-s*motion*(nearChest?.33:.09),s*(.107+spread+.025*shift),'ZXY')
  elbow.rotation.set((carrying?-.77:-.31)-motion*(nearChest?1.98:explain?1.36:1.71)-p.swing*.119*motion,-s*.26*motion,s*motion*(nearChest?-.27:.06),'YXZ')
  // Rotate the forearm for an upturned palm or bring the hand in to the heart.
  elbow.rotation.y+=s*motion*(explain?.87:nearChest?-.16:.11)+roll*.34*motion
  const point=firm&&dominant?smooth(.61,.91,motion):0
  hand(carrying?.04:sat(.23+motion*(nearChest?.44:.77)),motion*(nearChest?-.21:.12),motion*(.12+roll),point)
 }
}

// One defocused background pass per shot. Only the cast needs full frame-rate
// geometry updates. Reuse each side of a conversation until the set changes.
const scenery=document.createElement('canvas')
scenery.className='full';scenery.hidden=true
scenery.style.filter='blur(3.6px)'
document.getElementById('world')?.before(scenery)
let shotKey='',shotScene=null
function drawCast(){
 const key=[innerWidth,innerHeight,world.width,world.height,cutKey,eventNow.ch].join('/')
 for(const p of party)if(p.userData?.ensureLayer1)p.userData.ensureLayer1()
 if(shotKey!==key||shotScene!==scene){
  shotScene=scene;shotKey=key
  for(const p of party)p.traverse(o=>o.layers.enable(1))
  scene.traverse(o=>{if(o.isLight)o.layers.enable(1)})
  const visible=party.map(p=>p.visible)
  party.forEach(p=>p.visible=false)
  ren.render(scene,cam)
  scenery.width=world.width;scenery.height=world.height
  scenery.getContext('2d').drawImage(world,0,0)
  party.forEach((p,i)=>p.visible=visible[i])
 }else decoration.traverse(o=>{if(o.isLight)o.layers.enable(1)})
 for(const p of party)if(p.visible)p.traverse(o=>{if(!o.layers.isEnabled(1))o.layers.enable(1)})

 scenery.hidden=false
 scenery.style.transform='translate('+(-yaw*4)+'%,'+(pitch*10)+'%) scale(1.14)'
 cam.layers.set(1)
 ren.render(scene,cam)
 cam.layers.set(0)
}
