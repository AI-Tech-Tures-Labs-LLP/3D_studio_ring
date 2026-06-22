// src/three/gems.js
// Procedural geometry for every 3D asset in the studio: faceted gems in eight
// cuts, band profiles, and bezel rims. Everything is generated from the same
// 2D outlines, so a "pear" is a pear at the girdle, in the bezel that wraps
// it, and in the prong positions that hold it. All dimensions are millimetres.

import * as THREE from 'three'
import { SHAPES, bandThicknessMM } from '../data/catalog.js'

const TAU = Math.PI * 2

// ── 2D outlines (width normalised to 1, length = ratio) ─────────────────────

function signedArea(pts) {
  let a = 0
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]
    const q = pts[(i + 1) % pts.length]
    a += p.x * q.y - q.x * p.y
  }
  return a / 2
}
const ccw = (pts) => (signedArea(pts) >= 0 ? pts : pts.slice().reverse())

export function outlineCircle(n = 28) {
  const p = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU
    p.push(new THREE.Vector2(Math.cos(a) * 0.5, Math.sin(a) * 0.5))
  }
  return ccw(p)
}

export function outlineEllipse(ratio = 1.36, n = 28) {
  const p = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU
    p.push(new THREE.Vector2(Math.cos(a) * 0.5, Math.sin(a) * 0.5 * ratio))
  }
  return ccw(p)
}

export function outlineRoundedRect(len = 1, rad = 0.08, seg = 3) {
  const hw = 0.5
  const hl = len / 2
  const r = Math.min(rad, hw * 0.95, hl * 0.95)
  const p = []
  const corners = [
    [hw - r, hl - r, 0],
    [-hw + r, hl - r, Math.PI / 2],
    [-hw + r, -hl + r, Math.PI],
    [hw - r, -hl + r, Math.PI * 1.5],
  ]
  for (const [cx, cy, a0] of corners) {
    for (let i = 0; i <= seg; i++) {
      const a = a0 + (i / seg) * (Math.PI / 2)
      p.push(new THREE.Vector2(cx + Math.cos(a) * r, cy + Math.sin(a) * r))
    }
  }
  return ccw(p)
}

export function outlineOctagon(len = 1.4, cut = 0.16) {
  const hw = 0.5
  const hl = len / 2
  const c = cut
  return ccw([
    new THREE.Vector2(hw, -hl + c),
    new THREE.Vector2(hw, hl - c),
    new THREE.Vector2(hw - c, hl),
    new THREE.Vector2(-hw + c, hl),
    new THREE.Vector2(-hw, hl - c),
    new THREE.Vector2(-hw, -hl + c),
    new THREE.Vector2(-hw + c, -hl),
    new THREE.Vector2(hw - c, -hl),
  ])
}

export function outlinePear(ratio = 1.5, n = 32) {
  const p = []
  const hl = ratio / 2
  let maxX = 0
  for (let i = 0; i < n; i++) {
    const t = (i / n) * TAU
    const pinch = Math.pow(Math.abs(Math.sin(t / 2)), 0.8)
    const x = Math.sin(t) * 0.5 * pinch
    maxX = Math.max(maxX, Math.abs(x))
    p.push(new THREE.Vector2(x, Math.cos(t) * hl))
  }
  // The pinch factor narrows the silhouette below unit width; re-normalise
  // so the widest point sits exactly at ±0.5 (gemGeometry scales by width).
  const k = 0.5 / maxX
  for (const v of p) v.x *= k
  return ccw(p)
}

export function outlineMarquise(ratio = 2, n = 32) {
  const p = []
  const hl = ratio / 2
  for (let i = 0; i < n; i++) {
    const t = (i / n) * TAU
    const s = Math.sin(t)
    const x = Math.sign(s) * Math.pow(Math.abs(s), 1.45) * 0.5
    p.push(new THREE.Vector2(x, Math.cos(t) * hl))
  }
  return ccw(p)
}

const OUTLINES = {
  round: () => outlineCircle(28),
  oval: () => outlineEllipse(SHAPES.oval.ratio, 28),
  princess: () => outlineRoundedRect(1, 0.06, 1),
  cushion: () => outlineRoundedRect(SHAPES.cushion.ratio, 0.3, 6),
  emerald: () => outlineOctagon(SHAPES.emerald.ratio, 0.16),
  radiant: () => outlineOctagon(SHAPES.radiant.ratio, 0.14),
  pear: () => outlinePear(SHAPES.pear.ratio, 32),
  marquise: () => outlineMarquise(SHAPES.marquise.ratio, 32),
}

export const gemOutline = (shapeId) => (OUTLINES[shapeId] || OUTLINES.round)()

// ── Cut profiles: [scale of outline, height] in width units, bottom → top ───

const BRILLIANT = [
  [0.04, -0.44], // culet
  [0.46, -0.305], // lower pavilion break
  [0.87, -0.125], // upper pavilion break
  [1.0, -0.018], // girdle, bottom edge
  [1.0, 0.018], // girdle, top edge
  [0.8, 0.115], // crown bezel facets
  [0.57, 0.166], // table
]

