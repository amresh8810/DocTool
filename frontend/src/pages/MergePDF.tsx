import { useState, useCallback } from 'react'
import type { DragEvent, ChangeEvent } from 'react'

interface FileInfo {
  file: File
  name: string
  size: number
  sizeFormatted: string
}

const API_URL = 'http://127.0.0.1:8000/api/pdf/merge'
const MAX_FILE_SIZE = 25 * 1024 * 1024 // 25 MB
const MAX_TOTAL_SIZE = 50 * 1024 * 1024 // 50 MB

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

function validateFiles(files: File[]): { valid: FileInfo[]; errors: string[] } {
  const valid: FileInfo[] = []
  const errors: string[] = []
  let totalSize = 0

  for (const file of files) {
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      errors.push(`${file.name}: Not a PDF file`)
      continue
    }

    if (file.size > MAX_FILE_SIZE) {
      errors.push(`${file.name}: Exceeds 25 MB limit`)
      continue
    }

    totalSize += file.size
    if (totalSize > MAX_TOTAL_SIZE) {
      errors.push(`Total size exceeds 50 MB limit`)
      break
    }

    valid.push({
      file,
      name: file.name,
      size: file.size,
      sizeFormatted: formatBytes(file.size),
    })
  }

  return { valid, errors }
}

export function MergePDFPage() {
  const [files, setFiles] = useState<FileInfo[]>([])
  const [dragActive, setDragActive] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [validationErrors, setValidationErrors] = useState<string[]>([])

  const handleFiles = useCallback((newFiles: File[]) => {
    const { valid, errors } = validateFiles([...files.map(f => f.file), ...newFiles])
    setFiles(valid)
    setValidationErrors(errors)
    setError(null)
    setSuccess(false)
  }, [files])

  const addFiles = useCallback((newFiles: FileList | File[]) => {
    handleFiles(Array.from(newFiles))
  }, [handleFiles])

  const removeFile = useCallback((index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index))
    setError(null)
    setSuccess(false)
  }, [])

  const clearFiles = useCallback(() => {
    setFiles([])
    setValidationErrors([])
    setError(null)
    setSuccess(false)
  }, [])

  const onDragOver = useCallback((e: DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(true)
  }, [])

  const onDragLeave = useCallback((e: DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
  }, [])

  const onDrop = useCallback((e: DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    if (e.dataTransfer.files.length > 0) {
      addFiles(e.dataTransfer.files)
    }
  }, [addFiles])

  const onFileInputChange = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      addFiles(e.target.files)
    }
    e.target.value = ''
  }, [addFiles])

  const onInputClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation()
  }, [])

  const mergeFiles = async () => {
    if (files.length < 2) {
      setError('Select at least two PDF files.')
      return
    }

    setIsProcessing(true)
    setError(null)
    setSuccess(false)

    try {
      const formData = new FormData()
      files.forEach(f => formData.append('files', f.file))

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
      a.download = 'merged.pdf'
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      setSuccess(true)
      setFiles([])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to merge PDFs. Please try again.')
    } finally {
      setIsProcessing(false)
    }
  }

  const canMerge = files.length >= 2 && !isProcessing
  const totalSize = files.reduce((sum, f) => sum + f.size, 0)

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
            <h1>Merge PDF</h1>
            <p>Combine multiple PDF files into a single document.</p>
          </header>

          <div className="merge-content">
            <section className="upload-section">
              <div
                className={`upload-zone ${dragActive ? 'drag-active' : ''} ${files.length > 0 ? 'has-files' : ''}`}
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
              >
                <input
                  type="file"
                  id="pdf-files"
                  accept=".pdf"
                  multiple
                  onChange={onFileInputChange}
                  onClick={onInputClick}
                  disabled={isProcessing}
                  aria-label="Select PDF files"
                />
                <label htmlFor="pdf-files" className="upload-label">
                  <div className="upload-icon">📄</div>
                  {files.length === 0 ? (
                    <>
                      <p className="upload-text">Drag & drop PDF files here, or click to select</p>
                      <p className="upload-hint">Select at least 2 PDF files (max 25 MB each, 50 MB total)</p>
                    </>
                  ) : (
                    <p className="upload-text">Drop more files or click to add</p>
                  )}
                </label>
              </div>

              {validationErrors.length > 0 && (
                <div className="validation-errors" role="alert">
                  {validationErrors.map((err, i) => (
                    <div key={i} className="validation-error">{err}</div>
                  ))}
                </div>
              )}

              {files.length > 0 && (
                <div className="file-list" role="list" aria-label="Selected files">
                  {files.map((fileInfo, index) => (
                    <div key={index} className="file-item" role="listitem">
                      <div className="file-info">
                        <span className="file-name">{fileInfo.name}</span>
                        <span className="file-size">{fileInfo.sizeFormatted}</span>
                      </div>
                      <button
                        type="button"
                        className="file-remove"
                        onClick={() => removeFile(index)}
                        disabled={isProcessing}
                        aria-label={`Remove ${fileInfo.name}`}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                  <div className="file-summary">
                    <span>{files.length} file(s) selected</span>
                    <span>Total: {formatBytes(totalSize)}</span>
                  </div>
                </div>
              )}
            </section>

            <section className="action-section">
              {error && (
                <div className="error-message" role="alert">
                  {error}
                </div>
              )}

              {success && (
                <div className="success-message" role="status">
                  PDF merged successfully! Your download should start automatically.
                </div>
              )}

              <div className="action-buttons">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={clearFiles}
                  disabled={files.length === 0 || isProcessing}
                >
                  Clear All
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={mergeFiles}
                  disabled={!canMerge}
                >
                  {isProcessing ? (
                    <>
                      <span className="spinner" aria-hidden="true"></span>
                      Merging...
                    </>
                  ) : (
                    'Merge PDFs'
                  )}
                </button>
              </div>

              <p className="action-hint">
                Files are processed locally in your browser and sent to our server only for merging.
                We don't store your documents.
              </p>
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