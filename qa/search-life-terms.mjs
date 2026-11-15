import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const dir = join(process.cwd(), 'qa', 'ref', 'life-scripts')
const terms = ['rp-index', 'data-shown', 'is-live', 'rp-index-row', 'plate', 'rp-index-plate', 'rp-index-stage', 'rp-index-list', 'rp-index-num', 'rp-index-name', 'rp-index-group', 'rp-index-note', 'rp-index-head', 'rp-index-foot', 'rp-eyebrow', 'rp-clip', 'rp-text-link', 'rp-micro', 'amenity', 'Twelve', 'twelve']
for (const f of readdirSync(dir)) {
  const txt = readFileSync(join(dir, f), 'utf8')
  const rows = []
  for (const term of terms) {
    let idx = -1
    let count = 0
    let pos = 0
    while (pos < txt.length) {
      const i = txt.indexOf(term, pos)
      if (i < 0) break
      if (count === 0) idx = i
      count++
      pos = i + term.length
    }
    if (count > 0) rows.push(`${term}=${count}@${idx}`)
  }
  if (rows.length) console.log(f, '|', rows.join(' '))
}
