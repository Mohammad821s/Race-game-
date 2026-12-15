import * as T from 'three'
import { Ocean } from './fftocean.js'
import { Water } from './Water.js'
import { GLTFLoader } from './GLTFLoader.js'
import { MeshoptDecoder } from './meshopt_decoder.module.js'
import { bakeImpostor, impostorField } from './impostor.js'

// Boats (Sketchfab, CC BY): name, length in metres, how many.
const BOATS = [['sk_riva', 8.5, 5], ['sk_yacht', 32, 3], ['sk_yacht2', 17, 4], ['sk_motorboat', 7, 3], ['sk_fishing', 9, 3]]
const NEAR = 130

// Two seas stitched together along the shore:
//  - near the promenade, three.js Water (mirror reflections + rolling normal maps, MIT);
//  - out to the horizon, a Tessendorf FFT ocean whose waves really rise and fall
//    (jbouny/fft-ocean, David Li / Aleksandr Albert, MIT).
// Quality follows the game's profiles: Performance, Balanced, High.
// Mirror refresh: every Nth frame per tier (the mirror re-renders the whole scene).
const FFT = [64, 64, 128], MIRROR = [128, 192, 384], EVERY = [6, 3, 2], GRID = [[40, 90], [56, 130], [96, 220]]
const SHORE = -25, SPLIT = -85

