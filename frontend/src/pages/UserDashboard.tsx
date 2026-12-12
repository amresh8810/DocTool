import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { updateProfile } from 'firebase/auth'
import { Navbar } from '../components/Navbar'
import { Footer } from '../components/Footer'
import { AuthModal } from '../components/AuthModal'
import { useAuth } from '../context/useAuth'
import { SUPPORTED_LANGUAGES, useLanguage, type AppLanguage } from '../context/useLanguage'
import { ensureUserProfile } from '../utils/userProfile'

type DashboardTab =
  | 'dashboard'
  | 'profile'
  | 'security'
  | 'teams'
  | 'tools'
  | 'workflows'
  | 'regions'
  | 'sig-overview'
  | 'sig-sent'
  | 'sig-inbox'
  | 'sig-signed'
  | 'sig-templates'
  | 'sig-contacts'
  | 'sig-settings'
  | 'plans'
  | 'business'

interface NoticeState {
  title: string
  message: string
}

function SidebarIcon({ kind }: { kind: string }) {
  const props = {
    width: 17,
    height: 17,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  }
  switch (kind) {
    case 'dashboard':
      return (
        <svg {...props}>
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
      )
    case 'profile':
      return (
        <svg {...props}>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
        </svg>
      )
    case 'security':
      return (
        <svg {...props}>
          <rect x="5" y="11" width="14" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
      )
    case 'teams':
      return (
        <svg {...props}>
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      )
    case 'tools':
      return (
        <svg {...props}>
          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
        </svg>
      )
    case 'workflows':
      return (
        <svg {...props}>
          <rect x="3" y="3" width="6" height="6" rx="1" />
          <rect x="15" y="15" width="6" height="6" rx="1" />
          <path d="M9 6h5a2 2 0 0 1 2 2v7" />
        </svg>
      )
    case 'regions':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="10" />
          <line x1="2" y1="12" x2="22" y2="12" />
          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
        </svg>
      )
    case 'plans':
      return (
        <svg {...props}>
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <line x1="2" y1="10" x2="22" y2="10" />
        </svg>
      )
    case 'business':
      return (
        <svg {...props}>
          <rect x="3" y="7" width="18" height="14" rx="2" />
          <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
        </svg>
      )
    default:
      return (
        <svg {...props}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
        </svg>
      )
  }
}

const LATEST_GUIDES = [
  {
    title: 'How to merge PDF files into one document',
    desc: 'Combine multiple PDF files in your preferred order in seconds.',
    route: '/merge',
    color: '#eb4b3c',
  },
  {
    title: 'How to compress a PDF without losing quality',
    desc: 'Shrink PDF file size below 100KB for email or portal uploads.',
    route: '/compress',
    color: '#67b739',
  },
  {
    title: 'How to convert a PDF file to Word DOCX',
    desc: 'Turn static PDFs into editable Word documents accurately.',
    route: '/to-word',
    color: '#3276ea',
  },
  {
    title: 'How to convert a PDF table to Excel',
    desc: 'Pull structured data straight from PDFs into XLSX spreadsheets.',
    route: '/to-excel',
    color: '#25874a',
  },
  {
    title: 'How to sign PDF documents online securely',
    desc: 'Draw your signature or add verified initials right in your browser.',
    route: '/sign',
    color: '#4676c2',
  },
]

interface UserPrefs {
  region: string
  defaultCompression: 'fast' | 'balanced' | 'maximum'
  language: string
  timezone: string
  autoDownload: boolean
}

function loadUserPrefs(): UserPrefs {
  const detectedTz =
    typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' : 'UTC'
  const fallback: UserPrefs = {
    region: 'Asia-East / Global Edge',
    defaultCompression: 'balanced',
    language: 'English',
    timezone: detectedTz,
    autoDownload: true,
  }
  try {
    const raw = window.localStorage.getItem('docutools_user_prefs')
    if (!raw) return fallback
    const parsed = JSON.parse(raw) as Partial<UserPrefs>
    return { ...fallback, ...parsed }
  } catch {
    return fallback
  }
}

