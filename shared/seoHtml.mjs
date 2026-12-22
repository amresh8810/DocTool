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

export function getIndexableSitemapEntries() {
  const routes = loadSeoRoutes()
  return Object.values(routes)
    .filter(
      (entry) =>
        !String(entry.robots || '').toLowerCase().includes('noindex') &&
        entry.canonicalPath === entry.path,
    )
    .map((entry) => ({
      path: entry.path,
      pageName: entry.pageName,
      title: entry.title,
      previewImage: entry.previewImage || null,
    }))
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

  const faqs = seo.guide?.faqs || seo.faqs || []

  if (seo.path === '/') {
    return escapeJsonScript(
      JSON.stringify(
        {
          '@context': 'https://schema.org',
          '@graph': [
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
              email: 'support@simplpdf.com',
              sameAs: ['https://github.com/amresh8810/DocTool'],
            },
            {
              '@type': 'WebSite',
              '@id': `${SITE_ORIGIN}/#website`,
              url: `${SITE_ORIGIN}/`,
              name: SITE_NAME,
              description:
                'Free online PDF tools to merge, split, compress, convert, edit, watermark, rotate, sign, and protect PDF files.',
              publisher: { '@id': `${SITE_ORIGIN}/#organization` },
            },
            {
              '@type': 'WebApplication',
              '@id': `${SITE_ORIGIN}/#webapp`,
              name: `${SITE_NAME} — Free Online PDF Tools`,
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
              isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
            },
          ],
        },
        null,
        2,
      ),
    )
  }

  const previewImg = seo.previewImage
  const primaryImageId = `${canonicalUrl}#primaryimage`
  if (previewImg) {
    const previewUrl = `${SITE_ORIGIN}${previewImg.src}`
    graphNodes.push({
      '@type': 'ImageObject',
      '@id': primaryImageId,
      url: previewUrl,
      contentUrl: previewUrl,
      width: previewImg.width,
      height: previewImg.height,
      caption: previewImg.caption,
      representativeOfPage: true,
    })
  }

  if (seo.schemaType === 'SoftwareApplication') {
    graphNodes.push({
      '@type': 'WebPage',
      '@id': `${canonicalUrl}#webpage`,
      url: canonicalUrl,
      name: seo.title,
      description: seo.description,
      isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
      ...(previewImg ? { primaryImageOfPage: { '@id': primaryImageId } } : {}),
    })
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
      ...(previewImg
        ? {
            image: { '@id': primaryImageId },
            screenshot: { '@id': primaryImageId },
          }
        : {}),
    })
  } else {
    graphNodes.push({
      '@type': 'WebPage',
      name: seo.pageName,
      url: pageUrl,
      description: seo.description,
      isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
      ...(previewImg ? { primaryImageOfPage: { '@id': primaryImageId } } : {}),
    })
  }

  if (faqs.length > 0) {
    graphNodes.push({
      '@type': 'FAQPage',
      mainEntity: faqs.map((faq) => ({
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

export function buildHomeFaqJsonLd(seo) {
  const faqs = seo.faqs || []
  if (seo.path !== '/' || faqs.length === 0) return null
  return escapeJsonScript(
    JSON.stringify(
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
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
    ['/compress-pdf-to-500kb', 'Compress to 500 KB'],
    ['/to-word', 'PDF to Word'],
    ['/to-ppt', 'PDF to PPT'],
    ['/to-excel', 'PDF to Excel'],
    ['/ppt-to-pdf', 'PowerPoint to PDF'],
    ['/jpg-to-pdf', 'JPG to PDF'],
    ['/resize-photo-signature', 'Resize Photo & Signature'],
    ['/merge-identity-pdf', 'Merge Identity PDF'],
    ['/workflows', 'PDF Workflows'],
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

    const previewFigureHtml = seo.previewImage
      ? `<figure><img src="${escapeHtml(seo.previewImage.src)}" alt="${escapeHtml(seo.previewImage.alt)}" width="${seo.previewImage.width}" height="${seo.previewImage.height}" /><figcaption>${escapeHtml(seo.previewImage.caption)}</figcaption></figure>`
      : ''

    guideHtml = `
      <section>
        <h2>${escapeHtml(seo.guide.introHeading)}</h2>
        <p>${escapeHtml(seo.guide.introBody)}</p>
        ${previewFigureHtml}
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
      ['/merge', 'Merge PDF Online — Combine multiple PDF files into one tidy document.'],
      ['/split', 'Split PDF Online — Separate pages or extract custom ranges in seconds.'],
      ['/compress', 'Compress PDF Online — Reduce file size while preserving clear text.'],
      ['/to-word', 'PDF to Word Converter — Turn PDFs into editable DOCX documents.'],
      ['/to-ppt', 'PDF to PowerPoint (PDF to PPT) — Convert PDF slides to PPTX for PowerPoint.'],
      ['/to-excel', 'PDF to Excel Converter — Extract structured tables into XLSX spreadsheets.'],
      ['/jpg-to-pdf', 'JPG to PDF Converter — Combine images into a clean PDF document.'],
      ['/to-jpg', 'PDF to JPG Converter — Export PDF pages as high-resolution JPG images.'],
      ['/rotate', 'Rotate PDF — Rotate all or selected PDF pages by 90, 180, or 270 degrees.'],
      ['/watermark', 'Watermark PDF — Stamp custom text watermarks over PDF pages.'],
      ['/edit', 'Edit PDF Online — Add text stamps, headers, and automatic page numbers.'],
      ['/sign', 'Sign PDF Online — Draw or type electronic signatures onto your PDF.'],
      ['/protect', 'Protect PDF — Encrypt PDF documents with password security.'],
      ['/unlock', 'Unlock PDF — Remove password protection using your credentials.'],
    ]
    const examFormTools = [
      ['/compress-pdf-to-100kb', 'Compress PDF to 100 KB — Meet strict 100 KB portal limits.'],
      ['/compress-pdf-to-200kb', 'Compress PDF to 200 KB — Shrink scans and resumes under 200 KB.'],
      ['/compress-pdf-to-500kb', 'Compress PDF to 500 KB — Optimize multi-page reports under 500 KB.'],
      ['/resize-photo-signature', 'Resize Photo & Signature — Exact pixel and KB limits in your browser.'],
      ['/merge-identity-pdf', 'Merge Identity PDF — Front and back ID scans on one A4 page.'],
    ]
    const homeFaqsHtml = (seo.faqs || [])
      .map((f) => `<article><h3>${escapeHtml(f.question)}</h3><p>${escapeHtml(f.answer)}</p></article>`)
      .join('')

    guideHtml = `
      <section>
        <h2>All PDF Tools</h2>
        <ul>${coreTools.map(([href, label]) => `<li><a href="${href}">${escapeHtml(label)}</a></li>`).join('')}</ul>
      </section>
      <section>
        <h2>PDF Tools for Exam &amp; Government Forms</h2>
        <ul>${examFormTools.map(([href, label]) => `<li><a href="${href}">${escapeHtml(label)}</a></li>`).join('')}</ul>
      </section>
      <section>
        <h2>Work Your Way</h2>
        <div>
          <img src="/images/pdf-to-ppt-converter.webp" alt="Laptop displaying a PDF to slides conversion interface with a PDF icon pointing to red, blue, and green presentation slide cards" width="720" height="400" />
          <p>Merge, split, compress, convert, and resize documents online from any modern desktop browser.</p>
        </div>
        <div>
          <img src="/images/simplpdf-mobile-pdf-tools.webp" alt="Smartphone screen showing a PDF source file above options to convert to PPT, edit PDF content, and organize pages" width="720" height="400" />
          <p>Open PDF tools in Chrome or Safari on your phone and keep working on your documents anywhere.</p>
        </div>
        <div>
          <img src="/images/simplpdf-workflows-automation.webp" alt="Diagram of a document optimization workflow connecting PDF input, processing, and output icons above a summary bar" width="720" height="400" />
          <p>Chain repeated merge, split, compress, and export steps into one repeatable pipeline.</p>
        </div>
      </section>
      ${
        homeFaqsHtml
          ? `<section><h2>Frequently Asked Questions</h2>${homeFaqsHtml}</section>`
          : ''
      }`
  }

  const subtitleHtml = escapeHtml(subtitle)

  return `<noscript><div style="max-width:960px;margin:24px auto;padding:0 16px;font-family:system-ui,-apple-system,sans-serif;line-height:1.6;color:#111827"><header><nav aria-label="Main navigation">${navLinks
    .map(([href, label]) => `<a href="${href}" style="margin-right:12px">${label}</a>`)
    .join('')}</nav></header><main><h1>${escapeHtml(heading)}</h1><p>${subtitleHtml}</p>${guideHtml}</main><footer style="margin-top:32px;padding-top:16px;border-top:1px solid #e5e7eb"><p>SimplPDF offers free online tools to merge, split, compress, and convert PDFs. Standalone deployments process files locally in your browser; when a server backend is enabled, files are processed in memory or temporary directories cleaned up after each request.</p><a href="/about" style="margin-right:12px">About</a><a href="/privacy" style="margin-right:12px">Privacy Policy</a><a href="/terms" style="margin-right:12px">Terms of Service</a><a href="/contact">Contact</a></footer></div></noscript>`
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
  const previewImg = seo.previewImage
  const ogImageUrl = previewImg ? `${SITE_ORIGIN}${previewImg.src}` : DEFAULT_OG_IMAGE
  const ogImageType = previewImg ? 'image/webp' : 'image/png'
  const ogImageWidth = previewImg ? String(previewImg.width) : '1200'
  const ogImageHeight = previewImg ? String(previewImg.height) : '630'
  const safePageAlt = escapeHtml(previewImg ? previewImg.alt : `${seo.pageName} — SimplPDF`)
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
    `<meta property="og:image" content="${escapeHtml(ogImageUrl)}" />`,
  )
  html = replaceTag(
    html,
    /<meta\s+property="og:image:type"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image:type" content="${ogImageType}" />`,
  )
  html = replaceTag(
    html,
    /<meta\s+property="og:image:width"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image:width" content="${ogImageWidth}" />`,
  )
  html = replaceTag(
    html,
    /<meta\s+property="og:image:height"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image:height" content="${ogImageHeight}" />`,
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
    `<meta name="twitter:image" content="${escapeHtml(ogImageUrl)}" />`,
  )
  html = replaceTag(
    html,
    /<script\s+id="simplpdf-dynamic-ld"\s+type="application\/ld\+json">[\s\S]*?<\/script>/i,
    `<script id="simplpdf-dynamic-ld" type="application/ld+json">\n${jsonLd}\n    </script>`,
  )

  const homeFaqLd = buildHomeFaqJsonLd(seo)
  if (homeFaqLd) {
    html = replaceTag(
      html,
      /<script\s+id="simplpdf-faq-ld"\s+type="application\/ld\+json">[\s\S]*?<\/script>/i,
      `<script id="simplpdf-faq-ld" type="application/ld+json">\n${homeFaqLd}\n    </script>`,
    )
  } else {
    html = html.replace(/\s*<script\s+id="simplpdf-faq-ld"\s+type="application\/ld\+json">[\s\S]*?<\/script>/i, '')
  }

  const noscriptBlock = buildNoscriptMarkup(seo)
  html = html.replace(/<!--\s*simplpdf-seo-fallback:start\s*-->[\s\S]*?<!--\s*simplpdf-seo-fallback:end\s*-->/i, '')
  html = html.replace(
    /<div id="root"><\/div>/i,
    `<div id="root"></div>\n    <!-- simplpdf-seo-fallback:start -->${noscriptBlock}<!-- simplpdf-seo-fallback:end -->`,
  )

  return html
}
