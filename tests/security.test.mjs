import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import { PDFDocument, PDFName, StandardFonts } from 'pdf-lib'
import JSZip from 'jszip'

const BASE_URL = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000'

async function makeValidPdf(text = 'Security verification document') {
  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const page = doc.addPage([595, 842])
  page.drawText(text, { x: 50, y: 760, size: 14, font })
  return Buffer.from(await doc.save())
}

function buildZipBufferWithRawEntry(entryName, uncompressedSizeOverride, contentBuf = Buffer.from('A')) {
  // Craft a valid single-entry ZIP structure, optionally spoofing Central Directory uncompressed size (zip bomb test)
  const nameBuf = Buffer.from(entryName, 'utf8')
  const crc = 0xd3d99e8b
  const compressedSize = contentBuf.length
  const uncompressedSize = uncompressedSizeOverride ?? contentBuf.length

  const localHeader = Buffer.alloc(30 + nameBuf.length)
  localHeader.writeUInt32LE(0x04034b50, 0)
  localHeader.writeUInt16LE(20, 4)
  localHeader.writeUInt16LE(0, 6)
  localHeader.writeUInt16LE(0, 8)
  localHeader.writeUInt16LE(0, 10)
  localHeader.writeUInt16LE(0, 12)
  localHeader.writeUInt32LE(crc >>> 0, 14)
  localHeader.writeUInt32LE(compressedSize, 18)
  localHeader.writeUInt32LE(contentBuf.length, 22)
  localHeader.writeUInt16LE(nameBuf.length, 26)
  localHeader.writeUInt16LE(0, 28)
  nameBuf.copy(localHeader, 30)

  const cdOffset = localHeader.length + contentBuf.length
  const cdHeader = Buffer.alloc(46 + nameBuf.length)
  cdHeader.writeUInt32LE(0x02014b50, 0)
  cdHeader.writeUInt16LE(20, 4)
  cdHeader.writeUInt16LE(20, 6)
  cdHeader.writeUInt16LE(0, 8)
  cdHeader.writeUInt16LE(0, 10)
  cdHeader.writeUInt16LE(0, 12)
  cdHeader.writeUInt16LE(0, 14)
  cdHeader.writeUInt32LE(crc >>> 0, 16)
  cdHeader.writeUInt32LE(compressedSize, 20)
  cdHeader.writeUInt32LE(uncompressedSize, 24)
  cdHeader.writeUInt16LE(nameBuf.length, 28)
  cdHeader.writeUInt16LE(0, 30)
  cdHeader.writeUInt16LE(0, 32)
  cdHeader.writeUInt16LE(0, 34)
  cdHeader.writeUInt16LE(0, 36)
  cdHeader.writeUInt32LE(0, 38)
  cdHeader.writeUInt32LE(0, 42)
  nameBuf.copy(cdHeader, 46)

  const eocd = Buffer.alloc(22)
  eocd.writeUInt32LE(0x06054b50, 0)
  eocd.writeUInt16LE(0, 4)
  eocd.writeUInt16LE(0, 6)
  eocd.writeUInt16LE(1, 8)
  eocd.writeUInt16LE(1, 10)
  eocd.writeUInt32LE(cdHeader.length, 12)
  eocd.writeUInt32LE(cdOffset, 16)
  eocd.writeUInt16LE(0, 20)

  return Buffer.concat([localHeader, contentBuf, cdHeader, eocd])
}

test('Security HTTP headers, no-cache API policy, and fingerprint removal', async () => {
  const pageRes = await fetch(`${BASE_URL}/`)
  assert.equal(pageRes.status, 200)
  assert.equal(pageRes.headers.get('x-powered-by'), null)
  assert.equal(pageRes.headers.get('x-content-type-options'), 'nosniff')
  assert.equal(pageRes.headers.get('x-frame-options'), 'SAMEORIGIN')
  assert.equal(pageRes.headers.get('referrer-policy'), 'strict-origin-when-cross-origin')
  assert.equal(pageRes.headers.get('cross-origin-opener-policy'), 'same-origin-allow-popups')
  assert.match(pageRes.headers.get('content-security-policy') || '', /default-src 'self'/)
  assert.match(pageRes.headers.get('content-security-policy') || '', /object-src 'none'/)

  const apiRes = await fetch(`${BASE_URL}/api/sitemap.xml`)
  assert.equal(apiRes.status, 200)
  assert.match(apiRes.headers.get('cache-control') || '', /no-store/)
})

