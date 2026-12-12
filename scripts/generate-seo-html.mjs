import fs from 'node:fs'
import path from 'node:path'
import { injectRouteSeoIntoHtml, loadSeoRoutes } from '../shared/seoHtml.mjs'

const distDir = path.resolve('frontend/dist')
const indexPath = path.join(distDir, 'index.html')

if (!fs.existsSync(indexPath)) {
  console.error('frontend/dist/index.html not found. Run vite build first.')
  process.exit(1)
}

const templateHtml = fs.readFileSync(indexPath, 'utf8')
const routes = loadSeoRoutes()
let generatedCount = 0

for (const routePath of Object.keys(routes)) {
  const renderedHtml = injectRouteSeoIntoHtml(templateHtml, routePath)

  if (routePath === '/') {
    fs.writeFileSync(indexPath, renderedHtml, 'utf8')
    generatedCount += 1
    continue
  }

  const trimmed = routePath.replace(/^\/+|\/+$/g, '')
  if (!trimmed) continue

  // Emit both <route>.html (for clean Express/CF asset match without trailing slash redirect)
  // and <route>/index.html (for directory-index lookups)
  const flatHtmlPath = path.join(distDir, `${trimmed}.html`)
  fs.mkdirSync(path.dirname(flatHtmlPath), { recursive: true })
  fs.writeFileSync(flatHtmlPath, renderedHtml, 'utf8')

  const dirIndexPath = path.join(distDir, trimmed, 'index.html')
  fs.mkdirSync(path.dirname(dirIndexPath), { recursive: true })
  fs.writeFileSync(dirIndexPath, renderedHtml, 'utf8')
  generatedCount += 1
}

console.log(`Generated static SEO HTML snapshots for ${generatedCount} routes in ${distDir}`)
