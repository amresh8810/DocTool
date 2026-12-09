import { useNavigate } from 'react-router-dom'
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

function DesktopIllustration() {
  return (
    <svg viewBox="0 0 360 200" fill="none" className="work-card-svg" aria-hidden="true">
      <rect width="360" height="200" fill="#eef2f8" />
      <circle cx="295" cy="42" r="54" fill="#dfe6f2" opacity="0.7" />
      {/* Laptop frame */}
      <rect x="64" y="34" width="232" height="136" rx="10" fill="#1e2430" />
      <rect x="72" y="42" width="216" height="114" rx="5" fill="#ffffff" />
      {/* Top app bar */}
      <rect x="72" y="42" width="216" height="20" rx="4" fill="#f7f8fb" />
      <circle cx="84" cy="52" r="3" fill="#e5322d" />
      <circle cx="94" cy="52" r="3" fill="#f59e0b" />
      <circle cx="104" cy="52" r="3" fill="#22c55e" />
      {/* Batch file cards */}
      <rect x="86" y="72" width="56" height="70" rx="5" fill="#fef2f2" stroke="#fca5a5" strokeWidth="1.2" />
      <rect x="96" y="84" width="36" height="8" rx="2" fill="#e5322d" />
      <rect x="96" y="98" width="28" height="4" rx="2" fill="#d1d5db" />
      <rect x="96" y="106" width="34" height="4" rx="2" fill="#d1d5db" />
      <rect x="96" y="114" width="24" height="4" rx="2" fill="#d1d5db" />

      <rect x="152" y="72" width="56" height="70" rx="5" fill="#eff6ff" stroke="#93c5fd" strokeWidth="1.2" />
      <rect x="162" y="84" width="36" height="8" rx="2" fill="#2563eb" />
      <rect x="162" y="98" width="28" height="4" rx="2" fill="#d1d5db" />
      <rect x="162" y="106" width="34" height="4" rx="2" fill="#d1d5db" />
      <rect x="162" y="114" width="24" height="4" rx="2" fill="#d1d5db" />

      <rect x="218" y="72" width="56" height="70" rx="5" fill="#ecfdf5" stroke="#86efac" strokeWidth="1.2" />
      <rect x="228" y="84" width="36" height="8" rx="2" fill="#16a34a" />
      <rect x="228" y="98" width="28" height="4" rx="2" fill="#d1d5db" />
      <rect x="228" y="106" width="34" height="4" rx="2" fill="#d1d5db" />
      <rect x="228" y="114" width="24" height="4" rx="2" fill="#d1d5db" />
      {/* Laptop base */}
      <path d="M44 170h272l-10 10H54l-10-10z" fill="#cbd5e1" />
      <rect x="150" y="170" width="60" height="4" rx="2" fill="#94a3b8" />
    </svg>
  )
}

function MobileIllustration() {
  return (
    <svg viewBox="0 0 360 200" fill="none" className="work-card-svg" aria-hidden="true">
      <rect width="360" height="200" fill="#fdf1ef" />
      <circle cx="88" cy="146" r="64" fill="#fbe0dc" opacity="0.8" />
      {/* Smartphone */}
      <rect x="128" y="20" width="104" height="172" rx="16" fill="#1f232b" />
      <rect x="134" y="28" width="92" height="156" rx="11" fill="#ffffff" />
      <rect x="164" y="33" width="32" height="4" rx="2" fill="#1f232b" />
      {/* PDF document card on phone */}
      <rect x="144" y="46" width="72" height="42" rx="6" fill="#e5322d" />
      <text x="180" y="72" fill="#ffffff" fontSize="13" fontWeight="800" textAnchor="middle" fontFamily="sans-serif">
        PDF
      </text>
      {/* Tool action rows */}
      <rect x="144" y="98" width="72" height="20" rx="5" fill="#f5f6fa" />
      <circle cx="155" cy="108" r="4" fill="#f97316" />
      <rect x="165" y="106" width="40" height="4" rx="2" fill="#4b5563" />

      <rect x="144" y="124" width="72" height="20" rx="5" fill="#f5f6fa" />
      <circle cx="155" cy="134" r="4" fill="#22c55e" />
      <rect x="165" y="132" width="36" height="4" rx="2" fill="#4b5563" />

      <rect x="144" y="150" width="72" height="20" rx="5" fill="#f5f6fa" />
      <circle cx="155" cy="160" r="4" fill="#3b82f6" />
      <rect x="165" y="158" width="42" height="4" rx="2" fill="#4b5563" />
    </svg>
  )
}

