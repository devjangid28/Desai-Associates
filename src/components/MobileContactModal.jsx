import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import gsap from 'gsap'
import './MobileContactModal.css'

const PRIVACY_URL =
  'https://cdn.prod.website-files.com/69e15aa1d45aa73e62a536a8/6a88381a0b931013d91f079c_PRIVACY_POLICY_LENVAL.pdf'

const COUNTRIES = [
  ['Afghanistan', '+93'], ['Albania', '+355'], ['Algeria', '+213'], ['Argentina', '+54'],
  ['Armenia', '+374'], ['Australia', '+61'], ['Austria', '+43'], ['Azerbaijan', '+994'],
  ['Bahrain', '+973'], ['Bangladesh', '+880'], ['Belarus', '+375'], ['Belgium', '+32'],
  ['Bolivia', '+591'], ['Bosnia and Herzegovina', '+387'], ['Brazil', '+55'], ['Bulgaria', '+359'],
  ['Cambodia', '+855'], ['Canada', '+1'], ['Chile', '+56'], ['China', '+86'],
  ['Colombia', '+57'], ['Croatia', '+385'], ['Cuba', '+53'], ['Cyprus', '+357'],
  ['Czech Republic', '+420'], ['Denmark', '+45'], ['Ecuador', '+593'], ['Egypt', '+20'],
  ['Estonia', '+372'], ['Ethiopia', '+251'], ['Finland', '+358'], ['France', '+33'],
  ['Georgia', '+995'], ['Germany', '+49'], ['Ghana', '+233'], ['Greece', '+30'],
  ['Guatemala', '+502'], ['Honduras', '+504'], ['Hong Kong', '+852'], ['Hungary', '+36'],
  ['India', '+91'], ['Indonesia', '+62'], ['Iran', '+98'], ['Iraq', '+964'],
  ['Ireland', '+353'], ['Israel', '+972'], ['Italy', '+39'], ['Japan', '+81'],
  ['Jordan', '+962'], ['Kazakhstan', '+7'], ['Kenya', '+254'], ['Kuwait', '+965'],
  ['Kyrgyzstan', '+996'], ['Latvia', '+371'], ['Lebanon', '+961'], ['Libya', '+218'],
  ['Lithuania', '+370'], ['Luxembourg', '+352'], ['Malaysia', '+60'], ['Mexico', '+52'],
  ['Moldova', '+373'], ['Mongolia', '+976'], ['Montenegro', '+382'], ['Morocco', '+212'],
  ['Netherlands', '+31'], ['New Zealand', '+64'], ['Nigeria', '+234'], ['North Macedonia', '+389'],
  ['Norway', '+47'], ['Oman', '+968'], ['Pakistan', '+92'], ['Panama', '+507'],
  ['Paraguay', '+595'], ['Peru', '+51'], ['Philippines', '+63'], ['Poland', '+48'],
  ['Portugal', '+351'], ['Qatar', '+974'], ['Romania', '+40'], ['Russia', '+7'],
  ['Saudi Arabia', '+966'], ['Serbia', '+381'], ['Singapore', '+65'], ['Slovakia', '+421'],
  ['Slovenia', '+386'], ['South Africa', '+27'], ['South Korea', '+82'], ['Spain', '+34'],
  ['Sri Lanka', '+94'], ['Sweden', '+46'], ['Switzerland', '+41'], ['Syria', '+963'],
  ['Taiwan', '+886'], ['Tajikistan', '+992'], ['Tanzania', '+255'], ['Thailand', '+66'],
  ['Tunisia', '+216'], ['Turkey', '+90'], ['Turkmenistan', '+993'], ['UAE', '+971'],
  ['Uganda', '+256'], ['Ukraine', '+380'], ['United Kingdom', '+44'], ['United States', '+1'],
  ['Uruguay', '+598'], ['Uzbekistan', '+998'], ['Venezuela', '+58'], ['Vietnam', '+84'],
  ['Yemen', '+967'],
]

