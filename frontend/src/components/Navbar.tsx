import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { TOOLS, type PdfTool } from '../data/tools'
import { useAuth } from '../context/useAuth'
import { useLanguage } from '../context/useLanguage'
import { AuthModal } from './AuthModal'

interface NavbarProps {
  onNotify?: (title: string, message: string) => void
}

interface MegaItem {
  name: string
  route: string
  icon: string
  color: string
}

interface MegaCol {
  title: string
  items: MegaItem[]
}

function MiniToolIcon({ icon, color }: { icon: string; color: string }): ReactNode {
  switch (icon) {
    case 'merge':
      return (
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
          <rect x="2" y="2" width="10" height="10" rx="2" fill={color} />
          <rect x="8" y="8" width="10" height="10" rx="2" fill={color} fillOpacity="0.85" />
          <path d="M5 5l3 3m0 0H6m2 0V6M15 15l-3-3m0 0h2m-2 0v2" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      )
    case 'split':
      return (
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
          <rect x="2" y="2" width="16" height="16" rx="3" fill={color} />
          <path d="M10 3v14M6 7l-2 3 2 3M14 7l2 3-2 3" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    case 'remove-pages':
      return (
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
          <rect x="3" y="2" width="14" height="16" rx="2" fill={color} />
          <path d="M7 10h6" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )
    case 'extract-pages':
      return (
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
          <rect x="3" y="2" width="14" height="16" rx="2" fill={color} />
          <path d="M10 7v6m0-6l-2 2m2-2l2 2" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    case 'organize':
      return (
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
          <rect x="2" y="3" width="7" height="6" rx="1.5" fill={color} />
          <rect x="11" y="3" width="7" height="6" rx="1.5" fill={color} />
          <rect x="2" y="11" width="7" height="6" rx="1.5" fill={color} />
          <rect x="11" y="11" width="7" height="6" rx="1.5" fill={color} />
        </svg>
      )
    case 'compress':
      return (
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
          <rect x="2" y="2" width="16" height="16" rx="3" fill={color} />
          <path d="M5 5l3 3m0 0H6m2 0V6M15 5l-3 3m0 0h2m-2 0V6M5 15l3-3m0 0H6m2 0v2M15 15l-3-3m0 0h2m-2 0v2" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      )
    case 'ocr':
      return (
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
          <rect x="2" y="2" width="16" height="16" rx="3" fill={color} />
          <circle cx="10" cy="10" r="4" stroke="#fff" strokeWidth="1.5" />
          <path d="M13 13l3 3" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      )
    case 'word':
      return (
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
          <rect x="2" y="2" width="16" height="16" rx="3" fill={color} />
          <text x="10" y="14.5" fill="#fff" fontSize="10" fontWeight="900" textAnchor="middle" fontFamily="sans-serif">W</text>
        </svg>
      )
    case 'ppt':
      return (
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
          <rect x="2" y="2" width="16" height="16" rx="3" fill={color} />
          <text x="10" y="14.5" fill="#fff" fontSize="10" fontWeight="900" textAnchor="middle" fontFamily="sans-serif">P</text>
        </svg>
      )
    case 'excel':
      return (
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
          <rect x="2" y="2" width="16" height="16" rx="3" fill={color} />
          <text x="10" y="14.5" fill="#fff" fontSize="10" fontWeight="900" textAnchor="middle" fontFamily="sans-serif">X</text>
        </svg>
      )
    case 'image':
      return (
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
          <rect x="2" y="2" width="16" height="16" rx="3" fill={color} />
          <circle cx="7" cy="7" r="1.5" fill="#fff" />
          <path d="M4 15l4-5 3 3 2-2 3 4H4z" fill="#fff" />
        </svg>
      )
    case 'html':
      return (
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
          <rect x="2" y="2" width="16" height="16" rx="3" fill={color} />
          <path d="M6 7l-3 3 3 3M14 7l3 3-3 3M11 6l-2 8" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    case 'rotate':
      return (
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
          <rect x="2" y="2" width="16" height="16" rx="3" fill={color} />
          <path d="M14 10a4 4 0 1 1-1.2-2.8M14 5v3h-3" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    case 'watermark':
      return (
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
          <rect x="2" y="2" width="16" height="16" rx="3" fill={color} />
          <path d="M10 6a2 2 0 0 1 2 2c0 1.5-1 2.5-1 3.5h2v2H7v-2h2c0-1-1-2-1-3.5a2 2 0 0 1 2-2z" fill="#fff" />
        </svg>
      )
    case 'edit':
      return (
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
          <rect x="2" y="2" width="16" height="16" rx="3" fill={color} />
          <path d="M6 14l2-1 6-6-2-2-6 6-1 2zM11 6l2 2" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
      )
    case 'unlock':
      return (
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
          <rect x="2" y="2" width="16" height="16" rx="3" fill={color} />
          <rect x="6" y="9" width="8" height="6" rx="1.5" stroke="#fff" strokeWidth="1.5" />
          <path d="M8 9V7a2 2 0 0 1 3.5-1.4" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      )
    case 'protect':
      return (
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
          <rect x="2" y="2" width="16" height="16" rx="3" fill={color} />
          <path d="M10 5l5 2v3c0 3-2 5.5-5 6.5-3-1-5-3.5-5-6.5V7l5-2z" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      )
    case 'sign':
      return (
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
          <rect x="2" y="2" width="16" height="16" rx="3" fill={color} />
          <path d="M6 13c1.5-3 3-5 5-5s1 2 2 2 2-1 2-2M5 15h10" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      )
    case 'summarize':
      return (
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
          <rect x="2" y="2" width="16" height="16" rx="3" fill={color} />
          <path d="M6 7h8M6 10h6M6 13h4" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="14" cy="13" r="1.5" fill="#fff" />
        </svg>
      )
    case 'workflows':
      return (
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
          <rect x="2" y="2" width="16" height="16" rx="3" fill={color} />
          <circle cx="6" cy="6" r="2" fill="#fff" />
          <circle cx="14" cy="14" r="2" fill="#fff" />
          <path d="M8 6h3a3 3 0 0 1 3 3v3" stroke="#fff" strokeWidth="1.5" />
        </svg>
      )
    case 'keywords':
      return (
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
          <rect x="2" y="2" width="16" height="16" rx="3" fill={color} />
          <circle cx="9" cy="9" r="4" stroke="#fff" strokeWidth="1.5" />
          <path d="M12 12l4 4" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      )
    case 'account':
      return (
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
          <rect x="2" y="2" width="16" height="16" rx="3" fill={color} />
          <circle cx="10" cy="7.5" r="2.5" stroke="#fff" strokeWidth="1.5" />
          <path d="M5.5 15c0-2.2 2-3.5 4.5-3.5s4.5 1.3 4.5 3.5" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      )
    case 'sitemap':
    default:
      return (
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
          <rect x="2" y="2" width="16" height="16" rx="3" fill={color} />
          <rect x="7" y="4" width="6" height="3" rx="1" fill="#fff" />
          <rect x="4" y="13" width="4" height="3" rx="1" fill="#fff" />
          <rect x="12" y="13" width="4" height="3" rx="1" fill="#fff" />
          <path d="M10 7v3m0 0H6v3m4-3h4v3" stroke="#fff" strokeWidth="1.2" />
        </svg>
      )
  }
}

const SEVEN_COLUMNS: MegaCol[] = [
  {
    title: 'ORGANIZE PDF',
    items: [
      { name: 'Merge PDF', route: '/merge', icon: 'merge', color: '#F15B40' },
      { name: 'Merge Identity PDF', route: '/merge-identity-pdf', icon: 'merge', color: '#F15B40' },
      { name: 'Split PDF', route: '/split', icon: 'split', color: '#F15B40' },
      { name: 'Remove pages', route: '/split', icon: 'remove-pages', color: '#F15B40' },
      { name: 'Extract pages', route: '/split', icon: 'extract-pages', color: '#F15B40' },
      { name: 'Rotate PDF', route: '/rotate', icon: 'rotate', color: '#F15B40' },
    ],
  },
  {
    title: 'OPTIMIZE PDF',
    items: [
      { name: 'Compress PDF', route: '/compress', icon: 'compress', color: '#77B82E' },
      { name: 'Compress to 100 KB', route: '/compress-pdf-to-100kb', icon: 'compress', color: '#77B82E' },
      { name: 'Compress to 200 KB', route: '/compress-pdf-to-200kb', icon: 'compress', color: '#77B82E' },
      { name: 'Compress to 500 KB', route: '/compress-pdf-to-500kb', icon: 'compress', color: '#77B82E' },
    ],
  },
  {
    title: 'CONVERT TO PDF',
    items: [
      { name: 'JPG to PDF', route: '/jpg-to-pdf', icon: 'image', color: '#E3B315' },
      { name: 'WORD to PDF', route: '/word-to-pdf', icon: 'word', color: '#2F6FED' },
      { name: 'POWERPOINT to PDF', route: '/ppt-to-pdf', icon: 'ppt', color: '#EA5A2B' },
      { name: 'EXCEL to PDF', route: '/excel-to-pdf', icon: 'excel', color: '#2E9451' },
      { name: 'HTML to PDF', route: '/html-to-pdf', icon: 'html', color: '#E3B315' },
    ],
  },
  {
    title: 'CONVERT FROM PDF',
    items: [
      { name: 'PDF to JPG', route: '/to-jpg', icon: 'image', color: '#E3B315' },
      { name: 'PDF to WORD', route: '/to-word', icon: 'word', color: '#2F6FED' },
      { name: 'PDF to POWERPOINT', route: '/to-ppt', icon: 'ppt', color: '#EA5A2B' },
      { name: 'PDF to EXCEL', route: '/to-excel', icon: 'excel', color: '#2E9451' },
    ],
  },
  {
    title: 'EDIT & RESIZE',
    items: [
      { name: 'Rotate PDF', route: '/rotate', icon: 'rotate', color: '#A355A3' },
      { name: 'Add watermark', route: '/watermark', icon: 'watermark', color: '#A355A3' },
      { name: 'Edit PDF', route: '/edit', icon: 'edit', color: '#A355A3' },
      { name: 'Resize Photo & Sign', route: '/resize-photo-signature', icon: 'image', color: '#A355A3' },
    ],
  },
  {
    title: 'PDF SECURITY',
    items: [
      { name: 'Unlock PDF', route: '/unlock', icon: 'unlock', color: '#4676C2' },
      { name: 'Protect PDF', route: '/protect', icon: 'protect', color: '#4676C2' },
      { name: 'Sign PDF', route: '/sign', icon: 'sign', color: '#3B6BB8' },
    ],
  },
  {
    title: 'WORKFLOWS & TOOLS',
    items: [
      { name: 'Summarize PDF', route: '/summarize', icon: 'summarize', color: '#863bff' },
      { name: 'Workflows', route: '/workflows', icon: 'workflows', color: '#E5322D' },
      { name: 'Sitemap Generator', route: '/sitemap-generator', icon: 'sitemap', color: '#4676C2' },
      { name: 'My Account', route: '/user', icon: 'account', color: '#E5322D' },
    ],
  },
]

export function Navbar({ onNotify }: NavbarProps) {
  const { user, authReady, isSigningIn, authError, clearAuthError, logout } = useAuth()
  const { t } = useLanguage()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [openMenu, setOpenMenu] = useState<'convert' | 'all' | null>(null)
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'signup' | null>(null)
  const [localNotice, setLocalNotice] = useState<{ title: string; message: string } | null>(null)
  const navRef = useRef<HTMLElement | null>(null)
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const location = useLocation()

  const handleMouseEnter = (menu: 'convert' | 'all') => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
      timeoutRef.current = null
    }
    setOpenMenu(menu)
  }

  const handleMouseLeave = () => {
    timeoutRef.current = setTimeout(() => {
      setOpenMenu(null)
    }, 180)
  }

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null)
      }
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null)
        setIsMobileMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    document.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('keydown', handleEsc)
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
    }
  }, [])

  const notify = (title: string, message: string) => {
    if (onNotify) {
      onNotify(title, message)
    } else {
      setLocalNotice({ title, message })
    }
  }

  const handleSoonSelect = (tool: PdfTool) => {
    setOpenMenu(null)
    setIsMobileMenuOpen(false)
    notify(tool.name, `${tool.name} is coming soon. Try Merge, Split, Compress, PDF to Word, or PDF to Excel right now.`)
  }

  return (
    <header className="site-header" ref={navRef} onMouseLeave={handleMouseLeave}>
      <div className="navbar-inner">
        <div className="navbar-left">
          <Link to="/" className="navbar-brand" onClick={() => setIsMobileMenuOpen(false)}>
            <span className="brand-docu">Simpl</span>
            <span className="brand-heart" aria-hidden="true">
              <svg width="20" height="18" viewBox="0 0 24 22" fill="none">
                <path
                  d="M12 20.5s-8.5-5.3-10-10.7C.8 5.6 3.5 1.5 7.7 1.5c2.1 0 3.7 1.1 4.3 2.4.6-1.3 2.2-2.4 4.3-2.4 4.2 0 6.9 4.1 5.7 8.3-1.5 5.4-10 10.7-10 10.7z"
                  fill="#E5322D"
                />
              </svg>
            </span>
            <span className="brand-tools">PDF</span>
          </Link>

          <nav className="navbar-desktop" aria-label="Main navigation">
            <Link
              to="/merge"
              className={`nav-link ${location.pathname === '/merge' ? 'active' : ''}`}
            >
              {t.nav.mergePdf}
            </Link>
            <Link
              to="/split"
              className={`nav-link ${location.pathname === '/split' ? 'active' : ''}`}
            >
              {t.nav.splitPdf}
            </Link>
            <Link
              to="/compress"
              className={`nav-link ${location.pathname === '/compress' ? 'active' : ''}`}
            >
              {t.nav.compressPdf}
            </Link>

            {/* CONVERT PDF (Hover / Click) */}
            <div
              className="nav-dropdown-wrapper"
              onMouseEnter={() => handleMouseEnter('convert')}
            >
              <button
                type="button"
                className={`nav-dropdown-trigger ${openMenu === 'convert' ? 'open active' : ''}`}
                aria-expanded={openMenu === 'convert'}
                onClick={() => setOpenMenu(openMenu === 'convert' ? null : 'convert')}
              >
                {t.nav.convertPdf} <span className="nav-arrow">{openMenu === 'convert' ? '▴' : '▾'}</span>
              </button>
            </div>

            {/* ALL PDF TOOLS (Hover / Click - Opens Full 7 Column Mega Menu) */}
            <div
              className="nav-dropdown-wrapper"
              onMouseEnter={() => handleMouseEnter('all')}
            >
              <button
                type="button"
                className={`nav-dropdown-trigger ${openMenu === 'all' ? 'open active' : ''}`}
                aria-expanded={openMenu === 'all'}
                onClick={() => setOpenMenu(openMenu === 'all' ? null : 'all')}
              >
                {t.nav.allPdfTools} <span className="nav-arrow">{openMenu === 'all' ? '▴' : '▾'}</span>
              </button>
            </div>
          </nav>
        </div>

        <div className="navbar-right">
          {authReady && user ? (
            <div className="nav-user-pill">
              <Link
                to="/user"
                className="nav-user-profile-link"
                title="Open My Account Dashboard"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName ? `${user.displayName} avatar` : 'User avatar'}
                    width={26}
                    height={26}
                    className="nav-user-avatar"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="nav-user-initial">
                    {(user.displayName || user.email || 'U').charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="nav-user-name" title={user.email || undefined}>
                  {user.displayName || user.email?.split('@')[0] || 'Account'}
                </span>
                <span className="nav-user-dash-badge">{t.nav.dashboard}</span>
              </Link>
              <button
                type="button"
                className="nav-logout-btn"
                onClick={() => void logout()}
              >
                {t.nav.logout}
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                className="nav-auth-btn"
                disabled={isSigningIn}
                onClick={() => setAuthModalMode('signin')}
              >
                {t.nav.login}
              </button>
              <button
                type="button"
                className="btn-signup"
                disabled={isSigningIn}
                onClick={() => setAuthModalMode('signup')}
              >
                {t.nav.signup}
              </button>
            </>
          )}

          <button
            type="button"
            className={`app-grid-btn ${openMenu === 'all' ? 'active' : ''}`}
            title="All PDF Tools"
            aria-label="Open all PDF tools"
            aria-expanded={openMenu === 'all'}
            onClick={() => {
              setIsMobileMenuOpen(false)
              setOpenMenu(openMenu === 'all' ? null : 'all')
            }}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
              <rect x="1" y="1" width="4" height="4" rx="0.8" />
              <rect x="7" y="1" width="4" height="4" rx="0.8" />
              <rect x="13" y="1" width="4" height="4" rx="0.8" />
              <rect x="1" y="7" width="4" height="4" rx="0.8" />
              <rect x="7" y="7" width="4" height="4" rx="0.8" />
              <rect x="13" y="7" width="4" height="4" rx="0.8" />
              <rect x="1" y="13" width="4" height="4" rx="0.8" />
              <rect x="7" y="13" width="4" height="4" rx="0.8" />
              <rect x="13" y="13" width="4" height="4" rx="0.8" />
            </svg>
          </button>

          <button
            type="button"
            className="navbar-toggle"
            onClick={() => {
              setOpenMenu(null)
              setIsMobileMenuOpen(!isMobileMenuOpen)
            }}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            <span className="hamburger" aria-hidden="true">
              <span className="hamburger-line" />
              <span className="hamburger-line" />
              <span className="hamburger-line" />
            </span>
          </button>
        </div>
      </div>

      {/* FULL 7-COLUMN MEGA PANEL FOR ALL PDF TOOLS */}
      {openMenu === 'all' && (
        <div
          className="all-tools-megapanel"
          role="menu"
          aria-label="All PDF Tools"
          onMouseEnter={() => handleMouseEnter('all')}
          onMouseLeave={handleMouseLeave}
        >
          <div className="all-tools-megapanel-inner">
            {SEVEN_COLUMNS.map((col) => (
              <div key={col.title} className="megapanel-col">
                <div className="megapanel-col-title">{col.title}</div>
                <div className="megapanel-col-list">
                  {col.items.map((item) => (
                    <Link
                      key={item.name}
                      to={item.route}
                      className={`nav-mega-item ${location.pathname === item.route ? 'active' : ''}`}
                      role="menuitem"
                      onClick={() => {
                        setOpenMenu(null)
                        setIsMobileMenuOpen(false)
                      }}
                    >
                      <span className="nav-mega-icon">
                        <MiniToolIcon icon={item.icon} color={item.color} />
                      </span>
                      <span className="nav-mega-label">{item.name}</span>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2-COLUMN MEGA PANEL FOR CONVERT PDF */}
      {openMenu === 'convert' && (
        <div
          className="all-tools-megapanel convert-panel"
          role="menu"
          aria-label="Convert PDF Tools"
          onMouseEnter={() => handleMouseEnter('convert')}
          onMouseLeave={handleMouseLeave}
        >
          <div className="convert-megapanel-inner">
            {SEVEN_COLUMNS.filter((c) => c.title === 'CONVERT TO PDF' || c.title === 'CONVERT FROM PDF').map((col) => (
              <div key={col.title} className="megapanel-col">
                <div className="megapanel-col-title">{col.title}</div>
                <div className="megapanel-col-list">
                  {col.items.map((item) => (
                    <Link
                      key={item.name}
                      to={item.route}
                      className={`nav-mega-item ${location.pathname === item.route ? 'active' : ''}`}
                      role="menuitem"
                      onClick={() => {
                        setOpenMenu(null)
                        setIsMobileMenuOpen(false)
                      }}
                    >
                      <span className="nav-mega-icon">
                        <MiniToolIcon icon={item.icon} color={item.color} />
                      </span>
                      <span className="nav-mega-label">{item.name}</span>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {isMobileMenuOpen && (
        <nav className="mobile-menu" id="mobile-nav-drawer" aria-label="Mobile navigation">
          <div className="mobile-auth-row">
            {authReady && user ? (
              <>
                <Link
                  to="/user"
                  className="mobile-user-label"
                  onClick={() => setIsMobileMenuOpen(false)}
                  style={{ textDecoration: 'none' }}
                >
                  <strong>{user.displayName || user.email}</strong> · {t.nav.dashboard}
                </Link>
                <button
                  type="button"
                  className="workflow-chip-btn"
                  onClick={() => {
                    setIsMobileMenuOpen(false)
                    void logout()
                  }}
                >
                  {t.nav.logout}
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                style={{ width: '100%' }}
                disabled={isSigningIn}
                onClick={() => {
                  setIsMobileMenuOpen(false)
                  setAuthModalMode('signin')
                }}
              >
                {t.nav.signInWithEmailOrGoogle}
              </button>
            )}
          </div>
          <Link to="/" onClick={() => setIsMobileMenuOpen(false)}>{t.nav.allToolsHome}</Link>
          <div className="mobile-menu-grid">
            {TOOLS.map((toolItem) =>
              toolItem.status === 'available' && toolItem.route ? (
                <Link
                  key={toolItem.id}
                  to={toolItem.route}
                  className="mobile-menu-tool-btn"
                  onClick={() => {
                    setOpenMenu(null)
                    setIsMobileMenuOpen(false)
                  }}
                >
                  {toolItem.name}
                </Link>
              ) : (
                <button
                  key={toolItem.id}
                  type="button"
                  className="mobile-menu-tool-btn"
                  onClick={() => handleSoonSelect(toolItem)}
                >
                  {toolItem.name}
                </button>
              ),
            )}
          </div>
        </nav>
      )}

      {(authError || (!onNotify && localNotice)) && (
        <div className="notice-banner" style={{ margin: '10px auto' }} role="status">
          <div className="notice-text">
            <strong>{authError ? 'Account:' : `${localNotice?.title}:`}</strong>
            <span>{authError || localNotice?.message}</span>
          </div>
          <button
            type="button"
            className="notice-close"
            onClick={() => {
              clearAuthError()
              setLocalNotice(null)
            }}
            aria-label="Dismiss notice"
          >
            Close
          </button>
        </div>
      )}
      <AuthModal
        isOpen={authModalMode !== null}
        onClose={() => setAuthModalMode(null)}
        initialMode={authModalMode || 'signin'}
      />
    </header>
  )
}
