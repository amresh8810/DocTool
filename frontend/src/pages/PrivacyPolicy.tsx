import { Link } from 'react-router-dom'
import { Navbar } from '../components/Navbar'
import { Footer } from '../components/Footer'

export function PrivacyPolicyPage() {
  return (
    <div className="merge-page">
      <Navbar />

      <main className="merge-main">
        <div className="merge-container">
          <header className="merge-header">
            <h1>Privacy Policy</h1>
            <p>How DocuTools handles your uploaded files, account information, and saved workflows.</p>
          </header>

          <article className="merge-content" style={{ textAlign: 'left', lineHeight: 1.65 }}>
            <section style={{ marginBottom: 22 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8, color: 'var(--heading)' }}>
                1. File &amp; Document Handling
              </h2>
              <p style={{ color: 'var(--fg)', fontSize: 14.5 }}>
                Files you upload to DocuTools (PDFs, Word, Excel, PowerPoint, HTML, and JPG/PNG images) are processed
                solely to fulfill your requested action. Most operations run entirely in memory; tools that invoke
                Ghostscript (PDF to JPG, Protect PDF, and Unlock PDF) write to an isolated temporary directory only
                for the duration of the request and remove temporary files immediately once your download finishes.
                Uploaded documents are never stored permanently or shared with third parties.
              </p>
            </section>

            <section style={{ marginBottom: 22 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8, color: 'var(--heading)' }}>
                2. Account &amp; Cloud Sync Data
              </h2>
              <p style={{ color: 'var(--fg)', fontSize: 14.5 }}>
                Using PDF tools does not require an account. If you choose to sign in with Google via Firebase
                Authentication, DocuTools stores your basic profile details (user ID, display name, email address,
                and optional avatar URL) alongside your saved <Link to="/workflows" style={{ color: 'var(--accent)', fontWeight: 600 }}>Workflow presets</Link> in
                Cloud Firestore so you can access your saved steps across devices.
              </p>
            </section>

            <section style={{ marginBottom: 22 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8, color: 'var(--heading)' }}>
                3. Local Browser Storage
              </h2>
              <p style={{ color: 'var(--fg)', fontSize: 14.5 }}>
                When you are signed out, workflow presets you save are stored locally in your browser&apos;s{' '}
                <code>localStorage</code>. Signing in with Google automatically syncs any pending local presets to
                your private cloud account and clears the local copy.
              </p>
            </section>

            <section style={{ marginBottom: 22 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8, color: 'var(--heading)' }}>
                4. Data Protection &amp; Access Control
              </h2>
              <p style={{ color: 'var(--fg)', fontSize: 14.5 }}>
                Cloud Firestore access is governed by strict user-ownership security rules: only the authenticated
                account owner can read, create, update, or delete their own profile and saved workflow presets.
                We never sell personal information or use uploaded document contents for advertising or model training.
              </p>
            </section>

            <section style={{ marginBottom: 24 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8, color: 'var(--heading)' }}>
                5. Your Controls
              </h2>
              <ul style={{ paddingLeft: 20, margin: 0, color: 'var(--fg)', fontSize: 14.5, display: 'grid', gap: 6 }}>
                <li>Delete any saved workflow preset at any time from the Workflows page.</li>
                <li>Sign out anytime from the top navigation bar to stop cloud syncing.</li>
                <li>Use any PDF conversion, compression, split, merge, or security tool anonymously without signing in.</li>
              </ul>
            </section>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
              <span style={{ fontSize: 13, color: 'var(--muted)' }}>Last updated: December 2026</span>
              <Link to="/" className="btn btn-primary">
                Back to All PDF Tools
              </Link>
            </div>
          </article>
        </div>
      </main>

      <Footer />
    </div>
  )
}
