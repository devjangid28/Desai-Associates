import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import './MissionSection.css'

gsap.registerPlugin(SplitText, ScrollTrigger)

const IMAGE = '/mission/project-s-9.webp'
const IMAGE_SRCSET = [
  { w: 500, src: '/mission/project-s-9-p-500.webp' },
  { w: 800, src: '/mission/project-s-9-p-800.webp' },
  { w: 1080, src: '/mission/project-s-9-p-1080.webp' },
  { w: 1600, src: '/mission/project-s-9-p-1600.webp' },
  { w: 1920, src: '/mission/project-s-9.webp' },
].map((s) => `${s.src} ${s.w}w`).join(', ')
const IMAGE_ALT = 'Modern living room with beige sofas, armchairs, tall lamps, and abstract wall art behind.'
const IMAGE_SIZES = '(max-width: 1920px) 100vw, 1920px'
const TITLE_LEFT = 'Exceptional'
const FULL_HEADING = 'Exceptional Spaces for Refined Living'
const MISSION_TEXT =
  'To deliver a seamless alignment of investment intellect and high-design sophistication—controlling the narrative from conceptual strategy to spatial execution to cultivate global masterpieces of enduring relevance.'

export default function MissionSection() {
  const sectionRef = useRef(null)
  const [mobile, setMobile] = useState(
    () => typeof window !== 'undefined' && !!window.matchMedia?.('(max-width: 991px)').matches,
  )

  useEffect(() => {
    const mq = window.matchMedia?.('(max-width: 991px)')
    if (!mq) return
    const apply = () => setMobile(mq.matches)
    apply()
    mq.addEventListener?.('change', apply)
    return () => mq.removeEventListener?.('change', apply)
  }, [])

  useLayoutEffect(() => {
    const section = sectionRef.current
    if (!section) return
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    const splits = new Set()
    const splitCache = new Map()
    const triggers = []
    let rafId = 0

    const splitEl = (el) => {
      let s = splitCache.get(el)
      if (!s) {
        s = new SplitText(el, {
          type: 'lines,words',
          tag: 'span',
          linesClass: 'split-line',
          wordsClass: 'split-word',
          mask: 'lines',
        })
        el.querySelectorAll('.split-line, .split-word').forEach((n) => n.setAttribute('aria-hidden', 'true'))
        splitCache.set(el, s)
        splits.add(s)
      }
      return s
    }

    const killAll = () => {
      triggers.forEach((t) => t.kill())
      triggers.length = 0
      splits.forEach((s) => s.revert())
      splits.clear()
      splitCache.clear()
    }

    const played = new WeakSet()

    const prepare = () => {
      const h3 = section.querySelector('h3.grid')
      const left = section.querySelector('.mission-s_title-l .mission-s_title_line')
      const lines = Array.from(section.querySelectorAll('.mission-s_title-r > .mission-s_title_line'))

      const groups = []
      if (left) groups.push(splitEl(left).words)
      if (lines[0]) groups.push(splitEl(lines[0]).words)
      for (let i = 1; i < lines.length; i++) groups.push(splitEl(lines[i]).words)

      if (h3 && !played.has(h3) && !reduced) {
        const tl = gsap.timeline({ paused: true, defaults: { overwrite: true } })
        groups.forEach((g, gi) => {
          gsap.set(g, { yPercent: 110 })
          tl.to(g, { yPercent: 0, duration: 1, ease: 'expo.out', stagger: 0.06 }, gi * 0.06)
        })
        tl.eventCallback('onComplete', () => played.add(h3))
        triggers.push(
          ScrollTrigger.create({
            trigger: h3,
            start: 'top 85%',
            once: true,
            onEnter: () => tl.play(),
          }),
        )
      }

      section.querySelectorAll('[data-scroll-reveal="p"]').forEach((el) => {
        const s = splitEl(el)
        if (reduced || played.has(el)) return
        const tl = gsap.timeline({ paused: true, defaults: { overwrite: true } })
        gsap.set(s.lines, { yPercent: 110 })
        tl.to(s.lines, { yPercent: 0, duration: 1, ease: 'expo.out', stagger: 0.05 })
        tl.eventCallback('onComplete', () => played.add(el))
        triggers.push(
          ScrollTrigger.create({
            trigger: el,
            start: 'top 85%',
            once: true,
            onEnter: () => tl.play(),
          }),
        )
      })

      ScrollTrigger.refresh()
    }

    prepare()

    let alive = true

    const rebuild = () => {
      if (!alive) return
      killAll()
      prepare()
    }

    const onResize = () => {
      cancelAnimationFrame(rafId)
      rafId = requestAnimationFrame(rebuild)
    }

    document.fonts?.ready?.then(() => rebuild()).catch(() => {})
    window.addEventListener('resize', onResize)
    window.addEventListener('orientationchange', onResize)

    return () => {
      alive = false
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('orientationchange', onResize)
      killAll()
    }
  }, [mobile])

  return (
    <section id="mission" className="section mission theme-dark" ref={sectionRef}>
      <div className="container">
        <div className="mission-w">
          <div className="mission-s">
            <div className="u-8" aria-hidden="true" />

            <h3 className="grid h1 text-dark">
              <span className="mission-s_title-l b-desk" aria-hidden={mobile}>
                <span className="mission-s_title_line" data-scroll-reveal="h" aria-label={TITLE_LEFT}>
                  {TITLE_LEFT}
                </span>
              </span>
              <span className="mission-s_title-r" data-scroll-reveal="h" aria-label={FULL_HEADING}>
                <span className="mission-s_title_line">
                  <span className="mob_mission-s_title_word" aria-hidden={!mobile}>Exceptional </span>
                  Spaces
                </span>
                <span className="mission-s_title_line">
                  <span className="mission-s_title_offset" aria-hidden="true" />
                  for Refined
                </span>
                <span className="mission-s_title_line">Living</span>
              </span>
            </h3>

            <div className="u-48" aria-hidden="true" />

            <div className="grid">
              <div className="mission-s_img">
                <div className="img-w">
                  <img
                    className="img"
                    src={IMAGE}
                    srcSet={IMAGE_SRCSET}
                    sizes={IMAGE_SIZES}
                    alt={IMAGE_ALT}
                    loading="eager"
                    onLoad={() => ScrollTrigger.refresh()}
                  />
                </div>
              </div>
              <div className="mission-s_content">
                <div className="u-16" aria-hidden="true" />
                <div className="grid _4-columns">
                  <div className="mission-s_title">
                    <h2 className="p1 bold text-dark" data-scroll-reveal="p">Mission</h2>
                    <div className="u-8" aria-hidden="true" />
                  </div>
                  <div className="mission-s_desc">
                    <p className="p1 text-dark" data-scroll-reveal="p">{MISSION_TEXT}</p>
                    <div className="u-128 b-mob" aria-hidden="true" />
                  </div>
                </div>
              </div>
            </div>

            <div className="u-8" aria-hidden="true" />
          </div>
        </div>
      </div>

      <div className="w_bg">
        <div className="w_bg_line b-desk">
          <div className="w_bg_line_100"><div className="line-t-b light" /></div>
          <div className="w_bg_line_r-50"><div className="line-lb-rt light" /></div>
        </div>
        <div className="w_bg_line b-mob">
          <div className="w_bg_line_100"><div className="line-lb-rt light" /></div>
        </div>
      </div>
    </section>
  )
}
