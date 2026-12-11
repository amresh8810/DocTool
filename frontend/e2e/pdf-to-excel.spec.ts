import { test, expect } from '@playwright/test'
import { makePdfUpload, makeTextUpload } from './helpers'

test.describe('PDFToExcel End-to-End Verification', () => {
  const testPdf = makePdfUpload('test_text.pdf', ['Product   Price   Qty\nWidget    19.99   5'])

  test.beforeEach(async ({ page }) => {
    await page.goto('/to-excel')
    await expect(page).toHaveURL(/\/to-excel$/)
  })

  test('page loads with correct UI elements', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'PDF to Excel' })).toBeVisible()
    await expect(page.getByText('Convert PDF to editable spreadsheet.')).toBeVisible()
    await expect(page.locator('p.upload-text').first()).toBeVisible()
    await expect(page.locator('label.upload-label p.upload-hint').first()).toBeVisible()
    const fileInput = page.locator('input[type="file"]')
    await expect(fileInput).toBeVisible()
    await expect(page.locator('.footer-copyright-note')).toContainText('DocuTools 2026')
  })

  test('convert button disabled until file selected', async ({ page }) => {
    const convertButton = page.getByRole('button', { name: 'Convert to Excel' })
    await expect(convertButton).toBeDisabled()

    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles(testPdf)

    await expect(convertButton).not.toBeDisabled()
  })

  test('shows validation error for invalid file type', async ({ page }) => {
    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles(makeTextUpload('invalid.txt', 'not a PDF'))

    await expect(page.locator('div.validation-error')).toBeVisible()
  })

  test('converts PDF to Excel successfully', async ({ page }) => {
    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles(testPdf)

    const convertButton = page.getByRole('button', { name: 'Convert to Excel' })
    await expect(convertButton).toBeEnabled()

    await convertButton.click()

    await expect(page.getByText('PDF converted to Excel successfully! Your download should start automatically.')).toBeVisible({ timeout: 30000 })
  })

  test('shows conversion summary with page count and sizes', async ({ page }) => {
    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles(testPdf)

    const convertButton = page.getByRole('button', { name: 'Convert to Excel' })
    await expect(convertButton).toBeEnabled()

    await convertButton.click()

    await expect(page.getByText('PDF converted to Excel successfully! Your download should start automatically.')).toBeVisible({ timeout: 30000 })
    await expect(page.getByText(/Pages:/)).toBeVisible()
    await expect(page.getByText(/Original:/)).toBeVisible()
    await expect(page.getByText(/Output:/)).toBeVisible()
  })

  test('clears file and resets form', async ({ page }) => {
    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles(testPdf)

    await expect(page.locator('.file-list .file-name')).toHaveText('test_text.pdf')

    const clearButton = page.getByRole('button', { name: 'Clear File' })
    await clearButton.click()

    await expect(page.locator('.file-list .file-name')).not.toBeVisible()
    await expect(page.getByText('Drag & drop a PDF file here, or click to select')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Convert to Excel' })).toBeDisabled()
  })
})
