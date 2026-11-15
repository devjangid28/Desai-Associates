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
  for (const [w, h] of [[320, 568], [375, 667], [768, 1024]]) {
    const chrome = launchChrome(9800 + (w % 100), `fx-${w}`, { w, h })
    const { ws, send } = await connectCDP(9800 + (w % 100))
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: true })
    await send('Page.navigate', { url: `http://127.0.0.1:${DEV_PORT}/` })
    let gone = await evalJS(send, `(() => { const p = document.querySelector('.preloader'); return !p || getComputedStyle(p).display === 'none' })()`)
    for (let i = 0; i < 50 && !gone; i++) { await sleep(400); gone = await evalJS(send, `(() => { const p = document.querySelector('.preloader'); return !p || getComputedStyle(p).display === 'none' })()`) }
    await evalJS(send, `(() => { const L = window.__lenis; if (L) { try { L.destroy() } catch (e) {} } })()`).catch(() => {})
    await sleep(400)
    const wrap = await evalJS(send, `(() => { const w = document.querySelector('.mod-scroll-wrap'); const r = w.getBoundingClientRect(); return { top: r.top + window.scrollY, h: w.offsetHeight, ih: innerHeight } })()`)
    const range = wrap.h - wrap.ih
    const go = async (frac) => { await evalJS(send, `(() => window.scrollTo(0, ${Math.round(wrap.top + frac * range)}))()`); await sleep(800) }
    await go(0)
    const terms = await evalJS(send, `(() => {
      const b = document.querySelector('.mod-scroll__terms').getBoundingClientRect()
      const t = document.querySelector('.mod-scroll__terms__term__title').getBoundingClientRect()
      return { blockW: +b.width.toFixed(1), titleW: +t.width.toFixed(1), titleL: +t.left.toFixed(1) }
    })()`)
    await go(1)
    const last = await evalJS(send, `(() => {
      const L = document.querySelector('.last-item')
      const content = L.querySelector('.last-item__content').getBoundingClientRect()
      const lines = Array.from(L.querySelectorAll('.last-item__content__title .line')).map((ln) => { const r = ln.getBoundingClientRect(); return { w: +r.width.toFixed(1), fs: parseFloat(getComputedStyle(ln).fontSize) } })
      const p = L.querySelector('.last-item__content__text p').getBoundingClientRect()
      return { contentW: +content.width.toFixed(1), lines, pW: +p.width.toFixed(1) }
    })()`)
    const ov = await evalJS(send, `(() => JSON.stringify({ scrollW: document.documentElement.scrollWidth, iw: innerWidth }))()`)
    console.log(`${w}x${h}`)
    console.log('  terms', JSON.stringify(terms), 'overflow', ov)
    console.log('  last', JSON.stringify(last))
    ws.close(); chrome.kill()
  }
  dev.kill()
}
main().then(() => console.log('done')).catch((e) => { console.error(e); process.exit(1) })
