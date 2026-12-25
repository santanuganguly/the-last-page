// Soil Studio by mohamedachrefelouafi (MIT, © 2026).
// Source: https://github.com/achrefelouafi/GrassSystemThreeJS at b236b2a
// The grass used by https://patch.gg/patch/soil-and-grass (Patch, MIT).
// Adapted for Sandakphu's Three r160 height mesh, trail clearance and adaptive LOD.
// Full upstream license: licenses/SOIL-STUDIO-MIT.txt
function createTrailGrassChunk({points,sharedUniforms,sunLight,segments=4,look}) {
 const maxCount=points.length
 const THREE=T
  /* -- Blade base geometry: a vertical strip, x∈[-0.5,0.5], y∈[0,1] ---------- */
  const positions = [];
  const normals = [];
  const indices = [];
  for (let j = 0; j <= segments; j++) {
    const t = j / segments;
    positions.push(-0.5, t, 0, 0.5, t, 0);
    normals.push(0, 0, 1, 0, 0, 1); // overwritten in the shader
    if (j < segments) {
      const a = j * 2;
      indices.push(a, a + 1, a + 3, a, a + 3, a + 2);
    }
  }

  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3)
  );
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setIndex(indices);

  /* -- Per-instance attributes ---------------------------------------------- */
  const iPos = new Float32Array(maxCount * 3);
  const iYaw = new Float32Array(maxCount);
  const iHeight = new Float32Array(maxCount);
  const iWidth = new Float32Array(maxCount);
  const iPhase = new Float32Array(maxCount);
  const iCurlVar = new Float32Array(maxCount);
  const iColorVar = new Float32Array(maxCount);

  for (let i = 0; i < maxCount; i++) {
    const p=points[i]
    iPos.set([p.x,p.y,p.z],i*3)
    iYaw[i]=p.yaw;iHeight[i]=p.height;iWidth[i]=p.width;
    iPhase[i]=p.phase;iCurlVar[i]=p.curl;iColorVar[i]=p.color
  }
  geometry.setAttribute('iPos', new THREE.InstancedBufferAttribute(iPos, 3));
  geometry.setAttribute('iYaw', new THREE.InstancedBufferAttribute(iYaw, 1));
  geometry.setAttribute('iHeight', new THREE.InstancedBufferAttribute(iHeight, 1));
  geometry.setAttribute('iWidth', new THREE.InstancedBufferAttribute(iWidth, 1));
  geometry.setAttribute('iPhase', new THREE.InstancedBufferAttribute(iPhase, 1));
  geometry.setAttribute('iCurlVar', new THREE.InstancedBufferAttribute(iCurlVar, 1));
  geometry.setAttribute('iColorVar', new THREE.InstancedBufferAttribute(iColorVar, 1));
  geometry.instanceCount=0
  const bounds=new THREE.Box3()
  const point=new THREE.Vector3()
  for(const p of points)bounds.expandByPoint(point.set(p.x,p.y,p.z))
  bounds.expandByScalar(1.2)
  geometry.boundingSphere=bounds.getBoundingSphere(new THREE.Sphere())
  const uniforms = {
    uTime: sharedUniforms.uTime,
    uCurl: { value: 1.05 },
    uHeight: { value: look.height },
    uWidth: { value: look.width },
    uColorBase: { value: new THREE.Color(look.base) },
    uColorTip: { value: new THREE.Color(look.tip) },
    uColorVarAmt: { value: .29 },
    uTranslucency: { value: .35 },
    uSunDir: { value: new THREE.Vector3(1,1,1).normalize() },
    uCameraPos: { value: new THREE.Vector3() },
    uWindDir: { value: new THREE.Vector2(.94,.34).normalize() },
    uWindStrength: sharedUniforms.uWindStrength,
    uWindSpeed: {value:1.2},
    uWindScale: {value:.42},
    uGust: {value:.72},
  }
  const material = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.47,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  material.onBeforeCompile = (shader) => {
    // Bind the trail placement and look uniforms.
    Object.assign(shader.uniforms, uniforms);

    /* ---- Vertex: instancing + terrain snap + curl + wind ----------------- */
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
        attribute vec3  iPos;
        attribute float iYaw;
        attribute float iHeight;
        attribute float iWidth;
        attribute float iPhase;
        attribute float iCurlVar;
        attribute float iColorVar;

        uniform float uCurl;
        uniform float uHeight;
        uniform float uWidth;
        uniform vec2  uWindDir;
        uniform float uWindStrength;
        uniform float uWindSpeed;
        uniform float uWindScale;
        uniform float uGust;
        uniform float uTime;

        varying float vT;
        varying float vColorVar;
        varying vec3  vGrassWorld;

        // filled by computeBlade(), reused by both the normal and position stages
        vec3 gPos;
        vec3 gNrm;

        void computeBlade() {
          float t    = position.y;                 // 0 (base) .. 1 (tip)
          float side = position.x;                 // -0.5 .. 0.5

          // CPU placement uses the actual trail's mesh, so the geometric
          // grassy patches are rooted and the path remains unobstructed.
          float h = uHeight * iHeight;
          float w = uWidth * iWidth * (1.0 - t) * (0.7 + 0.3 * (1.0 - t));

          // Resting curl as a circular arc of total angle A (exact, stable A→0).
          float A = uCurl * iCurlVar;
          float yA, zA, Tc, Ts;
          if (abs(A) > 0.001) {
            yA = h * sin(A * t) / A;
            zA = h * (1.0 - cos(A * t)) / A;
            Tc = cos(A * t); Ts = sin(A * t);
          } else {
            yA = h * t; zA = 0.0; Tc = 1.0; Ts = 0.0;
          }
          vec3 pLocal = vec3(side * w, yA, zA);
          vec3 nLocal = vec3(0.0, -Ts, Tc);        // blade-face normal along arc

          // Yaw the blade around Y by its per-instance heading.
          float cy = cos(iYaw), sy = sin(iYaw);
          vec3 pR = vec3(pLocal.x * cy + pLocal.z * sy, pLocal.y,
                        -pLocal.x * sy + pLocal.z * cy);
          vec3 nR = vec3(nLocal.x * cy + nLocal.z * sy, nLocal.y,
                        -nLocal.x * sy + nLocal.z * cy);

          // Coherent wind: a shared travelling gust + fine per-blade flutter,
          // pushing the blade along the wind direction, strongest at the tip.
          float gph = dot(iPos.xz, uWindDir) * uWindScale + uTime * uWindSpeed + iPhase;
          float gust = sin(gph) * 0.6 + sin(gph * 0.5 + 1.7) * 0.4;
          float flutter = sin(uTime * 8.0 + iPhase * 3.0) * 0.15 * uGust;
          float sway = (gust + flutter) * uWindStrength * h*.46;
          vec2 windOff = uWindDir * sway * (t * t);

          float gy = iPos.y;          // snap base to the terrain
          gPos = vec3(iPos.x + pR.x + windOff.x,
                      gy + pR.y,
                      iPos.z + pR.z + windOff.y);
          gNrm = normalize(nR);
          vT = t;
          vColorVar = iColorVar;
          vGrassWorld = gPos;
        }
        `
      )
      .replace(
        '#include <beginnormal_vertex>',
        `computeBlade();\n  vec3 objectNormal = gNrm;`
      )
      .replace('#include <begin_vertex>', `vec3 transformed = gPos;`);

    /* ---- Fragment: gradient blades + base AO + backlight translucency ----- */
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
        uniform vec3  uColorBase;
        uniform vec3  uColorTip;
        uniform float uColorVarAmt;
        uniform float uTranslucency;
        uniform vec3  uSunDir;
        uniform vec3  uCameraPos;
        varying float vT;
        varying float vColorVar;
        varying vec3  vGrassWorld;
        `
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
        vec3 gcol = mix(uColorBase, uColorTip, vT);
        gcol *= mix(1.0 - uColorVarAmt, 1.0 + uColorVarAmt, vColorVar);
        gcol *= mix(0.5, 1.0, smoothstep(0.0, 0.35, vT)); // base occlusion
        diffuseColor.rgb = gcol;
        `
      )
      .replace(
        '#include <emissivemap_fragment>',
        /* glsl */ `#include <emissivemap_fragment>
        vec3 Vd = normalize(uCameraPos - vGrassWorld);
        float back = pow(clamp(dot(-Vd, normalize(uSunDir)), 0.0, 1.0), 2.0);
        totalEmissiveRadiance += uColorTip * back * uTranslucency * vT;
        `
      );
  };
  material.customProgramCacheKey = () => 'sandakphu-soil-studio-grass-v1';

  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = true;
  mesh.castShadow = false; // thin blades: skip the shadow pass for performance
  mesh.receiveShadow = true;

  return {
    mesh,
    material,
    uniforms,
    maxCount,
    setDensity(d) {
      geometry.instanceCount = Math.floor(maxCount * THREE.MathUtils.clamp(d, 0, 1));
    },
    update(cameraPos) {
      uniforms.uCameraPos.value.copy(cameraPos);
      uniforms.uSunDir.value.copy(sunLight.position).sub(sunLight.target.position).normalize();
    },
  };
}


// Match the actual indexed terrain mesh (triangle interpolation), not a
// separate procedural plane. The player, props and grass retain one terrain.
function sampleTrailGround(plane,x,d){
 const {widthSegments:cols,heightSegments:rows}=plane.parameters
 const p=plane.attributes.position,fx=(x+25)*cols/50,fy=(100-d)*rows/110
 const ix=Math.max(0,Math.min(cols-1,Math.floor(fx))),iy=Math.max(0,Math.min(rows-1,Math.floor(fy)))
 const u=Math.max(0,Math.min(1,fx-ix)),v=Math.max(0,Math.min(1,fy-iy)),i=iy*(cols+1)+ix
 const a=p.getY(i),b=p.getY(i+cols+1),e=p.getY(i+1),f=p.getY(i+cols+2)
 return u+v<=1?a+(e-a)*u+(b-a)*v:f+(b-f)*(1-u)+(e-f)*(1-v)
}
function trailGrassLook(theme,task){
 if(theme===11||theme===14||theme===15||theme===17)return null
 if(task==='jaubari')return {height:.32,width:.035,base:0x33421b,tip:0x91b554,count:8400,coverage:.91}
 if(task==='panda')return {height:.25,width:.032,base:0x2e4227,tip:0x78904a,count:5700,coverage:.68}
 if(['tonglu','pond','flags'].includes(task)||theme>8)return {height:.16,width:.022,base:0x4d4731,tip:0x9f956a,count:950,coverage:.20}
 return {height:.27,width:.033,base:0x344721,tip:0x83a94d,count:7100,coverage:.78}
}
function trailGrassPoints(plane,start,end,look,count,theme,task,pathCentre){
 let seed=(Math.round(start*17)+theme*977+5839)>>>0
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const points=[],clumps=[]
 // Patchy tufts mix short blades and taller curled tips, without uniform rows.
 for(let i=0;i<65;i++){
  const d=start+rand()*(end-start),side=rand()<.5?-1:1
  clumps.push({d,offset:side*(1.95+rand()*5.35),span:.22+rand()*.85,wet:rand()})
 }
 for(let i=0;i<count*8&&points.length<count;i++){
  const clump=clumps[Math.floor(rand()*clumps.length)]
  const d=Math.max(start+.01,Math.min(end-.01,clump.d+(rand()-.5)*clump.span*3))
  const offset=clump.offset+(rand()-.5)*clump.span*2.2
  // Preserve staircase treads, path edges, lodge courtyard and farmhouses.
  if(Math.abs(offset)<1.66||Math.abs(offset)>7.8)continue
  const x=pathCentre(d)+offset
  if(typeof siteClear==='function'&&siteClear(x,d,.28))continue
  if(theme===4&&x>1.5&&d>5&&d<24)continue
  if(task==='jaubari'&&d>30&&d<40&&offset>5.4)continue
  if(task==='packs'&&d>33&&d<41&&offset>5.4)continue
  const noise=.5+.25*Math.sin(x*1.37+d*.69)+.25*Math.cos(x*.41-d*1.33)
  if(rand()>(.28+.64*noise)*look.coverage)continue
  const y=sampleTrailGround(plane,x,d)
  const slope=Math.max(Math.abs(sampleTrailGround(plane,x+.14,d)-y),Math.abs(sampleTrailGround(plane,x,d+.14)-y))
  if(slope>.21)continue
  points.push({x,y:y-.035,z:-d,yaw:rand()*6.283,height:(.52+rand()*.69)*(.80+.25*clump.wet),width:.72+rand()*.58,phase:rand()*6.283,curl:.6+rand()*.8,color:rand()})
 }
 return points
}
const grassMaxQuality=()=>typeof software!=='undefined'&&software?0:selectedQuality()
function makeTrailGrassField(plane,theme,task){
 const look=trailGrassLook(theme,task)
 if(!look)return null
 const owner=scene,quality=grassMaxQuality(),chunks=[],slots=[]
 const sharedUniforms={uTime:trailAir.time,uWindStrength:trailAir.strength}
 for(let d=-2;d<68;d+=9)slots.push({start:d,end:Math.min(d+9,68),built:false})
 const field={owner,plane,theme,task,quality,chunks,slots,look,sharedUniforms,lastD:Infinity,lastQ:-1}
 // Only allocate the starting view and a seven-metre approach buffer;
 // distant tufts are generated deterministically before they can be seen.
 ensureTrailGrassChunks(field,0)
 return field
}
function ensureTrailGrassChunks(field,d){
 const {owner,plane,theme,task,quality,chunks,slots,look,sharedUniforms}=field
 const keep=[12,19,28][quality]+7
 for(const slot of slots){
  if(slot.built||Math.max(slot.start-d,0,d-slot.end)>keep)continue
  const count=Math.round(look.count*[.32,.66,1][quality])
  const points=trailGrassPoints(plane,slot.start,slot.end,look,count,theme,task,course)
  slot.built=true
  if(!points.length)continue
  const chunk=createTrailGrassChunk({points,sharedUniforms,sunLight,segments:quality===0?3:quality===1?4:5,look})
  chunk.mesh.name='Soil Studio trail grass';chunk.start=slot.start;chunk.end=slot.end
  owner.add(chunk.mesh);chunks.push(chunk)
 }
}
function buildTrailGrass(plane){
 if(typeof scene==='undefined'||!scene)return
 scene.userData.trailGrass=makeTrailGrassField(plane,at,eventNow?.task)
}
function grassChunkDensity(distance,q){
 const maxDistance=[12,19,28][q]
 if(distance>maxDistance)return 0
 return [0.32,.66,1][q]*(distance<=8?1:distance<=16?.70:.42)
}
function updateTrailGrass(force=false){
 if(typeof scene==='undefined'||!scene||!cam)return
 let field=scene.userData.trailGrass
 if(!field||field.owner!==scene)return
 if(grassMaxQuality()>field.quality){
  for(const c of field.chunks){c.mesh.removeFromParent();c.mesh.geometry.dispose();c.material.dispose()}
  field=scene.userData.trailGrass=makeTrailGrassField(field.plane,field.theme,field.task)
 }
 if(!field)return
 const d=-cam.position.z,q=typeof software!=='undefined'&&software?0:renderQuality()
 ensureTrailGrassChunks(field,d)
 for(const c of field.chunks)c.update(cam.position)
 if(!force&&q===field.lastQ&&Math.abs(d-field.lastD)<1.25)return
 field.lastD=d;field.lastQ=q
 for(const c of field.chunks){
  const distance=Math.max(c.start-d,0,d-c.end)
  const count=Math.min(c.maxCount,Math.round(field.look.count*grassChunkDensity(distance,q)))
  c.mesh.visible=count>0
  c.setDensity(count/c.maxCount)
 }
}
