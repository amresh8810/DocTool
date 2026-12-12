import { useState, useCallback, type ChangeEvent, type DragEvent } from 'react'
import { Navbar } from '../components/Navbar'
import { Footer } from '../components/Footer'
import { MAX_FILE_SIZE, formatBytes } from '../utils/fileHelpers'
import { postPdfApi } from '../utils/pdfApiClient'
import { ToolBreadcrumbs, ToolSeoSection } from '../components/ToolSeoSection'

interface SummaryResult {
  filename: string
  pages: number
  wordCount: number
  readingMinutes: number
  keywords: string[]
  summaryPoints: string[]
}

export function SummarizePDFPage() {
  const [file, setFile] = useState<File | null>(null)
  const [dragActive, setDragActive] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<SummaryResult | null>(null)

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
    setResult(null)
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
    setIsProcessing(true)
    setError(null)
    setResult(null)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await postPdfApi('/api/pdf/summarize', fd)
      const body = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(body.detail || `Server error: ${res.status}`)
      }
      setResult(body as SummaryResult)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to summarize PDF.')
    } finally {
      setIsProcessing(false)
    }
  }

  const downloadSummary = () => {
    if (!result) return
    const content = [
      `Summary: ${result.filename}`,
      `Pages: ${result.pages} | Words: ${result.wordCount} | Reading time: ~${result.readingMinutes} min`,
      `Key Topics: ${result.keywords.join(', ')}`,
      '',
      'Key Takeaways:',
      ...result.summaryPoints.map((pt, i) => `${i + 1}. ${pt}`),
    ].join('\n')

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${result.filename.replace(/\.pdf$/i, '')}_summary.txt`
    document.body.appendChild(a)
    a.click()
    window.URL.revokeObjectURL(url)
    document.body.removeChild(a)
  }

  return (
    <div className="merge-page">
      <Navbar />
      <main className="merge-main">
        <div className="merge-container">
          <ToolBreadcrumbs route="/summarize" />
          <header className="merge-header">
            <h1>Summarize PDF</h1>
            <p>Extract key takeaways, topics, and reading stats from any text-based PDF.</p>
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
                  id="summarize-pdf-input"
                  accept=".pdf"
                  onChange={onInputChange}
                  disabled={isProcessing}
                  aria-label="Select PDF file"
                />
                <label htmlFor="summarize-pdf-input" className="upload-label">
                  <div className="upload-icon">✨</div>
                  <p className="upload-text">
                    {file ? `${file.name} (${formatBytes(file.size)})` : 'Drag & drop a PDF file here, or click to select'}
                  </p>
                  <p className="upload-hint">Select one PDF file (max 25 MB)</p>
                </label>
              </div>

              {error && <div className="error-message" role="alert">{error}</div>}

              <div className="action-buttons" style={{ marginTop: 20 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setFile(null)
                    setError(null)
                    setResult(null)
                  }}
                  disabled={!file || isProcessing}
                >
                  Clear File
                </button>
                <button type="button" className="btn btn-primary" onClick={submit} disabled={!file || isProcessing}>
                  {isProcessing ? 'Analyzing...' : 'Summarize PDF'}
                </button>
              </div>

              {result && (
                <div className="summary-result-card" role="region" aria-label="PDF Summary">
                  <div className="summary-stats-row">
                    <span className="summary-stat">Pages: {result.pages}</span>
                    <span className="summary-stat">Words: {result.wordCount}</span>
                    <span className="summary-stat">~{result.readingMinutes} min read</span>
                  </div>

                  {result.keywords.length > 0 && (
                    <div>
                      <strong>Key Topics: </strong>
                      <span>{result.keywords.join(', ')}</span>
                    </div>
                  )}

                  <div>
                    <strong style={{ display: 'block', marginBottom: 8 }}>Key Takeaways:</strong>
                    <ol className="summary-points">
                      {result.summaryPoints.map((pt, idx) => (
                        <li key={idx}>{pt}</li>
                      ))}
                    </ol>
                  </div>

                  <div>
                    <button type="button" className="btn btn-secondary" onClick={downloadSummary}>
                      Download Summary (.txt)
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>

          <ToolSeoSection route="/summarize" />
        </div>
      </main>
      <Footer />
    </div>
  )
}
