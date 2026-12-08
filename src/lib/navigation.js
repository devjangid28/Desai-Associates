import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

const TRANSITION_DURATION = 1
const CLIP_STEPS = [
  ['inset(0 0)', 0.15],
  ['inset(11% 9%)', 0.15],
  ['inset(29% 25%)', 0.15],
  ['inset(38% 33.5%)', 0.15],
  ['inset(44% 39%)', 0.15],
  ['inset(46.25% 42.5%)', 0.25],
  ['inset(50% 50%)', 0],
]

let transitionBusy = false
let suppressHashChange = false

export const isTransitionBusy = () => transitionBusy

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export const currentRoute = () => {
  if (typeof window === 'undefined') return 'home'
  const h = window.location.hash
  if (h === '#/about') return 'about'
  if (h === '#/projects') return 'projects'
  if (h === '#/contact') return 'contact'
  return 'home'
}

export const eatHashGuard = () => {
  const v = suppressHashChange
  suppressHashChange = false
  return v
}

export const suppressNextHashChange = () => {
  suppressHashChange = true
  setTimeout(() => {
    suppressHashChange = false
  }, 60)
}

export function scrollToSelector(sel, { duration = 1.2 } = {}) {
  const target = typeof sel === 'string' ? document.querySelector(sel) : sel
  if (!target) return
  const lenis = window.__lenis
  if (lenis && typeof lenis.scrollTo === 'function') {
    lenis.scrollTo(target, { offset: 0, duration })
  } else {
    target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }
}

export function navigateToRoute(route) {
  const target = route === 'home' ? '' : `#/${route}`
  if (window.location.hash === target) return
  window.location.hash = target
}

export function scrollToTop() {
  const lenis = window.__lenis
  if (lenis && typeof lenis.scrollTo === 'function') {
    lenis.scrollTo(0, { duration: 0.8 })
  } else {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }
}

function lockUI(locked) {
  const lenis = window.__lenis
  if (lenis) {
    if (locked) lenis.stop()
    else lenis.start()
  }
  document.documentElement.style.pointerEvents = locked ? 'none' : ''
  document.documentElement.classList.toggle('tr-running', locked)
}

function suspendMedia() {
  document.querySelectorAll('video').forEach((v) => {
    try { v.pause() } catch { /* noop */ }
  })
  window.__wtController?.suspend?.()
}

function resumeMedia() {
  document.querySelectorAll('video').forEach((v) => {
    try {
      const p = v.play()
      if (p && typeof p.catch === 'function') p.catch(() => {})
    } catch { /* noop */ }
  })
  window.__wtController?.resume?.()
}

// Opaque backdrop per page so the collapsing curtain is always visible,
// even if the page's own content is transparent in the current viewport.
const PAGE_BG = {
  home: '#f9f4ee',
  about: '#b9b5af',
  projects: '#f9f4ee',
  contact: '#f9f4ee',
}

function setupLayer(el, z, route) {
  el.style.position = 'fixed'
  el.style.inset = '0'
  el.style.zIndex = String(z)
  el.style.overflow = 'hidden'
  el.style.contain = 'paint'
  el.style.willChange = z === 2 ? 'clip-path' : ''
  if (z === 2 && route && PAGE_BG[route]) {
    el.style.background = PAGE_BG[route]
  }
}

function releaseLayer(el) {
  el.style.position = ''
  el.style.inset = ''
  el.style.zIndex = ''
  el.style.overflow = ''
  el.style.contain = ''
  el.style.willChange = ''
  el.style.clipPath = ''
  el.style.opacity = ''
  el.style.transform = ''
  el.style.background = ''
}

function enableFor(rootEl) {
  ScrollTrigger.getAll().forEach((st) => {
    try {
      const t = st.trigger
      if (t && rootEl.contains(t)) st.enable()
      else st.disable()
    } catch { /* noop */ }
  })
}

const PAGE_EL = {
  home: 'app-home',
  about: 'app-about',
  projects: 'app-projects',
  contact: 'app-contact',
}

const MOBILE_MQ = '(max-width: 767px)'

const isMobileViewport = () =>
  typeof window !== 'undefined' && !!window.matchMedia?.(MOBILE_MQ)?.matches

const resolvePageElId = (to) => {
  if (to === 'about' && isMobileViewport()) return 'app-about-mobile'
  return PAGE_EL[to] || 'app-home'
}

