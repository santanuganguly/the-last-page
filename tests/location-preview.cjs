const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const p=fs.readFileSync('play.js','utf8')
const buttons=[],headings=[],events=[],elements={}
const c=vm.createContext({assert,console,Math,Number,buttons,headings,events,
 story:[],game:null,pc:-1,eventNow:null,mode:'menu',previewing:false,
 save:{progress:{pc:27,game:{stamina:62}},chapters:{2:{pc:60}}},
 walk(who,line,length,theme,actors,task=''){c.story.push({type:'walk',who,line,length,theme,actors,task})},
 add(type,who,line,opts,style,extra){c.story.push({type,who,line,opts,style,...extra})},
 audio(){},initial(){return {stamina:100}},show(m){c.mode=m},startWalk(e){events.push(['walk',e.task])},interlude(e){events.push(['interlude',e.task])},
 btn(id,label,onclick){const b={label,onclick,dataset:{}};buttons.push(b);return b},
 openBox(){buttons.length=0;headings.length=0},previewCast(){events.push(['cast'])},pause(){events.push(['pause'])},closeBox(){events.push(['close'])},
 document:{createElement(){return {textContent:''}}},$:(id)=>elements[id]??={append(h){headings.push(h.textContent)}}})
vm.runInContext(p.split('\n').filter(l=>l.startsWith('walk(')||l.startsWith("add('interlude'")).join('\n'),c)
vm.runInContext(fs.readFileSync('atmosphere.js','utf8'),c)
vm.runInContext(p.slice(p.indexOf('const locationPreviews='),p.indexOf('function home(){')),c)
vm.runInContext(`
 const saved=JSON.stringify(save)
 openSceneSelect()
 assert.equal(headings[0],'Nine locations')
 assert.equal(buttons.filter(b=>b.dataset.location).length,9)
 const found=new Set()
 for(const [label,task,key] of locationPreviews){
  const button=buttons.find(b=>b.dataset.location===key)
  assert(button&&button.label===label)
  button.onclick()
  assert(mode==='walk'&&previewing&&game.sample)
  assert.equal(eventNow.task,task);assert.strictEqual(story[pc],eventNow)
  assert.equal(trailIdentity(eventNow.theme,eventNow.task).key,key)
  assert.equal(JSON.stringify(save),saved)
  found.add(key)
 }
 assert.equal(found.size,9)
 assert.equal(events.filter(x=>x[0]==='walk').length,9)
 for(const [label,task,type] of extraScenePreviews){
  buttons.find(b=>b.label===label).onclick()
  assert.equal(eventNow.task,task);assert.equal(eventNow.type,type)
  assert.equal(JSON.stringify(save),saved)
 }
 openSceneSelect(true);buttons.at(-1).onclick()
 assert.equal(events.at(-1)[0],'pause')
 console.log('Nine direct location previews, eight additional scenes, correct climate profile and unchanged saved checkpoint passed.')
`,c)
