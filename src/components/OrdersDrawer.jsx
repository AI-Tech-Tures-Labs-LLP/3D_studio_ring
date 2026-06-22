// src/components/OrdersDrawer.jsx
// Slide-over listing order requests placed on this device.

import React from 'react'
import { useStore } from '../store.js'
import { formatINR, formatTime } from '../lib/format.js'

export default function OrdersDrawer() {
  const open = useStore((s) => s.ordersOpen)
  const setOpen = useStore((s) => s.setOrdersOpen)
  const orders = useStore((s) => s.orders)

  if (!open) return null

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
      <div className="drawer" role="dialog" aria-modal="true" aria-label="Your orders">
        <header className="drawer-head">
          <h2>Order requests</h2>
          <button type="button" className="modal-x" onClick={() => setOpen(false)} aria-label="Close">
            ×
          </button>
        </header>

        {orders.length === 0 ? (
          <p className="drawer-empty">
            Nothing yet. Configure a ring and place an order request — it will appear here.
          </p>
        ) : (
          <ul className="order-list">
            {orders.map((o) => (
              <li key={o.reference} className="order-item">
                {o.snapshot && <img src={o.snapshot} alt="" className="order-thumb" />}
                <div className="order-meta">
                  <div className="order-top">
                    <strong>{o.reference}</strong>
                    <span>{formatINR(o.total)}</span>
                  </div>
                  <div className="order-sub">
                    {o.name} · {formatTime(o.at)}
                  </div>
                  <details>
                    <summary>Specification</summary>
                    <pre className="review-spec small">{o.spec}</pre>
                  </details>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
