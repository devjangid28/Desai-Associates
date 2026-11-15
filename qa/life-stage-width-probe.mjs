import { launchChrome, connectCDP, evalJS, sleep } from './lib/cdp.mjs'

const URL = 'file:///C:/Users/DK/Desktop/interior%20design/qa/ref/life-harness.html'
const PORT = 9344
const chrome = launchChrome(PORT, 'life-stage-width', { w: 390, h: 844 })
try {
  const { send } = await connectCDP(PORT, 45000)
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true, screenWidth: 390, screenHeight: 844 })
  await send('Page.navigate', { url: URL })
  await sleep(3000)
  const info = await evalJS(send, `(() => {
    const stage = document.querySelector('#life .rp-index-stage')
    const body = document.querySelector('#life .rp-index-body')
    const cs = getComputedStyle(stage)
    const rules = []
    for (const sheet of document.styleSheets) {
      let rulesList = []
      try { rulesList = sheet.cssRules } catch { continue }
      const walk = (rs) => {
        for (const r of rs) {
          if (r.cssRules) walk(r.cssRules)
          else if (r.selectorText && /rp-index-stage/.test(r.selectorText)) rules.push(r.cssText)
        }
      }
      walk(rulesList)
    }
    return {
      stageW: cs.width, stageMaxW: cs.maxWidth, stageMinW: cs.minWidth,
      stageH: cs.height, stageMaxH: cs.maxHeight, stageMinH: cs.minHeight,
      stageAspect: cs.aspectRatio, stageJustify: cs.justifySelf, stageAlign: cs.alignSelf, stageFloat: cs.cssFloat, stageContain: cs.contain, stageOverflow: cs.overflow, stageTransform: cs.transform, stageWillChange: cs.willChange, stageMargin: cs.margin, stagePadding: cs.padding, stageBorder: cs.border, stageBoxSizing: cs.boxSizing, stageDisplay: cs.display, stagePosition: cs.position, stageInset: cs.inset, stageObjectFit: cs.objectFit, stageObjectPosition: cs.objectPosition, stageOverflowClip: cs.overflowClipMargin,
      bodyW: getComputedStyle(body).width, bodyJustify: getComputedStyle(body).justifyItems,
      bodyCols: getComputedStyle(body).gridTemplateColumns,
      figureDisplay: cs.display,
      rules: rules.slice(0, 10),
    }
  })()`, true)
  console.log(JSON.stringify(info, null, 1))
} finally {
  chrome.kill()
}
