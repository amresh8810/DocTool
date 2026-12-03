import { useState } from 'react'
import { Routes, Route, Link, useNavigate } from 'react-router-dom'
import { MergePDFPage } from './pages/MergePDF'
import { SplitPDFPage } from './pages/SplitPDF'
import { CompressPDFPage } from './pages/CompressPDF'
import { PDFToWordPage } from './pages/PDFToWord'
import { ExcelPDFPage } from './pages/ExcelPDF'
import './App.css'

// Colorful per-tool icon configuration
const ICON_COLORS: Record<string, string> = {
  merge: '#2563eb',
  split: '#16a34a',
  compress: '#7c3aed',
  word: '#2563eb',
  excel: '#16a34a',
  powerpoint: '#ea580c',
  jpg: '#db2777',
  edit: '#2563eb',
  watermark: '#0f766e',
  rotate: '#4f46e5',
  html: '#f59e0b',
  unlock: '#0f766e',
  protect: '#e5322d',
}

function ToolIcon({ kind }: { kind: string }) {
  const color = ICON_COLORS[kind] || '#777777'
  const svgs: Record<string, React.ReactNode> = {
    merge: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="9" height="9" rx="1" />
        <rect x="12" y="12" width="9" height="9" rx="1" />
      </svg>
    ),
    split: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="M12 3v18" strokeDasharray="4 4" />
      </svg>
    ),
    compress: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="4" width="16" height="16" rx="2" />
        <path d="M8 8l4 4m-4 0l4-4m-4 4l-4-4" />
      </svg>
    ),
    word: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="4" width="6" height="16" rx="1" />
        <rect x="12" y="4" width="8" height="16" rx="1" />
        <path d="M12 8h8M12 12h6M12 16h4" />
      </svg>
    ),
    excel: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="M9 9h6M9 13h6M13 9v8" />
      </svg>
    ),
    powerpoint: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="M7 8h10M7 12h10M7 16h6" />
        <circle cx="17" cy="16" r="1" fill={color} />
      </svg>
    ),
    jpg: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <circle cx="12" cy="13" r="4" />
        <path d="M8.5 10.5l2 2 4-4" />
      </svg>
    ),
    edit: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 3l4.5 4.5L17 12l-4.5-4.5zM3 21l1.9-5.7M3 21l5.7-1.9" />
      </svg>
    ),
    watermark: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M8 8h8v8H8z" />
        <path d="M4 20l16-16" strokeDasharray="4 4" />
        <text x="10" y="14" fontSize="6" fill={color} fontFamily="monospace">abc</text>
      </svg>
    ),
    rotate: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2a10 10 0 1 0 10 10" />
        <path d="M12 2v2M20 12h-2" />
      </svg>
    ),
    html: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 12l4-4 4 4M6 6h12M6 18h12" />
        <path d="M10 6v12" />
      </svg>
    ),
    unlock: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="11" width="12" height="9" rx="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
    ),
    protect: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2l4 10h-8zM12 8v8M7 13h10" />
      </svg>
    ),
    sign: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 12c0-4.41-3.58-8-8-8s-8 3.58-8 8 3.58 8 8 8 8-3.58 8-8z" />
        <path d="M12 12L15 15L19 10" />
      </svg>
    ),
  }
  const Icon = svgs[kind]
  return (
    <div className="tool-icon" style={{ color }}>
      {Icon || <span style={{ color }}>{kind.charAt(0).toUpperCase()}</span>}
    </div>
  )
}

