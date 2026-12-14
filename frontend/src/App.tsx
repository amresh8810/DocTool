import { useState, lazy, Suspense } from 'react'
import { Routes, Route, Navigate, Link } from 'react-router-dom'
import { Navbar } from './components/Navbar'
import { Footer } from './components/Footer'
import { WorkYourWaySection } from './components/WorkYourWaySection'
import { ToolIcon } from './components/ToolIcon'
import { RouteSeoSync } from './components/SeoHead'
import { CATEGORIES, TOOLS, type PdfTool } from './data/tools'
import { useLanguage } from './context/useLanguage'
import './App.css'

const MergePDFPage = lazy(() => import('./pages/MergePDF').then((m) => ({ default: m.MergePDFPage })))
const SplitPDFPage = lazy(() => import('./pages/SplitPDF').then((m) => ({ default: m.SplitPDFPage })))
const CompressPDFPage = lazy(() => import('./pages/CompressPDF').then((m) => ({ default: m.CompressPDFPage })))
const PDFToWordPage = lazy(() => import('./pages/PDFToWord').then((m) => ({ default: m.PDFToWordPage })))
const ExcelPDFPage = lazy(() => import('./pages/ExcelPDF').then((m) => ({ default: m.ExcelPDFPage })))
const WorkflowsPage = lazy(() => import('./pages/Workflows').then((m) => ({ default: m.WorkflowsPage })))
const RotatePDFPage = lazy(() => import('./pages/RotatePDF').then((m) => ({ default: m.RotatePDFPage })))
const WatermarkPDFPage = lazy(() => import('./pages/WatermarkPDF').then((m) => ({ default: m.WatermarkPDFPage })))
const JpgToPdfPage = lazy(() => import('./pages/JpgToPdf').then((m) => ({ default: m.JpgToPdfPage })))
const PdfToJpgPage = lazy(() => import('./pages/PdfToJpg').then((m) => ({ default: m.PdfToJpgPage })))
const ProtectUnlockPDFPage = lazy(() => import('./pages/ProtectUnlockPDF').then((m) => ({ default: m.ProtectUnlockPDFPage })))
const OfficeConvertPDFPage = lazy(() => import('./pages/OfficeConvertPDF').then((m) => ({ default: m.OfficeConvertPDFPage })))
const HtmlToPdfPage = lazy(() => import('./pages/HtmlToPdf').then((m) => ({ default: m.HtmlToPdfPage })))
const EditPDFPage = lazy(() => import('./pages/EditPDF').then((m) => ({ default: m.EditPDFPage })))
const SignPDFPage = lazy(() => import('./pages/SignPDF').then((m) => ({ default: m.SignPDFPage })))
const SummarizePDFPage = lazy(() => import('./pages/SummarizePDF').then((m) => ({ default: m.SummarizePDFPage })))
const PrivacyPolicyPage = lazy(() => import('./pages/PrivacyPolicy').then((m) => ({ default: m.PrivacyPolicyPage })))
const KeywordResearchPage = lazy(() => import('./pages/KeywordResearch').then((m) => ({ default: m.KeywordResearchPage })))
const SitemapGeneratorPage = lazy(() => import('./pages/SitemapGenerator').then((m) => ({ default: m.SitemapGeneratorPage })))
const UserDashboardPage = lazy(() => import('./pages/UserDashboard').then((m) => ({ default: m.UserDashboardPage })))
const MobilePage = lazy(() => import('./pages/MobilePage').then((m) => ({ default: m.MobilePage })))
const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })))
const ContactPage = lazy(() => import('./pages/ContactPage').then((m) => ({ default: m.ContactPage })))
const TermsPage = lazy(() => import('./pages/TermsPage').then((m) => ({ default: m.TermsPage })))
const ResizePhotoSignaturePage = lazy(() =>
  import('./pages/ResizePhotoSignature').then((m) => ({ default: m.ResizePhotoSignaturePage })),
)
const MergeIdentityPDFPage = lazy(() =>
  import('./pages/MergeIdentityPDF').then((m) => ({ default: m.MergeIdentityPDFPage })),
)

interface NoticeState {
  title: string
  message: string
}

