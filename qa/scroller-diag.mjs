import { launchChrome, connectCDP, evalJS, setViewport, sleep } from './lib/cdp.mjs'

const PORT = 9294
const chrome = launchChrome(PORT, 'scroller-diag', { w: 1920, h: 1080 })
const { ws, send } = await connectCDP(PORT)

try {
  await send('Runtime.enable')
  await setViewport(send, 1920, 1080)
  await send('Page.navigate', { url: 'https://reposeresidence.com/' })
  await sleep(15000)
  const info = await evalJS(send, `(() => {
    const all = Array.from(document.querySelectorAll('*')).filter(el => {
      const s = getComputedStyle(el)
      return el.scrollHeight > el.clientHeight + 50 && (s.overflowY === 'auto' || s.overflowY === 'scroll' || s.overflow === 'auto' || s.overflow === 'scroll')
    })
    return JSON.stringify(all.slice(0, 10).map(el => ({ tag: el.tagName, cls: String(el.className).slice(0, 80), sh: el.scrollHeight, ch: el.clientHeight, st: el.scrollTop, pos: getComputedStyle(el).position })))
  })()`)
  console.log('candidates', info)
  const lenis = await evalJS(send, `(() => {
    const L = window.__lenis || window.lenis || null
    if (!L) return null
    return JSON.stringify({ has: true, wrapper: L.wrapper ? String(L.wrapper.tagName) + '.' + String(L.wrapper.className).slice(0, 60) : null, content: L.content ? String(L.content.className).slice(0, 60) : null })
  })()`)
  console.log('lenis', lenis)
} finally {
  ws.close()
  chrome.kill()
}
