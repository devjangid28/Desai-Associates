import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import './MobileBetweenSection.css'

/**
 * CONTENT — replace the placeholders with your real content.
 * - word: strip headline (repeated 3x, each followed by an asterisk)
 * - label: aria-label for the section
 * - images: array of { base, overlay, ar, altBase, altOverlay } pairs.
 *   ar is the real aspect ratio of each pair (default "4 / 5").
 */
const CONTENT = {
  word: 'OUR VALUES',
  label: 'Desai Associates values and projects',
  images: [
    {
      base: '/mbs/big-base.jpg',
      overlay: '/mbs/big-overlay.jpg',
      ar: '1.44',
      altBase: 'Main view of the project interior',
      altOverlay: 'Overlay detail of the same interior view',
    },
    {
      base: '/mbs/small-base.jpg',
      overlay: '/mbs/small-overlay.jpg',
      ar: '1.2',
      altBase: 'Secondary project image, architectural detail',
      altOverlay: 'Overlay detail of the secondary project image',
    },
  ],
}

const MOBILE_QUERY = '(max-width: 767px)'
const REDUCED_QUERY = '(prefers-reduced-motion: reduce)'

const STAR_PATH =
  'M12 0v24M0 12h24M3.5 3.5l17 17M20.5 3.5l-17 17'

function Star() {
  return (
    <svg className="mbs-carousel__star" viewBox="0 0 24 24" aria-hidden="true">
      <path d={STAR_PATH} fill="none" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  )
}

