import { test, expect } from '@playwright/test'
import fs from 'fs'

test.describe('PDFToWord End-to-End Verification', () => {
  const baseURL = 'http://localhost:5173'
  const testPdf = 'C:/Users/Amresh kumar/docutools/backend/test_text.pdf'
  const tempTxt = 'C:/Users/Amresh kumar/docutools/backend/test-invalid.txt'

  test.beforeEach(async ({ page }) => {
    await page.goto(`${baseURL}/to-word`)
    await expect(page).toHaveURL(`${baseURL}/to-word`)
  })

  test.afterEach(async () => {
    // Clean up temp file if it exists
    try { fs.unlinkSync(tempTxt) } catch {}
  })

  test('page loads with correct UI elements', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'PDF to Word' })).toBeVisible()
    await expect(page.getByText('Convert PDF to editable Word document.')).toBeVisible()
    await expect(page.locator('p.upload-text').first()).toBeVisible()
    await expect(page.locator('label.upload-label p.upload-hint').first()).toBeVisible()
    const fileInput = page.locator('input[type="file"]')
    await expect(fileInput).toBeVisible()
    await expect(page.getByText('2026 DocuTools. All rights reserved.')).toBeVisible()
  })

  test('convert button disabled until file selected', async ({ page }) => {
    const convertButton = page.getByRole('button', { name: 'Convert to Word' })
    await expect(convertButton).toBeDisabled()

    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles(testPdf)

    await expect(convertButton).not.toBeDisabled()
  })

  test('shows validation error for invalid file type', async ({ page }) => {
    fs.writeFileSync(tempTxt, 'not a pdf')

    const fileInput = page.locator('input[type="file"]')
    // Use the temp text file path to trigger validation error
    await fileInput.setInputFiles(tempTxt)

    // Validation error appears in the error-message div
    await expect(page.locator('div.validation-error')).toBeVisible()
  })

  test('converts PDF to Word successfully', async ({ page }) => {
    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles(testPdf)

    const convertButton = page.getByRole('button', { name: 'Convert to Word' })
    await expect(convertButton).toBeEnabled()

    await convertButton.click()

    // Wait for success message confirming server responded
    await expect(page.getByText('PDF converted to Word successfully! Your download should start automatically.')).toBeVisible({ timeout: 30000 })
  })

  test('shows conversion summary with page count and sizes', async ({ page }) => {
    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles(testPdf)

    const convertButton = page.getByRole('button', { name: 'Convert to Word' })
    await expect(convertButton).toBeEnabled()

    await convertButton.click()

    // Wait for success
    await expect(page.getByText('PDF converted to Word successfully! Your download should start automatically.')).toBeVisible({ timeout: 30000 })

    // Summary should show page count
    await expect(page.getByText(/Pages:/)).toBeVisible()
    // Summary should show original size
    await expect(page.getByText(/Original:/)).toBeVisible()
    // Summary should output size
    await expect(page.getByText(/Output:/)).toBeVisible()
  })

  test('clears file and resets form', async ({ page }) => {
    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles(testPdf)

    // Check file name in the file list (not the upload hint)
    await expect(page.locator('.file-list .file-name')).toHaveText('test_text.pdf')

    const clearButton = page.getByRole('button', { name: 'Clear File' })
    await clearButton.click()

    // After clearing, no file names should be present
    await expect(page.locator('.file-list .file-name')).not.toBeVisible()
    await expect(page.getByText('Drag & drop a PDF file here, or click to select')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Convert to Word' })).toBeDisabled()
  })
})