export function createSamplePdfBuffer(pagesText: string[] = ['DocuTools Sample PDF Page 1']): Buffer {
  const objects: string[] = []
  const pageObjNums: number[] = []
  // 1 = Catalog, 2 = Pages, 3 = Font
  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n')
  objects.push('') // placeholder for 2 0 obj (Pages)
  objects.push('3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n')

  let nextObjNum = 4
  for (const text of pagesText) {
    const pageNum = nextObjNum++
    const contentNum = nextObjNum++
    pageObjNums.push(pageNum)

    const safeLines = text
      .split('\n')
      .map((line) => line.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)'))
    const drawOps = safeLines
      .map((line, idx) => `BT /F1 14 Tf 50 ${760 - idx * 22} Td (${line}) Tj ET`)
      .join('\n')

    objects.push(
      `${pageNum} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentNum} 0 R >>\nendobj\n`,
    )
    objects.push(
      `${contentNum} 0 obj\n<< /Length ${Buffer.byteLength(drawOps, 'latin1')} >>\nstream\n${drawOps}\nendstream\nendobj\n`,
    )
  }

  objects[1] = `2 0 obj\n<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${pageObjNums.length} >>\nendobj\n`

  let pdf = '%PDF-1.4\n'
  const offsets: number[] = [0]
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'latin1'))
    pdf += obj
  }

  const xrefOffset = Buffer.byteLength(pdf, 'latin1')
  pdf += `xref\n0 ${objects.length + 1}\n`
  pdf += '0000000000 65535 f \n'
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  return Buffer.from(pdf, 'latin1')
}

export function makePdfUpload(name: string, pagesText: string[]) {
  return {
    name,
    mimeType: 'application/pdf',
    buffer: createSamplePdfBuffer(pagesText),
  }
}

export function makeTextUpload(name = 'test-invalid.txt', content = 'not a pdf') {
  return {
    name,
    mimeType: 'text/plain',
    buffer: Buffer.from(content, 'utf8'),
  }
}