function HomePage() {
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isConvertMenuOpen, setIsConvertMenuOpen] = useState(false)
  const [isAllToolsMenuOpen, setIsAllToolsMenuOpen] = useState(false)
  const navigate = useNavigate()

  const categories = [
    { key: 'all', label: 'All' },
    { key: 'workflows', label: 'Workflows' },
    { key: 'organize', label: 'Organize PDF' },
    { key: 'optimize', label: 'Optimize PDF' },
    { key: 'convert', label: 'Convert PDF' },
    { key: 'edit', label: 'Edit PDF' },
    { key: 'security', label: 'PDF Security' },
    { key: 'intelligence', label: 'PDF Intelligence' },
  ]

  const tools = [
    { id: 'merge', name: 'Merge PDF', category: 'organize', description: 'Combine multiple PDF files into one.', status: 'available', route: '/merge', icon: 'merge' },
    { id: 'split', name: 'Split PDF', category: 'organize', description: 'Split a PDF into separate files.', status: 'available', route: '/split', icon: 'split' },
    { id: 'compress', name: 'Compress PDF', category: 'optimize', description: 'Reduce PDF file size while maintaining quality.', status: 'available', route: '/compress', icon: 'compress' },
    { id: 'to-word', name: 'PDF to Word', category: 'convert', description: 'Convert PDF to editable Word document.', status: 'available', route: '/to-word', icon: 'word' },
    { id: 'to-excel', name: 'PDF to Excel', category: 'convert', description: 'Extract data from PDF to spreadsheet.', status: 'available', route: '/to-excel', icon: 'excel' },
    { id: 'to-ppt', name: 'PDF to PowerPoint', category: 'convert', description: 'Convert PDF to PowerPoint presentation.', status: 'coming-soon', icon: 'powerpoint' },
    { id: 'ppt-to-pdf', name: 'PowerPoint to PDF', category: 'convert', description: 'Convert PowerPoint to PDF format.', status: 'coming-soon', icon: 'powerpoint' },
    { id: 'excel-to-pdf', name: 'Excel to PDF', category: 'convert', description: 'Create PDF from Excel spreadsheets.', status: 'coming-soon', icon: 'excel' },
    { id: 'to-jpg', name: 'PDF to JPG', category: 'convert', description: 'Convert PDF pages to images.', status: 'coming-soon', icon: 'jpg' },
    { id: 'jpg-to-pdf', name: 'JPG to PDF', category: 'convert', description: 'Convert images to PDF format.', status: 'coming-soon', icon: 'jpg' },
    { id: 'word-to-pdf', name: 'Word to PDF', category: 'convert', description: 'Create PDF from Word documents.', status: 'coming-soon', icon: 'word' },
    { id: 'html-to-pdf', name: 'HTML to PDF', category: 'convert', description: 'Convert HTML webpage to PDF.', status: 'coming-soon', icon: 'html' },
    { id: 'edit-tool', name: 'Edit PDF', category: 'edit', description: 'Modify PDF content and pages.', status: 'coming-soon', icon: 'edit' },
    { id: 'watermark', name: 'Watermark PDF', category: 'edit', description: 'Add watermark to PDF pages.', status: 'coming-soon', icon: 'watermark' },
    { id: 'rotate', name: 'Rotate PDF', category: 'organize', description: 'Rotate PDF pages to the desired angle.', status: 'coming-soon', icon: 'rotate' },
    { id: 'sign', name: 'Sign PDF', category: 'security', description: 'Add electronic signature to PDF.', status: 'coming-soon', icon: 'sign' },
    { id: 'unlock', name: 'Unlock PDF', category: 'security', description: 'Remove password protection from PDF.', status: 'coming-soon', icon: 'unlock' },
    { id: 'protect', name: 'Protect PDF', category: 'security', description: 'Add password protection to PDF.', status: 'coming-soon', icon: 'protect' },
  ]

  const convertTools = tools.filter((t) => t.category === 'convert')

  const filteredTools = tools.filter((tool) => {
    const matchesCategory = selectedCategory === 'all' || tool.category === selectedCategory
    return matchesCategory
  })

  const handleToolClick = (tool: typeof tools[number]) => {
    if (tool.status === 'coming-soon') {
      alert(`${tool.name} is coming soon. This feature will be available in a future release.`)
      return
    }
    if (tool.route) {
      navigate(tool.route)
    }
  }

  const handleAuth = (kind: 'login' | 'signup') => {
    alert(`${kind.charAt(0).toUpperCase() + kind.slice(1)} functionality coming soon.`)
  }

  const handleApps = () => {
    alert('DocuTools apps coming soon.')
  }

  return (
    <div className="app">
      {/* Navbar - full viewport width */}
      <nav className="navbar">
        <div className="navbar-inner">
          <Link to="/" className="navbar-brand" onClick={() => setIsMobileMenuOpen(false)}>
            Docu<span>Tools</span>
          </Link>

          <div className="navbar-desktop">
            <Link
              to="/merge"
              className="nav-link"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              MERGE PDF
            </Link>
            <Link
              to="/split"
              className="nav-link"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              SPLIT PDF
            </Link>
            <Link
              to="/compress"
              className="nav-link"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              COMPRESS PDF
            </Link>
            <div
              className={`nav-dropdown ${isConvertMenuOpen ? 'open' : ''}`}
              onClick={() => setIsConvertMenuOpen(!isConvertMenuOpen)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  setIsConvertMenuOpen(!isConvertMenuOpen)
                }
              }}
            >
              CONVERT PDF <span className="nav-arrow">▾</span>
              {isConvertMenuOpen && (
                <div className="nav-dropdown-menu">
                  {convertTools.map((t) => (
                    <button
                      key={t.id}
                      className="nav-dropdown-item"
                      onClick={() => {
                        setIsConvertMenuOpen(false)
                        handleToolClick(t)
                      }}
                    >
                      {t.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div
              className={`nav-dropdown ${isAllToolsMenuOpen ? 'open' : ''}`}
              onClick={() => setIsAllToolsMenuOpen(!isAllToolsMenuOpen)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  setIsAllToolsMenuOpen(!isAllToolsMenuOpen)
                }
              }}
            >
              ALL PDF TOOLS <span className="nav-arrow">▾</span>
              {isAllToolsMenuOpen && (
                <div className="nav-dropdown-menu">
                  {tools.map((t) => (
                    <button
                      key={t.id}
                      className="nav-dropdown-item"
                      onClick={() => {
                        setIsAllToolsMenuOpen(false)
                        handleToolClick(t)
                      }}
                    >
                      {t.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <a
              href="#"
              className="nav-link auth-link"
              onClick={(e) => {
                e.preventDefault()
                handleAuth('login')
              }}
            >
              Login
            </a>
            <a
              href="#"
              className="btn-signup"
              onClick={(e) => {
                e.preventDefault()
                handleAuth('signup')
              }}
            >
              Sign Up
            </a>
            <div
              className="app-grid"
              title="DocuTools apps"
              onClick={handleApps}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  handleApps()
                }
              }}
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
                <div key={i} className="app-dot" aria-hidden="true" />
              ))}
            </div>
          </div>

          <button
            className="navbar-toggle"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-expanded={isMobileMenuOpen}
            aria-controls="navbar-links"
            aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            <span className="hamburger" aria-hidden="true">
              <span className="hamburger-line" />
              <span className="hamburger-line" />
              <span className="hamburger-line" />
            </span>
          </button>
        </div>
      </nav>

      {/* Mobile menu */}
      <div className={`mobile-menu ${isMobileMenuOpen ? 'open' : ''}`} id="navbar-links" role="navigation">
        <Link
          to="/"
          className={selectedCategory === 'all' ? 'active' : ''}
          onClick={() => {
            setSelectedCategory('all')
            setIsMobileMenuOpen(false)
          }}
        >
          Home
        </Link>
        <Link to="/merge" onClick={() => setIsMobileMenuOpen(false)}>Merge PDF</Link>
        <Link to="/split" onClick={() => setIsMobileMenuOpen(false)}>Split PDF</Link>
        <Link to="/compress" onClick={() => setIsMobileMenuOpen(false)}>Compress PDF</Link>
        <Link to="/to-word" onClick={() => setIsMobileMenuOpen(false)}>PDF to Word</Link>
        <Link to="/to-excel" onClick={() => setIsMobileMenuOpen(false)}>PDF to Excel</Link>
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault()
            handleAuth('login')
            setIsMobileMenuOpen(false)
          }}
        >
          Login
        </a>
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault()
            handleAuth('signup')
            setIsMobileMenuOpen(false)
          }}
        >
          Sign Up
        </a>
      </div>

      {/* Hero - compact */}
      <header className="hero-section">
        <div className="hero-geom">
          <div className="hero-blob blob-1" />
          <div className="hero-blob blob-2" />
          <div className="hero-blob blob-3" />
        </div>
        <div className="hero-content">
          <h1>Every tool you need to work with PDFs in one place.</h1>
          <p>Merge, split, compress, convert, edit, sign and protect PDFs — free, online.</p>
        </div>
      </header>

      {/* Category filters - directly below hero */}
      <section className="category-filters">
        <div className="filter-tags">
          {categories.map((cat) => (
            <button
              key={cat.key}
              className={selectedCategory === cat.key ? 'filter-active' : 'filter-inactive'}
              onClick={() => setSelectedCategory(cat.key)}
              aria-label={cat.label}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </section>

      {/* Tool grid - cards start directly below categories, no heading/counter */}
      <section className="tools-grid">
        <div className="grid-cards">
          {filteredTools.map((tool) => {
            const isAvailable = tool.status === 'available'
            const isComingSoon = tool.status === 'coming-soon'
            const handleClick = () => handleToolClick(tool)
            const handleKeyDown = (e: React.KeyboardEvent) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                handleClick()
              }
            }
            return (
              <button
                key={tool.id}
                className={`tool-card ${isAvailable ? 'available' : 'coming-soon'}`}
                onClick={handleClick}
                onKeyDown={handleKeyDown}
                disabled={false}
                aria-disabled={isComingSoon}
              >
                <ToolIcon kind={tool.icon} />
                <h3>{tool.name}</h3>
                <p>{tool.description}</p>
                <span className={`badge ${isAvailable ? 'available-badge' : 'coming-soon-badge'}`}>
                  {isAvailable ? 'Available' : 'Coming Soon'}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="footer-links">
          <a href="#" onClick={(e) => { e.preventDefault(); alert('About page coming soon.') }}>
            About DocuTools
          </a>
          <span>|</span>
          <a href="#" onClick={(e) => { e.preventDefault(); alert('Privacy Policy coming soon.') }}>
            Privacy Policy
          </a>
          <span>|</span>
          <a href="#" onClick={(e) => { e.preventDefault(); alert('Terms of Service coming soon.') }}>
            Terms of Service
          </a>
          <span>|</span>
          <a href="#" onClick={(e) => { e.preventDefault(); alert('Contact coming soon.') }}>
            Contact
          </a>
        </div>
        <div className="footer-bottom">
          <p>2026 DocuTools. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/merge" element={<MergePDFPage />} />
      <Route path="/split" element={<SplitPDFPage />} />
      <Route path="/compress" element={<CompressPDFPage />} />
      <Route path="/to-word" element={<PDFToWordPage />} />
      <Route path="/to-excel" element={<ExcelPDFPage />} />
    </Routes>
  )
}

export default App
