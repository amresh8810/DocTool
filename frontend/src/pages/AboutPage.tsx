import { Link } from 'react-router-dom'
import { Navbar } from '../components/Navbar'
import { Footer } from '../components/Footer'
import { ToolBreadcrumbs, ToolSeoSection } from '../components/ToolSeoSection'

export function AboutPage() {
  return (
    <div className="merge-page">
      <Navbar />

      <main className="merge-main">
        <div className="merge-container">
          <ToolBreadcrumbs route="/about" />
          <header className="merge-header">
            <h1>About SimplPDF</h1>
            <p>
              Fast, accessible online PDF tools engineered around data minimization, browser portability, and honest
              technical documentation.
            </p>
          </header>

          <article className="merge-content" style={{ textAlign: 'left', lineHeight: 1.65 }}>
            <section style={{ marginBottom: 24 }}>
              <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 10, color: 'var(--heading)' }}>
                Built for Practical Document Workflows
              </h2>
              <p style={{ color: 'var(--fg)', fontSize: 14.5, marginBottom: 10 }}>
                SimplPDF gives students, professionals, and everyday users a focused set of online PDF utilities—without
                forced registrations, watermarks, or bulky desktop installers. Every page solves a concrete task:
                combining reports, extracting page ranges, targeting portal file-size caps like 100 KB or 200 KB,
                resizing photos and signatures, or converting office documents.
              </p>
            </section>

            <section style={{ marginBottom: 24 }}>
              <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 10, color: 'var(--heading)' }}>
                Hybrid Browser &amp; Ephemeral Server Processing
              </h2>
              <ul style={{ paddingLeft: 20, margin: 0, color: 'var(--fg)', fontSize: 14.5, display: 'grid', gap: 8 }}>
                <li>
                  <strong>Standalone Edge / Browser Execution:</strong> When running on static edge hosting without an
                  external processing server, compatible tools run directly inside your browser via Web APIs,
                  <code>pdf-lib</code>, <code>pdfjs-dist</code>, and HTML5 Canvas so documents stay on your device.
                </li>
                <li>
                  <strong>Ephemeral Node.js Processing:</strong> Server-backed tools process files strictly in memory
                  buffers or isolated <code>0700</code> temporary working directories cleaned immediately once a
                  download completes or fails.
                </li>
                <li>
                  <strong>Transparent Specifications:</strong> Standard uploads support up to 25 MB per file (50 MB total
                  multi-file payload) and up to 300 PDF pages. PDF password encryption uses 128-bit PDF encryption, and
                  text-extraction tools explicitly notify you when a scanned image-only PDF requires external OCR.
                </li>
              </ul>
            </section>

            <section style={{ marginBottom: 24 }}>
              <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 10, color: 'var(--heading)' }}>
                Essential Resources &amp; Policies
              </h2>
              <div className="related-tools-grid">
                <Link to="/privacy" className="related-tool-card">
                  <span className="related-tool-title">Privacy &amp; Retention Policy →</span>
                  <span className="related-tool-desc">
                    Detailed documentation of encrypted transport, memory buffers, and automatic deletion.
                  </span>
                </Link>
                <Link to="/terms" className="related-tool-card">
                  <span className="related-tool-title">Terms of Service →</span>
                  <span className="related-tool-desc">
                    Fair use rules, technical quotas, and acceptable processing guidelines.
                  </span>
                </Link>
                <Link to="/contact" className="related-tool-card">
                  <span className="related-tool-title">Contact Support →</span>
                  <span className="related-tool-desc">
                    Report a bug, request account removal, or reach our team at support@simplpdf.com.
                  </span>
                </Link>
              </div>
            </section>
          </article>

          <ToolSeoSection route="/about" />
        </div>
      </main>

      <Footer />
    </div>
  )
}