export default function MobileBetweenSection() {
  const sectionRef = useRef(null)

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger)
    const section = sectionRef.current
    if (!section) return

    if (import.meta.env.DEV || window.location.search.includes('mbs_debug')) {
      window.__MBS_DEBUG__ = () => ScrollTrigger.getAll().map((t) => ({ cls: t.trigger ? t.trigger.className : '', start: t.start, end: String(t.end) }))
    }

    const mm = gsap.matchMedia()
    const cleanup = mm.add(MOBILE_QUERY, () => {
      const reduced = window.matchMedia(REDUCED_QUERY).matches
      const carousel = section.querySelector('.mbs-carousel__content')
      const flips = gsap.utils.toArray(section.querySelectorAll('.mbs-flip'))

      const flipFinalState = (flip) => {
        const up = flip.querySelector('.mbs-flip__media--up')
        const baseImg = flip.querySelector('.mbs-flip__media--down img')
        const dir = flip.classList.contains('mbs-flip--rightLeft') ? 'rl' : 'lr'
        up.style.setProperty('--clipPath', dir === 'rl' ? '0% 0% 0% 100%' : '0% 100% 0% 0%')
        up.style.visibility = 'hidden'
        gsap.set(baseImg, { scale: 1 })
      }

      if (reduced) {
        gsap.set(carousel, { x: 0 })
        flips.forEach((flip) => flipFinalState(flip))
        return () => {
          flips.forEach((flip) => {
            const up = flip.querySelector('.mbs-flip__media--up')
            const baseImg = flip.querySelector('.mbs-flip__media--down img')
            up.style.removeProperty('--clipPath')
            up.style.visibility = ''
            gsap.set(baseImg, { clearProps: 'transform' })
          })
        }
      }

      const travelRef = { em: 0 }
      const refreshTravel = () => {
        const fs = parseFloat(getComputedStyle(carousel).fontSize) || 1
        const wrap = carousel.parentElement
        const spread = Math.max(0, carousel.scrollWidth - wrap.clientWidth)
        travelRef.em = (spread / fs) * 0.3
      }
      refreshTravel()
      ScrollTrigger.refresh()

      const stripTween = gsap.fromTo(
        carousel,
        { x: '0em' },
        {
          x: () => -travelRef.em + 'em',
          ease: 'none',
          scrollTrigger: {
            trigger: carousel,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.6,
            invalidateOnRefresh: true,
            onRefresh: refreshTravel,
          },
        }
      )

      const stripCleanup = () => {
        stripTween.scrollTrigger && stripTween.scrollTrigger.kill()
        stripTween.kill()
      }

      const buildFlip = (flip, dir) => {
        const up = flip.querySelector('.mbs-flip__media--up')
        const baseImg = flip.querySelector('.mbs-flip__media--down img')
        const tl = gsap.timeline({ paused: true })
        if (dir === 'lr') {
          tl.to(up, { '--clipPath': '0% 100% 0% 0%', duration: 1.7, ease: 'power2.out' }, 0)
            .from(baseImg, { scale: 1.2, duration: 2.2, ease: 'power2.out' }, 0)
        } else {
          tl.to(up, { '--clipPath': '0% 0% 0% 100%', duration: 1.7, ease: 'power2.out' }, 0)
            .from(baseImg, { scale: 1.2, duration: 2.2, ease: 'power2.out' }, 0)
        }
        const onToggle = (self) => {
          const active = self.isActive
          baseImg.style.willChange = active ? 'transform' : ''
          up.style.willChange = active ? 'clip-path' : ''
          flip.classList.toggle('is-active', active)
        }
        const onUpdate = (self) => {
          up.style.visibility = self.progress >= 0.99999 ? 'hidden' : ''
        }
        const st = ScrollTrigger.create({
          animation: tl,
          trigger: flip,
          start: flip.dataset.start,
          end: () => '+=' + window.innerHeight * 0.75,
          scrub: 0.35,
          invalidateOnRefresh: true,
          onToggle,
          onUpdate,
        })
        return () => {
          st.kill()
          tl.kill()
          up.style.removeProperty('--clipPath')
          up.style.visibility = ''
          gsap.set(baseImg, { clearProps: 'transform' })
          baseImg.style.willChange = ''
          up.style.willChange = ''
          flip.classList.remove('is-active')
        }
      }

      const cleanups = flips.map((flip) =>
        buildFlip(flip, flip.classList.contains('mbs-flip--rightLeft') ? 'rl' : 'lr')
      )

      const imgs = gsap.utils.toArray(section.querySelectorAll('.mbs-flip__img'))
      let pending = imgs.length
      const onImgReady = () => {
        pending--
        if (pending <= 0) setTimeout(() => ScrollTrigger.refresh(), 50)
      }
      imgs.forEach((im) => {
        if (im.complete) onImgReady()
        else im.addEventListener('load', onImgReady, { once: true })
      })

      return () => {
        stripCleanup()
        cleanups.forEach((fn) => fn())
        imgs.forEach((im) => im.removeEventListener('load', onImgReady))
      }
    })

    return () => {
      cleanup()
    }
  }, [])

  return (
    <section ref={sectionRef} className="mbs-section" aria-label={CONTENT.label}>
      <div className="mbs-carousel">
        <div className="mbs-carousel__content">
          {[0, 1, 2].map((i) => (
            <span key={i} className="mbs-carousel__item">
              <p className="mbs-carousel__text">{CONTENT.word}</p>
              <Star />
            </span>
          ))}
        </div>
      </div>
      <div className="mbs-images">
        <div className="mbs-flip mbs-flip--rightLeft" data-start="116% 100%">
          <div className="mbs-flip__media mbs-flip__media--down">
            <img
              className="mbs-flip__img"
              src={CONTENT.images[0].base}
              alt={CONTENT.images[0].altBase}
              loading="eager"
              decoding="async"
              width="600"
              height="750"
            />
          </div>
          <div className="mbs-flip__media mbs-flip__media--up" style={{ '--clipPath': '0% 0% 0% 0%' }}>
            <img
              className="mbs-flip__img"
              src={CONTENT.images[0].overlay}
              alt={CONTENT.images[0].altOverlay}
              loading="eager"
              decoding="async"
              width="600"
              height="750"
            />
          </div>
        </div>
        <div className="mbs-flip mbs-flip--leftRight" data-start="100% 100%">
          <div className="mbs-flip__media mbs-flip__media--down">
            <img
              className="mbs-flip__img"
              src={CONTENT.images[1].base}
              alt={CONTENT.images[1].altBase}
              loading="eager"
              decoding="async"
              width="600"
              height="750"
            />
          </div>
          <div className="mbs-flip__media mbs-flip__media--up" style={{ '--clipPath': '0% 0% 0% 0%' }}>
            <img
              className="mbs-flip__img"
              src={CONTENT.images[1].overlay}
              alt={CONTENT.images[1].altOverlay}
              loading="eager"
              decoding="async"
              width="600"
              height="750"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
