import fs from 'node:fs'
import path from 'node:path'

export const SITE_ORIGIN = 'https://simplpdf.com'
export const SITE_NAME = 'SimplPDF'
export const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/og-banner.png`
export const SITE_LOGO_URL = `${SITE_ORIGIN}/favicon.png`

const routesPath = path.resolve('frontend/src/data/seoRoutes.json')

export function loadSeoRoutes() {
  return JSON.parse(fs.readFileSync(routesPath, 'utf8'))
}

export function getIndexableRoutes() {
  const routes = loadSeoRoutes()
  return Object.values(routes)
    .filter(
      (entry) =>
        !String(entry.robots || '').toLowerCase().includes('noindex') &&
        entry.canonicalPath === entry.path,
    )
    .map((entry) => entry.path)
}

export function normalizeRoutePath(pathname) {
  const clean = String(pathname || '/').split('?')[0].split('#')[0] || '/'
  return clean.length > 1 ? clean.replace(/\/+$/, '') : '/'
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function escapeJsonScript(jsonString) {
  return jsonString.replace(/</g, '\\u003c')
}

export function buildRouteJsonLd(seo) {
  const canonicalUrl = `${SITE_ORIGIN}${seo.canonicalPath === '/' ? '/' : seo.canonicalPath}`
  const pageUrl = `${SITE_ORIGIN}${seo.path === '/' ? '/' : seo.path}`

  const graphNodes = [
    {
      '@type': 'Organization',
      '@id': `${SITE_ORIGIN}/#organization`,
      name: SITE_NAME,
      url: `${SITE_ORIGIN}/`,
      logo: {
        '@type': 'ImageObject',
        url: SITE_LOGO_URL,
        width: 512,
        height: 512,
      },
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_ORIGIN}/#website`,
      url: `${SITE_ORIGIN}/`,
      name: SITE_NAME,
      description:
        'Free online PDF toolkit to merge, split, compress, convert, edit, watermark, rotate, sign, and protect PDF files.',
      publisher: { '@id': `${SITE_ORIGIN}/#organization` },
    },
  ]

  if (seo.path !== '/') {
    graphNodes.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: `${SITE_ORIGIN}/`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: seo.breadcrumbLabel,
          item: canonicalUrl,
        },
      ],
    })
  }

  if (seo.schemaType === 'SoftwareApplication') {
    graphNodes.push({
      '@type': 'SoftwareApplication',
      name: `${seo.pageName} — ${SITE_NAME}`,
      url: canonicalUrl,
      applicationCategory: 'UtilitiesApplication',
      applicationSubCategory: seo.applicationSubCategory || 'PDF Utility',
      operatingSystem: 'All',
      description: seo.description,
      isAccessibleForFree: true,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
      publisher: { '@id': `${SITE_ORIGIN}/#organization` },
    })
  } else if (seo.path === '/') {
    graphNodes.push({
      '@type': 'WebApplication',
      name: SITE_NAME,
      url: `${SITE_ORIGIN}/`,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'All',
      description: seo.description,
      isAccessibleForFree: true,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
      publisher: { '@id': `${SITE_ORIGIN}/#organization` },
    })
  } else {
    graphNodes.push({
      '@type': 'WebPage',
      name: seo.pageName,
      url: pageUrl,
      description: seo.description,
      isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
    })
  }

  if (seo.guide?.faqs && seo.guide.faqs.length > 0) {
    graphNodes.push({
      '@type': 'FAQPage',
      mainEntity: seo.guide.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    })
  }

  return escapeJsonScript(
    JSON.stringify(
      {
        '@context': 'https://schema.org',
        '@graph': graphNodes,
      },
      null,
      2,
    ),
  )
}

