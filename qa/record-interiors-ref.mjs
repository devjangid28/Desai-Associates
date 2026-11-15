// STEP 1: record the live reference (#interiors on reposeresidence.com).
// Real wheel events, sample every 2% of the pin range ±15%, full geometry/
// styles. Outputs qa/ref/interiors-<W>x<H>.json
//   node qa/record-interiors-ref.mjs --w=1920 --h=1080 [--step=2] [--only]
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { launchChrome, connectCDP, evalJS, setViewport, wheel, waitStable, sleep } from './lib/cdp.mjs'

const argv = Object.fromEntries(process.argv.slice(2).map((a) => {
  const m = a.match(/^--([^=]+)=(.*)$/)
  return m ? [m[1], m[2]] : [a, true]
}))
const W = Number(argv.w || 1920)
const H = Number(argv.h || 1080)
const STEP = Number(argv.step || 2)
const PORT = 9240 + (W % 100)
const URL = 'https://reposeresidence.com/'
const OUT_DIR = 'C:\\Users\\DK\\Desktop\\interior design\\qa\\ref'
const OUT = `${OUT_DIR}\\interiors-${W}x${H}.json`
mkdirSync(OUT_DIR, { recursive: true })

const chrome = launchChrome(PORT, `ref-interiors-${W}`, { w: W, h: H })
const { ws, send } = await connectCDP(PORT)

const READ = `
(() => {
  const R = (v) => Math.round(v * 100) / 100
  const rect = (el) => {
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { l: R(r.left), r: R(r.right), t: R(r.top), b: R(r.bottom), w: R(r.width), h: R(r.height) }
  }
  const mx = (el) => { if (!el) return null; const m = new DOMMatrix(getComputedStyle(el).transform); return { e: R(m.e), f: R(m.f), a: R(m.a), d: R(m.d) } }
  const cs = (el, props) => {
    if (!el) return null
    const c = getComputedStyle(el)
    const o = {}
    props.forEach((p) => { o[p] = c[p] })
    return o
  }
  const Q = (s) => document.querySelector('#interiors ' + s)
  const stage = Q('.rp-interior-stage')
  const spacer = document.querySelector('#interiors .pin-spacer') || document.querySelector('.rp-interiors .pin-spacer')
  const wide = Q('.rp-interior-wide')
  const h2 = Q('.rp-interior-stage h2')
  const h2em = h2 ? h2.querySelector('em') : null
  const tall = Q('.rp-interior-tall')
  const bedroom = Q('.rp-interior-bedroom')
  const caption = Q('.rp-interior-caption')
  const capSpan = caption ? caption.querySelector('span') : null
  const capP = caption ? caption.querySelector('p') : null
  const eyebrow = Q('.rp-eyebrow')
  const ebSpan = eyebrow ? eyebrow.querySelector('span') : null
  const ebI = eyebrow ? eyebrow.querySelector('i') : null
  const FONT = ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'textTransform', 'color', 'opacity', 'zIndex', 'background', 'backgroundColor', 'borderRadius', 'position', 'transform']
  const o = {}
  o.sy = Math.round(window.scrollY)
  o.iw = window.innerWidth
  o.ih = window.innerHeight
  o.docH = document.documentElement.scrollHeight
  o.docW = document.documentElement.scrollWidth
  o.cliW = document.documentElement.clientWidth
  o.spacer = spacer ? { ...rect(spacer), padB: cs(spacer, ['paddingBottom']).paddingBottom, pos: cs(spacer, ['position']).position } : null
  o.stage = stage ? { ...rect(stage), pos: cs(stage, ['position']).position, tf: mx(stage) } : null
  o.eyebrow = eyebrow ? { ...rect(eyebrow), tf: mx(eyebrow) } : null
  o.eyebrow_span = ebSpan ? rect(ebSpan) : null
  o.eyebrow_i = ebI ? { ...rect(ebI), w: R(ebI.getBoundingClientRect().width) } : null
  o.wide = wide ? { ...rect(wide), tf: mx(wide), imgTf: (() => { const i = wide.querySelector('img'); return i ? mx(i) : null })() } : null
  o.h2 = h2 ? { ...rect(h2), tf: mx(h2) } : null
  o.h2em = h2em ? rect(h2em) : null
  o.tall = tall ? { ...rect(tall), tf: mx(tall) } : null
  o.bedroom = bedroom ? { ...rect(bedroom), tf: mx(bedroom) } : null
  o.caption = caption ? { ...rect(caption), tf: mx(caption) } : null
  o.capSpan = capSpan ? rect(capSpan) : null
  o.capP = capP ? rect(capP) : null
  o.styles = {
    sectionBg: cs(document.querySelector('#interiors'), ['backgroundColor', 'color']),
    stageBg: cs(stage, ['backgroundColor']),
    eyebrow: cs(eyebrow, FONT),
    h2: cs(h2, FONT),
    h2em: cs(h2em, FONT),
    capSpan: cs(capSpan, FONT),
    capP: cs(capP, FONT),
    wide: cs(wide, FONT),
    tall: cs(tall, FONT),
    bedroom: cs(bedroom, FONT),
    caption: cs(caption, FONT),
  }
  return JSON.stringify(o)
})()
`

