import { spawn } from 'node:child_process'
import { writeFileSync, readFileSync, rmSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchChrome, connectCDP, evalJS, sleep } from './lib/cdp.mjs'

const port = Number(process.argv[2] || 5199)
const tag = process.argv[3] || 'now'
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const vite = spawn('npx', ['vite', '--port', String(port), '--strictPort'], { cwd: root, stdio: 'ignore', shell: true })
for (let i = 0; i < 60; i++) { try { const r = await fetch(`http://127.0.0.1:${port}/`); if (r.ok) break } catch {} await sleep(300) }
const chrome = launchChrome(9320 + port, 'desk', { w: 1920, h: 1080 })
const cdp = await connectCDP(9320 + port, 40000)
const { send } = cdp
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false })
await send('Page.navigate', { url: `http://127.0.0.1:${port}/?qa=1` })
for (let i = 0; i < 300; i++) { const s = await evalJS(send, `(() => { try { const st = window.__QA && window.__QA.state(); return st ? st.modelReady : false } catch { return false } })()`); if (s) break; await sleep(250) }
const rows = []
for (const p of [0, 0.3, 0.6]) {
  await evalJS(send, `(() => { const pin = document.querySelector('.wt-pin'); const range = pin.offsetHeight - window.innerHeight; window.scrollTo(0, pin.offsetTop + ${p} * range); return true })()`)
  for (let i = 0; i < 160; i++) { const sn = await evalJS(send, 'window.__QA.snapshot()'); if (Math.abs(sn.p - ' + p + ') < 5e-4) break; await sleep(60) }
  const sn = await evalJS(send, 'window.__QA.snapshot()')
  rows.push({ p, cam: sn.cam, fov: sn.fov, cutY: sn.cutY, roofLiftT: sn.roofLiftT, roofOpacity: sn.roofOpacity })
}
writeFileSync(join(root, 'qa', 'portrait-out', `desktop-${tag}.json`), JSON.stringify(rows, null, 1))
console.log(`desktop-${tag}`, JSON.stringify(rows))
vite.kill(); chrome.kill()
