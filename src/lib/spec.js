// src/lib/spec.js
// Turns the live config + quote into the plain-text specification that goes
// into the order form, the confirmation screen, and the copy-to-clipboard.

import { METALS, MOUNTS, SETTINGS, SHAPES, usToIndian } from '../data/catalog.js'
import { GST_RATE } from '../data/pricing.js'
import { DEFAULT_ENGRAVING_FONT } from './engravingFonts.js'
import { formatGrams, formatINR, stoneDimsMM } from './format.js'

export function describeSpec(config, quote) {
  const { setting, mount, metal, band, stone, ringSize, engraving, engravingFont } = config
  const metalDef = METALS[metal.kind]
  const karat = metalDef.karats[metal.karat] || Object.values(metalDef.karats)[0]
  const colorName = (metalDef.colors[metal.color] || Object.values(metalDef.colors)[0]).label
  const dims = stoneDimsMM(stone)

  const lines = [
    `Setting        ${SETTINGS[setting]?.label || setting}`,
    `Mount          ${MOUNTS[mount]?.label || mount}`,
    `Centre stone   ${stone.carat.toFixed(2)} ct ${SHAPES[stone.shape]?.label || stone.shape} (${dims.label})`,
    `Quality        ${stone.color} colour · ${stone.clarity} clarity · ${
      stone.origin === 'lab' ? 'Lab-grown' : 'Natural'
    }`,
  ]

  if (quote?.accentLines?.length) {
    for (const a of quote.accentLines) {
      lines.push(
        `Accents        ${a.kind}: ${a.count} × ${
          a.dia ? `${a.dia.toFixed(1)} mm` : `${(a.carat || 0).toFixed(2)} ct`
        }`,
      )
    }
  }

  lines.push(
    `Metal          ${karat.label} ${colorName} (${karat.stamp})`,
    `Band           ${band.width.toFixed(1)} mm · ${band.profile} profile · ${band.finish} finish`,
    `Ring size      US ${ringSize} (Indian ${usToIndian(ringSize)})`,
  )

  if (engraving?.trim()) {
    lines.push(`Engraving      “${engraving.trim()}” · ${engravingFont || DEFAULT_ENGRAVING_FONT}`)
  }
  if (quote) {
    lines.push(
      `Est. metal     ${formatGrams(quote.grams)}`,
      `Estimate       ${formatINR(quote.total)} (incl. ${Math.round(GST_RATE * 100)}% GST)`,
    )
  }

  return lines.join('\n')
}
