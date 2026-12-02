import { test, expect } from '@playwright/test'
import fs from 'fs'

test.describe('CompressPDF End-to-End Verification', () => {
  const baseURL = 'http://localhost:5173'
  const testPdf = 'C:/Users/Amresh kumar/docutools/backend/test1.pdf'
  const tempTxt = 'C:/Users/Amresh kumar/docutools/backend/test-invalid.txt'

  test.beforeEach(async ({ page }) => {
    await page.goto(`${baseURL}/compress`)
    await expect(page).toHaveURL(`${baseURL}/compress`)
  })

  test.afterEach(async () => {
    try { fs.unlinkSync(tempTxt) } catch {}
  })

  test('page loads with correct UI elements', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Compress PDF' })).toBeVisible()
    await expect(page.getByText('Reduce PDF file size while maintaining quality.')).toBeVisible()
    // Upload prompt text when no file is selected
    await expect(page.locator('p.upload-text').first()).toBeVisible()
    // The select hint inside the upload label
    await expect(page.locator('label.upload-label p.upload-hint').first()).toBeVisible()
    const fileInput = page.locator('input[type="file"]')
    await expect(fileInput).toBeVisible()
    await expect(page.getByText('2026 DocuTools. All rights reserved.')).toBeVisible()
  })

  test('compress button disabled until file selected', async ({ page }) => {
    const compressButton = page.getByRole('button', { name: 'Compress PDF' })
    await expect(compressButton).toBeDisabled()

    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles(testPdf)

    await expect(compressButton).not.toBeDisabled()
  })

  test('shows validation error for invalid file type', async ({ page }) => {
    fs.writeFileSync(tempTxt, 'not a pdf')

    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles(tempTxt)

    // Validation error appears in the error-message div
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

    // After selection, verify upload-hint elements exist and button is enabled
    const compressButton = page.getByRole('button', { name: 'Compress PDF' })
    await expect(compressButton).not.toBeDisabled()

    // After file selected, there should be 2 upload-hint elements (filename + size)
    const hints = page.locator('p.upload-hint')
    await expect(hints).toHaveCount(2)

    const clearButton = page.getByRole('button', { name: 'Clear File' })
    await clearButton.click()

    // After clear, upload-hint should be reduced to just the drag prompt inside upload-label
    // The first upload-hint is the filename, the second is the size - after clear only the initial hint remains
    await expect(hints).toHaveCount(1)
    // Check drag prompt returns after clear - inside the upload-label
    await expect(page.locator('label.upload-label p.upload-text').first()).toBeVisible()
  })
})