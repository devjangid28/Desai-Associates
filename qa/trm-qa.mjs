import { spawn } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchChrome, connectCDP, evalJS } from './lib/cdp.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const VITE_PORT = 5201
const CDP_PORT = 9311
let fail = 0
const PASS = (name, ok, detail = '') => {
  console.log((ok ? 'PASS' : 'FAIL') + ' ' + name + (detail ? '  ' + detail : ''))
  if (!ok) fail++
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const vite = spawn('npx', ['vite', '--port', String(VITE_PORT), '--strictPort'], { cwd: root, stdio: 'ignore', shell: true })
for (let i = 0; i < 60; i++) {
  try { const r = await fetch(`http://127.0.0.1:${VITE_PORT}/`); if (r.ok) break } catch {}
  await sleep(300)
}
const chrome = launchChrome(CDP_PORT, 'trmq', { w: 386, h: 800 })
const cdp = await connectCDP(CDP_PORT, 40000)
const { send } = cdp
await send('Page.enable')
await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 386, height: 800, deviceScaleFactor: 1, mobile: true, screenOrientation: { type: 'portraitPrimary', angle: 0 } })
await send('Page.addScriptToEvaluateOnNewDocument', { source: 'try { sessionStorage.setItem("hasVisited", "true") } catch(e) {}' })
await send('Page.navigate', { url: `http://127.0.0.1:${VITE_PORT}/` })
for (let i = 0; i < 160; i++) {
  const has = await evalJS(send, `!!document.querySelector('.trm-section')`, true).catch(() => false)
  if (has) break
  await sleep(250)
}
await sleep(2200)

const read = () =>
  evalJS(send, `(() => {
    const s = document.querySelector('.trm-section')
    const oldTerms = document.querySelector('.mod-scroll__terms')
    const terms = [...document.querySelectorAll('.trm-term')]
    const titles = terms.map(t => t.querySelector('.trm-title'))
    const nums = terms.map(t => t.querySelector('.trm-num'))
    const paras = terms.map(t => t.querySelector('.trm-text'))
    const sr = s.getBoundingClientRect()
    const cs = getComputedStyle(s)
    const font = (el) => { const c = getComputedStyle(el); return { size: parseFloat(c.fontSize), lh: parseFloat(c.lineHeight), fam: c.fontFamily } }
    const rect = (el) => { const r = el.getBoundingClientRect(); return { top: r.top + window.scrollY, left: r.left, w: r.width, h: r.height } }
    const keywordVisible = [...document.querySelectorAll('*')].filter(el => el.children.length === 0 && (el.classList.contains('trm-color') || el.classList.contains('mod-scroll__terms__term__title__color')) && el.getClientRects().length > 0).map(el => ({ cls: el.className, text: el.textContent.trim(), display: getComputedStyle(el).display, h: Math.round(el.getBoundingClientRect().height) }))
    // divider scan: any element with a visible solid top/bottom border between trm bottom and +700px
    const dividers = [...document.querySelectorAll('*')].filter(el => {
      const r = el.getBoundingClientRect()
      if (r.top + window.scrollY < sr.bottom + window.scrollY || r.top + window.scrollY > sr.bottom + window.scrollY + 700) return false
      const c = getComputedStyle(el)
      const bt = c.borderTopWidth, bb = c.borderBottomWidth
      const ct = c.borderTopColor, cb = c.borderBottomColor
      return (parseFloat(bt) > 0.5 && ct !== 'rgba(0, 0, 0, 0)') || (parseFloat(bb) > 0.5 && cb !== 'rgba(0, 0, 0, 0)')
    }).map(el => ({ cls: el.className, bt: getComputedStyle(el).borderTopWidth }))
    return {
      w: window.innerWidth,
      section: { bg: cs.backgroundColor, padTop: parseFloat(cs.paddingTop), padBot: parseFloat(cs.paddingBottom), gap: parseFloat(cs.rowGap), h: Math.round(sr.height * 10) / 10 },
      oldTerms: oldTerms ? getComputedStyle(oldTerms).display : 'missing',
      keywordVisible,
      dividers,
      titles: titles.map(t => Object.assign(rect(t), font(t), { text: t.textContent.trim(), shy: t.textContent.includes('\u00AD') })),
      nums: nums.map(n => Object.assign(rect(n), font(n))),
      paras: paras.map(p => Object.assign(rect(p), font(p))),
    }
  })()`)

const m = await read()

