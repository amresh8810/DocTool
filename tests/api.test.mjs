import test from 'node:test'
import assert from 'node:assert/strict'
import { PDFDocument, StandardFonts } from 'pdf-lib'
import JSZip from 'jszip'
import ExcelJS from 'exceljs'
import { Document, Packer, Paragraph, TextRun } from 'docx'
import PptxGenJS from 'pptxgenjs'

const BASE_URL = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000'

async function makePdf(pagesText) {
  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  for (const text of pagesText) {
    const page = doc.addPage([595, 842])
    if (text) {
      const lines = String(text).split('\n')
      lines.forEach((line, idx) => {
        page.drawText(line, { x: 50, y: 760 - idx * 22, size: 14, font })
      })
    }
  }
  return Buffer.from(await doc.save())
}

function makeFormFile(buffer, filename, type = 'application/pdf') {
  return new Blob([buffer], { type })
}

test('Health and all frontend routes respond 200', async () => {
  const healthRes = await fetch(`${BASE_URL}/health`)
  assert.equal(healthRes.status, 200)
  const healthJson = await healthRes.json()
  assert.equal(healthJson.status, 'healthy')
  assert.equal(healthJson.service, 'SimplPDF')

  const routes = [
    '/',
    '/merge',
    '/split',
    '/compress',
    '/compress-pdf-to-100kb',
    '/compress-pdf-to-200kb',
    '/compress-pdf-to-500kb',
    '/resize-photo-signature',
    '/merge-identity-pdf',
    '/to-word',
    '/to-excel',
    '/workflows',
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
    '/about',
    '/contact',
    '/keyword-research',
    '/sitemap-generator',
    '/mobile',
    '/user',
    '/user/settings',
    '/user/profile',
    '/user/security',
  ]
  const seenTitles = new Map()
  for (const route of routes) {
    const res = await fetch(`${BASE_URL}${route}`)
    assert.equal(res.status, 200, `Route ${route} should return 200`)
    const html = await res.text()
    assert.match(html, /<div id="root"><\/div>/)
    assert.match(
      html,
      /property="og:image" content="https:\/\/simplpdf\.com\/(og-banner\.png|images\/tools\/[^"]+\.webp)"/,
    )
    assert.match(html, /<application\/ld\+json|application\/ld\+json/)
    assert.match(html, /<noscript>/)
    const titleMatch = html.match(/<title>([^<]+)<\/title>/)
    assert.ok(titleMatch, `Route ${route} should contain <title>`)
    seenTitles.set(route, titleMatch[1])
  }
  assert.notEqual(seenTitles.get('/'), seenTitles.get('/merge'))
  assert.notEqual(seenTitles.get('/terms'), seenTitles.get('/privacy'))
  assert.notEqual(seenTitles.get('/compress-pdf-to-100kb'), seenTitles.get('/compress-pdf-to-200kb'))

  const mergeHtml = await (await fetch(`${BASE_URL}/merge`)).text()
  assert.match(mergeHtml, /property="og:image" content="https:\/\/simplpdf\.com\/images\/tools\/merge-pdf-tool\.webp"/)
  assert.match(mergeHtml, /"primaryImageOfPage"/)
  const mergeImgRes = await fetch(`${BASE_URL}/images/tools/merge-pdf-tool.webp`)
  assert.equal(mergeImgRes.status, 200)
  assert.match(mergeImgRes.headers.get('content-type') || '', /image\/webp/)

  const termsHtml = await (await fetch(`${BASE_URL}/terms`)).text()
  assert.match(termsHtml, /href="https:\/\/simplpdf\.com\/terms"/)
  const retentionHtml = await (await fetch(`${BASE_URL}/retention`)).text()
  assert.match(retentionHtml, /href="https:\/\/simplpdf\.com\/privacy"/)

  const sitemapRes = await fetch(`${BASE_URL}/api/sitemap.xml`)
  assert.equal(sitemapRes.status, 200)
  const sitemapXml = await sitemapRes.text()
  assert.match(sitemapXml, /<urlset/)
  assert.match(sitemapXml, /xmlns:image="http:\/\/www\.google\.com\/schemas\/sitemap-image\/1\.1"/)
  assert.match(sitemapXml, /<image:image>/)
  assert.match(sitemapXml, /\/images\/tools\/merge-pdf-tool\.webp<\/image:loc>/)
  assert.match(sitemapXml, /\/compress-pdf-to-100kb<\/loc>/)
  assert.match(sitemapXml, /\/resize-photo-signature<\/loc>/)
  assert.match(sitemapXml, /\/merge-identity-pdf<\/loc>/)
  assert.match(sitemapXml, /\/about<\/loc>/)
  assert.match(sitemapXml, /\/terms<\/loc>/)

  const llmsRes = await fetch(`${BASE_URL}/llms.txt`)
  assert.equal(llmsRes.status, 200)
  assert.match(await llmsRes.text(), /# SimplPDF/)

  const robotsRes = await fetch(`${BASE_URL}/robots.txt`)
  assert.equal(robotsRes.status, 200)
  assert.match(await robotsRes.text(), /User-agent/)

  const bingRes = await fetch(`${BASE_URL}/BingSiteAuth.xml`)
  assert.equal(bingRes.status, 200)
  assert.match(await bingRes.text(), /<users>/)
})

