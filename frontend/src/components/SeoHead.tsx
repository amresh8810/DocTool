import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import {
  DEFAULT_OG_IMAGE,
  SITE_LOGO_URL,
  SITE_NAME,
  SITE_ORIGIN,
  getSeoConfig,
} from '../data/seoMetadata'

function upsertMetaTag(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function upsertLinkTag(rel: string, href: string) {
  let el = document.head.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', rel)
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

export function RouteSeoSync() {
  const location = useLocation()

  useEffect(() => {
    const seo = getSeoConfig(location.pathname)
    const origin =
      typeof window !== 'undefined' &&
      (window.location.hostname === 'simplpdf.com' || window.location.hostname === 'www.simplpdf.com')
        ? SITE_ORIGIN
        : typeof window !== 'undefined'
          ? window.location.origin
          : SITE_ORIGIN

    const canonicalUrl = `${SITE_ORIGIN}${seo.canonicalPath === '/' ? '/' : seo.canonicalPath}`
    const pageUrl = `${origin}${seo.path === '/' ? '/' : seo.path}`

    document.title = seo.title
    upsertMetaTag('name', 'description', seo.description)
    upsertMetaTag('name', 'robots', seo.robots)
    upsertLinkTag('canonical', canonicalUrl)

    const previewImg = seo.previewImage
    const ogImageUrl = previewImg ? `${SITE_ORIGIN}${previewImg.src}` : DEFAULT_OG_IMAGE
    const ogImageType = previewImg ? 'image/webp' : 'image/png'
    const ogImageWidth = previewImg ? String(previewImg.width) : '1200'
    const ogImageHeight = previewImg ? String(previewImg.height) : '630'
    const ogImageAlt = previewImg ? previewImg.alt : `${seo.pageName} — ${SITE_NAME}`

    upsertMetaTag('property', 'og:type', 'website')
    upsertMetaTag('property', 'og:site_name', SITE_NAME)
    upsertMetaTag('property', 'og:url', canonicalUrl)
    upsertMetaTag('property', 'og:title', seo.title)
    upsertMetaTag('property', 'og:description', seo.description)
    upsertMetaTag('property', 'og:image', ogImageUrl)
    upsertMetaTag('property', 'og:image:type', ogImageType)
    upsertMetaTag('property', 'og:image:width', ogImageWidth)
    upsertMetaTag('property', 'og:image:height', ogImageHeight)
    upsertMetaTag('property', 'og:image:alt', ogImageAlt)

    upsertMetaTag('name', 'twitter:card', 'summary_large_image')
    upsertMetaTag('name', 'twitter:title', seo.title)
    upsertMetaTag('name', 'twitter:description', seo.description)
    upsertMetaTag('name', 'twitter:image', ogImageUrl)

    const graphNodes: Record<string, unknown>[] = [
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

    const primaryImageId = `${canonicalUrl}#primaryimage`
    if (previewImg) {
      graphNodes.push({
        '@type': 'ImageObject',
        '@id': primaryImageId,
        url: ogImageUrl,
        contentUrl: ogImageUrl,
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
    } else if (seo.path !== '/') {
      graphNodes.push({
        '@type': 'WebPage',
        name: seo.pageName,
        url: pageUrl,
        description: seo.description,
        isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
        ...(previewImg ? { primaryImageOfPage: { '@id': primaryImageId } } : {}),
      })
    }

    const faqs = seo.guide?.faqs || seo.faqs || []
    const scriptId = 'simplpdf-dynamic-ld'
    let ldScript = document.getElementById(scriptId) as HTMLScriptElement | null
    if (!ldScript) {
      ldScript = document.createElement('script')
      ldScript.id = scriptId
      ldScript.type = 'application/ld+json'
      document.head.appendChild(ldScript)
    }

    if (seo.path === '/') {
      ldScript.textContent = JSON.stringify({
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
      })
    } else {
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
      ldScript.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': graphNodes,
      })
    }

    const faqScriptId = 'simplpdf-faq-ld'
    let faqScript = document.getElementById(faqScriptId) as HTMLScriptElement | null
    if (seo.path === '/' && faqs.length > 0) {
      if (!faqScript) {
        faqScript = document.createElement('script')
        faqScript.id = faqScriptId
        faqScript.type = 'application/ld+json'
        document.head.appendChild(faqScript)
      }
      faqScript.textContent = JSON.stringify({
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
      })
    } else if (faqScript) {
      faqScript.remove()
    }
  }, [location.pathname])

  return null
}
