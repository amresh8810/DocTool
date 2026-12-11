# DocuTools Security Incident Response Plan

**Scope**: DocuTools Web Application, PDF Processing API, Container Runtime, and Firebase Auth/Firestore.

---

## 1. Severity Classification

| Severity | Examples | Initial Response SLA |
| --- | --- | --- |
| **SEV-1 (Critical)** | Active RCE / Ghostscript sandbox escape, unauthorized data/file leakage across users, compromised server credentials, mass account compromise | **15 minutes** |
| **SEV-2 (High)** | Persistent DoS/resource exhaustion bypassing rate limits, bypass of upload/malicious-PDF validation, elevated `unexpected_error` spikes | **1 hour** |
| **SEV-3 (Medium)** | Brute-force spikes (`rate_limit_exceeded` / `unlock_failed`), suspicious automated scanning, non-critical XSS/UI bug | **4 hours** |
| **SEV-4 (Low)** | Minor misconfiguration warnings, upstream advisory requiring scheduled patch | **24 hours** |

---

## 2. Telemetry & Detection Triggers

Monitor structured JSON `security_event` logs (redacted of PII, tokens, and document content):
- **`unexpected_error` spikes**: Potential exploit attempt or corrupted parser crash.
- **`rate_limit_exceeded` / `unlock_failed` bursts**: Password brute-force or scraping attack.
- **`archive_bomb_blocked` / `invalid_file_upload` spikes**: Targeted payload fuzzing.
- **`concurrency_limit_hit` (`503`)**: Memory/CPU saturation on Ghostscript or PDF endpoints.
- **Residual `/tmp/docutools-*` files**: Unexpected process crash preventing `finally` cleanup.

---

## 3. Containment & Eradication Playbook

1. **Immediate Edge Mitigation (Cloudflare)**:
   - Enable Cloudflare **Under Attack Mode** if facing active L7 DDoS or automated exploit scanning.
   - Add temporary WAF IP/ASN block or Managed Challenge rule on targeted `/api/pdf/*` endpoints.
   - Temporarily tighten `RATE_LIMIT_HEAVY_PDF_MAX` and `MAX_CONCURRENT_HEAVY_JOBS` via runtime environment config.
2. **Isolate & Purge Temp Storage**:
   - Rotate affected container instances (immutable container redeployment clears any ephemeral `/tmp` artifacts and in-memory state immediately).
   - Verify no unauthorized outbound connections occurred from processing containers.
3. **Credential & Auth Containment (If Account/Firebase Issue)**:
   - Review Cloud Firestore rules (`firestore.rules`) and audit recent suspicious UIDs.
   - Revoke refresh tokens for compromised accounts via Firebase Admin SDK (`revokeRefreshTokens(uid)`).
   - Restrict or rotate browser API keys in Google Cloud Console if abuse is detected.
4. **Malicious Payload Patching**:
   - Add regression test reproducing the malformed PDF/ZIP/HTML vector in `tests/security.test.mjs`.
   - Patch validation in `server/security.ts` or upgrade Ghostscript/library dependencies before redeploying.

---

## 4. Recovery & Post-Incident Review

1. Run full verification suite (`npm test && npm run test:security && npm run build && npm run lint && npx eslint firestore.rules`).
2. Confirm clean container health (`/health`) and normal error/latency baseline for 24 hours.
3. Document root cause, affected endpoints, timeline, detection gaps, and permanent preventive controls within 72 hours.
4. If verified unauthorized access to user account emails or data occurred, notify affected users and comply with applicable breach notification regulations based on confirmed scope.
