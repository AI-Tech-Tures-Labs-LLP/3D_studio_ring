// src/three/parts.jsx
// ────────────────────────────────────────────────────────────────────────────
// The metalwork and melee. Every component here is pure assembly: geometry
// comes from gems.js, counts and stone sizes come from the SAME
// accentStonePlan() the pricing engine uses, so what you see is what you pay.
//
// Frames:
//  • "head local" components (HeadGroup, Halo, HiddenHalo) assume the centre
//    stone's girdle is at the local origin (y = 0); Ring.jsx lifts the group.
//  • "ring frame" components (PaveStones, CathedralShoulders, SideStoneMounts)
//    work in world coordinates where the band axis is Z and the crown is +Y.
// ────────────────────────────────────────────────────────────────────────────

import React, { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { MOUNTS } from '../data/catalog.js'
import {
  bandGeometry,
  bezelGeometry,
  gemGeometry,
  haloCollarGeometry,
  outlineStations,
  stoneHalfExtents,
  stoneWidthMM,
} from './gems.js'

const UP = new THREE.Vector3(0, 1, 0)
const UNIT_CYL = new THREE.CylinderGeometry(1, 1, 1, 12)
const UNIT_SPHERE = new THREE.SphereGeometry(1, 16, 12)

// ── Band ─────────────────────────────────────────────────────────────────────

export function Band({ innerD, band, material }) {
  const geometry = useMemo(
    () => bandGeometry({ innerD, width: band.width, profile: band.profile, finish: band.finish }),
    [innerD, band.width, band.profile, band.finish],
  )
  return <mesh geometry={geometry} material={material} castShadow receiveShadow />
}

// ── Small helpers ────────────────────────────────────────────────────────────

/** Cylinder strut between two points, built from a shared unit cylinder. */
function Strut({ a, b, r, material }) {
  const { mid, quat, len } = useMemo(() => {
    const av = new THREE.Vector3(...a)
    const bv = new THREE.Vector3(...b)
    const dir = bv.clone().sub(av)
    const len = Math.max(dir.length(), 1e-4)
    const mid = av.clone().add(bv).multiplyScalar(0.5)
    const quat = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize())
    return { mid, quat, len }
  }, [a, b])
  return (
    <mesh
      geometry={UNIT_CYL}
      material={material}
      position={mid}
      quaternion={quat}
      scale={[r, len, r]}
      castShadow
    />
  )
}

/** Instanced melee stones. items: [{ pos: [x,y,z], quat?: THREE.Quaternion }] */
function MeleeInstances({ items, dia, material }) {
  const ref = useRef()
  const geometry = useMemo(() => gemGeometry('round', dia), [dia])
  useLayoutEffect(() => {
    if (!ref.current) return
    const m = new THREE.Matrix4()
    const p = new THREE.Vector3()
    const s = new THREE.Vector3(1, 1, 1)
    const idq = new THREE.Quaternion()
    items.forEach((it, i) => {
      p.set(it.pos[0], it.pos[1], it.pos[2])
      m.compose(p, it.quat || idq, s)
      ref.current.setMatrixAt(i, m)
    })
    ref.current.instanceMatrix.needsUpdate = true
  }, [items])
  if (!items.length) return null
  return (
    <instancedMesh
      key={`${dia.toFixed(2)}:${items.length}`}
      ref={ref}
      args={[geometry, material, items.length]}
      frustumCulled={false}
    />
  )
}

/** Pick the outline station closest to each target polar angle. */
function stationsAtAngles(shapeId, widthMM, targets) {
  const stations = outlineStations(shapeId, widthMM, 72)
  return targets.map((t) => {
    let best = stations[0]
    let bestD = Infinity
    for (const s of stations) {
      const a = Math.atan2(s.z, s.x)
      let d = Math.abs(a - t)
      if (d > Math.PI) d = 2 * Math.PI - d
      if (d < bestD) {
        bestD = d
        best = s
      }
    }
    return best
  })
}

// ── Prongs ───────────────────────────────────────────────────────────────────

