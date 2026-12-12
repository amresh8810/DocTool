import { useState, useCallback } from 'react'
import type { ChangeEvent } from 'react'
import { Navbar } from '../components/Navbar'
import { Footer } from '../components/Footer'
import { ToolBreadcrumbs, ToolSeoSection } from '../components/ToolSeoSection'
import { getSeoConfig } from '../data/seoMetadata'
import { postPdfApi } from '../utils/pdfApiClient'

interface IdentityFileItem {
  id: string
  file: File
  name: string
  size: number
  sizeFormatted: string
  kindLabel: string
}

const API_URL = '/api/pdf/merge-identity'
const MAX_FILES = 20
const MAX_FILE_SIZE = 25 * 1024 * 1024 // 25 MB
const MAX_TOTAL_SIZE = 50 * 1024 * 1024 // 50 MB

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

function isSupportedIdentityFile(file: File): { ok: boolean; label: string } {
  const lower = file.name.toLowerCase()
  if (file.type === 'application/pdf' || lower.endsWith('.pdf')) {
    return { ok: true, label: 'PDF' }
  }
  if (file.type === 'image/jpeg' || file.type === 'image/jpg' || lower.endsWith('.jpg') || lower.endsWith('.jpeg')) {
    return { ok: true, label: 'JPG' }
  }
  if (file.type === 'image/png' || lower.endsWith('.png')) {
    return { ok: true, label: 'PNG' }
  }
  return { ok: false, label: 'Unsupported' }
}

