import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { CustomEase } from 'gsap/CustomEase'
import './MobileWhatWeDo.css'

gsap.registerPlugin(SplitText, ScrollTrigger, CustomEase)

const MOBILE_MQ = '(max-width: 767px)'

const DUR_L = 1.2
const DUR_M = 0.8
const DUR_S = 0.4
const STAGGER = 0.1
const DELAY_REVEAL = 0.3

let easesReady = false
const ensureEases = () => {
  if (easesReady) return
  CustomEase.create('mwwOut', '0.25,1,0.5,1')
  CustomEase.create('mwwInOut', '0.75,0,0.25,1')
  CustomEase.create('mwwIn', '0.5,0,0.75,0')
  easesReady = true
}

const OUT = 'mwwOut'
const IN_OUT = 'mwwInOut'
const IN = 'mwwIn'

const CARDS = [
  {
    label: 'Our core',
    title: 'End to End Interior Design',
    img: '/mww/card-1.jpg',
    text:
      'We shape every space from the first idea to the final detail. We study the site and the way our clients live, develop a clear concept, detail every material and joint, and manage the work on site through to completion, so the finished home feels exactly as imagined and lasts for years.',
  },
  {
    label: 'Helping our partners',
    title: 'Advisory',
    img: '/mww/card-2.jpg',
    text:
      'We also advise selected partners and developers. From defining the interior concept of a project to planning budgets, materials and timelines, we offer calm, practical guidance at every stage of the process.',
  },
  {
    label: 'Bespoke Solutions',
    title: 'Custom Furniture & Joinery',
    img: '/mww/card-3.jpg',
    text:
      'Where the space asks for it, we design and have made bespoke furniture, joinery and lighting with trusted local workshops, so that every piece belongs to the room it was made for.',
  },
]

const AMBITION =
  'Our ambition is to create timeless, considered interiors that enrich lives and endure for generations.'

function findOldSection() {
  const heads = Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,h6'))
  const matches = heads.filter((h) => h.textContent.trim().toLowerCase() === 'what we do')
  for (const h of matches) {
    const sec = h.closest('section')
    if (sec) {
      const r = sec.getBoundingClientRect()
      console.info('[MobileWhatWeDo] old section found', {
        tag: sec.tagName.toLowerCase(),
        id: sec.id || '',
        className: typeof sec.className === 'string' ? sec.className : '',
        height: Math.round(r.height),
        heading: h.tagName.toLowerCase(),
        headingClass: typeof h.className === 'string' ? h.className : '',
      })
      return sec
    }
  }
  return null
}