function buildNoscriptMarkup(seo) {
  const heading = seo.h1 || seo.pageName || 'SimplPDF'
  const subtitle = seo.heroDescription || seo.description
  const navLinks = [
    ['/', 'All Tools'],
    ['/merge', 'Merge PDF'],
    ['/split', 'Split PDF'],
    ['/compress', 'Compress PDF'],
    ['/compress-pdf-to-100kb', 'Compress to 100 KB'],
    ['/compress-pdf-to-200kb', 'Compress to 200 KB'],
    ['/to-word', 'PDF to Word'],
    ['/resize-photo-signature', 'Resize Photo & Signature'],
    ['/merge-identity-pdf', 'Merge Identity PDF'],
    ['/about', 'About'],
    ['/privacy', 'Privacy'],
    ['/terms', 'Terms'],
    ['/contact', 'Contact'],
  ]

  let guideHtml = ''
  if (seo.guide) {
    const stepsHtml = (seo.guide.steps || []).map((s) => `<li>${escapeHtml(s)}</li>`).join('')
    const benefitsHtml = (seo.guide.benefits || []).map((b) => `<li>${escapeHtml(b)}</li>`).join('')
    const faqsHtml = (seo.guide.faqs || [])
      .map((f) => `<article><h3>${escapeHtml(f.question)}</h3><p>${escapeHtml(f.answer)}</p></article>`)
      .join('')
    const relatedHtml = (seo.guide.relatedTools || [])
      .map(
        (rel) =>
          `<li><a href="${escapeHtml(rel.route)}">${escapeHtml(rel.label)}</a> — ${escapeHtml(rel.summary)}</li>`,
      )
      .join('')

    const examplesHtml =
      seo.guide.examples && seo.guide.examples.length > 0
        ? `<section><h2>${escapeHtml(seo.guide.examplesHeading || 'Practical Compression Examples')}</h2>${seo.guide.examples
            .map(
              (ex) =>
                `<article><h3>${escapeHtml(ex.title)}</h3><p>${escapeHtml(ex.scenario)}</p><p><strong>Practical tip:</strong> ${escapeHtml(ex.tip)}</p></article>`,
            )
            .join('')}</section>`
        : ''

    const limitationsHtml = seo.guide.limitations
      ? `<section><h2>${escapeHtml(seo.guide.limitations.heading)}</h2><p>${escapeHtml(seo.guide.limitations.intro)}</p><ul>${(
          seo.guide.limitations.points || []
        )
          .map((pt) => `<li>${escapeHtml(pt)}</li>`)
          .join('')}</ul>${
          seo.guide.limitations.recommendedRoutes && seo.guide.limitations.recommendedRoutes.length > 0
            ? `<p>Helpful workflows: ${seo.guide.limitations.recommendedRoutes
                .map(
                  (r) =>
                    `<a href="${escapeHtml(r.route)}">${escapeHtml(r.label)}</a> (${escapeHtml(r.summary)})`,
                )
                .join(' · ')}</p>`
            : ''
        }</section>`
      : ''

    guideHtml = `
      <section>
        <h2>${escapeHtml(seo.guide.introHeading)}</h2>
        <p>${escapeHtml(seo.guide.introBody)}</p>
      </section>
      <section>
        <h2>${escapeHtml(seo.guide.howToHeading)}</h2>
        <ol>${stepsHtml}</ol>
      </section>
      <section>
        <h2>${escapeHtml(seo.guide.benefitsHeading)}</h2>
        <ul>${benefitsHtml}</ul>
      </section>
      ${examplesHtml}
      ${limitationsHtml}
      <section>
        <h2>${escapeHtml(seo.guide.faqHeading)}</h2>
        ${faqsHtml}
      </section>
      <section>
        <h2>${escapeHtml(seo.guide.relatedHeading)}</h2>
        <ul>${relatedHtml}</ul>
      </section>`
  } else {
    const coreTools = [
      ['/merge', 'Merge PDF Online'],
      ['/split', 'Split PDF Online'],
      ['/compress', 'Compress PDF Online'],
      ['/compress-pdf-to-100kb', 'Compress PDF to 100 KB'],
      ['/compress-pdf-to-200kb', 'Compress PDF to 200 KB'],
      ['/compress-pdf-to-500kb', 'Compress PDF to 500 KB'],
      ['/resize-photo-signature', 'Resize Photo & Signature'],
      ['/merge-identity-pdf', 'Merge Identity Documents into One PDF'],
      ['/to-word', 'PDF to Word Converter'],
      ['/to-excel', 'PDF to Excel Converter'],
      ['/jpg-to-pdf', 'JPG to PDF Converter'],
      ['/to-jpg', 'PDF to JPG Converter'],
      ['/edit', 'Edit PDF Online'],
      ['/sign', 'Sign PDF Online'],
      ['/protect', 'Protect PDF'],
      ['/unlock', 'Unlock PDF'],
    ]
    guideHtml = `
      <section>
        <h2>Explore Online PDF &amp; Document Tools</h2>
        <ul>${coreTools.map(([href, label]) => `<li><a href="${href}">${label}</a></li>`).join('')}</ul>
      </section>`
  }

  return `<noscript><div style="max-width:960px;margin:24px auto;padding:0 16px;font-family:system-ui,-apple-system,sans-serif;line-height:1.6;color:#111827"><header><nav aria-label="Main navigation">${navLinks
    .map(([href, label]) => `<a href="${href}" style="margin-right:12px">${label}</a>`)
    .join('')}</nav></header><main><h1>${escapeHtml(heading)}</h1><p>${escapeHtml(subtitle)}</p>${guideHtml}</main><footer style="margin-top:32px;padding-top:16px;border-top:1px solid #e5e7eb"><a href="/about" style="margin-right:12px">About</a><a href="/privacy" style="margin-right:12px">Privacy Policy</a><a href="/terms" style="margin-right:12px">Terms of Service</a><a href="/contact">Contact</a></footer></div></noscript>`
}

