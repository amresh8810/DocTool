import seoRoutesData from './seoRoutes.json'

export interface SeoFaqItem {
  question: string
  answer: string
}

export interface RelatedToolLink {
  label: string
  route: string
  summary: string
}

export interface SeoExampleItem {
  title: string
  scenario: string
  tip: string
}

export interface SeoLimitationsSection {
  heading: string
  intro: string
  points: string[]
  recommendedRoutes?: RelatedToolLink[]
}

export interface ToolGuideContent {
  introHeading: string
  introBody: string
  howToHeading: string
  steps: string[]
  benefitsHeading: string
  benefits: string[]
  examplesHeading?: string
  examples?: SeoExampleItem[]
  limitations?: SeoLimitationsSection
  faqHeading: string
  faqs: SeoFaqItem[]
  relatedHeading: string
  relatedTools: RelatedToolLink[]
}

export interface PreviewImageMeta {
  src: string
  alt: string
  caption: string
  width: number
  height: number
}

export interface RouteSeoConfig {
  path: string
  title: string
  description: string
  canonicalPath: string
  robots: string
  pageName: string
  breadcrumbLabel: string
  h1?: string
  heroDescription?: string
  schemaType: 'WebSite' | 'SoftwareApplication' | 'WebPage'
  applicationSubCategory?: string
  previewImage?: PreviewImageMeta
  faqs?: SeoFaqItem[]
  guide?: ToolGuideContent
}

export const SITE_ORIGIN = 'https://simplpdf.com'
export const SITE_NAME = 'SimplPDF'
export const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/og-banner.png`
export const SITE_LOGO_URL = `${SITE_ORIGIN}/favicon.png`

export const ROUTE_SEO_MAP = seoRoutesData as Record<string, RouteSeoConfig>

export function getSeoConfig(pathname: string): RouteSeoConfig {
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  return ROUTE_SEO_MAP[normalized] || ROUTE_SEO_MAP['/']
}
