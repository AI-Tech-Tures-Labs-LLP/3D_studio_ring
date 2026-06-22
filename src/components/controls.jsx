// src/components/controls.jsx
// Small, dependency-free control primitives shared across the panel.

import React, { useMemo } from 'react'
import { gemOutline } from '../three/gems.js'

export function Segmented({ options, value, onChange, disabled }) {
  return (
    <div className={`seg ${disabled ? 'seg-disabled' : ''}`} role="radiogroup">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          className={`seg-btn ${value === o.id ? 'on' : ''}`}
          onClick={() => !disabled && onChange(o.id)}
          disabled={disabled}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Swatches({ options, value, onChange }) {
  return (
    <div className="swatches">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          className={`swatch ${value === o.id ? 'on' : ''}`}
          title={o.label}
          aria-label={o.label}
          onClick={() => onChange(o.id)}
          style={{
            background: `radial-gradient(circle at 32% 30%, ${o.hexPale || o.hex}, ${o.hex} 55%, ${
              o.hexRich || o.hex
            })`,
          }}
        />
      ))}
    </div>
  )
}

export function SliderRow({ label, value, min, max, step, onChange, format }) {
  return (
    <label className="slider-row">
      <span className="slider-head">
        <span className="lbl">{label}</span>
        <span className="val">{format ? format(value) : value}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </label>
  )
}

export function SelectRow({ label, value, options, onChange, hint }) {
  return (
    <label className="select-row">
      <span className="lbl">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
      {hint && <span className="hint">{hint}</span>}
    </label>
  )
}

/** Tiny SVG silhouette of a gem outline — used in the shape picker. */
export function ShapeGlyph({ shapeId, size = 30 }) {
  const points = useMemo(() => {
    const o = gemOutline(shapeId)
    // outline spans roughly ±0.5 × ratio; normalise into the viewbox
    let maxR = 0
    for (const v of o) maxR = Math.max(maxR, Math.abs(v.x), Math.abs(v.y))
    const s = 13 / maxR
    return o.map((v) => `${(16 + v.x * s).toFixed(1)},${(16 - v.y * s).toFixed(1)}`).join(' ')
  }, [shapeId])
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <polygon points={points} className="glyph-poly" />
    </svg>
  )
}
