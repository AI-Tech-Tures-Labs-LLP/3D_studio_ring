// netlify/functions/gold-price.mjs
// Returns live precious-metal rates in INR per gram, ready for the pricing engine.
//
// Sources (no API keys required):
//   1. gold-api.com        -> XAU / XPT spot in USD per troy ounce
//   2. open.er-api.com     -> USD -> INR exchange rate
//
// Optional overrides via Netlify environment variables:
//   GOLD_INR_PER_GRAM_24K  -> hard override (number), skips all fetching
//   INDIA_PREMIUM          -> multiplier applied to international spot to
//                             approximate Indian landed price (import duty,
//                             local premium). Default 1.06.

const TROY_OUNCE_GRAMS = 31.1034768

// In-memory cache survives warm invocations (~10 min freshness)
let cache = { at: 0, payload: null }
const CACHE_MS = 10 * 60 * 1000

async function fetchJson(url, timeoutMs = 6000) {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { accept: 'application/json' } })
    if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`)
    return await res.json()
  } finally {
    clearTimeout(t)
  }
}

export default async function handler() {
  const headers = {
    'content-type': 'application/json',
    'access-control-allow-origin': '*',
    'cache-control': 'public, max-age=120, s-maxage=600',
  }

  const override = Number(process.env.GOLD_INR_PER_GRAM_24K)
  if (Number.isFinite(override) && override > 0) {
    return new Response(
      JSON.stringify({
        ok: true,
        source: 'env-override',
        asOf: new Date().toISOString(),
        gold24kInrPerGram: override,
        platinumInrPerGram: Math.round(override * 0.34),
      }),
      { headers },
    )
  }

  if (cache.payload && Date.now() - cache.at < CACHE_MS) {
    return new Response(JSON.stringify(cache.payload), { headers })
  }

  const premium = Number(process.env.INDIA_PREMIUM) || 1.06

  try {
    const [xau, fx] = await Promise.all([
      fetchJson('https://api.gold-api.com/price/XAU'),
      fetchJson('https://open.er-api.com/v6/latest/USD'),
    ])

    const xauUsdPerOz = Number(xau?.price)
    const usdInr = Number(fx?.rates?.INR)
    if (!Number.isFinite(xauUsdPerOz) || !Number.isFinite(usdInr)) {
      throw new Error('Malformed upstream response')
    }

    // Platinum is best-effort; fall back to a typical Pt/Au ratio if unavailable.
    let xptUsdPerOz = null
    try {
      const xpt = await fetchJson('https://api.gold-api.com/price/XPT')
      xptUsdPerOz = Number(xpt?.price) || null
    } catch {
      xptUsdPerOz = null
    }

    const goldInrPerGram = (xauUsdPerOz / TROY_OUNCE_GRAMS) * usdInr * premium
    const platinumInrPerGram = xptUsdPerOz
      ? (xptUsdPerOz / TROY_OUNCE_GRAMS) * usdInr * premium
      : goldInrPerGram * 0.34

    const payload = {
      ok: true,
      source: 'gold-api.com + open.er-api.com',
      asOf: new Date().toISOString(),
      xauUsdPerOz: Math.round(xauUsdPerOz * 100) / 100,
      usdInr: Math.round(usdInr * 100) / 100,
      indiaPremium: premium,
      gold24kInrPerGram: Math.round(goldInrPerGram),
      platinumInrPerGram: Math.round(platinumInrPerGram),
    }

    cache = { at: Date.now(), payload }
    return new Response(JSON.stringify(payload), { headers })
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: String(err?.message || err) }),
      { status: 502, headers },
    )
  }
}
