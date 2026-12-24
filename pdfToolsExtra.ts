import { execFile } from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import type { Express, Request, Response, NextFunction, RequestHandler } from 'express'
import type multer from 'multer'
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib'
import JSZip from 'jszip'
import ExcelJS from 'exceljs'
import PptxGenJS from 'pptxgenjs'
import {
  SECURITY_CONFIG,
  buildContentDisposition,
  extractHtmlBlocksLinear,
  generateRandomCryptoPassword,
  getClientIp,
  inspectPdfSecurity,
  inspectZipArchiveSafety,
  isJpegSignature,
  isPngSignature,
  logSecurityEvent,
  scanUploadedBuffer,
} from './server/security.ts'

const execFileAsync = promisify(execFile)

const PDF_MIME = 'application/pdf'
const PPTX_MIME = 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
const MAX_FILE_SIZE = SECURITY_CONFIG.maxFileSize
const MAX_TOTAL_SIZE = SECURITY_CONFIG.maxTotalUploadSize

export interface ExtractedPdfPageLines {
  lines: Array<{ text: string }>
}

export interface ExtraPdfDeps {
  uploadPdfSingle: multer.Multer
  uploadImagesMany: multer.Multer
  uploadIdentityMany: multer.Multer
  uploadDocxSingle: multer.Multer
  uploadXlsxSingle: multer.Multer
  uploadPptxSingle: multer.Multer
  uploadHtmlSingle: multer.Multer
  heavyPdfLimiter: RequestHandler
  unlockLimiter: RequestHandler
  heavyConcurrencyGuard: RequestHandler
  HttpError: new (status: number, message: string) => Error
  sanitizeFilename: (name: string | undefined) => string
  isPdfBuffer: (buf: Buffer) => boolean
  loadPdfOrThrow: (data: Buffer) => Promise<PDFDocument>
  parsePageRanges: (pagesStr: string, totalPages: number) => Array<{ start: number; end: number }>
  extractPdfTextPages: (data: Buffer) => Promise<ExtractedPdfPageLines[]>
  bundleItemsToZip: (items: Array<{ name: string; buffer: Buffer; mimeType: string }>) => Promise<Buffer>
  compressPdfItem: (
    item: { name: string; buffer: Buffer; mimeType: string },
    level: string,
  ) => Promise<{
    item: { name: string; buffer: Buffer; mimeType: string }
    originalSize: number
    outputSize: number
    saved: number
  }>
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, code: string) => {
      const n = Number(code)
      return Number.isFinite(n) ? String.fromCodePoint(n) : ''
    })
}

function sanitizePdfText(text: string): string {
  // Standard Helvetica WinAnsi encoding supports printable ASCII and Latin-1 characters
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

function wrapTextLines(
  text: string,
  font: Awaited<ReturnType<PDFDocument['embedFont']>>,
  fontSize: number,
  maxWidth: number,
): string[] {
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
      // Split single oversized word if needed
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

function parseColorChoice(choice: string) {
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

function expandPageTargets(pageSpec: string, totalPages: number, parsePageRanges: ExtraPdfDeps['parsePageRanges']): number[] {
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

async function withTempDir<T>(fn: (dir: string) => Promise<T>): Promise<T> {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'docutools-'))
  await fs.chmod(tmpDir, 0o700)
  try {
    return await fn(tmpDir)
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true })
  }
}

async function runGhostscriptSafe(args: string[], tmpDir: string) {
  return execFileAsync('gs', args, {
    timeout: SECURITY_CONFIG.gsTimeoutMs,
    maxBuffer: 4 * 1024 * 1024,
    env: {
      PATH: process.env.PATH || '/usr/bin:/bin',
      TMPDIR: tmpDir,
    },
  })
}

function validatePassword(pwd: string, HttpError: ExtraPdfDeps['HttpError'], label = 'Password'): string {
  const cleaned = pwd.trim()
  if (!cleaned) {
    throw new HttpError(400, `${label} is required.`)
  }
  if (cleaned.length > 128) {
    throw new HttpError(400, `${label} must be 128 characters or fewer.`)
  }
  if (cleaned.includes('\0') || cleaned.includes('\n') || cleaned.includes('\r')) {
    throw new HttpError(400, `${label} contains invalid control characters.`)
  }
  return cleaned
}

