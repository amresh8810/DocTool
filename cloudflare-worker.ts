interface AssetsFetcher {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>
}

interface WorkerEnv {
  ASSETS: AssetsFetcher
  BACKEND_URL?: string
}

const API_OR_META_PREFIXES = ['/api/', '/health', '/sitemap.xml']

const SITEMAP_ROUTES = [
  '/',
  '/merge',
  '/split',
  '/compress',
  '/to-word',
  '/to-excel',
  '/workflows',
  '/keyword-research',
  '/sitemap-generator',
  '/rotate',
  '/watermark',
  '/jpg-to-pdf',
  '/to-jpg',
  '/protect',
  '/unlock',
  '/to-ppt',
  '/word-to-pdf',
  '/excel-to-pdf',
  '/ppt-to-pdf',
  '/html-to-pdf',
  '/edit',
  '/sign',
  '/summarize',
  '/privacy',
  '/terms',
  '/retention',
  '/mobile',
]

const BASE_CSP = [
  "default-src 'self'",
  "script-src 'self' https://apis.google.com",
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

function applyEdgeSecurityHeaders(headers: Headers, isApiOrDynamic: boolean) {
  headers.set('X-Content-Type-Options', 'nosniff')
  headers.set('X-Frame-Options', 'SAMEORIGIN')
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()')
  headers.set('Cross-Origin-Opener-Policy', 'same-origin-allow-popups')
  headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
  headers.set('Content-Security-Policy', BASE_CSP)

  if (isApiOrDynamic) {
    headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private')
    headers.set('Pragma', 'no-cache')
  }
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function resolveCanonicalOrigin(url: URL): string {
  const host = url.hostname.toLowerCase()
  if (host === 'simplpdf.com' || host === 'www.simplpdf.com') {
    return 'https://simplpdf.com'
  }
  return url.origin
}

function buildEdgeSitemapXml(origin: string): string {
  const safeOrigin = escapeXml(origin)
  const currentDate = new Date().toISOString().split('T')[0]

  let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`
  for (const route of SITEMAP_ROUTES) {
    const priority =
      route === '/'
        ? '1.0'
        : route.includes('merge') || route.includes('compress') || route.includes('to-word')
          ? '0.9'
          : '0.8'
    xml += `  <url>\n    <loc>${safeOrigin}${route}</loc>\n    <lastmod>${currentDate}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>${priority}</priority>\n  </url>\n`
  }
  xml += `</urlset>`
  return xml
}

function parseBackendOrigin(rawUrl: string | undefined): string | null {
  const trimmed = (rawUrl || '').trim()
  if (!trimmed) return null
  try {
    const parsed = new URL(trimmed)
    if ((parsed.protocol !== 'https:' && parsed.protocol !== 'http:') || parsed.username || parsed.password) {
      return null
    }
    return parsed.origin
  } catch {
    return null
  }
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url)
    const isApiRoute = API_OR_META_PREFIXES.some(
      (prefix) => url.pathname === prefix || url.pathname.startsWith(prefix),
    )

    if (isApiRoute) {
      const backendOrigin = parseBackendOrigin(env.BACKEND_URL)

      if (!backendOrigin) {
       
if (!backendOrigin) {
  // GET /health
  if (url.pathname === '/health' && request.method === 'GET') {
    const headers = new Headers({
      'Content-Type': 'application/json; charset=utf-8',
    })
    applyEdgeSecurityHeaders(headers, true)

    return new Response(
      JSON.stringify({
        status: 'healthy',
        service: 'SimplPDF',
        mode: 'cloudflare-edge',
        domain: resolveCanonicalOrigin(url),
      }),
      { status: 200, headers },
    )
  }

  // GET /api/health
  if (url.pathname === '/api/health') {
    if (request.method !== 'GET') {
      const headers = new Headers({
        'Content-Type': 'application/json; charset=utf-8',
        Allow: 'GET',
      })
      applyEdgeSecurityHeaders(headers, true)

      return new Response(
        JSON.stringify({ detail: 'Method not allowed' }),
        { status: 405, headers },
      )
    }

    const headers = new Headers({
      'Content-Type': 'application/json; charset=utf-8',
    })
    applyEdgeSecurityHeaders(headers, true)

    return new Response(
      JSON.stringify({
        status: 'healthy',
        service: 'SimplPDF',
        mode: 'cloudflare-edge',
        domain: resolveCanonicalOrigin(url),
      }),
      { status: 200, headers },
    )
  }

  if (url.pathname === '/sitemap.xml' || url.pathname === '/api/sitemap.xml') {
    const headers = new Headers({
      'Content-Type': 'application/xml; charset=utf-8',
    })
    applyEdgeSecurityHeaders(headers, true)

    return new Response(
      buildEdgeSitemapXml(resolveCanonicalOrigin(url)),
      { status: 200, headers },
    )
  }

  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
  })
  applyEdgeSecurityHeaders(headers, true)

  return new Response(
    JSON.stringify({
      detail: 'Standalone Cloudflare mode active. PDF tools process locally in your browser.',
      mode: 'cloudflare-edge',
    }),
    { status: 501, headers },
  )
}


          const headers = new Headers({
            'Content-Type': 'application/json; charset=utf-8',
          })
          applyEdgeSecurityHeaders(headers, true)

          return new Response(
            JSON.stringify({
              status: 'healthy',
              service: 'SimplPDF',
              mode: 'cloudflare-edge',
              domain: resolveCanonicalOrigin(url),
            }),
            { status: 200, headers },
          )
        }

          const headers = new Headers({ 'Content-Type': 'application/json; charset=utf-8' })
          applyEdgeSecurityHeaders(headers, true)
          return new Response(
            JSON.stringify({
              status: 'healthy',
              service: 'SimplPDF',
              mode: 'cloudflare-edge',
              domain: resolveCanonicalOrigin(url),
            }),
            { status: 200, headers },
          )
        }

        if (url.pathname === '/sitemap.xml' || url.pathname === '/api/sitemap.xml') {
          const headers = new Headers({ 'Content-Type': 'application/xml; charset=utf-8' })
          applyEdgeSecurityHeaders(headers, true)
          return new Response(buildEdgeSitemapXml(resolveCanonicalOrigin(url)), {
            status: 200,
            headers,
          })
        }

        const headers = new Headers({ 'Content-Type': 'application/json; charset=utf-8' })
        applyEdgeSecurityHeaders(headers, true)
        return new Response(
          JSON.stringify({
            detail: 'Standalone Cloudflare mode active. PDF tools process locally in your browser.',
            mode: 'cloudflare-edge',
          }),
          { status: 501, headers },
        )
      }

      const targetUrl = new URL(url.pathname + url.search, backendOrigin)
      const upstreamHeaders = new Headers(request.headers)
      upstreamHeaders.delete('host')
      upstreamHeaders.set('X-Forwarded-Host', url.host)
      upstreamHeaders.set('X-Forwarded-Proto', url.protocol.replace(':', ''))

      const clientIp = request.headers.get('CF-Connecting-IP')
      if (clientIp) {
        upstreamHeaders.set('CF-Connecting-IP', clientIp)
      }

      const upstreamRes = await fetch(targetUrl.toString(), {
        method: request.method,
        headers: upstreamHeaders,
        body: request.method === 'GET' || request.method === 'HEAD' ? undefined : request.body,
      })

      const resHeaders = new Headers(upstreamRes.headers)
      applyEdgeSecurityHeaders(resHeaders, url.pathname.startsWith('/api/') || url.pathname === '/health')
      return new Response(upstreamRes.body, {
        status: upstreamRes.status,
        statusText: upstreamRes.statusText,
        headers: resHeaders,
      })
    }

    const assetRes = await env.ASSETS.fetch(request)
    const headers = new Headers(assetRes.headers)
    applyEdgeSecurityHeaders(headers, false)
    return new Response(assetRes.body, {
      status: assetRes.status,
      statusText: assetRes.statusText,
      headers,
    })
  },
}
