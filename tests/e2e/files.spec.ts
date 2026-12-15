import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import type { Program } from '../../src/features/workspace/programs'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const cards = (page: Page) => page.locator('.svelte-flow__node')
const result = (page: Page) => page.getByRole('region', { name: 'Output' }).locator('code')

async function download(page: Page, format: string) {
  await button(page, 'File').click()
  const pending = page.waitForEvent('download')
  await button(page, 'Export ' + format).click()
  return pending
}

async function json(page: Page): Promise<Program> {
  const file = await download(page, 'JSON')
  return JSON.parse(await readFile(await file.path(), 'utf8'))
}

async function upload(page: Page, contents: string, menu = true) {
  if (menu) await button(page, 'File').click()
  const picker = page.waitForEvent('filechooser')
  await page.getByRole(menu ? 'navigation' : 'main').getByText('Import JSON').click()
  await (await picker).setFiles({ name: 'test.json', mimeType: 'application/json', buffer: Buffer.from(contents) })
}

test.beforeEach(async ({ page }) => {
  page.on('pageerror', error => { throw error })
  page.on('console', message => {
    if (message.type() === 'error') throw new Error(message.text())
  })
  await page.goto('/')
})

test('downloads and reopens an executable graph independently, including after reload', async ({ page }) => {
  await button(page, 'Add Number').click()
  await page.getByLabel('Value', { exact: true }).fill('-23.75')
  await page.getByLabel('Notes').fill('A & B')
  await page.getByRole('searchbox').fill('Display')
  await button(page, 'Add Display Result').click()
  await cards(page).first().locator('[data-handleid=out]').click()
  await cards(page).last().locator('[data-handleid=value]').click()
  await button(page, 'Zoom out').click()
  await button(page, 'Run Program').click()
  await expect(result(page)).toHaveText('-23.75')
  const file = await download(page, 'JSON')
  expect(file.suggestedFilename()).toBe('Untitled.json')
  const contents = await readFile(await file.path(), 'utf8')
  const source = JSON.parse(contents)
  expect(source.schemaVersion).toBe(1)
  expect(source.nodes).toHaveLength(2)
  expect(source.edges).toHaveLength(1)
  expect(contents).not.toMatch(/selected|measured|duration|results/)
  await expect(result(page)).toHaveText('-23.75')
  await upload(page, contents)
  await expect(page.getByRole('tab', { name: 'Untitled (2)' })).toHaveAttribute('aria-selected', 'true')
  await expect(result(page)).toHaveCount(0)
  const imported = await json(page)
  expect(imported.id).not.toBe(source.id)
  expect(imported).toEqual({ ...source, id: imported.id, name: 'Untitled (2)' })
  await expect(page.getByText('Saved locally')).toBeVisible()
  await page.reload()
  await button(page, 'Run Program').click()
  await expect(result(page)).toHaveText('-23.75')
  await cards(page).first().click()
  await page.getByLabel('Value', { exact: true }).fill('11')
  await page.getByRole('tab', { name: 'Untitled', exact: true }).click()
  expect(await json(page)).toEqual(source)
})

test('invalid files leave the active program untouched and empty workspaces accept JSON', async ({ page }, info) => {
  await button(page, 'File').click()
  await expect(button(page, 'Export SVG')).toBeDisabled()
  await expect(button(page, 'Export PNG')).toBeDisabled()
  await page.keyboard.press('Escape')
  const original = await json(page)
  for (const [file, error] of [['{', 'Invalid JSON'], ['{"schemaVersion":99}', 'schema version']]) {
    await upload(page, file)
    await expect(page.getByRole('alert')).toContainText(error)
    await page.screenshot({ path: info.outputPath('invalid.png') })
    await button(page, 'Close').click()
    await expect(page.getByRole('tab')).toHaveCount(1)
    expect(await json(page)).toEqual(original)
  }
  await button(page, 'File').click()
  await button(page, 'Delete Program').click()
  await page.getByRole('dialog').getByText('Delete Program', { exact: true }).last().click()
  await expect(page.getByText('No programs yet')).toBeVisible()
  await button(page, 'File').click()
  await expect(button(page, 'Export JSON')).toBeDisabled()
  await page.keyboard.press('Escape')
  await upload(page, JSON.stringify(original), false)
  await expect(page.getByRole('tab', { name: 'Untitled' })).toBeVisible()
})

