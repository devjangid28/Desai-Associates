import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const txt = readFileSync(join(process.cwd(), 'qa', 'ref', 'life-scripts', 'ReposeLifestyle-BY1s50md.js_004.js'), 'utf8')
const marks = [
  ['data-shown#0', 34324], ['data-shown#1', -1], ['rp-index-list', 39744], ['is-live', 39776],
  ['rp-index-row', 39807], ['rp-index-plate', 40034], ['rp-index-stage', 51537],
  ['rp-index-num', 52024], ['rp-index-name', 52106], ['rp-index-group', 52168],
  ['rp-index-note', 52241], ['rp-index-head', 39684], ['rp-index-foot', 39587],
  ['rp-eyebrow', 50529], ['rp-clip#0', 23226], ['rp-text-link', 3502], ['rp-micro', 52183],
  ['amenity', 6085], ['Twelve', 48514], ['rp-index#0', 39394],
]
for (const [label, idx] of marks) {
  if (idx < 0) {
    let p = 0; let n = 0
    while (p < txt.length && n < 6) {
      const i = txt.indexOf(label.split('#')[0], p)
      if (i < 0) break
      console.log(`\n===== ${label} occ ${n} @ ${i} =====`)
      console.log(txt.slice(Math.max(0, i - 300), i + 500))
      p = i + 1; n++
    }
    continue
  }
  console.log(`\n===== ${label} @ ${idx} =====`)
  console.log(txt.slice(Math.max(0, idx - 500), idx + 1200))
}