export function createSea(S, R, { tier = 1, night = false, summer = false }) {
  tier = Math.max(0, Math.min(2, tier))
  const group = new T.Group(); S.add(group)

  // ---- far: FFT ocean -------------------------------------------------------
  const ocean = new Ocean(R, null, null, {
    USE_HALF_FLOAT: true, INITIAL_SIZE: 220, INITIAL_WIND: [9, 7], INITIAL_CHOPPINESS: 1.6,
    GEOMETRY_RESOLUTION: 8, GEOMETRY_SIZE: 10, RESOLUTION: FFT[tier], SUN_DIRECTION: [-1, 1, 1],
  })
  for (const rt of [ocean.displacementMapFramebuffer, ocean.normalMapFramebuffer]) {
    rt.texture.wrapS = rt.texture.wrapT = T.RepeatWrapping
  }
  ocean.deltaTime = 0
  const fftU = {
    disp: { value: ocean.displacementMapFramebuffer.texture },
    nor: { value: ocean.normalMapFramebuffer.texture },
    size: { value: ocean.size },
    height: { value: summer ? 1.15 : 0.7 },
  }
  const farMat = new T.MeshStandardMaterial({
    color: night ? 0x0b1430 : summer ? 0x0b5b78 : 0x123a52,
    roughness: 0.12, metalness: night ? 0.75 : 0.35, envMapIntensity: night ? 0.35 : 0.9,
  })
  farMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { fftDisp: fftU.disp, fftNor: fftU.nor, fftSize: fftU.size, fftHeight: fftU.height })
    sh.vertexShader = 'uniform sampler2D fftDisp;uniform float fftSize,fftHeight;varying vec2 fftUv;varying float fftFade;\n' + sh.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       vec4 fw = modelMatrix * vec4(transformed, 1.);
       fftUv = fw.xz / fftSize;
       // Calm at the seam with the near water, full swell further out.
       fftFade = smoothstep(${SPLIT.toFixed(1)}, ${(SPLIT - 90).toFixed(1)}, fw.x);
       vec3 d = texture2D(fftDisp, fftUv).rgb * fftHeight * fftFade;
       // Plane is rotated -90 deg about X: world (x,y,z) is local (x,-z,y).
       transformed += vec3(d.x, -d.z, d.y);`)
    sh.fragmentShader = 'uniform sampler2D fftNor;varying vec2 fftUv;varying float fftFade;\n' + sh.fragmentShader.replace(
      '#include <normal_fragment_maps>',
      `#include <normal_fragment_maps>
       vec3 fn = texture2D(fftNor, fftUv).rgb;
       if (!any(isnan(fn)) && length(fn) > .01) {
        fn = normalize(mix(vec3(0., 1., 0.), normalize(fn), max(fftFade, .35)));
        normal = normalize((viewMatrix * vec4(fn, 0.)).xyz);
       }`)
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n if (any(isnan(gl_FragColor)) || any(isinf(gl_FragColor))) gl_FragColor = vec4(0., 0., 0., 1.);')
  }
  // The plane lies in XY before rotation: x across the sea, y along the shore.
  const farW = 1500, farL = 3600
  const farGeo = new T.PlaneGeometry(farW, farL, GRID[tier][0], GRID[tier][1])
  const far = new T.Mesh(farGeo, farMat)
  far.rotation.x = -Math.PI / 2
  far.position.set(SPLIT + 10 - farW / 2, -0.35, -64)
  far.frustumCulled = false
  group.add(far)

  // ---- near: three.js Water ------------------------------------------------
  const normals = new T.TextureLoader().load('tour/tex/waternormals.webp', (t) => { t.wrapS = t.wrapT = T.RepeatWrapping })
  normals.wrapS = normals.wrapT = T.RepeatWrapping
  const nearW = SHORE - SPLIT
  const water = new Water(new T.PlaneGeometry(nearW, 1510), {
    textureWidth: MIRROR[tier], textureHeight: MIRROR[tier],
    waterNormals: normals,
    sunDirection: new T.Vector3(-0.4, night ? 0.35 : 0.8, -0.6).normalize(),
    sunColor: night ? 0x8a6cff : 0xfff3dc,
    waterColor: night ? 0x050a1c : summer ? 0x0a4f66 : 0x0d3346,
    distortionScale: night ? 2.2 : 3.4,
    fog: !!S.fog,
  })
  water.rotation.x = -Math.PI / 2
  water.position.set((SHORE + SPLIT) / 2, -0.06, -64)
  water.material.uniforms.size.value = 2.5
  const mirror = water.onBeforeRender
  let frame = 0
  water.onBeforeRender = (r, s, c, ...rest) => {
    if (frame % EVERY[tier]) return
    S.userData.mirroring = true
    try { mirror.call(water, r, s, c, ...rest) } finally { S.userData.mirroring = false }
  }
  group.add(water)

  // ---- boats: full models up close, baked impostor cards further out -------------
  let seed = 911
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const boats = [], fields = [], loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  for (const [name, len, count] of BOATS)
    loader.load('tour/' + name + '.glb', ({ scene }) => {
      if (!group.parent) return
      scene.updateMatrixWorld(true)
      const box = new T.Box3().setFromObject(scene), size = box.getSize(new T.Vector3()), mid = box.getCenter(new T.Vector3())
      const k = len / Math.max(size.x, size.z), draft = size.y * k * 0.12
      const base = new T.Group(); scene.position.set(-mid.x, -box.min.y, -mid.z); base.add(scene)
      scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = true } })
      const matrices = []
      for (let i = 0; i < count; i++) {
        const x = -48 - rand() * (len > 20 ? 330 : 220), z = -760 + rand() * 1400, yaw = rand() * 6.28
        const b = base.clone(); b.scale.setScalar(k); b.position.set(x, -draft, z); b.rotation.y = yaw
        b.userData = { x, z, yaw, phase: rand() * 6.28, draft }
        b.visible = false; group.add(b); boats.push(b)
        matrices.push(new T.Matrix4().compose(new T.Vector3(x, -draft, z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), yaw), new T.Vector3(k, k, k)))
      }
      // Rockstar-style impostors: 8 baked views, one card per far boat.
      const baked = bakeImpostor(R, base, 8, 256)
      const field = impostorField(baked, matrices, NEAR)
      field.material.uniforms.light.value.setScalar(night ? 0.35 : 1)
      group.add(field); fields.push([field, baked])
    })

  let simulated = 0, acc = 0
  return {
    group,
    update(t, dt, camera) {
      frame++
      water.material.uniforms.time.value = t * 0.6
      const cx = camera.position.x, cz = camera.position.z
      for (const b of boats) {
        const u = b.userData, d = Math.hypot(cx - u.x, cz - u.z)
        b.visible = d < NEAR + 12
        if (!b.visible) continue
        // A gentle bob and roll on the swell.
        b.position.y = -u.draft + Math.sin(t * 1.1 + u.phase) * 0.12
        b.rotation.set(Math.sin(t * 0.8 + u.phase) * 0.03, u.yaw, Math.cos(t * 0.9 + u.phase) * 0.025)
      }
      // Below High, the wave simulation runs at half rate.
      if (tier < 2 && frame % 2) { acc += dt; return }
      ocean.deltaTime = Math.min(0.1, dt + acc); acc = 0
      ocean.render()
      ocean.changed = false
      simulated++
    },
    dispose() {
      for (const k of Object.keys(ocean)) if (ocean[k]?.isWebGLRenderTarget) ocean[k].dispose()
      ocean.pingPhaseTexture?.dispose()
      for (const [f, baked] of fields) { f.geometry.dispose(); f.material.dispose(); baked.target.dispose() }
      farGeo.dispose(); farMat.dispose(); water.geometry.dispose(); water.material.dispose(); normals.dispose()
      S.remove(group)
    },
  }
}
