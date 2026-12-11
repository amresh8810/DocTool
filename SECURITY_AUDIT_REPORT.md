# DocuTools — Security Audit Report

**Audit Date:** 2026-12-11  
**Scope:** Full-stack PDF SaaS application (`server.ts`, `pdfToolsExtra.ts`, `frontend/`, `firestore.rules`, `firebase-blueprint.json`, `package.json`, `bun.lock`, deployment configuration)  
**Status:** Initial Audit Complete — Pending Implementation Approval

---

## 1. Existing Architecture Overview

### 1.1 Technology Stack
| Layer | Technology / Implementation |
| --- | --- |
| **Frontend** | React 19 + TypeScript + React Router DOM v7 + Vite 8 SPA (`frontend/`) |
| **Backend** | Node.js v22 + Express 4.21 + Multer 1.4.5 (`server.ts`, `pdfToolsExtra.ts`) |
| **PDF & Document Engines** | `pdf-lib` v1.17.1, `pdfjs-dist` v4.10.38 (`isEvalSupported: false`), Ghostscript CLI (`gs` v9.55.0 via `execFile`), `docx` v9.0.0, `exceljs` v4.4.0, `pptxgenjs` v4.0.1, `jszip` v3.10.1 |
| **Authentication & Database** | Firebase Authentication (Google OAuth + Email/Password) & Cloud Firestore (Enterprise edition, configured via `firebase-applet-config.json`) |
| **Storage Model** | In-memory Multer buffers (`multer.memoryStorage()`); temporary directories (`os.tmpdir()/docutools-*`) created strictly for Ghostscript-backed endpoints (`/api/pdf/to-jpg`, `/protect`, `/unlock`) and removed in `finally` blocks. No Supabase or Cloudflare R2 object storage is currently configured. |
| **Deployment Runtime** | Single Node server listening on port `3000`; `vite.middlewares` in dev and `express.static('frontend/dist')` in production |

### 1.2 Existing Security Controls (Verified Present)
- **Firestore Security Rules (`firestore.rules`)**: Passes `@firebase/eslint-plugin-security-rules` with 0 errors/warnings; enforces global default-deny, `email_verified == true`, owner-only access (`/users/{userId}` and `/users/{userId}/workflows/{workflowId}`), strict `hasOnly` field allowlists, and immutable `uid`/`ownerId`/`createdAt`.
- **No Shell Interpolation in Ghostscript Calls**: `pdfToolsExtra.ts` invokes `execFile('gs', [...args])` with `-dSAFER`, `-dNOPAUSE`, `-dBATCH` (no `exec()` or `shell: true`).
- **No SQL / No Raw DOM HTML Sinks**: No SQL engine is used, and zero instances of `dangerouslySetInnerHTML`, `innerHTML`, `eval()`, or `new Function()` exist in `frontend/src/`.
- **PDF Magic Header & Page Caps on Core Endpoints**: `loadPdfOrThrow()` validates `%PDF-` prefix, rejects encrypted PDFs where unsupported, and enforces 25 MB per-file / 50 MB total / 300-page caps in core routes.

---

## 2. Identified Vulnerabilities & Security Gaps

### Summary Counts
- **Critical:** 0
- **High:** 6
- **Medium:** 8
- **Low:** 4

---

### High-Risk Findings

#### [H-01] Missing Security Headers, Content Security Policy (CSP), HSTS, and Proxy/Cache Controls
- **Affected Files:** `server.ts`, `frontend/index.html`
- **Details:** Express does not emit `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options` / `frame-ancestors`, `Referrer-Policy`, or `Permissions-Policy`. `X-Powered-By: Express` is exposed, `trust proxy` is unset (preventing accurate client IP resolution behind Cloudflare/Cloud Run), and `/api/pdf/*` download responses lack `Cache-Control: no-store, private`.
- **Impact:** Increases exposure to XSS, MIME-sniffing, clickjacking, and intermediary/CDN caching of private PDF downloads.
- **Recommended Solution:** Add security headers middleware in `server.ts`, configure `trust proxy`, disable `x-powered-by`, enforce `Cache-Control: no-store, no-cache, must-revalidate, private` on all `/api/*` routes, add strict Origin/CORS allowlist validation, and deploy matching CSP/WAF rules for Cloudflare.

