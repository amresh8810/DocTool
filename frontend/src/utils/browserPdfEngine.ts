import type { PDFDocument, PDFFont } from 'pdf-lib'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

const MAX_FILE_SIZE = 25 * 1024 * 1024
const MAX_TOTAL_SIZE = 50 * 1024 * 1024
const MAX_PAGES = 300
const MAX_RENDER_PAGES = 50
const MAX_HTML_BYTES = 512 * 1024

const PDF_MIME = 'application/pdf'
const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
const PPTX_MIME = 'application/vnd.openxmlformats-officedocument.presentationml.presentation'

class BrowserPdfError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'BrowserPdfError'
    this.status = status
  }
}

interface PdfItem {
  name: string
  bytes: Uint8Array
  mimeType: string
}

interface PageRange {
  start: number
  end: number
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

interface WorkflowStepInput {
  type: 'merge' | 'split' | 'compress' | 'to-word' | 'to-excel'
  level?: 'fast' | 'balanced' | 'maximum'
  mode?: 'ranges' | 'extract'
  pages?: string
  separate?: boolean
}

let pdfjsReady = false

async function getPdfJs() {
  const pdfjsLib = await import('pdfjs-dist')
  if (!pdfjsReady) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl
    pdfjsReady = true
  }
  return pdfjsLib
}

function sanitizeBaseName(rawName: string | undefined, fallback = 'document'): string {
  const base = String(rawName || fallback)
    .split(/[/\\]/)
    .pop() || fallback
  let cleaned = base.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/^\.+/, '')
  if (cleaned.toLowerCase().endsWith('.pdf')) {
    cleaned = cleaned.slice(0, -4)
  }
  cleaned = cleaned.replace(/^\.+/, '').slice(0, 80)
  return cleaned || fallback
}

function safeDownloadHeader(filename: string): string {
  const clean = filename.replace(/["\\;\r\n]/g, '_').slice(0, 120) || 'document.pdf'
  return `attachment; filename="${clean}"`
}

function sanitizePdfText(text: string): string {
  let out = ''
  for (const ch of text) {
    const code = ch.codePointAt(0) || 0
    if (code === 9 || code === 10 || code === 13) {
      out += ' '
    } else if (code >= 32 && code <= 255) {
      out += ch
    } else if (code === 8211 || code === 8212) {
      out += '-'
    } else if (code === 8216 || code === 8217) {
      out += "'"
    } else if (code === 8220 || code === 8221) {
      out += '"'
    } else if (code === 8226) {
      out += '*'
    } else {
      out += ' '
    }
  }
  return out
}

function isPdfHeader(bytes: Uint8Array): boolean {
  if (bytes.length < 8) return false
  return (
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  )
}

function isJpegSignature(bytes: Uint8Array): boolean {
  return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
}

function isPngSignature(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  )
}

function isZipSignature(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    ((bytes[2] === 0x03 && bytes[3] === 0x04) || (bytes[2] === 0x05 && bytes[3] === 0x06))
  )
}

async function readFileBytes(file: File): Promise<Uint8Array> {
  if (file.size <= 0) {
    throw new BrowserPdfError(400, `${file.name}: File appears to be empty.`)
  }
  if (file.size > MAX_FILE_SIZE) {
    throw new BrowserPdfError(413, 'Individual file exceeds 25 MB.')
  }
  const ab = await file.arrayBuffer()
  return new Uint8Array(ab)
}

async function loadPdfOrThrow(bytes: Uint8Array): Promise<PDFDocument> {
  if (!isPdfHeader(bytes)) {
    throw new BrowserPdfError(400, 'Invalid or corrupted PDF file.')
  }
  const { PDFDocument: PdfLibDoc } = await import('pdf-lib')
  try {
    const doc = await PdfLibDoc.load(bytes, { ignoreEncryption: false })
    if (doc.getPageCount() < 1) {
      throw new BrowserPdfError(400, 'Invalid or empty PDF document.')
    }
    if (doc.getPageCount() > MAX_PAGES) {
      throw new BrowserPdfError(413, `Maximum ${MAX_PAGES} pages allowed.`)
    }
    return doc
  } catch (err) {
    if (err instanceof BrowserPdfError) throw err
    const msg = err instanceof Error ? err.message : ''
    if (/encrypted/i.test(msg)) {
      throw new BrowserPdfError(400, 'This PDF is password-protected. Unlock it first.')
    }
    throw new BrowserPdfError(400, 'Invalid or corrupted PDF file.')
  }
}

function parsePageRanges(pagesStr: string, totalPages: number): PageRange[] {
  if (!pagesStr || !pagesStr.trim()) {
    throw new BrowserPdfError(400, 'No pages specified.')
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
        throw new BrowserPdfError(400, `Invalid page range: ${part}`)
      }
      start = Number(startStr)
      end = Number(endStr)
    } else {
      if (!/^\d+$/.test(part)) {
        throw new BrowserPdfError(400, `Invalid page: ${part}`)
      }
      start = Number(part)
      end = start
    }

    if (start < 1 || end > totalPages || start > end) {
      throw new BrowserPdfError(400, `Page range ${start}-${end} is out of bounds (1-${totalPages}).`)
    }

    for (let p = start; p <= end; p++) {
      if (seenPages.has(p)) {
        throw new BrowserPdfError(400, `Duplicate page: ${p}`)
      }
      seenPages.add(p)
    }

    ranges.push({ start, end })
  }

  if (ranges.length === 0) {
    throw new BrowserPdfError(400, 'No pages specified.')
  }

  return ranges
}

function expandPageTargets(pageSpec: string, totalPages: number): number[] {
  const trimmed = pageSpec.trim().toLowerCase()
  if (!trimmed || trimmed === 'all') {
    return Array.from({ length: totalPages }, (_, i) => i)
  }
  const ranges = parsePageRanges(trimmed, totalPages)
  const indices: number[] = []
  for (const r of ranges) {
    for (let p = r.start; p <= r.end; p++) {
      indices.push(p - 1)
    }
  }
  return indices
}

async function copyPagesToPdf(sourceDoc: PDFDocument, pageIndices: number[]): Promise<Uint8Array> {
  const { PDFDocument: PdfLibDoc } = await import('pdf-lib')
  const outDoc = await PdfLibDoc.create()
  const copied = await outDoc.copyPages(sourceDoc, pageIndices)
  for (const page of copied) {
    outDoc.addPage(page)
  }
  return outDoc.save()
}

async function bundleItemsToZip(items: PdfItem[]): Promise<Uint8Array> {
  const JSZip = (await import('jszip')).default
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
    zip.file(finalName, item.bytes)
  }

  return zip.generateAsync({
    type: 'uint8array',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  })
}

async function extractPdfTextPages(bytes: Uint8Array): Promise<ExtractedPage[]> {
  const pdfjsLib = await getPdfJs()
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(bytes),
    isEvalSupported: false,
    verbosity: 0,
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

      rawWords.sort((a, b) => {
        const dy = a.y - b.y
        if (Math.abs(dy) > 3) return dy
        return a.x - b.x
      })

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
    while (row.length > 0 && row[row.length - 1] === '') {
      row.pop()
    }
    if (row.length > 0) rows.push(row)
  }
  return rows
}

function wrapTextLines(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const safe = sanitizePdfText(text).trim()
  if (!safe) return []
  const words = safe.split(/\s+/)
  const lines: string[] = []
  let current = ''

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate
    } else {
      if (current) lines.push(current)
      if (font.widthOfTextAtSize(word, fontSize) > maxWidth) {
        let chunk = ''
        for (const ch of word) {
          if (font.widthOfTextAtSize(chunk + ch, fontSize) <= maxWidth) {
            chunk += ch
          } else {
            if (chunk) lines.push(chunk)
            chunk = ch
          }
        }
        current = chunk
      } else {
        current = word
      }
    }
  }
  if (current) lines.push(current)
  return lines
}