test('Merge PDF: merges multiple PDFs and validates errors', async () => {
  const pdf1 = await makePdf(['Doc 1 Page 1', 'Doc 1 Page 2'])
  const pdf2 = await makePdf(['Doc 2 Page 1'])

  const fd = new FormData()
  fd.append('files', makeFormFile(pdf1, 'a.pdf'), 'a.pdf')
  fd.append('files', makeFormFile(pdf2, 'b.pdf'), 'b.pdf')

  const res = await fetch(`${BASE_URL}/api/pdf/merge`, { method: 'POST', body: fd })
  assert.equal(res.status, 200)
  assert.equal(res.headers.get('content-type'), 'application/pdf')

  const mergedBytes = Buffer.from(await res.arrayBuffer())
  const mergedDoc = await PDFDocument.load(mergedBytes)
  assert.equal(mergedDoc.getPageCount(), 3)

  // Fewer than 2 files -> 400
  const badFd = new FormData()
  badFd.append('files', makeFormFile(pdf1, 'only_one.pdf'), 'only_one.pdf')
  const badRes = await fetch(`${BASE_URL}/api/pdf/merge`, { method: 'POST', body: badFd })
  assert.equal(badRes.status, 400)

  // Non-PDF -> 400
  const txtFd = new FormData()
  txtFd.append('files', makeFormFile(Buffer.from('hello'), 'a.txt', 'text/plain'), 'a.txt')
  txtFd.append('files', makeFormFile(pdf1, 'b.pdf'), 'b.pdf')
  const txtRes = await fetch(`${BASE_URL}/api/pdf/merge`, { method: 'POST', body: txtFd })
  assert.equal(txtRes.status, 400)
})

test('Split PDF: info, ranges, extract separate, and out-of-bounds validation', async () => {
  const pdf = await makePdf(['Page 1', 'Page 2', 'Page 3', 'Page 4'])

  const infoFd = new FormData()
  infoFd.append('file', makeFormFile(pdf, 'multi.pdf'), 'multi.pdf')
  const infoRes = await fetch(`${BASE_URL}/api/pdf/split/info`, { method: 'POST', body: infoFd })
  assert.equal(infoRes.status, 200)
  const infoJson = await infoRes.json()
  assert.equal(infoJson.pages, 4)

  // Split by ranges 1-2, 4
  const splitFd = new FormData()
  splitFd.append('file', makeFormFile(pdf, 'multi.pdf'), 'multi.pdf')
  splitFd.append('mode', 'ranges')
  splitFd.append('pages', '1-2, 4')
  splitFd.append('separate', 'false')

  const splitRes = await fetch(`${BASE_URL}/api/pdf/split`, { method: 'POST', body: splitFd })
  assert.equal(splitRes.status, 200)
  assert.equal(splitRes.headers.get('content-type'), 'application/zip')

  const zip = await JSZip.loadAsync(Buffer.from(await splitRes.arrayBuffer()))
  const names = Object.keys(zip.files).sort()
  assert.deepEqual(names, ['multi_pages_1-2.pdf', 'multi_pages_4-4.pdf'])

  const part1 = await PDFDocument.load(await zip.file('multi_pages_1-2.pdf').async('nodebuffer'))
  const part2 = await PDFDocument.load(await zip.file('multi_pages_4-4.pdf').async('nodebuffer'))
  assert.equal(part1.getPageCount(), 2)
  assert.equal(part2.getPageCount(), 1)

  // Out of bounds range -> 400
  const oobFd = new FormData()
  oobFd.append('file', makeFormFile(pdf, 'multi.pdf'), 'multi.pdf')
  oobFd.append('mode', 'ranges')
  oobFd.append('pages', '1-10')
  const oobRes = await fetch(`${BASE_URL}/api/pdf/split`, { method: 'POST', body: oobFd })
  assert.equal(oobRes.status, 400)
})