#### [H-02] No Rate Limiting, Request Timeouts, or Concurrency Guards on CPU/Memory-Intensive Endpoints
- **Affected Files:** `server.ts`, `pdfToolsExtra.ts`
- **Details:** None of the `/api/pdf/*` routes enforce request rate limits, concurrency limits, or HTTP/subprocess timeouts. `execFileAsync('gs', ...)` has no `timeout` or `maxBuffer` option.
- **Impact:** Attackers can trigger Denial of Service (DoS) by flooding `/api/pdf/to-jpg`, `/api/pdf/workflow/run`, or uploading crafted/malformed PDFs that stall Ghostscript indefinitely or exhaust Node.js RAM.
- **Recommended Solution:** Implement sliding-window/token-bucket IP rate limiting (separate stricter tiers for heavy PDF routes and auth-related actions), add `timeout` + `maxBuffer` + output-file limits on `execFileAsync('gs', ...)`, apply Express request timeouts, and cap concurrent heavy jobs.

#### [H-03] Unbounded ZIP / Office Archive Bomb Risk in DOCX, XLSX, and PPTX Parsers
- **Affected Files:** `pdfToolsExtra.ts` (`/api/pdf/word-to-pdf`, `/api/pdf/excel-to-pdf`, `/api/pdf/ppt-to-pdf`)
- **Details:** Uploaded buffers are passed directly to `JSZip.loadAsync()` and `ExcelJS.Workbook().xlsx.load()` without verifying ZIP magic bytes (`PK\x03\x04`), maximum ZIP entry count, compression ratio, or total decompressed byte budget prior to reading XML streams.
- **Impact:** A small (<100 KB) archive bomb (e.g., `42.zip` or a 1 GB inflated XML inside `.docx`/`.xlsx`/`.pptx`) can decompress into memory and crash the backend process.
- **Recommended Solution:** Create an archive-bomb pre-validator that parses central directory headers/entry sizes, caps file entry count (e.g., max 500 entries), caps max compression ratio & max total uncompressed size (e.g., 60 MB), rejects symlinks/`..` entry names, and rejects mismatched file signatures.

#### [H-04] Multer Buffers Up to 50 x 25 MB Per Request Before Route-Level Size/Type Checks
- **Affected Files:** `server.ts` (lines 21–27, `/api/pdf/merge`, `/api/pdf/workflow/run`), `pdfToolsExtra.ts` (`/api/pdf/jpg-to-pdf`)
- **Details:** `upload.array('files')` allows up to 50 files at 25 MB each (~1.25 GB RAM) without a `fileFilter` or pre-stream total-size check, and `/api/pdf/merge` / `/api/pdf/jpg-to-pdf` only check `totalSize > 50 MB` after Multer has already buffered all files into memory. Single-file endpoints (`/api/pdf/to-word`, `/api/pdf/protect`, etc.) also rely on route-level parsing rather than Multer `fileFilter` + explicit field caps.
- **Impact:** Memory exhaustion DoS via multi-file uploads of arbitrary garbage files.
- **Recommended Solution:** Restrict `upload` limits (`files: 20` max for multi-file routes, single-file `upload.single` uses `files: 1`, tighter `fieldSize`), enforce `fileFilter` checking extension + MIME allowlist per route, validate actual magic-byte signatures (`%PDF-`, JPEG `FF D8 FF`, PNG `89 50 4E 47`, ZIP `50 4B 03 04`, UTF-8 HTML) immediately, and verify `Content-Length` pre-upload.

#### [H-05] Ghostscript 9.55.0 Subprocess Hardening & HTML-to-PDF ReDoS Exposure
- **Affected Files:** `pdfToolsExtra.ts` (`/api/pdf/to-jpg`, `/api/pdf/protect`, `/api/pdf/unlock`, `/api/pdf/html-to-pdf`)
- **Details:**
  1. Container Ghostscript is `9.55.0`. While `-dSAFER` is passed, `gs` runs with no execution timeout, no page-limit enforcement on `/api/pdf/to-jpg` or `/api/pdf/unlock`, and no `TMPDIR` isolation or output-size cap.
  2. `/api/pdf/protect` derives `ownerPassword` predictably (`${password}_owner`) and passes passwords via CLI flags (`-sUserPassword=...`), making secrets transiently inspectable via process listings during execution.
  3. `/api/pdf/html-to-pdf` accepts up to 25 MB of HTML and runs complex multiline regex matching (`/<(h[1-6]|p|li|div|blockquote)[^>]*>([\s\S]*?)<\/\1>/gi`), risking catastrophic backtracking (ReDoS).
