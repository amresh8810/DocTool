import { Link } from 'react-router-dom'
import { Navbar } from '../components/Navbar'
import { Footer } from '../components/Footer'
import { ToolBreadcrumbs } from '../components/ToolSeoSection'

export function TermsPage() {
  return (
    <div className="merge-page">
      <Navbar />

      <main className="merge-main">
        <div className="merge-container">
          <ToolBreadcrumbs route="/terms" />
          <header className="merge-header">
            <h1>Terms of Service</h1>
            <p>
              Clear rules governing permitted usage, technical limits, security protections, and service scope across
              SimplPDF online tools.
            </p>
          </header>

          <article className="merge-content" style={{ textAlign: 'left', lineHeight: 1.65 }}>
            <section style={{ marginBottom: 24 }}>
              <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 10, color: 'var(--heading)' }}>
                1. Permitted Use &amp; Ownership
              </h2>
              <p style={{ color: 'var(--fg)', fontSize: 14.5, marginBottom: 10 }}>
                SimplPDF provides online browser and server utilities for merging, splitting, compressing, converting,
                editing, signing, and securing PDFs and images. You may process only documents and images that you own
                or are legally authorized to edit or decrypt.
              </p>
            </section>

            <section style={{ marginBottom: 24 }}>
              <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 10, color: 'var(--heading)' }}>
                2. Prohibited Activity &amp; Security Filtering
              </h2>
              <ul style={{ paddingLeft: 20, margin: 0, color: 'var(--fg)', fontSize: 14.5, display: 'grid', gap: 6 }}>
                <li>
                  Uploading executable binaries masquerading as PDFs, malformed archive bombs, path-traversal filenames,
                  or PDFs embedding active script/launch actions is prohibited and automatically rejected.
                </li>
                <li>
                  Automated abuse, scraping, password-guessing attacks against encrypted files, or attempts to bypass
                  rate limits are blocked cleanly at the API gateway.
                </li>
              </ul>
            </section>

            <section style={{ marginBottom: 24 }}>
              <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 10, color: 'var(--heading)' }}>
                3. Technical File &amp; Rate Quotas
              </h2>
              <ul style={{ paddingLeft: 20, margin: 0, color: 'var(--fg)', fontSize: 14.5, display: 'grid', gap: 6 }}>
                <li>Individual uploaded files are capped at 25 MB, with a 50 MB total limit on multi-file requests.</li>
                <li>
                  PDF processing supports up to 300 pages per document (up to 50 rendered pages for PDF-to-JPG and
                  browser target-size raster compression).
                </li>
                <li>
                  Requests are subject to concurrency controls and per-IP rate limiting (including strict throttling on
                  password unlock attempts).
                </li>
              </ul>
            </section>

            <section style={{ marginBottom: 24 }}>
              <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 10, color: 'var(--heading)' }}>
                4. Availability &amp; Backup Responsibility
              </h2>
              <p style={{ color: 'var(--fg)', fontSize: 14.5, marginBottom: 10 }}>
                SimplPDF tools are provided &ldquo;as is&rdquo; without permanent cloud archival of uploaded documents.
                Because processed artifacts are temporary and discarded upon request completion, always retain original
                copies of irreplaceable documents and record any encryption password you set—SimplPDF does not store
                passwords and cannot recover forgotten passphrases.
              </p>
            </section>

            <section style={{ marginBottom: 24 }}>
              <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 10, color: 'var(--heading)' }}>
                5. Privacy &amp; Contact
              </h2>
              <p style={{ color: 'var(--fg)', fontSize: 14.5, marginBottom: 10 }}>
                Document handling and account preferences are detailed in our{' '}
                <Link to="/privacy" className="seo-inline-link">
                  Privacy &amp; File Retention Policy
                </Link>
                . For legal or support inquiries, visit our{' '}
                <Link to="/contact" className="seo-inline-link">
                  Contact page
                </Link>{' '}
                or email <code>support@simplpdf.com</code>.
              </p>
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
