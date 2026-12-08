import { spawn } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchChrome, connectCDP, evalJS, sleep, setViewport } from './lib/cdp.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const vite = spawn('npx', ['vite', '--port', '5291', '--strictPort'], { cwd: root, stdio: 'ignore', shell: true })
for (let i = 0; i < 60; i++) { try { const r = await fetch('http://127.0.0.1:5291/'); if (r.ok) break } catch {} await sleep(300) }
const chrome = launchChrome(9361, 'mabprobe', { w: 386, h: 800 })
const cdp = await connectCDP(9361, 40000)
const { send } = cdp
await setViewport(send, 386, 800)
await send('Page.enable'); await send('Runtime.enable')
await send('Page.navigate', { url: 'http://127.0.0.1:5291/?qa=1' })
await sleep(5000)

const report = {}
report.hasAboutMobile = await evalJS(send, `!!document.getElementById('app-about-mobile')`)
report.aboutMobileHidden = await evalJS(send, `document.getElementById('app-about-mobile').hidden`)
report.st = await evalJS(send, `(() => {
  const p = document.querySelector('#app-about-mobile .mab-para')
  if (!p) return null
  const lines = Array.from(p.querySelectorAll('.mab-line'))
  return { lineCount: lines.length, widths: lines.map(l => Math.round(l.getBoundingClientRect().width)), text: p.textContent.slice(0,40) }
})()`)
report.titleLineCount = await evalJS(send, `document.querySelectorAll('#app-about-mobile .mab-title .mab-line').length`)
report.veil = await evalJS(send, `!!document.getElementById('tr-veil')`)

await evalJS(send, `(() => {
  const btn = document.querySelector('.mh-menu')
  if (btn) btn.click()
})()`)
await sleep(700)
await evalJS(send, `(() => {
  const links = Array.from(document.querySelectorAll('.mh-link'))
  const about = links.find(a => a.textContent.includes('About'))
  if (about) about.click()
})()`)
await sleep(250)
report.midTransition = await evalJS(send, `(() => {
  const veil = document.getElementById('tr-veil')
  return veil ? { clip: veil.style.clipPath, hidden: veil.hidden } : null
})()`)
await sleep(1800)
report.afterTransition = await evalJS(send, `(() => {
  const about = document.getElementById('app-about-mobile')
  const home = document.getElementById('app-home')
  const lines = Array.from(document.querySelectorAll('#app-about-mobile .mab-title .mab-line'))
  return {
    aboutHidden: about ? about.hidden : null,
    homeHidden: home ? home.hidden : null,
    hash: location.hash,
    titleTransforms: lines.map(l => l.style.transform),
    titleOpacity: lines.map(l => l.style.opacity),
    labelT: document.querySelector('#app-about-mobile [data-mab="label"]')?.style.transform,
    linkOp: document.querySelector('#app-about-mobile [data-mab="link"]')?.style.opacity,
    veilGone: !document.getElementById('tr-veil'),
    ariaCurrent: Array.from(document.querySelectorAll('.mh-link')).map(a => a.getAttribute('aria-current')),
    headingFocused: document.activeElement && document.activeElement.id,
  }
})()`)

report.paraLinesAfter = await evalJS(send, `(() => {
  const p = document.querySelector('#app-about-mobile .mab-para')
  if (!p) return null
  const lines = Array.from(p.querySelectorAll('.mab-line'))
  return { lineCount: lines.length, widths: lines.map(l => Math.round(l.getBoundingClientRect().width)), tops: lines.map(l => Math.round(l.getBoundingClientRect().top)) }
})()`)
report.rects = await evalJS(send, `(() => {
  const sec = document.querySelector('#app-about-mobile .mab-hero')
  const label = document.querySelector('#app-about-mobile .mab-top')
  const h1 = document.querySelector('#app-about-mobile .mab-mid')
  const para = document.querySelector('#app-about-mobile .mab-bottom')
  const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { top: Math.round(b.top), bottom: Math.round(b.bottom), height: Math.round(b.height) } }
  const cs = sec ? getComputedStyle(sec) : null
  const cs2 = document.getElementById('app-about-mobile') ? getComputedStyle(document.getElementById('app-about-mobile')) : null
  return {
    sec: r(sec), label: r(label), h1: r(h1), para: r(para),
    innerHeight: window.innerHeight, innerWidth: window.innerWidth, scrollY: window.scrollY,
    secMinHeight: cs ? cs.minHeight : null, secPosition: cs ? cs.position : null,
    pagePos: cs2 ? cs2.position : null, pageHidden: document.getElementById('app-about-mobile').hidden,
    docScrollHeight: document.documentElement.scrollHeight,
  }
})()`)

console.log(JSON.stringify(report, null, 1))
vite.kill(); chrome.kill()
