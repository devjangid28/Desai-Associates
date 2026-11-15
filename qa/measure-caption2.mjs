// STEP 1 v2: TRUE LIVE METRICS measurement.
// Measures, at pin progress 1: rendered platform fonts of h2/<em> (CDP
// CSS.getPlatformFontsForNode), per-line heading ink bounds (char-Range
// rects + pixel scan of heading-color pixels owned by h2), "g" ink box,
// caption rects, kitchen/bedroom/eyebrow rects.
//   node qa/measure-caption2.mjs --target=ref --w=1917 --h=922
//   node qa/measure-caption2.mjs --target=mine --w=1917 --h=922 --port=4173
// Outputs qa/ref/caption2-<target>-<W>x<H>.json and prints vw/vh table.
import { writeFileSync } from 'node:fs'
import { launchChrome, connectCDP, evalJS, setViewport, wheel, waitStable, sleep } from './lib/cdp.mjs'

const argv = Object.fromEntries(process.argv.slice(2).map((a) => {
  const m = a.match(/^--([^=]+)=(.*)$/)
  return m ? [m[1], m[2]] : [a, true]
}))
const R = (v) => Math.round(v * 100) / 100
const TARGET = argv.target || 'ref'
const W = Number(argv.w || 1917)
const H = Number(argv.h || 922)
const PORT = Number(argv.port || 4173)
const CDP = 9290 + (W % 100)
const URL = TARGET === 'ref' ? 'https://reposeresidence.com/' : `http://127.0.0.1:${PORT}/?debug=1`
const OUT = `C:\\Users\\DK\\Desktop\\interior design\\qa\\ref\\caption2-${TARGET}-${W}x${H}.json`

const chrome = launchChrome(CDP, `caption2-${TARGET}-${W}`, { w: W, h: H })
const { ws, send } = await connectCDP(CDP)

const READ = `
(() => {
  const R = (v) => Math.round(v * 100) / 100
  const rect = (el) => {
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { l: R(r.left), r: R(r.right), t: R(r.top), b: R(r.bottom), w: R(r.width), h: R(r.height) }
  }
  const cs = (el, props) => {
    if (!el) return null
    const c = getComputedStyle(el)
    const o = {}
    props.forEach((p) => { o[p] = c[p] })
    return o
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
  const props = ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'lineHeight', 'letterSpacing', 'wordSpacing', 'textTransform', 'color', 'opacity', 'zIndex', 'position', 'left', 'top', 'right', 'bottom', 'display', 'flexDirection', 'alignItems', 'gap', 'width', 'height']
  const o = {}
  o.sy = Math.round(window.scrollY)
  o.iw = window.innerWidth
  o.ih = window.innerHeight
  o.stage = stage ? { ...rect(stage), pos: cs(stage, ['position']).position } : null
  o.h2 = h2 ? { ...rect(h2), style: cs(h2, props) } : null
  o.h2em = h2em ? { ...rect(h2em), style: cs(h2em, ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'lineHeight', 'letterSpacing']) } : null
  o.lines = h2 ? lineRects(h2) : []
  o.gInk = h2 ? charRect(h2, 'g', 0) : null
  o.caption = caption ? { ...rect(caption), style: cs(caption, props) } : null
  o.capSpan = capSpan ? { ...rect(capSpan), style: cs(capSpan, props) } : null
  o.capP = capP ? { ...rect(capP), style: cs(capP, props), lines: lineRects(capP) } : null
  o.tall = rect(document.querySelector('#interiors .rp-interior-tall'))
  o.wide = rect(document.querySelector('#interiors .rp-interior-wide'))
  o.bedroom = rect(document.querySelector('#interiors .rp-interior-bedroom'))
  o.eyebrow = rect(document.querySelector('#interiors .rp-eyebrow'))
  o.stack = (() => {
    const ids = [['h2', h2], ['caption', caption], ['wide', document.querySelector('#interiors .rp-interior-wide')], ['tall', document.querySelector('#interiors .rp-interior-tall')], ['bedroom', document.querySelector('#interiors .rp-interior-bedroom')], ['eyebrow', document.querySelector('#interiors .rp-eyebrow')]]
    return ids.map(([k, el]) => el ? { k, z: cs(el, ['zIndex']).zIndex } : { k, z: null })
  })()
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
      const h2 = document.querySelector('.rp-interior-stage h2')
      const m1 = stage ? new DOMMatrix(getComputedStyle(stage).transform) : null
      const m2 = h2 ? new DOMMatrix(getComputedStyle(h2).transform) : null
      return [window.scrollY, m1 ? m1.f : -1, m2 ? m2.e : -1, m2 ? m2.f : -1].join('|')
    })()`)
  } catch { return null }
}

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

