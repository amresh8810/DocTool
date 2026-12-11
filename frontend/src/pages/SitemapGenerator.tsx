import { useState } from 'react'
import { Navbar } from '../components/Navbar'
import { Footer } from '../components/Footer'

const DEFAULT_ROUTES = [
  { path: '/', priority: '1.0', changefreq: 'daily' },
  { path: '/merge', priority: '0.9', changefreq: 'weekly' },
  { path: '/split', priority: '0.9', changefreq: 'weekly' },
  { path: '/compress', priority: '0.9', changefreq: 'weekly' },
  { path: '/to-word', priority: '0.9', changefreq: 'weekly' },
  { path: '/to-excel', priority: '0.9', changefreq: 'weekly' },
  { path: '/workflows', priority: '0.8', changefreq: 'weekly' },
  { path: '/keyword-research', priority: '0.8', changefreq: 'weekly' },
  { path: '/sitemap-generator', priority: '0.8', changefreq: 'weekly' },
  { path: '/rotate', priority: '0.8', changefreq: 'monthly' },
  { path: '/watermark', priority: '0.8', changefreq: 'monthly' },
  { path: '/jpg-to-pdf', priority: '0.8', changefreq: 'monthly' },
  { path: '/to-jpg', priority: '0.8', changefreq: 'monthly' },
  { path: '/protect', priority: '0.8', changefreq: 'monthly' },
  { path: '/unlock', priority: '0.8', changefreq: 'monthly' },
  { path: '/to-ppt', priority: '0.8', changefreq: 'monthly' },
  { path: '/word-to-pdf', priority: '0.8', changefreq: 'monthly' },
  { path: '/excel-to-pdf', priority: '0.8', changefreq: 'monthly' },
  { path: '/ppt-to-pdf', priority: '0.8', changefreq: 'monthly' },
  { path: '/html-to-pdf', priority: '0.8', changefreq: 'monthly' },
  { path: '/edit', priority: '0.8', changefreq: 'monthly' },
  { path: '/sign', priority: '0.8', changefreq: 'monthly' },
  { path: '/summarize', priority: '0.8', changefreq: 'monthly' },
  { path: '/privacy', priority: '0.5', changefreq: 'yearly' },
  { path: '/terms', priority: '0.5', changefreq: 'yearly' },
]

const currentDate = new Date().toISOString().split('T')[0]

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function normalizeHttpOrigin(rawInput: string): { valid: boolean; origin: string } {
  const trimmed = rawInput.trim()
  if (!trimmed) return { valid: false, origin: 'https://simplpdf.com' }
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { valid: false, origin: 'https://simplpdf.com' }
    }
    return { valid: true, origin: parsed.origin }
  } catch {
    return { valid: false, origin: 'https://simplpdf.com' }
  }
}

export function SitemapGeneratorPage() {
  const [domain, setDomain] = useState('https://simplpdf.com')
  const [copied, setCopied] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  const { valid: domainValid, origin: safeOrigin } = normalizeHttpOrigin(domain)

  const generatedXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${DEFAULT_ROUTES.map(
  (route) => `  <url>
    <loc>${escapeXml(`${safeOrigin}${route.path}`)}</loc>
    <lastmod>${currentDate}</lastmod>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>
  </url>`,
).join('\n')}
</urlset>`

  const handleCopy = () => {
    if (!domainValid) {
      setNotice('Please enter a valid http:// or https:// base domain URL first.')
      return
    }
    void navigator.clipboard.writeText(generatedXml)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleDownload = () => {
    if (!domainValid) {
      setNotice('Please enter a valid http:// or https:// base domain URL first.')
      return
    }
    const blob = new Blob([generatedXml], { type: 'application/xml' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'sitemap.xml'
    a.rel = 'noopener noreferrer'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    setNotice('sitemap.xml downloaded successfully!')
    setTimeout(() => setNotice(null), 3000)
  }

  return (
    <div className="app-shell">
      <Navbar />
      <main className="merge-main">
        <div className="merge-container">
          <div className="merge-header">
            <h1>Automated XML Sitemap Generator</h1>
            <p>Generate clean, optimized XML sitemaps for search engine crawling and keyword ranking.</p>
          </div>

          <div className="merge-content">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div className="tool-field">
                <label htmlFor="domain-input">Website Base Domain URL</label>
                <input
                  id="domain-input"
                  type="url"
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  placeholder="https://yourwebsite.com"
                  style={{
                    padding: '0.75rem 1rem',
                    borderRadius: '0.5rem',
                    border: `1px solid ${domainValid ? '#cbd5e1' : '#dc2626'}`,
                    fontSize: '1rem',
                    outline: 'none',
                  }}
                />
                {!domainValid && (
                  <p className="error-message" role="alert" style={{ marginTop: 8 }}>
                    Enter a valid http:// or https:// domain URL (preview defaults to https://simplpdf.com).
                  </p>
                )}
              </div>

              <div className="tool-field">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <label>Generated XML Sitemap ({DEFAULT_ROUTES.length} URLs)</label>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="btn btn-secondary"
                      style={{ padding: '0.4rem 0.9rem', fontSize: '0.85rem' }}
                    >
                      {copied ? 'Copied XML!' : 'Copy XML'}
                    </button>
                    <button
                      type="button"
                      onClick={handleDownload}
                      className="btn btn-primary"
                      style={{ padding: '0.4rem 0.9rem', fontSize: '0.85rem' }}
                    >
                      Download sitemap.xml
                    </button>
                  </div>
                </div>

                <textarea
                  readOnly
                  value={generatedXml}
                  className="tool-textarea"
                  style={{
                    height: '320px',
                    fontFamily: 'ui-monospace, monospace',
                    fontSize: '0.85rem',
                    backgroundColor: '#0f172a',
                    color: '#38bdf8',
                    padding: '1rem',
                    borderRadius: '0.5rem',
                  }}
                />
              </div>

              {notice && <div className="success-message">{notice}</div>}

              <div style={{ background: '#f8fafc', padding: '1.25rem', borderRadius: '0.5rem', border: '1px solid #e2e8f0', fontSize: '0.9rem', color: '#475569', lineHeight: 1.6 }}>
                <strong>SEO Tip:</strong> Upload the downloaded <code>sitemap.xml</code> to the root directory of your web server (e.g. <code>https://simplpdf.com/sitemap.xml</code>) and submit it via Google Search Console to index all your PDF tools and keywords instantly.
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
