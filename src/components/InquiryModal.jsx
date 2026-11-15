import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import gsap from 'gsap'
import { contactContent } from '../data/contactContent.js'
import './InquiryModal.css'

const REDUCED = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

export default function InquiryModal({ open, onClose }) {
  const [mounted, setMounted] = useState(false)
  const [success, setSuccess] = useState(false)
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState('')
  const [errors, setErrors] = useState({})
  const [values, setValues] = useState({ name: '', email: '', message: '', policy: true })

  const overlayRef = useRef(null)
  const dialogRef = useRef(null)
  const formRef = useRef(null)
  const restoreFocusRef = useRef(null)

  const endpoint = import.meta.env.VITE_CONTACT_ENDPOINT || ''

  useEffect(() => {
    if (open) setMounted(true)
  }, [open])

  useEffect(() => {
    if (mounted && !open) {
      const overlay = overlayRef.current
      const dialog = dialogRef.current
      if (!overlay || !dialog) {
        setMounted(false)
        return
      }
      const done = () => setMounted(false)
      if (REDUCED()) {
        gsap.to(overlay, { opacity: 0, duration: 0.3, onComplete: done })
        return
      }
      gsap.to(overlay, { opacity: 0, duration: 0.3, ease: 'power2.in', onComplete: done })
      gsap.to(dialog, { opacity: 0, y: 24, duration: 0.3, ease: 'power3.in' })
    }
  }, [mounted, open])

  useEffect(() => {
    if (!mounted || !open) return
    const overlay = overlayRef.current
    const dialog = dialogRef.current
    if (!overlay || !dialog) return

    restoreFocusRef.current = document.activeElement

    const lenis = window.__lenis
    if (lenis) lenis.stop()

    const body = document.body
    const prevOverflow = body.style.overflow
    const prevPaddingRight = body.style.paddingRight
    const scrollbar = window.innerWidth - document.documentElement.clientWidth
    body.style.overflow = 'hidden'
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`

    const titleLines = dialog.querySelectorAll('.iq-title-line')
    const photo = dialog.querySelector('.iq-photo-media')
    const fields = dialog.querySelectorAll('[data-iq-fade]')

    if (REDUCED()) {
      gsap.set(overlay, { opacity: 0 })
      gsap.to(overlay, { opacity: 1, duration: 0.3 })
      gsap.set(dialog, { opacity: 0 })
      gsap.to(dialog, { opacity: 1, duration: 0.3 })
    } else {
      gsap.set(overlay, { opacity: 0 })
      gsap.set(dialog, { opacity: 0, y: 24 })
      gsap.set(titleLines, { yPercent: 110 })
      gsap.set(fields, { opacity: 0, y: 16 })
      gsap.to(overlay, { opacity: 1, duration: 0.3, ease: 'power2.out' })
      gsap.to(dialog, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out', delay: 0.12 })
      gsap.fromTo(photo, { scale: 1.08 }, { scale: 1, duration: 1.2, ease: 'power2.out' })
      gsap.to(titleLines, { yPercent: 0, duration: 0.7, ease: 'power3.out', stagger: 0.08 })
      gsap.to(
        fields,
        { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out', stagger: 0.06, delay: 0.3 }
      )
    }

    const first = formRef.current ? formRef.current.querySelector('input[name="name"]') : null
    if (first) first.focus()
    else dialog.focus()

    return () => {
      if (lenis) lenis.start()
      body.style.overflow = prevOverflow
      body.style.paddingRight = prevPaddingRight
    }
  }, [mounted, open])

  useEffect(() => {
    if (!mounted || !open) return
    const dialog = dialogRef.current
    if (!dialog) return

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
        return
      }
      if (e.key !== 'Tab') return
      const els = Array.from(dialog.querySelectorAll(FOCUSABLE)).filter(
        (el) => el.offsetParent !== null || el === document.activeElement
      )
      if (!els.length) return
      const first = els[0]
      const last = els[els.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [mounted, open, onClose])

  useEffect(() => {
    if (!mounted || !open || !success) return
    if (REDUCED()) return
    const el = dialogRef.current
    if (!el) return
    const words = el.querySelectorAll('.iq-success-line .iq-word')
    if (!words.length) return
    gsap.fromTo(
      words,
      { opacity: 0, y: '20%' },
      { opacity: 1, y: '0%', duration: 0.5, stagger: 0.04, ease: 'power3.out' }
    )
  }, [mounted, open, success])

  useEffect(() => {
    if (!mounted || open || !success) return
    const t = setTimeout(() => {
      setSuccess(false)
      setValues({ name: '', email: '', message: '', policy: true })
      setErrors({})
      setSendError('')
    }, 350)
    return () => clearTimeout(t)
  }, [mounted, open, success])

  const handleClose = () => {
    const restore = restoreFocusRef.current
    onClose()
    setTimeout(() => {
      if (restore && typeof restore.focus === 'function') restore.focus()
    }, 0)
  }

  const handleOverlayClick = (e) => {
    if (e.target === overlayRef.current) handleClose()
  }

  const validate = () => {
    const next = {}
    if (!values.name.trim()) next.name = contactContent.errors.name
    if (!values.email.trim()) next.email = contactContent.errors.email
    else if (!EMAIL_RE.test(values.email.trim())) next.email = contactContent.errors.email
    if (!values.policy) next.policy = contactContent.errors.policy
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (sending) return
    if (!validate()) return
    setSending(true)
    setSendError('')

    const payload = {
      name: values.name.trim(),
      email: values.email.trim(),
      message: values.message.trim(),
    }

    try {
      if (endpoint) {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
        if (!res.ok) throw new Error('bad status')
      } else {
        const subject = encodeURIComponent('Project inquiry')
        const body = encodeURIComponent(
          `Name: ${payload.name}\nEmail: ${payload.email}\nMessage: ${payload.message}`
        )
        window.location.href = `mailto:${contactContent.CONTACT_EMAIL}?subject=${subject}&body=${body}`
      }
      setSuccess(true)
    } catch {
      setSendError(contactContent.sendError)
    } finally {
      setSending(false)
    }
  }

  if (!mounted) return null

  const titleWords = contactContent.modalTitle.split(' ')
  const successWords = contactContent.successLine.split(' ')
  const fieldId = (k) => `iq-field-${k}`
  const errId = (k) => `iq-error-${k}`

  const dialog = (
    <div className="iq-overlay" ref={overlayRef} onClick={handleOverlayClick}>
      <div
        className="iq-dialog"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="iq-dialog-title"
        aria-describedby="iq-dialog-descr"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="iq-col iq-col--media">
          <div className="iq-photo-media">
            {contactContent.image ? (
              <picture>
                <source type="image/webp" srcSet={`${contactContent.image}.webp`} />
                <img src={`${contactContent.image}.jpg`} alt="" />
              </picture>
            ) : (
              <div className="iq-photo-fallback" aria-hidden="true" />
            )}
            <div className="iq-media-overlay" aria-hidden="true" />
          </div>
          <div className="iq-media-head">
            <h2 id="iq-dialog-title" className="iq-dialog-title">
              {titleWords.map((word, i) => (
                <span key={i} className="iq-title-line-wrap">
                  <span className="iq-title-line">{word}</span>
                </span>
              ))}
            </h2>
            <p id="iq-dialog-descr" className="iq-dialog-descr">
              {contactContent.modalText[0]}
              <br />
              {contactContent.modalText[1]}
            </p>
          </div>
        </div>

        <div className="iq-col iq-col--form" data-lenis-prevent>
          <div className="iq-form-wrap">
            <button type="button" className="iq-close" onClick={handleClose} aria-label="Close modal">
              <span aria-hidden="true" />
              <span aria-hidden="true" />
            </button>

            {success ? (
              <div className="iq-success">
                <span className="iq-monogram" aria-hidden="true">
                  {contactContent.monogram}
                </span>
                <h3 className="iq-success-title">{contactContent.successHeading}</h3>
                <p className="iq-success-line">
                  {successWords.map((word, i) => (
                    <span key={i} className="iq-word">
                      {word}
                    </span>
                  ))}
                </p>
                <button type="button" className="iq-submit iq-submit--got" onClick={handleClose}>
                  {contactContent.gotItLabel}
                </button>
              </div>
            ) : (
              <form ref={formRef} className="iq-form" onSubmit={handleSubmit} noValidate>
                <input
                  type="text"
                  name="company"
                  className="iq-honeypot"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                />

                <div className={`iq-field ${errors.name ? 'is-invalid' : ''}`} data-iq-fade>
                  <label className="iq-visually-hidden" htmlFor={fieldId('name')}>
                    {contactContent.namePlaceholder}
                  </label>
                  <input
                    id={fieldId('name')}
                    className="iq-input"
                    type="text"
                    name="name"
                    placeholder={contactContent.namePlaceholder}
                    value={values.name}
                    onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))}
                    aria-invalid={errors.name ? true : undefined}
                    aria-describedby={errors.name ? errId('name') : undefined}
                  />
                  {errors.name && (
                    <p id={errId('name')} className="iq-error">
                      {errors.name}
                    </p>
                  )}
                </div>

                <div className={`iq-field ${errors.email ? 'is-invalid' : ''}`} data-iq-fade>
                  <label className="iq-visually-hidden" htmlFor={fieldId('email')}>
                    {contactContent.emailPlaceholder}
                  </label>
                  <input
                    id={fieldId('email')}
                    className="iq-input"
                    type="email"
                    name="email"
                    placeholder={contactContent.emailPlaceholder}
                    value={values.email}
                    onChange={(e) => setValues((v) => ({ ...v, email: e.target.value }))}
                    aria-invalid={errors.email ? true : undefined}
                    aria-describedby={errors.email ? errId('email') : undefined}
                  />
                  {errors.email && (
                    <p id={errId('email')} className="iq-error">
                      {errors.email}
                    </p>
                  )}
                </div>

                <div className="iq-field iq-field--message" data-iq-fade>
                  <label className="iq-message-label" htmlFor={fieldId('message')}>
                    {contactContent.messageLabel}
                  </label>
                  <textarea
                    id={fieldId('message')}
                    className="iq-input iq-textarea"
                    name="message"
                    placeholder={contactContent.messagePlaceholder}
                    value={values.message}
                    onChange={(e) => setValues((v) => ({ ...v, message: e.target.value }))}
                    maxLength="5000"
                    rows="6"
                  />
                </div>

                <div className="iq-spacer" aria-hidden="true" />

                <div className={`iq-check-row ${errors.policy ? 'is-invalid' : ''}`} data-iq-fade>
                  <label className="iq-check">
                    <input
                      className="iq-check__input"
                      type="checkbox"
                      name="policy"
                      checked={values.policy}
                      onChange={(e) => setValues((v) => ({ ...v, policy: e.target.checked }))}
                      aria-invalid={errors.policy ? true : undefined}
                      aria-describedby={errors.policy ? errId('policy') : undefined}
                    />
                    <span className="iq-check__box" aria-hidden="true" />
                    <span className="iq-check__text">
                      {contactContent.privacyText}
                      <a href={contactContent.PRIVACY_URL} className="iq-check__link">
                        {contactContent.privacyLinkLabel}
                      </a>
                    </span>
                  </label>
                  {errors.policy && (
                    <p id={errId('policy')} className="iq-error">
                      {errors.policy}
                    </p>
                  )}
                </div>

                {sendError && (
                  <p className="iq-send-error" role="alert">
                    {sendError}
                  </p>
                )}

                <button type="submit" className="iq-submit" disabled={sending} data-iq-fade>
                  {sending ? contactContent.submitWaitLabel : contactContent.submitLabel}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  )

  return createPortal(dialog, document.body)
}
