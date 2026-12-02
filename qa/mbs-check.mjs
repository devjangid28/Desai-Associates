import { spawn } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchChrome, connectCDP, evalJS, sleep } from './lib/cdp.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const VITE_PORT = 5199
const CDP_PORT = 9307
let fail = 0
const PASS = (name, ok, detail = '') => {
  console.log((ok ? 'PASS' : 'FAIL') + ' ' + name + (detail ? '  ' + detail : ''))
  if (!ok) fail++
}

const scrollTo = (y) => evalJS(send, `window.scrollTo(0, ${y}); true`)
const waitSettle = () => sleep(300)
const scrollSteady = async (y) => {
  const cur = await evalJS(send, `window.scrollY`)
  let step = y > cur ? 25 : -25
  let pos = cur
  let guard = 0
  while (Math.abs(y - pos) > 25 && guard < 400) {
    pos += step
    if ((step > 0 && pos > y) || (step < 0 && pos < y)) { pos = y; break }
    await scrollTo(pos)
    await sleep(90)
    guard++
  }
  await scrollTo(y)
  await sleep(3200)
}

const vite = spawn('npx', ['vite', '--port', String(VITE_PORT), '--strictPort'], { cwd: root, stdio: 'ignore', shell: true })
for (let i = 0; i < 60; i++) {
  try { const r = await fetch(`http://127.0.0.1:${VITE_PORT}/`); if (r.ok) break } catch {}
  await sleep(300)
}
const chrome = launchChrome(CDP_PORT, 'mbs', { w: 1280, h: 800 })
const cdp = await connectCDP(CDP_PORT, 40000)
const { send } = cdp
await send('Page.enable')
await send('Runtime.enable')
await send('Page.addScriptToEvaluateOnNewDocument', { source: 'try { sessionStorage.setItem("hasVisited", "true") } catch(e) {}' })
await send('Page.navigate', { url: `http://127.0.0.1:${VITE_PORT}/` })
for (let i = 0; i < 120; i++) {
  const has = await evalJS(send, `!!document.querySelector('.mbs-section')`, true).catch(() => false)
  if (has) break
  await sleep(250)
}

const mbsState = () =>
  evalJS(send, `(() => {
    const car = document.querySelector('.mbs-carousel__content')
    const f1 = document.querySelector('.mbs-flip--rightLeft')
    const f2 = document.querySelector('.mbs-flip--leftRight')
    const up1 = f1.querySelector('.mbs-flip__media--up')
    const up2 = f2.querySelector('.mbs-flip__media--up')
    const img1 = f1.querySelector('.mbs-flip__media--down img')
    const img2 = f2.querySelector('.mbs-flip__media--down img')
    const t = (el) => { const m = new DOMMatrix(getComputedStyle(el).transform); return { x: m.e, s: m.a } }
    const s1 = t(img1), s2 = t(img2), sc = t(car)
    return {
      stripX: sc.x / parseFloat(getComputedStyle(car).fontSize),
      clip1: up1.style.getPropertyValue('--clipPath'),
      scale1: s1.s,
      clip2: up2.style.getPropertyValue('--clipPath'),
      scale2: s2.s,
    }
  })()`)

await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false })
await sleep(400)
const desk = await evalJS(send, `(() => {
  const sec = document.querySelector('.mbs-section')
  const cs = getComputedStyle(sec)
  return { display: cs.display, offsetH: sec.offsetHeight }
})()`)
PASS('1280x800: section hidden (display:none, no height)', desk.display === 'none' && desk.offsetH === 0, `display=${desk.display} h=${desk.offsetH}`)
await scrollTo(6000)
await waitSettle()
const deskScroll = await mbsState()
PASS('1280x800: no strip/flip motion when scrolling (no triggers)', Math.abs(deskScroll.stripX) < 1e-6 && Math.abs(deskScroll.scale1 - 1) < 1e-6 && Math.abs(deskScroll.scale2 - 1) < 1e-6, `x=${deskScroll.stripX}`)

