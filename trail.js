const T=THREE,V=T.Vector3,pi=Math.PI,{sin,cos,abs,min,max,hypot}=Math,clamp=(v,a,b)=>min(b,max(a,v))
let software=false,ren,scene,cam,mission,goal,dist,x,yaw,pitch,elapsed,step,lastStep,pack,warm,near,keys={},drag,joy=[0,0],seed,objects,animal,signal,noticeTime=0,active=false,fallback
const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const course=d=>2.7*sin(d*.129+at)+1.15*sin(d*.23)
function height(x,d,ground=false){
 const r=x-course(d),a=abs(r),edge=max(0,a-2.12)
 const step=onSteps(d)
 let floor=elevation(d,true)
 let center=step?elevation(d):floor
 if(ground){
  let recess=0
  for(const f of flights)recess=max(recess,smooth(f.start-.34,f.start+.16,d)*(1-smooth(f.end-.21,f.end+.15,d)))
  center=floor-recess*.154
 }
 const mix=smooth(1.19,1.92,a)
 const ripple=.12*sin(x*2.3+d*.74)+.09*cos(2.65*x-d)+.074*cos(d*2)
 let y=center+(floor-center+ripple+.13)*mix+min(3,edge)*(.14+.09*cos(d*.66+x)+.05*sin(d*3.2))+(r>0?.38:-.89)*max(0,edge-1.4)
 if(at===6&&r<0)y-=smooth(2,8,a)*(2.7+.95*sin(.22*d))
 if(at===4){
  const terrace=clamp((x-1.18)*1.16,0,1)*clamp((8-abs(d-12))/2.8,0,1)
  y+=(1.76-y)*terrace
 }
 return y
}
const load=new T.TextureLoader()
function texture(f,normal=false){
 let t=load.load(f);if(!normal)t.colorSpace=T.SRGBColorSpace
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t
}
const snowMap=texture('snow.jpg'),bump=texture('normal.jpg',true),rockMap=texture('rock.jpg')
function resize(){
 flakes.width=innerWidth;flakes.height=innerHeight
 if(ren){ren.setPixelRatio(min(devicePixelRatio,[.6,1,1.65][save.quality],(software?[500,mode==="menu"||at===9?1110:800,1440]:[1000,1800,2650])[save.quality]/innerWidth));ren.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<1?78:66;cam.updateProjectionMatrix()}
 if(fallback){world.width=innerWidth;world.height=innerHeight}
}
onresize=resize;resize()
function mesh(geo,mat,x,y,d){
 let o=new T.Mesh(geo,mat)
 o.position.set(x,y,-d);scene.add(o);return o
}
function pole(a,b,r,mat){
 let o=mesh(new T.CylinderGeometry(r,r, a.distanceTo(b),7),mat,0,0,0)
 o.position.lerpVectors(a,b,.5);o.quaternion.setFromUnitVectors(new V(0,1,0),b.clone().sub(a).normalize());return o
}
function flags(d){
 let y=height(course(d),d),mat=new T.MeshLambertMaterial({color:0x4d3727}),x=course(d)
 for(let sign of [-1,1])pole(new V(x+sign*3.2,y-1,-d),new V(x+sign*3.3,y+3.3,-d),.059,mat)
 let a=new V(x-3.3,y+3.3,-d)
 for(let j=1;j<=23;j++){
 let b=new V(x-3.3+6.6*j/23,y+3.3-.57*sin(j*pi/23),-d)
 pole(a,b,.01,mat)
 let col=[0x274e98,0xe7e4ca,0xb22b20,0x21855c,0xfbb627][j%5]
 let geo=new T.PlaneGeometry(.27,.33+random()*.13,5,6),p=geo.attributes.position
 for(let i=0;i<p.count;i++)p.setZ(i,.04*cos(35*p.getX(i)+.5*p.getY(i)))
 geo.computeVertexNormals()
 let o=mesh(geo,new T.MeshLambertMaterial({color:col,side:T.DoubleSide}),(a.x+b.x)/2,b.y-.19,d)
 o.rotation.x=-random()*.7;o.rotation.z=random()*.22;flagCloth.push(o);a=b
 }
}
function rendererReady(){
 if(fallback)return false
 if(!ren){
 try{
 const probe=document.createElement('canvas').getContext('webgl2')
 if(probe){
  const info=probe.getExtension('WEBGL_debug_renderer_info')
  software=info&&/swiftshader|llvmpipe/i.test(probe.getParameter(info.UNMASKED_RENDERER_WEBGL))
  probe.getExtension('WEBGL_lose_context')?.loseContext()
 }
 ren=new T.WebGLRenderer({canvas:world,alpha:true,antialias:!software,powerPreference:'high-performance'});cam=new T.PerspectiveCamera(66,1,.045,100)}
 catch{fallback=world.getContext('2d');resize();return}
 let gl=ren.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info')
 software=info&&/swiftshader|llvmpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
 resize()
 }
 return !!ren
}
function initScene(){
 if(!rendererReady())return
 if(scene){party.forEach(o=>o.removeFromParent())}
 if(scene)scene.traverse(o=>{if(o.userData.ownMap)o.material.map.dispose();if(o.isInstancedMesh)o.dispose();if(o.isMesh)o.geometry.dispose();if(o.material)o.material.dispose()})
 scene=new T.Scene();flagCloth=[];smoke=null
 let storm=at>=11&&at<=15,late=at===17
 scene.fog=new T.FogExp2(storm?0x516c86:late?0xffd5b8:0xb5cbd7,storm?.065:late?.021:.022)
 scene.add(new T.HemisphereLight(storm?0x8eb5dd:0xc4dcff,0x687489,storm?.54:1.32))
 let sun=new T.DirectionalLight(storm?0xbed4fa:0xffdfb7,storm?.35:2.42)
 sun.position.set(-12,8,-6);scene.add(sun)
 lampOn=storm;lamp=new T.SpotLight(0xffda98,0,18,.59,.68,1.34);scene.add(lamp,lamp.target);lampUI()
 if(at===14){
  scene.fog.color.setHex(0x101f39);scene.fog.density=.045
  sun.intensity=.19;scene.children[0].intensity=.24
 }
 let shadeSpots=objects.filter(o=>o.n===4)
 let plane=new T.PlaneGeometry(50,110,software?92:184,software?190:365),p=plane.attributes.position,colors=[],uv=plane.attributes.uv
 for(let i=0;i<p.count;i++){
 let X=p.getX(i),d=p.getY(i)+45,R=X-course(d),y=height(X,d,true)
 p.setXYZ(i,X,y,-d);uv.setXY(i,X/3,d/3)
 let k=.93+.07*sin(X+d*.36)
 k*=.87+.13*random()
 if(abs(R)<1.35)k*=.84+.1*random()
 if(abs(R)>2.9)k*=.78
 for(const o of shadeSpots){
 let dz=d-o.d;if(abs(dz)>o.s*1.85)continue
 let dx=X-o.x
 let rr=(dx*dx+dz*dz)/(o.s*o.s)
 if(rr<3.4)k*=.4+.6*clamp((rr-.65)/2.75,0,1)
 }
 colors.push(k**1.46,k**1.12,k)
 }
 plane.setAttribute('color',new T.Float32BufferAttribute(colors,3));plane.computeVertexNormals()
 groundShader(plane)
 if(software){snowMap.anisotropy=1;rockMap.anisotropy=1;bump.anisotropy=1}
 let stone=new T.MeshLambertMaterial({map:rockMap,color:0x77716a}),cap=new T.MeshLambertMaterial({map:snowMap})
 for(let o of objects){
 let {n,x:X,d,s}=o
 if(n===3)continue
 if(n===4){
 let g=new T.IcosahedronGeometry(1,software?2:4),p=g.attributes.position
 for(let i=0;i<p.count;i++){let a=p.getX(i),b=p.getY(i),c=p.getZ(i);let m=1+sin(6*a+2*c)*.107+.032*cos(b*13+c*4)+.044*sin(a*18-b*2+c*5)
 p.setXYZ(i,a*m,b*.75*m+.08*sin(a*5+c*3),c*m)}
 g.computeVertexNormals()
 let normals=g.attributes.normal
 for(let i=0;i<p.count;i++)normals.setXYZ(i,p.getX(i),p.getY(i)*1.4,p.getZ(i))
 let y=height(X,d)-.16*s
 let rock=mesh(g,stone,X,y,d);rock.scale.set(s,s,s*.85)
 let sg=g.clone(),q=sg.attributes.position
 for(let j=0;j<q.count;j++)q.setY(j,q.getY(j)*.93+.06*cos(q.getX(j)*5+q.getZ(j)*2))

 let top=mesh(sg,greenTrail()?stone:cap,X,y+s*.185,d);top.scale.set(s*.97,s*.97,s*.826)
 }}
 // Two staggered boot prints at each bend lead to the next person.
 const prints=new T.MeshLambertMaterial({color:greenTrail()?0x675746:0x7588a1})
 for(let d=.4,i=0;d<mission.length-1;d+=.66,i++){
 if(onSteps(d))continue
 let l=course(d)+.13*(i%2?1:-1)+.32*sin(.6*d)+mission.side*clamp((d-mission.length+7)/6,0,1)
 let o=mesh(new T.SphereGeometry(1,5,3),prints,l,height(l,d)+.006,d)
 o.scale.set(.058,.013,.145);o.rotation.y=-(course(d+.1)-course(d))/.1
 o.rotation.x=(height(l,d+.1)-height(l,d-.1))/.2
 }
 if(!storm&&at!==6)flags(at===17?mission.length:at===4?17:11)
 let trees=objects.filter(o=>o.n===3&&(o.d<3||o.x>course(o.d)+2||o.x<course(o.d)-8&&o.d<28)&&!(at===17&&o.d>27))
 addForest(trees.filter((o,i)=>at>7||i%5===0),!greenTrail())
 if(at<=7)addForest(trees.filter((o,i)=>i%5!==0),false)
 floorCover();lodges();buildStairs();buildSky()
}
function buildTrail(theme,length){
 at=theme;grade(theme);mission={length,side:0};seed=theme*611;dist=pitch=yaw=0;x=course(0);objects=[]
 for(let i=0;i<(software?70:104);i++){
 let d=random()*(mission.length+23)-6,sign=random()<.54?1:-1,X=course(d)+sign*(3.9+random()*10)
 if(at===17&&d>40||at===4&&((sign===1&&d<17&&d>1)||(sign===-1&&d>6&&d<19)))continue
 if(at===6&&(sign<0||i%5))continue
 if(sign===-1&&d%24>8&&at!==11)continue
 objects.push({n:3,x:X,d,s:min(4+random()*9,(abs(X-course(d))-1.45)*2.1)})
 }
 if(at===4)for(let j=0;j<6;j++){
 let d=5+j*1.9
 objects.push({n:3,x:-8.3-random()*6,d,s:6.5+random()*5})
 }
 for(let i=0;i<74;i++){
 let d=random()*(mission.length+20),right=random()<.64,X=course(d)+(right?1:-1)*(3.3+random()*4)
 if(at===6||at===8&&d<27||at===4&&d<27)continue;objects.push({n:4,x:X,d,s:min(abs(X-course(d))-2.35,right?.5+random()*2.1:.23+random()*.9)})
 }
 for(let d=8;d<mission.length-5;d+=at===17?6:8.5){
 let X=course(d)+(random()<.5?-1:1)*((at>=11)?.58:1.65)
 if(![6,8,14].includes(at)&&!onSteps(d))objects.push({n:4,x:course(d)+(X>course(d)?1:-1)*2.49,d,s:.54,block:true})
 }
 initScene();resize()
}
let touch
$('stick').onpointerdown=e=>{touch=e.pointerId;$('stick').setPointerCapture(touch);moveStick(e)}
function moveStick(e){
 let b=$('stick').getBoundingClientRect(),x=(e.clientX-b.left)*2/b.width-1,y=(e.clientY-b.top)*2/b.height-1,k=max(hypot(x,y),1)
 joy=[x/k,-y/k];$('stick').firstChild.style.transform='translate('+joy[0]*31+'px,'+(-joy[1]*31)+'px)'
}
$('stick').onlostpointercapture=()=>{touch=null;joy=[0,0];$('stick').firstChild.style.transform=''}
// Mouse position controls the orbit. Touch uses a second finger beside the joystick.
let aimX=0,aimY=0
function centerLook(){
 aimX=aimY=yaw=pitch=0
 drag=null
}
function canLook(){
 return !paused&&(mode==='walk'||['still','cast','dawn'].includes(visual))
}
function smoothLook(dt){
 if(!canLook())return
 const blend=1-Math.exp(-15*dt)
 yaw+=(aimX-yaw)*blend
 pitch+=(aimY-pitch)*blend
}
addEventListener('pointerdown',e=>{
 if(e.pointerType!=='mouse'&&canLook()&&e.pointerId!==touch&&!e.target.closest('button,#stick,#overlay'))
  drag=[e.pointerId,e.clientX,e.clientY]
})
addEventListener('pointermove',e=>{
 if(!canLook())return
 if(e.pointerId===touch){moveStick(e);return}
 if(e.pointerType==='mouse'){
  if(e.target.closest('button,#overlay'))return
  const mx=e.clientX*2/innerWidth-1;aimX=mode==='walk'?clamp(mx*(.92+mx*mx*2.65),-pi,pi):mx*1.06
  aimY=(1-2*e.clientY/innerHeight)*(mode==='walk'?.92:.55)
 }else if(drag&&drag[0]===e.pointerId){
  aimX=clamp(aimX+(e.clientX-drag[1])*.006,-pi,pi)
  aimY=clamp(aimY-(e.clientY-drag[2])*.004,-.95,.95)
  drag=[e.pointerId,e.clientX,e.clientY]
 }
})
onpointerup=onpointercancel=e=>{if(drag&&drag[0]===e.pointerId)drag=null}
