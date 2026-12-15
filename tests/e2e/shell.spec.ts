import { test, expect } from '@playwright/test'

test('opens locally with an idle shell and no browser errors', async ({ page, baseURL }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('request', request => {
    if (new URL(request.url()).origin !== baseURL) errors.push(request.url())
  })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Welcome to NodeWeave' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Untitled', exact: true })).toBeVisible()
  await expect(page.getByText('No selection')).toBeVisible()
  await expect(page.getByText('Idle')).toBeVisible()
  for (const name of ['File', 'New program']) {
    await expect(page.getByRole('button', { name, exact: true })).toBeEnabled()
  }
  for (const name of ['Run Program', 'Reset Execution']) {
    await expect(page.getByRole('button', { name, exact: true })).toBeDisabled()
  }
  await expect(page.getByPlaceholder('Search nodes…')).toBeEnabled()
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await expect(page.getByText('Delete Selection')).toBeDisabled()
  await page.keyboard.press('Escape')
  await page.getByText('Math', { exact: false }).first().click()
  await expect(page.getByText('Multiply')).toBeVisible()
  await page.getByText('Programs', { exact: true }).click()
  await expect(page.getByRole('button', { name: 'Untitled', exact: true })).toBeHidden()
  expect(errors).toEqual([])
})

test('menus, toolbar, keyboard and help control the shell', async ({ page }) => {
  await page.goto('/')
  const button = (name: string) => page.getByRole('button', { name, exact: true }).first()
  const properties = page.getByRole('complementary', { name: 'Properties' })
  await button('Toggle Properties').click()
  await expect(properties).toBeHidden()
  await page.keyboard.press('p')
  await expect(properties).toBeVisible()
  await button('Hide output').click()
  await expect(page.getByText('No output yet')).toBeHidden()
  await button('View').click()
  await button('Reset layout').click()
  await expect(page.getByText('No output yet')).toBeVisible()
  await button('Workspace guide').click()
  await expect(page.getByRole('dialog')).toContainText('Changes save locally')
  await page.keyboard.press('Escape')
  await button('Help').click()
  await button('Keyboard shortcuts').click()
  await expect(page.getByRole('dialog')).toContainText('Toggle Properties')
  await button('Close').click()
  await expect(page.getByRole('dialog')).toBeHidden()
})

test('fits desktop and narrow windows', async ({ page }, info) => {
  await page.goto('/')
  for (const width of [1440, 1024, 390]) {
    await page.setViewportSize({ width, height: 820 })
    await expect(page.getByRole('button', { name: 'Toggle Properties' }))
      .toHaveAttribute('aria-pressed', String(width >= 1040))
    await expect(page.getByText('Welcome to NodeWeave')).toBeInViewport()
    expect(await page.locator('#app').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
    await page.screenshot({ path: info.outputPath(width + '.png') })
  }
})

test('preserves explorer disclosures and returns keyboard focus after dismissal', async ({ page }) => {
  await page.goto('/')
  await page.getByText('Math').click()
  await page.keyboard.press('e')
  await expect(page.getByText('Multiply')).toBeHidden()
  await page.keyboard.press('e')
  await expect(page.getByText('Multiply')).toBeVisible()
  const view = page.getByRole('button', { name: 'View', exact: true })
  await view.click()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('navigation').getByRole('button', { name: /Explorer/ })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(view).toBeFocused()
  await expect(view).toHaveAttribute('aria-expanded', 'false')
  await page.keyboard.press('?')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('o')
  await page.keyboard.press('Escape')
  await expect(page.getByText('No output yet')).toBeVisible()
})
