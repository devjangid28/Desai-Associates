import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import './MobilePartnership.css'

gsap.registerPlugin(SplitText, ScrollTrigger)

const MOBILE_MQ = '(max-width: 767px)'

const DUR_L = 1.2
const STAGGER = 0.1
const DELAY_REVEAL = 0.2
const REVEAL_EASE = 'power2.out'

const CONTENT = {
  title: 'Partnership',
  paragraph:
    'We work with a select circle of partners who share our commitment to craftsmanship. Every collaboration is built on a shared vision, uncompromising standards, and the highest levels of integrity.',
  cta: 'Begin the Conversation',
  img: '/mpt/bg.webp',
  tagIndex: 'P1',
  tagName: 'Desai Associates',
  tagMeta: 'Interior Design Studio',
}

const goToSection = async (sel, route) => {
  try {
    const { navigateToRoute, scrollToSelector } = await import('../lib/navigation.js')
    const homeHidden = document.getElementById('app-home')?.hidden ?? true
    const onAbout = homeHidden && !!document.querySelector('#app-about-mobile:not([hidden]), #app-about:not([hidden])')
    const waitLiveEnd = () =>
      new Promise((resolve) => {
        const t = setTimeout(resolve, 2200)
        window.addEventListener(
          'tr-live-end',
          (ev) => {
            if (ev.detail?.to === route) {
              clearTimeout(t)
              resolve()
            }
          },
          { once: true },
        )
      })
    if (onAbout) {
      navigateToRoute(route)
      await waitLiveEnd()
    }
    scrollToSelector(sel)
  } catch {
    const el = document.querySelector(sel)
    if (el) el.scrollIntoView({ behavior: 'auto' })
  }
}

function MptContent() {
  const rootRef = useRef(null)
  const [pressed, setPressed] = useState(false)
  const pressTimer = useRef(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const reduced = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const ctx = gsap.context(() => {}, root)
    const refreshTimer = { current: null }
    let failTimer = null

    const refreshSoon = () => {
      clearTimeout(refreshTimer.current)
      refreshTimer.current = setTimeout(() => ScrollTrigger.refresh(), 150)
    }

    const split = (el, type, mask) => {
      if (!el._split) {
        el._split = new SplitText(el, { type, tag: 'span', linesClass: 'split-line', wordsClass: 'split-word', mask })
        el.querySelectorAll('.split-line').forEach((line) => {
          if (line.textContent.trim() === '') line.replaceWith(document.createElement('br'))
        })
        el.querySelectorAll('.split-line, .split-word').forEach((n) => n.setAttribute('aria-hidden', 'true'))
      }
      return el._split
    }

    const titles = Array.from(root.querySelectorAll('[data-reveal="title"]'))
    const paras = Array.from(root.querySelectorAll('[data-reveal="para"]'))
    const caps = Array.from(root.querySelectorAll('[data-reveal="cap"]'))
    const ctn = root.querySelector('[data-reveal="ctn"]')

    titles.forEach((el) => split(el, 'lines,words', 'lines'))
    paras.forEach((el) => split(el, 'lines,words', 'lines'))
    caps.forEach((el) => split(el, 'lines', 'lines'))

    const textReveal = (el, lines) => {
      if (reduced) {
        gsap.set(lines, { yPercent: 0 })
        return
      }
      gsap.set(lines, { yPercent: 110 })
      ScrollTrigger.create({
        trigger: el,
        start: 'top bottom',
        once: true,
        onEnter: () =>
          gsap.to(lines, { yPercent: 0, duration: DUR_L, stagger: STAGGER, delay: DELAY_REVEAL, ease: REVEAL_EASE, overwrite: true }),
      })
    }

    titles.forEach((el) => textReveal(el, el._split.lines))
    paras.forEach((el) => textReveal(el, el._split.lines))
    caps.forEach((el) => textReveal(el, el._split.lines))

    if (ctn) {
      if (reduced) {
        gsap.set(ctn, { opacity: 1, y: '0rem' })
      } else {
        gsap.set(ctn, { opacity: 0, y: '3.333rem' })
        ScrollTrigger.create({
          trigger: ctn,
          start: 'top bottom',
          once: true,
          onEnter: () => gsap.to(ctn, { opacity: 1, y: '0rem', duration: DUR_L, delay: DELAY_REVEAL, ease: REVEAL_EASE, overwrite: true }),
        })
      }
    }

    const img = root.querySelector('[data-parallax="img"]')
    const imgw = root.querySelector('[data-parallax="w"]')
    if (img && imgw && !reduced) {
      gsap.fromTo(
        img,
        { yPercent: -15, translateZ: 10 },
        {
          yPercent: 15,
          translateZ: 10,
          ease: 'none',
          immediateRender: false,
          scrollTrigger: {
            trigger: imgw,
            start: 'top bottom',
            scrub: true,
          },
        },
      )
    }
    if (img) {
      img.addEventListener('load', refreshSoon, { once: true })
      if (img.complete) refreshSoon()
    }

    const inView = (el) => {
      const r = el.getBoundingClientRect()
      return r.top < window.innerHeight && r.bottom > 0
    }
    const transformed = (lines) => lines.some((l) => parseFloat(getComputedStyle(l).transform.split(',')[5] || 0) > 0.5)

    failTimer = setTimeout(() => {
      titles.forEach((el) => {
        if (el._split && inView(el) && transformed(el._split.lines)) gsap.set(el._split.lines, { yPercent: 0 })
      })
      paras.forEach((el) => {
        if (el._split && inView(el) && transformed(el._split.lines)) gsap.set(el._split.lines, { yPercent: 0 })
      })
      caps.forEach((el) => {
        if (el._split && inView(el) && transformed(el._split.lines)) gsap.set(el._split.lines, { yPercent: 0 })
      })
      if (ctn && inView(ctn) && parseFloat(getComputedStyle(ctn).opacity) < 0.5) {
        gsap.set(ctn, { opacity: 1, y: '0rem' })
      }
    }, 1200)

    return () => {
      clearTimeout(failTimer)
      clearTimeout(refreshTimer.current)
      ctx.revert()
    }
  }, [])

  useEffect(() => () => clearTimeout(pressTimer.current), [])

  const pressOn = () => {
    setPressed(true)
    clearTimeout(pressTimer.current)
    pressTimer.current = setTimeout(() => setPressed(false), 600)
  }

  return (
    <section ref={rootRef} className="mpt-section" aria-label="Partnership">
      <div className="mpt-bg" aria-hidden="true">
        <div className="mpt-imgw" data-parallax="w">
          <img
            className="mpt-img"
            src={CONTENT.img}
            alt=""
            loading="eager"
            data-parallax="img"
          />
        </div>
        <div className="mpt-grad" aria-hidden="true" />
      </div>

      <div className="mpt-lines" aria-hidden="true">
        <div className="mpt-line-v" />
        <div className="mpt-line-d" />
      </div>

      <div className="mpt-top" aria-hidden="true" />

      <div className="mpt-inner">
        <h2 className="mpt-title" data-reveal="title">{CONTENT.title}</h2>
        <div className="mpt-u32" aria-hidden="true" />
        <p className="mpt-para" data-reveal="para">{CONTENT.paragraph}</p>
        <div className="mpt-u32" aria-hidden="true" />
        <div className="mpt-btnw" data-reveal="ctn">
          <button
            type="button"
            className={`mpt-btn${pressed ? ' is-pressed' : ''}`}
            aria-label={CONTENT.cta}
            onClick={(e) => { e.preventDefault(); goToSection('#contact', 'home') }}
            onPointerDown={pressOn}
            onPointerUp={() => setPressed(false)}
            onPointerCancel={() => setPressed(false)}
            onPointerLeave={() => setPressed(false)}
          >
            <span className="mpt-btn-label">
              <span className="mpt-btn-text is-1">{CONTENT.cta}</span>
              <span className="mpt-btn-text is-2" aria-hidden="true">{CONTENT.cta}</span>
            </span>
            <span className="mpt-btn-ico" aria-hidden="true">
              <svg viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M4 8C4 5.79086 5.79086 4 8 4C10.2091 4 12 5.79086 12 8C12 10.2091 10.2091 12 8 12C5.79086 12 4 10.2091 4 8Z" fill="currentColor" />
              </svg>
            </span>
            <span className="mpt-btn-line" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mpt-bottom" aria-hidden="true" />

      <div className="mpt-caption">
        <a
          className="mpt-tag"
          href="#projects"
          aria-label={CONTENT.tagName}
          onClick={(e) => { e.preventDefault(); goToSection('.prj-section', 'home') }}
        >
          <span className="mpt-tag-idx" data-reveal="cap">{CONTENT.tagIndex}</span>
          <span className="mpt-tag-col">
            <span className="mpt-tag-name" data-reveal="cap">{CONTENT.tagName}</span>
            <span className="mpt-tag-meta" data-reveal="cap">{CONTENT.tagMeta}</span>
          </span>
        </a>
      </div>
    </section>
  )
}