function Prongs({ shapeId, widthMM, count, material, baseY }) {
  const { hx, hz } = stoneHalfExtents(shapeId, widthMM)
  const prongR = Math.min(0.5, Math.max(0.26, widthMM * 0.05))

  const targets = useMemo(() => {
    if (count === 4) {
      const c = Math.atan2(hz, hx)
      return [c, Math.PI - c, Math.PI + c, -c]
    }
    const s = Math.atan2(0.45 * hz, hx)
    return [Math.PI / 2, -Math.PI / 2, s, Math.PI - s, Math.PI + s, -s]
  }, [count, hx, hz])

  const picked = useMemo(
    () => stationsAtAngles(shapeId, widthMM, targets),
    [shapeId, widthMM, targets],
  )

  return (
    <group>
      {picked.map((s, i) => {
        const ox = s.nx * prongR * 0.55
        const oz = s.nz * prongR * 0.55
        const a = [s.x * 0.55, baseY, s.z * 0.55]
        const b = [s.x + ox, widthMM * 0.1, s.z + oz]
        const tip = [s.x + s.nx * prongR * 0.2, widthMM * 0.118, s.z + s.nz * prongR * 0.2]
        return (
          <group key={i}>
            <Strut a={a} b={b} r={prongR} material={material} />
            <mesh
              geometry={UNIT_SPHERE}
              material={material}
              position={tip}
              scale={prongR * 1.05}
              castShadow
            />
          </group>
        )
      })}
    </group>
  )
}

// ── Head (cup / rails / prongs, or full bezel) — head-local frame ────────────

export function HeadGroup({ shapeId, widthMM, mount, material }) {
  const W = widthMM

  const railHigh = useMemo(
    () => haloCollarGeometry(shapeId, W, 0.8, 0.045),
    [shapeId, W],
  )
  const railLow = useMemo(
    () => haloCollarGeometry(shapeId, W, 0.55, 0.04),
    [shapeId, W],
  )
  const bezel = useMemo(() => bezelGeometry(shapeId, W), [shapeId, W])

  if (mount === 'bezel') {
    return (
      <group>
        <mesh geometry={bezel} material={material} castShadow />
        {/* small cone closing the pavilion underneath */}
        <mesh
          geometry={UNIT_CYL}
          material={material}
          position={[0, -W * 0.41, 0]}
          scale={[W * 0.3, W * 0.18, W * 0.3]}
          castShadow
        />
      </group>
    )
  }

  const mountDef = MOUNTS[mount] || MOUNTS.p6
  const prongCount = mountDef.prongs === 4 ? 4 : 6
  const isBasket = !!mountDef.basket

  return (
    <group>
      <Prongs
        shapeId={shapeId}
        widthMM={W}
        count={prongCount}
        material={material}
        baseY={isBasket ? -W * 0.34 : -W * 0.4}
      />
      {isBasket ? (
        <>
          <mesh geometry={railHigh} material={material} position={[0, -W * 0.13, 0]} castShadow />
          <mesh geometry={railLow} material={material} position={[0, -W * 0.31, 0]} castShadow />
        </>
      ) : (
        <>
          <mesh geometry={railHigh} material={material} position={[0, -W * 0.16, 0]} castShadow />
          {/* cup cradling the pavilion */}
          <mesh
            geometry={UNIT_CYL}
            material={material}
            position={[0, -W * 0.37, 0]}
            scale={[W * 0.26, W * 0.2, W * 0.26]}
            castShadow
          />
        </>
      )}
    </group>
  )
}

// ── Halo — head-local frame ──────────────────────────────────────────────────

export function Halo({ shapeId, widthMM, planItem, meleeMaterial, metalMaterial }) {
  const W = widthMM
  const d = planItem.dia
  const count = planItem.count

  const items = useMemo(() => {
    const off = d / 2 + 0.4
    return outlineStations(shapeId, W, count).map((s) => ({
      pos: [s.x + s.nx * off, -d * 0.06, s.z + s.nz * off],
    }))
  }, [shapeId, W, count, d])

  const collar = useMemo(() => {
    const off = d / 2 + 0.4
    const outScale = 1 + (2 * off) / W
    return haloCollarGeometry(shapeId, W, outScale, (0.09 * d) / W)
  }, [shapeId, W, d])

  return (
    <group>
      <MeleeInstances items={items} dia={d} material={meleeMaterial} />
      <mesh geometry={collar} material={metalMaterial} position={[0, -d * 0.46, 0]} castShadow />
    </group>
  )
}

// ── Hidden halo — head-local frame ───────────────────────────────────────────

