import { useState, useCallback } from 'react'

interface FileInfo {
  file: File
  name: string
  size: number
  sizeFormatted: string
}

const API_URL = 'http://127.0.0.1:8000/api/pdf/to-word'
const MAX_FILE_SIZE = 25 * 1024 * 1024 // 25 MB

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

export function PDFToWordPage() {
  const [file, setFile] = useState<FileInfo | null>(null)
  const [dragActive, setDragActive] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [originalSize, setOriginalSize] = useState<number | null>(null)
  const [outputSize, setOutputSize] = useState<number | null>(null)
  const [convertedPages, setConvertedPages] = useState<number | null>(null)

  const handleFile = useCallback((newFile: File) => {
    if (
      newFile.type !== 'application/pdf' &&
      !newFile.name.toLowerCase().endsWith('.pdf')
    ) {
      setError(`${newFile.name}: Not a PDF file`)
      setFile(null)
      return
    }

    if (newFile.size > MAX_FILE_SIZE) {
      setError(`${newFile.name}: Exceeds 25 MB limit`)
      setFile(null)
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
    setOriginalSize(null)
    setOutputSize(null)
    setConvertedPages(null)
  }, [])

  const removeFile = useCallback(() => {
    setFile(null)
    setError(null)
    setSuccess(false)
    setOriginalSize(null)
    setOutputSize(null)
    setConvertedPages(null)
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

  const onFileInputChange = useCallback((e: import('react').ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFile(e.target.files[0])
    }
    e.target.value = ''
  }, [handleFile])

  const onInputClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation()
  }, [])

  const convertFile = async () => {
    if (!file) {
      setError('Select a PDF file.')
      return
    }

    setIsProcessing(true)
    setError(null)
    setSuccess(false)
    setOriginalSize(null)
    setOutputSize(null)
    setConvertedPages(null)

    try {
      const formData = new FormData()
      formData.append('file', file.file)

      const response = await fetch(API_URL, {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.detail || `Server error: ${response.status}`)
      }

      setOriginalSize(Number(response.headers.get('X-Original-Size') || '0'))
      setOutputSize(Number(response.headers.get('X-Output-Size') || '0'))
      setConvertedPages(Number(response.headers.get('X-Converted-Pages') || '0'))

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${file.name.replace(/\.pdf$/i, '')}_word.docx`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      setSuccess(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to convert PDF to Word. Please try again.')
    } finally {
      setIsProcessing(false)
    }
  }

  const canConvert = !!file && !isProcessing
  const buttonLabel = isProcessing ? (
    <>
      <span className="spinner" aria-hidden="true"></span>
      Converting...
    </>
  ) : (
    'Convert to Word'
  )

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
            <h1>PDF to Word</h1>
            <p>Convert PDF to editable Word document.</p>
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

              {file && (
                <p className="upload-hint" style={{ marginTop: 8, textAlign: 'center' }}>
                  {file.name}
                </p>
              )}

              {file && (
                <p className="upload-hint" style={{ marginTop: 4, textAlign: 'center' }}>
                  {file.sizeFormatted}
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

              <div className="action-section" style={{ marginTop: 24 }}>
                <label style={{ display: 'block', fontSize: 14, color: 'var(--text)', marginBottom: 6 }}>
                  Conversion options
                </label>

                {error && (
                  <div className="error-message" role="alert" style={{ marginTop: 16 }}>
                    {error}
                  </div>
                )}

                {success && originalSize !== null && outputSize !== null && convertedPages !== null && (
                  <div className="file-summary" style={{ marginTop: 16, textAlign: 'center' }}>
                    <span>Original: {formatBytes(originalSize)}</span>
                    <span>Output: {formatBytes(outputSize)}</span>
                    <span>Pages: {convertedPages}</span>
                  </div>
                )}

                {success && (
                  <div className="success-message" role="status" style={{ marginTop: 16 }}>
                    PDF converted to Word successfully! Your download should start automatically.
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
                    onClick={convertFile}
                    disabled={!canConvert}
                  >
                    {buttonLabel}
                  </button>
                </div>

                <p className="action-hint">
                  The converted document preserves text, tables, and formatting. Scanned PDFs may require OCR.
                </p>
              </div>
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