test('Compress PDF: compresses across levels and preserves page count', async () => {
  const pdf = await makePdf(['Compress Page 1', 'Compress Page 2'])

  for (const level of ['fast', 'balanced', 'maximum']) {
    const fd = new FormData()
    fd.append('file', makeFormFile(pdf, 'doc.pdf'), 'doc.pdf')
    fd.append('level', level)

    const res = await fetch(`${BASE_URL}/api/pdf/compress`, { method: 'POST', body: fd })
    assert.equal(res.status, 200)
    assert.ok(Number(res.headers.get('x-original-size')) > 0)
    assert.ok(Number(res.headers.get('x-output-size')) > 0)
    assert.notEqual(res.headers.get('x-saved-percentage'), null)

    const outDoc = await PDFDocument.load(Buffer.from(await res.arrayBuffer()))
    assert.equal(outDoc.getPageCount(), 2)
  }

  const badFd = new FormData()
  badFd.append('file', makeFormFile(pdf, 'doc.pdf'), 'doc.pdf')
  badFd.append('level', 'ultra')
  const badRes = await fetch(`${BASE_URL}/api/pdf/compress`, { method: 'POST', body: badFd })
  assert.equal(badRes.status, 400)
})

test('PDF to Word: produces valid DOCX with text and rejects blank PDFs', async () => {
  const pdf = await makePdf(['Invoice Alpha 2026', 'Second Page Content'])
  const fd = new FormData()
  fd.append('file', makeFormFile(pdf, 'report.pdf'), 'report.pdf')

  const res = await fetch(`${BASE_URL}/api/pdf/to-word`, { method: 'POST', body: fd })
  assert.equal(res.status, 200)
  assert.equal(res.headers.get('x-converted-pages'), '2')

  const docxZip = await JSZip.loadAsync(Buffer.from(await res.arrayBuffer()))
  const docXml = await docxZip.file('word/document.xml').async('string')
  assert.match(docXml, /Invoice Alpha 2026/)
  assert.match(docXml, /Second Page Content/)

  // Blank PDF (no text) -> 400 OCR notice
  const blankPdf = await makePdf([''])
  const blankFd = new FormData()
  blankFd.append('file', makeFormFile(blankPdf, 'scanned.pdf'), 'scanned.pdf')
  const blankRes = await fetch(`${BASE_URL}/api/pdf/to-word`, { method: 'POST', body: blankFd })
  assert.equal(blankRes.status, 400)
})

test('PDF to Excel: produces valid XLSX with Extracted Data worksheet', async () => {
  const pdf = await makePdf(['Product   Price   Qty\nWidget    19.99   5'])
  const fd = new FormData()
  fd.append('file', makeFormFile(pdf, 'table.pdf'), 'table.pdf')

  const res = await fetch(`${BASE_URL}/api/pdf/excel`, { method: 'POST', body: fd })
  assert.equal(res.status, 200)
  assert.equal(res.headers.get('x-converted-pages'), '1')

  const wb = new ExcelJS.Workbook()
  await wb.xlsx.load(Buffer.from(await res.arrayBuffer()))
  const ws = wb.getWorksheet('Extracted Data')
  assert.ok(ws)
  const firstRowText = ws.getRow(1).values.join(' ')
  const secondRowText = ws.getRow(2).values.join(' ')
  assert.match(firstRowText, /Product/)
  assert.match(secondRowText, /Widget/)
})

