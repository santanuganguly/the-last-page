# Trail performance

The menu uses a small poster. On supported devices the lodge starts after the menu paints. The prologue can run before terrain arrives. A 3D scene waits for its models, chosen actors, textures, and a rendered frame. Retry reloads the page, keeping the saved story checkpoint. The scene selector leaves the checkpoint alone.

Low disables dynamic shadows. Medium reuses alternating shadow passes during normal walking. High updates shadows every frame. Software rendering uses smaller maps. The settings also change terrain detail, ground cover, scattering distance, birds and distant hikers. Nearby actors stay at full animation frequency. The resolution controller adjusts after 90 eligible gameplay frames. The skyline mesh subdivision changes on the next scene build.

## Reproduce

Serve the checkout with `python3 -m http.server 4111`. The tests use Node, Python, Playwright and Chromium. Set CHROME to your Chromium executable if it differs from /usr/bin/chromium. GAME_URL can point to a second checkout on another port.

- `node tests/geometry.cjs` checks spatial boundaries, terrain coverage, triangle winding, joint count, animation channels and clip lengths.
- `python3 tests/smoke.py` tests the prologue, all 13 scene selections, seven actions, graphics switches, model failure, retry and missing WebGL 2. This route test skips rasterization and mutes sound.
- `python3 tests/profile.py` uses the real renderer. Compare a cold menu and the first trail in the same viewport, with the same quality and browser. For a baseline, serve commit 1ca1d0d separately and run this same script against it.

## Assets

Chai uses Meshopt and KTX2. The input from 1ca1d0d was processed with gltfpack 0.20.0 using `-c -kn -km -ke -af 24 -ac -si 0.8`. Both embedded textures were encoded with Basis Universal 1.15, KTX2, mipmaps and quality 210, with linear sampling for metallic-roughness. The new asset retains the 191 named joints and five animation clips. Triangles fell from 33,384 to 26,706. See CREDITS.txt for original attribution.

Snow, rock and forest ground use Basis Universal with `-ktx2 -mipmap -y_flip -q 220`. The normal map retains its original encoding. The runtime includes the Three.js 0.160.1 KTX2 loader bundled with esbuild against the global THREE namespace and the matching Basis transcoder. Serve the vendor directory alongside the game with WebAssembly enabled.

## Local measurements

The comparison uses Chromium with SwiftShader at 480 × 300, Medium, over local HTTP. Menu bytes sum completed resource bodies at the point the first button is available and uncovered. Timings include the browser and local server. Frame intervals are a short sample of 11 after at least ten rendered frames and Chai becoming available. Draw calls and triangles are a single main render pass. Estimates count unique geometry buffers and scene material textures including mipmaps. They exclude render targets, driver allocations, and some shader resources. Actual GPU residency requires hardware profiling.

| Metric | 1ca1d0d | Optimized |
| --- | ---: | ---: |
| Menu ready | 2.00 s | 0.94 s |
| Completed resource bodies at menu | 37.52 MB | 1.60 MB |
| Median trail frame interval | 1,250 ms | 983 ms |
| Main pass draw calls | 406 | 406 |
| Main pass triangles | 481,522 | 405,777 |
| Geometry and texture payload estimate | 541 MiB | 470 MiB |
| Chai file | 10,096,888 bytes | 1,285,128 bytes |

Individual runs varied. Before the shadow adjustment, one intermediate build measured 1,350 ms median. These short software-renderer runs cannot establish 30 FPS on phones or 60 FPS on laptops. Follow up on both device classes with a network throttle, a longer walking route, voice playback and repeated chapter changes. Record sustained frame intervals and driver memory with the device profiler.


## Trail responsiveness update

Low / Medium / High are now explicit graphics choices and act as a maximum quality. New touch-device sessions default to Low. The adaptive controller counts frames longer than 250 ms, drops a quality tier on sustained severe lag, and lowers resolution progressively. Low uses cheaper terrain, fewer visible foliage instances and particles, no dynamic shadows, and no volumetric light overlay. Medium refreshes shadows every third eligible frame. Bootprints now share one instanced mesh. Existing choices and dialogue remain intact.

Chai follows an offset ahead of the camera, stays outside its near-field clearance except during deliberate pet interactions, and samples surface height at the dog's actual position. The leg swing is gentler and the emissive component is reduced. Stationary donkey, village hosts and stalls have planar collision bounds. The menu stays available when WebGL initialization is unavailable; the trail still needs WebGL 2. Restart removes only the game's save key.

Run `node tests/geometry.cjs` and `node tests/trail-regression.cjs` for terrain topology, adaptive quality, collision and compressed dog rig/locomotion tests. The latter decodes actual geometry and poses but omits textures and rasterization. The live cloud browser returned a WebGL 2 compatibility error; local Chromium was absent. Real-device rendering, frame rate, and the reported white-leg artifact still require visual validation on a WebGL-capable device.