function BusinessIllustration() {
  return (
    <svg viewBox="0 0 360 200" fill="none" className="work-card-svg" aria-hidden="true">
      <rect width="360" height="200" fill="#eef4f2" />
      <circle cx="280" cy="150" r="66" fill="#d8ebe5" opacity="0.75" />
      {/* Main workspace board */}
      <rect x="52" y="28" width="256" height="144" rx="10" fill="#ffffff" stroke="#d9e2ec" strokeWidth="1.5" />
      {/* Header strip */}
      <rect x="52" y="28" width="256" height="26" rx="10" fill="#2a2e37" />
      <rect x="68" y="38" width="54" height="6" rx="3" fill="#e5322d" />
      <circle cx="272" cy="41" r="6" fill="#60a5fa" />
      <circle cx="288" cy="41" r="6" fill="#34d399" />
      {/* Workflow nodes */}
      <rect x="72" y="74" width="60" height="36" rx="6" fill="#fff5f5" stroke="#f87171" strokeWidth="1.2" />
      <rect x="82" y="84" width="40" height="5" rx="2.5" fill="#e5322d" />
      <rect x="82" y="94" width="28" height="4" rx="2" fill="#9ca3af" />

      <path d="M132 92h18" stroke="#6b7280" strokeWidth="1.8" strokeLinecap="round" />

      <rect x="150" y="74" width="60" height="36" rx="6" fill="#f0fdf4" stroke="#4ade80" strokeWidth="1.2" />
      <rect x="160" y="84" width="40" height="5" rx="2.5" fill="#16a34a" />
      <rect x="160" y="94" width="32" height="4" rx="2" fill="#9ca3af" />

      <path d="M210 92h18" stroke="#6b7280" strokeWidth="1.8" strokeLinecap="round" />

      <rect x="228" y="74" width="60" height="36" rx="6" fill="#eff6ff" stroke="#60a5fa" strokeWidth="1.2" />
      <rect x="238" y="84" width="40" height="5" rx="2.5" fill="#2563eb" />
      <rect x="238" y="94" width="30" height="4" rx="2" fill="#9ca3af" />

      {/* Team metrics bar */}
      <rect x="72" y="124" width="216" height="32" rx="6" fill="#f8fafc" stroke="#e2e8f0" />
      <rect x="86" y="137" width="84" height="6" rx="3" fill="#334155" />
      <rect x="220" y="134" width="54" height="12" rx="4" fill="#f5b935" />
    </svg>
  )
}

export function WorkYourWaySection({ onNotify }: WorkYourWaySectionProps) {
  const { t } = useLanguage()
  const navigate = useNavigate()

  const handleDesktopClick = () => {
    if (onNotify) {
      onNotify(
        t.workYourWay.desktopTitle,
        'DocuTools works straight in your desktop browser with fast batch processing and zero installation required.',
      )
    }
  }

  const handleMobileClick = () => {
    navigate('/mobile')
  }

  const handleBusinessClick = () => {
    navigate('/workflows')
  }

  return (
    <section className="work-your-way-section" aria-labelledby="work-your-way-title">
      <div className="work-your-way-inner">
        <div className="work-your-way-header">
          <h2 id="work-your-way-title">{t.workYourWay.heading}</h2>
        </div>

        <div className="work-your-way-grid">
          <button type="button" className="work-img-card" onClick={handleDesktopClick}>
            <div className="work-img-card-media">
              <DesktopIllustration />
            </div>
            <div className="work-img-card-body">
              <div className="work-img-card-title">{t.workYourWay.desktopTitle}</div>
              <p className="work-img-card-desc">{t.workYourWay.desktopDesc}</p>
              <div className="work-img-card-footer">
                <DiagonalArrowIcon />
              </div>
            </div>
          </button>

          <button type="button" className="work-img-card" onClick={handleMobileClick}>
            <div className="work-img-card-media">
              <MobileIllustration />
            </div>
            <div className="work-img-card-body">
              <div className="work-img-card-title">{t.workYourWay.mobileTitle}</div>
              <p className="work-img-card-desc">{t.workYourWay.mobileDesc}</p>
              <div className="work-img-card-footer">
                <DiagonalArrowIcon />
              </div>
            </div>
          </button>

          <button type="button" className="work-img-card" onClick={handleBusinessClick}>
            <div className="work-img-card-media">
              <BusinessIllustration />
            </div>
            <div className="work-img-card-body">
              <div className="work-img-card-title">{t.workYourWay.businessTitle}</div>
              <p className="work-img-card-desc">{t.workYourWay.businessDesc}</p>
              <div className="work-img-card-footer">
                <DiagonalArrowIcon />
              </div>
            </div>
          </button>
        </div>
      </div>
    </section>
  )
}