export function MergeIdentityPDFPage() {
  const seo = getSeoConfig('/merge-identity-pdf')

  const [files, setFiles] = useState<IdentityFileItem[]>([])
  const [layout, setLayout] = useState<'single-a4-sheet' | 'separate-pages'>('single-a4-sheet')
  const [dragActive, setDragActive] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [pageInfo, setPageInfo] = useState<{ items: number; pages: number } | null>(null)

  const handleFiles = useCallback(
    (incoming: FileList | File[]) => {
      const list = Array.from(incoming)
      const errors: string[] = []
      const next: IdentityFileItem[] = []
      let currentTotal = files.reduce((acc, item) => acc + item.size, 0)

      for (const f of list) {
        if (files.length + next.length >= MAX_FILES) {
          errors.push(`Maximum ${MAX_FILES} files allowed.`)
          break
        }
        const check = isSupportedIdentityFile(f)
        if (!check.ok) {
          errors.push(`${f.name}: Only JPG, PNG, or PDF files are supported.`)
          continue
        }
        if (f.size > MAX_FILE_SIZE) {
          errors.push(`${f.name}: Exceeds 25 MB limit.`)
          continue
        }
        if (currentTotal + f.size > MAX_TOTAL_SIZE) {
          errors.push(`${f.name}: Total upload exceeds 50 MB limit.`)
          break
        }
        currentTotal += f.size
        next.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          file: f,
          name: f.name,
          size: f.size,
          sizeFormatted: formatBytes(f.size),
          kindLabel: check.label,
        })
      }

      if (errors.length > 0) {
        setError(errors.join(' '))
      } else {
        setError(null)
      }
      if (next.length > 0) {
        setFiles((prev) => [...prev, ...next])
        setSuccess(false)
        setPageInfo(null)
      }
    },
    [files],
  )

  const moveFile = (index: number, delta: -1 | 1) => {
    const target = index + delta
    if (target < 0 || target >= files.length) return
    setFiles((prev) => {
      const copy = [...prev]
      const [item] = copy.splice(index, 1)
      copy.splice(target, 0, item)
      return copy
    })
    setSuccess(false)
  }

  const removeFile = (id: string) => {
    setFiles((prev) => prev.filter((item) => item.id !== id))
    setError(null)
    setSuccess(false)
    setPageInfo(null)
  }

  const clearAll = () => {
    setFiles([])
    setError(null)
    setSuccess(false)
    setPageInfo(null)
  }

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

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
      setDragActive(false)
      if (e.dataTransfer.files.length > 0) {
        handleFiles(e.dataTransfer.files)
      }
    },
    [handleFiles],
  )

  const onFileInputChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
        handleFiles(e.target.files)
      }
      e.target.value = ''
    },
    [handleFiles],
  )

  const mergeIdentityFiles = async () => {
    if (files.length < 2) {
      setError('Upload at least two identity files (for example front and back scans).')
      return
    }

    setIsProcessing(true)
    setError(null)
    setSuccess(false)
    setPageInfo(null)

    try {
      const formData = new FormData()
      for (const item of files) {
        formData.append('files', item.file)
      }
      formData.append('layout', layout)

      const response = await postPdfApi(API_URL, formData)
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.detail || `Server error: ${response.status}`)
      }

      const itemsCount = Number(response.headers.get('X-Merged-Items') || String(files.length))
      const pagesCount = Number(response.headers.get('X-Converted-Pages') || '1')
      setPageInfo({ items: itemsCount, pages: pagesCount })

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'identity_documents.pdf'
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      setSuccess(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to merge identity files. Please try again.')
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="merge-page">
      <Navbar />

      <main className="merge-main">
        <div className="merge-container">
          <ToolBreadcrumbs route="/merge-identity-pdf" />
          <header className="merge-header">
            <h1>{seo.h1 || 'Merge Identity Documents into One PDF'}</h1>
            <p>
              {seo.heroDescription ||
                'Combine front and back card photos (JPG, PNG) or PDFs onto one clean A4 sheet or multi-page document.'}
            </p>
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
                  id="identity-files"
                  multiple
                  accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                  onChange={onFileInputChange}
                  onClick={(e) => e.stopPropagation()}
                  disabled={isProcessing}
                  aria-label="Select identity JPG, PNG, or PDF files"
                />
                <label htmlFor="identity-files" className="upload-label">
                  <div className="upload-icon">🪪</div>
                  <p className="upload-text">
                    {files.length > 0
                      ? 'Drop additional front/back scans or click to add'
                      : 'Drag & drop front and back ID files here, or click to select'}
                  </p>
                  <p className="upload-hint">Mix JPG, PNG, or PDF files (min 2, max 20 files, 50 MB total)</p>
                </label>
              </div>

              {files.length > 0 && (
                <div className="file-list" role="list" aria-label="Selected identity documents">
                  {files.map((item, idx) => (
                    <div key={item.id} className="file-item" role="listitem">
                      <div className="file-info">
                        <span className="file-order">{idx + 1}.</span>
                        <span className="file-name">
                          [{item.kindLabel}] {item.name}
                        </span>
                        <span className="file-size">{item.sizeFormatted}</span>
                      </div>
                      <div className="file-actions">
                        <button
                          type="button"
                          className="file-move"
                          onClick={() => moveFile(idx, -1)}
                          disabled={idx === 0 || isProcessing}
                          aria-label={`Move ${item.name} up`}
                          title="Move up"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          className="file-move"
                          onClick={() => moveFile(idx, 1)}
                          disabled={idx === files.length - 1 || isProcessing}
                          aria-label={`Move ${item.name} down`}
                          title="Move down"
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          className="file-remove"
                          onClick={() => removeFile(item.id)}
                          disabled={isProcessing}
                          aria-label={`Remove ${item.name}`}
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="action-section">
                <div className="tool-options-card">
                  <span className="tool-options-title">A4 Page Layout</span>
                  <div className="tool-option-stack">
                    <label className={`tool-level-row ${layout === 'single-a4-sheet' ? 'selected' : ''}`}>
                      <input
                        type="radio"
                        name="identity-layout"
                        checked={layout === 'single-a4-sheet'}
                        onChange={() => setLayout('single-a4-sheet')}
                        disabled={isProcessing}
                      />
                      <span className="tool-level-name">Front &amp; Back on Single A4 Page</span>
                      <span className="tool-level-desc">
                        Places pairs top and bottom on each A4 page for compact KYC &amp; verification printing.
                      </span>
                    </label>
                    <label className={`tool-level-row ${layout === 'separate-pages' ? 'selected' : ''}`}>
                      <input
                        type="radio"
                        name="identity-layout"
                        checked={layout === 'separate-pages'}
                        onChange={() => setLayout('separate-pages')}
                        disabled={isProcessing}
                      />
                      <span className="tool-level-name">One Document Per A4 Page</span>
                      <span className="tool-level-desc">
                        Places each uploaded side or page onto its own full A4 sheet sequentially.
                      </span>
                    </label>
                  </div>
                </div>

                {error && (
                  <div className="error-message" role="alert">
                    {error}
                  </div>
                )}

                {success && (
                  <div className="success-message" role="status">
                    Identity documents merged successfully! Your download should start automatically.
                  </div>
                )}

                {success && pageInfo && (
                  <div className="file-summary">
                    <span>Merged Items: {pageInfo.items}</span>
                    <span>Output PDF Pages: {pageInfo.pages}</span>
                  </div>
                )}

                <div className="action-buttons">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={clearAll}
                    disabled={files.length === 0 || isProcessing}
                  >
                    Clear All
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={mergeIdentityFiles}
                    disabled={files.length < 2 || isProcessing}
                  >
                    {isProcessing ? (
                      <>
                        <span className="spinner" aria-hidden="true"></span>
                        Merging Identity PDF...
                      </>
                    ) : (
                      'Merge Identity PDF'
                    )}
                  </button>
                </div>

                <p className="action-hint">
                  Need a smaller upload size afterward? Run the merged PDF through Compress PDF to 100 KB or 200 KB.
                </p>
              </div>
            </section>
          </div>

          <ToolSeoSection route="/merge-identity-pdf" />
        </div>
      </main>

      <Footer />
    </div>
  )
}