const readSample = async () => {
  for (let k = 0; k < 4; k++) {
    try { return JSON.parse(await evalJS(send, READ)) } catch { await sleep(250) }
  }
  return null
}

const stabilityKey = async () => {
  try {
    return await evalJS(send, `(() => {
      const stage = document.querySelector('.rp-interior-stage')
      const wide = document.querySelector('.rp-interior-wide')
      const m1 = stage ? new DOMMatrix(getComputedStyle(stage).transform) : null
      const m2 = wide ? new DOMMatrix(getComputedStyle(wide).transform) : null
      return [window.scrollY, m1 ? m1.f : -1, m2 ? m2.e : -1, m2 ? m2.f : -1].join('|')
    })()`)
  } catch { return null }
}

// drive with real wheel events until near targetY
async function driveTo(targetY) {
  const t0 = Date.now()
  for (let i = 0; i < 4000 && Date.now() - t0 < 120000; i++) {
    const sy = await evalJS(send, 'window.scrollY').catch(() => 0)
    const d = targetY - sy
    if (Math.abs(d) <= 2) return
    const delta = Math.max(-1200, Math.min(1200, d * 0.4))
    await wheel(send, delta)
    await sleep(30)
  }
}

async function settle() {
  await waitStable(async () => {
    const k1 = await stabilityKey()
    await sleep(120)
    const k2 = await stabilityKey()
    return k1 !== null && k1 === k2
  }, 400, 30000, 100)
  await sleep(120)
}

