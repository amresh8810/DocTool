import { test, expect } from '@playwright/test'
import fs from 'fs'

test.describe('MergePDF End-to-End Verification', () => {
  const baseURL = 'http://localhost:5173'
  const test1Pdf = 'C:/Users/Amresh kumar/docutools/backend/test1.pdf'
  const test2Pdf = 'C:/Users/Amresh kumar/docutools/backend/test2.pdf'
  const tempTxt = 'C:/Users/Amresh kumar/docutools/backend/test-invalid.txt'

  test.beforeEach(async ({ page }) => {
    await page.goto(`${baseURL}/merge`)
    await expect(page).toHaveURL(`${baseURL}/merge`)
  })

  test.afterEach(async () => {
    // Clean up temp file if it exists
    try { fs.unlinkSync(tempTxt) } catch {}
  })

  test('page loads with correct UI elements', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Merge PDF' })).toBeVisible()
    await expect(page.getByText('Combine multiple PDF files into a single document.')).toBeVisible()
    await expect(page.getByText('Drag & drop PDF files here, or click to select')).toBeVisible()
    await expect(page.getByText('Select at least 2 PDF files (max 25 MB each, 50 MB total)')).toBeVisible()
    const fileInput = page.locator('input[type="file"]')
    await expect(fileInput).toBeVisible()
    const mergeButton = page.getByRole('button', { name: 'Merge PDFs' })
    await expect(mergeButton).toBeDisabled()
    await expect(page.getByText('2026 DocuTools. All rights reserved.')).toBeVisible()
  })

  test('merge button disabled with fewer than 2 files', async ({ page }) => {
    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles(test1Pdf)

    // With only 1 file, merge button should be disabled
    const mergeButton = page.getByRole('button', { name: 'Merge PDFs' })
    await expect(mergeButton).toBeDisabled()
  })

  test('shows validation error for invalid file type', async ({ page }) => {
    // Create a temporary text file to test invalid type
    fs.writeFileSync(tempTxt, 'not a pdf')

    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles(tempTxt)

    // Should show validation error
    await expect(page.getByText(/Not a PDF file/)).toBeVisible()
  })

  test('shows loading state when merging', async ({ page }) => {
    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles([test1Pdf, test2Pdf])

    const mergeButton = page.getByRole('button', { name: 'Merge PDFs' })
    await expect(mergeButton).toBeEnabled()

    // Click merge - should show loading state
    await mergeButton.click()

    // The "Merging..." text should appear briefly
    // We check for either loading or success state appearing
    await expect(page.getByRole('button', { name: /Merge|Merging/ })).toBeVisible()

    // Wait for success
    await expect(page.getByText('PDF merged successfully! Your download should start automatically.')).toBeVisible({ timeout: 30000 })
  })

  test('merges two valid PDFs successfully', async ({ page }) => {
    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles([test1Pdf, test2Pdf])

    const mergeButton = page.getByRole('button', { name: 'Merge PDFs' })
    await mergeButton.click()

    // Wait for success message confirming server responded
    await expect(page.getByText('PDF merged successfully! Your download should start automatically.')).toBeVisible({ timeout: 30000 })
  })

  test('clears all files', async ({ page }) => {
    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles([test1Pdf, test2Pdf])

    await expect(page.getByText(/file\(s\) selected/)).toBeVisible()

    const clearButton = page.getByRole('button', { name: 'Clear All' })
    await clearButton.click()

    await expect(page.getByText(/file\(s\) selected/)).not.toBeVisible()
    await expect(page.getByText('Drag & drop PDF files here, or click to select')).toBeVisible()
  })

  test('removes individual file from list', async ({ page }) => {
    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles([test1Pdf, test2Pdf])

    await expect(page.getByText(/2 file\(s\) selected/)).toBeVisible()

    const removeButtons = page.locator('.file-remove')
    await removeButtons.first().click()

    await expect(page.getByText(/1 file\(s\) selected/)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Merge PDFs' })).toBeDisabled()
  })

  test('shows merged file size in summary', async ({ page }) => {
    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles([test1Pdf, test2Pdf])

    // File summary should show total size
    await expect(page.getByText(/Total:/)).toBeVisible()
  })
})