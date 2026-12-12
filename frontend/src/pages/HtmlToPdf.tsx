import { useState, type ChangeEvent } from 'react'
import { Navbar } from '../components/Navbar'
import { Footer } from '../components/Footer'
import { ToolBreadcrumbs, ToolSeoSection } from '../components/ToolSeoSection'
import { MAX_FILE_SIZE, downloadResponseBlob, formatBytes } from '../utils/fileHelpers'
import { postPdfApi } from '../utils/pdfApiClient'

const SAMPLE_HTML = `<h1>Project Proposal</h1>
<p>SimplPDF converts structured HTML into clean, readable PDF documents.</p>
<ul>
  <li>Fast local processing with no external dependencies</li>
  <li>Supports headings, paragraphs, and bulleted lists</li>
</ul>`

export function HtmlToPdfPage() {
  const [file, setFile] = useState<File | null>(null)
  const [html, setHtml] = useState(SAMPLE_HTML)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const onFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    const lower = f.name.toLowerCase()
    if (!lower.endsWith('.html') && !lower.endsWith('.htm')) {
      setError(`${f.name}: Please select an .html or .htm file.`)
      return
    }
    if (f.size > MAX_FILE_SIZE) {
      setError(`${f.name}: Exceeds 25 MB limit.`)
      return
    }
    setFile(f)
    setError(null)
    setSuccess(false)
  }

  const submit = async () => {
    if (!file && !html.trim()) {
      setError('Paste HTML markup or upload an HTML file.')
      return
    }
    setIsProcessing(true)
    setError(null)
    setSuccess(false)
    try {
      const fd = new FormData()
      if (file) {
        fd.append('file', file)
      } else {
        fd.append('html', html)
      }

      const res = await postPdfApi('/api/pdf/html-to-pdf', fd)
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.detail || `Server error: ${res.status}`)
      }
      await downloadResponseBlob(res, 'webpage.pdf')
      setSuccess(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to convert HTML to PDF.')
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="merge-page">
      <Navbar />
      <main className="merge-main">
        <div className="merge-container">
          <ToolBreadcrumbs route="/html-to-pdf" />
          <header className="merge-header">
            <h1>HTML to PDF</h1>
            <p>Convert HTML markup or an uploaded .html file into a formatted PDF document.</p>
          </header>

          <div className="merge-content">
            <section className="upload-section">
              <div className="tool-field" style={{ marginBottom: 16 }}>
                <label htmlFor="html-markup">Paste HTML Markup</label>
                <textarea
                  id="html-markup"
                  className="tool-textarea"
                  value={html}
                  onChange={(e) => {
                    setHtml(e.target.value)
                    if (file) setFile(null)
                    setSuccess(false)
                  }}
                  disabled={isProcessing}
                />
              </div>

              <div className="tool-options-card">
                <div className="tool-options-title">Or Upload an HTML File</div>
                <input
                  type="file"
                  accept=".html,.htm,text/html"
                  onChange={onFileChange}
                  disabled={isProcessing}
                  aria-label="Upload HTML file"
                />
                {file && (
                  <p className="upload-hint" style={{ textAlign: 'left' }}>
                    Selected file: <strong>{file.name}</strong> ({formatBytes(file.size)}) — this file will be used instead of the text box.
                  </p>
                )}
              </div>

              {error && <div className="error-message" role="alert">{error}</div>}
              {success && (
                <div className="success-message" role="status">
                  HTML converted to PDF successfully!
                </div>
              )}

              <div className="action-buttons" style={{ marginTop: 20 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setFile(null)
                    setHtml('')
                    setError(null)
                    setSuccess(false)
                  }}
                  disabled={isProcessing}
                >
                  Clear
                </button>
                <button type="button" className="btn btn-primary" onClick={submit} disabled={isProcessing}>
                  {isProcessing ? 'Converting...' : 'Convert HTML to PDF'}
                </button>
              </div>
            </section>
          </div>

          <ToolSeoSection route="/html-to-pdf" />
        </div>
      </main>
      <Footer />
    </div>
  )
}
