import { useState, useRef, useCallback, type ChangeEvent, type DragEvent, type PointerEvent } from 'react'
import { Navbar } from '../components/Navbar'
import { Footer } from '../components/Footer'
import { MAX_FILE_SIZE, downloadResponseBlob, formatBytes } from '../utils/fileHelpers'
import { postPdfApi } from '../utils/pdfApiClient'
import { ToolBreadcrumbs, ToolSeoSection } from '../components/ToolSeoSection'

export function SignPDFPage() {
  const [file, setFile] = useState<File | null>(null)
  const [position, setPosition] = useState<'bottom-right' | 'bottom-left' | 'bottom-center' | 'center'>('bottom-right')
  const [pages, setPages] = useState('all')
  const [typedSig, setTypedSig] = useState('')
  const [hasStroke, setHasStroke] = useState(false)
  const [dragActive, setDragActive] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const drawingRef = useRef(false)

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

  const getCoords = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!
    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    }
  }

  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.setPointerCapture(e.pointerId)
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const { x, y } = getCoords(e)
    drawingRef.current = true
    setHasStroke(true)
    ctx.strokeStyle = '#111827'
    ctx.lineWidth = 3
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(x, y)
  }

  const onPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!ctx) return
    const { x, y } = getCoords(e)
    ctx.lineTo(x, y)
    ctx.stroke()
  }

  const onPointerUp = () => {
    drawingRef.current = false
  }

  const clearPad = () => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
    }
    setHasStroke(false)
  }

  const buildSignatureDataUrl = (): string | null => {
    if (hasStroke && canvasRef.current) {
      return canvasRef.current.toDataURL('image/png')
    }
    if (typedSig.trim()) {
      const offscreen = document.createElement('canvas')
      offscreen.width = 480
      offscreen.height = 140
      const ctx = offscreen.getContext('2d')
      if (!ctx) return null
      ctx.fillStyle = '#111827'
      ctx.font = 'italic 44px Georgia, serif'
      ctx.textBaseline = 'middle'
      ctx.fillText(typedSig.trim(), 20, 72)
      return offscreen.toDataURL('image/png')
    }
    return null
  }

  const submit = async () => {
    if (!file) return
    const sigUrl = buildSignatureDataUrl()
    if (!sigUrl) {
      setError('Draw your signature or type your name below.')
      return
    }
    setIsProcessing(true)
    setError(null)
    setSuccess(false)
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('signature', sigUrl)
      fd.append('position', position)
      fd.append('pages', pages.trim() || 'all')

      const res = await postPdfApi('/api/pdf/sign', fd)
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.detail || `Server error: ${res.status}`)
      }
      await downloadResponseBlob(res, `${file.name.replace(/\.pdf$/i, '')}_signed.pdf`)
      setSuccess(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to sign PDF.')
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="merge-page">
      <Navbar />
      <main className="merge-main">
        <div className="merge-container">
          <ToolBreadcrumbs route="/sign" />
          <header className="merge-header">
            <h1>Sign PDF</h1>
            <p>Draw or type your signature and place it onto any PDF page.</p>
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
                  id="sign-pdf-input"
                  accept=".pdf"
                  onChange={onInputChange}
                  disabled={isProcessing}
                  aria-label="Select PDF file"
                />
                <label htmlFor="sign-pdf-input" className="upload-label">
                  <div className="upload-icon">✍️</div>
                  <p className="upload-text">
                    {file ? `${file.name} (${formatBytes(file.size)})` : 'Drag & drop a PDF file here, or click to select'}
                  </p>
                  <p className="upload-hint">Select one PDF file (max 25 MB)</p>
                </label>
              </div>

              {file && (
                <div className="action-section">
                  <div className="tool-options-card">
                    <div className="tool-options-title">Draw Signature</div>
                    <div className="signature-pad-wrap">
                      <canvas
                        ref={canvasRef}
                        width={560}
                        height={160}
                        className="signature-canvas"
                        onPointerDown={onPointerDown}
                        onPointerMove={onPointerMove}
                        onPointerUp={onPointerUp}
                        onPointerLeave={onPointerUp}
                      />
                      <div className="signature-toolbar">
                        <span>Draw above with mouse or touch</span>
                        <button type="button" className="workflow-chip-btn" onClick={clearPad}>
                          Clear Signature
                        </button>
                      </div>
                    </div>

                    <div className="tool-field">
                      <label htmlFor="typed-sig">Or Type Signature</label>
                      <input
                        id="typed-sig"
                        type="text"
                        className="page-range-input"
                        value={typedSig}
                        onChange={(e) => setTypedSig(e.target.value)}
                        placeholder="e.g. Amresh Kumar"
                        disabled={isProcessing}
                      />
                    </div>

                    <div className="tool-form-grid">
                      <div className="tool-field">
                        <label htmlFor="sign-pos">Placement</label>
                        <select
                          id="sign-pos"
                          className="page-range-input"
                          value={position}
                          onChange={(e) =>
                            setPosition(e.target.value as 'bottom-right' | 'bottom-left' | 'bottom-center' | 'center')
                          }
                          disabled={isProcessing}
                        >
                          <option value="bottom-right">Bottom Right</option>
                          <option value="bottom-left">Bottom Left</option>
                          <option value="bottom-center">Bottom Center</option>
                          <option value="center">Page Center</option>
                        </select>
                      </div>
                      <div className="tool-field">
                        <label htmlFor="sign-pages">Pages (e.g. all, or 1)</label>
                        <input
                          id="sign-pages"
                          type="text"
                          className="page-range-input"
                          value={pages}
                          onChange={(e) => setPages(e.target.value)}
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
                  PDF signed successfully! Your download should start automatically.
                </div>
              )}

              <div className="action-buttons" style={{ marginTop: 20 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setFile(null)
                    clearPad()
                    setTypedSig('')
                    setError(null)
                    setSuccess(false)
                  }}
                  disabled={!file || isProcessing}
                >
                  Clear All
                </button>
                <button type="button" className="btn btn-primary" onClick={submit} disabled={!file || isProcessing}>
                  {isProcessing ? 'Signing...' : 'Sign PDF'}
                </button>
              </div>
            </section>
          </div>

          <ToolSeoSection route="/sign" />
        </div>
      </main>
      <Footer />
    </div>
  )
}
