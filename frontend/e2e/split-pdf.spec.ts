import { test, expect } from '@playwright/test'
import fs from 'fs'

test.describe('SplitPDF End-to-End Verification', () => {
  const baseURL = 'http://localhost:5173'
  const multiPdf = 'C:/Users/Amresh kumar/docutools/backend/test_split_multi.pdf'
  const tempTxt = 'C:/Users/Amresh kumar/docutools/backend/test-invalid.txt'

  test.beforeEach(async ({ page }) => {
    await page.goto(`${baseURL}/split`)
    await expect(page).toHaveURL(`${baseURL}/split`)
  })

  test.afterEach(async () => {
    try { fs.unlinkSync(tempTxt) } catch {}
  })

  test('page loads with correct UI elements', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Split PDF' })).toBeVisible()
    await expect(page.getByText('Extract pages from a PDF into separate files.')).toBeVisible()
    await expect(page.getByText('Drag & drop a PDF file here, or click to select')).toBeVisible()
    await expect(page.getByText('Select one PDF file (max 25 MB)')).toBeVisible()
    const fileInput = page.locator('input[type="file"]')
    await expect(fileInput).toBeVisible()
    await expect(page.getByText('2026 DocuTools. All rights reserved.')).toBeVisible()
  })

  test('shows page count after selecting a PDF', async ({ page }) => {
    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles(multiPdf)

    await expect(page.getByText('4 pages in document')).toBeVisible()
    await expect(page.getByText('test_split_multi.pdf')).toBeVisible()
  })

  test('split button disabled until file and page ranges specified', async ({ page }) => {
    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles(multiPdf)

    const splitButton = page.getByRole('button', { name: 'Split PDF' })
    await expect(splitButton).toBeDisabled()

    const pageRangeInput = page.locator('.page-range-input')
    await pageRangeInput.fill('1-2')

    await expect(splitButton).toBeEnabled()
  })

  test('shows validation error for invalid file type', async ({ page }) => {
    fs.writeFileSync(tempTxt, 'not a pdf')

    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles(tempTxt)

    await expect(page.getByText(/Not a PDF file/)).toBeVisible()
  })

  test('splits by ranges successfully', async ({ page }) => {
    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles(multiPdf)

    const pageRangeInput = page.locator('.page-range-input')
    await pageRangeInput.fill('1-2')

    const splitButton = page.getByRole('button', { name: 'Split PDF' })
    await splitButton.click()

    await expect(page.getByText('PDF split successfully! Your download should start automatically.')).toBeVisible({ timeout: 30000 })
  })

  test('extracts pages combined into one PDF', async ({ page }) => {
    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles(multiPdf)

    await page.getByRole('radio', { name: 'Extract pages' }).click()

    const pageRangeInput = page.locator('.page-range-input')
    await pageRangeInput.fill('1-2')

    const splitButton = page.getByRole('button', { name: 'Split PDF' })
    await splitButton.click()

    await expect(page.getByText('PDF split successfully! Your download should start automatically.')).toBeVisible({ timeout: 30000 })
  })

  test('extracts pages as separate files', async ({ page }) => {
    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles(multiPdf)

    await page.getByRole('radio', { name: 'Extract pages' }).click()

    const separateCheckbox = page.locator('input[type="checkbox"]')
    await separateCheckbox.check()

    const pageRangeInput = page.locator('.page-range-input')
    await pageRangeInput.fill('1-2')

    const splitButton = page.getByRole('button', { name: 'Split PDF' })
    await splitButton.click()

    await expect(page.getByText('PDF split successfully! Your download should start automatically.')).toBeVisible({ timeout: 30000 })
  })

  test('clears file and resets form', async ({ page }) => {
    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles(multiPdf)

    await expect(page.getByText('4 pages in document')).toBeVisible()

    const clearButton = page.getByRole('button', { name: 'Clear File' })
    await clearButton.click()

    await expect(page.getByText('4 pages in document')).not.toBeVisible()
    await expect(page.getByText('Drag & drop a PDF file here, or click to select')).toBeVisible()
  })
})
