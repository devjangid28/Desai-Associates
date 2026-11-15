import { useEffect, useRef, useState } from 'react'
import { footerContent } from '../data/footerContent.js'
import { contactContent } from '../data/contactContent.js'
import './SiteFooter.css'

const reduceMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

function FooterLink({ href, children, external, ariaLabel }) {
  return (
    <a
      className="sf-link"
      href={href}
      {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
      aria-label={ariaLabel}
    >
      {children}
    </a>
  )
}

export default function SiteFooter() {
  const rootRef = useRef(null)
  const wordRef = useRef(null)
  const [year] = useState(() => new Date().getFullYear())

  /* fit the wordmark SVG to its measured text bounds (fallback CSS
     aspect-ratio keeps it visible before/without measurement) */
  useEffect(() => {
    const svg = wordRef.current
    if (!svg) return

    const fit = () => {
      const text = svg.querySelector('text')
      if (!text) return
      try {
        const bb = text.getBBox()
        if (bb.width > 0 && bb.height > 0) {
          svg.setAttribute('viewBox', `${bb.x} ${bb.y} ${bb.width} ${bb.height}`)
        }
      } catch {
        /* not renderable yet */
      }
    }

    const t = setTimeout(fit, 60)
    Promise.resolve(document.fonts && document.fonts.ready).then(() => {
      fit()
      setTimeout(fit, 250)
    })
    let ro = null
    if (typeof ResizeObserver !== 'undefined') {
      let debounce = null
      ro = new ResizeObserver(() => {
        clearTimeout(debounce)
        debounce = setTimeout(fit, 120)
      })
      ro.observe(svg)
    }
    return () => {
      clearTimeout(t)
      if (ro) ro.disconnect()
    }
  }, [])

  /* reveal (visible by default; clip/fade start state is only prepared by
     JS and always ends in the visible state) */
  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    const reduced = reduceMotion()
    const ioAvailable = typeof IntersectionObserver !== 'undefined'
    let shown = false
    let safetyTimer = null
    let io = null

    const show = () => {
      if (shown) return
      shown = true
      if (safetyTimer) clearTimeout(safetyTimer)
      root.classList.add('sf-is-in')
      if (io) io.disconnect()
    }

    if (reduced || !ioAvailable) {
      show()
      return
    }

    root.classList.add('is-prepared')
    safetyTimer = setTimeout(show, 2000)

    io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) show()
      },
      { threshold: 0, rootMargin: '0px 0px -10% 0px' }
    )
    io.observe(root)

    return () => {
      if (safetyTimer) clearTimeout(safetyTimer)
      if (io) io.disconnect()
    }
  }, [])

  const handleBackToTop = () => {
    const lenis = window.__lenis
    if (lenis && typeof lenis.scrollTo === 'function') {
      lenis.scrollTo(0, { duration: 1.4 })
    } else if (typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const socials = footerContent.SOCIALS.filter((s) => s.url && s.url.trim())
  const links = footerContent.LINKS.map((l) => ({
    ...l,
    url: l.url && l.url.trim() ? l.url : contactContent.PRIVACY_URL || '#',
  }))
  const credit = footerContent.CREDIT.trim()
  const copyright = footerContent.COPYRIGHT.replace('{year}', String(year))
  const chars = footerContent.STUDIO_NAME.split('')
  const contactLines = []
  if (footerContent.EMAIL) contactLines.push({ kind: 'email', value: footerContent.EMAIL })
  if (footerContent.PHONE) contactLines.push({ kind: 'phone', value: footerContent.PHONE })

  return (
    <div className="sf-reveal" ref={rootRef}>
      <footer className="site-footer">
        <div className="sf-bg" aria-hidden="true" />

        <div className="sf-inner">
          <div className="sf-top-line" aria-hidden="true" />

          <div className="sf-top">
            <p className="sf-top__left">{footerContent.TOP_LEFT_TEXT}</p>
            <button type="button" className="sf-top__btn" onClick={handleBackToTop}>
              Back to top ↑
            </button>
          </div>

          <div className="sf-wordmark-wrap">
            <svg
              ref={wordRef}
              className="sf-wordmark"
              role="img"
              aria-label={footerContent.STUDIO_NAME}
              viewBox="0 0 1371 118"
            >
              <defs>
                <linearGradient id="sf-wm-grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f1ece0" />
                  <stop offset="100%" stopColor="rgba(241, 236, 224, 0.28)" />
                </linearGradient>
              </defs>
              <text x="0" y="0.82em" textLength="100%" fill="url(#sf-wm-grad)">
                {chars.map((ch, i) => (
                  <tspan
                    key={i}
                    className="sf-wm-char"
                    style={{ '--hwi': i }}
                    data-ch={ch}
                  >
                    {ch}
                  </tspan>
                ))}
              </text>
            </svg>
          </div>

          <div className="sf-grid">
            <div className="sf-col sf-col--tagline" data-sf-fade style={{ '--i': 0 }}>
              <p className="sf-tagline">{footerContent.TAGLINE}</p>
            </div>

            <div className="sf-col" data-sf-fade style={{ '--i': 1 }}>
              <p className="sf-col__label">Studio</p>
              <div className="sf-col__body">
                {footerContent.ADDRESS.map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>
            </div>

            <div className="sf-col" data-sf-fade style={{ '--i': 2 }}>
              <p className="sf-col__label">Contact</p>
              <div className="sf-col__body">
                {contactLines.map((line, i) => (
                  <p key={i}>
                    {line.kind === 'email' ? (
                      <FooterLink href={`mailto:${line.value}`}>{line.value}</FooterLink>
                    ) : (
                      line.value
                    )}
                  </p>
                ))}
              </div>
            </div>

            <div className="sf-col" data-sf-fade style={{ '--i': 3 }}>
              <p className="sf-col__label">Follow</p>
              <div className="sf-col__body">
                {socials.map((s) => (
                  <p key={s.label}>
                    <FooterLink href={s.url} external ariaLabel={s.label}>
                      {s.label} <span className="sf-arrow" aria-hidden="true">↗</span>
                    </FooterLink>
                  </p>
                ))}
              </div>
            </div>
          </div>

          <div className="sf-bottom-rule" aria-hidden="true" />

          <div className="sf-bottom" data-sf-fade style={{ '--i': 4 }}>
            <p className="sf-copy">{copyright}</p>
            <nav className="sf-bottom__links" aria-label="Legal">
              {links.map((l) => (
                <FooterLink key={l.label} href={l.url}>
                  {l.label}
                </FooterLink>
              ))}
            </nav>
            {credit && <p className="sf-credit">{credit}</p>}
          </div>
        </div>
      </footer>
    </div>
  )
}
