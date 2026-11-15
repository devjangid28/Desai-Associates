// STEP 1 caption/h2 measurement. Records h2 metrics, per-line rects, "g" ink,
// caption internals and z-order at pin progress 0 / 0.5 / 1.
//   node qa/measure-caption.mjs --target=ref --w=1917 --h=922
//   node qa/measure-caption.mjs --target=mine --w=1917 --h=922 --port=4173
// Outputs qa/ref/caption-<target>-<W>x<H>.json and prints a vw/vh table.
import { writeFileSync } from 'node:fs'
import { launchChrome, connectCDP, evalJS, setViewport, wheel, waitStable, sleep } from './lib/cdp.mjs'

const argv = Object.fromEntries(process.argv.slice(2).map((a) => {
  const m = a.match(/^--([^=]+)=(.*)$/)
  return m ? [m[1], m[2]] : [a, true]
}))
const R = (v) => Math.round(v * 100) / 100
const TARGET = argv.target || 'ref'
const W = Number(argv.w || 1920)
const H = Number(argv.h || 1080)
const PORT = Number(argv.port || 4173)
const CDP = 9270 + (W % 100)
const URL = TARGET === 'ref' ? 'https://reposeresidence.com/' : `http://127.0.0.1:${PORT}/?debug=1`
const OUT = `C:\\Users\\DK\\Desktop\\interior design\\qa\\ref\\caption-${TARGET}-${W}x${H}.json`

const chrome = launchChrome(CDP, `caption-${TARGET}-${W}`, { w: W, h: H })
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
    // group text nodes by <br> boundaries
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
  o.stack = (() => {
    const ids = [['h2', h2], ['caption', caption], ['wide', document.querySelector('#interiors .rp-interior-wide')], ['tall', document.querySelector('#interiors .rp-interior-tall')], ['bedroom', document.querySelector('#interiors .rp-interior-bedroom')], ['eyebrow', document.querySelector('#interiors .rp-eyebrow')]]
    return ids.map(([k, el]) => el ? { k, z: cs(el, ['zIndex']).zIndex, display: cs(el, ['display']).display } : { k, z: null })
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
    const iw = document.querySelector('#interiors .rp-interior-wrap')
    let start = 0, dist = 0
    if (spacer) {
      const sr = spacer.getBoundingClientRect()
      start = sr.top + window.scrollY
      dist = spacer.offsetHeight - stage.offsetHeight
    } else if (iw) {
      const ir = iw.getBoundingClientRect()
      start = ir.top + window.scrollY
      dist = iw.offsetHeight - stage.offsetHeight
    }
    return JSON.stringify({ start: Math.round(start), dist: Math.round(dist), stageH: stage.offsetHeight })
  })()`)
  const P = JSON.parse(pin)

  const at = async (f) => {
    await driveTo(P.start + f * P.dist)
    await settle()
    return readSample()
  }

  const p0 = await at(0)
  const p05 = await at(0.5)
  const p1 = await at(1)

  const out = { target: TARGET, viewport: { w: W, h: H }, pin: P, progress0: p0, progress05: p05, progress1: p1 }
  writeFileSync(OUT, JSON.stringify(out, null, 1))

  const fmt = (s, pfx) => {
    if (!s) return
    const vw = (v) => R((v / s.iw) * 100)
    const vh = (v) => R((v / s.ih) * 100)
    console.log(`${pfx} [${s.iw}x${s.ih}]`)
    if (s.h2) console.log(`  h2 style: font=${s.h2.style.fontFamily.split(',')[0]} size=${s.h2.style.fontSize} weight=${s.h2.style.fontWeight} lh=${s.h2.style.lineHeight} ls=${s.h2.style.letterSpacing} ws=${s.h2.style.wordSpacing} color=${s.h2.style.color} z=${s.h2.style.zIndex}`)
    if (s.h2em) console.log(`  em: font=${s.h2em.style.fontFamily.split(',')[0]} size=${s.h2em.style.fontSize} style=${s.h2em.style.fontStyle} ls=${s.h2em.style.letterSpacing}`)
    s.lines.forEach((l, i) => console.log(`  line${i + 1}: x ${l.l}..${l.r} (${vw(l.l)}vw..${vw(l.r)}vw) w=${l.w}px (${vw(l.w)}vw) y ${l.t}..${l.b} (${vh(l.t)}vh..${vh(l.b)}vh)`))
    if (s.gInk) console.log(`  g ink: x ${s.gInk.l}..${s.gInk.r} (${vw(s.gInk.l)}vw..${vw(s.gInk.r)}vw) y ${s.gInk.t}..${s.gInk.b} (${vh(s.gInk.t)}vh..${vh(s.gInk.b)}vh)`)
    if (s.caption) console.log(`  caption: x ${s.caption.l}..${s.caption.r} (${vw(s.caption.l)}vw..${vw(s.caption.r)}vw) y ${s.caption.t}..${s.caption.b} (${vh(s.caption.t)}vh..${vh(s.caption.b)}vh) display=${s.caption.style.display} fdir=${s.caption.style.flexDirection} align=${s.caption.style.alignItems} gap=${s.caption.style.gap} pos=${s.caption.style.position} left=${s.caption.style.left} bottom=${s.caption.style.bottom} z=${s.caption.style.zIndex}`)
    if (s.capSpan) console.log(`  label: x ${s.capSpan.l}..${s.capSpan.r} (${vw(s.capSpan.l)}vw..${vw(s.capSpan.r)}vw) ycentre ${R((s.capSpan.t + s.capSpan.b) / 2)} (${vh(R((s.capSpan.t + s.capSpan.b) / 2))}vh) font=${s.capSpan.style.fontSize} ls=${s.capSpan.style.letterSpacing} tt=${s.capSpan.style.textTransform}`)
    if (s.capP) {
      console.log(`  paragraph: x ${s.capP.l}..${s.capP.r} (${vw(s.capP.l)}vw..${vw(s.capP.r)}vw) y ${s.capP.t}..${s.capP.b} (${vh(s.capP.t)}vh..${vh(s.capP.b)}vh) font=${s.capP.style.fontSize} lh=${s.capP.style.lineHeight}`)
      s.capP.lines.forEach((l, i) => console.log(`    p line${i + 1}: x ${l.l}..${l.r} y ${l.t}..${l.b} centreY ${R((l.t + l.b) / 2)} (${vh(R((l.t + l.b) / 2))}vh)`))
    }
    console.log('  stack:', s.stack.map((x) => `${x.k}:z${x.z}`).join(' '))
  }
  console.log('====', TARGET, W, 'x', H, 'pin=', JSON.stringify(P))
  fmt(p0, 'p0'); fmt(p05, 'p05'); fmt(p1, 'p1')
  console.log('saved', OUT)
} finally {
  ws.close()
  chrome.kill()
}
