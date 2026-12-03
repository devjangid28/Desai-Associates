import { useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import './WhatWeDo.css'

gsap.registerPlugin(SplitText, ScrollTrigger)

const STEPS = [
  {
    label: 'Our core',
    title: 'End to End Luxury Developments',
    img: '/what-we-do/slide-1.webp',
    text:
      'We identify exceptional locations and opportunities, creating concepts that maximise their potential. Following rigorous financial analysis and feasibility studies, we partner with world-class architects, designers, and industry experts to deliver exceptional developments. We then manage every stage of the development lifecycle through to completion and exit. By combining visionary projects with disciplined investment principles, we create iconic developments that deliver enduring value and attractive investment returns.',
  },
  {
    label: 'Helping our partners',
    title: 'Advisory',
    img: '/what-we-do/slide-2.webp',
    text:
      'At Desai Associates, we also provide advisory services to selected partners. From creating bespoke concepts that maximise the potential of a site, to supporting every stage of the development lifecycle, we offer strategic guidance throughout the entire process. Our expertise also extends to investment structuring, financial analysis, and project feasibility, helping clients unlock the full potential of every opportunity.',
  },
  {
    label: 'Bespoke Solutions',
    title: 'Strategic Partnerships',
    img: '/what-we-do/slide-3.webp',
    text:
      'At Desai Associates, we work alongside a select group of clients as a trusted strategic partner, delivering bespoke solutions tailored to their unique objectives. Across residential, commercial, and hospitality, we combine deep industry and investment expertise with a world-class network to help realise exceptional projects and maximise the value of every asset.',
  },
]

const SHADOW = {
  webm: '/what-we-do/shadow_leaves.webm',
  poster: '/what-we-do/shadow_leaves_poster.webp',
}

const INTRO = 'Our ambition is to create timeless, iconic developments that enrich lives and endure for generations.'

export default function WhatWeDo() {
  const rootRef = useRef(null)
  const [open, setOpen] = useState(-1)

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const video = root.querySelector('.our-values-w_shadow video')

    let videoIO = null
    if (video && !reduced) {
      videoIO = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) video.play().catch(() => {})
            else video.pause()
          })
        },
        { threshold: 0.12 },
      )
      videoIO.observe(root)
    }

    const mq = window.matchMedia?.('(min-width: 992px)')
    let ctx = null

    const run = () => {
      ctx?.revert()
      ctx = null
      if (!mq?.matches || reduced) {
        root.classList.remove('wwd-active')
        return
      }
      root.classList.add('wwd-active')

      ctx = gsap.context(() => {
        const items = Array.from(root.querySelectorAll('.our-values-content-cms_list_item'))
        const paras = items.map((it) => it.querySelector('[data-el="p"]'))
        const lineArrays = paras.map((p) => {
          if (!p?._split) {
            p._split = new SplitText(p, {
              type: 'lines',
              tag: 'span',
              linesClass: 'split-line',
              mask: 'lines',
            })
            p.querySelectorAll('.split-line').forEach((line) => {
              if (line.textContent.trim() === '') line.replaceWith(document.createElement('br'))
            })
            p.querySelectorAll('.split-line').forEach((n) => n.setAttribute('aria-hidden', 'true'))
          }
          return p._split.lines
        })

        const namesCtn = root.querySelector('[data-sticky-names]')
        const nameItems = Array.from(namesCtn.children)
        const offsets = nameItems.map((it) => it.offsetTop)
        const ACHOR_Y = 387 - 154
        const yFor = (i) => ACHOR_Y - offsets[i]
        const stageH = root.querySelector('.our-values-s').clientHeight

        const progress = root.querySelector('.our-values-s_progress')

        gsap.set(items[0], { clipPath: 'inset(0% 0% 0% 0%)', opacity: 1, visibility: 'visible' })
        items.slice(1).forEach((it) => gsap.set(it, { clipPath: 'inset(100% 0% 0% 0%)', opacity: 0, visibility: 'hidden' }))
        lineArrays.forEach((lines, i) => {
          if (i > 0) gsap.set(lines, { yPercent: 110 })
        })
        nameItems.forEach((it, i) => {
          gsap.set(it, { opacity: i === 0 ? 1 : 0.12 })
          it.classList.toggle('is-active', i === 0)
        })
        gsap.set(namesCtn, { y: yFor(0) })
        gsap.set(progress, { scaleY: 0 })

        const tl = gsap.timeline({
          defaults: { ease: 'power1.inOut' },
          scrollTrigger: {
            trigger: root,
            start: 'top top',
            end: 'bottom bottom',
            scrub: true,
            onUpdate: (self) => {
              const p = self.progress
              progress.style.setProperty('--progress', p.toFixed(4))
              gsap.set(progress, { scaleY: p })
            },
          },
        })

        for (let i = 1; i < items.length; i++) {
          const at = i / items.length
          tl.to(items[i], { clipPath: 'inset(0% 0% 0% 0%)', opacity: 1, visibility: 'visible', duration: 0.25, ease: 'expo.out' }, at)
          tl.to(lineArrays[i], { yPercent: 0, duration: 0.3, stagger: 0.05, ease: 'power3.out' }, at + 0.03)
          tl.to(lineArrays[i - 1], { opacity: 0, duration: 0.2 }, at + 0.15)
          tl.to(items[i - 1], { visibility: 'hidden', duration: 0.01 }, at + 0.45)
          tl.to(namesCtn, { y: yFor(i), duration: 0.15, ease: 'cubic-bezier(0.16,1,0.3,1)' }, at + 0.03)
          nameItems.forEach((it, j) => {
            tl.to(it, { opacity: j === i ? 1 : 0.12, duration: 0.15 }, at + 0.03)
          })
          tl.call(() => {
            nameItems.forEach((it, j) => it.classList.toggle('is-active', j === i))
          }, undefined, at + 0.1)
        }
      }, root)
    }

    run()
    mq?.addEventListener?.('change', run)

    return () => {
      videoIO?.disconnect()
      mq?.removeEventListener?.('change', run)
      ctx?.revert()
      if (video) video.pause()
    }
  }, [])

  return (
    <section ref={rootRef} id="our-values" className="section theme_on-dark what-we-do" data-bg="dark" aria-label="What we do">
      <div className="container">
        <div className="our-values-w" data-sticky-slider data-video-playpause>
          <div className="our-values-w_shadow" aria-hidden="true">
            <video className="video" muted loop playsInline preload="auto" poster={SHADOW.poster}>
              <source src={SHADOW.webm} type="video/webm" />
            </video>
          </div>

          <div className="our-values-s">
            <div className="grid fill">
              <div className="our-values-s_l">
                <div className="our-values-s_l_t">
                  <div className="u-128" aria-hidden="true" />
                  <div className="grid _6-columns">
                    <div className="our-values-s_title">
                      <h2 className="l1 text-dark">What we do</h2>
                    </div>
                  </div>
                </div>

                <div className="our-values-content-cms b-desk">
                  <div className="our-values-content-cms_list">
                    {STEPS.map((step, i) => (
                      <div
                        key={step.title}
                        className="our-values-content-cms_list_item"
                        data-sticky-slide
                        data-reveal-first={i === 0 ? '' : undefined}
                        style={{ zIndex: 7 + i }}
                        aria-label={step.text}
                      >
                        <div className="our-values-content-card">
                          <div className="our-values-content-card_t"><div className="u-128" aria-hidden="true" /></div>
                          <div className="our-values-content-card_c">
                            <div className="grid _6-columns">
                              <div className="our-values-content-card_img">
                                <div className="img-w" data-el="slide">
                                  <img
                                    src={step.img}
                                    width="1600"
                                    height="1000"
                                    alt=""
                                    loading="eager"
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                          <div className="our-values-content-card_b">
                            <div className="grid _6-columns">
                              <div className="our-values-content-card_desc">
                                <p className="p1 text-dark" data-el="p">{step.text}</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="w_bg b-desk" aria-hidden="true">
                  <div className="w_bg_line">
                    <div className="w_bg_line_100"><div className="line-lb-rt" /></div>
                  </div>
                </div>
              </div>

              <div className="our-values-s_r">
                <div className="our-values-s_r_t">
                  <div className="u-128 b-desk" aria-hidden="true" />
                  <div className="u-8 b-mob" aria-hidden="true" />
                  <div className="grid _6-columns">
                    <div className="our-values-s_desc">
                      <p className="l1 med text-gray">{INTRO}</p>
                    </div>
                  </div>
                </div>

                <div className="our-values-s_r_c b-desk">
                  <div className="our-values-cms" data-sticky-names>
                    {STEPS.map((step) => (
                      <div key={step.title} className="our-values-cms_list_item" data-sticky-name>
                        <div className="our-values-card">
                          <h3 className="l1 text-dark">{step.label}</h3>
                          <div className="u-16" aria-hidden="true" />
                          <h4 className="h1 text-dark">{step.title}</h4>
                          <div className="our-values-card_line" aria-hidden="true"><div className="line-h" /></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="our-values-s_r_b b-desk" aria-hidden="true" />
              </div>

              <div className="mob_our-values-s_cms b-mob">
                <div className="our-values-s_r_t">
                  <p className="l1 med text-gray">{INTRO}</p>
                </div>
                <div className="u-24" aria-hidden="true" />
                {STEPS.map((step, i) => {
                  const isOpen = open === i
                  return (
                    <div key={step.title} className={`mob_our-values-cms_list_item${isOpen ? ' is-open' : ''}`} data-accordion-card>
                      <button
                        type="button"
                        className="mob_our-values-card_label"
                        aria-expanded={isOpen}
                        aria-controls={`wwd-acc-${i}`}
                        onClick={() => setOpen(isOpen ? -1 : i)}
                      >
                        <span className="our-values-card">
                          <h3 className="l1 text-dark">{step.label}</h3>
                          <div className="u-8" aria-hidden="true" />
                          <span className="h2 text-dark">{step.title}</span>
                        </span>
                        <span className="ico-48" aria-hidden="true">
                          <span className="ico">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" data-ico-plus="h">
                              <path d="M19 11.5V12.5H5V11.5H19Z" fill="currentColor" />
                            </svg>
                            <svg className="ico-v" width="24" height="24" viewBox="0 0 24 24" fill="none" data-ico-plus="v">
                              <path d="M12.5 19L11.5 19L11.5 5L12.5 5L12.5 19Z" fill="currentColor" />
                            </svg>
                          </span>
                        </span>
                      </button>
                      <div id={`wwd-acc-${i}`} className="our-values-content-card" data-accordion-card="content">
                        <div className="mob-acc-inner">
                          <div className="u-48" aria-hidden="true" />
                          <img
                            src={step.img}
                            width="1600"
                            height="1000"
                            alt=""
                            loading="eager"
                          />
                          <div className="u-48" aria-hidden="true" />
                          <p className="p1 text-dark">{step.text}</p>
                          <div className="u-16" aria-hidden="true" />
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="our-values-s_progress b-desk" style={{ '--progress': 0 }} aria-hidden="true" />
          </div>

          <div className="our-values-phantom-cms b-desk" aria-hidden="true">
            <div data-sticky-trigger />
            <div data-sticky-trigger />
            <div data-sticky-trigger />
          </div>
          <div className="w_bg" aria-hidden="true">
            <div className="w_bg_line b-desk"><div className="line-t-b" /></div>
          </div>
        </div>
      </div>
    </section>
  )
}

