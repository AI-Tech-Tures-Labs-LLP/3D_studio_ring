// scripts/smoke.mjs — pricing engine sanity checks. Run: npm run smoke
import { computePrice, estimateMetalGrams, FALLBACK_RATES } from '../src/data/pricing.js'

const base = {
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
}

let failures = 0
const check = (name, ok, detail = '') => {
  console.log(`${ok ? '✓' : '✗'} ${name}${detail ? `  (${detail})` : ''}`)
  if (!ok) failures++
}

const q = computePrice(base, FALLBACK_RATES)
check('total is positive and finite', Number.isFinite(q.total) && q.total > 0, `₹${Math.round(q.total)}`)
check(
  'breakdown sums to total',
  Math.abs(q.metalValue + q.centerValue + q.accentValue + q.making + q.gst - q.total) < 1,
)

const grams = estimateMetalGrams(base)
check('metal weight is plausible (1.5–15 g)', grams > 1.5 && grams < 15, `${grams.toFixed(2)} g`)

const lab = computePrice(
  { ...base, stone: { ...base.stone, origin: 'lab' } },
  FALLBACK_RATES,
)
check('lab-grown is cheaper than natural', lab.total < q.total, `${Math.round(lab.total)} < ${Math.round(q.total)}`)

const half = computePrice({ ...base, stone: { ...base.stone, carat: 0.5 } }, FALLBACK_RATES)
const two = computePrice({ ...base, stone: { ...base.stone, carat: 2.0 } }, FALLBACK_RATES)
check('price grows with carat', half.total < q.total && q.total < two.total)
check(
  'per-carat rate is non-linear (2 ct > 4× 0.5 ct centre)',
  two.centerValue > 4 * half.centerValue,
)

const halo = computePrice({ ...base, setting: 'halo' }, FALLBACK_RATES)
check('halo adds accent stones', halo.accentCount > 0 && halo.total > q.total, `${halo.accentCount} melee`)

const pt = computePrice(
  { ...base, metal: { kind: 'platinum', karat: 'pt950', color: 'platinum' } },
  FALLBACK_RATES,
)
check('platinum prices via its own rate', Number.isFinite(pt.metalValue) && pt.metalValue > 0)

const wide = estimateMetalGrams({ ...base, band: { ...base.band, width: 4 } })
check('wider band weighs more', wide > grams, `${wide.toFixed(2)} g > ${grams.toFixed(2)} g`)

console.log(failures ? `\n${failures} check(s) failed` : '\nAll pricing checks passed')
process.exit(failures ? 1 : 0)
