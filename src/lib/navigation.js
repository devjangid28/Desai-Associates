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

function setupLayer(el, z) {
  el.style.position = 'fixed'
  el.style.inset = '0'
  el.style.zIndex = String(z)
  el.style.overflow = 'hidden'
  el.style.contain = 'paint'
  el.style.willChange = z === 2 ? 'clip-path' : ''
}

function releaseLayer(el) {
  el.style.position = ''
  el.style.inset = ''
  el.style.zIndex = ''
  el.style.overflow = ''
  el.style.contain = ''
  el.style.willChange = ''
  el.style.clipPath = ''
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

const routeFromId = (id) => {
  if (id === 'app-about') return 'about'
  if (id === 'app-projects') return 'projects'
  if (id === 'app-contact') return 'contact'
  return 'home'
}

const visibleRoute = () => {
  for (const id of Object.values(PAGE_EL)) {
    const el = document.getElementById(id)
    if (el && !el.hidden) return routeFromId(id)
  }
  return 'home'
}

export function runPageTransition(to, applyUpdate, { after } = {}) {
  if (transitionBusy) return Promise.resolve(false)

  try {
    window.__lastPageNavAt = Date.now()
  } catch { /* noop */ }

  if (prefersReducedMotion()) {
    const from = visibleRoute()
    applyUpdate?.()
    transitionBusy = false
    try {
      window.dispatchEvent(new CustomEvent('tr-live-end', { detail: { from, to } }))
    } catch { /* noop */ }
    ScrollTrigger.refresh()
    requestAnimationFrame(() => after?.())
    return Promise.resolve(true)
  }

  const from = visibleRoute()
  const homeEl = document.getElementById('app-home')
  const incoming = document.getElementById(PAGE_EL[to] || 'app-home')
  const outgoing = document.getElementById(PAGE_EL[from] || 'app-home')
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
    releaseLayer(outgoing)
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

  // synchronous DOM swap + layer setup before the first paint
  try {
    applyUpdate?.()
  } catch (e) {
    console.error('[PageTransition] applyUpdate failed', e)
  }
  outgoing.hidden = false
  incoming.hidden = false
  setupLayer(outgoing, 2)
  setupLayer(incoming, 1)

  try {
    window.dispatchEvent(new CustomEvent('tr-live', { detail: { from, to } }))
  } catch { /* noop */ }

  const tl = gsap.timeline({ onComplete: cleanup })
  tl.eventCallback('onInterrupt', cleanup)
  tl.call(suspendMedia, undefined, 0.05)

  // always start from a clean, fully-visible frame so the clip animation
  // visibly plays on every navigation, including repeat visits
  gsap.set(outgoing, { clipPath: 'inset(0 0)' })

  let t = 0
  for (let i = 0; i < CLIP_STEPS.length; i++) {
    const [clip, dur] = CLIP_STEPS[i]
    const isLast = i === CLIP_STEPS.length - 1
    const ease = isLast ? 'power1.in' : 'none'
    tl.to(outgoing, { clipPath: clip, duration: dur || 0.25, ease }, t)
    t += dur
  }

  // safety: never allow a stuck transition to block future navigation
  const safetyTimer = setTimeout(cleanup, 3000)

  return Promise.resolve(true)
}
