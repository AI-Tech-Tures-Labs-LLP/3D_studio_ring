// src/store.js
import { create } from 'zustand'
import { FALLBACK_RATES } from './data/pricing.js'
import { PRESETS } from './data/catalog.js'
import { DEFAULT_ENGRAVING_FONT } from './lib/engravingFonts.js'

const ORDERS_KEY = 'ringstudio.orders.v1'
const RATE_KEY = 'ringstudio.lastRates.v1'

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

const DEFAULT_CONFIG = {
  setting: 'solitaire',
  mount: 'p6',
  paveBand: false,
  paveCoverage: 0.45,
  haloScale: 1,
  sideRatio: 0.3,
  metal: { kind: 'gold', karat: '18k', color: 'yellow' },
  band: { width: 2.0, profile: 'comfort', finish: 'polished' },
  stone: { shape: 'round', carat: 1.0, color: 'G', clarity: 'VS2', origin: 'natural' },
  ringSize: 7,
  engraving: '',
  engravingFont: DEFAULT_ENGRAVING_FONT,
}

export const useStore = create((set, get) => ({
  config: { ...DEFAULT_CONFIG },
  activePreset: 'classic',

  // ── configuration ────────────────────────────────────────────────────────
  patch: (partial) =>
    set((s) => ({ activePreset: null, config: { ...s.config, ...partial } })),
  patchDeep: (key, partial) =>
    set((s) => ({
      activePreset: null,
      config: { ...s.config, [key]: { ...s.config[key], ...partial } },
    })),
  applyPreset: (id) => {
    const p = PRESETS.find((x) => x.id === id)
    if (!p) return
    set((s) => ({
      activePreset: id,
      config: {
        ...s.config,
        ...structuredClone(p.config),
        // keep personal details across preset switches
        ringSize: s.config.ringSize,
        engraving: s.config.engraving,
        engravingFont: s.config.engravingFont,
      },
    }))
  },

  // Setting choice implies a sensible mount
  setSetting: (setting) => {
    const cur = get().config
    let mount = cur.mount
    if (setting === 'bezel') mount = 'bezel'
    else if (mount === 'bezel') mount = 'p4'
    set({ activePreset: null, config: { ...cur, setting, mount } })
  },

  // ── live rates ───────────────────────────────────────────────────────────
  rates: loadJSON(RATE_KEY, { ...FALLBACK_RATES, asOf: null, source: 'fallback', live: false }),
  ratesStatus: 'idle', // idle | loading | live | offline | manual
  fetchRates: async () => {
    set({ ratesStatus: 'loading' })
    try {
      const res = await fetch('/api/gold-price', { headers: { accept: 'application/json' } })
      const data = await res.json()
      if (!res.ok || !data.ok) throw new Error(data.error || 'rate fetch failed')
      const rates = {
        gold24kInrPerGram: data.gold24kInrPerGram,
        platinumInrPerGram: data.platinumInrPerGram,
        asOf: data.asOf,
        source: data.source,
        live: true,
      }
      localStorage.setItem(RATE_KEY, JSON.stringify(rates))
      set({ rates, ratesStatus: 'live' })
    } catch {
      // keep whatever we had (last-known or fallback), just mark it offline
      set((s) => ({ rates: { ...s.rates, live: false }, ratesStatus: 'offline' }))
    }
  },
  setManualGoldRate: (inrPerGram) => {
    const v = Number(inrPerGram)
    if (!Number.isFinite(v) || v <= 0) return
    set((s) => {
      const rates = {
        ...s.rates,
        gold24kInrPerGram: Math.round(v),
        asOf: new Date().toISOString(),
        source: 'manual',
        live: false,
      }
      localStorage.setItem(RATE_KEY, JSON.stringify(rates))
      return { rates, ratesStatus: 'manual' }
    })
  },

  // ── orders ───────────────────────────────────────────────────────────────
  orders: loadJSON(ORDERS_KEY, []),
  addOrder: (order) =>
    set((s) => {
      const orders = [order, ...s.orders].slice(0, 50)
      localStorage.setItem(ORDERS_KEY, JSON.stringify(orders))
      return { orders }
    }),

  // ── UI ───────────────────────────────────────────────────────────────────
  autoRotate: true,
  toggleAutoRotate: () => set((s) => ({ autoRotate: !s.autoRotate })),
  orderOpen: false,
  setOrderOpen: (v) => set({ orderOpen: v }),
  ordersOpen: false,
  setOrdersOpen: (v) => set({ ordersOpen: v }),
  snapshotFn: null,
  setSnapshotFn: (fn) => set({ snapshotFn: fn }),
}))
