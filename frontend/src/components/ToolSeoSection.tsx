import { Link } from 'react-router-dom'
import { getSeoConfig } from '../data/seoMetadata'

interface ToolBreadcrumbsProps {
  route: string
}

export function ToolBreadcrumbs({ route }: ToolBreadcrumbsProps) {
  const seo = getSeoConfig(route)
  return (
    <nav className="tool-breadcrumbs" aria-label="Breadcrumb">
      <Link to="/" className="breadcrumb-link">
        Home
      </Link>
      <span className="breadcrumb-sep" aria-hidden="true">
        /
      </span>
      <span className="breadcrumb-current" aria-current="page">
        {seo.breadcrumbLabel}
      </span>
    </nav>
  )
}

interface ToolSeoSectionProps {
  route: string
}

export function ToolSeoSection({ route }: ToolSeoSectionProps) {
  const seo = getSeoConfig(route)
  const guide = seo.guide
  if (!guide) return null

  return (
    <section className="tool-seo-section" aria-label={`${seo.pageName} guide and FAQs`}>
      <div className="tool-seo-card">
        <div className="tool-seo-block">
          <h2>{guide.introHeading}</h2>
          <p>{guide.introBody}</p>
        </div>

        <div className="tool-seo-columns">
          <div className="tool-seo-panel">
            <h2>{guide.howToHeading}</h2>
            <ol className="tool-seo-list ordered">
              {guide.steps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </div>

          <div className="tool-seo-panel">
            <h2>{guide.benefitsHeading}</h2>
            <ul className="tool-seo-list">
              {guide.benefits.map((benefit, i) => (
                <li key={i}>{benefit}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="tool-seo-block">
          <h2>{guide.faqHeading}</h2>
          <div className="tool-seo-faq-grid">
            {guide.faqs.map((faq, i) => (
              <div key={i} className="tool-seo-faq-item">
                <h3>{faq.question}</h3>
                <p>{faq.answer}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="tool-seo-block">
          <h2>{guide.relatedHeading}</h2>
          <div className="related-tools-grid">
            {guide.relatedTools.map((rel) => (
              <Link key={rel.route} to={rel.route} className="related-tool-card">
                <span className="related-tool-title">{rel.label} →</span>
                <span className="related-tool-desc">{rel.summary}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
