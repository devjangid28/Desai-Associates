import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import './CtaSection.css'

gsap.registerPlugin(SplitText, ScrollTrigger)

const CONTENT = {
  title:
    'Every Desai Associates development begins and ends with the highest standards of integrity',
  paragraph:
    'Integrity is the foundation of every decision we make. From identifying opportunities and selecting partners to managing construction and delivering completed projects, we are guided by transparency and accountability.',
  cta: 'Let\u2019s Talk',
}

const IMAGE =
  'https://cdn.prod.website-files.com/69e0bb41d2ab22009f0e60c1/6a6f537ab0c3a22e9f1ca055_project-j-8.webp'

const IMAGE_SRCSET = [
  { w: 500, src: 'https://cdn.prod.website-files.com/69e0bb41d2ab22009f0e60c1/6a6f537ab0c3a22e9f1ca055_project-j-8-p-500.webp' },
  { w: 800, src: 'https://cdn.prod.website-files.com/69e0bb41d2ab22009f0e60c1/6a6f537ab0c3a22e9f1ca055_project-j-8-p-800.webp' },
  { w: 1080, src: 'https://cdn.prod.website-files.com/69e0bb41d2ab22009f0e60c1/6a6f537ab0c3a22e9f1ca055_project-j-8-p-1080.webp' },
  { w: 1600, src: 'https://cdn.prod.website-files.com/69e0bb41d2ab22009f0e60c1/6a6f537ab0c3a22e9f1ca055_project-j-8-p-1600.webp' },
  { w: 1920, src: 'https://cdn.prod.website-files.com/69e0bb41d2ab22009f0e60c1/6a6f537ab0c3a22e9f1ca055_project-j-8.webp' },
]

export default function ProjectsCta() {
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

    root.querySelectorAll('[data-scroll-reveal="ctn"]').forEach((el) => {
      if (reduced) return
      gsap.set(el, { opacity: 0, y: '2rem' })
      tl.to(el, { opacity: 1, y: '0rem', duration: 0.9, ease: 'power3.out' }, items * 0.05)
      items++
    })

    const img = root.querySelector('[data-parallax="img"]')
    if (img && !reduced) {
      gsap.fromTo(
        img,
        { yPercent: 8, translateZ: 10 },
        {
          yPercent: -8,
          translateZ: 10,
          ease: 'none',
          immediateRender: false,
          scrollTrigger: {
            trigger: root,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        },
      )
    }

    if (!reduced && items > 0) {
      ScrollTrigger.create({
        trigger: root,
        start: 'top 78%',
        once: true,
        onEnter: () => tl.play(),
      })
    }

    const imgEl = root.querySelector('.cta-bg-img img')
    if (imgEl) {
      imgEl.addEventListener('load', () => ScrollTrigger.refresh(), { once: true })
      if (imgEl.complete) ScrollTrigger.refresh()
    }

    return () => {
      tl.kill()
      ScrollTrigger.getAll().forEach((st) => {
        if (st.trigger === root) st.kill()
      })
    }
  }, [])

  return (
    <section ref={rootRef} data-bg="color" className="section clip cta theme_on-color" aria-label="Our commitment">
      <div className="container">
        <div className="cta-w">
          <div className="cta-s">
            <div className="u-128" aria-hidden="true" />

            <div className="grid">
              <div className="cta-s_title">
                <h2 className="h1 text-dark" data-scroll-reveal="h" aria-label={CONTENT.title}>
                  {CONTENT.title}
                </h2>
              </div>
            </div>

            <div className="u-96" aria-hidden="true" />

            <div className="grid">
              <div className="cta-s_desc">
                <p className="p1 text-dark" data-scroll-reveal="p" aria-label={CONTENT.paragraph}>
                  {CONTENT.paragraph}
                </p>
                <div className="u-24" aria-hidden="true" />
                <div className="cta-s_desc_btn" data-scroll-reveal="ctn">
                  <div className="btn">
                    <div className="btn_label">
                      <a className="nav-item" href="#">
                        <div className="nav-item_label">
                          <div className="nav-item_label_text">
                            <div className="l1" hover="text">{CONTENT.cta}</div>
                          </div>
                          <div className="nav-item_label_text is-2">
                            <div className="l1" hover="text">{CONTENT.cta}</div>
                          </div>
                        </div>
                      </a>
                    </div>
                    <div className="btn_ico" hover="ico">
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                        <path d="M4 8C4 5.79086 5.79086 4 8 4C10.2091 4 12 5.79086 12 8C12 10.2091 10.2091 12 8 12C5.79086 12 4 10.2091 4 8Z" fill="currentColor" />
                      </svg>
                    </div>
                    <div className="btn_line" hover="line" aria-hidden="true" />
                    <a className="btn_link" aria-label={CONTENT.cta} href="#" />
                  </div>
                </div>
              </div>
            </div>

            <div className="u-128" aria-hidden="true" />
          </div>

          <div className="w_bg" aria-hidden="true">
            <div className="cta-w_bg_line">
              <div className="w_bg_line_100 b-desk"><div className="line-t-b light" /></div>
              <div className="w_bg_line_r-50 b-desk"><div className="line-lb-rt light" /></div>
              <div className="w_bg_line_100 b-mob"><div className="line-lb-rt light" /></div>
            </div>

            <div className="cta-bg-img" data-parallax="w">
              <img
                data-parallax="img"
                src={IMAGE}
                srcSet={IMAGE_SRCSET.map((s) => `${s.src} ${s.w}w`).join(', ')}
                sizes="100vw"
                alt=""
                loading="eager"
              />
            </div>
            <div className="cta-bg-shade" />
          </div>
        </div>
      </div>
    </section>
  )
}
