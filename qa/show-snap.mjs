import { readFileSync } from 'node:fs'
const rows = JSON.parse(readFileSync('qa/portrait-out/series-run2.json', 'utf8'))
for (const p of [0, 0.03, 0.12, 0.21, 0.3, 0.42, 0.5, 0.57, 0.64, 0.9, 0.97]) {
  const r = rows.find((x) => Math.abs(x.p - p) < 1e-6)
  if (!r) continue
  const s = r.snap
  const cam = s.cam
  console.log('p', p, 'cam', [cam.x, cam.y, cam.z].map(v=>v.toFixed(1)).join(','), 'cutY', s.cutY.toFixed(2), 'roofOp', s.roofOpacity.toFixed(2), 'roofLift', s.roofLiftT.toFixed(2), 'glass', s.glassAmt.toFixed(2), 'fov', s.fov.toFixed(1))
}
