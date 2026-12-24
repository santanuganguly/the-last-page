const party=names.map((name,i)=>human(i,name,true)),titles=['The Call','Manebhanjan','Chitrey to Meghma','Tumling','The Shortcut','Lost','The Longest Night','The Lamp','Kalipokhri','Bikhey Bhanjyang','The Summit Night','Sunrise','One year later']
const kit=['Rain shell','Headlamp','Whistle','First-aid kit','Power bank','Extra water','Glucose biscuits','Foil blanket','Portable speaker','Rohan’s old muffler']
const effects=['Stay dry','Save battery','Signal for help','Splint the ankle','Extra charge','Share a drink','Regain stamina','Hold in heat','Lift spirits','Remember Rohan']
let groundDiscs=[],game,pc,eventNow,chapterNo=0,beatQuiet=false,visual='',timer=0,onTimer,clock=0,story=[],themeBuilt=-1,focus=0,selected=[],quietLength=0,movePhase=0,lastTime=0,stageParty=[],caption='',messageUntil=0,decoration,shotAt=0
const has=i=>game.bag.includes(i),trust=(i,n=1)=>game.trust[i-1]+=n,remember=s=>{if(!game.notes.includes(s))game.notes.push(s)},spend=n=>game.battery=max(0,game.battery-n)
const add=(type,who,line,opts,style,extra={})=>story.push({type,who,line,opts,style,ch:chapterNo,...extra})
const say=(who,line,style='cast',opts=null,extra)=>add('talk',who,line,opts,style,extra)
const pick=(who,line,options,style='cast')=>say(who,line,style,options)
const walk=(title,text,length,theme,actors,task='')=>add('walk',title,text,null,'trail',{length,theme,actors,task})
const when=(test,who,line,style='cast',opts)=>say(who,line,style,opts,{test})
const page=(who,line,opts)=>say(who,line,'page',opts)
const waitFor=(who,line,seconds,style='cast')=>say(who,line,style,null,{seconds})
const tag=(i)=>{chapterNo=i}
const read=v=>typeof v==='function'?v():v
const phone=(who,line,opts)=>say(who,line,'phone',opts)
const loss=n=>game.warm=max(1,game.warm-n)
const allTrust=()=>[1,2,3].forEach(i=>trust(i))
const initial=()=>({trust:[0,0,0],notes:[],bag:[],battery:100,warm:100,stamina:100,late:false,selected:[],played:false,turn:false,water:[],food:[],signals:0,chores:[],honesty:'',camp:[],loops:0})
phone('Rohan','Kolkata, 11:48 PM. Rain on the office windows. One more deadline.',[['Answer',null,true],['Decline']])
phone('Arjun','Deadline. Call you tomorrow, promise.',[['Send message']])
phone('Rohan','No stress. Just wanted to say I booked the dates. Sandakphu. All of us. No excuses.',[['Turn the phone over']])
say('Kolkata','Eleven months later.','black',[['Open Rohan’s notebook']])
page('Rohan','Write this one when you get there.',[['Turn the page',()=>remember('The green notebook · His last page is blank.')]])
tag(1)
say(2,'Behold. The mountains. The fresh air. The complete absence of my will to walk.')
say(3,'You haven’t walked yet.')
say(2,'I’m grieving in advance. … Meera, I didn’t mean—')
say(1,'It’s a word, Kabir. You’re allowed to use it.')
pick(3,'Brilliant. Four minutes.',[['He’s trying, Nisha.',()=>trust(2)],['Go easy today, Kabir.',()=>{trust(1);trust(2,-1)}],['Say nothing',()=>game.silent=true]])
when(()=>game.silent,3,'You always do that.')
walk('Join Meera at the tea stall','Follow the trail past the jeep stand.',32,4,[2,3,1],'tea')
add('interlude','Tea at Manebhanjan','Pour for your three friends when the marker reaches gold.',null,'activity',{task:'tea'})
say(1,'He made a list. Of course he made a list.')
page('Rohan','Rule one. Nobody complains before Chitrey. Rule two. Kabir is exempt from rule one, because physics cannot stop him. Rule three. If Arjun checks work email, throw the phone off something tall.')
pick(1,'Did he talk to you? Near the end?',[['Not much. I was busy.',()=>game.honesty='half'],['We talked about this trip.',()=>game.honesty='lie'],['I don’t want to talk about it yet.',()=>{game.honesty='honest';trust(1)}]])
say(1,'Okay.')
say('Checkpoint officer','Names, ID, and your guide’s name.')
say(0,'We’ve got offline maps.')
say('Checkpoint officer','Very good. Guide’s name? Dawa will meet you at the trailhead.')
say(4,'Maps don’t know when fog is coming.')
say(2,'And you do?')
say(4,'My knee does. … First time?')
say(1,'My brother’s. He couldn’t come.')
say(4,'Then walk slowly. So he can keep up.','cast',[['Listen to the brass lamp',()=>{chime();remember('Two soft chimes · The woman at the checkpoint.')} ]])
say(3,'Bags open. All of you. I’m not treating hypothermia because someone packed three hoodies and no rain jacket.')
say(2,'Two hoodies. One is emotional support.')
add('kit','Packing check','Choose six items for the trail.',null,'sheet')
when(()=>has(2),3,'Good. Three blasts means help. Everyone remember that.')
when(()=>has(8),3,'I hope it’s warm, because you’ll be wearing it.')
when(()=>has(9),1,'He used to wind this twice around my neck. I’d complain I couldn’t breathe. He’d do a third turn.','cast',[['Fold the muffler',()=>remember('The muffler · Three turns for luck.')]])
say(5,'Small steps. The mountain isn’t going anywhere.')
say(2,'That’s exactly the problem.')
walk('Follow Dawa','Walk with WASD or the thumbstick. Rest to catch your breath.',46,4,[1,2,3,5])
phone('Work email','Urgent · Can you check the numbers before lunch?',[['Read email',()=>{trust(1,-1);spend(18);game.work=true}],['Switch to flight mode',()=>trust(1)]])
when(()=>game.work,2,'Rule three. Hand it over. That drop should do.')
when(()=>!game.work,1,'He’d have been shocked.')
when(()=>!game.work,0,'He’d have asked for proof.')
walk('Reach the bend','Match the group’s pace. Shift to run.',43,7,[1,2,3,5])
say(3,'I haven’t stopped moving since the funeral. I didn’t notice until now.')
say(2,'You can stop. We’ve got you.')
say(3,'You can’t even carry your own bag.')
say(2,'Emotionally, Nisha. I’m very strong emotionally.')
say(1,'Not yet.','cast',[['Watch her lower the camera',()=>remember('At the bend · Meera kept the lens cap on.')]])
say(5,'Fog early this week. Tomorrow, nobody leaves the trail.')
page('A folded corner','Shortcut?')
tag(2)
walk('Chitrey monastery','Meet Dawa at the prayer wheels.',47,7,[2,1,3,5],'wheel')
say(5,'Turn them clockwise. One wish each.')
pick(2,'Can I wish for an escalator?',[['Turn the wheel with Meera',()=>{trust(1);remember('The prayer wheel · Her hand under mine.');chime()}],['Give her space',()=>remember('Sketch · Her back, the wheel, the mist.')]])
say(1,'I don’t know what to ask for. Everything I want already happened.')
say(2,'He was supposed to make fun of me here. I had replies ready. I’ve been practising for a year.')
say(3,'Practising what?')
pick(2,'Comebacks. For a guy who can’t hear them.',[['Carry his pack',()=>{game.carry=true;game.stamina=58;trust(2)}],['Wait beside him',()=>{game.late=true;remember('We sat until his breathing slowed.')} ]])
walk('Lameydhura tea lane','Visit the village stalls and pass the pack train.',45,8,[5,3],'shops')
walk('Climb to Meghma',()=>game.carry?'Two packs. Stop when you need a breath.':'The light is fading. Stay together.',54,7,[2,1,3,5],'packs')
phone('Meera','She holds out one earbud. A recording from Rohan.',[['Play voice note',()=>{spend(12);remember('Meghma · A minute inside a cloud.')} ]])
say('Rohan · Recording','Testing. If you’re hearing this, Meera stole my notebook. Fine. Meghma means you’re inside the clouds. Stand still for one minute. No photos.','voice')
waitFor('Meghma','',60,'still')
say(1,'He sounds so well.')
say(0,'He sounds like next week.')
walk('Tonglu to Tumling','Stop at the two green viewpoint signs.',54,6,[2,1,3,5],'tonglu')
tag(3)
say('Teahouse host','Eat. Sad people forget.','room')
say(2,'Who said we’re sad?')
say('Teahouse host','You ordered four and set out five cups.','room',[['Leave the fifth cup',()=>remember('Tumling · Five cups on the table.')]])
say(3,'I’m going back tomorrow. My leave is short and this isn’t helping anyone.')
say(1,'It’s helping me.')
say(3,'Is it? You haven’t taken one photo. You haven’t cried. You’re carrying his book like it’s him.')
say(2,'She didn’t mean that.')
pick(3,'I did. I’m just sorry about how it came out. I was on duty the night they brought him in. Did you know that? I’ve been the calm one ever since.',[['Stay. You don’t have to be the doctor here.',()=>trust(3,2)],['Go if you need to.',()=>game.apart=true],['Ask about that night',()=>{allTrust();loss(11)}]])
phone('Rohan','One saved voicemail. Unplayed for eleven months.',[['Play',null,true],['Not yet']])
tag(4)
walk('Jaubari to Gairibas','Cross the open pasture to the forest edge.',53,6,[5,1,3,2],'jaubari')
say(5,'A porter’s hurt down the trail. Wait here one hour. Please.')
say('Two hours later','The sky is still clear. Dawa hasn’t returned.','room')
say(0,'If we wait, we miss sunrise at the top. We miss his date.')
say(3,'Then we miss it.')
say(1,'It’s the twenty-second. It has to be the twenty-third up there. That’s what he wrote.')
page('The folded map','Shortcut?',[['I know a way.',()=>game.led=true],['We should wait.',()=>game.led=false]])
when(()=>!game.led,1,'I can’t wait here anymore. I’m going.')
walk('Singalila forest','Find three amber marks. Step toward each one.',47,7,[1,2,3],'panda')
say(2,'A red panda. That’s good luck, right?')
say(3,'Where’s the path?')
say(0,'Behind us.')
say(3,'Show me.')
walk('Lost in the fog','Follow the bell. Find a way past the split tree.',26,11,[1,2,3],'loop')
add('interlude','The loose stone','',null,'activity',{task:'fall'})
say(1,'My ankle! The notebook … Get the book. Get the book first.')
pick(3,'Ankle first. Don’t move.',[['Reach for the notebook',()=>{game.fullBook=true;remember('The unfolded map · Shortcut? Ask someone first.')}],['Help Meera',()=>{trust(1);remember('One page gone · I took her hand.')} ]])
when(()=>!game.fullBook,1,'Thank you. We can live without a page.')
tag(5)
say(2,'We keep going down. Down means villages.')
say(3,'Down in fog means cliffs. We stop. We stay together. We stay visible.')
add('camp','Make camp','Shelter the group and send a distress signal.',null,'sheet')
say(3,()=>has(3)?'The kit has a bandage. Hold this pole against the splint. Tell me if your toes go numb.':'We’ll use my scarf and a trekking pole. Tell me if your toes go numb.')
add('interlude','Steady hands','Hold to tighten. Release in the gold band.',null,'activity',{task:'wrap'})
say(1,'Everything’s numb.')
say(3,'Toes, Meera. Be specific.')
walk('Pitch the tent','Reach the clearing and build shelter in four stages.',7,14,[],'tent')
walk('Firewood after dark','Collect four bundles from the lanterns in the forest.',41,14,[],'wood')
add('interlude','The old forest hearth','Strike on gold to light the sheltered hearth.',null,'activity',{task:'fire'})
add('food','Share the biscuits','Choose three people to eat.',null,'sheet')
add('water','Pass the water',()=>has(5)?'Enough for everyone.':'Choose two people to drink.',null,'sheet')
when(()=>!game.food.includes(0),2,'You didn’t take any.')
when(()=>!game.food.includes(0),0,'Not hungry.')
when(()=>!game.food.includes(0),2,'Don’t do the guilty thing. It’s very boring and we need you working.')
when(()=>!has(5),3,'That’s the last of it? You should have told me.')
say(3,()=>game.led?'Why did you take that path?':'Why didn’t you stop her?')
when(()=>game.led,0,'For Meera.')
when(()=>game.led,1,'Don’t. Don’t put it on me.')
when(()=>!game.led,1,'I went first. He came after me.')
when(()=>game.honesty==='lie',1,'You said you talked about the trip. His phone shows one call to you. Fourteen seconds of ringing. What did you talk about, Arjun?','cast',[['Put the phone away']])
tag(6)
say(3,'Talk to her. All of you. She doesn’t drift off unnoticed.')
pick(2,'Class eleven. Rohan tries to impress a girl by riding a cycle with no hands.',[['Remember the fish stall',()=>{trust(2);game.warm=min(100,game.warm+10)}],['Ask Meera to finish the story',()=>trust(1)],['Stay quiet',()=>loss(15)]])
say(1,'Into a fish stall.')
say(2,'Into the fish stall. Stay with me. What did the fishmonger say?')
say(1,'“Take me also to hospital.”','cast',[['Stay close',()=>{remember('The fish stall · We laughed through chattering teeth.');game.warm+=4}]])
say(3,'I don’t know if I’m doing this right. I’m an intern. I’m guessing.')
say(2,'Then guess. I’ll hold the torch.')
say(3,'I couldn’t help him.')
say(1,'You weren’t meant to fix it. You were there. I wasn’t.')
when(()=>game.honesty==='half',0,'“I was busy.” Eleven months and those are still the only words I’ve managed.')
phone('Rohan',()=>has(4)?'6% left. The power bank has enough for one more recording.':'6% left. Meera is asleep between the others.',[['Play voicemail',()=>{game.played=true;game.battery=has(4)?6:0;remember('The voicemail · Come up a mountain and be useless with me.')}],['Keep battery for torch',()=>game.battery=6]])
when(()=>game.played,'Rohan · Recording','Arre, you’re busy, I know. It’s nothing important. I booked the dates. And listen, you work too much. Come up a mountain and be useless with me. Okay. Call whenever.','voice')
say(0,'I saw it ringing. I turned the phone over. Three days later the truck hit his bike, and I still hadn’t called back.')
when(()=>game.played,1,'Whenever. He said whenever.')
say(0,'There wasn’t a whenever.')
say(1,'No. There wasn’t. You didn’t know that. Neither did he.')
say('Before dawn',()=>game.honesty==='lie'?'Meera turns away.':game.honesty==='honest'?'Meera reaches across and holds your hand.':'Meera stays beside you.','black',[['Listen',chime]])
tag(7)
say(2,'Tell me you heard that. Tell me I’m not dying musically.')
add('signal','Two soft chimes','Send three signals to the light.',null,'sheet')
when(()=>!game.early,'Daybreak','The light comes after dawn. Meera’s voice has gone thin. At last the village search party reaches the hollow.','black')
say(4,'Sit. Don’t stand up to greet me. Drink.')
say(0,'How did you find us?')
say(4,'Dawa raised the alarm. The whole village is walking. I came this way because people who think they know a path come this way.')
say(4,'Good. Who did this?')
say(3,'Me. I guessed.')
say(4,'You guessed well.')
say(0,'This was my fault.')
say(4,'Yes. Now what will you do with it? Sit under it, or carry a bag?','cast',[['Carry a bag',()=>{remember('Pemba · Sit under it, or carry a bag?');game.warm=93;game.battery=90;game.stamina=100}]])
tag(8)
say(3,'The health worker cleared you for the jeep. No walking. I’m not negotiating.')
say(1,'Then I’ll see the top sitting down.')
walk('The black pond','Fetch water for Pemba.',44,7,[4,2],'pond')
say(4,'My husband carried this. A whiteout. Two trekkers lost. He found them and sent them down with the porter, then went back for one man’s bag. A bag.')
walk('Mend the prayer flags','Follow the rope to its last post.',38,7,[4,2],'flags')
say(2,'I’m so sorry.')
say(4,'For two years I hated all of you. Every bright jacket.')
say(0,'Why do you still go out?','room',[['Fill Pemba’s lamp',()=>{remember('Nima · His lamp still comes home.');chime()}]])
say(4,'Because someone’s sister is waiting at the bottom. I know what the waiting is.')
tag(9)
pick(4,'Weather is good. Still, going down is not losing.',[['Go on together',()=>game.turn=false],['Turn back to Kalipokhri',()=>game.turn=true]])
when(()=>!game.turn,3,'Meera’s riding with me. Arjun, take the second pack. We’ll see you at the top.')
walk('The last climb','Carry both packs. Stop at each bend.',58,17,[4,2],'climb')
when(()=>!game.turn&&game.honesty==='lie',1,'I’m still angry.')
when(()=>!game.turn&&game.honesty==='lie',0,'Okay.')
when(()=>!game.turn&&game.honesty==='lie',1,'I’m angry and you’re coming to breakfast. Both.')
tag(10)
say('Five cups','This time nobody pretends it is an accident.','room')
say('Rohan · Recording','If you made it, you’re tired and somebody’s annoyed. Good. I wanted one trip where nobody performs. Meera, take a bad picture. Kabir, be quiet once, you’re allowed. Nisha, let someone carry you. Arjun, I’m not waiting for you to be free. I’m saving you a place.','voice')
waitFor(2,'',5)
say(2,'I’m scared that if I stop being funny, you’ll all notice he was the one who liked me.')
say(3,'Idiot. I slept on your shoulder in minus something.')
say(1,'We like you. It’s very inconvenient.')
tag(11)
add('sun','23 December','',null,'dawn')
say(1,'That’s a terrible picture.')
say(0,'He’d love it.')
add('arrange','The last page','Choose three memories in the order you want to keep them.',null,'sheet')
page('The last line',()=>game.selected.join('   ·   '),['We got here. We were late. We came anyway.','You were right about stopping.','Saved you a place.'].map(s=>[s,()=>game.line=s]))
page('23 December',()=>game.line,[['Close the book']])
tag(12)
when(()=>ending()==='Call Whenever','Rohan · Recording','Arre, you’re busy, I know. It’s nothing important. I booked the dates. And listen, you work too much. Come up a mountain and be useless with me. Okay. Call whenever.','voice',[['Call Meera']])
say(()=>ending(),()=>({'Five Cups':'All four return with Pemba. This time Meera walks.','Still Walking':'Three return. Kabir sends a voice note, without a joke, then with one.','The Long Way Down':'They try again in spring, with a guide from the first step.','Call Whenever':'This time Arjun makes the call. Meera answers.'})[ending()],'black')
phone('Meera','Kolkata. The phone buzzes on Arjun’s desk.',[['Answer']])
say('The End',()=>game.line,'black',[['Main menu',()=>{save.finished=true;save.progress=null;record()}]])
function ending(){return game.turn?'The Long Way Down':!game.played?'Call Whenever':game.honesty==='honest'&&game.trust.every(t=>t>=2)?'Five Cups':'Still Walking'}
function chime(){note(880,2,.09);note(1320,2,.055,.38)}
let waitId=0,themeAudio=null
function wantThemeMusic(){
 return false
}
function playThemeMusic(){
 if(!wantThemeMusic())return
 if(!themeAudio)return
 themeAudio.volume=.05
 if(themeAudio.paused)themeAudio.play().catch(()=>{})
}
function stopThemeMusic(){
 if(themeAudio&&!themeAudio.paused)themeAudio.pause()
}
if(typeof player!=='undefined'&&player){
 player.addEventListener('play',stopThemeMusic)
 player.addEventListener('ended',()=>{if(wantThemeMusic())playThemeMusic()})
}
setInterval(()=>{if(wantThemeMusic())playThemeMusic();else stopThemeMusic();updateShopRadios()},250)
// Spatial Web Audio shop radios with distinct bandpass static & live Nepal news radio
let radioCtx=null,radioSong=null,radioNepal=null,radioSongGain=null,radioNepalGain=null,radioStaticGain=null
function initShopRadios(){
 if(radioCtx||!window.AudioContext)return
 try{
  radioCtx=new (window.AudioContext||window.webkitAudioContext)()
  const makeBus=(srcEl,freq,q)=>{
   const src=radioCtx.createMediaElementSource(srcEl)
   const bp=radioCtx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=freq;bp.Q.value=q
   const g=radioCtx.createGain();g.gain.value=0
   src.connect(bp);bp.connect(g);g.connect(radioCtx.destination)
   return g
  }
  radioSong=null;radioSongGain=null
  radioNepal=new Audio('https://stream1.radionepal.gov.np/live/');radioNepal.crossOrigin='anonymous'
  radioNepal.addEventListener('error',()=>{if(radioNepal.src.includes('radionepal')){radioNepal.src='https://radio-broadcast.ekantipur.com/stream';radioNepal.play().catch(()=>{})}})
  radioNepalGain=makeBus(radioNepal,1280,1.5)
  // Distinct subtle radio static hiss
  const len=radioCtx.sampleRate*2,buf=radioCtx.createBuffer(1,len,radioCtx.sampleRate),ch=buf.getChannelData(0)
  for(let i=0;i<len;i++)ch[i]=(Math.random()*2-1)*.35
  const st=radioCtx.createBufferSource();st.buffer=buf;st.loop=true
  const sbp=radioCtx.createBiquadFilter();sbp.type='bandpass';sbp.frequency.value=2300;sbp.Q.value=.9
  radioStaticGain=radioCtx.createGain();radioStaticGain.gain.value=0
  st.connect(sbp);sbp.connect(radioStaticGain);radioStaticGain.connect(radioCtx.destination);st.start()
 }catch(e){}
}
function updateShopRadios(){
 const radios=window.shopRadios||[]
 const active=save.sound&&!paused&&mode==='walk'&&radios.length>0&&!(typeof player!=='undefined'&&player&&!player.paused&&!player.ended)&&(!$('dialog')||$('dialog').hidden)
 if(!active){
  if(radioSongGain)radioSongGain.gain.setTargetAtTime(0,radioCtx.currentTime,.15)
  if(radioNepalGain)radioNepalGain.gain.setTargetAtTime(0,radioCtx.currentTime,.15)
  if(radioStaticGain)radioStaticGain.gain.setTargetAtTime(0,radioCtx.currentTime,.15)
  return
 }
 initShopRadios()
 if(!radioCtx)return
 if(radioCtx.state==='suspended')radioCtx.resume().catch(()=>{})
 let dSong=999,dNepal=999
 const px=x,pz=-dist
 for(const r of radios){
  const d=Math.hypot(px-r.x,pz-r.z)
  if(r.type==='song')dSong=Math.min(dSong,d);else dNepal=Math.min(dNepal,d)
 }
 const sVol=0
 const nVol=dNepal<5.5?Math.pow(1-dNepal/5.5,1.5)*.42:0
 const staticVol=nVol*.18
 if(nVol>.01&&radioNepal&&radioNepal.paused)radioNepal.play().catch(()=>{})
 if(radioSongGain)radioSongGain.gain.setTargetAtTime(sVol,radioCtx.currentTime,.2)
 if(radioNepalGain)radioNepalGain.gain.setTargetAtTime(nVol,radioCtx.currentTime,.2)
 if(radioStaticGain)radioStaticGain.gain.setTargetAtTime(staticVol,radioCtx.currentTime,.2)
}
// Ambient Himalayan bird chirps & occasional Chai dog bark (Web Audio, zero extra files)
let nextBirdAt=performance.now()+4000,nextBarkAt=performance.now()+12000
function sfxCtx(){
 if(!save.sound||paused||mode!=='walk')return null
 initShopRadios()
 if(!radioCtx)return null
 if(radioCtx.state==='suspended')radioCtx.resume().catch(()=>{})
 return radioCtx
}
function playBirdChirp(){
 const ctx=sfxCtx();if(!ctx)return
 const t0=ctx.currentTime,notes=2+Math.floor(Math.random()*2),base=2200+Math.random()*950
 for(let i=0;i<notes;i++){
  const o=ctx.createOscillator(),g=ctx.createGain()
  o.type='sine';const ts=t0+i*(.11+Math.random()*.07)
  o.frequency.setValueAtTime(base,ts)
  o.frequency.exponentialRampToValueAtTime(base*(1.22+Math.random()*.18),ts+.045)
  o.frequency.exponentialRampToValueAtTime(base*.88,ts+.095)
  g.gain.setValueAtTime(.0001,ts);g.gain.linearRampToValueAtTime(.032,ts+.018);g.gain.exponentialRampToValueAtTime(.0001,ts+.10)
  o.connect(g);g.connect(ctx.destination);o.start(ts);o.stop(ts+.11)
 }
}
let dogBarkAudio=null,dogBarkUntil=0
function playDogBark(){
 if(!save.sound||paused||mode!=='walk')return
 if(!dogBarkAudio){dogBarkAudio=new Audio('audio/dog_bark.ogg');dogBarkAudio.volume=.38}
 dogBarkAudio.currentTime=0
 dogBarkAudio.play().catch(()=>{})
 dogBarkUntil=performance.now()+1100
}
setInterval(()=>{
 if(!save.sound||paused||mode!=='walk')return
 if(typeof player!=='undefined'&&player&&!player.paused&&!player.ended)return
 if($('dialog')&&!$('dialog').hidden)return
 const now=performance.now()
 if(now>=nextBirdAt){playBirdChirp();nextBirdAt=now+6500+Math.random()*7500}
 if(now>=nextBarkAt){if(expedition?.dog)playDogBark();nextBarkAt=now+16000+Math.random()*16000}
},1000)
document.addEventListener('pointerdown',()=>{if(wantThemeMusic())playThemeMusic()},{once:true})
function startQuietScene(e){
 beatQuiet=true
 $('speaker').textContent=''
 $('sceneLabel').hidden=true
 note(660,5,.07)
 const skip=btn('choices','Skip silence',()=>{if(!paused&&eventNow===e)advance()})
 skip.title='Continue now (Space or Enter)'
 let remaining=e.seconds*1000,last=performance.now()
 const check=()=>{
  const now=performance.now()
  if(!paused)remaining-=now-last
  last=now
  if(paused)return
  if(remaining<=0){advance();return}
  const seconds=Math.ceil(remaining/1000)
  $('speaker').textContent=(e.style==='still'?'Meghma  ·  ':'')+'Auto-continue in '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
 }
 waitId=setInterval(check,200)
 check()
}
let autoNext=null,autoDelay=0
function show(m){
 if(typeof party!=="undefined")for(const p of party||[]){if(p?.stick10)p.stick10.visible=false;if(p?.userData?.setGrip)p.userData.setGrip({poleSide:0});if(p?.userData?.setAction)p.userData.setAction(null)}
 resetBreaks()
 restBuilder()
 if(expedition?.shower){expedition.shower.stop();expedition.shower.disconnect()}
 if(expedition?.storm?.locked)clearSquall(expedition.storm)
 expedition=null
 if(markers.length&&eventNow?.task!=='panda'&&at===7&&scene?.fog){scene.fog.density=.022;markers=[]}
 if(take?.kind==='fall')party[1].rotation.z=0
 take?.meter?.remove();take=null;document.body.classList.remove('cinema')
 autoNext=null;autoDelay=0;$('skipLine').hidden=true
 scenery.hidden=true
 stopLine()
 for(const p of party)if(p.visible&&(visual==='cast'||mode==='walk'&&p===party[0]))p.rig.facePose(zeros,0,0,0,0,0,0)
 clearInterval(waitId);waitId=0
 for(let p of party)for(let n of ['SecondPack','Muffler'])p.getObjectByName(n)?.removeFromParent()
 $('film').classList.remove('rain')

 centerLook();resetTouchControls();mode=m;document.body.dataset.mode=m;keys={};weather=0;timer=0;onTimer=null;beatQuiet=false;visual=''
 if(wantThemeMusic())playThemeMusic();else stopThemeMusic()
 for(let [id,what] of Object.entries({poster:'menu',menu:'menu',tools:'menu',location:'menu',walk:'walk',dialog:'film',sceneLabel:'film'}))$(id).hidden=m!==what
 for(let id of ['world','vista','film','panel','use','notice'])$(id).hidden=true
 $('journal').hidden=$('stop').hidden=m==='menu'
 $('journal').innerHTML=icon('book');$('journal').onclick=openJournal
 $('world').style.filter=''
 $('film').style.background=''
 $('choices').replaceChildren();$('panel').replaceChildren()

 closeBox()
}
function trailPreview(){
 audio()
 const menu=$('actions')
 menu.replaceChildren()
 menu.textContent='Preparing the trail…'
 setTimeout(()=>{
  if(mode!=='menu')return
  if(!rendererReady(false)){
   home()
   openBox('3D unavailable','Enable hardware acceleration in your browser and reload the game. The trail requires WebGL 2.')
   btn('box','Main menu',closeBox)
   return
  }
  enterTrailPreview()
 },200)
}
function enterTrailPreview(){
 audio();previewing=true;game=initial();pc=story.findIndex(e=>e.type==='walk')
 eventNow=story[pc];show('walk');startWalk(eventNow)
 $('chapter').textContent='First person   /   Trail preview'
 $('hint').textContent='Shift to pass hikers. S to back up. B to turn around.'
}
function previewCast(i=0){
 audio();previewing=true;game=initial();show('film')
 const sample=['Behold.','Bags open.','It’s a word','Maps don’t','Small steps.','If we wait,']
 eventNow=story.find(e=>typeof e.line==='string'&&e.line.startsWith(sample[i]))
 focus=eventNow.who;visual='cast';shotAt=clock
 if(!prepare(4))return
 $('journal').hidden=true
 $('sceneLabel').textContent='Cast preview   /   '+(i+1)+' of '+sample.length
 $('speaker').textContent=names[focus];$('words').textContent=eventNow.line
 btn('choices','Next voice '+icon('next'),()=>previewCast((i+1)%sample.length))
 btn('choices','Main menu',home)
 Stream.after(()=>speakLine(eventNow.line))
}
function home(){
 previewing=false
 show('menu');visual='room';at=4;themeBuilt=-1
 $('actions').replaceChildren()
 btn('actions',icon('play')+(save.progress?'Continue':'New story'),()=>{audio();game=structuredClone(save.progress?.game||initial());go(save.progress?.pc||0)})
 btn('actions',icon('next')+'Try the trail',trailPreview)
 btn('actions',icon('on')+'Scene select',()=>{
  openBox('Scene select','Try a scene without changing your saved story.')
  btn('box','Meet the cast',()=>previewCast())
  for(const [label,task] of [['Village life','shops'],['Blood pheasant','tea'],['Meadow · Stag and hikers','wheel'],['Red panda','panda'],['Tonglu · Snowstorm','tonglu'],['Jaubari valley','jaubari'],['Pitch the tent','tent'],['Gather wood at night','wood'],['Tea break','cup'],['The fall','fall'],['Bandage Meera','wrap'],['Light the hearth','fire']]){
   btn('box',label,()=>{
    audio();game=initial();previewing=true;game.sample=true
    const hiking=['tea','wheel','panda','tent','wood','tonglu','jaubari','shops'].includes(task)
    pc=story.findIndex(e=>e.task===(task==='cup'?'tea':task)&&(hiking?e.type==='walk':e.type==='interlude'))
    eventNow=story[pc];show(hiking?'walk':'film');$('sceneLabel').textContent=label
    if(hiking)startWalk(eventNow);else interlude(eventNow)
   })
  }
  btn('box','Back',closeBox)
 })
 btn('actions',icon('book')+'Chapters',()=>{
 openBox('Chapters');titles.forEach((s,i)=>{
 let checkpoint=save.chapters?.[i]
 btn('box',s+'<small>'+(i===0||checkpoint?'›':'Locked')+'</small>',()=>{game=i?structuredClone(checkpoint.game):initial();go(i?checkpoint.pc:0)}).disabled=!!i&&!checkpoint})
 btn('box','Back',closeBox)})
 btn('actions',icon('book')+'Trail film',()=>{openBox('Trail film','Select the Episode 4 ZIP or loose frames. They play locally at one frame per second. After returning, use lookout signs on the trek for short excerpts. Reloading clears the selection.');btn('box','Choose ZIP or frames',import7);if(frames7.length)btn('box','Replay film',()=>showFilm7(0,frames7.length,'Sandakphu'));btn('box','Back',closeBox)})
 btn('actions',icon('gear')+'Settings',settings)
}
function settings(){
 openBox('Settings','Dialogue plays automatically. Press Space to skip a line. Choose a reply when prompted. WASD or arrows to walk in first person. Shift runs. Move the mouse to look around. R centres the view. E interacts, F toggles light, N opens the notebook. On mobile, use the thumbstick and drag elsewhere to look. Animal models from Sketchfab via Objaverse, adapted under CC BY 4.0 — Animated Dog, Shiba Inu by quander, Donkey 3D by Talha Riaz and Red Panda by Paleo Modelist.')
 btn('box','All sound <small>'+(save.sound?'On':'Off')+'</small>',()=>{mute();settings()})
 btn('box','Character voices <small>'+(save.voice?'On':'Off')+'</small>',()=>{save.voice=!save.voice;record();settings()})
 const current=renderQuality()
 const qualityHelp=document.createElement('p')
 qualityHelp.textContent='Graphics: '+['Low','Medium','High'][save.quality]+' selected'+(current!==save.quality?' · automatically reduced to '+['Low','Medium','High'][current]:'')+'. Choose a maximum quality; the game reduces detail if frame rate drops.'
 $('box').append(qualityHelp)
 for(const [q,label,description] of [[0,'Low','Fastest · phones & older laptops'],[1,'Medium','Balanced detail'],[2,'High','Best visuals · capable GPUs']]){
  const option=btn('box',label+' <small>'+description+(save.quality===q?' ✓':'')+'</small>',()=>{save.quality=q;record();applyQuality();settings()})
  option.setAttribute('aria-pressed',String(save.quality===q))
 }
 btn('box','Back',mode==='menu'?closeBox:pause)
}
function pause(){
 if(mode==='menu')return
 resetTouchControls()
 stopThemeMusic()
 openBox('Paused');btn('box','Resume',()=>{closeBox();if(wantThemeMusic())playThemeMusic()});if(!previewing)btn('box','Restart scene',()=>{game=structuredClone(save.progress.game);go(pc)})
 btn('box','Settings',settings);btn('box','Main menu',home)
}
function openJournal(){
 openBox('Rohan’s notebook','Write this one when you get there.<br><br>'+game.notes.join('<br>')+'<br><br>'+game.bag.map(i=>kit[i]).join(' · ')+'<br><br>Warmth '+Math.round(game.warm)+'% &nbsp; Phone '+Math.floor(game.battery)+'%')
 if(mode==='walk')btn('box','Check map · 4% battery',()=>{spend(4);closeBox();message(eventNow.task==='loop'?'No signal. This is the same fork.':Math.ceil(mission.length-dist)+' m to go · Follow the boot prints.')}).disabled=game.battery<4
 btn('box','Close',closeBox)
}
function playDialogue(line,next=null){
 if(Stream.busy){Stream.after(()=>playDialogue(line,next));return}
 const id=eventNow
 const key=voiceLines[line]
 autoNext=next;autoDelay=0
 $('skipLine').hidden=!next
 if(key){
  speakLine(line,()=>{if(autoNext===next&&next&&id===eventNow)autoDelay=.39})
 }else if(next)autoDelay=clamp(1.45+line.split(/\s+/).length*.34,2.85,15)
}
function skipLine(){
 if(paused||!autoNext)return
 const fn=autoNext;autoNext=null;autoDelay=0;fn()
}
$('skipLine').onclick=skipLine
function advance(){if(game.sample)return home();go(pc+1)}
function go(i){
 while(story[i]&&((story[i].test&&!story[i].test())||(game.turn&&(story[i].ch===10||story[i].task==='climb'))))i++
 if(i>=story.length)return home()
 if(eventNow?.ch!==story[i].ch)speechCache.clear()
 pc=i;eventNow=story[pc];let e=eventNow
 let progress={pc,game:structuredClone(game)}
 save.progress=progress;save.chapters??={}
 if(!story[pc-1]||story[pc-1].ch!==e.ch||!save.chapters[e.ch])save.chapters[e.ch]=progress
 record();selected=[];shotAt=clock;show(e.type==='walk'?'walk':'film')
 if(wantThemeMusic()&&!paused)playThemeMusic();else stopThemeMusic()
 let label=(e.ch>0&&e.ch<12?String(e.ch).padStart(2,'0')+' / ':'')+(e.ch===11&&game.turn?'Kalipokhri ridge':titles[e.ch])
 $('sceneLabel').textContent=label
 if(e.type==='walk')return startWalk(e)
 if(e.type==='interlude')return interlude(e)
 let speaker=read(e.who),words=read(e.line)
 visual=speaker==='Checkpoint officer'?'room':typeof speaker==='number'&&e.style==='room'?'cast':e.style;focus=typeof speaker==='number'?speaker:0
 $('speaker').textContent=names[speaker]||speaker;$('words').textContent=words
 let panel=$('panel')
 if(['page','phone','black','sheet','voice'].includes(visual)){
  $('film').hidden=false
  if(visual==='black')$('film').style.background='#020810'
  if(!e.ch||e.ch===12){$('film').classList.add('rain');$('vista').hidden=true}
  if(visual!=='black'){$('vista').hidden=false;$('vista').style.backgroundPosition='center';$('vista').style.backgroundSize='cover';$('vista').style.filter='brightness(.48)'}
  panel.hidden=false
  if(visual==='page'){panel.innerHTML='<div class="paper"><small>Rohan’s notebook</small><br>'+words+'</div>';$('words').textContent=''}
  if(visual==='black'){panel.innerHTML='<div id="intro">'+words+'</div>';$('words').textContent=''}
  if(visual==='phone'||visual==='voice'){
   if(!e.ch||e.ch===12)$('vista').hidden=true
   let ring=pc===0||e.ch===12
   panel.innerHTML='<div class="phone"><small>'+Math.floor(game.battery)+'% &nbsp; • &nbsp; '+(ring?'Incoming call':visual==='voice'?'Voice note':'Phone')+'</small><h2>'+speaker.split(' · ')[0]+'</h2><b>'+(ring?'☎':visual==='voice'?'▶':'✉')+'</b></div>'
   if(ring){note(174,.48,.19);note(174,.48,.19,.74)}
  }
  if(visual==='sheet')return drawSheet()
 }else if(visual==='room'){at=9;themeBuilt=-1}
 else{
  let theme=e.ch<2?4:e.ch<=3||e.ch===4&&pc<story.findIndex(s=>s.task==='loop')?7:e.ch<=7?15:e.ch<=9?7:17
  if(visual==='still')theme=7
  if(visual==='dawn')theme=17
  if(!prepare(theme))return
  if(visual==='dawn'){yaw=pitch=0;shotAt=clock;beatQuiet=true;$('sceneLabel').textContent=(game.turn?'Kalipokhri ridge':'Sandakphu • 3,636 m')+' / 23 December'}
 }
 if(e.type==='sun'){
  btn('choices','Take the photograph '+icon('next'),()=>{crunch();advance();$('veil').animate([{background:'white'},{background:'transparent'}],600)})
  return
 }
 if(e.seconds)return Stream.after(()=>startQuietScene(e))
 const key=names[speaker]+'|'+words
 const opts=e.opts||[]
 const enabled=opts.filter(opt=>!opt[2])
 const automatic=!opts.length||enabled.length===1&&e.ch!==12
 const proceed=()=>{enabled[0]?.[1]?.();advance()}
 playDialogue(voiceLines[key]?key:words,automatic?proceed:null)
 if(automatic)return
 for(let [txt,fn,off] of opts)btn('choices',txt+(e.opts?'':icon('next')),()=>{
  fn?.()
  if(voiceLines[txt]?.[1]!==0)return advance()
  show('film');visual='cast';focus=0;shotAt=clock
  if(!prepare(e.ch<2?4:7))return
  $('speaker').textContent=names[0];$('words').textContent=txt
  playDialogue(txt,advance)
 }).disabled=!!off
 $('dialog').animate([{opacity:.1},{opacity:1}],260)
}
function drawSheet(){
 let kind=eventNow.type,items,count,done,allowOrder=false
 if(kind==='kit'){items=kit;count=6;done=()=>{game.bag=[...selected];if(has(8))trust(2)}}
 if(kind==='camp'){items=['Shelter from the wind','Insulate with packs','Hang a bright jacket',has(2)?'Three whistle blasts':'Shout together'];count=4;allowOrder=true;done=()=>{loss((has(2)?0:10)+(has(3)?0:9)+(has(7)?0:12));if(has(2))for(let j=0;j<3;j++)note(1280,.25,.1,j*.4)}}
 if(kind==='food'||kind==='water'){items=names.slice(0,4);count=kind==='food'?3:has(5)?4:2;done=()=>{game[kind]=[...selected];selected.forEach(i=>i?trust(i):game.stamina=min(100,game.stamina+15));if(!selected.includes(0))loss(5)}}
 if(kind==='signal'){items=['Whistle','Flash torch','Call out'];count=3;done=()=>{game.early=has(2)&&selected.includes(0);if(!game.early)loss(10);chime()}}
 if(kind==='arrange'){items=game.notes;count=min(3,items.length);done=()=>game.selected=selected.map(i=>items[i].split(' · ')[0])}
 const grid=$('panel');grid.innerHTML='<div class="packgrid" id="grid"></div>';$('choices').replaceChildren()
 items.forEach((text,i)=>{
  let active=selected.includes(i)
  let b=btn('grid',(active?selected.indexOf(i)+1+' · ':'')+text,()=>{
   if(kind==='signal'){
    if(!i)note(1320,.3,.08);else if(i===1){if(!has(1))spend(1);$('veil').animate([{background:'#fff'},{background:'transparent'}],340)}else{note(330,.38,.13);loss(2)}
    selected.push(i)
   }else if(active&&!allowOrder)selected.splice(selected.indexOf(i),1)
   else if(!active&&selected.length<count){selected.push(i);note(392,.22,.05)}
   drawSheet()
  })
  b.classList.toggle('selected',active)
  if(kind==='kit'){b.title=effects[i];b.onpointerenter=()=>$('words').textContent=effects[i];b.onpointerleave=()=>$('words').textContent=read(eventNow.line)}
  b.disabled=!!(allowOrder&&i!==selected.length||kind==='signal'&&((!i&&!has(2))||(i===1&&!has(1)&&game.battery<1)||selected.length===3))
 })
 btn('choices',(kind==='kit'?'Pack':'Continue')+' · '+selected.length+' / '+count,()=>{done();advance()}).disabled=selected.length!==count
}
function message(text){$('notice').hidden=false;$('notice').textContent=text;messageUntil=clock+2.8}
function prepare(theme){
 Stream.begin()
 if(!rendererReady())return
 if(lastGreen!==greenTrail()||themeBuilt!==theme||!scene||theme===6){
  lastGreen=greenTrail();themeBuilt=theme;buildTrail(theme,62)
 }else at=theme
 $('world').hidden=$('vista').hidden=false;pitch=yaw=0
 weather=greenTrail()?0:theme===6?0:theme===14?.12:theme===15?.52:theme===11?.78:theme===17?.06:.024
 if(!ren){$('world').hidden=true;openBox('3D unavailable','This version requires WebGL 2. Enable hardware acceleration or use another browser.');btn('box','Main menu',home);return}
 for(let p of party){p.visible=false;scene.add(p)}
 if(decoration){
  decoration.removeFromParent()
  M3D.safeDispose(decoration)
 }
 decoration=new T.Group();scene.add(decoration)
 groundDiscs=party.map((p,i)=>{
  let disc=put(decoration,new T.PlaneGeometry(.94,.69),shadowMat,0,0,0)
  disc.rotation.x=-pi/2;disc.visible=false;return disc
 })
 dawnLevel.value=theme===17?(visual==='dawn'||visual==='trail'?.20:eventNow.ch===11?1:.35):1
 if(theme===15&&eventNow.ch>=5)dawnLevel.value=.08
 if(visual==='cast'){
  document.body.classList.add('cinema')
  let light=new T.DirectionalLight(0xffe1c6,theme===15?.67:1.33)
  light.position.set(-2,2,4);decoration.add(light)
  if(eventNow.ch===3||eventNow.ch===10){
   weather=0
   let d=theme===17?59:5,X=course(d),y=height(X,d)
   const panelWood=new T.MeshLambertMaterial({map:plank,color:0x9c6034})
   block3(decoration,panelWood,X,y+1.26,-d-1,8,4,.2)
   for(let j=0;j<10;j++)block3(decoration,0x361e12,X,y+j*.29,-d-.873,8,.012,.02)
   for(let j of [-1,1])block3(decoration,panelWood,X+j*1.31,y+1,-d-.85,.17,5,.2)
   let warmGlow=new T.PointLight(0xffae62,2.4,5);warmGlow.position.set(X-.7,y+1.4,-d+.74);decoration.add(warmGlow)
   lantern(decoration,X-.87,y+1.23,-d-.38)
  }
 }
 if(visual==='dawn'){
  centerLook()
  let stoneX=course(59)
  oval(decoration,0x494b50,stoneX,height(stoneX,59)+.21,-59,.44,.25,.36)
  if(has(9)){
   let scarf=joint(party[1].getObjectByName('Chest'),'Muffler')
   oval(scarf,0x98312b,0,.548,.026,.162,.064,.167)
   block3(scarf,0x98312b,-.095,.382,.179,.074,.301,.032)
  }
 }
 if(eventNow.ch===7&&focus===4){
  let ember=new T.PointLight(0xffac53,1.25,3);ember.position.set(course(5)+.45,height(course(5),5)+1.12,-4.4);decoration.add(ember)
 }
 if(theme===15){
  lampOn=true
  let l=new T.PointLight(0xffad5b,5,7);l.position.set(course(5)-1,height(course(5),5)+1.23,-3.8);decoration.add(l)
 }
 return true
}
function positionActor(id,X,d,rot,speed=0,phase=0,sit=false){
 let p=party[id];p.visible=true;p.position.set(X,mode==="walk"?elevation(d,true):height(X,d)+.024,-d);p.rotation.y=rot
 if(p.userData?.setAction&&mode!=='film'&&!expedition?.breakTime&&!expedition?.team?.some(h=>h?.action?.id===id))p.userData.setAction(sit?'sit':null)
 p.pose(phase,speed,clock,sit)
 let disc=groundDiscs[id]
 if(disc){
  disc.visible=true;disc.position.set(X,p.position.y+.022,-d)
  disc.rotation.x=-pi/2+Math.atan2(height(X,d+.15)-height(X,d-.15),.3)
  disc.rotation.y=-Math.atan2(height(X+.15,d)-height(X-.15,d),.3)
 }
}
function frameActors(){
 if(!ren)return
 let d=at===17?59:5,X=course(d),y=height(X,d)
 cam.fov=innerWidth<innerHeight?53:38;cam.updateProjectionMatrix()
 let wide=visual==='dawn'||visual==='still'
 if(wide){
  let a=clamp((clock-shotAt)/12,0,1)
  if(visual==='dawn'){dawnLevel.value=.2+.8*a;scene.fog.color.setRGB(.46+.45*a,.4+.31*a,.43+.17*a);weather=0}
  ;(visual==='dawn'?[2,1,3,4]:[2,1,3,5]).forEach((id,i)=>positionActor(id,X+[-1.9,-1,1,1.9][i],d-.21*abs(i-1.5),pi+.07*i,0,0,id===1&&visual==='dawn'))
  cam.position.set(X,y+1.56,-d+2.07)
  cam.rotation.set(.092+pitch*.65,-yaw*.83,0,'YXZ')
  cam.fov=innerWidth<innerHeight?82:64;cam.updateProjectionMatrix()
  panorama()
  if(visual==='dawn')$('world').style.filter='saturate('+(1+.22*a)+') brightness('+(.8+.32*a)+')'
 }else{
  direct(X,d,y)
  panorama()
 }
 updateDetail();lamp.intensity=0;if(wide)ren.render(scene,cam);else drawCast()
}
function prop(task,d){
 let X=course(d)-1.65,y=height(X,d),p=joint(decoration,task,X,y,-d),wood=0x5a321a,gold=0xb78137
 if(task==='loop'){
  M3D.placeModel(p,'models/env/birch.glb',{x:0,y:0,z:0,height:5.2,nature:true,foliage:true,sink:.08})
  M3D.placeModel(p,'models/props/lantern.glb',{x:.45,y:0,z:.35,height:.36,prop:true,emissive:0xffd070,emissiveIntensity:.75})
  const g=new T.PointLight(0xffcb78,4.5,6.5);g.position.set(.45,.45,.35);p.add(g)
 }else if(task==='wheel'){
  for(let s of [-1,1])block3(p,0x8b301c,s*.9,1,0,.096,2.1,.096)
  for(let i=-1;i<=1;i++){cyl(p,gold,i*.55,1.27,0,.222,.67);cyl(p,wood,i*.55,1.25,0,.027,1.3);for(let k=-2;k<=2;k++)cyl(p,0xfcc564,i*.55,1.26+.14*k,0,.233,.039)}
  for(let j of [.71,1.82,1.97])block3(p,j===1.97?gold:wood,0,j,0,2.24,.12,.67)
 }else if(task==='pond'){
  let pond=cyl(p,new T.MeshStandardMaterial({color:0x132e33,roughness:.18,metalness:.35}),-2,.07,0,3.3,.18)
  pond.scale.z=1.45
 }else if(task==='tea'||task==='climb'){
  p.position.x=course(d)+2.95;p.position.y=height(p.position.x,d)-.08
  // Real textured off-road mountain 4x4 truck replacing BoxGeometry jeep
  M3D.placeModel(p,'models/props/truck.glb',{name:'MountainTruck',x:0,y:0,z:0,height:2.45,rotY:-.18,prop:true,sink:.04})
 }else if(task==='panda'){
  cord(p,wood,[[-1.84,0,0],[-1.52,2,0],[-.44,2.47,0],[.52,2.5,0]],.13)
  oval(p,0xa54623,0,2.76,0,.4,.23,.21);oval(p,0xc7672f,.29,2.91,.06,.2,.2,.19)
  for(let s of [-1,1]){
   oval(p,0xf4deba,.29+s*.132,3.064,.046,.07,.075,.047)
   oval(p,0xf8edcf,.29+s*.098,2.904,.216,.068,.061,.039)
   oval(p,0x21120c,.29+s*.093,2.91,.25,.022,.021,.017)
   oval(p,0x2d2019,.24*s,2.61,.142,.074,.14,.071)
  }
  oval(p,0x261616,.29,2.836,.256,.037,.023,.023)
  for(let j=0;j<9;j++)oval(p,j%2?0xd17b46:0x87361f,-.32-.07*j,2.77-.075*j,.096+.035*j,.114,.123,.105)
 }
}
let strideLevel=0
function startWalk(e){
 $('reverseTrail').textContent='↶ Turn around';visual='trail';if(!prepare(e.theme))return;strideLevel=0;movePhase=0;dist=0;x=course(0);elapsed=0;lastStep=-1;near=false;mission.length=e.length
 $('chapter').textContent=titles[e.ch];$('task').textContent=e.who;$('hint').textContent=read(e.line);$('heat').hidden=!has(6)||game.ate
 $('cold').hidden=false;$('headlamp').hidden=false;$('mark').hidden=true
 lampOn=at===11&&!!(has(1)||game.battery);lampUI()
 if(decoration){
 party[0].userData.mount();equipPole();buildExpedition(e)
 if(e.task==='panda')grove()
 if(e.task==='tonglu')$('chapter').textContent='Singalila Ridge'
 if(e.task==='jaubari')$('chapter').textContent='The border trail'
 if(e.task==='wood'||e.task==='tent')$('chapter').textContent='Night camp'

 if(e.task!=='panda')prop(e.task,e.task==='panda'?9:e.task==='climb'?e.length-3:e.length)
 if(e.task==='packs'&&game.carry||e.task==='climb'){
  const bag=joint(party[0],'SecondPack',-.20,1.02,-.24)
  M3D.placeModel(bag,'models/props/rucksack.glb',{name:'SecondPackMesh',height:.42,y:-.20,z:0,prop:true,doubleSide:true,frustumCulled:false,tint:0x9eb8cc,onLoad:()=>{party[0].userData.dirtyLayer=true}})
 }
 }
 if(e.task==='loop')game.loops=0
 if(e.task==='wood')$('hint').textContent='Follow the lanterns. Collect all four wood bundles.'
 if(e.task==='climb'&&game.trust[1]>=2)message('Kabir takes the water. Your packs feel lighter.')
 lastTime=performance.now()
}
function endWalk(){
 if(previewing)return home()
 let p=party[0].getObjectByName('SecondPack');if(p)p.removeFromParent()
 if(eventNow.task==='packs')game.carry=false
 game.stamina=min(100,game.stamina+26)
 advance()
}
function update(dt){
 const e=eventNow,loop=e.task==='loop',climb=e.task==='climb'
 elapsed+=dt
 if(at===14)dawnLevel.value=.035;else if(e.task==="tonglu")dawnLevel.value=.76
 if(climb)dawnLevel.value=.20+.25*dist/e.length
 let lr=joy[0]+Number(!!(keys.d||keys.arrowright))-Number(!!(keys.a||keys.arrowleft)),forward=joy[1]+Number(!!(keys.w||keys.arrowup))-Number(!!(keys.s||keys.arrowdown)),moving=hypot(lr,forward)>.12
 let sprint=(keys.shift||(touchRun&&forward>.15))&&game.stamina>8,speed=(sprint?3.24:1.72)*(climb?.73:1)*(game.stamina<=4?.54:1)*(game.warm<25?.8:1)
 if(moving&&expedition.breakTime?.auto){finishBreak(expedition,expedition.breakTime);expedition.breakTime=null}
 if(onTimer||expedition.breakTime||expedition.build||expedition.storm?.locked)moving=false
 if(moving){
  if(onSteps(dist))speed*=.78
  let u=dt*speed/max(1,hypot(lr,forward)),target=clamp(dist+u*forward*(expedition.reverse?-1:1),0,e.length),sway=x-course(dist)+u*lr*(expedition.reverse?-1:1)
  const oldX=x,oldD=dist
  x=course(target)+clamp(sway,-22,22)
  dist=target
  const travel=hypot(x-oldX,dist-oldD)
  moving=travel>0
  movePhase+=travel*4.2
  if(movePhase-lastStep>pi){lastStep+=pi;crunch()}
  let deep=abs(x-course(dist))>1.54
  if(moving)game.stamina=max(0,game.stamina-dt*(sprint?9:2)*(deep?1.52:1)*(climb||game.carry?1.5:1))
  if(loop)loss(dt*(has(0)?.55:1)*(deep?1.5:1))
  if(climb&&game.trust[1]>=2)game.stamina=min(100,game.stamina+dt*1.2)
 }else game.stamina=min(100,game.stamina+dt*12)
 if(at!==14&&lampOn&&!has(1)){spend(dt*.42);if(game.battery<=0){lampOn=false;lampUI();message('Battery empty')}}
 if(loop&&dist>e.length-1&&game.loops<2){
  game.loops++;chime();dist=0;x=course(0);message('The same split tree. The light is fading.')
 }
 if(climb&&!onTimer&&dist>=(game.bend||0)*11+8&&(game.bend||0)<4){
  let text=['I should have answered.','I miss you.','I was jealous you knew how to stop.','I’m trying.'][game.bend||0]
  game.bend=(game.bend||0)+1;message(text);speakLine(text);timer=max(2.4,voiceLines[text][5]);onTimer=()=>{}
 }
 if(e.task==="panda")findBlaze()
 stormTick(expedition.storm,dt)
 near=dist>=e.length-1.35&&!onTimer&&!expedition.stops.some(o=>o.required&&!o.used)
 $('use').hidden=!near
 const useLabel=previewing?'Main menu':({wood:'Deliver the wood',tent:'Leave for the forest',tonglu:'Enter Tumling',shops:'Leave the village',jaubari:'Join the others',tea:'Sit with Meera',wheel:'Turn to Meera',loop:'Reach the tree',pond:'Fetch water',flags:'Mend the line',climb:'Put the packs down'})[e.task]||'Continue  ›'
 if($('use').textContent!==useLabel)$('use').textContent=useLabel
 const warmth=Math.round(game.warm*10)/10+'%'
 if($('fill').style.width!==warmth)$('fill').style.width=warmth
 const statsLabel='Phone '+Math.floor(game.battery)+'%   ·   Stamina '+Math.round(game.stamina)+'%  ·  '+(loop?'Fog':Math.ceil(e.length-dist)+' m')
 if($('stats').textContent!==statsLabel)$('stats').textContent=statsLabel
 if(clock>messageUntil)$('notice').hidden=true
 if(!ren)return
 party[0].visible=false
 groundDiscs[0].visible=false
 expedition.dog?.update(dt)
 e.actors.forEach((id,i)=>independentWalk(e,id,i,dt))
 strideLevel+=(Number(moving)-strideLevel)*(1-Math.exp(-dt*10))
 const turn=Math.atan2(course(dist+4)-course(dist),4)
 const climbAngle=Math.atan2(elevation(dist+4,true)-elevation(dist,true),4)
 const p=movePhase, sway=.034*sin(p)*strideLevel
 const eyeY=elevation(dist,true)+1.605+.026*sin(p*2)*strideLevel+.004*sin(clock*2.7)
 const walkFov=innerWidth<innerHeight?78:68;if(cam.fov!==walkFov){cam.fov=walkFov;cam.updateProjectionMatrix()}
 cam.position.set(x+sway,eyeY,-dist)
 cam.rotation.set(clamp(-.14+climbAngle*.62*(expedition.reverse?-1:1)+pitch,-1.32,1.17),-turn-yaw+(expedition.reverse?pi:0),.0045*strideLevel*sin(p),'YXZ')
 swingPole(p,strideLevel)
 panorama();drawLight(false)
 if(loop){
  scene.fog.density=.102+game.loops*.023
  $('vista').style.filter='brightness('+( .53-game.loops*.14)+') saturate(.25) blur(7px)'
  if(Math.floor(elapsed/5)!==Math.floor((elapsed-dt)/5))note(670,1,.055)
 }
 checkStops()
 pitchFrame(dt)
 trailBreakFrame(expedition,dt,moving)
 ridgeWeather(expedition,dt)
 // Lightweight realistic collision separation: characters vs characters, trees, rocks & structures
 if(mode==='walk'&&!expedition?.build){
  const px=x,pz=-dist,pr=.42
  let nx=px,nz=pz
  // Player vs trail trees & boulders
  if(typeof objects!=='undefined'&&objects){
   for(const o of obstacles.near(nx,nz)){
    const oz=-o.d,dx=nx-o.x,dz=nz-oz
    if(Math.abs(dx)>6||Math.abs(dz)>6)continue
    const or=(o.n===4?Math.max(.55,o.s*.95):.42)+pr
    const d2=dx*dx+dz*dz
    if(d2<or*or&&d2>1e-6){const d=Math.sqrt(d2),push=(or-d);nx+=dx/d*push;nz+=dz/d*push}
   }
  }
  // Player vs benches / shops / old man
  const collisionPos=expedition.collisionPos??=new V()
  for(const {obj,r} of expedition.colliders||[]){
   obj.getWorldPosition(collisionPos)
   const hit=separateCircle(nx,nz,collisionPos.x,collisionPos.z,r+pr)
   if(hit){nx=hit[0];nz=hit[1]}
  }
  // Gather all active characters (player + team + ridge NPCs) for character-vs-character separation
  const chars=[{x:nx,z:nz,r:.42,isPlayer:true}]
  for(const h of expedition?.team||[]){if(h?.p?.visible)chars.push({x:h.p.position.x,z:h.p.position.z,r:.38,obj:h.p})}
  for(const o of expedition?.people||[]){if(o?.p?.visible)chars.push({x:o.p.position.x,z:o.p.position.z,r:.38,obj:o.p})}
  const actors=new TrailGrid(1.5)
  chars.forEach((c,i)=>actors.add(i,c.x,c.z))
  for(let i=0;i<chars.length;i++){
   for(const j of actors.near(chars[i].x,chars[i].z)){
    if(j<=i)continue
    const a=chars[i],b=chars[j],dx=b.x-a.x,dz=b.z-a.z,minR=a.r+b.r
    const d2=dx*dx+dz*dz
    if(d2<minR*minR&&d2>1e-6){
     const d=Math.sqrt(d2),ov=(minR-d)
     if(a.isPlayer){b.x+=dx/d*ov*.5;b.z+=dz/d*ov*.5;a.x-=dx/d*ov*.5;a.z-=dz/d*ov*.5}
     else{a.x-=dx/d*ov*.5;a.z-=dz/d*ov*.5;b.x+=dx/d*ov*.5;b.z+=dz/d*ov*.5}
    }
   }
  }
  // Push NPCs out of trees & boulders too
  if(typeof objects!=='undefined'&&objects){
   for(const c of chars){
    if(c.isPlayer)continue
    for(const o of obstacles.near(c.x,c.z)){
     const oz=-o.d,dx=c.x-o.x,dz=c.z-oz
     if(Math.abs(dx)>5||Math.abs(dz)>5)continue
     const or=(o.n===4?Math.max(.5,o.s*.88):.38)+c.r
     const d2=dx*dx+dz*dz
     if(d2<or*or&&d2>1e-6){const d=Math.sqrt(d2),push=or-d;c.x+=dx/d*push;c.z+=dz/d*push}
    }
   }
  }
  // Write back resolved positions
  const xBefore=x,dBefore=dist
  x=chars[0].x;dist=clamp(-chars[0].z,0,e.length)
  if(!expedition?.breakTime&&!expedition?.build){cam.position.x+=x-xBefore;cam.position.z-=dist-dBefore;cam.position.y+=height(x,dist)-height(xBefore,dBefore)}
  for(const c of chars){
   if(c.obj){c.obj.position.x=c.x;c.obj.position.z=c.z;c.obj.position.y=height(c.x,-c.z)}
  }
 }
 if(game.late&&e.task==='packs')$('world').style.filter='brightness(.71)'
 // Minimal seated idle motion for the old man listening to the radio (cached lookup)
 const om=expedition?.oldMan
 if(om){
  om.rotation.z=sin(elapsed*1.05)*.012
  if(om.rig?.head){om.rig.head.rotation.x=.05*sin(elapsed*.9);om.rig.head.rotation.y=.09*sin(elapsed*.42)}
 }
 // Animate Chai's mouth/jaw & head recoil in sync while barking
 if(expedition?.dog?.base&&performance.now()<dogBarkUntil){
  const bt=(dogBarkUntil-performance.now())/1000
  const env=Math.max(0,Math.sin(bt*Math.PI*3.4))
  const db=expedition.dog.base
  db.rotation.x=-.08*env
  db.traverse(o=>{
   if(o.isBone&&/jaw|mouth/i.test(o.name))o.rotation.x=.42*env
   if(o.isBone&&/head$/i.test(o.name))o.rotation.x=-.14*env
   if(o.isMesh&&o.morphTargetDictionary&&o.morphTargetInfluences){
    for(const [k,idx] of Object.entries(o.morphTargetDictionary)){
     if(/jaw|mouth|open|bark/i.test(k))o.morphTargetInfluences[idx]=.75*env
    }
   }
  })
 }
 // Soft golden-hour atmospheric sun bloom (NO hard-edged fake rays!) active only during live gameplay
 const vl=$('volumetricLight')
 if(vl){
  const showVL=renderQuality()>0&&mode==='walk'&&!paused&&(!$('panel')||$('panel').hidden)&&(!$('overlay')||$('overlay').hidden)&&(!$('dialog')||$('dialog').hidden)
  if(!showVL){
   vl.style.display='none';vl.style.opacity='0'
  }else if(typeof sunLight!=='undefined'&&sunLight){
   const sv=(window._sunVec||(window._sunVec=new T.Vector3())).copy(sunLight.position).normalize().multiplyScalar(140).add(cam.position).project(cam)
   if(sv.z<1){
    const sx=Math.round((sv.x*.5+.5)*1000)/10,sy=Math.round((-sv.y*.5+.5)*1000)/10
    const key=sx+','+sy
    if(vl.dataset.sunKey!==key){
     vl.dataset.sunKey=key
     const dx=50-sx,dy=50-sy
     const f1x=(50+dx*.45).toFixed(1),f1y=(50+dy*.45).toFixed(1)
     const f2x=(50+dx*.82).toFixed(1),f2y=(50+dy*.82).toFixed(1)
     vl.style.display='block'
     vl.style.opacity=String(clamp(.72-Math.hypot(sv.x,sv.y)*.22,.08,.72))
     vl.style.background=
      `radial-gradient(circle at ${sx}% ${sy}%,rgba(255,244,210,.55) 0%,rgba(255,208,132,.24) 14%,rgba(255,180,98,.09) 34%,rgba(0,0,0,0) 62%),`+
      `radial-gradient(circle at ${f1x}% ${f1y}%,rgba(255,242,200,.24) 0%,rgba(255,212,130,.06) 2%,rgba(0,0,0,0) 4.8%),`+
      `radial-gradient(circle at ${f2x}% ${f2y}%,rgba(235,250,210,.16) 0%,rgba(0,0,0,0) 3.8%)`
    }
   }else{vl.style.display='none';vl.style.opacity='0'}
  }
 }
 updateDetail()
 ren.render(scene,cam)
}
function doInteract(){
 if(mode!=='walk'||paused||expedition?.breakTime||expedition?.build)return
 const item=expedition?.now
 if(item){item.used=true;expedition.now=null;item.fn();checkStops();if(!expedition.now)$('use').hidden=true;return}
 if(near)endWalk()
}
function reverseTrailView(){
 if(paused||mode!=='walk'||!expedition||expedition.storm?.locked||expedition.build)return
 expedition.reverse=!expedition.reverse
 centerLook()
 $('reverseTrail').textContent=expedition.reverse?'↶ Face uphill':'↶ Turn around'
}
$('reverseTrail').onclick=reverseTrailView
$('actionKey').onclick=doInteract
$('heat').onclick=()=>{game.ate=true;game.stamina=100;game.warm=min(100,game.warm+13);$('heat').hidden=true;message('Biscuits · Stamina restored')}
$('headlamp').onclick=()=>{if(has(1)||game.battery>0)toggleLamp();else message('Battery empty')}
onkeydown=e=>{
 if(Stream.busy)return
 let k=e.key.toLowerCase()
 if(k==='escape'&&!e.repeat){paused?closeBox():pause();return}
 if(!paused&&visual==='tourist'&&['1','2','3'].includes(k)&&!e.repeat){e.preventDefault();$("choices").children[Number(k)-1]?.click();return}
 if(paused)return
 if(take?.kind==='wrap'&&[' ','e','enter'].includes(k)){e.preventDefault();take.holding=true;return}
 if(!e.repeat&&!(document.activeElement.tagName==='BUTTON'&&k==='enter')){
  if(k==='b'&&mode==='walk')reverseTrailView()
  else if(k==='r'&&canLook())centerLook()
  else if(mode==='menu'&&k==='enter')$('actions').firstChild.click()
  else if(mode!=='menu'&&k==='n'&&!timer&&!previewing)openJournal()
  else if(mode==='film'&&[' ','enter','e'].includes(k)){e.preventDefault();if(autoNext)skipLine();else $('choices').querySelector('button:not(:disabled)')?.click()}
  else if(mode==='walk'){
   if(k==='f')$('headlamp').click()
   if(k==='e'||k===' '){e.preventDefault();doInteract()}
   if('hm'.includes(k))startBreak(k)

  }
 }
 keys[k]=true
}
onkeyup=e=>{const k=e.key.toLowerCase();keys[k]=false;if([' ','e','enter'].includes(k))releaseWrap()}
onblur=()=>{keys={};resetTouchControls();if(!Stream.busy&&mode==='walk'&&!paused)pause()}
let renderTime=-1
function tick(ms){
 let delta=max(0,(ms-lastTime)/1000),dt=min(delta,.24);lastTime=ms
 if(!paused&&!document.hidden&&!Stream.waiting){
 if(Stream.busy)dt=0
 adaptFrame(delta);smoothLook(dt);clock+=dt
 if(autoNext&&autoDelay>0){autoDelay-=min(delta,.32);if(autoDelay<=0)skipLine()}
 if(onTimer){
  timer-=min(delta,1)
  if(timer<=0){const fn=onTimer;onTimer=null;fn()}
 }
 if(ren)updateShadows()
 const frameBefore=ren?.info.render.frame
 if(visual==='tourist')touristFrame()
 else if(visual==='activity')detailFrame(dt)
 else if(visual==='room')lodgeFrame(ms)
 else if(mode==='walk')update(dt)
 else if(['cast','still','dawn'].includes(visual)&&ms-renderTime>(software?54:15)){frameActors();renderTime=ms}
 if(!weatherFX(clock))snowfall(clock)
 if(ren?.info.render.frame!==frameBefore)Stream.finish()
 }
 requestAnimationFrame(tick)
}
const shadowMat=new T.MeshBasicMaterial({map:paint(96,96,c=>{let g=c.createRadialGradient(48,48,0,48,48,48);g.addColorStop(0,'#040812ec');g.addColorStop(1,'#04081200');c.fillStyle=g;c.fillRect(0,0,96,96)}),transparent:true,depthWrite:false})
let roomReady=false
home();requestAnimationFrame(tick)
// Let the poster and menu paint before preparing the animated lodge.
requestAnimationFrame(()=>requestAnimationFrame(()=>{
 if(!rendererReady(false))return
 roomReady=!software && !navigator.connection?.saveData
}))
