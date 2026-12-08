import { useState } from 'react'
import { Routes, Route, useNavigate } from 'react-router-dom'
import { Navbar } from './components/Navbar'
import { Footer } from './components/Footer'
import { ToolIcon } from './components/ToolIcon'
import { CATEGORIES, TOOLS, type PdfTool } from './data/tools'
import { MergePDFPage } from './pages/MergePDF'
import { SplitPDFPage } from './pages/SplitPDF'
import { CompressPDFPage } from './pages/CompressPDF'
import { PDFToWordPage } from './pages/PDFToWord'
import { ExcelPDFPage } from './pages/ExcelPDF'
import { WorkflowsPage } from './pages/Workflows'
import { RotatePDFPage } from './pages/RotatePDF'
import { WatermarkPDFPage } from './pages/WatermarkPDF'
import { JpgToPdfPage } from './pages/JpgToPdf'
import { PdfToJpgPage } from './pages/PdfToJpg'
import { ProtectUnlockPDFPage } from './pages/ProtectUnlockPDF'
import { OfficeConvertPDFPage } from './pages/OfficeConvertPDF'
import { HtmlToPdfPage } from './pages/HtmlToPdf'
import { EditPDFPage } from './pages/EditPDF'
import { SignPDFPage } from './pages/SignPDF'
import { SummarizePDFPage } from './pages/SummarizePDF'
import { PrivacyPolicyPage } from './pages/PrivacyPolicy'
import { KeywordResearchPage } from './pages/KeywordResearch'
import './App.css'

interface NoticeState {
  title: string
  message: string
}

function HomePage() {
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [notice, setNotice] = useState<NoticeState | null>(null)
  const navigate = useNavigate()

  const filteredTools = TOOLS.filter(
    (tool) => selectedCategory === 'all' || tool.category === selectedCategory,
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
          <h1>Every tool you need to work with PDFs in one place</h1>
          <p>
            Every tool you need to use PDFs, at your fingertips. All are 100% FREE and easy to
            use! Merge, split, compress, convert, rotate, unlock and watermark PDFs with just a
            few clicks.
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
                {cat.label}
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
              return (
                <button
                  key={tool.id}
                  type="button"
                  className={`tool-card ${isComingSoon ? 'is-soon' : 'is-available'}`}
                  onClick={() => handleToolClick(tool)}
                >
                  <ToolIcon kind={tool.icon} />
                  <div className="tool-card-header">
                    <h2>{tool.name}</h2>
                    {isComingSoon && <span className="tool-status-text">Soon</span>}
                  </div>
                  <p>{tool.description}</p>
                </button>
              )
            })}
          </div>
        </section>

        <section className="seo-keywords-section" style={{ maxWidth: '1100px', margin: '4rem auto 2rem', padding: '0 1.5rem' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1e293b', marginBottom: '1rem' }}>
            Popular Online PDF Tools & Searches
          </h2>
          <p style={{ fontSize: '0.9rem', color: '#64748b', lineHeight: 1.6, marginBottom: '1rem' }}>
            DocuTools is your all-in-one free browser-based PDF suite. Easily perform tasks like merge pdf online free, compress pdf file size online below 100 kb, convert pdf to word docx, word to pdf converter online 100% free, edit pdf text online, and convert excel to pdf online free without email.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {[
              'PDF tools',
              'Free PDF tools',
              'Online PDF tools',
              'PDF converter',
              'PDF editor online',
              'Merge PDF',
              'Split PDF',
              'Compress PDF',
              'PDF to Word',
              'Word to PDF',
              'PDF to JPG',
              'JPG to PDF',
              'PDF to Excel',
              'PDF to PowerPoint',
              'Edit PDF online',
              'Organize PDF',
              'Remove PDF pages',
              'Rotate PDF',
              'Unlock PDF',
              'Protect PDF',
              'Sign PDF',
              'OCR PDF',
              'AI PDF summarizer',
              'PDF translator',
              'Free PDF converter online',
              'Merge PDF files online free',
              'Compress PDF without losing quality',
              'Convert PDF to Word free online',
              'Edit PDF online without downloading software',
              'Split PDF pages online free',
              'Convert JPG images to PDF',
              'Extract pages from PDF online',
              'Summarize PDF using AI',
            ].map((kw) => (
              <span
                key={kw}
                style={{
                  background: '#f1f5f9',
                  color: '#475569',
                  fontSize: '0.8rem',
                  padding: '0.35rem 0.75rem',
                  borderRadius: '9999px',
                  border: '1px solid #e2e8f0',
                  fontWeight: 500,
                }}
              >
                {kw}
              </span>
            ))}
          </div>
        </section>
      </main>

      <Footer onNotify={(title, message) => setNotice({ title, message })} />
    </div>
  )
}

function App() {
  return (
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
      <Route path="/keyword-research" element={<KeywordResearchPage />} />
    </Routes>
  )
}

export default App
