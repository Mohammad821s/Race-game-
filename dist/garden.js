// Tree generators adapted from the supplied Warith Garden V5.3.
import {
  Uint16BufferAttribute,
  Uint32BufferAttribute,
  Color,
  Vector3,
  Box3,
  BufferGeometry,
  Float32BufferAttribute,
  CatmullRomCurve3,
  IcosahedronGeometry,
} from "three";
import { mergeVertices } from "./BufferGeometryUtils.js";
var ATLAS_SIZE = 1024,
  ATLAS_GRID = 4,
  ATLAS_CELL = ATLAS_SIZE / ATLAS_GRID,
  CELL = Object.freeze({
    SOLID: 0,
    BROADLEAF: 1,
    MAPLE: 2,
    SAKURA: 3,
    PINE: 4,
    GINKGO: 5,
    WILLOW: 6,
    PALM: 7,
    SHRUB: 8,
    FEATHER: 9,
    OAK: 10,
    BLOSSOM: 11,
    LANCE: 12,
    CONIFER: 13,
    PETALS: 14,
    MOSS: 15,
  }),
  PAD = 6;
function cellUV(cell, inset = PAD + 2) {
  let cx = cell % ATLAS_GRID,
    cy = Math.floor(cell / ATLAS_GRID),
    k = 1 / ATLAS_SIZE;
  return [
    cx * ATLAS_CELL * k + inset * k,
    cy * ATLAS_CELL * k + inset * k,
    (cx + 1) * ATLAS_CELL * k - inset * k,
    (cy + 1) * ATLAS_CELL * k - inset * k,
  ];
}
var SOLID_UV = Object.freeze([0.5 / ATLAS_GRID, 0.5 / ATLAS_GRID]);
function rng(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 1831565813) | 0;
    let t2 = Math.imul(a ^ (a >>> 15), 1 | a);
    return (
      (t2 = (t2 + Math.imul(t2 ^ (t2 >>> 7), 61 | t2)) ^ t2),
      ((t2 ^ (t2 >>> 14)) >>> 0) / 4294967296
    );
  };
}
var _c = new Color();
function rgb(hex2) {
  return Array.isArray(hex2)
    ? hex2
    : hex2 && hex2.isColor
      ? [hex2.r, hex2.g, hex2.b]
      : (_c.set(hex2), [_c.r, _c.g, _c.b]);
}
var mix = (a, b, t2) => [
    a[0] + (b[0] - a[0]) * t2,
    a[1] + (b[1] - a[1]) * t2,
    a[2] + (b[2] - a[2]) * t2,
  ],
  scale = (c2, k) => [c2[0] * k, c2[1] * k, c2[2] * k];
function jitter(c2, rand2, h = 0.02, s = 0.06, l = 0.06) {
  return (
    _c.setRGB(c2[0], c2[1], c2[2]),
    _c.offsetHSL((rand2() - 0.5) * h, (rand2() - 0.5) * s, (rand2() - 0.5) * l),
    [_c.r, _c.g, _c.b]
  );
}
var clamp3 = (v, a, b) => (v < a ? a : v > b ? b : v),
  smoothstep2 = (a, b, x) => {
    let t2 = clamp3((x - a) / (b - a), 0, 1);
    return t2 * t2 * (3 - 2 * t2);
  },
  V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z),
  Part = class {
    constructor() {
      ((this.pos = []),
        (this.nor = []),
        (this.col = []),
        (this.uvs = []),
        (this.wnd = []),
        (this.idx = []),
        (this.piv = []),
        (this.cor = []),
        (this.bb = []),
        (this.n = 0));
    }
    vert(
      p,
      nrm,
      c2,
      uv = SOLID_UV,
      flutter = 0,
      phase = 0,
      card2 = 0,
      billboard = null,
    ) {
      if (
        (this.pos.push(p.x, p.y, p.z),
        this.nor.push(nrm.x, nrm.y, nrm.z),
        this.col.push(c2[0], c2[1], c2[2]),
        this.uvs.push(uv[0], uv[1]),
        this.wnd.push(flutter, phase, card2),
        billboard)
      ) {
        let [pivot, corner, weight] = billboard;
        (this.piv.push(pivot.x, pivot.y, pivot.z),
          this.cor.push(corner[0], corner[1], corner[2]),
          this.bb.push(weight));
      } else
        (this.piv.push(p.x, p.y, p.z), this.cor.push(0, 0, 0), this.bb.push(0));
      return this.n++;
    }
    tri(a, b, c2) {
      this.idx.push(a, b, c2);
    }
    quad(a, b, c2, d) {
      this.idx.push(a, b, c2, a, c2, d);
    }
    get empty() {
      return this.n === 0;
    }
    geometry() {
      let g = new BufferGeometry();
      return (
        g.setAttribute("position", new Float32BufferAttribute(this.pos, 3)),
        g.setAttribute("normal", new Float32BufferAttribute(this.nor, 3)),
        g.setAttribute("color", new Float32BufferAttribute(this.col, 3)),
        g.setAttribute("uv", new Float32BufferAttribute(this.uvs, 2)),
        g.setAttribute("wind", new Float32BufferAttribute(this.wnd, 3)),
        g.setAttribute("pivot", new Float32BufferAttribute(this.piv, 3)),
        g.setAttribute("corner", new Float32BufferAttribute(this.cor, 3)),
        g.setAttribute("billboard", new Float32BufferAttribute(this.bb, 1)),
        g.setIndex(
          this.n > 65535
            ? new Uint32BufferAttribute(this.idx, 1)
            : new Uint16BufferAttribute(this.idx, 1),
        ),
        g.computeBoundingBox(),
        g.computeBoundingSphere(),
        g
      );
    }
    plainGeometry() {
      let g = this.geometry();
      for (let name of ["uv", "wind", "pivot", "corner", "billboard"])
        g.deleteAttribute(name);
      return g;
    }
    scale(k) {
      for (let i = 0; i < this.pos.length; i++) this.pos[i] *= k;
    }
    translate(x, y, z) {
      for (let i = 0; i < this.pos.length; i += 3)
        ((this.pos[i] += x), (this.pos[i + 1] += y), (this.pos[i + 2] += z));
    }
    bounds() {
      let box2 = new Box3();
      for (let i = 0; i < this.pos.length; i += 3)
        box2.expandByPoint(V(this.pos[i], this.pos[i + 1], this.pos[i + 2]));
      return box2;
    }
    shade(fn) {
      let p = V();
      for (let i = 0; i < this.n; i++) {
        p.set(this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2]);
        let k = fn(p);
        ((this.col[i * 3] *= k),
          (this.col[i * 3 + 1] *= k),
          (this.col[i * 3 + 2] *= k));
      }
    }
  };