function HomePage() {
  const { t } = useLanguage()
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [notice, setNotice] = useState<NoticeState | null>(null)

  const filteredTools = TOOLS.filter(
    (tool) =>
      tool.id !== 'sitemap-generator' &&
      (selectedCategory === 'all' || tool.category === selectedCategory),
  )

  const handleSoonClick = (tool: PdfTool) => {
    setNotice({
      title: tool.name,
      message: `${tool.name} is coming soon. Try Merge PDF, Split PDF, Compress PDF, PDF to Word, or PDF to Excel today.`,
    })
  }

  return (
    <div className="app-shell">
      <Navbar onNotify={(title, message) => setNotice({ title, message })} />

      <main className="home-main">
        <div className="home-backdrop" aria-hidden="true">
          <div className="backdrop-arc backdrop-arc-left" />
          <div className="backdrop-arc backdrop-arc-right" />
        </div>

        <section className="hero-section">
          <h1>{t.home.heroTitle}</h1>
          <p>
            {t.home.heroSubtitle.startsWith('Convert PDF to PPT') ? (
              <>
                Convert <strong>PDF to PPT</strong>
                {t.home.heroSubtitle.slice('Convert PDF to PPT'.length)}
              </>
            ) : (
              t.home.heroSubtitle
            )}
          </p>
        </section>

        <section className="category-filters" aria-label="Tool categories">
          <div className="filter-tags">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.key}
                type="button"
                className={`filter-btn ${selectedCategory === cat.key ? 'filter-active' : ''}`}
                onClick={() => setSelectedCategory(cat.key)}
                aria-pressed={selectedCategory === cat.key}
              >
                {t.home.categories[cat.key] || cat.label}
              </button>
            ))}
          </div>
        </section>

        {notice && (
          <div className="notice-banner" role="status">
            <div className="notice-text">
              <strong>{notice.title}:</strong>
              <span>{notice.message}</span>
            </div>
            <button
              type="button"
              className="notice-close"
              onClick={() => setNotice(null)}
              aria-label="Dismiss notice"
            >
              Close
            </button>
          </div>
        )}

        <section className="tools-grid" aria-label="PDF tools">
          <div className="grid-cards">
            {filteredTools.map((tool) => {
              const isComingSoon = tool.status === 'coming-soon'
              const localized = t.tools[tool.id]
              const cardContent = (
                <>
                  <ToolIcon kind={tool.icon} />
                  <div className="tool-card-header">
                    <h2>{localized?.name || tool.name}</h2>
                    {isComingSoon && <span className="tool-status-text">Soon</span>}
                  </div>
                  <p>{localized?.desc || tool.description}</p>
                </>
              )

              if (!isComingSoon && tool.route) {
                return (
                  <Link
                    key={tool.id}
                    to={tool.route}
                    className="tool-card is-available"
                  >
                    {cardContent}
                  </Link>
                )
              }

              return (
                <button
                  key={tool.id}
                  type="button"
                  className="tool-card is-soon"
                  onClick={() => handleSoonClick(tool)}
                >
                  {cardContent}
                </button>
              )
            })}
          </div>
        </section>

        <WorkYourWaySection onNotify={(title, message) => setNotice({ title, message })} />

        <section className="seo-content-section" aria-label="About SimplPDF tools">
          <div className="seo-card">
            <h2>Welcome to SimplPDF – Your Complete Online PDF Toolkit</h2>
            <p className="seo-lead">
              SimplPDF is a fast, secure, and free web platform designed to help you handle digital documents without
              installing bulky desktop software. Whether you need to{' '}
              <Link to="/merge" className="seo-inline-link">merge PDF online</Link> before a presentation,{' '}
              <Link to="/compress" className="seo-inline-link">compress PDF online</Link> to meet email attachment
              limits, <Link to="/split" className="seo-inline-link">split PDF online</Link> to extract specific pages,
              or use our <Link to="/to-ppt" className="seo-inline-link"><strong>PDF to PPT</strong></Link> converter
              alongside <Link to="/to-word" className="seo-inline-link">Word</Link>,{' '}
              <Link to="/to-excel" className="seo-inline-link">Excel</Link>, or{' '}
              <Link to="/to-jpg" className="seo-inline-link">JPG images</Link>, SimplPDF delivers fast results right in
              your browser.
            </p>

            <h2>Explore Our Popular Free PDF Tools</h2>
            <div className="seo-highlights-grid">
              <div className="seo-highlight-card">
                <h3>Merge &amp; Split PDFs</h3>
                <p>
                  <Link to="/merge" className="seo-inline-link">Combine multiple PDF files</Link> into one clean
                  document in seconds, or <Link to="/split" className="seo-inline-link">split a large PDF</Link> into
                  individual pages or custom ranges effortlessly.
                </p>
              </div>
              <div className="seo-highlight-card">
                <h3>Compress &amp; Optimize</h3>
                <p>
                  <Link to="/compress" className="seo-inline-link">Shrink PDF file sizes</Link> instantly with Fast,
                  Balanced, Maximum, or{' '}
                  <Link to="/compress-pdf-to-100kb" className="seo-inline-link">100 KB / 200 KB portal limits</Link>{' '}
                  while preserving clear text for email sharing and form uploads.
                </p>
              </div>
              <div className="seo-highlight-card">
                <h3>Convert, Edit &amp; Secure</h3>
                <p>
                  Convert <Link to="/to-ppt" className="seo-inline-link">PDF to PPT</Link>,{' '}
                  <Link to="/to-word" className="seo-inline-link">PDF to Word</Link>,{' '}
                  <Link to="/jpg-to-pdf" className="seo-inline-link">JPG to PDF</Link>,{' '}
                  <Link to="/resize-photo-signature" className="seo-inline-link">resize photo &amp; signature</Link>,{' '}
                  <Link to="/merge-identity-pdf" className="seo-inline-link">merge identity PDFs</Link>,{' '}
                  <Link to="/sign" className="seo-inline-link">sign documents</Link>, and{' '}
                  <Link to="/protect" className="seo-inline-link">protect PDFs</Link> with 128-bit password encryption.
                </p>
              </div>
            </div>

            <h2>How It Works in 3 Simple Steps</h2>
            <ol className="seo-steps-list">
              <li>
                <strong>Select Your Tool:</strong> Choose any utility from our homepage suite such as{' '}
                <Link to="/merge" className="seo-inline-link">Merge PDF</Link>,{' '}
                <Link to="/split" className="seo-inline-link">Split PDF</Link>, or{' '}
                <Link to="/compress" className="seo-inline-link">Compress PDF</Link>.
              </li>
              <li>
                <strong>Upload Your File:</strong> Drag and drop your PDF or office document into the uploader. Large
                workflows can also be automated with <Link to="/workflows" className="seo-inline-link">PDF Workflows</Link>.
              </li>
              <li>
                <strong>Download Result:</strong> Process your document in seconds and save the output file directly to
                your device.
              </li>
            </ol>

            <h2>Why Choose SimplPDF?</h2>
            <ul className="seo-benefits-list">
              <li>
                <strong>Free &amp; No Sign-Up Required:</strong> Access all PDF tools without subscriptions,
                watermarks, or mandatory accounts.
              </li>
              <li>
                <strong>Privacy First Architecture:</strong> Documents process ephemerally in memory or directly inside
                your browser with zero permanent file storage. Read our{' '}
                <Link to="/privacy" className="seo-inline-link">Privacy &amp; File Retention Policy</Link>.
              </li>
              <li>
                <strong>Cross-Platform Ready:</strong> Works across Windows, macOS, Linux, iOS, and Android browsers,
                or explore our <Link to="/mobile" className="seo-inline-link">Mobile PDF Tools</Link>.
              </li>
            </ul>

            <h2>Frequently Asked Questions (FAQs)</h2>
            <div className="seo-faq-list">
              <div className="seo-faq-item">
                <h3>Are my uploaded files safe and private?</h3>
                <p>
                  Yes. SimplPDF processes files in temporary isolated memory with immediate cleanup after download, and
                  never stores or shares document contents.
                </p>
              </div>
              <div className="seo-faq-item">
                <h3>Do I need to install any software or plugins?</h3>
                <p>
                  No installation is required. SimplPDF runs directly in all modern web browsers across desktop and
                  mobile devices.
                </p>
              </div>
              <div className="seo-faq-item">
                <h3>Is SimplPDF completely free to use?</h3>
                <p>
                  Yes. Core tools including merge, split, compress, rotate, watermark, sign, protect, and format
                  conversions are free with no registration required.
                </p>
              </div>
              <div className="seo-faq-item">
                <h3>Can I convert PDF to PPT slides online without losing layout?</h3>
                <p>
                  Yes. Our free <strong>PDF to PPT</strong> converter transforms PDF pages into editable PowerPoint
                  (.pptx) presentations right in your browser with no watermarks.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer onNotify={(title, message) => setNotice({ title, message })} />
    </div>
  )
}

