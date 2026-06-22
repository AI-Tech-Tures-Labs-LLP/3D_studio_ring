// src/data/pricing.js
// ────────────────────────────────────────────────────────────────────────────
// THE NUMBERS LIVE HERE. Every figure below is a sensible placeholder for the
// Indian retail market — calibrate against your own supplier rates before
// going live. The engine itself (computePrice) should not need changes.
// ────────────────────────────────────────────────────────────────────────────

import { METALS, SHAPES, PROFILES, usToInnerDiameterMM, bandThicknessMM } from './catalog.js'

// Fallback metal rates (INR / gram) used when the live fetch is unavailable.
// The UI lets the buyer/staff edit the live rate manually too.
export const FALLBACK_RATES = {
  gold24kInrPerGram: 10500,
  platinumInrPerGram: 3600,
}

// Natural diamond, round, G colour / VS2 clarity — INR per carat by size band.
// Price-per-carat steps up at the classic thresholds.
const NATURAL_PER_CARAT = [
  { min: 0.0, perCt: 95000 },
  { min: 0.3, perCt: 115000 },
  { min: 0.5, perCt: 185000 },
  { min: 0.7, perCt: 260000 },
  { min: 0.9, perCt: 520000 },
  { min: 1.2, perCt: 600000 },
  { min: 1.5, perCt: 760000 },
  { min: 2.0, perCt: 1050000 },
  { min: 3.0, perCt: 1450000 },
]

// Lab-grown trades at a steep discount to natural.
const LAB_FACTOR = 0.12

const COLOR_MULT = { D: 1.35, E: 1.25, F: 1.15, G: 1.0, H: 0.9, I: 0.78, J: 0.68 }
const CLARITY_MULT = { IF: 1.45, VVS1: 1.3, VVS2: 1.2, VS1: 1.08, VS2: 1.0, SI1: 0.85, SI2: 0.72 }

// Small accent stones (halo / pavé / hidden halo), flat INR per carat.
const MELEE_PER_CT = { natural: 42000, lab: 9000 }

// Labour
export const MAKING_PCT_OF_METAL = 0.14 // goldsmithing, as % of metal value
const SETTING_CHARGE_CENTER = 1200 // per centre stone
const SETTING_CHARGE_SIDE = 600 // per side stone
const SETTING_CHARGE_MELEE = 90 // per accent stone

export const GST_RATE = 0.03

// Approximate carat weight of a small round melee by diameter (mm)
export const meleeCaratByDiameter = (d) => 0.0061 * d ** 3

// ── Geometry-driven metal weight model ──────────────────────────────────────
export function estimateMetalGrams(config) {
  const { band, metal, setting, mount, stone, paveBand } = config
  const profile = PROFILES[band.profile] || PROFILES.comfort
  const thickness = bandThicknessMM(band.width)
  const innerD = usToInnerDiameterMM(config.ringSize)

  // Band: cross-section area × mean circumference
  const area = profile.areaFactor * band.width * thickness // mm²
  const meanCirc = Math.PI * (innerD + thickness) // mm
  let volume = area * meanCirc // mm³

  // Cathedral shoulders add metal
  if (setting === 'cathedral') volume *= 1.18

  // Head / setting metal, scaled by stone size
  const shape = SHAPES[stone.shape]
  const stoneW = shape.w1ct * Math.cbrt(stone.carat)
  const sizeScale = stoneW / 6.45
  let headVol = 0
  if (mount === 'bezel') headVol = 95 * sizeScale
  else headVol = (mount === 'p6' ? 52 : 42) * sizeScale + (mount === 'basket' ? 18 * sizeScale : 0)
  if (setting === 'halo') headVol += 55 * sizeScale
  if (setting === 'hiddenHalo') headVol += 30 * sizeScale
  if (setting === 'threeStone') headVol += 70 * sizeScale
  if (paveBand || setting === 'pave') headVol += 26 // bead work along the band
  volume += headVol

  const karat = METALS[metal.kind].karats[metal.karat]
  const grams = (volume / 1000) * karat.density // mm³ → cm³ → g
  return Math.round(grams * 100) / 100
}

