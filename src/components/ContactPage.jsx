import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import './ContactPage.css'

gsap.registerPlugin(ScrollTrigger)

const CONTENT = {
  label: 'Get in Touch',
  titleLine1: 'We Look Forward',
  titleLine2: 'to Partnering with You',
  write: 'Write us',
  email: 'info@desaiassociates.com',
  paragraph:
    'We do not advertise. We respond. If you have found us, you already know what you are looking for. Every message is read and answered personally, in complete confidence.',
  cta: 'Let\u2019s Talk',
}

const SHADOW = {
  webm: 'https://pub-4c2c1f81870544708aa5a84832afaf3d.r2.dev/shadows/shadow_contact.webm',
  poster:
    'https://cdn.prod.website-files.com/69e0bb41d2ab22009f0e60c1/6a013ddfbd98b181a30de43c_shadow_contact_01.webp',
}

function Words({ text, className, ...rest }) {
  const parts = text.split(' ')
  return (
    <span className={className} {...rest}>
      {parts.map((word, i) => (
        <span key={i}>
          <span className="split-word">{word}</span>
          {i < parts.length - 1 ? ' ' : null}
        </span>
      ))}
    </span>
  )
}

export default function ContactPage() {
  const rootRef = useRef(null)

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    const tl = gsap.timeline({ paused: true, defaults: { overwrite: true } })
    let items = 0

    if (!reduced) {
      root.querySelectorAll('[data-scroll-reveal="h"], [data-scroll-reveal="p"]').forEach((el) => {
        const words = el.querySelectorAll('.split-word')
        if (!words.length) return
        gsap.set(words, { yPercent: 120 })
        tl.to(words, { yPercent: 0, duration: 0.9, stagger: 0.03, ease: 'power3.out' }, items * 0.05)
        items++
      })
    }

    root.querySelectorAll('[data-scroll-reveal="ctn"]').forEach((el) => {
      if (reduced) return
      gsap.set(el, { opacity: 0, y: '0.75rem' })
      tl.to(el, { opacity: 1, y: '0rem', duration: 0.8, ease: 'power3.out' }, items * 0.05)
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

    const video = root.querySelector('.cp-video video')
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
    <section ref={rootRef} data-bg="light" className="section contact-page" aria-label="Contact">
      <div className="cp-video" aria-hidden="true">
        <video className="video h-auto" muted loop playsInline preload="auto" poster={SHADOW.poster}>
          <source src={SHADOW.webm} type="video/webm" />
        </video>
      </div>

      <div className="cp-lines" aria-hidden="true">
        <div className="cp-line-v b-desk" />
        <div className="cp-line-diag b-desk" />
        <div className="cp-line-h b-mob" />
        <div className="cp-line-diag-mob b-mob" />
      </div>

      <h1 id="ct-title" tabIndex={-1} className="cp-label" data-scroll-reveal="p" aria-label={CONTENT.label}>
        <Words text={CONTENT.label} />
      </h1>

      <div className="cp-title" data-scroll-reveal="h" aria-label={`${CONTENT.titleLine1} ${CONTENT.titleLine2}`}>
        <span className="cp-title-line">
          <Words text={CONTENT.titleLine1} />
        </span>
        <span className="cp-title-line">
          <Words text={CONTENT.titleLine2} />
        </span>
      </div>

      <div className="cp-write">
        <span className="cp-write-label" data-scroll-reveal="h" aria-label={CONTENT.write}>
          <Words text={CONTENT.write} />
        </span>
        <a className="cp-mail" href={`mailto:${CONTENT.email}`} data-scroll-reveal="h" aria-label={CONTENT.email}>
          <Words text={CONTENT.email} />
        </a>
      </div>

      <p className="cp-desc" data-scroll-reveal="p" aria-label={CONTENT.paragraph}>
        <Words text={CONTENT.paragraph} />
      </p>

      <div className="cp-btn" data-scroll-reveal="ctn">
        <div className="btn">
          <div className="btn_label">
            <a className="nav-item" href="#">
              <div className="nav-item_label">
                <div className="nav-item_label_text">
                  <Words text={CONTENT.cta} className="l1" />
                </div>
                <div className="nav-item_label_text is-2">
                  <Words text={CONTENT.cta} className="l1" />
                </div>
              </div>
            </a>
          </div>
          <div className="btn_ico" aria-hidden="true">
            <span className="cp-btn-dot" />
          </div>
          <div className="btn_line" aria-hidden="true" />
          <a className="btn_link" aria-label={CONTENT.cta} href="#" />
        </div>
      </div>
    </section>
  )
}
