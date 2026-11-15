import { launchChrome, connectCDP, evalJS, wheel, mouseMove, sleep } from './lib/cdp.mjs'

const PORT = 9336
const chrome = launchChrome(PORT, 'life-intro', { w: 1920, h: 1080 })
try {
  const { send } = await connectCDP(PORT, 45000)
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Page.navigate', { url: 'https://reposeresidence.com/' })
  await sleep(5000)
  const snap = () => evalJS(send, `(() => {
    const els = [...document.querySelectorAll('body *')].filter(e => {
      const s = getComputedStyle(e)
      return s.display !== 'none' && s.visibility !== 'hidden' && e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().height > 0
    })
    const interesting = els.filter(e => {
      const r = e.getBoundingClientRect()
      return (r.width > 80 && r.height > 40) && (e.children.length === 0 || e.tagName === 'BUTTON' || e.tagName === 'A')
    }).slice(0, 60).map(e => {
      const r = e.getBoundingClientRect()
      return { tag: e.tagName, cls: (e.className && e.className.toString ? e.className.toString() : '').slice(0, 60), id: e.id, text: (e.innerText || '').slice(0, 60), w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x), y: Math.round(r.y), visible: r.top < innerHeight && r.bottom > 0 }
    })
    return {
      bodyText: document.body.innerText.slice(0, 300),
      scrollY: Math.round(scrollY),
      docH: document.documentElement.scrollHeight,
      iw: innerWidth, ih: innerHeight,
      interesting,
      opening: document.querySelector('.opening') ? { cls: document.querySelector('.opening').className, rect: (() => { const r = document.querySelector('.opening').getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } })() } : null,
      fxPlate: document.querySelector('.fx-plate') ? document.querySelector('.fx-plate').className : null,
      loading: document.querySelector('.rp-loader') ? document.querySelector('.rp-loader').className : null,
    }
  })()`, true)
  console.log('--- initial ---')
  console.log(JSON.stringify(await snap(), null, 1))
  // try clicking visible interactive elements
  const clicks = await evalJS(send, `(() => {
    const out = []
    const cands = [...document.querySelectorAll('button, a, [role=button], .rp-scroll-word, .opening, .fx-plate')].filter(e => {
      const r = e.getBoundingClientRect()
      return r.width > 0 && r.height > 0 && r.top < innerHeight && r.bottom > 0
    }).slice(0, 12)
    for (const e of cands) {
      const r = e.getBoundingClientRect()
      out.push({ tag: e.tagName, cls: (e.className || '').toString().slice(0, 50), text: (e.innerText || '').slice(0, 40), x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) })
    }
    return out
  })()`, true)
  console.log('--- click candidates ---')
  console.log(JSON.stringify(clicks, null, 1))
  for (const c of clicks || []) {
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: c.x, y: c.y })
    await sleep(120)
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: c.x, y: c.y, button: 'left', buttons: 1, clickCount: 1 })
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: c.x, y: c.y, button: 'left', buttons: 0, clickCount: 1 })
    await sleep(900)
    const hasLife = await evalJS(send, `!!document.querySelector('#life')`, true)
    console.log('clicked', c.tag, c.cls, c.text, '-> life?', hasLife, 'sy=', await evalJS(send, `Math.round(scrollY)`, true))
    if (hasLife) break
  }
  // try keys
  for (const key of ['ArrowDown', 'Enter', ' ', 'Spacebar']) {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code: key, windowsVirtualKeyCode: key === 'ArrowDown' ? 40 : key === 'Enter' ? 13 : 32 })
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key, windowsVirtualKeyCode: key === 'ArrowDown' ? 40 : key === 'Enter' ? 13 : 32 })
    await sleep(700)
    const hasLife = await evalJS(send, `!!document.querySelector('#life')`, true)
    console.log('key', key, 'life?', hasLife, 'sy=', await evalJS(send, `Math.round(scrollY)`, true))
    if (hasLife) break
  }
  console.log('--- after attempts ---')
  console.log(JSON.stringify(await snap(), null, 1))
} finally {
  chrome.kill()
}
