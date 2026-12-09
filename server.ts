import path from 'node:path'
import { pathToFileURL } from 'node:url'
import zlib from 'node:zlib'
import express, { type Request, type Response, type NextFunction } from 'express'
import multer from 'multer'
import { PDFDocument, PDFName, PDFNumber, PDFRawStream } from 'pdf-lib'
import JSZip from 'jszip'
import { Document, Packer, Paragraph, TextRun, PageBreak, AlignmentType } from 'docx'
import ExcelJS from 'exceljs'
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs'
import { registerExtraPdfRoutes } from './pdfToolsExtra.ts'

pdfjsLib.GlobalWorkerOptions.workerSrc = pathToFileURL(
  path.resolve('node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs'),
).href

const MAX_FILE_SIZE = 25 * 1024 * 1024 // 25 MB
const MAX_TOTAL_SIZE = 50 * 1024 * 1024 // 50 MB
const MAX_PAGES = 300

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 50,
  },
})

class HttpError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

function sanitizeFilename(name: string | undefined): string {
  const base = path.basename(name || 'document')
  let cleaned = base.replace(/[^a-zA-Z0-9._-]/g, '_')
  if (cleaned.toLowerCase().endsWith('.pdf')) {
    cleaned = cleaned.slice(0, -4)
  }
  return cleaned || 'document'
}

function isPdfBuffer(buf: Buffer): boolean {
  return buf.length >= 5 && buf.subarray(0, 5).toString('latin1') === '%PDF-'
}