test('Workflows: executes multi-step pipelines and blocks invalid sequences', async () => {
  const pdf1 = await makePdf(['Workflow Doc One'])
  const pdf2 = await makePdf(['Workflow Doc Two'])

  // 1) Merge -> Compress -> single PDF
  const fd1 = new FormData()
  fd1.append('files', makeFormFile(pdf1, 'one.pdf'), 'one.pdf')
  fd1.append('files', makeFormFile(pdf2, 'two.pdf'), 'two.pdf')
  fd1.append('steps', JSON.stringify([{ type: 'merge' }, { type: 'compress', level: 'balanced' }]))

  const res1 = await fetch(`${BASE_URL}/api/pdf/workflow/run`, { method: 'POST', body: fd1 })
  assert.equal(res1.status, 200)
  assert.equal(res1.headers.get('content-type'), 'application/pdf')
  assert.equal(res1.headers.get('x-steps-executed'), '2')
  const mergedCompressed = await PDFDocument.load(Buffer.from(await res1.arrayBuffer()))
  assert.equal(mergedCompressed.getPageCount(), 2)

  // 2) Merge -> Split (separate pages) -> Compress -> ZIP
  const fd2 = new FormData()
  fd2.append('files', makeFormFile(pdf1, 'one.pdf'), 'one.pdf')
  fd2.append('files', makeFormFile(pdf2, 'two.pdf'), 'two.pdf')
  fd2.append(
    'steps',
    JSON.stringify([
      { type: 'merge' },
      { type: 'split', mode: 'extract', pages: '1,2', separate: true },
      { type: 'compress', level: 'fast' },
    ]),
  )

  const res2 = await fetch(`${BASE_URL}/api/pdf/workflow/run`, { method: 'POST', body: fd2 })
  assert.equal(res2.status, 200)
  assert.equal(res2.headers.get('content-type'), 'application/zip')
  assert.equal(res2.headers.get('x-steps-executed'), '3')
  const zip2 = await JSZip.loadAsync(Buffer.from(await res2.arrayBuffer()))
  assert.equal(Object.keys(zip2.files).length, 2)

  // 3) Merge -> PDF to Word -> DOCX containing both docs' text
  const fd3 = new FormData()
  fd3.append('files', makeFormFile(pdf1, 'one.pdf'), 'one.pdf')
  fd3.append('files', makeFormFile(pdf2, 'two.pdf'), 'two.pdf')
  fd3.append('steps', JSON.stringify([{ type: 'merge' }, { type: 'to-word' }]))

  const res3 = await fetch(`${BASE_URL}/api/pdf/workflow/run`, { method: 'POST', body: fd3 })
  assert.equal(res3.status, 200)
  const docx3 = await JSZip.loadAsync(Buffer.from(await res3.arrayBuffer()))
  const xml3 = await docx3.file('word/document.xml').async('string')
  assert.match(xml3, /Workflow Doc One/)
  assert.match(xml3, /Workflow Doc Two/)

  // 4) Invalid: step after terminal conversion -> 400
  const fdBad = new FormData()
  fdBad.append('files', makeFormFile(pdf1, 'one.pdf'), 'one.pdf')
  fdBad.append('steps', JSON.stringify([{ type: 'to-word' }, { type: 'compress', level: 'balanced' }]))
  const badRes = await fetch(`${BASE_URL}/api/pdf/workflow/run`, { method: 'POST', body: fdBad })
  assert.equal(badRes.status, 400)

  // 5) Invalid: split on 2 files without merge -> 400
  const fdBadSplit = new FormData()
  fdBadSplit.append('files', makeFormFile(pdf1, 'one.pdf'), 'one.pdf')
  fdBadSplit.append('files', makeFormFile(pdf2, 'two.pdf'), 'two.pdf')
  fdBadSplit.append('steps', JSON.stringify([{ type: 'split', mode: 'ranges', pages: '1' }]))
  const badSplitRes = await fetch(`${BASE_URL}/api/pdf/workflow/run`, {
    method: 'POST',
    body: fdBadSplit,
  })
  assert.equal(badSplitRes.status, 400)

  // 6) Split (1 page) -> PDF to Excel -> valid XLSX
  const multiPagePdf = await makePdf(['Skip Page', 'Item    Cost\nPaper   12.50'])
  const fd4 = new FormData()
  fd4.append('files', makeFormFile(multiPagePdf, 'invoice.pdf'), 'invoice.pdf')
  fd4.append(
    'steps',
    JSON.stringify([
      { type: 'split', mode: 'extract', pages: '2', separate: false },
      { type: 'to-excel' },
    ]),
  )
  const res4 = await fetch(`${BASE_URL}/api/pdf/workflow/run`, { method: 'POST', body: fd4 })
  assert.equal(res4.status, 200)
  const wb4 = new ExcelJS.Workbook()
  await wb4.xlsx.load(Buffer.from(await res4.arrayBuffer()))
  const ws4 = wb4.getWorksheet('Extracted Data')
  assert.ok(ws4)
  assert.match(ws4.getRow(1).values.join(' '), /Item/)
})

