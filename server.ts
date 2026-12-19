import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import zlib from 'node:zlib'
import express, { type Request, type Response, type NextFunction } from 'express'
import multer from 'multer'
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFNumber, PDFRawStream } from 'pdf-lib'
import JSZip from 'jszip'
import { Document, Packer, Paragraph, TextRun, PageBreak, AlignmentType } from 'docx'
import ExcelJS from 'exceljs'
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs'
import { registerExtraPdfRoutes } from './pdfToolsExtra.ts'
import { getIndexableSitemapEntries, injectRouteSeoIntoHtml } from './shared/seoHtml.mjs'
import {
  SECURITY_CONFIG,
  UploadFilterError,
  apiOriginCheckMiddleware,
  buildContentDisposition,
  createRateLimiter,
  createUploadFileFilter,
  escapeXml,
  getClientIp,
  heavyConcurrencyGuard,
  inspectPdfSecurity,
  logSecurityEvent,
  sanitizeOutputFilename,
  sanitizeSitemapBaseUrl,
  scanUploadedBuffer,
  securityHeadersMiddleware,
} from './server/security.ts'

pdfjsLib.GlobalWorkerOptions.workerSrc = pathToFileURL(
  path.resolve('node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs'),
).href

const MAX_FILE_SIZE = SECURITY_CONFIG.maxFileSize
const MAX_TOTAL_SIZE = SECURITY_CONFIG.maxTotalUploadSize
const MAX_PAGES = SECURITY_CONFIG.maxPdfPages

function makeUploader(allowedExtensions: string[], allowedMimes: string[], maxFiles: number) {
  return multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: MAX_FILE_SIZE,
      files: maxFiles,
      fields: 20,
      fieldSize: 2 * 1024 * 1024,
    },
    fileFilter: createUploadFileFilter(allowedExtensions, allowedMimes),
  })
}

const uploadPdfSingle = makeUploader(['.pdf'], ['application/pdf', 'application/x-pdf'], 1)
const uploadPdfMany = makeUploader(
  ['.pdf'],
  ['application/pdf', 'application/x-pdf'],
  SECURITY_CONFIG.maxFilesPerRequest,
)
const uploadImagesMany = makeUploader(
  ['.jpg', '.jpeg', '.png'],
  ['image/jpeg', 'image/jpg', 'image/png'],
  SECURITY_CONFIG.maxFilesPerRequest,
)
const uploadIdentityMany = makeUploader(
  ['.jpg', '.jpeg', '.png', '.pdf'],
  ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf', 'application/x-pdf'],
  SECURITY_CONFIG.maxFilesPerRequest,
)
const uploadDocxSingle = makeUploader(
  ['.docx'],
  ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/zip'],
  1,
)
const uploadXlsxSingle = makeUploader(
  ['.xlsx'],
  ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/zip'],
  1,
)
const uploadPptxSingle = makeUploader(
  ['.pptx'],
  ['application/vnd.openxmlformats-officedocument.presentationml.presentation', 'application/zip'],
  1,
)
const uploadHtmlSingle = makeUploader(['.html', '.htm'], ['text/html', 'text/plain'], 1)

class HttpError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

function sanitizeFilename(name: string | undefined): string {
  return sanitizeOutputFilename(name, 'document')
}

function isPdfBuffer(buf: Buffer): boolean {
  return buf.length >= 5 && buf.subarray(0, 5).toString('latin1') === '%PDF-'
}

async function loadPdfOrThrow(data: Buffer): Promise<PDFDocument> {
  if (data.length > MAX_FILE_SIZE) {
    throw new HttpError(413, 'Individual file exceeds 25 MB.')
  }
  const scan = await scanUploadedBuffer(data)
  if (!scan.clean) {
    throw new HttpError(400, scan.reason)
  }
  const sec = inspectPdfSecurity(data)
  if (!sec.ok) {
    throw new HttpError(400, sec.reason)
  }
  let doc: PDFDocument
  try {
    doc = await PDFDocument.load(data, { ignoreEncryption: true })
  } catch {
    throw new HttpError(400, 'Invalid PDF file.')
  }
  if (doc.isEncrypted) {
    throw new HttpError(400, 'Password-protected PDFs are unsupported.')
  }
  const forbiddenNames = new Set([
    PDFName.of('JavaScript'),
    PDFName.of('JS'),
    PDFName.of('Launch'),
    PDFName.of('RichMedia'),
    PDFName.of('SubmitForm'),
    PDFName.of('ImportData'),
  ])
  const visitedObjects = new WeakSet<object>()
  const inspectPdfObject = (value: unknown, depth = 0): void => {
    if (!value || typeof value !== 'object' || depth > 25) return
    if (visitedObjects.has(value)) return
    visitedObjects.add(value)

    if (value instanceof PDFName) {
      if (forbiddenNames.has(value)) {
        throw new HttpError(400, 'PDF contains active scripts or launch actions that are blocked for security.')
      }
      return
    }
    if (value instanceof PDFDict) {
      for (const [k, v] of value.entries()) {
        if (forbiddenNames.has(k)) {
          throw new HttpError(400, 'PDF contains active scripts or launch actions that are blocked for security.')
        }
        inspectPdfObject(v, depth + 1)
      }
      return
    }
    if (value instanceof PDFArray) {
      for (let i = 0; i < value.size(); i++) {
        inspectPdfObject(value.get(i), depth + 1)
      }
    }
  }
  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    inspectPdfObject(obj, 0)
  }
  const pageCount = doc.getPageCount()
  if (pageCount < 1) {
    throw new HttpError(400, 'Malformed PDF: document contains no pages.')
  }
  if (pageCount > MAX_PAGES) {
    throw new HttpError(413, `Maximum ${MAX_PAGES} pages allowed.`)
  }
  return doc
}