## Mobile-first correction for oversized Chai limbs

The original quantized GPU-skinned Chai drawable is hidden. A normal metre-scale mesh renders the same decoded dog using precomputed per-joint CPU transforms at 8/12/18 Hz for Low/Medium/High. This keeps the animated skeleton and pet targets, compressed texture assets and all existing clips, while preventing corrupted/out-of-bounds vertices from appearing. Geometry poses are checked before display and the last valid pose is retained.

Touch layout is safe-area aware in portrait and landscape. Independent pointer capture permits movement with the left joystick and simultaneous swipe-to-look, with a separate Run toggle and recenter button, plus cancellation/orientation reset. The scene's aspect ratio is preserved and mobile rendering is capped by total pixel count as well as maximum long edge. Distant trekkers update at budgeted frame rates. The scene selector, story, voice and saved progress remain intact.

`node tests/mobile-controls.cjs` exercises both 390×844 and 844×390 touch coordinate systems. `node tests/trail-regression.cjs` checks real decoded model poses, the hidden source mesh, bounded proxy output, and numerical agreement against Three.js skinning. A real device is still needed for visual and FPS confirmation.


## Lightweight trail collision controller

The walking controller now sweeps a player disc continuously against a spatial grid of static collision shapes and a small set of moving actor discs, including a wall-sliding contact response. Buildings, market stalls, trucks, donkeys, crates, benches and tents receive their rotated footprints once when the actual model loads; fence segments, visible rocks, tree trunks and posts register simple static shapes. Moving companions and hikers resolve their own swept motions against each other and the player rather than pushing halfway through. Ground height and the camera use the resolved position. Scripted gestures and campsite actions retain their existing controls. Collision cost is independent of render resolution; the static grid only examines nearby shapes.

Run `node tests/collision.cjs` and `node tests/collision-models.cjs` for sprint tunnelling prevention, rotated footprints sampled from actual house, market, donkey and truck GLBs, corner sliding, start-overlap recovery, NPC spacing and broad-phase checks. Existing mobile and dog regressions also remain part of the test pass. These are geometry/controller tests without rendered WebGL; check on a real phone for visual contact and frame pacing.

## Clear characters and courteous passing

The phone resolution controller now keeps at least 1.1 render pixels per CSS pixel when the device supports it, rather than reducing to a visibly blurry sub-CSS canvas. Mobile medium and high allow higher pixel ratios. Adaptive quality drops scenery complexity first: Low selects a cheaper ground material, fewer weather particles, lower vegetation density and no dynamic shadows. Character models, textures and close-range animation remain intact. Stable frame rates on every device still depend on its GPU.

Moving companions and visiting hikers now predict the player's trail lane, sample both shoulders using swept collision, choose a reachable passing side, slow down and turn to step sideways rather than clipping or holding the player in place. They hold their passing lane until the player has crossed and gradually return to their previous lane. Solid collisions still apply throughout.

`node tests/yield.cjs` exercises forward and reverse passing, blocked shoulder selection, stable yield state and the sharp pixel floor across phone orientations; the existing dog, touch, terrain and actual-model collision tests also pass. Real-device visual quality and frame pacing remain to be checked.

### Mobile scenery completeness
Low retains a distinct textured trail and pasture shoulders, and keeps a sparse distant forest silhouette while still culling small ground cover. It uses two ground texture reads, no ground normal map or shadow-atlas sampling. Mountain tiles retain more radial samples and share normals along sector boundaries. Detached decoration batches are removed from the update loop. `node tests/scenery.cjs` checks distant forest retention, nearby cover, stale batches, and mountain tile seams.

### Steady walking camera
Head-bob, lateral sway, breathing and roll now use 1% of their previous amplitudes. The eye follows a smooth stair grade with frame-rate-independent damping rather than discrete stair heights. Required interactions clamp forward movement before drawing to avoid a repeated rewind at the stop. Character animation and walking pole motion are independent. `node tests/steady-camera.cjs` verifies these bounds, actual stair profiles at 30/60/120 updates per second, both directions, teleport reset and interaction-stop behavior.

### Stay on the trail while yielding
Moving human companions and visiting hikers now share a curved, 1.05m maximum centre offset on either side of the trail. Passing, normal walking and collision recovery all obey the same corridor. They use a free inside shoulder, or wait when both sides are blocked. Player exploration is unchanged. `node tests/npc-lanes.cjs` checks curved rail segments, both edges, and crowded shoulder recovery; `node tests/yield.cjs` checks successful passage in both directions with the bounded movement.

