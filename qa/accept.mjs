// Acceptance harness for the pinned horizontal scroll section (T1-T6).
// Usage: node qa/accept.mjs  (spawns headless Chrome itself)
import { spawn } from 'node:child_process'
import { writeFileSync, mkdirSync } from 'node:fs'
import { decodePNG } from './png.js'

const PORT = 9222
const SRC = 'http://127.0.0.1:5173/?debug=1'
const OUT = 'C:\\Users\\DK\\Desktop\\interior design\\qa\\accept'
mkdirSync(OUT, { recursive: true })

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const prof = 'C:\\Users\\DK\\AppData\\Local\\Temp\\opencode\\chrome-accept-' + Date.now()

const chrome = spawn(chromePath, [
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${prof}`,
  '--headless=new',
  '--disable-gpu',
  '--no-first-run',
  '--disable-default-apps',
  '--no-default-browser-check',
  '--window-size=1920,1080',
  '--hide-scrollbars',
  'about:blank',
], { stdio: 'ignore' })
chrome.on('exit', (code) => console.log('[chrome exit]', code))

const results = []
const pass = (t, ok, detail) => {
  results.push({ t, ok, detail })
  console.log(`${ok ? 'PASS' : 'FAIL'} ${t} ${detail ?? ''}`)
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function connect() {
  let list = null
  for (let i = 0; i < 30; i++) {
    try {
      list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()
      if (list.length) break
    } catch (e) {
      await sleep(500)
    }
  }
  if (!list || !list.length) throw new Error('chrome not reachable')
  const t = list.find((x) => x.type === 'page')
  if (!t) throw new Error('no page target')
  const ws = new WebSocket(t.webSocketDebuggerUrl)
  let id = 0
  const pending = new Map()
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const mid = ++id
      pending.set(mid, { resolve, reject })
      ws.send(JSON.stringify({ id: mid, method, params }))
    })
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data)
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id)
      pending.delete(msg.id)
      if (msg.error) reject(new Error(JSON.stringify(msg.error)))
      else resolve(msg.result)
    }
  }
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej })
  return { ws, send }
}

async function evalJS(send, expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  if (r.exceptionDetails) {
    const txt = r.exceptionDetails.exception ? r.exceptionDetails.exception.description || r.exceptionDetails.exception.value : r.exceptionDetails.text
    throw new Error(String(txt))
  }
  return r.result.value
}

async function pinRangeNow(send) {
  const v = await evalJS(send, `
(() => {
  const w = document.querySelector('.mod-scroll-wrap')
  if (!w) return null
  const r = w.getBoundingClientRect()
  const top = r.top + window.scrollY
  return JSON.stringify({ start: top, end: top + (w.offsetHeight - window.innerHeight) })
})()
`).catch(() => null)
  return v ? JSON.parse(v) : null
}

async function settleF(send, f) {
  const rng = await pinRangeNow(send)
  if (!rng) return
  const y = Math.round(rng.start + f * (rng.end - rng.start))
  await evalJS(send, `
(() => {
  const L = window.__lenis
  if (L) {
    try { L.stop() } catch (e) {}
    try { L.scrollTo(${y}, { immediate: true, force: true }) } catch (e) {}
  }
  window.scrollTo(0, ${y})
  document.scrollingElement.scrollTop = ${y}
  if (window.__ST__ && typeof window.__ST__.update === 'function') window.__ST__.update()
})()
`)
  for (let k = 0; k < 20; k++) {
    await sleep(100)
    const p = await evalJS(send, `(() => { const s = window.__SCROLL_P__(); return s ? s.p : null })()`).catch(() => null)
    if (p === null) continue
    if (k > 1 && Math.abs(p - f) < 0.004) break
  }
  if (f === 0.77 || f === 0.8 || f === 0.81) {
    const pNow = await evalJS(send, `(() => { const s = window.__SCROLL_P__(); return s ? s.p : null })()`).catch(() => null)
    console.log(`  [dbg] f=${f} p=${pNow}`)
  }
}

const waitSettled = async (send) => {
  for (let i = 0; i < 120; i++) {
    const r = await evalJS(send, `(() => {
      const pre = document.querySelector('.preloader')
      const preGone = !pre || getComputedStyle(pre).display === 'none'
      return {
        preGone,
        fd: !!window.__M_FD__,
        fonts: document.fonts.status === 'loaded',
      }
    })()`).catch(() => null)
    if (r && r.preGone && r.fd && r.fonts) return true
    await sleep(400)
  }
  return false
}

const GEOM = `
(() => {
  const R = (v) => Math.round(v * 100) / 100
  const rect = (el) => {
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { l: R(r.left), r: R(r.right), t: R(r.top), b: R(r.bottom), w: R(r.width), h: R(r.height) }
  }
  const items = Array.from(document.querySelectorAll('.mod-scroll__projects__item'))
  const p04 = items[3]
  const last = document.querySelector('.mod-scroll__projects__item.last-item')
  const car = last ? last.querySelector('.last-item__carousel') : null
  const content = last ? last.querySelector('.last-item__content') : null
  const title = last ? last.querySelector('.last-item__content__title') : null
  const para = last ? last.querySelector('.last-item__content__text') : null
  const wrapEl = last ? last.querySelector('.last-item__content__wrap') : null
  const carItems = car ? Array.from(car.querySelectorAll('.last-item__carousel__item')) : []
  const mx = (el) => { if (!el) return null; const m = new DOMMatrix(getComputedStyle(el).transform); return { e: R(m.e), f: R(m.f) } }
  const cs = wrapEl ? getComputedStyle(wrapEl) : null
  let paraLines = []
  if (para) {
    const p = para.querySelector('p')
    paraLines = Array.from(p.querySelectorAll('.line')).map((l) => {
      const r = l.getBoundingClientRect()
      const inner = l.querySelector('span')
      const m = inner ? new DOMMatrix(getComputedStyle(inner).transform) : null
      return { l: R(r.left), r: R(r.right), w: R(r.width), y: m ? R(m.f) : 0 }
    })
  }
  let titleChars = []
  if (title) {
    titleChars = Array.from(title.querySelectorAll('.char')).map((c) => mx(c))
  }
  return JSON.stringify({
    iw: window.innerWidth,
    ih: window.innerHeight,
    dw: document.documentElement.scrollWidth,
    cw: document.documentElement.clientWidth,
    p04: rect(p04),
    group: rect(last),
    car: rect(car),
    carT: mx(car),
    carItems: carItems.map((c) => rect(c)),
    content: rect(content),
    wrap: rect(wrapEl),
    padL: cs ? parseFloat(cs.paddingLeft) : 0,
    padR: cs ? parseFloat(cs.paddingRight) : 0,
    panelW: last ? last.style.getPropertyValue('--panel-w') : null,
    title: rect(title),
    titleChars,
    paraLines,
    whiteBlock: rect(content),
  })
})()
`

async function readGeom(send) {
  for (let k = 0; k < 4; k++) {
    try {
      return JSON.parse(await evalJS(send, GEOM))
    } catch (e) {
      await sleep(200)
    }
  }
  return null
}

async function shotPixels(send) {
  const r = await send('Page.captureScreenshot', { format: 'png', fromSurface: true })
  const png = decodePNG(Buffer.from(r.data, 'base64'))
  const W = png.width
  const H = png.height
  const NX = 40
  const NY = 20
  const samples = []
  for (let ix = 0; ix < NX; ix++) {
    const x = Math.round((ix / (NX - 1)) * (W - 1))
    for (let iy = 0; iy < NY; iy++) {
      const y = Math.round((iy / (NY - 1)) * (H - 1))
      const d = (y * W + x) * 4
      samples.push({ x, y, r: png.data[d], g: png.data[d + 1], b: png.data[d + 2] })
    }
  }
  return { width: W, height: H, samples }
}

const closeColor = (a, b, tol = 8) => Math.abs(a.r - b.r) <= tol && Math.abs(a.g - b.g) <= tol && Math.abs(a.b - b.b) <= tol
const INK = { r: 33, g: 26, b: 25 }
const BEIGE = { r: 249, g: 244, b: 238 }
const WHITE = { r: 255, g: 255, b: 255 }

async function checkT1(send, geom, px, tag) {
  // ink samples are defects only when their first opaque background owner is
  // the ink-colored container. Photos/text/panels legitimately contain
  // near-ink pixels, so ask the DOM who paints each ink sample.
  const inkPts = px.samples.filter((s) => closeColor(s, INK, 6))
  const owners = inkPts.length
    ? await evalJS(send, `(() => {
        const pts = ${JSON.stringify(inkPts.map((s) => [Math.round(s.x), Math.round(s.y)]))}
        const ink = [33, 26, 25]
        const parse = (c) => {
          const m = c.match(/rgba?\\((\\d+)[,\\s]+(\\d+)[,\\s]+(\\d+)(?:[,\\s/]+([\\d.]+))?\\)/)
          return m ? [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]] : null
        }
        return pts.map(([x, y]) => {
          const els = document.elementsFromPoint(x, y)
          for (const el of els) {
            const tag = el.tagName
            if (tag === 'IMG' || tag === 'VIDEO' || tag === 'CANVAS' || tag === 'PICTURE') return 'media'
            const bg = parse(getComputedStyle(el).backgroundColor)
            if (bg && bg[3] > 0.5) {
              const near = Math.abs(bg[0] - ink[0]) <= 8 && Math.abs(bg[1] - ink[1]) <= 8 && Math.abs(bg[2] - ink[2]) <= 8
              return near ? 'ink' : 'other'
            }
          }
          return 'none'
        })
      })()`).catch(() => [])
    : []
  let ink = 0
  const cols = {}
  inkPts.forEach((s, i) => {
    if (owners[i] !== 'ink') return
    ink++
    cols[Math.round((s.x / geom.iw) * 39)] = true
  })
  let maxRun = 0
  let run = 0
  for (let c = 0; c < 40; c++) {
    if (cols[c]) run++
    else run = 0
    if (run > maxRun) maxRun = run
  }
  const maxUncovered = Math.round((maxRun / 40) * geom.iw)
  return { bad: { ink }, maxUncovered }
}

async function runViewport(ws, send, W, H, tag) {
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false })
  await send('Page.navigate', { url: SRC })
  const settled = await waitSettled(send)
  console.log(`[${tag}] preloader done=${settled}`)
  const r0 = await pinRangeNow(send)
  if (!r0) {
    pass(`T0 ${tag} pin`, false, 'no pin range')
    return
  }
  // disable Lenis so programmatic scrollTo is stable in headless
  await evalJS(send, `(() => { const L = window.__lenis; if (L) { try { L.destroy() } catch (e) {} } })()`).catch(() => {})
  // stabilize layout
  await evalJS(send, `(() => { const L = window.__lenis; if (L) L.stop(); window.scrollTo(0, ${Math.round(r0.end)}) })()`)
  await sleep(1200)
  await evalJS(send, `(() => { const L = window.__lenis; if (L) L.stop(); window.scrollTo(0, ${Math.round(r0.start)}) })()`)
  await sleep(1200)
  await evalJS(send, `document.querySelectorAll('.mod-scroll img').forEach(i => { if (i.loading === 'lazy') i.loading = 'eager' })`).catch(() => {})
  await sleep(1500)
  console.log(`[${tag}] pin start=${Math.round(r0.start)} end=${Math.round(r0.end)}`)

  // ---- T1/T2 sweep every 1% ----
  let worstUncovered = 0
  let worstAt = -1
  let t1BadTotal = 0
  let t2Bad = 0
  for (let f = 0; f <= 100; f++) {
    await settleF(send, f / 100)
    const geom = await readGeom(send)
    if (!geom) continue
    const px = await shotPixels(send)
    const t1 = await checkT1(send, geom, px, tag)
    t1BadTotal += t1.bad.ink
    if (t1.maxUncovered > worstUncovered) {
      worstUncovered = t1.maxUncovered
      worstAt = f
    }
    if (geom.group && geom.p04 && geom.car && geom.content) {
      const p04r = geom.p04.r
      const gl = geom.group.l
      if (p04r > -60 && gl < geom.iw + 60) {
        if (Math.abs(p04r - gl) > 1.5) t2Bad++
      }
      if (Math.abs(geom.car.l - geom.group.l) > 1.5) t2Bad++
      if (Math.abs(geom.content.l - geom.group.r) > 1.5) t2Bad++
    }
  }
  pass(`T1 ${tag} no uncovered ink strip (worst maxUncovered)`, worstUncovered === 0 && t1BadTotal === 0, `worstUncovered=${worstUncovered}px @ f=${worstAt} badPixels=${t1BadTotal}`)
  pass(`T2 ${tag} continuity (p04.r==group.l, car.l==panel.l, content.l==panel.r)`, t2Bad === 0, `badSamples=${t2Bad}`)

  // ---- T3 final frame ----
  await settleF(send, 1)
  await sleep(400)
  const g = await readGeom(send)
  if (!g) {
    pass(`T3 ${tag} final`, false, 'no geom')
    return
  }
  const panelWOk = Math.abs(g.group.w - 0.425 * g.iw) <= 2
  const flushOk = g.content.r >= g.iw - 2 && g.content.r <= g.iw + 2
  const itemsVisible = g.carItems.every((r) => r && r.t >= -1 && r.b <= g.ih + 1 && r.l >= -1 && r.r <= g.iw + 1)
  let itemOverlap = false
  for (let i = 1; i < g.carItems.length; i++) {
    if (g.carItems[i] && g.carItems[i - 1] && g.carItems[i].t < g.carItems[i - 1].b - 1) itemOverlap = true
  }
  const charsDone = g.titleChars.every((c) => c && Math.abs(c.f) < 1)
  const paraDone = g.paraLines.every((l) => Math.abs(l.y) < 1)
  const paraFit = g.paraLines.every((l) => l.r <= g.content.r - g.padR + 1.5 && l.r <= g.content.r - g.padR + 1.5)
  const noOverflow = g.dw <= g.cw
  pass(`T3 ${tag} panel width 42.5vw`, panelWOk, `w=${g.group.w} want=${(0.425 * g.iw).toFixed(1)}`)
  pass(`T3 ${tag} content flush right`, flushOk, `r=${g.content.r} iw=${g.iw}`)
  pass(`T3 ${tag} carousel items visible stacked`, itemsVisible && !itemOverlap, `overlap=${itemOverlap}`)
  pass(`T3 ${tag} title chars at transform none`, charsDone, `n=${g.titleChars.length}`)
  pass(`T3 ${tag} paragraph lines at transform none`, paraDone, `n=${g.paraLines.length}`)
  pass(`T3 ${tag} paragraph lines inside right padding`, paraFit, `maxR=${Math.max(...g.paraLines.map((l) => l.r))} limit=${(g.content.r - g.padR).toFixed(1)}`)
  pass(`T3 ${tag} no horizontal doc overflow`, noOverflow, `dw=${g.dw} cw=${g.cw}`)

  // paragraph line widths vs block width (report)
  const blockW = g.content.w - g.padL - g.padR
  console.log(`[${tag}] PARA blockW=${blockW.toFixed(1)} lines=${g.paraLines.map((l) => l.w.toFixed(1)).join('/')} spans=${g.paraLines.length}`)
  console.log(`[${tag}] TITLE lines=${g.title.length ? 4 : '?'} chars=${g.titleChars.length} charYmax=${g.titleChars.length ? Math.max(...g.titleChars.map((c) => Math.abs(c.f))) : '?'}`)

  // ---- T4 reverse ----
  let t4Ok = true
  await settleF(send, 0)
  await sleep(300)
  const back = await readGeom(send)
  if (back) {
    if (back.panelW !== '15vw' && back.panelW !== '15vw') t4Ok = false
    if (Math.abs(back.carT.f - back.ih) > 4) t4Ok = false
  }
  // T1 still passes while scrolling up at mid progress
  await settleF(send, 0.5)
  const gUp = await readGeom(send)
  const pxUp = await shotPixels(send)
  const t1Up = await checkT1(send, gUp, pxUp, tag)
  pass(`T4 ${tag} reverse restores start`, t4Ok, `panelW=${back ? back.panelW : '?'} carY=${back ? back.carT.f : '?'}`)
  pass(`T4 ${tag} T1 while scrolling up`, t1Up.maxUncovered === 0 && t1Up.bad.ink === 0, `uncovered=${t1Up.maxUncovered}px bad=${t1Up.bad.ink}`)

  return g
}

const { ws, send } = await connect()
const warnings = []

try {
  await send('Runtime.enable')
  const orig = ws.onmessage
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data)
    if (msg.id && msg.id < 100000) {
      orig(ev)
      return
    }
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'warning') {
      const txt = msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ')
      warnings.push(txt.slice(0, 200))
    }
  }

  const g1920 = await runViewport(ws, send, 1920, 1080, 'desk1920')
  const g1440 = await runViewport(ws, send, 1440, 900, 'desk1440')
  const g1366 = await runViewport(ws, send, 1366, 768, 'desk1366')

  // ---- T5 resize ----
  const waitReady = async () => {
    for (let i = 0; i < 120; i++) {
      const r = await evalJS(send, `(() => {
        const pre = document.querySelector('.preloader')
        const preGone = !pre || getComputedStyle(pre).display === 'none'
        return preGone && !!window.__M_FD__ && document.fonts.status === 'loaded' && !!document.querySelector('.mod-scroll')
      })()`).catch(() => false)
      if (r) return true
      await sleep(400)
    }
    return false
  }
  const waitStable = async () => {
    let lastFd = -1
    for (let i = 0; i < 40; i++) {
      const fd = await evalJS(send, `window.__FINAL_DIST__ ? window.__FINAL_DIST__() : -1`).catch(() => -1)
      const fonts = await evalJS(send, `document.fonts.status`).catch(() => '')
      if (fd > 0 && Math.abs(fd - lastFd) < 1 && fonts === 'loaded') return true
      lastFd = fd
      await sleep(300)
    }
    return false
  }
  const resizeAndReload = async (W, H) => {
    await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false })
    await sleep(600)
    await send('Page.reload', { ignoreCache: true })
    await waitReady()
    await waitStable()
    await evalJS(send, `(() => { const L = window.__lenis; if (L) { try { L.destroy() } catch (e) {} } })()`).catch(() => {})
    await settleF(send, 0.9)
    await sleep(600)
    return readGeom(send)
  }

  const r1 = await resizeAndReload(1920, 1080)
  const ok1 = r1 && r1.paraLines.length > 1 && r1.group && r1.group.w >= 0.425 * 1920 - 2 && r1.group.w <= 0.6 * 1920 + 2
  pass('T5 resize 1440->1920 @90% ok', !!ok1, `paraLines=${r1 ? r1.paraLines.length : '?'} panelW=${r1 && r1.group ? r1.group.w : '?'}`)

  const r2 = await resizeAndReload(1024, 768)
  const ok2 = r2 && r2.paraLines.length > 1
  pass('T5 resize ->1024 @90% ok', !!ok2, `paraLines=${r2 ? r2.paraLines.length : '?'}`)

  const r3 = await resizeAndReload(1440, 900)
  const ok3 = r3 && r3.paraLines.length > 1
  pass('T5 reload at 90% ok', !!ok3, `paraLines=${r3 ? r3.paraLines.length : '?'} groupL=${r3 ? r3.group.l : '?'}`)

  // ---- T6 hover ----
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false })
  await waitReady()
  await settleF(send, 0.9)
  await sleep(400)
  const seeAll = await evalJS(send, `
(() => {
  const tile = document.querySelector('.last-item__carousel__item--link')
  if (!tile) return JSON.stringify({ none: true })
  const r = tile.getBoundingClientRect()
  return JSON.stringify({ x: r.left + r.width / 2, y: r.top + r.height / 2 })
})()
`)
  const sa = JSON.parse(seeAll)
  if (!sa.none) {
    await evalJS(send, `
(() => {
  const tile = document.querySelector('.last-item__carousel__item--link')
  tile.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }))
})()
`)
    await sleep(700)
    const over = await evalJS(send, `
