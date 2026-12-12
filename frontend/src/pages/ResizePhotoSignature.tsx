import { useState, useCallback, useEffect } from 'react'
import type { ChangeEvent } from 'react'
import { Navbar } from '../components/Navbar'
import { Footer } from '../components/Footer'
import { ToolBreadcrumbs, ToolSeoSection } from '../components/ToolSeoSection'
import { getSeoConfig } from '../data/seoMetadata'

interface ResizePreset {
  id: string
  label: string
  width: number
  height: number
  maxKb: number
  hint: string
}

const PRESETS: ResizePreset[] = [
  {
    id: 'passport-photo',
    label: 'Passport Photo (413×531 px, ≤50 KB)',
    width: 413,
    height: 531,
    maxKb: 50,
    hint: '3.5×4.5 cm at 300 DPI — common for SSC, Passport & application forms.',
  },
  {
    id: 'signature',
    label: 'Signature (140×60 px, ≤20 KB)',
    width: 140,
    height: 60,
    maxKb: 20,
    hint: 'Compact ink signature size for IBPS, SSC & university forms.',
  },
  {
    id: 'pan-photo',
    label: 'PAN Photo (213×213 px, ≤50 KB)',
    width: 213,
    height: 213,
    maxKb: 50,
    hint: '2.5×2.5 cm at 216 DPI square photograph requirement.',
  },
  {
    id: 'pan-signature',
    label: 'PAN Signature (400×200 px, ≤60 KB)',
    width: 400,
    height: 200,
    maxKb: 60,
    hint: 'Wide high-clarity signature canvas for card applications.',
  },
  {
    id: 'upsc-photo',
    label: 'UPSC Square Photo (350×350 px, ≤300 KB)',
    width: 350,
    height: 350,
    maxKb: 300,
    hint: 'Balanced square portrait preset within UPSC dimension rules.',
  },
  {
    id: 'custom',
    label: 'Custom Dimensions & KB Limit',
    width: 400,
    height: 400,
    maxKb: 100,
    hint: 'Specify exact pixel width, height, and maximum KB cap.',
  },
]

const MAX_INPUT_SIZE = 25 * 1024 * 1024

function formatKb(bytes: number): string {
  return `${(bytes / 1024).toFixed(1)} KB`
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Failed to encode image canvas.'))),
      mime,
      quality,
    )
  })
}

