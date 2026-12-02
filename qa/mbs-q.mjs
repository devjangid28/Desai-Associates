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
const T = { bigW: 386, bigH: 268, smallW: 218, smallH: 182, cx: 193, dTop: 127, dBot: 41, font: 39, rowH: 92 }

const vite = spawn('npx', ['vite', '--port', String(VITE_PORT), '--strictPort'], { cwd: root, stdio: 'ignore', shell: true })
for (let i = 0; i < 60; i++) {
  try { const r = await fetch(`http://127.0.0.1:${VITE_PORT}/`); if (r.ok) break } catch {}
  await sleep(300)
}
const chrome = launchChrome(CDP_PORT, 'mbsq', { w: 386, h: 800 })
const cdp = await connectCDP(CDP_PORT, 40000)
const { send } = cdp
await send('Page.enable')
await send('Runtime.enable')
await send('Page.addScriptToEvaluateOnNewDocument', { source: 'try { sessionStorage.setItem("hasVisited", "true") } catch(e) {}' })
await send('Page.navigate', { url: `http://127.0.0.1:${VITE_PORT}/` })
for (let i = 0; i < 160; i++) {
  const has = await evalJS(send, `!!document.querySelector('.mbs-flip--rightLeft')`, true).catch(() => false)
  if (has) break
  await sleep(250)
}

const read = () =>
  evalJS(send, `(() => {
    const big = document.querySelector('.mbs-flip--rightLeft')
    const small = document.querySelector('.mbs-flip--leftRight')
    const car = document.querySelector('.mbs-carousel')
    const b = big.getBoundingClientRect()
    const s = small.getBoundingClientRect()
    const cb = getComputedStyle(big).zIndex
    const cs = getComputedStyle(small).zIndex
    const up1 = big.querySelector('.mbs-flip__media--up')
    const up2 = small.querySelector('.mbs-flip__media--up')
    const img1 = big.querySelector('.mbs-flip__media--down img')
    const img2 = small.querySelector('.mbs-flip__media--down img')
    const m1 = new DOMMatrix(getComputedStyle(img1).transform)
    const m2 = new DOMMatrix(getComputedStyle(img2).transform)
    const clip1 = up1.style.getPropertyValue('--clipPath')
    const clip2 = up2.style.getPropertyValue('--clipPath')
    return {
      w: window.innerWidth, y: window.scrollY,
      big: { t: b.top + window.scrollY, w: b.width, h: b.height },
      small: { t: s.top + window.scrollY, w: s.width, h: s.height, cx: s.left + s.width / 2, z: cs },
      bigZ: cb,
      strip: { fs: parseFloat(getComputedStyle(car).fontSize), h: car.getBoundingClientRect().height },
      clip1, clip2, scale1: m1.a, scale2: m2.a,
    }
  })()`)

// desktop hidden check
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false })
await sleep(400)
const desk = await evalJS(send, `(() => ({ display: getComputedStyle(document.querySelector('.mbs-section')).display, hero: !!document.querySelector('.demo-hero'), about: !!document.querySelector('.about-s'), walk: !!document.querySelector('.wt-pin') }))()`)
PASS('1280: section hidden, hero/about/walkthrough present', desk.display === 'none' && desk.hero && desk.about && desk.walk, JSON.stringify(desk))

await send('Emulation.setDeviceMetricsOverride', { width: 386, height: 800, deviceScaleFactor: 1, mobile: true, screenOrientation: { type: 'portraitPrimary', angle: 0 } })
await sleep(600)
await evalJS(send, `window.dispatchEvent(new Event('resize'))`)
await sleep(800)

const m0 = await read()
PASS('strip font 38-40px', m0.strip.fs >= 38 && m0.strip.fs <= 40, `fs=${m0.strip.fs}`)
PASS('strip row height 88-96px', m0.strip.h >= 88 && m0.strip.h <= 96, `h=${m0.strip.h}`)

const imgs = await evalJS(send, `(() => [...document.querySelectorAll('.mbs-flip__img')].map(im => ({ src: im.getAttribute('src'), w: im.naturalWidth, h: im.naturalHeight })))()`)
console.log('IMAGES', JSON.stringify(imgs))
PASS('all 4 images loaded (naturalWidth>0), no placeholders', imgs.length === 4 && imgs.every((im) => im.w > 0 && !/placeholder|project-j|shadow/.test(im.src)), imgs.map((im) => im.src.split('/').pop()).join(', '))

