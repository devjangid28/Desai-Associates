import { spawn } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchChrome, connectCDP, evalJS } from './lib/cdp.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const VITE_PORT = 5204
const CDP_PORT = 9314
let fail = 0
const PASS = (name, ok, detail = '') => {
  console.log((ok ? 'PASS' : 'FAIL') + ' ' + name + (detail ? '  ' + detail : ''))
  if (!ok) fail++
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const vite = spawn('npx', ['vite', '--port', String(VITE_PORT), '--strictPort'], { cwd: root, stdio: 'ignore', shell: true })
for (let i = 0; i < 60; i++) {
  try { const r = await fetch(`http://127.0.0.1:${VITE_PORT}/`); if (r.ok) break } catch {}
  await sleep(300)
}
const chrome = launchChrome(CDP_PORT, 'mbsq2', { w: 386, h: 800 })
const cdp = await connectCDP(CDP_PORT, 40000)
const { send } = cdp
await send('Page.enable')
await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 386, height: 800, deviceScaleFactor: 1, mobile: true, screenOrientation: { type: 'portraitPrimary', angle: 0 } })
await send('Page.addScriptToEvaluateOnNewDocument', { source: 'try { sessionStorage.setItem("hasVisited", "true") } catch(e) {}' })
await send('Page.navigate', { url: `http://127.0.0.1:${VITE_PORT}/` })
for (let i = 0; i < 160; i++) {
  const has = await evalJS(send, `!!document.querySelector('.mbs-flip--rightLeft')`, true).catch(() => false)
  if (has) break
  await sleep(250)
}
await sleep(2000)

const readFlip = (sel) =>
  evalJS(send, `(() => {
    const flip = document.querySelector('${sel}')
    const up = flip.querySelector('.mbs-flip__media--up')
    const base = flip.querySelector('.mbs-flip__media--down img')
    const r = flip.getBoundingClientRect()
    const clip = up.style.getPropertyValue('--clipPath')
    const m = new DOMMatrix(getComputedStyle(base).transform)
    const vis = getComputedStyle(up).visibility
    const cy = r.top + r.height / 2
    const eRight = document.elementFromPoint(382, cy)
    const eLeft = document.elementFromPoint(4, cy)
    const kind = (el) => el ? (el.closest('.mbs-flip__media--up') ? 'overlay' : el.closest('.mbs-flip__media--down') ? 'base' : 'other') : 'none'
    return {
      clip, scale: m.a, vis,
      topDoc: r.top + window.scrollY,
      eRight: kind(eRight), eLeft: kind(eLeft),
    }
  })()`)

const b1 = await readFlip('.mbs-flip--rightLeft')
const b2 = await readFlip('.mbs-flip--leftRight')
const ih = 800
const dbg = await evalJS(send, `(() => {
  const fn = window.__MBS_DEBUG__
  if (!fn) return null
  return fn().filter(t => t.cls.includes('mbs-flip')).map(t => ({ cls: t.cls, start: Math.round(t.start) }))
})()`)
console.log('TRIGGERS', JSON.stringify(dbg))
const trig = (cls) => {
  const t = dbg && dbg.find(x => x.cls.includes(cls))
  return t ? t.start : null
}
const s1 = trig('rightLeft') !== null ? trig('rightLeft') : b1.topDoc - 1.16 * ih
const s2 = trig('leftRight') !== null ? trig('leftRight') : b2.topDoc - 1.0 * ih
const e1 = s1 + 0.75 * ih
const e2 = s2 + 0.75 * ih

// a) before block
const yBefore = Math.max(0, s1 - 400)
await evalJS(send, `window.scrollTo(0, ${yBefore})`)
await sleep(2000)
const a1 = await readFlip('.mbs-flip--rightLeft')
const a2 = await readFlip('.mbs-flip--leftRight')
const parseInset = (clip, idx) => {
  if (!clip) return 0
  return parseFloat(clip.split(' ')[idx])
}
PASS('a before: block1 clip left 0%', parseInset(a1.clip, 3) === 0, a1.clip || '(unset=0)')
PASS('a before: block2 clip right 0%', parseInset(a2.clip, 1) === 0, a2.clip || '(unset=0)')
PASS('a before: base scale 1.2', Math.abs(a1.scale - 1.2) <= 0.02 && Math.abs(a2.scale - 1.2) <= 0.02, `s1=${a1.scale.toFixed(3)} s2=${a2.scale.toFixed(3)}`)