// Minimal valid 1x1 PNG buffer
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64',
)

test('Rotate, Watermark, Edit, and Sign PDF endpoints', async () => {
  const pdf = await makePdf(['Page One Alpha', 'Page Two Beta'])

  // Rotate page 1 by 90 degrees
  const rotFd = new FormData()
  rotFd.append('file', makeFormFile(pdf, 'doc.pdf'), 'doc.pdf')
  rotFd.append('angle', '90')
  rotFd.append('pages', '1')
  const rotRes = await fetch(`${BASE_URL}/api/pdf/rotate`, { method: 'POST', body: rotFd })
  assert.equal(rotRes.status, 200)
  const rotDoc = await PDFDocument.load(Buffer.from(await rotRes.arrayBuffer()))
  assert.equal(rotDoc.getPage(0).getRotation().angle, 90)
  assert.equal(rotDoc.getPage(1).getRotation().angle, 0)

  // Watermark
  const wmFd = new FormData()
  wmFd.append('file', makeFormFile(pdf, 'doc.pdf'), 'doc.pdf')
  wmFd.append('text', 'CONFIDENTIAL')
  wmFd.append('position', 'diagonal')
  const wmRes = await fetch(`${BASE_URL}/api/pdf/watermark`, { method: 'POST', body: wmFd })
  assert.equal(wmRes.status, 200)
  const wmDoc = await PDFDocument.load(Buffer.from(await wmRes.arrayBuffer()))
  assert.equal(wmDoc.getPageCount(), 2)

  // Edit PDF (text + page numbers)
  const editFd = new FormData()
  editFd.append('file', makeFormFile(pdf, 'doc.pdf'), 'doc.pdf')
  editFd.append('text', 'APPROVED')
  editFd.append('addPageNumbers', 'true')
  const editRes = await fetch(`${BASE_URL}/api/pdf/edit`, { method: 'POST', body: editFd })
  assert.equal(editRes.status, 200)
  const editDoc = await PDFDocument.load(Buffer.from(await editRes.arrayBuffer()))
  assert.equal(editDoc.getPageCount(), 2)

  // Edit PDF rejects invalid options before producing a file.
  const invalidEditCases = [
    { field: 'fontSize', value: 'not-a-number' },
    { field: 'fontSize', value: '7' },
    { field: 'fontSize', value: '65' },
    { field: 'position', value: 'diagonal' },
    { field: 'pages', value: '1-10' },
    { field: 'text', value: 'x'.repeat(121) },
  ]
  for (const invalid of invalidEditCases) {
    const invalidFd = new FormData()
    invalidFd.append('file', makeFormFile(pdf, 'doc.pdf'), 'doc.pdf')
    invalidFd.append('text', 'APPROVED')
    invalidFd.append(invalid.field, invalid.value)
    const invalidRes = await fetch(`${BASE_URL}/api/pdf/edit`, { method: 'POST', body: invalidFd })
    assert.equal(invalidRes.status, 400, `Expected invalid ${invalid.field} to return 400`)
  }

  // Page numbers apply to every page even when the text stamp targets one page.
  const selectedPageFd = new FormData()
  selectedPageFd.append('file', makeFormFile(pdf, 'doc.pdf'), 'doc.pdf')
  selectedPageFd.append('text', 'ONLY PAGE ONE')
  selectedPageFd.append('pages', '1')
  selectedPageFd.append('addPageNumbers', 'true')
  const selectedPageRes = await fetch(`${BASE_URL}/api/pdf/edit`, { method: 'POST', body: selectedPageFd })
  assert.equal(selectedPageRes.status, 200)
  const selectedPageDoc = await PDFDocument.load(Buffer.from(await selectedPageRes.arrayBuffer()))
  assert.equal(selectedPageDoc.getPageCount(), 2)

  // Sign PDF
  const signFd = new FormData()
  signFd.append('file', makeFormFile(pdf, 'doc.pdf'), 'doc.pdf')
  signFd.append('signature', `data:image/png;base64,${TINY_PNG.toString('base64')}`)
  signFd.append('pages', 'all')
  const signRes = await fetch(`${BASE_URL}/api/pdf/sign`, { method: 'POST', body: signFd })
  assert.equal(signRes.status, 200)
  const signDoc = await PDFDocument.load(Buffer.from(await signRes.arrayBuffer()))
  assert.equal(signDoc.getPageCount(), 2)
})

