// Font candidate grid search: for each family, find (font-size, letter-
// spacing) minimizing |line1-734|+|line2-812.8| at 1917x922 while cap
// height >= 12.14vh (0.88*13.8vh) and line-height keeps the baseline gap
// at ~16.4vh. Uses DOM spans for widths (letter-spacing aware).
//   node qa/font-probe.mjs [--port=4173 --w=1917 --h=922]
import { launchChrome, connectCDP, evalJS, setViewport, sleep } from './lib/cdp.mjs'

const argv = Object.fromEntries(process.argv.slice(2).map((a) => {
  const m = a.match(/^--([^=]+)=(.*)$/)
  return m ? [m[1], m[2]] : [a, true]
}))
const W = Number(argv.w || 1917)
const H = Number(argv.h || 922)
const PORT = Number(argv.port || 4173)
const CDP = 9289

const chrome = launchChrome(CDP, 'font-probe', { w: W, h: H })
const { ws, send } = await connectCDP(CDP)

const G_FAMILIES = [
  ['Instrument Serif', 'Instrument+Serif:ital@0;1'],
  ['Libre Caslon Display', 'Libre+Caslon+Display'],
  ['Cormorant Garamond', 'Cormorant+Garamond:ital,wght@0,400;0,500;1,400'],
  ['Bodoni Moda', 'Bodoni+Moda:ital,opsz,wght@0,6..96,400;1,6..96,400'],
  ['Playfair Display', 'Playfair+Display:ital,wght@0,400;1,400'],
]

