import { processPdfInBrowser } from './browserPdfEngine'

type ExecutionMode = 'server' | 'browser'

let cachedModePromise: Promise<ExecutionMode> | null = null

async function detectExecutionMode(): Promise<ExecutionMode> {
  if (!cachedModePromise) {
    cachedModePromise = (async () => {
      try {
        const controller = new AbortController()
        const timer = window.setTimeout(() => controller.abort(), 2000)
        const res = await fetch('/health', { signal: controller.signal, cache: 'no-store' })
        window.clearTimeout(timer)
        if (res.ok) {
          const data = (await res.json().catch(() => ({}))) as { mode?: string }
          if (data.mode === 'server') {
            return 'server'
          }
        }
      } catch {
        // Offline or edge-only host
      }
      return 'browser'
    })()
  }
  return cachedModePromise
}

export async function postPdfApi(endpoint: string, formData: FormData): Promise<Response> {
  const mode = await detectExecutionMode()
  if (mode === 'browser') {
    return processPdfInBrowser(endpoint, formData)
  }

  try {
    const res = await fetch(endpoint, { method: 'POST', body: formData })
    if (res.status === 501 || res.status === 503) {
      cachedModePromise = Promise.resolve('browser')
      return processPdfInBrowser(endpoint, formData)
    }
    return res
  } catch {
    cachedModePromise = Promise.resolve('browser')
    return processPdfInBrowser(endpoint, formData)
  }
}
