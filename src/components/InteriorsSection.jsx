import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import './InteriorsSection.css'

gsap.registerPlugin(ScrollTrigger)

const ASSET = '/assets/repose-experience'

const PIN_SCALE = 1.5 // reference: end = "+=" + innerHeight * 1.5

function Photo({ name, alt, sizes, responsive = true }) {
  return (
    <picture className="rp-photo">
      <source
        type="image/avif"
        srcSet={
          responsive
            ? `${ASSET}/${name}-720.avif 720w, ${ASSET}/${name}.avif 1285w`
            : `${ASSET}/${name}.avif`
        }
        sizes={sizes}
      />
      <source
        type="image/webp"
        srcSet={
          responsive
            ? `${ASSET}/${name}-720.webp 720w, ${ASSET}/${name}.webp 1285w`
            : `${ASSET}/${name}.webp`
        }
        sizes={sizes}
      />
      <img className="" sizes={sizes} alt={alt} loading="lazy" fetchPriority="auto" decoding="async" src={`${ASSET}/${name}.jpg`} />
    </picture>
  )
}

export default function InteriorsSection() {
  const rootRef = useRef(null)
  const wrapRef = useRef(null)

  useLayoutEffect(() => {
    const root = rootRef.current
    const wrap = wrapRef.current
    const stage = wrap ? wrap.querySelector('.rp-interior-stage') : null
    if (!root || !wrap || !stage) return

    /* ---- caption anchoring: CSS var --caption-left on the stage ----
       The caption's left edge is derived from the heading instead of a
       fixed vw: the right edge of the "g" in "coming" + 1.2vw. The
       worst case over the heading's GSAP x range (from x=50 to x=-30)
       is used once, so the caption never collides at any pin progress
       without per-frame layout reads. */
    const h2El = stage.querySelector('h2')
    const emEl = h2El ? h2El.querySelector('em') : null
    const capEl = stage.querySelector('.rp-interior-caption')
    let anchorRaf = 0
    const computeCaptionLeft = () => {
      if (!h2El || !emEl || !capEl) return
      const tn = Array.from(emEl.childNodes).find((n) => n.nodeType === 3)
      if (!tn) return
      const idx = tn.data.indexOf('g')
      if (idx < 0) return
      let st = null
      let tl = null
      try {
        st = ScrollTrigger.getAll().find((s) => s.trigger === wrap)
        tl = st && st.animation
      } catch {
        /* keep default */
      }
      if (!tl) return
      const savedProgress = tl.progress()
      tl.progress(0)
      const range = document.createRange()
      range.setStart(tn, idx)
      range.setEnd(tn, idx + 1)
      const gRect = range.getBoundingClientRect()
      const stageRect = stage.getBoundingClientRect()
      tl.progress(savedProgress)
      const left = gRect.right - stageRect.left + 1.2 * window.innerWidth / 100
      stage.style.setProperty('--caption-left', `${left}px`)
    }
    const scheduleAnchor = () => {
      cancelAnimationFrame(anchorRaf)
      anchorRaf = requestAnimationFrame(computeCaptionLeft)
    }
    const anchorTimers = []
    const pageEl = document.querySelector('.page')
    const scaleOf = () => {
      if (!pageEl) return 1
      const t = getComputedStyle(pageEl).transform
      if (!t || t === 'none') return 1
      const m = new DOMMatrix(t)
      return Math.abs(m.a)
    }
    const stabilizeAnchor = (attempts) => {
      let prev = null
      const step = (n) => {
        computeCaptionLeft()
        const v = parseFloat(stage.style.getPropertyValue('--caption-left')) || 0
        const s = scaleOf()
        if (prev !== null && Math.abs(v - prev) < 2 && s >= 0.999) return
        prev = v
        if (n > 0) {
          anchorTimers.push(setTimeout(() => step(n - 1), 300))
        }
      }
      step(attempts)
    }
    computeCaptionLeft()
    stabilizeAnchor(10)
    let fontsReady = null
    if (document.fonts && document.fonts.ready) {
      fontsReady = document.fonts.ready.then(() => {
        computeCaptionLeft()
        stabilizeAnchor(4)
      })
    }
    const onWindowLoad = () => {
      computeCaptionLeft()
      stabilizeAnchor(4)
    }
    window.addEventListener('load', onWindowLoad)
    let anchorResize = null
    if (typeof ResizeObserver !== 'undefined') {
      anchorResize = new ResizeObserver(scheduleAnchor)
      anchorResize.observe(stage)
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      root.classList.add('rp-reduced')
      return () => {
        cancelAnimationFrame(anchorRaf)
        anchorTimers.forEach((t) => clearTimeout(t))
        window.removeEventListener('load', onWindowLoad)
        if (anchorResize) anchorResize.disconnect()
        if (fontsReady && fontsReady.cancel) fontsReady.cancel()
      }
    }

    const pinDist = () => Math.round(window.innerHeight * PIN_SCALE)
    const setWrapHeight = () => {
      wrap.style.height = `${stage.offsetHeight + pinDist()}px`
    }

    const preload = () => {
      wrap.querySelectorAll('img').forEach((img) => {
        if (img.loading === 'lazy') img.loading = 'eager'
      })
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          preload()
          scheduleAnchor()
          io.disconnect()
        }
      },
      { rootMargin: '150% 0px 150% 0px' }
    )
    io.observe(wrap)

    setWrapHeight()

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ paused: true })
      tl.fromTo('.rp-interior-wide', { y: 90, scale: 1.07 }, { y: -70, scale: 1, duration: 2, ease: 'none' }, 0)
        .fromTo('.rp-interior-stage h2', { x: 50, y: 60 }, { x: -30, y: -15, duration: 2, ease: 'none' }, 0)
        .fromTo('.rp-interior-tall', { yPercent: 65 }, { yPercent: -10, duration: 2, ease: 'none' }, 0)
        .fromTo('.rp-interior-bedroom', { yPercent: 100 }, { yPercent: 0, duration: 1.5, ease: 'none' }, 0.5)
        .fromTo('.rp-interior-caption', { y: 70 }, { y: -20, duration: 2, ease: 'none' }, 0)
      ScrollTrigger.create({
        animation: tl,
        trigger: wrap,
        start: 'top top',
        end: () => `+=${pinDist()}`,
        scrub: 0.75,
        invalidateOnRefresh: true,
      })
    }, root)

    const onResize = () => {
      setWrapHeight()
      ScrollTrigger.refresh()
    }
    window.addEventListener('resize', onResize)

    return () => {
      window.removeEventListener('resize', onResize)
      window.removeEventListener('load', onWindowLoad)
      io.disconnect()
      cancelAnimationFrame(anchorRaf)
      anchorTimers.forEach((t) => clearTimeout(t))
      if (anchorResize) anchorResize.disconnect()
      if (fontsReady && fontsReady.cancel) fontsReady.cancel()
      ctx.revert()
    }
  }, [])

  return (
    <section id="interiors" data-chapter="06" className="rp-interiors rp-dark" ref={rootRef}>
      <div className="rp-interior-wrap" ref={wrapRef}>
        <div className="rp-interior-stage">
          <p className="rp-eyebrow">
            <i />
            THE FEELING OF HOME
          </p>
          <figure className="rp-interior-wide">
            <Photo name="interior-living-01" alt="Reposé living and dining space with natural finishes and soft furnishings" sizes="78vw" />
          </figure>
          <h2>
            The luxury of
            <br />
            <em>coming home.</em>
          </h2>
          <figure className="rp-interior-tall">
            <Photo name="interior-kitchen-01" alt="Italian modular kitchen with stone island and integrated appliances" sizes="32vw" />
          </figure>
          <figure className="rp-interior-bedroom">
            <Photo name="interior-bedroom-01" alt="Bedroom with soft furnishings and full-height glazing" sizes="30vw" responsive={false} />
          </figure>
          <div className="rp-interior-caption">
            <span>RESIDENTIAL BLISS</span>
            <p>
              Natural light.
              <br />
              Thoughtful spaces.
              <br />
              A life that feels like you.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
