import {D,table} from './distances.js'
import {bakeLit,cardField,meltSet,meltAt} from './impostor.js'
import { grove, blossoms } from "./grove.js";
import { grandstands } from "./stands.js";
import { surface } from "./texlib.js";
import * as T from "three";
import { GLTFLoader } from "./GLTFLoader.js";
import { MeshoptDecoder } from "./meshopt_decoder.module.js";
import { course } from "./tour.js";
import { length, at, nearest } from "./circuit.js";
import { seed } from "./art.js";
export const isCoastal = theme => theme === "summer" || theme === "marina";
export const groundColor = theme => ({
  winter: 0xe7f4ff,
  desert: 0xe29758,
  autumn: 0xa87c40,
  spring: 0x91ac65,
  summer: 0x93b49b
}[theme] ?? 0x619452);

// Which row of the distance table turns a model into its far picture. Measured: villas, grandstands and pit
// buildings gain nothing from one, so they stay models.
const pictured = name =>
  /^sk_(singapore|atlanta)/.test(name) ? "skyline" :
  /temple|castle|palace|fortress/.test(name) ? "temple" :
  /cabin|inn|house/.test(name) ? "house" : null;

// detail: how sharp and from how many sides the far pictures are. Phones take the small set.
export function landscape(S, renderer, detail = { sharp: 1, frames: 24, most: 512 }) {
  const theme = course.theme;
  const snow = theme === "winter";
  const sand = theme === "desert";
  const sea = theme === "summer";
  const pink = theme === "spring";
  const fall = theme === "autumn";
  if (theme === "marina") return () => {};
  const trees = [],
    updates = [];
  const rand = seed(1776),
    sets = new Map(),
    assets = new Map(),
    dummy = new T.Object3D();
  const ridge = new T.IcosahedronGeometry(1, 5);
  const verticesR = ridge.attributes.position;
  for (let i = 0; i < verticesR.count; i++) {
    const x = verticesR.getX(i),
      y = verticesR.getY(i),
      z = verticesR.getZ(i);
    const noise =
      0.09 * Math.sin(9 * x + 3 * z) * Math.cos(7 * z) +
      0.052 * Math.sin(19 * z - 9 * y) +
      0.04 * Math.sin(39 * x + 16 * z);
    verticesR.setXYZ(
      i,
      x * (0.94 + noise),
      y * (0.86 + noise),
      z * (0.94 + noise),
    );
  }
  ridge.computeVertexNormals();
  const box = new T.BoxGeometry(),
    rock = new T.DodecahedronGeometry(1, 0),
    crown = new T.IcosahedronGeometry(1, 1),
    cone = new T.ConeGeometry(1, 1, 9),
    wood = new T.CylinderGeometry(0.68, 1, 1, 7);
  function put(g, p, y, w, h, d, color, a = 0, lean = 0) {
    if (!sets.has(g)) sets.set(g, []);
    dummy.position.set(p.x, y, p.z);
    dummy.rotation.set(0, a, lean);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    sets.get(g).push([dummy.matrix.clone(), color]);
  }
  function asset(name, p, width, angle, tall = 1) {
    if (!assets.has(name)) assets.set(name, []);
    assets.get(name).push({ p, width, angle, tall });
  }
  const stands = [];
  function stand(i, side, covered) {
    const c = at(i), p = at(i, side * 21);
    if (nearest(p.x, p.z).dist < 19) return;
    stands.push({ x: p.x, z: p.z, rot: Math.atan2(p.x - c.x, p.z - c.z), covered });
  }
  for (let side of [-1, 1]) {
    // Mountains: whole photoscanned boulders (Poly Haven, CC0) enlarged, never cliff faces.
    // The full footprint must clear the track, they sit sunk into the ground, and on the
    // coast they stay on the land side.
    for (let i = 0; i < length; i += sea ? 70 : 40) {
      const width = 60 + rand() * 60, r = width * 0.64;
      const p = at(i, side * (r + 30 + rand() * 50));
      if (nearest(p.x, p.z).dist < r + 22 || (sea && p.x - r < 20)) continue;
      asset(rand() > 0.5 ? "namaqualand_boulder_03" : "namaqualand_boulder_04", { x: p.x, z: p.z, y: Math.min(p.y ?? 0, 0) - width * 0.08 }, width, rand() * 6.28, 0.85 + rand() * 0.45);
    }
    for (let i = 0; i < length; i += (pink ? 8 : 11) + rand() * 7) {
      const q = at(i, side * (pink ? 17.5 + rand() * 5 : 19 + rand() * 10)),
        h = 6 + rand() * 7;
      if (nearest(q.x, q.z).dist < 17) continue;
      if (sand) {
        const rw = 5 + rand() * 9;
        if (nearest(q.x, q.z).dist < 15 + rw * 0.7) continue;
        asset(
          rand() > 0.5 ? "namaqualand_boulder_02" : "namaqualand_boulder_04",
          { x: q.x, z: q.z, y: Math.min(q.y ?? 0, 0) - rw * 0.12 },
          rw,
          rand() * 6,
          0.8 + rand() * 0.5,
        );
        continue;
      }
      if (sea) {
        if (q.x > 30 && rand() < 0.23) trees.push({ q, h });
        continue;
      }
      if (course.formula && (i < 305 || i > length - 110)) continue;
      trees.push({ q, h });
    }
    if (course.formula) {
      for (let i = -75; i < 245; i += 20) {
        const p = at(i, side * 29);
        if (side < 0) stand(i, side, true);
        else {
          // Four-door steel garages along the pit lane (Sketchfab, CC BY).
          const g = at(i, side * 27);
          asset("sk_warehouse", g, 19.9, -p.a - (side * Math.PI) / 2 + Math.PI / 2);
          if ((i + 75) % 60 === 0) {
            const t = at(i, side * 52);
            asset("sk_blue", { ...t, y: -1 }, 22, -p.a - (side * Math.PI) / 2);
          }
        }
      }
      // Steel grandstands with plastic seats (Sketchfab, CC BY), front edge behind the barrier.
      for (let i = 400; i < length - 170; i += 370) {
        const c = at(i, side * 36), o = at(i);
        // The model's low front faces its local -x: turn that toward the track.
        const dx = o.x - c.x, dz = o.z - c.z, l = Math.hypot(dx, dz);
        if (nearest(c.x, c.z).dist > 30)
          asset("sk_stand", c, 60, Math.atan2(dz / l, -dx / l));
      }
    } else {
      if (fall || snow)
        for (let k = 20; k < length; k += 54)
          asset("lantern", at(k, side * 15.5), 0.61, -at(k).a);
      const homes = pink
        ? [
            "japanese-ryokan-inn",
            "japanese-wooden-house",
            "japanese-tea-house",
            "japanese-buddhist-temple",
            "japanese-castle",
          ]
        : sea
          ? ["sk_villa", "sk_villa_home"]
          : sand
            ? ["moroccan-kasbah-fortress", "arabian-palace"]
            : ["a-frame-cabin", "cabin-in-the-woods"];
      let j = side > 0 ? 0 : 2;
      for (
        let i = 38;
        i < length;
        i += (sand ? 345 : pink ? 86 : 132) + rand() * 50
      ) {
        const name = homes[j++ % homes.length],
          big = sand || /temple|castle|sk_villa/.test(name);
        const p = at(i, side * ((big ? 56 : 35) + rand() * 14));
        if (nearest(p.x, p.z).dist > (big ? 46 : 29) && (!sea || p.x > 0))
          asset(
            name,
            p,
            (big ? 38 : 19) + rand() * 6,
            -p.a - (side * Math.PI) / 2,
          );
      }
    }
  }
  if (sea)
    // A real skyline inland (Sketchfab, CC BY): office towers and a downtown block.
    for (let i = 150, k = 0; i < length; i += 330, k++) {
      const name = ["sk_singapore", "sk_atlanta", "sk_downtown"][k % 3],
        w = name === "sk_downtown" ? 240 : 58;
      const p = at(i, (k % 2 ? 1 : -1) * (w / 2 + 120 + rand() * 80));
      if (p.x > w / 2 + 40 && nearest(p.x, p.z).dist > w / 2 + 60)
        asset(name, p, w, rand() * 6.28);
    }
  if (stands.length) updates.push(grandstands(S, stands, theme));
  if (trees.length) updates.push(grove(S, theme, trees));
  if (pink) updates.push(blossoms(S));
  if (pink)
    for (let i = 80; i < length; i += 530) {
      for (const side of [-1, 1]) {
        asset("Lamp01", { ...at(i, side * 10), y: 6.15 }, 1.15, -at(i).a);
        asset(
          "BellStructure",
          at(i + 29, side * 25),
          6,
          -at(i).a - (side * Math.PI) / 2,
        );
      }
      for (const s of [-1, 1])
        put(wood, at(i, 14 * s), 5, 0.56, 10, 0.56, 0xc33822);
      for (const [y, w, col] of [
        [8, 32, 0xba2811],
        [10, 35, 0xe64828],
        [10.55, 36, 0x29212c],
      ])
        put(box, at(i), y, w, 0.58, 1, col, -at(i).a);
      (S.userData.blocks ||= []).push({ ...at(i), w: 18, h: 0.5, bottom: 7.7, top: 10.9 });
    }
  const mat = new T.MeshStandardMaterial({
    flatShading: true,
    roughness: 0.89,
  });
  for (const [g, items] of sets) {
    const inst = new T.InstancedMesh(g, mat, items.length);
    items.forEach(([m, c], i) => {
      inst.setMatrixAt(i, m);
      inst.setColorAt(i, new T.Color(c));
    });
    inst.castShadow = g !== rock && g !== ridge;
    inst.receiveShadow = true;
    S.add(inst);
  }
  for (const [name, items] of assets)
    // Each piece of scenery reports when it is in place, so a race can wait for it.
    (S.userData.loads ||= []).push(new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync("tour/" + name + ".glb").then(async ({ scene }) => {
      const light = /boulder/.test(name) && await fetch("tour/" + name + ".far").then((r) => r.ok ? r.arrayBuffer() : null).catch(() => null);
      scene.updateMatrixWorld(true);
      const bounds = new T.Box3().setFromObject(scene),
        mid = bounds.getCenter(new T.Vector3()),
        size = bounds.getSize(new T.Vector3());
      const parts = [], city = /sk_(singapore|atlanta|downtown)/.test(name);
      scene.traverse((o) => {
        if (!o.isMesh) return;
        if (S.userData.disposed) {
          o.geometry.dispose();
          for (const value of Object.values(o.material)) if (value?.isTexture) value.dispose();
          o.material.dispose();
          return;
        }
        const inst = new T.InstancedMesh(o.geometry, o.material, items.length);
        if (name === "Lamp01") {
          o.material.emissive?.set(0xff6020);
          o.material.emissiveIntensity = 0.6;
        }
        const scanned = /cliff|mountainside|boulder|rock_face/.test(name);
        if (/^pits/.test(name)) {
          // Flat-colour kit parts get photographed concrete, tarmac and painted steel.
          const n = o.material.name;
          o.material = inst.material = o.material.clone();
          if (n === "grey" || n === "_defaultMat") o.material.color.multiplyScalar(0.55);
          if (n === "road") surface(o.material, "painted_concrete", 0.4, 0.5);
          else if (n === "red") surface(o.material, "metal_plate", 0.8, 1.1);
          else if (n !== "glass" && !o.material.map) surface(o.material, "concrete_wall_006", 0.6, 1.2);
        }
        if (sand && !scanned) o.material.color.set(0xd98958);
        if (scanned) {
          // The scans are red sandstone; other regions get a weathered grey granite tone.
          o.material.color.set(sand ? 0xffc49a : snow ? 0xb3b6bd : sea ? 0xcab9a0 : 0xa29c90);
          if (!sand) o.material.onBeforeCompile = (sh) => {
            sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n float l = dot(diffuseColor.rgb, vec3(.3,.59,.11));\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(l), .7);");
          };
          // Snow settles on the faces that look up.
          if (snow) o.material.onBeforeCompile = (sh) => {
            sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n float l = dot(diffuseColor.rgb, vec3(.3,.59,.11));\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(l), .7);");
            sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n float up = dot(normal, (viewMatrix * vec4(0.,1.,0.,0.)).xyz);\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93,.96,1.), smoothstep(.35,.7,up));");
          };
          o.castShadow = false;
        }
        inst.castShadow = inst.receiveShadow = true;
        inst.frustumCulled = false;
        inst.count = 0;
        inst.name = name;
        S.add(inst);
        S.userData.warm?.(inst);
        parts.push({ inst, geometry: o.geometry, material: o.material, matrix: o.matrixWorld.clone() });
      });
      if (S.userData.disposed || !parts.length) return;
      const spots = items.map(({ p, width, angle, tall }) => {
        const k = width / Math.max(size.x, size.z), y = p.y ?? -0.05, h = k * (tall || 1);
        dummy.position.set(p.x, y, p.z);
        dummy.rotation.set(0, angle, 0);
        dummy.scale.set(k, h, k);
        dummy.updateMatrix();
        dummy.matrix.multiply(new T.Matrix4().makeTranslation(-mid.x, -bounds.min.y, -mid.z));
        return { x: p.x, y, z: p.z, angle, k, h, matrices: parts.map((q) => dummy.matrix.clone().multiply(q.matrix)) };
      });
      // What Photo Mode's drone may not fly through. Lamps and lanterns are too small to matter.
      if (!/^(Lamp01|lantern)$/.test(name))
        (S.userData.solids ||= []).push({ parts, spots, mid, base: bounds.min.y, width: Math.max(...items.map((i) => i.width)) });
      // Far away a building becomes a picture and a mountain a lighter mesh. While one melts into the other both are drawn.
      const kind = !renderer ? null : light ? "rock" : pictured(name);
      let field = null, melt = null;
      if (kind === "rock") field = meltSet(parts, spots.length, { appear: true, index: new T.BufferAttribute(new Uint16Array(light), 1) });
      else if (kind) {
        // As many pixels as the model covers on a 1080p screen where it turns into its picture.
        const seen = 970 * 1.3 * Math.max(...items.map((i) => i.width)) / table[kind].m;
        const px = Math.max(96, Math.min(detail.most, Math.ceil(seen * detail.sharp / 32) * 32));
        const baked = bakeLit(renderer, parts, { size: px, frames: detail.frames });
        field = cardField(baked, spots.length);
        S.userData.impostorTargets = (S.userData.impostorTargets || []).concat(baked.targets);
        (S.userData.rebake ||= []).push(baked.bake);
      }
      if (field) {
        melt = meltSet(parts, spots.length);
        for (const mesh of [...field.meshes, ...melt.meshes]) {
          mesh.name = name;
          S.add(mesh);
          S.userData.warm?.(mesh);
        }
      }
      const ramp = (d, from, to) => Math.min(1, Math.max(0, (d - from) / (to - from)));
      if (kind) (S.userData.spots ||= []).push(...spots.map((s, i) => ({ name, x: s.x, z: s.z, size: items[i].width })));
      const reach = Math.max(...items.map((i) => i.width * Math.max(1, i.tall || 1)));
      updates.push((x, z) => {
        const far = city ? D.city : D.scenery, swap = field ? D[kind] : Infinity;
        let solid = 0, nearest = Infinity;
        field?.start();
        melt?.start();
        for (const s of spots) {
          const d = Math.hypot(x - s.x, z - s.z);
          if (d >= far) continue;
          const shown = field ? meltAt(d, swap) : 0;
          if (shown === 0) {
            nearest = Math.min(nearest, d);
            for (let i = 0; i < parts.length; i++) parts[i].inst.setMatrixAt(solid, s.matrices[i]);
            solid++;
            continue;
          }
          if (shown < 1) melt.set(s, shown, 1);
          // It also fades in at the edge of the draw distance instead of popping up.
          field.set(s, shown, 1 - ramp(d, far * 0.8, far));
        }
        field?.done();
        melt?.done();
        for (const { inst } of parts) {
          inst.count = solid;
          inst.visible = solid > 0;
          // The shadow map reaches 112 m towards the sun: nothing further away can throw a shadow on it.
          inst.castShadow = nearest < 170 + reach;
          if (solid) inst.instanceMatrix.needsUpdate = true;
        }
      });
    }).catch((e) => console.warn("scenery", name, e)));
  const update = (...args) => {
    for (const fn of updates) fn(...args);
  };
  if (!(fall || snow || sand)) return update;
  const geo = new T.BufferGeometry(),
    vertices = [];
  for (let i = 0; i < (snow ? 2000 : 750); i++)
    vertices.push(rand() * 60, rand() * 19, rand() * 60);
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  const uniforms = {
    t: { value: 0 },
    center: { value: new T.Vector3() },
    tone: { value: new T.Color(snow ? 0xffffff : course.color) },
  };
  const fx = new T.Points(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader: `
 uniform float t;uniform vec3 center;varying float phase;
 // gokayfem/glsl-studies, fn-021-hash12 (MIT, tour/shader-license.txt)
uint pcgHash(uint v) {
    uint state = v * 747796405u + 2891336453u;
    uint word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
    return (word >> 22u) ^ word;
}
float uintToUnit(uint h) { return float(h >> 8u) * (1.0 / 16777216.0); }
float hash12(vec2 p) {
    uvec2 q = uvec2(ivec2(floor(p)));
    return uintToUnit(pcgHash(q.x + pcgHash(q.y)));
}
 void main(){
  float f=hash12(position.xz);
  phase=t*(1.5+f)+position.y;
  vec3 p=position+vec3(t* ${sand ? "7.0" : "1.7"}+sin(phase),-t*(1.1+f),cos(phase));
  p.xz=mod(p.xz-center.xz+30.,60.)-30.;
  p.y=mod(p.y-center.y,19.);
  vec4 v=viewMatrix*vec4(p+center,1.);
  gl_Position=projectionMatrix*v;
  gl_PointSize=clamp(${snow || sand ? "31." : "85."}/max(.1,-v.z),1.,14.);
 }`,
      fragmentShader: `uniform vec3 tone; varying float phase;
 void main(){
 vec2 q=gl_PointCoord-.5; q=mat2(cos(phase),sin(phase),-sin(phase),cos(phase))*q;
 q.x*=${snow ? "1." : "1.3+abs(sin(phase))"};
 gl_FragColor=vec4(tone,(1.-smoothstep(.26,.5,length(q)))*${sand ? ".4" : ".92"});
 #include <colorspace_fragment>
 }`,
    }),
  );
  fx.frustumCulled = false;
  S.add(fx);
  // y: the bottom of the box of flakes, above the road only for Photo Mode's drone.
  return (x, z, t, y = 0) => {
    update(x, z, t);
    uniforms.t.value = t;
    uniforms.center.value.set(x, y, z);
  };
}
