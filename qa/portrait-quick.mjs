import { spawn } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchChrome, connectCDP, evalJS, sleep } from './lib/cdp.mjs'
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const vite = spawn('npx', ['vite', '--port', '5199', '--strictPort'], { cwd: root, stdio: 'ignore', shell: true })
for (let i = 0; i < 60; i++) { try { const r = await fetch('http://127.0.0.1:5199/'); if (r.ok) break } catch {} await sleep(300) }
const chrome = launchChrome(9310, 'prq', { w: 390, h: 844 })
const cdp = await connectCDP(9310, 40000)
const { send } = cdp
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true, screenOrientation: { type: 'portraitPrimary', angle: 0 } })
await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
await send('Page.navigate', { url: 'http://127.0.0.1:5199/?qa=1' })
for (let i = 0; i < 300; i++) { const s = await evalJS(send, `(() => { try { const st = window.__QA && window.__QA.state(); return st ? st.modelReady : false } catch { return false } })()`); if (s) break; await sleep(250) }
for (const p of [0, 0.02, 0.04, 0.06, 0.08, 0.1, 0.14, 0.18, 0.2, 0.22]) {
  await evalJS(send, `(() => { const pin = document.querySelector('.wt-pin'); const range = pin.offsetHeight - window.innerHeight; window.scrollTo(0, pin.offsetTop + ${p} * range); return true })()`)
  const T = p
  for (let i = 0; i < 100; i++) { const sn = await evalJS(send, 'window.__QA.snapshot()'); if (Math.abs(sn.p - T) < 5e-4) break; await sleep(60) }
  const proj = await evalJS(send, `window.__QA.measureProjection()`)
  const sn = await evalJS(send, `window.__QA.snapshot()`)
  console.log(p.toFixed(2), 'w', proj.widthPct.toFixed(1), 'h', proj.heightPct.toFixed(1), 'cy', proj.centerY.toFixed(1), 'top', proj.topPct.toFixed(1), 'bot', proj.bottomPct.toFixed(1), 'L', proj.leftPct.toFixed(1), 'R', proj.rightPct.toFixed(1), 'cam', sn.cam.x.toFixed(1), sn.cam.y.toFixed(1), sn.cam.z.toFixed(1))
}
vite.kill(); chrome.kill()
