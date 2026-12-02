import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchChrome, connectCDP, evalJS, sleep } from './lib/cdp.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = join(root, 'qa', 'portrait-out')
mkdirSync(OUT, { recursive: true })
const VITE_PORT = 5199
const CDP_PORT = 9310

let vite = null
let chrome = null

async function startVite() {
  vite = spawn('npx', ['vite', '--port', String(VITE_PORT), '--strictPort'], { cwd: root, stdio: 'ignore', shell: true })
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(`http://127.0.0.1:${VITE_PORT}/`); if (r.ok) return } catch {}
    await sleep(300)
  }
  throw new Error('vite did not start')
}

const errors = []
function wireErrors(send, ws) {
  const orig = ws.onmessage
  ws.onmessage = (ev) => {
    if (typeof ev.data === 'string') {
      try {
        const msg = JSON.parse(ev.data)
        if (msg.method === 'Runtime.exceptionThrown') {
          const d = msg.params.exceptionDetails
          errors.push(d.exception ? d.exception.description || String(d.exception.value) : d.text)
        } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
          errors.push((msg.params.args || []).map((a) => a.value ?? a.description ?? '').join(' '))
        }
      } catch {}
    }
    return orig.call(this, ev)
  }
}

async function scrollToSettled(send, p, timeoutMs = 8000) {
  const t0 = Date.now()
  await evalJS(send, `(() => { const pin = document.querySelector('.wt-pin'); const range = pin.offsetHeight - window.innerHeight; window.scrollTo(0, pin.offsetTop + ${p} * range); return true })()`)
  for (;;) {
    const snap = await evalJS(send, 'window.__QA.snapshot()')
    if (Math.abs(snap.p - p) < 5e-4) return snap
    if (Date.now() - t0 > timeoutMs) return snap
    await sleep(60)
  }
}

try {
  await startVite()
  chrome = launchChrome(CDP_PORT, 'run2', { w: 390, h: 844 })
  const cdp = await connectCDP(CDP_PORT, 40000)
  const { send, ws } = cdp
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true, screenOrientation: { type: 'portraitPrimary', angle: 0 } })
  await send('Page.enable')
  await send('Runtime.enable')
  wireErrors(send, ws)
  await send('Page.navigate', { url: `http://127.0.0.1:${VITE_PORT}/?qa=1` })
  let ready = false
  for (let i = 0; i < 300; i++) {
    const s = await evalJS(send, `(() => { try { const st = window.__QA && window.__QA.state(); return st ? {ready: st.modelReady, failed: st.modelFailed, err: st.error} : null } catch(e){ return {err: String(e)} } })()`, true)
    if (s && s.ready) { ready = true; break }
    if (s && s.failed) throw new Error('model failed: ' + s.err)
    await sleep(250)
  }
  if (!ready) throw new Error('model not ready')

  const PS = [0.36, 0.42, 0.46, 0.50, 0.54, 0.58, 0.62, 0.68, 0.74, 0.80, 0.86, 0.91, 0.95, 0.99]
  const rows = []
  for (const p of PS) {
    const snap = await scrollToSettled(send, p)
    await sleep(400)
    const m = await evalJS(send, `window.__QA.portraitMetrics(${p})`)
    const probe = await evalJS(send, `window.__QA.frameProbe(${p})`)
    const r = await send('Page.captureScreenshot', { format: 'png', fromSurface: true })
    const name = `p2-${p.toFixed(3).replace('.', '')}.png`
    writeFileSync(join(OUT, name), Buffer.from(r.data, 'base64'))
    rows.push({ p, snap, m, probe, png: name })
  }
  writeFileSync(join(OUT, 'series-run2.json'), JSON.stringify(rows, null, 1))

  const textSeen = await evalJS(send, 'window.__QA.textTest(0.09, 1.0, 0.02)')
  writeFileSync(join(OUT, 'text-test.json'), JSON.stringify(textSeen, null, 1))
  console.log('TEXT TEST entries:', textSeen.seen.length, 'sprites:', textSeen.sprites, 'css2d:', textSeen.css2d)
  if (textSeen.seen.length) console.log(JSON.stringify(textSeen.seen.slice(0, 5)))

  const collision = await evalJS(send, 'window.__QA.collisionCheck()')
  console.log('COLLISION bad samples:', collision.count)

  await scrollToSettled(send, 0.34)
  await sleep(400)
  const fwd = await send('Page.captureScreenshot', { format: 'png', fromSurface: true })
  await scrollToSettled(send, 0.9)
  await sleep(300)
  await scrollToSettled(send, 0.34)
  await sleep(400)
  const bwd = await send('Page.captureScreenshot', { format: 'png', fromSurface: true })
  const diff = await evalJS(send, `new Promise((res) => {
    const a = new Image(); const b = new Image()
    a.onload = () => { b.onload = () => {
      const w = a.width, h = a.height
      const c = document.createElement('canvas'); c.width = w; c.height = h
      const x = c.getContext('2d')
      x.drawImage(a, 0, 0)
      const da = x.getImageData(0, 0, w, h).data
      x.clearRect(0, 0, w, h)
      x.drawImage(b, 0, 0)
      const db = x.getImageData(0, 0, w, h).data
      let diff = 0, n = 0
      for (let i = 0; i < da.length; i += 16) {
        const d = Math.abs(da[i] - db[i]) + Math.abs(da[i+1] - db[i+1]) + Math.abs(da[i+2] - db[i+2])
        diff += d / 765
        n++
      }
      res(Number((diff / Math.max(1, n) * 100).toFixed(3)))
    }; b.src = 'data:image/png;base64,' + '${bwd.data}' }
    a.src = 'data:image/png;base64,' + '${fwd.data}'
  })`, true)
  writeFileSync(join(OUT, 'fwd-bwd-034.json'), JSON.stringify({ diff }))
  console.log('FWD/BWD @0.34 diff%:', diff)

  console.log('RUN2 console errors during session:', errors.length)
  for (const e of errors.slice(0, 10)) console.log('  ' + e.slice(0, 180))
} finally {
  if (vite) vite.kill()
  if (chrome) chrome.kill()
}