interface PageRange {
  start: number
  end: number
}

function parsePageRanges(pagesStr: string, totalPages: number): PageRange[] {
  if (!pagesStr || !pagesStr.trim()) {
    throw new HttpError(400, 'No pages specified.')
  }

  const ranges: PageRange[] = []
  const seenPages = new Set<number>()

  for (const rawPart of pagesStr.split(',')) {
    const part = rawPart.trim()
    if (!part) continue

    let start: number
    let end: number

    if (part.includes('-')) {
      const idx = part.indexOf('-')
      const startStr = part.slice(0, idx).trim()
      const endStr = part.slice(idx + 1).trim()
      if (!/^\d+$/.test(startStr) || !/^\d+$/.test(endStr)) {
        throw new HttpError(400, `Invalid page range: ${part}`)
      }
      start = Number(startStr)
      end = Number(endStr)
    } else {
      if (!/^\d+$/.test(part)) {
        throw new HttpError(400, `Invalid page: ${part}`)
      }
      start = Number(part)
      end = start
    }

    if (start < 1 || end > totalPages || start > end) {
      throw new HttpError(400, `Page range ${start}-${end} is out of bounds (1-${totalPages}).`)
    }

    for (let p = start; p <= end; p++) {
      if (seenPages.has(p)) {
        throw new HttpError(400, `Duplicate page: ${p}`)
      }
      seenPages.add(p)
    }

    ranges.push({ start, end })
  }

  if (ranges.length === 0) {
    throw new HttpError(400, 'No pages specified.')
  }

  return ranges
}

async function copyPagesToPdf(sourceDoc: PDFDocument, pageIndices: number[]): Promise<Uint8Array> {
  const outDoc = await PDFDocument.create()
  const copied = await outDoc.copyPages(sourceDoc, pageIndices)
  for (const page of copied) {
    outDoc.addPage(page)
  }
  return outDoc.save()
}

interface ExtractedWord {
  text: string
  x: number
  y: number
  width: number
  height: number
}

interface ExtractedLine {
  text: string
  y: number
  height: number
  words: ExtractedWord[]
}

interface ExtractedPage {
  width: number
  height: number
  lines: ExtractedLine[]
  paragraphs: ExtractedLine[][]
}

async function extractPdfTextPages(data: Buffer): Promise<ExtractedPage[]> {
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(data),
    useSystemFonts: true,
    isEvalSupported: false,
    verbosity: 0,
    standardFontDataUrl:
      pathToFileURL(path.resolve('node_modules/pdfjs-dist/standard_fonts')).href + '/',
  })

  const pdfDoc = await loadingTask.promise
  const pages: ExtractedPage[] = []

  try {
    for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
      const page = await pdfDoc.getPage(pageNum)
      const viewport = page.getViewport({ scale: 1.0 })
      const textContent = await page.getTextContent()

      const rawWords: ExtractedWord[] = []
      for (const item of textContent.items) {
        if (!('str' in item)) continue
        const str = item.str
        if (!str || !str.trim()) continue
        const tx = item.transform
        const x = tx[4] ?? 0
        // Convert PDF bottom-up y to top-down y
        const y = viewport.height - (tx[5] ?? 0)
        const height = Math.max(Math.abs(tx[3] ?? 10), item.height || 10)
        rawWords.push({
          text: str.trim(),
          x,
          y,
          width: item.width || 0,
          height,
        })
      }

      // Sort top-to-bottom, then left-to-right
      rawWords.sort((a, b) => {
        const dy = a.y - b.y
        if (Math.abs(dy) > 3) return dy
        return a.x - b.x
      })

      // Group words into lines by y proximity
      const lines: ExtractedLine[] = []
      for (const word of rawWords) {
        const lastLine = lines[lines.length - 1]
        if (lastLine && Math.abs(word.y - lastLine.y) <= Math.max(3, lastLine.height * 0.45)) {
          lastLine.words.push(word)
        } else {
          lines.push({
            text: '',
            y: word.y,
            height: word.height,
            words: [word],
          })
        }
      }

      for (const line of lines) {
        line.words.sort((a, b) => a.x - b.x)
        line.text = line.words.map((w) => w.text).join(' ')
      }

      // Group lines into paragraphs
      const paragraphs: ExtractedLine[][] = []
      if (lines.length > 0) {
        let currentPara: ExtractedLine[] = [lines[0]]
        for (let i = 1; i < lines.length; i++) {
          const prev = lines[i - 1]
          const next = lines[i]
          const gap = next.y - prev.y
          const lineH = Math.max(prev.height, 10)
          if (gap > 1.8 * lineH) {
            paragraphs.push(currentPara)
            currentPara = [next]
          } else {
            currentPara.push(next)
          }
        }
        paragraphs.push(currentPara)
      }

      pages.push({
        width: viewport.width,
        height: viewport.height,
        lines,
        paragraphs,
      })
    }
  } finally {
    await pdfDoc.destroy()
  }

  return pages
}