test('CORS / Origin enforcement blocks untrusted cross-origin API requests', async () => {
  const evilRes = await fetch(`${BASE_URL}/api/sitemap.xml`, {
    headers: { Origin: 'https://attacker.example.com' },
  })
  assert.equal(evilRes.status, 403)

  const malformedRes = await fetch(`${BASE_URL}/api/sitemap.xml`, {
    headers: { Origin: 'not-a-valid-url' },
  })
  assert.equal(malformedRes.status, 403)

  const sameOriginRes = await fetch(`${BASE_URL}/api/sitemap.xml`, {
    headers: { Origin: BASE_URL },
  })
  assert.equal(sameOriginRes.status, 200)
  assert.equal(sameOriginRes.headers.get('access-control-allow-origin'), BASE_URL)
})

test('Upload security rejects disguised executables, fake PDF extensions, and malformed PDFs', async () => {
  const payloads = [
    { name: 'malware.pdf', mime: 'application/pdf', buf: Buffer.from('MZ\x90\x00This is a PE executable') },
    { name: 'elf.pdf', mime: 'application/pdf', buf: Buffer.from('\x7fELF\x02\x01\x01\x00') },
    { name: 'script.pdf', mime: 'application/pdf', buf: Buffer.from('#!/bin/sh\nrm -rf /') },
    { name: 'fake.pdf', mime: 'application/pdf', buf: Buffer.from('<html><script>alert(1)</script></html>') },
    { name: 'corrupt.pdf', mime: 'application/pdf', buf: Buffer.from('%PDF-1.7\nthis is corrupted garbage') },
    { name: 'wrong.exe', mime: 'application/x-msdownload', buf: Buffer.from('MZ\x90\x00') },
  ]

  for (const p of payloads) {
    const fd = new FormData()
    fd.append('file', new Blob([p.buf], { type: p.mime }), p.name)
    const res = await fetch(`${BASE_URL}/api/pdf/compress`, { method: 'POST', body: fd })
    assert.equal(res.status, 400, `Expected 400 for ${p.name}`)
    const json = await res.json()
    assert.ok(json.detail)
    assert.doesNotMatch(json.detail, /\/app\/|node_modules|Error:\s+at\s+/i)
  }
})

test('Malicious PDF payload filter blocks /JavaScript, /Launch, and /RichMedia triggers (raw & compressed ObjStm)', async () => {
  const doc = await PDFDocument.create()
  doc.addPage([595, 842])
  const uncompressedRaw = Buffer.from(await doc.save({ useObjectStreams: false })).toString('latin1')

  // Uncompressed raw PDF payloads + hex-obfuscated PDF name (/J#61vaScript)
  const dangerousPayloads = [
    Buffer.from(
      uncompressedRaw.replace('/Type /Catalog', '/Type /Catalog /OpenAction << /S /JavaScript /JS (app.alert(1)) >>'),
      'latin1',
    ),
    Buffer.from(
      uncompressedRaw.replace('/Type /Catalog', '/Type /Catalog /OpenAction << /S /J#61vaScript /JS (app.alert(1)) >>'),
      'latin1',
    ),
    Buffer.from(
      uncompressedRaw.replace('/Type /Catalog', '/Type /Catalog /OpenAction << /S /Launch /F (cmd.exe) >>'),
      'latin1',
    ),
    Buffer.from(
      uncompressedRaw.replace('/Type /Catalog', '/Type /Catalog /RichMedia << /Asset true >>'),
      'latin1',
    ),
  ]

  // Also create a compressed /ObjStm PDF with /OpenAction /JavaScript hidden inside FlateDecode object stream
  const objStmDoc = await PDFDocument.create()
  objStmDoc.addPage([595, 842])
  const actionDict = objStmDoc.context.obj({
    S: PDFName.of('JavaScript'),
    JS: 'app.alert(1)',
  })
  objStmDoc.catalog.set(PDFName.of('OpenAction'), actionDict)
  dangerousPayloads.push(Buffer.from(await objStmDoc.save({ useObjectStreams: true })))

  for (const payloadBuf of dangerousPayloads) {
    const fd = new FormData()
    fd.append('file', new Blob([payloadBuf], { type: 'application/pdf' }), 'exploit.pdf')
    const res = await fetch(`${BASE_URL}/api/pdf/compress`, { method: 'POST', body: fd })
    assert.equal(res.status, 400)
    const json = await res.json()
    assert.match(json.detail, /blocked for security/i)
  }
})

