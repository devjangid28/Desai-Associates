import { spawn } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchChrome, connectCDP, evalJS, sleep, setViewport } from './lib/cdp.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const R = {}
let vite, chrome, cdp, send

const boot = async (port, chromePort, w, h) => {
  vite = spawn('npx', ['vite', '--port', String(port), '--strictPort'], { cwd: root, stdio: 'ignore', shell: true })
  for (let i = 0; i < 60; i++) { try { const r = await fetch(`http://127.0.0.1:${port}/`); if (r.ok) break } catch {} await sleep(300) }
  chrome = launchChrome(chromePort, 'mabfinal', { w, h })
  cdp = await connectCDP(chromePort, 40000)
  send = cdp.send
  await setViewport(send, w, h)
  await send('Page.enable'); await send('Runtime.enable')
}
const nav = async (url) => {
  await send('Page.navigate', { url })
  for (let i = 0; i < 200; i++) {
    const done = await evalJS(send, `(() => {
      const p = document.querySelector('.page')
      if (!p) return false
      const cs = getComputedStyle(p)
      const pl = document.querySelector('.preloader')
      return cs.transform === 'none' && (!pl || pl.offsetHeight === 0 || pl.style.display === 'none')
    })()`, true)
    if (done) return
    await sleep(200)
  }
}
const installCollector = async () => {
  await evalJS(send, `(() => {
    if (window.__collect) return
    window.__collect = { start: 0, frames: [], long: [], busy: false }
    try {
      new PerformanceObserver((l) => { l.getEntries().forEach((e) => window.__collect.long.push(Math.round(e.duration))) }).observe({ entryTypes: ['longtask'] })
    } catch {}
    const loop = (t) => {
      if (window.__collect.start) {
        window.__collect.frames.push(t)
        if (window.__collect.frames.length > 400) window.__collect.frames.shift()
      }
      requestAnimationFrame(loop)
    }
    requestAnimationFrame(loop)
  })()`)
}
const tapLink = async (label) => {
  await evalJS(send, `(() => {
    window.__collect.start = performance.now()
    const a = Array.from(document.querySelectorAll('.mh-link')).find(x => x.textContent.includes(${JSON.stringify(label)}))
    if (a) a.click()
  })()`)
}
const readTiming = async () => {
  return evalJS(send, `(() => {
    const c = window.__collect
    if (!c || !c.start) return { err: 'no collector' }
    const t0 = c.start
    const f = c.frames.filter(t => t >= t0)
    const first = f.length ? f[0] - t0 : null
    let gaps = []
    for (let i = 1; i < f.length; i++) gaps.push(f[i] - f[i-1])
    const win = f.filter(t => t - t0 <= 1000)
    const winGaps = []
    for (let i = 1; i < win.length; i++) winGaps.push(win[i] - win[i-1])
    const dead = gaps.find(g => g > 100 && true)
    return {
      firstFrame: first !== null ? Math.round(first) : null,
      frameCount1s: win.length,
      maxGap1s: winGaps.length ? Math.max(...winGaps) : null,
      maxGapAll: gaps.length ? Math.max(...gaps) : null,
      longestTask: c.long.length ? Math.max(...c.long) : 0,
      longTaskCount: c.long.length,
      deadGap: dead || 0,
    }
  })()`)
}
const readH1At = async (times) => {
  const snap = await evalJS(send, `(() => {
    const t0 = window.__collect.start
    const lines = Array.from(document.querySelectorAll('#app-about-mobile .mab-title .mab-line'))
    const take = []
    for (const t of [${times.join(',')}]) {
      const target = t0 + t * 1000
      const c = window.__collect
      const nearest = c.frames.filter(x => x >= t0 && x <= target).pop() || target
      const n = Math.round((nearest - t0) / 10) / 100
      take.push({ t, at: n, transforms: lines.map(l => l.style.transform || 'none') })
    }
    return take
  })()`)
  return snap
}