export default function MobileContactModal({ open, onClose }) {
  const rootRef = useRef(null)
  const boxRef = useRef(null)
  const [sent, setSent] = useState(false)

  useEffect(() => {
    if (!open) return
    const el = rootRef.current
    const box = boxRef.current
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (el) {
      gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power2.out' })
    }
    if (box && !reduced) {
      gsap.fromTo(box, { yPercent: 100 }, { yPercent: 0, duration: 0.85, ease: 'power4.out' })
    } else if (box) {
      gsap.set(box, { yPercent: 0 })
    }
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.__lenis?.stop?.()
    return () => {
      document.body.style.overflow = prev
      window.__lenis?.start?.()
    }
  }, [open])

  if (!open) return null

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!e.currentTarget.checkValidity()) {
      e.currentTarget.reportValidity()
      return
    }
    window.setTimeout(() => setSent(true), 350)
  }

  return createPortal(
    <div className="lenval-contact-modal" ref={rootRef} role="dialog" aria-modal="true" aria-label="Get in Touch">
      {!sent ? (
        <div className="lcm-box" ref={boxRef}>
          <button type="button" className="lcm-close" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path
                d="M7.99972 7.05767L11.2996 3.75781L12.2424 4.70062L8.94252 8.00047L12.2424 11.3003L11.2996 12.2431L7.99972 8.94327L4.69989 12.2431L3.75708 11.3003L7.05692 8.00047L3.75708 4.70062L4.69989 3.75781L7.99972 7.05767Z"
                fill="currentColor"
              />
            </svg>
          </button>

          <div className="lcm-top">
            <div className="lcm-title">
              <div className="lcm-label"><strong>Get in Touch</strong></div>
              <h1 className="lcm-h1">Speak Directly</h1>
            </div>
            <p className="lcm-desc">
              For partnership discussions, media enquiries, or any matter related to our work — we welcome direct
              conversation.
              <br />
              <br />
              All enquiries are handled personally and in confidence.
            </p>
          </div>

          <form className="lcm-form" onSubmit={handleSubmit} aria-label="Get in Touch">
            <div className="lcm-field">
              <label className="lcm-label-field" htmlFor="lcm-name">Full Name*</label>
              <input className="lcm-input" id="lcm-name" name="name" type="text" autoComplete="name" required />
            </div>

            <div className="lcm-field">
              <label className="lcm-label-field" htmlFor="lcm-email">Email*</label>
              <input className="lcm-input" id="lcm-email" name="email" type="email" autoComplete="email" required />
            </div>

            <div className="lcm-field">
              <div className="lcm-phone">
                <select className="lcm-select" name="country-code" defaultValue="+971" aria-label="Country code">
                  {COUNTRIES.map(([label, code]) => (
                    <option key={label} value={code}>{label} ({code})</option>
                  ))}
                </select>
                <div className="lcm-phone-fill">
                  <label className="lcm-label-field" htmlFor="lcm-phone">Phone Number</label>
                  <input className="lcm-input" id="lcm-phone" name="phone" type="tel" autoComplete="phone" />
                </div>
              </div>
            </div>

            <div className="lcm-field">
              <label className="lcm-label-field" htmlFor="lcm-message">Message</label>
              <textarea className="lcm-input lcm-area" id="lcm-message" name="message" maxLength="5000" />
            </div>

            <label className="lcm-check">
              <input type="checkbox" name="consent" required />
              <span className="lcm-check-toggle" aria-hidden="true" />
              <span className="lcm-check-text">
                By submitting, you agree to our{' '}
                <a href={PRIVACY_URL} target="_blank" rel="noreferrer" className="lcm-link">Privacy policy</a>
              </span>
            </label>

            <div className="lcm-submit btn-submit">
              <div className="btn">
                <div className="btn_label">
                  <span className="nav-item w-inline-block">
                    <span className="nav-item_label">
                      <span className="nav-item_label_text"><span className="l1">Submit Enquiry</span></span>
                      <span className="nav-item_label_text is-2"><span className="l1">Submit Enquiry</span></span>
                    </span>
                  </span>
                </div>
                <div className="btn_ico" aria-hidden="true">
                  <div className="ico-16">
                    <div className="ico">
                      <svg width="100%" height="100%" viewBox="0 0 16 16" fill="none">
                        <path
                          d="M10.7811 7.33327L7.20515 3.75726L8.14795 2.81445L13.3334 7.99993L8.14795 13.1853L7.20515 12.2425L10.7811 8.6666H2.66675V7.33327H10.7811Z"
                          fill="currentColor"
                        />
                      </svg>
                    </div>
                  </div>
                </div>
                <div className="btn_line" aria-hidden="true" />
                <a
                  className="btn_link"
                  href="#"
                  aria-label="Submit Enquiry"
                  onClick={(e) => {
                    e.preventDefault()
                    const form = e.currentTarget.closest('form')
                    if (form && typeof form.requestSubmit === 'function') form.requestSubmit()
                    else form?.dispatchEvent?.(new Event('submit', { cancelable: true, bubbles: true }))
                  }}
                />
              </div>
            </div>
          </form>
        </div>
      ) : (
        <div className="lcm-box lcm-success">
          <button type="button" className="lcm-close" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path
                d="M7.99972 7.05767L11.2996 3.75781L12.2424 4.70062L8.94252 8.00047L12.2424 11.3003L11.2996 12.2431L7.99972 8.94327L4.69989 12.2431L3.75708 11.3003L7.05692 8.00047L3.75708 4.70062L4.69989 3.75781L7.99972 7.05767Z"
                fill="currentColor"
              />
            </svg>
          </button>
          <div className="lcm-success-inner">
            <div className="lcm-label lcm-success-label">Thank you</div>
            <h2 className="lcm-h2">(We’ve received your message)</h2>
            <p className="lcm-success-desc">
              A member of the Lenval team will review your message and respond personally. We typically reply within
              one business day.
            </p>
          </div>
        </div>
      )}
    </div>,
    document.body,
  )
}
