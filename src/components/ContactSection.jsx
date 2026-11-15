import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { contactContent } from '../data/contactContent.js'
import InquiryModal from './InquiryModal.jsx'
import './ContactSection.css'

const reduceMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function ContactSection() {
  const rootRef = useRef(null)
  const headingRef = useRef(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const openInquiry = () => setOpen(true)
    window.openInquiryModal = openInquiry
    return () => {
      if (window.openInquiryModal === openInquiry) delete window.openInquiryModal
    }
  }, [])

  useEffect(() => {
    const root = rootRef.current
    if (!root || reduceMotion()) return

    const words = Array.from(headingRef.current.querySelectorAll('.ct-word'))
    const rest = Array.from(root.querySelectorAll('[data-ct-fade]'))

    gsap.set(words, { yPercent: 110 })
    gsap.set(rest, { opacity: 0, y: 20 })

    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return
        io.disconnect()
        const tl = gsap.timeline()
        tl.to(words, { yPercent: 0, duration: 0.8, ease: 'power3.out', stagger: 0.05 })
        tl.to(
          rest,
          { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.12 },
          '-=0.4'
        )
      },
      { threshold: 0.25 }
    )
    io.observe(root)
    return () => io.disconnect()
  }, [])

  const headingWords = contactContent.heading.split(' ')

  return (
    <section id="contact" className="ct" ref={rootRef} aria-labelledby="ct-title">
      <div className="contact-bg" aria-hidden="true">
        <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <filter id="c-mottle" x="-20%" y="-20%" width="140%" height="140%">
              <feTurbulence type="fractalNoise" baseFrequency="0.010 0.014" numOctaves="3" seed="7" result="n" />
              <feColorMatrix
                in="n"
                type="matrix"
                values="0 0 0 0 0.96  0 0 0 0 0.93  0 0 0 0 0.86  0 0 0 1 0"
              />
            </filter>
            <filter id="c-grain" x="-20%" y="-20%" width="140%" height="140%">
              <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" result="n" />
              <feColorMatrix
                in="n"
                type="matrix"
                values="0 0 0 0 0.05  0 0 0 0 0.05  0 0 0 0 0.05  0 0 0 1 0"
              />
            </filter>
            <filter id="c-pane-blur" x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation="22" />
            </filter>
            <filter id="c-pane-halo" x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation="70" />
            </filter>
            <filter id="c-leaf-blur" x="-80%" y="-80%" width="260%" height="260%">
              <feGaussianBlur stdDeviation="14" />
            </filter>
            <linearGradient id="c-warm" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff3d6" />
              <stop offset="1" stopColor="#fff3d6" stopOpacity="0" />
            </linearGradient>
            <g id="c-pane">
              <rect x="861" y="330" width="170" height="760" />
              <rect x="1045" y="330" width="170" height="760" />
              <rect x="1229" y="330" width="170" height="760" />
            </g>
          </defs>

          <rect
            width="1600"
            height="900"
            fill="#fff"
            filter="url(#c-mottle)"
            style={{ opacity: 'var(--contact-mottle-opacity)', mixBlendMode: 'multiply' }}
          />
          <rect
            width="1600"
            height="900"
            fill="#fff"
            filter="url(#c-grain)"
            style={{ opacity: 'var(--contact-grain-opacity)', mixBlendMode: 'multiply' }}
          />

          <g className="c-window">
            <g transform="skewX(-14)">
              <use
                href="#c-pane"
                fill="var(--contact-light)"
                filter="url(#c-pane-halo)"
                transform="translate(1130 330) scale(1.12) translate(-1130 -330)"
                style={{ opacity: 'var(--contact-window-halo)' }}
              />
              <use
                href="#c-pane"
                fill="var(--contact-light)"
                filter="url(#c-pane-blur)"
                style={{ opacity: 'var(--contact-light-opacity)' }}
              />
              <use href="#c-pane" fill="url(#c-warm)" filter="url(#c-pane-blur)" opacity="0.9" />
            </g>
          </g>

          <g
            className="c-leaves"
            filter="url(#c-leaf-blur)"
            style={{
              fill: 'rgb(var(--contact-leaf))',
              stroke: 'rgb(var(--contact-leaf))',
              fillOpacity: 'var(--contact-leaf-opacity)',
              strokeOpacity: 'var(--contact-leaf-opacity)',
            }}
          >
            <ellipse cx="0" cy="0" rx="110" ry="34" transform="translate(110 880) rotate(-25)" />
            <ellipse cx="0" cy="0" rx="80" ry="26" transform="translate(250 830) rotate(10)" />
            <ellipse cx="0" cy="0" rx="95" ry="30" transform="translate(380 900) rotate(-40)" />
            <ellipse cx="0" cy="0" rx="70" ry="22" transform="translate(470 760) rotate(30)" />
            <ellipse cx="0" cy="0" rx="60" ry="18" transform="translate(150 760) rotate(-60)" />
            <ellipse cx="0" cy="0" rx="75" ry="24" transform="translate(640 860) rotate(-15)" />
            <ellipse cx="0" cy="0" rx="55" ry="17" transform="translate(300 620) rotate(60)" />
            <path d="M 140 900 C 200 820, 260 780, 330 700" fill="none" strokeWidth="4" />
            <path d="M 420 920 C 470 850, 520 820, 600 780" fill="none" strokeWidth="3" />
          </g>
        </svg>
      </div>
      <div className="ct-inner">
        <p className="ct-label">{contactContent.label}</p>
        <h2 id="ct-title" className="ct-title" ref={headingRef}>
          {headingWords.map((word, i) => (
            <span key={i} className="ct-word-wrap">
              <span className="ct-word">{word}</span>
            </span>
          ))}
        </h2>
        <p className="ct-paragraph" data-ct-fade>
          {contactContent.paragraph}
        </p>
        <button type="button" className="ct-btn" data-ct-fade onClick={() => setOpen(true)}>
          {contactContent.buttonLabel}
        </button>
      </div>

      <InquiryModal open={open} onClose={() => setOpen(false)} />
    </section>
  )
}
