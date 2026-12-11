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
