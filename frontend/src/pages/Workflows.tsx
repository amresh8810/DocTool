import { useState, useCallback, useMemo, useEffect } from 'react'
import type { DragEvent, ChangeEvent } from 'react'
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  type Timestamp,
} from 'firebase/firestore'
import { Navbar } from '../components/Navbar'
import { postPdfApi } from '../utils/pdfApiClient'
import { Footer } from '../components/Footer'
import { useAuth } from '../context/useAuth'
import { db, handleFirestoreError, OperationType } from '../firebase'
import { ensureUserProfile } from '../utils/userProfile'
import { ToolBreadcrumbs, ToolSeoSection } from '../components/ToolSeoSection'

export type WorkflowStepType = 'merge' | 'split' | 'compress' | 'to-word' | 'to-excel'

export interface WorkflowStep {
  id: string
  type: WorkflowStepType
  level?: 'fast' | 'balanced' | 'maximum'
  mode?: 'ranges' | 'extract'
  pages?: string
  separate?: boolean
}

interface SavedPreset {
  id: string
  name: string
  steps: Omit<WorkflowStep, 'id'>[]
}

interface FileInfo {
  file: File
  name: string
  size: number
  sizeFormatted: string
}

const API_URL = '/api/pdf/workflow/run'
const STORAGE_KEY = 'docutools_workflow_presets_v1'
const MAX_FILE_SIZE = 25 * 1024 * 1024
const MAX_TOTAL_SIZE = 50 * 1024 * 1024
const MAX_STEPS = 6

const STEP_LABELS: Record<WorkflowStepType, { title: string; subtitle: string }> = {
  merge: { title: 'Merge PDF', subtitle: 'Combine multiple PDFs into one document.' },
  split: { title: 'Split PDF', subtitle: 'Split ranges or extract specific pages.' },
  compress: { title: 'Compress PDF', subtitle: 'Reduce file size while keeping quality.' },
  'to-word': { title: 'PDF to Word', subtitle: 'Convert PDF pages into editable DOCX.' },
  'to-excel': { title: 'PDF to Excel', subtitle: 'Extract PDF tables into an XLSX spreadsheet.' },
}

const BUILTIN_PRESETS: { name: string; steps: Omit<WorkflowStep, 'id'>[] }[] = [
  {
    name: 'Merge + Compress',
    steps: [{ type: 'merge' }, { type: 'compress', level: 'balanced' }],
  },
  {
    name: 'Split + Compress',
    steps: [
      { type: 'split', mode: 'ranges', pages: '1-2', separate: false },
      { type: 'compress', level: 'balanced' },
    ],
  },
  {
    name: 'Merge + PDF to Word',
    steps: [{ type: 'merge' }, { type: 'to-word' }],
  },
]

