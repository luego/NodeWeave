import { expect, test, type Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const output = (page: Page) => page.getByRole('region', { name: 'Output' }).locator('code')

async function expectFitted(page: Page) {
  const cards = page.locator('.svelte-flow__node')
  await expect.poll(() => cards.evaluateAll(nodes => {
    const canvas = document.querySelector('.canvas')!.getBoundingClientRect()
    const controls = document.querySelector('.tools')!.getBoundingClientRect()
    return nodes.length > 0 && nodes.every(node => {
      const rect = node.getBoundingClientRect()
      return rect.width > 0 && rect.left >= canvas.left && rect.right <= canvas.right &&
        rect.top >= canvas.top && rect.bottom <= controls.top
    })
  })).toBe(true)
}

test.beforeEach(async ({ page, baseURL }) => {
  page.on('pageerror', error => { throw error })
  page.on('console', message => {
    if (message.type() === 'error') throw new Error(message.text())
  })
  page.on('request', request => {
    if (new URL(request.url()).origin !== baseURL) throw new Error(request.url())
  })
  await page.goto('/')
})

test('all five local demos fit the canvas and run without a network connection', async ({ page }, info) => {
  await button(page, 'Open Demo').click()
  await page.context().setOffline(true)
  const dialog = page.getByRole('dialog')
  await page.screenshot({ path: info.outputPath('chooser.png') })
  const examples = [
    ['Split the bill', ['20']], ['Guest list', ['true']], ['Greeting builder', ['"Hello, Ada!"', '11']],
    ['What to wear', ['"Jacket"']], ['Supply budget', ['76']],
  ] as const
  for (const [name, values] of examples) {
    if (name !== 'Split the bill') {
      await button(page, 'File').click()
      await page.getByRole('navigation').getByText('Open Demo').click()
    }
    await dialog.getByText(name, { exact: true }).click()
    await expect(page.getByRole('tab', { name })).toHaveAttribute('aria-selected', 'true')
    await button(page, 'Run Program').click()
    await expect(output(page)).toHaveText([...values])
    const cards = page.locator('.svelte-flow__node')
    if (name === 'Supply budget') await expect(cards).toHaveCount(20)
    await expectFitted(page)
    if (name === 'Split the bill' || name === 'Supply budget') {
      await page.screenshot({ path: info.outputPath(name + '.png') })
    }
  }
  await expect(page.getByText('Saved locally')).toBeVisible()
  await page.context().setOffline(false)
  await page.reload()
  await expect(page.getByRole('tab')).toHaveCount(6)
  await button(page, 'Run Program').click()
  await expect(output(page)).toHaveText('76')
})

test('empty workspaces offer demos and reopening keeps earlier edits', async ({ page }, info) => {
  await button(page, 'File').click()
  await button(page, 'Delete Program').click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete Program' }).click()
  await expect(page.getByText('No programs yet')).toBeVisible()
  await page.setViewportSize({ width: 390, height: 820 })
  await button(page, 'Open Demo').click()
  await page.screenshot({ path: info.outputPath('narrow.png') })
  await page.keyboard.press('Escape')
  await expect(page.getByRole('tab')).toHaveCount(0)
  await button(page, 'Open Demo').click()
  await page.getByRole('dialog').getByText('What to wear').click()
  await page.locator('.svelte-flow__node').first().click()
  await button(page, 'Toggle Properties').click()
  await page.getByLabel('Value', { exact: true }).fill('25')
  await button(page, 'Run Program').click()
  await expect(output(page)).toHaveText('"T-shirt"')
  await button(page, 'File').click()
  await page.getByRole('navigation').getByText('Open Demo').click()
  await page.getByRole('dialog').getByText('What to wear').click()
  await button(page, 'Run Program').click()
  await expect(output(page)).toHaveText('"Jacket"')
  await page.getByRole('tab', { name: 'What to wear', exact: true }).click()
  await button(page, 'Run Program').click()
  await expect(output(page)).toHaveText('"T-shirt"')
})

test('compact windows fit and restore the entire 20-node demo', async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await expect(page.getByText('Saved locally')).toBeVisible()
  await page.screenshot({ path: info.outputPath('compact.png') })
  await expect(page.getByRole('button', { name: 'Reset Execution' })).toBeInViewport({ ratio: 1 })
  await button(page, 'Open Demo').click()
  await page.getByRole('dialog').getByText('Supply budget').click()
  await button(page, 'Run Program').click()
  await expect(output(page)).toHaveText('76')
  await page.screenshot({ path: info.outputPath('compact-budget.png') })
  await expect(page.locator('.svelte-flow__node')).toHaveCount(20)
  await expectFitted(page)
  await expect(page.getByText('Saved locally')).toBeVisible()
  await page.reload()
  await expect(page.locator('.svelte-flow__node')).toHaveCount(20)
  await expectFitted(page)
  await expect(page.locator('footer')).toBeInViewport({ ratio: 1 })
})
