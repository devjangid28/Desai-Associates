import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchChrome, connectCDP, evalJS, sleep } from './lib/cdp.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = join(root, 'qa', 'portrait-out')
mkdirSync(OUT, { recursive: true })

const VITE_PORT = 5199
const CFG = {
  '390': { w: 390, h: 844, dpr: 2, step: 0.01 },
  '360': { w: 360, h: 800, dpr: 2, step: 0.02 },
  '430': { w: 430, h: 932, dpr: 2, step: 0.02 },
}

let vite = null
let chrome = null
let port = 9305

async function startVite() {
  vite = spawn('npx', ['vite', '--port', String(VITE_PORT), '--strictPort'], { cwd: root, stdio: 'ignore', shell: true })
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(`http://127.0.0.1:${VITE_PORT}/`); if (r.ok) return } catch {}
    await sleep(300)
  }
  throw new Error('vite did not start')
}

async function openPage(cfg) {
  chrome = launchChrome(port, `pr-${cfg.w}`, { w: cfg.w, h: cfg.h })
  const cdp = await connectCDP(port, 40000)
  const { send } = cdp
  await send('Emulation.setDeviceMetricsOverride', { width: cfg.w, height: cfg.h, deviceScaleFactor: cfg.dpr, mobile: true, screenOrientation: { type: 'portraitPrimary', angle: 0 } })
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Page.navigate', { url: `http://127.0.0.1:${VITE_PORT}/?qa=1` })
  for (let i = 0; i < 300; i++) {
    const s = await evalJS(send, `(() => { try { const st = window.__QA && window.__QA.state(); return st ? {ready: st.modelReady, failed: st.modelFailed, err: st.error} : null } catch(e){ return {err: String(e)} } })()`, true)
    if (s && s.ready) return { send, cdp }
    if (s && s.failed) throw new Error('model failed: ' + s.err)
    await sleep(250)
  }
  throw new Error('model not ready')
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

async function capturePng(send, name) {
  const r = await send('Page.captureScreenshot', { format: 'png', fromSurface: true })
  writeFileSync(join(OUT, name), Buffer.from(r.data, 'base64'))
}

async function posterWebp(send) {
  const dataUrl = await evalJS(send, `new Promise((res) => {
    const c = document.querySelector('.wt-canvas')
    const img = new Image()
    img.onload = () => {
      const off = document.createElement('canvas')
      off.width = c.width
      off.height = c.height
      off.getContext('2d').drawImage(img, 0, 0)
      const d = off.toDataURL('image/webp', 0.85)
      res(d)
    }
    img.src = c.toDataURL('image/png')
  })`, true)
  const b64 = dataUrl.split(',')[1]
  const bytes = Buffer.from(b64, 'base64')
  writeFileSync(join(OUT, 'poster.webp'), bytes)
  return bytes.length
}

async function runSize(name, cfg) {
  console.log(`[portrait-run] ${name} start`)
  const { send } = await openPage(cfg)
  const steps = []
  for (let p = 0; p <= 1 + 1e-9; p += cfg.step) steps.push(Number(p.toFixed(3)))
  if (steps[steps.length - 1] !== 1) steps.push(1)
  const rows = []
  for (const p of steps) {
    const snap = await scrollToSettled(send, p)
    const proj = await evalJS(send, 'window.__QA.measureProjection()')
    rows.push({ p: snap.p, cam: snap.cam, fov: snap.fov, cutY: snap.cutY, roofLiftT: snap.roofLiftT, roofOpacity: snap.roofOpacity, glassAmt: snap.glassAmt, planAmt: snap.planAmt, inside: snap.inside, proj })
  }
  writeFileSync(join(OUT, `series-${name}.json`), JSON.stringify(rows))
  for (const p of [0, 0.12, 0.2, 0.32, 0.46, 0.58, 0.74, 0.86, 1]) {
    await scrollToSettled(send, p)
    await sleep(100)
    await capturePng(send, `frame-${name}-${String(p).replace('.', '')}.png`)
  }
  console.log(`[portrait-run] ${name} done`)
  return { send }
}

async function reversibility() {
  console.log('[portrait-run] reversibility start')
  const { send } = await openPage(CFG['390'])
  const steps = []
  for (let p = 0; p <= 1 + 1e-9; p += 0.005) steps.push(Number(p.toFixed(3)))
  const fwd = []
  for (const p of steps) {
    const snap = await scrollToSettled(send, p)
    fwd.push({ p: snap.p, cam: snap.cam, fov: snap.fov, cutY: snap.cutY, roofLiftT: snap.roofLiftT, roofOpacity: snap.roofOpacity, glassAmt: snap.glassAmt })
  }
  const keyP = [0.04, 0.12, 0.2, 0.28, 0.34, 0.4]
  const fwdPng = {}
  for (const p of keyP) {
    await scrollToSettled(send, p)
    await sleep(100)
    const r = await send('Page.captureScreenshot', { format: 'png', fromSurface: true })
    fwdPng[p] = r.data
  }
  const bwd = []
  for (let i = steps.length - 1; i >= 0; i--) {
    const p = steps[i]
    const snap = await scrollToSettled(send, p)
    bwd.push({ p: snap.p, cam: snap.cam, fov: snap.fov, cutY: snap.cutY, roofLiftT: snap.roofLiftT, roofOpacity: snap.roofOpacity, glassAmt: snap.glassAmt })
  }
  const diffs = {}
  for (const p of keyP) {
    await scrollToSettled(send, p)
    await sleep(100)
    const r = await send('Page.captureScreenshot', { format: 'png', fromSurface: true })
    diffs[p] = await evalJS(send, `new Promise((res) => {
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
      }; b.src = 'data:image/png;base64,' + '${r.data}' }
      a.src = 'data:image/png;base64,' + '${fwdPng[p]}'
    })`, true)
  }
  writeFileSync(join(OUT, 'reversibility.json'), JSON.stringify({ fwd, bwd, keyP, diffs }))
  console.log('[portrait-run] reversibility done')
}

const mode = process.argv[2] || 'all'
try {
  await startVite()
  if (mode === 'all' || mode === 'sizes') {
    for (const [name, cfg] of Object.entries(CFG)) {
      port++
      await runSize(name, cfg)
      if (chrome) { chrome.kill(); chrome = null }
      await sleep(250)
    }
  }
  if (mode === 'all' || mode === 'rev') {
    port++
    await reversibility()
    if (chrome) { chrome.kill(); chrome = null }
    await sleep(250)
  }
  if (mode === 'all' || mode === 'poster') {
    port++
    const { send } = await openPage(CFG['390'])
    await scrollToSettled(send, 0)
    await sleep(200)
    const size = await posterWebp(send)
    console.log(`[portrait-run] poster.webp bytes=${size}`)
  }
} finally {
  if (vite) vite.kill()
  if (chrome) chrome.kill()
}
