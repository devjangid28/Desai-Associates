import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { collectionContent } from '../data/collectionContent.js'
import './CollectionSection.css'

gsap.registerPlugin(ScrollTrigger)

const BRIEF = '(prefers-reduced-motion: reduce)'
const FINE = '(pointer: fine)'

function PlateImage({ image, alt = '', eager = false }) {
  const formats = typeof image === 'string'
    ? { avif: `${image}.avif`, webp: `${image}.webp`, jpg: `${image}.jpg` }
    : image
  return (
    <picture className="rp-photo">
      {formats.avif && <source type="image/avif" srcSet={formats.avif} />}
      <source type="image/webp" srcSet={formats.webp} />
      <img
        src={formats.jpg}
        alt={alt}
        width="1200"
        height="1500"
        loading={eager ? 'eager' : 'lazy'}
        fetchpriority={eager ? 'high' : 'auto'}
        decoding="async"
      />
    </picture>
  )
}

export default function CollectionSection() {
  const rootRef = useRef(null)
  const listRef = useRef(null)
  const rowsRef = useRef([])

  useLayoutEffect(() => {
    const root = rootRef.current
    const list = listRef.current
    if (!root || !list) return

    const rows = rowsRef.current
    const plates = root.querySelectorAll('.rp-index-plate')
    const setShown = (i) => {
      plates.forEach((plate, j) => {
        plate.toggleAttribute('data-shown', j === i)
      })
    }
    const setRowActive = (row, on) => {
      row.toggleAttribute('data-active', on)
      if (on) row.setAttribute('aria-current', 'true')
      else row.removeAttribute('aria-current')
    }
    const activate = (i) => {
      rows.forEach((row, j) => setRowActive(row, j === i))
      setShown(i)
    }
    const lineY = () => window.innerHeight * 0.62
    const syncFromScroll = () => {
      const line = lineY()
      let crossing = -1
      rows.forEach((row, i) => {
        const b = row.getBoundingClientRect()
        const on = b.top < line && b.bottom > line
        setRowActive(row, on)
        if (on) crossing = i
      })
      if (crossing >= 0 && !rows[crossing].hasAttribute('data-focus')) setShown(crossing)
    }

    const reduced = window.matchMedia(BRIEF).matches
    const finePointer = window.matchMedia(FINE).matches

    const ctx = gsap.context(() => {
      if (!reduced) {
        const titleTl = gsap.timeline({ paused: true })
        titleTl.fromTo(
          '.rp-index-title .rp-clip > span',
          { yPercent: 112, y: 0 },
          { yPercent: 0, y: 0, duration: 1.25, stagger: 0.12, ease: 'power3.out' }
        )
        requestAnimationFrame(() => titleTl.play())
        gsap.from('.rp-index-lead, .rp-index-foot', {
          y: 26,
          opacity: 0,
          duration: 1,
          stagger: 0.12,
          ease: 'power3.out',
          scrollTrigger: { trigger: '.rp-index-head', start: 'top 80%', once: true },
        })
      }
      rows.forEach((row) => {
        const plate = root.querySelector(`[data-plate="${row.dataset.row}"]`)
        if (!plate) return
        ScrollTrigger.create({
          trigger: row,
          start: 'top 62%',
          end: 'bottom 62%',
          invalidateOnRefresh: true,
          onToggle: (n) => {
            setRowActive(row, n.isActive)
            if (n.isActive) setShown(Number(row.dataset.row))
          },
        })
      })
      list.classList.add('is-live')
    }, root)

    if (finePointer) {
      const onEnter = (e) => {
        const row = e.currentTarget
        const i = Number(row.dataset.row)
        row.setAttribute('data-focus', '')
        activate(i)
      }
      const onLeave = (e) => {
        const row = e.currentTarget
        row.removeAttribute('data-focus')
        syncFromScroll()
      }
      rows.forEach((row) => {
        row.addEventListener('pointerenter', onEnter)
        row.addEventListener('pointerleave', onLeave)
      })
    }

    const onFocusIn = (e) => {
      const row = e.target.closest('.rp-index-row')
      if (!row) return
      row.setAttribute('data-focus', '')
      activate(Number(row.dataset.row))
    }
    const onFocusOut = (e) => {
      const row = e.target.closest('.rp-index-row')
      if (!row) return
      const next = e.relatedTarget
      if (!next || !list.contains(next)) {
        row.removeAttribute('data-focus')
        syncFromScroll()
      }
    }
    list.addEventListener('focusin', onFocusIn)
    list.addEventListener('focusout', onFocusOut)

    const refresh = () => {
      ScrollTrigger.refresh()
    }
    const fontsReady = document.fonts && document.fonts.ready
      ? document.fonts.ready.then(refresh).catch(() => {})
      : null
    window.addEventListener('load', refresh)
    if (document.readyState === 'complete') refresh()

    const preload = () => {
      root.querySelectorAll('img').forEach((img) => {
        if (img.loading === 'lazy') img.loading = 'eager'
      })
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          preload()
          io.disconnect()
        }
      },
      { rootMargin: '150% 0px 150% 0px' }
    )
    io.observe(root)

    return () => {
      io.disconnect()
      window.removeEventListener('load', refresh)
      if (fontsReady && fontsReady.cancel) fontsReady.cancel()
      if (finePointer) {
        rows.forEach((row) => {
          row.removeEventListener('pointerenter', onEnter)
          row.removeEventListener('pointerleave', onLeave)
        })
      }
      list.removeEventListener('focusin', onFocusIn)
      list.removeEventListener('focusout', onFocusOut)
      ctx.revert()
    }
  }, [])

  const handleLink = (e) => {
    e.preventDefault()
    const target = document.querySelector(collectionContent.linkTarget)
    if (!target) return
    const reduced = window.matchMedia(BRIEF).matches
    target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
  }

  return (
    <section
      id="collection"
      data-chapter={collectionContent.number}
      className="rp-index"
      aria-labelledby="collection-title"
      ref={rootRef}
    >
      <div className="rp-index-head">
        <p className="rp-eyebrow">
          <span>{collectionContent.number}</span>
          <i aria-hidden="true" />
          {collectionContent.eyebrow}
        </p>
        <h1 id="collection-title" tabIndex={-1} className="rp-index-title">
          <span className="rp-clip">
            <span>{collectionContent.title[0]}</span>
          </span>
          <span className="rp-clip">
            <span>
              <em>{collectionContent.title[1]}</em>
            </span>
          </span>
        </h1>
        <p className="rp-index-lead">{collectionContent.lead}</p>
      </div>
      <div className="rp-index-body">
        <figure className="rp-index-stage" aria-hidden="true">
          {collectionContent.rooms.map((room, i) => (
            <span
              key={room.id}
              className="rp-index-plate"
              data-plate={i}
              data-amenity={room.id}
              data-shown={i === 0 || undefined}
            >
              {room.image ? (
                <PlateImage image={room.image} eager={i < 2} />
              ) : (
                <span className="rp-index-plate__fb">
                  <em>{room.name}</em>
                </span>
              )}
            </span>
          ))}
        </figure>
        <ol className="rp-index-list" ref={listRef}>
          {collectionContent.rooms.map((room, i) => (
            <li
              key={room.id}
              className="rp-index-row"
              data-row={i}
              tabIndex={0}
              ref={(el) => {
                rowsRef.current[i] = el
              }}
            >
              <span className="rp-index-num">{String(i + 1).padStart(2, '0')}</span>
              <span className="rp-index-name">{room.name}</span>
              <span className="rp-index-group rp-micro">{room.group}</span>
              <span className="rp-index-note">{room.note}</span>
            </li>
          ))}
        </ol>
      </div>
      <div className="rp-index-foot">
        <span className="rp-micro">{collectionContent.count}</span>
        <button type="button" className="rp-text-link" onClick={handleLink}>
          <span>{collectionContent.link}</span>
          <span aria-hidden="true">↗</span>
        </button>
      </div>
    </section>
  )
}