try {
  await send('Runtime.enable')
  await setViewport(send, W, H)
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/?debug=1&nosection=1` })
  await sleep(2500)

  const famList = G_FAMILIES.map(([name]) => name).join('~')
  const css = G_FAMILIES.map(([, q]) => `family=${q}&display=swap`).join('&')
  await evalJS(send, `(async () => {
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = 'https://fonts.googleapis.com/css2?${css}'
    document.head.appendChild(link)
    await new Promise((res, rej) => { link.onload = res; link.onerror = rej })
    await document.fonts.ready
    const fams = ${JSON.stringify(famList)}.split('~')
    await Promise.all(fams.map((f) => document.fonts.load('200px "' + f + '"').catch(() => null)))
  })()`)

  const data = await evalJS(send, `(() => {
    const S1 = 'The luxury of'
    const S2 = 'coming home.'
    const fams = ${JSON.stringify(famList)}.split('~')
    const fsList = []
    for (let fs = 120; fs <= 210; fs += 2) fsList.push(fs)
    const lsList = [0, -0.01, -0.02, -0.025, -0.03, -0.04, -0.05, -0.06, -0.075, -0.09]
    const out = {}
    for (const f of fams) {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      ctx.font = '200px "' + f + '"'
      const capRatio = ctx.measureText('H').actualBoundingBoxAscent / 200
      const grid = []
      for (const fs of fsList) {
        for (const ls of lsList) {
          const span1 = document.createElement('span')
          span1.style.fontFamily = '"' + f + '", serif'
          span1.style.fontSize = fs + 'px'
          span1.style.letterSpacing = ls + 'em'
          span1.style.whiteSpace = 'nowrap'
          span1.style.position = 'absolute'
          span1.style.visibility = 'hidden'
          span1.textContent = S1
          const span2 = span1.cloneNode()
          span2.textContent = S2
          document.body.appendChild(span1)
          document.body.appendChild(span2)
          const w1 = span1.getBoundingClientRect().width
          const w2 = span2.getBoundingClientRect().width
          span1.remove()
          span2.remove()
          grid.push([fs, ls, w1, w2])
        }
      }
      out[f] = { capRatio, grid }
    }
    return JSON.stringify(out)
  })()`)
  const probe = JSON.parse(data)

  const iw = W
  const ih = H
  const vh = (px) => (px / ih) * 100
  const targetLine1 = 38.3 * iw / 100
  const targetLine2 = 42.4 * iw / 100
  const targetGap = 16.4 * ih / 100
  const targetCapMin = 12.14 * ih / 100
  const kitchenLeft = 1306
  const marginVw = 1.5
  const line2StartPx = 16 * iw / 100 + 8 * iw / 100 - 30
  const maxLine2Right = kitchenLeft - marginVw * iw / 100

  const rows = []
  for (const [fam, info] of Object.entries(probe)) {
    for (const [fs, ls, w1, w2] of info.grid) {
      const cap = fs * info.capRatio
      const lh = targetGap / fs
      const err = Math.abs(w1 - targetLine1) + Math.abs(w2 - targetLine2)
      rows.push({
        fam, fs, ls, cap, capVh: vh(cap), lh,
        w1, w2,
        err1: Math.round((Math.abs(w1 - targetLine1) / targetLine1) * 1000) / 10,
        err2: Math.round((Math.abs(w2 - targetLine2) / targetLine2) * 1000) / 10,
        line2Right: line2StartPx + w2,
        capOk: cap >= targetCapMin,
        clear: line2StartPx + w2 <= maxLine2Right,
        fit1: Math.abs(w1 - targetLine1) / targetLine1 <= 0.03,
        fit2: Math.abs(w2 - targetLine2) / targetLine2 <= 0.03,
        err,
      })
    }
  }
  // feasible: capOk && clear && fit1 && fit2 -> smallest err; else capOk && clear -> smallest err
  const feasible = rows.filter((r) => r.capOk && r.clear && r.fit1 && r.fit2).sort((a, b) => a.err - b.err)
  const capOkClear = rows.filter((r) => r.capOk && r.clear).sort((a, b) => a.err - b.err)
  console.log(`targets: line1=${targetLine1.toFixed(1)}px line2=${targetLine2.toFixed(1)}px gap=${targetGap.toFixed(1)}px capMin=${targetCapMin.toFixed(1)}px (${vh(targetCapMin).toFixed(2)}vh) maxLine2Right=${maxLine2Right.toFixed(1)}px`)
  console.log('--- best fully-feasible ---')
  console.log(feasible.slice(0, 12).map((r) => `${r.fam} fs=${r.fs}px ls=${r.ls}em lh=${r.lh.toFixed(3)} cap=${Math.round(r.cap)}px(${r.capVh.toFixed(2)}vh) w1=${Math.round(r.w1)} w2=${Math.round(r.w2)} err1=${r.err1}% err2=${r.err2}% right=${Math.round(r.line2Right)}`).join('\n'))
  console.log('--- best cap-ok + clear ---')
  console.log(capOkClear.slice(0, 12).map((r) => `${r.fam} fs=${r.fs}px ls=${r.ls}em lh=${r.lh.toFixed(3)} cap=${Math.round(r.cap)}px(${r.capVh.toFixed(2)}vh) w1=${Math.round(r.w1)} w2=${Math.round(r.w2)} err1=${r.err1}% err2=${r.err2}% right=${Math.round(r.line2Right)}`).join('\n'))
  // per-family best feasible or capOkClear
  console.log('--- per-family best (capOk&&clear) ---')
  const byFam = {}
  for (const r of capOkClear) {
    if (!byFam[r.fam] || r.err < byFam[r.fam].err) byFam[r.fam] = r
  }
  for (const [fam, r] of Object.entries(byFam)) {
    console.log(`${fam}: fs=${r.fs}px ls=${r.ls}em lh=${r.lh.toFixed(3)} cap=${Math.round(r.cap)}px(${r.capVh.toFixed(2)}vh) w1=${Math.round(r.w1)} w2=${Math.round(r.w2)} err1=${r.err1}% err2=${r.err2}% right=${Math.round(r.line2Right)}`)
  }
} finally {
  ws.close()
  chrome.kill()
}