function curvePoints(points, n) {
  return points.length < 2
    ? points
    : new CatmullRomCurve3(points, !1, "catmullrom", 0.5).getSpacedPoints(n);
}
function tube(part, points, radius, color, opts = {}) {
  let {
      sides = 7,
      capEnd = !0,
      flutter = () => 0,
      phase = 0,
      ridges = 0,
      ridgeFreq = 5,
    } = opts,
    n = points.length;
  if (n < 2) return;
  let tangents = points.map((p, i) => {
      let a = points[Math.max(0, i - 1)];
      return points[Math.min(n - 1, i + 1)].clone().sub(a).normalize();
    }),
    normal2 = new Vector3(0, 0, 1);
  (Math.abs(tangents[0].dot(normal2)) > 0.9 && normal2.set(1, 0, 0),
    normal2
      .sub(tangents[0].clone().multiplyScalar(normal2.dot(tangents[0])))
      .normalize());
  let frames = [];
  for (let i = 0; i < n; i++) {
    if (i > 0) {
      let axis = new Vector3().crossVectors(tangents[i - 1], tangents[i]),
        s = axis.length();
      if (s > 1e-6) {
        let angle =
          Math.asin(clamp3(s, -1, 1)) *
          (tangents[i - 1].dot(tangents[i]) < 0 ? -1 : 1);
        normal2.applyAxisAngle(axis.normalize(), angle);
      }
      normal2
        .sub(tangents[i].clone().multiplyScalar(normal2.dot(tangents[i])))
        .normalize();
    }
    frames.push({
      N: normal2.clone(),
      B: new Vector3().crossVectors(tangents[i], normal2).normalize(),
    });
  }
  let along = [0];
  for (let i = 1; i < n; i++)
    along.push(along[i - 1] + points[i].distanceTo(points[i - 1]));
  let total = along[n - 1] || 1,
    start = part.n,
    dir2 = V();
  for (let i = 0; i < n; i++) {
    let t2 = along[i] / total,
      r = Math.max(5e-4, radius(t2)),
      { N, B } = frames[i];
    for (let k = 0; k <= sides; k++) {
      let a = (k / sides) * Math.PI * 2,
        ca = Math.cos(a),
        sa = Math.sin(a);
      dir2.copy(N).multiplyScalar(ca).addScaledVector(B, sa);
      let relief = ridges
          ? 1 +
            ridges *
              (Math.sin(a * ridgeFreq + t2 * 9) * 0.6 +
                Math.sin(a * ridgeFreq * 2.3 - t2 * 4) * 0.4)
          : 1,
        p = points[i].clone().addScaledVector(dir2, r * relief);
      part.vert(p, dir2, color(t2, a, p), SOLID_UV, flutter(t2), phase);
    }
  }
  let ring2 = sides + 1;
  for (let i = 0; i < n - 1; i++)
    for (let k = 0; k < sides; k++) {
      let a = start + i * ring2 + k,
        b = a + ring2;
      part.quad(a, a + 1, b + 1, b);
    }
  if (capEnd) {
    let last2 = points[n - 1],
      tan = tangents[n - 1],
      r = radius(1),
      tipP = last2.clone().addScaledVector(tan, Math.max(r * 0.6, 0.002)),
      tip = part.vert(
        tipP,
        tan,
        color(1, 0, tipP),
        SOLID_UV,
        flutter(1),
        phase,
      ),
      base = start + (n - 1) * ring2;
    for (let k = 0; k < sides; k++) part.tri(base + k, base + k + 1, tip);
  }
}
function grow(
  start,
  dir2,
  length,
  rand2,
  { steps = 6, up = 0.2, droop = 0, wobble = 0.25, lean = null } = {},
) {
  let pts = [start.clone()],
    d = dir2.clone().normalize(),
    p = start.clone(),
    step = length / steps,
    upV = V(0, 1, 0);
  for (let i = 0; i < steps; i++)
    (d
      .addScaledVector(upV, up / steps)
      .addScaledVector(upV, (-droop * (i / steps) * 1.6) / steps),
      lean && d.addScaledVector(lean, 0.5 / steps),
      (d.x += (((rand2() - 0.5) * wobble) / steps) * 2),
      (d.z += (((rand2() - 0.5) * wobble) / steps) * 2),
      (d.y += ((rand2() - 0.5) * wobble) / steps),
      d.normalize(),
      p.addScaledVector(d, step),
      pts.push(p.clone()));
  return pts;
}
var PROFILES = Object.freeze({
    ovate: (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.7)), 0.85),
    lance: (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.85)), 0.9),
    strap: (u) =>
      Math.min(1, Math.sin(Math.PI * Math.min(1, u * 1.08)) * 2.4) *
      (1 - Math.pow(u, 6)),
    heart: (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.55)), 0.75),
    spoon: (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.5)), 1.1),
    obovate: (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.45)), 0.9),
    petal: (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.6)), 0.6),
    wedge: (u) =>
      Math.min(1, u * 1.6) *
      (u < 0.85
        ? 1
        : Math.sqrt(Math.max(0, 1 - Math.pow((u - 0.85) / 0.15, 2)))),
    ray: (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.75)), 0.5),
    broadTip: (u) =>
      u < 0.72
        ? 0.26 + 0.74 * Math.sin(((u / 0.72) * Math.PI) / 2)
        : 1 - (u - 0.72) * 0.3,
    needle: (u) => 1 - u * 0.9,
  }),
  _r = V(),
  _u = V(),
  _n = V();
