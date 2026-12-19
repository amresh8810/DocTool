import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Navbar } from '../components/Navbar'
import { Footer } from '../components/Footer'
import { ToolBreadcrumbs } from '../components/ToolSeoSection'

export function PrivacyPolicyPage() {
  const location = useLocation()

  useEffect(() => {
    const hash = location.hash.replace('#', '')
    const routeTarget =
      location.pathname === '/terms'
        ? 'terms-of-service'
        : location.pathname === '/retention'
          ? 'file-retention'
          : hash
    if (routeTarget) {
      const el = document.getElementById(routeTarget)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    }
  }, [location.pathname, location.hash])

  return (
    <div className="merge-page">
      <Navbar />

      <main className="merge-main">
        <div className="merge-container">
          <ToolBreadcrumbs route={location.pathname} />
          <header className="merge-header">
            <h1>Privacy, Retention &amp; Terms Policy</h1>
            <p>
              Accurate, transparent documentation of how SimplPDF processes files, deletes temporary artifacts,
              protects accounts, and governs service usage.
            </p>
          </header>

          <article className="merge-content" style={{ textAlign: 'left', lineHeight: 1.65 }}>
            <nav
              aria-label="Policy sections"
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 8,
                marginBottom: 24,
                paddingBottom: 14,
                borderBottom: '1px solid var(--border)',
              }}
            >
              <a href="#privacy" className="btn btn-secondary" style={{ fontSize: 13, padding: '6px 12px', textDecoration: 'none' }}>
                Privacy Policy
              </a>
              <a href="#file-retention" className="btn btn-secondary" style={{ fontSize: 13, padding: '6px 12px', textDecoration: 'none' }}>
                File Retention &amp; Auto-Deletion
              </a>
              <a href="#data-deletion" className="btn btn-secondary" style={{ fontSize: 13, padding: '6px 12px', textDecoration: 'none' }}>
                Data Deletion Policy
              </a>
              <a href="#cookies" className="btn btn-secondary" style={{ fontSize: 13, padding: '6px 12px', textDecoration: 'none' }}>
                Cookies &amp; Storage
              </a>
              <a href="#terms-of-service" className="btn btn-secondary" style={{ fontSize: 13, padding: '6px 12px', textDecoration: 'none' }}>
                Terms of Service
              </a>
            </nav>

            <section id="privacy" style={{ marginBottom: 26 }}>
              <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 10, color: 'var(--heading)' }}>
                1. Privacy Policy
              </h2>
              <p style={{ color: 'var(--fg)', fontSize: 14.5, marginBottom: 10 }}>
                SimplPDF is designed around data minimization. You can use PDF tools without creating an account or
                providing personal information.
              </p>
              <ul style={{ paddingLeft: 20, margin: 0, color: 'var(--fg)', fontSize: 14.5, display: 'grid', gap: 6 }}>
                <li>
                  <strong>Encrypted Transport:</strong> All uploads and downloads are transmitted over HTTPS/TLS, with
                  HTTP Strict Transport Security (HSTS) enabled in production.
                </li>
                <li>
                  <strong>Zero Document Content Logging:</strong> Server logs record only non-sensitive operational and
                  security telemetry (such as HTTP status codes, rate-limit events, and signature validation failures).
                  Document contents, passwords, and authentication tokens are never written to logs.
                </li>
                <li>
                  <strong>No Third-Party Selling or AI Training:</strong> Uploaded documents are never sold, shared for
                  advertising, or used to train external AI models.
                </li>
                <li>
                  <strong>Optional Account Sync:</strong> If you voluntarily sign in with Google or Email/Password via
                  Firebase Authentication (with email verification), only your user ID, display name, verified email
                  address, optional avatar URL, and saved{' '}
                  <Link to="/workflows" style={{ color: 'var(--accent)', fontWeight: 600 }}>
                    Workflow presets
                  </Link>{' '}
                  are stored in Cloud Firestore under strict owner-only security rules.
                </li>
              </ul>
            </section>

            <section id="file-retention" style={{ marginBottom: 26 }}>
              <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 10, color: 'var(--heading)' }}>
                2. File Retention &amp; Automatic Deletion Policy
              </h2>
              <p style={{ color: 'var(--fg)', fontSize: 14.5, marginBottom: 10 }}>
                SimplPDF enforces automatic ephemeral handling for every uploaded and generated file:
              </p>
              <ul style={{ paddingLeft: 20, margin: 0, color: 'var(--fg)', fontSize: 14.5, display: 'grid', gap: 6 }}>
                <li>
                  <strong>Client-Side Browser Processing (Zero Upload on Edge):</strong> When running on our standalone
                  Cloudflare edge deployment without an external compute backend, documents stay entirely inside your own
                  browser memory and are never uploaded across the network.
                </li>
                <li>
                  <strong>In-Memory Server Processing (Zero Disk Storage):</strong> When connected to our Node.js API,
                  Merge, Split, Compress, Rotate, Watermark, Edit, Sign, Summarize, JPG-to-PDF, PDF-to-Word, PDF-to-Excel,
                  PDF-to-PPT, Word/Excel/PPT-to-PDF, and HTML-to-PDF process uploaded files directly in memory buffers
                  and stream the result straight to your browser response without writing uploaded PDFs to persistent disk
                  or object buckets.
                </li>
                <li>
                  <strong>Isolated Temporary Storage (PDF-to-JPG, Protect, Unlock on Server):</strong> Server operations
                  that invoke Ghostscript write temporary working files into a freshly generated, permission-restricted (
                  <code>0700</code>) random directory per request. A deterministic <code>finally</code> cleanup handler
                  deletes the temporary directory immediately when processing finishes or errors out.
                </li>
                <li>
                  <strong>Maximum Retention Window:</strong> No uploaded document or output artifact is retained beyond the
                  active request lifecycle (always under our 1-hour maximum temporary retention threshold), and all API
                  responses explicitly enforce <code>Cache-Control: no-store, private</code> so intermediary proxies and
                  CDNs never cache private document downloads.
                </li>
              </ul>
            </section>

            <section id="data-deletion" style={{ marginBottom: 26 }}>
              <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 10, color: 'var(--heading)' }}>
                3. Data Deletion Policy
              </h2>
              <p style={{ color: 'var(--fg)', fontSize: 14.5, marginBottom: 10 }}>
                Because uploaded files are automatically deleted upon request completion, no manual deletion request is
                needed for documents. For optional account and browser preference data, you retain full control:
              </p>
              <ul style={{ paddingLeft: 20, margin: 0, color: 'var(--fg)', fontSize: 14.5, display: 'grid', gap: 6 }}>
                <li>
                  <strong>Workflow Presets:</strong> Delete individual saved workflows anytime from the{' '}
                  <Link to="/workflows" style={{ color: 'var(--accent)', fontWeight: 600 }}>
                    Workflows
                  </Link>{' '}
                  page. Deletes execute immediately against your private Cloud Firestore collection.
                </li>
                <li>
                  <strong>Browser Storage:</strong> Signed-out workflow presets and UI preferences stored in{' '}
                  <code>localStorage</code> can be cleared anytime via browser site settings or by signing out.
                </li>
                <li>
                  <strong>Account Removal:</strong> To request full deletion of your authentication record and cloud user
                  profile document, contact <code>support@simplpdf.com</code> from your verified account address.
                </li>
              </ul>
            </section>

            <section id="cookies" style={{ marginBottom: 26 }}>
              <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 10, color: 'var(--heading)' }}>
                4. Cookies &amp; Browser Storage
              </h2>
              <p style={{ color: 'var(--fg)', fontSize: 14.5, marginBottom: 10 }}>
                SimplPDF does <strong>not</strong> use advertising cookies, cross-site tracking pixels, or third-party
                behavioral analytics. Only minimal, functional browser storage is used:
              </p>
              <ul style={{ paddingLeft: 20, margin: 0, color: 'var(--fg)', fontSize: 14.5, display: 'grid', gap: 6 }}>
                <li>
                  <strong>UI Preferences (<code>localStorage</code>):</strong> Keys such as <code>docutools_lang</code>{' '}
                  and <code>docutools_user_prefs</code> remember your selected interface language and local preferences
                  solely on your device.
                </li>
                <li>
                  <strong>Guest Workflow Presets (<code>localStorage</code>):</strong> When you are signed out, any
                  custom PDF workflow presets you save are stored locally in your browser until you delete them or sign
                  in to sync them to your account.
                </li>
                <li>
                  <strong>Optional Sign-In Session Storage:</strong> If you choose to sign in via Google or
                  Email/Password, Firebase Authentication uses browser storage to keep your session active and secure
                  across refreshes. Signing out clears the active session token.
                </li>
              </ul>
            </section>

            <section id="terms-of-service" style={{ marginBottom: 24 }}>
              <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 10, color: 'var(--heading)' }}>
                5. Terms of Service
              </h2>
              <ul style={{ paddingLeft: 20, margin: 0, color: 'var(--fg)', fontSize: 14.5, display: 'grid', gap: 6 }}>
                <li>
                  <strong>Permitted Use:</strong> You may use SimplPDF only to process files you own or are authorized
                  to modify.
                </li>
                <li>
                  <strong>Prohibited Activity:</strong> Uploading malware, executable payloads masquerading as PDFs,
                  archive bombs, malformed exploit PDFs, or attempting unauthorized automated scraping, credential
                  stuffing, or denial-of-service attacks is strictly prohibited and automatically blocked.
                </li>
                <li>
                  <strong>Technical Quotas:</strong> To preserve fair availability, requests are subject to file size
                  limits (default 25 MB per file, 50 MB per request), page limits (max 300 PDF pages; 50 rendered pages
                  for PDF-to-JPG), concurrency limits, and per-IP rate limiting.
                </li>
                <li>
                  <strong>Service Availability:</strong> Tools are provided on an &ldquo;as is&rdquo; basis. Always keep
                  backup copies of irreplaceable source documents before converting, compressing, or encrypting them.
                </li>
              </ul>
            </section>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 12,
                paddingTop: 16,
                borderTop: '1px solid var(--border)',
              }}
            >
              <span style={{ fontSize: 13, color: 'var(--muted)' }}>Last updated: December 2026</span>
              <Link to="/" className="btn btn-primary">
                Back to All PDF Tools
              </Link>
            </div>
          </article>
        </div>
      </main>

      <Footer />
    </div>
  )
}
