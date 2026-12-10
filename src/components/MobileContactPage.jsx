import { useCallback, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import SiteFooter from './SiteFooter.jsx'
import MobileContactModal from './MobileContactModal.jsx'
import './MobileContactPage.css'

gsap.registerPlugin(ScrollTrigger, SplitText)

const CONTENT = {
  label: 'Get in Touch',
  partnership: 'We Look Forward to Partnering with You',
  write: 'Write us',
  email: 'info@lenvalgroup.com',
  paragraph:
    'We do not advertise. We respond. If you have found us, you already know what you are looking for. Every message is read and answered personally, in complete confidence.',
  cta: 'Let\u2019s Talk',
}

const SHADOW = {
  webm: 'https://pub-4c2c1f81870544708aa5a84832afaf3d.r2.dev/shadows/shadow_contact.webm',
  poster:
    'https://cdn.prod.website-files.com/69e0bb41d2ab22009f0e60c1/6a013ddfbd98b181a30de43c_shadow_contact_01.webp',
}

const LINE_L_R_DARK =
  'https://cdn.prod.website-files.com/69e0bb41d2ab22009f0e60c1/69e22940578ef7e822fc1453_line_l-r_dark.svg'
const LINE_LB_RT_DARK =
  'https://cdn.prod.website-files.com/69e0bb41d2ab22009f0e60c1/69e22940654c193667238d8d_line_lb-rt_dark.svg'

const splitText = (el) => {
  if (!el._lcSplit) {
    el._lcSplit = new SplitText(el, {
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
  return el._lcSplit
}

export default function MobileContactPage() {
  const rootRef = useRef(null)
  const [modalOpen, setModalOpen] = useState(false)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const safetyTimers = []
    const ctx = gsap.context(() => {
      if (!reduced) {
        root.querySelectorAll('[data-scroll-reveal]').forEach((el) => {
          try {
            const split = splitText(el)
            const lines = split.lines
            if (!el.getAttribute('aria-label')) {
              el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim())
            }
            gsap.set(lines, { yPercent: 112 })
            gsap.to(lines, {
              yPercent: 0,
              stagger: 0.03,
              ease: 'none',
              scrollTrigger: {
                trigger: el,
                start: 'top 95%',
                end: 'top 45%',
                scrub: true,
              },
            })
          } catch { /* keep visible if split fails */ }
        })

        const cta = root.querySelector('[data-cta-reveal]')
        if (cta) {
          gsap.set(cta, { opacity: 0, y: 12 })
          gsap.to(cta, {
            opacity: 1,
            y: 0,
            duration: 0.8,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: cta,
              start: 'top 90%',
              once: true,
            },
          })
          safetyTimers.push(
            setTimeout(() => {
              gsap.to(cta, { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out', overwrite: 'auto' })
            }, 1800),
          )
        }
      }
    }, root)

    const video = root.querySelector('.lc-video video')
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
      safetyTimers.forEach(clearTimeout)
      ctx.revert()
      videoIO?.disconnect()
    }
  }, [])

  const handleCtaClick = useCallback((e) => {
    e.preventDefault()
    setModalOpen(true)
  }, [])

  return (
    <div className="lenval-contact-page" ref={rootRef}>
      <div className="lc-video" aria-hidden="true">
        <video className="lc-video-el" muted loop playsInline preload="auto" poster={SHADOW.poster}>
          <source src={SHADOW.webm} type="video/webm" />
        </video>
      </div>

      <div className="lc-lines" aria-hidden="true">
        <div className="lc-line-diag" />
        <div className="lc-line-h" />
      </div>

      <div className="lc-inner">
        <h1 id="ct-title" tabIndex={-1} className="lc-h1 lc-title" data-scroll-reveal aria-label={CONTENT.label}>
          {CONTENT.label}
        </h1>

        <div className="lc-partnership" data-scroll-reveal aria-label={CONTENT.partnership}>
          {CONTENT.partnership}
        </div>

        <div className="lc-write">
          <span className="lc-write-label lc-l1" data-scroll-reveal>{CONTENT.write}</span>
          <a className="lc-mail" href={`mailto:${CONTENT.email}`} aria-label={CONTENT.email}>
            <span className="lc-mail-text" data-scroll-reveal>{CONTENT.email}</span>
            <span className="lc-mail-line" aria-hidden="true"><span /></span>
          </a>
        </div>

        <div className="lc-social lc-l1" aria-hidden="true" />

        <p className="lc-desc" data-scroll-reveal aria-label={CONTENT.paragraph}>
          {CONTENT.paragraph}
        </p>

        <div className="lc-cta" data-cta-reveal>
          <button type="button" className="lc-btn" onClick={handleCtaClick} aria-label={CONTENT.cta}>
            <span className="lc-btn-label">
              <span className="lc-btn-label-text"><span className="lc-l1">{CONTENT.cta}</span></span>
              <span className="lc-btn-label-text is-2"><span className="lc-l1">{CONTENT.cta}</span></span>
            </span>
            <span className="lc-btn-ico" aria-hidden="true"><span className="lc-btn-dot" /></span>
            <span className="lc-btn-line" aria-hidden="true" />
          </button>
        </div>
      </div>

      <SiteFooter />

      <MobileContactModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  )
}
