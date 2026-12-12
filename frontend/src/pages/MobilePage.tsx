import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Navbar } from '../components/Navbar'
import { Footer } from '../components/Footer'
import { ToolIcon } from '../components/ToolIcon'
import { useAuth } from '../context/useAuth'
import { ToolBreadcrumbs } from '../components/ToolSeoSection'

interface NoticeState {
  title: string
  message: string
}

const TABLET_TOOLS = [
  { name: 'Merge PDF', icon: 'merge', route: '/merge' },
  { name: 'Split PDF', icon: 'split', route: '/split' },
  { name: 'Compress PDF', icon: 'compress', route: '/compress' },
  { name: 'PDF to Word', icon: 'pdf-to-word', route: '/to-word' },
  { name: 'PDF to PowerPoint', icon: 'pdf-to-ppt', route: '/to-ppt' },
  { name: 'PDF to Excel', icon: 'pdf-to-excel', route: '/to-excel' },
  { name: 'Word to PDF', icon: 'word-to-pdf', route: '/word-to-pdf' },
  { name: 'Excel to PDF', icon: 'excel-to-pdf', route: '/excel-to-pdf' },
  { name: 'PowerPoint to PDF', icon: 'ppt-to-pdf', route: '/ppt-to-pdf' },
  { name: 'Edit PDF', icon: 'edit', route: '/edit' },
  { name: 'PDF to JPG', icon: 'pdf-to-jpg', route: '/to-jpg' },
  { name: 'JPG to PDF', icon: 'jpg-to-pdf', route: '/jpg-to-pdf' },
  { name: 'Rotate PDF', icon: 'rotate', route: '/rotate' },
  { name: 'Watermark', icon: 'watermark', route: '/watermark' },
  { name: 'Unlock PDF', icon: 'unlock', route: '/unlock' },
  { name: 'Protect PDF', icon: 'protect', route: '/protect' },
  { name: 'Sign PDF', icon: 'sign', route: '/sign' },
  { name: 'Summarize PDF', icon: 'intelligence', route: '/summarize' },
]

function SimplPDFBrandMark({ small = false }: { small?: boolean }) {
  return (
    <span className={`device-brand-mark ${small ? 'small' : ''}`}>
      <span className="device-brand-docu">Simpl</span>
      <svg width={small ? 13 : 16} height={small ? 12 : 14} viewBox="0 0 24 22" fill="none" aria-hidden="true">
        <path
          d="M12 20.5s-8.5-5.3-10-10.7C.8 5.6 3.5 1.5 7.7 1.5c2.1 0 3.7 1.1 4.3 2.4.6-1.3 2.2-2.4 4.3-2.4 4.2 0 6.9 4.1 5.7 8.3-1.5 5.4-10 10.7-10 10.7z"
          fill="#E5322D"
        />
      </svg>
      <span className="device-brand-tools">PDF</span>
    </span>
  )
}

