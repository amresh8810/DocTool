import { useState, useCallback, type ChangeEvent, type DragEvent } from 'react'
import { Navbar } from '../components/Navbar'
import { Footer } from '../components/Footer'
import { ToolBreadcrumbs, ToolSeoSection } from '../components/ToolSeoSection'
import { MAX_FILE_SIZE, downloadResponseBlob, formatBytes } from '../utils/fileHelpers'
import { postPdfApi } from '../utils/pdfApiClient'

export function WatermarkPDFPage() {
  const [file, setFile] = useState<File | null>(null)
  const [text, setText] = useState('CONFIDENTIAL')
  const [position, setPosition] = useState<'diagonal' | 'top' | 'bottom'>('diagonal')
  const [color, setColor] = useState<'gray' | 'red' | 'blue' | 'black'>('gray')
  const [opacity, setOpacity] = useState('0.3')
  const [fontSize, setFontSize] = useState('48')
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
    if (!text.trim()) {
      setError('Enter watermark text.')
      return
    }
    setIsProcessing(true)
    setError(null)
    setSuccess(false)
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('text', text.trim())
      fd.append('position', position)
      fd.append('color', color)
      fd.append('opacity', opacity)
      fd.append('fontSize', fontSize)

      const res = await postPdfApi('/api/pdf/watermark', fd)
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.detail || `Server error: ${res.status}`)
      }
      await downloadResponseBlob(res, `${file.name.replace(/\.pdf$/i, '')}_watermarked.pdf`)
      setSuccess(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to apply watermark.')
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="merge-page">
      <Navbar />
      <main className="merge-main">
        <div className="merge-container">
          <ToolBreadcrumbs route="/watermark" />
          <header className="merge-header">
            <h1>Watermark PDF</h1>
            <p>Stamp a custom text watermark across all pages of your PDF.</p>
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
                  id="watermark-pdf-input"
                  accept=".pdf"
                  onChange={onInputChange}
                  disabled={isProcessing}
                  aria-label="Select PDF file"
                />
                <label htmlFor="watermark-pdf-input" className="upload-label">
                  <div className="upload-icon">💧</div>
                  <p className="upload-text">
                    {file ? `${file.name} (${formatBytes(file.size)})` : 'Drag & drop a PDF file here, or click to select'}
                  </p>
                  <p className="upload-hint">Select one PDF file (max 25 MB)</p>
                </label>
              </div>

              {file && (
                <div className="action-section">
                  <div className="tool-options-card">
                    <div className="tool-options-title">Watermark Options</div>
                    <div className="tool-field">
                      <label htmlFor="wm-text">Watermark Text</label>
                      <input
                        id="wm-text"
                        type="text"
                        className="page-range-input"
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        disabled={isProcessing}
                      />
                    </div>
                    <div className="tool-form-grid">
                      <div className="tool-field">
                        <label htmlFor="wm-pos">Placement</label>
                        <select
                          id="wm-pos"
                          className="page-range-input"
                          value={position}
                          onChange={(e) => setPosition(e.target.value as 'diagonal' | 'top' | 'bottom')}
                          disabled={isProcessing}
                        >
                          <option value="diagonal">Diagonal Center</option>
                          <option value="top">Top Header</option>
                          <option value="bottom">Bottom Footer</option>
                        </select>
                      </div>
                      <div className="tool-field">
                        <label htmlFor="wm-color">Color</label>
                        <select
                          id="wm-color"
                          className="page-range-input"
                          value={color}
                          onChange={(e) => setColor(e.target.value as 'gray' | 'red' | 'blue' | 'black')}
                          disabled={isProcessing}
                        >
                          <option value="gray">Gray</option>
                          <option value="red">Red</option>
                          <option value="blue">Blue</option>
                          <option value="black">Dark Charcoal</option>
                        </select>
                      </div>
                      <div className="tool-field">
                        <label htmlFor="wm-opacity">Opacity ({Math.round(Number(opacity) * 100)}%)</label>
                        <input
                          id="wm-opacity"
                          type="range"
                          min="0.1"
                          max="0.9"
                          step="0.1"
                          value={opacity}
                          onChange={(e) => setOpacity(e.target.value)}
                          disabled={isProcessing}
                        />
                      </div>
                      <div className="tool-field">
                        <label htmlFor="wm-size">Font Size ({fontSize} pt)</label>
                        <input
                          id="wm-size"
                          type="range"
                          min="16"
                          max="84"
                          step="4"
                          value={fontSize}
                          onChange={(e) => setFontSize(e.target.value)}
                          disabled={isProcessing}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {error && <div className="error-message" role="alert">{error}</div>}
              {success && (
                <div className="success-message" role="status">
                  Watermark applied! Your download should start automatically.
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
                  {isProcessing ? 'Applying...' : 'Add Watermark'}
                </button>
              </div>
            </section>
          </div>

          <ToolSeoSection route="/watermark" />
        </div>
      </main>
      <Footer />
    </div>
  )
}
