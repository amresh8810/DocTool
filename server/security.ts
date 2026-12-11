import crypto from 'node:crypto'
import net from 'node:net'
import path from 'node:path'
import type { NextFunction, Request, RequestHandler, Response } from 'express'
import type multer from 'multer'

export const SECURITY_CONFIG = {
  maxFileSize: Math.max(1, Number(process.env.MAX_FILE_SIZE_MB) || 25) * 1024 * 1024,
  maxTotalUploadSize: Math.max(1, Number(process.env.MAX_TOTAL_UPLOAD_MB) || 50) * 1024 * 1024,
  maxFilesPerRequest: Math.max(1, Number(process.env.MAX_FILES_PER_REQUEST) || 20),
  maxPdfPages: Math.max(1, Number(process.env.MAX_PDF_PAGES) || 300),
  maxRenderPages: Math.max(1, Number(process.env.MAX_RENDER_PAGES) || 50),
  maxHtmlBytes: 512 * 1024,
  maxConcurrentHeavyJobs: Math.max(1, Number(process.env.MAX_CONCURRENT_HEAVY_JOBS) || 6),
  gsTimeoutMs: Math.max(2000, Number(process.env.GS_TIMEOUT_MS) || 20_000),
  requestTimeoutMs: Math.max(5000, Number(process.env.REQUEST_TIMEOUT_MS) || 45_000),
  rateLimitWindowMs: Math.max(5000, Number(process.env.RATE_LIMIT_WINDOW_MS) || 60_000),
  rateLimitGeneralMax: Math.max(10, Number(process.env.RATE_LIMIT_GENERAL_MAX) || 180),
  rateLimitHeavyPdfMax: Math.max(5, Number(process.env.RATE_LIMIT_HEAVY_PDF_MAX) || 60),
  rateLimitUnlockMax: Math.max(3, Number(process.env.RATE_LIMIT_AUTH_UNLOCK_MAX) || 15),
  trustProxyHops: Math.max(0, Number(process.env.TRUST_PROXY_HOPS ?? 1)),
  clamavHost: (process.env.CLAMAV_HOST || '').trim(),
  clamavPort: Number(process.env.CLAMAV_PORT) || 3310,
  tempRetentionMaxSeconds: Math.max(60, Number(process.env.TEMP_RETENTION_MAX_SECONDS) || 3600),
  allowedOrigins: Array.from(
    new Set([
      'https://simplpdf.com',
      'https://www.simplpdf.com',
      ...(process.env.ALLOWED_ORIGINS || '')
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean),
    ]),
  ),
  appUrl: (process.env.APP_URL || '').trim(),
}

export type SecuritySeverity = 'info' | 'warn' | 'high'

export interface SecurityEvent {
  event: string
  severity: SecuritySeverity
  ip?: string
  method?: string
  path?: string
  status?: number
  detail?: string
  meta?: Record<string, string | number | boolean>
}

export function getClientIp(req: Request): string {
  const cfIp = req.headers['cf-connecting-ip']
  if (typeof cfIp === 'string' && cfIp.trim()) {
    return cfIp.trim().slice(0, 64)
  }
  return (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64)
}

export function logSecurityEvent(ev: SecurityEvent) {
  // Never log passwords, auth tokens, cookies, PII emails, or PDF document contents
  const payload = {
    ts: new Date().toISOString(),
    type: 'security_event',
    severity: ev.severity,
    event: ev.event,
    ip: ev.ip || 'unknown',
    method: ev.method,
    path: ev.path,
    status: ev.status,
    detail: ev.detail ? ev.detail.slice(0, 240) : undefined,
    meta: ev.meta,
  }
  const line = JSON.stringify(payload)
  if (ev.severity === 'high') {
    console.error(line)
  } else if (ev.severity === 'warn') {
    console.warn(line)
  } else {
    console.info(line)
  }
}

function stripControlChars(input: string, replaceWith = ''): string {
  let out = ''
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i)
    if (code < 0x20 || code === 0x7f) {
      out += replaceWith
    } else {
      out += input[i]
    }
  }
  return out
}

