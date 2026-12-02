import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import './MobileProjectsSection.css'

gsap.registerPlugin(ScrollTrigger, SplitText)

const IMG = '/prj/'

/* Content (English, matching the rest of this site). Items / timings
   copy the live reference .mod-scroll__projects mobile branch. */
const PROJECTS = [
  {
    num: '01',
    year: '2024',
    place: 'OLEIROS',
    title: 'La Solana',
    titleFont: 'f-regular',
    bg: 'prj-item--beige',
    href: 'https://normalisboring.es/lasolana',
    btn: 'The project',
    img: `${IMG}HOME_8_PZE-1.jpg`,
  },
  {
    num: '02',
    year: '2024',
    place: 'OLEIROS',
    title: 'Plaza EspaÃ±a 9',
    titleFont: 'f-izmir',
    bg: 'prj-item--grey',
    href: 'https://normalisboring.es/plaza-espana',
    btn: 'The project',
    img: `${IMG}HOME_8_PZE.jpg`,
  },
  {
    num: '03',
    year: '2023',
    place: 'OLEIROS',
    title: 'Rua Pexegueiro',
    titleFont: 'f-edit',
    bg: 'prj-item--blue',
    href: 'https://normalisboring.es/rua-pexegueiro',
    btn: 'The project',
    img: `${IMG}HOME_8_PXG.jpg`,
  },
  {
    num: '04',
    year: '2024',
    place: 'ICARIA IV',
    title: 'Juno',
    titleFont: 'f-regular',
    bg: 'prj-item--beige',
    disabled: true,
    btn: 'Coming soon',
    img: `${IMG}HOME_8_JUN-1.jpg`,
  },
]

const LAST_ITEM = {
  num: '05',
  year: '2024',
  place: 'MONTROVE',
  title: 'Pol43',
  titleFont: 'f-izmir',
  bg: 'prj-item--grey',
  disabled: true,
  btn: 'Coming soon',
  img: `${IMG}HOME_8_POL-1.jpg`,
  carousel: [`${IMG}HOME_8_POghjL.jpg`, `${IMG}HOME_8_POLdfg.jpg`],
  seeAllHref: 'https://normalisboring.es/proyectos/',
  titleLines: ['WHO SAID', 'THAT PLEASURE', 'CANNOT BE', 'FUNCTIONAL'],
  paragraph:
    'We create spaces that do not submit to trends, but prefer the path of craftsmanship, local workshops, sustainability and serving the enjoyment of their occupants. Spaces of calm, but also for sharing them.',
}

const CIERRE = {
  down: `${IMG}Foto-08-scaled-1.jpg`,
  up: `${IMG}HOME_8_cierre2-1.jpg`,
}

function ProjectButton({ item }) {
  return (
    <span>
      <a
        href={item.href || undefined}
        className={`prj-btn prj-btn--inv ${item.bg === 'prj-item--grey' ? 'prj-btn--grey' : ''} ${item.bg === 'prj-item--blue' ? 'prj-btn--blue' : ''} ${item.bg === 'prj-item--beige' ? 'prj-btn--beige' : ''} ${item.disabled ? 'disabled' : ''}`}
        aria-disabled={item.disabled || undefined}
      >
        {item.btn}
      </a>
    </span>
  )
}

