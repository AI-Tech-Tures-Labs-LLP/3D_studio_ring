// src/three/Ring.jsx
// ────────────────────────────────────────────────────────────────────────────
// The ring itself. Reads the live config from the store, derives the layout
// (band radius, head height, stone position), builds shared materials, and
// composes the parts. The centre stone — and side stones, when present — use
// drei's MeshRefractionMaterial for true dispersion, wrapped in an error
// boundary that falls back to physical glass if the shader can't compile.
// ────────────────────────────────────────────────────────────────────────────

import React, { useMemo } from 'react'
import { MeshRefractionMaterial } from '@react-three/drei'
import { useStore } from '../store.js'
import { usToInnerDiameterMM } from '../data/catalog.js'
import { accentStonePlan } from '../data/pricing.js'
import { bandThicknessMM, gemGeometry, stoneWidthMM } from './gems.js'
import {
  diamondTint,
  makeMeleeMaterial,
  makeMetalMaterial,
  makePhysicalDiamond,
} from './materials.js'
import { InnerEngraving } from './Engraving.jsx'
import {
  Band,
  CathedralShoulders,
  GemBoundary,
  Halo,
  HiddenHalo,
  HeadGroup,
  PaveStones,
  SideStoneMounts,
  sideStoneLayout,
} from './parts.jsx'

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v))
}

export default function Ring({ envMap }) {
  const config = useStore((s) => s.config)
  const { setting, mount, metal, band, stone, ringSize, engraving, engravingFont } = config

  // ── Layout ────────────────────────────────────────────────────────────────
  const innerD = usToInnerDiameterMM(ringSize)
  const t = bandThicknessMM(band.width)
  const outerR = innerD / 2 + t
  const W = stoneWidthMM(stone.shape, stone.carat)

  const isBezel = setting === 'bezel' || mount === 'bezel'
  const headLift = isBezel
    ? clamp(0.15 * W + 0.8, 1.2, 2.4)
    : clamp(0.36 * W, 1.6, 3.2)
  const stoneY = outerR + headLift

  // ── Shared materials ──────────────────────────────────────────────────────
  const metalMat = useMemo(
    () => makeMetalMaterial(metal, band.finish, envMap),
    [metal.kind, metal.karat, metal.color, band.finish, envMap],
  )
  const meleeMat = useMemo(() => makeMeleeMaterial(envMap), [envMap])
  const tint = useMemo(() => diamondTint(stone.color), [stone.color])
  const physicalCenter = useMemo(
    () => makePhysicalDiamond(stone.color, W, envMap),
    [stone.color, W, envMap],
  )

  // ── Gems ──────────────────────────────────────────────────────────────────
  const centerGeo = useMemo(() => gemGeometry(stone.shape, W), [stone.shape, W])
  const plan = useMemo(() => accentStonePlan(config), [config])
  const haloItem = plan.find((p) => p.kind === 'Halo')
  const hiddenItem = plan.find((p) => p.kind === 'Hidden halo')
  const paveItem = plan.find((p) => p.kind === 'Pavé')
  const sideItem = plan.find((p) => p.isSide)

  const sideLayout = useMemo(
    () => (sideItem ? sideStoneLayout(config, stoneY) : []),
    [sideItem, config, stoneY],
  )
  const sideGeos = useMemo(
    () => sideLayout.map((p) => gemGeometry(stone.shape, p.w)),
    [sideLayout, stone.shape],
  )

  const refractionProps = {
    envMap,
    bounces: 2,
    ior: 2.42,
    fresnel: 0.7,
    aberrationStrength: 0.03,
    color: tint,
    fastChroma: true,
    toneMapped: false,
  }

  const gemsRefractive = (
    <group>
      <mesh geometry={centerGeo} position={[0, stoneY, 0]} castShadow>
        <MeshRefractionMaterial {...refractionProps} />
      </mesh>
      {sideLayout.map((p, i) => (
        <mesh
          key={i}
          geometry={sideGeos[i]}
          position={[p.x, p.y, p.z]}
          rotation={[0, 0, p.tilt]}
          castShadow
        >
          <MeshRefractionMaterial {...refractionProps} />
        </mesh>
      ))}
    </group>
  )

  const gemsPhysical = (
    <group>
      <mesh geometry={centerGeo} position={[0, stoneY, 0]} material={physicalCenter} castShadow />
      {sideLayout.map((p, i) => (
        <mesh
          key={i}
          geometry={sideGeos[i]}
          position={[p.x, p.y, p.z]}
          rotation={[0, 0, p.tilt]}
          material={physicalCenter}
          castShadow
        />
      ))}
    </group>
  )

  // ── Assembly ──────────────────────────────────────────────────────────────
  return (
    <group>
      <Band innerD={innerD} band={band} material={metalMat} />
      <InnerEngraving
        text={engraving}
        innerD={innerD}
        bandWidth={band.width}
        metal={metal}
        fontFamily={engravingFont}
      />

      <group position={[0, stoneY, 0]}>
        <HeadGroup
          shapeId={stone.shape}
          widthMM={W}
          mount={isBezel ? 'bezel' : mount}
          material={metalMat}
        />
        {haloItem && (
          <Halo
            shapeId={stone.shape}
            widthMM={W}
            planItem={haloItem}
            meleeMaterial={meleeMat}
            metalMaterial={metalMat}
          />
        )}
        {hiddenItem && (
          <HiddenHalo
            widthMM={W}
            planItem={hiddenItem}
            meleeMaterial={meleeMat}
            metalMaterial={metalMat}
          />
        )}
      </group>

      {paveItem && (
        <PaveStones
          outerR={outerR}
          coverage={config.paveCoverage ?? 0.45}
          planItem={paveItem}
          meleeMaterial={meleeMat}
        />
      )}

      {setting === 'cathedral' && (
        <CathedralShoulders
          outerR={outerR}
          stoneY={stoneY}
          widthMM={W}
          bandWidth={band.width}
          material={metalMat}
        />
      )}

      {sideItem && (
        <SideStoneMounts layout={sideLayout} shapeId={stone.shape} material={metalMat} />
      )}

      <GemBoundary fallback={gemsPhysical}>{gemsRefractive}</GemBoundary>
    </group>
  )
}