function App() {
  return (
    <>
      <RouteSeoSync />
      <Suspense
        fallback={
          <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div className="spinner" style={{ width: 28, height: 28, borderWidth: 3 }} />
          </div>
        }
      >
        <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/merge" element={<MergePDFPage />} />
        <Route path="/split" element={<SplitPDFPage />} />
        <Route path="/compress" element={<CompressPDFPage key="compress-default" />} />
        <Route
          path="/compress-pdf-to-100kb"
          element={<CompressPDFPage key="compress-100kb" defaultTargetKb={100} routePath="/compress-pdf-to-100kb" />}
        />
        <Route
          path="/compress-pdf-to-200kb"
          element={<CompressPDFPage key="compress-200kb" defaultTargetKb={200} routePath="/compress-pdf-to-200kb" />}
        />
        <Route
          path="/compress-pdf-to-500kb"
          element={<CompressPDFPage key="compress-500kb" defaultTargetKb={500} routePath="/compress-pdf-to-500kb" />}
        />
        <Route path="/resize-photo-signature" element={<ResizePhotoSignaturePage />} />
        <Route path="/merge-identity-pdf" element={<MergeIdentityPDFPage />} />
        <Route path="/to-word" element={<PDFToWordPage />} />
        <Route path="/to-excel" element={<ExcelPDFPage />} />
        <Route path="/workflows" element={<WorkflowsPage />} />
        <Route path="/rotate" element={<RotatePDFPage />} />
        <Route path="/watermark" element={<WatermarkPDFPage />} />
        <Route path="/jpg-to-pdf" element={<JpgToPdfPage />} />
        <Route path="/to-jpg" element={<PdfToJpgPage />} />
        <Route path="/protect" element={<ProtectUnlockPDFPage mode="protect" />} />
        <Route path="/unlock" element={<ProtectUnlockPDFPage mode="unlock" />} />
        <Route path="/to-ppt" element={<OfficeConvertPDFPage mode="to-ppt" />} />
        <Route path="/word-to-pdf" element={<OfficeConvertPDFPage mode="word-to-pdf" />} />
        <Route path="/excel-to-pdf" element={<OfficeConvertPDFPage mode="excel-to-pdf" />} />
        <Route path="/ppt-to-pdf" element={<OfficeConvertPDFPage mode="ppt-to-pdf" />} />
        <Route path="/html-to-pdf" element={<HtmlToPdfPage />} />
        <Route path="/edit" element={<EditPDFPage />} />
        <Route path="/sign" element={<SignPDFPage />} />
        <Route path="/summarize" element={<SummarizePDFPage />} />
        <Route path="/privacy" element={<PrivacyPolicyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/retention" element={<PrivacyPolicyPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/keyword-research" element={<KeywordResearchPage />} />
        <Route path="/sitemap-generator" element={<SitemapGeneratorPage />} />
        <Route path="/user" element={<UserDashboardPage key="user-dashboard" initialTab="dashboard" />} />
        <Route path="/user/settings" element={<UserDashboardPage key="user-settings" initialTab="tools" />} />
        <Route path="/user/profile" element={<UserDashboardPage key="user-profile" initialTab="profile" />} />
        <Route path="/user/security" element={<UserDashboardPage key="user-security" initialTab="security" />} />
        <Route path="/mobile" element={<MobilePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </>
  )
}

export default App