function buildRowsFromExtractedPage(page: ExtractedPage): string[][] {
  if (page.lines.length === 0) return []

  // Cluster x positions across the page to align tabular columns
  const allX = page.lines.flatMap((l) => l.words.map((w) => w.x)).sort((a, b) => a - b)
  const colStarts: number[] = []
  const colTolerance = 18
  for (const x of allX) {
    if (colStarts.length === 0 || x - colStarts[colStarts.length - 1] > colTolerance) {
      colStarts.push(x)
    }
  }

  const rows: string[][] = []
  for (const line of page.lines) {
    if (colStarts.length <= 1) {
      rows.push([line.text])
      continue
    }
    const row = Array.from({ length: colStarts.length }, () => '')
    for (const word of line.words) {
      let bestCol = 0
      let bestDist = Infinity
      for (let c = 0; c < colStarts.length; c++) {
        const dist = Math.abs(word.x - colStarts[c])
        if (dist < bestDist) {
          bestDist = dist
          bestCol = c
        }
      }
      row[bestCol] = row[bestCol] ? `${row[bestCol]} ${word.text}` : word.text
    }
    // Trim trailing empty cells
    while (row.length > 0 && row[row.length - 1] === '') {
      row.pop()
    }
    if (row.length > 0) {
      rows.push(row)
    }
  }
  return rows
}

interface PdfItem {
  name: string
  buffer: Buffer
  mimeType: string
}

interface WorkflowStepInput {
  type: 'merge' | 'split' | 'compress' | 'to-word' | 'to-excel'
  level?: 'fast' | 'balanced' | 'maximum'
  mode?: 'ranges' | 'extract'
  pages?: string
  separate?: boolean
}

const PDF_MIME = 'application/pdf'
const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

async function mergePdfBuffers(items: PdfItem[]): Promise<PdfItem> {
  if (items.length < 2) {
    throw new HttpError(400, 'Select at least two PDF files.')
  }

  const mergedDoc = await PDFDocument.create()
  let totalSize = 0
  let totalPages = 0

  for (const item of items) {
    totalSize += item.buffer.length
    if (item.buffer.length > MAX_FILE_SIZE) {
      throw new HttpError(413, 'Individual file exceeds 25 MB.')
    }
    if (totalSize > MAX_TOTAL_SIZE) {
      throw new HttpError(413, 'Total upload exceeds 50 MB.')
    }

    const srcDoc = await loadPdfOrThrow(item.buffer)
    totalPages += srcDoc.getPageCount()
    if (totalPages > MAX_PAGES) {
      throw new HttpError(413, 'Maximum 300 pages allowed.')
    }

    const copiedPages = await mergedDoc.copyPages(srcDoc, srcDoc.getPageIndices())
    for (const page of copiedPages) {
      mergedDoc.addPage(page)
    }
  }

  const mergedBytes = await mergedDoc.save()
  return {
    name: 'merged.pdf',
    buffer: Buffer.from(mergedBytes),
    mimeType: PDF_MIME,
  }
}

async function splitPdfItem(
  item: PdfItem,
  mode: string,
  pagesStr: string,
  separateFlag: boolean,
): Promise<PdfItem[]> {
  const doc = await loadPdfOrThrow(item.buffer)
  const totalPages = doc.getPageCount()

  if (totalPages > MAX_PAGES) {
    throw new HttpError(413, 'Maximum 300 pages allowed.')
  }

  const pageRanges = parsePageRanges(pagesStr, totalPages)
  const outputs: Array<{ start: number; end: number; bytes: Uint8Array }> = []

  if (mode === 'ranges') {
    for (const { start, end } of pageRanges) {
      const indices: number[] = []
      for (let p = start; p <= end; p++) indices.push(p - 1)
      const bytes = await copyPagesToPdf(doc, indices)
      outputs.push({ start, end, bytes })
    }
  } else if (mode === 'extract') {
    if (separateFlag) {
      for (const { start, end } of pageRanges) {
        for (let p = start; p <= end; p++) {
          const bytes = await copyPagesToPdf(doc, [p - 1])
          outputs.push({ start: p, end: p, bytes })
        }
      }
    } else {
      const indices: number[] = []
      for (const { start, end } of pageRanges) {
        for (let p = start; p <= end; p++) indices.push(p - 1)
      }
      const bytes = await copyPagesToPdf(doc, indices)
      outputs.push({ start: 1, end: totalPages, bytes })
    }
  } else {
    throw new HttpError(400, "Invalid mode. Use 'ranges' or 'extract'.")
  }

  const baseName = sanitizeFilename(item.name)
  const usedNames = new Set<string>()
  const resultItems: PdfItem[] = []

  for (const { start, end, bytes } of outputs) {
    let suggested: string
    if (mode === 'ranges') {
      suggested = `${baseName}_pages_${start}-${end}.pdf`
    } else if (separateFlag) {
      suggested = `${baseName}_page_${start}.pdf`
    } else {
      suggested = `${baseName}_extracted.pdf`
    }

    let finalName = suggested
    let counter = 1
    while (usedNames.has(finalName)) {
      finalName = `${baseName}_${counter}.pdf`
      counter++
    }
    usedNames.add(finalName)
    resultItems.push({
      name: finalName,
      buffer: Buffer.from(bytes),
      mimeType: PDF_MIME,
    })
  }

  return resultItems
}

