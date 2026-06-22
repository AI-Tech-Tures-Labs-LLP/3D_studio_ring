// src/components/Panel.jsx
// The atelier panel — every decision about the ring, top to bottom in the
// order a jeweler would walk you through them.

import React from 'react'
import { useStore } from '../store.js'
import {
  CLARITIES,
  COLORS,
  FINISHES,
  METALS,
  MOUNTS,
  PRESETS,
  PROFILES,
  RING_SIZES,
  SETTINGS,
  SHAPES,
  usToIndian,
  usToInnerDiameterMM,
} from '../data/catalog.js'
import { stoneDimsMM } from '../lib/format.js'
import { Segmented, SelectRow, ShapeGlyph, SliderRow, Swatches } from './controls.jsx'
import EngravingFontPicker from './EngravingFontPicker.jsx'
import PriceCard from './PriceCard.jsx'

const opts = (obj) => Object.entries(obj).map(([id, v]) => ({ id, label: v.label }))

function Section({ title, children, note }) {
  return (
    <section className="panel-section">
      <h3 className="section-title">{title}</h3>
      {note && <p className="section-note">{note}</p>}
      {children}
    </section>
  )
}

export default function Panel() {
  const config = useStore((s) => s.config)
  const activePreset = useStore((s) => s.activePreset)
  const patch = useStore((s) => s.patch)
  const patchDeep = useStore((s) => s.patchDeep)
  const setSetting = useStore((s) => s.setSetting)
  const applyPreset = useStore((s) => s.applyPreset)

  const { setting, mount, metal, band, stone, ringSize, engraving, engravingFont } = config
  const dims = stoneDimsMM(stone)
  const isBezelSetting = setting === 'bezel'
  const metalDef = METALS[metal.kind]

  const switchMetalKind = (kind) => {
    if (kind === metal.kind) return
    if (kind === 'platinum') {
      patchDeep('metal', { kind, karat: 'pt950', color: 'platinum' })
    } else {
      patchDeep('metal', {
        kind,
        karat: '18k',
        color: metal.color in METALS.gold.colors ? metal.color : 'yellow',
      })
    }
  }

  return (
    <aside className="panel">
      <Section title="Begin with a preset">
        <div className="presets">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`preset-chip ${activePreset === p.id ? 'on' : ''}`}
              onClick={() => applyPreset(p.id)}
            >
              <span className="preset-name">{p.name}</span>
              <span className="preset-note">{p.note}</span>
            </button>
          ))}
        </div>
      </Section>

      <Section title="Setting">
        <div className="setting-grid">
          {Object.entries(SETTINGS).map(([id, s]) => (
            <button
              key={id}
              type="button"
              className={`setting-card ${setting === id ? 'on' : ''}`}
              onClick={() => setSetting(id)}
            >
              <span className="setting-name">{s.label}</span>
              <span className="setting-blurb">{s.blurb}</span>
            </button>
          ))}
        </div>
      </Section>

      <Section
        title="Mount"
        note={isBezelSetting ? 'A bezel setting comes with its own rim mount.' : undefined}
      >
        <Segmented
          options={opts(MOUNTS).filter((o) => (isBezelSetting ? o.id === 'bezel' : o.id !== 'bezel'))}
          value={mount}
          onChange={(id) => patch({ mount: id })}
          disabled={isBezelSetting}
        />
      </Section>

      <Section title="The diamond">
        <div className="shape-grid">
          {Object.entries(SHAPES).map(([id, s]) => (
            <button
              key={id}
              type="button"
              className={`shape-btn ${stone.shape === id ? 'on' : ''}`}
              onClick={() => patchDeep('stone', { shape: id })}
            >
              <ShapeGlyph shapeId={id} />
              <span>{s.label}</span>
            </button>
          ))}
        </div>

        <SliderRow
          label="Carat"
          value={stone.carat}
          min={0.3}
          max={4}
          step={0.05}
          onChange={(v) => patchDeep('stone', { carat: Math.round(v * 100) / 100 })}
          format={(v) => `${v.toFixed(2)} ct · ${dims.label}`}
        />

        <div className="two-col">
          <SelectRow
            label="Colour"
            value={stone.color}
            options={COLORS.map((c) => ({ id: c, label: c }))}
            onChange={(v) => patchDeep('stone', { color: v })}
          />
          <SelectRow
            label="Clarity"
            value={stone.clarity}
            options={CLARITIES.map((c) => ({ id: c, label: c }))}
            onChange={(v) => patchDeep('stone', { clarity: v })}
          />
        </div>

        <Segmented
          options={[
            { id: 'natural', label: 'Natural' },
            { id: 'lab', label: 'Lab-grown' },
          ]}
          value={stone.origin}
          onChange={(v) => patchDeep('stone', { origin: v })}
        />
        <p className="fineprint">
          Lab-grown diamonds are visually and chemically identical — at a fraction of the price.
        </p>

        {setting === 'halo' && (
          <SliderRow
            label="Halo presence"
            value={config.haloScale}
            min={0.8}
            max={1.4}
            step={0.05}
            onChange={(v) => patch({ haloScale: v })}
            format={(v) => `${v.toFixed(2)}×`}
          />
        )}

        {setting !== 'pave' && (
          <label className="toggle-row">
            <input
              type="checkbox"
              checked={config.paveBand}
              onChange={(e) => patch({ paveBand: e.target.checked })}
            />
            <span>Add pavé diamonds along the band</span>
          </label>
        )}

        {(setting === 'pave' || config.paveBand) && (
          <SliderRow
            label="Pavé coverage"
            value={config.paveCoverage}
            min={0.25}
            max={0.75}
            step={0.05}
            onChange={(v) => patch({ paveCoverage: v })}
            format={(v) => `${Math.round(v * 100)}% of band`}
          />
        )}

        {setting === 'threeStone' && (
          <SliderRow
            label="Side stone size"
            value={config.sideRatio}
            min={0.2}
            max={0.5}
            step={0.01}
            onChange={(v) => patch({ sideRatio: v })}
            format={(v) => `${Math.round(v * 100)}% of centre`}
          />
        )}
      </Section>

      <Section title="The metal">
        <Segmented
          options={opts(METALS)}
          value={metal.kind}
          onChange={switchMetalKind}
        />
        {metal.kind === 'gold' && (
          <Segmented
            options={Object.entries(metalDef.karats).map(([id, k]) => ({
              id,
              label: `${k.label} · ${k.stamp}`,
            }))}
            value={metal.karat}
            onChange={(v) => patchDeep('metal', { karat: v })}
          />
        )}
        <Swatches
          options={Object.entries(metalDef.colors).map(([id, c]) => ({ id, ...c }))}
          value={metal.color}
          onChange={(v) => patchDeep('metal', { color: v })}
        />
      </Section>

      <Section title="The band">
        <SliderRow
          label="Width"
          value={band.width}
          min={1.5}
          max={4}
          step={0.1}
          onChange={(v) => patchDeep('band', { width: Math.round(v * 10) / 10 })}
          format={(v) => `${v.toFixed(1)} mm`}
        />
        <Segmented
          options={opts(PROFILES)}
          value={band.profile}
          onChange={(v) => patchDeep('band', { profile: v })}
        />
        <Segmented
          options={opts(FINISHES)}
          value={band.finish}
          onChange={(v) => patchDeep('band', { finish: v })}
        />
      </Section>

      <Section title="Size">
        <SelectRow
          label="Ring size"
          value={String(ringSize)}
          options={RING_SIZES.map((s) => ({
            id: String(s),
            label: `US ${s} · Indian ${usToIndian(s)} · ${usToInnerDiameterMM(s).toFixed(1)} mm`,
          }))}
          onChange={(v) => patch({ ringSize: parseFloat(v) })}
        />
      </Section>

      <Section title="Engraving">
        <input
          type="text"
          className="engraving-input"
          maxLength={20}
          placeholder="Up to 20 characters…"
          value={engraving}
          onChange={(e) => patch({ engraving: e.target.value })}
        />
        <EngravingFontPicker
          value={engravingFont}
          onChange={(family) => patch({ engravingFont: family })}
        />
        {engraving.trim() && (
          <p className="engraving-preview">
            Inside the band ({engravingFont}):{' '}
            <em style={{ fontFamily: `"${engravingFont}", serif` }}>“{engraving}”</em>
          </p>
        )}
      </Section>

      <PriceCard />

      <p className="fineprint panel-foot">
        Estimates use live bullion rates with indicative diamond pricing and an approximate metal
        weight model. Final quotation follows design review with our atelier.
      </p>
    </aside>
  )
}
