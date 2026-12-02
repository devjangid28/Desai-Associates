import { spawn } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchChrome, connectCDP, evalJS, sleep } from './lib/cdp.mjs'
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const vite = spawn('npx', ['vite', '--port', '5199', '--strictPort'], { cwd: root, stdio: 'ignore', shell: true })
for (let i = 0; i < 60; i++) { try { const r = await fetch('http://127.0.0.1:5199/'); if (r.ok) break } catch {} await sleep(300) }
const chrome = launchChrome(9308, 'dbg', { w: 390, h: 844 })
const cdp = await connectCDP(9308, 40000)
const { send, ws } = cdp
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true, screenOrientation: { type: 'portraitPrimary', angle: 0 } })
await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable')
const orig = ws.onmessage
ws.onmessage = (ev) => {
  if (typeof ev.data === 'string') {
    try {
      const msg = JSON.parse(ev.data)
      if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
        const p = msg.params
        console.log('CONSOLE-ERR args:', JSON.stringify(p.args), 'stack:', JSON.stringify(p.stackTrace))
      }
      if (msg.method === 'Runtime.exceptionThrown') console.log('EXC:', JSON.stringify(msg.params.exceptionDetails).slice(0, 1500))
    } catch {}
  }
  return orig.call(this, ev)
}
await send('Page.navigate', { url: 'http://127.0.0.1:5199/?qa=1' })
for (let i = 0; i < 300; i++) {
  const s = await evalJS(send, `(() => { try { const st = window.__QA && window.__QA.state(); return st ? {ready: st.modelReady, failed: st.modelFailed, err: st.error} : null } catch(e){ return {err: String(e)} } })()`, true)
  if (s && s.ready) break
  await sleep(250)
}
await sleep(1500)
vite.kill(); chrome.kill()
