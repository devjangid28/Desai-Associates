import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const txt = readFileSync(join(process.cwd(), 'qa', 'ref', 'life-scripts', 'ReposeLifestyle-BY1s50md.js_004.js'), 'utf8')
const marks = [34058, 34074, 37035, 37076, 39940, 40060, 40120, 50600, 50680, 52400, 54640, 68400, 87640]
for (const idx of marks) {
  console.log(`\n===== @ ${idx} =====`)
  console.log(txt.slice(Math.max(0, idx - 700), idx + 1200))
}
