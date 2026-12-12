import { useState, useCallback } from 'react'
import type { ChangeEvent } from 'react'
import { Navbar } from '../components/Navbar'
import { Footer } from '../components/Footer'
import { ToolBreadcrumbs, ToolSeoSection } from '../components/ToolSeoSection'
import { postPdfApi } from '../utils/pdfApiClient'

interface FileInfo {
  file: File
  name: string
  size: number
  sizeFormatted: string
}

const API_URL = '/api/pdf/compress'
const MAX_FILE_SIZE = 25 * 1024 * 1024 // 25 MB

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

const COMPRESSION_LEVELS: { id: string; label: string; description: string }[] = [
  { id: 'fast', label: 'Fast', description: 'Lower compression, fastest processing.' },
  { id: 'balanced', label: 'Balanced', description: 'Medium compression and speed.' },
  { id: 'maximum', label: 'Maximum', description: 'Highest compression, slower processing.' },
]

export function CompressPDFPage() {
  const [file, setFile] = useState<FileInfo | null>(null)
  const [level, setLevel] = useState('balanced')
  const [dragActive, setDragActive] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [originalSize, setOriginalSize] = useState<number | null>(null)
  const [outputSize, setOutputSize] = useState<number | null>(null)
  const [savedPercentage, setSavedPercentage] = useState<number | null>(null)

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
    setSavedPercentage(null)
  }, [])

  const removeFile = useCallback(() => {
    setFile(null)
    setError(null)
    setSuccess(false)
    setOriginalSize(null)
    setOutputSize(null)
    setSavedPercentage(null)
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

  const compressFile = async () => {
    if (!file) {
      setError('Select a PDF file.')
      return
    }

    setIsProcessing(true)
    setError(null)
    setSuccess(false)
    setOriginalSize(null)
    setOutputSize(null)
    setSavedPercentage(null)

    try {
      const formData = new FormData()
      formData.append('file', file.file)
      formData.append('level', level)

      const response = await postPdfApi(API_URL, formData)

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.detail || `Server error: ${response.status}`)
      }

      setOriginalSize(Number(response.headers.get('X-Original-Size') || '0'))
      setOutputSize(Number(response.headers.get('X-Output-Size') || '0'))
      setSavedPercentage(Number(response.headers.get('X-Saved-Percentage') || '0'))

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${file.name.replace(/\.pdf$/i, '')}_${level}.pdf`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      setSuccess(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to compress PDF. Please try again.')
    } finally {
      setIsProcessing(false)
    }
  }

  const canCompress = !!file && !isProcessing

  return (
    <div className="merge-page">
      <Navbar />

      <main className="merge-main">
        <div className="merge-container">
          <ToolBreadcrumbs route="/compress" />
          <header className="merge-header">
            <h1>Compress PDF</h1>
            <p>Reduce PDF file size while maintaining quality.</p>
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
                <div className="file-list" role="list" aria-label="Selected files">
                  <div className="file-item" role="listitem">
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

              <div className="action-section">
                <div className="tool-options-card">
                  <span className="tool-options-title">Compression level</span>
                  <div className="tool-option-stack">
                    {COMPRESSION_LEVELS.map((lvl) => (
                      <label
                        key={lvl.id}
                        className={`tool-level-row ${level === lvl.id ? 'selected' : ''}`}
                      >
                        <input
                          type="radio"
                          name="compress-level"
                          checked={level === lvl.id}
                          onChange={() => setLevel(lvl.id)}
                          disabled={isProcessing}
                        />
                        <span className="tool-level-name">{lvl.label}</span>
                        <span className="tool-level-desc">{lvl.description}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {error && (
                  <div className="error-message" role="alert">
                    {error}
                  </div>
                )}

                {success && (
                  <div className="success-message" role="status">
                    PDF compressed successfully! Your download should start automatically.
                  </div>
                )}

                {success && originalSize !== null && outputSize !== null && savedPercentage !== null && (
                  <div className="file-summary">
                    <span>Original: {formatBytes(originalSize)}</span>
                    <span>Output: {formatBytes(outputSize)}</span>
                    <span>Saved: {savedPercentage}%</span>
                  </div>
                )}

                <div className="action-buttons">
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
                    onClick={compressFile}
                    disabled={!canCompress}
                  >
                    {isProcessing ? (
                      <>
                        <span className="spinner" aria-hidden="true"></span>
                        Compressing...
                      </>
                    ) : (
                      'Compress PDF'
                    )}
                  </button>
                </div>

                <p className="action-hint">
                  Compression is lossless where supported. Metadata, bookmarks, and document structure are preserved.
                </p>
              </div>
            </section>
          </div>

          <ToolSeoSection route="/compress" />
        </div>
      </main>

      <Footer />
    </div>
  )
}