test('JPG to PDF and PDF to JPG round-trip', async () => {
  const imgFd = new FormData()
  imgFd.append('files', makeFormFile(TINY_PNG, 'sample.png', 'image/png'), 'sample.png')
  imgFd.append('pageSize', 'a4')
  const imgRes = await fetch(`${BASE_URL}/api/pdf/jpg-to-pdf`, { method: 'POST', body: imgFd })
  assert.equal(imgRes.status, 200)
  const imgPdfBytes = Buffer.from(await imgRes.arrayBuffer())
  const imgDoc = await PDFDocument.load(imgPdfBytes)
  assert.equal(imgDoc.getPageCount(), 1)

  // PDF to JPG (1 page -> single JPEG, 2 pages -> ZIP)
  const jpgFd1 = new FormData()
  jpgFd1.append('file', makeFormFile(imgPdfBytes, 'one.pdf'), 'one.pdf')
  const jpgRes1 = await fetch(`${BASE_URL}/api/pdf/to-jpg`, { method: 'POST', body: jpgFd1 })
  assert.equal(jpgRes1.status, 200)
  assert.equal(jpgRes1.headers.get('content-type'), 'image/jpeg')
  const jpgBytes = Buffer.from(await jpgRes1.arrayBuffer())
  assert.equal(jpgBytes[0], 0xff)
  assert.equal(jpgBytes[1], 0xd8)

  const twoPagePdf = await makePdf(['Slide A', 'Slide B'])
  const jpgFd2 = new FormData()
  jpgFd2.append('file', makeFormFile(twoPagePdf, 'two.pdf'), 'two.pdf')
  const jpgRes2 = await fetch(`${BASE_URL}/api/pdf/to-jpg`, { method: 'POST', body: jpgFd2 })
  assert.equal(jpgRes2.status, 200)
  assert.equal(jpgRes2.headers.get('content-type'), 'application/zip')
  const jpgZip = await JSZip.loadAsync(Buffer.from(await jpgRes2.arrayBuffer()))
  assert.equal(Object.keys(jpgZip.files).length, 2)
})

test('Protect PDF and Unlock PDF round-trip', async () => {
  const pdf = await makePdf(['Secret Financial Statement'])

  const protFd = new FormData()
  protFd.append('file', makeFormFile(pdf, 'secret.pdf'), 'secret.pdf')
  protFd.append('password', 'DocuPass2026')
  const protRes = await fetch(`${BASE_URL}/api/pdf/protect`, { method: 'POST', body: protFd })
  assert.equal(protRes.status, 200)
  const lockedBytes = Buffer.from(await protRes.arrayBuffer())

  const loadedIgnoring = await PDFDocument.load(lockedBytes, { ignoreEncryption: true })
  assert.equal(loadedIgnoring.isEncrypted, true)

  // Wrong password -> 400
  const badUnlockFd = new FormData()
  badUnlockFd.append('file', makeFormFile(lockedBytes, 'locked.pdf'), 'locked.pdf')
  badUnlockFd.append('password', 'WrongPass')
  const badUnlockRes = await fetch(`${BASE_URL}/api/pdf/unlock`, { method: 'POST', body: badUnlockFd })
  assert.equal(badUnlockRes.status, 400)

  // Correct password -> unlocked PDF
  const unlockFd = new FormData()
  unlockFd.append('file', makeFormFile(lockedBytes, 'locked.pdf'), 'locked.pdf')
  unlockFd.append('password', 'DocuPass2026')
  const unlockRes = await fetch(`${BASE_URL}/api/pdf/unlock`, { method: 'POST', body: unlockFd })
  assert.equal(unlockRes.status, 200)
  const unlockedBytes = Buffer.from(await unlockRes.arrayBuffer())
  const unlockedDoc = await PDFDocument.load(unlockedBytes)
  assert.equal(unlockedDoc.isEncrypted, false)
  assert.equal(unlockedDoc.getPageCount(), 1)
})

