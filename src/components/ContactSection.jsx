import { useRef, useState } from 'react'
import './ContactSection.css'

/* "Get in touch" section, rebuilt from the Nabilissa reference form block
   (form-box / form-head / form-body). Site palette + fonts, reference
   layout / type scale / effects. Client-side only: nothing is sent
   anywhere. */

const SOCIALS = ['Instagram', 'Facebook', 'Youtube', 'Linkedin', 'Pinterest']
const PURPOSES = ['Purpose 1', 'Purpose 2', 'Purpose 3']

const MAGIC_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function RollLink({ children }) {
  /* two-line roll-over: the text slides up, the duplicate slides in */
  return (
    <span className="git-link">
      <span className="git-link-text">{children}</span>
      <span className="git-link-text" aria-hidden="true">{children}</span>
    </span>
  )
}

export default function ContactSection() {
  const [values, setValues] = useState({ name: '', email: '', purpose: '', message: '' })
  const [errors, setErrors] = useState({})
  const [sent, setSent] = useState(false)
  const [open, setOpen] = useState(false)
  const [focused, setFocused] = useState({})
  const dropdownRef = useRef(null)
  const selectRef = useRef(null)

  const setValue = (key) => (e) => {
    const v = e.target.value
    setValues((prev) => ({ ...prev, [key]: v }))
    setErrors((prev) => (prev[key] ? { ...prev, [key]: false } : prev))
  }

  const setDropdown = (v) => {
    setValues((prev) => ({ ...prev, purpose: v }))
    setErrors((prev) => (prev.purpose ? { ...prev, purpose: false } : prev))
    setOpen(false)
    selectRef.current?.focus()
  }

  const validate = () => {
    const next = {}
    if (!values.name.trim()) next.name = true
    if (!MAGIC_RE.test(values.email.trim())) next.email = true
    if (!values.purpose) next.purpose = true
    if (!values.message.trim()) next.message = true
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!validate()) {
      const first = ['name', 'email', 'purpose', 'message'].find((k) => errors[k] || (k === 'name' && !values.name.trim()) || (k === 'email' && !MAGIC_RE.test(values.email.trim())) || (k === 'purpose' && !values.purpose) || (k === 'message' && !values.message.trim()))
      const el = document.getElementById(first === 'purpose' ? 'git-purpose-select' : `git-${first}`)
      el?.focus()
      return
    }
    // TODO: send the payload to the real backend/API here.
    // { name, email, purpose, message }
    setSent(true)
    setValues({ name: '', email: '', purpose: '', message: '' })
    setErrors({})
  }

  const handleKeyDown = (e) => {
    if (!open) return
    if (e.key === 'Escape') {
      setOpen(false)
      selectRef.current?.focus()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      const idx = Math.max(PURPOSES.indexOf(values.purpose), 0)
      setValues((prev) => ({ ...prev, purpose: PURPOSES[(idx + 1) % PURPOSES.length] }))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      const idx = PURPOSES.indexOf(values.purpose)
      const next = idx <= 0 ? PURPOSES.length - 1 : idx - 1
      setValues((prev) => ({ ...prev, purpose: PURPOSES[next] }))
    }
  }

  const focusField = (key) => () => setFocused((prev) => ({ ...prev, [key]: true }))
  const blurField = (key) => () => setFocused((prev) => ({ ...prev, [key]: false }))

  const labelActive = (key) => focused[key] || Boolean(values[key])
  const fieldClass = (key) => `git-field${errors[key] ? ' git-error' : ''}`

  return (
    <section id="contact" className="ct git-contact" aria-labelledby="git-title">
      <div className="git-box">
        <div className="git-head">
          <div className="git-title" aria-label="Let Ideas Take Shape">
            <h2 id="git-title" className="git-h1-thin">Let</h2>
            <div className="git-shine git-h1-book">Ideas</div>
            <h2 className="git-h1-thin">Take</h2>
            <h2 className="git-h1-thin">Shape</h2>
          </div>
        </div>

        <div className="git-body">
          <div className="git-contact">
            <div className="git-contact-item git-contact-phone">
              <p className="git-contact-title">Phone</p>
              <a className="git-bold" href="#">
                <RollLink>+91123456789</RollLink>
                <span className="git-whatsapp">(whatsapp)</span>
              </a>
            </div>

            <div className="git-contact-item git-contact-mail">
              <p className="git-contact-title">Mail</p>
              <a className="git-bold" href="#">
                <RollLink>info@desaiassociates.com</RollLink>
              </a>
            </div>

            <div className="git-contact-item git-contact-offices">
              <p className="git-contact-title">Offices</p>
              <p className="git-bold">HQ in Vadodara</p>
            </div>

            <div className="git-contact-item git-contact-socials">
              <p className="git-contact-title">Socials</p>
              {SOCIALS.map((s) => (
                <a key={s} className="git-bold" href="#">
                  <RollLink>{s}</RollLink>
                </a>
              ))}
            </div>
          </div>

          <form className="git-form" noValidate onSubmit={handleSubmit} onKeyDown={handleKeyDown}>
            <div className="git-fields">
              <div className={fieldClass('name')}>
                <label htmlFor="git-name" className={`git-label${labelActive('name') ? ' active' : ''}`}>Name</label>
                <input
                  id="git-name"
                  name="name"
                  type="text"
                  className="git-input"
                  value={values.name}
                  onChange={setValue('name')}
                  onFocus={focusField('name')}
                  onBlur={blurField('name')}
                />
              </div>

              <div className={fieldClass('email')}>
                <label htmlFor="git-email" className={`git-label${labelActive('email') ? ' active' : ''}`}>Email</label>
                <input
                  id="git-email"
                  name="email"
                  type="email"
                  className="git-input"
                  value={values.email}
                  onChange={setValue('email')}
                  onFocus={focusField('email')}
                  onBlur={blurField('email')}
                />
              </div>

              <div className={fieldClass('purpose')}>
                <div className="git-dropdown" ref={dropdownRef}>
                  <button
                    id="git-purpose-select"
                    type="button"
                    className="git-select"
                    aria-haspopup="listbox"
                    aria-expanded={open}
                    onClick={() => setOpen((o) => !o)}
                    onBlur={(e) => {
                      if (open && !e.currentTarget.contains(e.relatedTarget)) setOpen(false)
                    }}
                  >
                    <span className={`git-select-value${labelActive('purpose') ? ' active' : ''}`}>{values.purpose || 'Purpose'}</span>
                    <svg className="git-chevron" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                      <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1" />
                    </svg>
                  </button>
                  <ul className="git-options" role="listbox" aria-label="Purpose" hidden={!open}>
                    {PURPOSES.map((p) => (
                      <li
                        key={p}
                        role="option"
                        aria-selected={values.purpose === p}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => setDropdown(p)}
                      >
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className={fieldClass('message')}>
                <label htmlFor="git-message" className={`git-label${labelActive('message') ? ' active' : ''}`}>Message</label>
                <textarea
                  id="git-message"
                  name="message"
                  className="git-textarea"
                  value={values.message}
                  onChange={setValue('message')}
                  onFocus={focusField('message')}
                  onBlur={blurField('message')}
                />
              </div>
            </div>

            <div className={`git-btns${sent ? ' sent' : ''}`}>
              <div className="git-btnanim-box">
                <button type="submit" className="git-anim git-black git-btnanim">
                  <span className="git-btn-decor" aria-hidden="true">
                    <svg className="git-icon" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M8.78109 5.33327L5.20509 1.75726L6.14789 0.814453L11.3334 5.99993L6.14789 11.1853L5.20509 10.2425L8.78109 6.6666H0.666687V5.33327H8.78109Z" fill="#0B0B0B" />
                    </svg>
                  </span>
                  <span className="git-btn-wrap">
                    <span className="git-btn-text">submit</span>
                    <span className="git-btn-text" aria-hidden="true">submit</span>
                  </span>
                </button>
              </div>

              <div className="git-sent" aria-hidden="true">
                <svg className="git-icon" viewBox="0 0 14 14" fill="none">
                  <path d="M12.8332 7.78248C12.4682 7.65351 12.0756 7.58333 11.6665 7.58333C9.73351 7.58333 8.1665 9.15034 8.1665 11.0833C8.1665 11.4924 8.23668 11.8851 8.36565 12.25H1.74984C1.42767 12.25 1.1665 11.9888 1.1665 11.6667V2.33333C1.1665 2.01117 1.42767 1.75 1.74984 1.75H12.2498C12.572 1.75 12.8332 2.01117 12.8332 2.33333V7.78248ZM7.03519 6.81502L3.29405 3.63866L2.53896 4.52801L7.04248 8.35164L11.4649 4.52443L10.7014 3.64224L7.03519 6.81502ZM11.0832 12.8333L9.0208 10.771L9.84575 9.94601L11.0832 11.1834L13.1455 9.121L13.9705 9.94601L11.0832 12.8333Z" fill="#F1F1F1" />
                </svg>
                <span>sent</span>
              </div>
            </div>
          </form>
        </div>
      </div>
    </section>
  )
}
