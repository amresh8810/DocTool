import { test, expect } from '@playwright/test'
import { makePdfUpload, makeTextUpload } from './helpers'

test.describe('CompressPDF End-to-End Verification', () => {
  const testPdf = makePdfUpload('test1.pdf', ['Compress Sample PDF Page 1', 'Compress Sample PDF Page 2'])

  test.beforeEach(async ({ page }) => {
    await page.goto('/compress')
    await expect(page).toHaveURL(/\/compress$/)
  })

  test('page loads with correct UI elements', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Compress PDF' })).toBeVisible()
    await expect(page.getByText('Reduce PDF file size while maintaining quality.')).toBeVisible()
    await expect(page.locator('p.upload-text').first()).toBeVisible()
    await expect(page.locator('label.upload-label p.upload-hint').first()).toBeVisible()
    const fileInput = page.locator('input[type="file"]')
    await expect(fileInput).toBeVisible()
    await expect(page.locator('.footer-copyright-note')).toContainText('DocuTools 2026')
  })

  test('compress button disabled until file selected', async ({ page }) => {
    const compressButton = page.getByRole('button', { name: 'Compress PDF' })
    await expect(compressButton).toBeDisabled()

    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles(testPdf)

    await expect(compressButton).not.toBeDisabled()
  })

  test('shows validation error for invalid file type', async ({ page }) => {
    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles(makeTextUpload())

    await expect(page.locator('div.error-message')).toBeVisible()
  })

  test('compresses successfully', async ({ page }) => {
    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles(testPdf)

    const compressButton = page.getByRole('button', { name: 'Compress PDF' })
    await expect(compressButton).toBeEnabled()

    await compressButton.click()

    await expect(page.getByText('PDF compressed successfully! Your download should start automatically.')).toBeVisible({ timeout: 30000 })
  })

  test('clears file and resets form', async ({ page }) => {
    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles(testPdf)

    const compressButton = page.getByRole('button', { name: 'Compress PDF' })
    await expect(compressButton).not.toBeDisabled()
    await expect(page.locator('.file-list .file-name')).toHaveText('test1.pdf')

    const clearButton = page.getByRole('button', { name: 'Clear File' })
    await clearButton.click()

    await expect(page.locator('.file-list .file-name')).not.toBeVisible()
    await expect(page.locator('label.upload-label p.upload-text').first()).toHaveText(
      'Drag & drop a PDF file here, or click to select',
    )
  })
})