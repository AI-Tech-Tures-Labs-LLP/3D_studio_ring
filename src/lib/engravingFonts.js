// Curated engraving fonts, bundled locally via Fontsource. Every font here is
// guaranteed to load (no network, no woff2 fetch, no race) and to render Latin
// engraving text — so there is no silent fallback. Importing the CSS registers
// the @font-face; we just draw with the family name on a canvas.

import '@fontsource/cormorant-garamond/400.css'
import '@fontsource/eb-garamond/400.css'
import '@fontsource/playfair-display/400.css'
import '@fontsource/cinzel/400.css'
import '@fontsource/marcellus/400.css'
import '@fontsource/great-vibes/400.css'
import '@fontsource/dancing-script/400.css'
import '@fontsource/allura/400.css'
import '@fontsource/sacramento/400.css'
import '@fontsource/montserrat/400.css'
import '@fontsource/poppins/400.css'
import '@fontsource/tangerine/400.css'

// `family` must match the exact CSS font-family Fontsource registers.
// `group` is just for nice optgroup labels in the picker.
export const ENGRAVING_FONTS = [
  { family: 'Cormorant Garamond', label: 'Cormorant Garamond', group: 'Serif' },
  { family: 'EB Garamond', label: 'EB Garamond', group: 'Serif' },
  { family: 'Playfair Display', label: 'Playfair Display', group: 'Serif' },
  { family: 'Marcellus', label: 'Marcellus', group: 'Serif' },
  { family: 'Cinzel', label: 'Cinzel', group: 'Display' },
  { family: 'Great Vibes', label: 'Great Vibes', group: 'Script' },
  { family: 'Dancing Script', label: 'Dancing Script', group: 'Script' },
  { family: 'Allura', label: 'Allura', group: 'Script' },
  { family: 'Sacramento', label: 'Sacramento', group: 'Script' },
  { family: 'Tangerine', label: 'Tangerine', group: 'Script' },
  { family: 'Montserrat', label: 'Montserrat', group: 'Sans' },
  { family: 'Poppins', label: 'Poppins', group: 'Sans' },
]

export const DEFAULT_ENGRAVING_FONT = 'Cormorant Garamond'

const FAMILIES = new Set(ENGRAVING_FONTS.map((f) => f.family))
export const isCuratedFont = (family) => FAMILIES.has(family)

/**
 * Wait until the bundled fonts are ready to draw on a canvas. They are local, so
 * this resolves quickly; we still await document.fonts.ready to be safe.
 */
export async function ensureEngravingFontsReady() {
  try {
    await Promise.all(
      ENGRAVING_FONTS.map((f) => document.fonts.load(`400 48px "${f.family}"`)),
    )
    await document.fonts.ready
  } catch {
    /* fonts are bundled; failure here is non-fatal */
  }
}