test('ZIP bomb and Zip Slip traversal are blocked before archive inflation', async () => {
  // 1) Zip Slip entry "../../../etc/passwd" inside .docx
  const zipSlipBuf = buildZipBufferWithRawEntry('../../../etc/passwd', 1, Buffer.from('root:x:0:0'))
  const fd1 = new FormData()
  fd1.append(
    'file',
    new Blob([zipSlipBuf], {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    }),
    'traversal.docx',
  )
  const res1 = await fetch(`${BASE_URL}/api/pdf/word-to-pdf`, { method: 'POST', body: fd1 })
  assert.equal(res1.status, 400)
  const j1 = await res1.json()
  assert.match(j1.detail, /path traversal/i)

  // 2) Zip Bomb (claims 24 MB uncompressed vs 5 bytes compressed -> >120:1 ratio)
  const bombBuf = buildZipBufferWithRawEntry('word/document.xml', 24 * 1024 * 1024, Buffer.from('AAAAA'))
  const fd2 = new FormData()
  fd2.append(
    'file',
    new Blob([bombBuf], {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    }),
    'bomb.docx',
  )
  const res2 = await fetch(`${BASE_URL}/api/pdf/word-to-pdf`, { method: 'POST', body: fd2 })
  assert.equal(res2.status, 400)
  const j2 = await res2.json()
  assert.match(j2.detail, /zip bomb/i)

  // 3) Valid minimal ZIP lacking DOCX signature rejected cleanly
  const plainZip = new JSZip()
  plainZip.file('hello.txt', 'not a docx')
  const nonDocxBuf = await plainZip.generateAsync({ type: 'nodebuffer' })
  const fd3 = new FormData()
  fd3.append(
    'file',
    new Blob([nonDocxBuf], {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    }),
    'fake.docx',
  )
  const res3 = await fetch(`${BASE_URL}/api/pdf/word-to-pdf`, { method: 'POST', body: fd3 })
  assert.equal(res3.status, 400)
})

test('Oversized file upload (>25MB) returns sanitized 413 error without internal paths', async () => {
  const huge = Buffer.alloc(26 * 1024 * 1024, 0x41)
  huge.write('%PDF-1.7\n', 0, 'latin1')
  const fd = new FormData()
  fd.append('file', new Blob([huge], { type: 'application/pdf' }), 'oversized.pdf')

  const res = await fetch(`${BASE_URL}/api/pdf/compress`, { method: 'POST', body: fd })
  assert.equal(res.status, 413)
  const json = await res.json()
  assert.match(json.detail, /exceeds 25 MB|size limit/i)
  assert.doesNotMatch(json.detail, /\/app\/|stack|multer/i)
})

test('HTML-to-PDF enforces size cap and handles unclosed tags linearly (ReDoS safe)', async () => {
  const oversizedHtml = '<p>' + 'A'.repeat(600 * 1024) + '</p>'
  const fd1 = new FormData()
  fd1.append('html', oversizedHtml)
  const res1 = await fetch(`${BASE_URL}/api/pdf/html-to-pdf`, { method: 'POST', body: fd1 })
  assert.equal(res1.status, 413)

  // Stress nested/unclosed tags that used to backtrack badly
  const evilTags = '<div>'.repeat(4000) + 'Safe Text' + '</span>'.repeat(4000)
  const fd2 = new FormData()
  fd2.append('html', evilTags)
  const start = Date.now()
  const res2 = await fetch(`${BASE_URL}/api/pdf/html-to-pdf`, { method: 'POST', body: fd2 })
  const elapsedMs = Date.now() - start
  assert.equal(res2.status, 200)
  assert.ok(elapsedMs < 2000, `Expected linear parse < 2000ms, got ${elapsedMs}ms`)
})

