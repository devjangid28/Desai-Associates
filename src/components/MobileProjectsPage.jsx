import { useCallback, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import SiteFooter from './SiteFooter.jsx'
import './MobileProjectsPage.css'

gsap.registerPlugin(ScrollTrigger, SplitText)

const CDN = 'https://cdn.prod.website-files.com/69e15aa1d45aa73e62a536a8/'
const CDN_BRAND = 'https://cdn.prod.website-files.com/69e0bb41d2ab22009f0e60c1/'
const SHADOW_WEBM = 'https://pub-4c2c1f81870544708aa5a84832afaf3d.r2.dev/shadows/shadow_projects_export.webm'
const SHADOW_POSTER = `${CDN_BRAND}6a01267b2163cef7bb84d342_shadow_projects_01.webp`

const imgs = (...parts) => parts.map(([w, p]) => ({ w, src: `${CDN}${p}` }))

const PROJECTS = [
  {
    title: 'Project S',
    location: 'Jubail Island, Abu Dhabi',
    img: `${CDN}6a7782f206fed1a5421f33b9_project-s-7.webp`,
    fallback: '/images/project-s-1.webp',
    srcset: imgs(
      [500, '6a7782f206fed1a5421f33b9_project-s-7-p-500.webp'],
      [800, '6a7782f206fed1a5421f33b9_project-s-7-p-800.webp'],
      [1080, '6a7782f206fed1a5421f33b9_project-s-7-p-1080.webp'],
      [1600, '6a7782f206fed1a5421f33b9_project-s-7-p-1600.webp'],
      [2000, '6a7782f206fed1a5421f33b9_project-s-7-p-2000.webp'],
      [2560, '6a7782f206fed1a5421f33b9_project-s-7.webp'],
    ),
  },
  {
    title: 'Project J',
    location: 'Jubail Island, Abu Dhabi',
    img: `${CDN}6a6f7ebe9b897dc237a9b051_project-j-5.webp`,
    fallback: '/images/project-j-3.webp',
    srcset: imgs(
      [500, '6a6f7ebe9b897dc237a9b051_project-j-5-p-500.webp'],
      [800, '6a6f7ebe9b897dc237a9b051_project-j-5-p-800.webp'],
      [1080, '6a6f7ebe9b897dc237a9b051_project-j-5-p-1080.webp'],
      [1600, '6a6f7ebe9b897dc237a9b051_project-j-5-p-1600.webp'],
      [1920, '6a6f7ebe9b897dc237a9b051_project-j-5.webp'],
    ),
  },
  {
    title: 'The Den',
    location: 'Palm Jumeirah, Dubai',
    img: `${CDN}6a778aab1f6681ee558e6866_the-den-13.webp`,
    fallback: '/prj/HOME_8_PZE-1.jpg',
    srcset: imgs(
      [500, '6a778aab1f6681ee558e6866_the-den-13-p-500.webp'],
      [800, '6a778aab1f6681ee558e6866_the-den-13-p-800.webp'],
      [1080, '6a778aab1f6681ee558e6866_the-den-13-p-1080.webp'],
      [1600, '6a778aab1f6681ee558e6866_the-den-13-p-1600.webp'],
      [1920, '6a778aab1f6681ee558e6866_the-den-13.webp'],
    ),
  },
  {
    title: 'Project G',
    location: 'Jubail Island, Abu Dhabi',
    comingSoon: true,
    img: `${CDN}69f7d29f3fc5f681b08f23eb_img22%201.webp`,
    fallback: '/mission/project-s-9.webp',
    srcset: imgs(
      [500, '69f7d29f3fc5f681b08f23eb_img22%201-p-500.webp'],
      [800, '69f7d29f3fc5f681b08f23eb_img22%201-p-800.webp'],
      [1080, '69f7d29f3fc5f681b08f23eb_img22%201-p-1080.webp'],
      [1600, '69f7d29f3fc5f681b08f23eb_img22%201-p-1600.webp'],
      [1920, '69f7d29f3fc5f681b08f23eb_img22%201.webp'],
    ),
  },
]

const STATEMENT = {
  title: 'Every Lenval development begins and ends with the highest standards of integrity',
  paragraph:
    'Integrity is the foundation of every decision we make. From identifying opportunities and selecting partners to managing construction and delivering completed projects, we are guided by transparency and accountability.',
  cta: 'Let\u2019s talk',
}

const MENU_LINKS = [
  { label: 'Home', target: 'home' },
  { label: 'About us', target: 'about' },
  { label: 'Projects', target: 'projects' },
  { label: 'Contact', target: 'contact' },
]

const uaeNow = () => {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Dubai',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date())
  } catch {
    return '00:00'
  }
}

