import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { prefersReducedMotion, scrollToSelector } from '../lib/navigation.js'
import './MobileAboutHero.css'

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
    <span className={`mab-link__item mab-link__item--${item}`} aria-hidden="true">
      {text.split('').map((ch, i) => (
        <span key={i} className="mab-link__char" style={{ '--i': i }}>
          {ch === ' ' ? '\u00A0' : ch}
        </span>
      ))}
    </span>
  )
}

export default function MobileAboutHero() {
  const rootRef = useRef(null)

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    const reduced = prefersReducedMotion()

    const titleLines = Array.from(root.querySelectorAll('.mab-title .mab-line'))
    const labelEl = root.querySelector('[data-mab="label"]')
    const paraEl = root.querySelector('[data-mab="para"]')
    const linkEl = root.querySelector('[data-mab="link"]')

    let paraLines = []
    try {
      const split = new SplitText(paraEl, {
        type: 'lines',
        tag: 'span',
        linesClass: 'mab-line',
        mask: 'lines',
      })
      paraEl.querySelectorAll('.mab-line').forEach((line) => {
        if (line.textContent.trim() === '') line.replaceWith(document.createElement('br'))
      })
      paraLines = split.lines
    } catch {
      paraLines = [paraEl]
    }

    const setPose = () => {
      gsap.set(titleLines, { yPercent: 100 })
      gsap.set(paraLines, { yPercent: 100 })
      gsap.set(labelEl, { yPercent: 100 })
      gsap.set(linkEl, { opacity: 0, y: 24 })
    }

    if (reduced) {
      gsap.set([...titleLines, ...paraLines, labelEl], { yPercent: 0 })
      gsap.set(linkEl, { opacity: 1, y: 0 })
    } else {
      setPose()
    }

    let started = reduced
    let tl = null

    const forceFinal = () => {
      started = true
      if (tl) tl.kill()
      tl = null
      gsap.set([...titleLines, ...paraLines, labelEl], { yPercent: 0 })
      gsap.set(linkEl, { opacity: 1, y: 0 })
    }

    const playReveal = () => {
      if (started) return
      started = true
      if (tl) tl.kill()
      tl = gsap.timeline({ defaults: { overwrite: true } })
      tl.to(titleLines, { yPercent: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out' }, 0.35)
      tl.to(paraLines, { yPercent: 0, duration: 0.8, stagger: 0.05, ease: 'power3.out' }, 0.5)
      tl.to(labelEl, { yPercent: 0, duration: 0.7, ease: 'power3.out' }, 0.6)
      tl.to(linkEl, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' }, 0.6)
      if (paraLines.length < 2 && CONTENT.paragraph.length > 80) {
        tl.add(() => {
          try {
            const split = new SplitText(paraEl, {
              type: 'lines',
              tag: 'span',
              linesClass: 'mab-line',
              mask: 'lines',
            })
            paraEl.querySelectorAll('.mab-line').forEach((line) => {
              if (line.textContent.trim() === '') line.replaceWith(document.createElement('br'))
            })
            const fresh = split.lines
            gsap.set(fresh, { yPercent: 100 })
            tl.to(fresh, { yPercent: 0, duration: 0.8, stagger: 0.05, ease: 'power3.out' }, 0.5)
          } catch { /* keep original split */ }
        }, 0.15)
      }
    }

    const onLive = (e) => {
      if (e.detail && e.detail.to === 'about') playReveal()
    }
    const onLiveEnd = (e) => {
      if (e.detail && e.detail.to === 'home' && !reduced) {
        started = false
        if (tl) tl.kill()
        tl = null
        setPose()
      }
    }

    window.addEventListener('tr-live', onLive)
    window.addEventListener('tr-live-end', onLiveEnd)

    let directTimer
    if (!reduced) {
      const directPlay = () => {
        const about = root.closest('[id="app-about-mobile"]')
        if (!started && about && !about.hidden) playReveal()
      }
      const fonts = document.fonts?.ready
      if (fonts) {
        fonts.then(directPlay).catch(directPlay)
      } else {
        directTimer = setTimeout(directPlay, 400)
      }
    }

    const failTimer = setTimeout(() => {
      if (!started) forceFinal()
    }, 1200)

    const ctx = gsap.context(() => {
      const px = root.querySelector('.mab-parallax')
      gsap.fromTo(
        px,
        { yPercent: 0, opacity: 1 },
        {
          yPercent: 30,
          opacity: 0.3,
          ease: 'none',
          immediateRender: false,
          scrollTrigger: {
            trigger: root,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
            invalidateOnRefresh: true,
          },
        },
      )
      const afterFonts = () => ScrollTrigger.refresh()
      const fr = document.fonts?.ready
      if (fr) fr.then(afterFonts).catch(() => {})
    }, root)

    return () => {
      clearTimeout(failTimer)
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
    <section ref={rootRef} className="mab-hero" aria-label="About Desai Associates">
      <div className="mab-parallax">
        <div className="mab-container">
          <div className="mab-wrap">
            <div className="mab-top">
              <div className="l1 mab-label">
                <span className="mab-line-mask"><span className="mab-line" data-mab="label">{CONTENT.label}</span></span>
              </div>
            </div>
            <div className="mab-mid">
              <h1 id="ab-title-mobile" tabIndex={-1} className="h1 mab-title" data-mab="title">
                {CONTENT.titleLines.map((line) => (
                  <span key={line} className="mab-line-mask"><span className="mab-line">{line}</span></span>
                ))}
              </h1>
            </div>
            <div className="mab-bottom">
              <div className="mab-bottom-inner">
                <p className="p1 mab-para" data-mab="para">{CONTENT.paragraph}</p>
                <div className="mab-u-32" aria-hidden="true" />
                <a className="mab-link" href="#our-values" aria-label={CONTENT.link} onClick={handleExplore}>
                  <span className="mab-link__label" data-mab="link">
                    <RollChars text={CONTENT.link} item={1} />
                  </span>
                  <RollChars text={CONTENT.link} item={2} />
                </a>
              </div>
            </div>
          </div>
        </div>
        <div className="mab-decor" aria-hidden="true">
          <div className="mab-line-v" />
          <div className="mab-line-diag mab-line-diag--l" />
          <div className="mab-line-diag mab-line-diag--r" />
        </div>
      </div>
      <div className="mab-shadow" aria-hidden="true" />
    </section>
  )
}
