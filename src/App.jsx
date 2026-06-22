// src/App.jsx
// Shell: top bar, the velvet stage with its overlays, the atelier panel,
// modals, and the mobile bottom bar.

import React, { useEffect, useMemo } from 'react'
import { useStore } from './store.js'
import { computePrice } from './data/pricing.js'
import { METALS } from './data/catalog.js'
import { formatGrams, formatINR, stoneDimsMM } from './lib/format.js'
import Scene from './three/Scene.jsx'
import TopBar from './components/TopBar.jsx'
import Panel from './components/Panel.jsx'
import OrderFlow from './components/OrderFlow.jsx'
import OrdersDrawer from './components/OrdersDrawer.jsx'

export default function App() {
  const config = useStore((s) => s.config)
  const rates = useStore((s) => s.rates)
  const fetchRates = useStore((s) => s.fetchRates)
  const autoRotate = useStore((s) => s.autoRotate)
  const toggleAutoRotate = useStore((s) => s.toggleAutoRotate)
  const setOrderOpen = useStore((s) => s.setOrderOpen)

  useEffect(() => {
    fetchRates()
  }, [fetchRates])

  const quote = useMemo(() => computePrice(config, rates), [config, rates])
  const dims = stoneDimsMM(config.stone)
  const karat = METALS[config.metal.kind].karats[config.metal.karat]

  return (
    <div className="app">
      <TopBar />

      <main className="main">
        <div className="stage">
          <Scene />

          <div className="stage-chip">
            <span>{dims.label}</span>
            <span className="sep">·</span>
            <span>{formatGrams(quote.grams)}</span>
            <span className="sep">·</span>
            <span>{karat.stamp}</span>
          </div>

          <button
            type="button"
            className="rotate-toggle"
            onClick={toggleAutoRotate}
            title={autoRotate ? 'Pause rotation' : 'Resume rotation'}
          >
            {autoRotate ? '⏸' : '▶'} turn
          </button>
        </div>

        <Panel />
      </main>

      <div className="mobile-bar">
        <div className="mobile-total">
          <span>Estimate</span>
          <strong>{formatINR(quote.total)}</strong>
        </div>
        <button type="button" className="order-btn" onClick={() => setOrderOpen(true)}>
          Order
        </button>
      </div>

      <OrderFlow />
      <OrdersDrawer />
    </div>
  )
}