test('both image formats include offscreen cards and wire with no editor UI or document changes', async ({ page }, info) => {
  const base = await json(page)
  await upload(page, JSON.stringify({
    ...base, name: 'Rate / Total', viewport: { x: 0, y: 0, zoom: 2 },
    nodes: [
      { id: 'first', position: { x: -600, y: 0 }, data: { kind: 'Number', value: 42, label: 'Rate <USD>', notes: 'A & B' } },
      { id: 'last', position: { x: 600, y: 0 }, data: { kind: 'Display Result', label: 'Total', notes: '' } },
    ],
    edges: [{ id: 'wire', source: 'first', sourceHandle: 'out', target: 'last', targetHandle: 'value' }],
  }))
  await expect(page.getByRole('tab', { name: 'Rate / Total' })).toBeVisible()
  await button(page, 'Run Program').click()
  await expect(result(page)).toHaveText('42')
  await page.keyboard.press('Control+a')
  await expect(page.getByText('2 nodes selected')).toBeVisible()
  const before = await json(page)
  for (const format of ['SVG', 'PNG']) {
    const file = await download(page, format)
    expect(file.suggestedFilename()).toBe('Rate - Total.' + format.toLowerCase())
    await file.saveAs(info.outputPath('graph.' + format.toLowerCase()))
    const bytes = await readFile(await file.path())
    if (format === 'SVG') {
      const xml = bytes.toString()
      expect(xml).toContain('Rate &lt;USD&gt;')
      expect(xml).toContain('A &amp; B')
      expect(xml).toContain('Total')
      expect(xml).not.toMatch(/toolbar|svelte-flow|selected|foreignObject|<script|<image|Run Program/i)
    }
    const samples = await page.evaluate(async ({ data, format }) => {
      const image = new Image()
      image.src = 'data:image/' + (format === 'SVG' ? 'svg+xml' : 'png') + ';base64,' + data
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = image.width
      canvas.height = image.height
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(image, 0, 0)
      const scale = image.width / 1452
      const pixel = (x: number, y: number) => Array.from(ctx.getImageData(x * scale, y * scale, 1, 1).data)
      return [image.width, image.height, pixel(1, 1), pixel(50, 115), pixel(1250, 115), pixel(700, 143)]
    }, { data: bytes.toString('base64'), format })
    const scale = format === 'PNG' ? 2 : 1
    expect(samples).toEqual([1452 * scale, 216 * scale, [17, 23, 25, 255],
      [34, 43, 47, 255], [34, 43, 47, 255], [114, 169, 204, 255]])
    await expect(result(page)).toHaveText('42')
    await expect(page.getByText('2 nodes selected')).toBeVisible()
    expect(await json(page)).toEqual(before)
  }
})

test('an unsupported saved schema is explained and never overwritten by temporary edits', async ({ page }) => {
  await expect(page.getByText('Saved locally')).toBeVisible()
  await page.evaluate(async () => {
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open('nodeweave')
      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        const db = request.result
        const transaction = db.transaction('workspace', 'readwrite')
        const store = transaction.objectStore('workspace')
        const read = store.get('current')
        read.onsuccess = () => {
          read.result.programs[0].schemaVersion = 99
          store.put(read.result, 'current')
        }
        transaction.oncomplete = () => { db.close(); resolve() }
        transaction.onabort = () => reject(transaction.error)
      }
    })
  })
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('schema version')
  await button(page, 'Close').click()
  await button(page, 'Add Number').click()
  expect((await json(page)).nodes).toHaveLength(1)
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('Saved data is unchanged')
})

test('blank Number drafts survive autosave and exchange while execution still validates them', async ({ page }) => {
  await button(page, 'Add Number').click()
  await page.getByLabel('Value', { exact: true }).fill('')
  await expect(page.getByText('Saved locally')).toBeVisible()
  await page.reload()
  const draft = await json(page)
  expect(draft.nodes[0].data.value).toBeNull()
  await upload(page, JSON.stringify(draft))
  await expect(page.getByRole('tab')).toHaveCount(2)
  await button(page, 'Run Program').click()
  await expect(page.getByRole('alert')).toContainText('finite number')
})

test('pending file reads cannot change the target of a destructive confirmation', async ({ page }) => {
  const program = await json(page)
  await page.evaluate(() => {
    // Hold the result until cancellation so the test does not depend on disk speed.
    const read = FileReader.prototype.readAsText
    FileReader.prototype.readAsText = function (file) {
      FileReader.prototype.readAsText = read
      this.abort = () => this.dispatchEvent(new ProgressEvent('abort'))
      window.addEventListener('finish-read', () => read.call(this, file), { once: true })
    }
  })
  await upload(page, JSON.stringify({ ...program, name: 'Incoming' }))
  await expect(page.getByRole('dialog')).toContainText('Importing JSON')
  await page.keyboard.press('Escape')
  await expect(page.getByText('Saved locally')).toBeVisible()
  await button(page, 'File').click()
  await expect(button(page, 'Import JSON')).toBeEnabled()
  await button(page, 'Delete Program').click()
  await page.evaluate(() => window.dispatchEvent(new Event('finish-read')))
  await expect(page.getByRole('dialog')).toContainText('Untitled')
  await page.getByRole('dialog').getByRole('button', { name: 'Delete Program' }).click()
  await expect(page.getByText('No programs yet')).toBeVisible()
  await expect(page.getByRole('tab')).toHaveCount(0)
})