// PROBLEM 1: duplicate
PASS('old terms block hidden on mobile (display:none)', m.oldTerms === 'none', `old=${m.oldTerms}`)
PASS('exactly one visible set: 3 visible keyword leaves', m.keywordVisible.length === 3 && m.keywordVisible.every(k => k.display !== 'none' && k.h > 0), JSON.stringify(m.keywordVisible.map(k => `${k.cls}:${k.display}`)))
PASS('no divider line between trm and next block', m.dividers.length === 0, `dividers=${m.dividers.length}`)

// PROBLEM 2: layout matches live reference
PASS('bg = #C7D7E9', m.section.bg === 'rgb(199, 215, 233)', m.section.bg)
PASS('top padding ~66 (+/-8)', Math.abs(m.section.padTop - 66) <= 8, `top=${m.section.padTop.toFixed(1)}`)
PASS('bottom padding ~66 (+/-8)', Math.abs(m.section.padBot - 66) <= 8, `bot=${m.section.padBot.toFixed(1)}`)
m.titles.forEach((t, i) => {
  PASS(`title ${i + 1} fs ~49.5 (+/-3)`, Math.abs(t.size - 49.5) <= 3, `fs=${t.size.toFixed(1)}`)
  PASS(`title ${i + 1} lh ~42 (+/-2)`, Math.abs(t.lh - 42) <= 2, `lh=${t.lh.toFixed(1)}`)
  PASS(`title ${i + 1} left ~28 (+/-3)`, Math.abs(t.left - 28) <= 3, `left=${t.left.toFixed(1)}`)
})
m.nums.forEach((n, i) => {
  PASS(`num ${i + 1} left ~12 (+/-3)`, Math.abs(n.left - 12) <= 3, `left=${n.left.toFixed(1)}`)
  PASS(`num ${i + 1} fs ~12.4 (+/-1)`, Math.abs(n.size - 12.4) <= 1, `fs=${n.size.toFixed(1)}`)
})
m.paras.forEach((p, i) => {
  PASS(`para ${i + 1} fs ~12.4 (+/-1)`, Math.abs(p.size - 12.4) <= 1, `fs=${p.size.toFixed(1)}`)
  PASS(`para ${i + 1} width ~328 (+/-8)`, Math.abs(p.w - 328) <= 8, `w=${p.w.toFixed(1)}`)
  PASS(`para ${i + 1} left ~29 (+/-3)`, Math.abs(p.left - 29) <= 3, `left=${p.left.toFixed(1)}`)
})
// hyphen breaks: 1 line for ELEGANCE, 2 lines for the long words
PASS('ELEGANCE stays on one line', Math.abs(m.titles[0].h - m.titles[0].lh) <= 6, `h=${m.titles[0].h.toFixed(1)} lh=${m.titles[0].lh.toFixed(1)}`)
PASS('AUTHENTICITY wraps to 2 lines (hyphen)', Math.abs(m.titles[1].h - 2 * m.titles[1].lh) <= 12, `h=${m.titles[1].h.toFixed(1)}`)
PASS('FUNCTIONALITY wraps to 2 lines (hyphen)', Math.abs(m.titles[2].h - 2 * m.titles[2].lh) <= 12, `h=${m.titles[2].h.toFixed(1)}`)
// vertical rhythm: paragraph end -> next title ~75
const g12 = m.titles[1].top - (m.paras[0].top + m.paras[0].h)
const g23 = m.titles[2].top - (m.paras[1].top + m.paras[1].h)
PASS('gap para1->title2 ~75', g12 >= 55 && g12 <= 95, `gap=${g12.toFixed(1)}`)
PASS('gap para2->title3 ~75', g23 >= 55 && g23 <= 95, `gap=${g23.toFixed(1)}`)
console.log('TOTAL SECTION HEIGHT:', m.section.h)

// desktop 1280 unchanged
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false })
await sleep(600)
const desk = await evalJS(send, `(() => ({
  trm: getComputedStyle(document.querySelector('.trm-section')).display,
  old: getComputedStyle(document.querySelector('.mod-scroll__terms')).display,
  mbs: getComputedStyle(document.querySelector('.mbs-section')).display,
  scroll: !!document.querySelector('.mod-scroll'),
  walk: !!document.querySelector('.wt-pin'),
  hero: !!document.querySelector('.demo-hero'),
  about: !!document.querySelector('.about-s'),
  mission: !!document.querySelector('.mission-s')
}))()`)
PASS('1280: trm hidden, old terms visible (desktop untouched)', desk.trm === 'none' && desk.old !== 'none', `trm=${desk.trm} old=${desk.old}`)
PASS('1280: rest present', desk.scroll && desk.walk && desk.hero && desk.about && desk.mission, JSON.stringify(desk))

console.log(`\nRESULT: ${fail === 0 ? 'ALL PASS' : fail + ' FAILURES'}`)
process.exit(fail === 0 ? 0 : 1)
