import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import './Partnership.css'
import './IntegritySection.css'

gsap.registerPlugin(SplitText, ScrollTrigger)

const CONTENT = {
  title: 'Every Desai Associates development begins and ends with the highest standards of integrity',
  paragraph:
    'Integrity is the foundation of every decision we make. From identifying opportunities and selecting partners to managing construction and delivering completed projects, we are guided by transparency and accountability.',
  cta: 'Begin the Conversation',
  tagIndex: 'P3',
  tagName: 'Project J',
  tagMeta: 'Jubail Island, Abu Dhabi',
}

function RollChars({ text, layer }) {
  return (
    <div className={`nav-item_label_text${layer === 2 ? ' is-2' : ''}`} aria-hidden="true">
      {text.split('').map((ch, i) => (
        <span key={i} className="nav-char" style={{ '--i': i }}>
          {ch === ' ' ? '\u00A0' : ch}
        </span>
      ))}
    </div>
  )
}

export default function IntegritySection() {
  const rootRef = useRef(null)

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    const splitLines = (el) => {
      if (!el) return []
      if (!el._split) {
        el._split = new SplitText(el, {
          type: 'lines',
          tag: 'span',
          linesClass: 'split-line',
          mask: 'lines',
        })
        el.querySelectorAll('.split-line').forEach((line) => {
          if (line.textContent.trim() === '') line.replaceWith(document.createElement('br'))
        })
        el.querySelectorAll('.split-line').forEach((n) => n.setAttribute('aria-hidden', 'true'))
        if (!el.getAttribute('aria-label')) {
          el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim())
        }
      }
      return el._split.lines
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ paused: true, defaults: { overwrite: true } })
      let items = 0

      root.querySelectorAll('[data-scroll-reveal="p"]').forEach((el) => {
        try {
          const lines = splitLines(el)
          if (reduced || !lines.length) return
          gsap.set(lines, { yPercent: 110 })
          tl.to(lines, { yPercent: 0, duration: 0.9, stagger: 0.06, ease: 'power3.out' }, items * 0.06)
          items++
        } catch { /* keep visible */ }
      })

      root.querySelectorAll('[data-scroll-reveal="ctn"]').forEach((el) => {
        if (reduced) return
        gsap.set(el, { opacity: 0, y: '2rem' })
        tl.to(el, { opacity: 1, y: '0rem', duration: 0.9, ease: 'power3.out' }, items * 0.06)
        items++
      })

      if (!reduced && items > 0) {
        ScrollTrigger.create({
          trigger: root,
          start: 'top 80%',
          once: true,
          onEnter: () => tl.play(),
        })
      }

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

      const bgImg = root.querySelector('.smart-bg-cms img')
      if (bgImg) {
        bgImg.addEventListener('load', () => ScrollTrigger.refresh(), { once: true })
        if (bgImg.complete) ScrollTrigger.refresh()
      }
    }, root)

    return () => ctx.revert()
  }, [])

  return (
    <section ref={rootRef} data-bg="color" className="section clip partnership about-text-fix theme_on-color">
      <div className="container">
        <div className="partnership-w">
          <div className="partnership-s">
            <div className="partnership-s_t" aria-hidden="true" />
            <div className="partnership-s_c">
              <div className="grid">
                <div className="partnership-s_title">
                  <h2 className="h2 text-dark" data-scroll-reveal="p">{CONTENT.title}</h2>
                  <div className="u-32" aria-hidden="true" />
                </div>
                <div className="partnership-s_desc">
                  <p className="h2 text-dark" data-scroll-reveal="p">{CONTENT.paragraph}</p>
                  <div className="u-32" aria-hidden="true" />
                  <div className="partnership-s_desc_btn" data-scroll-reveal="ctn">
                    <div className="btn" data-modal-cta-btn="cta">
                      <div className="btn_label">
                        <a className="nav-item" href="#contact">
                          <div className="nav-item_label">
                            <RollChars text={CONTENT.cta} layer={1} />
                            <RollChars text={CONTENT.cta} layer={2} />
                          </div>
                        </a>
                      </div>
                      <div className="btn_ico" aria-hidden="true"><i className="btn-dot" /></div>
                      <div className="btn_line" aria-hidden="true" />
                      <a className="btn_link" aria-label={CONTENT.cta} href="#contact" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="partnership-s_b" aria-hidden="true" />
          </div>

          <div className="w_bg" aria-hidden="true">
            <div className="w_bg_line">
              <div className="w_bg_line_100"><div className="line-t-b" /></div>
              <div className="w_bg_line_r-50"><div className="line-lb-rt" /></div>
            </div>

            <div className="smart-bg-cms">
              <div className="smart-bg-card">
                <div className="img-or-video">
                  <div className="img-w" data-parallax="w">
                    <img
                      src="https://lenvalproperties.com/_wf/69e0bb41d2ab22009f0e60c1/6a6f58ef197e117f7d74c485_the-den-18.webp"
                      srcSet="https://lenvalproperties.com/_wf/69e0bb41d2ab22009f0e60c1/6a6f58ef197e117f7d74c485_the-den-18-p-500.webp 500w, https://lenvalproperties.com/_wf/69e0bb41d2ab22009f0e60c1/6a6f58ef197e117f7d74c485_the-den-18-p-800.webp 800w, https://lenvalproperties.com/_wf/69e0bb41d2ab22009f0e60c1/6a6f58ef197e117f7d74c485_the-den-18-p-1080.webp 1080w, https://lenvalproperties.com/_wf/69e0bb41d2ab22009f0e60c1/6a6f58ef197e117f7d74c485_the-den-18-p-1600.webp 1600w, https://lenvalproperties.com/_wf/69e0bb41d2ab22009f0e60c1/6a6f58ef197e117f7d74c485_the-den-18.webp 1697w"
                      sizes="(max-width: 1920px) 100vw, 1920px"
                      alt="Modern living room with two brown leather armchairs, a stone coffee table, and a beige sofa."
                      loading="eager"
                      data-parallax="img"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
