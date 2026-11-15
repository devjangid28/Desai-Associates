import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchChrome, connectCDP, evalJS, setViewport, wheel, sleep } from './lib/cdp.mjs'

const ROOT = join(join(join(process.env.TEMP || 'C:\\Users\\DK\\AppData\\Local\\Temp', 'opencode'), '..'), '..') // not used
const DEV_PORT = 5173
const OUT = 'C:\\Users\\DK\\AppData\\Local\\Temp\\opencode\\mobshots'

function startServer() {
  return spawn(process.execPath, [
    join('C:\\Users\\DK\\Desktop\\interior design', 'node_modules', 'vite', 'bin', 'vite.js'),
    '--host', '127.0.0.1', '--port', String(DEV_PORT), '--strictPort',
  ], { cwd: 'C:\\Users\\DK\\Desktop\\interior design', stdio: ['ignore', 'pipe', 'pipe'], shell: false })
}

async function waitForPort(url, timeoutMs = 60000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try { const r = await fetch(url); if (r.ok) return } catch { /* */ }
    await sleep(300)
  }
  throw new Error(`timeout ${url}`)
}

async function shot(send, dir, name) {
  const r = await send('Page.captureScreenshot', { format: 'png' })
  mkdirSync(dir, { recursive: true })
  const p = join(dir, name)
  writeFileSync(p, Buffer.from(r.data, 'base64'))
  console.log('shot', p)
}

async function waitPreloaderGone(send) {
  for (let i = 0; i < 60; i++) {
    const gone = await evalJS(send, `(() => {
      const pre = document.querySelector('.preloader')
      return !pre || getComputedStyle(pre).display === 'none'
    })()`)
    if (gone) return true
    await sleep(400)
  }
  return false
}

async function captureWidth(width, height, tag) {
  const dir = join(OUT, `${width}x${height}`)
  const chrome = launchChrome(9400 + (width % 100), `mob-${tag}`, { w: width, h: height })
  try {
    const { ws, send } = await connectCDP(9400 + (width % 100))
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true, screenWidth: width, screenHeight: height })
    await send('Page.enable')
    await send('Runtime.enable')
    await send('Page.navigate', { url: `http://127.0.0.1:${DEV_PORT}/` })
    await sleep(1200)
    await shot(send, dir, '00-preloader-1.2s.png')
    await sleep(2300)
    await shot(send, dir, '01-preloader-3.5s.png')

    const ready = await waitPreloaderGone(send)
    console.log(`${tag} preloader gone: ${ready}`)

    // kill lenis to make programmatic scrolling stable
    await evalJS(send, `(() => { const L = window.__lenis; if (L) { try { L.destroy() } catch (e) {} } })()`).catch(() => {})
    await sleep(600)

    // horizontal overflow audit (outside intentionally-clipped sections)
    const overflow = await evalJS(send, `(() => {
      const iw = window.innerWidth
      const bad = []
      const clipped = (el) => { let n = el; while (n) { const s = getComputedStyle(n); if (s.overflow === 'hidden' || s.overflowX === 'hidden' || s.overflow === 'clip' || s.overflowX === 'clip') return true; n = n.parentElement } return false }
      document.querySelectorAll('body *').forEach((el) => {
        const r = el.getBoundingClientRect()
        if (r.width > 0 && r.right > iw + 1 && !clipped(el) && !el.closest('.wt-stage') && !el.closest('.mod-scroll-wrap')) {
          bad.push(String(el.className || el.tagName).slice(0, 60))
        }
      })
      const html = document.documentElement
      return JSON.stringify({ iw, scrollW: html.scrollWidth, bad: bad.slice(0, 12) })
    })()`)
    console.log(`${tag} overflow:`, overflow)

    await shot(send, dir, '02-hero.png')

    // about
    await evalJS(send, `(() => { const s = document.getElementById('about'); if (s) s.scrollIntoView() })()`)
    await sleep(900)
    await shot(send, dir, '03-about.png')

    // mission
    await evalJS(send, `(() => { const s = document.getElementById('mission'); if (s) s.scrollIntoView() })()`)
    await sleep(900)
    await shot(send, dir, '04-mission.png')

    // walkthrough stage (scroll to .wt-pin start)
    const pinTop = await evalJS(send, `(() => { const p = document.querySelector('.wt-pin'); return p ? p.getBoundingClientRect().top + window.scrollY : -1 })()`)
    if (pinTop >= 0) {
      await evalJS(send, `(() => window.scrollTo(0, ${pinTop}))()`)
      await sleep(2500)
      await shot(send, dir, '05-walkthrough.png')
    }

    // horizontal scroll section samples
    const wrap = await evalJS(send, `(() => {
      const w = document.querySelector('.mod-scroll-wrap')
      if (!w) return null
      const r = w.getBoundingClientRect()
      return { top: r.top + window.scrollY, h: w.offsetHeight, ih: window.innerHeight }
    })()`)
    if (wrap) {
      const range = wrap.h - wrap.ih
      for (const [frac, nm] of [[0.04, '06-scroll-terms'], [0.42, '07-scroll-projects'], [0.97, '08-scroll-last']]) {
        await evalJS(send, `(() => window.scrollTo(0, ${Math.round(wrap.top + frac * range)}))()`)
        await sleep(1200)
        await shot(send, dir, `${nm}.png`)
      }
    }

    ws.close()
  } finally {
    chrome.kill()
  }
}

async function main() {
  const dev = startServer()
  await waitForPort(`http://127.0.0.1:${DEV_PORT}`)
  try {
    for (const [w, h] of [[320, 568], [375, 667], [390, 844], [768, 1024]]) {
      await captureWidth(w, h, `${w}x${h}`)
    }
  } finally {
    dev.kill()
  }
  console.log('done')
}

main().catch((e) => { console.error(e); process.exit(1) })
