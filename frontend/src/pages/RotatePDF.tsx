import { useState, useCallback, type ChangeEvent, type DragEvent } from 'react'
import { Navbar } from '../components/Navbar'
import { Footer } from '../components/Footer'
import { ToolBreadcrumbs, ToolSeoSection } from '../components/ToolSeoSection'
import { MAX_FILE_SIZE, downloadResponseBlob, formatBytes } from '../utils/fileHelpers'
import { postPdfApi } from '../utils/pdfApiClient'

export function RotatePDFPage() {
  const [file, setFile] = useState<File | null>(null)
  const [angle, setAngle] = useState<'90' | '180' | '270'>('90')
  const [pages, setPages] = useState('all')
  const [dragActive, setDragActive] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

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
    setSuccess(false)
  }, [])

  const onDrop = useCallback(
    (e: DragEvent) => {
      e.preventDefault()
      setDragActive(false)
      if (e.dataTransfer.files.length > 0) handleFile(e.dataTransfer.files[0])
    },
    [handleFile],
  )

  const onInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) handleFile(e.target.files[0])
    e.target.value = ''
  }

  const submit = async () => {
    if (!file) return
    setIsProcessing(true)
    setError(null)
    setSuccess(false)
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('angle', angle)
      fd.append('pages', pages.trim() || 'all')

      const res = await postPdfApi('/api/pdf/rotate', fd)
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.detail || `Server error: ${res.status}`)
      }
      await downloadResponseBlob(res, `${file.name.replace(/\.pdf$/i, '')}_rotated.pdf`)
      setSuccess(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to rotate PDF.')
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="merge-page">
      <Navbar />
      <main className="merge-main">
        <div className="merge-container">
          <ToolBreadcrumbs route="/rotate" />
          <header className="merge-header">
            <h1>Rotate PDF</h1>
            <p>Rotate all pages or selected page ranges clockwise in seconds.</p>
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
                  id="rotate-pdf-input"
                  accept=".pdf"
                  onChange={onInputChange}
                  disabled={isProcessing}
                  aria-label="Select PDF file"
                />
                <label htmlFor="rotate-pdf-input" className="upload-label">
                  <div className="upload-icon">↻</div>
                  <p className="upload-text">
                    {file ? `${file.name} (${formatBytes(file.size)})` : 'Drag & drop a PDF file here, or click to select'}
                  </p>
                  <p className="upload-hint">Select one PDF file (max 25 MB)</p>
                </label>
              </div>

              {file && (
                <div className="action-section">
                  <div className="tool-options-card">
                    <div className="tool-options-title">Rotation Settings</div>
                    <div className="tool-radio-group">
                      {(['90', '180', '270'] as const).map((deg) => (
                        <label key={deg} className="tool-radio-label">
                          <input
                            type="radio"
                            name="rotate-angle"
                            value={deg}
                            checked={angle === deg}
                            onChange={() => setAngle(deg)}
                            disabled={isProcessing}
                          />
                          <span>{deg}° Clockwise</span>
                        </label>
                      ))}
                    </div>
                    <div className="tool-field">
                      <label htmlFor="rotate-pages">Pages to rotate (e.g. all, or 1-3, 5)</label>
                      <input
                        id="rotate-pages"
                        type="text"
                        className="page-range-input"
                        value={pages}
                        onChange={(e) => setPages(e.target.value)}
                        placeholder="all"
                        disabled={isProcessing}
                      />
                    </div>
                  </div>
                </div>
              )}

              {error && <div className="error-message" role="alert">{error}</div>}
              {success && (
                <div className="success-message" role="status">
                  PDF rotated successfully! Your download should start automatically.
                </div>
              )}

              <div className="action-buttons" style={{ marginTop: 20 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setFile(null)
                    setError(null)
                    setSuccess(false)
                  }}
                  disabled={!file || isProcessing}
                >
                  Clear File
                </button>
                <button type="button" className="btn btn-primary" onClick={submit} disabled={!file || isProcessing}>
                  {isProcessing ? 'Rotating...' : 'Rotate PDF'}
                </button>
              </div>
            </section>
          </div>

          <ToolSeoSection route="/rotate" />
        </div>
      </main>
      <Footer />
    </div>
  )
}
