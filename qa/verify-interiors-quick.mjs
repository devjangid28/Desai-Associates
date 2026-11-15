import { launchChrome, connectCDP, evalJS, setViewport, sleep } from './lib/cdp.mjs'

const argv = Object.fromEntries(process.argv.slice(2).map((a) => {
  const m = a.match(/^--([^=]+)=(.*)$/)
  return m ? [m[1], m[2]] : [a, true]
}))
const W = Number(argv.w || 1920)
const H = Number(argv.h || 1080)
const PORT = 9250 + (W % 100)
const SRC = 'http://127.0.0.1:4173/?debug=1'

const chrome = launchChrome(PORT, 'verify-interiors', { w: W, h: H })
const { ws, send } = await connectCDP(PORT)

try {
  await send('Runtime.enable')
  await setViewport(send, W, H)
  await send('Page.navigate', { url: SRC })
  let ready = false
  for (let i = 0; i < 240 && !ready; i++) {
    ready = await evalJS(send, `(() => {
      const pre = document.querySelector('.preloader')
      const gone = !pre || getComputedStyle(pre).display === 'none'
      return gone && !!window.__M_FD__ && !!document.querySelector('#interiors .rp-interior-stage')
    })()`).catch(() => false)
    if (!ready) await sleep(500)
  }
  if (!ready) throw new Error('not ready')
  await sleep(2000)

  const info = await evalJS(send, `(() => {
    const R = (v) => Math.round(v * 100) / 100
    const rect = (el) => { const r = el.getBoundingClientRect(); return { t: R(r.top), b: R(r.bottom), h: R(r.height) } }
    const wrap = document.querySelector('.mod-scroll-wrap')
    const sec = document.querySelector('#interiors')
    const iw = document.querySelector('.rp-interior-wrap')
    const stage = document.querySelector('.rp-interior-stage')
    const wr = wrap.getBoundingClientRect()
    const ir = iw.getBoundingClientRect()
    return JSON.stringify({
      docH: document.documentElement.scrollHeight,
      docW: document.documentElement.scrollWidth,
      cliW: document.documentElement.clientWidth,
      wrapAbsTop: R(wr.top + window.scrollY),
      wrapH: wrap.offsetHeight,
      secAbsTop: R(ir.top + window.scrollY),
      secH: iw.offsetHeight,
      stageH: stage.offsetHeight,
      stagePos: getComputedStyle(stage).position,
      gap: R((ir.top + window.scrollY) - (wr.top + window.scrollY + wrap.offsetHeight)),
    })
  })()`)
  console.log('LAYOUT', info)

  const j = JSON.parse(info)
  const pinStart = j.secAbsTop
  const pinDist = Math.round(H * 1.5)
  for (const f of [0, 0.25, 0.5, 0.75, 1]) {
    const y = Math.round(pinStart + f * pinDist)
    await evalJS(send, `(() => { const L = window.__lenis; if (L) L.stop(); window.scrollTo(0, ${y}); document.scrollingElement.scrollTop = ${y} })()`)
    await sleep(700)
    const s = await evalJS(send, `(() => {
      const stage = document.querySelector('.rp-interior-stage')
      const wide = document.querySelector('.rp-interior-wide')
      const h2 = document.querySelector('.rp-interior-stage h2')
      const r = (el) => { const x = el.getBoundingClientRect(); return { t: Math.round(x.top), b: Math.round(x.bottom), l: Math.round(x.left), r: Math.round(x.right) } }
      const m = (el) => { const x = new DOMMatrix(getComputedStyle(el).transform); return { e: Math.round(x.e), f: Math.round(x.f), a: Math.round(x.a * 100) / 100 } }
      return JSON.stringify({ sy: Math.round(window.scrollY), stage: r(stage), stagePos: getComputedStyle(stage).position, stageTf: m(stage), wide: r(wide), wideTf: m(wide), h2: r(h2), h2Tf: m(h2) })
    })()`)
    console.log(`p=${f}`, s)
  }
} finally {
  ws.close()
  chrome.kill()
}
