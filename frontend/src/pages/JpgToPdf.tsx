import { useState, useCallback, type ChangeEvent, type DragEvent } from 'react'
import { Navbar } from '../components/Navbar'
import { Footer } from '../components/Footer'
import { ToolBreadcrumbs, ToolSeoSection } from '../components/ToolSeoSection'
import { MAX_FILE_SIZE, downloadResponseBlob, formatBytes } from '../utils/fileHelpers'
import { postPdfApi } from '../utils/pdfApiClient'

export function JpgToPdfPage() {
  const [files, setFiles] = useState<File[]>([])
  const [pageSize, setPageSize] = useState<'a4' | 'letter' | 'fit'>('a4')
  const [orientation, setOrientation] = useState<'portrait' | 'landscape' | 'auto'>('auto')
  const [margin, setMargin] = useState<'none' | 'small' | 'normal'>('small')
  const [dragActive, setDragActive] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const addImages = useCallback((list: FileList) => {
    const valid: File[] = []
    for (let i = 0; i < list.length; i++) {
      const f = list[i]
      const lower = f.name.toLowerCase()
      if (!lower.endsWith('.jpg') && !lower.endsWith('.jpeg') && !lower.endsWith('.png')) {
        setError(`${f.name}: Only JPG and PNG images are supported.`)
        return
      }
      if (f.size > MAX_FILE_SIZE) {
        setError(`${f.name}: Exceeds 25 MB limit.`)
        return
      }
      valid.push(f)
    }
    setFiles((prev) => [...prev, ...valid])
    setError(null)
    setSuccess(false)
  }, [])

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragActive(false)
    if (e.dataTransfer.files.length > 0) addImages(e.dataTransfer.files)
  }

  const onInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) addImages(e.target.files)
    e.target.value = ''
  }

  const submit = async () => {
    if (files.length === 0) return
    setIsProcessing(true)
    setError(null)
    setSuccess(false)
    try {
      const fd = new FormData()
      files.forEach((f) => fd.append('files', f))
      fd.append('pageSize', pageSize)
      fd.append('orientation', orientation)
      fd.append('margin', margin)

      const res = await postPdfApi('/api/pdf/jpg-to-pdf', fd)
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.detail || `Server error: ${res.status}`)
      }
      await downloadResponseBlob(res, 'images_to_pdf.pdf')
      setSuccess(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to convert images to PDF.')
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="merge-page">
      <Navbar />
      <main className="merge-main">
        <div className="merge-container">
          <ToolBreadcrumbs route="/jpg-to-pdf" />
          <header className="merge-header">
            <h1>JPG to PDF</h1>
            <p>Convert JPG and PNG images into a clean multi-page PDF document.</p>
          </header>

          <div className="merge-content">
            <section className="upload-section">
              <div
                className={`upload-zone ${dragActive ? 'drag-active' : ''} ${files.length > 0 ? 'has-files' : ''}`}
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
                  id="jpg-to-pdf-input"
                  accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                  multiple
                  onChange={onInputChange}
                  disabled={isProcessing}
                  aria-label="Select image files"
                />
                <label htmlFor="jpg-to-pdf-input" className="upload-label">
                  <div className="upload-icon">🖼️</div>
                  <p className="upload-text">Drag & drop JPG or PNG images here, or click to select</p>
                  <p className="upload-hint">Select one or more images (max 25 MB each)</p>
                </label>
              </div>

              {files.length > 0 && (
                <>
                  <div className="file-list" role="list">
                    {files.map((f, idx) => (
                      <div key={`${f.name}-${idx}`} className="file-item" role="listitem">
                        <div className="file-info">
                          <span className="file-name">{idx + 1}. {f.name}</span>
                          <span className="file-size">{formatBytes(f.size)}</span>
                        </div>
                        <button
                          type="button"
                          className="file-remove"
                          onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                          disabled={isProcessing}
                          aria-label={`Remove ${f.name}`}
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="action-section">
                    <div className="tool-options-card">
                      <div className="tool-options-title">Layout Settings</div>
                      <div className="tool-form-grid">
                        <div className="tool-field">
                          <label htmlFor="img-pagesize">Page Size</label>
                          <select
                            id="img-pagesize"
                            className="page-range-input"
                            value={pageSize}
                            onChange={(e) => setPageSize(e.target.value as 'a4' | 'letter' | 'fit')}
                            disabled={isProcessing}
                          >
                            <option value="a4">A4</option>
                            <option value="letter">US Letter</option>
                            <option value="fit">Fit to Image Size</option>
                          </select>
                        </div>
                        <div className="tool-field">
                          <label htmlFor="img-orient">Orientation</label>
                          <select
                            id="img-orient"
                            className="page-range-input"
                            value={orientation}
                            onChange={(e) => setOrientation(e.target.value as 'portrait' | 'landscape' | 'auto')}
                            disabled={isProcessing || pageSize === 'fit'}
                          >
                            <option value="auto">Auto (Match Image)</option>
                            <option value="portrait">Portrait</option>
                            <option value="landscape">Landscape</option>
                          </select>
                        </div>
                      </div>
                      <div className="tool-field">
                        <label htmlFor="img-margin">Page Margin</label>
                        <select
                          id="img-margin"
                          className="page-range-input"
                          value={margin}
                          onChange={(e) => setMargin(e.target.value as 'none' | 'small' | 'normal')}
                          disabled={isProcessing}
                        >
                          <option value="none">No Margin</option>
                          <option value="small">Small Margin</option>
                          <option value="normal">Normal Margin</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {error && <div className="error-message" role="alert">{error}</div>}
              {success && (
                <div className="success-message" role="status">
                  Images converted to PDF successfully!
                </div>
              )}

              <div className="action-buttons" style={{ marginTop: 20 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setFiles([])
                    setError(null)
                    setSuccess(false)
                  }}
                  disabled={files.length === 0 || isProcessing}
                >
                  Clear All
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={submit}
                  disabled={files.length === 0 || isProcessing}
                >
                  {isProcessing ? 'Converting...' : 'Convert to PDF'}
                </button>
              </div>
            </section>
          </div>

          <ToolSeoSection route="/jpg-to-pdf" />
        </div>
      </main>
      <Footer />
    </div>
  )
}
