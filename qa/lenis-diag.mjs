import { launchChrome, connectCDP, evalJS, setViewport, sleep } from './lib/cdp.mjs'

const PORT = 9293
const chrome = launchChrome(PORT, 'lenis-diag', { w: 1920, h: 1080 })
const { ws, send } = await connectCDP(PORT)

try {
  await send('Runtime.enable')
  await setViewport(send, 1920, 1080)
  await send('Page.navigate', { url: 'https://reposeresidence.com/' })
  await sleep(15000)
  const probe = () => evalJS(send, `(() => {
    const L = window.lenis || window.__lenis || null
    let lScroll = null
    if (L) { try { lScroll = L.scroll } catch {} }
    const body = document.querySelector('.repose-experience, #root > div')
    const b = body ? body.getBoundingClientRect() : null
    return JSON.stringify({
      sy: window.scrollY,
      dTop: document.documentElement.scrollTop,
      lScroll,
      markerY: b ? Math.round(b.top) : null,
      markerH: body ? body.scrollHeight : null,
      docH: document.documentElement.scrollHeight,
      interiors: !!document.getElementById('interiors'),
    })
  })()`)
  console.log('before', await probe())
  await evalJS(send, `(() => { const L = window.lenis || window.__lenis; if (L) { try { L.scrollTo(12000, { immediate: true }) } catch (e) { window.__LERR__ = String(e) } } })()`)
  await sleep(1500)
  console.log('after scrollTo 12000', await probe())
  console.log('lenis err', await evalJS(send, 'window.__LERR__ || null'))
  // try wheel again after lenis scrollTo
  for (let i = 0; i < 30; i++) {
    await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 960, y: 540, deltaX: 0, deltaY: 500 })
    await sleep(60)
  }
  await sleep(1200)
  console.log('after wheel 30x500', await probe())
} finally {
  ws.close()
  chrome.kill()
}