(() => {
  const tile = document.querySelector('.last-item__carousel__item--link')
  const arrow = tile.querySelector('.last-item__carousel__item__arrow')
  const m = new DOMMatrix(getComputedStyle(arrow).transform)
  const fill = getComputedStyle(arrow.querySelector('path')).fill
  return JSON.stringify({ scale: m.a, fill })
})()
`)
    const ov = JSON.parse(over)
    pass('T6 See-all rollover works', ov.scale > 1.8 && ov.fill === 'rgb(255, 255, 255)', `scale=${ov.scale} fill=${ov.fill}`)
    await evalJS(send, `
(() => {
  const tile = document.querySelector('.last-item__carousel__item--link')
  tile.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }))
})()
`)
    await sleep(500)
  } else {
    pass('T6 See-all rollover works', false, 'tile not found')
  }
  const disabled = await evalJS(send, `
(() => {
  const btn = document.querySelector('.mod-scroll__projects__item a.btn.disabled')
  if (!btn) return JSON.stringify({ none: true })
  const pe = getComputedStyle(btn).pointerEvents
  return JSON.stringify({ pe, cursor: getComputedStyle(btn).cursor })
})()
`)
  const d = JSON.parse(disabled)
  pass('T6 disabled button inert', d.none || d.pe === 'none', JSON.stringify(d))
  const threeWarnings = warnings.filter((w) => w.startsWith('THREE.'))
  const otherWarnings = warnings.filter((w) => !w.startsWith('THREE.'))
  pass('T6 no console warnings (excluding pre-existing THREE renderOrder noise)', otherWarnings.length === 0, `warnings=${otherWarnings.length} ${otherWarnings.slice(0, 2).join(' | ')} three=${threeWarnings.length}`)

  /* ================= CAPTION PHASE (T1-T5) ================= */
  const CAP_SIZES = [[1917, 922], [1920, 1080], [1440, 900], [1366, 768], [1280, 720]]
  const INTER_SRC = 'http://127.0.0.1:5173/?debug=1'

  const waitInteriorsReady = async () => {
    for (let i = 0; i < 120; i++) {
      const r = await evalJS(send, `(() => {
        const pre = document.querySelector('.preloader')
        const gone = !pre || getComputedStyle(pre).display === 'none'
        const stage = document.querySelector('#interiors .rp-interior-stage')
        return gone && !!window.__ST__ && document.fonts.status === 'loaded' && !!stage && stage.getBoundingClientRect().width > 50
      })()`).catch(() => false)
      if (r) return true
      await sleep(400)
    }
    return false
  }

  const interiorsRangeNow = async () => {
    const v = await evalJS(send, `(() => {
      const w = document.querySelector('#interiors .rp-interior-wrap')
      const stage = document.querySelector('#interiors .rp-interior-stage')
      if (!w || !stage) return null
      const r = w.getBoundingClientRect()
      const top = r.top + window.scrollY
      const dist = w.offsetHeight - stage.offsetHeight
      return JSON.stringify({ start: top, dist, stageH: stage.offsetHeight })
    })()`).catch(() => null)
    return v ? JSON.parse(v) : null
  }

  const driveInteriors = async (f) => {
    const P = await interiorsRangeNow()
    if (!P) return false
    const y = Math.round(P.start + f * P.dist)
    await evalJS(send, `(() => {
      const L = window.__lenis
      if (L) L.stop()
      window.scrollTo(0, ${y})
      document.scrollingElement.scrollTop = ${y}
      if (window.__ST__ && typeof window.__ST__.update === 'function') window.__ST__.update()
    })()`)
    await sleep(250)
    return true
  }

  const CAP_GEOM = `