export function registerExtraPdfRoutes(app: Express, deps: ExtraPdfDeps) {
  const {
    uploadPdfSingle,
    uploadImagesMany,
    uploadIdentityMany,
    uploadDocxSingle,
    uploadXlsxSingle,
    uploadPptxSingle,
    uploadHtmlSingle,
    heavyPdfLimiter,
    unlockLimiter,
    heavyConcurrencyGuard,
    HttpError,
    sanitizeFilename,
    isPdfBuffer,
    loadPdfOrThrow,
    parsePageRanges,
    extractPdfTextPages,
    bundleItemsToZip,
    compressPdfItem,
  } = deps

  // 1. Rotate PDF
  app.post('/api/pdf/rotate', uploadPdfSingle.single('file'), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const file = req.file
      if (!file) throw new HttpError(400, 'Select a PDF file.')

      const angle = Number(req.body?.angle ?? 90)
      if (![90, 180, 270].includes(angle)) {
        throw new HttpError(400, 'Rotation angle must be 90, 180, or 270.')
      }

      const pageSpec = String(req.body?.pages || 'all')
      const doc = await loadPdfOrThrow(file.buffer)
      const targets = expandPageTargets(pageSpec, doc.getPageCount(), parsePageRanges)

      for (const idx of targets) {
        const page = doc.getPage(idx)
        const current = page.getRotation().angle || 0
        page.setRotation(degrees((current + angle) % 360))
      }

      const outBytes = Buffer.from(await doc.save())
      const baseName = sanitizeFilename(file.originalname)
      res.setHeader('Content-Type', PDF_MIME)
      res.setHeader('Content-Disposition', buildContentDisposition(`${baseName}_rotated.pdf`))
      res.setHeader('X-Rotated-Pages', String(targets.length))
      res.send(outBytes)
    } catch (err) {
      next(err)
    }
  })

  // 2. Watermark PDF
  app.post('/api/pdf/watermark', uploadPdfSingle.single('file'), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const file = req.file
      if (!file) throw new HttpError(400, 'Select a PDF file.')

      const text = sanitizePdfText(String(req.body?.text || '')).trim()
      if (!text) throw new HttpError(400, 'Enter watermark text.')
      if (text.length > 120) throw new HttpError(400, 'Watermark text must be 120 characters or fewer.')

      const opacity = Math.min(1, Math.max(0.05, Number(req.body?.opacity ?? 0.3)))
      const fontSize = Math.min(120, Math.max(12, Number(req.body?.fontSize ?? 48)))
      const position = String(req.body?.position || 'diagonal')
      const color = parseColorChoice(String(req.body?.color || 'gray'))

      const doc = await loadPdfOrThrow(file.buffer)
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
          // Diagonal centered
          const rad = (45 * Math.PI) / 180
          const x = width / 2 - (textWidth / 2) * Math.cos(rad)
          const y = height / 2 - (textWidth / 2) * Math.sin(rad)
          page.drawText(text, {
            x,
            y,
            size: fontSize,
            font,
            color,
            opacity,
            rotate: degrees(45),
          })
        }
      }

      const outBytes = Buffer.from(await doc.save())
      const baseName = sanitizeFilename(file.originalname)
      res.setHeader('Content-Type', PDF_MIME)
      res.setHeader('Content-Disposition', buildContentDisposition(`${baseName}_watermarked.pdf`))
      res.send(outBytes)
    } catch (err) {
      next(err)
    }
  })

  // 3. JPG / PNG to PDF
  app.post(
    '/api/pdf/jpg-to-pdf',
    heavyPdfLimiter,
    heavyConcurrencyGuard,
    uploadImagesMany.array('files'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const files = (req.files as Express.Multer.File[] | undefined) || []
        if (files.length === 0) throw new HttpError(400, 'Select at least one JPG or PNG image.')

        let totalSize = 0
        const pageSizeOpt = String(req.body?.pageSize || 'a4')
        const orientation = String(req.body?.orientation || 'portrait')
        const marginOpt = String(req.body?.margin || 'small')
        const margin = marginOpt === 'none' ? 0 : marginOpt === 'normal' ? 48 : 20

        const doc = await PDFDocument.create()

        for (const f of files) {
          totalSize += f.buffer.length
          if (f.buffer.length > MAX_FILE_SIZE) throw new HttpError(413, 'Individual file exceeds 25 MB.')
          if (totalSize > MAX_TOTAL_SIZE) throw new HttpError(413, 'Total upload exceeds 50 MB.')

          const scan = await scanUploadedBuffer(f.buffer)
          if (!scan.clean) throw new HttpError(400, scan.reason)

          const isJpg = isJpegSignature(f.buffer)
          const isPng = isPngSignature(f.buffer)

          if (!isJpg && !isPng) {
            throw new HttpError(400, `Unsupported image signature in "${sanitizeFilename(f.originalname)}". Upload valid JPG or PNG images.`)
          }

        const embedded = isJpg ? await doc.embedJpg(f.buffer) : await doc.embedPng(f.buffer)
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

      const outBytes = Buffer.from(await doc.save())
      res.setHeader('Content-Type', PDF_MIME)
      res.setHeader('Content-Disposition', buildContentDisposition('images_to_pdf.pdf'))
      res.setHeader('X-Converted-Pages', String(files.length))
      res.send(outBytes)
    } catch (err) {
      next(err)
    }
  })

  // 4. PDF to JPG (Ghostscript)
  app.post(
    '/api/pdf/to-jpg',
    heavyPdfLimiter,
    heavyConcurrencyGuard,
    uploadPdfSingle.single('file'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const file = req.file
        if (!file) throw new HttpError(400, 'Select a PDF file.')
        const parsedDoc = await loadPdfOrThrow(file.buffer)
        if (parsedDoc.getPageCount() > SECURITY_CONFIG.maxRenderPages) {
          throw new HttpError(413, `PDF to JPG supports up to ${SECURITY_CONFIG.maxRenderPages} pages per request.`)
        }

        const dpi = Math.min(200, Math.max(72, Number(req.body?.dpi ?? 150)))
        const baseName = sanitizeFilename(file.originalname)

        const result = await withTempDir(async (dir) => {
          const inputPath = path.join(dir, 'input.pdf')
          const outputPattern = path.join(dir, 'page-%03d.jpg')
          await fs.writeFile(inputPath, file.buffer)

          await runGhostscriptSafe(
            [
              '-dNOPAUSE',
              '-dBATCH',
              '-dSAFER',
              '-sDEVICE=jpeg',
              `-r${dpi}`,
              '-dJPEGQ=88',
              `-sOutputFile=${outputPattern}`,
              inputPath,
            ],
            dir,
          )

          const entries = (await fs.readdir(dir))
            .filter((name) => /^page-\d+\.jpg$/i.test(name))
            .sort()

          if (entries.length === 0) {
            throw new HttpError(400, 'Unable to render pages from this PDF.')
          }

          const images = await Promise.all(
            entries.map(async (entry, idx) => ({
              name: `${baseName}_page_${idx + 1}.jpg`,
              buffer: await fs.readFile(path.join(dir, entry)),
              mimeType: 'image/jpeg',
            })),
          )

          if (images.length === 1) {
            return {
              buffer: images[0].buffer,
              mimeType: 'image/jpeg',
              filename: images[0].name,
              pages: 1,
            }
          }

          const zipBuf = await bundleItemsToZip(images)
          return {
            buffer: zipBuf,
            mimeType: 'application/zip',
            filename: `${baseName}_jpg.zip`,
            pages: images.length,
          }
        })

        res.setHeader('Content-Type', result.mimeType)
        res.setHeader('Content-Disposition', buildContentDisposition(result.filename))
        res.setHeader('X-Converted-Pages', String(result.pages))
        res.send(result.buffer)
      } catch (err) {
        next(err)
      }
    },
  )

  // 5. Protect PDF (Ghostscript encryption)
  app.post(
    '/api/pdf/protect',
    heavyPdfLimiter,
    heavyConcurrencyGuard,
    uploadPdfSingle.single('file'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const file = req.file
        if (!file) throw new HttpError(400, 'Select a PDF file.')
        await loadPdfOrThrow(file.buffer)

        const password = validatePassword(String(req.body?.password || ''), HttpError)
        const ownerPassword = generateRandomCryptoPassword()
        const baseName = sanitizeFilename(file.originalname)

        const outBuffer = await withTempDir(async (dir) => {
          const inputPath = path.join(dir, 'input.pdf')
          const outputPath = path.join(dir, 'protected.pdf')
          await fs.writeFile(inputPath, file.buffer)

          await runGhostscriptSafe(
            [
              '-dNOPAUSE',
              '-dBATCH',
              '-dSAFER',
              '-sDEVICE=pdfwrite',
              `-sUserPassword=${password}`,
              `-sOwnerPassword=${ownerPassword}`,
              '-dEncryptionR=3',
              '-dKeyLength=128',
              `-sOutputFile=${outputPath}`,
              inputPath,
            ],
            dir,
          )

          return fs.readFile(outputPath)
        })

        res.setHeader('Content-Type', PDF_MIME)
        res.setHeader('Content-Disposition', buildContentDisposition(`${baseName}_protected.pdf`))
        res.send(outBuffer)
      } catch (err) {
        next(err)
      }
    },
  )

  // 6. Unlock PDF (Ghostscript decryption)
  app.post(
    '/api/pdf/unlock',
    unlockLimiter,
    heavyConcurrencyGuard,
    uploadPdfSingle.single('file'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const file = req.file
        if (!file) throw new HttpError(400, 'Select a PDF file.')
        if (file.buffer.length > MAX_FILE_SIZE) throw new HttpError(413, 'Individual file exceeds 25 MB.')

        const scan = await scanUploadedBuffer(file.buffer)
        if (!scan.clean) throw new HttpError(400, scan.reason)

        const sec = inspectPdfSecurity(file.buffer)
        if (!sec.ok) throw new HttpError(400, sec.reason)

        const password = validatePassword(String(req.body?.password || ''), HttpError)
        const baseName = sanitizeFilename(file.originalname)

        const outBuffer = await withTempDir(async (dir) => {
          const inputPath = path.join(dir, 'locked.pdf')
          const outputPath = path.join(dir, 'unlocked.pdf')
          await fs.writeFile(inputPath, file.buffer)

          try {
            await runGhostscriptSafe(
              [
                '-dNOPAUSE',
                '-dBATCH',
                '-dSAFER',
                '-dPDFSTOPONERROR',
                '-sDEVICE=pdfwrite',
                `-sPDFPassword=${password}`,
                `-sOutputFile=${outputPath}`,
                inputPath,
              ],
              dir,
            )
          } catch {
            logSecurityEvent({
              event: 'unlock_failed',
              severity: 'warn',
              ip: getClientIp(req),
              method: req.method,
              path: req.path,
              status: 400,
              detail: 'PDF decryption failed (invalid password or corrupted file)',
            })
            throw new HttpError(400, 'Incorrect PDF password or unable to decrypt this file.')
          }

          return fs.readFile(outputPath)
        })

        const unlockedDoc = await PDFDocument.load(outBuffer, { ignoreEncryption: true })
        if (unlockedDoc.getPageCount() > SECURITY_CONFIG.maxPdfPages) {
          throw new HttpError(413, `Maximum ${SECURITY_CONFIG.maxPdfPages} pages allowed.`)
        }

        res.setHeader('Content-Type', PDF_MIME)
        res.setHeader('Content-Disposition', buildContentDisposition(`${baseName}_unlocked.pdf`))
        res.send(outBuffer)
      } catch (err) {
        next(err)
      }
    },
  )

  // 7. PDF to PowerPoint (.pptx)
  app.post(
    '/api/pdf/to-ppt',
    heavyPdfLimiter,
    heavyConcurrencyGuard,
    uploadPdfSingle.single('file'),
    async (req: Request, res: Response, next: NextFunction) => {
    try {
      const file = req.file
      if (!file) throw new HttpError(400, 'Select a PDF file.')

      const doc = await loadPdfOrThrow(file.buffer)
      const totalPages = doc.getPageCount()
      const pagesContent = await extractPdfTextPages(file.buffer)
      const baseName = sanitizeFilename(file.originalname)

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

        const bodyText = lines.length > 0 ? lines.join('\n') : '(No extractable text on this page)'
        slide.addText(bodyText, {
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
        throw new HttpError(400, 'No extractable text found in this PDF.')
      }

      const pptxData = (await pptx.write({ outputType: 'nodebuffer' })) as Buffer
      res.setHeader('Content-Type', PPTX_MIME)
      res.setHeader('Content-Disposition', buildContentDisposition(`${baseName}.pptx`))
      res.setHeader('X-Converted-Pages', String(totalPages))
      res.send(pptxData)
    } catch (err) {
      next(err)
    }
  })

  // Helper to render text blocks into a multi-page PDF
  async function renderBlocksToPdf(blocks: Array<{ text: string; heading?: boolean }>, landscape = false): Promise<Buffer> {
    const doc = await PDFDocument.create()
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

    return Buffer.from(await doc.save())
  }

  // 8. Word (.docx) to PDF
  app.post(
    '/api/pdf/word-to-pdf',
    heavyPdfLimiter,
    heavyConcurrencyGuard,
    uploadDocxSingle.single('file'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const file = req.file
        if (!file) throw new HttpError(400, 'Select a Word (.docx) file.')
        if (file.buffer.length > MAX_FILE_SIZE) throw new HttpError(413, 'Individual file exceeds 25 MB.')

        const scan = await scanUploadedBuffer(file.buffer)
        if (!scan.clean) throw new HttpError(400, scan.reason)

        const zipCheck = inspectZipArchiveSafety(file.buffer)
        if (!zipCheck.ok) {
          logSecurityEvent({
            event: 'archive_bomb_blocked',
            severity: 'warn',
            ip: getClientIp(req),
            method: req.method,
            path: req.path,
            status: 400,
            detail: zipCheck.reason,
          })
          throw new HttpError(400, zipCheck.reason)
        }

        let zip: JSZip
        try {
          zip = await JSZip.loadAsync(file.buffer)
        } catch {
          throw new HttpError(400, 'Invalid DOCX file.')
        }

        const docEntry = zip.file('word/document.xml')
        if (!docEntry) {
          throw new HttpError(400, 'Invalid Word document (only .docx files are supported).')
        }

        const xml = await docEntry.async('string')
        const paragraphs = xml.match(/<w:p[\s>][\s\S]*?<\/w:p>/g) || []
        const blocks: Array<{ text: string; heading?: boolean }> = []

        for (const pXml of paragraphs) {
          const isHeading = /w:pStyle w:val="Heading/i.test(pXml)
          const textRuns = [...pXml.matchAll(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g)]
            .map((m) => decodeXmlEntities(m[1]))
            .join('')
            .trim()
          if (textRuns) {
            blocks.push({ text: textRuns, heading: isHeading })
          }
        }

        if (blocks.length === 0) {
          throw new HttpError(400, 'No readable text found inside this Word document.')
        }

        const pdfBuffer = await renderBlocksToPdf(blocks)
        const baseName = sanitizeFilename(file.originalname.replace(/\.docx?$/i, ''))
        res.setHeader('Content-Type', PDF_MIME)
        res.setHeader('Content-Disposition', buildContentDisposition(`${baseName}.pdf`))
        res.send(pdfBuffer)
      } catch (err) {
        next(err)
      }
    },
  )

  // 9. Excel (.xlsx) to PDF
  app.post(
    '/api/pdf/excel-to-pdf',
    heavyPdfLimiter,
    heavyConcurrencyGuard,
    uploadXlsxSingle.single('file'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const file = req.file
        if (!file) throw new HttpError(400, 'Select an Excel (.xlsx) file.')
        if (file.buffer.length > MAX_FILE_SIZE) throw new HttpError(413, 'Individual file exceeds 25 MB.')

        const scan = await scanUploadedBuffer(file.buffer)
        if (!scan.clean) throw new HttpError(400, scan.reason)

        const zipCheck = inspectZipArchiveSafety(file.buffer)
        if (!zipCheck.ok) {
          logSecurityEvent({
            event: 'archive_bomb_blocked',
            severity: 'warn',
            ip: getClientIp(req),
            method: req.method,
            path: req.path,
            status: 400,
            detail: zipCheck.reason,
          })
          throw new HttpError(400, zipCheck.reason)
        }

        const wb = new ExcelJS.Workbook()
        try {
          await wb.xlsx.load(file.buffer as unknown as ArrayBuffer)
        } catch {
          throw new HttpError(400, 'Invalid Excel (.xlsx) file.')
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
            if (line) {
              blocks.push({ text: line })
            }
          })
        })

        if (blocks.length === 0) {
          throw new HttpError(400, 'No data found inside this Excel workbook.')
        }

        const pdfBuffer = await renderBlocksToPdf(blocks, true)
        const baseName = sanitizeFilename(file.originalname.replace(/\.xlsx?$/i, ''))
        res.setHeader('Content-Type', PDF_MIME)
        res.setHeader('Content-Disposition', buildContentDisposition(`${baseName}.pdf`))
        res.send(pdfBuffer)
      } catch (err) {
        next(err)
      }
    },
  )

  // 10. PowerPoint (.pptx) to PDF
  app.post(
    '/api/pdf/ppt-to-pdf',
    heavyPdfLimiter,
    heavyConcurrencyGuard,
    uploadPptxSingle.single('file'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const file = req.file
        if (!file) throw new HttpError(400, 'Select a PowerPoint (.pptx) file.')
        if (file.buffer.length > MAX_FILE_SIZE) throw new HttpError(413, 'Individual file exceeds 25 MB.')

        const scan = await scanUploadedBuffer(file.buffer)
        if (!scan.clean) throw new HttpError(400, scan.reason)

        const zipCheck = inspectZipArchiveSafety(file.buffer)
        if (!zipCheck.ok) {
          logSecurityEvent({
            event: 'archive_bomb_blocked',
            severity: 'warn',
            ip: getClientIp(req),
            method: req.method,
            path: req.path,
            status: 400,
            detail: zipCheck.reason,
          })
          throw new HttpError(400, zipCheck.reason)
        }

        let zip: JSZip
        try {
          zip = await JSZip.loadAsync(file.buffer)
        } catch {
          throw new HttpError(400, 'Invalid PPTX file.')
        }

      const slideNames = Object.keys(zip.files)
        .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
        .sort((a, b) => {
          const na = Number(a.match(/slide(\d+)\.xml/i)?.[1] || 0)
          const nb = Number(b.match(/slide(\d+)\.xml/i)?.[1] || 0)
          return na - nb
        })

      if (slideNames.length === 0) {
        throw new HttpError(400, 'Invalid PowerPoint file (no slides found in .pptx).')
      }

      const doc = await PDFDocument.create()
      const regularFont = await doc.embedFont(StandardFonts.Helvetica)
      const boldFont = await doc.embedFont(StandardFonts.HelveticaBold)

      for (let i = 0; i < slideNames.length; i++) {
        const xml = await zip.file(slideNames[i])!.async('string')
        const paras = xml.match(/<a:p[\s>][\s\S]*?<\/a:p>/g) || []
        const lines: string[] = []
        for (const pXml of paras) {
          const text = [...pXml.matchAll(/<a:t[^>]*>([\s\S]*?)<\/a:t>/g)]
            .map((m) => decodeXmlEntities(m[1]))
            .join('')
            .trim()
          if (text) lines.push(text)
        }

        const page = doc.addPage([792, 445.5]) // 16:9 slide proportion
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
            page.drawText(wLine, {
              x: 42,
              y,
              size,
              font,
              color: rgb(0.15, 0.17, 0.22),
            })
            y -= isTitle ? 26 : 18
          }
          y -= 4
        }
      }

      const pdfBuffer = Buffer.from(await doc.save())
      const baseName = sanitizeFilename(file.originalname.replace(/\.pptx?$/i, ''))
      res.setHeader('Content-Type', PDF_MIME)
      res.setHeader('Content-Disposition', buildContentDisposition(`${baseName}.pdf`))
      res.setHeader('X-Converted-Pages', String(slideNames.length))
      res.send(pdfBuffer)
    } catch (err) {
      next(err)
    }
  })

  // 11. HTML to PDF (ReDoS-safe linear parser + strict size cap)
  app.post('/api/pdf/html-to-pdf', uploadHtmlSingle.single('file'), async (req: Request, res: Response, next: NextFunction) => {
    try {
      let rawHtml = String(req.body?.html || '')
      if (req.file) {
        if (req.file.buffer.length > SECURITY_CONFIG.maxHtmlBytes) {
          throw new HttpError(413, 'HTML file exceeds 512 KB limit.')
        }
        const scan = await scanUploadedBuffer(req.file.buffer)
        if (!scan.clean) throw new HttpError(400, scan.reason)
        if (req.file.buffer.includes(0)) {
          throw new HttpError(400, 'Invalid binary bytes in HTML file.')
        }
        rawHtml = req.file.buffer.toString('utf8')
      }
      if (Buffer.byteLength(rawHtml, 'utf8') > SECURITY_CONFIG.maxHtmlBytes) {
        throw new HttpError(413, 'HTML input exceeds 512 KB limit.')
      }
      if (!rawHtml.trim()) {
        throw new HttpError(400, 'Enter HTML markup or upload an HTML file.')
      }

      const blocks = extractHtmlBlocksLinear(rawHtml, decodeXmlEntities)
      if (blocks.length === 0) {
        throw new HttpError(400, 'No readable content found in HTML.')
      }

      const pdfBuffer = await renderBlocksToPdf(blocks)
      const baseName = req.file ? sanitizeFilename(req.file.originalname.replace(/\.html?$/i, '')) : 'webpage'
      res.setHeader('Content-Type', PDF_MIME)
      res.setHeader('Content-Disposition', buildContentDisposition(`${baseName}.pdf`))
      res.send(pdfBuffer)
    } catch (err) {
      next(err)
    }
  })

  // 12. Edit PDF (Add text stamp + optional page numbers)
  app.post('/api/pdf/edit', uploadPdfSingle.single('file'), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const file = req.file
      if (!file) throw new HttpError(400, 'Select a PDF file.')

      const text = sanitizePdfText(String(req.body?.text || '')).trim()
      const addPageNumbers = ['true', '1', 'yes'].includes(String(req.body?.addPageNumbers || 'false').toLowerCase())
      if (!text && !addPageNumbers) {
        throw new HttpError(400, 'Enter text to add or enable page numbering.')
      }
      if (text.length > 120) {
        throw new HttpError(400, 'Text must be 120 characters or fewer.')
      }

      const rawFontSize = Number(req.body?.fontSize ?? 16)
      if (!Number.isFinite(rawFontSize) || rawFontSize < 8 || rawFontSize > 64) {
        throw new HttpError(400, 'Font size must be a number between 8 and 64 pt.')
      }
      const fontSize = rawFontSize
      const position = String(req.body?.position || 'top-left')
      const allowedPositions = ['top-left', 'top-right', 'bottom-left', 'bottom-right', 'center']
      if (!allowedPositions.includes(position)) {
        throw new HttpError(400, 'Choose a valid text position.')
      }
      const pageSpec = String(req.body?.pages || 'all').trim()
      if (pageSpec.length > 100) {
        throw new HttpError(400, 'Page selection must be 100 characters or fewer.')
      }
      const color = parseColorChoice(String(req.body?.color || 'black'))

      const doc = await loadPdfOrThrow(file.buffer)
      const totalPages = doc.getPageCount()
      const targets = expandPageTargets(pageSpec, totalPages, parsePageRanges)
      if (targets.length === 0) {
        throw new HttpError(400, 'Select at least one valid page.')
      }
      const font = await doc.embedFont(StandardFonts.HelveticaBold)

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
        const pages = doc.getPages()
        pages.forEach((page, i) => {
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

      const outBytes = Buffer.from(await doc.save())
      const baseName = sanitizeFilename(file.originalname)
      res.setHeader('Content-Type', PDF_MIME)
      res.setHeader('Content-Disposition', buildContentDisposition(`${baseName}_edited.pdf`))
      res.send(outBytes)
    } catch (err) {
      next(err)
    }
  })

  // 13. Sign PDF (Embed PNG signature onto chosen page(s))
  app.post('/api/pdf/sign', uploadPdfSingle.single('file'), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const file = req.file
      if (!file) throw new HttpError(400, 'Select a PDF file.')

      const sigDataUrl = String(req.body?.signature || '')
      const prefix = 'data:image/png;base64,'
      if (!sigDataUrl.startsWith(prefix)) {
        throw new HttpError(400, 'Draw or type a signature before signing.')
      }

      const pngBuffer = Buffer.from(sigDataUrl.slice(prefix.length), 'base64')
      if (pngBuffer.length < 32 || pngBuffer.length > 5 * 1024 * 1024 || !isPngSignature(pngBuffer)) {
        throw new HttpError(400, 'Invalid PNG signature image.')
      }

      const doc = await loadPdfOrThrow(file.buffer)
      const sigImage = await doc.embedPng(pngBuffer)
      const totalPages = doc.getPageCount()
      const pageSpec = String(req.body?.pages || String(totalPages))
      const position = String(req.body?.position || 'bottom-right')
      const targets = expandPageTargets(pageSpec, totalPages, parsePageRanges)

      const maxSigW = 160
      const maxSigH = 65
      const scale = Math.min(maxSigW / sigImage.width, maxSigH / sigImage.height)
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

      const outBytes = Buffer.from(await doc.save())
      const baseName = sanitizeFilename(file.originalname)
      res.setHeader('Content-Type', PDF_MIME)
      res.setHeader('Content-Disposition', buildContentDisposition(`${baseName}_signed.pdf`))
      res.send(outBytes)
    } catch (err) {
      next(err)
    }
  })

  // 14. Summarize PDF (Deterministic local extractive summary — no external LLM)
  app.post('/api/pdf/summarize', uploadPdfSingle.single('file'), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const file = req.file
      if (!file) throw new HttpError(400, 'Select a PDF file.')
      const doc = await loadPdfOrThrow(file.buffer)
      const totalPages = doc.getPageCount()

      const pagesContent = await extractPdfTextPages(file.buffer)
      const pageTexts = pagesContent.map((pc) =>
        pc.lines
          .map((l) => l.text)
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim(),
      )

      const fullText = pageTexts.filter(Boolean).join(' ')
      if (!fullText) {
        throw new HttpError(400, 'No extractable text found in this PDF to summarize.')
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
        return {
          sentence,
          idx,
          score: score / Math.max(4, Math.sqrt(sWords.length)),
        }
      })

      const topCount = Math.min(6, Math.max(1, scored.length))
      const summaryPoints = scored
        .sort((a, b) => b.score - a.score)
        .slice(0, topCount)
        .sort((a, b) => a.idx - b.idx)
        .map((s) => s.sentence)

      const totalWords = fullText.split(/\s+/).filter(Boolean).length
      const readingMinutes = Math.max(1, Math.ceil(totalWords / 200))

      res.json({
        filename: file.originalname,
        pages: totalPages,
        wordCount: totalWords,
        readingMinutes,
        keywords,
        summaryPoints,
      })
    } catch (err) {
      next(err)
    }
  })

  // 15. Target-KB PDF Compression (100 KB, 200 KB, 500 KB, or custom limit)
  app.post(
    '/api/pdf/compress-target',
    heavyPdfLimiter,
    heavyConcurrencyGuard,
    uploadPdfSingle.single('file'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const file = req.file
        if (!file) throw new HttpError(400, 'Select a PDF file.')

        const targetKb = Number(req.body?.targetKb ?? 0)
        if (!Number.isFinite(targetKb) || targetKb < 10 || targetKb > 25_000) {
          throw new HttpError(400, 'Target size must be between 10 KB and 25,000 KB.')
        }
        const targetBytes = Math.round(targetKb * 1024)

        const srcDoc = await loadPdfOrThrow(file.buffer)
        const expectedPages = srcDoc.getPageCount()
        const originalSize = file.buffer.length
        const baseName = sanitizeFilename(file.originalname)

        const lossless = await compressPdfItem(
          { name: file.originalname, buffer: file.buffer, mimeType: PDF_MIME },
          'maximum',
        )
        let bestBuffer = lossless.item.buffer
        let modeLabel = 'lossless'

        if (bestBuffer.length > targetBytes) {
          const gsSteps = [
            { dpi: 144, jpegQ: 75 },
            { dpi: 110, jpegQ: 62 },
            { dpi: 90, jpegQ: 50 },
            { dpi: 72, jpegQ: 38 },
            { dpi: 58, jpegQ: 28 },
          ]

          await withTempDir(async (dir) => {
            const inputPath = path.join(dir, 'input.pdf')
            await fs.writeFile(inputPath, file.buffer)

            for (const step of gsSteps) {
              const outPath = path.join(dir, `out-${step.dpi}.pdf`)
              try {
                await runGhostscriptSafe(
                  [
                    '-dNOPAUSE',
                    '-dBATCH',
                    '-dSAFER',
                    '-sDEVICE=pdfwrite',
                    '-dCompatibilityLevel=1.4',
                    '-dEmbedAllFonts=true',
                    '-dSubsetFonts=true',
                    '-dCompressFonts=true',
                    '-dDownsampleColorImages=true',
                    '-dColorImageDownsampleType=/Bicubic',
                    `-dColorImageResolution=${step.dpi}`,
                    '-dDownsampleGrayImages=true',
                    '-dGrayImageDownsampleType=/Bicubic',
                    `-dGrayImageResolution=${step.dpi}`,
                    '-dDownsampleMonoImages=true',
                    '-dMonoImageDownsampleType=/Subsample',
                    `-dMonoImageResolution=${Math.max(150, step.dpi * 2)}`,
                    '-dAutoFilterColorImages=false',
                    '-dColorImageFilter=/DCTEncode',
                    '-dAutoFilterGrayImages=false',
                    '-dGrayImageFilter=/DCTEncode',
                    `-dJPEGQ=${step.jpegQ}`,
                    `-sOutputFile=${outPath}`,
                    inputPath,
                  ],
                  dir,
                )

                const candidateBuf = await fs.readFile(outPath)
                if (candidateBuf.length < 16) continue
                const verifyDoc = await PDFDocument.load(candidateBuf, { ignoreEncryption: true })
                if (verifyDoc.getPageCount() !== expectedPages) continue

                if (candidateBuf.length < bestBuffer.length) {
                  bestBuffer = candidateBuf
                  modeLabel = `adaptive-${step.dpi}dpi`
                }
                if (bestBuffer.length <= targetBytes) {
                  break
                }
              } catch {
                // Continue trying lower step or fall back to smallest valid candidate
              }
            }
          })
        }

        const outputSize = bestBuffer.length
        const saved = Math.max(0, Math.round((1 - outputSize / originalSize) * 100))
        const targetMet = outputSize <= targetBytes

        res.setHeader('Content-Type', PDF_MIME)
        res.setHeader('Content-Disposition', buildContentDisposition(`${baseName}_${Math.round(targetKb)}kb.pdf`))
        res.setHeader('X-Original-Size', String(originalSize))
        res.setHeader('X-Output-Size', String(outputSize))
        res.setHeader('X-Target-Bytes', String(targetBytes))
        res.setHeader('X-Target-Met', targetMet ? 'true' : 'false')
        res.setHeader('X-Saved-Percentage', String(saved))
        res.setHeader('X-Compression-Mode', modeLabel)
        res.send(bestBuffer)
      } catch (err) {
        next(err)
      }
    },
  )

  // 16. Merge Identity Documents (JPG/PNG/PDF front & back onto single A4 sheet or sequential pages)
  app.post(
    '/api/pdf/merge-identity',
    heavyPdfLimiter,
    heavyConcurrencyGuard,
    uploadIdentityMany.array('files'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const files = (req.files as Express.Multer.File[] | undefined) || []
        if (files.length < 2) {
          throw new HttpError(400, 'Select at least two identity files (e.g. front and back).')
        }

        const layout = String(req.body?.layout || 'single-a4-sheet')
        if (layout !== 'single-a4-sheet' && layout !== 'separate-pages') {
          throw new HttpError(400, "Invalid layout. Use 'single-a4-sheet' or 'separate-pages'.")
        }

        const outDoc = await PDFDocument.create()
        type IdentitySlot =
          | { kind: 'image'; embedded: Awaited<ReturnType<PDFDocument['embedJpg']>> }
          | { kind: 'pdf-page'; embedded: Awaited<ReturnType<PDFDocument['embedPage']>> }

        const slots: IdentitySlot[] = []
        let totalSize = 0

        for (const f of files) {
          totalSize += f.buffer.length
          if (f.buffer.length > MAX_FILE_SIZE) {
            throw new HttpError(413, 'Individual file exceeds 25 MB.')
          }
          if (totalSize > MAX_TOTAL_SIZE) {
            throw new HttpError(413, 'Total upload exceeds 50 MB.')
          }

          const scan = await scanUploadedBuffer(f.buffer)
          if (!scan.clean) {
            throw new HttpError(400, scan.reason)
          }

          if (isPdfBuffer(f.buffer)) {
            const srcDoc = await loadPdfOrThrow(f.buffer)
            const pages = srcDoc.getPages()
            if (slots.length + pages.length > SECURITY_CONFIG.maxPdfPages) {
              throw new HttpError(413, `Maximum ${SECURITY_CONFIG.maxPdfPages} pages allowed.`)
            }
            const embeddedPages = await outDoc.embedPages(pages)
            for (const ep of embeddedPages) {
              slots.push({ kind: 'pdf-page', embedded: ep })
            }
          } else if (isJpegSignature(f.buffer)) {
            const embedded = await outDoc.embedJpg(f.buffer)
            slots.push({ kind: 'image', embedded })
          } else if (isPngSignature(f.buffer)) {
            const embedded = await outDoc.embedPng(f.buffer)
            slots.push({ kind: 'image', embedded })
          } else {
            throw new HttpError(
              400,
              `Unsupported image or PDF signature in "${sanitizeFilename(f.originalname)}". Upload valid JPG, PNG, or PDF files.`,
            )
          }
        }

        if (slots.length === 0) {
          throw new HttpError(400, 'No valid pages or images found to merge.')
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

        const outBytes = Buffer.from(await outDoc.save())
        res.setHeader('Content-Type', PDF_MIME)
        res.setHeader('Content-Disposition', buildContentDisposition('identity_documents.pdf'))
        res.setHeader('X-Merged-Items', String(slots.length))
        res.setHeader('X-Converted-Pages', String(outDoc.getPageCount()))
        res.send(outBytes)
      } catch (err) {
        next(err)
      }
    },
  )
}
