import { useState, useCallback, type ChangeEvent, type DragEvent } from 'react'
import { Navbar } from '../components/Navbar'
import { Footer } from '../components/Footer'
import { ToolBreadcrumbs, ToolSeoSection } from '../components/ToolSeoSection'
import { MAX_FILE_SIZE, downloadResponseBlob, formatBytes } from '../utils/fileHelpers'
import { postPdfApi } from '../utils/pdfApiClient'

type OfficeMode = 'to-ppt' | 'word-to-pdf' | 'excel-to-pdf' | 'ppt-to-pdf'

const CONFIG: Record<
  OfficeMode,
  {
    title: string
    subtitle: string
    accept: string
    extHint: string
    endpoint: string
    buttonLabel: string
    fallbackOut: string
  }
> = {
  'to-ppt': {
    title: 'PDF to PowerPoint',
    subtitle: 'Convert PDF pages into editable PowerPoint (.pptx) slides.',
    accept: '.pdf',
    extHint: 'Select one PDF file (max 25 MB)',
    endpoint: '/api/pdf/to-ppt',
    buttonLabel: 'Convert to PowerPoint',
    fallbackOut: 'presentation.pptx',
  },
  'word-to-pdf': {
    title: 'Word to PDF',
    subtitle: 'Convert Word (.docx) documents into clean, shareable PDF files.',
    accept: '.docx',
    extHint: 'Select one Word .docx file (max 25 MB)',
    endpoint: '/api/pdf/word-to-pdf',
    buttonLabel: 'Convert to PDF',
    fallbackOut: 'document.pdf',
  },
  'excel-to-pdf': {
    title: 'Excel to PDF',
    subtitle: 'Convert Excel (.xlsx) spreadsheets into clean landscape PDF tables.',
    accept: '.xlsx',
    extHint: 'Select one Excel .xlsx file (max 25 MB)',
    endpoint: '/api/pdf/excel-to-pdf',
    buttonLabel: 'Convert to PDF',
    fallbackOut: 'spreadsheet.pdf',
  },
  'ppt-to-pdf': {
    title: 'PowerPoint to PDF',
    subtitle: 'Convert PowerPoint (.pptx) presentations into portable PDF slides.',
    accept: '.pptx',
    extHint: 'Select one PowerPoint .pptx file (max 25 MB)',
    endpoint: '/api/pdf/ppt-to-pdf',
    buttonLabel: 'Convert to PDF',
    fallbackOut: 'slides.pdf',
  },
}

export function OfficeConvertPDFPage({ mode }: { mode: OfficeMode }) {
  const cfg = CONFIG[mode]
  const [file, setFile] = useState<File | null>(null)
  const [dragActive, setDragActive] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const handleFile = useCallback(
    (f: File) => {
      if (!f.name.toLowerCase().endsWith(cfg.accept)) {
        setError(`${f.name}: Please select a ${cfg.accept} file.`)
        return
      }
      if (f.size > MAX_FILE_SIZE) {
        setError(`${f.name}: Exceeds 25 MB limit.`)
        return
      }
      setFile(f)
      setError(null)
      setSuccess(false)
    },
    [cfg.accept],
  )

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
    setIsProcessing(true)
    setError(null)
    setSuccess(false)
    try {
      const fd = new FormData()
      fd.append('file', file)

      const res = await postPdfApi(cfg.endpoint, fd)
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.detail || `Server error: ${res.status}`)
      }
      await downloadResponseBlob(res, cfg.fallbackOut)
      setSuccess(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Conversion failed.')
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="merge-page">
      <Navbar />
      <main className="merge-main">
        <div className="merge-container">
          <ToolBreadcrumbs route={`/${mode}`} />
          <header className="merge-header">
            <h1>{cfg.title}</h1>
            <p>{cfg.subtitle}</p>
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
                  id={`office-${mode}-input`}
                  accept={cfg.accept}
                  onChange={onInputChange}
                  disabled={isProcessing}
                  aria-label={`Select ${cfg.accept} file`}
                />
                <label htmlFor={`office-${mode}-input`} className="upload-label">
                  <div className="upload-icon">📑</div>
                  <p className="upload-text">
                    {file ? `${file.name} (${formatBytes(file.size)})` : `Drag & drop a ${cfg.accept} file here, or click to select`}
                  </p>
                  <p className="upload-hint">{cfg.extHint}</p>
                </label>
              </div>

              {error && <div className="error-message" role="alert">{error}</div>}
              {success && (
                <div className="success-message" role="status">
                  Conversion complete! Your download should start automatically.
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
                  {isProcessing ? 'Converting...' : cfg.buttonLabel}
                </button>
              </div>
            </section>
          </div>

          <ToolSeoSection route={`/${mode}`} />
        </div>
      </main>
      <Footer />
    </div>
  )
}
