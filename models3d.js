// Shared GLB loader, meshopt setup, instancing, safe disposal, and lighting helpers
// Supports Microsoft Rocketbox avatars/animals (MIT), 0 A.D. (CC BY-SA 3.0),
// and Objaverse/Sketchfab CC BY 4.0 compressed textured GLBs.
// The stand-alone cast and grip demos do not have a game loading overlay.
const trackAsset = (promise,name) => typeof Stream==='undefined'
  ? promise.catch(error=>console.error(name,error)) : Stream.track(promise,name);
const M3D = (() => {
  let _loader = null;
  const _cache = new Map();
  const _animCache = new Map();
  const _sharedGeom = new WeakSet();
  const _sharedMat = new WeakSet();
  const _sharedTex = new WeakSet();

  function getLoader() {
    if (_loader) return _loader;
    _loader = new TrailLoader();
    if (window.MeshoptDecoder && typeof _loader.setMeshoptDecoder === 'function') {
      _loader.setMeshoptDecoder(window.MeshoptDecoder);
    }
    return _loader;
  }

  function markShared(root) {
    root.traverse(o => {
      o.userData.sharedAsset = true;
      if (o.geometry) _sharedGeom.add(o.geometry);
      const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of mats) {
        _sharedMat.add(m);
        for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap']) {
          if (m[k]) _sharedTex.add(m[k]);
        }
      }
    });
  }

  function tuneMaterial(m, opts = {}) {
    if (!m) return;
    if (m.isMeshStandardMaterial || m.isMeshPhysicalMaterial) {
      if (opts.nature || opts.foliage) {
        m.metalness = 0;
        m.roughness = Math.max(m.roughness ?? 0.85, 0.78);
      } else if (opts.character) {
        m.metalness = Math.min(m.metalness ?? 0, 0.08);
        m.roughness = Math.max(m.roughness ?? 0.72, 0.58);
      } else if (opts.prop) {
        m.metalness = Math.min(m.metalness ?? 0.15, 0.35);
        m.roughness = Math.max(m.roughness ?? 0.75, 0.5);
      } else {
        m.metalness = Math.min(m.metalness ?? 0.1, 0.25);
        m.roughness = Math.max(m.roughness ?? 0.82, 0.62);
      }
      if (m.map) {
        m.map.colorSpace = T.SRGBColorSpace;
        m.map.anisotropy = (typeof software !== 'undefined' && software) ? 1 : 4;
      }
      // Alpha-cutout foliage (0 A.D. pines/bamboo/ferns/shrubs) & Rocketbox hair cards
      const matName = (m.name || '').toLowerCase();
      if (opts.foliage || (m.alphaTest > 0) || (m.map && /leaf|leaves|foliage|needle|branch|fern|bush|bamboo|pine|fir|cedar|birch|grass/.test(matName))) {
        m.alphaTest = Math.max(m.alphaTest || 0, 0.32);
        m.transparent = false;
        m.depthWrite = true;
        m.side = T.DoubleSide;
      }
      if (opts.character && (matName.includes('opacity') || matName.includes('hair') || matName.includes('lash'))) {
        m.alphaTest = Math.max(m.alphaTest || 0, 0.22);
        m.transparent = false;
        m.depthWrite = true;
        m.side = T.DoubleSide;
        m.roughness = 0.82;
      }
      if (opts.doubleSide) m.side = T.DoubleSide;
      m.needsUpdate = true;
    }
  }

  function load(url, opts = {}) {
    const fetchUrl = (url.includes('?') ? url : url + '?v=20261224b');
    const key = url;
    if (_cache.has(key)) return _cache.get(key);
    const p = (async () => {
      if (window.MeshoptDecoder?.ready) await window.MeshoptDecoder.ready;
      return new Promise((resolve, reject) => {
        getLoader().load(
          fetchUrl,
          gltf => {
            const root = gltf.scene;
            root.traverse(o => {
              if (o.isMesh) {
                const mats = Array.isArray(o.material) ? o.material : [o.material];
                mats.forEach(m => tuneMaterial(m, opts));
                const isOpacityCard = opts.character && mats.some(m => /opacity|hair|lash/i.test(m?.name || ''));
                o.castShadow = opts.castShadow !== false && !isOpacityCard;
                o.receiveShadow = opts.receiveShadow !== false;
              }
            });
            root.updateMatrixWorld(true);
            const box = new T.Box3().setFromObject(root);
            const size = box.getSize(new V());
            const center = box.getCenter(new V());
            markShared(root);
            resolve({ gltf, scene: root, box, size, center });
          },
          undefined,
          err => {
            console.warn('M3D failed to load', url, err);
            _cache.delete(key);
            reject(err);
          }
        );
      });
    })();
    _cache.set(key, p);
    return p;
  }

  function loadAnims(gender) {
    if (_animCache.has(gender)) return _animCache.get(gender);
    const url = 'models/anims/' + (gender === 'female' ? 'female' : 'male') + '.glb?v=20261224b';
    const p = (async () => {
      if (window.MeshoptDecoder?.ready) await window.MeshoptDecoder.ready;
      return new Promise((resolve, reject) => {
        getLoader().load(
          url,
          gltf => {
            const map = {};
            for (const clip of gltf.animations || []) {
              // Strip horizontal root-motion drift from Bip01 Pelvis so looping walk/stroll/idle clips
              // NEVER walk forward a few steps and snap back to the start! Preserve vertical bobbing.
              const isLoco = /walk|stroll|run|jog|march|step/i.test(clip.name);
              for (const track of clip.tracks || []) {
                if (track.name.endsWith('.position') && track.name.includes('Pelvis')) {
                  const v = track.values;
                  const n = Math.floor(v.length / 3);
                  if (n >= 2) {
                    for (let k = 0; k < 3; k++) {
                      const v0 = v[k];
                      let mn = v0, mx = v0;
                      for (let i = 1; i < n; i++) {
                        const val = v[i * 3 + k];
                        if (val < mn) mn = val;
                        if (val > mx) mx = val;
                      }
                      const range = mx - mn;
                      // Any axis with large travel (>0.12m) or end-to-end drift (>0.06m) is horizontal root motion!
                      const drift = Math.abs(v[(n - 1) * 3 + k] - v0);
                      if (isLoco && (range > 0.12 || drift > 0.06)) {
                        for (let i = 0; i < n; i++) v[i * 3 + k] = v0;
                      } else if (drift > 0.08) {
                        for (let i = 0; i < n; i++) v[i * 3 + k] = v0;
                      }
                    }
                  }
                }
              }
              map[clip.name] = clip;
            }
            resolve(map);
          },
          undefined,
          err => {
            console.warn('M3D anims failed', url, err);
            _animCache.delete(gender);
            reject(err);
          }
        );
      });
    })();
    _animCache.set(gender, p);
    return p;
  }

  // Clone a SkinnedMesh hierarchy safely with rebound Skeletons (required for Rocketbox animals/humans)
  function cloneSkinned(source, opts = {}) {
    const sourceLookup = new Map();
    const cloneLookup = new Map();
    const clone = source.clone(true);
    const parallelTraverse = (a, b, fn) => {
      fn(a, b);
      for (let i = 0; i < a.children.length; i++) parallelTraverse(a.children[i], b.children[i], fn);
    };
    parallelTraverse(source, clone, (sNode, cNode) => {
      sourceLookup.set(cNode, sNode);
      cloneLookup.set(sNode, cNode);
    });
    const tint = opts.tint != null ? new T.Color(opts.tint) : null;
    const emissive = opts.emissive != null ? new T.Color(opts.emissive) : null;
    clone.traverse(node => {
      node.userData.sharedAsset = true;
      if (node.isMesh) {
        node.castShadow = opts.castShadow !== false;
        node.receiveShadow = opts.receiveShadow !== false;
        if (node.isSkinnedMesh) {
          node.frustumCulled = false;
          const sourceMesh = sourceLookup.get(node);
          if (sourceMesh?.skeleton) {
            const bones = sourceMesh.skeleton.bones.map(b => cloneLookup.get(b));
            node.bind(new T.Skeleton(bones, sourceMesh.skeleton.boneInverses), sourceMesh.bindMatrix.clone());
          }
        } else if (opts.frustumCulled === false) {
          node.frustumCulled = false;
        }
        if (tint || emissive || opts.doubleSide || opts.alphaTest != null) {
          const cloneMat = m => {
            const nm = m.clone();
            if (tint && nm.color) nm.color.multiply(tint);
            if (emissive && nm.emissive) {
              nm.emissive.copy(emissive);
              nm.emissiveIntensity = opts.emissiveIntensity ?? 0.35;
            }
            if (opts.doubleSide) nm.side = T.DoubleSide;
            if (opts.alphaTest != null) nm.alphaTest = opts.alphaTest;
            nm.userData.clonedOwned = true;
            return nm;
          };
          node.material = Array.isArray(node.material) ? node.material.map(cloneMat) : cloneMat(node.material);
          node.userData.sharedAsset = false;
        }
      }
    });
    return clone;
  }

  // Deep clone a static (non-skinned) GLB scene while safely reusing geometry & materials
  function cloneStatic(asset, opts = {}) {
    const clone = asset.scene.clone(true);
    const tint = opts.tint != null ? new T.Color(opts.tint) : null;
    const emissive = opts.emissive != null ? new T.Color(opts.emissive) : null;
    clone.traverse(o => {
      o.userData.sharedAsset = true;
      if (o.isMesh) {
        o.castShadow = opts.castShadow !== false;
        o.receiveShadow = opts.receiveShadow !== false;
        if (opts.frustumCulled === false) o.frustumCulled = false;
        if (tint || emissive || opts.doubleSide || opts.alphaTest != null) {
          const cloneMat = m => {
            const nm = m.clone();
            if (tint && nm.color) nm.color.multiply(tint);
            if (emissive && nm.emissive) {
              nm.emissive.copy(emissive);
              nm.emissiveIntensity = opts.emissiveIntensity ?? 0.35;
            }
            if (opts.doubleSide) nm.side = T.DoubleSide;
            if (opts.alphaTest != null) nm.alphaTest = opts.alphaTest;
            nm.userData.clonedOwned = true;
            return nm;
          };
          o.material = Array.isArray(o.material) ? o.material.map(cloneMat) : cloneMat(o.material);
          o.userData.sharedAsset = false;
        }
      }
    });
    return clone;
  }

  // Place a GLB synchronously with a placeholder Group; auto-normalizes scale and grounds box.min.y at y
  function placeModel(parent, url, opts = {}) {
    const holder = new T.Group();
    holder.name = opts.name || url.split('/').pop().replace('.glb', '');
    holder.position.set(opts.x || 0, opts.y || 0, opts.z || 0);
    if (opts.rotY) holder.rotation.y = opts.rotY;
    if (opts.rotX) holder.rotation.x = opts.rotX;
    if (opts.rotZ) holder.rotation.z = opts.rotZ;
    parent.add(holder);

    trackAsset(load(url, opts).then(asset => {
      if (!holder.parent && !opts.keepDetached) return;
      let hasSkin = false;
      asset.scene.traverse(o => { if (o.isSkinnedMesh) hasSkin = true; });
      const model = hasSkin ? cloneSkinned(asset.scene, opts) : cloneStatic(asset, opts);
      const { size, box, center } = asset;
      let s = 1;
      if (opts.height && size.y > 1e-4) s = opts.height / size.y;
      else if (opts.width && size.x > 1e-4) s = opts.width / size.x;
      else if (opts.depth && size.z > 1e-4) s = opts.depth / size.z;
      else if (opts.maxDim) s = opts.maxDim / Math.max(size.x, size.y, size.z, 1e-4);
      else if (opts.scale) s = opts.scale;
      model.scale.setScalar(s);
      if (!opts.noCenter) {
        model.position.set(-center.x * s, opts.noGround ? -center.y * s : -box.min.y * s - (opts.sink || 0), -center.z * s);
      } else if (!opts.noGround) {
        model.position.y = -box.min.y * s - (opts.sink || 0);
      }
      holder.add(model);
      holder.updateMatrixWorld(true);
      if(typeof registerSolidModel==='function')registerSolidModel(holder,url,asset,s,model);
      if (opts.onLoad) opts.onLoad(holder, model, asset, s);
    }),url);

    return holder;
  }

  // Build InstancedMeshes for every mesh primitive inside a static GLB!
  // instances: Array of { x, y, z, scale?, sx?, sy?, sz?, rotY?, rotX?, rotZ?, color? }
  function scatterInstanced(parent, url, instances, opts = {}) {
    if (!instances || !instances.length) return;
    const targetScene = typeof scene !== 'undefined' ? scene : null;
    trackAsset(load(url, opts).then(asset => {
      if (!parent.parent && parent !== targetScene) return;
      if(typeof registerFenceSolids==='function')registerFenceSolids(parent,url,instances,asset,opts);
      // Compute normalization so bottom center is at (0,0,0) with height = 1 (or raw if opts.rawScale)
      const { box, size, center } = asset;
      const normScale = opts.rawScale ? 1 : 1 / Math.max(size.y, 1e-4);
      const normMat = new T.Matrix4()
        .makeScale(normScale, normScale, normScale)
        .multiply(new T.Matrix4().makeTranslation(
          opts.noCenter ? 0 : -center.x,
          opts.noGround ? 0 : -box.min.y - (opts.sink || 0) * size.y,
          opts.noCenter ? 0 : -center.z
        ));
      if (opts.baseRotY) normMat.premultiply(new T.Matrix4().makeRotationY(opts.baseRotY));
      if (opts.baseRotX) normMat.premultiply(new T.Matrix4().makeRotationX(opts.baseRotX));

      const parts = [];
      // Cached assets are immutable and were updated at load time.
      const rootInv = asset.scene.matrixWorld.clone().invert();
      asset.scene.traverse(o => {
        if (!o.isMesh) return;
        const local = normMat.clone().multiply(rootInv).multiply(o.matrixWorld);
        if (Array.isArray(o.material)) {
          parts.push({ geo: o.geometry, mat: o.material[0], local });
        } else {
          parts.push({ geo: o.geometry, mat: o.material, local });
        }
      });

      const dummy = new T.Object3D();
      const mat4 = new T.Matrix4();
      const col = new T.Color();
      for (const part of parts) {
        let mat = part.mat;
        if (opts.tint != null || opts.fog === false || opts.emissive != null) {
          mat = mat.clone();
          if (opts.tint != null && mat.color) mat.color.multiply(new T.Color(opts.tint));
          if (opts.fog === false) mat.fog = false;
          if (opts.emissive != null && mat.emissive) {
            mat.emissive.setHex(opts.emissive);
            mat.emissiveIntensity = opts.emissiveIntensity ?? 0.25;
          }
          mat.userData.clonedOwned = true;
        }
        const im = new T.InstancedMesh(part.geo, mat, instances.length);
        im.castShadow = opts.castShadow !== false;
        im.receiveShadow = opts.receiveShadow !== false;
        im.frustumCulled = opts.frustumCulled !== false;
        im.userData.sharedAsset = true;
        if (mat.userData.clonedOwned) im.userData.ownMat = mat;
        for (let i = 0; i < instances.length; i++) {
          const it = instances[i];
          const sc = it.scale ?? 1;
          dummy.position.set(it.x, it.y, it.z);
          dummy.rotation.set(it.rotX || 0, it.rotY || 0, it.rotZ || 0);
          dummy.scale.set(it.sx ?? sc, it.sy ?? sc, it.sz ?? sc);
          dummy.updateMatrix();
          mat4.copy(dummy.matrix).multiply(part.local);
          im.setMatrixAt(i, mat4);
          if (it.color != null) {
            col.set(it.color);
            im.setColorAt(i, col);
          }
        }
        im.instanceMatrix.needsUpdate = true;
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
        if(typeof registerScatter==='function')registerScatter(im,instances,opts);
        parent.add(im);
      }
    }),url);
  }

  // Safely dispose scene/group resources WITHOUT touching cached shared GLB geometry/materials/textures
  function safeDispose(root) {
    if (!root) return;
    root.traverse(o => {
      if(o.isSkinnedMesh&&!o.userData?.sharedAsset)o.skeleton?.dispose()
      if(o.userData?.chapterTexture){
        for(const tex of new Set(Object.values(o.material).filter(v=>v?.isTexture)))tex.dispose()
      }
      if (o.userData?.ownMap && o.material?.map && !_sharedTex.has(o.material.map)) {
        o.material.map.dispose();
      }
      if (o.userData?.ownMat && !_sharedMat.has(o.userData.ownMat)) {
        o.userData.ownMat.dispose();
      }
      if (o.isInstancedMesh) {
        o.dispose();
        if (!o.userData?.sharedAsset && o.geometry && !_sharedGeom.has(o.geometry)) o.geometry.dispose();
        if (!o.userData?.sharedAsset && o.material && !_sharedMat.has(o.material)) o.material.dispose();
        return;
      }
      if (o.isMesh) {
        if (o.userData?.sharedAsset) return;
        if (o.geometry && !_sharedGeom.has(o.geometry)) {
          if (typeof unitBox === 'undefined' || o.geometry !== unitBox) {
            if (typeof sphere === 'undefined' || o.geometry !== sphere) o.geometry.dispose();
          }
        }
        const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
        for (const m of mats) {
          if (!_sharedMat.has(m)) m.dispose();
        }
      }
    });
  }

  // Configure crisp shadow-mapped filmic directional sun light
  function setupSunLight(sun, isStorm, isNight) {
    const shadow = typeof budget==='function'?budget().shadow:2048;
    sun.castShadow = !isNight && !!shadow;
    const size = Math.min(software&&shadow<=1024?512:software?1024:2048,shadow||512);
    sun.shadow.mapSize.set(size, size);
    const d = 32;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 140;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.04;
    if (isStorm) sun.intensity = Math.max(sun.intensity, 0.55);
  }

  function updateSunTarget(sun, targetPos, sunDir) {
    if (!sun || !sun.target) return;
    sun.target.position.copy(targetPos);
    sun.position.copy(targetPos).addScaledVector(sunDir, 55);
    if (!sun.target.parent && sun.parent) sun.parent.add(sun.target);
    sun.target.updateMatrixWorld();
  }

  function releaseScenery(){
    // Environment templates belong to the retired trail. Party rigs and props persist.
    for(const [url,promise] of _cache){
      if(!url.startsWith('models/env/'))continue;
      _cache.delete(url);
      promise.then(({scene})=>{
        const resources=new Set();
        scene.traverse(o=>{
          if(o.geometry)resources.add(o.geometry);
          for(const mat of [o.material].flat()){
            if(!mat)continue;
            resources.add(mat);
            for(const value of Object.values(mat))if(value?.isTexture)resources.add(value);
          }
        });
        for(const resource of resources)resource.dispose();
      },()=>{});
    }
  }
  return { releaseScenery, getLoader, load, loadAnims, cloneSkinned, cloneStatic, placeModel, scatterInstanced, safeDispose, setupSunLight, updateSunTarget };
})();
