import gsap from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(SplitText, ScrollTrigger)

const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export function setupMobileAboutReveals(section) {
  const reduce = reduceMotion()
  const played = new WeakSet()
  const triggers = new WeakMap()
  const splits = new Set()

  const killTriggers = (el) => {
    const list = triggers.get(el)
    if (list) {
      list.forEach((t) => t.kill())
      triggers.delete(el)
    }
  }

  const splitText = (el) => {
    if (el._split) return el._split
    const s = new SplitText(el, {
      type: 'lines,words',
      tag: 'span',
      linesClass: 'split-line',
      wordsClass: 'split-word',
      mask: 'lines',
    })
    el._split = s
    splits.add(s)
    s.lines.forEach((line) => {
      line.style.paddingBottom = '0.12em'
      line.style.marginBottom = '-0.12em'
    })
    s.words.forEach((w) => w.setAttribute('aria-hidden', 'true'))
    s.lines.forEach((l) => l.parentElement?.setAttribute('aria-hidden', 'true'))
    return s
  }

  const register = (el, trigger) => {
    const list = triggers.get(el) || []
    list.push(trigger)
    triggers.set(el, list)
  }

  const revealHost = (el) => {
    const host = el.closest?.('[data-reveal="p"]')
    if (host && host !== el) gsap.set(host, { visibility: 'visible' })
  }

  const prepareText = (el) => {
    killTriggers(el)
    if (reduce) {
      const s = splitText(el)
      gsap.set(s.words, { yPercent: 0, visibility: 'visible' })
      gsap.set(el, { visibility: 'visible' })
      revealHost(el)
      played.add(el)
      return
    }
    const s = splitText(el)
    gsap.set(el, { visibility: 'visible' })
    revealHost(el)
    if (el.tagName === 'H2' && s.lines[0]) {
      s.lines[0].parentElement?.classList.add('h2-line-first')
    }
    gsap.set(s.words, { yPercent: 100, visibility: 'hidden' })

    const tl = gsap.timeline({ paused: true })
    s.lines.forEach((line, li) => {
      tl.to(
        line.querySelectorAll('.split-word'),
        { yPercent: 0, duration: 0.9, ease: 'power3.out', stagger: 0.02 },
        li * 0.08,
      )
    })
    tl.eventCallback('onComplete', () => played.add(el))

    register(
      el,
      ScrollTrigger.create({
        trigger: el,
        start: 'top 85%',
        once: true,
        onEnter: () => {
          gsap.set(s.words, { visibility: 'visible' })
          tl.play()
        },
      }),
    )
  }

  const prepareCtn = (el) => {
    killTriggers(el)
    if (reduce) {
      gsap.set(el, { opacity: 1, y: 0, visibility: 'visible' })
      played.add(el)
      return
    }
    gsap.set(el, { opacity: 0, y: '1rem', visibility: 'visible' })
    register(
      el,
      ScrollTrigger.create({
        trigger: el,
        start: 'top 90%',
        once: true,
        onEnter: () =>
          gsap.to(el, {
            opacity: 1,
            y: 0,
            duration: 0.8,
            ease: 'power3.out',
            onComplete: () => {
              gsap.set(el, { clearProps: 'transform,opacity' })
              played.add(el)
            },
          }),
      }),
    )
  }

  const prepareImg = (el) => {
    const imgEl = el.querySelector('img')
    if (!imgEl) return
    killTriggers(el)
    if (reduce) {
      gsap.set(imgEl, { opacity: 1, yPercent: 0 })
      played.add(el)
      return
    }
    gsap.set(imgEl, { opacity: 0, yPercent: 4 })
    register(
      el,
      ScrollTrigger.create({
        trigger: el,
        start: 'top 85%',
        once: true,
        onEnter: () =>
          gsap.to(imgEl, {
            opacity: 1,
            yPercent: 0,
            duration: 1,
            ease: 'power2.out',
            onComplete: () => played.add(el),
          }),
      }),
    )
  }

  const prepareLine = (el, vertical) => {
    killTriggers(el)
    if (reduce) {
      gsap.set(el, { scaleY: 1, opacity: 1, transformOrigin: vertical ? 'top center' : 'left center' })
      played.add(el)
      return
    }
    gsap.set(el, { scaleY: 0, opacity: 0, transformOrigin: vertical ? 'top center' : 'left center' })
    register(
      el,
      ScrollTrigger.create({
        trigger: el,
        start: 'top 88%',
        once: true,
        onEnter: () =>
          gsap.to(el, { scaleY: 1, opacity: 1, duration: 1.2, ease: 'power2.out' }),
      }),
    )
  }

  const prepare = () => {
    section.querySelectorAll('[data-reveal="p"]').forEach((container) => {
      const targets = container.querySelectorAll('.p-block')
      if (targets.length) targets.forEach(prepareText)
      else prepareText(container)
    })
    section.querySelectorAll('[data-reveal="ctn"]').forEach(prepareCtn)
    section.querySelectorAll('[data-reveal]:not([data-reveal="p"]):not([data-reveal="ctn"])').forEach(prepareImg)
    section.querySelectorAll('.about-s_img_line .line-t-b, .about-s_content_line .line-t-b, .about-s_lead_line .line-lt-rb').forEach((l) => prepareLine(l, true))
    section.querySelectorAll('.page-divider .line-h').forEach((l) => prepareLine(l, false))
    ScrollTrigger.refresh()
  }

  if (document.fonts?.ready) {
    document.fonts.ready.then(prepare).catch(() => prepare())
  } else {
    prepare()
  }

  const onResize = () => {
    section.querySelectorAll('[data-reveal="p"]').forEach((container) => {
      const targets = container.querySelectorAll('.p-block')
      const items = targets.length ? targets : [container]
      items.forEach((el) => {
        if (played.has(el)) return
        killTriggers(el)
        if (el._split) {
          el._split.revert()
          delete el._split
        }
        prepareText(el)
      })
    })
    ScrollTrigger.refresh()
  }
  window.addEventListener('resize', onResize)
  window.addEventListener('orientationchange', onResize)

  return () => {
    window.removeEventListener('resize', onResize)
    window.removeEventListener('orientationchange', onResize)
    splits.forEach((s) => s.revert())
  }
}
