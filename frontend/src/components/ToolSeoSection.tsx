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

        {seo.previewImage && (
          <figure className="tool-seo-preview">
            <img
              src={seo.previewImage.src}
              alt={seo.previewImage.alt}
              width={seo.previewImage.width}
              height={seo.previewImage.height}
              loading="lazy"
              decoding="async"
              className="tool-seo-preview-img"
            />
            <figcaption className="tool-seo-preview-caption">
              {seo.previewImage.caption}
            </figcaption>
          </figure>
        )}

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

        {guide.examples && guide.examples.length > 0 && (
          <div className="tool-seo-block">
            <h2>{guide.examplesHeading || 'Practical Compression Examples'}</h2>
            <div className="tool-seo-examples-grid">
              {guide.examples.map((ex, i) => (
                <div key={i} className="tool-seo-example-card">
                  <h3>{ex.title}</h3>
                  <p>{ex.scenario}</p>
                  <p className="tool-seo-example-tip">
                    <strong>Practical tip:</strong> {ex.tip}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {guide.limitations && (
          <div className="tool-seo-panel tool-seo-limitations">
            <h2>{guide.limitations.heading}</h2>
            <p className="tool-seo-limitations-intro">{guide.limitations.intro}</p>
            <ul className="tool-seo-list">
              {guide.limitations.points.map((point, i) => (
                <li key={i}>{point}</li>
              ))}
            </ul>
            {guide.limitations.recommendedRoutes && guide.limitations.recommendedRoutes.length > 0 && (
              <p className="tool-seo-inline-nav">
                <strong>Helpful workflows when hitting size limits:</strong>{' '}
                {guide.limitations.recommendedRoutes.map((item, idx) => (
                  <span key={item.route}>
                    {idx > 0 ? ' · ' : ''}
                    <Link to={item.route} className="seo-inline-link">
                      {item.label}
                    </Link>{' '}
                    ({item.summary})
                  </span>
                ))}
              </p>
            )}
          </div>
        )}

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