(() => {
  const R = (v) => Math.round(v * 100) / 100
  const rect = (el) => {
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { l: R(r.left), r: R(r.right), t: R(r.top), b: R(r.bottom), w: R(r.width), h: R(r.height) }
  }
  const unionRect = (rs) => {
    let u = null
    rs.forEach((r) => {
      if (!r || !r.width) return
      if (!u) u = { l: r.left, t: r.top, r: r.right, b: r.bottom }
      else {
        u.l = Math.min(u.l, r.left); u.t = Math.min(u.t, r.top)
        u.r = Math.max(u.r, r.right); u.b = Math.max(u.b, r.bottom)
      }
    })
    return u ? { l: R(u.l), t: R(u.t), r: R(u.r), b: R(u.b), w: R(u.r - u.l), h: R(u.b - u.t) } : null
  }
  const lineRects = (root) => {
    const groups = [[]]
    let cur = groups[0]
    const walk = (node) => {
      node.childNodes.forEach((n) => {
        if (n.nodeType === 3) cur.push(n)
        else if (n.nodeType === 1) {
          if (n.tagName === 'BR') { groups.push([]); cur = groups[groups.length - 1]; return }
          walk(n)
        }
      })
    }
    walk(root)
    return groups.map((g) => {
      const rs = []
      g.forEach((tn) => {
        for (let i = 0; i < tn.data.length; i++) {
          const r = document.createRange()
          r.setStart(tn, i); r.setEnd(tn, i + 1)
          const rects = r.getClientRects()
          for (const rc of rects) rs.push(rc)
        }
      })
      return unionRect(rs)
    }).filter(Boolean)
  }
  const charRect = (root, needle, occ = 0) => {
    let seen = 0
    let found = null
    const walk = (node) => {
      if (found) return
      node.childNodes.forEach((n) => {
        if (found) return
        if (n.nodeType === 3) {
          let idx = n.data.indexOf(needle)
          while (idx >= 0) {
            if (seen === occ) {
              const r = document.createRange()
              r.setStart(n, idx); r.setEnd(n, idx + needle.length)
              const rc = r.getBoundingClientRect()
              found = { l: R(rc.left), t: R(rc.top), r: R(rc.right), b: R(rc.bottom), w: R(rc.width), h: R(rc.height) }
              return
            }
            seen++
            idx = n.data.indexOf(needle, idx + 1)
          }
        } else if (n.nodeType === 1) walk(n)
      })
    }
    walk(root)
    return found
  }
  const stage = document.querySelector('#interiors .rp-interior-stage')
  const h2 = document.querySelector('#interiors .rp-interior-stage h2')
  const h2em = h2 ? h2.querySelector('em') : null
  const caption = document.querySelector('#interiors .rp-interior-caption')
  const capSpan = caption ? caption.querySelector('span') : null
  const capP = caption ? caption.querySelector('p') : null
  const cs = (el) => {
    if (!el) return null
    const c = getComputedStyle(el)
    return { fontFamily: c.fontFamily, fontSize: c.fontSize, lineHeight: c.lineHeight, letterSpacing: c.letterSpacing, zIndex: c.zIndex, left: c.left, bottom: c.bottom }
  }
  return JSON.stringify({
    sy: Math.round(window.scrollY),
    iw: window.innerWidth,
    ih: window.innerHeight,
    docW: document.documentElement.scrollWidth,
    cliW: document.documentElement.clientWidth,
    stage: rect(stage),
    h2: { ...rect(h2), style: cs(h2) },
    h2x: h2 ? (() => { const m = new DOMMatrix(getComputedStyle(h2).transform); return R(m.e) })() : null,
    lines: h2 ? lineRects(h2) : [],
    g: h2 ? charRect(h2, 'g', 0) : null,
    caption: { ...rect(caption), style: cs(caption) },
    label: rect(capSpan),
    para: rect(capP),
    paraLines: capP ? lineRects(capP) : [],
    tall: rect(document.querySelector('#interiors .rp-interior-tall')),
    bedroom: rect(document.querySelector('#interiors .rp-interior-bedroom')),
    eyebrow: rect(document.querySelector('#interiors .rp-eyebrow')),
    wide: rect(document.querySelector('#interiors .rp-interior-wide')),
    capVar: stage ? stage.style.getPropertyValue('--caption-left') : null,
  })
})()
`

  const readCapGeom = async () => {
    for (let k = 0; k < 4; k++) {
      try { return JSON.parse(await evalJS(send, CAP_GEOM)) } catch { await sleep(150) }
    }
    return null
  }

  const CAP_GLYPHS = `
