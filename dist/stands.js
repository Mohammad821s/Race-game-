import { D as far } from "./distances.js";
import * as T from "three";
import { mergeGeometries } from "./BufferGeometryUtils.js";
import { surface } from "./texlib.js";

// F1 grandstands: stepped concrete terraces with one moulded plastic seat per place,
// a steel-framed corrugated roof on the covered stands, all drawn as instances.
// Seats are only drawn near the car; far away the terraces carry the shape.
const L = 20, ROWS = 14, RISE = 0.42, TREAD = 0.82, BASE = 1.3, PITCH = 0.52;
const D = ROWS * TREAD, TOP = BASE + (ROWS - 1) * RISE;

function box(w, h, d, x, y, z, rx = 0) {
  const g = new T.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx);
  g.translate(x, y, z);
  return g;
}

function parts() {
  const tiers = [], sides = [], roof = [], steel = [];
  for (let k = 0; k < ROWS; k++) {
    const h = BASE + k * RISE;
    tiers.push(box(L, h, TREAD, 0, h / 2, k * TREAD + TREAD / 2));
    for (const s of [-1, 1]) sides.push(box(0.3, h + 1.1, TREAD, s * (L / 2 + 0.15), (h + 1.1) / 2, k * TREAD + TREAD / 2));
  }
  tiers.push(box(L, TOP + 1.2, 0.3, 0, (TOP + 1.2) / 2, D + 0.15)); // back wall
  tiers.push(box(L, BASE + 1.05, 0.22, 0, (BASE + 1.05) / 2, -0.11)); // front parapet
  const roofY = TOP + 5.2;
  roof.push(box(L + 0.1, 0.12, D + 4.5, 0, roofY, D / 2 - 1.6, -0.07));
  for (const s of [-1, 1]) {
    const x = s * L / 2;
    steel.push(box(0.4, roofY + 0.6, 0.4, x, (roofY + 0.6) / 2, D + 0.5)); // back column
    steel.push(box(0.28, 0.9, D + 4.5, x, roofY - 0.5, D / 2 - 1.6, -0.07)); // cantilever beam
    steel.push(box(0.18, 0.18, 7.5, x, TOP + 3.1, D - 2.4, 0.62)); // back stay
  }
  steel.push(box(L, 0.22, 0.22, 0, roofY - 0.45, -3.6)); // front edge girder
  const seat = mergeGeometries([
    box(0.44, 0.07, 0.38, 0, 0.41, -0.02),
    box(0.44, 0.44, 0.06, 0, 0.66, 0.19, -0.16),
    box(0.07, 0.38, 0.26, 0, 0.19, 0.02),
  ]);
  const geo = (list) => mergeGeometries(list);
  return { tiers: geo(tiers), sides: geo(sides), roof: geo(roof), steel: geo(steel), seat };
}

export function grandstands(S, stands, theme) {
  const g = parts();
  const mats = {
    tiers: surface(new T.MeshStandardMaterial({ color: 0x8f8c86, roughness: 0.92 }), "concrete_wall_006", 0.45, 0.9),
    sides: surface(new T.MeshStandardMaterial({ color: 0xa9a59e, roughness: 0.85 }), "painted_concrete", 0.4, 0.8),
    roof: surface(new T.MeshStandardMaterial({ color: 0xd6dadd, roughness: 0.45, metalness: 0.65, side: T.DoubleSide }), "corrugated_iron_02", 0.5, 1),
    steel: surface(new T.MeshStandardMaterial({ color: 0xf0f0ee, roughness: 0.4, metalness: 0.55 }), "metal_plate", 0.6, 0.6),
    seat: new T.MeshStandardMaterial({ roughness: 0.38 }),
  };
  const palette = theme === "italy" ? [0xc8102e, 0xf4f4f4, 0x008c45] : theme === "uk" ? [0x012169, 0xf4f4f4, 0xc8102e] : [0xd0202a, 0xf2f2f2, 0x1a3ea8];
  const seats = [], meshes = {};
  const m = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
  stands.forEach((s, n) => {
    s.matrix = new T.Matrix4().compose(new T.Vector3(s.x, s.y ?? 0, s.z), q.setFromAxisAngle(up, s.rot), new T.Vector3(1, 1, 1));
    s.seats = [];
    const cols = Math.floor((L - 0.8) / PITCH);
    for (let k = 0; k < ROWS; k++)
      for (let c = 0; c < cols; c++) {
        if (c % 12 === 11) continue; // aisle stairs
        const x = -L / 2 + 0.4 + PITCH / 2 + c * PITCH;
        const local = new T.Matrix4().makeTranslation(x, BASE + k * RISE, k * TREAD + 0.42);
        const band = Math.floor(c / 12);
        s.seats.push([m.copy(s.matrix).multiply(local).clone(), palette[band % palette.length]]);
      }
  });
  const maxSeats = 12 * stands[0]?.seats.length || 1;
  for (const key of ["tiers", "sides", "roof", "steel", "seat"]) {
    const inst = new T.InstancedMesh(g[key], mats[key], key === "seat" ? maxSeats : stands.length);
    inst.castShadow = key !== "seat";
    inst.receiveShadow = true;
    inst.frustumCulled = false;
    inst.count = 0;
    if (key === "seat") inst.setColorAt(0, new T.Color());
    S.add(inst);
    meshes[key] = inst;
  }
  // Photo Mode's drone flies around them.
  (S.userData.solids ||= []).push(
    ...[false, true].map((covered) => ({
      parts: (covered ? [g.tiers, g.roof] : [g.tiers, g.sides]).map((geometry) => ({ geometry })),
      width: L,
      spots: stands.filter((s) => !!s.covered === covered).map((s) => ({ x: s.x, y: s.y ?? 0, z: s.z, angle: s.rot, k: 1, h: 1 })),
    })),
  );
  const color = new T.Color();
  let lastKey = "";
  return (x, z) => {
    const count = { tiers: 0, sides: 0, roof: 0, steel: 0, seat: 0 };
    const near = [];
    for (const s of stands) {
      const d2 = (x - s.x) ** 2 + (z - s.z) ** 2;
      if (d2 > far.scenery ** 2) continue;
      meshes.tiers.setMatrixAt(count.tiers++, s.matrix);
      if (s.covered) {
        meshes.roof.setMatrixAt(count.roof++, s.matrix);
        meshes.steel.setMatrixAt(count.steel++, s.matrix);
      } else meshes.sides.setMatrixAt(count.sides++, s.matrix);
      if (d2 < far.seats ** 2) near.push([d2, s]);
    }
    near.sort((a, b) => a[0] - b[0]);
    const pick = near.slice(0, far.full ? 12 : 8), key = pick.map(([, s]) => stands.indexOf(s)).join();
    if (key === lastKey) { count.seat = meshes.seat.count } else {
    lastKey = key
    for (const [, s] of pick)
      for (const [matrix, c] of s.seats) {
        meshes.seat.setMatrixAt(count.seat, matrix);
        meshes.seat.setColorAt(count.seat++, color.setHex(c));
      }
    meshes.seat.instanceMatrix.needsUpdate = true
    if (meshes.seat.instanceColor) meshes.seat.instanceColor.needsUpdate = true
    }
    for (const key in meshes) {
      meshes[key].count = count[key];
      if (key !== "seat") meshes[key].instanceMatrix.needsUpdate = true;
    }
  };
}
