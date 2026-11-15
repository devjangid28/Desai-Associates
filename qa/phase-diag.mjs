import { launchChrome, connectCDP, evalJS, setViewport, sleep, wheel } from './lib/cdp.mjs'

const PORT = 9291
const chrome = launchChrome(PORT, 'phase-diag', { w: 1920, h: 1080 })
const { ws, send } = await connectCDP(PORT)

try {
  await send('Runtime.enable')
  await setViewport(send, 1920, 1080)
  await send('Page.navigate', { url: 'https://reposeresidence.com/' })
  await sleep(20000)

  const state = () => evalJS(send, `(() => {
    const root = document.querySelector('#root > div, #root')
    const exp = document.querySelector('.repose-experience')
    const buttons = Array.from(document.querySelectorAll('button, a')).map(b => ({ tag: b.tagName, cls: String(b.className).slice(0, 60), txt: (b.innerText || '').slice(0, 40) })).slice(0, 20)
    return JSON.stringify({
      rootCls: root ? String(root.className).slice(0, 80) : null,
      rootDS: root ? JSON.stringify(Object.fromEntries(Array.from(root.attributes).map(a => [a.name, a.value]))) : null,
      expDS: exp ? JSON.stringify(Object.fromEntries(Array.from(exp.attributes).map(a => [a.name, a.value]))) : null,
      buttons,
      sy: window.scrollY,
      docH: document.documentElement.scrollHeight,
    })
  })()`)

  console.log('state0', await state())
  // try clicking center (in case an overlay covers)
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 960, y: 540, button: 'left', buttons: 1, clickCount: 1 })
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 960, y: 540, button: 'left', buttons: 0, clickCount: 1 })
  await sleep(3000)
  console.log('after click', await state())

  // try pressing Enter / Space / arrows
  for (const key of ['Enter', ' ', 'ArrowDown', 'PageDown']) {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code: key === ' ' ? 'Space' : key, windowsVirtualKeyCode: key === ' ' ? 32 : key === 'Enter' ? 13 : key === 'ArrowDown' ? 40 : 34 })
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key === ' ' ? 'Space' : key, windowsVirtualKeyCode: key === ' ' ? 32 : key === 'Enter' ? 13 : key === 'ArrowDown' ? 40 : 34 })
    await sleep(1500)
    console.log('after key', key, await state())
  }

  // wheel again
  for (let i = 0; i < 80; i++) {
    await wheel(send, 700, 960, 540)
    await sleep(40)
  }
  await sleep(2000)
  console.log('after wheel', await state())
} finally {
  ws.close()
  chrome.kill()
}