export function sanitizeOutputFilename(name: string | undefined, fallback = 'document'): string {
  const base = stripControlChars(path.basename(String(name || fallback)))
  let cleaned = base.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/^\.+/, '')
  if (cleaned.toLowerCase().endsWith('.pdf')) {
    cleaned = cleaned.slice(0, -4)
  }
  cleaned = cleaned.replace(/^\.+/, '').slice(0, 80)
  return cleaned || fallback
}

export function buildContentDisposition(filename: string): string {
  const safeName = stripControlChars(path.basename(filename), '_')
    .replace(/["\\;]/g, '_')
    .replace(/^\.+/, '')
    .slice(0, 100)
  return `attachment; filename="${safeName || 'document.pdf'}"`
}

export function securityHeadersMiddleware(isProd: boolean): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('X-Frame-Options', 'SAMEORIGIN')
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()')
    res.setHeader('X-DNS-Prefetch-Control', 'off')
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none')
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups')

    const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https'
    if (isProd || isHttps) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
    }

    const scriptSrc = isProd
      ? "script-src 'self' https://apis.google.com"
      : "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com"

    const csp = [
      "default-src 'self'",
      scriptSrc,
      "worker-src 'self' blob:",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' data: blob: https://*.googleusercontent.com https://lh3.googleusercontent.com",
      "connect-src 'self' blob: https://*.googleapis.com https://*.firebaseio.com https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com",
      "frame-src 'self' https://*.firebaseapp.com https://accounts.google.com",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'self'",
    ].join('; ')

    res.setHeader('Content-Security-Policy', csp)

    if (req.path.startsWith('/api/')) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private')
      res.setHeader('Pragma', 'no-cache')
      res.setHeader('Expires', '0')
    }

    next()
  }
}

export function apiOriginCheckMiddleware(): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.path.startsWith('/api/')) {
      next()
      return
    }

    const originHeader = req.headers.origin
    if (!originHeader) {
      // Same-origin CLI/direct requests (no browser Origin header) proceed; browser cross-site calls always send Origin
      next()
      return
    }

    let originNormalized = ''
    let originHost = ''
    try {
      const parsed = new URL(originHeader)
      originNormalized = parsed.origin.toLowerCase()
      originHost = parsed.host.toLowerCase()
    } catch {
      logSecurityEvent({
        event: 'origin_rejected',
        severity: 'warn',
        ip: getClientIp(req),
        method: req.method,
        path: req.path,
        status: 403,
        detail: 'Malformed Origin header',
      })
      res.status(403).json({ detail: 'Invalid request origin.' })
      return
    }

    const forwardedHost = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim().toLowerCase()
    const directHost = String(req.headers.host || '').trim().toLowerCase()

    const isSameHost =
      (forwardedHost && originHost === forwardedHost) || (directHost && originHost === directHost)
    const isExplicitlyAllowed =
      SECURITY_CONFIG.allowedOrigins.length > 0 &&
      SECURITY_CONFIG.allowedOrigins.includes(originNormalized)

    if (!isSameHost && !isExplicitlyAllowed) {
      logSecurityEvent({
        event: 'origin_rejected',
        severity: 'warn',
        ip: getClientIp(req),
        method: req.method,
        path: req.path,
        status: 403,
        detail: `Blocked cross-origin request from ${originHost}`,
      })
      res.status(403).json({ detail: 'Cross-origin requests are not allowed.' })
      return
    }

    res.setHeader('Access-Control-Allow-Origin', originNormalized)
    res.setHeader('Vary', 'Origin')
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')

    if (req.method === 'OPTIONS') {
      res.status(204).end()
      return
    }

    next()
  }
}

interface RateBucket {
  timestamps: number[]
}