- **Recommended Solution:** Enforce pre-flight PDF page limits (`<= 300`, `<= 50` pages for raster rendering `/to-jpg`), subprocess timeouts (e.g., 20s), strict `maxBuffer`, random cryptographic `ownerPassword` via `crypto.randomBytes(24).toString('hex')`, `chmod 0o700` temp dirs with randomized names, input length limits on HTML (`<= 512 KB`) with linear non-backtracking HTML-to-text parsing, and document Ghostscript upgrade (`>= 10.04`) in infrastructure deployment guidance.

#### [H-06] Known Vulnerabilities in Dependencies (`bun audit`)
- **Affected Files:** `package.json`, `bun.lock`
- **Details:** `bun audit` reported **7 vulnerabilities (4 High, 2 Moderate, 1 Low)**:
  - `exceljs -> unzipper <= 0.12.3` (High: Zip Slip Arbitrary File Write)
  - `pptxgenjs -> image-size 1.2.1` (High: DoS infinite loop in JXL/HEIF/ICNS parsers)
  - `firebase -> @grpc/grpc-js < 1.13.6` (High/Low: certificate auth context & status error message info leak)
  - `exceljs -> archiver -> glob <= 14.0.5` (Moderate)
  - `exceljs -> uuid < 11.1.1` (Moderate)
- **Impact:** Transitive parser DoS / Zip Slip risks if untrusted files reach vulnerable code paths.
- **Recommended Solution:** Safely update `firebase` / `pptxgenjs` / transitive resolutions where non-breaking, verify tests still pass, and avoid invoking `unzipper` on untrusted disk paths (we use safe in-memory `ExcelJS` / `JSZip` buffer reads guarded by our new archive-bomb pre-validator).

---

### Medium-Risk Findings

#### [M-01] Unsanitized Error Messages & Stack/Path Disclosure Risk
- **Affected Files:** `server.ts` (lines 990–1005), `pdfToolsExtra.ts`
- **Details:** The Express error handler forwards `err.message` directly to clients with HTTP `400` for non-`HttpError` exceptions, potentially leaking Ghostscript stderr, `os.tmpdir()` paths, or internal library errors.
- **Recommended Solution:** Return generic sanitized error messages to clients for unexpected 500 errors, keep full sanitized diagnostics only in structured server logs (with sensitive data/paths scrubbed).

#### [M-02] Lack of Structured Security Monitoring & Abuse Logging
- **Affected Files:** `server.ts`, `pdfToolsExtra.ts`
- **Details:** No security event logging exists for failed file validations, malformed PDFs, repeated `/api/pdf/unlock` failures, rate-limit triggers, oversized payloads, or Ghostscript timeouts.
- **Recommended Solution:** Build a structured security logger (`securityLogger.ts`) outputting JSON events (timestamp, event type, anonymized/hashed IP or client IP, route, size, outcome) while strictly excluding passwords, tokens, PII, and PDF contents.

#### [M-03] Missing CSRF / Origin Verification & Host Header Injection in Sitemap
- **Affected Files:** `server.ts` (lines 937–960, POST `/api/pdf/*`)
- **Details:** `/api/sitemap.xml` interpolates raw `req.protocol` and `req.get('host')` directly into XML without validation or XML escaping (Host Header Injection). POST routes do not check `Origin`/`Referer` when `ALLOWED_ORIGINS` is configured.
- **Recommended Solution:** Validate/escape `APP_URL` or allowlisted host in `/api/sitemap.xml` and enforce Origin checks on state-changing/processing POST API endpoints.

#### [M-04] Client-Side `SitemapGenerator` XML Injection & Download Filename Sanitization
- **Affected Files:** `frontend/src/pages/SitemapGenerator.tsx`, `frontend/src/utils/fileHelpers.ts`
- **Details:** `SitemapGenerator.tsx` interpolates the user-entered `domain` string directly into XML without validating `http(s):` or XML-escaping special characters. `downloadResponseBlob()` extracts `Content-Disposition` filenames without stripping path/control characters.
- **Recommended Solution:** Enforce `https://`/`http://` URL validation + XML escaping in `SitemapGenerator.tsx` and sanitize filenames in `downloadResponseBlob()`.