export function MobilePage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [notice, setNotice] = useState<NoticeState | null>(null)
  const [tabletNav, setTabletNav] = useState<'Home' | 'Files' | 'Tools' | 'Scanner' | 'Settings'>('Tools')

  const displayName = user?.displayName || user?.email?.split('@')[0] || 'Alex Carter'
  const initials = displayName.charAt(0).toUpperCase()

  return (
    <div className="app-shell mobile-page-shell">
      <Navbar onNotify={(title, message) => setNotice({ title, message })} />

      <main className="mobile-page-main">
        {notice && (
          <div className="notice-banner" role="status" style={{ marginTop: 18 }}>
            <div className="notice-text">
              <strong>{notice.title}:</strong>
              <span>{notice.message}</span>
            </div>
            <button type="button" className="notice-close" onClick={() => setNotice(null)}>
              Close
            </button>
          </div>
        )}

        {/* 1. Centered Hero & Tablet + Phone Device Showcase (Matching Reference Screenshot) */}
        <section className="mobile-showcase-hero">
          <div className="mobile-showcase-breadcrumbs">
            <ToolBreadcrumbs route="/mobile" />
          </div>
          <div className="mobile-showcase-header">
            <h1>SimplPDF Mobile</h1>
            <div className="mobile-store-row centered">
              <button
                type="button"
                className="store-badge-card mobile-store-btn"
                onClick={() =>
                  setNotice({
                    title: 'SimplPDF for Android',
                    message:
                      'Open SimplPDF in Chrome on Android and tap Menu -> Install App to use all PDF tools right from your home screen.',
                  })
                }
              >
                <svg width="22" height="24" viewBox="0 0 24 26" fill="none" aria-hidden="true">
                  <path d="M1.5 1.5l13.2 11.5L1.5 24.5V1.5z" fill="#4285F4" />
                  <path d="M19.8 8.8l-5.1 4.2-13.2-11.5L18.4 7.6c.6.4 1 .8 1.4 1.2z" fill="#EA4335" />
                  <path d="M14.7 13l5.1 4.2c-.4.4-.8.8-1.4 1.2L1.5 24.5 14.7 13z" fill="#34A853" />
                  <path d="M22.8 11.5c.6.5.9 1.1.9 1.5s-.3 1-.9 1.5l-3 2-5.1-4 5.1-4 3 2c0 1 0 1 0 1z" fill="#FBBC05" />
                </svg>
                <div className="store-badge-texts">
                  <span className="store-badge-small">GET IT ON</span>
                  <span className="store-badge-big">Google Play</span>
                </div>
              </button>

              <button
                type="button"
                className="store-badge-card mobile-store-btn"
                onClick={() =>
                  setNotice({
                    title: 'SimplPDF for iOS',
                    message:
                      'Open SimplPDF in Safari on iPhone or iPad and tap Share -> Add to Home Screen for instant app access.',
                  })
                }
              >
                <svg width="22" height="24" viewBox="0 0 24 26" fill="currentColor" aria-hidden="true">
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.64-.78 1.08-1.86.96-2.95-.93.04-2.06.62-2.73 1.4-.58.67-1.1 1.77-.96 2.84 1.04.08 2.1-.52 2.73-1.29z" />
                </svg>
                <div className="store-badge-texts">
                  <span className="store-badge-small">Download on the</span>
                  <span className="store-badge-big">App Store</span>
                </div>
              </button>
            </div>
          </div>

          <div className="mobile-devices-stage">
            {/* Tablet Landscape Mockup */}
            <div className="tablet-device-frame">
              <div className="tablet-device-screen">
                {/* Tablet Left Sidebar */}
                <aside className="tablet-sidebar">
                  <div className="tablet-sidebar-top-icon" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="1.8">
                      <rect x="3" y="4" width="18" height="16" rx="2" />
                      <line x1="9" y1="4" x2="9" y2="20" />
                    </svg>
                  </div>

                  <div className="tablet-user-row">
                    {user?.photoURL ? (
                      <img
                        src={user.photoURL}
                        alt={`${displayName} profile avatar`}
                        width={30}
                        height={30}
                        className="tablet-avatar-img"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <span className="tablet-avatar-fallback">{initials}</span>
                    )}
                    <div className="tablet-user-info">
                      <span className="tablet-user-tier">{user ? 'Registered' : 'Free'}</span>
                      <strong className="tablet-user-name">{displayName}</strong>
                    </div>
                  </div>

                  <div className="tablet-brand-heading">SimplPDF</div>

                  <div className="tablet-nav-list">
                    {(['Home', 'Files', 'Tools', 'Scanner', 'Settings'] as const).map((item) => (
                      <button
                        key={item}
                        type="button"
                        className={`tablet-nav-item ${tabletNav === item ? 'active' : ''}`}
                        onClick={() => {
                          setTabletNav(item)
                          if (item === 'Home') navigate('/')
                          if (item === 'Files') navigate('/user')
                          if (item === 'Scanner') navigate('/jpg-to-pdf')
                          if (item === 'Settings') navigate('/user/settings')
                        }}
                      >
                        <span className="tablet-nav-dot" aria-hidden="true" />
                        <span>{item}</span>
                      </button>
                    ))}
                  </div>
                </aside>

                {/* Tablet Right Main Grid */}
                <div className="tablet-main-pane">
                  <div className="tablet-main-topbar">
                    <SimplPDFBrandMark />
                    <div className="tablet-topbar-right">
                      <span className="tablet-mini-stack" aria-hidden="true" />
                      {user?.photoURL ? (
                        <img
                          src={user.photoURL}
                          alt={`${displayName} avatar`}
                          width={22}
                          height={22}
                          className="tablet-mini-avatar"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <span className="tablet-mini-avatar fallback">{initials}</span>
                      )}
                    </div>
                  </div>

                  <div className="tablet-tools-grid">
                    {TABLET_TOOLS.map((tool) => (
                      <button
                        key={tool.name}
                        type="button"
                        className="tablet-tool-tile"
                        onClick={() => navigate(tool.route)}
                      >
                        <span className="tablet-tool-icon">
                          <ToolIcon kind={tool.icon} />
                        </span>
                        <span className="tablet-tool-label">{tool.name}</span>
                      </button>
                    ))}
                  </div>

                  <div className="tablet-bottom-section-label">SIMPLPDF WORKFLOWS</div>
                  <div className="tablet-bottom-strip">
                    <button type="button" className="tablet-strip-tile" onClick={() => navigate('/workflows')}>
                      <ToolIcon kind="workflow" />
                    </button>
                    <button type="button" className="tablet-strip-tile" onClick={() => navigate('/html-to-pdf')}>
                      <ToolIcon kind="html-to-pdf" />
                    </button>
                    <button type="button" className="tablet-strip-tile" onClick={() => navigate('/summarize')}>
                      <ToolIcon kind="intelligence" />
                    </button>
                    <button type="button" className="tablet-strip-tile" onClick={() => navigate('/user')}>
                      <ToolIcon kind="sign" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Smartphone Portrait Mockup */}
            <div className="phone-device-frame">
              <div className="phone-device-speaker" aria-hidden="true" />
              <div className="phone-device-screen">
                <div className="phone-topbar">
                  <SimplPDFBrandMark small />
                  <span className="phone-status-dots" aria-hidden="true">•••</span>
                </div>

                <div className="phone-section-head">
                  <strong>Recent files</strong>
                  <span>Clear</span>
                </div>
                <div className="phone-docs-row">
                  {[
                    { name: 'Invoice.pdf', tint: '#fef2f2', bar: '#e5322d' },
                    { name: 'Results.pdf', tint: '#eff6ff', bar: '#2563eb' },
                    { name: 'Report.pdf', tint: '#ecfdf5', bar: '#16a34a' },
                  ].map((doc) => (
                    <div key={doc.name} className="phone-doc-card">
                      <div className="phone-doc-thumb" style={{ background: doc.tint }}>
                        <span className="phone-doc-badge" style={{ background: doc.bar }}>PDF</span>
                        <span className="phone-doc-line" />
                        <span className="phone-doc-line short" />
                      </div>
                      <span className="phone-doc-name">{doc.name}</span>
                    </div>
                  ))}
                </div>

                <div className="phone-section-head" style={{ marginTop: 12 }}>
                  <strong>Favorites</strong>
                </div>
                <div className="phone-docs-row">
                  {[
                    { name: 'Contract.pdf', tint: '#faf5ff', bar: '#9333ea' },
                    { name: 'Summary.pdf', tint: '#fff7ed', bar: '#ea580c' },
                    { name: 'About.pdf', tint: '#f1f5f9', bar: '#334155' },
                  ].map((doc) => (
                    <div key={doc.name} className="phone-doc-card">
                      <div className="phone-doc-thumb" style={{ background: doc.tint }}>
                        <span className="phone-doc-badge" style={{ background: doc.bar }}>DOC</span>
                        <span className="phone-doc-line" />
                        <span className="phone-doc-line short" />
                      </div>
                      <span className="phone-doc-name">{doc.name}</span>
                    </div>
                  ))}
                </div>

                <div className="phone-section-head" style={{ marginTop: 12 }}>
                  <strong>Recent tools</strong>
                  <Link to="/" className="phone-view-all">View all</Link>
                </div>
                <div className="phone-mini-tools">
                  {(
                    [
                      { kind: 'merge', route: '/merge' },
                      { kind: 'split', route: '/split' },
                      { kind: 'pdf-to-word', route: '/to-word' },
                      { kind: 'compress', route: '/compress' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.kind}
                      type="button"
                      className="phone-mini-tool-btn"
                      onClick={() => navigate(item.route)}
                    >
                      <ToolIcon kind={item.kind} />
                    </button>
                  ))}
                </div>

                <div className="phone-bottom-bar">
                  <Link to="/" className="phone-tab active" style={{ textDecoration: 'none' }}>Home</Link>
                  <Link to="/user" className="phone-tab" style={{ textDecoration: 'none' }}>Files</Link>
                  <Link to="/" className="phone-tab" style={{ textDecoration: 'none' }}>Tools</Link>
                  <Link to="/jpg-to-pdf" className="phone-tab" style={{ textDecoration: 'none' }}>Scan</Link>
                  <Link to="/user/settings" className="phone-tab" style={{ textDecoration: 'none' }}>Settings</Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Hero Tagline & Feature Cards */}
        <section className="mobile-features-section">
          <div className="mobile-section-inner">
            <p className="mobile-sublead">
              Scan, edit and share documents from your smartphone and tablet. Keep projects moving
              and stay productive by working with your favorite PDF tools anytime, anywhere.
            </p>
            <h2>PDF Tools for productive people</h2>
            <div className="mobile-features-grid">
              <div className="mobile-feature-card">
                <div className="mobile-feature-icon" style={{ background: '#fdf2f8', color: '#db2777' }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                  </svg>
                </div>
                <h3>PDF Editor</h3>
                <p>Include colorful comments and annotations in your PDF to highlight important information.</p>
              </div>

              <div className="mobile-feature-card">
                <div className="mobile-feature-icon" style={{ background: '#eff6ff', color: '#2563eb' }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 18h20" />
                    <path d="M5 14c2-4 5-6 7-6s1 3 3 3 3-2 4-3" />
                  </svg>
                </div>
                <h3>e-Signing and Scanner</h3>
                <p>Sign any document from your smartphone and tablet, no printing required. e-Sign and send PDFs right away.</p>
              </div>

              <div className="mobile-feature-card">
                <div className="mobile-feature-icon" style={{ background: '#ecfdf5', color: '#16a34a' }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                  </svg>
                </div>
                <h3>File manager</h3>
                <p>Keep your files organized on your device. Store your documents easily and efficiently.</p>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Portable PDF Editor & Reader Showcase Banner */}
        <section className="mobile-banner-section">
          <div className="mobile-banner-card">
            <div className="mobile-banner-copy">
              <h2>Turn your mobile device into a portable PDF Editor and Reader</h2>
              <p>
                Open any PDF straight from your phone browser, compress heavy reports before sending,
                convert scans to PDF, and add verified electronic signatures on the move.
              </p>
              <Link to="/" className="btn btn-primary" style={{ alignSelf: 'flex-start', textDecoration: 'none' }}>
                Explore all PDF tools
              </Link>
            </div>
            <div className="mobile-banner-chips" aria-hidden="true">
              <span className="mobile-pill-chip">Merge &amp; Split</span>
              <span className="mobile-pill-chip">Compress PDF</span>
              <span className="mobile-pill-chip">Sign Documents</span>
              <span className="mobile-pill-chip">JPG to PDF Scan</span>
              <span className="mobile-pill-chip">PDF to Word</span>
              <span className="mobile-pill-chip">Protect &amp; Unlock</span>
            </div>
          </div>
        </section>

        {/* 4. Streamline your document workflow (4 cards) */}
        <section className="mobile-workflow-section">
          <div className="mobile-section-inner">
            <h2>Streamline your document workflow</h2>
            <div className="mobile-workflow-grid">
              <Link to="/compress" className="mobile-workflow-card">
                <h3>Send large files</h3>
                <p>
                  Having trouble sending PDFs via email? Use the Compress PDF tool to reduce the
                  size of your file for easy sharing, without compromising on the quality.
                </p>
                <span className="mobile-workflow-link">Compress PDF →</span>
              </Link>

              <Link to="/edit" className="mobile-workflow-card">
                <h3>Annotate and Markup PDF</h3>
                <p>
                  Sometimes you need to give feedback on a document quickly. Tap Edit to start
                  adding text stamps, headers, and page numbers directly on your PDF.
                </p>
                <span className="mobile-workflow-link">Edit PDF →</span>
              </Link>

              <Link to="/sign" className="mobile-workflow-card">
                <h3>e-Sign documents</h3>
                <p>
                  No printer? No problem. To sign a document, just use the Sign PDF tool. It lets
                  you add your signature electronically, so you don&apos;t need to print anything.
                </p>
                <span className="mobile-workflow-link">Sign PDF →</span>
              </Link>

              <Link to="/jpg-to-pdf" className="mobile-workflow-card">
                <h3>Digitize your paperwork</h3>
                <p>
                  Contracts, reports, records—to digitize your documents, head to the JPG to PDF
                  tool. It&apos;s a practical, easy way to create a digital archive of your personal papers.
                </p>
                <span className="mobile-workflow-link">JPG to PDF →</span>
              </Link>
            </div>
          </div>
        </section>

        {/* 5. Bottom Solution Switcher */}
        <section className="mobile-solutions-bar">
          <div className="mobile-section-inner mobile-solutions-inner">
            <h2>Looking for another solution?</h2>
            <div className="mobile-platforms-row">
              <Link to="/mobile" className="mobile-platform-chip active">iOS</Link>
              <Link to="/mobile" className="mobile-platform-chip active">Android</Link>
              <Link to="/" className="mobile-platform-chip">MacOS</Link>
              <Link to="/" className="mobile-platform-chip">Windows</Link>
              <Link to="/" className="mobile-platform-chip">Web</Link>
            </div>
          </div>
        </section>
      </main>

      <Footer onNotify={(title, message) => setNotice({ title, message })} />
    </div>
  )
}
