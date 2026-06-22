// src/data/catalog.js
// Everything the configurator offers. Add/remove entries here and the UI,
// 3D scene and pricing engine all pick them up.

export const METALS = {
  gold: {
    label: 'Gold',
    karats: {
      '22k': { label: '22K', purity: 0.916, stamp: '916', density: 17.7 },
      '18k': { label: '18K', purity: 0.75, stamp: '750', density: 15.5 },
      '14k': { label: '14K', purity: 0.585, stamp: '585', density: 13.1 },
    },
    colors: {
      yellow: { label: 'Yellow', hex: '#e8b95e', hexRich: '#e2a93f', hexPale: '#eccb87' },
      rose: { label: 'Rose', hex: '#e2a183', hexRich: '#dd9572', hexPale: '#e8b69d' },
      white: { label: 'White', hex: '#eceee9', hexRich: '#e7eae6', hexPale: '#f0f1ee' },
    },
  },
  platinum: {
    label: 'Platinum',
    karats: { pt950: { label: 'Pt 950', purity: 0.95, stamp: 'PT950', density: 21.45 } },
    colors: { platinum: { label: 'Platinum', hex: '#e3e6e8', hexRich: '#e3e6e8', hexPale: '#e3e6e8' } },
  },
}

// width at 1.00 ct (mm), length:width ratio, depth as % of width, facet style
export const SHAPES = {
  round: { label: 'Round', w1ct: 6.45, ratio: 1.0, depthPct: 0.61, style: 'brilliant', priceMult: 1.0 },
  oval: { label: 'Oval', w1ct: 5.7, ratio: 1.36, depthPct: 0.62, style: 'brilliant', priceMult: 0.92 },
  princess: { label: 'Princess', w1ct: 5.55, ratio: 1.0, depthPct: 0.72, style: 'brilliant', priceMult: 0.85 },
  cushion: { label: 'Cushion', w1ct: 5.9, ratio: 1.08, depthPct: 0.66, style: 'brilliant', priceMult: 0.85 },
  emerald: { label: 'Emerald', w1ct: 5.0, ratio: 1.4, depthPct: 0.66, style: 'step', priceMult: 0.88 },
  pear: { label: 'Pear', w1ct: 5.3, ratio: 1.5, depthPct: 0.6, style: 'brilliant', priceMult: 0.9 },
  marquise: { label: 'Marquise', w1ct: 4.9, ratio: 2.0, depthPct: 0.6, style: 'brilliant', priceMult: 0.9 },
  radiant: { label: 'Radiant', w1ct: 5.4, ratio: 1.25, depthPct: 0.68, style: 'step', priceMult: 0.87 },
}

export const SETTINGS = {
  solitaire: { label: 'Solitaire', blurb: 'One stone, nothing to distract from it.' },
  halo: { label: 'Halo', blurb: 'A frame of melee that adds a full size of presence.' },
  hiddenHalo: { label: 'Hidden Halo', blurb: 'A secret ring of diamonds under the crown.' },
  pave: { label: 'Pavé', blurb: 'Diamonds set shoulder to shoulder along the band.' },
  threeStone: { label: 'Three Stone', blurb: 'Past, present, future — flanked side stones.' },
  cathedral: { label: 'Cathedral', blurb: 'Arched shoulders rise to carry the centre.' },
  bezel: { label: 'Bezel', blurb: 'A sleek metal rim, modern and secure.' },
}

export const MOUNTS = {
  p4: { label: '4 Prong', prongs: 4, basket: false },
  p6: { label: '6 Prong', prongs: 6, basket: false },
  basket: { label: 'Basket', prongs: 4, basket: true },
  bezel: { label: 'Bezel', prongs: 0, basket: false },
}

export const PROFILES = {
  comfort: { label: 'Comfort fit', areaFactor: 0.82 },
  flat: { label: 'Flat', areaFactor: 0.97 },
  knife: { label: 'Knife edge', areaFactor: 0.55 },
}

export const FINISHES = {
  polished: { label: 'High polish' },
  matte: { label: 'Matte' },
  hammered: { label: 'Hammered' },
}

export const COLORS = ['D', 'E', 'F', 'G', 'H', 'I', 'J']
export const CLARITIES = ['IF', 'VVS1', 'VVS2', 'VS1', 'VS2', 'SI1', 'SI2']

// US 4 – 10 in half sizes, with the closest Indian size shown alongside
export const RING_SIZES = []
for (let s = 4; s <= 10; s += 0.5) RING_SIZES.push(s)

export const usToIndian = (us) => Math.round(us * 2)
export const usToInnerDiameterMM = (us) => 11.54 + 0.826 * us

export const PRESETS = [
  {
    id: 'classic',
    name: 'The Classic',
    note: '1.00 ct round solitaire, 18K yellow',
    config: {
      setting: 'solitaire', mount: 'p6', paveBand: false,
      metal: { kind: 'gold', karat: '18k', color: 'yellow' },
      band: { width: 2.0, profile: 'comfort', finish: 'polished' },
      stone: { shape: 'round', carat: 1.0, color: 'G', clarity: 'VS2', origin: 'natural' },
    },
  },
  {
    id: 'royal',
    name: 'The Royal Halo',
    note: '1.20 ct oval halo, 18K white, pavé',
    config: {
      setting: 'halo', mount: 'p4', paveBand: true, paveCoverage: 0.5,
      metal: { kind: 'gold', karat: '18k', color: 'white' },
      band: { width: 1.8, profile: 'comfort', finish: 'polished' },
      stone: { shape: 'oval', carat: 1.2, color: 'F', clarity: 'VS1', origin: 'natural' },
    },
  },
  {
    id: 'trinity',
    name: 'The Trinity',
    note: '1.00 ct emerald three-stone, platinum',
    config: {
      setting: 'threeStone', mount: 'p4', paveBand: false, sideRatio: 0.33,
      metal: { kind: 'platinum', karat: 'pt950', color: 'platinum' },
      band: { width: 2.2, profile: 'flat', finish: 'polished' },
      stone: { shape: 'emerald', carat: 1.0, color: 'F', clarity: 'VVS2', origin: 'natural' },
    },
  },
  {
    id: 'vintage',
    name: 'The Vintage Rose',
    note: '0.90 ct cushion hidden halo, 14K rose',
    config: {
      setting: 'hiddenHalo', mount: 'p4', paveBand: true, paveCoverage: 0.42,
      metal: { kind: 'gold', karat: '14k', color: 'rose' },
      band: { width: 1.7, profile: 'comfort', finish: 'polished' },
      stone: { shape: 'cushion', carat: 0.9, color: 'H', clarity: 'VS2', origin: 'natural' },
    },
  },
  {
    id: 'modern',
    name: 'The Modernist',
    note: '0.75 ct round bezel, platinum, matte',
    config: {
      setting: 'bezel', mount: 'bezel', paveBand: false,
      metal: { kind: 'platinum', karat: 'pt950', color: 'platinum' },
      band: { width: 2.4, profile: 'flat', finish: 'matte' },
      stone: { shape: 'round', carat: 0.75, color: 'G', clarity: 'VS1', origin: 'lab' },
    },
  },
]

// Band wall thickness (mm) as a function of band width — shared by the 3D
// geometry and the metal-weight pricing model so they never drift apart.
export const bandThicknessMM = (w) => Math.min(2.0, Math.max(1.5, 1.35 + w * 0.16))