// ---- pixels: cream heading pixels whose topmost element is h2/em ----
const PIXEL_READ = `
(() => {
  const color = ${JSON.stringify(argv.color || 'rgb(240, 238, 230)')}
  const parse = (c) => {
    const m = c.match(/rgba?\\((\\d+)[,\\s]+(\\d+)[,\\s]+(\\d+)(?:[,\\s/]+([\\d.]+))?\\)/)
    return m ? [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]] : null
  }
  const near = (p, tol) => Math.abs(p[0] - tol[0]) <= 12 && Math.abs(p[1] - tol[1]) <= 12 && Math.abs(p[2] - tol[2]) <= 12
  const target = parse(color)
  const h2 = document.querySelector('#interiors .rp-interior-stage h2')
  if (!h2) return JSON.stringify({ ok: false })
  const rows = []
  const bandTop = Math.max(0, Math.floor(h2.getBoundingClientRect().top) - 10)
  const bandBot = Math.min(window.innerHeight, Math.ceil(h2.getBoundingClientRect().bottom) + 10)
  const step = 2
  for (let y = bandTop; y <= bandBot; y += step) {
    const xs = []
    for (let x = 0; x < window.innerWidth; x += 2) {
      const els = document.elementsFromPoint(x, y)
      let owned = false
      for (const el of els) {
        if (el === h2 || h2.contains(el)) { owned = true; break }
        if (el.tagName === 'IMG' || el.tagName === 'PICTURE' || el.tagName === 'CANVAS') break
      }
      if (!owned) continue
      const px = document.elementFromPoint(x, y)
      const p = parse(getComputedStyle(px).color)
      if (p && near(p, target)) xs.push(x)
    }
    if (xs.length) {
      rows.push({ y, l: xs[0], r: xs[xs.length - 1] })
    }
  }
  if (!rows.length) return JSON.stringify({ ok: true, rows: [] })
  const union = { l: Math.min(...rows.map(r => r.l)), r: Math.max(...rows.map(r => r.r)), t: rows[0].y, b: rows[rows.length - 1].y }
  // cluster rows into lines by vertical gaps > 12px
  const clusters = []
  let cur = [rows[0]]
  for (let i = 1; i < rows.length; i++) {
    if (rows[i].y - rows[i - 1].y > 12) { clusters.push(cur); cur = [] }
    cur.push(rows[i])
  }
  clusters.push(cur)
  const lines = clusters.map((cl) => ({
    l: Math.min(...cl.map(r => r.l)),
    r: Math.max(...cl.map(r => r.r)),
    t: cl[0].y,
    b: cl[cl.length - 1].y,
    rows: cl.length,
  }))
  return JSON.stringify({ ok: true, union, lines })
})()
`

async function pixelScan() {
  const r = await send('Page.captureScreenshot', { format: 'png', fromSurface: true })
  // scan from the DOM (screenshot already composed); colors read back from DOM
  const txt = await evalJS(send, PIXEL_READ)
  return JSON.parse(txt)
}

