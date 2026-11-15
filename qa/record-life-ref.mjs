// STEP 1: record the live reference (#life, rp-index on reposeresidence.com).
// Real wheel + mouse events. Outputs qa/ref/collection-<W>x<H>.json and screenshots.
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { launchChrome, connectCDP, evalJS, wheel, mouseMove, sleep } from './lib/cdp.mjs'

const argv = Object.fromEntries(process.argv.slice(2).map((a) => {
  const m = a.match(/^--([^=]+)=(.*)$/)
  return m ? [m[1], m[2]] : [a, true]
}))
const W = Number(argv.w || 1920)
const H = Number(argv.h || 1080)
const PORT = 9260 + (W % 100)
const URL = argv.live ? 'https://reposeresidence.com/' : 'file:///C:/Users/DK/Desktop/interior%20design/qa/ref/life-harness.html'
const OUT_DIR = 'C:\\Users\\DK\\Desktop\\interior design\\qa\\ref'
const OUT = `${OUT_DIR}\\collection-${W}x${H}.json`
mkdirSync(OUT_DIR, { recursive: true })

const chrome = launchChrome(PORT, `ref-life-${W}`, { w: W, h: H })
const { send } = await connectCDP(PORT)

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
  const q = (s) => document.querySelector('#life ' + s)
  const section = document.querySelector('#life')
  const head = q('.rp-index-head')
  const stage = q('.rp-index-stage')
  const list = q('.rp-index-list')
  const foot = q('.rp-index-foot')
  const title = q('.rp-index-title')
  const lead = q('.rp-index-lead')
  const eyebrow = q('.rp-eyebrow')
  const clampSpans = title ? [...title.querySelectorAll('.rp-clip > span')] : []
  const rows = [...document.querySelectorAll('#life .rp-index-row')]
  const plates = [...document.querySelectorAll('#life .rp-index-plate')]
  const linkBtn = foot ? foot.querySelector('.rp-text-link') : null
  const micro = foot ? foot.querySelector('.rp-micro') : null
  const FONT = ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'textTransform', 'color', 'opacity', 'background', 'backgroundColor', 'borderRadius', 'borderTopWidth', 'borderTopStyle', 'borderTopColor', 'borderBottomColor', 'position', 'transform', 'transition', 'gridTemplateColumns', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'marginTop', 'aspectRatio', 'maxHeight', 'top', 'minHeight', 'gap', 'alignItems', 'justifyContent', 'whiteSpace', 'objectFit', 'objectPosition', 'display', 'flexDirection', 'overflow']
  const shown = plates.map((p, i) => p.hasAttribute('data-shown') ? i : null).filter((v) => v !== null)
  const active = rows.map((r, i) => r.hasAttribute('data-active') ? i : null).filter((v) => v !== null)
  const o = {}
  o.sy = Math.round(window.scrollY)
  o.iw = window.innerWidth
  o.ih = window.innerHeight
  o.dpr = window.devicePixelRatio
  o.docH = document.documentElement.scrollHeight
  o.docW = document.documentElement.scrollWidth
  o.loaded = document.fonts.status
  o.section = section ? { ...rect(section), cls: section.className, id: section.id, chapter: section.dataset.chapter, styles: cs(section, FONT) } : null
  o.head = head ? { ...rect(head), styles: cs(head, FONT) } : null
  o.stage = stage ? { ...rect(stage), styles: cs(stage, FONT) } : null
  o.list = list ? { ...rect(list), cls: list.className, styles: cs(list, FONT) } : null
  o.foot = foot ? { ...rect(foot), styles: cs(foot, FONT) } : null
  o.title = title ? { ...rect(title), styles: cs(title, FONT), lines: clampSpans.map((s) => ({ rect: rect(s), tf: mx(s), op: s.style.opacity })) } : null
  o.lead = lead ? { ...rect(lead), tf: mx(lead), styles: cs(lead, FONT) } : null
  o.eyebrow = eyebrow ? { ...rect(eyebrow), styles: cs(eyebrow, FONT), span: eyebrow.querySelector('span') ? rect(eyebrow.querySelector('span')) : null, i: eyebrow.querySelector('i') ? { ...rect(eyebrow.querySelector('i')), styles: cs(eyebrow.querySelector('i'), FONT) } : null } : null
  o.link = linkBtn ? { ...rect(linkBtn), styles: cs(linkBtn, FONT), spans: [...linkBtn.querySelectorAll('span')].map((s) => ({ rect: rect(s), styles: cs(s, FONT) })) } : null
  o.micro = micro ? { ...rect(micro), styles: cs(micro, FONT) } : null
  o.rows = rows.map((r, i) => {
    const num = r.querySelector('.rp-index-num')
    const name = r.querySelector('.rp-index-name')
    const group = r.querySelector('.rp-index-group')
    const note = r.querySelector('.rp-index-note')
    return {
      i,
      dataRow: r.dataset.row,
      rect: rect(r),
      styles: cs(r, FONT),
      active: r.hasAttribute('data-active'),
      num: num ? { ...rect(num), text: num.textContent, styles: cs(num, FONT) } : null,
      name: name ? { ...rect(name), text: name.textContent, styles: cs(name, FONT) } : null,
      group: group ? { ...rect(group), text: group.textContent, styles: cs(group, FONT) } : null,
      note: note ? { ...rect(note), text: note.textContent, styles: cs(note, FONT) } : null,
    }
  })
  o.plates = plates.map((p, i) => ({
    i,
    plate: p.dataset.plate,
    shown: p.hasAttribute('data-shown'),
    rect: rect(p),
    styles: cs(p, FONT),
    img: p.querySelector('img') ? { rect: rect(p.querySelector('img')), loading: p.querySelector('img').loading, fetchPriority: p.querySelector('img').fetchPriority, styles: cs(p.querySelector('img'), FONT) } : null,
  }))
  o.shown = shown
  o.active = active
  o.isLive = list ? list.classList.contains('is-live') : null
  return o
})()
`

const settle = async (ms = 260) => { await sleep(ms) }

async function scrollUntilLife() {
  const t0 = Date.now()
  while (Date.now() - t0 < 90000) {
    const found = await evalJS(send, `!!document.querySelector('#life')`, true)
    if (found) return true
    await wheel(send, 220, W / 2, H / 2)
    await sleep(120)
  }
  return false
}

async function captureEntrance() {
  const samples = []
  let last = 0
  while (Date.now() - last < 2200) {
    if (!(await evalJS(send, `!!document.querySelector('#life .rp-index-title')`, true))) { await sleep(20); continue }
    const s = await evalJS(send, `(() => {
      const el = document.querySelector('#life .rp-index-title .rp-clip > span')
      const lead = document.querySelector('#life .rp-index-lead')
      const foot = document.querySelector('#life .rp-index-foot')
      const m = el ? new DOMMatrix(getComputedStyle(el).transform) : null
      const lc = lead ? getComputedStyle(lead) : null
      const fc = foot ? getComputedStyle(foot) : null
      const list = document.querySelector('#life .rp-index-list')
      return {
        t: Date.now(),
        yPercent: m ? Math.round((m.f / el.getBoundingClientRect().height) * 100 - 100) : null,
        opacity: el ? getComputedStyle(el).opacity : null,
        leadOp: lc ? lc.opacity : null,
        leadY: lc && lc.transform !== 'none' ? new DOMMatrix(lc.transform).f : 0,
        footOp: fc ? fc.opacity : null,
        footY: fc && fc.transform !== 'none' ? new DOMMatrix(fc.transform).f : 0,
        isLive: list ? list.classList.contains('is-live') : null,
        shown: [...document.querySelectorAll('#life .rp-index-plate')].map((p, i) => p.hasAttribute('data-shown') ? i : null).filter(v => v !== null),
      }
    })()`, true)
    if (s && (samples.length === 0 || s.t - samples[samples.length - 1].t > 55)) {
      samples.push(s)
    }
    last = Date.now()
    await sleep(30)
  }
  return samples
}

async function probeHover() {
  const out = {}
  // find row centers
  const centers = await evalJS(send, `(() => {
    const rows = [...document.querySelectorAll('#life .rp-index-row')]
    return rows.map((r) => {
      const b = r.getBoundingClientRect()
      return { x: Math.round(b.left + b.width / 2), y: Math.round(b.top + b.height / 2), i: r.dataset.row }
    })
  })()`, true)
  out.rowCenters = centers
  const readState = () => evalJS(send, `(() => ({
    shown: [...document.querySelectorAll('#life .rp-index-plate')].map((p, i) => p.hasAttribute('data-shown') ? i : null).filter(v => v !== null),
    active: [...document.querySelectorAll('#life .rp-index-row')].map((r, i) => r.hasAttribute('data-active') ? i : null).filter(v => v !== null),
    sy: Math.round(window.scrollY),
  }))()`, true)
  out.initial = await readState()
  // move mouse to row 0 center
  if (centers && centers.length) {
    await mouseMove(send, centers[0].x, centers[0].y)
    await settle(500)
    out.afterHoverRow0 = await readState()
    const mid = centers[Math.min(5, centers.length - 1)]
    await mouseMove(send, mid.x, mid.y)
    await settle(500)
    out.afterHoverRow5 = await readState()
    const last = centers[centers.length - 1]
    await mouseMove(send, last.x, last.y)
    await settle(500)
    out.afterHoverRow11 = await readState()
    // move away from list (top-left corner)
    await mouseMove(send, 20, 20)
    await settle(600)
    out.afterLeave = await readState()
    // idle 6s
    await sleep(6200)
    out.afterIdle6s = await readState()
  }
  return out
}

async function probeKeyboard() {
  const out = {}
  const before = await evalJS(send, `document.activeElement ? document.activeElement.tagName + '.' + document.activeElement.className : null`, true)
  // press Tab a few times
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 })
  await settle(200)
  out.afterTab1 = await evalJS(send, `document.activeElement ? document.activeElement.tagName + '.' + document.activeElement.className + '#' + (document.activeElement.id || '') : null`, true)
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 })
  await settle(200)
  out.afterTab2 = await evalJS(send, `document.activeElement ? document.activeElement.tagName + '.' + document.activeElement.className + '#' + (document.activeElement.id || '') : null`, true)
  out.before = before
  return out
}

async function probeScrollLinked() {
  const out = { samples: [] }
  const ih = H
  const lineY = 0.62 * ih
  const read = () => evalJS(send, `(() => {
    const rows = [...document.querySelectorAll('#life .rp-index-row')]
    const plates = [...document.querySelectorAll('#life .rp-index-plate')]
    const stage = document.querySelector('#life .rp-index-stage')
    const section = document.querySelector('#life')
    const rowsTop = rows.map(r => Math.round(r.getBoundingClientRect().top))
    const rowsBottom = rows.map(r => Math.round(r.getBoundingClientRect().bottom))
    return {
      sy: Math.round(window.scrollY),
      active: rows.map((r, i) => r.hasAttribute('data-active') ? i : null).filter(v => v !== null),
      shown: plates.map((p, i) => p.hasAttribute('data-shown') ? i : null).filter(v => v !== null),
      rowsTop, rowsBottom,
      stageTop: Math.round(stage.getBoundingClientRect().top),
      sectionTop: Math.round(section.getBoundingClientRect().top),
      sectionBottom: Math.round(section.getBoundingClientRect().bottom),
    }
  })()`, true)
  // ensure the life section is on screen (scroll down from top of page in steps)
  let y = await evalJS(send, `Math.round(window.scrollY)`, true)
  let guard = 0
  while (y < 40000 && guard < 400) {
    await wheel(send, 180, W / 2, H / 2)
    await settle(170)
    y = await evalJS(send, `Math.round(window.scrollY)`, true)
    const st = await read()
    if (st.rowsTop.length && st.rowsTop[0] < ih && st.rowsBottom[st.rowsBottom.length - 1] > 0) {
      out.samples.push({ ...st, lineY: Math.round(lineY) })
    }
    guard++
  }
  out.maxScrollY = y
  out.last = await read()
  return out
}

async function screenshot(tag) {
  const r = await send('Page.captureScreenshot', { format: 'png' })
  const file = `${OUT_DIR}\\collection-${W}x${H}-${tag}.png`
  writeFileSync(file, Buffer.from(r.data, 'base64'))
  return file
}

// ---------- run ----------
await send('Page.enable')
await send('Runtime.enable')
await send('Page.navigate', { url: URL })
let found = true
if (argv.live) {
  found = await scrollUntilLife()
} else {
  await sleep(3000)
}
const result = { url: URL, W, H, found, mode: argv.live ? 'live' : 'harness' }
if (!found) {
  result.error = 'life section never appeared'
  writeFileSync(OUT, JSON.stringify(result, null, 2))
  chrome.kill()
  process.exit(1)
}

// entrance animation samples (fast poll from first sighting)
result.entrance = await captureEntrance()
await settle(1800)

// settled geometry
result.settled = await evalJS(send, READ, true)

// screenshots
result.shots = {}
result.shots.top = await screenshot('top')
await wheel(send, 600, W / 2, H / 2)
await settle(800)
result.shots.scrolled = await screenshot('scrolled')

// hover probes
result.hover = await probeHover()

// keyboard probe
result.keyboard = await probeKeyboard()

// full scroll-linked pass (from wherever we are: scroll down through)
result.scroll = await probeScrollLinked()

// after scrolling back up to the top of life, check the stage unsticks / plate returns
await wheel(send, -600, W / 2, H / 2)
await settle(1000)
result.afterScrollUp = await evalJS(send, READ, true)

writeFileSync(OUT, JSON.stringify(result, null, 2))
console.log('WROTE', OUT)
chrome.kill()
