import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import gsap from 'gsap'
import './MobileHeader.css'

const MQ = '(max-width: 767px)'

const LINKS = [
  { label: 'Home', target: 'top' },
  { label: 'About us', target: '#about' },
  { label: 'Projects', target: '.prj-section' },
  { label: 'Contact', target: '#contact' },
]

const istNow = () => {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date())
  } catch {
    return '00:00'
  }
}

const pickTone = (open) => {
  if (open) return 'light'
  const x = window.innerWidth / 2
  const y = Math.min(28, window.innerHeight - 1)
  const els = document.elementsFromPoint(x, y)
  for (const el of els) {
    if (el.closest('.mh-header, .demo-header')) continue
    const bg = getComputedStyle(el).backgroundColor
    const m = bg && bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/)
    if (!m) continue
    const lum = (0.2126 * +m[1] + 0.7152 * +m[2] + 0.0722 * +m[3]) / 255
    return lum > 0.55 ? 'dark' : 'light'
  }
  return 'light'
}

export default function MobileHeader() {
  const [mobile, setMobile] = useState(() => typeof window !== 'undefined' && window.matchMedia(MQ).matches)
  const [open, setOpen] = useState(false)
  const [tone, setTone] = useState('light')
  const [time, setTime] = useState(istNow)
  const menuBtnRef = useRef(null)
  const panelRef = useRef(null)
  const openRef = useRef(false)
  openRef.current = open
  const closingRef = useRef(false)

  useEffect(() => {
    const mq = window.matchMedia(MQ)
    const onChange = (e) => {
      setMobile(e.matches)
      if (!e.matches && openRef.current && !closingRef.current) {
        closingRef.current = true
        const panel = panelRef.current
        const items = panel ? panel.querySelectorAll('.mh-link, .mh-divider') : []
        const lines = panel ? panel.querySelectorAll('.mh-mask > span') : []
        gsap.killTweensOf(panel)
        gsap.killTweensOf(items)
        gsap.killTweensOf(lines)
        gsap.set(panel, { opacity: 0 })
        gsap.set(items, { y: '1rem', opacity: 0 })
        gsap.set(lines, { yPercent: 100 })
        document.documentElement.style.overflow = ''
        document.body.style.overflow = ''
        window.__lenis?.start?.()
        setOpen(false)
        closingRef.current = false
      }
    }
    mq.addEventListener?.('change', onChange)
    return () => mq.removeEventListener?.('change', onChange)
  }, [])

  useEffect(() => {
    if (!mobile) return
    let alive = true
    let timer
    let iv
    const tick = () => {
      if (alive) setTime(istNow())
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
  }, [mobile])

  const refreshTone = useCallback(() => setTone(pickTone(openRef.current)), [])

  useEffect(() => {
    if (!mobile) return
    let raf
    const onScroll = () => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        refreshTone()
      })
    }
    refreshTone()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [mobile, refreshTone])

  useEffect(() => {
    if (mobile) refreshTone()
  }, [open, mobile, refreshTone])

  useEffect(() => {
    if (!open || !mobile) return
    const panel = panelRef.current
    if (!panel) return
    const items = panel.querySelectorAll('.mh-link, .mh-divider')
    const lines = panel.querySelectorAll('.mh-mask > span')
    gsap.fromTo(panel, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'power2.out' })
    gsap.fromTo(items, { y: '1rem', autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6, ease: 'power3.out', stagger: 0.06 })
    gsap.fromTo(lines, { yPercent: 100 }, { yPercent: 0, duration: 0.5, ease: 'power3.out', stagger: 0.05, delay: 0.3 })
    const first = panel.querySelector('.mh-link')
    first?.focus?.()
    return () => {
      gsap.killTweensOf(panel)
      gsap.killTweensOf(items)
      gsap.killTweensOf(lines)
    }
  }, [open, mobile])

  const unlock = useCallback(() => {
    document.documentElement.style.overflow = ''
    document.body.style.overflow = ''
    window.__lenis?.start?.()
  }, [])

  const closeMenu = useCallback((restoreFocus = true) => {
    if (closingRef.current) return
    closingRef.current = true
    const panel = panelRef.current
    const items = panel ? panel.querySelectorAll('.mh-link, .mh-divider') : []
    const lines = panel ? panel.querySelectorAll('.mh-mask > span') : []
    gsap.killTweensOf(panel)
    gsap.killTweensOf(items)
    gsap.killTweensOf(lines)
    gsap.to(panel, { opacity: 0, duration: 0.4, ease: 'power2.in' })
    gsap.to(items, { y: '1rem', opacity: 0, duration: 0.35, ease: 'power2.in' })
    gsap.to(lines, { yPercent: 100, duration: 0.35, ease: 'power2.in', onComplete: () => {
      unlock()
      setOpen(false)
      closingRef.current = false
      if (restoreFocus) menuBtnRef.current?.focus?.()
    } })
  }, [unlock])

  const openMenu = useCallback(() => {
    if (openRef.current) return
    document.documentElement.style.overflow = 'hidden'
    document.body.style.overflow = 'hidden'
    window.__lenis?.stop?.()
    setOpen(true)
  }, [])

  useEffect(() => {
    if (!open || !mobile) return
    const focusables = () => {
      const list = [menuBtnRef.current, ...panelRef.current.querySelectorAll('.mh-link')].filter(Boolean)
      return list
    }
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
    return () => document.removeEventListener('keydown', onKey)
  }, [open, mobile, closeMenu])

  const go = useCallback((target) => {
    const lenis = window.__lenis
    if (target === 'top') {
      if (lenis?.scrollTo) lenis.scrollTo(0, { immediate: true, force: true })
      else window.scrollTo(0, 0)
      return
    }
    const el = document.querySelector(target)
    if (!el) return
    if (lenis?.scrollTo) lenis.scrollTo(el, { immediate: true, force: true })
    else {
      const top = el.getBoundingClientRect().top + window.scrollY
      window.scrollTo(0, top)
    }
  }, [])

  const onLink = useCallback((e, target) => {
    e.preventDefault()
    closeMenu(false)
    requestAnimationFrame(() => go(target))
  }, [closeMenu, go])

  if (!mobile) return null

  const color = tone === 'light' ? '#ffffff' : '#211a19'
  const year = new Date().getFullYear()

  return createPortal(
    <>
      <header className={`mh-header${open ? ' is-open' : ''}`} style={{ color }}>
        <button
          ref={menuBtnRef}
          type="button"
          className={`mh-menu${open ? ' is-open' : ''}`}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          aria-controls="mh-menu-panel"
          onClick={open ? closeMenu : openMenu}
        >
          <svg className="mh-dots" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
            <circle cx="7" cy="12" r="2" fill="currentColor" />
            <circle cx="17" cy="12" r="2" fill="currentColor" />
          </svg>
          <span className="mh-menu-labels">
            <span className="mh-menu-label is-a">MENU</span>
            <span className="mh-menu-label is-b">CLOSE</span>
          </span>
        </button>

        <a className="mh-logo" href="#/" onClick={(e) => { e.preventDefault(); go('top') }}>
          DESAI ASSOCIATES
        </a>

        <div className="mh-clock">{time} IST</div>
      </header>

      <div id="mh-menu-panel" ref={panelRef} className={`mh-menu-panel${open ? ' is-open' : ''}`} role="dialog" aria-modal="true" aria-label="Menu">
        <nav className="mh-nav">
          {LINKS.map((link, i) => (
            <Fragment key={link.label}>
              <a
                className="mh-link"
                href={link.target === 'top' ? '#/' : link.target}
                aria-current={i === 0 ? 'page' : undefined}
                onClick={(e) => onLink(e, link.target)}
              >
                {link.label}
              </a>
              {i < LINKS.length - 1 && <span className="mh-divider" aria-hidden="true" />}
            </Fragment>
          ))}
        </nav>
        <div className="mh-footer">
          <div className="mh-mask"><span>©{year}.</span></div>
          <div className="mh-mask"><span>DESAI ASSOCIATES.</span></div>
          <div className="mh-mask"><span>ALL RIGHTS RESERVED</span></div>
        </div>
      </div>
    </>,
    document.body,
  )
}
