import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Navbar } from '../components/Navbar'
import { Footer } from '../components/Footer'
import { ToolBreadcrumbs, ToolSeoSection } from '../components/ToolSeoSection'

export function ContactPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [topic, setTopic] = useState('Bug Report')
  const [message, setMessage] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submittedMailto, setSubmittedMailto] = useState<string | null>(null)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const cleanName = name.trim()
    const cleanEmail = email.trim()
    const cleanMessage = message.trim()

    if (cleanName.length < 2) {
      setError('Please enter your name (at least 2 characters).')
      setSubmittedMailto(null)
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address so we can reply.')
      setSubmittedMailto(null)
      return
    }
    if (cleanMessage.length < 15) {
      setError('Please share at least 15 characters describing your question or issue.')
      setSubmittedMailto(null)
      return
    }

    setError(null)
    const subject = encodeURIComponent(`[SimplPDF ${topic}] Inquiry from ${cleanName}`)
    const body = encodeURIComponent(
      `Name: ${cleanName}\nReply Email: ${cleanEmail}\nTopic: ${topic}\n\nMessage:\n${cleanMessage}`,
    )
    setSubmittedMailto(`mailto:support@simplpdf.com?subject=${subject}&body=${body}`)
  }

  return (
    <div className="merge-page">
      <Navbar />

      <main className="merge-main">
        <div className="merge-container">
          <ToolBreadcrumbs route="/contact" />
          <header className="merge-header">
            <h1>Contact SimplPDF</h1>
            <p>
              Questions about PDF processing, privacy policies, or bug reports? Reach our team at{' '}
              <a href="mailto:support@simplpdf.com" className="seo-inline-link">
                support@simplpdf.com
              </a>
              .
            </p>
          </header>

          <div className="merge-content" style={{ textAlign: 'left' }}>
            <div className="seo-highlights-grid" style={{ marginBottom: 28 }}>
              <div className="seo-highlight-card">
                <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 8px', color: '#1e222b' }}>
                  Email Support
                </h2>
                <p>
                  Direct inquiries &amp; account deletion requests:{' '}
                  <a href="mailto:support@simplpdf.com" className="seo-inline-link">
                    support@simplpdf.com
                  </a>
                </p>
              </div>
              <div className="seo-highlight-card">
                <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 8px', color: '#1e222b' }}>
                  Source &amp; Issue Tracker
                </h2>
                <p>
                  View updates or open technical bug reports on{' '}
                  <a
                    href="https://github.com/amresh8810/DocTool"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="seo-inline-link"
                  >
                    GitHub (amresh8810/DocTool)
                  </a>
                  .
                </p>
              </div>
              <div className="seo-highlight-card">
                <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 8px', color: '#1e222b' }}>
                  Privacy Before Sending
                </h2>
                <p>
                  Please do not attach confidential IDs or document passwords. Read our{' '}
                  <Link to="/privacy" className="seo-inline-link">
                    Privacy &amp; Retention Policy
                  </Link>
                  .
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="tool-options-card" noValidate>
              <h2 className="tool-options-title" style={{ marginBottom: 12 }}>
                Prepare an Inquiry Email
              </h2>
              <div style={{ display: 'grid', gap: 14 }}>
                <div className="tool-field">
                  <label htmlFor="contact-name">Your Name</label>
                  <input
                    id="contact-name"
                    type="text"
                    className="page-range-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    required
                  />
                </div>
                <div className="tool-field">
                  <label htmlFor="contact-email">Reply Email</label>
                  <input
                    id="contact-email"
                    type="email"
                    className="page-range-input"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                  />
                </div>
                <div className="tool-field">
                  <label htmlFor="contact-topic">Topic</label>
                  <select
                    id="contact-topic"
                    className="page-range-input"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                  >
                    <option value="Bug Report">Bug Report</option>
                    <option value="Privacy & Account Deletion">Privacy &amp; Account Deletion</option>
                    <option value="Tool Feedback">Tool Feedback / Request</option>
                    <option value="General Inquiry">General Inquiry</option>
                  </select>
                </div>
                <div className="tool-field">
                  <label htmlFor="contact-message">Message</label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    className="page-range-input"
                    style={{ resize: 'vertical', minHeight: 110 }}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Include the tool page URL, browser/device, file size, and what happened."
                    required
                  />
                </div>

                {error && (
                  <div className="error-message" role="alert">
                    {error}
                  </div>
                )}

                {submittedMailto && (
                  <div className="success-message" role="status">
                    Message prepared!{' '}
                    <a href={submittedMailto} className="seo-inline-link">
                      Click here to open your email app addressed to support@simplpdf.com
                    </a>
                    .
                  </div>
                )}

                <div className="action-buttons" style={{ justifyContent: 'flex-start' }}>
                  <button type="submit" className="btn btn-primary">
                    Prepare Email Message
                  </button>
                </div>
              </div>
            </form>
          </div>

          <ToolSeoSection route="/contact" />
        </div>
      </main>

      <Footer />
    </div>
  )
}