const STEP = [
  [0.12, -0.45],
  [0.34, -0.4],
  [0.36, -0.385],
  [0.6, -0.27],
  [0.62, -0.255],
  [0.86, -0.115],
  [0.88, -0.1],
  [1.0, -0.022],
  [1.0, 0.03],
  [0.925, 0.072],
  [0.925, 0.086],
  [0.85, 0.128],
  [0.85, 0.142],
  [0.775, 0.185], // table
]

const CUT_PROFILES = { brilliant: BRILLIANT, step: STEP }

// ── Surface builder: stitch stacked outline rings into a faceted solid ──────

export function geometryFromRings(rings, { capBottom = true, capTop = true } = {}) {
  const n = rings[0].length
  const R = rings.length
  const pos = []
  for (const ring of rings) for (const p of ring) pos.push(p.x, p.y, p.z)
  const idx = []

  // Decide winding once, using the widest ring pair (normals must face outward)
  let wr = 0
  let best = -1
  for (let r = 0; r < R - 1; r++) {
    let m = 0
    for (const p of rings[r]) m = Math.max(m, p.x * p.x + p.z * p.z)
    if (m > best) {
      best = m
      wr = r
    }
  }
  const p0 = rings[wr][0]
  const p1 = rings[wr][1 % n]
  const q1 = rings[wr + 1][1 % n]
  const e1 = new THREE.Vector3().subVectors(p1, p0)
  const e2 = new THREE.Vector3().subVectors(q1, p0)
  const nrm = new THREE.Vector3().crossVectors(e1, e2)
  const radial = new THREE.Vector3(p0.x + p1.x, 0, p0.z + p1.z)
  const flip = nrm.dot(radial) < 0

  for (let r = 0; r < R - 1; r++) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      const a = r * n + i
      const b = r * n + j
      const c = (r + 1) * n + j
      const d = (r + 1) * n + i
      if (!flip) idx.push(a, b, c, a, c, d)
      else idx.push(a, c, b, a, d, c)
    }
  }

  function addCap(ring, baseIndex, up) {
    const cV = new THREE.Vector3()
    for (const p of ring) cV.add(p)
    cV.multiplyScalar(1 / n)
    const ci = pos.length / 3
    pos.push(cV.x, cV.y, cV.z)
    const t0 = new THREE.Vector3().subVectors(ring[0], cV)
    const t1 = new THREE.Vector3().subVectors(ring[1 % n], cV)
    const nn = new THREE.Vector3().crossVectors(t0, t1)
    const flipCap = (nn.y > 0) !== (up > 0)
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      const A = baseIndex + i
      const B = baseIndex + j
      if (!flipCap) idx.push(ci, A, B)
      else idx.push(ci, B, A)
    }
  }

  if (capBottom) addCap(rings[0], 0, -1)
  if (capTop) addCap(rings[R - 1], (R - 1) * n, +1)

  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  const flat = g.toNonIndexed() // hard facets
  flat.computeVertexNormals()
  g.dispose()
  return flat
}

// ── Gems ─────────────────────────────────────────────────────────────────────

const gemCache = new Map()

/** Faceted gem geometry for a shape at a given girdle width (mm). */
export function gemGeometry(shapeId, widthMM) {
  const key = `${shapeId}:${widthMM.toFixed(2)}`
  if (!gemCache.has(key)) {
    const shape = SHAPES[shapeId] || SHAPES.round
    const outline = gemOutline(shapeId)
    const profile = CUT_PROFILES[shape.style] || BRILLIANT
    const rings = profile.map(([s, y]) =>
      outline.map((v) => new THREE.Vector3(v.x * s, y, v.y * s)),
    )
    const g = geometryFromRings(rings)
    g.scale(widthMM, widthMM, widthMM)
    gemCache.set(key, g)
  }
  return gemCache.get(key)
}

export const stoneWidthMM = (shapeId, carat) =>
  (SHAPES[shapeId] || SHAPES.round).w1ct * Math.cbrt(Math.max(carat, 0.01))

export const stoneDepthMM = (shapeId, widthMM) =>
  widthMM * ((SHAPES[shapeId] || SHAPES.round).style === 'step' ? 0.635 : 0.606)

/** Half extents of the girdle outline in mm: { hx, hz } (width, length). */
export function stoneHalfExtents(shapeId, widthMM) {
  const ratio = (SHAPES[shapeId] || SHAPES.round).ratio
  return { hx: widthMM / 2, hz: (widthMM * ratio) / 2 }
}

// ── Bezel rim, generated from the stone's own outline ───────────────────────

export function bezelGeometry(shapeId, widthMM) {
  const outline = gemOutline(shapeId)
  const section = [
    [1.18, -0.34],
    [1.18, 0.07],
    [1.1, 0.14],
    [1.03, 0.08],
    [1.03, -0.3],
    [1.18, -0.34], // close the loop
  ]
  const rings = section.map(([s, y]) =>
    outline.map((v) => new THREE.Vector3(v.x * s, y, v.y * s)),
  )
  const g = geometryFromRings(rings, { capBottom: false, capTop: false })
  g.scale(widthMM, widthMM, widthMM)
  return g
}

