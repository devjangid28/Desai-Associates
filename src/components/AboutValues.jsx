import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import './AboutValues.css'

gsap.registerPlugin(SplitText, ScrollTrigger)

const CONTENT = {
  quote:
    'At Desai Associates, integrity, quality, and client focus are the foundation of everything we do. We uphold the highest ethical standards, partner with world-class architects, designers, and specialists, and pursue excellence in every detail.',
  author: 'Desai Associates',
  role: 'Founder, Desai Associates',
}

export default function AboutValues() {
  const rootRef = useRef(null)

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    const splitText = (el) => {
      if (!el._split) {
        el._split = new SplitText(el, {
          type: 'lines,words',
          tag: 'span',
          linesClass: 'split-line',
          wordsClass: 'split-word',
          mask: 'lines',
        })
        el.querySelectorAll('.split-line').forEach((line) => {
          if (line.textContent.trim() === '') line.replaceWith(document.createElement('br'))
        })
        el.querySelectorAll('.split-word, .split-line').forEach((n) => n.setAttribute('aria-hidden', 'true'))
      }
      return el._split
    }

    const tl = gsap.timeline({ paused: true, defaults: { overwrite: true } })
    let items = 0

    root.querySelectorAll('[data-scroll-reveal="p"]').forEach((el) => {
      try {
        const split = splitText(el)
        const target = el.getAttribute('aria-label') ? el : el
        if (!target.getAttribute('aria-label')) {
          target.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim())
        }
        if (reduced) return
        gsap.set(split.words, { yPercent: 120 })
        tl.to(split.words, { yPercent: 0, duration: 0.9, stagger: 0.03, ease: 'power3.out' }, items * 0.05)
        items++
      } catch { /* keep visible if split fails */ }
    })

    root.querySelectorAll('[data-scroll-reveal="ctn"]').forEach((el) => {
      if (reduced) return
      gsap.set(el, { opacity: 0, y: '2rem' })
      tl.to(el, { opacity: 1, y: '0rem', duration: 0.9, ease: 'power3.out' }, items * 0.05)
      items++
    })

    if (reduced || items === 0) return

    ScrollTrigger.create({
      trigger: root,
      start: 'top 78%',
      once: true,
      onEnter: () => tl.play(),
    })

    return () => {
      tl.kill()
      ScrollTrigger.getAll().forEach((st) => {
        if (st.trigger === root) st.kill()
      })
    }
  }, [])

  return (
    <section ref={rootRef} className="section clip about-values theme-dark" data-bg="dark" aria-label="Our values">
      <div className="container">
        <div className="about-values-w">
          <div className="about-values-s">
            <div className="u-8" aria-hidden="true" />
            <div className="u-128 b-mob" aria-hidden="true" />
            <div className="grid">
              <div className="about-values__title">
                <div className="about-values__quote">
                  <span className="about-values__qmark a1 text-dark" data-scroll-reveal="ctn" aria-hidden="true">&ldquo;</span>
                </div>
                <div className="about-values__redline">
                  <h2 className="l1 text-dark" data-scroll-reveal="p">Our values</h2>
                </div>
                <h3 className="h2 text-dark about-values__quote-text" data-scroll-reveal="p">
                  {CONTENT.quote}
                </h3>
                <div className="u-64" aria-hidden="true" />
                <div className="about-values__author">
                  <div className="l1 text-dark" data-scroll-reveal="p">
                    <strong>{CONTENT.author}</strong>
                  </div>
                  <div className="h3 s text-dark" data-scroll-reveal="p">{CONTENT.role}</div>
                </div>
              </div>
            </div>
            <div className="u-128" aria-hidden="true" />
            <div className="page-divider">
              <div className="line-h" />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
