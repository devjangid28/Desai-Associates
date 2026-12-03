import { Component, useCallback, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import Preloader from './components/Preloader.jsx'
import BrandLogo from './components/BrandLogo.jsx'
import HeroVideo from './components/HeroVideo.jsx'
import AboutSection from './components/AboutSection.jsx'
import AboutHero from './components/AboutHero.jsx'
import AboutValues from './components/AboutValues.jsx'
import WhatWeDo from './components/WhatWeDo.jsx'
import Partnership from './components/Partnership.jsx'
import {
  currentRoute,
  eatHashGuard,
  isTransitionBusy,
  navigateToRoute,
  runPageTransition,
  scrollToSelector,
  scrollToTop,
  suppressNextHashChange,
} from './lib/navigation.js'
import MissionSection from './components/MissionSection.jsx'
import WalkthroughSection from './components/WalkthroughSection.jsx'
import MobileBetweenSection from './components/MobileBetweenSection.jsx'
import MobileTermsSection from './components/MobileTermsSection.jsx'
import MobileProjectsSection from './components/MobileProjectsSection.jsx'
import ScrollSection from './components/ScrollSection.jsx'
import InteriorsSection from './components/InteriorsSection.jsx'
import CollectionSection from './components/CollectionSection.jsx'
import ContactSection from './components/ContactSection.jsx'
import SiteFooter from './components/SiteFooter.jsx'
import DebugOverlay from './lib/debugOverlay.jsx'
import './App.css'

class SectionBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, info) {
    console.error('[SectionBoundary] scroll section failed', error, info)
  }

  render() {
    if (this.state.hasError) {
      const debug = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('debug')
      if (debug) {
        return (
          <div style={{ padding: '2rem', fontFamily: 'monospace', fontSize: 12, color: '#b00020' }}>
            <strong>ScrollSection crashed</strong>
            <pre>{String(this.state.error && this.state.error.stack ? this.state.error.stack : this.state.error)}</pre>
          </div>
        )
      }
      return null
    }
    return this.props.children
  }
}

const readVisited = () => {
  try {
    return Boolean(sessionStorage.getItem('hasVisited'))
  } catch {
    return false
  }
}

const DESKTOP_MQ = '(min-width: 768px)'

const desktopMatches = () =>
  typeof window !== 'undefined' && !!window.matchMedia?.(DESKTOP_MQ)?.matches

