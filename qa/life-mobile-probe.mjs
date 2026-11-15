import { launchChrome, connectCDP, evalJS, wheel, sleep } from './lib/cdp.mjs'
import { writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

const URL = 'file:///C:/Users/DK/Desktop/interior%20design/qa/ref/life-harness.html'
const PORT = 9343
const W = 390, H = 844
const OUT_DIR = join(process.cwd(), 'qa', 'ref')
mkdirSync(OUT_DIR, { recursive: true })
const chrome = launchChrome(PORT, 'life-mobile', { w: W, h: H })
try {
  const { send } = await connectCDP(PORT, 45000)
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: true, screenWidth: W, screenHeight: H })
  await send('Page.navigate', { url: URL })
  await sleep(3500)
  const read = () => evalJS(send, `(() => {
    const R = (v) => Math.round(v * 100) / 100
    const rect = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { l: R(r.left), r: R(r.right), t: R(r.top), b: R(r.bottom), w: R(r.width), h: R(r.height) } }
    const cs = (el, props) => { if (!el) return null; const c = getComputedStyle(el); const o = {}; props.forEach(p => o[p] = c[p]); return o }
    const q = (s) => document.querySelector('#life ' + s)
    const rows = [...document.querySelectorAll('#life .rp-index-row')]
    const plates = [...document.querySelectorAll('#life .rp-index-plate')]
    return {
      sy: Math.round(scrollY), iw: innerWidth, ih: innerHeight, docH: document.documentElement.scrollHeight,
      section: rect(document.querySelector('#life')),
      head: rect(q('.rp-index-head')),
      stage: { ...rect(q('.rp-index-stage')), styles: cs(q('.rp-index-stage'), ['position', 'top', 'aspectRatio', 'zIndex', 'maxHeight']) },
      list: rect(q('.rp-index-list')),
      foot: rect(q('.rp-index-foot')),
      title: rect(q('.rp-index-title')),
      lead: rect(q('.rp-index-lead')),
      row0: { ...rect(rows[0]), styles: cs(rows[0], ['gridTemplateColumns', 'opacity', 'paddingTop']) },
      row0num: rect(rows[0].querySelector('.rp-index-num')),
      row0name: rect(rows[0].querySelector('.rp-index-name')),
      row0group: rect(rows[0].querySelector('.rp-index-group')),
      row0note: rect(rows[0].querySelector('.rp-index-note')),
      row11: rect(rows[11]),
      shown: plates.map((p, i) => p.hasAttribute('data-shown') ? i : null).filter(v => v !== null),
      active: rows.map((r, i) => r.hasAttribute('data-active') ? i : null).filter(v => v !== null),
    }
  })()`, true)
  // scroll through list using touch-like drags
  for (let i = 0; i < 40 && read().sy < 2600; i++) {
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 195, y: 700 }] })
    await sleep(40)
    await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 195, y: 200 }] })
    await sleep(40)
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await sleep(260)
  }
  const after = await read()
  console.log(JSON.stringify(after, null, 1))
  const shot = await send('Page.captureScreenshot', { format: 'png' })
  writeFileSync(join(OUT_DIR, 'collection-390x844.png'), Buffer.from(shot.data, 'base64'))
  console.log('saved collection-390x844.png')
} finally {
  chrome.kill()
}