export function createRateLimiter(options: {
  name: string
  windowMs: number
  maxRequests: number
}): RequestHandler {
  const buckets = new Map<string, RateBucket>()

  // Periodic stale bucket cleanup so memory stays bounded
  const cleanupTimer = setInterval(() => {
    const cutoff = Date.now() - options.windowMs
    for (const [key, bucket] of buckets.entries()) {
      bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff)
      if (bucket.timestamps.length === 0) {
        buckets.delete(key)
      }
    }
  }, Math.max(30_000, options.windowMs))
  cleanupTimer.unref()

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now()
    const cutoff = now - options.windowMs
    const ip = getClientIp(req)
    let bucket = buckets.get(ip)
    if (!bucket) {
      bucket = { timestamps: [] }
      buckets.set(ip, bucket)
    }

    bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff)
    if (bucket.timestamps.length >= options.maxRequests) {
      const oldest = bucket.timestamps[0] ?? now
      const retryAfterSec = Math.max(1, Math.ceil((oldest + options.windowMs - now) / 1000))
      res.setHeader('Retry-After', String(retryAfterSec))
      res.setHeader('RateLimit-Limit', String(options.maxRequests))
      res.setHeader('RateLimit-Remaining', '0')

      logSecurityEvent({
        event: 'rate_limit_exceeded',
        severity: 'warn',
        ip,
        method: req.method,
        path: req.path,
        status: 429,
        meta: { limiter: options.name, limit: options.maxRequests },
      })

      res.status(429).json({
        detail: `Too many requests. Please wait ${retryAfterSec} seconds and try again.`,
      })
      return
    }

    bucket.timestamps.push(now)
    const remaining = Math.max(0, options.maxRequests - bucket.timestamps.length)
    res.setHeader('RateLimit-Limit', String(options.maxRequests))
    res.setHeader('RateLimit-Remaining', String(remaining))
    next()
  }
}

let activeHeavyJobs = 0

export function heavyConcurrencyGuard(): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    if (activeHeavyJobs >= SECURITY_CONFIG.maxConcurrentHeavyJobs) {
      logSecurityEvent({
        event: 'concurrency_limit_hit',
        severity: 'warn',
        ip: getClientIp(req),
        method: req.method,
        path: req.path,
        status: 503,
        meta: { activeHeavyJobs },
      })
      res.setHeader('Retry-After', '5')
      res.status(503).json({
        detail: 'Server is currently busy processing other documents. Please retry shortly.',
      })
      return
    }

    activeHeavyJobs += 1
    let released = false
    const release = () => {
      if (!released) {
        released = true
        activeHeavyJobs = Math.max(0, activeHeavyJobs - 1)
      }
    }
    res.on('finish', release)
    res.on('close', release)
    next()
  }
}

export class UploadFilterError extends Error {
  status = 400
  constructor(message: string) {
    super(message)
    this.name = 'UploadFilterError'
  }
}

export function createUploadFileFilter(
  allowedExtensions: string[],
  allowedMimes: string[],
): NonNullable<multer.Options['fileFilter']> {
  const extSet = new Set(allowedExtensions.map((e) => e.toLowerCase()))
  const mimeSet = new Set(allowedMimes.map((m) => m.toLowerCase()))

  return (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase()
    const mime = (file.mimetype || '').toLowerCase()

    const extOk = ext ? extSet.has(ext) : false
    const mimeOk = mime ? mimeSet.has(mime) || mime === 'application/octet-stream' : true

    if (!extOk || !mimeOk) {
      cb(new UploadFilterError(`Unsupported file type "${path.basename(file.originalname || 'file')}".`))
      return
    }
    cb(null, true)
  }
}

export function isZipSignature(buf: Buffer): boolean {
  return (
    buf.length >= 4 &&
    buf[0] === 0x50 &&
    buf[1] === 0x4b &&
    ((buf[2] === 0x03 && buf[3] === 0x04) || (buf[2] === 0x05 && buf[3] === 0x06))
  )
}

export function isJpegSignature(buf: Buffer): boolean {
  return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff
}

export function isPngSignature(buf: Buffer): boolean {
  return (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  )
}

