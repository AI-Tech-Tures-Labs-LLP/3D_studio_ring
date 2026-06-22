// Inner-band engraving rendered as a CANVAS TEXTURE on a curved metal strip.
//
// Why canvas instead of 3D text: the browser's font engine draws the text to a 2D
// canvas, so the curated bundled fonts render reliably with no font-format issues.
// That canvas drives a bump + alpha map on a thin strip hugging the inner wall of
// the band, so only the letters show — as grooves engraved into the metal, lit by
// the same studio environment as the rest of the ring.

import React, { useEffect, useMemo, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { METALS } from '../data/catalog.js'
import { ensureEngravingFontsReady, isCuratedFont, DEFAULT_ENGRAVING_FONT } from '../lib/engravingFonts.js'

// ── Metal tones for the engraving strip ─────────────────────────────────────
function metalEngravingTones(metal) {
  const metalDef = METALS[metal?.kind]
  const swatch = metalDef?.colors?.[metal?.color] || Object.values(metalDef?.colors || {})[0]
  const base = new THREE.Color(swatch?.hexRich || swatch?.hex || '#d8d8d8')
  return base
}

const TEX_W = 2048
const TEX_H = 256

// Lay out text on a 2D context, flipped horizontally for the BackSide (inner
// wall) view so it reads the right way round. `draw(ctx, fontPx)` paints it.
function paint(ctx, { text, fontFamily, draw }) {
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, TEX_W, TEX_H)

  let fontPx = 150
  const setFont = (px) => (ctx.font = `400 ${px}px "${fontFamily}", serif`)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  setFont(fontPx)
  const maxTextW = TEX_W * 0.9
  const measured = ctx.measureText(text).width
  if (measured > maxTextW) {
    fontPx = Math.max(40, Math.floor(fontPx * (maxTextW / measured)))
    setFont(fontPx)
  }

  ctx.save()
  ctx.translate(TEX_W, 0)
  ctx.scale(-1, 1)
  draw(ctx, fontPx)
  ctx.restore()
}

// Redraw both maps INTO the existing canvases, then flag the textures for GPU
// re-upload. Reusing the same canvas/texture objects avoids any create/dispose
// churn (which was racing and leaving the strip blank on rapid font switches).
function redrawEngraving({ bumpCtx, bumpTex, alphaCtx, alphaTex, text, fontFamily }) {
  // BUMP: black field, light letters → recessed grooves via negative bumpScale.
  paint(bumpCtx, {
    text,
    fontFamily,
    draw: (ctx, fontPx) => {
      ctx.fillStyle = '#000000'
      ctx.fillRect(0, 0, TEX_W, TEX_H)
      ctx.fillStyle = '#9a9a9a'
      ctx.shadowColor = '#666'
      ctx.shadowBlur = 6
      ctx.fillText(text, TEX_W / 2, TEX_H / 2 + fontPx * 0.02)
      ctx.shadowBlur = 0
      ctx.fillStyle = '#ffffff'
      ctx.fillText(text, TEX_W / 2, TEX_H / 2 + fontPx * 0.02)
    },
  })
  bumpTex.needsUpdate = true

  // ALPHA: transparent everywhere except the letters → only the letters show.
  // NOTE: alphaMap samples the GREEN channel. Black field (g=0) = transparent,
  // white letters (g=255) = opaque. Bold stroke so even thin fonts read clearly.
  paint(alphaCtx, {
    text,
    fontFamily,
    draw: (ctx, fontPx) => {
      ctx.fillStyle = '#000000'
      ctx.fillRect(0, 0, TEX_W, TEX_H)
      ctx.fillStyle = '#ffffff'
      ctx.shadowColor = '#ffffff'
      ctx.shadowBlur = 2
      ctx.fillText(text, TEX_W / 2, TEX_H / 2 + fontPx * 0.02)
    },
  })
  alphaTex.needsUpdate = true
}

/**
 * InnerEngraving — a curved strip on the inner wall of the band (bottom, opposite
 * the crown) carrying the engraving as a canvas-textured metal surface.
 */
