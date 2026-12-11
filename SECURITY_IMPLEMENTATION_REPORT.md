# DocuTools Security Implementation Report

**Project**: DocuTools PDF Tools SaaS  
**Implementation Date**: December 2026  
**Architecture**: React 19 + Vite 8 + TypeScript SPA (`frontend/`), Express 4 + Node.js 22 API (`server.ts`, `pdfToolsExtra.ts`, `server/security.ts`), Firebase Authentication & Cloud Firestore (`firestore.rules`).

---

## 1. Executive Summary of Hardening Implemented

All planned security hardening phases have been implemented and verified across file uploads, PDF & archive processing, backend HTTP/API controls, authentication & frontend safety, privacy/retention documentation, and dependency hygiene while preserving 100% of existing PDF tool capabilities and layout.

---

## 2. Safeguards Implemented by Domain

### 2.1 File Upload Security (`server/security.ts`, `server.ts`, `pdfToolsExtra.ts`)
- **Route-Specific Upload Policies (`makeUploader`)**: Replaced permissive shared Multer middleware with endpoint-specific uploaders restricting exact file extensions (`.pdf`, `.jpg`/`.jpeg`/`.png`, `.docx`, `.xlsx`, `.pptx`, `.html`/`.htm`), MIME types, `MAX_FILE_SIZE_MB` (default 25 MB), `MAX_FILES_PER_REQUEST` (default 20), and `fieldSize` (2 MB).
- **Magic-Byte Signature Verification**:
  - PDF uploads verify `%PDF-[12].\d` header and `%%EOF` trailer presence (`inspectPdfSecurity`).
  - Image uploads verify JPEG (`FF D8 FF`) and PNG (`89 50 4E 47 0D 0A 1A 0A`) headers (`isJpegSignature`, `isPngSignature`), including PNG signatures embedded via `/api/pdf/sign`.
  - Office documents (`.docx`, `.xlsx`, `.pptx`) verify ZIP PK signature (`50 4B 03 04` / `05 06`).
- **Malware & Executable Masquerade Screening (`scanUploadedBuffer`)**:
  - Blocks Windows PE/MZ executables, Linux ELF binaries, Mach-O binaries, and Unix shebang scripts (`#!/`) renamed to `.pdf` or `.html`.
  - Integrates optional streaming `zINSTREAM` ClamAV daemon scanning when `CLAMAV_HOST` and `CLAMAV_PORT` are configured.