export function inspectPdfSecurity(buf: Buffer): { ok: true } | { ok: false; reason: string } {
  if (buf.length < 8 || buf.subarray(0, 5).toString('latin1') !== '%PDF-') {
    return { ok: false, reason: 'Invalid PDF signature.' }
  }

  // Reject executable masquerading or non-PDF leading header garbage
  const headerLine = buf.subarray(0, 16).toString('latin1')
  if (!/^%PDF-[12]\.\d/.test(headerLine)) {
    return { ok: false, reason: 'Unsupported or malformed PDF header version.' }
  }

  // Verify PDF trailer %%EOF exists near file tail
  const tailView = buf.subarray(Math.max(0, buf.length - 4096)).toString('latin1')
  if (!tailView.includes('%%EOF')) {
    return { ok: false, reason: 'Malformed or truncated PDF file (missing EOF marker).' }
  }

  const rawView = buf.toString('latin1')
  // Decode PDF #XX name hex escapes (e.g. /J#61vaScript -> /JavaScript)
  const textView = rawView.replace(/#([0-9a-fA-F]{2})/g, (_m, hex: string) =>
    String.fromCharCode(parseInt(hex, 16)),
  )

  // Block active exploit action triggers (/Launch, /JavaScript, /RichMedia, /SubmitForm)
  const dangerousActionPattern =
    /\/(?:Launch|JavaScript|RichMedia|SubmitForm|ImportData)\b|\/JS\s*(?:\(|<|\[|\d+\s+\d+\s+R)/
  if (dangerousActionPattern.test(textView)) {
    return {
      ok: false,
      reason: 'PDF contains active scripts or launch actions that are blocked for security.',
    }
  }

  // Guard against object-count DoS bombs
  let objCount = 0
  let searchPos = 0
  while ((searchPos = rawView.indexOf('endobj', searchPos)) !== -1) {
    objCount += 1
    if (objCount > 150_000) {
      return { ok: false, reason: 'PDF structure exceeds maximum safe object count.' }
    }
    searchPos += 6
  }

  return { ok: true }
}

/**
 * Parses ZIP End of Central Directory & Central Directory headers WITHOUT decompressing any entry,
 * preventing archive/ZIP bombs and Zip Slip path-traversal entries before calling JSZip/ExcelJS.
 */
export function inspectZipArchiveSafety(
  buf: Buffer,
  options?: { maxEntries?: number; maxUncompressedBytes?: number; maxSingleEntryBytes?: number },
): { ok: true; entryCount: number; totalUncompressed: number } | { ok: false; reason: string } {
  if (!isZipSignature(buf)) {
    return { ok: false, reason: 'Invalid Office/ZIP file signature.' }
  }

  const maxEntries = options?.maxEntries ?? 450
  const maxTotal = options?.maxUncompressedBytes ?? 60 * 1024 * 1024 // 60 MB
  const maxSingle = options?.maxSingleEntryBytes ?? 25 * 1024 * 1024 // 25 MB

  // Locate End of Central Directory record (PK\x05\x06) searching backwards up to 65KB + 22 bytes
  const minOffset = Math.max(0, buf.length - 65557)
  let eocdOffset = -1
  for (let i = buf.length - 22; i >= minOffset; i--) {
    if (buf[i] === 0x50 && buf[i + 1] === 0x4b && buf[i + 2] === 0x05 && buf[i + 3] === 0x06) {
      eocdOffset = i
      break
    }
  }
  if (eocdOffset === -1) {
    return { ok: false, reason: 'Malformed ZIP archive (missing central directory).' }
  }

  const totalEntries = buf.readUInt16LE(eocdOffset + 10)
  const cdSize = buf.readUInt32LE(eocdOffset + 12)
  const cdOffset = buf.readUInt32LE(eocdOffset + 16)

  if (totalEntries > maxEntries) {
    return { ok: false, reason: `Archive contains too many entries (${totalEntries} > ${maxEntries}).` }
  }
  if (cdOffset + cdSize > eocdOffset + 4) {
    return { ok: false, reason: 'Corrupted ZIP archive offsets.' }
  }

  let cursor = cdOffset
  let seen = 0
  let totalUncompressed = 0

  while (cursor + 46 <= eocdOffset && seen < totalEntries) {
    if (
      buf[cursor] !== 0x50 ||
      buf[cursor + 1] !== 0x4b ||
      buf[cursor + 2] !== 0x01 ||
      buf[cursor + 3] !== 0x02
    ) {
      return { ok: false, reason: 'Invalid ZIP central directory entry.' }
    }

    const compressedSize = buf.readUInt32LE(cursor + 20)
    const uncompressedSize = buf.readUInt32LE(cursor + 24)
    const nameLen = buf.readUInt16LE(cursor + 28)
    const extraLen = buf.readUInt16LE(cursor + 30)
    const commentLen = buf.readUInt16LE(cursor + 32)
    const externalAttrs = buf.readUInt32LE(cursor + 38)

    if (cursor + 46 + nameLen > eocdOffset) {
      return { ok: false, reason: 'Truncated ZIP entry metadata.' }
    }

    const entryName = buf.subarray(cursor + 46, cursor + 46 + nameLen).toString('utf8')
    // Block Zip Slip traversal & symlinks
    if (
      entryName.includes('..') ||
      entryName.startsWith('/') ||
      entryName.startsWith('\\') ||
      entryName.includes('\0')
    ) {
      return { ok: false, reason: 'Unsafe path traversal entry detected in archive.' }
    }
    const unixMode = (externalAttrs >>> 16) & 0o170000
    if (unixMode === 0o120000) {
      return { ok: false, reason: 'Symbolic links are not permitted in uploaded archives.' }
    }

    if (uncompressedSize > maxSingle) {
      return { ok: false, reason: 'Archive entry exceeds maximum safe uncompressed size.' }
    }
    if (uncompressedSize > 1024 * 1024 && compressedSize > 0 && uncompressedSize / compressedSize > 120) {
      return { ok: false, reason: 'Suspicious archive compression ratio detected (zip bomb blocked).' }
    }

    totalUncompressed += uncompressedSize
    if (totalUncompressed > maxTotal) {
      return { ok: false, reason: 'Archive exceeds total uncompressed size budget.' }
    }

    cursor += 46 + nameLen + extraLen + commentLen
    seen += 1
  }

  return { ok: true, entryCount: seen, totalUncompressed }
}

async function scanWithClamd(buf: Buffer, host: string, port: number): Promise<{ clean: boolean; reason?: string }> {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host, port })
    let resolved = false
    const done = (res: { clean: boolean; reason?: string }) => {
      if (!resolved) {
        resolved = true
        socket.destroy()
        resolve(res)
      }
    }

    socket.setTimeout(5000, () => done({ clean: true })) // Fail-open only on scanner timeout; log separately if needed
    socket.on('error', () => done({ clean: true }))

    let responseData = ''
    socket.on('data', (chunk) => {
      responseData += chunk.toString('utf8')
      if (responseData.includes('\0') || responseData.includes('\n')) {
        if (responseData.includes('FOUND')) {
          done({ clean: false, reason: 'Malware detected by antivirus engine.' })
        } else {
          done({ clean: true })
        }
      }
    })

    socket.on('connect', () => {
      socket.write('zINSTREAM\0')
      const chunkSize = 64 * 1024
      for (let offset = 0; offset < buf.length; offset += chunkSize) {
        const slice = buf.subarray(offset, Math.min(buf.length, offset + chunkSize))
        const lenBuf = Buffer.alloc(4)
        lenBuf.writeUInt32BE(slice.length, 0)
        socket.write(lenBuf)
        socket.write(slice)
      }
      const zeroBuf = Buffer.alloc(4, 0)
      socket.write(zeroBuf)
    })
  })
}