// ---- BASELINE (HEAD) for desktop proof ----
const baseDir = join(process.env.TEMP || 'C:\\Users\\DELL\\AppData\\Local\\Temp', 'opencode', 'mab-base')
const { execSync } = await import('node:child_process')
execSync(`git worktree add --detach "${baseDir}" HEAD`, { cwd: root, stdio: 'ignore' })
try { execSync(`cmd /c mklink /J "${baseDir}\\node_modules" "${root}\\node_modules"`, { stdio: 'ignore' }) } catch {}
const viteBase = spawn('npx', ['vite', '--port', '5298', '--strictPort'], { cwd: baseDir, stdio: 'ignore', shell: true })
for (let i = 0; i < 60; i++) { try { const r = await fetch('http://127.0.0.1:5298/'); if (r.ok) break } catch {} await sleep(300) }
{
  const ch = launchChrome(9370, 'base', { w: 1280, h: 800 })
  const cp = await connectCDP(9370, 40000)
  await cp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false })
  await cp.send('Page.enable'); await cp.send('Runtime.enable')
  await cp.send('Page.navigate', { url: 'http://127.0.0.1:5298/?qa=1' })
  for (let i = 0; i < 200; i++) {
    const done = await evalJS(cp.send, `(() => { const p = document.querySelector('.page'); if (!p) return false; const cs = getComputedStyle(p); const pl = document.querySelector('.preloader'); return cs.transform === 'none' && (!pl || pl.offsetHeight === 0) })()`, true)
    if (done) break
    await sleep(200)
  }
  R.baseline = await evalJS(cp.send, `(() => ({ count: document.querySelectorAll('*').length, header: document.querySelector('.demo-header').outerHTML, hasMab: !!document.querySelector('.mab-hero,.mab-'), hasMh: !!document.querySelector('.mh-header,.mh-link') }))()`)
  ch.kill()
}
viteBase.kill()
execSync(`git worktree remove --force "${baseDir}"`, { cwd: root, stdio: 'ignore' })

// ---- CHECK 1+2: mobile 386x800 ----
await boot(5293, 9371, 386, 800)
await nav('http://127.0.0.1:5293/?qa=1')
await installCollector()
await evalJS(send, `document.querySelector('.mh-menu').click()`)
await sleep(700)
await tapLink('About')
await sleep(2200)
R.check1 = await evalJS(send, `(() => {
  const sec = document.querySelector('#app-about-mobile .mab-hero')
  const label = document.querySelector('#app-about-mobile .mab-top')
  const h1 = document.querySelector('#app-about-mobile .mab-mid')
  const para = document.querySelector('#app-about-mobile .mab-bottom')
  const r = (el) => { const b = el.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, h: b.height } }
  const cs = getComputedStyle(sec)
  const decor = getComputedStyle(document.querySelector('#app-about-mobile .mab-line-v'))
  const shadow = getComputedStyle(document.querySelector('#app-about-mobile .mab-shadow'))
  const s = r(sec), l = r(label), h = r(h1), p = r(para)
  const h1Centre = s.top + s.h / 2
  return {
    menuClosed: !document.querySelector('.mh-menu.is-open'),
    bg: cs.backgroundColor,
    labelTop: Math.round(l.top), h1Centre: Math.round(l1Centre), paraTop: Math.round(p.top),
    h1CentrePct: Math.round(((h1Centre - s.top) / s.h) * 100),
    decorOpacity: decor.opacity, decorBg: decor.backgroundColor,
    shadowOpacity: shadow.opacity, shadowMix: shadow.mixBlendMode,
    labelTopLtH1Centre: l.top < h1Centre,
    h1CentreLtParaTop: h1Centre < p.top,
    aboutHidden: document.getElementById('app-about-mobile').hidden,
    homeHidden: document.getElementById('app-home').hidden,
    hash: location.hash,
  }
})()`)
R.check2 = await readTiming()
R.h1 = await readH1At([0.4, 0.7, 1.0, 1.5])

// ---- CHECK 3: menu -> Projects / Contact / Home / back / current-item ----
await evalJS(send, `document.querySelector('.mh-menu').click()`)
await sleep(700)
await tapLink('Projects')
await sleep(2100)
R.projects = await evalJS(send, `(() => {
  const sec = document.querySelector('.prj-section')
  if (!sec) return { missing: true }
  return { aboutHidden: document.getElementById('app-about-mobile').hidden, hash: location.hash, scrollY: Math.round(window.scrollY), secTop: Math.round(sec.getBoundingClientRect().top + window.scrollY), veG: !document.getElementById('tr-veil') }
})()`)