async function renderBlocksToPdf(
  blocks: Array<{ text: string; heading?: boolean }>,
  landscape = false,
): Promise<Uint8Array> {
  const { PDFDocument: PdfLibDoc, StandardFonts, rgb } = await import('pdf-lib')
  const doc = await PdfLibDoc.create()
  const regularFont = await doc.embedFont(StandardFonts.Helvetica)
  const boldFont = await doc.embedFont(StandardFonts.HelveticaBold)

  const pageW = landscape ? 841.89 : 595.28
  const pageH = landscape ? 595.28 : 841.89
  const margin = 48
  const maxWidth = pageW - margin * 2

  let page = doc.addPage([pageW, pageH])
  let y = pageH - margin

  const ensureSpace = (needed: number) => {
    if (y - needed < margin) {
      page = doc.addPage([pageW, pageH])
      y = pageH - margin
    }
  }

  for (const block of blocks) {
    const isHeading = Boolean(block.heading)
    const font = isHeading ? boldFont : regularFont
    const fontSize = isHeading ? 15 : 11
    const lineHeight = isHeading ? 21 : 16
    const lines = wrapTextLines(block.text, font, fontSize, maxWidth)
    if (lines.length === 0) continue
    if (isHeading) y -= 4

    for (const line of lines) {
      ensureSpace(lineHeight)
      page.drawText(line, {
        x: margin,
        y,
        size: fontSize,
        font,
        color: isHeading ? rgb(0.12, 0.14, 0.18) : rgb(0.2, 0.22, 0.27),
      })
      y -= lineHeight
    }
    y -= isHeading ? 6 : 4
  }

  return doc.save()
}

async function parseColorChoice(choice: string) {
  const { rgb } = await import('pdf-lib')
  switch (choice.toLowerCase()) {
    case 'red':
      return rgb(0.85, 0.16, 0.16)
    case 'blue':
      return rgb(0.14, 0.38, 0.85)
    case 'black':
    case 'dark':
      return rgb(0.12, 0.14, 0.18)
    case 'gray':
    default:
      return rgb(0.45, 0.48, 0.54)
  }
}

async function mergePdfItems(items: PdfItem[]): Promise<PdfItem> {
  if (items.length < 2) {
    throw new BrowserPdfError(400, 'Select at least two PDF files.')
  }
  const { PDFDocument: PdfLibDoc } = await import('pdf-lib')
  const mergedDoc = await PdfLibDoc.create()
  let totalSize = 0
  let totalPages = 0

  for (const item of items) {
    totalSize += item.bytes.length
    if (item.bytes.length > MAX_FILE_SIZE) throw new BrowserPdfError(413, 'Individual file exceeds 25 MB.')
    if (totalSize > MAX_TOTAL_SIZE) throw new BrowserPdfError(413, 'Total upload exceeds 50 MB.')

    const srcDoc = await loadPdfOrThrow(item.bytes)
    totalPages += srcDoc.getPageCount()
    if (totalPages > MAX_PAGES) throw new BrowserPdfError(413, `Maximum ${MAX_PAGES} pages allowed.`)

    const copiedPages = await mergedDoc.copyPages(srcDoc, srcDoc.getPageIndices())
    for (const page of copiedPages) {
      mergedDoc.addPage(page)
    }
  }

  return {
    name: 'merged.pdf',
    bytes: await mergedDoc.save(),
    mimeType: PDF_MIME,
  }
}

async function splitPdfItem(
  item: PdfItem,
  mode: string,
  pagesStr: string,
  separateFlag: boolean,
): Promise<PdfItem[]> {
  const doc = await loadPdfOrThrow(item.bytes)
  const totalPages = doc.getPageCount()
  const pageRanges = parsePageRanges(pagesStr, totalPages)
  const outputs: Array<{ start: number; end: number; bytes: Uint8Array }> = []

  if (mode === 'ranges') {
    for (const { start, end } of pageRanges) {
      const indices: number[] = []
      for (let p = start; p <= end; p++) indices.push(p - 1)
      outputs.push({ start, end, bytes: await copyPagesToPdf(doc, indices) })
    }
  } else if (mode === 'extract') {
    if (separateFlag) {
      for (const { start, end } of pageRanges) {
        for (let p = start; p <= end; p++) {
          outputs.push({ start: p, end: p, bytes: await copyPagesToPdf(doc, [p - 1]) })
        }
      }
    } else {
      const indices: number[] = []
      for (const { start, end } of pageRanges) {
        for (let p = start; p <= end; p++) indices.push(p - 1)
      }
      outputs.push({ start: 1, end: totalPages, bytes: await copyPagesToPdf(doc, indices) })
    }
  } else {
    throw new BrowserPdfError(400, "Invalid mode. Use 'ranges' or 'extract'.")
  }

  const baseName = sanitizeBaseName(item.name)
  const usedNames = new Set<string>()
  return outputs.map(({ start, end, bytes }) => {
    const suggested =
      mode === 'ranges'
        ? `${baseName}_pages_${start}-${end}.pdf`
        : separateFlag
          ? `${baseName}_page_${start}.pdf`
          : `${baseName}_extracted.pdf`
    let finalName = suggested
    let counter = 1
    while (usedNames.has(finalName)) {
      finalName = `${baseName}_${counter}.pdf`
      counter++
    }
    usedNames.add(finalName)
    return { name: finalName, bytes, mimeType: PDF_MIME }
  })
}

async function compressPdfItem(
  item: PdfItem,
  level: string,
): Promise<{ item: PdfItem; originalSize: number; outputSize: number; saved: number }> {
  if (!['fast', 'balanced', 'maximum'].includes(level)) {
    throw new BrowserPdfError(400, "Invalid compression level. Use 'fast', 'balanced', or 'maximum'.")
  }
  const doc = await loadPdfOrThrow(item.bytes)
  const compressedBytes = await doc.save({
    useObjectStreams: level !== 'fast',
    objectsPerTick: 50,
  })
  const originalSize = item.bytes.length
  const finalBytes = compressedBytes.length < originalSize ? compressedBytes : item.bytes
  const outputSize = finalBytes.length
  const saved = outputSize < originalSize ? Math.round((1 - outputSize / originalSize) * 100) : 0

  const baseName = sanitizeBaseName(item.name)
  return {
    item: {
      name: `${baseName}_${level}.pdf`,
      bytes: finalBytes,
      mimeType: PDF_MIME,
    },
    originalSize,
    outputSize,
    saved,
  }
}

