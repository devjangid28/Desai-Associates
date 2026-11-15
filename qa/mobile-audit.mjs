import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { launchChrome, connectCDP, evalJS, setViewport, sleep } from './lib/cdp.mjs'

const DEV_PORT = 5173
const OUT = 'C:\\Users\\DK\\AppData\\Local\\Temp\\opencode\\mobaudit.json'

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

const rect = (sel) => `(() => {
  const el = document.querySelector(${JSON.stringify(sel)})
  if (!el) return null
  const r = el.getBoundingClientRect()
  const cs = getComputedStyle(el)
  return { left: +r.left.toFixed(1), right: +r.right.toFixed(1), top: +r.top.toFixed(1), bottom: +r.bottom.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1), fs: parseFloat(cs.fontSize), lh: parseFloat(cs.lineHeight), nowrap: cs.whiteSpace === 'nowrap' }
})()`

async function waitPreloaderGone(send) {
  for (let i = 0; i < 60; i++) {
    const gone = await evalJS(send, `(() => { const pre = document.querySelector('.preloader'); return !pre || getComputedStyle(pre).display === 'none' })()`)
    if (gone) return true
    await sleep(400)
  }
  return false
}

const RESULTS = {}

async function auditWidth(width, height, tag) {
  const chrome = launchChrome(9500 + (width % 100), `aud-${tag}`, { w: width, h: height })
  try {
    const { ws, send } = await connectCDP(9500 + (width % 100))
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true, screenWidth: width, screenHeight: height })
    await send('Page.enable')
    await send('Runtime.enable')
    await send('Page.navigate', { url: `http://127.0.0.1:${DEV_PORT}/` })
    await sleep(1600)

    // --- preloader audit (fresh session -> full preloader) ---
    const pre = {
      iw: width,
      title: await evalJS(send, `(() => {
        const words = Array.from(document.querySelectorAll('[class*="preloader__title_w"]'))
        if (!words.length) return null
        return words.map((w) => { const r = w.getBoundingClientRect(); return { w: +r.width.toFixed(1), left: +r.left.toFixed(1), right: +r.right.toFixed(1), top: +r.top.toFixed(1), fs: parseFloat(getComputedStyle(w).fontSize) } })
      })()`),
      img: await evalJS(send, rect('.preloader__img')),
      logo: await evalJS(send, rect('.preloader__logo_c')),
      desc: await evalJS(send, rect('.preloader__desc')),
      loader: await evalJS(send, rect('.preloader__loader')),
      pop: await evalJS(send, rect('[data-percent]')),
    }

    const ready = await waitPreloaderGone(send)
    await evalJS(send, `(() => { const L = window.__lenis; if (L) { try { L.destroy() } catch (e) {} } })()`).catch(() => {})
    await sleep(700)

    const heroTitle = await evalJS(send, rect('.hero__title'))
    const heroMeta = await evalJS(send, rect('.hero__meta'))
    const heroScroll = await evalJS(send, rect('.hero__scroll'))
    const hero = {
      title: heroTitle,
      meta: heroMeta,
      scroll: heroScroll,
      lines: heroTitle ? Math.ceil(heroTitle.h / heroTitle.lh) : null,
    }

    // about
    await evalJS(send, `(() => { const s = document.getElementById('about'); if (s) s.scrollIntoView() })()`)
    await sleep(800)
    const about = {
      img: await evalJS(send, rect('.about-s_img')),
      lead: await evalJS(send, rect('.about-s_lead')),
      h2: await evalJS(send, rect('.about-s_lead .h2')),
      desc: await evalJS(send, rect('.about-s_desc')),
      p: await evalJS(send, rect('.about-s_desc .p1')),
      btn: await evalJS(send, rect('.about-s_btn')),
    }

    // mission
    await evalJS(send, `(() => { const s = document.getElementById('mission'); if (s) s.scrollIntoView() })()`)
    await sleep(800)
    const mission = {
      titleL: await evalJS(send, rect('.mission-s_title-l')),
      titleR: await evalJS(send, rect('.mission-s_title-r')),
      img: await evalJS(send, rect('.mission-s_img')),
      content: await evalJS(send, rect('.mission-s_content')),
      title: await evalJS(send, rect('.mission-s_title')),
      desc: await evalJS(send, rect('.mission-s_desc')),
      p: await evalJS(send, rect('.mission-s_desc .p1')),
    }

    // walkthrough
    const pinTop = await evalJS(send, `(() => { const p = document.querySelector('.wt-pin'); return p ? p.getBoundingClientRect().top + window.scrollY : -1 })()`)
    if (pinTop >= 0) {
      await evalJS(send, `(() => window.scrollTo(0, ${pinTop}))()`)
      await sleep(2200)
    }
    const wt = {
      type1: await evalJS(send, rect('.wt-type-line1')),
      type2: await evalJS(send, rect('.wt-type-line2')),
      caption: await evalJS(send, rect('.wt-caption')),
      hint: await evalJS(send, rect('.wt-hint')),
      skip: await evalJS(send, rect('.wt-skip')),
      enter: await evalJS(send, rect('.wt-enter')),
      loadbar: await evalJS(send, rect('.wt-load-bar-track')),
    }

    // horizontal scroll section
    const wrap = await evalJS(send, `(() => {
      const w = document.querySelector('.mod-scroll-wrap')
      if (!w) return null
      const r = w.getBoundingClientRect()
      return { top: r.top + window.scrollY, h: w.offsetHeight, ih: window.innerHeight }
    })()`)
    const sc = {}
    if (wrap) {
      const range = wrap.h - wrap.ih
      const go = async (frac) => {
        await evalJS(send, `(() => window.scrollTo(0, ${Math.round(wrap.top + frac * range)}))()`)
        await sleep(1100)
      }
      await go(0.04)
      sc.terms = {
        title: await evalJS(send, rect('.mod-scroll__terms__term__title')),
        titleFs: await evalJS(send, `(() => { const t = document.querySelector('.mod-scroll__terms__term__title'); return t ? parseFloat(getComputedStyle(t).fontSize) : null })()`),
        textGroup: await evalJS(send, rect('.mod-scroll__terms__term__text-group')),
        textFs: await evalJS(send, `(() => { const t = document.querySelector('.mod-scroll__terms__term__text-group'); return t ? parseFloat(getComputedStyle(t).fontSize) : null })()`),
      }
      await go(0.42)
      const items = await evalJS(send, `(() => {
        return Array.from(document.querySelectorAll('.mod-scroll__projects__item:not(.last-item)')).map((el) => {
          const r = el.getBoundingClientRect()
          const t = el.querySelector('.mod-scroll__projects__item__text__title')
          const img = el.querySelector('.mod-scroll__projects__item__image')
          return { tag: String(el.className).split(' ')[2] || '', w: +r.width.toFixed(1), h: +r.height.toFixed(1), titleW: t ? +t.getBoundingClientRect().width.toFixed(1) : null, titleFs: t ? parseFloat(getComputedStyle(t).fontSize) : null, imgH: img ? +img.getBoundingClientRect().height.toFixed(1) : null }
        })
      })()`)
      sc.projects = items
      await go(0.97)
      sc.last = {
        panel: await evalJS(send, rect('.last-item__panel')),
        carousel: await evalJS(send, rect('.last-item__carousel')),
        content: await evalJS(send, rect('.last-item__content')),
        title: await evalJS(send, rect('.last-item__content__title')),
        text: await evalJS(send, rect('.last-item__content__text')),
        titleFs: await evalJS(send, `(() => { const t = document.querySelector('.last-item__content__title'); return t ? parseFloat(getComputedStyle(t).fontSize) : null })()`),
      }
    }

    const data = { width, height, pre, hero, about, mission, wt, sc }
    RESULTS[`${width}x${height}`] = data
    writeFileSync(OUT, JSON.stringify(RESULTS, null, 2))
    console.log('audited', width, 'x', height)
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
      await auditWidth(w, h, `${w}x${h}`)
    }
  } finally {
    dev.kill()
  }
  console.log('done')
}

main().catch((e) => { console.error(e); process.exit(1) })
