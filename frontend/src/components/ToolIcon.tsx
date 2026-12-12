import type { ReactNode } from 'react'

export function ToolIcon({ kind }: { kind: string }) {
  const renderIcon = (): ReactNode => {
    switch (kind) {
      case 'merge':
        return (
          <svg width="42" height="42" viewBox="0 0 42 42" fill="none" aria-hidden="true">
            <rect x="3" y="3" width="22" height="22" rx="4" fill="#F15B40" />
            <rect x="17" y="17" width="22" height="22" rx="4" fill="#E53928" fillOpacity="0.92" />
            <path d="M9 9l7 7m0 0h-5m5 0v-5" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M33 33l-7-7m0 0h5m-5 0v5" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )
      case 'split':
        return (
          <svg width="42" height="42" viewBox="0 0 42 42" fill="none" aria-hidden="true">
            <rect x="3" y="3" width="22" height="22" rx="4" fill="#F15B40" />
            <rect x="17" y="17" width="22" height="22" rx="4" fill="#E53928" fillOpacity="0.92" />
            <path d="M16 16L9 9m0 0h5M9 9v5" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M26 26l7 7m0 0h-5m5 0v-5" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )
      case 'compress':
        return (
          <svg width="42" height="42" viewBox="0 0 42 42" fill="none" aria-hidden="true">
            <rect x="4" y="4" width="15" height="15" rx="3" fill="#77B82E" />
            <rect x="23" y="4" width="15" height="15" rx="3" fill="#77B82E" />
            <rect x="4" y="23" width="15" height="15" rx="3" fill="#77B82E" />
            <rect x="23" y="23" width="15" height="15" rx="3" fill="#77B82E" />
            <path d="M9 9l5 5m0 0h-4m4 0v-4M33 9l-5 5m0 0h4m-4 0v-4M9 33l5-5m0 0h-4m4 0v4M33 33l-5-5m0 0h4m-4 0v4" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )
      case 'pdf-to-word':
        return (
          <svg width="42" height="42" viewBox="0 0 42 42" fill="none" aria-hidden="true">
            <rect x="4" y="4" width="20" height="20" rx="3" fill="#A9CCF8" />
            <path d="M10 10l6 6m0 0h-4.5m4.5 0v-4.5" stroke="#2563EB" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="16" y="14" width="22" height="24" rx="3.5" fill="#2F6FED" />
            <text x="27" y="31" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="800" fontFamily="sans-serif">W</text>
          </svg>
        )
      case 'word-to-pdf':
        return (
          <svg width="42" height="42" viewBox="0 0 42 42" fill="none" aria-hidden="true">
            <rect x="4" y="4" width="20" height="22" rx="3" fill="#2F6FED" />
            <text x="14" y="19" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="800" fontFamily="sans-serif">W</text>
            <rect x="18" y="18" width="20" height="20" rx="3" fill="#A9CCF8" />
            <path d="M24 24l6 6m0 0h-4.5m4.5 0v-4.5" stroke="#2563EB" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )
      case 'pdf-to-ppt':
        return (
          <svg width="42" height="42" viewBox="0 0 42 42" fill="none" aria-hidden="true">
            <rect x="4" y="4" width="20" height="20" rx="3" fill="#F9B8A3" />
            <path d="M10 10l6 6m0 0h-4.5m4.5 0v-4.5" stroke="#DC4C22" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="16" y="14" width="22" height="24" rx="3.5" fill="#EA5A2B" />
            <text x="27" y="31" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="800" fontFamily="sans-serif">P</text>
          </svg>
        )
      case 'ppt-to-pdf':
        return (
          <svg width="42" height="42" viewBox="0 0 42 42" fill="none" aria-hidden="true">
            <rect x="4" y="4" width="20" height="22" rx="3" fill="#EA5A2B" />
            <text x="14" y="19" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="800" fontFamily="sans-serif">P</text>
            <rect x="18" y="18" width="20" height="20" rx="3" fill="#F9B8A3" />
            <path d="M24 24l6 6m0 0h-4.5m4.5 0v-4.5" stroke="#DC4C22" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )
      case 'pdf-to-excel':
        return (
          <svg width="42" height="42" viewBox="0 0 42 42" fill="none" aria-hidden="true">
            <rect x="4" y="4" width="20" height="20" rx="3" fill="#A7DFB9" />
            <path d="M10 10l6 6m0 0h-4.5m4.5 0v-4.5" stroke="#1E824C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="16" y="14" width="22" height="24" rx="3.5" fill="#2E9451" />
            <text x="27" y="31" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="800" fontFamily="sans-serif">X</text>
          </svg>
        )
      case 'excel-to-pdf':
        return (
          <svg width="42" height="42" viewBox="0 0 42 42" fill="none" aria-hidden="true">
            <rect x="4" y="4" width="20" height="22" rx="3" fill="#2E9451" />
            <text x="14" y="19" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="800" fontFamily="sans-serif">X</text>
            <rect x="18" y="18" width="20" height="20" rx="3" fill="#A7DFB9" />
            <path d="M24 24l6 6m0 0h-4.5m4.5 0v-4.5" stroke="#1E824C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )
      case 'edit':
        return (
          <svg width="42" height="42" viewBox="0 0 42 42" fill="none" aria-hidden="true">
            <rect x="4" y="4" width="34" height="34" rx="6" fill="#A355A3" />
            <rect x="12" y="12" width="14" height="14" rx="1.5" stroke="#fff" strokeWidth="2" />
            <path d="M19 16v8m-3-8h6M24 23l6 6m-2-7l3 3" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
          </svg>
        )
      case 'pdf-to-jpg':
        return (
          <svg width="42" height="42" viewBox="0 0 42 42" fill="none" aria-hidden="true">
            <rect x="4" y="4" width="20" height="20" rx="3" fill="#F9E37C" />
            <path d="M10 10l6 6m0 0h-4.5m4.5 0v-4.5" stroke="#B45309" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="16" y="14" width="22" height="24" rx="3.5" fill="#E3B315" />
            <circle cx="23" cy="22" r="2.2" fill="#fff" />
            <path d="M19 33l6-7 4 4 3-3 4 6H19z" fill="#fff" />
          </svg>
        )
      case 'jpg-to-pdf':
        return (
          <svg width="42" height="42" viewBox="0 0 42 42" fill="none" aria-hidden="true">
            <rect x="4" y="4" width="20" height="22" rx="3" fill="#E3B315" />
            <text x="14" y="18" textAnchor="middle" fill="#fff" fontSize="9" fontWeight="800" fontFamily="sans-serif">JPG</text>
            <rect x="18" y="18" width="20" height="20" rx="3" fill="#F9E37C" />
            <path d="M24 24l6 6m0 0h-4.5m4.5 0v-4.5" stroke="#B45309" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )
      case 'sign':
        return (
          <svg width="42" height="42" viewBox="0 0 42 42" fill="none" aria-hidden="true">
            <rect x="4" y="4" width="34" height="34" rx="6" fill="#3B6BB8" />
            <path d="M14 27l2.5-7 8-8 4.5 4.5-8 8-7 2.5z" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
            <path d="M12 31h18" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
          </svg>
        )
      case 'watermark':
        return (
          <svg width="42" height="42" viewBox="0 0 42 42" fill="none" aria-hidden="true">
            <rect x="4" y="4" width="34" height="34" rx="6" fill="#A355A3" />
            <path d="M21 12a3.5 3.5 0 0 1 3.5 3.5c0 2.5-1.5 4.5-1.5 6.5h4a2 2 0 0 1 2 2v3H13v-3a2 2 0 0 1 2-2h4c0-2-1.5-4-1.5-6.5A3.5 3.5 0 0 1 21 12z" fill="#fff" />
            <path d="M12 30h18" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
          </svg>
        )
      case 'rotate':
        return (
          <svg width="42" height="42" viewBox="0 0 42 42" fill="none" aria-hidden="true">
            <rect x="4" y="4" width="34" height="34" rx="6" fill="#A355A3" />
            <path d="M28 21a7 7 0 1 1-2.1-5" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M27.5 11.5v5h-5" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )
      case 'html-to-pdf':
        return (
          <svg width="42" height="42" viewBox="0 0 42 42" fill="none" aria-hidden="true">
            <rect x="4" y="4" width="20" height="22" rx="3" fill="#E3B315" />
            <text x="14" y="18" textAnchor="middle" fill="#fff" fontSize="8" fontWeight="800" fontFamily="sans-serif">HTML</text>
            <rect x="18" y="18" width="20" height="20" rx="3" fill="#F9E37C" />
            <path d="M24 24l6 6m0 0h-4.5m4.5 0v-4.5" stroke="#B45309" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )
      case 'unlock':
        return (
          <svg width="42" height="42" viewBox="0 0 42 42" fill="none" aria-hidden="true">
            <rect x="4" y="4" width="34" height="34" rx="6" fill="#4676C2" />
            <rect x="13" y="20" width="16" height="11" rx="2" stroke="#fff" strokeWidth="2.2" />
            <path d="M16 20v-4a5 5 0 0 1 9.5-2" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="21" cy="25.5" r="1.5" fill="#fff" />
          </svg>
        )
      case 'protect':
        return (
          <svg width="42" height="42" viewBox="0 0 42 42" fill="none" aria-hidden="true">
            <rect x="4" y="4" width="34" height="34" rx="6" fill="#4676C2" />
            <path d="M21 11l9 4v6c0 5.5-3.8 10.2-9 12-5.2-1.8-9-6.5-9-12v-6l9-4z" stroke="#fff" strokeWidth="2.2" strokeLinejoin="round" />
            <circle cx="21" cy="21" r="2" fill="#fff" />
          </svg>
        )
      case 'workflow':
        return (
          <svg width="42" height="42" viewBox="0 0 42 42" fill="none" aria-hidden="true">
            <rect x="4" y="4" width="34" height="34" rx="6" fill="#E53928" />
            <rect x="11" y="11" width="8" height="8" rx="1.5" fill="#fff" />
            <rect x="23" y="23" width="8" height="8" rx="1.5" fill="#fff" />
            <path d="M19 15h6v8" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )
      case 'compress-kb':
        return (
          <svg width="42" height="42" viewBox="0 0 42 42" fill="none" aria-hidden="true">
            <rect x="4" y="4" width="34" height="34" rx="6" fill="#65A30D" />
            <path d="M21 9v8m0 0l-3.5-3.5M21 17l3.5-3.5M12 22h18" stroke="#fff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
            <text x="21" y="34" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="800" fontFamily="sans-serif">KB</text>
          </svg>
        )
      case 'resize-photo':
        return (
          <svg width="42" height="42" viewBox="0 0 42 42" fill="none" aria-hidden="true">
            <rect x="4" y="4" width="34" height="34" rx="6" fill="#D97706" />
            <rect x="10" y="11" width="16" height="16" rx="2" stroke="#fff" strokeWidth="2.1" />
            <circle cx="15.5" cy="16.5" r="1.8" fill="#fff" />
            <path d="M12 24l4.5-4.5 3 3 2.5-2.5 2.5 4H12z" fill="#fff" />
            <path d="M29 14v15H14" stroke="#FDE68A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )
      case 'merge-identity':
        return (
          <svg width="42" height="42" viewBox="0 0 42 42" fill="none" aria-hidden="true">
            <rect x="4" y="4" width="34" height="34" rx="6" fill="#DC2626" />
            <rect x="10" y="10" width="22" height="9.5" rx="2" fill="#fff" />
            <rect x="10" y="22.5" width="22" height="9.5" rx="2" fill="#FEE2E2" />
            <circle cx="14.5" cy="14.8" r="2" fill="#DC2626" />
            <path d="M19 13.5h9M19 16.5h6M13.5 26h15M13.5 29h10" stroke="#DC2626" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        )
      case 'intelligence':
      default:
        return (
          <svg width="42" height="42" viewBox="0 0 42 42" fill="none" aria-hidden="true">
            <rect x="4" y="4" width="34" height="34" rx="6" fill="#2563EB" />
            <path d="M13 15h16M13 21h12M13 27h9" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="28" cy="27" r="3" fill="#93C5FD" />
          </svg>
        )
    }
  }

  return <div className="tool-icon">{renderIcon()}</div>
}
