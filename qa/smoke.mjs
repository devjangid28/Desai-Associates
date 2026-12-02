import { spawn } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchChrome, connectCDP, evalJS, sleep } from './lib/cdp.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const VITE_PORT = 5199
const CDP_PORT = 9307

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

try {
  await startVite()
  chrome = launchChrome(CDP_PORT, 'smoke', { w: 390, h: 844 })
  const cdp = await connectCDP(CDP_PORT, 40000)
  const { send, ws } = cdp
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true, screenOrientation: { type: 'portraitPrimary', angle: 0 } })
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Log.enable')
  wireEvents(send, ws)
  await send('Page.navigate', { url: `http://127.0.0.1:${VITE_PORT}/?qa=1` })
  let ready = false
  for (let i = 0; i < 300; i++) {
    try {
      const s = await evalJS(send, `(() => { try { const st = window.__QA && window.__QA.state(); return st ? {ready: st.modelReady, failed: st.modelFailed, err: st.error} : null } catch(e){ return {err: String(e)} } })()`, true)
      if (s && s.ready) { ready = true; break }
      if (s && s.failed) throw new Error('model failed: ' + s.err)
    } catch (e) {
      if (String(e).includes('model failed')) throw e
    }
    await sleep(250)
  }
  if (!ready) throw new Error('model not ready within timeout')
  for (let i = 0; i <= 40; i++) {
    const p = i / 40
    await evalJS(send, `(() => { const pin = document.querySelector('.wt-pin'); const range = pin.offsetHeight - window.innerHeight; window.scrollTo(0, pin.offsetTop + ${p} * range); return true })()`)
    await sleep(120)
  }
  await sleep(500)
  const errors = events.filter((e) => e.type === 'pageerror' || e.type.startsWith('log:error') || e.type.startsWith('console:error'))
  const warnings = events.filter((e) => e.type.startsWith('log:warning') || e.type.startsWith('console:warning'))
  const badFn = errors.filter((e) => /is not a function/.test(e.text))
  console.log('SMOKE errors=' + errors.length + ' warnings=' + warnings.length + ' isNotAFunction=' + badFn.length)
  for (const e of errors.slice(0, 10)) console.log('  ' + e.type + ': ' + e.text.slice(0, 200))
  const fail = errors.length > 0
  console.log(fail ? 'SMOKE FAIL' : 'SMOKE PASS')
  process.exit(fail ? 1 : 0)
} finally {
  if (vite) vite.kill()
  if (chrome) chrome.kill()
}
