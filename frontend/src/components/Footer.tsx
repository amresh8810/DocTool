import { useState } from 'react'
import { Link } from 'react-router-dom'
import { SUPPORTED_LANGUAGES, useLanguage, type AppLanguage } from '../context/useLanguage'

interface FooterProps {
  onNotify?: (title: string, message: string) => void
  showTrustSection?: boolean
}

export function Footer({ onNotify, showTrustSection = true }: FooterProps) {
  const { language, setLanguage, t } = useLanguage()
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false)

  const showInfo = (title: string, message: string) => {
    if (onNotify) {
      onNotify(title, message)
    }
  }

  const handleLangSelect = (lang: AppLanguage) => {
    setLanguage(lang)
    setIsLangMenuOpen(false)
  }

  return (
    <footer className="footer-wrapper">
      {/* 1. TRUST & SECURITY SECTION (From user screenshot) */}
      {showTrustSection && (
        <section className="footer-trust-section">
          <div className="trust-inner">
            <h2 className="trust-heading">{t.footer.trustHeading}</h2>
            <p className="trust-subheading">{t.footer.trustSubheading}</p>

            <div className="trust-badges-row">
              {/* 1. 100% Private / Zero File Retention Badge */}
              <div className="trust-badge-item" title="100% Private: Processed in memory with zero permanent file storage">
                <div className="trust-ssl-shield">
                  <svg width="22" height="26" viewBox="0 0 24 28" fill="none">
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
                  <span className="ssl-title">100% PRIVATE</span>
                  <span className="ssl-subtitle">ZERO FILE RETENTION</span>
                </div>
              </div>

              {/* 2. SECURE 256-BIT SSL ENCRYPTION Badge */}
              <div className="trust-badge-item" title="256-bit SSL Secure Encryption">
                <div className="trust-ssl-shield">
                  <svg width="22" height="26" viewBox="0 0 24 28" fill="none">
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
                  <span className="ssl-title">SECURE</span>
                  <span className="ssl-subtitle">256-BIT SSL ENCRYPTION</span>
                </div>
              </div>

              {/* 3. Official PDF Document Ready Badge */}
              <div className="trust-badge-item" title="Verified Professional PDF Document Suite">
                <div className="trust-pdf-assoc">
                  <span className="pdf-assoc-squares">
                    <span className="sq sq-1" />
                    <span className="sq sq-2" />
                    <span className="sq sq-3" />
                  </span>
                  <div className="pdf-assoc-labels">
                    <span className="assoc-title">DOCUTOOLS</span>
                    <span className="assoc-subtitle">OFFICIAL PDF SUITE</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 2. MAIN DARK MULTI-COLUMN FOOTER */}
      <div className="site-dark-footer">
        <div className="dark-footer-inner">
          <div className="footer-columns-grid">
            {/* COLUMN 1: PRODUCT */}
            <div className="footer-col">
              <h3 className="footer-col-title">{t.footer.product}</h3>
              <ul className="footer-col-links">
                <li><Link to="/">{t.footer.home}</Link></li>
                <li><Link to="/merge">{t.tools.merge.name}</Link></li>
                <li><Link to="/split">{t.tools.split.name}</Link></li>
                <li><Link to="/compress">{t.tools.compress.name}</Link></li>
                <li><Link to="/to-word">{t.tools['to-word'].name}</Link></li>
                <li><Link to="/workflows">{t.dashboard.workflows}</Link></li>
              </ul>
            </div>

            {/* COLUMN 2: RESOURCES */}
            <div className="footer-col">
              <h3 className="footer-col-title">{t.footer.resources}</h3>
              <ul className="footer-col-links">
                <li><Link to="/to-excel">{t.tools['to-excel'].name}</Link></li>
                <li><Link to="/to-ppt">{t.tools['to-ppt'].name}</Link></li>
                <li><Link to="/edit">{t.tools['edit-tool'].name}</Link></li>
                <li><Link to="/sign">{t.tools.sign.name}</Link></li>
                <li><Link to="/protect">{t.tools.protect.name}</Link></li>
                <li><Link to="/unlock">{t.tools.unlock.name}</Link></li>
              </ul>
            </div>

            {/* COLUMN 3: SOLUTIONS */}
            <div className="footer-col">
              <h3 className="footer-col-title">{t.footer.solutions}</h3>
              <ul className="footer-col-links">
                <li>
                  <button type="button" className="footer-text-btn" onClick={() => showInfo('Business Solutions', 'DocuTools Enterprise enables volume PDF batch processing and high-speed pipelines.')}>
                    {t.footer.business}
                  </button>
                </li>
                <li>
                  <button type="button" className="footer-text-btn" onClick={() => showInfo('Education Solutions', 'Special free high-throughput PDF features for students, researchers, and educators.')}>
                    {t.footer.education}
                  </button>
                </li>
              </ul>
            </div>

            {/* COLUMN 4: LEGAL */}
            <div className="footer-col">
              <h3 className="footer-col-title">{t.footer.legal}</h3>
              <ul className="footer-col-links">
                <li><Link to="/retention">{t.footer.security}</Link></li>
                <li><Link to="/privacy">{t.footer.privacyPolicy}</Link></li>
                <li><Link to="/terms">{t.footer.terms}</Link></li>
                <li><Link to="/privacy#data-deletion">{t.footer.cookies}</Link></li>
              </ul>
            </div>

            {/* COLUMN 5: COMPANY */}
            <div className="footer-col">
              <h3 className="footer-col-title">{t.footer.company}</h3>
              <ul className="footer-col-links">
                <li>
                  <button type="button" className="footer-text-btn" onClick={() => showInfo('About Us', 'DocuTools brings free, fast, browser-first PDF tools to everyone worldwide.')}>
                    {t.footer.aboutUs}
                  </button>
                </li>
                <li>
                  <button type="button" className="footer-text-btn" onClick={() => showInfo('Contact Us', 'Support team is available 24/7 at support@docutools.app.')}>
                    {t.footer.contactUs}
                  </button>
                </li>
                <li>
                  <button type="button" className="footer-text-btn" onClick={() => showInfo('Blog & Guides', 'Read the latest guides on PDF compression, OCR, and document workflows.')}>
                    {t.footer.blogGuides}
                  </button>
                </li>
                <li>
                  <button type="button" className="footer-text-btn" onClick={() => showInfo('Press', 'DocuTools press kit and media assets.')}>
                    {t.footer.press}
                  </button>
                </li>
              </ul>
            </div>

            {/* COLUMN 6: APP STORE BADGES */}
            <div className="footer-col store-badges-col">
              {/* Google Play */}
              <Link to="/mobile" className="store-badge-card">
                <svg width="22" height="24" viewBox="0 0 24 26" fill="none">
                  <path d="M1.5 1.5l13.2 11.5L1.5 24.5V1.5z" fill="#4285F4" />
                  <path d="M19.8 8.8l-5.1 4.2-13.2-11.5L18.4 7.6c.6.4 1 .8 1.4 1.2z" fill="#EA4335" />
                  <path d="M14.7 13l5.1 4.2c-.4.4-.8.8-1.4 1.2L1.5 24.5 14.7 13z" fill="#34A853" />
                  <path d="M22.8 11.5c.6.5.9 1.1.9 1.5s-.3 1-.9 1.5l-3 2-5.1-4 5.1-4 3 2c0 1 0 1 0 1z" fill="#FBBC05" />
                </svg>
                <div className="store-badge-texts">
                  <span className="store-badge-small">GET IT ON</span>
                  <span className="store-badge-big">Google Play</span>
                </div>
              </Link>

              {/* App Store */}
              <Link to="/mobile" className="store-badge-card">
                <svg width="22" height="24" viewBox="0 0 24 26" fill="currentColor">
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.64-.78 1.08-1.86.96-2.95-.93.04-2.06.62-2.73 1.4-.58.67-1.1 1.77-.96 2.84 1.04.08 2.1-.52 2.73-1.29z" />
                </svg>
                <div className="store-badge-texts">
                  <span className="store-badge-small">Download on the</span>
                  <span className="store-badge-big">App Store</span>
                </div>
              </Link>

              {/* Mac App Store */}
              <button
                type="button"
                className="store-badge-card"
                onClick={() => showInfo('Mac App', 'DocuTools runs at native speed on macOS Safari and Chrome.')}
              >
                <svg width="22" height="24" viewBox="0 0 24 26" fill="currentColor">
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.64-.78 1.08-1.86.96-2.95-.93.04-2.06.62-2.73 1.4-.58.67-1.1 1.77-.96 2.84 1.04.08 2.1-.52 2.73-1.29z" />
                </svg>
                <div className="store-badge-texts">
                  <span className="store-badge-small">Download on the</span>
                  <span className="store-badge-big">Mac App Store</span>
                </div>
              </button>

              {/* Microsoft Store */}
              <button
                type="button"
                className="store-badge-card"
                onClick={() => showInfo('Windows App', 'Install DocuTools as a desktop app on Windows with 1-click.')}
              >
                <svg width="22" height="24" viewBox="0 0 24 26" fill="none">
                  <rect x="2" y="3" width="9" height="9" fill="#00A4EF" />
                  <rect x="13" y="3" width="9" height="9" fill="#00A4EF" />
                  <rect x="2" y="14" width="9" height="9" fill="#00A4EF" />
                  <rect x="13" y="14" width="9" height="9" fill="#00A4EF" />
                </svg>
                <div className="store-badge-texts">
                  <span className="store-badge-small">Get it from</span>
                  <span className="store-badge-big">Microsoft Store</span>
                </div>
              </button>
            </div>
          </div>

          {/* 3. BOTTOM BAR (Language Selector, Social Icons, Copyright) */}
          <div className="dark-footer-bottom">
            {/* Language Selector */}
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

            {/* Right side: Social Icons + Copyright (Directly matching iLovePDF screenshot) */}
            <div className="footer-bottom-right">
              {/* Social Media Icons (From user screenshot: X, Facebook, LinkedIn, Instagram, TikTok, Reddit) */}
              <div className="footer-social-row">
                {/* X / Twitter */}
                <a
                  href="https://twitter.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-social-link"
                  title="Follow us on X (Twitter)"
                  aria-label="X (Twitter)"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </a>

                {/* Facebook */}
                <a
                  href="https://facebook.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-social-link"
                  title="Follow us on Facebook"
                  aria-label="Facebook"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                  </svg>
                </a>

                {/* LinkedIn */}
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

                {/* GitHub */}
                <a
                  href="https://github.com/amresh8810"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-social-link"
                  title="View GitHub Profile"
                  aria-label="GitHub"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                  </svg>
                </a>

                {/* Instagram */}
                <a
                  href="https://instagram.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-social-link"
                  title="Follow us on Instagram"
                  aria-label="Instagram"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                  </svg>
                </a>

                {/* Reddit */}
                <a
                  href="https://reddit.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-social-link"
                  title="Follow us on Reddit"
                  aria-label="Reddit"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.703zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.197-2.512-.73a.326.326 0 0 0-.232-.095z" />
                  </svg>
                </a>
              </div>

              {/* Copyright Note */}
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