function card(
  part,
  center,
  facing,
  size,
  roll,
  cell,
  color,
  light,
  {
    aspect: aspect2 = 1,
    flutter = 0.7,
    phase = 0,
    hang: hang2 = 0,
    flip = !1,
    bend: bend2 = 0,
    billboard = 0,
  } = {},
) {
  _n.copy(facing).normalize();
  let ref = Math.abs(_n.y) > 0.92 ? V(1, 0, 0) : V(0, 1, 0);
  (_r.crossVectors(ref, _n).normalize(),
    _u.crossVectors(_n, _r).normalize(),
    _r.applyAxisAngle(_n, roll),
    _u.applyAxisAngle(_n, roll));
  let [u0, v0, u1, v1] = cellUV(cell),
    hw = size * 0.5,
    hh = size * 0.5 * aspect2,
    start = part.n,
    corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
      [0, 0],
    ],
    cr = Math.cos(roll),
    sr = Math.sin(roll);
  for (let k = 0; k < 5; k++) {
    let [sx2, sy] = corners[k],
      y = hang2 ? (sy - 1) * hh * hang2 + sy * hh * (1 - hang2) : sy * hh,
      q = center
        .clone()
        .addScaledVector(_r, sx2 * hw)
        .addScaledVector(_u, y),
      lift = k === 4 ? size * (0.12 + bend2) : -size * bend2 * 0.3;
    q.addScaledVector(_n, lift);
    let uvx = flip ? 1 - (sx2 + 1) / 2 : (sx2 + 1) / 2,
      uv = [u0 + (u1 - u0) * uvx, v0 + ((v1 - v0) * (sy + 1)) / 2],
      c2 = typeof color == "function" ? color(k) : color,
      corner = billboard
        ? [sx2 * hw * cr - y * sr, sx2 * hw * sr + y * cr, lift]
        : null;
    part.vert(
      q,
      light(q),
      c2,
      uv,
      flutter * (k === 4 ? 1 : 0.8),
      phase,
      1,
      billboard ? [center, corner, billboard] : null,
    );
  }
  let c4 = start + 4;
  (part.tri(start, start + 1, c4),
    part.tri(start + 1, start + 2, c4),
    part.tri(start + 2, start + 3, c4),
    part.tri(start + 3, start, c4));
}
function crownLight(clump2, crown, weight = 0.55, lift = 0.25) {
  let a = V(),
    b = V();
  return (p) => {
    (a.copy(p).sub(clump2).normalize(), b.copy(p).sub(crown).normalize());
    let n = a.multiplyScalar(weight).addScaledVector(b, 1 - weight);
    return ((n.y += lift), n.normalize().clone());
  };
}
function clump(part, center, radii, rand2, o) {
  let {
      count: count2,
      size,
      cell,
      color,
      crown = center,
      shell = 0.35,
      ao = null,
      flutter = 0.7,
      aspect: aspect2 = 1,
      weight = 0.55,
      lift = 0.2,
      sizeJitter = 0.35,
      facingJitter = 0.55,
      up = 0,
      billboard = 1,
      roll = null,
    } = o,
    light = crownLight(center, crown, weight, lift),
    golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count2; i++) {
    let y = 1 - ((i + 0.5) / count2) * 2,
      r = Math.sqrt(Math.max(0, 1 - y * y)),
      th = i * golden + rand2() * 0.6,
      d = V(Math.cos(th) * r, y + up, Math.sin(th) * r).normalize(),
      depth = 1 - shell * Math.pow(rand2(), 1.5),
      p = center
        .clone()
        .add(
          V(
            d.x * radii[0] * depth,
            d.y * radii[1] * depth,
            d.z * radii[2] * depth,
          ),
        ),
      facing = d
        .clone()
        .add(
          V(
            (rand2() - 0.5) * facingJitter,
            (rand2() - 0.5) * facingJitter + 0.15,
            (rand2() - 0.5) * facingJitter,
          ),
        )
        .normalize(),
      c2 = color(rand2, p);
    ao && (c2 = scale(c2, ao(p)));
    let spin = roll
      ? roll[0] + (rand2() - 0.5) * roll[1]
      : rand2() * Math.PI * 2;
    card(
      part,
      p,
      facing,
      size * (1 - sizeJitter / 2 + rand2() * sizeJitter),
      spin,
      cell,
      c2,
      light,
      { aspect: aspect2, flutter, phase: rand2(), billboard },
    );
  }
}
var icoCache = new Map();
function ico(detail2) {
  if (!icoCache.has(detail2)) {
    let g = mergeVertices(
      new IcosahedronGeometry(1, detail2)
        .deleteAttribute("normal")
        .deleteAttribute("uv"),
    );
    icoCache.set(detail2, {
      pos: g.attributes.position.array.slice(),
      index: Array.from(g.index.array),
    });
  }
  return icoCache.get(detail2);
}
function blob(
  part,
  center,
  radii,
  color,
  {
    detail: detail2 = 1,
    noise = 0.08,
    rand: rand2 = Math.random,
    flutter = 0,
    flatBottom = !1,
    light = null,
    uv = SOLID_UV,
    seedOffset = 0,
  } = {},
) {
  let { pos, index } = ico(detail2),
    start = part.n,
    k1 = rand2() * 10 + seedOffset,
    k2 = rand2() * 10;
  for (let i = 0; i < pos.length; i += 3) {
    let d = V(pos[i], pos[i + 1], pos[i + 2]),
      wob =
        1 +
        noise *
          (Math.sin(d.x * 4.1 + k1) *
            Math.sin(d.y * 3.7 + k2) *
            Math.sin(d.z * 4.3 + k1 * 0.7) *
            1.6 +
            Math.sin(d.x * 9 + d.z * 7 + k2) * 0.35),
      y = d.y;
    flatBottom && y < 0 && (y *= 0.25);
    let p = V(
        center.x + d.x * radii[0] * wob,
        center.y + y * radii[1] * wob,
        center.z + d.z * radii[2] * wob,
      ),
      nrm = light
        ? light(p)
        : V(d.x / radii[0], d.y / radii[1], d.z / radii[2]).normalize();
    part.vert(p, nrm, color(p, d), uv, flutter, rand2());
  }
  for (let i = 0; i < index.length; i += 3)
    part.tri(start + index[i], start + index[i + 1], start + index[i + 2]);
}
var UP4 = V(0, 1, 0),
  TAU3 = Math.PI * 2,
  BARK = {
    sakura: { base: rgb(4863537), light: rgb(8217690), band: rgb(3089184) },
    maple: { base: rgb(7299415), light: rgb(10128252), band: rgb(5589311) },
    pine: { base: rgb(5914160), light: rgb(9067843), band: rgb(3023388) },
    willow: { base: rgb(6116166), light: rgb(8944488), band: rgb(3814187) },
    ginkgo: { base: rgb(7169628), light: rgb(9800830), band: rgb(4867132) },
    palm: { base: rgb(7232068), light: rgb(10519910), band: rgb(4405034) },
  };