#### [M-05] Email/Password Sign-Up Verification Mismatch & Missing Password Reset / Auth Throttling
- **Affected Files:** `frontend/src/context/AuthContext.tsx`, `frontend/src/components/AuthModal.tsx`, `frontend/src/firebase.ts`
- **Details:**
  1. `firestore.rules` requires `request.auth.token.email_verified == true` (solid security rule), but `signUpWithEmail` does not trigger `sendEmailVerification()` or inform users to verify their email before cloud sync works, and `AuthModal.tsx` has no password-reset flow (`sendPasswordResetEmail`), minimum strength check (currently only 6 chars), or client-side sign-in attempt throttling/lockout cooldown.
  2. `handleFirestoreError()` in `frontend/src/firebase.ts` logs user `email` and `uid` to `console.error`.
- **Recommended Solution:** Trigger verification email on email signup, add password-reset support + stronger password guidance + cooldown throttling on repeated failed auth attempts, sanitize Firebase error messages shown to users, and remove PII (`email`) from client console error logs.

#### [M-06] Missing Dedicated Terms, File Retention, and Data Deletion Policies
- **Affected Files:** `frontend/src/pages/PrivacyPolicy.tsx`, `frontend/src/components/Footer.tsx`
- **Details:** Footer links for `Security`, `Privacy Policy`, `Terms`, and `Cookies` all route to `/privacy`, which does not explicitly document the 1-hour maximum / immediate temp-file deletion policy, Terms of Service, Cookie/Local Storage usage, or account/cloud-data deletion steps.
- **Recommended Solution:** Expand `/privacy` (and/or dedicated `/terms` & `/security` views) with accurate, verifiable disclosures for Privacy Policy, Terms of Service, File Retention & Automatic Deletion Policy, and Data Deletion Policy.

#### [M-07] Missing Deep PDF Structural / Malicious Payload Inspection
- **Affected Files:** `server.ts`, `pdfToolsExtra.ts`
- **Details:** `loadPdfOrThrow()` validates `%PDF-` header and parses via `pdf-lib`, but does not inspect/warn or sanitize dangerous active PDF actions (`/JavaScript`, `/JS`, `/Launch`, `/SubmitForm`, `/RichMedia`, `/GoToR`, `/URI` launch triggers) or detect trailing polyglot garbage/nested EOF anomalies before passing files to Ghostscript or downstream tools.
- **Recommended Solution:** Add PDF active-content / payload inspection in backend validation (reject `/Launch`, `/JavaScript`/`/JS` actions or extreme object/nesting depth anomalies that indicate exploit payloads or parser bombs).

#### [M-08] Missing Backend Authorization Option for Authenticated User Quotas / Workflows
- **Affected Files:** `server.ts`, `frontend/src/pages/Workflows.tsx`
- **Details:** All `/api/pdf/*` routes are unauthenticated by design (supporting anonymous tool use), which is intentional UX, but without per-IP/session quotas or optional Firebase ID token verification for higher quotas, anonymous callers share unthrottled access.
- **Recommended Solution:** Preserve anonymous free tool access while enforcing strict per-IP rate limits + payload quotas, and add an optional verified Bearer ID token helper (`verifyFirebaseToken` using Google public JWKS — zero IAM required) ready for authenticated endpoints/auditing.

---

### Low-Risk Findings

#### [L-01] Incomplete `.gitignore` & Missing `.env.example`
- **Affected Files:** `.gitignore`, `.env.example` (missing)
- **Details:** `.gitignore` ignores `frontend/node_modules/` but omits root `node_modules/`, `.env.*.local`, and build caches; no `.env.example` documents safe configuration keys.
- **Recommended Solution:** Update `.gitignore` and add a secret-free `.env.example`.

#### [L-02] `Workflows` Server Step Schema Validation Gap
- **Affected Files:** `server.ts` (`/api/pdf/workflow/run`)
- **Details:** `steps` JSON is cast (`as WorkflowStepInput[]`) without validating each step object's shape, unknown keys, or maximum `pages` string length on the server before switch execution.
- **Recommended Solution:** Strictly validate `steps` payload schema server-side (object type, valid `type`, valid `level`/`mode`, `pages` string `<= 100` chars).

#### [L-03] `vite.config.ts` `allowedHosts: true` in Development Config
- **Affected Files:** `frontend/vite.config.ts`
- **Details:** `allowedHosts: true` is used for preview iframe routing; should remain disabled/unused in production (`NODE_ENV=production` serves `frontend/dist` directly via Express, bypassing Vite dev server).
- **Recommended Solution:** Document production build/serve separation and host validation in `DEPLOYMENT_SECURITY_GUIDE.md`.

