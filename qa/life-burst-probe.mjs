import { launchChrome, connectCDP, evalJS, wheel, sleep } from './lib/cdp.mjs'

const PORT = 9341
const chrome = launchChrome(PORT, 'life-burst', { w: 1920, h: 1080 })
try {
  const { send } = await connectCDP(PORT, 45000)
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Page.navigate', { url: 'https://reposeresidence.com/' })
  await sleep(6500)
  let prev = -1
  for (let burst = 0; burst < 30; burst++) {
    for (let i = 0; i < 8; i++) {
      await wheel(send, 1200, 960, 540)
      await sleep(30)
    }
    await sleep(800)
    const st = await evalJS(send, `({ sy: Math.round(scrollY), docH: document.documentElement.scrollHeight, life: !!document.querySelector('#life'), sections: [...document.querySelectorAll('section')].map(s => (s.id || '') + ':' + s.className).slice(0,25) })`, true)
    if (st.sy !== prev) { console.log('burst', burst, JSON.stringify(st)); prev = st.sy }
    if (st.life) break
  }
} finally {
  chrome.kill()
}
