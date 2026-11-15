import { launchChrome, connectCDP, evalJS, sleep } from './lib/cdp.mjs'
import { writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

const PORT = 9334
const OUT = join(process.cwd(), 'qa', 'ref', 'life-scripts')
mkdirSync(OUT, { recursive: true })
const chrome = launchChrome(PORT, 'life-scripts', { w: 1920, h: 1080 })
try {
  const { send } = await connectCDP(PORT, 45000)
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Page.navigate', { url: 'https://reposeresidence.com/' })
  await sleep(10000)
  const resources = await evalJS(send, String.raw`performance.getEntriesByType('resource').map(e => e.name).filter(n => /\.js(\?|$)/.test(n))`, true)
  console.log('JS resources:', (resources || []).length)
  const fetched = await evalJS(send, `(async () => {
    const out = []
    const urls = ${JSON.stringify(resources || [])}
    for (const u of urls) {
      try {
        const r = await fetch(u)
        const t = await r.text()
        out.push({ url: u, text: t, len: t.length })
      } catch (e) { out.push({ url: u, text: '', len: 0, err: String(e) }) }
    }
    return out
  })()`, true)
  let i = 0
  for (const s of fetched || []) {
    if (!s.len || !s.text) { console.log('SKIP', s.url, s.len, s.err || ''); continue }
    const name = (s.url.split('/').pop().split('?')[0] || 'script') + '_' + String(i++).padStart(3, '0') + '.js'
    writeFileSync(join(OUT, name), s.text)
    console.log('SAVED', name, s.len)
  }
} finally {
  chrome.kill()
}
