import { useState, useCallback, type ChangeEvent, type DragEvent } from 'react'
import { Navbar } from '../components/Navbar'
import { Footer } from '../components/Footer'
import { ToolBreadcrumbs, ToolSeoSection } from '../components/ToolSeoSection'
import { MAX_FILE_SIZE, downloadResponseBlob, formatBytes } from '../utils/fileHelpers'
import { postPdfApi } from '../utils/pdfApiClient'

export function PdfToJpgPage() {
  const [file, setFile] = useState<File | null>(null)
  const [dpi, setDpi] = useState<'100' | '150' | '200'>('150')
  const [dragActive, setDragActive] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successInfo, setSuccessInfo] = useState<string | null>(null)

  const handleFile = useCallback((f: File) => {
    if (f.type !== 'application/pdf' && !f.name.toLowerCase().endsWith('.pdf')) {
      setError(`${f.name}: Not a PDF file`)
      return
    }
    if (f.size > MAX_FILE_SIZE) {
      setError(`${f.name}: Exceeds 25 MB limit`)
      return
    }
    setFile(f)
    setError(null)
    setSuccessInfo(null)
  }, [])

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragActive(false)
    if (e.dataTransfer.files.length > 0) handleFile(e.dataTransfer.files[0])
  }

  const onInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) handleFile(e.target.files[0])
    e.target.value = ''
  }

  const submit = async () => {
    if (!file) return
    setIsProcessing(true)
    setError(null)
    setSuccessInfo(null)
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('dpi', dpi)

      const res = await postPdfApi('/api/pdf/to-jpg', fd)
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.detail || `Server error: ${res.status}`)
      }
      const pages = Number(res.headers.get('X-Converted-Pages') || '1')
      const { filename } = await downloadResponseBlob(res, `${file.name.replace(/\.pdf$/i, '')}_jpg.zip`)
      setSuccessInfo(`Converted ${pages} page(s) to JPG (${filename}).`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to convert PDF to JPG.')
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="merge-page">
      <Navbar />
      <main className="merge-main">
        <div className="merge-container">
          <ToolBreadcrumbs route="/to-jpg" />
          <header className="merge-header">
            <h1>PDF to JPG</h1>
            <p>Render every PDF page as a high-quality JPG image.</p>
          </header>

          <div className="merge-content">
            <section className="upload-section">
              <div
                className={`upload-zone ${dragActive ? 'drag-active' : ''} ${file ? 'has-files' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragActive(true)
                }}
                onDragLeave={(e) => {
                  e.preventDefault()
                  setDragActive(false)
                }}
                onDrop={onDrop}
              >
                <input
                  type="file"
                  id="pdf-to-jpg-input"
                  accept=".pdf"
                  onChange={onInputChange}
                  disabled={isProcessing}
                  aria-label="Select PDF file"
                />
                <label htmlFor="pdf-to-jpg-input" className="upload-label">
                  <div className="upload-icon">🖼️</div>
                  <p className="upload-text">
                    {file ? `${file.name} (${formatBytes(file.size)})` : 'Drag & drop a PDF file here, or click to select'}
                  </p>
                  <p className="upload-hint">Multi-page PDFs download as a ZIP archive of JPG images</p>
                </label>
              </div>

              {file && (
                <div className="action-section">
                  <div className="tool-options-card">
                    <div className="tool-options-title">Image Quality</div>
                    <div className="tool-radio-group">
                      {([
                        ['100', 'Standard (100 DPI)'],
                        ['150', 'High (150 DPI)'],
                        ['200', 'Ultra (200 DPI)'],
                      ] as const).map(([val, label]) => (
                        <label key={val} className="tool-radio-label">
                          <input
                            type="radio"
                            name="jpg-dpi"
                            value={val}
                            checked={dpi === val}
                            onChange={() => setDpi(val)}
                            disabled={isProcessing}
                          />
                          <span>{label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {error && <div className="error-message" role="alert">{error}</div>}
              {successInfo && <div className="success-message" role="status">{successInfo}</div>}

              <div className="action-buttons" style={{ marginTop: 20 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setFile(null)
                    setError(null)
                    setSuccessInfo(null)
                  }}
                  disabled={!file || isProcessing}
                >
                  Clear File
                </button>
                <button type="button" className="btn btn-primary" onClick={submit} disabled={!file || isProcessing}>
                  {isProcessing ? 'Rendering...' : 'Convert to JPG'}
                </button>
              </div>
            </section>
          </div>

          <ToolSeoSection route="/to-jpg" />
        </div>
      </main>
      <Footer />
    </div>
  )
}