test('Office, HTML, and Summarize PDF tools', async () => {
  // PDF to PPT
  const pdf = await makePdf([
    'Quarterly revenue increased by twenty percent across all regions. Customer retention stayed strong throughout the year.',
    'Engineering delivered faster document processing pipelines and expanded test automation coverage.',
  ])
  const pptFd = new FormData()
  pptFd.append('file', makeFormFile(pdf, 'report.pdf'), 'report.pdf')
  const pptRes = await fetch(`${BASE_URL}/api/pdf/to-ppt`, { method: 'POST', body: pptFd })
  assert.equal(pptRes.status, 200)
  const pptZip = await JSZip.loadAsync(Buffer.from(await pptRes.arrayBuffer()))
  assert.ok(pptZip.file('ppt/slides/slide1.xml'))
  assert.ok(pptZip.file('ppt/slides/slide2.xml'))

  // PPT to PDF
  const pptx = new PptxGenJS()
  const slide = pptx.addSlide()
  slide.addText('Hello Presentation PDF', { x: 1, y: 1, w: 6, h: 1 })
  const pptxBuf = Buffer.from(await pptx.write({ outputType: 'nodebuffer' }))
  const pptToPdfFd = new FormData()
  pptToPdfFd.append(
    'file',
    makeFormFile(
      pptxBuf,
      'deck.pptx',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    ),
    'deck.pptx',
  )
  const pptToPdfRes = await fetch(`${BASE_URL}/api/pdf/ppt-to-pdf`, { method: 'POST', body: pptToPdfFd })
  assert.equal(pptToPdfRes.status, 200)
  const pptPdfDoc = await PDFDocument.load(Buffer.from(await pptToPdfRes.arrayBuffer()))
  assert.equal(pptPdfDoc.getPageCount(), 1)

  // Word to PDF
  const docxDoc = new Document({
    sections: [{ children: [new Paragraph({ children: [new TextRun('Hello Word Document')] })] }],
  })
  const docxBuf = await Packer.toBuffer(docxDoc)
  const wordFd = new FormData()
  wordFd.append(
    'file',
    makeFormFile(
      docxBuf,
      'sample.docx',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ),
    'sample.docx',
  )
  const wordRes = await fetch(`${BASE_URL}/api/pdf/word-to-pdf`, { method: 'POST', body: wordFd })
  assert.equal(wordRes.status, 200)
  const wordPdfDoc = await PDFDocument.load(Buffer.from(await wordRes.arrayBuffer()))
  assert.equal(wordPdfDoc.getPageCount(), 1)

  // Excel to PDF
  const wb = new ExcelJS.Workbook()
  const ws = wb.addWorksheet('Sales')
  ws.addRow(['Region', 'Amount'])
  ws.addRow(['North', 500])
  const xlsxBuf = Buffer.from(await wb.xlsx.writeBuffer())
  const excelFd = new FormData()
  excelFd.append(
    'file',
    makeFormFile(
      xlsxBuf,
      'sales.xlsx',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ),
    'sales.xlsx',
  )
  const excelRes = await fetch(`${BASE_URL}/api/pdf/excel-to-pdf`, { method: 'POST', body: excelFd })
  assert.equal(excelRes.status, 200)
  const excelPdfDoc = await PDFDocument.load(Buffer.from(await excelRes.arrayBuffer()))
  assert.equal(excelPdfDoc.getPageCount(), 1)

  // HTML to PDF
  const htmlFd = new FormData()
  htmlFd.append('html', '<h1>Invoice</h1><p>Total due: $120</p>')
  const htmlRes = await fetch(`${BASE_URL}/api/pdf/html-to-pdf`, { method: 'POST', body: htmlFd })
  assert.equal(htmlRes.status, 200)
  const htmlPdfDoc = await PDFDocument.load(Buffer.from(await htmlRes.arrayBuffer()))
  assert.equal(htmlPdfDoc.getPageCount(), 1)

  // Summarize PDF
  const sumFd = new FormData()
  sumFd.append('file', makeFormFile(pdf, 'summary.pdf'), 'summary.pdf')
  const sumRes = await fetch(`${BASE_URL}/api/pdf/summarize`, { method: 'POST', body: sumFd })
  assert.equal(sumRes.status, 200)
  const sumJson = await sumRes.json()
  assert.equal(sumJson.pages, 2)
  assert.ok(sumJson.wordCount > 10)
  assert.ok(Array.isArray(sumJson.summaryPoints) && sumJson.summaryPoints.length > 0)
})

