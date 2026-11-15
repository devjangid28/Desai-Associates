import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const files = ['index-Dvt1c2aj.css_000.css', 'ReposeLifestyle-CyDo--Vq.css_001.css']
const outLines = []
for (const f of files) {
  const css = readFileSync(join(process.cwd(), 'qa', 'ref', 'life-scripts', f), 'utf8')
  // split rules but keep @media context
  const blocks = []
  let depth = 0
  let cur = ''
  let mediaChain = []
  for (let i = 0; i < css.length; i++) {
    cur += css[i]
    if (css.startsWith('@media', i)) {
      // find opening brace
      const br = cur.indexOf('{')
      // simple approach: track braces
    }
    if (css[i] === '{') depth++
    if (css[i] === '}') {
      depth--
      if (depth === 0) {
        blocks.push(cur)
        cur = ''
      }
    }
  }
  const hits = blocks.filter((b) => /rp-index|rp-clip|rp-eyebrow|rp-micro|rp-text-link|rp-photo|is-live|data-shown|data-active/.test(b))
  outLines.push(`\n########## ${f} — ${hits.length} matching rule blocks ##########`)
  for (const h of hits) {
    outLines.push('\n-----')
    outLines.push(h.trim().slice(0, 3000))
  }
}
writeFileSync(join(process.cwd(), 'qa', 'ref', 'life-css-extract.txt'), outLines.join('\n'), 'utf8')
console.log('written', outLines.length)
