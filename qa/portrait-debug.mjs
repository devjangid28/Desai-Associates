import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchChrome, connectCDP, evalJS, sleep } from './lib/cdp.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = join(root, 'qa', 'portrait-out')
const VITE_PORT = 5199
const vite = spawn('npx', ['vite', '--port', String(VITE_PORT), '--strictPort'], { cwd: root, stdio: 'ignore', shell: true })
for (let i = 0; i < 60; i++) {
  try { const r = await fetch(`http://127.0.0.1:${VITE_PORT}/`); if (r.ok) break } catch {}
  await sleep(300)
}
const chrome = launchChrome(9307, 'prdbg', { w: 390, h: 844 })
const cdp = await connectCDP(9307, 40000)
const { send } = cdp
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true, screenOrientation: { type: 'portraitPrimary', angle: 0 } })
await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
await send('Page.enable')
await send('Runtime.enable')
await send('Page.navigate', { url: `http://127.0.0.1:${VITE_PORT}/?qa=1&debug=1` })
for (let i = 0; i < 300; i++) {
  const s = await evalJS(send, `(() => { try { const st = window.__QA && window.__QA.state(); return st ? {ready: st.modelReady, failed: st.modelFailed, err: st.error} : null } catch(e){ return {err: String(e)} } })()`, true)
  if (s && s.ready) break
  if (s && s.failed) { console.log('MODEL FAILED', s.err); process.exit(1) }
  await sleep(250)
}
await evalJS(send, `(() => { const pin = document.querySelector('.wt-pin'); window.scrollTo(0, pin.offsetTop); return true })()`)
for (let i = 0; i < 100; i++) {
  const sn = await evalJS(send, `window.__QA.snapshot()`)
  if (Math.abs(sn.p) < 5e-4) break
  await sleep(60)
}
const snap = await evalJS(send, `window.__QA.snapshot()`)
const meas = await evalJS(send, `window.__QA.measure()`)
const luma = await evalJS(send, `window.__QA.luma()`)
const proj = await evalJS(send, `window.__QA.measureProjection()`)
const info = await evalJS(send, `window.__QA.reportInfo()`)
console.log('SNAPSHOT', JSON.stringify(snap))
console.log('MEASURE', JSON.stringify(meas))
console.log('LUMA', JSON.stringify(luma))
console.log('PROJ', JSON.stringify(proj))
console.log('REPORT', JSON.stringify(info))
const r = await send('Page.captureScreenshot', { format: 'png', fromSurface: true })
writeFileSync(join(OUT, 'debug-start.png'), Buffer.from(r.data, 'base64'))
console.log('wrote debug-start.png')
vite.kill()
chrome.kill()