// ── Diamond pricing ─────────────────────────────────────────────────────────
export function centerStonePerCarat(stone) {
  let band = NATURAL_PER_CARAT[0].perCt
  for (const b of NATURAL_PER_CARAT) if (stone.carat >= b.min) band = b.perCt
  const shape = SHAPES[stone.shape]
  let perCt = band * shape.priceMult * (COLOR_MULT[stone.color] ?? 1) * (CLARITY_MULT[stone.clarity] ?? 1)
  if (stone.origin === 'lab') perCt *= LAB_FACTOR
  return perCt
}

// ── Accent stone counting (mirrors what the 3D scene draws) ────────────────
export function accentStonePlan(config) {
  const { setting, paveBand, stone } = config
  const shape = SHAPES[stone.shape]
  const W = shape.w1ct * Math.cbrt(stone.carat)
  const L = W * shape.ratio
  const plan = []

  if (setting === 'halo') {
    const haloScale = config.haloScale ?? 1
    const d = 1.5 * haloScale
    const perimeter = Math.PI * ((W + L) / 2 + d + 0.6)
    const count = Math.max(10, Math.floor(perimeter / (d * 1.18)))
    plan.push({ kind: 'Halo', count, dia: d })
  }
  if (setting === 'hiddenHalo') {
    const d = 1.3
    const count = Math.max(8, Math.floor((Math.PI * W * 0.85) / (d * 1.2)))
    plan.push({ kind: 'Hidden halo', count, dia: d })
  }
  if (setting === 'pave' || paveBand) {
    const coverage = config.paveCoverage ?? 0.45
    const innerD = usToInnerDiameterMM(config.ringSize)
    const arc = Math.PI * (innerD + 3.4) * coverage
    const d = 1.4
    const count = Math.max(6, Math.floor(arc / (d * 1.3)))
    plan.push({ kind: 'Pavé', count, dia: d })
  }
  if (setting === 'threeStone') {
    const ratio = config.sideRatio ?? 0.3
    plan.push({ kind: 'Side stones', count: 2, carat: stone.carat * ratio, isSide: true })
  }
  return plan
}

// ── The whole bill ──────────────────────────────────────────────────────────
export function computePrice(config, rates) {
  const { stone, metal } = config
  const karat = METALS[metal.kind].karats[metal.karat]

  const grams = estimateMetalGrams(config)
  const ratePerGram =
    metal.kind === 'platinum'
      ? rates.platinumInrPerGram
      : rates.gold24kInrPerGram * karat.purity
  const metalValue = grams * ratePerGram

  // Centre stone
  const perCt = centerStonePerCarat(stone)
  const centerValue = perCt * stone.carat

  // Accents
  const plan = accentStonePlan(config)
  let accentValue = 0
  let accentCt = 0
  let accentCount = 0
  let sideSettingCharges = 0
  const accentLines = plan.map((p) => {
    let ct, value
    if (p.isSide) {
      ct = p.carat * p.count
      const sideStone = { ...stone, carat: p.carat }
      value = centerStonePerCarat(sideStone) * p.carat * p.count
      sideSettingCharges += SETTING_CHARGE_SIDE * p.count
    } else {
      ct = meleeCaratByDiameter(p.dia) * p.count
      value = ct * MELEE_PER_CT[stone.origin]
      sideSettingCharges += SETTING_CHARGE_MELEE * p.count
    }
    accentValue += value
    accentCt += ct
    accentCount += p.count
    return { ...p, ct, value }
  })

  const making = metalValue * MAKING_PCT_OF_METAL + SETTING_CHARGE_CENTER + sideSettingCharges
  const subtotal = metalValue + centerValue + accentValue + making
  const gst = subtotal * GST_RATE
  const total = subtotal + gst

  return {
    grams,
    ratePerGram,
    metalValue,
    perCt,
    centerValue,
    accentLines,
    accentValue,
    accentCt,
    accentCount,
    making,
    subtotal,
    gst,
    total,
  }
}
