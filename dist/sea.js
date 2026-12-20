import * as T from 'three'
import { Ocean } from './fftocean.js'
import { Water } from './Water.js'
import { models } from './packed.js'
import { D } from './distances.js'
import { begin, end } from './perf.js'
import { bakeLit, cardField, meltSet, meltAt, partsOf } from './impostor.js'

// Boats (Sketchfab, CC BY): name, length in metres, how many.
const BOATS = [['sk_riva', 8.5, 5], ['sk_yacht', 32, 3], ['sk_yacht2', 17, 4], ['sk_motorboat', 7, 3], ['sk_fishing', 9, 3]]

// Two seas stitched together along the shore:
//  - near the promenade, three.js Water (mirror reflections + rolling normal maps, MIT);
//  - out to the horizon, a Tessendorf FFT ocean whose waves really rise and fall
//    (jbouny/fft-ocean, David Li / Aleksandr Albert, MIT).
// Quality follows the game's profiles: Performance, Balanced, High.
const FFT = [64, 128, 256], MIRROR = [0, 256, 512], GRID = [[48, 110], [80, 180], [120, 270]]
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
  const farMat = new T.MeshStandardMaterial({ roughness: 0.12 })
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
  far.position.set(SPLIT + 30 - farW / 2, -0.35, -64)
  far.frustumCulled = false
  group.add(far)

  // ---- near: three.js Water ------------------------------------------------
  const normals = new T.TextureLoader().load('tour/tex/waternormals.webp', (t) => { t.wrapS = t.wrapT = T.RepeatWrapping })
  normals.wrapS = normals.wrapT = T.RepeatWrapping
  // It reaches past the seam and thins out there, so the two seas have no edge between them.
  const EDGE = SPLIT - 17, nearW = SHORE - EDGE
  const water = new Water(new T.PlaneGeometry(nearW, 1510), {
    textureWidth: Math.max(MIRROR[tier], 128), textureHeight: Math.max(MIRROR[tier], 128),
    waterNormals: normals,
    fog: !!S.fog,
  })
  water.rotation.x = -Math.PI / 2
  water.position.set((SHORE + EDGE) / 2, -0.06, -64)
  water.material.uniforms.size.value = 2.5
  water.material.transparent = true
  water.material.fragmentShader = water.material.fragmentShader.replace('vec4( outgoingLight, alpha )', `vec4( outgoingLight, alpha * smoothstep( ${EDGE.toFixed(1)}, ${(SPLIT + 25).toFixed(1)}, worldPosition.x ) )`)
  function mood(dark) {
    night = dark
    farMat.color.set(night ? 0x0b1430 : summer ? 0x0b5b78 : 0x6b8ea0)
    farMat.metalness = night ? 0.75 : summer ? 0.35 : 0.6; farMat.envMapIntensity = night ? 0.35 : 0.9
    const u = water.material.uniforms
    u.sunDirection.value.set(-0.4, night ? 0.35 : 0.8, -0.6).normalize()
    u.sunColor.value.set(night ? 0x8a6cff : 0xfff3dc)
    u.waterColor.value.set(night ? 0x050a1c : summer ? 0x0a4f66 : 0x0d3346)
    u.distortionScale.value = night ? 2.2 : 3.4
    clear = [farMat.color, u.waterColor.value].map((c) => [c, c.clone()])
    weather(cloud)
  }
  // Water has no blue of its own: under clouds it turns as grey as the sky above it.
  let clear = [], cloud = 0
  const grey = new T.Color()
  function weather(amount) {
    cloud = amount
    for (const [now, own] of clear) now.copy(own).lerp(grey.setScalar(own.r * 0.3 + own.g * 0.59 + own.b * 0.11), amount * (night ? 0.5 : 0.8)).multiplyScalar(1 - 0.35 * amount)
  }
  mood(night)
  const mirror = water.onBeforeRender
  let frame = 0, still = false, mirrored = false
  water.onBeforeRender = (r, s, c, ...rest) => {
    // Performance tier: refresh the reflection every fourth frame only.
    // It is drawn at once when the water comes back into view.
    if (MIRROR[tier] === 0 && frame % 4 && !still && mirrored) return
    S.userData.mirroring = true
    begin('reflection')
    const draw = () => mirror.call(water, r, s, c, ...rest) !== false
    try { mirrored = S.userData.mirrorCars ? S.userData.mirrorCars(water.material.uniforms.mirrorSampler.value.renderTarget.width, draw) : draw() } finally { S.userData.mirroring = false; end() }
  }
  group.add(water)

  // ---- boats: full models up close, lit pictures further out -------------
  let seed = 911
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const boats = [], fields = [], loader = models()
  const ready = Promise.allSettled(BOATS.map(([name, len, count]) =>
    loader.loadAsync('tour/' + name + '.glb').then(({ scene }) => {
      if (!group.parent) return
      scene.updateMatrixWorld(true)
      const box = new T.Box3().setFromObject(scene), size = box.getSize(new T.Vector3()), mid = box.getCenter(new T.Vector3())
      const k = len / Math.max(size.x, size.z), draft = size.y * k * 0.12
      const base = new T.Group(); scene.position.set(-mid.x, -box.min.y, -mid.z); base.add(scene)
      scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = true } })
      for (let i = 0; i < count; i++) {
        const x = -48 - rand() * (len > 20 ? 330 : 220), z = -760 + rand() * 1400, yaw = rand() * 6.28
        const b = base.clone(); b.scale.setScalar(k); b.position.set(x, -draft, z); b.rotation.y = yaw
        b.userData = { x, z, yaw, phase: rand() * 6.28, draft }
        b.visible = false; group.add(b); boats.push(b)
      }
      // One card per far boat, and a second set of the model's parts for the moment it melts into its card.
      const parts = partsOf(base), baked = bakeLit(R, parts, { frames: 16, size: tier ? 256 : 128 })
      const field = { card: cardField(baked, count), melt: meltSet(parts, count), parts, baked, boats: boats.slice(-count) }
      for (const b of field.boats) b.userData.spot = { x: b.position.x, z: b.position.z, angle: b.userData.yaw, k, h: k, matrices: parts.map(() => new T.Matrix4()) }
      group.add(...field.card.meshes, ...field.melt.meshes); fields.push(field)
      ;(S.userData.rebake ||= []).push(baked.bake)
      for (const o of [field.boats[0], ...field.card.meshes, ...field.melt.meshes]) S.userData.warm?.(o)
    })))

  let simulated = 0, owed = 0
  // Where the open sea can be, its waves included. Out of view the waves are not worked out, and the time is made up for later.
  const reach = new T.Box3(new T.Vector3(far.position.x - farW / 2 - 30, -12, far.position.z - farL / 2 - 30), new T.Vector3(far.position.x + farW / 2 + 30, 14, far.position.z + farL / 2 + 30))
  const frustum = new T.Frustum(), through = new T.Matrix4()
  function seen(camera) {
    camera.updateMatrixWorld()
    // A little wider than the picture: the lens is set for good only when it is drawn.
    const e = through.copy(camera.projectionMatrix).elements
    for (const i of [0, 5, 8, 9]) e[i] *= 0.85
    return frustum.setFromProjectionMatrix(through.multiply(camera.matrixWorldInverse)).intersectsBox(reach)
  }
  return {
    group, ready, weather,
    // Photo Mode: another time of day, and a sharp mirror while it is open. Both are put back with what they return.
    mood(dark) { const was = night; mood(dark); return was },
    mirror(size) { const target = water.material.uniforms.mirrorSampler.value.renderTarget, was = target.width; if (was !== size) target.setSize(size, size); return was },
    // frozen: the waves stand still and only the boats' detail follows the camera.
    update(t, dt, camera, frozen = false) {
      still = frozen
      if (!still) frame++
      water.material.uniforms.time.value = t * 0.6
      const cx = camera.position.x, cz = camera.position.z
      for (const b of boats) {
        const u = b.userData
        u.gone = meltAt(Math.hypot(cx - u.x, cz - u.z), D.boat)
        b.visible = !u.gone
        // A gentle bob and roll on the swell. The picture only bobs.
        b.position.y = -u.draft + Math.sin(t * 1.1 + u.phase) * 0.12
        const roll = 1 - u.gone
        b.rotation.set(Math.sin(t * 0.8 + u.phase) * 0.03 * roll, u.yaw, Math.cos(t * 0.9 + u.phase) * 0.025 * roll)
      }
      for (const f of fields) {
        f.card.start(); f.melt.start()
        for (const b of f.boats) {
          const { gone, spot } = b.userData
          if (!gone) continue
          spot.y = b.position.y
          if (gone < 1) {
            b.updateMatrix()
            f.parts.forEach((p, i) => spot.matrices[i].multiplyMatrices(b.matrix, p.matrix))
            f.melt.set(spot, gone, 1)
          }
          f.card.set(spot, gone, 1)
        }
        f.card.done(); f.melt.done()
      }
      if (still) return
      // Low tier: run the wave simulation at half rate.
      if (tier === 0 && frame % 2) return
      owed += Math.min(0.1, dt * (tier === 0 ? 2 : 1))
      if (simulated && !seen(camera)) return
      ocean.deltaTime = owed; owed = 0
      ocean.render()
      ocean.changed = false
      simulated++
    },
    dispose() {
      for (const k of Object.keys(ocean)) if (ocean[k]?.isWebGLRenderTarget) ocean[k].dispose()
      ocean.pingPhaseTexture?.dispose()
      for (const f of fields) {
        for (const m of [...f.card.meshes, ...f.melt.meshes]) { m.geometry.dispose(); m.material.dispose() }
        for (const target of f.baked.targets) target.dispose()
        if (S.userData.rebake) S.userData.rebake = S.userData.rebake.filter((b) => b !== f.baked.bake)
      }
      farGeo.dispose(); farMat.dispose(); water.geometry.dispose(); water.material.dispose(); normals.dispose()
      S.remove(group)
    },
  }
}