function MwwContent() {
  const rootRef = useRef(null)
  const [open, setOpen] = useState(-1)
  const openRef = useRef(-1)
  const panelRefs = useRef([])
  const vRefs = useRef([])
  const imgWRefs = useRef([])
  const imgRefs = useRef([])
  const paraRefs = useRef([])
  const ctxRef = useRef(null)
  const reducedRef = useRef(false)
  const refreshTimer = useRef(null)
  const failTimer = useRef(null)

  const refreshSoon = () => {
    clearTimeout(refreshTimer.current)
    refreshTimer.current = setTimeout(() => ScrollTrigger.refresh(), 150)
  }

  const revealLines = (el, delayBase = DELAY_REVEAL) => {
    if (!el._split) return
    return gsap.fromTo(
      el._split.lines,
      { yPercent: 110 },
      { yPercent: 0, duration: DUR_L, stagger: STAGGER, delay: delayBase, ease: OUT, overwrite: true },
    )
  }

  const hideLines = (el, delayBase = 0) => {
    if (!el._split) return
    return gsap.to(
      el._split.lines,
      { yPercent: -110, duration: DUR_S, stagger: 0.5 * STAGGER, delay: delayBase, ease: IN, overwrite: true },
    )
  }

  const revealWords = (el, delayBase = DELAY_REVEAL) => {
    if (!el._split) return
    return gsap.fromTo(
      el._split.words,
      { yPercent: 135 },
      { yPercent: 0, duration: DUR_L, stagger: STAGGER, delay: delayBase, ease: OUT, overwrite: true },
    )
  }

  const hideWords = (el, delayBase = 0) => {
    if (!el._split) return
    return gsap.to(
      el._split.words,
      { yPercent: -135, duration: DUR_S, stagger: 0.25 * STAGGER, delay: delayBase, ease: IN, overwrite: true },
    )
  }

  const revealImg = (i, delayBase = DELAY_REVEAL) => {
    const w = imgWRefs.current[i]
    const im = imgRefs.current[i]
    if (!w || !im) return
    gsap.fromTo(w, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: DUR_L, delay: delayBase, ease: IN_OUT, overwrite: true })
    gsap.fromTo(im, { scale: 1.5 }, { scale: 1, duration: DUR_L, delay: delayBase, ease: IN_OUT, overwrite: true })
  }

  const hideImg = (i) => {
    const w = imgWRefs.current[i]
    const im = imgRefs.current[i]
    if (!w || !im) return
    gsap.to(w, { clipPath: 'inset(100% 0% 0% 0%)', duration: DUR_L, ease: IN_OUT, overwrite: true })
    gsap.to(im, { scale: 1.5, duration: DUR_L, ease: IN_OUT, overwrite: true })
  }

  const setPanelState = (i, isOpen) => {
    const panel = panelRefs.current[i]
    const btn = panel?.previousElementSibling
    if (!panel) return
    panel.inert = !isOpen
    panel.setAttribute('aria-hidden', isOpen ? 'false' : 'true')
    if (btn && btn.nodeName === 'BUTTON') btn.setAttribute('aria-expanded', String(isOpen))
    panel.classList.toggle('is-open', isOpen)
  }

  const openCard = (i) => {
    const panel = panelRefs.current[i]
    if (!panel) return
    setPanelState(i, true)
    if (reducedRef.current) {
      gsap.set(panel, { height: 'auto' })
      gsap.set(vRefs.current[i], { rotate: -90 })
      gsap.set(imgWRefs.current[i], { clipPath: 'inset(0% 0% 0% 0%)' })
      gsap.set(imgRefs.current[i], { scale: 1 })
      paraRefs.current[i]?._split && gsap.set(paraRefs.current[i]._split.lines, { yPercent: 0 })
      return
    }
    gsap.to(panel, { height: 'auto', duration: DUR_L, ease: OUT, overwrite: true, onComplete: refreshSoon })
    gsap.fromTo(vRefs.current[i], { rotate: 0 }, { rotate: -90, duration: DUR_M, ease: IN_OUT, overwrite: true })
    revealImg(i)
    paraRefs.current[i] && revealLines(paraRefs.current[i])
  }

  const closeCard = (i) => {
    const panel = panelRefs.current[i]
    if (!panel) return
    if (reducedRef.current) {
      gsap.set(panel, { height: 0 })
      gsap.set(vRefs.current[i], { rotate: -180 })
      gsap.set(imgWRefs.current[i], { clipPath: 'inset(100% 0% 0% 0%)' })
      gsap.set(imgRefs.current[i], { scale: 1.5 })
      paraRefs.current[i]?._split && gsap.set(paraRefs.current[i]._split.lines, { yPercent: -110 })
      setPanelState(i, false)
      return
    }
    gsap.to(panel, { height: 0, duration: DUR_L, ease: OUT, overwrite: true, onComplete: refreshSoon })
    gsap.to(vRefs.current[i], { rotate: -180, duration: DUR_M, ease: IN_OUT, overwrite: true })
    hideImg(i)
    paraRefs.current[i] && hideLines(paraRefs.current[i])
    setPanelState(i, false)
  }

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    ensureEases()
    reducedRef.current = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    const ctx = gsap.context(() => {}, root)
    ctxRef.current = ctx

    const split = (el, type, mask) => {
      if (!el._split) {
        el._split = new SplitText(el, { type, tag: 'span', linesClass: 'split-line', wordsClass: 'split-word', mask })
        el.querySelectorAll('.split-line').forEach((line) => {
          if (line.textContent.trim() === '') line.replaceWith(document.createElement('br'))
        })
        el.querySelectorAll('.split-line').forEach((n) => n.setAttribute('aria-hidden', 'true'))
        el.querySelectorAll('.split-word').forEach((n) => n.setAttribute('aria-hidden', 'true'))
      }
      return el._split
    }

    const labelEls = Array.from(root.querySelectorAll('[data-reveal="p"]'))
    const titleEls = Array.from(root.querySelectorAll('[data-reveal="h"]'))
    const paraEls = Array.from(root.querySelectorAll('[data-reveal="para"]'))

    labelEls.forEach((el) => split(el, 'lines', 'lines'))
    titleEls.forEach((el) => split(el, 'lines,words', 'lines'))
    paraEls.forEach((el) => split(el, 'lines', 'lines'))

    labelEls.forEach((el) => {
      if (reducedRef.current) gsap.set(el._split.lines, { yPercent: 0 })
      else gsap.set(el._split.lines, { yPercent: 110 })
      ScrollTrigger.create({
        trigger: el,
        start: 'top bottom',
        once: true,
        onEnter: () => {
          if (reducedRef.current) gsap.set(el._split.lines, { yPercent: 0 })
          else revealLines(el, 0.2)
        },
      })
    })
    titleEls.forEach((el) => {
      if (reducedRef.current) gsap.set(el._split.words, { yPercent: 0 })
      else gsap.set(el._split.words, { yPercent: 135 })
      ScrollTrigger.create({
        trigger: el,
        start: 'top bottom',
        once: true,
        onEnter: () => {
          if (reducedRef.current) gsap.set(el._split.words, { yPercent: 0 })
          else revealWords(el, 0.2)
        },
      })
    })

    failTimer.current = setTimeout(() => {
      const inView = (el) => {
        const r = el.getBoundingClientRect()
        return r.top < window.innerHeight && r.bottom > 0
      }
      labelEls.forEach((el) => {
        if (el._split && inView(el) && el._split.lines.some((l) => parseFloat(getComputedStyle(l).transform.split(',')[5] || 0) > 0.5)) {
          gsap.set(el._split.lines, { yPercent: 0 })
        }
      })
      titleEls.forEach((el) => {
        if (el._split && inView(el) && el._split.words.some((w) => parseFloat(getComputedStyle(w).transform.split(',')[5] || 0) > 0.5)) {
          gsap.set(el._split.words, { yPercent: 0 })
        }
      })
    }, 1200)

    return () => {
      clearTimeout(failTimer.current)
      clearTimeout(refreshTimer.current)
      ctx.revert()
      ctxRef.current = null
    }
  }, [])

  useEffect(() => {
    if (openRef.current === open) return
    const prev = openRef.current
    openRef.current = open
    if (prev !== -1 && prev !== open) closeCard(prev)
    if (open !== -1) openCard(open)
  }, [open])

  useEffect(() => {
    CARDS.forEach((_, i) => setPanelState(i, false))
    return () => {
      openRef.current = -1
      if (refreshTimer.current) clearTimeout(refreshTimer.current)
    }
  }, [])

  return (
    <section ref={rootRef} className="mww-section">
      <div className="mww-inner">
        <div className="mww-u128" aria-hidden="true" />
        <p className="mww-label" data-reveal="p">What we do</p>
        <div className="mww-u8" aria-hidden="true" />
        <p className="mww-label med" data-reveal="p">{AMBITION}</p>
        <div className="mww-u64" aria-hidden="true" />
        <div className="mww-acc">
          {CARDS.map((card, i) => (
            <div className="mww-card" key={card.title}>
              <button
                type="button"
                className="mww-card-btn"
                aria-expanded={open === i}
                aria-controls={`mww-panel-${i}`}
                onClick={() => setOpen(open === i ? -1 : i)}
              >
                <span className="mww-card-top">
                  <span className="mww-label" data-reveal="p">{card.label}</span>
                </span>
                <span className="mww-u8" aria-hidden="true" />
                <span className="mww-row">
                  <span className="mww-title" data-reveal="h">{card.title}</span>
                  <span className="mww-ico" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none">
                      <path d="M19 11.5V12.5H5V11.5H19Z" fill="currentColor" />
                    </svg>
                    <svg
                      ref={(el) => { vRefs.current[i] = el }}
                      className="mww-ico-v"
                      viewBox="0 0 24 24"
                      fill="none"
                    >
                      <path d="M12.5 19L11.5 19L11.5 5L12.5 5L12.5 19Z" fill="currentColor" />
                    </svg>
                  </span>
                </span>
              </button>
              <div className="mww-divider" aria-hidden="true" />
              <div
                id={`mww-panel-${i}`}
                ref={(el) => { panelRefs.current[i] = el }}
                className="mww-panel"
                role="region"
              >
                <div className="mww-u48" aria-hidden="true" />
                <div
                  className="mww-imgw"
                  ref={(el) => { imgWRefs.current[i] = el }}
                >
                  <img
                    ref={(el) => { imgRefs.current[i] = el }}
                    src={card.img}
                    alt=""
                    loading="lazy"
                  />
                </div>
                <div className="mww-u48" aria-hidden="true" />
                <p
                  className="mww-p"
                  data-reveal="para"
                  ref={(el) => { paraRefs.current[i] = el }}
                >
                  {card.text}
                </p>
                <div className="mww-u16" aria-hidden="true" />
              </div>
            </div>
          ))}
        </div>
        <div className="mww-u8" aria-hidden="true" />
      </div>
    </section>
  )
}

