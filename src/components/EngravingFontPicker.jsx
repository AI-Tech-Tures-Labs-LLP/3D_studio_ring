// Engraving font picker — a simple dropdown of curated, bundled fonts. Every
// option is guaranteed to render (local Fontsource fonts), so what you pick is
// exactly what appears on the ring. No network, no fallback surprises.

import React, { useMemo } from 'react'
import { ENGRAVING_FONTS } from '../lib/engravingFonts.js'

export default function EngravingFontPicker({ value, onChange }) {
  // Group fonts for tidy <optgroup>s.
  const groups = useMemo(() => {
    const m = new Map()
    for (const f of ENGRAVING_FONTS) {
      if (!m.has(f.group)) m.set(f.group, [])
      m.get(f.group).push(f)
    }
    return [...m.entries()]
  }, [])

  const current = ENGRAVING_FONTS.find((f) => f.family === value)

  return (
    <div className="engraving-font-picker">
      <span className="lbl">Font</span>
      <select
        className="engraving-font-select"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{ fontFamily: `"${value}", serif` }}
      >
        {groups.map(([group, fonts]) => (
          <optgroup key={group} label={group}>
            {fonts.map((f) => (
              <option key={f.family} value={f.family} style={{ fontFamily: `"${f.family}", serif` }}>
                {f.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      {current && (
        <span className="hint" style={{ fontFamily: `"${current.family}", serif` }}>
          Preview: The quick brown fox
        </span>
      )}
    </div>
  )
}
