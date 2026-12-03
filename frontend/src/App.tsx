import { useState } from 'react'
import { Routes, Route, Link, useNavigate } from 'react-router-dom'
import { MergePDFPage } from './pages/MergePDF'
import { SplitPDFPage } from './pages/SplitPDF'
import { CompressPDFPage } from './pages/CompressPDF'
import { PDFToWordPage } from './pages/PDFToWord'
import './App.css'

function HomePage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const navigate = useNavigate()

  const categories = [
    { key: 'all', label: 'All' },
    { key: 'organize', label: 'Organize PDF' },
    { key: 'optimize', label: 'Optimize PDF' },
    { key: 'convert', label: 'Convert PDF' },
    { key: 'edit', label: 'Edit PDF' },
    { key: 'security', label: 'PDF Security' },
  ]

  const tools = [
    {
      id: 'merge',
      name: 'Merge PDF',
      category: 'organize',
      description: 'Combine multiple PDF files into one.',
      status: 'available',
    },
    {
      id: 'split',
      name: 'Split PDF',
      category: 'organize',
      description: 'Split a PDF into separate files.',
      status: 'available',
    },
    {
      id: 'compress',
      name: 'Compress PDF',
      category: 'optimize',
      description: 'Reduce PDF file size while maintaining quality.',
      status: 'available',
    },
    {
      id: 'to-word',
      name: 'PDF to Word',
      category: 'convert',
      description: 'Convert PDF to editable Word document.',
      status: 'available',
    },
    {
      id: 'to-excel',
      name: 'PDF to Excel',
      category: 'convert',
      description: 'Extract data from PDF to spreadsheet.',
      status: 'coming-soon',
    },
    {
      id: 'to-jpg',
      name: 'PDF to JPG',
      category: 'convert',
      description: 'Convert PDF pages to images.',
      status: 'coming-soon',
    },
    {
      id: 'jpg-to-pdf',
      name: 'JPG to PDF',
      category: 'convert',
      description: 'Convert images to PDF format.',
      status: 'coming-soon',
    },
    {
      id: 'word-to-pdf',
      name: 'Word to PDF',
      category: 'convert',
      description: 'Create PDF from Word documents.',
      status: 'coming-soon',
    },
    {
      id: 'edit-tool',
      name: 'Edit PDF',
      category: 'edit',
      description: 'Modify PDF content and pages.',
      status: 'coming-soon',
    },
    {
      id: 'security',
      name: 'PDF Security',
      category: 'security',
      description: 'Add password and permission protection.',
      status: 'coming-soon',
    },
  ]

  const filteredTools = tools.filter((tool) => {
    const matchesSearch =
      tool.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tool.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory =
      selectedCategory === 'all' || tool.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  return (
    <div className="app">
      {/* Navbar */}
      <nav className="navbar">
        <Link to="/" className="navbar-logo">DocuTools</Link>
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
        <ul className={`navbar-links ${isMobileMenuOpen ? 'open' : ''}`} id="navbar-links" role="navigation">
          <li>
            <Link to="/" className={selectedCategory === 'all' ? 'active' : ''} onClick={() => setIsMobileMenuOpen(false)}>
              Home
            </Link>
          </li>
          <li>
            <Link to="/" onClick={() => {
              setSelectedCategory('all')
              setIsMobileMenuOpen(false)
            }}>
              All PDF Tools
            </Link>
          </li>
          <li>
            <a href="#" onClick={e => {
              e.preventDefault()
              // About - future feature
              alert('About page coming soon.')
              setIsMobileMenuOpen(false)
            }}>
              About
            </a>
          </li>
          <li>
            <a href="#" onClick={e => {
              e.preventDefault()
              // Login - future functionality
              alert('Login coming soon.')
              setIsMobileMenuOpen(false)
            }}>
              Login
            </a>
          </li>
        </ul>
      </nav>

      {/* Hero */}
      <header className="hero-section">
        <div className="hero-content">
          <h1>Every PDF tool you need, in one place.</h1>
          <p>
            Merge, split, compress, convert, and protect PDFs effortlessly.
          </p>
          <div className="search-wrapper">
            <input
              type="text"
              placeholder="Search tools..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Search PDF tools"
            />
          </div>
        </div>
      </header>

      {/* Category filters */}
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

      {/* PDF Tool Cards */}
      <section className="tools-grid">
        <div className="grid-header">
          <h2>PDF Tools</h2>
        </div>
        <div className="grid-cards">
          {filteredTools.map((tool) => {
            const isAvailable = tool.status === 'available'
            const isComingSoon = tool.status === 'coming-soon'
            const cardClass = `tool-card ${isAvailable ? 'available' : 'coming-soon'}`
            const badgeClass = `badge ${isAvailable ? 'available-badge' : 'coming-soon-badge'}`
            const handleClick = () => {
              if (isComingSoon) {
                alert(`${tool.name} is coming soon. This feature will be available in a future release.`)
              } else if (tool.id === 'merge') {
                navigate('/merge')
              } else if (tool.id === 'split') {
                navigate('/split')
              } else if (tool.id === 'compress') {
                navigate('/compress')
              } else if (tool.id === 'to-word') {
                navigate('/to-word')
              }
            }
            const handleKeyDown = (e: React.KeyboardEvent) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                handleClick()
              }
            }
            return (
              <button
                key={tool.id}
                className={cardClass}
                onClick={handleClick}
                onKeyDown={handleKeyDown}
                disabled={false}
                aria-disabled={isComingSoon}
              >
                <div className="tool-icon">
                  {isAvailable ? '⬇' : '⏳'}
                </div>
                <h3>{tool.name}</h3>
                <p>{tool.description}</p>
                <span className={badgeClass}>{isAvailable ? (tool.id === 'merge' ? 'Merge PDF' : tool.id === 'split' ? 'Split PDF' : 'Compress PDF') : 'Coming Soon'}</span>
              </button>
            )
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="footer-links">
          <a href="#" onClick={e => {
            e.preventDefault()
            alert('About page coming soon.')
          }}>
            About DocuTools
          </a>
          <span>|</span>
          <a href="#" onClick={e => {
            e.preventDefault()
            alert('Privacy Policy coming soon.')
          }}>
            Privacy Policy
          </a>
          <span>|</span>
          <a href="#" onClick={e => {
            e.preventDefault()
            alert('Terms of Service coming soon.')
          }}>
            Terms of Service
          </a>
          <span>|</span>
          <a href="#" onClick={e => {
            e.preventDefault()
            alert('Contact coming soon.')
          }}>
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
    </Routes>
  )
}

export default App