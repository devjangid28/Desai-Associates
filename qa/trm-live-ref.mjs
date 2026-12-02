import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchChrome, connectCDP, evalJS } from './lib/cdp.mjs'

const CDP_PORT = 9312
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const chrome = launchChrome(CDP_PORT, 'trmlive', { w: 386, h: 800 })
const cdp = await connectCDP(CDP_PORT, 50000)
const { send } = cdp
await send('Page.enable')
await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 386, height: 800, deviceScaleFactor: 1, mobile: true, screenOrientation: { type: 'portraitPrimary', angle: 0 } })
await send('Page.navigate', { url: 'https://normalisboring.es/' })
for (let i = 0; i < 200; i++) {
  const has = await evalJS(send, `!!document.querySelector('.mod-scroll__terms')`, true).catch(() => false)
  if (has) break
  await sleep(300)
}
await sleep(4000)

const out = await evalJS(send, `(() => {
  const section = document.querySelector('.mod-scroll__terms')
  if (!section) return { error: 'no section' }
  const sr = section.getBoundingClientRect()
  const cs = getComputedStyle(section)
  const terms = [...section.querySelectorAll(':scope > .mod-scroll__terms__term')]
  const data = terms.map(term => {
    const tr = term.getBoundingClientRect()
    const num = term.querySelector('.mod-scroll__terms__term__num')
    const title = term.querySelector('.mod-scroll__terms__term__title')
    const filter = term.querySelector('.mod-scroll__terms__term__title__filter')
    const color = term.querySelector('.mod-scroll__terms__term__title__color')
    const texts = [...term.querySelectorAll(':scope > .mod-scroll__terms__term__text')]
    const nr = num.getBoundingClientRect()
    const tir = title.getBoundingClientRect()
    const ncs = getComputedStyle(num)
    const tcs = getComputedStyle(title)
    const fcs = getComputedStyle(filter)
    const ccs = getComputedStyle(color)
    const visibleTexts = texts.map(t => {
      const cs2 = getComputedStyle(t)
      const r = t.getBoundingClientRect()
      const lines = [...t.querySelectorAll('.mod-scroll__terms__term__text__single')].map(s => s.textContent.trim())
      return {
        display: cs2.display, visible: cs2.display !== 'none',
        w: Math.round(r.width * 10) / 10, left: Math.round((r.left - sr.left) * 10) / 10,
        top: Math.round((r.top - sr.top) * 10) / 10,
        fs: parseFloat(cs2.fontSize), lh: parseFloat(cs2.lineHeight), fam: cs2.fontFamily, weight: cs2.fontWeight,
        lines,
      }
    })
    const nrSeg = num.textContent.trim()
    return {
      termTop: Math.round((tr.top - sr.top) * 10) / 10,
      num: { text: nrSeg, left: Math.round((nr.left - sr.left) * 10) / 10, top: Math.round((nr.top - sr.top) * 10) / 10, fs: parseFloat(ncs.fontSize), lh: parseFloat(ncs.lineHeight), fam: ncs.fontFamily, weight: ncs.fontWeight, style: ncs.fontStyle },
      title: {
        text: title.textContent.trim(),
        left: Math.round((tir.left - sr.left) * 10) / 10, top: Math.round((tir.top - sr.top) * 10) / 10,
        w: Math.round(tir.width * 10) / 10, h: Math.round(tir.height * 10) / 10,
        fs: parseFloat(tcs.fontSize), lh: parseFloat(tcs.lineHeight), fam: tcs.fontFamily, weight: tcs.fontWeight,
        transform: tcs.textTransform, blend: tcs.mixBlendMode, z: tcs.zIndex, color: ccs.color,
        filter: fcs.filter, hyphens: tcs.hyphens,
        innerHTML: title.innerHTML.slice(0, 220),
      },
      texts: visibleTexts,
    }
  })
  const firstTitleTop = data[0].title.top
  const lastTerm = terms[terms.length - 1].getBoundingClientRect()
  const sectionBottomPadding = Math.round((sr.bottom - lastTerm.bottom) * 10) / 10
  const gaps = []
  for (let i = 1; i < terms.length; i++) {
    const prev = terms[i - 1].getBoundingClientRect()
    const cur = terms[i].getBoundingClientRect()
    gaps.push(Math.round((cur.top - prev.bottom) * 10) / 10)
  }
  // after section: next sibling / footer
  let next = section.nextElementSibling
  let nextInfo = null
  if (next) {
    const nr = next.getBoundingClientRect()
    nextInfo = { cls: next.className.slice(0, 60), gap: Math.round((nr.top - sr.bottom) * 10) / 10, bg: getComputedStyle(next).backgroundColor }
  }
  return {
    viewport: window.innerWidth,
    section: {
      bg: cs.backgroundColor, paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom,
      rowGap: cs.rowGap, gap: cs.gap, display: cs.display,
      h: Math.round(sr.height * 10) / 10,
    },
    terms: data,
    firstTitleTop,
    sectionBottomPadding,
    gapsBetweenTerms: gaps,
    next: nextInfo,
  }
})()`)

console.log(JSON.stringify(out, null, 2))
process.exit(0)
