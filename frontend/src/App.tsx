import { useState, lazy, Suspense } from 'react'
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import { Navbar } from './components/Navbar'
import { Footer } from './components/Footer'
import { WorkYourWaySection } from './components/WorkYourWaySection'
import { ToolIcon } from './components/ToolIcon'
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

interface NoticeState {
  title: string
  message: string
}

function HomePage() {
  const { t } = useLanguage()
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [notice, setNotice] = useState<NoticeState | null>(null)
  const navigate = useNavigate()

  const filteredTools = TOOLS.filter(
    (tool) =>
      tool.id !== 'sitemap-generator' &&
      (selectedCategory === 'all' || tool.category === selectedCategory),
  )

  const handleToolClick = (tool: PdfTool) => {
    if (tool.status === 'available' && tool.route) {
      navigate(tool.route)
      return
    }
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

        <section className="tools-grid" aria-label="PDF tools">
          <div className="grid-cards">
            {filteredTools.map((tool) => {
              const isComingSoon = tool.status === 'coming-soon'
              const localized = t.tools[tool.id]
              return (
                <button
                  key={tool.id}
                  type="button"
                  className={`tool-card ${isComingSoon ? 'is-soon' : 'is-available'}`}
                  onClick={() => handleToolClick(tool)}
                >
                  <ToolIcon kind={tool.icon} />
                  <div className="tool-card-header">
                    <h2>{localized?.name || tool.name}</h2>
                    {isComingSoon && <span className="tool-status-text">Soon</span>}
                  </div>
                  <p>{localized?.desc || tool.description}</p>
                </button>
              )
            })}
          </div>
        </section>

        <WorkYourWaySection onNotify={(title, message) => setNotice({ title, message })} />

        <section className="seo-content-section" style={{ maxWidth: '1200px', margin: '4rem auto 2rem', padding: '0 1.5rem', color: '#1e293b' }}>
          <div style={{ background: '#ffffff', borderRadius: '1.25rem', padding: '3rem 2.5rem', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.05), 0 8px 10px -6px rgba(0,0,0,0.05)', border: '1px solid #f1f5f9' }}>
            
            <h2 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '1.25rem', color: '#0f172a', letterSpacing: '-0.025em' }}>
              Welcome to SimplPDF – Your Complete Online PDF Toolkit
            </h2>
            <p style={{ fontSize: '1.1rem', lineHeight: 1.7, color: '#475569', marginBottom: '2rem' }}>
              SimplPDF is a fast, secure, and 100% free web platform designed to help you handle your digital documents without installing bulky desktop software. Whether you need to <strong>merge PDF online</strong> before a presentation, <strong>compress PDF online</strong> to meet email attachment limits, <strong>split PDF online</strong> to extract specific pages, or use our versatile <strong>PDF converter</strong> to transform documents into Word, Excel, or images, SimplPDF provides professional-grade results right inside your browser.
            </p>

            <h3 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1rem', color: '#1e293b', marginTop: '2.5rem' }}>
              Explore Our Popular Free PDF Tools
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem', marginBottom: '2.5rem' }}>
              <div style={{ background: '#f8fafc', padding: '1.5rem', borderRadius: '1rem', border: '1px solid #e2e8f0' }}>
                <h4 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.5rem' }}>Merge & Split PDFs</h4>
                <p style={{ fontSize: '0.95rem', color: '#64748b', lineHeight: 1.6, margin: 0 }}>Combine multiple PDF files into one clean document in seconds, or split a large PDF into individual pages or custom ranges effortlessly.</p>
              </div>
              <div style={{ background: '#f8fafc', padding: '1.5rem', borderRadius: '1rem', border: '1px solid #e2e8f0' }}>
                <h4 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.5rem' }}>Compress & Optimize</h4>
                <p style={{ fontSize: '0.95rem', color: '#64748b', lineHeight: 1.6, margin: 0 }}>Shrink PDF file sizes instantly while preserving high visual quality. Perfect for email sharing and web uploads.</p>
              </div>
              <div style={{ background: '#f8fafc', padding: '1.5rem', borderRadius: '1rem', border: '1px solid #e2e8f0' }}>
                <h4 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.5rem' }}>Convert & Edit</h4>
                <p style={{ fontSize: '0.95rem', color: '#64748b', lineHeight: 1.6, margin: 0 }}>Convert PDF to Word, Excel, PowerPoint, or JPG images, and easily edit text, sign documents, or add secure passwords.</p>
              </div>
            </div>

            <h3 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1rem', color: '#1e293b', marginTop: '2.5rem' }}>
              How It Works in 3 Simple Steps
            </h3>
            <ol style={{ paddingLeft: '1.25rem', fontSize: '1.05rem', lineHeight: 1.8, color: '#475569', marginBottom: '2.5rem' }}>
              <li style={{ marginBottom: '0.75rem' }}><strong>Select Your Tool:</strong> Choose any utility from our comprehensive suite on the homepage (e.g., Merge PDF, Compress PDF).</li>
              <li style={{ marginBottom: '0.75rem' }}><strong>Upload Your File:</strong> Drag and drop your PDF or document into the secure browser uploader. Files remain private on your device.</li>
              <li><strong>Download Result:</strong> Process your document instantly with a single click and save the polished file to your device.</li>
            </ol>

            <h3 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1rem', color: '#1e293b', marginTop: '2.5rem' }}>
              Why Choose SimplPDF?
            </h3>
            <ul style={{ paddingLeft: '1.25rem', fontSize: '1.05rem', lineHeight: 1.8, color: '#475569', marginBottom: '2.5rem' }}>
              <li style={{ marginBottom: '0.75rem' }}><strong>100% Free & Unlimited:</strong> Enjoy full access to all PDF tools without hidden fees, subscriptions, or watermarks.</li>
              <li style={{ marginBottom: '0.75rem' }}><strong>Privacy First:</strong> Documents are processed securely in your browser or edge worker, ensuring complete data confidentiality.</li>
              <li><strong>Lightning Fast:</strong> Optimized client-side engines execute conversions and manipulations in milliseconds.</li>
            </ul>

            <h3 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1rem', color: '#1e293b', marginTop: '2.5rem' }}>
              Frequently Asked Questions (FAQs)
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div>
                <h4 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>Are my uploaded files safe and private?</h4>
                <p style={{ fontSize: '0.95rem', color: '#64748b', lineHeight: 1.6, margin: 0 }}>Yes. SimplPDF processes your files securely with advanced client-side technologies and ephemeral edge handling. Your files are never stored or shared.</p>
              </div>
              <div>
                <h4 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>Do I need to install any software or plugins?</h4>
                <p style={{ fontSize: '0.95rem', color: '#64748b', lineHeight: 1.6, margin: 0 }}>No installation is required. SimplPDF runs directly in all modern web browsers across Windows, Mac, Linux, iOS, and Android.</p>
              </div>
              <div>
                <h4 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>Is SimplPDF completely free to use?</h4>
                <p style={{ fontSize: '0.95rem', color: '#64748b', lineHeight: 1.6, margin: 0 }}>Yes, all our tools including merge, split, compress, and conversion utilities are 100% free with no registration needed.</p>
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
        <Route path="/compress" element={<CompressPDFPage />} />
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
        <Route path="/terms" element={<PrivacyPolicyPage />} />
        <Route path="/retention" element={<PrivacyPolicyPage />} />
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
  )
}

export default App
