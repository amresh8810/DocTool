import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { TOOLS, type PdfTool } from '../data/tools'
import { useAuth } from '../context/useAuth'
import { AuthModal } from './AuthModal'

interface NavbarProps {
  onNotify?: (title: string, message: string) => void
}

export function Navbar({ onNotify }: NavbarProps) {
  const { user, authReady, isSigningIn, authError, clearAuthError, logout } = useAuth()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [openMenu, setOpenMenu] = useState<'convert' | 'all' | null>(null)
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'signup' | null>(null)
  const [localNotice, setLocalNotice] = useState<{ title: string; message: string } | null>(null)
  const navRef = useRef<HTMLElement | null>(null)
  const navigate = useNavigate()
  const location = useLocation()

  const convertTools = TOOLS.filter((t) => t.category === 'convert')

  const megaGroups: { title: string; ids: string[] }[] = [
    { title: 'Organize & Optimize', ids: ['merge', 'split', 'rotate', 'compress'] },
    {
      title: 'Convert from PDF',
      ids: ['to-word', 'to-excel', 'to-ppt', 'to-jpg'],
    },
    {
      title: 'Convert to PDF',
      ids: ['word-to-pdf', 'excel-to-pdf', 'ppt-to-pdf', 'jpg-to-pdf', 'html-to-pdf'],
    },
    {
      title: 'Edit, Security & Workflows',
      ids: ['edit-tool', 'watermark', 'sign', 'protect', 'unlock', 'workflow-builder', 'ai-summarize'],
    },
  ]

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
    }
  }, [])

  const notify = (title: string, message: string) => {
    if (onNotify) {
      onNotify(title, message)
    } else {
      setLocalNotice({ title, message })
    }
  }

  const handleToolSelect = (tool: PdfTool) => {
    setOpenMenu(null)
    setIsMobileMenuOpen(false)
    if (tool.status === 'available' && tool.route) {
      navigate(tool.route)
    } else {
      notify(tool.name, `${tool.name} is coming soon. Try Merge, Split, Compress, PDF to Word, or PDF to Excel right now.`)
    }
  }

  return (
    <header className="site-header" ref={navRef}>
      <div className="navbar-inner">
        <div className="navbar-left">
          <Link to="/" className="navbar-brand" onClick={() => setIsMobileMenuOpen(false)}>
            <span className="brand-docu">Docu</span>
            <span className="brand-heart" aria-hidden="true">
              <svg width="20" height="18" viewBox="0 0 24 22" fill="none">
                <path
                  d="M12 20.5s-8.5-5.3-10-10.7C.8 5.6 3.5 1.5 7.7 1.5c2.1 0 3.7 1.1 4.3 2.4.6-1.3 2.2-2.4 4.3-2.4 4.2 0 6.9 4.1 5.7 8.3-1.5 5.4-10 10.7-10 10.7z"
                  fill="#E5322D"
                />
              </svg>
            </span>
            <span className="brand-tools">Tools</span>
          </Link>

          <nav className="navbar-desktop" aria-label="Main navigation">
            <Link
              to="/merge"
              className={`nav-link ${location.pathname === '/merge' ? 'active' : ''}`}
            >
              MERGE PDF
            </Link>
            <Link
              to="/split"
              className={`nav-link ${location.pathname === '/split' ? 'active' : ''}`}
            >
              SPLIT PDF
            </Link>
            <Link
              to="/compress"
              className={`nav-link ${location.pathname === '/compress' ? 'active' : ''}`}
            >
              COMPRESS PDF
            </Link>
            <Link
              to="/workflows"
              className={`nav-link ${location.pathname === '/workflows' ? 'active' : ''}`}
            >
              WORKFLOWS
            </Link>

            <div className="nav-dropdown-wrapper">
              <button
                type="button"
                className={`nav-dropdown-trigger ${openMenu === 'convert' ? 'open' : ''}`}
                aria-expanded={openMenu === 'convert'}
                onClick={() => setOpenMenu(openMenu === 'convert' ? null : 'convert')}
              >
                CONVERT PDF <span className="nav-arrow">▾</span>
              </button>
              {openMenu === 'convert' && (
                <div className="nav-dropdown-menu" role="menu">
                  {convertTools.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className="nav-dropdown-item"
                      role="menuitem"
                      onClick={() => handleToolSelect(t)}
                    >
                      <span>{t.name}</span>
                      {t.status === 'coming-soon' && <span className="dropdown-soon">Soon</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              className={`nav-dropdown-trigger ${openMenu === 'all' ? 'open' : ''}`}
              aria-expanded={openMenu === 'all'}
              onClick={() => setOpenMenu(openMenu === 'all' ? null : 'all')}
            >
              ALL PDF TOOLS <span className="nav-arrow">▾</span>
            </button>
          </nav>
        </div>

        <div className="navbar-right">
          {authReady && user ? (
            <div className="nav-user-pill">
              {user.photoURL ? (
                <img src={user.photoURL} alt="" className="nav-user-avatar" referrerPolicy="no-referrer" />
              ) : (
                <span className="nav-user-initial">
                  {(user.displayName || user.email || 'U').charAt(0).toUpperCase()}
                </span>
              )}
              <span className="nav-user-name" title={user.email || undefined}>
                {user.displayName || user.email?.split('@')[0] || 'Account'}
              </span>
              <button
                type="button"
                className="nav-logout-btn"
                onClick={() => void logout()}
              >
                Logout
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
                Login
              </button>
              <button
                type="button"
                className="btn-signup"
                disabled={isSigningIn}
                onClick={() => setAuthModalMode('signup')}
              >
                Sign up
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

      {openMenu === 'all' && (
        <div className="all-tools-megapanel" role="menu" aria-label="All PDF Tools">
          <div className="all-tools-megapanel-inner">
            {megaGroups.map((group) => {
              const items = group.ids
                .map((id) => TOOLS.find((t) => t.id === id))
                .filter((t): t is PdfTool => Boolean(t))
              return (
                <div key={group.title} className="megapanel-col">
                  <div className="megapanel-col-title">{group.title}</div>
                  <div className="megapanel-col-list">
                    {items.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        className={`nav-dropdown-item ${location.pathname === t.route ? 'active' : ''}`}
                        role="menuitem"
                        onClick={() => handleToolSelect(t)}
                      >
                        <span>{t.name}</span>
                        {t.status === 'coming-soon' && <span className="dropdown-soon">Soon</span>}
                      </button>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {isMobileMenuOpen && (
        <nav className="mobile-menu" id="mobile-nav-drawer" aria-label="Mobile navigation">
          <div className="mobile-auth-row">
            {authReady && user ? (
              <>
                <span className="mobile-user-label">
                  Signed in as <strong>{user.displayName || user.email}</strong>
                </span>
                <button
                  type="button"
                  className="workflow-chip-btn"
                  onClick={() => {
                    setIsMobileMenuOpen(false)
                    void logout()
                  }}
                >
                  Logout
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
                Sign in with Email or Google
              </button>
            )}
          </div>
          <Link to="/" onClick={() => setIsMobileMenuOpen(false)}>All PDF Tools Home</Link>
          <div className="mobile-menu-grid">
            {TOOLS.map((t) => (
              <button
                key={t.id}
                type="button"
                className="mobile-menu-tool-btn"
                onClick={() => handleToolSelect(t)}
              >
                {t.name}
              </button>
            ))}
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