async function compressPdfToTargetItem(
  item: PdfItem,
  targetKb: number,
): Promise<{
  item: PdfItem
  originalSize: number
  outputSize: number
  targetBytes: number
  targetMet: boolean
  saved: number
  modeLabel: string
}> {
  if (!Number.isFinite(targetKb) || targetKb < 10 || targetKb > 25_000) {
    throw new BrowserPdfError(400, 'Target size must be between 10 KB and 25,000 KB.')
  }
  const targetBytes = Math.round(targetKb * 1024)
  const doc = await loadPdfOrThrow(item.bytes)
  const totalPages = doc.getPageCount()
  const originalSize = item.bytes.length
  const baseName = sanitizeBaseName(item.name)

  const lossless = await compressPdfItem(item, 'maximum')
  let bestBytes = lossless.item.bytes
  let modeLabel = 'lossless'

  if (bestBytes.length > targetBytes && totalPages <= MAX_RENDER_PAGES) {
    const steps = [
      { dpi: 144, quality: 0.72 },
      { dpi: 110, quality: 0.58 },
      { dpi: 88, quality: 0.45 },
      { dpi: 72, quality: 0.35 },
      { dpi: 60, quality: 0.25 },
    ]
    const { PDFDocument: PdfLibDoc } = await import('pdf-lib')

    for (const step of steps) {
      try {
        const rendered = await renderPdfPageToCanvasBlob(
          item.bytes,
          step.dpi,
          undefined,
          'image/jpeg',
          step.quality,
        )
        const outDoc = await PdfLibDoc.create()
        for (const r of rendered) {
          const jpgBytes = new Uint8Array(await r.blob.arrayBuffer())
          const img = await outDoc.embedJpg(jpgBytes)
          const page = outDoc.addPage([r.width, r.height])
          page.drawImage(img, { x: 0, y: 0, width: r.width, height: r.height })
        }
        const candidateBytes = await outDoc.save({ useObjectStreams: true })
        if (candidateBytes.length > 0 && candidateBytes.length < bestBytes.length) {
          bestBytes = candidateBytes
          modeLabel = `adaptive-${step.dpi}dpi`
        }
        if (bestBytes.length <= targetBytes) {
          break
        }
      } catch {
        // Try next quality ladder step or preserve smallest valid result
      }
    }
  }

  const outputSize = bestBytes.length
  const saved = outputSize < originalSize ? Math.max(0, Math.round((1 - outputSize / originalSize) * 100)) : 0
  return {
    item: {
      name: `${baseName}_${Math.round(targetKb)}kb.pdf`,
      bytes: bestBytes,
      mimeType: PDF_MIME,
    },
    originalSize,
    outputSize,
    targetBytes,
    targetMet: outputSize <= targetBytes,
    saved,
    modeLabel,
  }
}

async function pdfToWordItem(
  item: PdfItem,
): Promise<{ item: PdfItem; originalSize: number; outputSize: number; totalPages: number }> {
  const pdfDoc = await loadPdfOrThrow(item.bytes)
  const totalPages = pdfDoc.getPageCount()
  const pagesContent = await extractPdfTextPages(item.bytes)
  const totalWords = pagesContent.reduce(
    (acc, p) =>
      acc + p.lines.reduce((lineAcc, line) => lineAcc + line.text.split(/\s+/).filter(Boolean).length, 0),
    0,
  )

  if (totalWords === 0) {
    throw new BrowserPdfError(
      400,
      'Scanned or image-only PDF: text could not be extracted. OCR is required for this document.',
    )
  }

  const { AlignmentType, Document, Packer, PageBreak, Paragraph, TextRun } = await import('docx')
  const children: InstanceType<typeof Paragraph>[] = []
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
    sections: [{ children }],
  })

  const blob = await Packer.toBlob(doc)
  const outBytes = new Uint8Array(await blob.arrayBuffer())
  const baseName = sanitizeBaseName(item.name)
  return {
    item: { name: `${baseName}_word.docx`, bytes: outBytes, mimeType: DOCX_MIME },
    originalSize: item.bytes.length,
    outputSize: outBytes.length,
    totalPages,
  }
}

async function pdfToExcelItem(
  item: PdfItem,
): Promise<{ item: PdfItem; originalSize: number; outputSize: number; totalPages: number }> {
  const pdfDoc = await loadPdfOrThrow(item.bytes)
  const totalPages = pdfDoc.getPageCount()
  const pagesContent = await extractPdfTextPages(item.bytes)

  const excelMod = await import('exceljs')
  const ExcelJS = (
    'default' in excelMod && excelMod.default && 'Workbook' in (excelMod.default as object)
      ? excelMod.default
      : excelMod
  ) as typeof import('exceljs')

  const workbook = new ExcelJS.Workbook()
  const worksheet = workbook.addWorksheet('Extracted Data')

  let currentRow = 1
  for (let i = 0; i < pagesContent.length; i++) {
    const rows = buildRowsFromExtractedPage(pagesContent[i])
    if (rows.length === 0) continue
    if (currentRow > 1) currentRow += 1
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

  const xlsxAb = await workbook.xlsx.writeBuffer()
  const outBytes = new Uint8Array(xlsxAb)
  const baseName = sanitizeBaseName(item.name)
  return {
    item: { name: `${baseName}_excel.xlsx`, bytes: outBytes, mimeType: XLSX_MIME },
    originalSize: item.bytes.length,
    outputSize: outBytes.length,
    totalPages,
  }
}

function makeBlobResponse(
  bytes: Uint8Array,
  mimeType: string,
  filename: string,
  extraHeaders?: Record<string, string>,
): Response {
  const safeCopy = new Uint8Array(bytes.byteLength)
  safeCopy.set(bytes)
  const headers = new Headers({
    'Content-Type': mimeType,
    'Content-Disposition': safeDownloadHeader(filename),
    ...(extraHeaders || {}),
  })
  return new Response(new Blob([safeCopy], { type: mimeType }), { status: 200, headers })
}

function makeJsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  })
}

async function renderPdfPageToCanvasBlob(
  bytes: Uint8Array,
  dpi: number,
  password?: string,
  mime: 'image/jpeg' | 'image/png' = 'image/jpeg',
  quality = 0.9,
): Promise<Array<{ width: number; height: number; blob: Blob }>> {
  const pdfjsLib = await getPdfJs()
  let pdfDoc: Awaited<ReturnType<typeof pdfjsLib.getDocument>['promise']>
  try {
    pdfDoc = await pdfjsLib.getDocument({
      data: new Uint8Array(bytes),
      password,
      isEvalSupported: false,
      verbosity: 0,
    }).promise
  } catch (err) {
    const msg = err instanceof Error ? err.message : ''
    if (/password/i.test(msg)) {
      throw new BrowserPdfError(400, 'Incorrect PDF password or unable to decrypt this file.')
    }
    throw new BrowserPdfError(400, 'Unable to read or decrypt PDF document.')
  }

  try {
    if (pdfDoc.numPages > MAX_RENDER_PAGES) {
      throw new BrowserPdfError(413, `Supports up to ${MAX_RENDER_PAGES} pages per request in browser mode.`)
    }
    const scale = Math.min(3, Math.max(1, dpi / 72))
    const results: Array<{ width: number; height: number; blob: Blob }> = []

    for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
      const page = await pdfDoc.getPage(pageNum)
      const baseVp = page.getViewport({ scale: 1 })
      const vp = page.getViewport({ scale })
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.floor(vp.width))
      canvas.height = Math.max(1, Math.floor(vp.height))
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        throw new BrowserPdfError(500, 'Browser canvas is unavailable.')
      }
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      await page.render({ canvasContext: ctx, viewport: vp }).promise

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Canvas encoding failed'))),
          mime,
          mime === 'image/jpeg' ? quality : undefined,
        )
      })
      results.push({ width: baseVp.width, height: baseVp.height, blob })
    }
    return results
  } finally {
    await pdfDoc.destroy()
  }
}