export async function scanUploadedBuffer(buf: Buffer): Promise<{ clean: true } | { clean: false; reason: string }> {
  // Heuristic executable/script payload check (PE/MZ, ELF, Mach-O, shell script)
  if (
    (buf.length >= 2 && buf[0] === 0x4d && buf[1] === 0x5a) || // MZ (Windows PE/EXE/DLL)
    (buf.length >= 4 && buf[0] === 0x7f && buf[1] === 0x45 && buf[2] === 0x4c && buf[3] === 0x46) || // ELF
    (buf.length >= 4 && buf[0] === 0xfe && buf[1] === 0xed && buf[2] === 0xfa && (buf[3] === 0xce || buf[3] === 0xcf)) || // Mach-O
    buf.subarray(0, 3).toString('latin1') === '#!/'
  ) {
    return { clean: false, reason: 'Executable binary or script payloads are not allowed.' }
  }

  if (SECURITY_CONFIG.clamavHost) {
    const res = await scanWithClamd(buf, SECURITY_CONFIG.clamavHost, SECURITY_CONFIG.clamavPort)
    if (!res.clean) {
      return { clean: false, reason: res.reason || 'Malware scan failed.' }
    }
  }

  return { clean: true }
}

/**
 * Linear O(N) HTML block parser without catastrophic regex backtracking (ReDoS safe).
 */
