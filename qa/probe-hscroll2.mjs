import { spawn } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchChrome, connectCDP, evalJS, setViewport, wheel, sleep } from './lib/cdp.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const VITE_PORT = 5212
const CDP_PORT = 9312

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

try {
  await startVite()
  chrome = launchChrome(CDP_PORT, 'hscroll2', { w: 1440, h: 900 })
  const cdp = await connectCDP(CDP_PORT, 40000)
  const { send, ws } = cdp
  await send('Runtime.enable')
  await setViewport(send, 1440, 900)
  await send('Page.navigate', { url: `http://127.0.0.1:${VITE_PORT}/?debug=1&qa=1` })

  for (let i = 0; i < 80; i++) {
    const s = await evalJS(send, `!!document.querySelector('.mod-scroll')`).catch(() => false)
    if (s) break
    await sleep(500)
  }
  await sleep(2000)

  const info = await evalJS(send, `(() => {
    const wrap = document.querySelector('.mod-scroll-wrap')
    const top = wrap.getBoundingClientRect().top + window.scrollY
    const L = window.__lenis
    let lenis = null
    try {
      lenis = L ? { isStopped: L.isStopped, limit: L.limit, scroll: L.scroll, actualScroll: L.actualScroll } : null
    } catch (e) { lenis = { err: String(e) } }
    return { top, scrollY: window.scrollY, lenis, wrapped: document.getElementById('app-home') ? getComputedStyle(document.getElementById('app-home')).display : null }
  })()`)
  console.log('INFO', JSON.stringify(info, null, 2))

  const top = info.top

  await evalJS(send, `window.scrollTo(0, ${top} + 500)`)
  await sleep(1000)
  const s1 = await evalJS(send, `(() => ({ y: window.scrollY, x: document.querySelector('.mod-scroll').getBoundingClientRect().x }))()`)
  console.log('after scrollTo +500:', JSON.stringify(s1))

  await evalJS(send, `window.scrollTo(0, ${top} + 3000)`)
  await sleep(1500)
  const s2 = await evalJS(send, `(() => ({ y: window.scrollY, x: document.querySelector('.mod-scroll').getBoundingClientRect().x, st: document.querySelector('.mod-scroll').style.transform }))()`)
  console.log('after scrollTo +3000:', JSON.stringify(s2))

  await wheel(send, 600, 720, 450)
  await sleep(800)
  const w1 = await evalJS(send, `(() => ({ y: window.scrollY, x: document.querySelector('.mod-scroll').getBoundingClientRect().x }))()`)
  console.log('after wheel +600:', JSON.stringify(w1))

  await wheel(send, 2000, 720, 450)
  await sleep(1200)
  const w2 = await evalJS(send, `(() => ({ y: window.scrollY, x: document.querySelector('.mod-scroll').getBoundingClientRect().x, st: document.querySelector('.mod-scroll').style.transform }))()`)
  console.log('after wheel +2000:', JSON.stringify(w2))

  for (let i = 0; i < 15; i++) {
    await wheel(send, 1500, 720, 450)
    await sleep(150)
  }
  const w3 = await evalJS(send, `(() => ({ y: window.scrollY, x: document.querySelector('.mod-scroll').getBoundingClientRect().x }))()`)
  console.log('after many wheels:', JSON.stringify(w3))

  ws.close()
} finally {
  if (vite) vite.kill()
  if (chrome) chrome.kill()
}