function replaceTag(html, pattern, replacement) {
  return pattern.test(html) ? html.replace(pattern, replacement) : html
}

export function injectRouteSeoIntoHtml(baseHtml, rawPathname) {
  const routes = loadSeoRoutes()
  const normalized = normalizeRoutePath(rawPathname)
  const seo = routes[normalized] || routes['/']
  if (!seo) return baseHtml

  const canonicalUrl = `${SITE_ORIGIN}${seo.canonicalPath === '/' ? '/' : seo.canonicalPath}`
  const safeTitle = escapeHtml(seo.title)
  const safeDesc = escapeHtml(seo.description)
  const safeRobots = escapeHtml(seo.robots || 'index, follow')
  const safePageAlt = escapeHtml(`${seo.pageName} — SimplPDF`)
  const jsonLd = buildRouteJsonLd(seo)

  let html = baseHtml
  html = replaceTag(html, /<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`)
  html = replaceTag(
    html,
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${safeDesc}" />`,
  )
  html = replaceTag(
    html,
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="robots" content="${safeRobots}" />`,
  )
  html = replaceTag(
    html,
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
  )
  html = replaceTag(
    html,
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`,
  )
  html = replaceTag(
    html,
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${safeTitle}" />`,
  )
  html = replaceTag(
    html,
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${safeDesc}" />`,
  )
  html = replaceTag(
    html,
    /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image" content="${escapeHtml(DEFAULT_OG_IMAGE)}" />`,
  )
  html = replaceTag(
    html,
    /<meta\s+property="og:image:alt"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image:alt" content="${safePageAlt}" />`,
  )
  html = replaceTag(
    html,
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${safeTitle}" />`,
  )
  html = replaceTag(
    html,
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${safeDesc}" />`,
  )
  html = replaceTag(
    html,
    /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:image" content="${escapeHtml(DEFAULT_OG_IMAGE)}" />`,
  )
  html = replaceTag(
    html,
    /<script\s+id="simplpdf-dynamic-ld"\s+type="application\/ld\+json">[\s\S]*?<\/script>/i,
    `<script id="simplpdf-dynamic-ld" type="application/ld+json">\n${jsonLd}\n    </script>`,
  )

  const noscriptBlock = buildNoscriptMarkup(seo)
  html = html.replace(/<!--\s*simplpdf-seo-fallback:start\s*-->[\s\S]*?<!--\s*simplpdf-seo-fallback:end\s*-->/i, '')
  html = html.replace(
    /<div id="root"><\/div>/i,
    `<div id="root"></div>\n    <!-- simplpdf-seo-fallback:start -->${noscriptBlock}<!-- simplpdf-seo-fallback:end -->`,
  )

  return html
}
