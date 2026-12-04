import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import './ProjectsHero.css'

gsap.registerPlugin(SplitText, ScrollTrigger)

const CONTENT = {
  title: 'Spaces Defined by Uncompromising Detail',
  desc: 'Boutique developments built with intention and designed to endure',
  lead: 'A Waterfront Residence Defined by Privacy.',
}

const SHADOW = {
  webm:
    'https://pub-4c2c1f81870544708aa5a84832afaf3d.r2.dev/shadows/shadow_projects_export.webm',
  poster:
    'https://cdn.prod.website-files.com/69e0bb41d2ab22009f0e60c1/6a01267b2163cef7bb84d342_shadow_projects_01.webp',
}

export default function ProjectsHero() {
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
      return el._split.words
    }

    const tl = gsap.timeline({ paused: true, defaults: { overwrite: true } })
    let items = 0

    root.querySelectorAll('[data-scroll-reveal="h"], [data-scroll-reveal="p"]').forEach((el) => {
      try {
        const mode = el.dataset.scrollReveal
        const words = splitText(el)
        if (!el.getAttribute('aria-label')) {
          el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim())
        }
        if (reduced) return
        const from = mode === 'h' ? 135 : 120
        gsap.set(words, { yPercent: from })
        tl.to(words, { yPercent: 0, duration: 0.9, stagger: 0.03, ease: 'power3.out' }, items * 0.05)
        items++
      } catch { /* keep visible if split fails */ }
    })

    if (!reduced && items > 0) {
      ScrollTrigger.create({
        trigger: root,
        start: 'top 78%',
        once: true,
        onEnter: () => tl.play(),
      })
    }

    const video = root.querySelector('.projects-hero-w_shadow video')
    let videoIO = null
    if (video) {
      videoIO = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) video.play().catch(() => {})
            else video.pause()
          })
        },
        { threshold: 0.05 },
      )
      videoIO.observe(root)
    }

    return () => {
      tl.kill()
      videoIO?.disconnect()
      ScrollTrigger.getAll().forEach((st) => {
        if (st.trigger === root) st.kill()
      })
    }
  }, [])

  return (
    <section ref={rootRef} data-bg="light" className="section projects-hero" aria-label="Projects">
      <div className="container">
        <div className="projects-hero-w">
          <div className="projects-hero-s">
            <div className="projects-hero-s_t">
              <div className="u-128" aria-hidden="true" />
              <div className="grid">
                <div className="projects-hero-s_title">
                  <h1 id="pr-title" tabIndex={-1} data-scroll-reveal="h" className="h2 a-center text-dark text-balance" aria-label={CONTENT.title}>
                    {CONTENT.title}
                  </h1>
                </div>
              </div>
            </div>

            <div className="projects-hero-s_c">
              <div className="grid">
                <div className="projects-hero-s_desc">
                  <div className="u-64 b-mob" aria-hidden="true" />
                  <p data-scroll-reveal="p" className="l1 med a-center text-gray" aria-label={CONTENT.desc}>
                    {CONTENT.desc}
                  </p>
                  <div className="u-96 b-mob" aria-hidden="true" />
                </div>
              </div>
            </div>

            <div className="projects-hero-s_b">
              <div className="grid">
                <div className="projects-hero-s_lead">
                  <h2 data-scroll-reveal="p" className="h3 a-center text-dark" aria-label={CONTENT.lead}>
                    {CONTENT.lead}
                  </h2>
                </div>
              </div>
              <div className="u-8" aria-hidden="true" />
            </div>
          </div>

          <div className="w_bg" aria-hidden="true">
            <div className="w_bg_line b-desk">
              <div className="w_bg_line_l-50"><div className="line-t-b" /></div>
              <div className="w_bg_line_l-25"><div className="line-lt-rb" /></div>
              <div className="w_bg_line_r-50"><div className="line-t-b" /></div>
              <div className="w_bg_line_r-25"><div className="line-lb-rt" /></div>
            </div>
          </div>

          <div className="w_shadow _30 projects-hero-w_shadow" aria-hidden="true">
            <video className="video h-auto" muted loop playsInline preload="auto" poster={SHADOW.poster}>
              <source src={SHADOW.webm} type="video/webm" />
            </video>
          </div>
        </div>
      </div>
    </section>
  )
}