### Atmosphere and photo mode
Distinct trail profiles use location-specific lighting, fog, forest types and ground cover. Three existing low-size building assets mark Chitrey, Meghma and Jaubari; the story route stays unchanged. Companion pairs occasionally stop for a brief two-line captioned exchange, immediately making way for the player and clearing for mandatory interactions. The existing wind, chirp and footstep effects use terrain/weather-specific gain and filter settings, without new audio files. Pause → Photo mode (or P on desktop) freezes the game, hides the HUD, supports drag-to-frame and downloads the world and weather canvases as JPEG; it doesn't retain the framebuffer or add a per-frame render pass. `node tests/atmosphere.cjs` verifies profiles, surface selection, social cancellation, photo pause/drag/capture/resume and the wind transition. Physical-device visual and audio verification is still needed.

### Instant location previews
Scene select opens nine direct playable location shortcuts, above the original cast and activity previews. During a preview, Pause → Switch location / scene jumps straight to another location without advancing or saving the story. `node tests/location-preview.cjs` verifies every route resolves to its intended atmosphere profile and leaves the existing checkpoint untouched.

### Faster startup and heavy storm update
The menu paints its existing poster without initializing WebGL or downloading the animated lodge. The first actual scene initializes one WebGL2 context. Lodge dialogue waits for its textures and first frame. Mountain geometry uses the exact original little-endian height samples in a 509 KB binary; independent texture requests run alongside terrain creation, with an approximately 4K foreground ridge texture on desktop and 2K on phones. WebP replaces the PNG vista and large plank JPEG at runtime. The original source files remain in the repository for reference. Together, the mountain bundle, vista and planks previously occupied 6,545,351 source bytes; the new corresponding payload is 1,667,300 bytes desktop (74.5% smaller) and 1,232,586 bytes mobile (81.2% smaller). These are asset byte counts, not measured page-load reductions or total game download sizes. Hill geometry is reused across scenes at the same quality, a bounded LRU retains common scenery GLBs, and deterministic grass patches build before nearing the camera, rather than allocating the entire trail on entry. The existing loading gate still requires actual assets and a rendered frame.

Rain scenes now share a sustained heavy-rain envelope with dark overcast skies, reduced sunlight and ambient light, thicker mist, saturated wet ground and occasional distant lightning/thunder. Three depth bands draw randomized rain streaks in the existing canvas, capped at 460/780/1120 particles by graphics setting. Reduced-motion users get lower rain density and no lightning flash. Terrain wetness is a shader uniform, not a new texture or postprocessing pass. Character assets and gameplay collision are unchanged.

Run `node tests/loading.cjs` for exact mountain height parity, device-selected asset requests, byte budgets and deduplication. `tests/scenery.cjs`, `tests/patch-grass.cjs` and `tests/sky-visitors.cjs` additionally verify reused geometry, progressive vegetation and heavy storm synchronization. Actual device loading time, visuals and FPS require a WebGL-capable browser.

The sun also follows a bounded three-minute daytime arc. Its direction is shared by the sky disc, directional light, shadows, foliage and volumetric shafts; summit sunrise climbs and night scenes remain dark. Cloud cover still dims the disc and sunlight. Pause and photo mode freeze the simulation.

### Grounded villages and integrated tent pitching
Every exterior lodge, market stall, farmstead and house uses a preplanned, measured, rotated footprint. The existing terrain mesh and its collision height function share a level terrace under each footprint, blended back into the surrounding slope outside the trail. Buildings retain their stone footing, and tree, rock, fern and grass placement excludes their footprints. The Manebhanjan lodge is slightly smaller and positioned behind the stalls so roofs do not intersect. No new model downloads are required.

The tent is now a single consistent lightweight tunnel design: a level pad and rolling groundsheet, three parallel curved hoops, a 399-vertex textured-by-vertex-color flysheet with visible seams and zipped entrance, terrain-anchored guy lines and staked corners. The flysheet reveals along its length instead of stretching the entire asset; the completed camp uses the same geometry in the night, firewood and snowstorm sequences. The player uses the rendered Rocketbox skeleton's pelvis, chest, two-bone leg and arm IK, with a direction-dependent foot shuffle and exact world-space prop targets. The free hand braces the knee during hammer strokes. The hammer follows the wrist and the three strikes have matching sound timing. No new texture files, physics engine or animated asset download is required. The previous mismatched tent GLB is retained for reference but is not fetched for pitching.

`node tests/house-camp.cjs` decodes the real avatar GLB and its animation clips and tests all four stages, both-hand target distances, finite bone positions, level rotated house footprints and preservation of the walk corridor. Existing geometry, weather, collision and grass tests remain relevant. This is a code/skeleton test; a physical GPU playtest remains necessary.
