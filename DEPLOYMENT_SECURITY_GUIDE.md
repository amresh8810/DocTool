# DocuTools Production Deployment & Cloudflare Security Guide

This guide covers securing **DocuTools** for production hosting across container infrastructure, **Cloudflare**, and **Firebase**.

---

## 1. Architecture Fit: Why Heavy PDF Processing Belongs on Container Compute (Not Cloudflare Workers)

DocuTools runs **Node.js native modules (`pdf-lib`, `pdfjs-dist`, `exceljs`, `docx`, `pptxgenjs`)** and **Ghostscript (`gs`)** CLI subprocesses for `/api/pdf/to-jpg`, `/api/pdf/protect`, and `/api/pdf/unlock`.

- **Cloudflare Workers / Pages Limits**: Workers execute in V8 isolates with no native Linux binaries (`gs`), strict CPU execution time limits, and 128 MB isolate RAM caps. They cannot run Ghostscript or process large 25–50 MB multi-file PDF merges/renders.
- **Recommended Production Topology**:
  - **Option A (Recommended)**: Deploy this full-stack Node.js container on **Cloud Run / Fly.io / Railway / Render / VPS**, and place **Cloudflare** in front as the proxied DNS, SSL/TLS, WAF, Bot, and DDoS edge layer.
  - **Option B (Split Hosting)**: Serve static `frontend/dist` on **Cloudflare Pages** and point `/api/*` + `ALLOWED_ORIGINS` to the containerized Node.js PDF engine.

---

## 2. Non-Root Production Container (`Dockerfile` Blueprint)

Always run the Node.js and Ghostscript workload as a non-root user on a patched base image with **Ghostscript >= 10.04.0** (the current dev container runs Ghostscript `9.55.0`, which MUST be upgraded before production exposure):

```dockerfile
FROM node:22-bookworm-slim AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-bookworm-slim
# Install latest Debian security patches and Ghostscript
RUN apt-get update \
  && apt-get install -y --no-install-recommends ghostscript ca-certificates \
  && rm -rf /var/lib/apt/lists/* \
  && groupadd -r docutools && useradd -r -g docutools -m docutools

WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder --chown=docutools:docutools /app/node_modules ./node_modules
COPY --from=builder --chown=docutools:docutools /app/frontend/dist ./frontend/dist
COPY --from=builder --chown=docutools:docutools /app/server.ts ./server.ts
COPY --from=builder --chown=docutools:docutools /app/pdfToolsExtra.ts ./pdfToolsExtra.ts
COPY --from=builder --chown=docutools:docutools /app/server ./server
COPY --from=builder --chown=docutools:docutools /app/package.json ./package.json

USER docutools
EXPOSE 3000
CMD ["node", "server.ts"]
```

- Set container memory limit (`1 GB – 2 GB`), CPU quota, `--read-only` root filesystem with a small writable `tmpfs` mount on `/tmp` (`size=256M,noexec,nosuid,nodev`), and `cap_drop=ALL`.
- Never mount `.env` files with credentials into source repositories; inject secrets via platform secret managers or runtime environment variables.

---

## 3. Environment Configuration Checklist

Configure production environment variables based on `.env.example`:

- `NODE_ENV=production` (enables strict production CSP without `'unsafe-eval'`, static `frontend/dist` serving, and HSTS).
- `APP_URL=https://simplpdf.com` (prevents `Host` header tampering in `/api/sitemap.xml`).
- `ALLOWED_ORIGINS=https://simplpdf.com` (restricts CORS / cross-origin API calls).
- `TRUST_PROXY_HOPS=2` (Cloudflare + upstream load balancer/Cloud Run proxy hops) or `1` (Cloudflare directly to origin).
- `MAX_FILE_SIZE_MB=25`, `MAX_TOTAL_UPLOAD_MB=50`, `MAX_CONCURRENT_HEAVY_JOBS=6`, `GS_TIMEOUT_MS=20000`, `REQUEST_TIMEOUT_MS=45000`.
- Optional Malware Scanner: deploy a private `clamd` sidecar container and set `CLAMAV_HOST=127.0.0.1`, `CLAMAV_PORT=3310`.

---

## 4. Cloudflare Security Configuration Checklist

1. **SSL/TLS & HTTPS Enforcement**:
   - Encryption mode: **Full (strict)** with an origin TLS certificate (or Cloudflare Origin CA cert).
   - Enable **Always Use HTTPS**, **Automatic HTTPS Rewrites**, **Minimum TLS Version = TLS 1.2** (prefer TLS 1.3), and **HSTS** (`max-age=31536000; includeSubDomains`).
2. **WAF, DDoS & Bot Protection**:
   - Enable **Cloudflare Managed Ruleset** and **OWASP Core Ruleset**.
   - Enable **Bot Fight Mode** / Super Bot Fight Mode on `/api/pdf/*` endpoints.
   - Set **Cloudflare Rate Limiting Rules**:
     - `POST /api/pdf/unlock`: max `10` requests per minute per IP (Mitigate PDF password brute-forcing).
     - `POST /api/pdf/*`: max `30` requests per minute per IP (`Block` or `Managed Challenge`).
   - Enforce maximum request body size at Cloudflare edge (`<= 100 MB` free/pro upload cap aligns with our `50 MB` app cap).
3. **Caching Rules (CRITICAL — Prevent Document Data Leakage)**:
   - Create a **Cache Rule** matching `http.request.uri.path starts_with "/api/"` or `"/health"` -> **Bypass Cache**.
   - Never cache private API responses or processed PDF downloads at the CDN edge (`server/security.ts` also emits `Cache-Control: no-store, private`).
   - Cache static Vite hashed assets (`/assets/*`) aggressively with **Respect Existing Headers** or Edge Cache TTL.
4. **DNS Security**:
   - Enable **DNSSEC** at registrar + Cloudflare DNS.
   - Lock origin IP via Authenticated Origin Pulls (mTLS) or firewall allowlist limited to Cloudflare IPv4/IPv6 ranges so attackers cannot bypass Cloudflare WAF directly.

---

## 5. Firebase & Auth Production Configuration

1. In **Firebase Console -> Authentication -> Settings -> Authorized Domains**, keep ONLY your verified production domain(s) and remove temporary preview domains once launched.
2. Confirm **Email Enumeration Protection** is enabled in Firebase Auth settings.
3. Deploy Firestore rules after any rules update: `firebase deploy --only firestore:rules` (verify `npx eslint firestore.rules` returns 0 errors).
4. Remember: `firebase-applet-config.json` contains public Firebase Web SDK identifiers (API key restricted by HTTP referrer & Firebase security rules) — restrict that browser key in **Google Cloud Console -> Credentials** by HTTP Referer (`https://simplpdf.com/*`) and limit its enabled APIs strictly to Identity Toolkit, Token Service, and Cloud Firestore.
