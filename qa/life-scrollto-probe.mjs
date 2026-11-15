import { launchChrome, connectCDP, evalJS, sleep } from './lib/cdp.mjs'

const PORT = 9339
const chrome = launchChrome(PORT, 'life-scrollto', { w: 1920, h: 1080 })
try {
  const { send } = await connectCDP(PORT, 45000)
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Page.navigate', { url: 'https://reposeresidence.com/' })
  await sleep(6500)
  for (const target of [3000, 6000, 9000, 12000, 13500]) {
    await evalJS(send, `window.scrollTo(0, ${target})`, true)
    await sleep(1200)
    const st = await evalJS(send, `({ sy: Math.round(scrollY), life: !!document.querySelector('#life'), sections: [...document.querySelectorAll('section')].map(s => (s.id || '') + ':' + s.className).slice(0,20) })`, true)
    console.log('target', target, JSON.stringify(st))
    if (st.life) break
  }
} finally {
  chrome.kill()
}
