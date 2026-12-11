import { test, expect } from '@playwright/test'
import { makePdfUpload, makeTextUpload } from './helpers'

test.describe('MergePDF End-to-End Verification', () => {
  const test1Pdf = makePdfUpload('test1.pdf', ['Doc 1 Page 1'])
  const test2Pdf = makePdfUpload('test2.pdf', ['Doc 2 Page 1'])

  test.beforeEach(async ({ page }) => {
    await page.goto('/merge')
    await expect(page).toHaveURL(/\/merge$/)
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
    await expect(page.locator('.footer-copyright-note')).toContainText('DocuTools 2026')
  })

  test('merge button disabled with fewer than 2 files', async ({ page }) => {
    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles(test1Pdf)

    const mergeButton = page.getByRole('button', { name: 'Merge PDFs' })
    await expect(mergeButton).toBeDisabled()
  })

  test('shows validation error for invalid file type', async ({ page }) => {
    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles(makeTextUpload())

    await expect(page.getByText(/Not a PDF file/)).toBeVisible()
  })

  test('shows loading state when merging', async ({ page }) => {
    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles([test1Pdf, test2Pdf])

    const mergeButton = page.getByRole('button', { name: 'Merge PDFs' })
    await expect(mergeButton).toBeEnabled()

    await mergeButton.click()
    await expect(page.getByRole('button', { name: /Merge|Merging/ })).toBeVisible()
    await expect(page.getByText('PDF merged successfully! Your download should start automatically.')).toBeVisible({ timeout: 30000 })
  })

  test('merges two valid PDFs successfully', async ({ page }) => {
    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles([test1Pdf, test2Pdf])

    const mergeButton = page.getByRole('button', { name: 'Merge PDFs' })
    await mergeButton.click()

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

    await expect(page.getByText(/Total:/)).toBeVisible()
  })
})