export default function App() {
  const pageRef = useRef(null)
  const lenisRef = useRef(null)
  const [loaded, setLoaded] = useState(false)
  const [short] = useState(readVisited)
  const debug = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('debug')
  const noSection = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('nosection')
  const [route, setRoute] = useState(() => currentRoute())
  const routeRef = useRef(route)
  routeRef.current = route
  const [desktop, setDesktop] = useState(desktopMatches)
  const showAbout = desktop && route === 'about'

  const onRouteEntered = useCallback((r) => {
    document.title = r === 'about' ? 'About us | Desai Associates' : 'Desai Associates'
    const heading = document.getElementById(r === 'about' ? 'ab-title' : 'home-title')
    heading?.focus?.()
  }, [])

  useEffect(() => {
    if (typeof history !== 'undefined' && 'scrollRestoration' in history) {
      history.scrollRestoration = 'manual'
    }
    const mq = window.matchMedia(DESKTOP_MQ)
    const onChange = (e) => setDesktop(e.matches)
    setDesktop(mq.matches)
    mq.addEventListener?.('change', onChange)
    return () => mq.removeEventListener?.('change', onChange)
  }, [])

  useEffect(() => {
    const onHash = () => {
      if (eatHashGuard()) return
      const next = currentRoute()
      if (next === routeRef.current) return
      runPageTransition(
        () => {
          window.scrollTo(0, 0)
          const lenis = window.__lenis
          if (lenis?.scrollTo) lenis.scrollTo(0, { immediate: true, force: true })
          flushSync(() => setRoute(next))
        },
        { after: () => onRouteEntered(next) },
      )
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [onRouteEntered])

  const go = useCallback((r) => {
    if (isTransitionBusy()) return
    if (r === routeRef.current) {
      scrollToTop()
      return
    }
    runPageTransition(
      () => {
        window.scrollTo(0, 0)
        const lenis = window.__lenis
        if (lenis?.scrollTo) lenis.scrollTo(0, { immediate: true, force: true })
        suppressNextHashChange()
        flushSync(() => setRoute(r))
        const targetHash = r === 'about' ? '#/about' : ''
        if (window.location.hash !== targetHash) window.location.hash = targetHash
      },
      { after: () => onRouteEntered(r) },
    )
  }, [onRouteEntered])

  const handleAboutNav = useCallback((e) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault()
    if (isTransitionBusy()) return
    if (!desktop || !window.matchMedia?.(DESKTOP_MQ)?.matches) {
      runPageTransition(null, { after: () => scrollToSelector('#about') })
      return
    }
    go('about')
  }, [desktop, go])

  const handleHomeNav = useCallback(() => {
    if (isTransitionBusy()) return
    if (routeRef.current === 'about') {
      navigateToRoute('home')
    } else {
      scrollToTop()
    }
  }, [])

  useEffect(() => {
    const lenis = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
      wheelMultiplier: 0.8,
      syncTouch: false,
      touchMultiplier: 1,
      allowNestedScroll: true,
    })
    lenis.stop()
    lenisRef.current = lenis
    window.__lenis = lenis
    lenis.on('scroll', ScrollTrigger.update)

    let rafId
    const raf = (time) => {
      lenis.raf(time)
      rafId = requestAnimationFrame(raf)
    }
    rafId = requestAnimationFrame(raf)

    return () => {
      cancelAnimationFrame(rafId)
      if (window.__lenis === lenis) delete window.__lenis
      lenis.destroy()
    }
  }, [])

  const handleComplete = useCallback(() => {
    try {
      sessionStorage.setItem('hasVisited', 'true')
    } catch {
      /* private mode */
    }
    setLoaded(true)
  }, [])

  useEffect(() => {
    if (loaded) lenisRef.current?.start()
  }, [loaded])

  useEffect(() => {
    if (!loaded) return
    const t = setTimeout(() => ScrollTrigger.refresh(), 100)
    return () => clearTimeout(t)
  }, [loaded])

  useEffect(() => {
    if (!loaded) return
    document.title = routeRef.current === 'about' ? 'About us | Desai Associates' : 'Desai Associates'
  }, [loaded])

  useEffect(() => {
    if (loaded && route === 'about' && showAbout) {
      requestAnimationFrame(() => document.getElementById('ab-title')?.focus())
    }
  }, [loaded, route, showAbout])

  useEffect(() => {
    const bg = showAbout ? '#b9b5af' : ''
    document.documentElement.style.backgroundColor = bg
    document.body.style.backgroundColor = bg
    return () => {
      document.documentElement.style.backgroundColor = ''
      document.body.style.backgroundColor = ''
    }
  }, [showAbout])

  useEffect(() => {
    if (!showAbout) return
    const t = setTimeout(() => {
      try {
        const center = document.elementsFromPoint(window.innerWidth / 2, window.innerHeight / 2).slice(0, 4)
        const bgs = center.map((e) => getComputedStyle(e).backgroundColor)
        const dark = bgs.includes('rgb(33, 26, 25)') || bgs.includes('#211a19')
        const ab = document.querySelector('.ab-hero')
        if (dark && ab && ab.getBoundingClientRect().height > 0) {
          console.error('[About] centre still dark 2s after route change', {
            bgs,
            els: center.map((e) => e.className || e.tagName),
          })
        }
      } catch { /* noop */ }
    }, 2000)
    return () => clearTimeout(t)
  }, [showAbout])

  return (
    <>
      {debug && <DebugOverlay />}

      <Preloader
        logo={<BrandLogo />}
        pageRef={pageRef}
        short={short}
        skip={route === 'about'}
        onComplete={handleComplete}
        label="Desai Associates"
        image="/images/project-j-3.webp"
        shadowVideo="/videos/shadow_leaves.webm"
      />

      <div className={`page${showAbout ? ' page-freeze' : ''}`} ref={pageRef} aria-hidden={!loaded}>
        <header className={`demo-header${showAbout ? ' theme-light' : ''}`}>
          <div
            className="demo-header__logo"
            role="link"
            tabIndex={0}
            aria-label="Desai Associates — home"
            onClick={handleHomeNav}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                handleHomeNav()
              }
            }}
          >
            <BrandLogo />
          </div>
          <nav className="demo-header__nav">
            <button
              type="button"
              className="demo-header__link"
              aria-current={showAbout ? 'page' : undefined}
              onClick={handleAboutNav}
            >
              About us
            </button>
            <span>Projects</span>
            <span>Contact</span>
          </nav>
        </header>

        <div id="app-home" className="page-home" hidden={showAbout}>
          <section className="demo-hero">
            <HeroVideo ready={loaded} />
          </section>

          <AboutSection />
          <MissionSection />
          <WalkthroughSection />
          <MobileBetweenSection />
          <MobileTermsSection />
          <MobileProjectsSection />
          <section id="next-section" className="next-section" aria-label="Next section" />
          {!noSection && (
            <SectionBoundary>
              <ScrollSection />
            </SectionBoundary>
          )}
          <InteriorsSection />
          <SectionBoundary>
            <CollectionSection />
          </SectionBoundary>
          <SectionBoundary>
            <ContactSection />
          </SectionBoundary>
          <SectionBoundary>
            <SiteFooter />
          </SectionBoundary>
        </div>

        <div id="app-about" className="page-about" hidden={!showAbout}>
          <SectionBoundary>
            <AboutHero />
          </SectionBoundary>
          <SectionBoundary>
            <AboutValues />
          </SectionBoundary>
          <SectionBoundary>
            <WhatWeDo />
          </SectionBoundary>
          <SectionBoundary>
            <Partnership />
          </SectionBoundary>
          <SectionBoundary>
            <SiteFooter />
          </SectionBoundary>
        </div>
      </div>
    </>
  )
}
