import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import './ProjectsList.css'

gsap.registerPlugin(SplitText, ScrollTrigger)

const CDN = 'https://cdn.prod.website-files.com/69e15aa1d45aa73e62a536a8/'

const imgs = (...parts) =>
  parts.map(([w, p]) => ({ w, src: `${CDN}${p}` }))

const PROJECTS = [
  {
    title: 'Project S',
    location: 'Jubail Island, Abu Dhabi',
    href: '/projects/project-s',
    img: `${CDN}6a7782f206fed1a5421f33b9_project-s-7.webp`,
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
    href: '/projects/project-j',
    img: `${CDN}6a6f7ebe9b897dc237a9b051_project-j-5.webp`,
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
    href: '/projects/the-den',
    img: `${CDN}6a778aab1f6681ee558e6866_the-den-13.webp`,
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
    location: ['Jubail Island, Abu Dhabi', 'Coming soon'],
    comingSoon: true,
    href: null,
    img: `${CDN}69f7d29f3fc5f681b08f23eb_img22%201.webp`,
    srcset: imgs(
      [500, '69f7d29f3fc5f681b08f23eb_img22%201-p-500.webp'],
      [800, '69f7d29f3fc5f681b08f23eb_img22%201-p-800.webp'],
      [1080, '69f7d29f3fc5f681b08f23eb_img22%201-p-1080.webp'],
      [1600, '69f7d29f3fc5f681b08f23eb_img22%201-p-1600.webp'],
      [1920, '69f7d29f3fc5f681b08f23eb_img22%201.webp'],
    ),
  },
]

export default function ProjectsList() {
  const rootRef = useRef(null)

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    const splitText = (el) => {
      if (!el._split) {
        el._split = new SplitText(el, {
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
      return el._split.words
    }

    const ctx = gsap.context(() => {
      root.querySelectorAll('.project-card').forEach((card) => {
        const img = card.querySelector('[data-parallax-img-in]')

        if (img) {
          img.addEventListener('load', () => ScrollTrigger.refresh(), { once: true })
          if (img.complete) ScrollTrigger.refresh()
        }

        if (img && !reduced) {
          gsap.fromTo(
            img,
            { yPercent: -10 },
            {
              yPercent: 10,
              ease: 'none',
              immediateRender: false,
              scrollTrigger: {
                trigger: card,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true,
              },
            },
          )
        }

        const tl = gsap.timeline({ paused: true, defaults: { overwrite: true } })
        let items = 0

        card.querySelectorAll('[data-scroll-reveal="p"], [data-scroll-reveal="h"]').forEach((el) => {
          try {
            const mode = el.dataset.scrollReveal
            const words = splitText(el)
            if (!el.getAttribute('aria-label')) {
              el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim())
            }
            if (reduced) return
            const from = mode === 'h' ? 135 : 120
            gsap.set(words, { yPercent: from })
            tl.to(words, { yPercent: 0, duration: 0.9, stagger: 0.03, ease: 'power3.out' }, items * 0.05)
            items++
          } catch { /* keep visible if split fails */ }
        })

        if (!reduced && items > 0) {
          ScrollTrigger.create({
            trigger: card,
            start: 'top 80%',
            once: true,
            onEnter: () => tl.play(),
          })
        }

        const link = card.querySelector('.project-card_link')
        if (link && img && !reduced) {
          const enter = () => gsap.to(img, { scale: 1.025, duration: 0.7, ease: 'power2.out', overwrite: 'auto' })
          const leave = () => gsap.to(img, { scale: 1, duration: 0.7, ease: 'power2.out', overwrite: 'auto' })
          link.addEventListener('mouseenter', enter)
          link.addEventListener('mouseleave', leave)
        }

        const tip = card.querySelector('.project-card_tip')
        if (tip && link && !reduced) {
          const xTo = gsap.quickTo(tip, 'x', { duration: 0.4, ease: 'power3.out' })
          const yTo = gsap.quickTo(tip, 'y', { duration: 0.4, ease: 'power3.out' })
          const show = () => {
            if (tip._shown) return
            tip._shown = true
            gsap.to(tip, { opacity: 1, scale: 1, duration: 0.4, ease: 'power3.out', overwrite: 'auto' })
          }
          const hide = () => {
            tip._shown = false
            gsap.to(tip, { opacity: 0, scale: 0.8, duration: 0.35, ease: 'power3.out', overwrite: 'auto' })
          }
          card.addEventListener('mousemove', (e) => {
            const r = card.getBoundingClientRect()
            const x = e.clientX - r.left
            const y = e.clientY - r.top
            xTo(x + 14)
            yTo(y - 14)
            show()
          })
          card.addEventListener('mouseleave', hide)
        }
      })
    }, root)

    return () => ctx.revert()
  }, [])

  return (
    <section ref={rootRef} data-bg="color" className="section projects theme_on-color" aria-label="Projects list">
      <div className="container">
        <div className="projects-w">
          <div className="projects-s">
            <div className="projects-cms">
              <div role="list" className="projects-cms_list">
                {PROJECTS.map((p) => (
                  <div role="listitem" className="projects-cms_list_item" key={p.title}>
                    <div className="project-card" data-mob="off" data-parallax="w">
                      {p.href && (
                        <a
                          className="project-card_link"
                          href={p.href}
                          aria-label={p.title}
                          floating-tip-trigger="view-project"
                        />
                      )}
                      <div className="project-card_img">
                        <div className="project_img">
                          <div className="img-w">
                            <img
                              data-parallax-img-in=""
                              data-parallax-img-out=""
                              className="img-p-s"
                              src={p.img}
                              srcSet={p.srcset.map((s) => `${s.src} ${s.w}w`).join(', ')}
                              sizes="100vw"
                              alt=""
                              loading="eager"
                            />
                            <div className="img-over-grad x5 bot" />
                          </div>
                        </div>
                      </div>
                      <div className="project-card_info">
                        <div className="project-card_info_c">
                          <div className="data-list">
                            {Array.isArray(p.location) ? (
                              <>
                                <p className="l1 text-dark" data-scroll-reveal="p">{p.location[0]}</p>
                                <div className="data-list_divider" data-scroll-reveal="p" />
                                <p className="l1 text-dark" data-scroll-reveal="p">{p.location[1]}</p>
                              </>
                            ) : (
                              <p className="l1 text-dark" data-scroll-reveal="p">{p.location}</p>
                            )}
                          </div>
                          <div className="u-8" />
                          <h3 className="h2 text-dark" data-scroll-reveal="h">{p.title}</h3>
                        </div>
                      </div>
                      {p.href && (
                        <div className="project-card_tip" aria-hidden="true">View project</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
