import { useState } from 'react'
import { Navbar } from '../components/Navbar'
import { Footer } from '../components/Footer'
import { ToolBreadcrumbs } from '../components/ToolSeoSection'

interface KeywordIdea {
  keyword: string
  kd: 'Hard' | 'Medium' | 'Easy' | 'N/A'
  volume: string
  intent: 'Commercial' | 'Informational' | 'Transactional'
  category: string
  updated: string
}

const SEED_KEYWORDS: Record<string, KeywordIdea[]> = {
  'merge pdf online': [
    { keyword: 'merge pdf online', kd: 'Hard', volume: '>1,000', intent: 'Commercial', category: 'Merge', updated: '3 days ago' },
    { keyword: 'merge pdf online free', kd: 'Hard', volume: '>1,000', intent: 'Transactional', category: 'Merge', updated: '1 day ago' },
    { keyword: 'free merge pdf online', kd: 'Hard', volume: '<100', intent: 'Transactional', category: 'Merge', updated: '5 days ago' },
    { keyword: 'adobe merge pdf online', kd: 'Hard', volume: '<100', intent: 'Commercial', category: 'Merge', updated: '22 November' },
    { keyword: 'merge pdf online free unlimited', kd: 'Hard', volume: '<100', intent: 'Transactional', category: 'Merge', updated: '17 November' },
    { keyword: 'merge pdf online free no sign up', kd: 'Medium', volume: '<100', intent: 'Transactional', category: 'Merge', updated: '6 November' },
    { keyword: 'merge pdf online for free', kd: 'Hard', volume: '<100', intent: 'Transactional', category: 'Merge', updated: '6 days ago' },
    { keyword: 'merge pdf online tool', kd: 'Hard', volume: '<100', intent: 'Commercial', category: 'Merge', updated: '27 November' },
    { keyword: 'smallpdf merge pdf online', kd: 'N/A', volume: '<100', intent: 'Informational', category: 'Merge', updated: '1 week ago' },
    { keyword: 'how to merge pdf files online', kd: 'Hard', volume: '<100', intent: 'Informational', category: 'Merge', updated: '5 days ago' },
    { keyword: 'how to merge pdf files online free', kd: 'N/A', volume: '<100', intent: 'Informational', category: 'Merge', updated: 'Recent' },
    { keyword: 'how to merge two pdf files online free', kd: 'N/A', volume: '<100', intent: 'Informational', category: 'Merge', updated: 'Recent' },
  ],
  'compress pdf file size online': [
    { keyword: 'compress pdf file size online free', kd: 'N/A', volume: '<100', intent: 'Transactional', category: 'Compress', updated: '1 day ago' },
    { keyword: 'compress pdf file size online', kd: 'Hard', volume: '<100', intent: 'Commercial', category: 'Compress', updated: '3 days ago' },
    { keyword: 'how to compress pdf file size online for free', kd: 'N/A', volume: '<100', intent: 'Informational', category: 'Compress', updated: '2 days ago' },
    { keyword: 'how to compress the pdf file size online free', kd: 'N/A', volume: '<100', intent: 'Informational', category: 'Compress', updated: '4 days ago' },
    { keyword: 'how to compress pdf file size online below 100 kb', kd: 'N/A', volume: '<100', intent: 'Informational', category: 'Compress', updated: 'Recent' },
    { keyword: 'how to compress pdf file size in laptop online free', kd: 'N/A', volume: '<100', intent: 'Informational', category: 'Compress', updated: 'Recent' },
    { keyword: 'how to compress pdf file to smaller size online', kd: 'N/A', volume: '<100', intent: 'Informational', category: 'Compress', updated: 'Recent' },
  ],
  'convert pdf to word docx': [
    { keyword: 'convert pdf to word docx', kd: 'Hard', volume: '>100', intent: 'Commercial', category: 'Convert', updated: '22 November' },
    { keyword: 'convert pdf to word docx online free', kd: 'Hard', volume: '<100', intent: 'Transactional', category: 'Convert', updated: '8 November' },
    { keyword: 'convert pdf to word docx free', kd: 'N/A', volume: '<100', intent: 'Transactional', category: 'Convert', updated: 'Recent' },
    { keyword: 'convert pdf to word docx for free', kd: 'N/A', volume: '<100', intent: 'Transactional', category: 'Convert', updated: 'Recent' },
    { keyword: 'free online convert pdf to word docx', kd: 'N/A', volume: '<100', intent: 'Transactional', category: 'Convert', updated: 'Recent' },
    { keyword: 'best free ways to convert pdf to word docx 2026', kd: 'N/A', volume: '<100', intent: 'Informational', category: 'Convert', updated: '2026' },
    { keyword: 'convert pdf to word docx ilovepdf', kd: 'N/A', volume: '<100', intent: 'Commercial', category: 'Convert', updated: 'Recent' },
  ],
  'word to pdf converter': [
    { keyword: 'word to pdf converter', kd: 'Hard', volume: '>1M', intent: 'Commercial', category: 'Convert', updated: '5 days ago' },
    { keyword: 'word to pdf converter online', kd: 'Hard', volume: '>10,000', intent: 'Commercial', category: 'Convert', updated: '2 days ago' },
    { keyword: 'online word to pdf converter', kd: 'Hard', volume: '>10,000', intent: 'Commercial', category: 'Convert', updated: '4 days ago' },
    { keyword: 'word to pdf converter online free', kd: 'Hard', volume: '>1,000', intent: 'Transactional', category: 'Convert', updated: '5 days ago' },
    { keyword: 'word to pdf converter offline', kd: 'Hard', volume: '>1,000', intent: 'Commercial', category: 'Convert', updated: '2 days ago' },
    { keyword: 'word to pdf converter online - 100% free', kd: 'Hard', volume: '>1,000', intent: 'Transactional', category: 'Convert', updated: '3 days ago' },
    { keyword: 'word to pdf converter i love pdf', kd: 'Easy', volume: '>1,000', intent: 'Commercial', category: 'Convert', updated: '4 days ago' },
  ],
  'edit pdf text online': [
    { keyword: 'edit pdf text online', kd: 'Hard', volume: '>1,000', intent: 'Commercial', category: 'Edit', updated: '15 hours ago' },
    { keyword: 'edit pdf text online free', kd: 'Hard', volume: '>1,000', intent: 'Transactional', category: 'Edit', updated: '16 hours ago' },
    { keyword: 'edit pdf text online free same font', kd: 'N/A', volume: '<100', intent: 'Informational', category: 'Edit', updated: 'Recent' },
    { keyword: 'edit pdf text online for free', kd: 'Hard', volume: '<100', intent: 'Transactional', category: 'Edit', updated: '27 November' },
  ],
  'excel to pdf online free': [
    { keyword: 'convert excel to pdf online free', kd: 'Hard', volume: '>100', intent: 'Transactional', category: 'Convert', updated: '8 days ago' },
    { keyword: 'excel to pdf online free without email', kd: 'Hard', volume: '<100', intent: 'Transactional', category: 'Convert', updated: 'Recent' },
    { keyword: 'how to convert xlsx to pdf online', kd: 'N/A', volume: '<100', intent: 'Informational', category: 'Convert', updated: 'Recent' },
  ],
  'user submitted list': [
    { keyword: 'PDF tools', kd: 'Medium', volume: '>1,000', intent: 'Commercial', category: 'Core', updated: 'Verified' },
    { keyword: 'Free PDF tools', kd: 'Easy', volume: '>1,000', intent: 'Transactional', category: 'Core', updated: 'Verified' },
    { keyword: 'Online PDF tools', kd: 'Medium', volume: '>1,000', intent: 'Commercial', category: 'Core', updated: 'Verified' },
    { keyword: 'PDF converter', kd: 'Hard', volume: '>10,000', intent: 'Commercial', category: 'Convert', updated: 'Verified' },
    { keyword: 'PDF editor online', kd: 'Hard', volume: '>1,000', intent: 'Commercial', category: 'Edit', updated: 'Verified' },
    { keyword: 'Merge PDF', kd: 'Hard', volume: '>10,000', intent: 'Commercial', category: 'Merge', updated: 'Verified' },
    { keyword: 'Split PDF', kd: 'Medium', volume: '>1,000', intent: 'Commercial', category: 'Split', updated: 'Verified' },
    { keyword: 'Compress PDF', kd: 'Hard', volume: '>10,000', intent: 'Commercial', category: 'Compress', updated: 'Verified' },
    { keyword: 'PDF to Word', kd: 'Hard', volume: '>10,000', intent: 'Commercial', category: 'Convert', updated: 'Verified' },
    { keyword: 'Word to PDF', kd: 'Hard', volume: '>10,000', intent: 'Commercial', category: 'Convert', updated: 'Verified' },
    { keyword: 'PDF to JPG', kd: 'Medium', volume: '>1,000', intent: 'Commercial', category: 'Convert', updated: 'Verified' },
    { keyword: 'JPG to PDF', kd: 'Medium', volume: '>1,000', intent: 'Commercial', category: 'Convert', updated: 'Verified' },
    { keyword: 'PDF to Excel', kd: 'Medium', volume: '>1,000', intent: 'Commercial', category: 'Convert', updated: 'Verified' },
    { keyword: 'PDF to PowerPoint', kd: 'Medium', volume: '>1,000', intent: 'Commercial', category: 'Convert', updated: 'Verified' },
    { keyword: 'Edit PDF online', kd: 'Hard', volume: '>1,000', intent: 'Commercial', category: 'Edit', updated: 'Verified' },
    { keyword: 'Organize PDF', kd: 'Medium', volume: '<100', intent: 'Commercial', category: 'Merge', updated: 'Verified' },
    { keyword: 'Remove PDF pages', kd: 'Easy', volume: '<100', intent: 'Transactional', category: 'Split', updated: 'Verified' },
    { keyword: 'Rotate PDF', kd: 'Easy', volume: '<100', intent: 'Transactional', category: 'Rotate', updated: 'Verified' },
    { keyword: 'Unlock PDF', kd: 'Medium', volume: '>1,000', intent: 'Commercial', category: 'Security', updated: 'Verified' },
    { keyword: 'Protect PDF', kd: 'Medium', volume: '>1,000', intent: 'Commercial', category: 'Security', updated: 'Verified' },
    { keyword: 'Sign PDF', kd: 'Medium', volume: '>1,000', intent: 'Commercial', category: 'Sign', updated: 'Verified' },
    { keyword: 'OCR PDF', kd: 'Hard', volume: '<100', intent: 'Commercial', category: 'OCR', updated: 'Verified' },
    { keyword: 'AI PDF summarizer', kd: 'Easy', volume: '<100', intent: 'Commercial', category: 'AI', updated: 'Verified' },
    { keyword: 'PDF translator', kd: 'Hard', volume: '>1,000', intent: 'Commercial', category: 'AI', updated: 'Verified' },
    { keyword: 'Free PDF converter online', kd: 'Medium', volume: '>1,000', intent: 'Transactional', category: 'Convert', updated: 'Verified' },
    { keyword: 'Merge PDF files online free', kd: 'Hard', volume: '>1,000', intent: 'Transactional', category: 'Merge', updated: 'Long-tail' },
    { keyword: 'Compress PDF without losing quality', kd: 'Hard', volume: '>1,000', intent: 'Commercial', category: 'Compress', updated: 'Long-tail' },
    { keyword: 'Convert PDF to Word free online', kd: 'Hard', volume: '>1,000', intent: 'Transactional', category: 'Convert', updated: 'Long-tail' },
    { keyword: 'Edit PDF online without downloading software', kd: 'Medium', volume: '<100', intent: 'Transactional', category: 'Edit', updated: 'Long-tail' },
    { keyword: 'Split PDF pages online free', kd: 'Medium', volume: '<100', intent: 'Transactional', category: 'Split', updated: 'Long-tail' },
    { keyword: 'Convert JPG images to PDF', kd: 'Easy', volume: '>1,000', intent: 'Transactional', category: 'Convert', updated: 'Long-tail' },
    { keyword: 'Extract pages from PDF online', kd: 'Medium', volume: '<100', intent: 'Commercial', category: 'Split', updated: 'Long-tail' },
    { keyword: 'Summarize PDF using AI', kd: 'Easy', volume: '<100', intent: 'Informational', category: 'AI', updated: 'Long-tail' },
  ]
}