export async function processPdfInBrowser(endpoint: string, formData: FormData): Promise<Response> {
  try {
    switch (endpoint) {
      case '/api/pdf/merge': {
        const uploaded = formData.getAll('files').filter((f): f is File => f instanceof File)
        const items: PdfItem[] = []
        for (const f of uploaded) {
          items.push({ name: f.name, bytes: await readFileBytes(f), mimeType: PDF_MIME })
        }
        const merged = await mergePdfItems(items)
        return makeBlobResponse(merged.bytes, merged.mimeType, merged.name)
      }

      case '/api/pdf/split/info': {
        const file = formData.get('file')
        if (!(file instanceof File)) throw new BrowserPdfError(400, 'Select a PDF file.')
        const doc = await loadPdfOrThrow(await readFileBytes(file))
        return makeJsonResponse({ pages: doc.getPageCount() })
      }

      case '/api/pdf/split': {
        const file = formData.get('file')
        if (!(file instanceof File)) throw new BrowserPdfError(400, 'Select a PDF file.')
        const mode = String(formData.get('mode') || '')
        const pagesStr = String(formData.get('pages') || '')
        const separateFlag = ['true', '1', 'yes'].includes(
          String(formData.get('separate') || 'false').toLowerCase(),
        )
        const items = await splitPdfItem(
          { name: file.name, bytes: await readFileBytes(file), mimeType: PDF_MIME },
          mode,
          pagesStr,
          separateFlag,
        )
        const zipBytes = await bundleItemsToZip(items)
        const baseName = sanitizeBaseName(file.name)
        return makeBlobResponse(zipBytes, 'application/zip', `${baseName}_split.zip`)
      }

      case '/api/pdf/compress': {
        const file = formData.get('file')
        if (!(file instanceof File)) throw new BrowserPdfError(400, 'Select a PDF file.')
        const level = String(formData.get('level') || 'balanced')
        const result = await compressPdfItem(
          { name: file.name, bytes: await readFileBytes(file), mimeType: PDF_MIME },
          level,
        )
        return makeBlobResponse(result.item.bytes, result.item.mimeType, result.item.name, {
          'X-Original-Size': String(result.originalSize),
          'X-Output-Size': String(result.outputSize),
          'X-Saved-Percentage': String(result.saved),
        })
      }

      case '/api/pdf/compress-target': {
        const file = formData.get('file')
        if (!(file instanceof File)) throw new BrowserPdfError(400, 'Select a PDF file.')
        const targetKb = Number(formData.get('targetKb') ?? 0)
        const result = await compressPdfToTargetItem(
          { name: file.name, bytes: await readFileBytes(file), mimeType: PDF_MIME },
          targetKb,
        )
        return makeBlobResponse(result.item.bytes, result.item.mimeType, result.item.name, {
          'X-Original-Size': String(result.originalSize),
          'X-Output-Size': String(result.outputSize),
          'X-Target-Bytes': String(result.targetBytes),
          'X-Target-Met': result.targetMet ? 'true' : 'false',
          'X-Saved-Percentage': String(result.saved),
          'X-Compression-Mode': result.modeLabel,
        })
      }

      case '/api/pdf/merge-identity': {
        const uploaded = formData.getAll('files').filter((f): f is File => f instanceof File)
        if (uploaded.length < 2) {
          throw new BrowserPdfError(400, 'Select at least two identity files (e.g. front and back).')
        }
        if (uploaded.length > 20) {
          throw new BrowserPdfError(413, 'Maximum 20 files allowed.')
        }

        const layout = String(formData.get('layout') || 'single-a4-sheet')
        if (layout !== 'single-a4-sheet' && layout !== 'separate-pages') {
          throw new BrowserPdfError(400, "Invalid layout. Use 'single-a4-sheet' or 'separate-pages'.")
        }

        const { PDFDocument: PdfLibDoc } = await import('pdf-lib')
        const outDoc = await PdfLibDoc.create()

        type IdentitySlot =
          | { kind: 'image'; embedded: Awaited<ReturnType<PDFDocument['embedJpg']>> }
          | { kind: 'pdf-page'; embedded: Awaited<ReturnType<PDFDocument['embedPage']>> }

        const slots: IdentitySlot[] = []
        let totalSize = 0

        for (const f of uploaded) {
          const bytes = await readFileBytes(f)
          totalSize += bytes.length
          if (totalSize > MAX_TOTAL_SIZE) {
            throw new BrowserPdfError(413, 'Total upload exceeds 50 MB.')
          }

          if (isPdfHeader(bytes)) {
            const srcDoc = await loadPdfOrThrow(bytes)
            const pages = srcDoc.getPages()
            if (slots.length + pages.length > MAX_PAGES) {
              throw new BrowserPdfError(413, `Maximum ${MAX_PAGES} pages allowed.`)
            }
            const embeddedPages = await outDoc.embedPages(pages)
            for (const ep of embeddedPages) {
              slots.push({ kind: 'pdf-page', embedded: ep })
            }
          } else if (isJpegSignature(bytes)) {
            const embedded = await outDoc.embedJpg(bytes)
            slots.push({ kind: 'image', embedded })
          } else if (isPngSignature(bytes)) {
            const embedded = await outDoc.embedPng(bytes)
            slots.push({ kind: 'image', embedded })
          } else {
            throw new BrowserPdfError(
              400,
              `Unsupported image or PDF signature in "${sanitizeBaseName(f.name)}". Upload valid JPG, PNG, or PDF files.`,
            )
          }
        }

        if (slots.length === 0) {
          throw new BrowserPdfError(400, 'No valid pages or images found to merge.')
        }

        const A4_W = 595.28
        const A4_H = 841.89
        const margin = 28
        const gap = 20

        const drawSlotInBox = (
          page: ReturnType<PDFDocument['addPage']>,
          slot: IdentitySlot,
          boxX: number,
          boxY: number,
          boxW: number,
          boxH: number,
        ) => {
          const srcW = slot.embedded.width
          const srcH = slot.embedded.height
          if (srcW <= 0 || srcH <= 0) return
          const scale = Math.min(boxW / srcW, boxH / srcH)
          const drawW = srcW * scale
          const drawH = srcH * scale
          const x = boxX + (boxW - drawW) / 2
          const y = boxY + (boxH - drawH) / 2
          if (slot.kind === 'image') {
            page.drawImage(slot.embedded, { x, y, width: drawW, height: drawH })
          } else {
            page.drawPage(slot.embedded, { x, y, width: drawW, height: drawH })
          }
        }

        if (layout === 'separate-pages') {
          const boxW = A4_W - margin * 2
          const boxH = A4_H - margin * 2
          for (const slot of slots) {
            const page = outDoc.addPage([A4_W, A4_H])
            drawSlotInBox(page, slot, margin, margin, boxW, boxH)
          }
        } else {
          const slotW = A4_W - margin * 2
          const slotH = (A4_H - margin * 2 - gap) / 2
          const topY = margin + slotH + gap
          const bottomY = margin
          for (let i = 0; i < slots.length; i += 2) {
            const page = outDoc.addPage([A4_W, A4_H])
            drawSlotInBox(page, slots[i], margin, topY, slotW, slotH)
            if (i + 1 < slots.length) {
              drawSlotInBox(page, slots[i + 1], margin, bottomY, slotW, slotH)
            }
          }
        }

        const outBytes = await outDoc.save()
        return makeBlobResponse(outBytes, PDF_MIME, 'identity_documents.pdf', {
          'X-Merged-Items': String(slots.length),
          'X-Converted-Pages': String(outDoc.getPageCount()),
        })
      }

      case '/api/pdf/to-word': {
        const file = formData.get('file')
        if (!(file instanceof File)) throw new BrowserPdfError(400, 'Select a PDF file.')
        const result = await pdfToWordItem({
          name: file.name,
          bytes: await readFileBytes(file),
          mimeType: PDF_MIME,
        })
        return makeBlobResponse(result.item.bytes, result.item.mimeType, result.item.name, {
          'X-Original-Size': String(result.originalSize),
          'X-Output-Size': String(result.outputSize),
          'X-Converted-Pages': String(result.totalPages),
        })
      }

      case '/api/pdf/excel': {
        const file = formData.get('file')
        if (!(file instanceof File)) throw new BrowserPdfError(400, 'Select a PDF file.')
        const result = await pdfToExcelItem({
          name: file.name,
          bytes: await readFileBytes(file),
          mimeType: PDF_MIME,
        })
        return makeBlobResponse(result.item.bytes, result.item.mimeType, result.item.name, {
          'X-Original-Size': String(result.originalSize),
          'X-Output-Size': String(result.outputSize),
          'X-Converted-Pages': String(result.totalPages),
        })
      }

      case '/api/pdf/workflow/run': {
        const uploaded = formData.getAll('files').filter((f): f is File => f instanceof File)
        if (uploaded.length === 0) throw new BrowserPdfError(400, 'Upload at least one PDF file.')
        const stepsRaw = JSON.parse(String(formData.get('steps') || '[]'))
        if (!Array.isArray(stepsRaw) || stepsRaw.length === 0) {
          throw new BrowserPdfError(400, 'Add at least one step to the workflow.')
        }
        if (stepsRaw.length > 6) throw new BrowserPdfError(400, 'Maximum 6 steps allowed per workflow.')

        let totalSize = 0
        let pipeline: PdfItem[] = []
        for (const f of uploaded) {
          const bytes = await readFileBytes(f)
          totalSize += bytes.length
          if (totalSize > MAX_TOTAL_SIZE) throw new BrowserPdfError(413, 'Total upload exceeds 50 MB.')
          await loadPdfOrThrow(bytes)
          pipeline.push({ name: f.name, bytes, mimeType: PDF_MIME })
        }

        const steps = stepsRaw as WorkflowStepInput[]
        let terminated = false

        for (let idx = 0; idx < steps.length; idx++) {
          const step = steps[idx]
          if (terminated) {
            throw new BrowserPdfError(400, `Step ${idx + 1}: No steps can run after Word or Excel conversion.`)
          }
          if (step.type === 'merge') {
            pipeline = [await mergePdfItems(pipeline)]
          } else if (step.type === 'split') {
            if (pipeline.length !== 1) {
              throw new BrowserPdfError(400, `Step ${idx + 1} (Split PDF): Requires exactly 1 PDF.`)
            }
            pipeline = await splitPdfItem(
              pipeline[0],
              step.mode || 'ranges',
              String(step.pages || ''),
              Boolean(step.separate),
            )
          } else if (step.type === 'compress') {
            const nextList: PdfItem[] = []
            for (const it of pipeline) {
              nextList.push((await compressPdfItem(it, step.level || 'balanced')).item)
            }
            pipeline = nextList
          } else if (step.type === 'to-word') {
            const nextList: PdfItem[] = []
            for (const it of pipeline) {
              nextList.push((await pdfToWordItem(it)).item)
            }
            pipeline = nextList
            terminated = true
          } else if (step.type === 'to-excel') {
            const nextList: PdfItem[] = []
            for (const it of pipeline) {
              nextList.push((await pdfToExcelItem(it)).item)
            }
            pipeline = nextList
            terminated = true
          } else {
            throw new BrowserPdfError(400, `Step ${idx + 1}: Unsupported workflow step type.`)
          }
        }

        if (pipeline.length === 1) {
          const out = pipeline[0]
          return makeBlobResponse(out.bytes, out.mimeType, out.name, {
            'X-Original-Size': String(totalSize),
            'X-Output-Size': String(out.bytes.length),
            'X-Steps-Executed': String(steps.length),
            'X-Output-Filename': out.name,
          })
        }

        const zipBytes = await bundleItemsToZip(pipeline)
        return makeBlobResponse(zipBytes, 'application/zip', 'workflow_output.zip', {
          'X-Original-Size': String(totalSize),
          'X-Output-Size': String(zipBytes.length),
          'X-Steps-Executed': String(steps.length),
          'X-Output-Filename': 'workflow_output.zip',
        })
      }

      case '/api/pdf/rotate': {
        const file = formData.get('file')
        if (!(file instanceof File)) throw new BrowserPdfError(400, 'Select a PDF file.')
        const angle = Number(formData.get('angle') ?? 90)
        if (![90, 180, 270].includes(angle)) {
          throw new BrowserPdfError(400, 'Rotation angle must be 90, 180, or 270.')
        }
        const { degrees } = await import('pdf-lib')
        const doc = await loadPdfOrThrow(await readFileBytes(file))
        const targets = expandPageTargets(String(formData.get('pages') || 'all'), doc.getPageCount())
        for (const idx of targets) {
          const page = doc.getPage(idx)
          const current = page.getRotation().angle || 0
          page.setRotation(degrees((current + angle) % 360))
        }
        const outBytes = await doc.save()
        return makeBlobResponse(outBytes, PDF_MIME, `${sanitizeBaseName(file.name)}_rotated.pdf`, {
          'X-Rotated-Pages': String(targets.length),
        })
      }

      case '/api/pdf/watermark': {
        const file = formData.get('file')
        if (!(file instanceof File)) throw new BrowserPdfError(400, 'Select a PDF file.')
        const text = sanitizePdfText(String(formData.get('text') || '')).trim()
        if (!text) throw new BrowserPdfError(400, 'Enter watermark text.')
        if (text.length > 120) throw new BrowserPdfError(400, 'Watermark text must be 120 characters or fewer.')

        const opacity = Math.min(1, Math.max(0.05, Number(formData.get('opacity') ?? 0.3)))
        const fontSize = Math.min(120, Math.max(12, Number(formData.get('fontSize') ?? 48)))
        const position = String(formData.get('position') || 'diagonal')
        const color = await parseColorChoice(String(formData.get('color') || 'gray'))

        const { StandardFonts, degrees } = await import('pdf-lib')
        const doc = await loadPdfOrThrow(await readFileBytes(file))
        const font = await doc.embedFont(StandardFonts.HelveticaBold)

        for (const page of doc.getPages()) {
          const { width, height } = page.getSize()
          const textWidth = font.widthOfTextAtSize(text, fontSize)
          if (position === 'top') {
            page.drawText(text, {
              x: Math.max(24, (width - textWidth) / 2),
              y: height - fontSize - 36,
              size: fontSize,
              font,
              color,
              opacity,
            })
          } else if (position === 'bottom') {
            page.drawText(text, {
              x: Math.max(24, (width - textWidth) / 2),
              y: 36,
              size: fontSize,
              font,
              color,
              opacity,
            })
          } else {
            const rad = (45 * Math.PI) / 180
            page.drawText(text, {
              x: width / 2 - (textWidth / 2) * Math.cos(rad),
              y: height / 2 - (textWidth / 2) * Math.sin(rad),
              size: fontSize,
              font,
              color,
              opacity,
              rotate: degrees(45),
            })
          }
        }
        return makeBlobResponse(await doc.save(), PDF_MIME, `${sanitizeBaseName(file.name)}_watermarked.pdf`)
      }

      case '/api/pdf/jpg-to-pdf': {
        const files = formData.getAll('files').filter((f): f is File => f instanceof File)
        if (files.length === 0) throw new BrowserPdfError(400, 'Select at least one JPG or PNG image.')

        const pageSizeOpt = String(formData.get('pageSize') || 'a4')
        const orientation = String(formData.get('orientation') || 'portrait')
        const marginOpt = String(formData.get('margin') || 'small')
        const margin = marginOpt === 'none' ? 0 : marginOpt === 'normal' ? 48 : 20

        const { PDFDocument: PdfLibDoc } = await import('pdf-lib')
        const doc = await PdfLibDoc.create()
        let totalSize = 0

        for (const f of files) {
          const bytes = await readFileBytes(f)
          totalSize += bytes.length
          if (totalSize > MAX_TOTAL_SIZE) throw new BrowserPdfError(413, 'Total upload exceeds 50 MB.')

          const isJpg = isJpegSignature(bytes)
          const isPng = isPngSignature(bytes)
          if (!isJpg && !isPng) {
            throw new BrowserPdfError(400, `Unsupported image signature in "${sanitizeBaseName(f.name)}".`)
          }

          const embedded = isJpg ? await doc.embedJpg(bytes) : await doc.embedPng(bytes)
          const imgW = embedded.width
          const imgH = embedded.height

          let pageW: number
          let pageH: number
          if (pageSizeOpt === 'fit') {
            pageW = imgW + margin * 2
            pageH = imgH + margin * 2
          } else {
            const baseW = pageSizeOpt === 'letter' ? 612 : 595.28
            const baseH = pageSizeOpt === 'letter' ? 792 : 841.89
            const useLandscape = orientation === 'landscape' || (orientation === 'auto' && imgW > imgH)
            pageW = useLandscape ? baseH : baseW
            pageH = useLandscape ? baseW : baseH
          }

          const page = doc.addPage([pageW, pageH])
          const availW = Math.max(10, pageW - margin * 2)
          const availH = Math.max(10, pageH - margin * 2)
          const scale = Math.min(availW / imgW, availH / imgH)
          const drawW = imgW * scale
          const drawH = imgH * scale

          page.drawImage(embedded, {
            x: (pageW - drawW) / 2,
            y: (pageH - drawH) / 2,
            width: drawW,
            height: drawH,
          })
        }

        return makeBlobResponse(await doc.save(), PDF_MIME, 'images_to_pdf.pdf', {
          'X-Converted-Pages': String(files.length),
        })
      }

      case '/api/pdf/to-jpg': {
        const file = formData.get('file')
        if (!(file instanceof File)) throw new BrowserPdfError(400, 'Select a PDF file.')
        const bytes = await readFileBytes(file)
        await loadPdfOrThrow(bytes)
        const dpi = Math.min(200, Math.max(72, Number(formData.get('dpi') ?? 150)))
        const rendered = await renderPdfPageToCanvasBlob(bytes, dpi, undefined, 'image/jpeg')
        const baseName = sanitizeBaseName(file.name)

        if (rendered.length === 1) {
          const jpgBytes = new Uint8Array(await rendered[0].blob.arrayBuffer())
          return makeBlobResponse(jpgBytes, 'image/jpeg', `${baseName}_page_1.jpg`, {
            'X-Converted-Pages': '1',
          })
        }

        const zipItems: PdfItem[] = await Promise.all(
          rendered.map(async (r, idx) => ({
            name: `${baseName}_page_${idx + 1}.jpg`,
            bytes: new Uint8Array(await r.blob.arrayBuffer()),
            mimeType: 'image/jpeg',
          })),
        )
        const zipBytes = await bundleItemsToZip(zipItems)
        return makeBlobResponse(zipBytes, 'application/zip', `${baseName}_jpg.zip`, {
          'X-Converted-Pages': String(rendered.length),
        })
      }

      case '/api/pdf/protect': {
        const file = formData.get('file')
        if (!(file instanceof File)) throw new BrowserPdfError(400, 'Select a PDF file.')
        const password = String(formData.get('password') || '').trim()
        if (!password) throw new BrowserPdfError(400, 'Password is required.')
        if (password.length > 128) throw new BrowserPdfError(400, 'Password must be 128 characters or fewer.')

        const bytes = await readFileBytes(file)
        const doc = await loadPdfOrThrow(bytes)
        const cleanBytes = await doc.save({ useObjectStreams: false })
        const { encryptPDF } = await import('@pdfsmaller/pdf-encrypt-lite')
        const ownerSecret = crypto.randomUUID().replace(/-/g, '')
        const protectedBytes = await encryptPDF(cleanBytes, password, ownerSecret)
        return makeBlobResponse(protectedBytes, PDF_MIME, `${sanitizeBaseName(file.name)}_protected.pdf`)
      }

      case '/api/pdf/unlock': {
        const file = formData.get('file')
        if (!(file instanceof File)) throw new BrowserPdfError(400, 'Select a PDF file.')
        const password = String(formData.get('password') || '').trim()
        if (!password) throw new BrowserPdfError(400, 'Password is required.')

        const bytes = await readFileBytes(file)
        if (!isPdfHeader(bytes)) throw new BrowserPdfError(400, 'Invalid PDF file.')

        const rendered = await renderPdfPageToCanvasBlob(bytes, 160, password, 'image/png')
        const { PDFDocument: PdfLibDoc } = await import('pdf-lib')
        const outDoc = await PdfLibDoc.create()

        for (const r of rendered) {
          const pngBytes = new Uint8Array(await r.blob.arrayBuffer())
          const img = await outDoc.embedPng(pngBytes)
          const page = outDoc.addPage([r.width, r.height])
          page.drawImage(img, { x: 0, y: 0, width: r.width, height: r.height })
        }

        return makeBlobResponse(await outDoc.save(), PDF_MIME, `${sanitizeBaseName(file.name)}_unlocked.pdf`)
      }

      case '/api/pdf/to-ppt': {
        const file = formData.get('file')
        if (!(file instanceof File)) throw new BrowserPdfError(400, 'Select a PDF file.')
        const bytes = await readFileBytes(file)
        const doc = await loadPdfOrThrow(bytes)
        const totalPages = doc.getPageCount()
        const pagesContent = await extractPdfTextPages(bytes)
        const baseName = sanitizeBaseName(file.name)

        const pptxMod = await import('pptxgenjs')
        const PptxGenJS = (
          ('default' in pptxMod ? pptxMod.default : pptxMod) as typeof import('pptxgenjs').default
        )
        const pptx = new PptxGenJS()
        pptx.layout = 'LAYOUT_16x9'
        pptx.title = baseName

        let nonEmptyPages = 0
        for (let i = 0; i < pagesContent.length; i++) {
          const lines = pagesContent[i].lines.map((l) => l.text.trim()).filter(Boolean)
          const slide = pptx.addSlide()
          if (lines.length > 0) nonEmptyPages++

          slide.addText(`${baseName} — Page ${i + 1}`, {
            x: 0.5,
            y: 0.3,
            w: 9.0,
            h: 0.45,
            fontSize: 18,
            bold: true,
            color: 'E5322D',
          })

          slide.addText(lines.length > 0 ? lines.join('\n') : '(No extractable text on this page)', {
            x: 0.5,
            y: 0.9,
            w: 9.0,
            h: 4.3,
            fontSize: 13,
            color: '2D3138',
            valign: 'top',
            breakLine: true,
          })
        }

        if (nonEmptyPages === 0) {
          throw new BrowserPdfError(400, 'No extractable text found in this PDF.')
        }

        const pptxOut = await pptx.write({ outputType: 'uint8array' })
        const outBytes = pptxOut instanceof Uint8Array ? pptxOut : new Uint8Array(pptxOut as ArrayBuffer)
        return makeBlobResponse(outBytes, PPTX_MIME, `${baseName}.pptx`, {
          'X-Converted-Pages': String(totalPages),
        })
      }

      case '/api/pdf/word-to-pdf': {
        const file = formData.get('file')
        if (!(file instanceof File)) throw new BrowserPdfError(400, 'Select a Word (.docx) file.')
        const bytes = await readFileBytes(file)
        if (!isZipSignature(bytes)) throw new BrowserPdfError(400, 'Invalid DOCX file.')

        const JSZip = (await import('jszip')).default
        const zip = await JSZip.loadAsync(bytes)
        const docEntry = zip.file('word/document.xml')
        if (!docEntry) throw new BrowserPdfError(400, 'Invalid Word document (only .docx supported).')

        const xml = await docEntry.async('string')
        const parsed = new DOMParser().parseFromString(xml, 'application/xml')
        const paragraphs = Array.from(parsed.getElementsByTagNameNS('*', 'p'))
        const blocks: Array<{ text: string; heading?: boolean }> = []

        for (const p of paragraphs) {
          const pStyle = p.getElementsByTagNameNS('*', 'pStyle')[0]
          const styleVal = pStyle?.getAttribute('w:val') || pStyle?.getAttribute('val') || ''
          const isHeading = /heading/i.test(styleVal)
          const tNodes = Array.from(p.getElementsByTagNameNS('*', 't'))
          const text = tNodes.map((n) => n.textContent || '').join('').trim()
          if (text) blocks.push({ text, heading: isHeading })
        }

        if (blocks.length === 0) {
          throw new BrowserPdfError(400, 'No readable text found inside this Word document.')
        }
        const pdfBytes = await renderBlocksToPdf(blocks)
        return makeBlobResponse(pdfBytes, PDF_MIME, `${sanitizeBaseName(file.name.replace(/\.docx?$/i, ''))}.pdf`)
      }

      case '/api/pdf/excel-to-pdf': {
        const file = formData.get('file')
        if (!(file instanceof File)) throw new BrowserPdfError(400, 'Select an Excel (.xlsx) file.')
        const bytes = await readFileBytes(file)
        if (!isZipSignature(bytes)) throw new BrowserPdfError(400, 'Invalid Excel (.xlsx) file.')

        const excelMod = await import('exceljs')
        const ExcelJS = (
          'default' in excelMod && excelMod.default && 'Workbook' in (excelMod.default as object)
            ? excelMod.default
            : excelMod
        ) as typeof import('exceljs')

        const wb = new ExcelJS.Workbook()
        try {
          const ab = new ArrayBuffer(bytes.byteLength)
          new Uint8Array(ab).set(bytes)
          await wb.xlsx.load(ab as unknown as Parameters<typeof wb.xlsx.load>[0])
        } catch {
          throw new BrowserPdfError(400, 'Invalid Excel (.xlsx) file.')
        }

        const blocks: Array<{ text: string; heading?: boolean }> = []
        wb.eachSheet((ws) => {
          blocks.push({ text: `Worksheet: ${ws.name}`, heading: true })
          ws.eachRow((row) => {
            const vals = (row.values as unknown[])
              .slice(1)
              .map((v) =>
                v == null ? '' : typeof v === 'object' && 'text' in v ? String((v as { text: unknown }).text) : String(v),
              )
            const line = vals.join('   |   ').trim()
            if (line) blocks.push({ text: line })
          })
        })

        if (blocks.length === 0) {
          throw new BrowserPdfError(400, 'No data found inside this Excel workbook.')
        }
        const pdfBytes = await renderBlocksToPdf(blocks, true)
        return makeBlobResponse(pdfBytes, PDF_MIME, `${sanitizeBaseName(file.name.replace(/\.xlsx?$/i, ''))}.pdf`)
      }

      case '/api/pdf/ppt-to-pdf': {
        const file = formData.get('file')
        if (!(file instanceof File)) throw new BrowserPdfError(400, 'Select a PowerPoint (.pptx) file.')
        const bytes = await readFileBytes(file)
        if (!isZipSignature(bytes)) throw new BrowserPdfError(400, 'Invalid PPTX file.')

        const JSZip = (await import('jszip')).default
        const zip = await JSZip.loadAsync(bytes)
        const slideNames = Object.keys(zip.files)
          .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
          .sort((a, b) => {
            const na = Number(a.match(/slide(\d+)\.xml/i)?.[1] || 0)
            const nb = Number(b.match(/slide(\d+)\.xml/i)?.[1] || 0)
            return na - nb
          })

        if (slideNames.length === 0) {
          throw new BrowserPdfError(400, 'Invalid PowerPoint file (no slides found in .pptx).')
        }

        const { PDFDocument: PdfLibDoc, StandardFonts, rgb } = await import('pdf-lib')
        const doc = await PdfLibDoc.create()
        const regularFont = await doc.embedFont(StandardFonts.Helvetica)
        const boldFont = await doc.embedFont(StandardFonts.HelveticaBold)

        for (let i = 0; i < slideNames.length; i++) {
          const xml = await zip.file(slideNames[i])!.async('string')
          const parsed = new DOMParser().parseFromString(xml, 'application/xml')
          const paras = Array.from(parsed.getElementsByTagNameNS('*', 'p'))
          const lines: string[] = []
          for (const p of paras) {
            const tNodes = Array.from(p.getElementsByTagNameNS('*', 't'))
            const text = tNodes.map((n) => n.textContent || '').join('').trim()
            if (text) lines.push(text)
          }

          const page = doc.addPage([792, 445.5])
          let y = 395
          page.drawText(`Slide ${i + 1}`, {
            x: 42,
            y,
            size: 14,
            font: boldFont,
            color: rgb(0.9, 0.2, 0.18),
          })
          y -= 28

          const textLines = lines.length > 0 ? lines : ['(Empty slide)']
          for (let lIdx = 0; lIdx < textLines.length; lIdx++) {
            const isTitle = lIdx === 0 && lines.length > 0
            const font = isTitle ? boldFont : regularFont
            const size = isTitle ? 18 : 12
            const wrapped = wrapTextLines(textLines[lIdx], font, size, 708)
            for (const wLine of wrapped) {
              if (y < 36) break
              page.drawText(wLine, { x: 42, y, size, font, color: rgb(0.15, 0.17, 0.22) })
              y -= isTitle ? 26 : 18
            }
            y -= 4
          }
        }

        return makeBlobResponse(
          await doc.save(),
          PDF_MIME,
          `${sanitizeBaseName(file.name.replace(/\.pptx?$/i, ''))}.pdf`,
          { 'X-Converted-Pages': String(slideNames.length) },
        )
      }

      case '/api/pdf/html-to-pdf': {
        const file = formData.get('file')
        let rawHtml = String(formData.get('html') || '')
        let baseName = 'webpage'

        if (file instanceof File) {
          if (file.size > MAX_HTML_BYTES) throw new BrowserPdfError(413, 'HTML file exceeds 512 KB limit.')
          rawHtml = await file.text()
          baseName = sanitizeBaseName(file.name.replace(/\.html?$/i, ''))
        }

        if (new TextEncoder().encode(rawHtml).length > MAX_HTML_BYTES) {
          throw new BrowserPdfError(413, 'HTML input exceeds 512 KB limit.')
        }
        if (!rawHtml.trim()) {
          throw new BrowserPdfError(400, 'Enter HTML markup or upload an HTML file.')
        }

        const parsed = new DOMParser().parseFromString(rawHtml, 'text/html')
        parsed.querySelectorAll('script, style, noscript').forEach((el) => el.remove())

        const blocks: Array<{ text: string; heading?: boolean }> = []
        const candidates = parsed.body.querySelectorAll('h1, h2, h3, h4, h5, h6, p, li, blockquote, tr')
        if (candidates.length > 0) {
          candidates.forEach((el) => {
            const txt = (el.textContent || '').replace(/\s+/g, ' ').trim()
            if (!txt) return
            const tag = el.tagName.toLowerCase()
            blocks.push({
              text: tag === 'li' ? `* ${txt}` : txt,
              heading: /^h[1-6]$/.test(tag),
            })
          })
        } else {
          const fallbackTxt = (parsed.body.textContent || '').replace(/\s+/g, ' ').trim()
          if (fallbackTxt) blocks.push({ text: fallbackTxt })
        }

        if (blocks.length === 0) {
          throw new BrowserPdfError(400, 'No readable content found in HTML.')
        }

        return makeBlobResponse(await renderBlocksToPdf(blocks), PDF_MIME, `${baseName}.pdf`)
      }

      case '/api/pdf/edit': {
        const file = formData.get('file')
        if (!(file instanceof File)) throw new BrowserPdfError(400, 'Select a PDF file.')
        const text = sanitizePdfText(String(formData.get('text') || '')).trim()
        const addPageNumbers = ['true', '1', 'yes'].includes(
          String(formData.get('addPageNumbers') || 'false').toLowerCase(),
        )
        if (!text && !addPageNumbers) {
          throw new BrowserPdfError(400, 'Enter text to add or enable page numbering.')
        }

        const fontSize = Math.min(64, Math.max(8, Number(formData.get('fontSize') ?? 16)))
        const position = String(formData.get('position') || 'top-left')
        const pageSpec = String(formData.get('pages') || 'all')
        const color = await parseColorChoice(String(formData.get('color') || 'black'))

        const { StandardFonts, rgb } = await import('pdf-lib')
        const doc = await loadPdfOrThrow(await readFileBytes(file))
        const font = await doc.embedFont(StandardFonts.HelveticaBold)
        const totalPages = doc.getPageCount()
        const targets = expandPageTargets(pageSpec, totalPages)

        if (text) {
          for (const idx of targets) {
            const page = doc.getPage(idx)
            const { width, height } = page.getSize()
            const tw = font.widthOfTextAtSize(text, fontSize)
            let x = 36
            let y = height - fontSize - 32
            if (position === 'top-right') {
              x = Math.max(24, width - tw - 36)
            } else if (position === 'bottom-left') {
              y = 48
            } else if (position === 'bottom-right') {
              x = Math.max(24, width - tw - 36)
              y = 48
            } else if (position === 'center') {
              x = Math.max(24, (width - tw) / 2)
              y = height / 2
            }
            page.drawText(text, { x, y, size: fontSize, font, color })
          }
        }

        if (addPageNumbers) {
          const numFont = await doc.embedFont(StandardFonts.Helvetica)
          doc.getPages().forEach((page, i) => {
            const label = `Page ${i + 1} of ${totalPages}`
            const lw = numFont.widthOfTextAtSize(label, 10)
            const { width } = page.getSize()
            page.drawText(label, {
              x: (width - lw) / 2,
              y: 18,
              size: 10,
              font: numFont,
              color: rgb(0.35, 0.38, 0.44),
            })
          })
        }

        return makeBlobResponse(await doc.save(), PDF_MIME, `${sanitizeBaseName(file.name)}_edited.pdf`)
      }

      case '/api/pdf/sign': {
        const file = formData.get('file')
        if (!(file instanceof File)) throw new BrowserPdfError(400, 'Select a PDF file.')
        const sigDataUrl = String(formData.get('signature') || '')
        const prefix = 'data:image/png;base64,'
        if (!sigDataUrl.startsWith(prefix)) {
          throw new BrowserPdfError(400, 'Draw or type a signature before signing.')
        }

        const binaryStr = atob(sigDataUrl.slice(prefix.length))
        const pngBytes = new Uint8Array(binaryStr.length)
        for (let i = 0; i < binaryStr.length; i++) {
          pngBytes[i] = binaryStr.charCodeAt(i)
        }
        if (pngBytes.length < 32 || pngBytes.length > 5 * 1024 * 1024 || !isPngSignature(pngBytes)) {
          throw new BrowserPdfError(400, 'Invalid PNG signature image.')
        }

        const doc = await loadPdfOrThrow(await readFileBytes(file))
        const sigImage = await doc.embedPng(pngBytes)
        const totalPages = doc.getPageCount()
        const targets = expandPageTargets(String(formData.get('pages') || String(totalPages)), totalPages)
        const position = String(formData.get('position') || 'bottom-right')

        const scale = Math.min(160 / sigImage.width, 65 / sigImage.height)
        const drawW = sigImage.width * scale
        const drawH = sigImage.height * scale

        for (const idx of targets) {
          const page = doc.getPage(idx)
          const { width, height } = page.getSize()
          let x = Math.max(24, width - drawW - 40)
          let y = 36
          if (position === 'bottom-left') {
            x = 40
          } else if (position === 'bottom-center') {
            x = (width - drawW) / 2
          } else if (position === 'center') {
            x = (width - drawW) / 2
            y = (height - drawH) / 2
          }
          page.drawImage(sigImage, { x, y, width: drawW, height: drawH })
        }

        return makeBlobResponse(await doc.save(), PDF_MIME, `${sanitizeBaseName(file.name)}_signed.pdf`)
      }

      case '/api/pdf/summarize': {
        const file = formData.get('file')
        if (!(file instanceof File)) throw new BrowserPdfError(400, 'Select a PDF file.')
        const bytes = await readFileBytes(file)
        const doc = await loadPdfOrThrow(bytes)
        const totalPages = doc.getPageCount()
        const pagesContent = await extractPdfTextPages(bytes)

        const pageTexts = pagesContent.map((pc) =>
          pc.lines
            .map((l) => l.text)
            .join(' ')
            .replace(/\s+/g, ' ')
            .trim(),
        )
        const fullText = pageTexts.filter(Boolean).join(' ')
        if (!fullText) {
          throw new BrowserPdfError(400, 'No extractable text found in this PDF to summarize.')
        }

        const words = fullText.toLowerCase().match(/[a-z0-9]{3,}/g) || []
        const stopWords = new Set([
          'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'had', 'her', 'was',
          'one', 'our', 'out', 'has', 'his', 'how', 'its', 'may', 'new', 'now', 'old', 'see',
          'two', 'way', 'who', 'did', 'get', 'let', 'put', 'say', 'she', 'too', 'use', 'that',
          'with', 'this', 'from', 'they', 'have', 'been', 'will', 'more', 'when', 'your', 'which',
          'their', 'there', 'what', 'about', 'would', 'these', 'other', 'into', 'than', 'then',
        ])

        const freq = new Map<string, number>()
        for (const w of words) {
          if (stopWords.has(w)) continue
          freq.set(w, (freq.get(w) || 0) + 1)
        }

        const keywords = [...freq.entries()]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 8)
          .map(([word]) => word)

        const rawSentences = fullText
          .split(/(?<=[.!?])\s+/)
          .map((s) => s.trim())
          .filter((s) => s.length >= 25)

        const candidateSentences = rawSentences.length > 0 ? rawSentences : pageTexts.filter(Boolean)
        const scored = candidateSentences.map((sentence, idx) => {
          const sWords = sentence.toLowerCase().match(/[a-z0-9]{3,}/g) || []
          let score = idx === 0 ? 3 : 0
          for (const w of sWords) {
            score += freq.get(w) || 0
          }
          return { sentence, idx, score: score / Math.max(4, Math.sqrt(sWords.length)) }
        })

        const topCount = Math.min(6, Math.max(1, scored.length))
        const summaryPoints = scored
          .sort((a, b) => b.score - a.score)
          .slice(0, topCount)
          .sort((a, b) => a.idx - b.idx)
          .map((s) => s.sentence)

        const wordCount = fullText.split(/\s+/).filter(Boolean).length
        const readingMinutes = Math.max(1, Math.ceil(wordCount / 200))

        return makeJsonResponse({
          filename: file.name,
          pages: totalPages,
          wordCount,
          readingMinutes,
          keywords,
          summaryPoints,
        })
      }

      default:
        throw new BrowserPdfError(404, `Unsupported endpoint: ${endpoint}`)
    }
  } catch (err) {
    if (err instanceof BrowserPdfError) {
      return makeJsonResponse({ detail: err.message }, err.status)
    }
    return makeJsonResponse(
      { detail: err instanceof Error ? err.message : 'Unable to process document in browser.' },
      400,
    )
  }
}
