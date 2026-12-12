import { useState, useCallback } from 'react'
import type { ChangeEvent } from 'react'
import { Link } from 'react-router-dom'
import { Navbar } from '../components/Navbar'
import { Footer } from '../components/Footer'
import { ToolBreadcrumbs, ToolSeoSection } from '../components/ToolSeoSection'
import { getSeoConfig } from '../data/seoMetadata'
import { postPdfApi } from '../utils/pdfApiClient'

interface FileInfo {
  file: File
  name: string
  size: number
  sizeFormatted: string
}

interface CompressPDFPageProps {
  defaultTargetKb?: number
  routePath?: string
}

const PRESET_API_URL = '/api/pdf/compress'
const TARGET_API_URL = '/api/pdf/compress-target'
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

const TARGET_PRESETS = [100, 200, 500]

export function CompressPDFPage({ defaultTargetKb, routePath }: CompressPDFPageProps = {}) {
  const activeRoute = routePath || '/compress'
  const seo = getSeoConfig(activeRoute)

  const [file, setFile] = useState<FileInfo | null>(null)
  const [compressMode, setCompressMode] = useState<'preset' | 'target'>(defaultTargetKb ? 'target' : 'preset')
  const [level, setLevel] = useState('balanced')
  const [targetKb, setTargetKb] = useState<string>(defaultTargetKb ? String(defaultTargetKb) : '200')
  const [dragActive, setDragActive] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [originalSize, setOriginalSize] = useState<number | null>(null)
  const [outputSize, setOutputSize] = useState<number | null>(null)
  const [savedPercentage, setSavedPercentage] = useState<number | null>(null)
  const [targetMet, setTargetMet] = useState<boolean | null>(null)

  const resetMetrics = () => {
    setError(null)
    setSuccess(false)
    setOriginalSize(null)
    setOutputSize(null)
    setSavedPercentage(null)
    setTargetMet(null)
  }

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
    resetMetrics()
  }, [])

  const removeFile = useCallback(() => {
    setFile(null)
    resetMetrics()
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

  const parsedTargetKb = Number(targetKb)
  const isTargetValid = Number.isFinite(parsedTargetKb) && parsedTargetKb >= 10 && parsedTargetKb <= 25_000

  const compressFile = async () => {
    if (!file) {
      setError('Select a PDF file.')
      return
    }
    if (compressMode === 'target' && !isTargetValid) {
      setError('Enter a target size between 10 KB and 25,000 KB.')
      return
    }

    setIsProcessing(true)
    resetMetrics()

    try {
      const formData = new FormData()
      formData.append('file', file.file)

      let endpoint = PRESET_API_URL
      let downloadName = `${file.name.replace(/\.pdf$/i, '')}_${level}.pdf`
      if (compressMode === 'target') {
        endpoint = TARGET_API_URL
        formData.append('targetKb', String(Math.round(parsedTargetKb)))
        downloadName = `${file.name.replace(/\.pdf$/i, '')}_${Math.round(parsedTargetKb)}kb.pdf`
      } else {
        formData.append('level', level)
      }

      const response = await postPdfApi(endpoint, formData)

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.detail || `Server error: ${response.status}`)
      }

      setOriginalSize(Number(response.headers.get('X-Original-Size') || '0'))
      setOutputSize(Number(response.headers.get('X-Output-Size') || '0'))
      setSavedPercentage(Number(response.headers.get('X-Saved-Percentage') || '0'))
      const metHeader = response.headers.get('X-Target-Met')
      setTargetMet(metHeader === null ? null : metHeader === 'true')

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = downloadName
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

  const canCompress = !!file && !isProcessing && (compressMode === 'preset' || isTargetValid)

  return (
    <div className="merge-page">
      <Navbar />

      <main className="merge-main">
        <div className="merge-container">
          <ToolBreadcrumbs route={activeRoute} />
          <header className="merge-header">
            <h1>{seo.h1 || 'Compress PDF'}</h1>
            <p>{seo.heroDescription || 'Reduce PDF file size while maintaining quality.'}</p>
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
                      <p className="upload-text">Drag &amp; drop a PDF file here, or click to select</p>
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
                  <span className="tool-options-title">Compression Mode</span>
                  <div className="tool-radio-group">
                    <label className="tool-radio">
                      <input
                        type="radio"
                        name="compress-mode"
                        checked={compressMode === 'preset'}
                        onChange={() => {
                          setCompressMode('preset')
                          resetMetrics()
                        }}
                        disabled={isProcessing}
                      />
                      <span>Preset Levels (Lossless Structure)</span>
                    </label>
                    <label className="tool-radio">
                      <input
                        type="radio"
                        name="compress-mode"
                        checked={compressMode === 'target'}
                        onChange={() => {
                          setCompressMode('target')
                          resetMetrics()
                        }}
                        disabled={isProcessing}
                      />
                      <span>Target KB Limit (Portals &amp; Forms)</span>
                    </label>
                  </div>

                  {compressMode === 'preset' ? (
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
                  ) : (
                    <div className="tool-option-stack">
                      <div className="workflow-preset-buttons" role="group" aria-label="Common KB limits">
                        {TARGET_PRESETS.map((kb) => (
                          <button
                            key={kb}
                            type="button"
                            className={`workflow-chip-btn ${Number(targetKb) === kb ? 'btn-primary' : ''}`}
                            onClick={() => setTargetKb(String(kb))}
                            disabled={isProcessing}
                          >
                            ≤ {kb} KB
                          </button>
                        ))}
                      </div>
                      <div className="tool-field">
                        <label htmlFor="target-kb-input">Target maximum size (KB)</label>
                        <input
                          id="target-kb-input"
                          type="number"
                          min={10}
                          max={25000}
                          step={5}
                          className="page-range-input"
                          value={targetKb}
                          onChange={(e) => setTargetKb(e.target.value)}
                          disabled={isProcessing}
                        />
                      </div>
                      <p className="action-hint">
                        Runs lossless optimization first, then progressively reduces embedded image resolution and JPEG quality toward your KB limit.
                      </p>
                    </div>
                  )}
                </div>

                {error && (
                  <div className="error-message" role="alert">
                    {error}
                  </div>
                )}

                {success && (
                  <div
                    className={targetMet === false ? 'error-message' : 'success-message'}
                    role="status"
                  >
                    {targetMet === false ? (
                      <>
                        Compressed as far as readable quality allows ({outputSize !== null ? formatBytes(outputSize) : ''}), which remains above your {Math.round(parsedTargetKb)} KB limit. Try{' '}
                        <Link to="/split" className="seo-inline-link">Split PDF</Link> to upload fewer pages per file.
                      </>
                    ) : (
                      'PDF compressed successfully! Your download should start automatically.'
                    )}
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
                    ) : compressMode === 'target' && isTargetValid ? (
                      `Compress to ${Math.round(parsedTargetKb)} KB`
                    ) : (
                      'Compress PDF'
                    )}
                  </button>
                </div>

                <p className="action-hint">
                  Preset levels use lossless compression where supported. Target-KB mode adaptively optimizes images when needed.
                </p>
              </div>
            </section>
          </div>

          <ToolSeoSection route={activeRoute} />
        </div>
      </main>

      <Footer />
    </div>
  )
}

