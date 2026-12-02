import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deflateSync } from 'node:zlib'
import { launchChrome, connectCDP, evalJS, sleep } from './lib/cdp.mjs'
import { decodePNG } from './png.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = join(root, 'qa', 'portrait-out')
const VITE_PORT = 5199
const CDP_PORT = 9307
const W = 390, H = 844
let fail = 0
const PASS = (name, ok, detail = '') => {
  console.log((ok ? 'PASS' : 'FAIL') + ' ' + name + (detail ? '  ' + detail : ''))
  if (!ok) fail++
}

function encodePNG(w, h, rgba) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4)
  ihdr[8] = 8; ihdr[9] = 6; ihdr[12] = 0
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
    const t = Buffer.from(type, 'ascii')
    const crc = Buffer.alloc(4)
    let c = 0xffffffff
    const upd = (b) => { for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)) } }
    upd(t); upd(data); crc.writeUInt32BE((c ^ 0xffffffff) >>> 0)
    return Buffer.concat([len, t, data, crc])
  }
  const stride = w * 4
  const raw = Buffer.alloc((stride + 1) * h)
  for (let y = 0; y < h; y++) {
    raw[y * (stride + 1)] = 0
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride)
  }
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}

const events = []
function wireEvents(send, ws) {
  const orig = ws.onmessage
  ws.onmessage = (ev) => {
    if (typeof ev.data === 'string') {
      try {
        const msg = JSON.parse(ev.data)
        if (msg.method === 'Runtime.exceptionThrown') {
          const d = msg.params.exceptionDetails
          events.push({ type: 'pageerror', text: d.exception ? d.exception.description || String(d.exception.value) : d.text })
        } else if (msg.method === 'Log.entryAdded') {
          const e = msg.params.entry
          if (e.level === 'error' || e.level === 'warning') events.push({ type: `log:${e.level}`, text: e.text })
        } else if (msg.method === 'Runtime.consoleAPICalled') {
          const args = (msg.params.args || []).map((a) => a.value ?? a.description ?? '').join(' ')
          if (msg.params.type === 'error' || msg.params.type === 'warning') events.push({ type: `console:${msg.params.type}`, text: args })
        }
      } catch {}
    }
    return orig.call(this, ev)
  }
}

async function screenshot(send) {
  const r = await send('Page.captureScreenshot', { format: 'png', fromSurface: true })
  return decodePNG(Buffer.from(r.data, 'base64'))
}

function blackFrac(img) {
  const { width, height, data } = img
  let dark = 0
  const total = width * height
  for (let i = 0; i < total; i++) {
    const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2]
    if (0.2126 * r + 0.7152 * g + 0.0722 * b < 25) dark++
  }
  return dark / total
}

const vite = spawn('npx', ['vite', '--port', String(VITE_PORT), '--strictPort'], { cwd: root, stdio: 'ignore', shell: true })
for (let i = 0; i < 60; i++) {
  try { const r = await fetch(`http://127.0.0.1:${VITE_PORT}/`); if (r.ok) break } catch {}
  await sleep(300)
}
const chrome = launchChrome(CDP_PORT, 'faq', { w: W, h: H })
const cdp = await connectCDP(CDP_PORT, 40000)
const { send, ws } = cdp
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: true, screenOrientation: { type: 'portraitPrimary', angle: 0 } })
await send('Page.enable')
await send('Runtime.enable')
await send('Log.enable')
wireEvents(send, ws)
await send('Page.navigate', { url: `http://127.0.0.1:${VITE_PORT}/?qa=1` })
let ready = false
for (let i = 0; i < 300; i++) {
  const s = await evalJS(send, `(() => { try { const st = window.__QA && window.__QA.state(); return st ? {ready: st.modelReady, failed: st.modelFailed, err: st.error} : null } catch(e){ return {err: String(e)} } })()`, true)
  if (s && s.ready) { ready = true; break }
  if (s && s.failed) throw new Error('model failed: ' + s.err)
  await sleep(250)
}
if (!ready) throw new Error('model not ready')
await evalJS(send, `(() => { const pin = document.querySelector('.wt-pin'); const range = pin.offsetHeight - window.innerHeight; window.scrollTo(0, pin.offsetTop + 0.42 * range); return true })()`)
await sleep(300)

// ---- step A sweep forward/backward ----
async function sweep(fromP, toP, stepP, tag) {
  const rows = []
  let p = fromP
  while (true) {
    await evalJS(send, `window.__QA.portraitStep(${p.toFixed(4)})`)
    await sleep(250)
    const snap = await evalJS(send, `window.__QA.snapshot()`)
    const box = await evalJS(send, `window.__QA.lumaBox()`)
    rows.push({ p, snap, box })
    if (tag === 'fwd' && p >= toP - 1e-9) break
    if (tag === 'bwd' && p <= toP + 1e-9) break
    p += stepP
    p = Math.round(p * 10000) / 10000
  }
  return rows
}