const routeFromId = (id) => {
  if (id === 'app-about' || id === 'app-about-mobile') return 'about'
  if (id === 'app-projects') return 'projects'
  if (id === 'app-contact') return 'contact'
  return 'home'
}

const visibleRoute = () => {
  const ids = isMobileViewport()
    ? ['app-home', 'app-about-mobile', 'app-projects', 'app-contact', 'app-about']
    : ['app-home', 'app-about', 'app-projects', 'app-contact']
  for (const id of ids) {
    const el = document.getElementById(id)
    if (el && !el.hidden) return routeFromId(id)
  }
  return 'home'
}

const VEIL_ID = 'tr-veil'

function createVeil(bg) {
  let veil = document.getElementById(VEIL_ID)
  if (!veil) {
    veil = document.createElement('div')
    veil.id = VEIL_ID
    const pageEl = document.querySelector('.page') || document.body
    pageEl.appendChild(veil)
  }
  veil.style.position = 'fixed'
  veil.style.inset = '0'
  veil.style.zIndex = '15'
  veil.style.background = bg
  veil.style.overflow = 'hidden'
  veil.style.contain = 'paint'
  veil.style.willChange = 'clip-path'
  return veil
}

function removeVeil() {
  const veil = document.getElementById(VEIL_ID)
  if (veil) veil.remove()
}

export function runPageTransition(to, applyUpdate, { after } = {}) {
  if (transitionBusy) return Promise.resolve(false)

  try {
    window.__lastPageNavAt = Date.now()
  } catch { /* noop */ }

  const from = visibleRoute()
  const reduced = prefersReducedMotion()
  const homeEl = document.getElementById('app-home')
  const incoming = document.getElementById(resolvePageElId(to))
  const outgoing = document.getElementById(resolvePageElId(from))
  if (!homeEl || !incoming || !outgoing) {
    applyUpdate?.()
    requestAnimationFrame(() => after?.())
    return Promise.resolve(true)
  }

  transitionBusy = true
  lockUI(true)

  let cleaned = false
  const cleanup = () => {
    if (cleaned) return
    cleaned = true
    if (safetyTimer) clearTimeout(safetyTimer)
    transitionBusy = false
    outgoing.hidden = true
    removeVeil()
    releaseLayer(incoming)
    if (to === 'home') resumeMedia()
    enableFor(incoming)
    lockUI(false)
    try {
      window.dispatchEvent(new CustomEvent('tr-live-end', { detail: { from, to } }))
    } catch { /* noop */ }
    requestAnimationFrame(() => after?.())
    try {
      ScrollTrigger.refresh()
    } catch { /* noop */ }
  }

  // synchronous DOM swap before the first paint: the old page is hidden
  // immediately and a lightweight veil covers the swap, so the transition
  // can never be skipped by heavy page painting
  try {
    applyUpdate?.()
  } catch (e) {
    console.error('[PageTransition] applyUpdate failed', e)
  }
  outgoing.hidden = true
  incoming.hidden = false
  setupLayer(incoming, 1, to)

  const veil = createVeil(PAGE_BG[to] || PAGE_BG.home)

  // force a synchronous paint of the veil so its first frame is correct
  void veil.offsetWidth

  try {
    window.dispatchEvent(new CustomEvent('tr-live', { detail: { from, to } }))
  } catch { /* noop */ }

  const tl = gsap.timeline({ onComplete: cleanup })
  tl.eventCallback('onInterrupt', cleanup)
  tl.call(suspendMedia, undefined, 0.05)

  // always start from a clean, fully-visible frame so the collapse visibly
  // plays on every navigation, including repeat visits
  gsap.set(veil, { clipPath: 'inset(0 0)' })

  const steps = reduced
    ? [['inset(50% 50%)', 0.4]]
    : CLIP_STEPS

  let t = 0
  for (let i = 0; i < steps.length; i++) {
    const [clip, dur] = steps[i]
    const isLast = i === steps.length - 1
    const ease = isLast ? 'power1.in' : 'none'
    tl.to(veil, { clipPath: clip, duration: dur || 0.25, ease }, t)
    t += dur
  }

  // entrance: the incoming page fades up as the veil collapses away
  tl.fromTo(
    incoming,
    { opacity: 0.35, y: 24 },
    { opacity: 1, y: 0, duration: reduced ? 0.4 : 0.7, ease: 'power2.out' },
    reduced ? 0 : 0.2,
  )

  // safety: never allow a stuck transition to block future navigation
  const safetyTimer = setTimeout(cleanup, 3000)

  return Promise.resolve(true)
}
