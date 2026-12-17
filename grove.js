import { D } from "./distances.js";
import * as T from "three";
import { gardenTree } from "./garden.js";
import { at, length, nearest } from "./circuit.js";
import { seed } from "./art.js";

// Reuse the same buffers as groves enter the camera range.
export function grove(S, type, trees) {
  const atlas = new T.TextureLoader().load("tour/foliage.webp");
  atlas.colorSpace = T.SRGBColorSpace;
  atlas.flipY = false;
  atlas.anisotropy = 4;
  const bark = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  const foliage = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    map: atlas,
    alphaTest: 0.36,
    roughness: 0.88,
  });
  const groups = [];
  for (let variant = 0; variant < 3; variant++)
    for (let low of [false, true]) {
      const parts = gardenTree(type, 598 + variant * 172, low).map((g, i) => {
        const mesh = new T.InstancedMesh(g, i ? foliage : bark, trees.length);
        mesh.castShadow = !low;
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        S.add(mesh);
        return mesh;
      });
      groups.push(parts);
    }
  const obj = new T.Object3D();
  trees.forEach(({ q, h }, i) => {
    obj.position.set(q.x, -0.04, q.z);
    obj.rotation.y = i * 2.47;
    obj.scale.setScalar(h / (type === "winter" ? 7 : 6.4));
    obj.updateMatrix();
    trees[i].matrix = obj.matrix.clone();
  });
  let lastX = Infinity,
    lastZ = Infinity;
  let lastFar = 0, lastLow = 0;
  return (x, z) => {
    if (Math.hypot(lastX - x, lastZ - z) < 5 && lastFar === D.trees && lastLow === D.treesLow) return;
    lastFar = D.trees;
    lastLow = D.treesLow;
    lastX = x;
    lastZ = z;
    const count = [0, 0, 0, 0, 0, 0];
    trees.forEach(({ q, matrix }, i) => {
      const d = (q.x - x) ** 2 + (q.z - z) ** 2;
      if (d > D.trees ** 2) return;
      const k = (i % 3) * 2 + Number(d > D.treesLow ** 2);
      for (const m of groups[k]) m.setMatrixAt(count[k], matrix);
      count[k]++;
    });
    groups.forEach((pair, i) =>
      pair.forEach((m) => {
        m.count = count[i];
        m.instanceMatrix.needsUpdate = true;
      }),
    );
  };
}
export function blossoms(S) {
  const random = seed(31217),
    pos = [],
    tints = [],
    index = [],
    fall = [],
    attr = [];
  for (let side of [-1, 1])
    for (let d = 0; d < length; d += 0.65) {
      let q = at(d, side * (13.6 + random() * 5));
      if (nearest(q.x, q.z).dist > 13.5) {
        fall.push(q.x, 0, q.z);
        attr.push(random(), random(), random());
      }
      const drift = 1.15 * Math.sin(d * 0.125) + 0.55 * Math.sin(d * 0.37);
      for (let j = 0; j < 13; j++) {
        const lateral = Math.max(
          8.7,
          10.38 + drift * 0.65 + random() ** 2 * 2.2 + (random() - 0.5) * 1.65,
        );
        const a = at(d + random() * 0.85, lateral * side),
          y = 0.042 + random() * 0.008;
        const angle = random() * 6.28,
          r = 0.065 + random() * 0.102,
          x = Math.cos(angle) * r,
          z = Math.sin(angle) * r;
        const k = pos.length / 3,
          col = new T.Color([0xff498e, 0xff93be, 0xffdfef, 0xf3a3cb][j % 4]);
        pos.push(
          a.x - x,
          y,
          a.z - z,
          a.x - z * 0.61,
          y + 0.012,
          a.z + x * 0.61,
          a.x + x,
          y,
          a.z + z,
          a.x + z * 0.61,
          y + 0.012,
          a.z - x * 0.61,
        );
        for (let v = 0; v < 4; v++) tints.push(col.r, col.g, col.b);
        index.push(k, k + 1, k + 2, k, k + 2, k + 3);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(tints, 3));
  g.setIndex(index);
  const carpet = new T.Mesh(
    g,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
  );
  S.add(carpet);
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(fall, 3));
  geo.setAttribute("randoms", new T.Float32BufferAttribute(attr, 3));
  const uniforms = { time: { value: 0 } };
  const petals = new T.Points(
    geo,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute vec3 randoms;uniform float time;varying float spin;varying float v;
 void main(){
 float cycle=fract(randoms.x+time*(.09+.055*randoms.y));
 spin=time*2.+randoms.z*17.;vec3 p=position;
 p.y=10.*(1.-cycle);p.xz+=vec2(sin(spin*.51)*1.3,cos(spin*.64)*.95);
 vec4 mv=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp((55.+randoms.y*77.)/max(.1,-mv.z),1.,18.);
 v=smoothstep(0.,.1,cycle)*(1.-smoothstep(.90,1.,cycle))*(1.-smoothstep(65.,110.,-mv.z));
 }`,
      fragmentShader: `varying float v;varying float spin;void main(){
 vec2 q=gl_PointCoord-.5; q=mat2(cos(spin),-sin(spin),sin(spin),cos(spin))*q;
 q.x*=1.28+.96*abs(sin(spin));q.y+=.08*exp(-100.*q.x*q.x);
 gl_FragColor=vec4(1.,.61+.16*sin(spin),.82,(1.-smoothstep(.32,.49,length(q)))*v);
 }`,
    }),
  );
  S.add(petals);
  return (x, z, t) => (uniforms.time.value = t);
}