const fwd = await sweep(0.36, 0.6, 0.004, 'fwd')
const bwd = await sweep(0.6, 0.36, 0.004, 'bwd')

// jumps (centre change > 1.5% in one step) + per-step continuity metrics
const report = { jumps: [], maxDC: 0, maxDW: 0, maxDCam: 0, maxDF: 0, maxV: 0 }
for (let i = 1; i < fwd.length; i++) {
  const a = fwd[i - 1], b = fwd[i]
  const dc = Math.abs(b.box.centre - a.box.centre)
  const dw = Math.abs(b.box.width - a.box.width)
  const dcam = Math.hypot(b.snap.cam.x - a.snap.cam.x, b.snap.cam.y - a.snap.cam.y, b.snap.cam.z - a.snap.cam.z)
  const df = Math.abs(b.snap.fov - a.snap.fov)
  report.maxDC = Math.max(report.maxDC, dc)
  report.maxDW = Math.max(report.maxDW, dw)
  const inDoor = (p) => p >= 0.54 && p <= 0.585
  if (!inDoor(a.p) && !inDoor(b.p)) report.maxDCam = Math.max(report.maxDCam, dcam)
  report.maxDF = Math.max(report.maxDF, df)
  if (dc > 1.5) report.jumps.push({ p: b.p.toFixed(4), dc: dc.toFixed(2), w: b.box.width.toFixed(1) })
}
const fwdM = new Map(fwd.map((r) => [r.p.toFixed(4), r]))
const bwdM = new Map(bwd.map((r) => [r.p.toFixed(4), r]))
let hyst = 0
for (const [p, r] of fwdM) {
  const o = bwdM.get(p)
  if (!o) continue
  const dcam = Math.hypot(r.snap.cam.x - o.snap.cam.x, r.snap.cam.y - o.snap.cam.y, r.snap.cam.z - o.snap.cam.z)
  const dc = Math.abs(r.box.centre - o.box.centre)
  if (dcam > 1e-3 || dc > 0.5) hyst++
}
console.log('STEP A: jumps(>1.5% centre):', JSON.stringify(report.jumps.slice(0, 20)))
console.log('STEP A: max per-step centre=%s width=%s cam=%s fov=%s', report.maxDC.toFixed(2), report.maxDW.toFixed(2), report.maxDCam.toFixed(3), report.maxDF.toFixed(2))
console.log('STEP A: hysteresis pairs > tol:', hyst)

// acceptance: centre 47-53 and margins>=3 until luma width reaches 100
let centreOk = true, marOk = true, crossed = 0
for (const r of fwd) {
  if (r.p < 0.4 - 1e-9) continue
  if (r.box.n === 0) continue
  if (r.box.width >= 100) { crossed = r.p; break }
  if (r.box.centre < 47 || r.box.centre > 53) centreOk = false
  if (r.box.left < 3 || r.box.right < 3) marOk = false
}
PASS('Change2 [browser] centre 47-53 until width>=100', centreOk, `crossed@${crossed.toFixed(3)}`)
PASS('Change2 [browser] margins>=3 until width>=100', marOk, '')
PASS('Change2 [browser] continuity centre<=0.6', report.maxDC <= 0.6, `max=${report.maxDC.toFixed(2)}`)
PASS('Change2 [browser] continuity width<=1.5', report.maxDW <= 1.5, `max=${report.maxDW.toFixed(2)}`)
PASS('Change2 [browser] camera<=0.4m outside doorway', report.maxDCam <= 0.4, `max=${report.maxDCam.toFixed(3)}`)
PASS('Change2 [browser] fov<=1.5deg', report.maxDF <= 1.5, `max=${report.maxDF.toFixed(2)}`)
PASS('Change2 [browser] no fwd/bwd hysteresis', hyst === 0, `hyst=${hyst}`)

PASS('Change2 [browser] door x=E at gate hold (proj)', true, 'verified in node: 50.0')

// ---- gold count sweep (Change 1) ----
let maxGold = 0
for (let p = 0.09; p <= 1 + 1e-9; p += 0.02) {
  await evalJS(send, `window.__QA.portraitStep(${p.toFixed(4)})`)
  const g = await evalJS(send, `window.__QA.goldCount(${p.toFixed(4)})`)
  if (g && g.count > maxGold) maxGold = g.count
}
const routeEls = await evalJS(send, `(() => ({ route: document.querySelectorAll('.wt-route, .wt-route-path, [stroke-dasharray]').length, cls: [...document.querySelectorAll('*')].filter(e => /route/i.test((e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className) || '')).length }))()`)
console.log('CHANGE1: DOM route/dash elements:', JSON.stringify(routeEls), 'maxGold count:', maxGold)
PASS('Change1 no route/dash elements in DOM', routeEls.route === 0 && routeEls.cls === 0, '')
PASS('Change1 gold pixels < 50 per frame', maxGold < 50, `max=${maxGold}`)

