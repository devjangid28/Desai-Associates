import { launchChrome, connectCDP, evalJS, setViewport, sleep } from './lib/cdp.mjs'

const PORT = 9299
const URL = 'https://reposeresidence.com/'
const chrome = launchChrome(PORT, 'ref-diag', { w: 1920, h: 1080 })
const { ws, send } = await connectCDP(PORT)

try {
  await send('Runtime.enable')
  await send('Page.enable')
  await setViewport(send, 1920, 1080)
  await send('Page.navigate', { url: URL })
  for (let i = 0; i < 40; i++) {
    await sleep(5000)
    const st = await evalJS(send, `(() => {
      const root = document.querySelector('#root')
      const sec = document.querySelector('#interiors')
      const stage = document.querySelector('#interiors .rp-interior-stage')
      const loader = document.querySelector('.rp-loader')
      const ifr = sec ? sec.getBoundingClientRect() : null
      return JSON.stringify({
        t: Date.now(),
        ready: document.readyState,
        rootKids: root ? root.childElementCount : -1,
        bodyText: document.body.innerText.slice(0, 120),
        sec: !!sec,
        stageW: stage ? Math.round(stage.getBoundingClientRect().width) : -1,
        stageH: stage ? Math.round(stage.getBoundingClientRect().height) : -1,
        loader: loader ? getComputedStyle(loader).display : 'none',
        fontStatus: document.fonts.status,
        fonts: document.fonts.size,
        scrollH: document.documentElement.scrollHeight,
        errs: document.querySelectorAll('script[src]').length,
      })
    })()`).catch(() => 'ERR')
    console.log(i, st)
    if (i > 0 && i % 8 === 0) {
      console.log('--- buffered ---')
      buffered.slice(-15).forEach((l) => console.log(l))
      buffered = []
    }
  }
} finally {
  ws.close()
  chrome.kill()
}