async function loadPdfOrThrow(data: Buffer): Promise<PDFDocument> {
  if (data.length > MAX_FILE_SIZE) {
    throw new HttpError(413, 'Individual file exceeds 25 MB.')
  }
  if (!isPdfBuffer(data)) {
    throw new HttpError(400, 'Invalid PDF file.')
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

  const compressedBytes = Buffer.from(
    await doc.save({
      useObjectStreams: level !== 'fast',
    }),
  )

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

  const verifyDoc = await PDFDocument.load(finalBuffer, { ignoreEncryption: true })
  if (verifyDoc.getPageCount() !== totalPages) {
    throw new HttpError(400, 'Compressed PDF failed integrity verification: page count mismatch.')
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
  app.use(express.json({ limit: '2mb' }))

  app.get('/health', (_req: Request, res: Response) => {
    res.json({ status: 'healthy', service: 'DocuTools' })
  })

  app.post('/api/pdf/merge', upload.array('files'), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const files = (req.files as Express.Multer.File[] | undefined) || []
      const result = await mergePdfBuffers(
        files.map((f) => ({ name: f.originalname, buffer: f.buffer, mimeType: PDF_MIME })),
      )
      res.setHeader('Content-Type', result.mimeType)
      res.setHeader('Content-Disposition', `attachment; filename="${result.name}"`)
      res.send(result.buffer)
    } catch (err) {
      next(err)
    }
  })

  app.post('/api/pdf/split/info', upload.single('file'), async (req: Request, res: Response, next: NextFunction) => {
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
  })

  app.post('/api/pdf/split', upload.single('file'), async (req: Request, res: Response, next: NextFunction) => {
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
      res.setHeader('Content-Disposition', `attachment; filename="${baseName}_split.zip"`)
      res.send(zipBuffer)
    } catch (err) {
      next(err)
    }
  })

  app.post('/api/pdf/compress', upload.single('file'), async (req: Request, res: Response, next: NextFunction) => {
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
      res.setHeader('Content-Disposition', `attachment; filename="${result.item.name}"`)
      res.setHeader('X-Original-Size', String(result.originalSize))
      res.setHeader('X-Output-Size', String(result.outputSize))
      res.setHeader('X-Saved-Percentage', String(result.saved))
      res.send(result.item.buffer)
    } catch (err) {
      next(err)
    }
  })

  app.post('/api/pdf/to-word', upload.single('file'), async (req: Request, res: Response, next: NextFunction) => {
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
      res.setHeader('Content-Disposition', `attachment; filename="${result.item.name}"`)
      res.setHeader('X-Original-Size', String(result.originalSize))
      res.setHeader('X-Output-Size', String(result.outputSize))
      res.setHeader('X-Converted-Pages', String(result.totalPages))
      res.send(result.item.buffer)
    } catch (err) {
      next(err)
    }
  })

  app.post('/api/pdf/excel', upload.single('file'), async (req: Request, res: Response, next: NextFunction) => {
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
      res.setHeader('Content-Disposition', `attachment; filename="${result.item.name}"`)
      res.setHeader('X-Original-Size', String(result.originalSize))
      res.setHeader('X-Output-Size', String(result.outputSize))
      res.setHeader('X-Converted-Pages', String(result.totalPages))
      res.send(result.item.buffer)
    } catch (err) {
      next(err)
    }
  })

  app.post('/api/pdf/workflow/run', upload.array('files'), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const files = (req.files as Express.Multer.File[] | undefined) || []
      if (files.length === 0) {
        throw new HttpError(400, 'Upload at least one PDF file.')
      }

      let rawSteps: unknown
      try {
        rawSteps = JSON.parse(String(req.body?.steps || '[]'))
      } catch {
        throw new HttpError(400, 'Invalid workflow steps payload.')
      }

      if (!Array.isArray(rawSteps) || rawSteps.length === 0) {
        throw new HttpError(400, 'Add at least one step to the workflow.')
      }
      if (rawSteps.length > 6) {
        throw new HttpError(400, 'Maximum 6 steps allowed per workflow.')
      }

      const steps = rawSteps as WorkflowStepInput[]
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
        finalFilename = pipeline[0].name
      } else {
        finalBuffer = await bundleItemsToZip(pipeline)
        finalMime = 'application/zip'
        finalFilename = 'workflow_output.zip'
      }

      res.setHeader('Content-Type', finalMime)
      res.setHeader('Content-Disposition', `attachment; filename="${finalFilename}"`)
      res.setHeader('X-Original-Size', String(totalSize))
      res.setHeader('X-Output-Size', String(finalBuffer.length))
      res.setHeader('X-Steps-Executed', String(steps.length))
      res.setHeader('X-Output-Filename', finalFilename)
      res.send(finalBuffer)
    } catch (err) {
      next(err)
    }
  })

  app.get('/api/sitemap.xml', (req: Request, res: Response) => {
    const protocol = req.protocol || 'https'
    const host = req.get('host') || 'doctools.app'
    const baseUrl = `${protocol}://${host}`
    const currentDate = new Date().toISOString().split('T')[0]

    const routes = [
      '/', '/merge', '/split', '/compress', '/to-word', '/to-excel',
      '/workflows', '/keyword-research', '/sitemap-generator', '/rotate',
      '/watermark', '/jpg-to-pdf', '/to-jpg', '/protect', '/unlock',
      '/to-ppt', '/word-to-pdf', '/excel-to-pdf', '/ppt-to-pdf',
      '/html-to-pdf', '/edit', '/sign', '/summarize', '/privacy', '/mobile'
    ]

    let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`
    for (const route of routes) {
      const priority = route === '/' ? '1.0' : route.includes('merge') || route.includes('compress') || route.includes('to-word') ? '0.9' : '0.8'
      xml += `  <url>\n    <loc>${baseUrl}${route}</loc>\n    <lastmod>${currentDate}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>${priority}</priority>\n  </url>\n`
    }
    xml += `</urlset>`

    res.header('Content-Type', 'application/xml')
    res.send(xml)
  })

  app.get('/sitemap.xml', (req: Request, res: Response) => {
    res.redirect('/api/sitemap.xml')
  })

  app.get('/llms.txt', (_req: Request, res: Response) => {
    res.sendFile(path.resolve('frontend/public/llms.txt'))
  })

  app.get('/robots.txt', (_req: Request, res: Response) => {
    res.sendFile(path.resolve('frontend/public/robots.txt'))
  })

  app.get('/BingSiteAuth.xml', (_req: Request, res: Response) => {
    res.sendFile(path.resolve('frontend/public/BingSiteAuth.xml'))
  })

  registerExtraPdfRoutes(app, {
    upload,
    HttpError,
    sanitizeFilename,
    isPdfBuffer,
    loadPdfOrThrow,
    parsePageRanges,
    extractPdfTextPages,
    bundleItemsToZip,
  })

  // API error handler
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(413).json({ detail: 'Individual file exceeds 25 MB.' })
        return
      }
      res.status(400).json({ detail: err.message })
      return
    }
    if (err instanceof HttpError) {
      res.status(err.status).json({ detail: err.message })
      return
    }
    const message = err instanceof Error ? err.message : 'Internal server error.'
    res.status(400).json({ detail: message })
  })

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite')
    const vite = await createViteServer({
      root: path.resolve('frontend'),
      server: { middlewareMode: true },
      appType: 'spa',
    })
    app.use(vite.middlewares)
  } else {
    const distDir = path.resolve('frontend/dist')
    app.use(express.static(distDir))
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'))
    })
  }

  const port = Number(process.env.PORT) || 3000
  app.listen(port, '0.0.0.0', () => {
    console.log(`DocuTools server listening on http://0.0.0.0:${port}`)
  })
}

createApp().catch((err) => {
  console.error('Failed to start DocuTools server:', err)
  process.exit(1)
})
