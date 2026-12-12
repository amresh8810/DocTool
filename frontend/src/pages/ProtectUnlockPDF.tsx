import { useState, useCallback, type ChangeEvent, type DragEvent } from 'react'
import { Navbar } from '../components/Navbar'
import { Footer } from '../components/Footer'
import { ToolBreadcrumbs, ToolSeoSection } from '../components/ToolSeoSection'
import { MAX_FILE_SIZE, downloadResponseBlob, formatBytes } from '../utils/fileHelpers'
import { postPdfApi } from '../utils/pdfApiClient'

interface ProtectUnlockProps {
  mode: 'protect' | 'unlock'
}

export function ProtectUnlockPDFPage({ mode }: ProtectUnlockProps) {
  const [file, setFile] = useState<File | null>(null)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [dragActive, setDragActive] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const isProtect = mode === 'protect'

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

  const submit = async () => {
    if (!file) return
    if (!password.trim()) {
      setError('Enter a password.')
      return
    }
    if (isProtect && password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    setIsProcessing(true)
    setError(null)
    setSuccess(false)
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('password', password)

      const endpoint = isProtect ? '/api/pdf/protect' : '/api/pdf/unlock'
      const res = await postPdfApi(endpoint, fd)
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.detail || `Server error: ${res.status}`)
      }
      const suffix = isProtect ? 'protected' : 'unlocked'
      await downloadResponseBlob(res, `${file.name.replace(/\.pdf$/i, '')}_${suffix}.pdf`)
      setSuccess(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Operation failed.')
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="merge-page">
      <Navbar />
      <main className="merge-main">
        <div className="merge-container">
          <ToolBreadcrumbs route={isProtect ? '/protect' : '/unlock'} />
          <header className="merge-header">
            <h1>{isProtect ? 'Protect PDF' : 'Unlock PDF'}</h1>
            <p>
              {isProtect
                ? 'Encrypt your PDF with a password to restrict unauthorized opening.'
                : 'Remove password protection from an encrypted PDF using its password.'}
            </p>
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
                  id="security-pdf-input"
                  accept=".pdf"
                  onChange={onInputChange}
                  disabled={isProcessing}
                  aria-label="Select PDF file"
                />
                <label htmlFor="security-pdf-input" className="upload-label">
                  <div className="upload-icon">{isProtect ? '🔒' : '🔓'}</div>
                  <p className="upload-text">
                    {file ? `${file.name} (${formatBytes(file.size)})` : 'Drag & drop a PDF file here, or click to select'}
                  </p>
                  <p className="upload-hint">Select one PDF file (max 25 MB)</p>
                </label>
              </div>

              {file && (
                <div className="action-section">
                  <div className="tool-options-card">
                    <div className="tool-options-title">{isProtect ? 'Set Encryption Password' : 'Enter Current Password'}</div>
                    <div className="tool-field">
                      <label htmlFor="pdf-password">{isProtect ? 'Password' : 'PDF Password'}</label>
                      <input
                        id="pdf-password"
                        type="password"
                        className="page-range-input"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter password"
                        disabled={isProcessing}
                      />
                    </div>
                    {isProtect && (
                      <div className="tool-field">
                        <label htmlFor="pdf-password-confirm">Confirm Password</label>
                        <input
                          id="pdf-password-confirm"
                          type="password"
                          className="page-range-input"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Re-enter password"
                          disabled={isProcessing}
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {error && <div className="error-message" role="alert">{error}</div>}
              {success && (
                <div className="success-message" role="status">
                  {isProtect ? 'PDF encrypted and protected!' : 'PDF unlocked successfully!'}
                </div>
              )}

              <div className="action-buttons" style={{ marginTop: 20 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setFile(null)
                    setPassword('')
                    setConfirmPassword('')
                    setError(null)
                    setSuccess(false)
                  }}
                  disabled={!file || isProcessing}
                >
                  Clear File
                </button>
                <button type="button" className="btn btn-primary" onClick={submit} disabled={!file || isProcessing}>
                  {isProcessing ? 'Processing...' : isProtect ? 'Protect PDF' : 'Unlock PDF'}
                </button>
              </div>
            </section>
          </div>

          <ToolSeoSection route={isProtect ? '/protect' : '/unlock'} />
        </div>
      </main>
      <Footer />
    </div>
  )
}