try {
  await send('Runtime.enable')
  await setViewport(send, W, H)
  await send('Page.navigate', { url: URL })

  let ready = false
  for (let i = 0; i < 180 && !ready; i++) {
    ready = await evalJS(send, `(() => {
      const sec = document.querySelector('#interiors .rp-interior-stage')
      if (!sec) return false
      const r = sec.getBoundingClientRect()
      return r.width > 50 && document.fonts.status === 'loaded'
    })()`).catch(() => false)
    if (!ready) await sleep(1000)
  }

  // The site mounts chapters lazily while you scroll the journey; wheel
  // down, clicking any "CONTINUE WITHOUT EXPLORING" gate button that
  // appears, until #interiors exists, then return to the top.
  if (!ready) {
    let mounted = false
    for (let i = 0; i < 1200 && !mounted; i++) {
      await wheel(send, 900)
      await sleep(35)
      if (i % 24 === 23) {
        const gate = await evalJS(send, `(() => {
          const b = document.querySelector('.fx-gate__skip')
          if (!b) return false
          const r = b.getBoundingClientRect()
          b.click()
          return true
        })()`).catch(() => false)
        if (gate) await sleep(800)
      }
      if (i % 40 === 39) {
        mounted = await evalJS(send, `(() => {
          const sec = document.querySelector('#interiors .rp-interior-stage')
          return !!sec && sec.getBoundingClientRect().width > 50
        })()`).catch(() => false)
      }
    }
    if (!mounted) throw new Error('reference section never mounted')
    // settle at the bottom, then wheel back to the top
    await sleep(1500)
    for (let i = 0; i < 800; i++) {
      const sy = await evalJS(send, 'window.scrollY').catch(() => 0)
      if (sy <= 0) break
      await wheel(send, -900)
      await sleep(30)
    }
    await sleep(1500)
  }
  await sleep(2500)

  // force-load section images / fonts
  await evalJS(send, `(() => {
    document.querySelectorAll('#interiors img').forEach(i => { i.loading = 'eager'; i.decoding = 'async' })
    const pics = Array.from(document.querySelectorAll('#interiors picture source'))
    pics.forEach(s => { const u = s.srcset.split(/\\s+/)[0]; if (u) { const im = new Image(); im.src = u } })
  })()`).catch(() => {})
  await sleep(3500)

  // measure pin geometry
  const pin = await evalJS(send, `(() => {
    const spacer = document.querySelector('#interiors .pin-spacer') || document.querySelector('.rp-interiors .pin-spacer')
    const stage = document.querySelector('#interiors .rp-interior-stage')
    if (!spacer || !stage) return null
    const sr = spacer.getBoundingClientRect()
    const top = sr.top + window.scrollY
    const dist = spacer.offsetHeight - stage.offsetHeight
    return JSON.stringify({ start: Math.round(top), dist: Math.round(dist), end: Math.round(top + dist), spacerH: spacer.offsetHeight, stageH: stage.offsetHeight })
  })()`)
  if (!pin) throw new Error('no spacer found')
  const P = JSON.parse(pin)
  console.log(`[${W}x${H}] pin`, JSON.stringify(P), 'innerH=', H, '1.5xH=', Math.round(H * 1.5))

  // sanity: verify stage is fixed inside range, not outside
  await driveTo(P.start - Math.round(P.dist * 0.2))
  await settle()
  const posBefore = await evalJS(send, `getComputedStyle(document.querySelector('.rp-interior-stage')).position`)
  await driveTo(P.start + Math.round(P.dist * 0.5))
  await settle()
  const posInside = await evalJS(send, `getComputedStyle(document.querySelector('.rp-interior-stage')).position`)
  console.log(`[${W}x${H}] stage pos before=${posBefore} inside=${posInside}`)

  const samples = []
  const total = 0.15 + 1 + 0.15
  const N = Math.round(total / (STEP / 100)) + 1
  for (let i = 0; i < N; i++) {
    const f = -0.15 + i * (STEP / 100)
    const target = P.start + f * P.dist
    if (target < -50 || target > P.end + P.dist) continue
    await driveTo(target)
    await settle()
    const s = await readSample()
    if (!s) continue
    s.f = f
    s.p = Math.min(Math.max((s.sy - P.start) / P.dist, 0), 1)
    samples.push(s)
    if (i % 5 === 0) console.log(`[${W}x${H}] f=${f.toFixed(2)} sy=${s.sy} p=${s.p.toFixed(3)} stageTf=${s.stage ? s.stage.tf.f : '?'}`)
  }

  // exact progress 0 / 1 samples
  const at = async (f) => {
    await driveTo(P.start + f * P.dist)
    await settle()
    return readSample()
  }
  const p0 = await at(0)
  const p1 = await at(1)

  // hover probe on the wide figure
  let hover = null
  try {
    const r = await evalJS(send, `(() => { const w = document.querySelector('.rp-interior-wide'); const r = w.getBoundingClientRect(); return JSON.stringify({ x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }) })()`)
    const { x, y } = JSON.parse(r)
    const before = await evalJS(send, `new DOMMatrix(getComputedStyle(document.querySelector('.rp-interior-wide')).transform).e`)
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y })
    await sleep(600)
    const after = await evalJS(send, `new DOMMatrix(getComputedStyle(document.querySelector('.rp-interior-wide')).transform).e`)
    hover = { before, after, moved: Math.abs(after - before) > 0.5 }
  } catch { hover = { error: true } }

  const out = { viewport: { w: W, h: H }, url: URL, pin: P, n: samples.length, samples, progress0: p0, progress1: p1, hover }
  writeFileSync(OUT, JSON.stringify(out, null, 1))
  console.log(`[${W}x${H}] saved ${OUT} (${samples.length} samples) hover=${JSON.stringify(hover)}`)
} finally {
  ws.close()
  chrome.kill()
}
