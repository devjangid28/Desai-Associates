import { spawn } from 'node:child_process'
import { join } from 'node:path'
import { launchChrome, connectCDP, evalJS, sleep } from './lib/cdp.mjs'

const DEV_PORT = 5173
function startServer() {
  return spawn(process.execPath, [join('C:\\Users\\DK\\Desktop\\interior design', 'node_modules', 'vite', 'bin', 'vite.js'), '--host', '127.0.0.1', '--port', String(DEV_PORT), '--strictPort'], { cwd: 'C:\\Users\\DK\\Desktop\\interior design', stdio: ['ignore', 'pipe', 'pipe'], shell: false })
}
async function waitForPort() {
  for (let i = 0; i < 200; i++) { try { const r = await fetch(`http://127.0.0.1:${DEV_PORT}`); if (r.ok) return } catch { } await sleep(300) }
  throw new Error('no server')
}
const main = async () => {
  const dev = startServer()
  await waitForPort()
  for (const [w, h] of [[320, 568], [390, 844], [768, 1024]]) {
    const chrome = launchChrome(9600 + (w % 100), `ovf-${w}`, { w, h })
    const { ws, send } = await connectCDP(9600 + (w % 100))
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: true })
    await send('Page.navigate', { url: `http://127.0.0.1:${DEV_PORT}/` })
    await sleep(1500)
    let gone = await evalJS(send, `(() => { const p = document.querySelector('.preloader'); return !p || getComputedStyle(p).display === 'none' })()`)
    for (let i = 0; i < 40 && !gone; i++) { await sleep(400); gone = await evalJS(send, `(() => { const p = document.querySelector('.preloader'); return !p || getComputedStyle(p).display === 'none' })()`) }
    await evalJS(send, `(() => { const L = window.__lenis; if (L) { try { L.destroy() } catch (e) {} } })()`).catch(() => {})
    await sleep(300)
    const r = await evalJS(send, `(() => JSON.stringify({ iw: innerWidth, scrollW: document.documentElement.scrollWidth, bodyW: document.body.scrollWidth }))()`)
    console.log(`${w}x${h}`, r)
    ws.close(); chrome.kill()
  }
  dev.kill()
}
main().then(() => console.log('done')).catch((e) => { console.error(e); process.exit(1) })