export function ResizePhotoSignaturePage() {
  const seo = getSeoConfig('/resize-photo-signature')

  const [sourceFile, setSourceFile] = useState<File | null>(null)
  const [sourceMeta, setSourceMeta] = useState<{ width: number; height: number } | null>(null)
  const [presetId, setPresetId] = useState<string>('passport-photo')
  const [widthPx, setWidthPx] = useState<number>(413)
  const [heightPx, setHeightPx] = useState<number>(531)
  const [maxKb, setMaxKb] = useState<number>(50)
  const [fitMode, setFitMode] = useState<'contain' | 'cover'>('contain')
  const [format, setFormat] = useState<'image/jpeg' | 'image/png'>('image/jpeg')

  const [dragActive, setDragActive] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [outputUrl, setOutputUrl] = useState<string | null>(null)
  const [outputBytes, setOutputBytes] = useState<number | null>(null)
  const [qualityUsed, setQualityUsed] = useState<number | null>(null)
  const [capMet, setCapMet] = useState<boolean>(true)

  useEffect(() => {
    return () => {
      if (outputUrl) {
        URL.revokeObjectURL(outputUrl)
      }
    }
  }, [outputUrl])

  const clearOutput = useCallback(() => {
    setOutputUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return null
    })
    setOutputBytes(null)
    setQualityUsed(null)
    setCapMet(true)
  }, [])

  const applyPreset = (id: string) => {
    setPresetId(id)
    const found = PRESETS.find((p) => p.id === id)
    if (found && id !== 'custom') {
      setWidthPx(found.width)
      setHeightPx(found.height)
      setMaxKb(found.maxKb)
    }
    clearOutput()
  }

  const handleFile = useCallback(
    (incoming: File) => {
      if (!/^image\/(jpeg|jpg|png|webp)$/i.test(incoming.type) && !/\.(jpe?g|png|webp)$/i.test(incoming.name)) {
        setError('Upload a valid JPG, PNG, or WebP image file.')
        return
      }
      if (incoming.size > MAX_INPUT_SIZE) {
        setError('Image exceeds 25 MB size limit.')
        return
      }
      setError(null)
      clearOutput()
      setSourceFile(incoming)

      const readerUrl = URL.createObjectURL(incoming)
      const img = new Image()
      img.onload = () => {
        setSourceMeta({ width: img.naturalWidth, height: img.naturalHeight })
        URL.revokeObjectURL(readerUrl)
      }
      img.onerror = () => {
        setError('Unable to decode this image file.')
        setSourceFile(null)
        setSourceMeta(null)
        URL.revokeObjectURL(readerUrl)
      }
      img.src = readerUrl
    },
    [clearOutput],
  )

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
        handleFile(e.dataTransfer.files[0])
      }
    },
    [handleFile],
  )

  const onFileInputChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
        handleFile(e.target.files[0])
      }
      e.target.value = ''
    },
    [handleFile],
  )

  const processResize = async () => {
    if (!sourceFile) {
      setError('Select a photo or signature image first.')
      return
    }
    const targetW = Math.round(widthPx)
    const targetH = Math.round(heightPx)
    if (!Number.isFinite(targetW) || targetW < 20 || targetW > 4000) {
      setError('Width must be between 20 px and 4000 px.')
      return
    }
    if (!Number.isFinite(targetH) || targetH < 20 || targetH > 4000) {
      setError('Height must be between 20 px and 4000 px.')
      return
    }
    if (!Number.isFinite(maxKb) || maxKb < 5 || maxKb > 5000) {
      setError('Target max size must be between 5 KB and 5000 KB.')
      return
    }

    setIsProcessing(true)
    setError(null)
    clearOutput()

    let objUrl = ''
    try {
      objUrl = URL.createObjectURL(sourceFile)
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image()
        el.onload = () => resolve(el)
        el.onerror = () => reject(new Error('Failed to decode source image.'))
        el.src = objUrl
      })

      const canvas = document.createElement('canvas')
      canvas.width = targetW
      canvas.height = targetH
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Browser canvas is unavailable.')

      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, targetW, targetH)
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'

      const scaleX = targetW / img.naturalWidth
      const scaleY = targetH / img.naturalHeight
      const scale = fitMode === 'cover' ? Math.max(scaleX, scaleY) : Math.min(scaleX, scaleY)
      const drawW = img.naturalWidth * scale
      const drawH = img.naturalHeight * scale
      const drawX = (targetW - drawW) / 2
      const drawY = (targetH - drawH) / 2

      ctx.drawImage(img, drawX, drawY, drawW, drawH)

      const maxBytes = Math.round(maxKb * 1024)
      let chosenBlob: Blob
      let chosenQ: number | null = null

      if (format === 'image/png') {
        chosenBlob = await canvasToBlob(canvas, 'image/png')
      } else {
        // Binary search JPEG quality between 0.12 and 0.96 for crispest image under maxBytes
        let low = 0.12
        let high = 0.96
        let bestUnder: { blob: Blob; q: number } | null = null
        let smallestBlob: { blob: Blob; q: number } | null = null

        const highBlob = await canvasToBlob(canvas, 'image/jpeg', high)
        if (highBlob.size <= maxBytes) {
          bestUnder = { blob: highBlob, q: high }
        } else {
          smallestBlob = { blob: highBlob, q: high }
          for (let iter = 0; iter < 8; iter++) {
            const mid = (low + high) / 2
            const blob = await canvasToBlob(canvas, 'image/jpeg', mid)
            if (!smallestBlob || blob.size < smallestBlob.blob.size) {
              smallestBlob = { blob, q: mid }
            }
            if (blob.size <= maxBytes) {
              bestUnder = { blob, q: mid }
              low = mid
            } else {
              high = mid
            }
          }
        }

        const picked = bestUnder || smallestBlob!
        chosenBlob = picked.blob
        chosenQ = Math.round(picked.q * 100)
      }

      const resultUrl = URL.createObjectURL(chosenBlob)
      setOutputUrl(resultUrl)
      setOutputBytes(chosenBlob.size)
      setQualityUsed(chosenQ)
      setCapMet(chosenBlob.size <= maxBytes)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to resize image.')
    } finally {
      if (objUrl) URL.revokeObjectURL(objUrl)
      setIsProcessing(false)
    }
  }

  const downloadOutput = () => {
    if (!outputUrl || !sourceFile) return
    const ext = format === 'image/png' ? 'png' : 'jpg'
    const base = sourceFile.name.replace(/\.[^.]+$/, '')
    const a = document.createElement('a')
    a.href = outputUrl
    a.download = `${base}_${Math.round(widthPx)}x${Math.round(heightPx)}.${ext}`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }

  const activePreset = PRESETS.find((p) => p.id === presetId)

  return (
    <div className="merge-page">
      <Navbar />

      <main className="merge-main">
        <div className="merge-container">
          <ToolBreadcrumbs route="/resize-photo-signature" />
          <header className="merge-header">
            <h1>{seo.h1 || 'Resize Photo & Signature'}</h1>
            <p>
              {seo.heroDescription ||
                'Adjust passport photos and signatures to exact pixel dimensions and KB limits inside your browser.'}
            </p>
          </header>

          <div className="merge-content">
            <section className="upload-section">
              <div
                className={`upload-zone ${dragActive ? 'drag-active' : ''} ${sourceFile ? 'has-files' : ''}`}
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
              >
                <input
                  type="file"
                  id="photo-sig-file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  onChange={onFileInputChange}
                  onClick={(e) => e.stopPropagation()}
                  disabled={isProcessing}
                  aria-label="Select photo or signature image"
                />
                <label htmlFor="photo-sig-file" className="upload-label">
                  <div className="upload-icon">🖼️</div>
                  {sourceFile ? (
                    <p className="upload-text">Drop another image or click to replace</p>
                  ) : (
                    <>
                      <p className="upload-text">Drag &amp; drop a photo or signature image, or click to select</p>
                      <p className="upload-hint">JPG, PNG, or WebP (processed locally on your device)</p>
                    </>
                  )}
                </label>
              </div>

              {sourceFile && (
                <div className="file-list" role="list" aria-label="Selected image">
                  <div className="file-item" role="listitem">
                    <div className="file-info">
                      <span className="file-name">{sourceFile.name}</span>
                      <span className="file-size">
                        {formatKb(sourceFile.size)}
                        {sourceMeta ? ` • ${sourceMeta.width}×${sourceMeta.height} px` : ''}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="file-remove"
                      onClick={() => {
                        setSourceFile(null)
                        setSourceMeta(null)
                        clearOutput()
                      }}
                      disabled={isProcessing}
                      aria-label={`Remove ${sourceFile.name}`}
                    >
                      ✕
                    </button>
                  </div>
                </div>
              )}

              <div className="action-section">
                <div className="tool-options-card">
                  <span className="tool-options-title">Exam &amp; Portal Presets</span>
                  <div className="tool-field">
                    <label htmlFor="preset-select">Dimension &amp; KB Preset</label>
                    <select
                      id="preset-select"
                      className="page-range-input"
                      value={presetId}
                      onChange={(e) => applyPreset(e.target.value)}
                      disabled={isProcessing}
                    >
                      {PRESETS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  {activePreset && <p className="action-hint">{activePreset.hint}</p>}

                  <div className="tool-form-grid">
                    <div className="tool-field">
                      <label htmlFor="resize-width">Width (px)</label>
                      <input
                        id="resize-width"
                        type="number"
                        min={20}
                        max={4000}
                        className="page-range-input"
                        value={widthPx}
                        onChange={(e) => {
                          setPresetId('custom')
                          setWidthPx(Number(e.target.value))
                          clearOutput()
                        }}
                        disabled={isProcessing}
                      />
                    </div>
                    <div className="tool-field">
                      <label htmlFor="resize-height">Height (px)</label>
                      <input
                        id="resize-height"
                        type="number"
                        min={20}
                        max={4000}
                        className="page-range-input"
                        value={heightPx}
                        onChange={(e) => {
                          setPresetId('custom')
                          setHeightPx(Number(e.target.value))
                          clearOutput()
                        }}
                        disabled={isProcessing}
                      />
                    </div>
                    <div className="tool-field">
                      <label htmlFor="resize-maxkb">Max file size (KB)</label>
                      <input
                        id="resize-maxkb"
                        type="number"
                        min={5}
                        max={5000}
                        className="page-range-input"
                        value={maxKb}
                        onChange={(e) => {
                          setPresetId('custom')
                          setMaxKb(Number(e.target.value))
                          clearOutput()
                        }}
                        disabled={isProcessing}
                      />
                    </div>
                    <div className="tool-field">
                      <label htmlFor="resize-format">Output Format</label>
                      <select
                        id="resize-format"
                        className="page-range-input"
                        value={format}
                        onChange={(e) => {
                          setFormat(e.target.value as 'image/jpeg' | 'image/png')
                          clearOutput()
                        }}
                        disabled={isProcessing}
                      >
                        <option value="image/jpeg">JPG / JPEG (Adjustable KB)</option>
                        <option value="image/png">PNG (Lossless)</option>
                      </select>
                    </div>
                  </div>

                  <div className="tool-radio-group">
                    <label className="tool-radio">
                      <input
                        type="radio"
                        name="fit-mode"
                        checked={fitMode === 'contain'}
                        onChange={() => {
                          setFitMode('contain')
                          clearOutput()
                        }}
                        disabled={isProcessing}
                      />
                      <span>Contain (Pad White Background)</span>
                    </label>
                    <label className="tool-radio">
                      <input
                        type="radio"
                        name="fit-mode"
                        checked={fitMode === 'cover'}
                        onChange={() => {
                          setFitMode('cover')
                          clearOutput()
                        }}
                        disabled={isProcessing}
                      />
                      <span>Cover (Center Crop)</span>
                    </label>
                  </div>
                </div>

                {error && (
                  <div className="error-message" role="alert">
                    {error}
                  </div>
                )}

                {outputUrl && outputBytes !== null && (
                  <>
                    <div className={capMet ? 'success-message' : 'error-message'} role="status">
                      {capMet
                        ? `Resized image ready (${Math.round(widthPx)}×${Math.round(heightPx)} px, ${formatKb(outputBytes)}).`
                        : `Generated at ${formatKb(outputBytes)}, which exceeds ${maxKb} KB. Switch output format to JPG or increase max KB.`}
                    </div>

                    <div className="file-summary">
                      <span>Dimensions: {Math.round(widthPx)}×{Math.round(heightPx)} px</span>
                      <span>Output: {formatKb(outputBytes)}</span>
                      {qualityUsed !== null && <span>JPEG Quality: {qualityUsed}%</span>}
                    </div>

                    <div className="summary-result-card" style={{ alignItems: 'center' }}>
                      <img
                        src={outputUrl}
                        alt="Resized photo or signature preview"
                        width={Math.min(320, Math.round(widthPx))}
                        height={Math.min(320, Math.round(heightPx))}
                        style={{
                          maxWidth: '100%',
                          height: 'auto',
                          border: '1px solid #d5d9e2',
                          borderRadius: '6px',
                          background: '#ffffff',
                        }}
                      />
                      <button type="button" className="btn btn-primary" onClick={downloadOutput}>
                        Download Resized {format === 'image/png' ? 'PNG' : 'JPG'}
                      </button>
                    </div>
                  </>
                )}

                <div className="action-buttons">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setSourceFile(null)
                      setSourceMeta(null)
                      setError(null)
                      clearOutput()
                    }}
                    disabled={!sourceFile || isProcessing}
                  >
                    Clear Image
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={processResize}
                    disabled={!sourceFile || isProcessing}
                  >
                    {isProcessing ? (
                      <>
                        <span className="spinner" aria-hidden="true"></span>
                        Resizing...
                      </>
                    ) : (
                      'Resize & Preview'
                    )}
                  </button>
                </div>

                <p className="action-hint">
                  Your photos and signatures are resized directly inside HTML5 Canvas on your device and are never uploaded.
                </p>
              </div>
            </section>
          </div>

          <ToolSeoSection route="/resize-photo-signature" />
        </div>
      </main>

      <Footer />
    </div>
  )
}
