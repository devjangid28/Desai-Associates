import { launchChrome, connectCDP, evalJS, sleep } from './lib/cdp.mjs'

const PORT = 9340
const chrome = launchChrome(PORT, 'life-gesture', { w: 1920, h: 1080 })
try {
  const { send } = await connectCDP(PORT, 45000)
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Page.navigate', { url: 'https://reposeresidence.com/' })
  await sleep(6500)
  await send('Input.synthesizeScrollGesture', {
    x: 960, y: 540,
    yDistance: 14000,
    speed: 800,
    gestureSourceType: 'mouse',
  })
  await sleep(6000)
  const st = await evalJS(send, `({ sy: Math.round(scrollY), docH: document.documentElement.scrollHeight, life: !!document.querySelector('#life'), sections: [...document.querySelectorAll('section')].map(s => (s.id || '') + ':' + s.className).slice(0,25) })`, true)
  console.log(JSON.stringify(st, null, 1))
} finally {
  chrome.kill()
}