// b) mid-scroll (~progress 0.41 of block1)
const yMid = s1 + 0.41 * (e1 - s1)
await evalJS(send, `window.scrollTo(0, ${yMid})`)
await sleep(2000)
const b1m = await readFlip('.mbs-flip--rightLeft')
const b2m = await readFlip('.mbs-flip--leftRight')
PASS('b mid: block1 left inset ~83%', Math.abs(parseInset(b1m.clip, 3) - 83) <= 10, `${b1m.clip || '0%'} scale=${b1m.scale.toFixed(3)}`)
PASS('b mid: block2 right inset ~84%', Math.abs(parseInset(b2m.clip, 1) - 84) <= 10, `${b2m.clip || '0%'} scale=${b2m.scale.toFixed(3)}`)
PASS('b mid: base scale ~1.07', Math.abs(b1m.scale - 1.07) <= 0.08 && Math.abs(b2m.scale - 1.07) <= 0.08, `s1=${b1m.scale.toFixed(3)} s2=${b2m.scale.toFixed(3)}`)

// task 6 note: position where big block bottom sits at viewport middle (scrollY = topDoc + h - 400)
const yBottomMid = b1.topDoc + 268 - 400
const pBigAtBottomMid = (yBottomMid - s1) / (e1 - s1)
const pSmallAtBottomMid = (yBottomMid - s2) / (e2 - s2)
console.log(`NOTE: big bottom at viewport middle (scrollY=${yBottomMid}): big progress=${pBigAtBottomMid.toFixed(3)}, small progress=${pSmallAtBottomMid.toFixed(3)}`)

// c) end: DOM check at progress 1 (scroll past end)
await evalJS(send, `window.scrollTo(0, ${Math.max(e1, e2) + 400})`)
await sleep(2000)
const cf1 = await readFlip('.mbs-flip--rightLeft')
const cf2 = await readFlip('.mbs-flip--leftRight')
PASS('c end: block1 inset 100%', parseInset(cf1.clip, 3) === 100, cf1.clip)
PASS('c end: block2 inset 100%', parseInset(cf2.clip, 1) === 100, cf2.clip)
PASS('c end: base scale 1.000', Math.abs(cf1.scale - 1) <= 0.005 && Math.abs(cf2.scale - 1) <= 0.005, `s1=${cf1.scale.toFixed(3)} s2=${cf2.scale.toFixed(3)}`)
PASS('c end: overlays visibility hidden at progress 1', cf1.vis === 'hidden' && cf2.vis === 'hidden', `v1=${cf1.vis} v2=${cf2.vis}`)
// c) point checks at saturated, on-screen positions (inset 100%, progress ~0.78)
const yBigEnd = s1 + 0.78 * (e1 - s1)
await evalJS(send, `window.scrollTo(0, ${yBigEnd})`)
await sleep(2000)
const c1 = await readFlip('.mbs-flip--rightLeft')
const ySmallEnd = s2 + 0.78 * (e2 - s2)
await evalJS(send, `window.scrollTo(0, ${ySmallEnd})`)
await sleep(2000)
const c2 = await readFlip('.mbs-flip--leftRight')
PASS('c points: block1 inset 100% on screen', parseInset(c1.clip, 3) === 100, c1.clip)
PASS('c points: block2 inset 100% on screen', parseInset(c2.clip, 1) === 100, c2.clip)
PASS('c points: elementFromPoint(382) = base, (4) = base', c1.eRight === 'base' && c2.eLeft === 'base', `b1 right=${c1.eRight}, b2 left=${c2.eLeft}`)

// d) scroll back up
await evalJS(send, `window.scrollTo(0, ${yBefore})`)
await sleep(2000)
const d1 = await readFlip('.mbs-flip--rightLeft')
const d2 = await readFlip('.mbs-flip--leftRight')
PASS('d back: clip 0%, scale 1.2, overlay visible', parseInset(d1.clip, 3) === 0 && parseInset(d2.clip, 1) === 0 && Math.abs(d1.scale - 1.2) <= 0.02 && Math.abs(d2.scale - 1.2) <= 0.02 && d1.vis !== 'hidden' && d2.vis !== 'hidden', `c1=${d1.clip} c2=${d2.clip} s1=${d1.scale.toFixed(3)} s2=${d2.scale.toFixed(3)} v1=${d1.vis} v2=${d2.vis}`)

// desktop 1280 unchanged
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false })
await sleep(600)
const desk = await evalJS(send, `(() => ({
  mbs: getComputedStyle(document.querySelector('.mbs-section')).display,
  trm: getComputedStyle(document.querySelector('.trm-section')).display,
  old: getComputedStyle(document.querySelector('.mod-scroll__terms')).display,
  walk: !!document.querySelector('.wt-pin'),
  hero: !!document.querySelector('.demo-hero'),
  about: !!document.querySelector('.about-s'),
  mission: !!document.querySelector('.mission-s')
}))()`)
PASS('1280: mbs hidden, trm hidden, old terms visible, rest present', desk.mbs === 'none' && desk.trm === 'none' && desk.old !== 'none' && desk.walk && desk.hero && desk.about && desk.mission, JSON.stringify(desk))

console.log(`\nRESULT: ${fail === 0 ? 'ALL PASS' : fail + ' FAILURES'}`)
process.exit(fail === 0 ? 0 : 1)
