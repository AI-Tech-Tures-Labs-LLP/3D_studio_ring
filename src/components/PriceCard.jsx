// src/components/PriceCard.jsx
// The jeweler's estimate slip — live breakdown with dotted leaders, the
// hallmark rate chip with manual override, and the order button.

import React, { useMemo, useState } from 'react'
import { useStore } from '../store.js'
import { computePrice } from '../data/pricing.js'
import { formatGrams, formatINR } from '../lib/format.js'

function Row({ label, sub, value, strong }) {
  return (
    <div className={`slip-row ${strong ? 'strong' : ''}`}>
      <span className="slip-label">
        {label}
        {sub && <span className="slip-sub">{sub}</span>}
      </span>
      <span className="slip-leader" aria-hidden="true" />
      <span className="slip-value">{value}</span>
    </div>
  )
}

export default function PriceCard() {
  const config = useStore((s) => s.config)
  const rates = useStore((s) => s.rates)
  const ratesStatus = useStore((s) => s.ratesStatus)
  const fetchRates = useStore((s) => s.fetchRates)
  const setManualGoldRate = useStore((s) => s.setManualGoldRate)
  const setOrderOpen = useStore((s) => s.setOrderOpen)

  const [editingRate, setEditingRate] = useState(false)
  const [rateDraft, setRateDraft] = useState('')

  const quote = useMemo(() => computePrice(config, rates), [config, rates])
  const isPlatinum = config.metal.kind === 'platinum'

  const sourceLabel =
    ratesStatus === 'loading'
      ? 'fetching…'
      : rates.source === 'manual'
        ? 'manual rate'
        : rates.live
          ? `live · ${rates.source || 'spot'}`
          : 'last known / fallback'

  const commitRate = () => {
    setManualGoldRate(rateDraft)
    setEditingRate(false)
  }

  return (
    <section className="slip" aria-label="Price estimate">
      <header className="slip-head">
        <span className="slip-title">Estimate</span>
        <span className="slip-no">№ live</span>
      </header>

      <div className="slip-rate">
        <span className={`dot ${ratesStatus}`} />
        {editingRate ? (
          <span className="rate-edit">
            ₹
            <input
              type="number"
              min="1"
              autoFocus
              value={rateDraft}
              onChange={(e) => setRateDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && commitRate()}
            />
            /g 24K
            <button type="button" onClick={commitRate}>
              Set
            </button>
            <button type="button" className="ghost" onClick={() => setEditingRate(false)}>
              Cancel
            </button>
          </span>
        ) : (
          <>
            <span className="rate-text">
              {isPlatinum
                ? `Pt950 ${formatINR(rates.platinumInrPerGram)}/g`
                : `Gold 24K ${formatINR(rates.gold24kInrPerGram)}/g`}
              <span className="rate-src"> · {sourceLabel}</span>
            </span>
            <button type="button" className="rate-btn" onClick={fetchRates} title="Refresh live rate">
              ↻
            </button>
            {!isPlatinum && (
              <button
                type="button"
                className="rate-btn"
                title="Enter rate manually"
                onClick={() => {
                  setRateDraft(String(rates.gold24kInrPerGram))
                  setEditingRate(true)
                }}
              >
                ✎
              </button>
            )}
          </>
        )}
      </div>

      <details className="slip-details" open>
        <summary>Breakdown</summary>
        <Row
          label="Metal"
          sub={`${formatGrams(quote.grams)} × ${formatINR(quote.ratePerGram)}/g`}
          value={formatINR(quote.metalValue)}
        />
        <Row
          label="Centre stone"
          sub={`${config.stone.carat.toFixed(2)} ct × ${formatINR(quote.perCt)}/ct`}
          value={formatINR(quote.centerValue)}
        />
        {quote.accentLines.map((a, i) => (
          <Row
            key={i}
            label={a.kind}
            sub={`${a.count} stones · ${a.ct.toFixed(2)} ct`}
            value={formatINR(a.value)}
          />
        ))}
        <Row label="Making & setting" value={formatINR(quote.making)} />
        <Row label="GST 3%" value={formatINR(quote.gst)} />
      </details>

      <Row label="Total" value={formatINR(quote.total)} strong />

      <button type="button" className="order-btn" onClick={() => setOrderOpen(true)}>
        Place order request
      </button>
    </section>
  )
}
