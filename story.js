'use strict'
const $=id=>document.getElementById(id)
const icons={play:'M6 3v18l14-9Z',book:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',gear:'M9 2h6l.6 3 2 .9 3-.3 2 4.5-2.4 2 0 1.6 2 2.2-2.8 4.3-2.7-.7-2 1-.6 2h-5l-.5-2.5-2-1-2.5.8L1.7 15l2.2-2-.2-2L1.6 9l2.7-4 2.8.8 1.5-.9ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0',expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',pause:'M8 4v16m8-16v16',next:'M3 12h18m-7-7 7 7-7 7',on:'M3 10v4m4-8v12m5-16v20m5-14v8m4-6v4',off:'M4 4l16 16M2 10v4m5-2v6m5-3v6m5-13v5m4-3v4'}
const icon=n=>'<svg viewBox="0 0 24 24"><path d="'+icons[n]+'"/></svg>'
const btn=(el,html,fn)=>{let b=document.createElement('button');b.innerHTML=html;b.onclick=()=>{b.blur();fn()};$(el).append(b);return b}
let mode='menu',at=4,save={sound:true,voice:true,quality:matchMedia('(pointer: coarse)').matches?0:1},paused=false,weather=.08
try{Object.assign(save,JSON.parse(localStorage.getItem('lastPageV12')))}catch{}
if(!Number.isInteger(save.quality)||save.quality<0||save.quality>2)save.quality=matchMedia('(pointer: coarse)').matches?0:1
function record(){try{localStorage.setItem('lastPageV12',JSON.stringify(save))}catch{}}
let ac,mix,wind,noiseBuffer,beat=0
function note(f,d,volume,offset=0){
 if(!ac||!save.sound)return
 const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime+offset
 o.frequency.value=f;g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(volume,n+.035);g.gain.exponentialRampToValueAtTime(.0001,n+d);o.connect(g).connect(mix);o.start(n);o.stop(n+d)
}
function noise(hz){
 let src=ac.createBufferSource(),filter=ac.createBiquadFilter(),g=ac.createGain()
 src.buffer=noiseBuffer;filter.frequency.value=hz;src.connect(filter).connect(g).connect(mix);return [src,g.gain]
}
function crunch(surface='snow'){
 if(!ac||!save.sound)return
 const style=typeof trailFootMix!=='undefined'?(trailFootMix[surface]||trailFootMix.snow):{filter:1,level:1,tail:1}
 let [src,g]=noise((1250+Math.random()*1300)*style.filter),n=ac.currentTime
 g.setValueAtTime(.0001,n);g.linearRampToValueAtTime(.23*style.level,n+.03);g.exponentialRampToValueAtTime(.0001,n+.28*style.tail);src.start(n,Math.random());src.stop(n+.3*style.tail);note(74,.15,.06*style.level)
}
function audio(){
 if(ac){ac.resume();return}
 if(!window.AudioContext)return
 ac=new AudioContext();mix=ac.createGain();mix.connect(ac.destination);mix.gain.value=save.sound?.72:0
 noiseBuffer=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);let data=noiseBuffer.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 let src;[src,wind]=noise(390);wind.value=0;src.loop=true;src.start()
 // Procedural background melody loop removed per user request
}
document.addEventListener('pointerdown',audio)
function soundLabel(){ $('sound').innerHTML=icon(save.sound?'on':'off')+'<span class="caps">Sound '+(save.sound?'on':'off')+'</span>'}
function mute(){save.sound=!save.sound;audio();player.muted=!save.sound||!save.voice;if(mix)mix.gain.setTargetAtTime(save.sound?.72:0,ac.currentTime,.04);record();soundLabel()}
soundLabel();$('sound').onclick=mute;$('expand').innerHTML=icon('expand');$('expand').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{openBox('Display','This browser blocks fullscreen. Use the browser’s fullscreen command.');btn('box','Back',closeBox)}}
$('stop').innerHTML=icon('pause');$('stop').onclick=()=>pause()
function openBox(title,body=''){pauseLine();paused=true;$('overlay').hidden=false;$('box').innerHTML='<h2>'+title+'</h2>'+(body?'<p>'+body+'</p>':'')}
function closeBox(){paused=false;$('overlay').hidden=true;resumeLine()}
const snow=$('flakes').getContext('2d')
const particles=Array.from({length:1250},()=>[Math.random(),Math.random(),Math.random(),Math.random()*6])
function snowfall(t){
 let w=flakes.width,h=flakes.height;snow.clearRect(0,0,w,h)
 for(let i=0;i<weather*particles.length*(typeof renderQuality==='function'?[.32,.65,1][renderQuality()]:1);i++){
 let [a,b,r,j]=particles[i],v=.15+r*r,x=((a+t*(.025+weather*.3)*v)%1)*w+Math.sin(t+j)*7,y=((b+t*.128*v)%1)*h
 snow.fillStyle='rgba(255,255,255,'+(.18+.5*r)+')';snow.beginPath();snow.ellipse(x,y,.45+r*1.6,.45+r*(1.7+weather*3),-.4-weather*.6,0,Math.PI*2);snow.fill()
 }
}

{
 const texture=document.createElement('canvas');texture.width=texture.height=360
 let g=texture.getContext('2d');g.fillStyle='#fff9e9';g.fillRect(0,0,360,360)
 for(let i=0;i<13000;i++){g.fillStyle='rgba(40,30,21,'+Math.random()*.65+')';let r=Math.random()**5*2+.3;g.fillRect(Math.random()*360,Math.random()*360,r,r*.68)}
 Object.assign(document.querySelector('h1').style,{backgroundImage:'url('+texture.toDataURL()+')',backgroundClip:'text',color:'transparent',textShadow:'none'})
}