function makeId(): string {
  return `wf_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
}

function sanitizeStepsForStorage(steps: Array<Omit<WorkflowStep, 'id'>>): Array<Omit<WorkflowStep, 'id'>> {
  return steps.slice(0, MAX_STEPS).map((s) => {
    const clean: Omit<WorkflowStep, 'id'> = { type: s.type }
    if (s.type === 'compress' && s.level) {
      clean.level = s.level
    }
    if (s.type === 'split') {
      if (s.mode) clean.mode = s.mode
      if (typeof s.pages === 'string') clean.pages = s.pages.slice(0, 100)
      if (typeof s.separate === 'boolean') clean.separate = s.separate
    }
    return clean
  })
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

function loadSavedPresets(): SavedPreset[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function WorkflowsPage() {
  const { user, authReady, signInWithGoogle } = useAuth()
  const [files, setFiles] = useState<FileInfo[]>([])
  const [steps, setSteps] = useState<WorkflowStep[]>([
    { id: makeId(), type: 'merge' },
    { id: makeId(), type: 'compress', level: 'balanced' },
  ])
  const [localPresets, setLocalPresets] = useState<SavedPreset[]>(() => loadSavedPresets())
  const [cloudPresets, setCloudPresets] = useState<SavedPreset[]>([])
  const [isSavingPreset, setIsSavingPreset] = useState(false)
  const [presetName, setPresetName] = useState('')
  const [dragActive, setDragActive] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [validationErrors, setValidationErrors] = useState<string[]>([])
  const [resultSummary, setResultSummary] = useState<{
    originalSize: number
    outputSize: number
    stepsExecuted: number
    filename: string
  } | null>(null)

  const uid = user?.uid
  const isCloudSignedIn = Boolean(authReady && uid && user?.emailVerified)

  // Live Firestore sync for authenticated user's workflow presets + one-time migration of local presets
  useEffect(() => {
    if (!isCloudSignedIn || !uid) return

    const collectionPath = `users/${uid}/workflows`
    const q = query(
      collection(db, 'users', uid, 'workflows'),
      where('ownerId', '==', uid),
      limit(50),
    )

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const loaded: { preset: SavedPreset; ts: number }[] = []
        snapshot.forEach((docSnap) => {
          const data = docSnap.data()
          const updatedAt = data.updatedAt as Timestamp | undefined
          loaded.push({
            preset: {
              id: docSnap.id,
              name: String(data.name || 'Saved Workflow'),
              steps: Array.isArray(data.steps) ? (data.steps as Omit<WorkflowStep, 'id'>[]) : [],
            },
            ts: updatedAt && typeof updatedAt.toMillis === 'function' ? updatedAt.toMillis() : 0,
          })
        })
        loaded.sort((a, b) => b.ts - a.ts)
        setCloudPresets(loaded.map((item) => item.preset))
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, collectionPath)
      },
    )

    // Migrate any guest localStorage presets to Firestore once user signs in
    const pendingLocal = loadSavedPresets()
    if (pendingLocal.length > 0 && user) {
      void (async () => {
        try {
          await ensureUserProfile(user)

          for (const preset of pendingLocal.slice(0, 8)) {
            const safeId = makeId()
            const cleanName = String(preset.name || 'Saved Workflow').trim().slice(0, 60)
            const cleanSteps = sanitizeStepsForStorage(preset.steps)
            if (!cleanName || cleanSteps.length === 0) continue

            const ref = doc(db, 'users', uid, 'workflows', safeId)
            await setDoc(ref, {
              id: safeId,
              ownerId: uid,
              name: cleanName,
              steps: cleanSteps,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            })
          }
          localStorage.removeItem(STORAGE_KEY)
          setLocalPresets([])
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, collectionPath)
        }
      })()
    }

    return unsubscribe
  }, [isCloudSignedIn, uid, user])

  const savedPresets = isCloudSignedIn ? cloudPresets : localPresets

  const handleFiles = useCallback(
    (incoming: File[]) => {
      const combined = [...files.map((f) => f.file), ...incoming]
      const valid: FileInfo[] = []
      const errors: string[] = []
      let totalSize = 0

      for (const file of combined) {
        if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
          errors.push(`${file.name}: Not a PDF file`)
          continue
        }
        if (file.size > MAX_FILE_SIZE) {
          errors.push(`${file.name}: Exceeds 25 MB limit`)
          continue
        }
        totalSize += file.size
        if (totalSize > MAX_TOTAL_SIZE) {
          errors.push('Total size exceeds 50 MB limit')
          break
        }
        valid.push({
          file,
          name: file.name,
          size: file.size,
          sizeFormatted: formatBytes(file.size),
        })
      }

      setFiles(valid)
      setValidationErrors(errors)
      setError(null)
      setResultSummary(null)
    },
    [files],
  )

  const removeFile = useCallback((index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index))
    setError(null)
    setResultSummary(null)
  }, [])

  const clearFiles = useCallback(() => {
    setFiles([])
    setValidationErrors([])
    setError(null)
    setResultSummary(null)
  }, [])

  const onDragOver = useCallback((e: DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(true)
  }, [])

  const onDragLeave = useCallback((e: DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
  }, [])

  const onDrop = useCallback(
    (e: DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
      setDragActive(false)
      if (e.dataTransfer.files.length > 0) {
        handleFiles(Array.from(e.dataTransfer.files))
      }
    },
    [handleFiles],
  )

  const onFileInputChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
        handleFiles(Array.from(e.target.files))
      }
      e.target.value = ''
    },
    [handleFiles],
  )

  const hasTerminalStep = steps.some((s) => s.type === 'to-word' || s.type === 'to-excel')

  const addStep = (type: WorkflowStepType) => {
    if (steps.length >= MAX_STEPS || hasTerminalStep) return
    const next: WorkflowStep = { id: makeId(), type }
    if (type === 'compress') next.level = 'balanced'
    if (type === 'split') {
      next.mode = 'ranges'
      next.pages = '1-2'
      next.separate = false
    }
    setSteps((prev) => [...prev, next])
    setError(null)
    setResultSummary(null)
  }

  const removeStep = (id: string) => {
    setSteps((prev) => prev.filter((s) => s.id !== id))
    setError(null)
    setResultSummary(null)
  }

  const moveStep = (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= steps.length) return
    setSteps((prev) => {
      const copy = [...prev]
      const temp = copy[index]
      copy[index] = copy[target]
      copy[target] = temp
      return copy
    })
    setError(null)
    setResultSummary(null)
  }

  const updateStep = (id: string, patch: Partial<WorkflowStep>) => {
    setSteps((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)))
    setError(null)
    setResultSummary(null)
  }

  const applyStepsTemplate = (templateSteps: Omit<WorkflowStep, 'id'>[]) => {
    setSteps(templateSteps.map((s) => ({ ...s, id: makeId() })))
    setError(null)
    setResultSummary(null)
  }

  const saveCurrentPreset = async () => {
    const trimmed = presetName.trim().slice(0, 60)
    if (!trimmed || steps.length === 0) return

    const cleanSteps = sanitizeStepsForStorage(steps)
    const newId = makeId()

    if (isCloudSignedIn && uid && user) {
      setIsSavingPreset(true)
      setError(null)
      const docPath = `users/${uid}/workflows/${newId}`
      try {
        await ensureUserProfile(user)

        await setDoc(doc(db, 'users', uid, 'workflows', newId), {
          id: newId,
          ownerId: uid,
          name: trimmed,
          steps: cleanSteps,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
        setPresetName('')
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to save workflow to cloud.')
        handleFirestoreError(err, OperationType.CREATE, docPath)
      } finally {
        setIsSavingPreset(false)
      }
      return
    }

    const newPreset: SavedPreset = {
      id: newId,
      name: trimmed,
      steps: cleanSteps,
    }
    const updated = [newPreset, ...localPresets].slice(0, 8)
    setLocalPresets(updated)
    setPresetName('')
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
    } catch {
      // Ignore storage quota errors
    }
  }

  const deleteSavedPreset = async (id: string) => {
    if (isCloudSignedIn && uid) {
      const docPath = `users/${uid}/workflows/${id}`
      try {
        await deleteDoc(doc(db, 'users', uid, 'workflows', id))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to delete workflow from cloud.')
        handleFirestoreError(err, OperationType.DELETE, docPath)
      }
      return
    }

    const updated = localPresets.filter((p) => p.id !== id)
    setLocalPresets(updated)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
    } catch {
      // Ignore storage errors
    }
  }

  // Live pipeline compatibility check
  const pipelineIssue = useMemo(() => {
    if (steps.length === 0) return 'Add at least one step to run the workflow.'
    if (files.length === 0) return null

    let simCount: 'one' | 'many' = files.length > 1 ? 'many' : 'one'
    let ended = false

    for (let i = 0; i < steps.length; i++) {
      const s = steps[i]
      if (ended) {
        return `Step ${i + 1} (${STEP_LABELS[s.type].title}) cannot run after a Word or Excel conversion.`
      }
      if (s.type === 'merge') {
        if (simCount === 'one') {
          return `Step ${i + 1} (Merge PDF) requires at least 2 PDF files.`
        }
        simCount = 'one'
      } else if (s.type === 'split') {
        if (simCount === 'many') {
          return `Step ${i + 1} (Split PDF) needs 1 PDF. Add a Merge step before Split when uploading multiple files.`
        }
        if (!s.pages || !s.pages.trim()) {
          return `Step ${i + 1} (Split PDF) requires page ranges (e.g. 1-2, 4).`
        }
        simCount = 'many'
      } else if (s.type === 'to-word' || s.type === 'to-excel') {
        ended = true
      }
    }
    return null
  }, [files.length, steps])

  const runWorkflow = async () => {
    if (files.length === 0) {
      setError('Upload at least one PDF file.')
      return
    }
    if (pipelineIssue) {
      setError(pipelineIssue)
      return
    }

    setIsProcessing(true)
    setError(null)
    setResultSummary(null)

    try {
      const formData = new FormData()
      files.forEach((f) => formData.append('files', f.file))
      formData.append(
        'steps',
        JSON.stringify(
          steps.map(({ type, level, mode, pages, separate }) => ({
            type,
            level,
            mode,
            pages,
            separate,
          })),
        ),
      )

      const response = await postPdfApi(API_URL, formData)

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.detail || `Server error: ${response.status}`)
      }

      const originalSize = Number(response.headers.get('X-Original-Size') || '0')
      const outputSize = Number(response.headers.get('X-Output-Size') || '0')
      const stepsExecuted = Number(response.headers.get('X-Steps-Executed') || String(steps.length))
      const filename = response.headers.get('X-Output-Filename') || 'workflow_output'

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      setResultSummary({
        originalSize,
        outputSize,
        stepsExecuted,
        filename,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Workflow failed. Please check your steps and files.')
    } finally {
      setIsProcessing(false)
    }
  }

  const totalSize = files.reduce((sum, f) => sum + f.size, 0)
  const canRun = files.length > 0 && steps.length > 0 && !pipelineIssue && !isProcessing

  return (
    <div className="merge-page">
      <Navbar />

      <main className="merge-main">
        <div className="workflow-container">
          <ToolBreadcrumbs route="/workflows" />
          <header className="merge-header">
            <h1>PDF Workflows</h1>
            <p>Chain merge, split, compress, and conversion steps into a single automated run.</p>
          </header>

          <div className="merge-content">
            <section className="upload-section">
              <div
                className={`upload-zone ${dragActive ? 'drag-active' : ''} ${files.length > 0 ? 'has-files' : ''}`}
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
              >
                <input
                  type="file"
                  id="workflow-pdf-files"
                  accept=".pdf"
                  multiple
                  onChange={onFileInputChange}
                  onClick={(e) => e.stopPropagation()}
                  disabled={isProcessing}
                  aria-label="Select PDF files for workflow"
                />
                <label htmlFor="workflow-pdf-files" className="upload-label">
                  <div className="upload-icon">⚡</div>
                  {files.length === 0 ? (
                    <>
                      <p className="upload-text">Drag & drop PDF files here, or click to select</p>
                      <p className="upload-hint">Upload 1 or more PDF files (max 25 MB each, 50 MB total)</p>
                    </>
                  ) : (
                    <p className="upload-text">Drop more PDF files or click to add</p>
                  )}
                </label>
              </div>

              {validationErrors.length > 0 && (
                <div className="validation-errors" role="alert">
                  {validationErrors.map((errMsg, i) => (
                    <div key={i}>{errMsg}</div>
                  ))}
                </div>
              )}

              {files.length > 0 && (
                <div className="file-list" role="list" aria-label="Selected files">
                  {files.map((fileInfo, index) => (
                    <div key={index} className="file-item" role="listitem">
                      <div className="file-info">
                        <span className="file-name">{fileInfo.name}</span>
                        <span className="file-size">{fileInfo.sizeFormatted}</span>
                      </div>
                      <button
                        type="button"
                        className="file-remove"
                        onClick={() => removeFile(index)}
                        disabled={isProcessing}
                        aria-label={`Remove ${fileInfo.name}`}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                  <div className="file-summary">
                    <span>{files.length} file(s) selected</span>
                    <span>Total: {formatBytes(totalSize)}</span>
                  </div>
                </div>
              )}
            </section>

            <section className="workflow-builder-section" aria-label="Workflow steps builder">
              <h2 className="workflow-builder-heading">Workflow Pipeline Builder</h2>
              <div className="workflow-presets-bar">
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  <span className="tool-options-title">Quick templates & saved presets:</span>
                  {isCloudSignedIn ? (
                    <span className="upload-hint">
                      Cloud Sync Active ({user?.email})
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="workflow-chip-btn"
                      onClick={() => void signInWithGoogle()}
                    >
                      Sign in with Google to sync presets
                    </button>
                  )}
                </div>
                <div className="workflow-preset-buttons">
                  {BUILTIN_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      className="workflow-chip-btn"
                      onClick={() => applyStepsTemplate(preset.steps)}
                      disabled={isProcessing}
                    >
                      {preset.name}
                    </button>
                  ))}
                  {savedPresets.map((preset) => (
                    <div key={preset.id} className="workflow-saved-chip">
                      <button
                        type="button"
                        className="workflow-chip-btn"
                        onClick={() => applyStepsTemplate(preset.steps)}
                        disabled={isProcessing}
                      >
                        {preset.name}
                      </button>
                      <button
                        type="button"
                        className="workflow-chip-del"
                        onClick={() => void deleteSavedPreset(preset.id)}
                        aria-label={`Delete preset ${preset.name}`}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="workflow-add-bar">
                <span className="tool-options-title">Add step ({steps.length}/{MAX_STEPS}):</span>
                <div className="workflow-add-buttons">
                  {(Object.keys(STEP_LABELS) as WorkflowStepType[]).map((type) => (
                    <button
                      key={type}
                      type="button"
                      className="workflow-add-btn"
                      onClick={() => addStep(type)}
                      disabled={isProcessing || steps.length >= MAX_STEPS || hasTerminalStep}
                    >
                      + {STEP_LABELS[type].title}
                    </button>
                  ))}
                </div>
              </div>

              {steps.length === 0 ? (
                <div className="workflow-empty-state">
                  No steps added yet. Choose a quick template above or add steps to build your pipeline.
                </div>
              ) : (
                <ol className="workflow-steps-list">
                  {steps.map((step, index) => {
                    const meta = STEP_LABELS[step.type]
                    return (
                      <li key={step.id} className="workflow-step-card">
                        <div className="workflow-step-top">
                          <div className="workflow-step-heading">
                            <span className="workflow-step-index">
                              {String(index + 1).padStart(2, '0')}.
                            </span>
                            <div>
                              <h3>{meta.title}</h3>
                              <p>{meta.subtitle}</p>
                            </div>
                          </div>

                          <div className="workflow-step-controls">
                            <button
                              type="button"
                              className="file-remove"
                              onClick={() => moveStep(index, -1)}
                              disabled={index === 0 || isProcessing}
                              aria-label={`Move step ${index + 1} up`}
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              className="file-remove"
                              onClick={() => moveStep(index, 1)}
                              disabled={index === steps.length - 1 || isProcessing}
                              aria-label={`Move step ${index + 1} down`}
                            >
                              ↓
                            </button>
                            <button
                              type="button"
                              className="file-remove"
                              onClick={() => removeStep(step.id)}
                              disabled={isProcessing}
                              aria-label={`Remove step ${index + 1}`}
                            >
                              ✕
                            </button>
                          </div>
                        </div>

                        {step.type === 'compress' && (
                          <div className="workflow-step-config">
                            <span className="workflow-config-label">Compression level:</span>
                            <div className="tool-radio-group">
                              {(['fast', 'balanced', 'maximum'] as const).map((lvl) => (
                                <label key={lvl} className="tool-radio-label">
                                  <input
                                    type="radio"
                                    name={`compress-${step.id}`}
                                    checked={(step.level || 'balanced') === lvl}
                                    onChange={() => updateStep(step.id, { level: lvl })}
                                    disabled={isProcessing}
                                  />
                                  {lvl.charAt(0).toUpperCase() + lvl.slice(1)}
                                </label>
                              ))}
                            </div>
                          </div>
                        )}

                        {step.type === 'split' && (
                          <div className="workflow-step-config">
                            <div className="tool-radio-group">
                              <label className="tool-radio-label">
                                <input
                                  type="radio"
                                  name={`split-mode-${step.id}`}
                                  checked={(step.mode || 'ranges') === 'ranges'}
                                  onChange={() => updateStep(step.id, { mode: 'ranges' })}
                                  disabled={isProcessing}
                                />
                                Split by page ranges
                              </label>
                              <label className="tool-radio-label">
                                <input
                                  type="radio"
                                  name={`split-mode-${step.id}`}
                                  checked={step.mode === 'extract'}
                                  onChange={() => updateStep(step.id, { mode: 'extract' })}
                                  disabled={isProcessing}
                                />
                                Extract pages
                              </label>
                            </div>
                            <input
                              type="text"
                              className="page-range-input"
                              value={step.pages || ''}
                              onChange={(e) => updateStep(step.id, { pages: e.target.value })}
                              placeholder="Page ranges (e.g. 1-3, 5)"
                              disabled={isProcessing}
                              aria-label={`Page ranges for step ${index + 1}`}
                            />
                            {step.mode === 'extract' && (
                              <label className="tool-radio-label">
                                <input
                                  type="checkbox"
                                  checked={Boolean(step.separate)}
                                  onChange={(e) => updateStep(step.id, { separate: e.target.checked })}
                                  disabled={isProcessing}
                                />
                                Separate files (one PDF per page)
                              </label>
                            )}
                          </div>
                        )}
                      </li>
                    )
                  })}
                </ol>
              )}

              <div className="workflow-save-row">
                <input
                  type="text"
                  maxLength={60}
                  className="page-range-input workflow-preset-input"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  placeholder={isCloudSignedIn ? 'Save steps to your cloud account...' : 'Save current steps as preset...'}
                  disabled={isProcessing || isSavingPreset}
                />
                <button
                  type="button"
                  className="btn btn-secondary workflow-save-btn"
                  onClick={() => void saveCurrentPreset()}
                  disabled={!presetName.trim() || steps.length === 0 || isProcessing || isSavingPreset}
                >
                  {isSavingPreset ? 'Saving...' : isCloudSignedIn ? 'Save to Cloud' : 'Save Preset'}
                </button>
              </div>
            </section>

            <section className="action-section">
              {(error || pipelineIssue) && (
                <div className="error-message" role="alert">
                  {error || pipelineIssue}
                </div>
              )}

              {resultSummary && (
                <>
                  <div className="success-message" role="status">
                    Workflow completed ({resultSummary.stepsExecuted} step
                    {resultSummary.stepsExecuted !== 1 ? 's' : ''})! Downloading {resultSummary.filename}.
                  </div>
                  <div className="file-summary">
                    <span>Input: {formatBytes(resultSummary.originalSize)}</span>
                    <span>Output: {formatBytes(resultSummary.outputSize)}</span>
                    <span>Steps: {resultSummary.stepsExecuted}</span>
                  </div>
                </>
              )}

              <div className="action-buttons">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={clearFiles}
                  disabled={files.length === 0 || isProcessing}
                >
                  Clear Files
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={runWorkflow}
                  disabled={!canRun}
                >
                  {isProcessing ? (
                    <>
                      <span className="spinner" aria-hidden="true"></span>
                      Running Workflow...
                    </>
                  ) : (
                    'Run Workflow'
                  )}
                </button>
              </div>

              <p className="action-hint">
                Each step runs sequentially in memory. Multiple outputs are automatically packaged into a ZIP archive.
              </p>
            </section>
          </div>

          <ToolSeoSection route="/workflows" />
        </div>
      </main>

      <Footer />
    </div>
  )
}
