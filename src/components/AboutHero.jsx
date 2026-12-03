import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { prefersReducedMotion, scrollToSelector } from '../lib/navigation.js'
import './AboutHero.css'

gsap.registerPlugin(SplitText, ScrollTrigger)

const CONTENT = {
  label: 'Desai Associates',
  titleLines: ['A Studio', 'Designing', 'For', 'Generations'],
  paragraph:
    'Desai Associates is an interior design studio based in Vadodara. We focus on a select number of exceptional projects, each defined by an uncompromising commitment to design, craftsmanship, and the enduring quality of the spaces we create.',
  link: 'scroll to explore',
}

function RollChars({ text, item }) {
  return (
    <span className={`ab-link__item ab-link__item--${item}`} aria-hidden="true">
      {text.split('').map((ch, i) => (
        <span key={i} className="ab-link__char" style={{ '--i': i }}>
          {ch === ' ' ? '\u00A0' : ch}
        </span>
      ))}
    </span>
  )
}

export default function AboutHero() {
  const rootRef = useRef(null)

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return

    const abSplit = (el) => {
      if (!el) return []
      if (!el._abSplit) {
        el._abSplit = new SplitText(el, {
          type: 'lines',
          tag: 'span',
          linesClass: 'split-line',
          mask: 'lines',
        })
        el.querySelectorAll('.split-line').forEach((line) => {
          if (line.textContent.trim() === '') line.replaceWith(document.createElement('br'))
        })
      }
      return el._abSplit.lines
    }

    const labelEl = root.querySelector('[data-ab="label"]')
    const titleEl = root.querySelector('[data-ab="title"]')
    const paraEl = root.querySelector('[data-ab="para"]')
    const linkEl = root.querySelector('[data-ab="link"]')

    const lines = {
      label: abSplit(labelEl),
      title: abSplit(titleEl),
      para: abSplit(paraEl),
    }

    const setPose = () => {
      gsap.set(lines.title, { yPercent: 100 })
      gsap.set(lines.para, { yPercent: 100 })
      gsap.set(lines.label, { yPercent: 100 })
      gsap.set(linkEl, { opacity: 0, y: 24 })
    }
    setPose()

    let started = false
    let tl = null

    const playReveal = () => {
      if (started) return
      started = true
      if (tl) tl.kill()
      tl = gsap.timeline({ defaults: { overwrite: true } })
      tl.to(lines.title, { yPercent: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out' }, 0.35)
      tl.to(lines.para, { yPercent: 0, duration: 0.9, stagger: 0.05, ease: 'power3.out' }, 0.5)
      tl.to(lines.label, { yPercent: 0, duration: 0.7, ease: 'power3.out' }, 0.6)
      tl.to(linkEl, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' }, 0.6)
    }

    const onLive = (e) => {
      if (e.detail && e.detail.to === 'about') playReveal()
    }
    const onLiveEnd = (e) => {
      if (e.detail && e.detail.to === 'home') {
        started = false
        if (tl) tl.kill()
        setPose()
      }
    }

    window.addEventListener('tr-live', onLive)
    window.addEventListener('tr-live-end', onLiveEnd)

    // direct load / no transition: play after fonts settle
    const directTimer = setTimeout(() => {
      const about = document.getElementById('app-about')
      if (!started && about && !about.hidden) playReveal()
    }, 400)

    const ctx = gsap.context(() => {
      const px = root.querySelector('.ab-parallax')
      const wide = window.innerWidth >= 992
      gsap.fromTo(
        px,
        { yPercent: 0, opacity: 1 },
        {
          yPercent: wide ? 50 : 30,
          opacity: 0.3,
          ease: 'none',
          immediateRender: false,
          scrollTrigger: {
            trigger: px,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
            invalidateOnRefresh: true,
          },
        },
      )
    }, root)

    return () => {
      clearTimeout(directTimer)
      window.removeEventListener('tr-live', onLive)
      window.removeEventListener('tr-live-end', onLiveEnd)
      if (tl) tl.kill()
      ctx.revert()
    }
  }, [])

  const handleExplore = (e) => {
    e.preventDefault()
    scrollToSelector('#our-values')
  }

  return (
    <section ref={rootRef} className="ab-hero" aria-label="About Desai Associates">
      <div className="ab-parallax">
        <div className="ab-container">
          <div className="ab-wrap">
            <div className="ab-u-8" aria-hidden="true" />
            <div className="ab-grid">
              <div className="ab-col ab-l">
                <div className="ab-l-t">
                  <div className="ab-u-128" aria-hidden="true" />
                  <div className="l1 text-ink" data-ab="label">{CONTENT.label}</div>
                </div>
                <div className="ab-l-b">
                  <a className="ab-link" href="#our-values" aria-label={CONTENT.link} onClick={handleExplore}>
                    <span className="ab-link__label" data-ab="link">
                      <RollChars text={CONTENT.link} item={1} />
                    </span>
                    <RollChars text={CONTENT.link} item={2} />
                  </a>
                </div>
              </div>
              <div className="ab-col ab-c">
                <h1 id="ab-title" tabIndex={-1} className="h1 ab-title a-center text-ink" data-ab="title">
                  {CONTENT.titleLines.map((line) => (
                    <span key={line} className="ab-title__line">{line}</span>
                  ))}
                </h1>
              </div>
              <div className="ab-col ab-r">
                <div className="ab-r-t">
                  <div className="ab-u-128" aria-hidden="true" />
                  <p className="p1 text-ink" data-ab="para">{CONTENT.paragraph}</p>
                </div>
              </div>
            </div>
            <div className="ab-u-8" aria-hidden="true" />
          </div>
        </div>

        <div className="ab-decor" aria-hidden="true">
          <div className="ab-line-v" />
          <div className="ab-line-diag ab-line-diag--l" />
          <div className="ab-line-diag ab-line-diag--r" />
        </div>
      </div>

      <div className="ab-shadow" aria-hidden="true" />
    </section>
  )
}