export default function MobileProjectsSection() {
  const rootRef = useRef(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    const mm = gsap.matchMedia()

    mm.add('(max-width: 767px)', () => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const splits = []
      const split = (node, opts) => {
        try {
          const s = SplitText.create(node, opts)
          splits.push(s)
          return s
        } catch {
          return null
        }
      }

      /* A) intro paragraph: line-by-line reveal (overflow-hidden lines) */
      if (!reduced) {
        const pEl = root.querySelector('.prj-text p')
        if (pEl) {
          const s = split(pEl, { type: 'lines', linesClass: 'line' })
          if (s) {
            s.lines.forEach((line) => {
              const content = line.innerHTML
              line.innerHTML = `<span class="w-100">${content}</span>`
            })
            const tl = gsap.timeline({ paused: true })
            tl.fromTo(
              pEl.querySelectorAll('span'),
              { yPercent: 100 },
              { yPercent: 0, duration: 0.5, stagger: 0.09, ease: 'power3.easeOut' },
              0
            )
            ScrollTrigger.create({
              animation: tl,
              trigger: root.querySelector('.prj-wrap-text'),
              start: 'top 90%',
              end: 'top 30%',
              scrub: 0.4,
            })
          }
        }
      }

      /* B) project items: image grow + parallax + text/chars reveal */
      const items = Array.from(root.querySelectorAll('.prj-item'))
      items.forEach((item) => {
        const content = item.querySelector('.prj-item__content')
        const image = item.querySelector('.prj-item__image')
        const wrap = item.querySelector('.prj-item__image-wrap')
        const media = item.querySelector('.prj-item__image-wrap img')
        const titleEl = item.querySelector('.prj-item__title > div')
        const dataEls = item.querySelectorAll('.prj-item__data > div:not(.prj-data-num)')
        const linkEl = item.querySelector('.prj-item__data .prj-btn')
        const d0 = dataEls[0] ? dataEls[0].querySelector('span') : null
        const d1 = dataEls[1] ? dataEls[1].querySelector('span') : null
        const titleSplit = reduced ? null : split(titleEl, { type: 'chars', charsClass: 'char' })

        if (reduced) return

        const textTl = gsap.timeline({ paused: true })
        if (d0) textTl.fromTo(d0, { yPercent: 100 }, { yPercent: 0, duration: 0.33, ease: 'power2.out' }, 0)
        if (d1) textTl.fromTo(d1, { yPercent: 100 }, { yPercent: 0, duration: 0.33, ease: 'power2.out' }, 0.2)
        if (linkEl) {
          textTl.fromTo(
            linkEl,
            { yPercent: 100, opacity: 0 },
            { yPercent: 0, opacity: 1, duration: 0.33, ease: 'power2.out' },
            0.4
          )
        }
        if (titleSplit) {
          textTl.fromTo(
            titleSplit.chars,
            { yPercent: 100 },
            { yPercent: 0, duration: 0.25, ease: 'power2.out', stagger: 0.05 },
            0.5
          )
        }

        const imgTl = gsap.timeline({ paused: true })
        imgTl.from(image, { height: '0svh', ease: 'power1.inOut(1)' }, 0)
        imgTl.from(wrap, { height: '0svh', ease: 'power1.inOut(1)' }, 0)
        imgTl.from(media, { scale: 1.5, y: '-15%', ease: 'power1.inOut(1)' }, 0)

        ScrollTrigger.create({
          trigger: content,
          start: '0% 90%',
          end: '0% 25%',
          scrub: 0.25,
          animation: imgTl,
        })

        ScrollTrigger.create({
          trigger: content,
          start: '0% 25%',
          end: '0% 0%',
          scrub: 0.4,
          animation: textTl,
        })
      })

      /* C) last-item carousel: per-tile parallax (y -50% / scale 1.1) */
      if (!reduced) {
        const carouselItems = Array.from(
          root.querySelectorAll('.prj-carousel__item:not(.prj-carousel__item--link)')
        )
        carouselItems.forEach((el) => {
          const wrapEl = el.querySelector('.prj-carousel__item__image-wrap')
          if (!wrapEl) return
          const itemTl = gsap.timeline({ paused: true })
          itemTl.from(wrapEl, { y: '-50%', scale: '1.1', duration: 1, ease: 'power1.out(.1)' })
          ScrollTrigger.create({
            trigger: el,
            start: '0% bottom',
            end: '100% bottom',
            scrub: 0.25,
            animation: itemTl,
          })
        })
      }

      /* D) last-item content: label + 4-line title + paragraph */
      const lastContent = root.querySelector('.prj-last-content')
      if (lastContent && !reduced) {
        const titleEl = root.querySelector('.prj-last-content__title')
        const pEl = root.querySelector('.prj-last-content__text p')
        const titleSplit = split(titleEl, { type: 'chars, words', charsClass: 'char' })
        let pSplit = null
        if (pEl) {
          pSplit = split(pEl, { type: 'lines', linesClass: 'line' })
          if (pSplit) {
            pSplit.lines.forEach((line) => {
              const content = line.innerHTML
              line.innerHTML = `<span class="w-100">${content}</span>`
            })
          }
        }
        const lastTl = gsap.timeline({ paused: true })
        lastTl.from(root.querySelector('.prj-last-content__section'), { opacity: 0, y: '100%', duration: 0.33 })
        root.querySelectorAll('.prj-last-content__title .line').forEach((el, ind) => {
          const posInit = ind % 2 !== 0 ? '-110%' : '110%'
          lastTl.from(el.querySelectorAll('.char'), { y: posInit, duration: 0.65, stagger: 0.03, ease: 'power3.out' }, '<+=0.2')
        })
        if (pSplit) {
          lastTl.from(pEl.querySelectorAll('span'), { y: '100%', duration: 0.5, stagger: 0.09, ease: 'power3.easeOut' }, '<+=0.33')
        }
        ScrollTrigger.create({
          trigger: lastContent,
          start: '0% 90%',
          end: '0% 25%',
          scrub: 0.4,
          animation: lastTl,
        })
      }

      /* F) cierre flipMedia upDown (overlay up moves away, down parallax) */
      if (!reduced) {
        const flip = root.querySelector('.prj-cierre__image')
        const upMedia = root.querySelector('.prj-flip__media--up')
        const downSrc = root.querySelector('.prj-flip__media--down img')
        if (flip && upMedia && downSrc) {
          const flipTl = gsap.timeline({ paused: true })
          flipTl.to(upMedia, { y: '-105%', duration: 1.5, ease: 'power3.out' }, 0)
          flipTl.from(downSrc, { y: '-10%', duration: 2, ease: 'power3.out' }, 0)
          ScrollTrigger.create({
            trigger: flip,
            start: '0% 50%',
            end: '+=100%',
            scrub: 0.33,
            animation: flipTl,
          })
        }
      }

      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => ScrollTrigger.refresh())
      }

      return () => {
        splits.forEach((s) => {
          if (s) s.revert()
        })
      }
    })

    return () => {
      mm.revert()
    }
  }, [])

  return (
    <section className="prj-section" aria-label="Projects" lang="en" ref={rootRef}>
      <div className="prj-wrap-text">
        <div className="prj-intro">Projects</div>
        <div className="prj-text">
          <p>
            Luxury is not shouted or driven by banal aesthetic trends: it is silent, imperceptible,
            fun and stimulating. At NORMAL IS BORING we do not want to create just homes, but a
            lifestyle.
          </p>
        </div>
      </div>

      {PROJECTS.map((p) => (
        <div key={p.num} className={`prj-item ${p.bg}`}>
          <div className="prj-item__content">
            <div className="prj-item__image">
              <div className="prj-item__image-wrap">
                <img src={p.img} alt="" loading="eager" decoding="async" />
              </div>
            </div>
            <div className="prj-item__text">
              <div className="prj-item__data">
                <div className="f-edit prj-data-year"><span>{p.year}</span></div>
                <div className="f-izmir prj-data-place"><span>{p.place}</span></div>
                <div className="f-izmir prj-data-num">{p.num}</div>
                <ProjectButton item={p} />
              </div>
              <div className={`prj-item__title t-upper ${p.titleFont}`}>
                <div>{p.title}</div>
              </div>
            </div>
          </div>
        </div>
      ))}

      <div className={`prj-item prj-item--last ${LAST_ITEM.bg}`}>
        <div className="prj-item__content">
          <div className="prj-item__image">
            <div className="prj-item__image-wrap">
              <img src={LAST_ITEM.img} alt="" loading="eager" decoding="async" />
            </div>
          </div>
          <div className="prj-item__text">
            <div className="prj-item__data">
              <div className="f-edit prj-data-year"><span>{LAST_ITEM.year}</span></div>
              <div className="f-izmir prj-data-place"><span>{LAST_ITEM.place}</span></div>
              <div className="f-izmir prj-data-num">{LAST_ITEM.num}</div>
              <ProjectButton item={LAST_ITEM} />
            </div>
            <div className={`prj-item__title t-upper ${LAST_ITEM.titleFont}`}>
              <div>{LAST_ITEM.title}</div>
            </div>
          </div>
        </div>

        <div className="prj-carousel">
          {LAST_ITEM.carousel.map((src) => (
            <div key={src} className="prj-carousel__item">
              <div className="prj-carousel__item__image">
                <div className="prj-carousel__item__image-wrap image">
                  <img src={src} alt="" loading="eager" decoding="async" />
                </div>
              </div>
            </div>
          ))}
          <a href={LAST_ITEM.seeAllHref} className="prj-carousel__item prj-carousel__item--link">
            <svg
              className="prj-carousel__item__arrow"
              xmlns="http://www.w3.org/2000/svg"
              width="28"
              height="25.815"
              viewBox="0 0 28 25.815"
            >
              <g transform="translate(-7871.062 19814.479)">
                <path d="M16.962-.067H-1V-1H16.962Z" transform="translate(7881.317 -19813.479)" />
                <path d="M-.067,17.665H-1V-1h.933Z" transform="translate(7899.129 -19813.479)" />
                <path d="M-.045,24.641l-.633-.686L26.069-.735l.633.686Z" transform="translate(7871.74 -19813.305)" />
              </g>
            </svg>
            <span className="prj-carousel__item__text">See all</span>
          </a>
        </div>

        <div className="prj-last-content">
          <div className="prj-last-content__wrap">
            <div className="prj-last-content__section f-edit">Projects</div>
            <div className="prj-last-content__title">
              {LAST_ITEM.titleLines.map((line, i) => (
                <div key={i} className={`line f-regular t-upper ${i > 1 ? 't-right' : 't-left'}`}>
                  {line}
                </div>
              ))}
            </div>
            <div className="prj-last-content__text">
              <p>{LAST_ITEM.paragraph}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="prj-cierre">
        <div className="prj-cierre__content">
          <div className="prj-cierre__image">
            <div className="prj-flip__media prj-flip__media--down">
              <div className="prj-flip__wrap image">
                <img src={CIERRE.down} alt="" loading="eager" decoding="async" />
              </div>
            </div>
            <div className="prj-flip__media prj-flip__media--up">
              <div className="prj-flip__wrap image">
                <img src={CIERRE.up} alt="" loading="eager" decoding="async" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