async function compressPdfItem(
  item: PdfItem,
  level: string,
): Promise<{ item: PdfItem; originalSize: number; outputSize: number; saved: number }> {
  const levelMap: Record<string, number> = {
    fast: 1,
    balanced: 6,
    maximum: 9,
  }
  if (!(level in levelMap)) {
    throw new HttpError(400, "Invalid compression level. Use 'fast', 'balanced', or 'maximum'.")
  }

  const doc = await loadPdfOrThrow(item.buffer)
  const totalPages = doc.getPageCount()
  if (totalPages > MAX_PAGES) {
    throw new HttpError(413, 'Maximum 300 pages allowed.')
  }

  const zlibLevel = levelMap[level]

  for (const [ref, obj] of doc.context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream)) continue
    const filter = obj.dict.get(PDFName.of('Filter'))
    if (!filter) {
      const compressedStream = zlib.deflateSync(obj.contents, { level: zlibLevel })
      if (compressedStream.length < obj.contents.length) {
        const newDict = obj.dict.clone(doc.context)
        newDict.set(PDFName.of('Filter'), PDFName.of('FlateDecode'))
        newDict.set(PDFName.of('Length'), PDFNumber.of(compressedStream.length))
        doc.context.assign(ref, PDFRawStream.of(newDict, compressedStream))
      }
    } else if (filter === PDFName.of('FlateDecode') && level === 'maximum') {
      try {
        const inflated = zlib.inflateSync(obj.contents)
        const recompressed = zlib.deflateSync(inflated, { level: zlibLevel })
        if (recompressed.length < obj.contents.length) {
          const newDict = obj.dict.clone(doc.context)
          newDict.set(PDFName.of('Length'), PDFNumber.of(recompressed.length))
          doc.context.assign(ref, PDFRawStream.of(newDict, recompressed))
        }
      } catch {
        // Skip streams with non-standard predictors or decode params
      }
    }
  }

  let compressedBytes: Buffer
  try {
    compressedBytes = Buffer.from(
      await doc.save({
        useObjectStreams: level !== 'fast',
      }),
    )
  } catch {
    throw new HttpError(400, 'Malformed or corrupted PDF cannot be processed.')
  }

  const originalSize = item.buffer.length
  let finalBuffer: Buffer = compressedBytes
  let outputSize = compressedBytes.length
  let saved = 0

  if (outputSize >= originalSize) {
    finalBuffer = item.buffer
    outputSize = originalSize
    saved = 0
  } else {
    saved = Math.round((1 - outputSize / originalSize) * 100)
  }

  try {
    const verifyDoc = await PDFDocument.load(finalBuffer, { ignoreEncryption: true })
    if (verifyDoc.getPageCount() !== totalPages) {
      throw new HttpError(400, 'Compressed PDF failed integrity verification: page count mismatch.')
    }
  } catch (err) {
    if (err instanceof HttpError) throw err
    throw new HttpError(400, 'Compressed PDF failed integrity verification.')
  }

  const baseName = sanitizeFilename(item.name)
  return {
    item: {
      name: `${baseName}_${level}.pdf`,
      buffer: finalBuffer,
      mimeType: PDF_MIME,
    },
    originalSize,
    outputSize,
    saved,
  }
}

async function pdfToWordItem(
  item: PdfItem,
): Promise<{ item: PdfItem; originalSize: number; outputSize: number; totalPages: number }> {
  const pdfDoc = await loadPdfOrThrow(item.buffer)
  const totalPages = pdfDoc.getPageCount()
  if (totalPages > MAX_PAGES) {
    throw new HttpError(413, 'Maximum 300 pages allowed.')
  }

  const pagesContent = await extractPdfTextPages(item.buffer)
  const totalWords = pagesContent.reduce(
    (acc, p) =>
      acc +
      p.lines.reduce((lineAcc, line) => lineAcc + line.text.split(/\s+/).filter(Boolean).length, 0),
    0,
  )

  if (totalWords === 0) {
    throw new HttpError(
      400,
      'Scanned or image-only PDF: text could not be extracted. OCR is required for this document.',
    )
  }

  const children: Paragraph[] = []
  pagesContent.forEach((pc, pageIndex) => {
    if (pageIndex > 0) {
      children.push(new Paragraph({ children: [new PageBreak()] }))
    }
    for (const para of pc.paragraphs) {
      para.forEach((line, lineIndex) => {
        children.push(
          new Paragraph({
            alignment: AlignmentType.LEFT,
            children: [
              new TextRun({
                text: line.text,
                bold: lineIndex === 0,
              }),
            ],
          }),
        )
      })
    }
  })

  const doc = new Document({
    title: pdfDoc.getTitle() || undefined,
    creator: pdfDoc.getAuthor() || undefined,
    subject: pdfDoc.getSubject() || undefined,
    sections: [
      {
        children,
      },
    ],
  })

  const docxBuffer = await Packer.toBuffer(doc)
  const baseName = sanitizeFilename(item.name)

  return {
    item: {
      name: `${baseName}_word.docx`,
      buffer: docxBuffer,
      mimeType: DOCX_MIME,
    },
    originalSize: item.buffer.length,
    outputSize: docxBuffer.length,
    totalPages,
  }
}