await evalJS(send, `document.querySelector('.mh-menu').click()`)
await sleep(700)
await tapLink('Contact')
await sleep(2100)
R.contact = await evalJS(send, `(() => {
  const sec = document.getElementById('contact')
  if (!sec) return { missing: true }
  return { scrollY: Math.round(window.scrollY), secTop: Math.round(sec.getBoundingClientRect().top + window.scrollY), veG: !document.getElementById('tr-veil') }
})()`)

await evalJS(send, `document.querySelector('.mh-menu').click()`)
await sleep(700)
await tapLink('Home')
await sleep(2100)
R.home = await evalJS(send, `(() => {
  const v = document.querySelector('.hero__video')
  return { scrollY: Math.round(window.scrollY), aboutHidden: document.getElementById('app-about-mobile').hidden, homeHidden: document.getElementById('app-home').hidden, videoPaused: v ? v.paused : null, veG: !document.getElementById('tr-veil'), hash: location.hash }
})()`)

// back/forward: go to about, then history.back(), then forward()
await evalJS(send, `document.querySelector('.mh-menu').click()`)
await sleep(700)
await tapLink('About')
await sleep(2100)
await evalJS(send, `window.history.back()`)
await sleep(2100)
R.back = await evalJS(send, `(() => ({ hash: location.hash, aboutHidden: document.getElementById('app-about-mobile').hidden, veG: !document.getElementById('tr-veil') }))()`)
await evalJS(send, `window.history.forward()`)
await sleep(2100)
R.forward = await evalJS(send, `(() => ({ hash: location.hash, aboutHidden: document.getElementById('app-about-mobile').hidden, veG: !document.getElementById('tr-veil') }))()`)

// current item while on about: open menu, tap About -> close only
await evalJS(send, `document.querySelector('.mh-menu').click()`)
await sleep(700)
await tapLink('About')
await sleep(1500)
R.currentItem = await evalJS(send, `(() => ({ menuClosed: !document.querySelector('.mh-menu.is-open'), aboutHidden: document.getElementById('app-about-mobile').hidden, hash: location.hash, veG: !document.getElementById('tr-veil') }))()`)

// ---- CHECK 4: parallax + jank on about ----
await installCollector()
await evalJS(send, `(() => { window.__collect.start = performance.now(); window.scrollTo(0, 600) })()`)
await sleep(1600)
R.check4 = await evalJS(send, `(() => {
  const px = document.querySelector('#app-about-mobile .mab-parallax')
  const cs = getComputedStyle(px)
  return { transform: cs.transform, opacity: cs.opacity, scrollY: Math.round(window.scrollY), timing: (() => { const c = window.__collect; if (!c) return null; const t0 = c.start; const f = c.frames.filter(t => t >= t0 && t - t0 <= 1200); let g = []; for (let i = 1; i < f.length; i++) g.push(f[i] - f[i-1]); return { frames: f.length, maxGap: g.length ? Math.max(...g) : null } })() }
})()`)

// ---- CHECK 5: overflow at 320 / 430 ----
for (const [w, h] of [[320, 700], [430, 900]]) {
  await setViewport(send, w, h)
  await sleep(700)
  const key = w === 320 ? 'check5_320' : 'check5_430'
  R[key] = await evalJS(send, `(() => {
    const h1 = document.querySelector('#app-about-mobile .mab-title')
    const lines = Array.from(document.querySelectorAll('#app-about-mobile .mab-title .mab-line'))
    return {
      innerWidth: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      noOverflow: document.documentElement.scrollWidth <= window.innerWidth,
      lineCount: lines.length,
      lineWidths: lines.map(l => Math.round(l.getBoundingClientRect().width)),
      fits: lines.every(l => l.getBoundingClientRect().width <= window.innerWidth - 8),
    }
  })()`)
}
await setViewport(send, 386, 800)
await sleep(500)

// ---- CHECK 6: desktop proof ----
await setViewport(send, 1280, 800)
await sleep(800)
R.desktop = await evalJS(send, `(() => ({
  count: document.querySelectorAll('*').length,
  header: document.querySelector('.demo-header').outerHTML,
  hasMab: !!document.querySelector('.mab-hero,.mab-'),
  hasMh: !!document.querySelector('.mh-header,.mh-link'),
  aboutVisible: !!document.querySelector('#app-about:not([hidden])'),
  aboutHeroVisible: !!document.querySelector('#app-about .ab-hero'),
}))()`)

vite.kill(); chrome.kill()
console.log(JSON.stringify(R, null, 1))
