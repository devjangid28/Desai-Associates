import { launchChrome, connectCDP, evalJS, setViewport, sleep, wheel } from './lib/cdp.mjs'

const PORT = 9292
const chrome = launchChrome(PORT, 'scroll-scan', { w: 1920, h: 1080 })
const { ws, send } = await connectCDP(PORT)

try {
  await send('Runtime.enable')
  await setViewport(send, 1920, 1080)
  await send('Page.navigate', { url: 'https://reposeresidence.com/' })
  await sleep(15000)

  const scanScroll = () => evalJS(send, `(() => {
    const out = []
    const all = Array.from(document.querySelectorAll('*'))
    for (const el of all) {
      if (el.scrollTop > 0 || el.scrollHeight > el.clientHeight + 100) {
        const s = getComputedStyle(el)
        out.push({ tag: el.tagName, cls: String(el.className).slice(0, 60), st: Math.round(el.scrollTop), sh: el.scrollHeight, ch: el.clientHeight, oy: s.overflowY, pos: s.position })
      }
    }
    return JSON.stringify({ sy: window.scrollY, docH: document.documentElement.scrollHeight, els: out.slice(0, 15) })
  })()`)

  console.log('initial', await scanScroll())
  // wheel a lot
  for (let i = 0; i < 120; i++) {
    await wheel(send, 800, 960, 540)
    await sleep(40)
  }
  await sleep(2000)
  console.log('after wheel 120x800', await scanScroll())

  // then jump via html scrollTop
  await evalJS(send, `document.documentElement.scrollTop = 12000; document.body.scrollTop = 12000`)
  await sleep(2500)
  console.log('after js scrollTop=12000', await scanScroll())
  await sleep(2500)
  console.log('settled', await scanScroll())
} finally {
  ws.close()
  chrome.kill()
}
