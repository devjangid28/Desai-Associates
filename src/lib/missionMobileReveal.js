import gsap from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(SplitText, ScrollTrigger)

const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export function setupMobileMissionReveals(section) {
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

  const register = (el, trigger) => {
    const list = triggers.get(el) || []
    list.push(trigger)
    triggers.set(el, list)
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

  const prepareHeading = (el) => {
    killTriggers(el)
    const masks = Array.from(el.querySelectorAll('.split-line-mask'))
    const words = Array.from(el.querySelectorAll('.split-word'))
    if (!masks.length || !words.length) return

    if (reduce) {
      gsap.set(words, { yPercent: 0, visibility: 'visible' })
      gsap.set(el, { visibility: 'visible' })
      played.add(el)
      return
    }

    gsap.set(el, { visibility: 'visible' })
    gsap.set(words, { yPercent: 100, visibility: 'hidden' })

    if (masks[2]) masks[2].classList.add('mission-line-offset')

    const tl = gsap.timeline({ paused: true })
    masks.forEach((mask, mi) => {
      tl.to(
        mask.querySelectorAll('.split-word'),
        { yPercent: 0, duration: 1, ease: 'power3.out', stagger: 0.02 },
        mi * 0.1,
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
          gsap.set(words, { visibility: 'visible' })
          tl.play()
        },
      }),
    )
  }

  const prepareText = (el, delay = 0) => {
    killTriggers(el)
    if (reduce) {
      const s = splitText(el)
      gsap.set(s.words, { yPercent: 0, visibility: 'visible' })
      gsap.set(el, { visibility: 'visible' })
      played.add(el)
      return
    }
    const s = splitText(el)
    gsap.set(el, { visibility: 'visible' })
    gsap.set(s.words, { yPercent: 100, visibility: 'hidden' })

    const tl = gsap.timeline({ paused: true, delay })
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

  const prepare = () => {
    const heading = section.querySelector('.mission-s_title-r')
    if (heading) prepareHeading(heading)

    const label = section.querySelector('.mission-s_title h2')
    const desc = section.querySelector('.mission-s_desc p')
    if (label) prepareText(label, 0)
    if (desc) prepareText(desc, 0.1)

    ScrollTrigger.refresh()
  }

  if (document.fonts?.ready) {
    document.fonts.ready.then(prepare).catch(() => prepare())
  } else {
    prepare()
  }

  const onResize = () => {
    const heading = section.querySelector('.mission-s_title-r')
    if (heading && !played.has(heading)) {
      killTriggers(heading)
      prepareHeading(heading)
    }
    const label = section.querySelector('.mission-s_title h2')
    const desc = section.querySelector('.mission-s_desc p')
    ;[label, desc].forEach((el) => {
      if (!el || played.has(el)) return
      killTriggers(el)
      if (el._split) {
        el._split.revert()
        delete el._split
      }
      prepareText(el, el === desc ? 0.1 : 0)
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
