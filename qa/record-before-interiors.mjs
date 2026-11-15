// Baseline recorder: ScrollSection states at 20 positions BEFORE the interiors
// rebuild. Uses the existing pinned-range settle driver (scrollTo + lenis
// stop + wait on __SCROLL_P__ stability). Outputs qa/before-interiors.json.
//   node qa/record-before-interiors.mjs [--w=1920 --h=1080 --port=4173]
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { launchChrome, connectCDP, evalJS, setViewport, sleep } from './lib/cdp.mjs'

const argv = Object.fromEntries(process.argv.slice(2).map((a) => {
  const m = a.match(/^--([^=]+)=(.*)$/)
  return m ? [m[1], m[2]] : [a, true]
}))
const W = Number(argv.w || 1920)
const H = Number(argv.h || 1080)
const PORT = Number(argv.port || 4173)
const SRC = `http://127.0.0.1:${PORT}/?debug=1`
const OUT = 'C:\\Users\\DK\\Desktop\\interior design\\qa\\before-interiors.json'
const CDP = 9231
mkdirSync('C:\\Users\\DK\\Desktop\\interior design\\qa', { recursive: true })

const chrome = launchChrome(CDP, 'before-interiors', { w: W, h: H })
const { ws, send } = await connectCDP(CDP)
const sleepMs = (ms) => new Promise((r) => setTimeout(r, ms))

const READ = `
(() => {
  const R = (v) => Math.round(v * 100) / 100
  const rect = (el) => {
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { l: R(r.left), r: R(r.right), t: R(r.top), b: R(r.bottom), w: R(r.width), h: R(r.height) }
  }
  const mx = (el) => { if (!el) return null; const m = new DOMMatrix(getComputedStyle(el).transform); return { e: R(m.e), f: R(m.f), a: R(m.a), d: R(m.d) } }
  const track = document.querySelector('.mod-scroll__projects')
  const wrap = document.querySelector('.mod-scroll-wrap')
  const sc = document.querySelector('.mod-scroll')
  const items = Array.from(document.querySelectorAll('.mod-scroll__projects__item'))
  const last = document.querySelector('.mod-scroll__projects__item.last-item')
  const car = last ? last.querySelector('.last-item__carousel') : null
  const content = last ? last.querySelector('.last-item__content') : null
  const carItems = car ? Array.from(car.querySelectorAll('.last-item__carousel__item')) : []
  const interiors = document.querySelector('#interiors')
  const rWrap = wrap ? wrap.getBoundingClientRect() : null
  return JSON.stringify({
    sy: Math.round(window.scrollY),
    iw: window.innerWidth,
    ih: window.innerHeight,
    docH: document.documentElement.scrollHeight,
    docW: document.documentElement.scrollWidth,
    cliW: document.documentElement.clientWidth,
    wrapAbsTop: wrap && rWrap ? R(rWrap.top + window.scrollY) : null,
    wrapH: wrap ? wrap.offsetHeight : null,
    wrapRect: wrap ? rect(wrap) : null,
    trackX: track ? mx(track).e : null,
    panels: items.map((p) => ({ w: R(p.getBoundingClientRect().width), l: R(p.getBoundingClientRect().left) })),
    panelWvar: last ? last.style.getPropertyValue('--panel-w') : null,
    last: last ? rect(last) : null,
    carousel: car ? { ...rect(car), tf: mx(car) } : null,
    carItems: carItems.map((c) => ({ ...rect(c), tf: mx(c) })),
    content: content ? rect(content) : null,
    interiorsAbsTop: interiors ? R(interiors.getBoundingClientRect().top + window.scrollY) : null,
    interiorsRect: interiors ? rect(interiors) : null,
    spacer: (() => {
      const sp = document.querySelector('.rp-interiors .pin-spacer') || document.querySelector('#interiors .pin-spacer')
      return sp ? { ...rect(sp), padB: getComputedStyle(sp).paddingBottom, pos: getComputedStyle(sp).position } : null
    })(),
    stage: (() => {
      const sg = document.querySelector('.rp-interior-stage')
      return sg ? { ...rect(sg), pos: getComputedStyle(sg).position, tf: mx(sg) } : null
    })(),
  })
})()
`

async function readState() {
  for (let k = 0; k < 4; k++) {
    try { return JSON.parse(await evalJS(send, READ)) } catch { await sleepMs(200) }
  }
  return null
}

try {
  await send('Runtime.enable')
  await setViewport(send, W, H)
  await send('Page.navigate', { url: SRC })

  let ready = false
  for (let i = 0; i < 240 && !ready; i++) {
    ready = await evalJS(send, `(() => {
      const pre = document.querySelector('.preloader')
      const gone = !pre || getComputedStyle(pre).display === 'none'
      return gone && !!window.__M_FD__ && document.fonts.status === 'loaded' && !!document.querySelector('.mod-scroll-wrap')
    })()`).catch(() => false)
    if (!ready) await sleepMs(500)
  }
  if (!ready) throw new Error('not ready')

  const r0 = await evalJS(send, `(() => {
    const w = document.querySelector('.mod-scroll-wrap')
    const r = w.getBoundingClientRect()
    const top = r.top + window.scrollY
    return JSON.stringify({ start: top, end: top + (w.offsetHeight - window.innerHeight) })
  })()`)
  const rng = JSON.parse(r0)

  // stabilize layout: slow trip once through the range
  await evalJS(send, `(() => { const L = window.__lenis; if (L) L.stop(); window.scrollTo(0, ${Math.round(rng.end)}) })()`)
  await sleepMs(1500)
  await evalJS(send, `window.scrollTo(0, ${Math.round(rng.start)})`)
  await sleepMs(1500)
  await evalJS(send, `document.querySelectorAll('.mod-scroll img').forEach(i => { if (i.loading === 'lazy') i.loading = 'eager' })`).catch(() => {})
  await sleepMs(2500)

  const settleF = async (f) => {
    const y = Math.round(rng.start + f * (rng.end - rng.start))
    await evalJS(send, `(() => {
      const L = window.__lenis
      if (L) L.stop()
      window.scrollTo(0, ${y})
      document.scrollingElement.scrollTop = ${y}
      if (window.__ST__ && typeof window.__ST__.update === 'function') window.__ST__.update()
    })()`)
    for (let k = 0; k < 24; k++) {
      await sleepMs(100)
      const p = await evalJS(send, `(() => { const s = window.__SCROLL_P__(); return s ? s.p : null })()`).catch(() => null)
      if (p === null) continue
      if (k > 1 && Math.abs(p - f) < 0.004) break
    }
    await sleepMs(60)
  }

  const samples = []
  for (let i = 0; i < 20; i++) {
    const f = i / 19
    await settleF(f)
    const s = await readState()
    if (s) { s.f = f; samples.push(s) }
    console.log(`[baseline] f=${f.toFixed(3)} sy=${s ? s.sy : '?'} trackX=${s ? s.trackX : '?'}`)
  }

  writeFileSync(OUT, JSON.stringify({ viewport: { w: W, h: H }, port: PORT, range: rng, n: samples.length, samples }, null, 1))
  console.log('saved', OUT, samples.length, 'samples')
} finally {
  ws.close()
  chrome.kill()
}
