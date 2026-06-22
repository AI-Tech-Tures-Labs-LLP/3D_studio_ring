import * as THREE from 'three'
import {
  gemGeometry, bandGeometry, bezelGeometry, haloCollarGeometry,
  outlineStations, stoneWidthMM, stoneDepthMM, gemOutline,
} from '../src/three/gems.js'
import { SHAPES } from '../src/data/catalog.js'

let fail = 0
const ok = (name, cond, d='') => { console.log(`${cond?'✓':'✗'} ${name}${d?`  (${d})`:''}`); if(!cond) fail++ }

const noNaN = (g) => {
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++)
    if (!Number.isFinite(p.getX(i)) || !Number.isFinite(p.getY(i)) || !Number.isFinite(p.getZ(i))) return false
  return true
}

for (const id of Object.keys(SHAPES)) {
  const W = stoneWidthMM(id, 1.0)
  const g = gemGeometry(id, W)
  g.computeBoundingBox()
  const bb = g.boundingBox
  const w = bb.max.x - bb.min.x, l = bb.max.z - bb.min.z, d = bb.max.y - bb.min.y
  ok(`${id}: gem geometry valid`, noNaN(g) && g.attributes.position.count > 100,
     `${w.toFixed(2)}×${l.toFixed(2)}×${d.toFixed(2)}mm, ${g.attributes.position.count} verts`)
  ok(`${id}: width ≈ ${W.toFixed(2)}mm`, Math.abs(w - W) < 0.15)
  ok(`${id}: ratio ≈ ${SHAPES[id].ratio}`, Math.abs(l / w - SHAPES[id].ratio) < 0.12, (l/w).toFixed(2))
  ok(`${id}: depth plausible`, d > W * 0.5 && d < W * 0.8, `${(d/W).toFixed(2)}×W`)
  ok(`${id}: bezel valid`, noNaN(bezelGeometry(id, W)))
  ok(`${id}: collar valid`, noNaN(haloCollarGeometry(id, W, 1.4, 0.05)))
  const st = outlineStations(id, W, 16)
  ok(`${id}: stations sane`, st.length === 16 && st.every(s =>
    Number.isFinite(s.x) && Number.isFinite(s.z) && Math.abs(Math.hypot(s.nx, s.nz) - 1) < 1e-6))
  // outward normals: moving along +normal should increase distance from centroid
  const cx = st.reduce((a,s)=>a+s.x,0)/16, cz = st.reduce((a,s)=>a+s.z,0)/16
  ok(`${id}: normals point outward`, st.every(s =>
    Math.hypot(s.x + s.nx*0.1 - cx, s.z + s.nz*0.1 - cz) > Math.hypot(s.x - cx, s.z - cz)))
}

for (const profile of ['comfort', 'flat', 'knife'])
  for (const finish of ['polished', 'hammered']) {
    const g = bandGeometry({ innerD: 17.3, width: 2.0, profile, finish })
    g.computeBoundingBox()
    const bb = g.boundingBox
    ok(`band ${profile}/${finish}`, noNaN(g) && Math.abs(bb.max.z - 1.0) < 0.15 && bb.max.y > 8.5,
       `outerR=${bb.max.y.toFixed(2)}, halfWidth=${bb.max.z.toFixed(2)}`)
  }

console.log(fail ? `\n${fail} failed` : '\nAll geometry checks passed')
process.exit(fail ? 1 : 0)
