import { Link } from 'react-router-dom'

interface FooterProps {
  onNotify?: (title: string, message: string) => void
}

export function Footer({ onNotify }: FooterProps) {
  const showInfo = (title: string, message: string) => {
    if (onNotify) {
      onNotify(title, message)
    }
  }

  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-links">
          <Link to="/">All PDF Tools</Link>
          <Link to="/merge">Merge PDF</Link>
          <Link to="/split">Split PDF</Link>
          <Link to="/compress">Compress PDF</Link>
          <Link to="/to-word">PDF to Word</Link>
          <Link to="/to-excel">PDF to Excel</Link>
          <Link to="/workflows">Workflows</Link>
          <Link to="/keyword-research">SEO Keyword Research</Link>
          <Link to="/privacy">Privacy Policy</Link>
          {onNotify && (
            <button
              type="button"
              className="footer-link-btn"
              onClick={() => showInfo('About DocuTools', 'DocuTools brings fast, free online PDF tools into one clean workspace.')}
            >
              About
            </button>
          )}
        </div>
        <div className="footer-bottom">
          <p>© 2026 DocuTools — Your PDF Editor</p>
        </div>
      </div>
    </footer>
  )
}