export default function MobileWhatWeDo() {
  const [mobile, setMobile] = useState(
    () => typeof window !== 'undefined' && !!window.matchMedia?.(MOBILE_MQ)?.matches,
  )

  useEffect(() => {
    const mq = window.matchMedia?.(MOBILE_MQ)
    if (!mq) return
    const onChange = (e) => setMobile(e.matches)
    setMobile(mq.matches)
    mq.addEventListener?.('change', onChange)
    return () => mq.removeEventListener?.('change', onChange)
  }, [])

  useEffect(() => {
    if (!mobile) return
    let root = null
    let container = null
    let oldEl = null
    let oldDisplay = ''
    let idMoved = false
    let oldId = ''

    const cleanup = () => {
      if (root) {
        try { root.unmount() } catch { /* noop */ }
        root = null
      }
      if (container && container.parentNode) {
        container.parentNode.removeChild(container)
        container = null
      }
      if (oldEl) {
        if (idMoved) oldEl.id = oldId
        oldEl.style.display = oldDisplay
        oldEl.removeAttribute('data-mww-hidden')
        oldEl = null
      }
    }

    const old = findOldSection()
    if (!old) {
      console.warn('[MobileWhatWeDo] could not find the existing "What we do" section; nothing rendered')
      return cleanup
    }
    oldEl = old
    oldDisplay = old.style.display
    if (old.id === 'our-values') {
      idMoved = true
      oldId = old.id
      old.id = ''
    }
    old.style.display = 'none'
    old.setAttribute('data-mww-hidden', '1')

    container = document.createElement('div')
    container.className = 'mww-container'
    old.parentNode.insertBefore(container, old)

    root = createRoot(container)
    root.render(<MwwContent />)

    if (idMoved) {
      const newSection = container.querySelector('.mww-section')
      if (newSection) newSection.id = 'our-values'
    }

    return cleanup
  }, [mobile])

  return null
}
