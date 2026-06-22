// src/lib/format.js
import { SHAPES } from '../data/catalog.js'

const inr0 = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

export const formatINR = (n) => inr0.format(Math.round(n))

export const formatGrams = (g) => `${g.toFixed(2)} g`

export function stoneDimsMM(stone) {
  const s = SHAPES[stone.shape]
  const w = s.w1ct * Math.cbrt(stone.carat)
  const l = w * s.ratio
  return { w, l, label: s.ratio === 1 ? `${w.toFixed(1)} mm` : `${l.toFixed(1)} × ${w.toFixed(1)} mm` }
}

export const formatTime = (iso) => {
  try {
    return new Date(iso).toLocaleString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      day: 'numeric',
      month: 'short',
    })
  } catch {
    return ''
  }
}

export const orderReference = () =>
  'RS-' + Date.now().toString(36).toUpperCase().slice(-6) + Math.floor(Math.random() * 90 + 10)