async function platformFonts(selector) {
  await send('DOM.enable')
  await send('CSS.enable')
  const doc = await send('DOM.getDocument', { depth: -1 })
  const q = await send('DOM.querySelector', { nodeId: doc.root.nodeId, selector })
  if (!q.nodeId) return null
  let fonts = null
  try {
    const res = await send('CSS.getPlatformFontsForNode', { nodeId: q.nodeId })
    fonts = (res.fonts || []).map((f) => ({ familyName: f.familyName, glyphCount: f.glyphCount, isCustomFont: f.isCustomFont }))
  } catch (e) {
    fonts = { error: String(e) }
  }
  return fonts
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
  if (!ready && TARGET === 'ref') {
    let mounted = false
    for (let i = 0; i < 1200 && !mounted; i++) {
      await wheel(send, 900)
      await sleep(35)
      if (i % 24 === 23) {
        await evalJS(send, `(() => { const b = document.querySelector('.fx-gate__skip'); if (b) b.click() })()`).catch(() => {})
        await sleep(800)
      }
      if (i % 40 === 39) {
        mounted = await evalJS(send, `(() => {
          const sec = document.querySelector('#interiors .rp-interior-stage')
          return !!sec && sec.getBoundingClientRect().width > 50
        })()`).catch(() => false)
      }
    }
    if (!mounted) throw new Error('reference section never mounted')
    await sleep(1500)
    for (let i = 0; i < 800; i++) {
      const sy = await evalJS(send, 'window.scrollY').catch(() => 0)
      if (sy <= 0) break
      await wheel(send, -900)
      await sleep(30)
    }
    await sleep(1500)
  }
  if (!ready && TARGET === 'mine') throw new Error('mine not ready')
  await sleep(2000)

  const pin = await evalJS(send, `(() => {
    const spacer = document.querySelector('#interiors .pin-spacer') || document.querySelector('.rp-interiors .pin-spacer')
    const stage = document.querySelector('#interiors .rp-interior-stage')
    let start = 0, dist = 0
    if (spacer) {
      const sr = spacer.getBoundingClientRect()
      start = sr.top + window.scrollY
      dist = spacer.offsetHeight - stage.offsetHeight
    } else {
      const iw = document.querySelector('#interiors .rp-interior-wrap')
      if (iw) {
        const ir = iw.getBoundingClientRect()
        start = ir.top + window.scrollY
        dist = iw.offsetHeight - stage.offsetHeight
      }
    }
    return JSON.stringify({ start: Math.round(start), dist: Math.round(dist), stageH: stage.offsetHeight })
  })()`)
  const P = JSON.parse(pin)

  await driveTo(P.start + P.dist)
  await settle()

  const sample = await readSample()
  const pixels = await pixelScan()
  const fontsH2 = await platformFonts('#interiors .rp-interior-stage h2')
  const fontsEm = await platformFonts('#interiors .rp-interior-stage h2 em')

  const out = { target: TARGET, viewport: { w: W, h: H }, pin: P, sample, pixels, fontsH2, fontsEm }
  writeFileSync(OUT, JSON.stringify(out, null, 1))

  const fmt = (s) => {
    if (!s) return
    const vw = (v) => R((v / s.iw) * 100)
    const vh = (v) => R((v / s.ih) * 100)
    console.log(`[${s.iw}x${s.ih}]`)
    if (s.h2) console.log(`  h2: font=${s.h2.style.fontFamily} size=${s.h2.style.fontSize} lh=${s.h2.style.lineHeight} ls=${s.h2.style.letterSpacing} color=${s.h2.style.color} z=${s.h2.style.zIndex}`)
    s.lines.forEach((l, i) => console.log(`  line${i + 1}: x ${l.l}..${l.r} (${vw(l.l)}vw..${vw(l.r)}vw) w=${l.w}px (${vw(l.w)}vw) y ${l.t}..${l.b} (${vh(l.t)}vh..${vh(l.b)}vh)`))
    if (s.gInk) console.log(`  g ink: x ${s.gInk.l}..${s.gInk.r} (${vw(s.gInk.l)}vw..${vw(s.gInk.r)}vw) y ${s.gInk.t}..${s.gInk.b} (${vh(s.gInk.t)}vh..${vh(s.gInk.b)}vh)`)
    if (s.caption) console.log(`  caption: x ${s.caption.l}..${s.caption.r} (${vw(s.caption.l)}vw..${vw(s.caption.r)}vw) y ${s.caption.t}..${s.caption.b} (${vh(s.caption.t)}vh..${vh(s.caption.b)}vh) pos=${s.caption.style.position} left=${s.caption.style.left} bottom=${s.caption.style.bottom} z=${s.caption.style.zIndex}`)
    if (s.capSpan) console.log(`  label: x ${s.capSpan.l}..${s.capSpan.r} (${vw(s.capSpan.l)}vw..${vw(s.capSpan.r)}vw) y ${s.capSpan.t}..${s.capSpan.b}`)
    if (s.capP) {
      console.log(`  paragraph: x ${s.capP.l}..${s.capP.r} (${vw(s.capP.l)}vw..${vw(s.capP.r)}vw) y ${s.capP.t}..${s.capP.b} font=${s.capP.style.fontSize} lh=${s.capP.style.lineHeight}`)
      s.capP.lines.forEach((l, i) => console.log(`    p line${i + 1}: x ${l.l}..${l.r} y ${l.t}..${l.b} centreY ${R((l.t + l.b) / 2)} (${vh(R((l.t + l.b) / 2))}vh)`))
    }
    if (s.tall) console.log(`  kitchen(tall): x ${s.tall.l}..${s.tall.r} (${vw(s.tall.l)}vw..${vw(s.tall.r)}vw) y ${s.tall.t}..${s.tall.b}`)
    if (s.bedroom) console.log(`  bedroom: x ${s.bedroom.l}..${s.bedroom.r} (${vw(s.bedroom.l)}vw..${vw(s.bedroom.r)}vw) y ${s.bedroom.t}..${s.bedroom.b}`)
    if (s.eyebrow) console.log(`  eyebrow: x ${s.eyebrow.l}..${s.eyebrow.r} (${vw(s.eyebrow.l)}vw..${vw(s.eyebrow.r)}vw) y ${s.eyebrow.t}..${s.eyebrow.b}`)
    console.log('  stack:', s.stack.map((x) => `${x.k}:z${x.z}`).join(' '))
  }
  console.log('====', TARGET, W, 'x', H, 'pin=', JSON.stringify(P))
  fmt(sample)
  if (pixels.ok) {
    console.log('  pixel ink union:', pixels.union ? `x ${pixels.union.l}..${pixels.union.r} y ${pixels.union.t}..${pixels.union.b}` : 'none')
    pixels.lines.forEach((l, i) => console.log(`  pixel line${i + 1}: x ${l.l}..${l.r} y ${l.t}..${l.b} rows=${l.rows}`))
  }
  console.log('  fonts h2:', JSON.stringify(fontsH2))
  console.log('  fonts em :', JSON.stringify(fontsEm))
  console.log('saved', OUT)
} finally {
  ws.close()
  chrome.kill()
}
