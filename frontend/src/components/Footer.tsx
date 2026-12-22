import { useState } from 'react'
import { Link } from 'react-router-dom'
import { SUPPORTED_LANGUAGES, useLanguage, type AppLanguage } from '../context/useLanguage'

interface FooterProps {
  onNotify?: (title: string, message: string) => void
  showTrustSection?: boolean
}

export function Footer({ showTrustSection = true }: FooterProps) {
  const { language, setLanguage, t } = useLanguage()
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false)

  const handleLangSelect = (lang: AppLanguage) => {
    setLanguage(lang)
    setIsLangMenuOpen(false)
  }

  return (
    <footer className="footer-wrapper">
      {showTrustSection && (
        <section className="footer-trust-section">
          <div className="trust-inner">
            <h2 className="trust-heading">{t.footer.trustHeading}</h2>
            <p className="trust-subheading">{t.footer.trustSubheading}</p>

            <div className="trust-badges-row">
              <div className="trust-badge-item" title="Standalone edge runs in your browser; server mode processes in memory or temporary directories removed after the request completes">
                <div className="trust-ssl-shield">
                  <svg width="22" height="26" viewBox="0 0 24 28" fill="none" aria-hidden="true">
                    <path
                      d="M12 2a9 9 0 0 0-9 9c0 6.5 6 12.5 9 14 3-1.5 9-7.5 9-14a9 9 0 0 0-9-9z"
                      fill="#2b303c"
                      stroke="#4285f4"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M12 9a2.5 2.5 0 0 0-2.5 2.5V13h5v-1.5A2.5 2.5 0 0 0 12 9z"
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                    <rect x="8.5" y="13" width="7" height="5.5" rx="1.2" fill="#22c55e" />
                  </svg>
                </div>
                <div className="trust-ssl-labels">
                  <span className="ssl-title">EPHEMERAL HANDLING</span>
                  <span className="ssl-subtitle">NO APP DOC ARCHIVE</span>
                </div>
              </div>

              <div className="trust-badge-item" title="HTTPS / TLS encrypted transport">
                <div className="trust-ssl-shield">
                  <svg width="22" height="26" viewBox="0 0 24 28" fill="none" aria-hidden="true">
                    <path
                      d="M12 1L2 5v9c0 7.5 4.3 12.5 10 14 5.7-1.5 10-6.5 10-14V5L12 1z"
                      fill="#333842"
                      stroke="#22c55e"
                      strokeWidth="1.5"
                    />
                    <path d="M8 13.5l3 3 5-5" stroke="#22c55e" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <div className="trust-ssl-labels">
                  <span className="ssl-title">HTTPS / TLS</span>
                  <span className="ssl-subtitle">ENCRYPTED TRANSPORT</span>
                </div>
              </div>

              <div className="trust-badge-item" title="Standards-compatible PDF processing">
                <div className="trust-pdf-assoc">
                  <span className="pdf-assoc-squares">
                    <span className="sq sq-1" />
                    <span className="sq sq-2" />
                    <span className="sq sq-3" />
                  </span>
                  <div className="pdf-assoc-labels">
                    <span className="assoc-title">SIMPLPDF</span>
                    <span className="assoc-subtitle">ONLINE PDF TOOLKIT</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      <div className="site-dark-footer">
        <div className="dark-footer-inner">
          <div className="footer-columns-grid">
            <div className="footer-col">
              <h3 className="footer-col-title">{t.footer.product}</h3>
              <ul className="footer-col-links">
                <li><Link to="/">{t.footer.home}</Link></li>
                <li><Link to="/merge">{t.tools.merge.name}</Link></li>
                <li><Link to="/split">{t.tools.split.name}</Link></li>
                <li><Link to="/compress">{t.tools.compress.name}</Link></li>
                <li><Link to="/to-word">{t.tools['to-word'].name}</Link></li>
                <li><Link to="/to-ppt">{t.tools['to-ppt'].name}</Link></li>
              </ul>
            </div>

            <div className="footer-col">
              <h3 className="footer-col-title">{t.footer.resources}</h3>
              <ul className="footer-col-links">
                <li><Link to="/compress-pdf-to-100kb">Compress to 100 KB</Link></li>
                <li><Link to="/compress-pdf-to-200kb">Compress to 200 KB</Link></li>
                <li><Link to="/resize-photo-signature">Resize Photo &amp; Sign</Link></li>
                <li><Link to="/merge-identity-pdf">Merge Identity PDF</Link></li>
                <li><Link to="/sign">{t.tools.sign.name}</Link></li>
                <li><Link to="/protect">{t.tools.protect.name}</Link></li>
              </ul>
            </div>

            <div className="footer-col">
              <h3 className="footer-col-title">{t.footer.solutions}</h3>
              <ul className="footer-col-links">
                <li><Link to="/workflows">PDF Workflows</Link></li>
                <li><Link to="/compress-pdf-to-500kb">Compress to 500 KB</Link></li>
                <li><Link to="/to-excel">{t.tools['to-excel'].name}</Link></li>
                <li><Link to="/ppt-to-pdf">{t.tools['ppt-to-pdf'].name}</Link></li>
                <li><Link to="/jpg-to-pdf">{t.tools['jpg-to-pdf'].name}</Link></li>
                <li><Link to="/mobile">Mobile Web Access</Link></li>
              </ul>
            </div>

            <div className="footer-col">
              <h3 className="footer-col-title">{t.footer.legal}</h3>
              <ul className="footer-col-links">
                <li><Link to="/retention">{t.footer.security}</Link></li>
                <li><Link to="/privacy">{t.footer.privacyPolicy}</Link></li>
                <li><Link to="/terms">{t.footer.terms}</Link></li>
                <li><Link to="/privacy#data-deletion">Data Deletion Policy</Link></li>
              </ul>
            </div>

            <div className="footer-col">
              <h3 className="footer-col-title">{t.footer.company}</h3>
              <ul className="footer-col-links">
                <li><Link to="/about">{t.footer.aboutUs}</Link></li>
                <li><Link to="/contact">{t.footer.contactUs}</Link></li>
                <li><Link to="/sitemap-generator">XML Sitemap Tool</Link></li>
                <li><Link to="/keyword-research">PDF Keywords</Link></li>
              </ul>
            </div>

            <div className="footer-col store-badges-col">
              <Link to="/mobile" className="store-badge-card">
                <svg width="22" height="24" viewBox="0 0 24 26" fill="none" aria-hidden="true">
                  <rect x="4" y="2" width="16" height="22" rx="3" stroke="#34d399" strokeWidth="2" />
                  <circle cx="12" cy="20" r="1.4" fill="#34d399" />
                </svg>
                <div className="store-badge-texts">
                  <span className="store-badge-small">IOS &amp; ANDROID</span>
                  <span className="store-badge-big">Mobile Web App</span>
                </div>
              </Link>

              <Link to="/workflows" className="store-badge-card">
                <svg width="22" height="24" viewBox="0 0 24 26" fill="none" aria-hidden="true">
                  <rect x="2" y="4" width="20" height="14" rx="2.5" stroke="#60a5fa" strokeWidth="2" />
                  <path d="M8 22h8" stroke="#60a5fa" strokeWidth="2" strokeLinecap="round" />
                </svg>
                <div className="store-badge-texts">
                  <span className="store-badge-small">NO INSTALL REQUIRED</span>
                  <span className="store-badge-big">Desktop Workflows</span>
                </div>
              </Link>
            </div>
          </div>

          <div className="dark-footer-bottom">
            <div className="footer-lang-wrapper">
              <button
                type="button"
                className="footer-lang-btn"
                onClick={() => setIsLangMenuOpen(!isLangMenuOpen)}
                aria-expanded={isLangMenuOpen}
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="lang-globe-icon"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="10" />
                  <line x1="2" y1="12" x2="22" y2="12" />
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                </svg>
                <span>{language}</span>
                <svg
                  width="10"
                  height="10"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={`lang-chevron ${isLangMenuOpen ? 'open' : ''}`}
                  aria-hidden="true"
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>
              {isLangMenuOpen && (
                <div className="footer-lang-dropdown">
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <button
                      key={l}
                      type="button"
                      className={`lang-option ${language === l ? 'active' : ''}`}
                      onClick={() => handleLangSelect(l)}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="footer-bottom-right">
              <div className="footer-social-row">
                <Link
                  to="/contact"
                  className="footer-social-link"
                  title="Contact Support"
                  aria-label="Contact SimplPDF"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path d="m3 7 9 6 9-6" />
                  </svg>
                </Link>

                <a
                  href="https://www.linkedin.com/in/amresh-kumar-8451162a6/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-social-link"
                  title="Connect on LinkedIn"
                  aria-label="LinkedIn"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 10.9v8.37H9.2V10.9H6.46M7.83 6.32a1.64 1.64 0 0 0-1.66 1.64 1.63 1.63 0 0 0 1.66 1.63 1.63 1.63 0 0 0 1.64-1.63c0-.9-.73-1.64-1.64-1.64z" />
                  </svg>
                </a>

                <a
                  href="https://github.com/amresh8810/DocTool"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-social-link"
                  title="View GitHub Repository"
                  aria-label="GitHub"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                  </svg>
                </a>
              </div>

              <div className="footer-copyright-note">
                {t.footer.copyright}
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