test('Path traversal filenames and Host header XML injection are sanitized', async () => {
  const pdf = await makeValidPdf('Filename sanitization check')
  const fd = new FormData()
  fd.append('file', new Blob([pdf], { type: 'application/pdf' }), '../../../../etc/passwd";evil.pdf')
  fd.append('level', 'fast')
  const res = await fetch(`${BASE_URL}/api/pdf/compress`, { method: 'POST', body: fd })
  assert.equal(res.status, 200)
  const cd = res.headers.get('content-disposition') || ''
  assert.doesNotMatch(cd, /\.\.|\/etc\/|\\|passwd"/)
  assert.match(cd, /attachment; filename="[^"]+\.pdf"/)

  const smRes = await fetch(`${BASE_URL}/api/sitemap.xml`, {
    headers: { Host: 'evil.com<script>alert(1)</script>' },
  })
  assert.equal(smRes.status, 200)
  const xml = await smRes.text()
  assert.doesNotMatch(xml, /<script>/)
  assert.doesNotMatch(xml, /evil\.com/)
})

test('Sign PDF validates PNG signature and Workflow validates step schemas', async () => {
  const pdf = await makeValidPdf('Sign & workflow check')

  // Fake SVG/HTML masquerading as PNG data URL
  const signFd = new FormData()
  signFd.append('file', new Blob([pdf], { type: 'application/pdf' }), 'doc.pdf')
  signFd.append(
    'signature',
    `data:image/png;base64,${Buffer.from('<svg onload=alert(1)>').toString('base64')}`,
  )
  const signRes = await fetch(`${BASE_URL}/api/pdf/sign`, { method: 'POST', body: signFd })
  assert.equal(signRes.status, 400)

  // Workflow exceeding max steps
  const tooManySteps = Array.from({ length: 12 }, () => ({ type: 'compress', level: 'fast' }))
  const wfFd = new FormData()
  wfFd.append('files', new Blob([pdf], { type: 'application/pdf' }), 'doc.pdf')
  wfFd.append('steps', JSON.stringify(tooManySteps))
  const wfRes = await fetch(`${BASE_URL}/api/pdf/workflow/run`, { method: 'POST', body: wfFd })
  assert.equal(wfRes.status, 400)
})

test('Ghostscript temp directories are deleted immediately after processing', async () => {
  const pdf = await makeValidPdf('Temp cleanup check')
  const fd = new FormData()
  fd.append('file', new Blob([pdf], { type: 'application/pdf' }), 'tempcheck.pdf')
  fd.append('password', 'CleanupPass99')
  const res = await fetch(`${BASE_URL}/api/pdf/protect`, { method: 'POST', body: fd })
  assert.equal(res.status, 200)
  await res.arrayBuffer()

  const remainingTmp = fs.readdirSync(os.tmpdir()).filter((name) => name.startsWith('docutools-'))
  assert.equal(remainingTmp.length, 0, `Expected 0 leftover temp dirs, found: ${remainingTmp.join(', ')}`)

  // Verify privacy & policy routes also return 200
  for (const route of ['/privacy', '/terms', '/retention']) {
    const r = await fetch(`${BASE_URL}${route}`)
    assert.equal(r.status, 200)
  }
})

test('Rate limiter blocks excessive unlock requests with HTTP 429 and Retry-After', async () => {
  const pdf = await makeValidPdf('Rate limit check')
  const isolatedTestIp = `198.51.100.${Math.floor(Math.random() * 200) + 10}`

  let saw429 = false
  let retryAfter = ''
  for (let i = 0; i < 18; i++) {
    const fd = new FormData()
    fd.append('file', new Blob([pdf], { type: 'application/pdf' }), 'rl.pdf')
    fd.append('password', 'WrongPass')
    const res = await fetch(`${BASE_URL}/api/pdf/unlock`, {
      method: 'POST',
      headers: { 'CF-Connecting-IP': isolatedTestIp },
      body: fd,
    })
    if (res.status === 429) {
      saw429 = true
      retryAfter = res.headers.get('retry-after') || ''
      assert.equal(res.headers.get('rateLimit-remaining') || res.headers.get('ratelimit-remaining'), '0')
      break
    }
  }
  assert.equal(saw429, true, 'Expected HTTP 429 rate limit response after >15 unlock requests')
  assert.ok(Number(retryAfter) >= 1, 'Expected Retry-After header >= 1')
})

test('Target-KB compress and identity merge reject disguised files and active PDF scripts', async () => {
  const validPdf = await makeValidPdf('Valid Identity Page')
  const fakeImg = Buffer.from('<html><script>alert(1)</script></html>')

  const fakeIdFd = new FormData()
  fakeIdFd.append('files', new Blob([validPdf], { type: 'application/pdf' }), 'front.pdf')
  fakeIdFd.append('files', new Blob([fakeImg], { type: 'image/png' }), 'back.png')
  const fakeIdRes = await fetch(`${BASE_URL}/api/pdf/merge-identity`, { method: 'POST', body: fakeIdFd })
  assert.equal(fakeIdRes.status, 400)

  const doc = await PDFDocument.create()
  doc.addPage([595, 842])
  const raw = Buffer.from(await doc.save({ useObjectStreams: false })).toString('latin1')
  const jsPdf = Buffer.from(
    raw.replace('/Type /Catalog', '/Type /Catalog /OpenAction << /S /JavaScript /JS (app.alert(1)) >>'),
    'latin1',
  )

  const jsTargetFd = new FormData()
  jsTargetFd.append('file', new Blob([jsPdf], { type: 'application/pdf' }), 'evil.pdf')
  jsTargetFd.append('targetKb', '100')
  const jsTargetRes = await fetch(`${BASE_URL}/api/pdf/compress-target`, { method: 'POST', body: jsTargetFd })
  assert.equal(jsTargetRes.status, 400)
})