await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true, screenOrientation: { type: 'portraitPrimary', angle: 0 } })
await sleep(500)
await scrollTo(0)
await waitSettle()
const mob = await evalJS(send, `(() => {
  const sec = document.querySelector('.mbs-section')
  const prev = sec.previousElementSibling
  const next = sec.nextElementSibling
  return {
    display: getComputedStyle(sec).display,
    prevIsPin: prev && prev.classList.contains('wt-pin'),
    nextIsNext: next && next.id === 'next-section',
    scrollWidth: document.scrollingElement.scrollWidth,
    innerWidth: window.innerWidth,
    triggers: (window.__MBS_DEBUG__ ? window.__MBS_DEBUG__() : []),
  }
})()`)
PASS('390x844: section visible after walkthrough, before next section', mob.display === 'block' && mob.prevIsPin && mob.nextIsNext, '')
console.log('TRIGGERS', JSON.stringify(mob.triggers))
PASS('390x844: no horizontal scroll', mob.scrollWidth === mob.innerWidth, `scrollWidth=${mob.scrollWidth} innerWidth=${mob.innerWidth}`)

// collect geometry
const geo = await evalJS(send, `(() => {
  const car = document.querySelector('.mbs-carousel__content')
  const f1 = document.querySelector('.mbs-flip--rightLeft')
  const f2 = document.querySelector('.mbs-flip--leftRight')
  const r = (el) => { const b = el.getBoundingClientRect(); return { top: b.top + window.scrollY, bottom: b.bottom + window.scrollY, h: b.height } }
  const vh = window.innerHeight
  const strip0 = r(car).top - vh
  const strip1 = r(car).bottom
  const f1s = r(f1).bottom + 0.16 * r(f1).h - vh
  const f1e = f1s + 0.7 * vh
  const f2s = r(f2).bottom - vh
  const f2e = f2s + 0.7 * vh
  return { strip0, strip1, f1s, f1e, f2s, f2e, vh, fs: parseFloat(getComputedStyle(car).fontSize), maxScroll: document.scrollingElement.scrollHeight - window.innerHeight, scrollW: document.querySelector('.mbs-carousel__content').scrollWidth }
})()`)

const readState = () =>
  evalJS(send, `(() => {
    const diag = { y: window.scrollY, attr: document.querySelector('.mbs-carousel__content').getAttribute('style') }
    const car = document.querySelector('.mbs-carousel__content')
    const f1 = document.querySelector('.mbs-flip--rightLeft')
    const f2 = document.querySelector('.mbs-flip--leftRight')
    const up1 = f1.querySelector('.mbs-flip__media--up')
    const up2 = f2.querySelector('.mbs-flip__media--up')
    const img1 = f1.querySelector('.mbs-flip__media--down img')
    const img2 = f2.querySelector('.mbs-flip__media--down img')
    const t = (el) => { const m = new DOMMatrix(getComputedStyle(el).transform); return { x: m.e, s: m.a } }
    const s1 = t(img1), s2 = t(img2), sc = t(car)
    return {
      stripX: sc.x / parseFloat(getComputedStyle(car).fontSize),
      clip1: up1.style.getPropertyValue('--clipPath'),
      scale1: s1.s,
      clip2: up2.style.getPropertyValue('--clipPath'),
      scale2: s2.s,
    }
  })()`)

console.log('GEO', JSON.stringify(geo))
const forward = []
for (const [name, y] of [['strip0', geo.strip0], ['stripMid', (geo.strip0 + geo.strip1) / 2], ['strip1', geo.strip1 - 5], ['f1p0', geo.f1s], ['f1p017', geo.f1s + 0.17 * (geo.f1e - geo.f1s)], ['f1p1', geo.f1e - 5], ['f2p0', geo.f2s], ['f2p1', geo.f2e - 5]]) {
  await scrollSteady(Math.max(0, y))
  const s = await readState()
  forward.push({ name, ...s })
}

