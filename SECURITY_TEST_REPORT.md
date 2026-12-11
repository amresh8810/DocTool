# DocuTools Security & Regression Test Report

**Test Date**: December 2026  
**Target Environment**: Local Node.js 22 Express + Vite server (`http://127.0.0.1:3000`)

---

## 1. Test Execution Summary

| Suite / Check | Command | Passed | Failed | Result |
| --- | --- | --- | --- | --- |
| Functional PDF API Regression Suite | `npm test` (`tests/api.test.mjs`) | 11 | 0 | **PASS** |
| Automated Security Test Suite | `npm run test:security` (`tests/security.test.mjs`) | 11 | 0 | **PASS** |
| TypeScript + Frontend Production Build | `npm run build` / `compile_applet` | — | 0 | **PASS** |
| Application Code Linting | `npm run lint` (`oxlint`) | 40 files | 0 warnings / 0 errors | **PASS** |
| Firestore Security Rules Validation | `npx eslint firestore.rules` | 1 file | 0 warnings / 0 errors | **PASS** |
| Dependency Vulnerability Audit | `bun audit` | — | 5 upstream transitive (`3 high, 2 moderate`) | **REVIEWED** |

---

## 2. Automated Security Tests (`tests/security.test.mjs`) — 11/11 Passed

1. **Security HTTP Headers & No-Cache API Policy**: Verified `X-Powered-By` removal, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, `Cross-Origin-Opener-Policy: same-origin-allow-popups`, `Content-Security-Policy` (`default-src 'self'`, `object-src 'none'`), and `Cache-Control: no-store` on `/api/sitemap.xml`.
2. **CORS / Cross-Origin Enforcement**: Verified untrusted `Origin: https://attacker.example.com` and malformed `Origin` headers receive HTTP `403`, while matching same-host origin receives `200`.
3. **Fake Extensions, Spoofed MIMEs & Disguised Executables**: Verified PE/MZ binary, ELF binary, Unix shebang script (`#!/bin/sh`), HTML script payload, wrong `.exe` extension, and corrupted truncated `%PDF-1.7` file all return sanitized HTTP `400` without stack traces or internal paths.
4. **Malicious PDF Payload Blocking (Raw & Compressed `/ObjStm`)**: Verified `/JavaScript`, hex-obfuscated `/J#61vaScript`, `/Launch`, `/RichMedia`, and an `/OpenAction << /S /JavaScript >>` embedded inside a `FlateDecode` compressed `/ObjStm` stream are all rejected with HTTP `400`.
5. **ZIP Bomb & Zip Slip Traversal Pre-Decompression Blocking**: Verified crafted `.docx` archives containing `../../../etc/passwd` traversal entries, `> 120:1` compression-ratio zip bombs (`24 MB` claimed uncompressed from 5 bytes), and non-DOCX ZIPs are rejected with HTTP `400` before `JSZip` inflates entries.
6. **Oversized Upload Enforcement (`> 25 MB`)**: Verified uploading a `26 MB` PDF triggers HTTP `413` with a sanitized JSON error (`Individual file exceeds 25 MB.`).
7. **HTML-to-PDF Size Cap & ReDoS Protection**: Verified `600 KB` HTML input returns HTTP `413` (`> 512 KB` limit) and deeply nested unclosed tags (`4000x <div>...</span>`) complete linearly in ~49 ms without regex backtracking hangs.
8. **Path Traversal Filenames & Host Header Injection**: Verified `../../../../etc/passwd";evil.pdf` is sanitized in `Content-Disposition` and malicious `Host: evil.com<script>alert(1)</script>` cannot inject tags into `/api/sitemap.xml`.
9. **Signature PNG Verification & Workflow Schema Limits**: Verified `<svg onload=...>` spoofed as a base64 PNG data URL on `/api/pdf/sign` returns HTTP `400`, and workflows exceeding `6` steps return HTTP `400`.
10. **Ghostscript Temp Directory Cleanup & Policy Routes**: Verified `/tmp` contains zero leftover `docutools-*` temp directories immediately after `/api/pdf/protect` completes, and `/privacy`, `/terms`, `/retention` return HTTP `200`.
11. **Rate-Limit Enforcement (`429` + `Retry-After`)**: Verified exceeding 15 requests/minute to `/api/pdf/unlock` returns HTTP `429`, `RateLimit-Remaining: 0`, and `Retry-After >= 1`.

---

## 3. Functional Regression Verification (`tests/api.test.mjs`) — 11/11 Passed

- All 29 SPA frontend routes + `/health`, `/api/sitemap.xml`, `/llms.txt`, `/robots.txt`, `/BingSiteAuth.xml` respond `200`.
- Verified end-to-end correctness of: Merge PDF, Split PDF (ranges, extract, bounds validation), Compress PDF (fast/balanced/maximum + integrity verification), PDF to Word (`.docx` XML content + blank PDF check), PDF to Excel (`.xlsx`), Multi-step Workflows, Rotate/Watermark/Edit/Sign PDF, JPG-to-PDF & PDF-to-JPG round-trip, Protect & Unlock PDF round-trip, PDF-to-PPT, PPT-to-PDF, Word-to-PDF, Excel-to-PDF, HTML-to-PDF, and Summarize PDF.

---

## 4. Dependency Audit (`bun audit`) Results

Upgrading `firebase` to `13.5.0` resolved the `@grpc/grpc-js` advisories. Remaining 5 upstream transitive advisories exist exclusively inside `exceljs@4.4.0` and `pptxgenjs@4.0.1` (`unzipper <=0.12.3`, `glob <=14.0.5`, `uuid <11.1.1`, `image-size 1.2.1`). Because DocuTools does not decompress user-supplied images with `image-size` (only writes outbound slides via `pptxgenjs`) and validates `.xlsx` ZIP Central Directories via `inspectZipArchiveSafety` before `ExcelJS` loads them, practical exposure is mitigated until upstream libraries release updated major dependencies.

---

## 5. Verification Scope Note

Automated tests verify application-level safeguards against the Node/Express runtime on localhost. External edge controls (Cloudflare WAF, DDoS mitigation, SSL/TLS termination), Firebase Auth production console throttling, and optional ClamAV sidecar scanning must be validated in staging/production after deployment per `DEPLOYMENT_SECURITY_GUIDE.md`.
