import { Link } from 'react-router-dom'
import { useLanguage } from '../context/useLanguage'

interface WorkYourWaySectionProps {
  onNotify?: (title: string, message: string) => void
}

function DiagonalArrowIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path
        d="M9.33301 22.6663L22.6663 9.33301M22.6663 9.33301H9.33301M22.6663 9.33301V22.6663"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function WorkYourWaySection({ onNotify: _onNotify }: WorkYourWaySectionProps) {
  const { t } = useLanguage()

  return (
    <section className="work-your-way-section" aria-labelledby="work-your-way-title">
      <div className="work-your-way-inner">
        <div className="work-your-way-header">
          <h2 id="work-your-way-title">{t.workYourWay.heading}</h2>
        </div>

        <div className="work-your-way-grid">
          <Link to="/about" className="work-img-card">
            <div className="work-img-card-media">
              <img
                src="/images/pdf-to-ppt-converter.webp"
                alt="Convert PDF to PPT slides online with SimplPDF desktop web tools"
                className="work-card-svg"
                width={720}
                height={400}
                loading="lazy"
                decoding="async"
              />
            </div>
            <div className="work-img-card-body">
              <div className="work-img-card-title">{t.workYourWay.desktopTitle}</div>
              <p className="work-img-card-desc">{t.workYourWay.desktopDesc}</p>
              <div className="work-img-card-footer">
                <DiagonalArrowIcon />
              </div>
            </div>
          </Link>

          <Link to="/mobile" className="work-img-card">
            <div className="work-img-card-media">
              <img
                src="/images/simplpdf-mobile-pdf-tools.webp"
                alt="SimplPDF mobile PDF to PPT and document editor on smartphone"
                className="work-card-svg"
                width={720}
                height={400}
                loading="lazy"
                decoding="async"
              />
            </div>
            <div className="work-img-card-body">
              <div className="work-img-card-title">{t.workYourWay.mobileTitle}</div>
              <p className="work-img-card-desc">{t.workYourWay.mobileDesc}</p>
              <div className="work-img-card-footer">
                <DiagonalArrowIcon />
              </div>
            </div>
          </Link>

          <Link to="/workflows" className="work-img-card">
            <div className="work-img-card-media">
              <img
                src="/images/simplpdf-workflows-automation.webp"
                alt="Automated PDF workflows including merge, compress, and PDF to PPT"
                className="work-card-svg"
                width={720}
                height={400}
                loading="lazy"
                decoding="async"
              />
            </div>
            <div className="work-img-card-body">
              <div className="work-img-card-title">{t.workYourWay.businessTitle}</div>
              <p className="work-img-card-desc">{t.workYourWay.businessDesc}</p>
              <div className="work-img-card-footer">
                <DiagonalArrowIcon />
              </div>
            </div>
          </Link>
        </div>
      </div>
    </section>
  )
}