function barkColor(kind, rand2) {
  let b = BARK[kind],
    k = rand2() * 10;
  return (t2, a, p) => {
    let y = p ? p.y : t2;
    if (kind === "sakura") {
      let band = smoothstep2(
        0.82,
        0.97,
        Math.abs(Math.sin(y * 7.5 + Math.sin(a * 2 + k) * 0.6)),
      );
      return mix(
        mix(b.base, b.light, 0.25 + 0.25 * Math.sin(a * 3 + y)),
        b.band,
        band * 0.7,
      );
    }
    if (kind === "pine") {
      let plate =
        Math.abs(Math.sin(a * 4 + Math.sin(y * 3 + k) * 1.4)) *
        Math.abs(Math.sin(y * 4.5 + a));
      return mix(
        b.band,
        mix(b.base, b.light, smoothstep2(0.3, 0.9, plate)),
        smoothstep2(0.05, 0.25, plate),
      );
    }
    if (kind === "willow") {
      let furrow = Math.abs(Math.sin(a * 6 + Math.sin(y * 1.7 + k) * 0.8));
      return mix(
        b.band,
        mix(b.base, b.light, 0.3 + 0.3 * Math.sin(y * 2 + a)),
        smoothstep2(0.1, 0.45, furrow),
      );
    }
    if (kind === "palm") {
      let d =
        Math.abs(Math.sin(a * 5 + y * 6)) * Math.abs(Math.sin(a * 5 - y * 6));
      return mix(
        b.band,
        mix(b.base, b.light, smoothstep2(0.2, 0.8, d)),
        smoothstep2(0.02, 0.18, d),
      );
    }
    let streak = 0.5 + 0.5 * Math.sin(a * 3 + y * 1.3 + k);
    return mix(b.base, b.light, 0.2 + 0.35 * streak);
  };
}
function limb(wood, rand2, start, dir2, length, r0, r1, bark2, opts = {}) {
  let pts = grow(start, dir2, length, rand2, {
      steps: Math.max(3, Math.round(length * 1.6)),
      ...opts,
    }),
    sm = curvePoints(pts, Math.max(4, Math.round(length * 2.4)));
  return (
    tube(wood, sm, (t2) => r0 + (r1 - r0) * Math.pow(t2, 0.8), bark2, {
      sides: opts.sides ?? 6,
      ridges: opts.ridges ?? 0,
      ridgeFreq: opts.ridgeFreq ?? 5,
    }),
    {
      pts: sm,
      end: sm.at(-1),
      dir: sm.at(-1).clone().sub(sm.at(-2)).normalize(),
    }
  );
}
function trunk(
  wood,
  rand2,
  pts,
  r0,
  r1,
  bark2,
  { roots = 0, flare = 0.6, sides = 9, ridges = 0, ridgeFreq = 5 } = {},
) {
  let sm = curvePoints(pts, Math.max(6, Math.round(pts.at(-1).y * 2.2)));
  tube(
    wood,
    sm,
    (t2) => (r0 + (r1 - r0) * t2) * (1 + flare * Math.exp(-t2 * 14)),
    bark2,
    { sides, ridges, ridgeFreq },
  );
  for (let i = 0; i < roots; i++) {
    let a = (i / roots) * TAU3 + rand2() * 0.6,
      len = r0 * (2.4 + rand2() * 1.6),
      pts2 = [
        V(Math.cos(a) * r0 * 0.6, 0.35 * r0, Math.sin(a) * r0 * 0.6),
        V(Math.cos(a) * len * 0.5, 0.08 * r0, Math.sin(a) * len * 0.5),
        V(Math.cos(a + 0.2) * len, -0.06, Math.sin(a + 0.2) * len),
      ];
    tube(
      wood,
      curvePoints(pts2, 5),
      (t2) => r0 * 0.38 * (1 - t2 * 0.85),
      bark2,
      { sides: 5 },
    );
  }
  return sm;
}
function crownAO(center, radii, k = 1) {
  return (p) => {
    let dy = (p.y - center.y) / radii[1],
      dr = Math.hypot(p.x - center.x, p.z - center.z) / radii[0];
    return (
      1 -
      k *
        (1 -
          (0.6 +
            0.26 * smoothstep2(-1.1, 0.9, dy) +
            0.14 * smoothstep2(0.15, 1, dr)))
    );
  };
}
function crownBounds(clumps) {
  let box2 = new Box3();
  for (let c2 of clumps)
    (box2.expandByPoint(c2.c.clone().add(V(...c2.r))),
      box2.expandByPoint(c2.c.clone().sub(V(...c2.r))));
  let center = box2.getCenter(V()),
    size = box2.getSize(V());
  return { center, radii: [size.x / 2, size.y / 2, size.z / 2] };
}
function fillCrown(crown, rand2, clumps, o) {
  let { center, radii } = crownBounds(clumps),
    ao = crownAO(center, radii, o.aoK ?? 1);
  for (let c2 of clumps) {
    let vol = c2.r[0] * c2.r[1] * c2.r[2],
      count2 = Math.max(
        4,
        Math.round(
          o.density *
            Math.pow(vol, 0.62) *
            (o.lod ? (o.lodDensity ?? 0.38) : 1),
        ),
      );
    clump(crown, c2.c, c2.r, rand2, {
      count: count2,
      size: o.size * (o.lod ? 1.45 : 1) * (c2.s ?? 1),
      cell: c2.cell ?? o.cell,
      crown: center,
      shell: o.shell ?? 0.38,
      weight: o.weight ?? 0.55,
      lift: o.lift ?? 0.2,
      up: o.up ?? 0,
      ao,
      color: c2.color ?? o.color,
      flutter: o.flutter ?? 0.7,
      facingJitter: o.facingJitter ?? 0.55,
      aspect: o.aspect ?? 1,
      roll: o.roll ?? null,
    });
  }
  return { center, radii };
}
var pick = (rand2, list) => list[Math.floor(rand2() * list.length)],
  SAKURA_TINTS = [16769774, 16765155, 16761564, 16771827, 16758484].map(rgb);