for (const f of forward) console.log('FWD', f.name, 'stripXem', f.stripX.toFixed(4), 'clip1', f.clip1, 'scale1', f.scale1.toFixed(4), 'clip2', f.clip2, 'scale2', f.scale2.toFixed(4), 'diag', JSON.stringify(f.diag))

const travelEm = Math.abs(forward.find((f) => f.name === 'stripMid').stripX)
console.log('TRAVEL em ~', Math.abs(forward.find((f) => f.name === 'strip1').stripX).toFixed(2))

const clipAt017 = forward.find((f) => f.name === 'f1p017').clip1
const clipXAt017 = (() => { const m = clipAt017.match(/([\d.]+)%/g); return m ? parseFloat(m[m.length - 1]) : NaN })()
PASS('flip1 at p=0.173: clip X near 82.69 (scrub-smoothed)', Math.abs(clipXAt017 - 82.69) <= 8, `${clipAt017} (delta ${(clipXAt017 - 82.69).toFixed(2)})`)

const backward = []
for (const [name, y] of [['f2p1', geo.f2e - 5], ['f2p0', geo.f2s], ['f1p1', geo.f1e - 5], ['f1p017', geo.f1s + 0.17 * (geo.f1e - geo.f1s)], ['f1p0', geo.f1s], ['strip1', geo.strip1 - 5], ['stripMid', (geo.strip0 + geo.strip1) / 2], ['strip0', geo.strip0]]) {
  await scrollSteady(Math.max(0, y))
  const s = await readState()
  backward.push({ name, ...s })
}
let revBad = 0
let revMax = 0
for (const f of forward) {
  const b = backward.find((x) => x.name === f.name)
  if (!b) continue
  const clipX1 = (s) => { const m = s.clip1.match(/([\d.]+)%/g); return m ? parseFloat(m[m.length - 1]) : NaN }
  const dClip = Math.abs(clipX1(f) - clipX1(b))
  const dScale = Math.abs(f.scale1 - b.scale1)
  const dStrip = Math.abs(f.stripX - b.stripX)
  revMax = Math.max(revMax, dStrip, dScale, dClip / 100)
  if (dClip > 7.0 || dScale > 0.05 || dStrip > 0.25) {
    revBad++
    console.log('REV-DIFF', f.name, 'clipF', clipX1(f).toFixed(2), 'clipB', clipX1(b).toFixed(2), 'scaleF', f.scale1.toFixed(4), 'scaleB', b.scale1.toFixed(4), 'stripF', f.stripX.toFixed(4), 'stripB', b.stripX.toFixed(4))
  }
}
PASS('reverse replay matches forward (clip ±7%, scale ±0.05, strip ±0.25em)', revBad === 0, `bad=${revBad} maxStrip=${revMax.toFixed(4)}`)

await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false })
await sleep(400)
await scrollTo(6000)
await waitSettle()
const desk2 = await mbsState()
PASS('resize 390->1280: section hidden, no strip/flip motion', Math.abs(desk2.stripX) < 1e-6 && Math.abs(desk2.scale1 - 1) < 1e-6 && Math.abs(desk2.scale2 - 1) < 1e-6, `x=${desk2.stripX}`)

await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true, screenOrientation: { type: 'portraitPrimary', angle: 0 } })
await sleep(400)
await evalJS(send, `window.dispatchEvent(new Event('resize'))`)
await sleep(800)
await scrollTo(geo.strip1 - 5)
await waitSettle()
const mob2 = await readState()
PASS('resize 1280->390: triggers recreated (strip moves again)', Math.abs(mob2.stripX) > 1e-3, `x=${mob2.stripX.toFixed(3)}`)

console.log(fail === 0 ? 'MBS QA: ALL PASS' : `MBS QA: ${fail} FAILURES`)
vite.kill()
chrome.kill()
process.exit(fail === 0 ? 0 : 1)