export function extractHtmlBlocksLinear(
  rawHtml: string,
  decodeEntities: (input: string) => string,
): Array<{ text: string; heading?: boolean }> {
  const lower = rawHtml.toLowerCase()
  const blocks: Array<{ text: string; heading?: boolean }> = []
  let i = 0
  let currentText = ''
  let currentIsHeading = false
  let currentIsListItem = false
  let skipTagEnd = ''

  const flushBlock = () => {
    const cleaned = decodeEntities(currentText.replace(/\s+/g, ' ').trim())
    if (cleaned) {
      blocks.push({
        text: currentIsListItem ? `* ${cleaned}` : cleaned,
        heading: currentIsHeading,
      })
    }
    currentText = ''
    currentIsHeading = false
    currentIsListItem = false
  }

  while (i < rawHtml.length) {
    if (skipTagEnd) {
      const closeIdx = lower.indexOf(skipTagEnd, i)
      if (closeIdx === -1) break
      i = closeIdx + skipTagEnd.length
      skipTagEnd = ''
      continue
    }

    const ch = rawHtml[i]
    if (ch === '<') {
      const closeBracket = rawHtml.indexOf('>', i + 1)
      if (closeBracket === -1) break
      const tagBody = lower.slice(i + 1, closeBracket).trim()
      const tagName = tagBody.split(/[\s/]/, 1)[0] || ''

      if (tagName === 'script' || tagName === 'style' || tagName === 'noscript') {
        skipTagEnd = `</${tagName}>`
      } else if (tagName === 'br') {
        currentText += ' '
      } else if (/^h[1-6]$/.test(tagName)) {
        flushBlock()
        currentIsHeading = true
      } else if (tagName === 'li') {
        flushBlock()
        currentIsListItem = true
      } else if (['p', 'div', 'blockquote', 'section', 'article', 'tr'].includes(tagName)) {
        flushBlock()
      } else if (tagBody.startsWith('/')) {
        const closingName = tagBody.slice(1).split(/\s/, 1)[0] || ''
        if (/^(\/?h[1-6]|p|div|li|blockquote|section|article|tr)$/.test(closingName)) {
          flushBlock()
        }
      }
      i = closeBracket + 1
      continue
    }

    currentText += ch
    i += 1
  }

  flushBlock()
  return blocks
}

export function generateRandomCryptoPassword(): string {
  return crypto.randomBytes(24).toString('hex')
}

export function sanitizeSitemapBaseUrl(req: Request): string {
  if (SECURITY_CONFIG.appUrl) {
    try {
      const parsed = new URL(SECURITY_CONFIG.appUrl)
      return parsed.origin
    } catch {
      // Fallback to host header validation
    }
  }
  const forwardedHost =
    SECURITY_CONFIG.trustProxyHops > 0
      ? String(req.headers['x-forwarded-host'] || '').split(',')[0].trim()
      : ''
  const rawHost = String(forwardedHost || req.get('host') || 'simplpdf.com').trim()
  const safeHost = /^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(rawHost) ? rawHost : 'simplpdf.com'
  const proto = req.protocol === 'https' || req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http'
  return `${proto}://${safeHost}`
}

export function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}