async function pdfToExcelItem(
  item: PdfItem,
): Promise<{ item: PdfItem; originalSize: number; outputSize: number; totalPages: number }> {
  const pdfDoc = await loadPdfOrThrow(item.buffer)
  const totalPages = pdfDoc.getPageCount()
  if (totalPages > MAX_PAGES) {
    throw new HttpError(413, 'Maximum 300 pages allowed.')
  }

  const pagesContent = await extractPdfTextPages(item.buffer)
  const workbook = new ExcelJS.Workbook()
  const worksheet = workbook.addWorksheet('Extracted Data')

  let currentRow = 1
  for (let i = 0; i < pagesContent.length; i++) {
    const rows = buildRowsFromExtractedPage(pagesContent[i])
    if (rows.length === 0) continue
    if (currentRow > 1) {
      currentRow += 1
    }
    for (const rowValues of rows) {
      const row = worksheet.getRow(currentRow)
      rowValues.forEach((val, colIdx) => {
        row.getCell(colIdx + 1).value = val
      })
      currentRow += 1
    }
  }

  worksheet.columns.forEach((column) => {
    let maxLen = 10
    column.eachCell?.({ includeEmpty: false }, (cell) => {
      const val = cell.value == null ? '' : String(cell.value)
      if (val.length + 2 > maxLen) {
        maxLen = Math.min(val.length + 2, 60)
      }
    })
    column.width = maxLen
  })

  const xlsxArrayBuffer = await workbook.xlsx.writeBuffer()
  const xlsxBuffer = Buffer.from(xlsxArrayBuffer)
  const baseName = sanitizeFilename(item.name)

  return {
    item: {
      name: `${baseName}_excel.xlsx`,
      buffer: xlsxBuffer,
      mimeType: XLSX_MIME,
    },
    originalSize: item.buffer.length,
    outputSize: xlsxBuffer.length,
    totalPages,
  }
}

async function bundleItemsToZip(items: PdfItem[]): Promise<Buffer> {
  const zip = new JSZip()
  const usedNames = new Set<string>()
  for (const item of items) {
    let finalName = item.name
    let counter = 1
    while (usedNames.has(finalName)) {
      const extIdx = item.name.lastIndexOf('.')
      if (extIdx > 0) {
        finalName = `${item.name.slice(0, extIdx)}_${counter}${item.name.slice(extIdx)}`
      } else {
        finalName = `${item.name}_${counter}`
      }
      counter++
    }
    usedNames.add(finalName)
    zip.file(finalName, item.buffer)
  }

  return zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  })
}