function sakuraTree(wood, crown, rand2, m, lod) {
  let bark2 = barkColor("sakura", rand2),
    s = 0.3 + 0.7 * m,
    th = 2.5 * Math.pow(m, 0.75) + 0.3,
    top = trunk(
      wood,
      rand2,
      [V(0, 0, 0), V(0.15, th * 0.5, 0.05), V(0.05, th, 0.12)],
      0.46 * m + 0.03,
      0.32 * m + 0.02,
      bark2,
      { roots: m > 0.8 && !lod ? 5 : 0, sides: lod ? 6 : 9 },
    ).at(-1),
    n = m < 0.35 ? 3 : m < 0.7 ? 4 : 5,
    clumps = [];
  for (let i = 0; i < n; i++) {
    let a = (i / n) * TAU3 + rand2() * 0.6,
      e = 0.5 + rand2() * 0.35,
      start = top.clone().add(V(0, -rand2() * 0.5 * m, 0)),
      L = (4.4 + rand2() * 1.4) * Math.pow(m, 0.9) + 0.3,
      lb = limb(
        wood,
        rand2,
        start,
        V(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)),
        L,
        0.25 * m + 0.02,
        0.06 * m + 0.012,
        bark2,
        { up: 0.38, wobble: 0.5, sides: lod ? 4 : 6 },
      ),
      big = 0.8 + rand2() * 0.45;
    if (
      (clumps.push({
        c: lb.end.clone().add(V(0, 0.45 * s, 0)),
        r: [2 * s * big, 1.3 * s * big, 1.9 * s * big],
      }),
      m > 0.45)
    )
      for (let k = 0; k < 3; k++) {
        let mid = lb.pts[Math.round((lb.pts.length - 1) * (0.4 + k * 0.18))],
          a2 = a + (k - 1) * 1 + (rand2() - 0.5) * 0.5,
          sub = limb(
            wood,
            rand2,
            mid,
            V(Math.cos(a2), 0.45 + rand2() * 0.45, Math.sin(a2)),
            (1.7 + rand2() * 0.9) * m,
            0.08 * m,
            0.025 * m,
            bark2,
            { up: 0.3, wobble: 0.6, sides: lod ? 3 : 5 },
          ),
          r = (0.75 + rand2() * 0.4) * s;
        clumps.push({
          c: sub.end.clone().add(V(0, 0.25, 0)),
          r: [1.5 * r, 1 * r, 1.45 * r],
        });
      }
  }
  (clumps.push({
    c: top.clone().add(V(0.3, 3.4 * m + 0.4, -0.2)),
    r: [1.9 * s, 1.25 * s, 1.9 * s],
  }),
    fillCrown(crown, rand2, clumps, {
      density: 12,
      size: 1.2 * s + 0.12,
      cell: CELL.SAKURA,
      lod,
      color: (r) => jitter(pick(r, SAKURA_TINTS), r, 0.01, 0.04, 0.05),
      lift: 0.3,
      shell: 0.3,
      aoK: 0.65,
    }));
}
var MAPLE_TINTS = [
  14694699, 15747628, 16738864, 13774890, 16747066, 15882796, 13119530,
].map(rgb);
function mapleTree(wood, crown, rand2, m, lod) {
  let bark2 = barkColor("maple", rand2),
    s = 0.3 + 0.7 * m,
    clumps = [],
    stems = m < 0.35 ? 1 : m < 0.7 ? 2 : 3;
  for (let i = 0; i < stems; i++) {
    let a = (i / stems) * TAU3 + rand2() * 0.6,
      lean = stems === 1 ? 0.06 : 0.28 + rand2() * 0.12,
      L = (stems === 1 ? 3.6 : 4.6) * Math.pow(m, 0.8) + 0.4,
      st = limb(
        wood,
        rand2,
        V(Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05),
        V(Math.cos(a) * lean, 1, Math.sin(a) * lean),
        L,
        0.24 * m + 0.03,
        0.12 * m + 0.015,
        bark2,
        { up: 0.05, wobble: 0.5, sides: lod ? 5 : 8 },
      ),
      tiers = m < 0.35 ? 2 : 3;
    for (let k = 0; k < tiers; k++) {
      let p =
          st.pts[
            Math.min(
              st.pts.length - 1,
              Math.round(st.pts.length * (0.5 + k * 0.24)),
            )
          ],
        a2 = a + (k - 1) * 1.1 + (rand2() - 0.5) * 0.8,
        e = 0.2 + rand2() * 0.35,
        L2 = (2.5 - k * 0.45) * m + 0.3,
        br = limb(
          wood,
          rand2,
          p,
          V(
            Math.cos(a2) * Math.cos(e),
            Math.sin(e),
            Math.sin(a2) * Math.cos(e),
          ),
          L2,
          0.09 * m + 0.01,
          0.03 * m + 0.008,
          bark2,
          { up: 0.12, droop: 0.1, wobble: 0.6, sides: lod ? 3 : 5 },
        );
      clumps.push({
        c: br.end.clone().add(V(0, 0.15, 0)),
        r: [2.2 * s, 0.85 * s, 2 * s],
        color: (
          (base) => (r) =>
            jitter(base, r, 0.03, 0.08, 0.1)
        )(pick(rand2, MAPLE_TINTS)),
      });
    }
    clumps.push({
      c: st.end.clone().add(V(0, 0.6 * s, 0)),
      r: [1.9 * s, 1.1 * s, 1.9 * s],
      color: (
        (base) => (r) =>
          jitter(base, r, 0.03, 0.08, 0.1)
      )(pick(rand2, MAPLE_TINTS)),
    });
  }
  fillCrown(crown, rand2, clumps, {
    density: 22,
    size: 0.92 * s + 0.08,
    cell: CELL.MAPLE,
    lod,
    lift: 0.35,
    up: 0.15,
    shell: 0.45,
  });
}
var PINE_TINTS = [4033093, 4691787, 3440703, 5678675, 4165191].map(rgb);
function pineTree(wood, crown, rand2, m, lod) {
  let bark2 = barkColor("pine", rand2),
    s = 0.3 + 0.7 * m,
    H3 = 8.8 * Math.pow(m, 0.85) + 0.4,
    lean = 0.5 + rand2() * 0.3,
    tpts = trunk(
      wood,
      rand2,
      [
        V(0, 0, 0),
        V(lean * 0.6, H3 * 0.28, 0.15),
        V(-lean * 0.2, H3 * 0.55, -0.1),
        V(lean * 0.4, H3 * 0.8, -0.25),
        V(0.15, H3, 0),
      ],
      0.4 * m + 0.03,
      0.1 * m + 0.015,
      bark2,
      {
        roots: m > 0.8 && !lod ? 4 : 0,
        sides: lod ? 6 : 9,
        ridges: lod ? 0 : 0.05,
        ridgeFreq: 7,
      },
    ),
    clumps = [],
    n = m < 0.35 ? 3 : m < 0.7 ? 5 : lod ? 12 : 16;
  for (let i = 0; i < n; i++) {
    let t2 = 0.3 + (i / n) * 0.62,
      p = tpts[Math.round(t2 * (tpts.length - 1))],
      a = i * 2.39996 + rand2() * 0.4,
      e = -0.05 + rand2() * 0.25,
      L = (2.65 - t2 * 2.25) * Math.pow(m, 0.85) + 0.3,
      br = limb(
        wood,
        rand2,
        p,
        V(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)),
        L,
        0.13 * m + 0.012,
        0.045 * m + 0.008,
        bark2,
        { up: 0.3, droop: 0.15, wobble: 0.55, sides: lod ? 3 : 5 },
      ),
      pad = (1.2 - t2 * 0.45) * s;
    clumps.push({
      c: br.end.clone().add(V(0, 0.18 * s, 0)),
      r: [1.9 * pad, 0.78 * pad + 0.12, 1.65 * pad],
    });
  }
  clumps.push({
    c: tpts
      .at(-1)
      .clone()
      .add(V(0, 0.35 * s, 0)),
    r: [1.5 * s, 0.75 * s, 1.4 * s],
  });
  for (let c2 of clumps) {
    let light = crownLight(
      c2.c,
      c2.c.clone().add(V(0, -c2.r[1] * 2, 0)),
      0.7,
      0.5,
    );
    blob(
      crown,
      c2.c.clone().add(V(0, -c2.r[1] * 0.15, 0)),
      [c2.r[0] * 0.62, c2.r[1] * 0.5, c2.r[2] * 0.62],
      (p, d) => mix(rgb(1915428), rgb(3828288), smoothstep2(-0.7, 0.9, d.y)),
      { detail: lod ? 1 : 2, noise: 0.2, rand: rand2, light, flutter: 0.15 },
    );
  }
  fillCrown(crown, rand2, clumps, {
    density: 29,
    size: 0.66 * s + 0.1,
    cell: CELL.PINE,
    lod,
    lift: 0.8,
    up: 0.55,
    weight: 0.8,
    shell: 0.22,
    facingJitter: 0.6,
    color: (r, p) => jitter(pick(r, PINE_TINTS), r, 0.02, 0.06, 0.08),
    aoK: 0.7,
  });
}
var WILLOW_TINTS = [10474584, 11722344, 9227084, 12641402, 10014805].map(rgb),
  WILLOW_BODY = [8176202, 9227602, 7518274, 9884764].map(rgb);