// strip movement over 500px (inside strip range)
const stripStart = await evalJS(send, `(() => { const c = document.querySelector('.mbs-carousel'); return c.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.6 })()`)
await evalJS(send, `window.scrollTo(0, ${Math.max(0, stripStart)})`)
await sleep(2000)
const wordX0 = await evalJS(send, `(() => document.querySelector('.mbs-carousel__text').getBoundingClientRect().x)()`)
await evalJS(send, `window.scrollTo(0, ${Math.max(0, stripStart) + 500})`)
await sleep(2000)
const wordX1 = await evalJS(send, `(() => document.querySelector('.mbs-carousel__text').getBoundingClientRect().x)()`)
const stripMove = wordX0 - wordX1
console.log('STRIP MOVE over 500px:', stripMove.toFixed(1))
PASS('strip moves ~150px per 500px scroll', Math.abs(stripMove - 150) <= 80, `${stripMove.toFixed(1)}px`)

// scroll big block top to ~200px below viewport top
const yBig = m0.big.t - 200
await evalJS(send, `window.scrollTo(0, ${yBig})`)
await sleep(2000)
const mid = await read()
PASS('big image 386x268 ±6', Math.abs(mid.big.w - T.bigW) <= 6 && Math.abs(mid.big.h - T.bigH) <= 6, `w=${mid.big.w.toFixed(1)} h=${mid.big.h.toFixed(1)}`)
PASS('small image 218x182 ±6', Math.abs(mid.small.w - T.smallW) <= 6 && Math.abs(mid.small.h - T.smallH) <= 6, `w=${mid.small.w.toFixed(1)} h=${mid.small.h.toFixed(1)}`)
PASS('small centred x=193 ±3', Math.abs(mid.small.cx - T.cx) <= 3, `cx=${mid.small.cx.toFixed(1)}`)
PASS('small top offset 127 ±8', Math.abs((mid.small.t - mid.big.t) - T.dTop) <= 8, `d=${(mid.small.t - mid.big.t).toFixed(1)}`)
PASS('small bottom overhang 41 ±8', Math.abs((mid.small.t + mid.small.h) - (mid.big.t + mid.big.h)) - T.dBot <= 8, `oh=${((mid.small.t + mid.small.h) - (mid.big.t + mid.big.h)).toFixed(1)}`)
PASS('small z above big', (parseInt(mid.small.z, 10) || 0) > (parseInt(mid.bigZ, 10) || 0), `small=${mid.small.z} big=${mid.bigZ}`)
const insetOf = (clip) => { const m = clip.match(/([\d.]+)%/g); return m ? parseFloat(m[m.length - 1]) : NaN }
const insetRight = (clip) => { const m = clip.match(/([\d.]+)%/g); return m ? parseFloat(m[1]) : NaN }
PASS('block1 wipe left-inset growing (right sliver)', insetOf(mid.clip1) > 20 && insetOf(mid.clip1) < 85, mid.clip1)
PASS('block2 wipe right-inset growing (left sliver)', insetRight(mid.clip2) > 20 && insetRight(mid.clip2) < 85, mid.clip2)

// near end
const yEnd = mid.big.t + mid.big.h - 400
await evalJS(send, `window.scrollTo(0, ${yEnd})`)
await sleep(2000)
const fin = await read()
PASS('block1 final left inset ~83', Math.abs(insetOf(fin.clip1) - 83) <= 6, fin.clip1)
PASS('block2 final right inset ~84', Math.abs(insetRight(fin.clip2) - 84) <= 6, fin.clip2)
PASS('base scales → ~1', Math.abs(fin.scale1 - 1) <= 0.02 && Math.abs(fin.scale2 - 1) <= 0.02, `s1=${fin.scale1.toFixed(3)} s2=${fin.scale2.toFixed(3)}`)

// reverse to start
await evalJS(send, `window.scrollTo(0, ${mid.big.t - 700})`)
await sleep(2000)
const rev = await read()
PASS('reverse returns insets ~0', insetOf(rev.clip1) <= 2 && insetOf(rev.clip2) <= 2, `${rev.clip1} / ${rev.clip2}`)
PASS('reverse returns scale ~1.2', Math.abs(rev.scale1 - 1.2) <= 0.02 && Math.abs(rev.scale2 - 1.2) <= 0.02, `s1=${rev.scale1.toFixed(3)} s2=${rev.scale2.toFixed(3)}`)

console.log(fail === 0 ? 'MBS-Q: ALL PASS' : `MBS-Q: ${fail} FAILURES`)
vite.kill()
chrome.kill()
process.exit(fail === 0 ? 0 : 1)