(() => {
  const R = (v) => Math.round(v * 100) / 100
  const glyphs = []
  const h2 = document.querySelector('#interiors .rp-interior-stage h2')
  const walk = (node) => {
    node.childNodes.forEach((n) => {
      if (n.nodeType === 3) {
        for (let i = 0; i < n.data.length; i++) {
          const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1)
          const rects = r.getClientRects()
          for (const rc of rects) { if (rc.width > 0.1) glyphs.push({ l: rc.left, r: rc.right, t: rc.top, b: rc.bottom }) }
        }
      } else if (n.nodeType === 1) walk(n)
    })
  }
  walk(h2)
  const caption = document.querySelector('#interiors .rp-interior-caption')
  const p = caption.querySelector('p').getBoundingClientRect()
  const sp = caption.querySelector('span').getBoundingClientRect()
  const g = document.querySelector('#interiors .rp-interior-stage h2 em')
  const tn = Array.from(g.childNodes).find((n) => n.nodeType === 3)
  const idx = tn.data.indexOf('g')
  const range = document.createRange()
  range.setStart(tn, idx); range.setEnd(tn, idx + 1)
  const gRect = range.getBoundingClientRect()
  const overlap = (a, b) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t
  const intersectP = glyphs.filter((x) => overlap(x, p)).length
  const intersectS = glyphs.filter((x) => overlap(x, sp)).length
  return JSON.stringify({ intersectP, intersectS, total: glyphs.length, gR: R(gRect.right), pL: R(p.left) })
})()
`

  const readCapGlyphs = async () => {
    for (let k = 0; k < 4; k++) {
      try { return JSON.parse(await evalJS(send, CAP_GLYPHS)) } catch { await sleep(150) }
    }
    return null
  }

  const runCaptionSize = async (W, H) => {
    await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false })
    await send('Page.navigate', { url: INTER_SRC })
    const ok = await waitInteriorsReady()
    if (!ok) {
      pass(`CAPTION[${W}x${H}] ready`, false, 'interiors never ready')
      return null
    }
    await evalJS(send, `(() => { const L = window.__lenis; if (L) { try { L.destroy() } catch (e) {} } })()`).catch(() => {})
    await driveInteriors(1)
    const g = await readCapGeom()
    return g
  }

  const vwOf = (g, px) => (px / g.iw) * 100
  const vhOf = (g, px) => (px / g.ih) * 100

  // ---- T1 heading metrics at pin progress 1 ----
  const t1Rows = []
  for (const [W, H] of CAP_SIZES) {
    const g = await runCaptionSize(W, H)
    if (!g) continue
    const l1 = g.lines[0]
    const l2 = g.lines[1]
    if (!l1 || !l2) { pass(`CAPTION[${W}x${H}] T1 headings`, false, 'missing lines'); continue }
    const w1vw = vwOf(g, l1.w)
    const w2vw = vwOf(g, l2.w)
    const gapVh = vhOf(g, l2.t - l1.t)
    const kitchenL = g.tall ? g.tall.l : null
    const line2Right = l2.r
    const clearPx = kitchenL !== null ? kitchenL - line2Right : null
    const clearVw = clearPx !== null ? vwOf(g, clearPx) : null
    const okW1 = Math.abs(w1vw - 38.3) / 38.3 <= 0.03
    const okW2 = Math.abs(w2vw - 42.4) / 42.4 <= 0.03
    const okGap = Math.abs(gapVh - 16.4) <= 1
    const okClear = clearVw !== null && clearVw >= 1.5
    t1Rows.push({ W, H, w1vw, w2vw, gapVh, clearVw, ok: okW1 && okW2 && okGap && okClear })
    pass(`CAPTION[${W}x${H}] T1 heading widths/gap/clearance`, okW1 && okW2 && okGap && okClear, `line1=${w1vw.toFixed(2)}vw(${l1.w}px) line2=${w2vw.toFixed(2)}vw(${l2.w}px) gap=${gapVh.toFixed(2)}vh kitchenClear=${clearVw !== null ? clearVw.toFixed(2) : '?'}vw`)
  }
  console.log('T1 rows:', t1Rows.map((r) => `${r.W}x${r.H}: L1=${r.w1vw.toFixed(2)}vw L2=${r.w2vw.toFixed(2)}vw gap=${r.gapVh.toFixed(2)}vh clear=${r.clearVw !== null ? r.clearVw.toFixed(2) : '?'}vw`).join(' | '))

  // ---- T2 collision sweep at progress 0..1 ----
  const t2Fail = []
  const t2Gaps = []
  for (const [W, H] of CAP_SIZES) {
    await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false })
    await send('Page.navigate', { url: INTER_SRC })
    await waitInteriorsReady()
    await evalJS(send, `(() => { const L = window.__lenis; if (L) { try { L.destroy() } catch (e) {} } })()`).catch(() => {})
    for (let i = 0; i <= 10; i++) {
      const f = i / 10
      await driveInteriors(f)
      const gl = await readCapGlyphs()
      if (!gl) continue
      if (gl.intersectP > 0 || gl.intersectS > 0) {
        t2Fail.push(`${W}x${H}@f=${f} p=${gl.intersectP} l=${gl.intersectS}`)
      }
      const minGap = gl.pL - gl.gR
      const need = f >= 0.999 ? 0.8 * W / 100 : 0
      if (minGap < need) t2Fail.push(`${W}x${H}@f=${f} gap=${minGap.toFixed(1)}px`)
      t2Gaps.push({ W, H, f, gap: minGap })
    }
  }
  pass('CAPTION T2 no glyph/caption collisions over sweep', t2Fail.length === 0, `failures=${t2Fail.length} ${t2Fail.slice(0, 4).join(' | ')} minGap@1=${t2Gaps.filter((x) => x.f === 1).length ? Math.min(...t2Gaps.filter((x) => x.f === 1).map((x) => x.gap)).toFixed(1) : '?'}px`)

  // ---- T3 readability at pin progress 1 ----
  const t3Fail = []
  const t3Rows = []
  for (const [W, H] of CAP_SIZES) {
    const g = await runCaptionSize(W, H)
    if (!g) continue
    const stage = g.stage
    const cap = g.caption
    const para = g.para
    const bedroom = g.bedroom
    const tall = g.tall
    if (!stage || !cap || !para) { t3Fail.push(`${W}x${H} missing rects`); continue }
    t3Rows.push({
      W, H,
      stage: stage ? `${Math.round(stage.l)}..${Math.round(stage.r)}x${Math.round(stage.t)}..${Math.round(stage.b)}` : '?',
      cap: cap ? `${Math.round(cap.l)}..${Math.round(cap.r)}x${Math.round(cap.t)}..${Math.round(cap.b)}` : '?',
      bedroomR: bedroom ? Math.round(bedroom.r) : '?',
      tallL: tall ? Math.round(tall.l) : '?',
      paraLines: g.paraLines ? g.paraLines.map((ln) => `${Math.round(ln.l)}..${Math.round(ln.r)}x${Math.round(ln.t)}..${Math.round(ln.b)}`).join(';') : '?',
    })
    if (cap.l < stage.l - 1 || cap.r > stage.r + 1 || cap.t < stage.t - 1 || cap.b > stage.b + 1) t3Fail.push(`${W}x${H} caption outside stage cap=[${cap.l},${cap.r},${cap.t},${cap.b}] stage=[${stage.l},${stage.r},${stage.t},${stage.b}]`)
    if (bedroom && tall) {
      if (cap.l < bedroom.r - 1 || cap.r > tall.l + 1) t3Fail.push(`${W}x${H} caption not between bedroom/kitchen cap=[${cap.l},${cap.r}] bedroomR=${bedroom.r} tallL=${tall.l}`)
    }
    g.paraLines.forEach((ln, i) => {
      if (ln.l < stage.l - 1 || ln.r > stage.r + 1 || ln.t < stage.t - 1 || ln.b > stage.b + 1) t3Fail.push(`${W}x${H} para line${i} clipped [${ln.l},${ln.r},${ln.t},${ln.b}]`)
    })
  }
  pass('CAPTION T3 readability inside stage / between photos', t3Fail.length === 0, `failures=${t3Fail.length} ${t3Fail.slice(0, 6).join(' | ')}`)
  console.log('T3 rows:', t3Rows.map((r) => `${r.W}x${r.H}: stage=${r.stage} cap=${r.cap} bedroomR=${r.bedroomR} tallL=${r.tallL} para=${r.paraLines}`).join('\n'))

  // ---- T4 composition vs live reference constants ----
  const t4Fail = []
  const t4Rows = []
  for (const [W, H] of CAP_SIZES) {
    const g = await runCaptionSize(W, H)
    if (!g) continue
    const l1 = g.lines[0]
    const l2 = g.lines[1]
    const cap = g.caption
    const eyebrow = g.eyebrow
    const wide = g.wide
    const tall = g.tall
    const bedroom = g.bedroom
    const stage = g.stage
    if (l1) {
      const errL = Math.abs(vwOf(g, l1.l) - 18.6)
      const errR = Math.abs(vwOf(g, l1.r) - 57.2)
      if (errL > 2 || errR > 2) t4Fail.push(`${W}x${H} line1`)
    }
    if (l2) {
      const errL = Math.abs(vwOf(g, l2.l) - 26.6)
      const errR = Math.abs(vwOf(g, l2.r) - 68.6)
      if (errL > 2 || errR > 2) t4Fail.push(`${W}x${H} line2`)
    }
    if (cap && stage) {
      const errB = Math.abs(vhOf(g, stage.b - cap.b) - 5.6)
      if (errB > 2) t4Fail.push(`${W}x${H} caption bottom`)
    }
    t4Rows.push({ W, H, l1: l1 ? `${vwOf(g, l1.l).toFixed(1)}..${vwOf(g, l1.r).toFixed(1)}vw` : '?', l2: l2 ? `${vwOf(g, l2.l).toFixed(1)}..${vwOf(g, l2.r).toFixed(1)}vw` : '?', capB: cap ? vhOf(g, stage.b - cap.b).toFixed(1) : '?', eyebrow: eyebrow ? `${vwOf(g, eyebrow.l).toFixed(1)}..${vwOf(g, eyebrow.r).toFixed(1)}vw` : '?', wide: wide ? `${vwOf(g, wide.l).toFixed(1)}..${vwOf(g, wide.r).toFixed(1)}vw` : '?', tall: tall ? `${vwOf(g, tall.l).toFixed(1)}..${vwOf(g, tall.r).toFixed(1)}vw` : '?', bedroom: bedroom ? `${vwOf(g, bedroom.l).toFixed(1)}..${vwOf(g, bedroom.r).toFixed(1)}vw` : '?' })
  }
  pass('CAPTION T4 composition vs reference within 2vw/2vh', t4Fail.length === 0, `failures=${t4Fail.length} ${t4Fail.slice(0, 4).join(' | ')}`)
  console.log('T4 rows:', t4Rows.map((r) => `${r.W}x${r.H}: L1=${r.l1} L2=${r.l2} capBottomVh=${r.capB} eyebrow=${r.eyebrow} wide=${r.wide} tall=${r.tall} bedroom=${r.bedroom}`).join('\n'))

  // ---- T5 regression ----
  // before/after diff
  const { execFileSync } = await import('node:child_process')
  const { writeFileSync } = await import('node:fs')
  let tmpOut = 'C:\\Users\\DK\\AppData\\Local\\Temp\\opencode\\before-caption2-after.json'
  try {
    execFileSync(process.execPath, ['qa/record-before-caption2.mjs', '--out=' + tmpOut], { cwd: 'C:\\Users\\DK\\Desktop\\interior design', stdio: 'ignore', timeout: 240000 })
  } catch (e) {
    pass('CAPTION T5 before/after diff empty', false, 'recorder failed: ' + e.message)
    tmpOut = null
  }
  if (tmpOut) {
    const fs = await import('node:fs')
    const before = JSON.parse(fs.readFileSync('C:\\Users\\DK\\Desktop\\interior design\\qa\\before-caption2.json', 'utf8'))
    const after = JSON.parse(fs.readFileSync(tmpOut, 'utf8'))
    const flatten = (o) => {
      const out = []
      const walk = (v, p) => {
        if (v === null || typeof v !== 'object') { out.push([p, v]); return }
        if (Array.isArray(v)) v.forEach((x, i) => walk(x, p + '[' + i + ']'))
        else Object.keys(v).sort().forEach((k) => walk(v[k], p ? p + '.' + k : k))
      }
      walk(o, '')
      return out
    }
    const b = new Map(flatten(before))
    const a = new Map(flatten(after))
    let diffCount = 0
    for (const [k, v] of b) {
      if (!a.has(k)) { diffCount++; continue }
      const w = a.get(k)
      if (typeof v === 'number' && typeof w === 'number') {
        if (Math.abs(v - w) > 0.03) diffCount++
      } else if (v !== w) diffCount++
    }
    for (const [k, v] of a) {
      if (!b.has(k)) diffCount++
    }
    pass('CAPTION T5 before/after diff empty', diffCount === 0, `diffKeys=${diffCount}`)
    try { fs.unlinkSync(tmpOut) } catch (e) {}
  }
  // no horizontal overflow across sizes
  let overflowBad = 0
  for (const [W, H] of CAP_SIZES) {
    const g = await runCaptionSize(W, H)
    if (g && g.docW > g.cliW + 1) overflowBad++
  }
  pass('CAPTION T5 no horizontal overflow', overflowBad === 0, `bad=${overflowBad}`)
  // caption variable cadence: must NOT update during pin sweeps
  await send('Emulation.setDeviceMetricsOverride', { width: 1917, height: 922, deviceScaleFactor: 1, mobile: false })
  await send('Page.navigate', { url: INTER_SRC })
  await waitInteriorsReady()
  await evalJS(send, `(() => { const L = window.__lenis; if (L) { try { L.destroy() } catch (e) {} } })()`).catch(() => {})
  await evalJS(send, `(() => {
    window.__capSetCount = 0
    const orig = CSSStyleDeclaration.prototype.setProperty
    CSSStyleDeclaration.prototype.setProperty = function (p, val) {
      if (p === '--caption-left') window.__capSetCount++
      return orig.call(this, p, val)
    }
  })()`)
  for (let passN = 0; passN < 2; passN++) {
    for (let i = 0; i <= 10; i++) await driveInteriors(i / 10)
  }
  const capSetCount = await evalJS(send, 'window.__capSetCount').catch(() => null)
  pass('CAPTION T5 caption var cached (no per-frame updates)', capSetCount !== null && capSetCount <= 4, `captionVarSets=${capSetCount}`)
} finally {
  ws.close()
}

console.log('\n--- SUMMARY ---')
const failed = results.filter((r) => !r.ok)
console.log(`total=${results.length} passed=${results.length - failed.length} failed=${failed.length}`)
for (const f of failed) console.log(`  ${f.t}: ${f.detail}`)
