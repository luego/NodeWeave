import { expect, type Page } from '@playwright/test'

export async function selectWire(page: Page) {
  const point = await page.locator('.svelte-flow__edge-path').first().evaluate(el => {
    const path = el as SVGPathElement
    const middle = path.getPointAtLength(path.getTotalLength() / 2).matrixTransform(path.getScreenCTM()!)
    return { x: middle.x, y: middle.y }
  })
  await page.mouse.click(point.x, point.y)
  await expect(page.getByText('1 connection selected')).toBeVisible()
}
