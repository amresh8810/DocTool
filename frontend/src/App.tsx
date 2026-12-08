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
    </Routes>
  )
}

export default App
