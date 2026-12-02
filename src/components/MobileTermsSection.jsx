import './MobileTermsSection.css'

const TERMS = [
  {
    num: '01',
    title: 'ELEGANCE',
    titleFont: 'trm-title--edit',
    text: 'A sober and silent architecture and an aesthetic sensibility expressed in materials such as oak or limestone, accompanied by an earth-toned colour palette.',
    img: '/trm/elegancia.jpg',
  },
  {
    num: '02',
    title: 'AUTHENTICI\u00ADTY',
    titleFont: 'trm-title--regular',
    text: 'A combination of elegant, sustainable and serene architecture, creating refined, efficient and harmonious spaces that integrate with their surroundings and promote quiet luxury.',
    img: '/trm/autenticidad.jpg',
  },
  {
    num: '03',
    title: 'FUNCTIONALI\u00ADTY',
    titleFont: 'trm-title--izmir',
    text: 'Open, less hierarchical spaces with a more pragmatic approach. Multifunctional and flexible zones so they can serve more than one purpose.',
    img: '/trm/funcionalidad.jpg',
  },
]

export default function MobileTermsSection() {
  return (
    <section className="trm-section" aria-label="Values" lang="en">
      {TERMS.map((term) => (
        <div key={term.num} className="trm-term">
          <div className="trm-text">{term.text}</div>

          <div className="trm-wrap-title">
            <div className="trm-num">{term.num}</div>
            <div className={`trm-title ${term.titleFont}`}>
              <span className="trm-filter">
                <span className="trm-color">{term.title}</span>
              </span>
            </div>
          </div>
        </div>
      ))}

      <div className="trm-follow">
        {TERMS.map((term) => (
          <img key={term.num} src={term.img} alt="" decoding="async" />
        ))}
      </div>
    </section>
  )
}
