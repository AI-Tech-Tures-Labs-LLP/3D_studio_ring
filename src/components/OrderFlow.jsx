// src/components/OrderFlow.jsx
// Three-step order modal: Review (snapshot + spec + price) → Details →
// Confirmation. Submits to Netlify Forms ("ring-orders") but always confirms
// locally with a reference, so the flow never dead-ends offline.

import React, { useMemo, useState } from 'react'
import { useStore } from '../store.js'
import { computePrice } from '../data/pricing.js'
import { describeSpec } from '../lib/spec.js'
import { formatINR, orderReference } from '../lib/format.js'
import { usToIndian } from '../data/catalog.js'

const encode = (data) =>
  Object.keys(data)
    .map((k) => encodeURIComponent(k) + '=' + encodeURIComponent(data[k] ?? ''))
    .join('&')

export default function OrderFlow() {
  const open = useStore((s) => s.orderOpen)
  const setOpen = useStore((s) => s.setOrderOpen)
  const config = useStore((s) => s.config)
  const rates = useStore((s) => s.rates)
  const snapshotFn = useStore((s) => s.snapshotFn)
  const addOrder = useStore((s) => s.addOrder)

  const [step, setStep] = useState('review') // review | details | done
  const [busy, setBusy] = useState(false)
  const [reference, setReference] = useState('')
  const [copied, setCopied] = useState(false)
  const [form, setForm] = useState({ name: '', phone: '', email: '', address: '', notes: '' })
  const [errors, setErrors] = useState({})

  const quote = useMemo(() => computePrice(config, rates), [config, rates])
  const spec = useMemo(() => describeSpec(config, quote), [config, quote])
  const snapshot = useMemo(() => (open ? snapshotFn?.() || null : null), [open, snapshotFn])

  if (!open) return null

  const close = () => {
    setOpen(false)
    setStep('review')
    setErrors({})
    setCopied(false)
  }

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'Please tell us your name.'
    if (!/^[+\d][\d\s-]{7,14}$/.test(form.phone.trim())) e.phone = 'A 10-digit phone number, please.'
    if (form.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) e.email = 'That email looks off.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const submit = async () => {
    if (!validate()) return
    setBusy(true)
    const ref = orderReference()
    const payload = {
      'form-name': 'ring-orders',
      reference: ref,
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      address: form.address.trim(),
      ringSize: `US ${config.ringSize} / Indian ${usToIndian(config.ringSize)}`,
      specification: spec,
      total: formatINR(quote.total),
      notes: form.notes.trim(),
    }
    try {
      await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: encode(payload),
      })
    } catch {
      // Offline or local dev — the order is still recorded locally below.
    }
    addOrder({
      reference: ref,
      at: new Date().toISOString(),
      name: payload.name,
      phone: payload.phone,
      total: quote.total,
      spec,
      snapshot,
    })
    setReference(ref)
    setBusy(false)
    setStep('done')
  }

  const copySpec = async () => {
    try {
      await navigator.clipboard.writeText(`Order ${reference}\n\n${spec}`)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      /* clipboard unavailable */
    }
  }

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label="Place order">
        <button type="button" className="modal-x" onClick={close} aria-label="Close">
          ×
        </button>

        {step === 'review' && (
          <>
            <h2 className="modal-title">Review your ring</h2>
            <div className="review-grid">
              {snapshot && <img className="review-img" src={snapshot} alt="Your configured ring" />}
              <pre className="review-spec">{spec}</pre>
            </div>
            <div className="review-total">
              <span>Estimated total</span>
              <strong>{formatINR(quote.total)}</strong>
            </div>
            <div className="modal-actions">
              <button type="button" className="ghost-btn" onClick={close}>
                Keep designing
              </button>
              <button type="button" className="order-btn" onClick={() => setStep('details')}>
                Continue
              </button>
            </div>
          </>
        )}

        {step === 'details' && (
          <>
            <h2 className="modal-title">Your details</h2>
            <div className="form-grid">
              <label>
                <span>Name *</span>
                <input value={form.name} onChange={set('name')} autoComplete="name" />
                {errors.name && <em className="err">{errors.name}</em>}
              </label>
              <label>
                <span>Phone *</span>
                <input
                  value={form.phone}
                  onChange={set('phone')}
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="+91…"
                />
                {errors.phone && <em className="err">{errors.phone}</em>}
              </label>
              <label>
                <span>Email</span>
                <input value={form.email} onChange={set('email')} inputMode="email" autoComplete="email" />
                {errors.email && <em className="err">{errors.email}</em>}
              </label>
              <label>
                <span>Delivery address</span>
                <textarea rows={2} value={form.address} onChange={set('address')} />
              </label>
              <label>
                <span>Notes for the atelier</span>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={set('notes')}
                  placeholder="Timeline, certification preference, anything else…"
                />
              </label>
            </div>
            <p className="fineprint">
              Confirming size US {config.ringSize} (Indian {usToIndian(config.ringSize)}). This places
              a request — our atelier will call to confirm before any payment.
            </p>
            <div className="modal-actions">
              <button type="button" className="ghost-btn" onClick={() => setStep('review')}>
                Back
              </button>
              <button type="button" className="order-btn" onClick={submit} disabled={busy}>
                {busy ? 'Placing…' : 'Place order request'}
              </button>
            </div>
          </>
        )}

        {step === 'done' && (
          <>
            <h2 className="modal-title">Request received</h2>
            <p className="confirm-ref">
              Reference <strong>{reference}</strong>
            </p>
            <p className="confirm-copy">
              Thank you, {form.name.split(' ')[0] || 'friend'}. Our atelier will reach you at{' '}
              {form.phone} within one working day to confirm the design and timeline.
            </p>
            <pre className="review-spec small">{spec}</pre>
            <div className="modal-actions">
              <button type="button" className="ghost-btn" onClick={copySpec}>
                {copied ? 'Copied ✓' : 'Copy specification'}
              </button>
              <button type="button" className="order-btn" onClick={close}>
                Done
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