const splitText = (el) => {
  if (!el._lpSplit) {
    el._lpSplit = new SplitText(el, {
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
  return el._lpSplit
}

export default function MobileProjectsPage({ go }) {
  const rootRef = useRef(null)
  const headerRef = useRef(null)
  const menuBtnRef = useRef(null)
  const panelRef = useRef(null)
  const canvasRef = useRef(null)
  const [open, setOpen] = useState(false)
  const openRef = useRef(false)
  const closingRef = useRef(false)
  const [time, setTime] = useState(uaeNow)

  useEffect(() => {
    let timer
    let iv
    let alive = true
    const tick = () => {
      if (alive) setTime(uaeNow())
    }
    const toNextMinute = () => (60 - new Date().getSeconds()) * 1000 - new Date().getMilliseconds()
    timer = setTimeout(() => {
      tick()
      iv = setInterval(tick, 10000)
    }, toNextMinute())
    return () => {
      alive = false
      clearTimeout(timer)
      clearInterval(iv)
    }
  }, [])

  const openMenu = useCallback(() => {
    if (openRef.current) return
    document.documentElement.style.overflow = 'hidden'
    document.body.style.overflow = 'hidden'
    window.__lenis?.stop?.()
    openRef.current = true
    setOpen(true)
  }, [])

  const closeMenu = useCallback((restoreFocus = true) => {
    if (closingRef.current || !openRef.current) return
    closingRef.current = true
    const panel = panelRef.current
    const items = panel ? panel.querySelectorAll('.lp-menu-link, .lp-menu-divider') : []
    const lines = panel ? panel.querySelectorAll('.lp-menu-mask > span') : []
    gsap.killTweensOf(panel)
    gsap.killTweensOf(items)
    gsap.killTweensOf(lines)
    gsap.to(panel, { opacity: 0, duration: 0.4, ease: 'power2.in' })
    gsap.to(items, { y: '1rem', opacity: 0, duration: 0.35, ease: 'power2.in' })
    gsap.to(lines, { yPercent: 100, duration: 0.35, ease: 'power2.in', onComplete: () => {
      document.documentElement.style.overflow = ''
      document.body.style.overflow = ''
      window.__lenis?.start?.()
      openRef.current = false
      closingRef.current = false
      setOpen(false)
      if (restoreFocus) menuBtnRef.current?.focus?.()
    } })
  }, [])

  useEffect(() => {
    if (!open) return
    const panel = panelRef.current
    if (!panel) return
    const items = panel.querySelectorAll('.lp-menu-link, .lp-menu-divider')
    const lines = panel.querySelectorAll('.lp-menu-mask > span')
    gsap.fromTo(panel, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'power2.out' })
    gsap.fromTo(items, { y: '1rem', autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6, ease: 'power3.out', stagger: 0.06 })
    gsap.fromTo(lines, { yPercent: 100 }, { yPercent: 0, duration: 0.5, ease: 'power3.out', stagger: 0.05, delay: 0.3 })
    const first = panel.querySelector('.lp-menu-link')
    first?.focus?.()
    const focusables = () => [menuBtnRef.current, ...panel.querySelectorAll('.lp-menu-link')].filter(Boolean)
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        closeMenu()
        return
      }
      if (e.key !== 'Tab') return
      const list = focusables()
      if (!list.length) return
      const first = list[0]
      const last = list[list.length - 1]
      const active = document.activeElement
      if (e.shiftKey) {
        if (active === first || !list.includes(active)) {
          e.preventDefault()
          last.focus()
        }
      } else if (active === last || !list.includes(active)) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      gsap.killTweensOf(panel)
      gsap.killTweensOf(items)
      gsap.killTweensOf(lines)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, closeMenu])

  const navTo = useCallback((target) => {
    closeMenu(false)
    requestAnimationFrame(() => {
      if (typeof go === 'function') go(target)
      else window.location.hash = target === 'home' ? '' : `#/${target}`
    })
  }, [closeMenu, go])

  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    const ctx = gsap.context(() => {
      if (!reduced) {
        root.querySelectorAll('[data-lp-reveal]').forEach((el) => {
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
                start: 'top 92%',
                end: 'top 38%',
                scrub: true,
              },
            })
          } catch { /* keep visible if split fails */ }
        })

        root.querySelectorAll('[data-lp-fadeup]').forEach((el) => {
          gsap.fromTo(
            el,
            { autoAlpha: 0, y: 10 },
            {
              autoAlpha: 1,
              y: 0,
              ease: 'none',
              scrollTrigger: {
                trigger: el,
                start: 'top 97%',
                end: 'top 72%',
                scrub: true,
              },
            },
          )
        })

        const parallax = root.querySelector('[data-lp-parallax]')
        const statementRoot = root.querySelector('.lenval-projects-statement')
        if (parallax && statementRoot) {
          gsap.fromTo(
            parallax,
            { yPercent: -16 },
            {
              yPercent: 12,
              ease: 'none',
              scrollTrigger: {
                trigger: statementRoot,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true,
              },
            },
          )
        }

        const header = headerRef.current
        if (header) {
          let lastY = window.scrollY
          let dir = 0
          const applyDir = () => {
            const y = window.scrollY
            const d = y > lastY ? 1 : y < lastY ? -1 : 0
            lastY = y
            if (d && d !== dir) {
              dir = d
              gsap.to(header, {
                yPercent: d === 1 ? -205 : 0,
                duration: 0.55,
                ease: 'power3.out',
                overwrite: 'auto',
              })
            }
          }
          const lenis = window.__lenis
          if (lenis?.on) {
            lenis.on('scroll', applyDir)
            return () => lenis.off('scroll', applyDir)
          }
          window.addEventListener('scroll', applyDir, { passive: true })
          return () => window.removeEventListener('scroll', applyDir)
        }
      }
    }, root)

    return () => ctx.revert()
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || typeof window === 'undefined') return
    const ctx2d = canvas.getContext('2d')
    if (!ctx2d) return
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduced) return

    let w = 0
    let h = 0
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const resize = () => {
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const dots = []
    let raf
    const pointer = (e) => {
      const x = e.clientX
      const y = e.clientY
      for (let i = 0; i < 2; i += 1) {
        dots.push({
          x: x + (Math.random() - 0.5) * 26,
          y: y + (Math.random() - 0.5) * 26,
          r: 3 + Math.random() * 7,
          v: 0.045 + Math.random() * 0.05,
        })
      }
      if (dots.length > 60) dots.splice(0, dots.length - 60)
    }
    const tick = () => {
      ctx2d.clearRect(0, 0, w, h)
      for (let i = dots.length - 1; i >= 0; i -= 1) {
        const d = dots[i]
        d.v -= 0.002
        d.r += 0.08
        if (d.v <= 0) {
          dots.splice(i, 1)
          continue
        }
        ctx2d.beginPath()
        ctx2d.arc(d.x, d.y, d.r, 0, Math.PI * 2)
        ctx2d.fillStyle = `rgba(249, 244, 238, ${Math.max(d.v, 0)})`
        ctx2d.fill()
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    window.addEventListener('pointermove', pointer, { passive: true })
    window.addEventListener('pointerdown', pointer, { passive: true })

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', pointer)
      window.removeEventListener('pointerdown', pointer)
    }
  }, [])

  const year = new Date().getFullYear()

  return (
    <div className="lenval-projects-page" ref={rootRef}>
      <canvas ref={canvasRef} className="lp-fluid-cur" aria-hidden="true" />

      <header ref={headerRef} className="lp-header" data-lp-header>
        <button
          ref={menuBtnRef}
          type="button"
          className={`lp-menu${open ? ' is-open' : ''}`}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          aria-controls="lp-menu-panel"
          onClick={open ? closeMenu : openMenu}
        >
          <svg className="lp-menu-dots" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <circle cx="7" cy="12" r="2" fill="currentColor" />
            <circle cx="17" cy="12" r="2" fill="currentColor" />
          </svg>
          <span className="lp-menu-labels">
            <span className="lp-menu-label is-a">MENU</span>
            <span className="lp-menu-label is-b">CLOSE</span>
          </span>
        </button>

        <a className="lp-logo" href="#/" onClick={(e) => { e.preventDefault(); navTo('home') }}>
          LENVAL
        </a>

        <div className="lp-clock">
          <span className="lp-clock-time">{time}</span>
          <span className="lp-clock-uae">UAE</span>
        </div>
      </header>

      <div id="lp-menu-panel" ref={panelRef} className={`lp-menu-panel${open ? ' is-open' : ''}`} role="dialog" aria-modal="true" aria-label="Menu">
        <nav className="lp-menu-nav">
          {MENU_LINKS.map((link, i) => (
            <div key={link.label} className="lp-menu-item">
              <a
                className="lp-menu-link"
                href={link.target === 'home' ? '#/' : `#/${link.target}`}
                aria-current={link.target === 'projects' ? 'page' : undefined}
                onClick={(e) => { e.preventDefault(); navTo(link.target) }}
              >
                {link.label}
              </a>
              {i < MENU_LINKS.length - 1 && <span className="lp-menu-divider" aria-hidden="true" />}
            </div>
          ))}
        </nav>
        <div className="lp-menu-footer">
          <div className="lp-menu-mask"><span>©{year}.</span></div>
          <div className="lp-menu-mask"><span>LENVAL GROUP.</span></div>
          <div className="lp-menu-mask"><span>ALL RIGHTS RESERVED</span></div>
        </div>
      </div>

      <main className="lp-transition-container">
        <section className="lp-hero" data-lp-theme="light" aria-label="Projects">
          <div className="lp-hero-shadow" aria-hidden="true">
            <video className="lp-hero-shadow-video" muted loop playsInline preload="auto" poster={SHADOW_POSTER}>
              <source src={SHADOW_WEBM} type="video/webm" />
              <source src="/videos/shadow_leaves.webm" type="video/webm" />
            </video>
          </div>
          <div className="lp-hero-inner">
            <div className="lp-hero-title">
              <h1 tabIndex={-1} className="lp-h2 lp-hero-h1" data-lp-reveal>
                Spaces Defined by Uncompromising Detail
              </h1>
            </div>
            <div className="lp-hero-sub">
              <p className="lp-l1 lp-l1-med lp-hero-sub-text" data-lp-reveal>
                Boutique developments built with intention and designed to endure
              </p>
            </div>
            <div className="lp-hero-lead">
              <h2 className="lp-h3 lp-hero-lead-text" data-lp-reveal>
                A Waterfront Residence Defined by Privacy.
              </h2>
            </div>
          </div>
        </section>

        <section className="lp-showcase" data-lp-theme="dark" aria-label="Projects list">
          {PROJECTS.map((p) => (
            <article className="lp-card" key={p.title}>
              <div className="lp-card-img">
                <div className="lp-img-w">
                  <img
                    className="lp-img-p-s"
                    src={p.img}
                    srcSet={p.srcset.map((s) => `${s.src} ${s.w}w`).join(', ')}
                    sizes="100vw"
                    alt=""
                    loading={p.comingSoon ? 'lazy' : 'eager'}
                    onError={(e) => {
                      if (e.currentTarget.src !== p.fallback) e.currentTarget.src = p.fallback
                    }}
                  />
                  <div className="lp-card-grad" aria-hidden="true" />
                </div>
              </div>
              <div className="lp-card-info">
                <div className="lp-card-info-inner">
                  <div className="lp-card-loc" data-lp-reveal>
                    <span className="lp-l1">{p.location}</span>
                  </div>
                  {p.comingSoon && (
                    <div className="lp-card-loc" data-lp-reveal>
                      <span className="lp-l1 lp-card-status">Coming soon</span>
                    </div>
                  )}
                  <h3 className="lp-h2 lp-card-title" data-lp-reveal>{p.title}</h3>
                </div>
              </div>
            </article>
          ))}
        </section>

        <section className="lp-statement" data-lp-theme="dark" aria-label="Integrity statement">
          <div className="lp-statement-bg" aria-hidden="true">
            <div className="lp-img-w lp-img-w-full">
              <img
                className="lp-img-p-s lp-statement-img"
                data-lp-parallax
                src={`${CDN_BRAND}6a6f537ab0c3a22e9f1ca055_project-j-8.webp`}
                alt=""
                loading="lazy"
                onError={(e) => {
                  if (e.currentTarget.src !== '/mission/project-s-9.webp') e.currentTarget.src = '/mission/project-s-9.webp'
                }}
              />
            </div>
            <div className="lp-statement-line" aria-hidden="true" />
          </div>
          <div className="lp-statement-inner">
            <div className="lp-statement-spacer-top" />
            <div className="lp-statement-title">
              <h2 className="lp-h1 lp-statement-h1" data-lp-reveal>
                {STATEMENT.title}
              </h2>
            </div>
            <div className="lp-statement-spacer-mid" />
            <div className="lp-statement-desc">
              <p className="lp-p1 lp-statement-p" data-lp-reveal>
                {STATEMENT.paragraph}
              </p>
            </div>
            <div className="lp-statement-spacer-btn" />
            <div className="lp-statement-btn" data-lp-fadeup>
              <button type="button" className="lp-btn" onClick={() => navTo('contact')}>
                <span className="lp-l1 lp-btn-label">{STATEMENT.cta}</span>
                <span className="lp-btn-ico" aria-hidden="true">
                  <svg viewBox="0 0 12 12" width="12" height="12">
                    <path d="M1 1h10v10" fill="none" stroke="currentColor" strokeWidth="1.2" />
                    <path d="M1 11 11 1" stroke="currentColor" strokeWidth="1.2" />
                  </svg>
                </span>
                <span className="lp-btn-line" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        <SiteFooter />
      </main>
    </div>
  )
}