function willowTree(wood, crown, rand2, m, lod) {
  let bark2 = barkColor("willow", rand2),
    s = 0.45 + 0.55 * m,
    th = 3.1 * Math.pow(m, 0.75) + 0.2,
    top = trunk(
      wood,
      rand2,
      [V(0, 0, 0), V(-0.15, th * 0.55, 0.1), V(0.05, th, 0)],
      0.5 * m + 0.03,
      0.34 * m + 0.02,
      bark2,
      {
        roots: m > 0.8 && !lod ? 5 : 0,
        sides: lod ? 6 : 10,
        ridges: lod ? 0 : 0.07,
        ridgeFreq: 9,
      },
    ).at(-1),
    clumps = [],
    n = m < 0.35 ? 3 : 4,
    ends = [];
  for (let i = 0; i < n; i++) {
    let a = (i / n) * TAU3 + rand2() * 0.5,
      e = 0.95 + rand2() * 0.3,
      L = 4.6 * Math.pow(m, 0.85) + 0.4,
      lb = limb(
        wood,
        rand2,
        top,
        V(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)),
        L,
        0.25 * m + 0.02,
        0.07 * m + 0.01,
        bark2,
        { up: 0.05, droop: 0.55, wobble: 0.35, sides: lod ? 4 : 6 },
      );
    (clumps.push({
      c: lb.end.clone().add(V(0, 0.2, 0)),
      r: [2.1 * s, 1.3 * s, 2.1 * s],
    }),
      ends.push({ p: lb.end, a }));
  }
  (clumps.push({
    c: top.clone().add(V(0, 3.4 * m + 0.6, 0)),
    r: [2.5 * s, 1.5 * s, 2.5 * s],
  }),
    fillCrown(
      crown,
      rand2,
      clumps.map((c2) => ({ c: c2.c, r: c2.r.map((v) => v * 0.72) })),
      {
        density: 9,
        lodDensity: 0.55,
        size: 1 * s + 0.1,
        aspect: 1.2,
        cell: CELL.LANCE,
        lod,
        lift: 0.15,
        shell: 0.3,
        color: (r) => jitter(pick(r, WILLOW_BODY), r, 0.02, 0.05, 0.07),
      },
    ));
  let { center } = fillCrown(crown, rand2, clumps, {
      density: 17,
      lodDensity: 0.62,
      size: 1.15 * s + 0.12,
      aspect: 1.35,
      roll: [0, 0.5],
      cell: CELL.WILLOW,
      lod,
      lift: 0.2,
      shell: 0.4,
      color: (r) => jitter(pick(r, WILLOW_TINTS), r, 0.02, 0.06, 0.08),
    }),
    strands = Math.round((lod ? 15 : 26) * (0.35 + 0.65 * m));
  for (let c2 of clumps) {
    let light = crownLight(c2.c, center, 0.4, 0.05);
    for (let k = 0; k < strands; k++) {
      let a = rand2() * TAU3,
        r = 0.55 + rand2() * 0.45,
        anchor = c2.c
          .clone()
          .add(
            V(
              Math.cos(a) * c2.r[0] * r,
              -c2.r[1] * (0.2 + rand2() * 0.5),
              Math.sin(a) * c2.r[2] * r,
            ),
          ),
        len = (2.2 + rand2() * 2.6) * s,
        drop = Math.min(len, anchor.y - 0.6);
      if (drop < 0.5) continue;
      let out = V(Math.cos(a), 0, Math.sin(a)),
        color = scale(
          jitter(pick(rand2, WILLOW_TINTS), rand2, 0.02, 0.05, 0.08),
          0.72 + 0.28 * r,
        );
      card(
        crown,
        anchor,
        out,
        0.8 * s * (lod ? 1.3 : 1),
        (rand2() - 0.5) * 0.3,
        CELL.WILLOW,
        color,
        light,
        { aspect: drop / (0.8 * s), hang: 1, flutter: 1.2, phase: rand2() },
      );
    }
  }
}
var GINKGO_TINTS = [
  16172316, 16765498, 15513630, 16768860, 15909934, 14274634,
].map(rgb);
function ginkgoTree(wood, crown, rand2, m, lod) {
  let bark2 = barkColor("ginkgo", rand2),
    s = 0.3 + 0.7 * m,
    H3 = 9.6 * Math.pow(m, 0.85) + 0.4,
    tpts = trunk(
      wood,
      rand2,
      [V(0, 0, 0), V(0.05, H3 * 0.5, -0.04), V(-0.03, H3, 0.02)],
      0.36 * m + 0.03,
      0.06 * m + 0.012,
      bark2,
      {
        roots: m > 0.8 && !lod ? 4 : 0,
        sides: lod ? 6 : 8,
        ridges: lod ? 0 : 0.04,
        ridgeFreq: 8,
      },
    ),
    clumps = [],
    whorls = m < 0.35 ? 3 : m < 0.7 ? 5 : 7;
  for (let w = 0; w < whorls; w++) {
    let t2 = 0.28 + (w / whorls) * 0.66,
      p = tpts[Math.round(t2 * (tpts.length - 1))];
    for (let k = 0; k < 3; k++) {
      let a = w * 1.1 + (k / 3) * TAU3 + rand2() * 0.4,
        e = 0.6 + rand2() * 0.3,
        L = (2.5 - t2 * 1.7) * Math.pow(m, 0.85) + 0.3,
        br = limb(
          wood,
          rand2,
          p,
          V(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)),
          L,
          0.08 * m + 0.01,
          0.03 * m + 0.007,
          bark2,
          { up: 0.15, wobble: 0.35, sides: lod ? 3 : 5 },
        ),
        r = (1.05 - t2 * 0.35) * s;
      clumps.push({ c: br.end.clone(), r: [1.15 * r, 1.25 * r, 1.15 * r] });
    }
  }
  (clumps.push({
    c: tpts
      .at(-1)
      .clone()
      .add(V(0, 0.4 * s, 0)),
    r: [1 * s, 1.4 * s, 1 * s],
  }),
    clumps.push({
      c: tpts[Math.round(tpts.length * 0.72)].clone(),
      r: [1.3 * s, 1.5 * s, 1.3 * s],
    }),
    fillCrown(crown, rand2, clumps, {
      density: 24,
      size: 0.9 * s + 0.1,
      cell: CELL.GINKGO,
      lod,
      lift: 0.2,
      shell: 0.45,
      color: (r) => jitter(pick(r, GINKGO_TINTS), r, 0.015, 0.05, 0.08),
    }));
}
export function gardenTree(type, seed, low) {
  const wood = new Part(),
    crown = new Part();
  ({
    spring: sakuraTree,
    summer: willowTree,
    winter: pineTree,
    autumn: mapleTree,
    uk: ginkgoTree,
    italy: mapleTree,
  })[type](wood, crown, rng(seed), 1, low);
  if (type === "italy" || type === "uk")
    for (let i = 0; i < crown.col.length; i += 3) {
      const v = 0.35 + crown.col[i] * 0.65;
      crown.col.splice(i, 3, v * 0.13, v * 0.35, v * 0.064);
    }
  if (type === "winter")
    for (let i = 0; i < crown.col.length; i++)
      crown.col[i] =
        0.055 +
        0.62 * Math.max(0, crown.nor[Math.floor(i / 3) * 3 + 1]) +
        0.62 * crown.col[i];
  return [wood, crown].map((p) => {
    const g = p.geometry();
    for (const key of Object.keys(g.attributes))
      if (!["position", "normal", "color", "uv"].includes(key))
        g.deleteAttribute(key);
    return g;
  });
}