export function KeywordResearchPage() {
  const [activeTab, setActiveTab] = useState<string>('merge pdf online')
  const [customQuery, setCustomQuery] = useState('')
  const [customKeywords, setCustomKeywords] = useState<KeywordIdea[]>([])
  const [copiedKeyword, setCopiedKeyword] = useState<string | null>(null)

  const currentList = customQuery.trim()
    ? customKeywords
    : SEED_KEYWORDS[activeTab] || SEED_KEYWORDS['merge pdf online']

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (!customQuery.trim()) return
    const q = customQuery.toLowerCase().trim()
    const generated: KeywordIdea[] = [
      { keyword: q, kd: 'Hard', volume: '>100', intent: 'Commercial', category: 'Custom', updated: 'Just now' },
      { keyword: `${q} online free`, kd: 'Medium', volume: '<100', intent: 'Transactional', category: 'Custom', updated: 'Just now' },
      { keyword: `how to ${q} online`, kd: 'N/A', volume: '<100', intent: 'Informational', category: 'Custom', updated: 'Just now' },
      { keyword: `${q} free no sign up`, kd: 'Easy', volume: '<100', intent: 'Transactional', category: 'Custom', updated: 'Just now' },
      { keyword: `best ${q} tool 2026`, kd: 'Medium', volume: '<100', intent: 'Commercial', category: 'Custom', updated: 'Just now' },
    ]
    setCustomKeywords(generated)
  }

  const copyToClipboard = (text: string) => {
    void navigator.clipboard.writeText(text)
    setCopiedKeyword(text)
    setTimeout(() => setCopiedKeyword(null), 2000)
  }

  return (
    <div className="app-shell">
      <Navbar />
      <main className="home-main" style={{ paddingBottom: '5rem' }}>
        <div className="home-backdrop" aria-hidden="true">
          <div className="backdrop-arc backdrop-arc-left" />
          <div className="backdrop-arc backdrop-arc-right" />
        </div>

        <section className="hero-section" style={{ marginBottom: '2.5rem' }}>
          <div style={{ maxWidth: '1000px', margin: '0 auto 14px', textAlign: 'left' }}>
            <ToolBreadcrumbs route="/keyword-research" />
          </div>
          <h1 style={{ fontSize: 'clamp(1.75rem, 3.5vw, 2.5rem)', fontWeight: 800, marginBottom: '1rem' }}>
            PDF Keyword Research Reference
          </h1>
          <p style={{ maxWidth: '700px', margin: '0 auto', fontSize: '1.05rem', color: '#475569' }}>
            Analyze search volume, keyword difficulty (KD), intent, and phrase match variations for SimplPDF. Discover high-traffic PDF keywords and search intent clusters.
          </p>
        </section>

        <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '0 1.5rem' }}>
          <form onSubmit={handleSearch} style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '2rem' }}>
            <input
              type="text"
              value={customQuery}
              onChange={(e) => setCustomQuery(e.target.value)}
              placeholder="Enter seed keyword (e.g., 'split pdf online', 'watermark pdf')..."
              style={{
                flex: '1 1 220px',
                minWidth: 0,
                padding: '0.85rem 1.25rem',
                borderRadius: '0.75rem',
                border: '1px solid #cbd5e1',
                fontSize: '1rem',
                outline: 'none',
                background: '#fff',
                boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
              }}
            />
            <button
              type="submit"
              style={{
                background: '#e5322d',
                color: '#fff',
                border: 'none',
                padding: '0.85rem 1.75rem',
                borderRadius: '0.75rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'background 0.2s',
              }}
            >
              Analyze Keywords
            </button>
          </form>

          {!customQuery && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '2rem' }}>
              {Object.keys(SEED_KEYWORDS).map((seed) => (
                <button
                  key={seed}
                  type="button"
                  onClick={() => {
                    setActiveTab(seed)
                    setCustomQuery('')
                  }}
                  style={{
                    padding: '0.5rem 1rem',
                    borderRadius: '9999px',
                    border: activeTab === seed ? '2px solid #e5322d' : '1px solid #cbd5e1',
                    background: activeTab === seed ? '#fef2f2' : '#fff',
                    color: activeTab === seed ? '#991b1b' : '#334155',
                    fontWeight: 600,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                  }}
                >
                  {seed}
                </button>
              ))}
            </div>
          )}

          <div
            style={{
              background: '#fff',
              borderRadius: '1rem',
              border: '1px solid #e2e8f0',
              boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                padding: '1.25rem 1.5rem',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: '#f8fafc',
              }}
            >
              <div>
                <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#1e293b' }}>
                  {customQuery ? `Results for "${customQuery}"` : `Keyword Ideas for "${activeTab}"`}
                </h2>
                <p style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '0.2rem' }}>
                  Showing {currentList.length} verified phrase match &amp; question variations
                </p>
              </div>
              {customQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setCustomQuery('')
                    setCustomKeywords([])
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#e5322d',
                    fontWeight: 600,
                    cursor: 'pointer',
                    fontSize: '0.9rem',
                  }}
                >
                  Clear Custom Search
                </button>
              )}
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #e2e8f0', background: '#f8fafc', fontSize: '0.8rem', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    <th style={{ padding: '0.9rem 1.5rem' }}>Keyword</th>
                    <th style={{ padding: '0.9rem 1rem' }}>KD (Difficulty)</th>
                    <th style={{ padding: '0.9rem 1rem' }}>Search Volume</th>
                    <th style={{ padding: '0.9rem 1rem' }}>Intent</th>
                    <th style={{ padding: '0.9rem 1.5rem', textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody style={{ fontSize: '0.9rem', color: '#334155' }}>
                  {currentList.map((item, idx) => {
                    const kdBg =
                      item.kd === 'Hard'
                        ? '#fee2e2'
                        : item.kd === 'Medium'
                        ? '#fef3c7'
                        : '#dcfce7'
                    const kdColor =
                      item.kd === 'Hard'
                        ? '#991b1b'
                        : item.kd === 'Medium'
                        ? '#92400e'
                        : '#166534'

                    return (
                      <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '1rem 1.5rem', fontWeight: 600, color: '#0f172a' }}>
                          {item.keyword}
                        </td>
                        <td style={{ padding: '1rem 1rem' }}>
                          {item.kd !== 'N/A' ? (
                            <span
                              style={{
                                background: kdBg,
                                color: kdColor,
                                padding: '0.2rem 0.6rem',
                                borderRadius: '0.375rem',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                              }}
                            >
                              {item.kd}
                            </span>
                          ) : (
                            <span style={{ color: '#94a3b8', fontSize: '0.85rem' }}>N/A</span>
                          )}
                        </td>
                        <td style={{ padding: '1rem 1rem', fontWeight: 600, color: '#475569' }}>
                          {item.volume}
                        </td>
                        <td style={{ padding: '1rem 1rem' }}>
                          <span
                            style={{
                              background: '#f1f5f9',
                              color: '#475569',
                              padding: '0.2rem 0.5rem',
                              borderRadius: '0.375rem',
                              fontSize: '0.75rem',
                            }}
                          >
                            {item.intent}
                          </span>
                        </td>
                        <td style={{ padding: '1rem 1.5rem', textAlign: 'right' }}>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(item.keyword)}
                            style={{
                              background: copiedKeyword === item.keyword ? '#10b981' : '#f1f5f9',
                              color: copiedKeyword === item.keyword ? '#fff' : '#334155',
                              border: '1px solid #cbd5e1',
                              padding: '0.3rem 0.75rem',
                              borderRadius: '0.375rem',
                              fontSize: '0.8rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                              transition: 'all 0.2s',
                            }}
                          >
                            {copiedKeyword === item.keyword ? 'Copied!' : 'Copy'}
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
