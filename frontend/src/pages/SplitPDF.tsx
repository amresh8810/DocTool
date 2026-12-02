import { useState, useCallback } from 'react'
import type { ChangeEvent } from 'react'

interface FileInfo {
  file: File
  name: string
  size: number
  sizeFormatted: string
}

const API_URL = 'http://127.0.0.1:8000/api/pdf/split'
const INFO_URL = 'http://127.0.0.1:8000/api/pdf/split/info'
const MAX_FILE_SIZE = 25 * 1024 * 1024 // 25 MB

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

export function SplitPDFPage() {
  const [file, setFile] = useState<FileInfo | null>(null)
  const [pageCount, setPageCount] = useState<number | null>(null)
  const [pages, setPages] = useState('')
  const [mode, setMode] = useState<'ranges' | 'extract'>('ranges')
  const [separate, setSeparate] = useState(false)
  const [dragActive, setDragActive] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const handleFile = useCallback((newFile: File) => {
    if (
      newFile.type !== 'application/pdf' &&
      !newFile.name.toLowerCase().endsWith('.pdf')
    ) {
      setError(`${newFile.name}: Not a PDF file`)
      setFile(null)
      setPageCount(null)
      return
    }

    if (newFile.size > MAX_FILE_SIZE) {
      setError(`${newFile.name}: Exceeds 25 MB limit`)
      setFile(null)
      setPageCount(null)
      return
    }

    setFile({
      file: newFile,
      name: newFile.name,
      size: newFile.size,
      sizeFormatted: formatBytes(newFile.size),
    })
    setError(null)
    setSuccess(false)

    fetch(INFO_URL, {
      method: 'POST',
      body: (() => {
        const fd = new FormData()
        fd.append('file', newFile)
        return fd
      })(),
    })
      .then((res) => {
        if (!res.ok) {
          setError('Unable to read PDF file.')
          return null
        }
        return res.json()
      })
      .then((data) => {
        if (data && typeof data.pages === 'number') {
          setPageCount(data.pages)
        }
      })
      .catch(() => {
        setError('Unable to read PDF file.')
      })
  }, [])

  const removeFile = useCallback(() => {
    setFile(null)
    setPageCount(null)
    setError(null)
    setSuccess(false)
  }, [])

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(true)
  }, [])

  const onDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
  }, [])

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    if (e.dataTransfer.files.length > 0) {
      handleFile(e.dataTransfer.files[0])
    }
  }, [handleFile])

  const onFileInputChange = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFile(e.target.files[0])
    }
    e.target.value = ''
  }, [handleFile])

  const onInputClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation()
  }, [])

  const splitFiles = async () => {
    if (!file) {
      setError('Select a PDF file.')
      return
    }

    if (!pages.trim()) {
      setError('Specify page ranges.')
      return
    }

    setIsProcessing(true)
    setError(null)
    setSuccess(false)

    try {
      const formData = new FormData()
      formData.append('file', file.file)
      formData.append('mode', mode)
      formData.append('pages', pages)
      formData.append('separate', separate ? 'true' : 'false')

      const response = await fetch(API_URL, {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.detail || `Server error: ${response.status}`)
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${file.name.replace(/\.pdf$/i, '')}_split.zip`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      setSuccess(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to split PDF. Please try again.')
    } finally {
      setIsProcessing(false)
    }
  }

  const canSplit =
    !!file &&
    pages.trim().length > 0 &&
    !isProcessing

  return (
    <div className="merge-page">
      <nav className="navbar">
        <a href="/" className="navbar-logo">DocuTools</a>
        <ul className="navbar-links">
          <li><a href="/">Home</a></li>
          <li><a href="/">All PDF Tools</a></li>
          <li><a href="#">About</a></li>
          <li><a href="#">Login</a></li>
        </ul>
      </nav>

      <main className="merge-main">
        <div className="merge-container">
          <header className="merge-header">
            <h1>Split PDF</h1>
            <p>Extract pages from a PDF into separate files.</p>
          </header>

          <div className="merge-content">
            <section className="upload-section">
              <div
                className={`upload-zone ${dragActive ? 'drag-active' : ''} ${file ? 'has-files' : ''}`}
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
              >
                <input
                  type="file"
                  id="pdf-file"
                  accept=".pdf"
                  onChange={onFileInputChange}
                  onClick={onInputClick}
                  disabled={isProcessing}
                  aria-label="Select PDF file"
                />
                <label htmlFor="pdf-file" className="upload-label">
                  <div className="upload-icon">📄</div>
                  {file ? (
                    <p className="upload-text">Drop another file or click to replace</p>
                  ) : (
                    <>
                      <p className="upload-text">Drag & drop a PDF file here, or click to select</p>
                      <p className="upload-hint">Select one PDF file (max 25 MB)</p>
                    </>
                  )}
                </label>
              </div>

              {file && pageCount !== null && (
                <p className="upload-hint" style={{ marginTop: 8, textAlign: 'center' }}>
                  {pageCount} page{pageCount !== 1 ? 's' : ''} in document
                </p>
              )}

              {error && (
                <div className="validation-errors" role="alert">
                  <div className="validation-error">{error}</div>
                </div>
              )}

              {file && (
                <div className="file-list" role="list" aria-label="Selected files">
                  <div key={0} className="file-item" role="listitem">
                    <div className="file-info">
                      <span className="file-name">{file.name}</span>
                      <span className="file-size">{file.sizeFormatted}</span>
                    </div>
                    <button
                      type="button"
                      className="file-remove"
                      onClick={removeFile}
                      disabled={isProcessing}
                      aria-label={`Remove ${file.name}`}
                    >
                      ✕
                    </button>
                  </div>
                </div>
              )}

              {file && (
                <div className="action-section" style={{ marginTop: 24 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, color: 'var(--text-h)' }}>
                    <input
                      type="radio"
                      name="split-mode"
                      checked={mode === 'ranges'}
                      onChange={() => setMode('ranges')}
                      disabled={isProcessing}
                    />
                    Split by page ranges
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, color: 'var(--text-h)', marginLeft: 24 }}>
                    <input
                      type="radio"
                      name="split-mode"
                      checked={mode === 'extract'}
                      onChange={() => setMode('extract')}
                      disabled={isProcessing}
                    />
                    Extract pages
                  </label>

                  <div style={{ marginTop: 16 }}>
                    <label style={{ display: 'block', fontSize: 14, color: 'var(--text)', marginBottom: 6 }}>
                      Page ranges (e.g. 1-3, 5, 7-9)
                    </label>
                    <input
                      type="text"
                      value={pages}
                      onChange={(e) => {
                        setPages(e.target.value)
                        setError(null)
                        setSuccess(false)
                      }}
                      placeholder={mode === 'ranges' ? '1-3, 5, 7-9' : '1-3, 5, 7-9'}
                      disabled={isProcessing}
                      className="page-range-input"
                    />
                    <p className="upload-hint" style={{ marginTop: 4, fontSize: 13 }}>
                      {mode === 'ranges'
                        ? 'Each range becomes a separate PDF in the ZIP.'
                        : 'Extracted pages are combined into one PDF unless "Separate files" is checked.'}
                    </p>
                  </div>

                  {mode === 'extract' && (
                    <div style={{ marginTop: 16 }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, color: 'var(--text)', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={separate}
                          onChange={() => setSeparate(!separate)}
                          disabled={isProcessing}
                        />
                        Separate files (one PDF per page)
                      </label>
                    </div>
                  )}

                  <div className="action-buttons" style={{ marginTop: 24 }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={removeFile}
                      disabled={!file || isProcessing}
                    >
                      Clear File
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={splitFiles}
                      disabled={!canSplit}
                    >
                      {isProcessing ? (
                        <>
                          <span className="spinner" aria-hidden="true"></span>
                          Splitting...
                        </>
                      ) : (
                        'Split PDF'
                      )}
                    </button>
                  </div>

                  {success && (
                    <div className="success-message" role="status">
                      PDF split successfully! Your download should start automatically.
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>
        </div>
      </main>

      <footer className="footer">
        <div className="footer-links">
          <a href="#">About DocuTools</a>
          <span>|</span>
          <a href="#">Privacy Policy</a>
          <span>|</span>
          <a href="#">Terms of Service</a>
          <span>|</span>
          <a href="#">Contact</a>
        </div>
        <div className="footer-bottom">
          <p>2026 DocuTools. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}