test('Target-KB compression and Merge Identity Documents endpoints', async () => {
  const pdf = await makePdf(['Target KB Certificate Page 1', 'Supporting Page 2'])

  // 1) Valid target-KB compression (100 KB)
  const targetFd = new FormData()
  targetFd.append('file', makeFormFile(pdf, 'certificate.pdf'), 'certificate.pdf')
  targetFd.append('targetKb', '100')
  const targetRes = await fetch(`${BASE_URL}/api/pdf/compress-target`, { method: 'POST', body: targetFd })
  assert.equal(targetRes.status, 200)
  assert.equal(targetRes.headers.get('content-type'), 'application/pdf')
  assert.ok(['true', 'false'].includes(targetRes.headers.get('x-target-met') || ''))
  const targetDoc = await PDFDocument.load(Buffer.from(await targetRes.arrayBuffer()))
  assert.equal(targetDoc.getPageCount(), 2)

  // Invalid targetKb (< 10) -> 400
  const badTargetFd = new FormData()
  badTargetFd.append('file', makeFormFile(pdf, 'certificate.pdf'), 'certificate.pdf')
  badTargetFd.append('targetKb', '2')
  const badTargetRes = await fetch(`${BASE_URL}/api/pdf/compress-target`, { method: 'POST', body: badTargetFd })
  assert.equal(badTargetRes.status, 400)

  // 2) Merge Identity Documents (mixed PNG + PDF onto single A4 sheet and separate pages)
  const singlePagePdf = await makePdf(['ID Card Front Side'])
  const singleSheetFd = new FormData()
  singleSheetFd.append('files', makeFormFile(singlePagePdf, 'id_front.pdf'), 'id_front.pdf')
  singleSheetFd.append('files', makeFormFile(TINY_PNG, 'id_back.png', 'image/png'), 'id_back.png')
  singleSheetFd.append('layout', 'single-a4-sheet')

  const singleSheetRes = await fetch(`${BASE_URL}/api/pdf/merge-identity`, { method: 'POST', body: singleSheetFd })
  assert.equal(singleSheetRes.status, 200)
  assert.equal(singleSheetRes.headers.get('x-merged-items'), '2')
  assert.equal(singleSheetRes.headers.get('x-converted-pages'), '1')
  const sheetDoc = await PDFDocument.load(Buffer.from(await singleSheetRes.arrayBuffer()))
  assert.equal(sheetDoc.getPageCount(), 1)

  const sepFd = new FormData()
  sepFd.append('files', makeFormFile(singlePagePdf, 'id_front.pdf'), 'id_front.pdf')
  sepFd.append('files', makeFormFile(TINY_PNG, 'id_back.png', 'image/png'), 'id_back.png')
  sepFd.append('layout', 'separate-pages')
  const sepRes = await fetch(`${BASE_URL}/api/pdf/merge-identity`, { method: 'POST', body: sepFd })
  assert.equal(sepRes.status, 200)
  assert.equal(sepRes.headers.get('x-converted-pages'), '2')
  const sepDoc = await PDFDocument.load(Buffer.from(await sepRes.arrayBuffer()))
  assert.equal(sepDoc.getPageCount(), 2)
})
