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
          <p>{t.home.heroSubtitle}</p>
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

        <section className="tools-grid" aria-labelledby="all-pdf-tools-heading">
          <h2 id="all-pdf-tools-heading" className="home-section-heading">All PDF Tools</h2>
          <div className="grid-cards">
            {filteredTools.map((tool) => {
              const isComingSoon = tool.status === 'coming-soon'
              const localized = t.tools[tool.id]
              const cardContent = (
                <>
                  <ToolIcon kind={tool.icon} />
                  <div className="tool-card-header">
                    <h3>{localized?.name || tool.name}</h3>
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

        <section className="exam-tools-section" aria-labelledby="exam-forms-heading">
          <div className="exam-tools-inner">
            <h2 id="exam-forms-heading" className="home-section-heading">PDF Tools for Exam &amp; Government Forms</h2>
            <p className="exam-tools-subtitle">
              Quickly prepare documents for online portals with exact KB limits, photo and signature sizing, and single-sheet ID scans.
            </p>
            <div className="exam-tools-grid">
              <Link to="/compress-pdf-to-100kb" className="exam-tool-link">
                <strong>Compress PDF to 100 KB</strong>
                <span>Meet strict 100 KB upload limits for single-page forms.</span>
              </Link>
              <Link to="/compress-pdf-to-200kb" className="exam-tool-link">
                <strong>Compress PDF to 200 KB</strong>
                <span>Shrink scanned certificates and resumes under 200 KB.</span>
              </Link>
              <Link to="/compress-pdf-to-500kb" className="exam-tool-link">
                <strong>Compress PDF to 500 KB</strong>
                <span>Optimize multi-page PDF documents under 500 KB.</span>
              </Link>
              <Link to="/resize-photo-signature" className="exam-tool-link">
                <strong>Resize Photo &amp; Signature</strong>
                <span>Match exact pixel dimensions and KB limits in your browser.</span>
              </Link>
              <Link to="/merge-identity-pdf" className="exam-tool-link">
                <strong>Merge Identity PDF</strong>
                <span>Place front and back ID card scans onto one A4 PDF page.</span>
              </Link>
            </div>
          </div>
        </section>

        <WorkYourWaySection onNotify={(title, message) => setNotice({ title, message })} />

        <section className="seo-content-section" aria-label="About SimplPDF tools">
          <div className="seo-card">
            <h2>Welcome to SimplPDF – Your Complete Online PDF Toolkit</h2>
            <p className="seo-lead">
              SimplPDF is a fast, free web platform built to handle everyday document tasks without installing desktop
              software. Whether you need to <Link to="/merge" className="seo-inline-link">merge PDF online</Link>,{' '}
              <Link to="/compress" className="seo-inline-link">compress PDF online</Link> for email or portal limits,{' '}
              <Link to="/split" className="seo-inline-link">split PDF online</Link>,{' '}
              <Link to="/rotate" className="seo-inline-link">rotate PDF pages</Link>, add a{' '}
              <Link to="/watermark" className="seo-inline-link">watermark</Link>, or convert files to{' '}
              <Link to="/to-word" className="seo-inline-link">Word</Link>,{' '}
              <Link to="/to-excel" className="seo-inline-link">Excel</Link>,{' '}
              <Link to="/to-ppt" className="seo-inline-link">PowerPoint</Link>, or{' '}
              <Link to="/to-jpg" className="seo-inline-link">JPG images</Link>, every tool runs free with no sign-up
              needed.
            </p>

            <h2>Explore Our Popular Free PDF Tools</h2>
            <div className="seo-highlights-grid">
              <div className="seo-highlight-card">
                <h3>Merge, Split &amp; Rotate PDFs</h3>
                <p>
                  <Link to="/merge" className="seo-inline-link">Combine multiple PDF files</Link> into one document,{' '}
                  <Link to="/split" className="seo-inline-link">split a large PDF</Link> into separate pages or ranges,
                  or <Link to="/rotate" className="seo-inline-link">rotate sideways pages</Link> cleanly.
                </p>
              </div>
              <div className="seo-highlight-card">
                <h3>Compress &amp; Optimize</h3>
                <p>
                  <Link to="/compress" className="seo-inline-link">Shrink PDF file sizes</Link> with Fast, Balanced,
                  Maximum, or target{' '}
                  <Link to="/compress-pdf-to-100kb" className="seo-inline-link">100 KB</Link>,{' '}
                  <Link to="/compress-pdf-to-200kb" className="seo-inline-link">200 KB</Link>, and{' '}
                  <Link to="/compress-pdf-to-500kb" className="seo-inline-link">500 KB</Link> limits for form uploads.
                </p>
              </div>
              <div className="seo-highlight-card">
                <h3>Convert, Edit &amp; Secure</h3>
                <p>
                  Convert <Link to="/to-word" className="seo-inline-link">PDF to Word</Link>,{' '}
                  <Link to="/to-ppt" className="seo-inline-link">PDF to PPT</Link>,{' '}
                  <Link to="/to-excel" className="seo-inline-link">PDF to Excel</Link>, or{' '}
                  <Link to="/jpg-to-pdf" className="seo-inline-link">JPG to PDF</Link>. You can also{' '}
                  <Link to="/watermark" className="seo-inline-link">add watermarks</Link>,{' '}
                  <Link to="/sign" className="seo-inline-link">sign documents</Link>, and{' '}
                  <Link to="/protect" className="seo-inline-link">protect PDFs</Link> with a password.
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
                <strong>Add Your File:</strong> Drag and drop your PDF, image, or office document into the tool. Multi-step
                tasks can also be chained with <Link to="/workflows" className="seo-inline-link">PDF Workflows</Link>.
              </li>
              <li>
                <strong>Download Result:</strong> Process your document and save the output file directly to your device.
              </li>
            </ol>

            <h2>Why Choose SimplPDF?</h2>
            <ul className="seo-benefits-list">
              <li>
                <strong>Free &amp; No Sign-Up Required:</strong> Use every PDF tool without subscriptions, watermarks,
                or mandatory accounts.
              </li>
              <li>
                <strong>Transparent File Handling:</strong> Resize Photo &amp; Signature and Sitemap Generator always run
                in your browser. Other tools run in your browser on standalone edge hosting, or over HTTPS in server mode
                using memory buffers or temporary <code>0700</code> directories removed after processing. Read our{' '}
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
                <h3>Are files processed in my browser or uploaded to a server?</h3>
                <p>
                  Resize Photo &amp; Signature and Sitemap Generator always run entirely in your browser. All other PDF
                  and Office tools run in your browser on the standalone edge deployment (no server upload); when a
                  Node.js backend server is connected, files are uploaded over HTTPS and processed in memory or in
                  temporary <code>0700</code> directories removed in a cleanup handler when the request finishes.
                </p>
              </div>
              <div className="seo-faq-item">
                <h3>Do I need to install any software or plugins?</h3>
                <p>
                  No installation is required. SimplPDF runs in modern web browsers across desktop and mobile devices.
                </p>
              </div>
              <div className="seo-faq-item">
                <h3>Is SimplPDF free and do I need to sign up?</h3>
                <p>
                  Yes. All PDF tools—including <Link to="/merge" className="seo-inline-link">merge</Link>,{' '}
                  <Link to="/split" className="seo-inline-link">split</Link>,{' '}
                  <Link to="/compress" className="seo-inline-link">compress</Link>,{' '}
                  <Link to="/rotate" className="seo-inline-link">rotate</Link>,{' '}
                  <Link to="/watermark" className="seo-inline-link">watermark</Link>,{' '}
                  <Link to="/sign" className="seo-inline-link">sign</Link>,{' '}
                  <Link to="/protect" className="seo-inline-link">protect</Link>, and format conversions—are free with
                  no sign-up required. Signing in is optional and only used to sync saved workflow presets across
                  devices.
                </p>
              </div>
              <div className="seo-faq-item">
                <h3>Which tools work best for exam and government form uploads?</h3>
                <p>
                  Use <Link to="/compress-pdf-to-100kb" className="seo-inline-link">Compress to 100 KB</Link>,{' '}
                  <Link to="/compress-pdf-to-200kb" className="seo-inline-link">200 KB</Link>, or{' '}
                  <Link to="/compress-pdf-to-500kb" className="seo-inline-link">500 KB</Link> to meet PDF size limits,{' '}
                  <Link to="/resize-photo-signature" className="seo-inline-link">Resize Photo &amp; Signature</Link> to
                  match exact pixel and KB requirements in your browser, and{' '}
                  <Link to="/merge-identity-pdf" className="seo-inline-link">Merge Identity PDF</Link> to combine front
                  and back ID scans onto one A4 page.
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