export function InnerEngraving({
  text,
  innerD,
  bandWidth = 2.2,
  metal,
  fontFamily: fontFamilyProp = DEFAULT_ENGRAVING_FONT,
}) {
  // Guard: only ever draw with a curated, bundled font so there is never a
  // silent system-font fallback. Anything unknown maps to the default.
  const fontFamily = isCuratedFont(fontFamilyProp) ? fontFamilyProp : DEFAULT_ENGRAVING_FONT
  const trimmed = (text || '').trim()
  const baseColor = useMemo(() => metalEngravingTones(metal), [metal?.kind, metal?.color])
  const invalidate = useThree((s) => s.invalidate)

  // ── Persistent canvases + textures, created ONCE. We redraw INTO them and set
  // needsUpdate, rather than creating/disposing texture objects per change — that
  // churn was racing and leaving the strip blank on rapid font switches. ───────
  const gfx = useRef(null)
  if (gfx.current === null && typeof document !== 'undefined') {
    const mk = (cs) => {
      const c = document.createElement('canvas')
      c.width = TEX_W
      c.height = TEX_H
      const tex = new THREE.CanvasTexture(c)
      tex.colorSpace = cs
      tex.anisotropy = 8
      return { ctx: c.getContext('2d'), tex }
    }
    const bump = mk(THREE.NoColorSpace)
    const alpha = mk(THREE.NoColorSpace)
    gfx.current = { bumpCtx: bump.ctx, bumpTex: bump.tex, alphaCtx: alpha.ctx, alphaTex: alpha.tex }
  }

  // Redraw whenever text or font changes. Fonts are bundled (local), so they're
  // effectively instant; we still draw once now and once after fonts.ready + a
  // frame, then invalidate() so R3F repaints even on a font-only change.
  useEffect(() => {
    if (!gfx.current || !trimmed) return
    let cancelled = false
    const draw = () => {
      if (cancelled) return
      redrawEngraving({ ...gfx.current, text: trimmed, fontFamily })
      invalidate() // request a frame so the updated CanvasTexture reaches the GPU
    }
    draw()
    ensureEngravingFontsReady().then(() => {
      if (cancelled) return
      requestAnimationFrame(() => requestAnimationFrame(draw))
    })
    return () => {
      cancelled = true
    }
  }, [trimmed, fontFamily, invalidate])

  // Dispose the persistent textures only when the component unmounts.
  useEffect(() => {
    const g = gfx.current
    return () => {
      g?.bumpTex?.dispose()
      g?.alphaTex?.dispose()
    }
  }, [])

  if (!trimmed || !gfx.current) return null

  // Colour of the engraved letters: the metal, darkened so grooves read as shadow.
  const grooveColor = baseColor.clone().multiplyScalar(0.55)

  // Geometry: a partial cylinder arc sitting EXACTLY on the inner wall. Because
  // the material is transparent except for the letters, the strip itself is
  // invisible — only the recessed letters show, so there is no extra "layer".
  const innerR = innerD / 2
  const radius = innerR + 0.005 // a hair proud of the wall to avoid z-fighting
  const height = bandWidth * 0.82 // along the ring axis (band width)
  const arc = Math.PI * 0.6 // span across the bottom of the band
  const segments = 192

  // Band hole runs along Z (band geometry is rotateX(+90°)); match it. After that
  // rotation a wall vertex at angle θ lands at world Y = −cos(θ), so θ = 0 is the
  // ring's BOTTOM. Centre the arc there with thetaStart = −arc/2.
  return (
    <mesh rotation={[Math.PI / 2, 0, 0]} renderOrder={3}>
      <cylinderGeometry
        args={[radius, radius, height, segments, 1, true, -arc / 2, arc]}
      />
      <meshStandardMaterial
        color={grooveColor}
        alphaMap={gfx.current.alphaTex}
        bumpMap={gfx.current.bumpTex}
        bumpScale={-3}
        transparent
        depthWrite={false}
        metalness={1.0}
        roughness={0.5}
        side={THREE.BackSide}
        envMapIntensity={1.1}
        polygonOffset
        polygonOffsetFactor={-4}
      />
    </mesh>
  )
}