- **ZIP Bomb & Zip Slip Prevention (`inspectZipArchiveSafety`)**:
  - Parses ZIP Central Directory & End of Central Directory headers **before decompression** by `JSZip` or `ExcelJS`.
  - Blocks path traversal (`..`, leading `/` or `\`, NUL bytes), Unix symlinks (`0o120000`), entry counts `> 450`, single entries `> 25 MB`, total uncompressed volume `> 60 MB`, and extreme compression ratios (`> 120:1` on entries `> 1 MB`).

### 2.2 PDF & Document Processing Isolation (`server.ts`, `pdfToolsExtra.ts`)
- **Active PDF Exploit Action Blocking (`inspectPdfSecurity` + `loadPdfOrThrow`)**:
  - Decodes PDF `#XX` name hex obfuscation (`#61` -> `a`) and inspects raw bytes AND recursively traverses parsed `PDFDict` / `PDFArray` structures (including compressed `/ObjStm` streams).
  - Rejects `/JavaScript`, `/JS`, `/Launch`, `/RichMedia`, `/SubmitForm`, and `/ImportData` actions as well as object-count bombs (`> 150,000` objects) and 0-page malformed PDFs.
- **Resource & Execution Caps**:
  - Enforces max `300` pages per PDF (`MAX_PDF_PAGES`), max `50` rendered pages on PDF-to-JPG (`MAX_RENDER_PAGES`), max `6` concurrent heavy document jobs (`heavyConcurrencyGuard` returning HTTP `503` + `Retry-After`), and `512 KB` HTML limit.
- **Safe Ghostscript Execution**:
  - Uses `execFile` (never shell interpolation) with `-dSAFER`, `-dNOPAUSE`, `-dBATCH`, strict `20s` execution timeout (`GS_TIMEOUT_MS`), `4 MB` output buffer cap, and minimal environment (`PATH`, `TMPDIR`).
  - Isolated per-request temp directories (`fs.mkdtemp`) hardened to `0700` permissions and deterministically removed in `try ... finally`.
  - `/api/pdf/protect` generates a cryptographically random 48-char hex `OwnerPassword` (`crypto.randomBytes(24).toString('hex')`) so users cannot bypass permissions with a predictable owner password.
- **ReDoS-Safe Linear HTML Parsing (`extractHtmlBlocksLinear`)**:
  - Replaced catastrophic backtracking regular expressions in `/api/pdf/html-to-pdf` with an $O(N)$ state-machine scanner.

### 2.3 Backend API, Headers, CORS & Monitoring (`server.ts`, `server/security.ts`)
- **HTTP Security Headers (`securityHeadersMiddleware`)**:
  - Disabled `X-Powered-By`.
  - Sets `Content-Security-Policy` (`object-src 'none'`, `frame-ancestors 'self'`, `base-uri 'self'`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin-allow-popups` (preserving Google Sign-In popups), `Strict-Transport-Security` (when HTTPS/production), and `Cache-Control: no-store, no-cache, must-revalidate, private` on all `/api/*` endpoints.
- **Cross-Origin Enforcement (`apiOriginCheckMiddleware`)**:
  - Validates browser `Origin` headers against `Host` / `X-Forwarded-Host` and `ALLOWED_ORIGINS`, blocking untrusted cross-origin API calls with HTTP `403`.
- **Sliding-Window Rate Limiting (`createRateLimiter`) & Request Timeouts**:
  - Applies tiered rate limits behind reverse proxy (`trust proxy` + `CF-Connecting-IP` support): general API (`180/min`), heavy PDF processing (`60/min`), and PDF unlock (`15/min` to slow password brute-forcing), returning `RateLimit-*` and `Retry-After` headers.
  - Enforces `45s` request timeouts returning HTTP `408`.
- **Input Validation, Header Sanitization & Error Hygiene**:
  - Validates `/api/pdf/workflow/run` step schema (`max 6 steps`, strict whitelisted types/levels/modes).
  - Sanitizes output filenames (`sanitizeOutputFilename`) and `Content-Disposition` headers (`buildContentDisposition`) to prevent path traversal and header injection.
  - Sanitizes `Host` / `APP_URL` and XML-escapes `/api/sitemap.xml` output.
  - Global Express error handler returns clean `400`/`413`/`500` JSON messages without filesystem paths, stack traces, or credentials.
- **Structured Security Event Logging (`logSecurityEvent`)**:
  - Emits JSON telemetry (`invalid_file_upload`, `archive_bomb_blocked`, `rate_limit_exceeded`, `unlock_failed`, `origin_rejected`, `concurrency_limit_hit`, `processing_timeout`, `unexpected_error`) with zero passwords, tokens, PII emails, or PDF document contents.

### 2.4 Frontend, Auth & Policy Hardening (`frontend/`, `package.json`)
- **Firebase Client SDK Upgrade**: Upgraded `firebase` to `13.5.0`, resolving `@grpc/grpc-js` advisories.
- **Auth UX & Verification (`AuthContext.tsx`, `AuthModal.tsx`)**:
  - Enforces 8+ character mixed alphanumeric passwords on email sign-up, triggers `sendEmailVerification` upon account creation (matching `firestore.rules` requirement `email_verified == true`), adds cooldown-protected `sendPasswordResetEmail` flow, maps Firebase error codes to safe non-enumerating messages, and adds a 5-failure/60s client cooldown guard.
- **Download & XML Safety (`fileHelpers.ts`, `SitemapGenerator.tsx`, `index.html`)**:
  - Sanitizes client download filenames parsed from `Content-Disposition`, validates `http://`/`https://` origins and escapes XML in `SitemapGenerator`, and adds `<meta name="referrer" content="strict-origin-when-cross-origin" />`.
- **Accurate Policies (`PrivacyPolicy.tsx`, `Footer.tsx`, `App.tsx`)**:
  - Added clear, accessible `/privacy`, `/terms`, and `/retention` routes detailing actual in-memory processing, `0700` temp cleanup, 1-hour max retention ceiling, data deletion controls, and Terms of Service.

---

## 3. Files Modified & Created

| File | Action | Purpose |
| --- | --- | --- |
| `server/security.ts` | Created | Security config, CSP/headers, origin validation, rate limiters, concurrency guard, PDF/ZIP/binary scanners, ReDoS-safe parser, crypto owner password, XML/filename sanitizers, JSON security logging |
| `server.ts` | Modified | Integrated Uploaders, middleware, recursive `/ObjStm` PDF inspection, workflow schema validation, sitemap escaping, sanitized error handling |
| `pdfToolsExtra.ts` | Modified | Integrated route uploaders, Ghostscript `TMPDIR`/`timeout`/`maxBuffer`, `0700` temp cleanup, random owner password, ZIP-bomb guards, linear HTML parser, PNG signature check |
| `frontend/src/utils/fileHelpers.ts` | Modified | Download filename sanitizer & file validation helper |
| `frontend/src/pages/SitemapGenerator.tsx` | Modified | URL scheme validation & XML entity escaping |
| `frontend/src/context/useAuth.ts` | Modified | Added `authNotice` & `sendPasswordReset` types |
| `frontend/src/context/AuthContext.tsx` | Modified | Friendly error mapping, verification email, password reset, cooldown throttle |
| `frontend/src/components/AuthModal.tsx` | Modified | Strong password rules, verification feedback, Forgot Password flow |
| `frontend/src/pages/PrivacyPolicy.tsx` | Modified | Privacy, File Retention & Auto-Deletion, Data Deletion, Terms of Service |
| `frontend/src/App.tsx` | Modified | Added `/terms` and `/retention` routes |
| `frontend/src/components/Footer.tsx` | Modified | Linked Legal menu directly to `/retention`, `/privacy`, `/terms`, `/privacy#data-deletion` |
| `frontend/index.html` | Modified | Added referrer meta policy |
| `package.json` | Modified | Upgraded `firebase@13.5.0`; added `server/security.ts` to lint & `test:security` script |
| `.gitignore` | Modified | Added `.env*` ignore rule with `!.env.example` |
| `.env.example` | Created | Secret-free configuration template |
| `tests/api.test.mjs` | Modified | Corrected OpenXML MIME types on `.pptx`/`.docx`/`.xlsx` upload fixtures |
| `tests/security.test.mjs` | Created | 11 automated security tests covering exploits, bombs, headers, CORS, limits, and cleanup |

---

## 4. Remaining Risks & Recommended Manual Actions

1. **Ghostscript Runtime Version (`9.55.0` in host container)**: Upgrade host/container image to **Ghostscript >= 10.04.0** (Debian Bookworm backports / Alpine Edge / Ubuntu 24.04+) before handling untrusted public traffic.
2. **Container & Edge Deployment**: Deploy behind **Cloudflare** (SSL/TLS Full Strict, Managed WAF, Bot protection, Edge Rate Limiting) inside a **non-root Docker container** (see `DEPLOYMENT_SECURITY_GUIDE.md`).
3. **Optional Antivirus Engine**: Point `CLAMAV_HOST` and `CLAMAV_PORT` to a private sidecar `clamd` container if external signature-based AV scanning is required for enterprise compliance.
4. **Upstream Transitive Advisories (`exceljs`, `pptxgenjs`)**: 5 transitive advisories remain (`unzipper`, `glob`, `uuid` via `exceljs`; `image-size` via `pptxgenjs`). ZIP parsing is pre-screened by `inspectZipArchiveSafety` to mitigate `unzipper` Zip Slip before `ExcelJS` loads `.xlsx` buffers.
