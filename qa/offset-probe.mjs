import { launchChrome, connectCDP, evalJS, setViewport, sleep, wheel } from './lib/cdp.mjs'

async function probe(target) {
  const CDP = target === 'ref' ? 9288 : 9289
  const chrome = launchChrome(CDP, 'offset-' + target, { w: 1917, h: 922 })
  const { ws, send } = await connectCDP(CDP)
  try {
    await send('Runtime.enable')
    await setViewport(send, 1917, 922)
    await send('Page.navigate', { url: target === 'ref' ? 'https://reposeresidence.com/' : 'http://127.0.0.1:4173/?debug=1' })
    let ready = false
    for (let i = 0; i < 180 && !ready; i++) {
      ready = await evalJS(send, `(() => { const sec = document.querySelector("#interiors .rp-interior-stage"); if (!sec) return false; return sec.getBoundingClientRect().width > 50 && document.fonts.status === "loaded" })()`).catch(() => false)
      if (!ready) await sleep(1000)
    }
    if (!ready && target === 'ref') {
      for (let i = 0; i < 1000; i++) {
        await wheel(send, 900)
        await sleep(35)
        if (i % 24 === 23) {
          await evalJS(send, `(() => { const b = document.querySelector(".fx-gate__skip"); if (b) b.click() })()`).catch(() => {})
          await sleep(600)
        }
        if (i % 40 === 39) {
          ready = await evalJS(send, `(() => { const s = document.querySelector("#interiors .rp-interior-stage"); return !!s && s.getBoundingClientRect().width > 50 })()`).catch(() => false)
          if (ready) break
        }
      }
      if (!ready) throw new Error('ref not mounted')
      for (let i = 0; i < 800; i++) {
        const sy = await evalJS(send, 'window.scrollY').catch(() => 0)
        if (sy <= 0) break
        await wheel(send, -900)
        await sleep(30)
      }
      await sleep(1500)
    }
    const pin = JSON.parse(await evalJS(send, `(() => {
      const iw = document.querySelector("#interiors .rp-interior-wrap")
      const spacer = document.querySelector("#interiors .pin-spacer") || document.querySelector(".rp-interiors .pin-spacer")
      const stage = document.querySelector("#interiors .rp-interior-stage")
      const box = iw || spacer
      const r = box.getBoundingClientRect()
      return JSON.stringify({ start: Math.round(r.top + window.scrollY), dist: box.offsetHeight - stage.offsetHeight })
    })()`))
    await evalJS(send, `window.scrollTo(0, ${Math.round(pin.start + pin.dist)})`)
    await sleep(1500)
    const st = await evalJS(send, `(() => {
      const h2 = document.querySelector("#interiors .rp-interior-stage h2")
      const em = h2 ? h2.querySelector("em") : null
      if (!h2 || !em) return null
      const c = getComputedStyle(h2)
      const ec = getComputedStyle(em)
      const hr = h2.getBoundingClientRect()
      const er = em.getBoundingClientRect()
      return JSON.stringify({
        h2Font: c.fontFamily.split(',')[0],
        h2Left: Math.round(hr.left),
        h2Top: Math.round(hr.top),
        h2W: Math.round(hr.width),
        emFont: ec.fontFamily.split(',')[0],
        emLeft: Math.round(er.left),
        emPadL: ec.paddingLeft,
        emW: Math.round(er.width),
      })
    })()`)
    console.log(target, st)
  } finally {
    ws.close()
    chrome.kill()
  }
}

await probe('ref')
await probe('mine')
