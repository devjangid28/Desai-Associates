import { useEffect, useRef } from 'react'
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

export default function MobileProjectsPage() {
  const rootRef = useRef(null)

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

      }
    }, root)

    return () => ctx.revert()
  }, [])

  return (
    <div className="lenval-projects-page" ref={rootRef}>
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
              <button
                type="button"
                className="lp-btn"
                onClick={(e) => {
                  e.preventDefault()
                  window.location.hash = '#/contact'
                }}
              >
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
