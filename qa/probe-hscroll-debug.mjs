import { spawn } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchChrome, connectCDP, evalJS, setViewport, sleep } from './lib/cdp.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const VITE_PORT = 5211
const CDP_PORT = 9311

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
  chrome = launchChrome(CDP_PORT, 'hscroll-debug', { w: 1440, h: 900 })
  const cdp = await connectCDP(CDP_PORT, 40000)
  const { send, ws } = cdp
  const errors = []
  const orig = ws.onmessage
  ws.onmessage = (ev) => {
    if (typeof ev.data === 'string') {
      try {
        const msg = JSON.parse(ev.data)
        if (msg.method === 'Runtime.exceptionThrown') {
          const d = msg.params.exceptionDetails
          errors.push(d.exception ? d.exception.description || String(d.exception.value) : d.text)
        }
      } catch {}
    }
    return orig.call(this, ev)
  }
  await send('Runtime.enable')
  await setViewport(send, 1440, 900)
  await send('Page.navigate', { url: `http://127.0.0.1:${VITE_PORT}/?debug=1&qa=1` })

  let present = false
  for (let i = 0; i < 80; i++) {
    const s = await evalJS(send, `(() => ({
      wrap: !!document.querySelector('.mod-scroll-wrap'),
      sc: !!document.querySelector('.mod-scroll'),
      reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
    }))()`).catch(() => null)
    if (s && s.wrap && s.sc) { present = true; break }
    await sleep(500)
  }
  console.log('section present =', present)

  await sleep(1500)

  const info = await evalJS(send, `(() => {
    const wrap = document.querySelector('.mod-scroll-wrap')
    const sc = document.querySelector('.mod-scroll')
    const stack = sc && sc.classList.contains('ms-stack')
    const wrapH = wrap ? wrap.offsetHeight : null
    const scH = sc ? sc.offsetHeight : null
    const scW = sc ? sc.offsetWidth : null
    const vw = window.innerWidth
    const transforms = sc ? getComputedStyle(sc).transform : null
    let dist = null, phase = null
    try {
      if (window.__FINAL_DIST__) dist = window.__FINAL_DIST__()
      if (window.__SCROLL_P__) phase = window.__SCROLL_P__()
    } catch (e) { console.log('debug globals err', String(e)) }
    const st = window.__ST__
    let triggers = null
    try { if (st) triggers = st.getAll ? st.getAll().length : null } catch {}
    return {
      wrapH, scH, scW, vw, stack, transforms, dist, phase, triggers,
      hasDebugFd: typeof window.__FINAL_DIST__ === 'function',
      hasTrack: !!window.__TRACK_TL__,
      bodyScrollH: document.body.scrollHeight,
      docScrollH: document.documentElement.scrollHeight,
    }
  })()`)
  console.log('INFO', JSON.stringify(info, null, 2))

  const top = await evalJS(send, `(() => {
    const wrap = document.querySelector('.mod-scroll-wrap')
    const top = wrap.getBoundingClientRect().top + window.scrollY
    return top
  })()`)
  console.log('wrap top =', top)

  const trackX0 = await evalJS(send, `document.querySelector('.mod-scroll').getBoundingClientRect().x`)
  await evalJS(send, `window.scrollTo(0, ${top} + 400)`)
  await sleep(800)
  const trackX1 = await evalJS(send, `document.querySelector('.mod-scroll').getBoundingClientRect().x`)
  await evalJS(send, `window.scrollTo(0, ${top} + 3000)`)
  await sleep(1200)
  const trackX2 = await evalJS(send, `document.querySelector('.mod-scroll').getBoundingClientRect().x`)
  console.log('trackX at 0 =', trackX0, ' | +400 =', trackX1, ' | +3000 =', trackX2)

  console.log('PAGE ERRORS:')
  for (const e of errors.slice(0, 10)) console.log('  ', e.slice(0, 300))

  ws.close()
} finally {
  if (vite) vite.kill()
  if (chrome) chrome.kill()
}
