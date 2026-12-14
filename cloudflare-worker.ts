import seoRoutesData from './frontend/src/data/seoRoutes.json'

declare class HTMLRewriter {
  on(
    selector: string,
    handlers: {
      element?: (element: {
        setInnerContent(content: string): void
        setAttribute(name: string, value: string): void
      }) => void
    },
  ): HTMLRewriter
  transform(response: Response): Response
}

interface AssetsFetcher {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>
}

interface WorkerEnv {
  ASSETS: AssetsFetcher
  BACKEND_URL?: string
}

interface PreviewImageMeta {
  src: string
  alt: string
  caption: string
  width: number
  height: number
}

interface SeoRouteEntry {
  path: string
  pageName: string
  title: string
  description: string
  robots: string
  canonicalPath: string
  previewImage?: PreviewImageMeta
}

const API_OR_META_PREFIXES = ['/api/', '/health', '/sitemap.xml']

const SITEMAP_ENTRIES: SeoRouteEntry[] = Object.values(
  seoRoutesData as Record<string, SeoRouteEntry>,
).filter(
  (entry) =>
    !String(entry.robots || '').toLowerCase().includes('noindex') &&
    entry.canonicalPath === entry.path,
)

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

  let xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n` +
    `        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n`
  for (const entry of SITEMAP_ENTRIES) {
    const loc = entry.path === '/' ? `${safeOrigin}/` : `${safeOrigin}${entry.path}`
    xml += `  <url>\n    <loc>${loc}</loc>\n`
    if (entry.previewImage) {
      const imageLoc = `${safeOrigin}${escapeXml(entry.previewImage.src)}`
      const imageCaption = escapeXml(entry.previewImage.caption)
      const imageTitle = escapeXml(`${entry.pageName} — SimplPDF`)
      xml +=
        `    <image:image>\n` +
        `      <image:loc>${imageLoc}</image:loc>\n` +
        `      <image:caption>${imageCaption}</image:caption>\n` +
        `      <image:title>${imageTitle}</image:title>\n` +
        `    </image:image>\n`
    }
    xml += `  </url>\n`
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

    if (url.hostname.toLowerCase() === 'www.simplpdf.com') {
      return Response.redirect('https://simplpdf.com' + url.pathname + url.search, 301)
    }

    const isApiRoute = API_OR_META_PREFIXES.some(
      (prefix) => url.pathname === prefix || url.pathname.startsWith(prefix),
    )

    if (isApiRoute) {
      const backendOrigin = parseBackendOrigin(env.BACKEND_URL)

      if (!backendOrigin) {
        if (url.pathname === '/health' || url.pathname === '/api/health') {
          if (request.method !== 'GET' && request.method !== 'HEAD') {
            return new Response('Method Not Allowed', {
              status: 405,
              headers: { 'Allow': 'GET, HEAD' },
            })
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

      let upstreamRes: Response
      try {
        upstreamRes = await fetch(targetUrl.toString(), {
          method: request.method,
          headers: upstreamHeaders,
          body: request.method === 'GET' || request.method === 'HEAD' ? undefined : request.body,
          signal: AbortSignal.timeout(25000),
        })
      } catch {
        if (url.pathname === '/sitemap.xml' || url.pathname === '/api/sitemap.xml') {
          const h = new Headers({ 'Content-Type': 'application/xml; charset=utf-8' })
          applyEdgeSecurityHeaders(h, true)
          return new Response(buildEdgeSitemapXml(resolveCanonicalOrigin(url)), { headers: h })
        }
        const h = new Headers({ 'Content-Type': 'application/json; charset=utf-8' })
        applyEdgeSecurityHeaders(h, true)
        return new Response(JSON.stringify({ detail: 'Backend unavailable' }), { status: 502, headers: h })
      }

      const resHeaders = new Headers(upstreamRes.headers)
      applyEdgeSecurityHeaders(resHeaders, url.pathname.startsWith('/api/') || url.pathname === '/health')
      return new Response(upstreamRes.body, {
        status: upstreamRes.status,
        statusText: upstreamRes.statusText,
        headers: resHeaders,
      })
    }

    // Static assets + SPA, with real 404 for unknown pages
    const assetRes = await env.ASSETS.fetch(request)
    const headers = new Headers(assetRes.headers)
    applyEdgeSecurityHeaders(headers, false)

    const path = url.pathname.replace(/\/+$/, '') || '/'
    const isHtml = (assetRes.headers.get('content-type') || '').includes('text/html')
    const route = (seoRoutesData as Record<string, SeoRouteEntry>)[path]
    const isKnownRoute = Boolean(route)
    const isSoft404 = isHtml && assetRes.status === 200 && !isKnownRoute

    if (isSoft404) {
      headers.set('X-Robots-Tag', 'noindex')
      return new Response(assetRes.body, {
        status: 404,
        statusText: 'Not Found',
        headers,
      })
    }

    if (route && isHtml) {
      const origin = resolveCanonicalOrigin(url)
      const previewImg = route.previewImage
      const ogImageUrl = previewImg ? origin + previewImg.src : `${origin}/og-banner.png`
      const ogImageAlt = previewImg ? previewImg.alt : `${route.pageName} — SimplPDF`
      const rewriter = new HTMLRewriter()
        .on('title', {
          element(e) {
            e.setInnerContent(route.title)
          },
        })
        .on('meta[name="description"]', {
          element(e) {
            e.setAttribute('content', route.description)
          },
        })
        .on('meta[name="robots"]', {
          element(e) {
            e.setAttribute('content', route.robots)
          },
        })
        .on('link[rel="canonical"]', {
          element(e) {
            e.setAttribute('href', origin + route.canonicalPath)
          },
        })
        .on('meta[property="og:image"]', {
          element(e) {
            e.setAttribute('content', ogImageUrl)
          },
        })
        .on('meta[property="og:image:alt"]', {
          element(e) {
            e.setAttribute('content', ogImageAlt)
          },
        })
        .on('meta[name="twitter:image"]', {
          element(e) {
            e.setAttribute('content', ogImageUrl)
          },
        })
      return rewriter.transform(
        new Response(assetRes.body, {
          status: assetRes.status,
          statusText: assetRes.statusText,
          headers,
        }),
      )
    }

    return new Response(assetRes.body, {
      status: assetRes.status,
      statusText: assetRes.statusText,
      headers,
    })
  },
}