export function HiddenHalo({ widthMM, planItem, meleeMaterial, metalMaterial }) {
  const W = widthMM
  const d = planItem.dia
  const count = planItem.count
  const r = (W / 2) * 0.78
  const y = -W * 0.3

  const items = useMemo(() => {
    const out = []
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2
      const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a))
      const quat = new THREE.Quaternion().setFromUnitVectors(UP, dir)
      out.push({ pos: [dir.x * r, y, dir.z * r], quat })
    }
    return out
  }, [count, r, y])

  const torus = useMemo(() => {
    const g = new THREE.TorusGeometry(r, Math.min(0.26, d * 0.18), 10, 48)
    g.rotateX(Math.PI / 2)
    return g
  }, [r, d])

  return (
    <group>
      <MeleeInstances items={items} dia={d} material={meleeMaterial} />
      <mesh geometry={torus} material={metalMaterial} position={[0, y, 0]} castShadow />
    </group>
  )
}

// ── Pavé along the band — ring frame ─────────────────────────────────────────

export function PaveStones({ outerR, coverage, planItem, meleeMaterial }) {
  const d = planItem.dia
  const count = planItem.count

  const items = useMemo(() => {
    const perSide = Math.max(1, Math.floor(count / 2))
    const phiMin = 0.17 // keep clear of the head
    const phiMax = Math.max(phiMin + 0.08, Math.PI * coverage)
    const rad = outerR - d * 0.15
    const out = []
    for (const side of [1, -1]) {
      for (let i = 0; i < perSide; i++) {
        const t = perSide === 1 ? 0.5 : i / (perSide - 1)
        const phi = (phiMin + t * (phiMax - phiMin)) * side
        const dir = new THREE.Vector3(Math.sin(phi), Math.cos(phi), 0)
        const quat = new THREE.Quaternion().setFromUnitVectors(UP, dir)
        out.push({ pos: [dir.x * rad, dir.y * rad, 0], quat })
      }
    }
    return out
  }, [outerR, coverage, count, d])

  return <MeleeInstances items={items} dia={d} material={meleeMaterial} />
}

// ── Cathedral shoulders — ring frame ─────────────────────────────────────────

export function CathedralShoulders({ outerR, stoneY, widthMM, bandWidth, material }) {
  const geoms = useMemo(() => {
    const W = widthMM
    const r = Math.min(0.7, Math.max(0.4, bandWidth * 0.26))
    const make = (side) => {
      const phi0 = 0.62 // ~35°
      const p0 = new THREE.Vector3(Math.sin(phi0) * side * outerR, Math.cos(phi0) * outerR, 0)
      const p1 = new THREE.Vector3(
        Math.sin(0.3) * side * (outerR + 0.9),
        Math.cos(0.3) * outerR + (stoneY - outerR) * 0.35,
        0,
      )
      const p2 = new THREE.Vector3(side * W * 0.24, stoneY - W * 0.38, 0)
      const curve = new THREE.CatmullRomCurve3([p0, p1, p2])
      return new THREE.TubeGeometry(curve, 24, r, 8)
    }
    return [make(1), make(-1)]
  }, [outerR, stoneY, widthMM, bandWidth])

  return (
    <group>
      {geoms.map((g, i) => (
        <mesh key={i} geometry={g} material={material} castShadow />
      ))}
    </group>
  )
}

// ── Three-stone: layout + metal mounts — ring frame ──────────────────────────

/** Where the two side stones sit. Shared by mounts (here) and gems (Ring.jsx). */
export function sideStoneLayout(config, stoneY) {
  const { stone } = config
  const ratio = config.sideRatio ?? 0.3
  const sideCt = stone.carat * ratio
  const w = stoneWidthMM(stone.shape, sideCt)
  const center = stoneHalfExtents(stone.shape, stoneWidthMM(stone.shape, stone.carat))
  const side = stoneHalfExtents(stone.shape, w)
  const dx = center.hx + side.hx + 0.55
  const y = stoneY - w * 0.16 - dx * 0.055
  return [1, -1].map((s) => ({ x: dx * s, y, z: 0, tilt: -0.12 * s, w }))
}

export function SideStoneMounts({ layout, shapeId, material }) {
  return (
    <group>
      {layout.map((p, i) => (
        <group key={i} position={[p.x, p.y, p.z]} rotation={[0, 0, p.tilt]}>
          <Prongs shapeId={shapeId} widthMM={p.w} count={4} material={material} baseY={-p.w * 0.4} />
          <mesh
            geometry={UNIT_CYL}
            material={material}
            position={[0, -p.w * 0.36, 0]}
            scale={[p.w * 0.24, p.w * 0.18, p.w * 0.24]}
            castShadow
          />
        </group>
      ))}
    </group>
  )
}

// ── Error boundary: refraction shader → physical fallback ────────────────────

export class GemBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { failed: false }
  }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(err) {
    console.warn('Refraction material unavailable, using physical fallback:', err)
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