async function createApp() {
  const app = express()
  const isProd = process.env.NODE_ENV === 'production'

  app.disable('x-powered-by')
  app.set('trust proxy', SECURITY_CONFIG.trustProxyHops)

  app.use((req: Request, res: Response, next: NextFunction) => {
    req.setTimeout(SECURITY_CONFIG.requestTimeoutMs)
    res.setTimeout(SECURITY_CONFIG.requestTimeoutMs, () => {
      if (!res.headersSent) {
        logSecurityEvent({
          event: 'processing_timeout',
          severity: 'warn',
          ip: getClientIp(req),
          method: req.method,
          path: req.path,
          status: 408,
        })
        res.status(408).json({ detail: 'Request processing timed out. Try a smaller document.' })
      }
    })
    next()
  })

  app.use(securityHeadersMiddleware(isProd))
  app.use(apiOriginCheckMiddleware())
  app.use(express.json({ limit: '512kb' }))

  const generalApiLimiter = createRateLimiter({
    name: 'general_api',
    windowMs: SECURITY_CONFIG.rateLimitWindowMs,
    maxRequests: SECURITY_CONFIG.rateLimitGeneralMax,
  })
  const heavyPdfLimiter = createRateLimiter({
    name: 'heavy_pdf',
    windowMs: SECURITY_CONFIG.rateLimitWindowMs,
    maxRequests: SECURITY_CONFIG.rateLimitHeavyPdfMax,
  })
  const unlockLimiter = createRateLimiter({
    name: 'pdf_unlock',
    windowMs: SECURITY_CONFIG.rateLimitWindowMs,
    maxRequests: SECURITY_CONFIG.rateLimitUnlockMax,
  })

  app.use('/api/', generalApiLimiter)

  app.get('/health', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store')
    res.json({ status: 'healthy', service: 'SimplPDF', mode: 'server' })
  })

  app.post(
    '/api/pdf/merge',
    heavyPdfLimiter,
    heavyConcurrencyGuard(),
    uploadPdfMany.array('files'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const files = (req.files as Express.Multer.File[] | undefined) || []
        const result = await mergePdfBuffers(
          files.map((f) => ({ name: f.originalname, buffer: f.buffer, mimeType: PDF_MIME })),
        )
        res.setHeader('Content-Type', result.mimeType)
        res.setHeader('Content-Disposition', buildContentDisposition(result.name))
        res.send(result.buffer)
      } catch (err) {
        next(err)
      }
    },
  )

  app.post(
    '/api/pdf/split/info',
    uploadPdfSingle.single('file'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const file = req.file
        if (!file) {
          throw new HttpError(400, 'Select a PDF file.')
        }
        const doc = await loadPdfOrThrow(file.buffer)
        res.json({ pages: doc.getPageCount() })
      } catch (err) {
        next(err)
      }
    },
  )

  app.post(
    '/api/pdf/split',
    heavyPdfLimiter,
    heavyConcurrencyGuard(),
    uploadPdfSingle.single('file'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const file = req.file
        if (!file) {
          throw new HttpError(400, 'Select a PDF file.')
        }

        const mode = String(req.body?.mode || '')
        const pagesStr = String(req.body?.pages || '')
        const separateFlag = ['true', '1', 'yes'].includes(String(req.body?.separate || 'false').toLowerCase())

        const items = await splitPdfItem(
          { name: file.originalname, buffer: file.buffer, mimeType: PDF_MIME },
          mode,
          pagesStr,
          separateFlag,
        )

        const baseName = sanitizeFilename(file.originalname)
        const zipBuffer = await bundleItemsToZip(items)

        res.setHeader('Content-Type', 'application/zip')
        res.setHeader('Content-Disposition', buildContentDisposition(`${baseName}_split.zip`))
        res.send(zipBuffer)
      } catch (err) {
        next(err)
      }
    },
  )

  app.post(
    '/api/pdf/compress',
    heavyPdfLimiter,
    heavyConcurrencyGuard(),
    uploadPdfSingle.single('file'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const file = req.file
        if (!file) {
          throw new HttpError(400, 'Select a PDF file.')
        }

        const level = String(req.body?.level || 'balanced')
        const result = await compressPdfItem(
          { name: file.originalname, buffer: file.buffer, mimeType: PDF_MIME },
          level,
        )

        res.setHeader('Content-Type', result.item.mimeType)
        res.setHeader('Content-Disposition', buildContentDisposition(result.item.name))
        res.setHeader('X-Original-Size', String(result.originalSize))
        res.setHeader('X-Output-Size', String(result.outputSize))
        res.setHeader('X-Saved-Percentage', String(result.saved))
        res.send(result.item.buffer)
      } catch (err) {
        next(err)
      }
    },
  )

  app.post(
    '/api/pdf/to-word',
    heavyPdfLimiter,
    heavyConcurrencyGuard(),
    uploadPdfSingle.single('file'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const file = req.file
        if (!file) {
          throw new HttpError(400, 'Select a PDF file.')
        }

        const result = await pdfToWordItem({
          name: file.originalname,
          buffer: file.buffer,
          mimeType: PDF_MIME,
        })

        res.setHeader('Content-Type', result.item.mimeType)
        res.setHeader('Content-Disposition', buildContentDisposition(result.item.name))
        res.setHeader('X-Original-Size', String(result.originalSize))
        res.setHeader('X-Output-Size', String(result.outputSize))
        res.setHeader('X-Converted-Pages', String(result.totalPages))
        res.send(result.item.buffer)
      } catch (err) {
        next(err)
      }
    },
  )

  app.post(
    '/api/pdf/excel',
    heavyPdfLimiter,
    heavyConcurrencyGuard(),
    uploadPdfSingle.single('file'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const file = req.file
        if (!file) {
          throw new HttpError(400, 'Select a PDF file.')
        }

        const result = await pdfToExcelItem({
          name: file.originalname,
          buffer: file.buffer,
          mimeType: PDF_MIME,
        })

        res.setHeader('Content-Type', result.item.mimeType)
        res.setHeader('Content-Disposition', buildContentDisposition(result.item.name))
        res.setHeader('X-Original-Size', String(result.originalSize))
        res.setHeader('X-Output-Size', String(result.outputSize))
        res.setHeader('X-Converted-Pages', String(result.totalPages))
        res.send(result.item.buffer)
      } catch (err) {
        next(err)
      }
    },
  )

  app.post(
    '/api/pdf/workflow/run',
    heavyPdfLimiter,
    heavyConcurrencyGuard(),
    uploadPdfMany.array('files'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const files = (req.files as Express.Multer.File[] | undefined) || []
        if (files.length === 0) {
          throw new HttpError(400, 'Upload at least one PDF file.')
        }

        let rawSteps: unknown
        try {
          const stepsJson = String(req.body?.steps || '[]')
          if (stepsJson.length > 16_384) {
            throw new HttpError(400, 'Workflow steps payload is too large.')
          }
          rawSteps = JSON.parse(stepsJson)
        } catch (parseErr) {
          if (parseErr instanceof HttpError) throw parseErr
          throw new HttpError(400, 'Invalid workflow steps payload.')
        }

        if (!Array.isArray(rawSteps) || rawSteps.length === 0) {
          throw new HttpError(400, 'Add at least one step to the workflow.')
        }
        if (rawSteps.length > 6) {
          throw new HttpError(400, 'Maximum 6 steps allowed per workflow.')
        }

        const allowedStepTypes = new Set(['merge', 'split', 'compress', 'to-word', 'to-excel'])
        const steps: WorkflowStepInput[] = rawSteps.map((entry, idx) => {
          if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
            throw new HttpError(400, `Step ${idx + 1}: Invalid step object.`)
          }
          const rec = entry as Record<string, unknown>
          const stepType = String(rec.type || '')
          if (!allowedStepTypes.has(stepType)) {
            throw new HttpError(400, `Step ${idx + 1}: Unsupported workflow step type.`)
          }
          const validated: WorkflowStepInput = { type: stepType as WorkflowStepInput['type'] }
          if (rec.level !== undefined) {
            const lvl = String(rec.level)
            if (!['fast', 'balanced', 'maximum'].includes(lvl)) {
              throw new HttpError(400, `Step ${idx + 1}: Invalid compression level.`)
            }
            validated.level = lvl as WorkflowStepInput['level']
          }
          if (rec.mode !== undefined) {
            const m = String(rec.mode)
            if (!['ranges', 'extract'].includes(m)) {
              throw new HttpError(400, `Step ${idx + 1}: Invalid split mode.`)
            }
            validated.mode = m as WorkflowStepInput['mode']
          }
          if (rec.pages !== undefined) {
            const p = String(rec.pages)
            if (p.length > 100) {
              throw new HttpError(400, `Step ${idx + 1}: Page range string is too long.`)
            }
            validated.pages = p
          }
          if (rec.separate !== undefined) {
            validated.separate = Boolean(rec.separate)
          }
          return validated
        })

        let totalSize = 0
        const currentItems: PdfItem[] = []
        for (const f of files) {
          totalSize += f.buffer.length
          if (f.buffer.length > MAX_FILE_SIZE) {
            throw new HttpError(413, 'Individual file exceeds 25 MB.')
          }
          if (totalSize > MAX_TOTAL_SIZE) {
            throw new HttpError(413, 'Total upload exceeds 50 MB.')
          }
          await loadPdfOrThrow(f.buffer)
          currentItems.push({
            name: f.originalname,
            buffer: f.buffer,
            mimeType: PDF_MIME,
          })
        }

        let pipeline: PdfItem[] = currentItems
        let terminated = false

        for (let idx = 0; idx < steps.length; idx++) {
          const step = steps[idx]
          if (terminated) {
            throw new HttpError(400, `Step ${idx + 1}: No steps can run after a Word or Excel conversion.`)
          }

          switch (step.type) {
            case 'merge': {
              if (pipeline.length < 2) {
                throw new HttpError(400, `Step ${idx + 1} (Merge PDF): Requires at least 2 PDF files.`)
              }
              const merged = await mergePdfBuffers(pipeline)
              pipeline = [merged]
              break
            }
            case 'split': {
              if (pipeline.length !== 1) {
                throw new HttpError(
                  400,
                  `Step ${idx + 1} (Split PDF): Requires exactly 1 PDF. Add a Merge step before Split when uploading multiple files.`,
                )
              }
              const mode = step.mode || 'ranges'
              const pages = String(step.pages || '')
              const separate = Boolean(step.separate)
              pipeline = await splitPdfItem(pipeline[0], mode, pages, separate)
              break
            }
            case 'compress': {
              const level = step.level || 'balanced'
              const compressedList: PdfItem[] = []
              for (const item of pipeline) {
                const resCompress = await compressPdfItem(item, level)
                compressedList.push(resCompress.item)
              }
              pipeline = compressedList
              break
            }
            case 'to-word': {
              const wordList: PdfItem[] = []
              for (const item of pipeline) {
                const resWord = await pdfToWordItem(item)
                wordList.push(resWord.item)
              }
              pipeline = wordList
              terminated = true
              break
            }
            case 'to-excel': {
              const excelList: PdfItem[] = []
              for (const item of pipeline) {
                const resExcel = await pdfToExcelItem(item)
                excelList.push(resExcel.item)
              }
              pipeline = excelList
              terminated = true
              break
            }
            default:
              throw new HttpError(400, `Step ${idx + 1}: Unsupported workflow step type.`)
          }
        }

        let finalBuffer: Buffer
        let finalMime: string
        let finalFilename: string

        if (pipeline.length === 1) {
          finalBuffer = pipeline[0].buffer
          finalMime = pipeline[0].mimeType
          finalFilename = sanitizeOutputFilename(pipeline[0].name, 'workflow_output') + path.extname(pipeline[0].name)
        } else {
          finalBuffer = await bundleItemsToZip(pipeline)
          finalMime = 'application/zip'
          finalFilename = 'workflow_output.zip'
        }

        res.setHeader('Content-Type', finalMime)
        res.setHeader('Content-Disposition', buildContentDisposition(finalFilename))
        res.setHeader('X-Original-Size', String(totalSize))
        res.setHeader('X-Output-Size', String(finalBuffer.length))
        res.setHeader('X-Steps-Executed', String(steps.length))
        res.setHeader('X-Output-Filename', finalFilename)
        res.send(finalBuffer)
      } catch (err) {
        next(err)
      }
    },
  )

  const sendSitemapXml = (req: Request, res: Response) => {
    const baseUrl = escapeXml(sanitizeSitemapBaseUrl(req))

    const entries = getIndexableSitemapEntries()

    let xml =
      `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n` +
      `        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n`
    for (const entry of entries) {
      const normalizedLoc = entry.path === '/' ? `${baseUrl}/` : `${baseUrl}${entry.path}`
      xml += `  <url>\n    <loc>${normalizedLoc}</loc>\n`
      if (entry.previewImage) {
        const imageLoc = `${baseUrl}${escapeXml(entry.previewImage.src)}`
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

    res.header('Content-Type', 'application/xml; charset=utf-8')
    res.send(xml)
  }

  app.get('/api/sitemap.xml', sendSitemapXml)

  app.get('/sitemap.xml', sendSitemapXml)

  app.get('/llms.txt', (_req: Request, res: Response) => {
    res.sendFile(path.resolve('frontend/public/llms.txt'))
  })

  app.get('/robots.txt', (_req: Request, res: Response) => {
    res.sendFile(path.resolve('frontend/public/robots.txt'))
  })

  app.get('/.well-known/security.txt', (_req: Request, res: Response) => {
    res.type('text/plain; charset=utf-8').sendFile(path.resolve('frontend/public/.well-known/security.txt'))
  })

  app.get('/BingSiteAuth.xml', (_req: Request, res: Response) => {
    res.sendFile(path.resolve('frontend/public/BingSiteAuth.xml'))
  })

  registerExtraPdfRoutes(app, {
    uploadPdfSingle,
    uploadImagesMany,
    uploadIdentityMany,
    uploadDocxSingle,
    uploadXlsxSingle,
    uploadPptxSingle,
    uploadHtmlSingle,
    heavyPdfLimiter,
    unlockLimiter,
    heavyConcurrencyGuard: heavyConcurrencyGuard(),
    HttpError,
    sanitizeFilename,
    isPdfBuffer,
    loadPdfOrThrow,
    parsePageRanges,
    extractPdfTextPages,
    bundleItemsToZip,
    compressPdfItem,
  })

  // API error handler — never expose internal stack traces, system file paths, or secrets
  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    const ip = getClientIp(req)
    if (err instanceof multer.MulterError) {
      const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400
      const detail =
        err.code === 'LIMIT_FILE_SIZE'
          ? 'Individual file exceeds 25 MB.'
          : err.code === 'LIMIT_FILE_COUNT'
            ? `Maximum ${SECURITY_CONFIG.maxFilesPerRequest} files allowed per request.`
            : 'Invalid file upload payload.'
      logSecurityEvent({
        event: 'invalid_file_upload',
        severity: 'warn',
        ip,
        method: req.method,
        path: req.path,
        status,
        detail: err.code,
      })
      res.status(status).json({ detail })
      return
    }
    if (err instanceof UploadFilterError) {
      logSecurityEvent({
        event: 'invalid_file_upload',
        severity: 'warn',
        ip,
        method: req.method,
        path: req.path,
        status: 400,
        detail: err.message,
      })
      res.status(400).json({ detail: err.message })
      return
    }
    if (err instanceof HttpError) {
      if (err.status >= 400) {
        logSecurityEvent({
          event: err.status === 413 ? 'oversized_request' : 'request_rejected',
          severity: err.status >= 500 ? 'high' : 'info',
          ip,
          method: req.method,
          path: req.path,
          status: err.status,
          detail: err.message,
        })
      }
      res.status(err.status).json({ detail: err.message })
      return
    }

    logSecurityEvent({
      event: 'unexpected_error',
      severity: 'high',
      ip,
      method: req.method,
      path: req.path,
      status: 500,
      detail: err instanceof Error ? err.name : 'UnknownError',
    })
    res.status(500).json({ detail: 'Unable to process document. Please verify the file and try again.' })
  })

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite')
    const vite = await createViteServer({
      root: path.resolve('frontend'),
      server: { middlewareMode: true },
      appType: 'custom',
    })
    app.use(vite.middlewares)
    app.get('*', async (req: Request, res: Response, next: NextFunction) => {
      try {
        const templatePath = path.resolve('frontend/index.html')
        const rawTemplate = await fs.promises.readFile(templatePath, 'utf8')
        const viteHtml = await vite.transformIndexHtml(req.originalUrl, rawTemplate)
        const finalHtml = injectRouteSeoIntoHtml(viteHtml, req.path)
        res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').end(finalHtml)
      } catch (err) {
        next(err)
      }
    })
  } else {
    const distDir = path.resolve('frontend/dist')
    app.use(express.static(distDir, { index: false }))
    app.get('*', (req: Request, res: Response) => {
      const cleanPath = req.path.replace(/^\/+|\/+$/g, '')
      const defaultHtml = path.join(distDir, 'index.html')
      if (!cleanPath || !/^[a-zA-Z0-9/_-]+$/.test(cleanPath) || cleanPath.includes('..')) {
        res.sendFile(defaultHtml)
        return
      }
      const candidates = [
        path.join(distDir, `${cleanPath}.html`),
        path.join(distDir, cleanPath, 'index.html'),
      ]
      const match = candidates.find((candidate) => {
        const resolved = path.resolve(candidate)
        return resolved.startsWith(distDir + path.sep) && fs.existsSync(resolved)
      })
      res.sendFile(match || defaultHtml)
    })
  }

  const port = Number(process.env.PORT) || 3000
  app.listen(port, '0.0.0.0', () => {
    console.log(`SimplPDF server listening on http://0.0.0.0:${port}`)
  })
}

createApp().catch((err) => {
  console.error('Failed to start SimplPDF server:', err)
  process.exit(1)
})
