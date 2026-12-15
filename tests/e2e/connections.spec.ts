import { expect, test, type Locator, type Page } from '@playwright/test'

const nodes = (page: Page) => page.locator('.svelte-flow__node')
const paths = (page: Page) => page.locator('.svelte-flow__edge-path')
const port = (page: Page, index: number, id: string) =>
  nodes(page).nth(index).locator('[data-handleid="' + id + '"]')

async function add(page: Page, kind: string) {
  const search = page.getByRole('searchbox')
  await search.fill(kind)
  await page.getByRole('button', { name: 'Add ' + kind, exact: true }).click()
}

async function center(locator: Locator) {
  await expect(locator).toBeVisible()
  const rect = (await locator.boundingBox())!
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }
}

async function wire(page: Page, from: number, to: number, input: string) {
  const a = await center(port(page, from, 'out'))
  const b = await center(port(page, to, input))
  await page.mouse.move(a.x, a.y)
  await page.mouse.down()
  await page.mouse.move(b.x, b.y, { steps: 12 })
  await page.mouse.up()
}

async function selectWire(page: Page) {
  const point = await paths(page).first().evaluate(el => {
    const path = el as SVGPathElement
    const middle = path.getPointAtLength(path.getTotalLength() / 2).matrixTransform(path.getScreenCTM()!)
    return { x: middle.x, y: middle.y }
  })
  await page.mouse.click(point.x, point.y)
  await expect(page.getByText('1 connection selected')).toBeVisible()
}

test.beforeEach(async ({ page }) => {
  page.on('pageerror', error => { throw error })
  page.on('console', message => {
    if (message.type() === 'error') throw new Error(message.text())
  })
  await page.goto('/')
})

test('drag a wire, move a node, select and delete the connection', async ({ page }, info) => {
  await add(page, 'Number')
  await add(page, 'Add')
  await wire(page, 0, 1, 'a')
  await expect(paths(page)).toHaveCount(1)
  const card = await center(nodes(page).first())
  await page.mouse.move(card.x, card.y)
  await page.mouse.down()
  await page.mouse.move(card.x - 165, card.y - 65, { steps: 10 })
  await page.mouse.up()
  await expect.poll(async () => {
    const ends = await paths(page).first().evaluate(el => {
      const path = el as SVGPathElement
      return [0, path.getTotalLength()].map(d => {
        const p = path.getPointAtLength(d).matrixTransform(path.getScreenCTM()!)
        return [p.x, p.y]
      })
    })
    const start = await center(port(page, 0, 'out'))
    const end = await center(port(page, 1, 'a'))
    return Math.max(Math.hypot(ends[0][0] - start.x, ends[0][1] - start.y),
      Math.hypot(ends[1][0] - end.x, ends[1][1] - end.y))
  }).toBeLessThan(9)
  await page.screenshot({ path: info.outputPath('wired.png') })
  await selectWire(page)
  await page.keyboard.press('Delete')
  await expect(paths(page)).toHaveCount(0)
  await expect(nodes(page)).toHaveCount(2)
})

test('rejects type conflicts, duplicate inputs and cycles with visible explanations', async ({ page }) => {
  for (const kind of ['Add', 'Multiply', 'String']) await add(page, kind)
  await wire(page, 2, 0, 'a')
  await expect(page.getByRole('alert')).toContainText('String output to a Number input')
  await expect(paths(page)).toHaveCount(0)
  await wire(page, 0, 1, 'a')
  await expect(paths(page)).toHaveCount(1)
  await expect(page.getByRole('alert')).toHaveCount(0)
  await wire(page, 0, 1, 'a')
  await expect(page.getByRole('alert')).toContainText('already connected')
  await wire(page, 1, 0, 'b')
  await expect(page.getByRole('alert')).toContainText('cycle')
  await expect(paths(page)).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('click connections support fan-out and node deletion removes only incident wires', async ({ page }) => {
  for (const kind of ['Number', 'Add', 'Multiply']) await add(page, kind)
  for (const [source, target] of [[0, 1], [0, 2], [2, 1]]) {
    await port(page, source, 'out').click()
    await port(page, target, source === 2 ? 'b' : 'a').click()
  }
  await expect(paths(page)).toHaveCount(3)
  await nodes(page).first().click()
  await page.keyboard.press('Backspace')
  await expect(nodes(page)).toHaveCount(2)
  await expect(paths(page)).toHaveCount(1)
  await expect(page.locator('footer')).toContainText('1 connection')
})

test('Select updates its type and releases it when a wire is removed', async ({ page }) => {
  await add(page, 'String')
  await add(page, 'Select')
  await wire(page, 0, 1, 'true')
  await expect(port(page, 1, 'out')).toHaveAccessibleName('Output Result · String')
  await expect(port(page, 1, 'condition')).toHaveAccessibleName('Input Condition · Boolean')
  await selectWire(page)
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(port(page, 1, 'out')).toHaveAccessibleName('Output Result · Any')
})

test('rejects same-side handles and Escape cancels a pending click connection', async ({ page }) => {
  await add(page, 'Add')
  await add(page, 'Multiply')
  await wire(page, 0, 1, 'out')
  await expect(page.getByRole('alert')).toContainText('output on the right')
  await page.getByRole('button', { name: 'Dismiss connection error' }).click()
  await port(page, 0, 'a').click()
  await port(page, 1, 'b').click()
  await expect(page.getByRole('alert')).toContainText('input on the left')
  await port(page, 0, 'out').click()
  await page.keyboard.press('Escape')
  await port(page, 1, 'a').click()
  await expect(paths(page)).toHaveCount(0)
  await port(page, 0, 'out').click()
  await expect(paths(page)).toHaveCount(1)
})
