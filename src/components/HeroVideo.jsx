import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { getFeaturedProject } from '../data/featuredProjects.js'
import './HeroVideo.css'

gsap.registerPlugin(ScrollTrigger)
ScrollTrigger.config({ ignoreMobileResize: true })

const splitLine = (line, keyPrefix) =>
  line.split(' ').flatMap((word, i) => [
    <span className="split-word" aria-hidden="true" key={`${keyPrefix}-w-${i}`}>{word}</span>,
    i < line.split(' ').length - 1 ? ' ' : null,
  ])

const renderMaskedLines = (lines) =>
  lines.map((line, i) => (
    <span className="split-line-mask" aria-hidden="true" key={i}>
      <span className="split-line">{splitLine(line, i)}</span>
    </span>
  ))

export default function HeroVideo({
  ready = false,
  title = 'Creators of Refined Living & Iconic Spaces',
  titleLines = ['Creators of Refined', 'Living & Iconic Spaces'],
  featured = getFeaturedProject(),
}) {
  const sectionRef = useRef(null)
  const [videoError, setVideoError] = useState(false)

  useEffect(() => {
    const section = sectionRef.current
    if (!section || typeof window === 'undefined') return
    const wrapper = section.parentElement

    const setHeight = () => {
      const h = `${window.innerHeight}px`
      section.style.height = h
      if (wrapper) wrapper.style.height = h
    }
    setHeight()
    window.addEventListener('resize', setHeight)
    window.addEventListener('orientationchange', setHeight)
    return () => {
      window.removeEventListener('resize', setHeight)
      window.removeEventListener('orientationchange', setHeight)
    }
  }, [])

  useEffect(() => {
    let timer
    const refresh = () => {
      clearTimeout(timer)
      timer = setTimeout(() => ScrollTrigger.refresh(), 120)
    }
    const onLoad = () => refresh()
    window.addEventListener('load', onLoad)
    window.addEventListener('resize', refresh)
    window.addEventListener('orientationchange', refresh)
    document.fonts?.ready.then(refresh).catch(() => {})
    return () => {
      clearTimeout(timer)
      window.removeEventListener('load', onLoad)
      window.removeEventListener('resize', refresh)
      window.removeEventListener('orientationchange', refresh)
    }
  }, [])

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    const ctx = gsap.context(() => {
      if (reduceMotion) return

      gsap.fromTo(
        '[data-parallax="img"]',
        { yPercent: 0, translateZ: 10 },
        {
          yPercent: 15,
          translateZ: 10,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
            invalidateOnRefresh: true,
          },
        },
      )

      gsap.fromTo(
        section,
        { yPercent: 0, z: 0, opacity: 1 },
        {
          yPercent: 30,
          z: 10,
          opacity: 0.3,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
            invalidateOnRefresh: true,
          },
        },
      )
    }, section)

    return () => ctx.revert()
  }, [])

  useEffect(() => {
    if (!ready) return
    const section = sectionRef.current
    if (!section) return
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    const ctx = gsap.context(() => {
      const words = section.querySelectorAll('.hero__title .split-word, .hero__featured .split-word')
      if (reduceMotion) {
        gsap.set(words, { yPercent: 0, visibility: 'visible' })
        return
      }
      gsap.set(words, { yPercent: 100, visibility: 'visible' })

      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
      tl.fromTo(
        '.hero__title .split-word',
        { yPercent: 100 },
        { yPercent: 0, duration: 0.9, stagger: 0.06 },
        0.1,
      )
      tl.fromTo(
        '.hero__featured .split-word',
        { yPercent: 100 },
        { yPercent: 0, duration: 0.9, stagger: 0.06 },
        0.35,
      )
    }, section)

    return () => ctx.revert()
  }, [ready])

  const srcset = featured.srcset ? featured.srcset.map((s) => `${s.src} ${s.w}w`).join(', ') : undefined

  return (
    <section id="hero" className="hero" ref={sectionRef}>
      <div className="w_bg">
        <div className="hero__grad hero__grad--top" />

        <div className="img-or-video">
          <div className="img-or-video_img">
            <img
              className="hero__img"
              src={featured.image}
              srcSet={srcset}
              sizes="100vw"
              alt=""
              loading="eager"
              data-parallax="img"
            />
          </div>
          <div className="img-or-video_video">
            {featured.video && (
              <video
                className={`hero__video${videoError ? ' is-hidden' : ''}`}
                src={featured.video}
                poster={featured.image}
                autoPlay
                muted
                loop
                playsInline
                preload="auto"
                disablePictureInPicture
                data-parallax="img"
                onError={() => setVideoError(true)}
                onLoadedData={() => ScrollTrigger.refresh()}
                onLoadedMetadata={() => ScrollTrigger.refresh()}
              >
                <source id="" />
              </video>
            )}
          </div>
        </div>

        <div className="hero__grad hero__grad--bottom" />

        <a className="hero__featured" href={featured.href}>
          <span className="l1 hero__index">{splitLine(featured.index, 'i')}</span>
          <span className="hero__name">
            <span className="l1">{splitLine(featured.name, 'n')}</span>
            <span className="h3 s">{splitLine(featured.location, 'l')}</span>
          </span>
        </a>
      </div>

      <div className="hero__content">
        <div className="container">
          <div className="hero-w">
            <div className="hero__top" />
            <div className="hero-s_b">
              <div className="grid">
                <div className="hero-s_title">
                  <div className="hero-s_title_">
                    <h1
                      id="home-title"
                      tabIndex={-1}
                      className="h1 text-dark hero__title"
                      data-prevent-flicker=""
                      data-scroll-reveal="h"
                      aria-label={title}
                    >
                      {renderMaskedLines(titleLines)}
                    </h1>
                  </div>
                  <div className="u-64 b-desk" aria-hidden="true" />
                  <div className="u-48 b-mob" aria-hidden="true" />
                  <div className="hero-s_btn b-desk">
                    <a className="nav-item hero__scrolllink" href="#about">
                      <span className="nav-item_label">
                        <span className="nav-item_label_text"><span hover="text" className="l1">scroll to explore</span></span>
                        <span className="nav-item_label_text is-2"><span hover="text" className="l1">scroll to explore</span></span>
                      </span>
                    </a>
                  </div>
                  <div className="u-8" aria-hidden="true" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
