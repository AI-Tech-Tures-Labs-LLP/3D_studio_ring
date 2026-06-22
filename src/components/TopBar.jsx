// src/components/TopBar.jsx
// Brand mark, the hallmark-stamp gold ticker, and the orders drawer button.

import React from 'react'
import { useStore } from '../store.js'
import { formatINR } from '../lib/format.js'

export default function TopBar() {
  const rates = useStore((s) => s.rates)
  const ratesStatus = useStore((s) => s.ratesStatus)
  const fetchRates = useStore((s) => s.fetchRates)
  // Orders drawer temporarily disabled — see the commented button below.
  // const orders = useStore((s) => s.orders)
  // const setOrdersOpen = useStore((s) => s.setOrdersOpen)

  const live = ratesStatus === 'live'
  const label =
    ratesStatus === 'loading'
      ? 'Fetching gold…'
      : `Gold 24K ${formatINR(rates.gold24kInrPerGram)}/g`

  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand-mark">◆</span>
        <span className="brand-name">RING&nbsp;STUDIO</span>
        <span className="brand-sub">Bespoke Atelier</span>
      </div>

      <div className="topbar-right">
        <button
          type="button"
          className={`hallmark ${live ? 'live' : 'stale'}`}
          onClick={fetchRates}
          title={
            live
              ? `Live spot via ${rates.source || 'market feed'} — tap to refresh`
              : 'Using fallback rate — tap to retry live fetch'
          }
        >
          <span className={`dot ${ratesStatus}`} />
          <span className="hallmark-text">{label}</span>
          <span className="refresh">↻</span>
        </button>

        {/* Orders drawer button — temporarily disabled (feature not wired up yet).
            Re-enable by uncommenting; logic in store.js / OrdersDrawer.jsx is intact.
        <button type="button" className="orders-btn" onClick={() => setOrdersOpen(true)}>
          Orders{orders.length ? ` (${orders.length})` : ''}
        </button>
        */}
      </div>
    </header>
  )
}
