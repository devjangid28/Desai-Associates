import { spawn } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchChrome, connectCDP, evalJS, sleep } from './lib/cdp.mjs'
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const vite = spawn('npx', ['vite', '--port', '5199', '--strictPort'], { cwd: root, stdio: 'ignore', shell: true })
for (let i = 0; i < 60; i++) { try { const r = await fetch('http://127.0.0.1:5199/'); if (r.ok) break } catch {} await sleep(300) }
const chrome = launchChrome(9315, 'dbgb5d', { w: 390, h: 844 })
const cdp = await connectCDP(9315, 40000)
const { send } = cdp
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true, screenOrientation: { type: 'portraitPrimary', angle: 0 } })
await send('Page.enable'); await send('Runtime.enable')
await send('Page.navigate', { url: 'http://127.0.0.1:5199/?qa=1' })
for (let i = 0; i < 300; i++) { const s = await evalJS(send, `(() => { try { const st = window.__QA && window.__QA.state(); return st ? {ready: st.modelReady, failed: st.modelFailed} : null } catch(e){ return null } })()`, true); if (s && s.ready) break; await sleep(250) }
const out = await evalJS(send, `(() => { window.__QA.portraitStep(0.42); const d = window.__QA.debugB5(0.42); const mm = window.__QA.portraitMetrics(0.42); return { d, mm } })()`)
console.log(JSON.stringify({ d: { camPos: out.d.camPos.map(v=>+v.toFixed(2)), camFov: +out.d.camFov.toFixed(2), measured: out.d.measured }, mm: out.mm }, null, 1))
vite.kill(); chrome.kill()
