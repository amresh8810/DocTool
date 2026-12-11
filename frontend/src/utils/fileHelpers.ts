export const MAX_FILE_SIZE = 25 * 1024 * 1024

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`
}

export function sanitizeDownloadFilename(rawName: string | undefined, fallback: string): string {
  const safeFallback = fallback.replace(/[\\/:*?"<>|]/g, '_') || 'document.pdf'
  if (!rawName) return safeFallback
  let stripped = ''
  for (let i = 0; i < rawName.length; i++) {
    const code = rawName.charCodeAt(i)
    if (code >= 0x20 && code !== 0x7f) {
      stripped += rawName[i]
    }
  }
  const base = stripped.split(/[/\\]/).pop() || ''
  const cleaned = base
    .replace(/\.\.+/g, '.')
    .replace(/[\\/:*?"<>|;]/g, '_')
    .replace(/^\.+/, '')
    .trim()
    .slice(0, 120)
  return cleaned || safeFallback
}

export function validateUploadFile(
  file: File,
  allowedExtensions: string[],
  maxBytes = MAX_FILE_SIZE,
): string | null {
  const lowerName = file.name.toLowerCase()
  const extMatch = allowedExtensions.some((ext) => lowerName.endsWith(ext.toLowerCase()))
  if (!extMatch) {
    return `${file.name}: Unsupported file format.`
  }
  if (file.size <= 0) {
    return `${file.name}: File appears to be empty.`
  }
  if (file.size > maxBytes) {
    return `${file.name}: Exceeds ${Math.round(maxBytes / (1024 * 1024))} MB upload limit.`
  }
  return null
}

export async function downloadResponseBlob(response: Response, fallbackFilename: string) {
  const disposition = response.headers.get('Content-Disposition') || ''
  const match = disposition.match(/filename="?([^";]+)"?/i)
  const filename = sanitizeDownloadFilename(match?.[1], fallbackFilename)

  const blob = await response.blob()
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.rel = 'noopener noreferrer'
  document.body.appendChild(a)
  a.click()
  window.URL.revokeObjectURL(url)
  document.body.removeChild(a)
  return { filename, size: blob.size }
}
