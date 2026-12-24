import { useState, useCallback, type ChangeEvent, type DragEvent } from 'react'
import { Navbar } from '../components/Navbar'
import { Footer } from '../components/Footer'
import { ToolBreadcrumbs, ToolSeoSection } from '../components/ToolSeoSection'
import { MAX_FILE_SIZE, downloadResponseBlob, formatBytes } from '../utils/fileHelpers'
import { postPdfApi } from '../utils/pdfApiClient'

export function EditPDFPage() {
  const [file, setFile] = useState<File | null>(null)
  const [text, setText] = useState('APPROVED')
  const [position, setPosition] = useState<'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center'>('top-right')
  const [color, setColor] = useState<'black' | 'red' | 'blue' | 'gray'>('red')
  const [fontSize, setFontSize] = useState('16')
  const [pages, setPages] = useState('all')
  const [addPageNumbers, setAddPageNumbers] = useState(true)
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
    if (!text.trim() && !addPageNumbers) {
      setError('Enter text to add or enable page numbers.')
      return
    }
    const parsedFontSize = Number(fontSize)
    if (!Number.isFinite(parsedFontSize) || parsedFontSize < 8 || parsedFontSize > 64) {
      setError('Font size must be a number between 8 and 64 pt.')
      return
    }
    if (text.length > 120) {
      setError('Text must be 120 characters or fewer.')
      return
    }
    if (pages.length > 100) {
      setError('Page selection must be 100 characters or fewer.')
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
      fd.append('fontSize', fontSize)
      fd.append('pages', pages.trim() || 'all')
      fd.append('addPageNumbers', String(addPageNumbers))

      const res = await postPdfApi('/api/pdf/edit', fd)
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.detail || `Server error: ${res.status}`)
      }
      await downloadResponseBlob(res, `${file.name.replace(/\.pdf$/i, '')}_edited.pdf`)
      setSuccess(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to edit PDF.')
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="merge-page">
      <Navbar />
      <main className="merge-main">
        <div className="merge-container">
          <ToolBreadcrumbs route="/edit" />
          <header className="merge-header">
            <h1>Edit PDF</h1>
            <p>Add custom text stamps, headers, or automatic page numbers to your PDF.</p>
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
                  id="edit-pdf-input"
                  accept=".pdf"
                  onChange={onInputChange}
                  disabled={isProcessing}
                  aria-label="Select PDF file"
                />
                <label htmlFor="edit-pdf-input" className="upload-label">
                  <div className="upload-icon">✏️</div>
                  <p className="upload-text">
                    {file ? `${file.name} (${formatBytes(file.size)})` : 'Drag & drop a PDF file here, or click to select'}
                  </p>
                  <p className="upload-hint">Select one PDF file (max 25 MB)</p>
                </label>
              </div>

              {file && (
                <div className="action-section">
                  <div className="tool-options-card">
                    <div className="tool-options-title">Text Annotation & Page Numbers</div>
                    <div className="tool-field">
                      <label htmlFor="edit-text">Text / Stamp (optional if page numbering is checked)</label>
                      <input
                        id="edit-text"
                        type="text"
                        maxLength={120}
                        className="page-range-input"
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        disabled={isProcessing}
                      />
                    </div>
                    <div className="tool-form-grid">
                      <div className="tool-field">
                        <label htmlFor="edit-pos">Position</label>
                        <select
                          id="edit-pos"
                          className="page-range-input"
                          value={position}
                          onChange={(e) =>
                            setPosition(
                              e.target.value as 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center',
                            )
                          }
                          disabled={isProcessing}
                        >
                          <option value="top-left">Top Left</option>
                          <option value="top-right">Top Right</option>
                          <option value="bottom-left">Bottom Left</option>
                          <option value="bottom-right">Bottom Right</option>
                          <option value="center">Center</option>
                        </select>
                      </div>
                      <div className="tool-field">
                        <label htmlFor="edit-color">Text Color</label>
                        <select
                          id="edit-color"
                          className="page-range-input"
                          value={color}
                          onChange={(e) => setColor(e.target.value as 'black' | 'red' | 'blue' | 'gray')}
                          disabled={isProcessing}
                        >
                          <option value="red">Red</option>
                          <option value="black">Black</option>
                          <option value="blue">Blue</option>
                          <option value="gray">Gray</option>
                        </select>
                      </div>
                      <div className="tool-field">
                        <label htmlFor="edit-size">Font Size (pt)</label>
                        <input
                          id="edit-size"
                          type="number"
                          min={8}
                          max={64}
                          className="page-range-input"
                          value={fontSize}
                          onChange={(e) => setFontSize(e.target.value)}
                          disabled={isProcessing}
                        />
                      </div>
                      <div className="tool-field">
                        <label htmlFor="edit-pages">Pages (e.g. all, or 1-2)</label>
                        <input
                          id="edit-pages"
                          type="text"
                          maxLength={100}
                          className="page-range-input"
                          value={pages}
                          onChange={(e) => setPages(e.target.value)}
                          disabled={isProcessing}
                        />
                      </div>
                    </div>
                    <label className="tool-radio-label">
                      <input
                        type="checkbox"
                        checked={addPageNumbers}
                        onChange={(e) => setAddPageNumbers(e.target.checked)}
                        disabled={isProcessing}
                      />
                      <span>Add footer page numbers (Page 1 of N)</span>
                    </label>
                  </div>
                </div>
              )}

              {error && <div className="error-message" role="alert">{error}</div>}
              {success && (
                <div className="success-message" role="status">
                  PDF edited successfully! Your download should start automatically.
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
                  {isProcessing ? 'Saving...' : 'Save Edited PDF'}
                </button>
              </div>
            </section>
          </div>

          <ToolSeoSection route="/edit" />
        </div>
      </main>
      <Footer />
    </div>
  )
}