#### [L-04] Missing Server-Side Malware Scanner Hook Interface
- **Affected Files:** `pdfToolsExtra.ts`, `server.ts`
- **Details:** No malware scan hook (e.g., optional ClamAV daemon `clamd` or signature/heuristic check) is wired into the upload pipeline.
- **Recommended Solution:** Integrate a pluggable malware/heuristic scanner interface (built-in heuristic PDF/ZIP exploit signature checks + optional `CLAMAV_HOST`/`clamdscan` integration toggleable via `.env`) without breaking environments where ClamAV is not installed.

---

## 3. Files Requiring Modification / Creation

| File | Planned Action | Purpose |
| --- | --- | --- |
| `server/security.ts` *(new)* | Create | Rate limiter, security headers, CORS/Origin checks, magic-byte & ZIP-bomb validator, PDF active-payload inspector, HTML sanitizer, security logger |
| `server.ts` | Modify | Wire security middleware, strict Multer `fileFilter` + byte budgets, request timeouts, `Cache-Control: no-store`, workflow schema validation, safe error handler, safe sitemap host |
| `pdfToolsExtra.ts` | Modify | Subprocess `timeout`/`maxBuffer`, isolated `0700` temp dirs, page limits on `/to-jpg`/`/unlock`, random `ownerPassword`, ZIP-bomb checks on DOCX/XLSX/PPTX, linear HTML-to-PDF parser, PNG header verification on `/sign` |
| `frontend/index.html` | Modify | Add meta CSP baseline / referrer policy aligned with Express headers |
| `frontend/src/utils/fileHelpers.ts` | Modify | Client-side download filename sanitization & pre-upload signature/size checks |
| `frontend/src/pages/SitemapGenerator.tsx` | Modify | URL scheme validation (`http`/`https`) and XML escaping |
| `frontend/src/context/AuthContext.tsx` & `AuthModal.tsx` | Modify | Email verification prompt/send, password reset, stronger password policy, auth attempt cooldown |
| `frontend/src/firebase.ts` | Modify | Scrub PII (`email`) from error logs |
| `frontend/src/pages/PrivacyPolicy.tsx` & `Footer.tsx` & `App.tsx` | Modify | Complete Privacy Policy, Terms of Service, File Retention Policy, and Data Deletion Policy views/routes |
| `.gitignore` & `.env.example` | Modify / Create | Safe ignore rules + documented non-secret env template |
| `package.json` | Modify | Update safe dependency ranges (`bun audit` remediation) |
| `tests/security.test.mjs` *(new)* | Create | Automated security test suite (upload spoofing, ZIP bombs, malformed PDFs, path traversal, rate limits, headers, XSS/XML injection, command injection, auth/Firestore invariants) |
| **Mandatory Docs** | Create | `SECURITY_IMPLEMENTATION_REPORT.md`, `SECURITY_TEST_REPORT.md`, `DEPLOYMENT_SECURITY_GUIDE.md`, `INCIDENT_RESPONSE_PLAN.md` |

---

## 4. Phased Implementation Roadmap

1. **Phase 1 — Dependency Audit & Safe Upgrades:** Upgrade flagged packages safely (`firebase`, `pptxgenjs`, etc.) and verify existing tests pass.
2. **Phase 2 — Upload, Archive-Bomb & PDF Payload Validation (`server/security.ts`):** Implement file magic-byte checks, Multer `fileFilter`, ZIP-bomb size/ratio guards, PDF active-payload checks (`/JavaScript`, `/Launch`, etc.), and heuristic scanner hook.
3. **Phase 3 — Processing & API Hardening (`server.ts`, `pdfToolsExtra.ts`):** Add security headers (CSP, HSTS, `nosniff`, `no-store`), CORS/Origin enforcement, IP rate limiting, request & `gs` subprocess timeouts, sanitized error handling, and structured security logging.
4. **Phase 4 — Frontend, Auth & Privacy Hardening:** Harden AuthModal (password policy, reset, verification, throttling), scrub PII logs, sanitize download filenames & SitemapGenerator XML, and add complete Privacy / Terms / Retention / Deletion documentation.
5. **Phase 5 — Automated Security Testing & Reports:** Run `npm test`, `tests/security.test.mjs`, `npm run lint`, `npm run build`, and `npx eslint firestore.rules`; write `SECURITY_IMPLEMENTATION_REPORT.md`, `SECURITY_TEST_REPORT.md`, `DEPLOYMENT_SECURITY_GUIDE.md` (including Cloudflare WAF/TLS/Caching & Docker non-root setup), `INCIDENT_RESPONSE_PLAN.md`, and `.env.example`.
