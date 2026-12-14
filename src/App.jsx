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
import IntegritySection from './components/IntegritySection.jsx'
import CtaSection from './components/CtaSection.jsx'
import ProjectsHero from './components/ProjectsHero.jsx'
import ProjectsList from './components/ProjectsList.jsx'
import ProjectsCta from './components/ProjectsCta.jsx'
import ContactPage from './components/ContactPage.jsx'
import MobileContactPage from './components/MobileContactPage.jsx'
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
import MobileProjectsPage from './components/MobileProjectsPage.jsx'
import ScrollSection from './components/ScrollSection.jsx'
import InteriorsSection from './components/InteriorsSection.jsx'
import CollectionSection from './components/CollectionSection.jsx'
import ContactSection from './components/ContactSection.jsx'
import SiteFooter from './components/SiteFooter.jsx'
import MobileHeader from './components/MobileHeader.jsx'
import MobileAboutHero from './components/MobileAboutHero.jsx'
import MobileWhatWeDo from './components/MobileWhatWeDo.jsx'
import MobilePartnership from './components/MobilePartnership.jsx'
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
  const [short, setShort] = useState(readVisited)
  const debug = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('debug')
  const noSection = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('nosection')
  const [route, setRoute] = useState(() => currentRoute())
  const routeRef = useRef(route)
  routeRef.current = route
  const [desktop, setDesktop] = useState(desktopMatches)
  const mobile = !desktop
  const showAbout = route === 'about'
  const showProjects = desktop && route === 'projects'
  const showContact = desktop && route === 'contact'
  const showProjectsMobile = !desktop && route === 'projects'
  const showContactMobile = !desktop && route === 'contact'
  const showProjectsAny = showProjects || showProjectsMobile
  const showContactAny = showContact || showContactMobile

  const onRouteEntered = useCallback((r) => {
    const titles = {
      home: 'Desai Associates',
      about: 'About us | Desai Associates',
      projects: 'Projects | Desai Associates',
      contact: 'Contact | Desai Associates',
    }
    document.title = titles[r] || titles.home
    const abId = r === 'about' && window.matchMedia?.('(max-width: 767px)')?.matches ? 'ab-title-mobile' : 'ab-title'
    const heading = document.getElementById(r === 'about' ? abId : r === 'projects' ? 'pr-title' : r === 'contact' ? 'ct-title' : 'home-title')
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
        next,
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
      r,
      () => {
        window.scrollTo(0, 0)
        const lenis = window.__lenis
        if (lenis?.scrollTo) lenis.scrollTo(0, { immediate: true, force: true })
        suppressNextHashChange()
        flushSync(() => setRoute(r))
        const targetHash = r === 'home' ? '' : `#/${r}`
        if (window.location.hash !== targetHash) window.location.hash = targetHash
      },
      { after: () => onRouteEntered(r) },
    )
  }, [onRouteEntered])

  const handleAboutNav = useCallback((e) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault()
    if (isTransitionBusy()) return
    go('about')
  }, [go])

  const mobileGoSection = useCallback((sel) => {
    const leavingAbout = routeRef.current === 'about'
    runPageTransition(
      'home',
      () => {
        if (leavingAbout) {
          suppressNextHashChange()
          flushSync(() => setRoute('home'))
          if (window.location.hash !== '') window.location.hash = ''
        }
        requestAnimationFrame(() => {
          const el = document.querySelector(sel)
          if (!el) return
          const lenis = window.__lenis
          if (lenis?.scrollTo) lenis.scrollTo(el, { immediate: true, force: true })
          else {
            const top = el.getBoundingClientRect().top + window.scrollY
            window.scrollTo(0, top)
          }
        })
      },
      { after: () => onRouteEntered('home') },
    )
  }, [onRouteEntered])

  const handleProjectsNav = useCallback((e) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault()
    if (isTransitionBusy()) return
    if (!desktop) {
      go('projects')
      return
    }
    go('projects')
  }, [desktop, go])

  const handleContactNav = useCallback((e) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault()
    if (isTransitionBusy()) return
    if (!desktop) {
      go('contact')
      return
    }
    go('contact')
  }, [desktop, go])

  const handleHomeNav = useCallback(() => {
    if (isTransitionBusy()) return
    if (routeRef.current === 'about' || routeRef.current === 'projects' || routeRef.current === 'contact') {
      navigateToRoute('home')
    } else {
      scrollToTop()
    }
  }, [])

  const handleMobileMenuNav = useCallback((target) => {
    if (isTransitionBusy()) return
    if (target === '#about') {
      if (routeRef.current === 'about') return
      go('about')
      return
    }
    if (target === '#/projects') {
      if (routeRef.current === 'projects') return
      go('projects')
      return
    }
    if (target === '#/contact') {
      if (routeRef.current === 'contact') return
      go('contact')
      return
    }
    if (target === '.prj-section') {
      mobileGoSection('.prj-section')
      return
    }
    if (target === '#contact') {
      mobileGoSection('#contact')
      return
    }
    if (routeRef.current !== 'home') {
      go('home')
      return
    }
    if (window.scrollY > 0) scrollToTop()
  }, [go, mobileGoSection])

  useEffect(() => {
    if (desktop) return
    const onClickCapture = (e) => {
      const link = e.target.closest?.('.mh-link, .mh-logo')
      if (!link) return
      e.preventDefault()
      e.stopPropagation()
      const btn = document.querySelector('.mh-menu')
      if (btn && btn.classList.contains('is-open')) btn.click()
      const href = link.getAttribute('href')
      handleMobileMenuNav(href === '#/' ? 'top' : href)
    }
    document.addEventListener('click', onClickCapture, true)
    return () => document.removeEventListener('click', onClickCapture, true)
  }, [desktop, handleMobileMenuNav])

  useEffect(() => {
    if (desktop) return
    document.querySelectorAll('.mh-link').forEach((a) => {
      const h = a.getAttribute('href')
      const cur =
        h === '#about' ? route === 'about' : h === '#/' ? route === 'home' : h === '#/projects' ? route === 'projects' : h === '#/contact' ? route === 'contact' : false
      if (cur) a.setAttribute('aria-current', 'page')
      else a.removeAttribute('aria-current')
    })
  }, [desktop, route])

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
    setShort(true)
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
    const r = routeRef.current
    const titles = {
      home: 'Desai Associates',
      about: 'About us | Desai Associates',
      projects: 'Projects | Desai Associates',
      contact: 'Contact | Desai Associates',
    }
    document.title = titles[r] || titles.home
  }, [loaded])

  useEffect(() => {
    if (loaded && route === 'about' && showAbout) {
      const abId = window.matchMedia?.('(max-width: 767px)')?.matches ? 'ab-title-mobile' : 'ab-title'
      requestAnimationFrame(() => document.getElementById(abId)?.focus())
    }
    if (loaded && route === 'projects' && showProjects) {
      requestAnimationFrame(() => document.getElementById('pr-title')?.focus())
    }
    if (loaded && route === 'contact' && showContact) {
      requestAnimationFrame(() => document.getElementById('ct-title')?.focus())
    }
  }, [loaded, route, showAbout, showProjects, showContact])

  useEffect(() => {
    const bg = showAbout ? '#b9b5af' : showProjects || showContact || showContactMobile ? '#f9f4ee' : ''
    document.documentElement.style.backgroundColor = bg
    document.body.style.backgroundColor = bg
    return () => {
      document.documentElement.style.backgroundColor = ''
      document.body.style.backgroundColor = ''
    }
  }, [showAbout, showProjects, showContact, showContactMobile])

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

      <MobileHeader />
      <MobileWhatWeDo />
      <MobilePartnership />

      <Preloader
        logo={<BrandLogo />}
        pageRef={pageRef}
        short={short}
        skip={route !== 'home'}
        onComplete={handleComplete}
        label="Desai Associates"
        image="/images/project-j-3.webp"
        shadowVideo="/videos/shadow_leaves.webm"
      />

      <div className={`page${showAbout || showProjects || showContact || showProjectsMobile || showContactMobile ? ' page-freeze' : ''}`} ref={pageRef} aria-hidden={!loaded}>
        <header className={`demo-header${showAbout || showProjects || showContact ? ' theme-light' : ''}`}>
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
            <button
              type="button"
              className="demo-header__link"
              aria-current={showProjects ? 'page' : undefined}
              onClick={handleProjectsNav}
            >
              Projects
            </button>
            <button
              type="button"
              className="demo-header__link"
              aria-current={showContact ? 'page' : undefined}
              onClick={handleContactNav}
            >
              Contact
            </button>
          </nav>
        </header>

        <div id="app-home" className="page-home" hidden={showAbout || showProjects || showContact || showProjectsMobile || showContactMobile}>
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

        {!desktop && (
          <div id="app-about-mobile" className="page-about-mobile" hidden={!showAbout}>
            <SectionBoundary>
              <MobileAboutHero />
            </SectionBoundary>
            <div id="our-values">
              <SectionBoundary>
                <AboutValues />
              </SectionBoundary>
            </div>
            <SectionBoundary>
              <WhatWeDo />
            </SectionBoundary>
            <SectionBoundary>
              <Partnership />
            </SectionBoundary>
            <SectionBoundary>
              <IntegritySection />
            </SectionBoundary>
            <SectionBoundary>
              <SiteFooter />
            </SectionBoundary>
          </div>
        )}

        <div id="app-about" className="page-about" hidden={!showAbout || !desktop}>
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
            <IntegritySection />
          </SectionBoundary>
          <SectionBoundary>
            <CtaSection />
          </SectionBoundary>
          <SectionBoundary>
            <SiteFooter />
          </SectionBoundary>
        </div>

        <div id="app-projects" className="page-projects" hidden={!showProjectsAny}>
          {showProjects && (
            <>
              <SectionBoundary>
                <ProjectsHero />
              </SectionBoundary>
              <SectionBoundary>
                <ProjectsList />
              </SectionBoundary>
              <SectionBoundary>
                <ProjectsCta />
              </SectionBoundary>
              <SectionBoundary>
                <SiteFooter />
              </SectionBoundary>
            </>
          )}
          {showProjectsMobile && (
            <SectionBoundary>
              <MobileProjectsPage go={go} />
            </SectionBoundary>
          )}
        </div>

        <div id="app-contact" className="page-contact" hidden={!showContactAny}>
          {showContact && (
            <SectionBoundary>
              <ContactPage />
            </SectionBoundary>
          )}
          {showContactMobile && (
            <SectionBoundary>
              <MobileContactPage />
            </SectionBoundary>
          )}
        </div>
      </div>
    </>
  )
}
