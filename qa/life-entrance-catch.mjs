import { launchChrome, connectCDP, evalJS, sleep } from './lib/cdp.mjs'

const URL = 'file:///C:/Users/DK/Desktop/interior%20design/qa/ref/life-harness.html'
const PORT = 9342
const chrome = launchChrome(PORT, 'life-entrance', { w: 1920, h: 1080 })
try {
  const { send } = await connectCDP(PORT, 45000)
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Page.navigate', { url: URL })
  const samples = []
  let started = Date.now()
  while (Date.now() - started < 3000) {
    const s = await evalJS(send, `(() => {
      const el = document.querySelector('#life .rp-index-title .rp-clip > span')
      if (!el) return null
      const lead = document.querySelector('#life .rp-index-lead')
      const foot = document.querySelector('#life .rp-index-foot')
      const m = new DOMMatrix(getComputedStyle(el).transform)
      const lc = lead ? getComputedStyle(lead) : null
      const fc = foot ? getComputedStyle(foot) : null
      const list = document.querySelector('#life .rp-index-list')
      return {
        t: Date.now(),
        yPercent: Math.round((m.f / el.getBoundingClientRect().height) * 100 - 100),
        op: getComputedStyle(el).opacity,
        leadOp: lc ? lc.opacity : null,
        leadY: lc && lc.transform !== 'none' ? Math.round(new DOMMatrix(lc.transform).f) : 0,
        footOp: fc ? fc.opacity : null,
        footY: fc && fc.transform !== 'none' ? Math.round(new DOMMatrix(fc.transform).f) : 0,
        isLive: list ? list.classList.contains('is-live') : null,
      }
    })()`, true)
    if (s) {
      const last = samples[samples.length - 1]
      if (!last || s.t - last.t >= 40) samples.push(s)
    }
    await sleep(25)
  }
  console.log(JSON.stringify(samples, null, 1))
} finally {
  chrome.kill()
}