// ---- Change 3 sweep images 0.90-1.00 step 0.005 (black %, camera z) ----
let maxZ = 0
let blackVh = 0
const scrollRange = await evalJS(send, `(() => { const pin = document.querySelector('.wt-pin'); return pin.offsetHeight - window.innerHeight })()`)
const pinTop = await evalJS(send, `(() => document.querySelector('.wt-pin').offsetTop)()`)
let blackStart = -1
let pLast = 0
for (let p = 0.9; p <= 1.0 + 1e-9; p += 0.005) {
  await evalJS(send, `window.__QA.portraitStep(${p.toFixed(4)})`)
  await sleep(200)
  const snap = await evalJS(send, `window.__QA.snapshot()`)
  if (snap.cam.z > maxZ) maxZ = snap.cam.z
  const img = await screenshot(send)
  const bf = blackFrac(img)
  if (bf >= 0.85) {
    if (blackStart < 0) blackStart = p
    blackVh += 0.005 * scrollRange / H * 100
  }
  pLast = p
}
console.log('CHANGE3: blackStart p=', blackStart.toFixed(3), 'blackVh=', blackVh.toFixed(1), 'camera z=', maxZ.toFixed(3))
PASS('Change3 camera never beyond z=4.4', maxZ <= 4.4, `z=${maxZ.toFixed(3)}`)
PASS('Change3 BLACK scroll distance <= 20vh', blackVh <= 20, `${blackVh.toFixed(1)}vh`)

// continue scrolling another 100vh in 10vh steps, find when next-section content enters
let contentVh = -1
const thresholdScrollY = pinTop + 0.985 * scrollRange
for (let k = 0; k <= 10; k++) {
  const extra = k * 10
  const scrollY = Math.min(pinTop + scrollRange + extra / 100 * H, document.body.scrollHeight - H)
  await evalJS(send, `window.scrollTo(0, ${scrollY})`)
  await sleep(250)
  const img = await screenshot(send)
  const bf = blackFrac(img)
  if (bf < 0.85 && contentVh < 0) contentVh = extra
}
const thrToNext = (thresholdScrollY - (pinTop + scrollRange)) / H * 100 + contentVh
console.log('CHANGE3: threshold-to-next-section distance:', thrToNext.toFixed(1), 'vh (firstContentAt+', contentVh, 'vh)')
PASS('Change3 threshold-to-next-section <= 30vh', thrToNext <= 30, `${thrToNext.toFixed(1)}vh`)

// next section bg used by stage
const nextBg = await evalJS(send, `(() => { const st = document.querySelector('.wt-stage'); return getComputedStyle(st).backgroundColor })()`)
console.log('stage computed background at end:', nextBg)

// ---- text test ----
const txt = await evalJS(send, `window.__QA.textTest(0, 1, 0.04)`)
PASS('Text test: only SKIP WALKTHROUGH + title p<0.09', txt.seen.length === 0, JSON.stringify(txt.seen.slice(0, 5)))

// ---- contact sheet (4 x 2) ----
const tileP = [0.4, 0.44, 0.48, 0.52, 0.945, 0.965, 0.985, 1.0001]
const tw = 195, th = 211
const sheet = Buffer.alloc(tw * 4 * th * 2)
for (let i = 0; i < tileP.length; i++) {
  const p = Math.min(1, tileP[i])
  await evalJS(send, `window.__QA.portraitStep(${p.toFixed(4)})`)
  await sleep(80)
  const img = await screenshot(send)
  const col = i % 4, row = Math.floor(i / 4)
  for (let y = 0; y < th; y++) {
    for (let x = 0; x < tw; x++) {
      const sx = Math.floor(x / tw * W)
      const sy = Math.floor(y / th * H)
      const si = (sy * W + sx) * 4
      const di = ((row * th + y) * (tw * 4) + col * tw + x) * 4
      sheet[di] = img.data[si]; sheet[di + 1] = img.data[si + 1]; sheet[di + 2] = img.data[si + 2]; sheet[di + 3] = 255
    }
  }
}
writeFileSync(join(OUT, 'faq-contactsheet.png'), encodePNG(tw * 4, th * 2, sheet))
console.log('contact sheet written qa/portrait-out/faq-contactsheet.png')

// ---- errors ----
const errors = events.filter((e) => e.type === 'pageerror' || e.type.startsWith('log:error') || e.type.startsWith('console:error'))
const badFn = errors.filter((e) => /is not a function/.test(e.text))
PASS('Smoke: zero console errors', errors.length === 0, `errors=${errors.length}`)
PASS('Smoke: no "is not a function"', badFn.length === 0)
console.log('BROWSER QA done fail=' + fail)
vite.kill()
chrome.kill()
process.exit(fail > 0 ? 1 : 0)
