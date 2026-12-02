import { spawn } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchChrome, connectCDP, evalJS, sleep } from './lib/cdp.mjs'
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const vite = spawn('npx', ['vite', '--port', '5199', '--strictPort'], { cwd: root, stdio: 'ignore', shell: true })
for (let i = 0; i < 60; i++) { try { const r = await fetch('http://127.0.0.1:5199/'); if (r.ok) break } catch {} await sleep(300) }
const chrome = launchChrome(9312, 'desk', { w: 1920, h: 1080 })
const cdp = await connectCDP(9312, 40000)
const { send } = cdp
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false })
await send('Page.enable'); await send('Runtime.enable')
await send('Page.navigate', { url: 'http://127.0.0.1:5199/?qa=1' })
let ready = false
for (let i = 0; i < 300; i++) { const s = await evalJS(send, `(() => { try { const st = window.__QA && window.__QA.state(); return st ? {ready: st.modelReady, failed: st.modelFailed, err: st.error} : null } catch(e){ return {err: String(e)} } })()`, true); if (s && s.ready) { ready = true; break } if (s && s.failed) throw new Error('model failed: ' + s.err); await sleep(250) }
if (!ready) throw new Error('not ready')
for (const p of [0, 0.3, 0.6]) {
  const snap = await evalJS(send, `(() => { const pin = document.querySelector('.wt-pin'); const range = pin.offsetHeight - window.innerHeight; window.scrollTo(0, pin.offsetTop + ${p} * range); return true })()`)
  await sleep(600)
  const s = await evalJS(send, 'window.__QA.snapshot()')
  console.log('desktop p', p, 'portrait', s.portrait, 'cam', s.cam.x.toFixed(2), s.cam.y.toFixed(2), s.cam.z.toFixed(2), 'fov', s.fov.toFixed(1), 'cutY', s.cutY.toFixed(2), 'roofOp', s.roofOpacity.toFixed(2))
}
vite.kill(); chrome.kill()