/** Flat elliptical collar that backs a halo of melee, from the stone outline. */
export function haloCollarGeometry(shapeId, widthMM, outScale, thickness = 0.12) {
  const outline = gemOutline(shapeId)
  const sO = outScale + 0.075
  const sI = Math.max(outScale - 0.075, 0.2)
  const section = [
    [sO, -thickness],
    [sO, thickness],
    [sI, thickness],
    [sI, -thickness],
    [sO, -thickness],
  ]
  const rings = section.map(([s, y]) =>
    outline.map((v) => new THREE.Vector3(v.x * s, y, v.y * s)),
  )
  const g = geometryFromRings(rings, { capBottom: false, capTop: false })
  g.scale(widthMM, widthMM, widthMM)
  return g
}

/** Evenly spaced points along the (scaled) outline, with outward planar normals. */
export function outlineStations(shapeId, widthMM, count, growX = 1, growZ = 1) {
  const outline = gemOutline(shapeId)
  const n = outline.length
  const pts = outline.map(
    (v) => new THREE.Vector2(v.x * widthMM * growX, v.y * widthMM * growZ),
  )
  // cumulative arc length
  const seg = []
  let total = 0
  for (let i = 0; i < n; i++) {
    const a = pts[i]
    const b = pts[(i + 1) % n]
    total += a.distanceTo(b)
    seg.push(total)
  }
  const stations = []
  for (let k = 0; k < count; k++) {
    const target = (k / count) * total
    let i = 0
    while (seg[i] < target) i++
    const prev = i === 0 ? 0 : seg[i - 1]
    const t = (target - prev) / (seg[i] - prev || 1)
    const a = pts[i]
    const b = pts[(i + 1) % n]
    const x = a.x + (b.x - a.x) * t
    const z = a.y + (b.y - a.y) * t
    const tx = b.x - a.x
    const tz = b.y - a.y
    const len = Math.hypot(tx, tz) || 1
    // outward normal of a CCW outline = (tangentY, -tangentX)
    stations.push({ x, z, nx: tz / len, nz: -tx / len })
  }
  return stations
}

// ── Band ─────────────────────────────────────────────────────────────────────

const bandCache = new Map()

export function bandGeometry({ innerD, width, profile, finish }) {
  const key = `${innerD.toFixed(2)}:${width}:${profile}:${finish}`
  if (bandCache.has(key)) return bandCache.get(key)

  const t = bandThicknessMM(width)
  const R0 = innerD / 2
  const w2 = width / 2
  const pts = []

  if (profile === 'flat') {
    const r = Math.min(0.35, t * 0.3, w2 * 0.5)
    const corners = [
      [R0 + t - r, w2 - r, 0],
      [R0 + r, w2 - r, Math.PI / 2],
      [R0 + r, -w2 + r, Math.PI],
      [R0 + t - r, -w2 + r, Math.PI * 1.5],
    ]
    for (const [cx, cy, a0] of corners) {
      for (let i = 0; i <= 2; i++) {
        const a = a0 + (i / 2) * (Math.PI / 2)
        pts.push(new THREE.Vector2(cx + Math.cos(a) * r, cy + Math.sin(a) * r))
      }
    }
    pts.push(pts[0].clone())
  } else if (profile === 'knife') {
    pts.push(
      new THREE.Vector2(R0, -w2 * 0.96),
      new THREE.Vector2(R0 + t * 0.45, -w2 * 0.6),
      new THREE.Vector2(R0 + t, -w2 * 0.05),
      new THREE.Vector2(R0 + t, w2 * 0.05),
      new THREE.Vector2(R0 + t * 0.45, w2 * 0.6),
      new THREE.Vector2(R0, w2 * 0.96),
      new THREE.Vector2(R0, -w2 * 0.96),
    )
  } else {
    // comfort fit: elliptical cross-section
    const n = 22
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU
      pts.push(new THREE.Vector2(R0 + t / 2 + (Math.cos(a) * t) / 2, Math.sin(a) * w2))
    }
    pts.push(pts[0].clone())
  }

  let g = new THREE.LatheGeometry(pts, 128)
  if (profile !== 'comfort') {
    const flat = g.toNonIndexed()
    flat.computeVertexNormals()
    g.dispose()
    g = flat
  }
  if (finish === 'hammered') {
    g = g.index ? g.toNonIndexed() : g
    const p = g.attributes.position
    const nm = g.attributes.normal
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i)
      const y = p.getY(i)
      const z = p.getZ(i)
      const d =
        Math.sin(x * 4.1 + 1.7) * Math.sin(y * 5.3 + 0.4) * Math.sin(z * 4.7 + 2.9) * 0.05
      p.setXYZ(i, x + nm.getX(i) * d, y + nm.getY(i) * d, z + nm.getZ(i) * d)
    }
    p.needsUpdate = true
    g.computeVertexNormals()
  }
  g.rotateX(Math.PI / 2) // hole along Z, crown of the ring at +Y
  bandCache.set(key, g)
  return g
}

export { bandThicknessMM }