export function UserDashboardPage({ initialTab = 'dashboard' }: { initialTab?: DashboardTab }) {
  const { user, authReady, signInWithGoogle, isSigningIn } = useAuth()
  const { language, setLanguage, t } = useLanguage()
  const [activeTab, setActiveTab] = useState<DashboardTab>(initialTab)
  const [notice, setNotice] = useState<NoticeState | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [savingProfile, setSavingProfile] = useState(false)
  const [showAuthModal, setShowAuthModal] = useState(false)
  const [prefs, setPrefs] = useState<UserPrefs>(() => loadUserPrefs())

  const updatePrefs = (patch: Partial<UserPrefs>, message?: string) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch }
      try {
        window.localStorage.setItem('docutools_user_prefs', JSON.stringify(next))
      } catch {
        // Ignore storage errors
      }
      return next
    })
    if (message) {
      setNotice({ title: 'Settings Saved', message })
    }
  }

  const region = prefs.region
  const defaultCompression = prefs.defaultCompression

  const derivedName = user?.displayName || user?.email?.split('@')[0] || 'Guest User'
  const derivedEmail = user?.email || 'Sign in to sync your profile across devices'

  const [draftName, setDraftName] = useState<string | null>(null)
  const effectiveName = draftName ?? derivedName

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault()
    const cleanName = effectiveName.trim()
    if (!cleanName) {
      setNotice({ title: 'Validation', message: 'Please enter a valid display name.' })
      return
    }
    if (!user) {
      setIsEditing(false)
      setNotice({ title: 'Sign in required', message: 'Please sign in with Google or email to save your profile to the cloud.' })
      return
    }
    setSavingProfile(true)
    try {
      await updateProfile(user, { displayName: cleanName.slice(0, 100) })
      await ensureUserProfile({ ...user, displayName: cleanName.slice(0, 100) })
      setIsEditing(false)
      setNotice({
        title: 'Profile Updated',
        message: 'Your account display name has been updated successfully.',
      })
    } catch (err) {
      setNotice({
        title: 'Update Error',
        message: err instanceof Error ? err.message : 'Unable to save profile changes right now.',
      })
    } finally {
      setSavingProfile(false)
    }
  }

  const initials = derivedName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('') || 'U'

  return (
    <div className="app-shell user-dashboard-shell">
      <Navbar onNotify={(title, message) => setNotice({ title, message })} />

      <div className="user-dashboard-layout">
        {/* Left Sidebar */}
        <aside className="user-sidebar" aria-label="Account navigation">
          <div className="user-sidebar-identity">
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={derivedName}
                width={38}
                height={38}
                className="user-sidebar-avatar-img"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="user-sidebar-avatar-fallback">{initials}</div>
            )}
            <div className="user-sidebar-meta">
              <div className="user-sidebar-badge">{user ? 'Registered' : 'Guest'}</div>
              <div className="user-sidebar-name">{derivedName}</div>
            </div>
          </div>

          <div className="user-sidebar-group">
            <div className="user-sidebar-group-title">{t.dashboard.myAccount}</div>
            {(
              [
                ['dashboard', t.dashboard.dashboard, 'dashboard'],
                ['profile', t.dashboard.profile, 'profile'],
                ['security', t.dashboard.security, 'security'],
                ['teams', t.dashboard.teams, 'teams'],
              ] as const
            ).map(([id, label, icon]) => (
              <button
                key={id}
                type="button"
                className={`user-sidebar-btn ${activeTab === id ? 'active' : ''}`}
                onClick={() => setActiveTab(id)}
              >
                <SidebarIcon kind={icon} />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="user-sidebar-group">
            <div className="user-sidebar-group-title">{t.dashboard.settings}</div>
            {(
              [
                ['tools', t.dashboard.tools, 'tools'],
                ['workflows', t.dashboard.workflows, 'workflows'],
                ['regions', t.dashboard.regions, 'regions'],
              ] as const
            ).map(([id, label, icon]) => (
              <button
                key={id}
                type="button"
                className={`user-sidebar-btn ${activeTab === id ? 'active' : ''}`}
                onClick={() => setActiveTab(id)}
              >
                <SidebarIcon kind={icon} />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="user-sidebar-group">
            <div className="user-sidebar-group-title">{t.dashboard.signatures}</div>
            {(
              [
                ['sig-overview', 'Overview'],
                ['sig-sent', 'Sent'],
                ['sig-inbox', 'Inbox'],
                ['sig-signed', 'Signed'],
                ['sig-templates', 'Templates'],
                ['sig-contacts', 'Contacts'],
                ['sig-settings', 'Settings'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`user-sidebar-btn ${activeTab === id ? 'active' : ''}`}
                onClick={() => setActiveTab(id)}
              >
                <SidebarIcon kind="doc" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="user-sidebar-group">
            <div className="user-sidebar-group-title">{t.dashboard.billing}</div>
            <button
              type="button"
              className={`user-sidebar-btn ${activeTab === 'plans' ? 'active' : ''}`}
              onClick={() => setActiveTab('plans')}
            >
              <SidebarIcon kind="plans" />
              <span>{t.dashboard.plansPackages}</span>
            </button>
            <button
              type="button"
              className={`user-sidebar-btn ${activeTab === 'business' ? 'active' : ''}`}
              onClick={() => setActiveTab('business')}
            >
              <SidebarIcon kind="business" />
              <span>{t.dashboard.businessDetails}</span>
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="user-dashboard-main">
          {notice && (
            <div className="notice-banner" role="status" style={{ margin: 0 }}>
              <div className="notice-text">
                <strong>{notice.title}:</strong>
                <span>{notice.message}</span>
              </div>
              <button type="button" className="notice-close" onClick={() => setNotice(null)}>
                Close
              </button>
            </div>
          )}

          {authReady && !user && (
            <div className="user-signin-banner">
              <div>
                <strong>{t.dashboard.logInWorkspace}</strong>
                <p>Sign in with Email or Google to sync your profile, preferences, and signature settings across devices.</p>
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={isSigningIn}
                  onClick={() => setShowAuthModal(true)}
                >
                  {t.dashboard.signInEmail}
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={isSigningIn}
                  onClick={() => void signInWithGoogle()}
                >
                  {isSigningIn ? 'Signing in...' : t.dashboard.continueGoogle}
                </button>
              </div>
            </div>
          )}

          <div className="user-dashboard-header">
            <span className="user-dashboard-kicker">
              {activeTab === 'dashboard' ? t.dashboard.dashboard : activeTab.replace('sig-', 'Signatures · ').toUpperCase()}
            </span>
            <h1>{t.dashboard.welcome}, {derivedName}</h1>
          </div>

          {activeTab === 'dashboard' ? (
            <>
              {/* Top Row: Billing & My Account */}
              <div className="user-dashboard-grid-2">
                <section className="user-card-wrap">
                  <div className="user-card-section-label">{t.dashboard.billing}</div>
                  <div className="user-card">
                    <div>
                      <h2>{t.dashboard.plansPackages}</h2>
                      <div className="user-plan-name">{t.dashboard.freePlan}</div>
                      <p className="user-card-desc">
                        Get full access to all SimplPDF features. Enjoy simple and fast PDF tools to convert, edit and e-sign your documents.
                      </p>
                    </div>
                    <button
                      type="button"
                      className="user-upgrade-btn"
                      onClick={() =>
                        setNotice({
                          title: 'All Features Unlocked',
                          message: 'SimplPDF currently gives you free unlimited access to all PDF tools, compression, and conversions.',
                        })
                      }
                    >
                      {t.dashboard.upgradePremium}
                    </button>
                  </div>
                </section>

                <section className="user-card-wrap">
                  <div className="user-card-section-label">{t.dashboard.myAccount}</div>
                  <div className="user-card">
                    <div className="user-card-head-row">
                      <h2>{t.dashboard.profile}</h2>
                      <button
                        type="button"
                        className="user-inline-action"
                        onClick={() => {
                          setDraftName(null)
                          setIsEditing(!isEditing)
                        }}
                      >
                        {isEditing ? t.dashboard.cancel : t.dashboard.editProfile}
                      </button>
                    </div>

                    {isEditing ? (
                      <form onSubmit={(e) => void handleSaveProfile(e)} className="user-edit-form">
                        <label>
                          <span>Full Name</span>
                          <input
                            type="text"
                            value={effectiveName}
                            onChange={(e) => setDraftName(e.target.value)}
                            maxLength={100}
                            required
                          />
                        </label>
                        <label>
                          <span>Email Address</span>
                          <input type="email" value={derivedEmail} disabled />
                        </label>
                        <button type="submit" className="btn btn-primary" disabled={savingProfile}>
                          {savingProfile ? 'Saving...' : 'Save Changes'}
                        </button>
                      </form>
                    ) : (
                      <div className="user-profile-summary">
                        <div className="user-profile-fullname">{derivedName}</div>
                        <div className="user-profile-email">{derivedEmail}</div>
                      </div>
                    )}
                  </div>
                </section>
              </div>

              {/* Bottom Row: Settings & Latest Guides */}
              <div className="user-dashboard-grid-bottom">
                <section className="user-card-wrap">
                  <div className="user-card-section-label">
                    Settings <span className="user-standard-tag">Active</span>
                  </div>
                  <div className="user-card user-settings-list">
                    <div className="user-setting-row">
                      <div>
                        <div className="user-setting-title">Teams</div>
                        <div className="user-setting-sub">You have not joined any teams.</div>
                      </div>
                      <button type="button" className="user-inline-action" onClick={() => setActiveTab('teams')}>
                        Manage teams
                      </button>
                    </div>

                    <div className="user-setting-row">
                      <div>
                        <div className="user-setting-title">Tools</div>
                        <div className="user-setting-sub">
                          Default compression preset: {defaultCompression}.
                        </div>
                      </div>
                      <button type="button" className="user-inline-action" onClick={() => setActiveTab('tools')}>
                        Manage tool settings
                      </button>
                    </div>

                    <div className="user-setting-row">
                      <div>
                        <div className="user-setting-title">Workflows</div>
                        <div className="user-setting-sub">Automate multi-step merge, split, and convert chains.</div>
                      </div>
                      <Link to="/workflows" className="user-inline-action">
                        Manage workflows
                      </Link>
                    </div>

                    <div className="user-setting-row">
                      <div>
                        <div className="user-setting-title">Regions</div>
                        <div className="user-setting-sub">Selected processing region: {region}</div>
                      </div>
                      <button type="button" className="user-inline-action" onClick={() => setActiveTab('regions')}>
                        Regional File Processing
                      </button>
                    </div>
                  </div>
                </section>

                <section className="user-card-wrap">
                  <div className="user-card-section-label">Popular guides</div>
                  <div className="user-card user-guides-list">
                    {LATEST_GUIDES.map((g) => (
                      <Link key={g.route} to={g.route} className="user-guide-item">
                        <span className="user-guide-thumb" style={{ background: g.color }}>
                          PDF
                        </span>
                        <div className="user-guide-text">
                          <div className="user-guide-title">{g.title}</div>
                          <div className="user-guide-desc">{g.desc}</div>
                        </div>
                      </Link>
                    ))}
                    <Link to="/" className="user-inline-action" style={{ marginTop: 4 }}>
                      Explore all PDF tools
                    </Link>
                  </div>
                </section>
              </div>
            </>
          ) : (
            <section className="user-card user-subpanel">
              {activeTab === 'profile' && (
                <div style={{ width: '100%' }}>
                  <h2>Account Profile &amp; Regional Details</h2>
                  <p className="user-card-desc">
                    Update your display name, language, and time zone for accurate document timestamps and activity logs.
                  </p>
                  <form onSubmit={(e) => void handleSaveProfile(e)} className="user-edit-form" style={{ maxWidth: 480, marginTop: 14 }}>
                    <label>
                      <span>Display Name</span>
                      <input type="text" value={effectiveName} onChange={(e) => setDraftName(e.target.value)} required />
                    </label>
                    <label>
                      <span>Email Address</span>
                      <input type="email" value={derivedEmail} disabled />
                    </label>
                    <label>
                      <span>{t.dashboard.preferredLanguage}</span>
                      <select
                        className="user-select-input"
                        value={language}
                        onChange={(e) => {
                          const nextLang = e.target.value as AppLanguage
                          setLanguage(nextLang)
                          updatePrefs({ language: nextLang }, `Language preference set to ${nextLang}.`)
                        }}
                      >
                        {SUPPORTED_LANGUAGES.map((lang) => (
                          <option key={lang} value={lang}>
                            {lang}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      <span>{t.dashboard.timeZone}</span>
                      <select
                        className="user-select-input"
                        value={prefs.timezone}
                        onChange={(e) => updatePrefs({ timezone: e.target.value }, `Time zone updated to ${e.target.value}.`)}
                      >
                        {[
                          prefs.timezone,
                          'Asia/Kolkata',
                          'UTC',
                          'America/New_York',
                          'America/Los_Angeles',
                          'Europe/London',
                          'Europe/Berlin',
                          'Asia/Tokyo',
                        ]
                          .filter((v, idx, arr) => Boolean(v) && arr.indexOf(v) === idx)
                          .map((tz) => (
                            <option key={tz} value={tz}>
                              {tz}
                            </option>
                          ))}
                      </select>
                    </label>
                    <button type="submit" className="btn btn-primary" disabled={savingProfile}>
                      {savingProfile ? 'Saving...' : t.dashboard.saveProfile}
                    </button>
                  </form>
                </div>
              )}

              {activeTab === 'security' && (
                <div style={{ width: '100%' }}>
                  <h2>Account Security</h2>
                  <p className="user-card-desc">
                    All PDF processing runs over 256-bit HTTPS/SSL encryption with zero permanent file retention.
                  </p>
                  <div className="user-setting-row">
                    <div>
                      <div className="user-setting-title">Connected Sign-In Method</div>
                      <div className="user-setting-sub">
                        {user ? `Signed in via ${user.providerData[0]?.providerId || 'Firebase Auth'}` : 'Not signed in'}
                      </div>
                    </div>
                  </div>
                  <div className="user-setting-row">
                    <div>
                      <div className="user-setting-title">Automatic File Deletion</div>
                      <div className="user-setting-sub">
                        Uploaded files are processed in memory and cleared automatically after download.
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'tools' && (
                <div style={{ width: '100%' }}>
                  <h2>Tool Settings &amp; Preferences</h2>
                  <p className="user-card-desc">
                    Configure default PDF compression quality and download behavior across all SimplPDF utilities.
                  </p>
                  <div style={{ marginTop: 14 }}>
                    <div className="user-setting-title" style={{ marginBottom: 6 }}>Default Compression Level</div>
                    <div className="user-radio-row" style={{ marginTop: 6 }}>
                      {(['fast', 'balanced', 'maximum'] as const).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          className={`filter-btn ${defaultCompression === lvl ? 'filter-active' : ''}`}
                          onClick={() => updatePrefs({ defaultCompression: lvl }, `Default compression set to ${lvl}.`)}
                        >
                          {lvl.charAt(0).toUpperCase() + lvl.slice(1)}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="user-setting-row" style={{ marginTop: 18 }}>
                    <div>
                      <div className="user-setting-title">Auto-Download Processed Files</div>
                      <div className="user-setting-sub">
                        Automatically trigger file download as soon as PDF conversion finishes.
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`filter-btn ${prefs.autoDownload ? 'filter-active' : ''}`}
                      onClick={() =>
                        updatePrefs(
                          { autoDownload: !prefs.autoDownload },
                          `Auto-download ${!prefs.autoDownload ? 'enabled' : 'disabled'}.`,
                        )
                      }
                    >
                      {prefs.autoDownload ? 'Enabled' : 'Disabled'}
                    </button>
                  </div>
                </div>
              )}

              {activeTab === 'regions' && (
                <div style={{ width: '100%' }}>
                  <h2>Regional File Processing</h2>
                  <p className="user-card-desc">Select your preferred document processing region for lower latency and data residency.</p>
                  <div className="user-radio-row">
                    {['Asia-East / Global Edge', 'Europe (GDPR Region)', 'North America'].map((r) => (
                      <button
                        key={r}
                        type="button"
                        className={`filter-btn ${region === r ? 'filter-active' : ''}`}
                        onClick={() => updatePrefs({ region: r }, `Processing region set to ${r}.`)}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'workflows' && (
                <div>
                  <h2>Custom PDF Workflows</h2>
                  <p className="user-card-desc">Build and save multi-step pipelines like Merge, Compress, and Convert.</p>
                  <Link to="/workflows" className="btn btn-primary" style={{ display: 'inline-flex', textDecoration: 'none' }}>
                    Open Workflow Builder
                  </Link>
                </div>
              )}

              {activeTab.startsWith('sig-') && (
                <div>
                  <h2>Digital Signatures</h2>
                  <p className="user-card-desc">
                    Draw your electronic signature or place verified initials on any PDF document directly in your browser.
                  </p>
                  <Link to="/sign" className="btn btn-primary" style={{ display: 'inline-flex', textDecoration: 'none' }}>
                    Open Sign PDF Tool
                  </Link>
                </div>
              )}

              {(activeTab === 'teams' || activeTab === 'plans' || activeTab === 'business') && (
                <div>
                  <h2>
                    {activeTab === 'teams'
                      ? 'Team Workspaces'
                      : activeTab === 'plans'
                        ? 'Plans & Packages'
                        : 'Business Billing Details'}
                  </h2>
                  <p className="user-card-desc">
                    You are currently on the Free SimplPDF plan with full access to all 18+ PDF tools and workflows.
                  </p>
                  <button type="button" className="btn btn-secondary" onClick={() => setActiveTab('dashboard')}>
                    Back to Dashboard
                  </button>
                </div>
              )}
            </section>
          )}
        </main>
      </div>

      <Footer onNotify={(title, message) => setNotice({ title, message })} showTrustSection={false} />
      <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} initialMode="signin" />
    </div>
  )
}
