// src/three/envTexture.js
// ────────────────────────────────────────────────────────────────────────────
// A fully procedural "jeweler's studio" environment map. No HDR downloads,
// no network — a 1024×512 canvas wrapped as an equirectangular reflection
// map. This is what the metal mirrors and what the diamond refracts, so it
// has to be BRIGHT: big overhead diffuser, large softboxes, lit floor bounce.
// The dark-velvet mood comes from the page background, not from here.
// ────────────────────────────────────────────────────────────────────────────

import * as THREE from 'three'

let cached = null

export function createStudioEnv() {
  if (cached) return cached

  const W = 1024
  const H = 512
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')

  // Base: bright warm studio falling to a charcoal floor. Mostly mid-to-high
  // luminance so metalness-1 gold reads as gold, not as silhouette.
  const base = ctx.createLinearGradient(0, 0, 0, H)
  base.addColorStop(0.0, '#ddd6c6') // zenith — overhead diffuser glow
  base.addColorStop(0.2, '#b8af9d')
  base.addColorStop(0.45, '#8d8474')
  base.addColorStop(0.62, '#615a4d') // horizon
  base.addColorStop(0.85, '#3b352c')
  base.addColorStop(1.0, '#4a4338') // floor bounce card
  ctx.fillStyle = base
  ctx.fillRect(0, 0, W, H)

  // Giant overhead diffuser band — the single most important light for
  // upward-facing band surfaces.
  const dome = ctx.createLinearGradient(0, 0, 0, H * 0.3)
  dome.addColorStop(0, 'rgba(255,250,238,0.95)')
  dome.addColorStop(0.6, 'rgba(255,246,226,0.45)')
  dome.addColorStop(1, 'rgba(255,246,226,0)')
  ctx.fillStyle = dome
  ctx.fillRect(0, 0, W, H * 0.3)

  // Softbox painter: feathered glow with a hot rectangular core that gives
  // the metal those crisp window reflections.
  const softbox = (cx, cy, w, h, warmth, intensity, rotation = 0) => {
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(rotation)
    const grad = ctx.createRadialGradient(0, 0, Math.min(w, h) * 0.1, 0, 0, Math.max(w, h) * 0.85)
    const core = warmth
      ? `rgba(255, 246, 228, ${intensity})`
      : `rgba(238, 244, 255, ${intensity})`
    const mid = warmth
      ? `rgba(255, 240, 212, ${intensity * 0.5})`
      : `rgba(226, 236, 255, ${intensity * 0.5})`
    grad.addColorStop(0, core)
    grad.addColorStop(0.55, mid)
    grad.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = grad
    ctx.fillRect(-w, -h, w * 2, h * 2)
    ctx.fillStyle = warmth ? 'rgba(255,252,243,0.97)' : 'rgba(247,250,255,0.97)'
    ctx.beginPath()
    const rw = w * 0.45
    const rh = h * 0.45
    const r = Math.min(rw, rh) * 0.3
    ctx.moveTo(-rw + r, -rh)
    ctx.arcTo(rw, -rh, rw, rh, r)
    ctx.arcTo(rw, rh, -rw, rh, r)
    ctx.arcTo(-rw, rh, -rw, -rh, r)
    ctx.arcTo(-rw, -rh, rw, -rh, r)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }

  // Key softbox — large, warm, upper front
  softbox(W * 0.27, H * 0.32, 190, 110, true, 0.95, -0.06)
  // Fill — cooler, opposite side
  softbox(W * 0.76, H * 0.36, 150, 95, false, 0.65, 0.08)
  // Rim strip — long thin warm band high behind
  softbox(W * 0.55, H * 0.1, 260, 34, true, 0.8)
  // Back strip near the seam (wraps around)
  softbox(W * 0.02, H * 0.4, 60, 140, false, 0.4)
  // Warm bounce card low front
  softbox(W * 0.45, H * 0.84, 200, 52, true, 0.4)

  // Sparkle points — these become the fire in the brilliant facets.
  const sparkle = (cx, cy, rad, a) => {
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad)
    g.addColorStop(0, `rgba(255,255,255,${a})`)
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(cx, cy, rad, 0, Math.PI * 2)
    ctx.fill()
  }
  sparkle(W * 0.12, H * 0.42, 16, 0.95)
  sparkle(W * 0.64, H * 0.2, 12, 0.9)
  sparkle(W * 0.9, H * 0.52, 14, 0.8)
  sparkle(W * 0.38, H * 0.58, 10, 0.7)
  sparkle(W * 0.82, H * 0.14, 10, 0.85)

  const tex = new THREE.CanvasTexture(canvas)
  tex.mapping = THREE.EquirectangularReflectionMapping
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  cached = tex
  return tex
}
