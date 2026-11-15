import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { launchChrome, connectCDP, evalJS, sleep } from './lib/cdp.mjs'

const DEV_PORT = 5173
const OUT = 'C:\\Users\\DK\\AppData\\Local\\Temp\\opencode\\deepaudit.json'

function startServer() {
  return spawn(process.execPath, [
    join('C:\\Users\\DK\\Desktop\\interior design', 'node_modules', 'vite', 'bin', 'vite.js'),
    '--host', '127.0.0.1', '--port', String(DEV_PORT), '--strictPort',
  ], { cwd: 'C:\\Users\\DK\\Desktop\\interior design', stdio: ['ignore', 'pipe', 'pipe'], shell: false })
}
async function waitForPort() {
  for (let i = 0; i < 200; i++) { try { const r = await fetch(`http://127.0.0.1:${DEV_PORT}`); if (r.ok) return } catch { } await sleep(300) }
  throw new Error('no server')
}
const RESULTS = {}

async function auditWidth(width, height, tag) {
  const chrome = launchChrome(9700 + (width % 100), `deep-${tag}`, { w: width, h: height })
  try {
    const { ws, send } = await connectCDP(9700 + (width % 100))
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true, screenWidth: width, screenHeight: height })
    await send('Page.enable')
    await send('Runtime.enable')
    await send('Page.navigate', { url: `http://127.0.0.1:${DEV_PORT}/` })

    let gone = await evalJS(send, `(() => { const p = document.querySelector('.preloader'); return !p || getComputedStyle(p).display === 'none' })()`)
    for (let i = 0; i < 50 && !gone; i++) { await sleep(400); gone = await evalJS(send, `(() => { const p = document.querySelector('.preloader'); return !p || getComputedStyle(p).display === 'none' })()`) }
    await evalJS(send, `(() => { const L = window.__lenis; if (L) { try { L.destroy() } catch (e) {} } })()`).catch(() => {})
    await sleep(500)

    // accidental text clipping scan (exclude intentional overflow:hidden areas in panels/labels)
    const clips = await evalJS(send, `(() => {
      const iw = innerWidth
      const bad = []
      document.querySelectorAll('body *').forEach((el) => {
        const cs = getComputedStyle(el)
        if (cs.display === 'none' || cs.visibility === 'hidden' || el.closest('.wt-debug')) return
        const clipped = cs.overflow === 'hidden' || cs.overflowX === 'hidden' || cs.overflow === 'clip' || cs.overflowX === 'clip'
        if (!clipped) return
        const r = el.getBoundingClientRect()
        if (r.width <= 0) return
        if (el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 2) {
          const inPanel = !!el.closest('.mod-scroll__projects__item')
          bad.push({ cls: String(el.className).slice(0, 60), tag: el.tagName, cw: el.clientWidth, sw: el.scrollWidth, ch: el.clientHeight, sh: el.scrollHeight, inPanel })
        }
      })
      return bad.slice(0, 25)
    })()`)

    // scroll section: panel geometry at its "in view" moment + full scan
    const wrap = await evalJS(send, `(() => { const w = document.querySelector('.mod-scroll-wrap'); if (!w) return null; const r = w.getBoundingClientRect(); return { top: r.top + window.scrollY, h: w.offsetHeight, ih: innerHeight } })()`)
    const sc = { clips }
    if (wrap) {
      const range = wrap.h - wrap.ih
      const go = async (frac) => {
        await evalJS(send, `(() => window.scrollTo(0, ${Math.round(wrap.top + frac * range)}))()`)
        await sleep(550)
      }
      // terms snapshot at start
      await go(0)
      sc.terms = await evalJS(send, `(() => {
        const terms = Array.from(document.querySelectorAll('.mod-scroll__terms__term'))
        return terms.map((t) => {
          const num = t.querySelector('.mod-scroll__terms__term__num')
          const title = t.querySelector('.mod-scroll__terms__term__title')
          const nr = num ? num.getBoundingClientRect() : null
          const tr = title ? title.getBoundingClientRect() : null
          return { num: nr ? { l: +nr.left.toFixed(1), t: +nr.top.toFixed(1), w: +nr.width.toFixed(1), h: +nr.height.toFixed(1) } : null, title: tr ? { l: +tr.left.toFixed(1), t: +tr.top.toFixed(1), r: +tr.right.toFixed(1), w: +tr.width.toFixed(1), h: +tr.height.toFixed(1), fs: tr ? parseFloat(getComputedStyle(title).fontSize) : null } : null }
        })
      })()`)
      // sample panels: find fraction where panel i is fully grown and near viewport center-left
      const panels = []
      for (let i = 0; i < 4; i++) {
        for (let f = 0.06 + i * 0.22; f <= 0.36 + i * 0.22; f += 0.03) {
          await go(f)
          const info = await evalJS(send, `(() => {
            const items = Array.from(document.querySelectorAll('.mod-scroll__projects__item:not(.last-item)'))
            const el = items[${i}]
            if (!el) return null
            const r = el.getBoundingClientRect()
            return { l: +r.left.toFixed(1), w: +r.width.toFixed(1) }
          })()`)
          if (info && Math.abs(info.l) < 40 && info.w > 0.75 * width) {
            panels.push({ i, f: +f.toFixed(2), info })
            break
          }
        }
      }
      sc.panels = panels
      // last item phases
      sc.last = {}
      for (const f of [0.9, 0.94, 0.97, 1]) {
        await go(f)
        const d = await evalJS(send, `(() => {
          const L = document.querySelector('.last-item')
          if (!L) return null
          const content = L.querySelector('.last-item__content')
          const cr = content.getBoundingClientRect()
          const lines = Array.from(L.querySelectorAll('.last-item__content__title .line')).map((ln) => {
            const r = ln.getBoundingClientRect()
            return { l: +r.left.toFixed(1), r: +r.right.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1), sw: ln.scrollWidth, cw: ln.clientWidth, fs: parseFloat(getComputedStyle(ln).fontSize) }
          })
          const p = L.querySelector('.last-item__content__text p')
          const pr = p ? p.getBoundingClientRect() : null
          const panel = L.querySelector('.last-item__panel')
          const pr2 = panel.getBoundingClientRect()
          const carousel = L.querySelector('.last-item__carousel')
          const ci = carousel ? carousel.getBoundingClientRect() : null
          return { content: { l: +cr.left.toFixed(1), w: +cr.width.toFixed(1) }, panel: { w: +pr2.width.toFixed(1) }, carousel: ci ? { w: +ci.width.toFixed(1), h: +ci.height.toFixed(1) } : null, lines, p: pr ? { l: +pr.left.toFixed(1), r: +pr.right.toFixed(1), w: +pr.width.toFixed(1), h: +pr.height.toFixed(1), fs: parseFloat(getComputedStyle(p).fontSize) } : null }
        })()`)
        sc.last[String(f)] = d
      }
    }

    // walkthrough geometry
    const pinTop = await evalJS(send, `(() => { const p = document.querySelector('.wt-pin'); return p ? p.getBoundingClientRect().top + window.scrollY : -1 })()`)
    if (pinTop >= 0) { await evalJS(send, `(() => window.scrollTo(0, ${pinTop}))()`); await sleep(2200) }
    const wt = await evalJS(send, `(() => {
      const stage = document.querySelector('.wt-stage')
      const canvas = document.querySelector('.wt-canvas')
      const sr = stage.getBoundingClientRect()
      const cr = canvas.getBoundingClientRect()
      const hint = document.querySelector('.wt-hint')
      const hr = hint.getBoundingClientRect()
      const skip = document.querySelector('.wt-skip')
      const skr = skip.getBoundingClientRect()
      const caption = document.querySelector('.wt-caption')
      const cr2 = caption.getBoundingClientRect()
      return { stage: { w: +sr.width.toFixed(1), h: +sr.height.toFixed(1) }, canvas: { w: +cr.width.toFixed(1), h: +cr.height.toFixed(1) }, hint: hr.width ? { l: +hr.left.toFixed(1), r: +hr.right.toFixed(1), t: +hr.top.toFixed(1), b: +hr.bottom.toFixed(1) } : null, skip: skr.width ? { r: +skr.right.toFixed(1), t: +skr.top.toFixed(1) } : null, caption: { w: +cr2.width.toFixed(1), h: +cr2.height.toFixed(1), op: parseFloat(getComputedStyle(caption).opacity) } }
    })()`)

    RESULTS[`${width}x${height}`] = { sc, wt }
    writeFileSync(OUT, JSON.stringify(RESULTS, null, 2))
    console.log('audited', width, 'x', height)
    ws.close()
  } finally {
    chrome.kill()
  }
}

async function main() {
  const dev = startServer()
  await waitForPort()
  try {
    for (const [w, h] of [[320, 568], [375, 667], [768, 1024]]) await auditWidth(w, h, `${w}x${h}`)
  } finally { dev.kill() }
  console.log('done')
}
main().catch((e) => { console.error(e); process.exit(1) })
