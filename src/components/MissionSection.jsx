import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { setupReveals } from '../lib/scrollReveal.js'
import { setupMobileMissionReveals } from '../lib/missionMobileReveal.js'
import './MissionSection.css'

gsap.registerPlugin(ScrollTrigger)

export default function MissionSection({
  image = '/images/project-s-9.webp',
  imageSrcset = [
    { w: 500, src: '/images/project-s-9-500.webp' },
    { w: 800, src: '/images/project-s-9-800.webp' },
    { w: 1080, src: '/images/project-s-9-1080.webp' },
    { w: 1600, src: '/images/project-s-9-1600.webp' },
    { w: 1920, src: '/images/project-s-9.webp' },
  ],
  imageAlt = 'Desai Associates project interior — a calm, layered room with neutral materials',
  titleLeft = 'Exceptional',
  titleRightLines = ['Spaces', 'for Refined', 'Living'],
  headingWords = ['Exceptional', 'Interiors', 'For', 'Everyday', 'Living'],
  titleOffsetWidth = '69px',
  missionLabel = 'Mission',
  missionText = 'To deliver a seamless alignment of investment intellect and high-design sophistication — controlling the narrative from conceptual strategy to spatial execution to cultivate global masterpieces of enduring relevance.',
}) {
  const sectionRef = useRef(null)
  const [mobile, setMobile] = useState(() => typeof window !== 'undefined' && window.matchMedia?.('(max-width: 767px)').matches)

  useEffect(() => {
    const mq = window.matchMedia?.('(max-width: 767px)')
    if (!mq) return
    const apply = () => setMobile(mq.matches)
    mq.addEventListener?.('change', apply)
    return () => mq.removeEventListener?.('change', apply)
  }, [])

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return
    const ctx = mobile
      ? gsap.context(() => setupMobileMissionReveals(section), section)
      : gsap.context(() => setupReveals(section), section)
    return () => ctx.revert()
  }, [mobile])

  const srcset = imageSrcset.map((s) => `${s.src} ${s.w}w`).join(', ')
  const fullHeading = headingWords.join(' ')

  return (
    <section id="mission" className="section mission theme-dark" ref={sectionRef}>
      <div className="container">
        <div className="mission-w">
          <div className="mission-s">
            <div className="u-8" />

            <h3 className="grid h1 text-dark">
              <span className="mission-s_title-l b-desk">
                <span className="mission-s_title_line" data-reveal="h">{titleLeft}</span>
              </span>
              <span className="mission-s_title-r w-clearfix" data-scroll-reveal="h" aria-label={fullHeading}>
                {mobile ? (
                  <>
                    <span className="split-line-mask" aria-hidden="true">
                      <span className="split-line">
                        <span className="mob_mission-s_title_word split-word" aria-hidden="true"></span>{' '}
                        <span className="mob_mission-s_title_word split-word" aria-hidden="true">{headingWords[0]}</span>
                      </span>
                    </span>
                    <span className="split-line-mask" aria-hidden="true">
                      <span className="split-line">
                        <span className="mob_mission-s_title_word split-word" aria-hidden="true">{headingWords[1]}</span>
                      </span>
                    </span>
                    <span className="split-line-mask" aria-hidden="true">
                      <span className="split-line">
                        <span className="mission-s_title_offset" aria-hidden="true" />{' '}
                        <span className="mob_mission-s_title_word split-word" aria-hidden="true">{headingWords[2]}</span>{' '}
                        <span className="mob_mission-s_title_word split-word" aria-hidden="true">{headingWords[3]}</span>
                      </span>
                    </span>
                    <span className="split-line-mask" aria-hidden="true">
                      <span className="split-line">
                        <span className="mob_mission-s_title_word split-word" aria-hidden="true">{headingWords[4]}</span>
                      </span>
                    </span>
                  </>
                ) : (
                  <>
                    <span className="mission-s_title_line" data-reveal="h">{titleRightLines[0]}</span>
                    <span className="mission-s_title_line">
                      <span id="" className="mission-s_title_offset" style={{ width: titleOffsetWidth }} />
                      <span data-reveal="h">{titleRightLines[1]}</span>
                    </span>
                    <span className="mission-s_title_line" data-reveal="h">{titleRightLines[2]}</span>
                  </>
                )}
              </span>
            </h3>

            <div className="u-48" />

            <div className="grid">
              <div className="mission-s_img">
                <div className="img-w">
                  <img
                    className="img"
                    src={image}
                    srcSet={srcset}
                    sizes="100vw"
                    alt={imageAlt}
                    loading="eager"
                    onLoad={() => ScrollTrigger.refresh()}
                  />
                </div>
              </div>
              <div className="mission-s_content">
                <div className="u-16" />
                <div className="grid _4-columns">
                  <div className="mission-s_title">
                    <h2 className="p1 bold text-dark" data-reveal="p">{missionLabel}</h2>
                    <div className="u-8" />
                  </div>
                  <div className="mission-s_desc">
                    <p className="p1 text-dark" data-reveal="p">{missionText}</p>
                    <div className="u-128 b-mob" />
                  </div>
                </div>
              </div>
            </div>

            <div className="u-8" />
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