function findOldSection(term) {
  const heads = Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,h6'))
  for (const h of heads) {
    if (h.textContent.trim().toLowerCase() !== term) continue
    const sec = h.closest('section')
    if (sec && !sec.closest('.mpt-container')) return sec
  }
  return null
}

export default function MobilePartnership() {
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
    let container = null
    let root = null
    let observer = null
    let hiddenEl = null
    let hiddenDisplay = ''
    let placed = false

    const findAnchor = () => {
      const nw = document.querySelector('.mww-section')
      if (nw) return nw
      return findOldSection('what we do')
    }

    const hideOldPartnership = () => {
      if (hiddenEl) return
      const sec = findOldSection('partnership')
      if (!sec) return
      hiddenEl = sec
      hiddenDisplay = sec.style.display
      sec.style.display = 'none'
      sec.setAttribute('data-mpt-hidden', '1')
    }

    const place = () => {
      const anchor = findAnchor()
      if (!anchor) return false
      if (!container) {
        container = document.createElement('div')
        container.className = 'mpt-container'
        root = createRoot(container)
      }
      const sibling = anchor.nextElementSibling
      if (container.parentNode !== anchor.parentNode || (container.previousElementSibling !== anchor && sibling !== container)) {
        anchor.insertAdjacentElement('afterend', container)
      }
      if (!placed) {
        placed = true
        root.render(<MptContent />)
        hideOldPartnership()
      }
      return true
    }

    const attachObserver = () => {
      const anchor = findAnchor()
      const parent = anchor ? anchor.parentNode : null
      if (!parent || observer) return
      observer = new MutationObserver(() => place())
      observer.observe(parent, { childList: true })
    }

    if (!place()) {
      const iv = setInterval(() => {
        if (place()) {
          clearInterval(iv)
          attachObserver()
        }
      }, 60)
      setTimeout(() => clearInterval(iv), 4000)
    } else {
      attachObserver()
    }

    return () => {
      if (observer) {
        observer.disconnect()
        observer = null
      }
      if (root) {
        try { root.unmount() } catch { /* noop */ }
        root = null
      }
      if (container && container.parentNode) {
        container.parentNode.removeChild(container)
      }
      container = null
      if (hiddenEl) {
        hiddenEl.style.display = hiddenDisplay
        hiddenEl.removeAttribute('data-mpt-hidden')
        hiddenEl = null
      }
    }
  }, [mobile])

  return null
}
