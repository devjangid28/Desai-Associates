import { readFileSync } from 'node:fs'
import { join } from 'node:path'

for (const f of ['index-Dvt1c2aj.css_000.css', 'ReposeLifestyle-CyDo--Vq.css_001.css']) {
  const css = readFileSync(join(process.cwd(), 'qa', 'ref', 'life-scripts', f), 'utf8')
  console.log(`\n########## ${f} root vars ##########`)
  const m = css.match(/:root\s*\{[^}]*\}/g)
  console.log(m ? m.join('\n\n') : 'none')
}
