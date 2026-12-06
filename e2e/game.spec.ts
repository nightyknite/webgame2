import { expect, test, type Locator } from '@playwright/test'

const tiles = 'https://cyberjapandata.gsi.go.jp/xyz/std/**'
const tile = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+XlmQAAAAASUVORK5CYII=', 'base64')

function pinPosition(pin: Locator) {
  return pin.evaluate(element => {
    const transform = new DOMMatrixReadOnly(getComputedStyle(element).transform)
    return { x: transform.m41, y: transform.m42 }
  })
}

test('plays through, holds the pin, and saves one score even on a double press', async ({ page }, testInfo) => {
  await page.route(tiles, route => route.fulfill({ body: tile, contentType: 'image/png' }))
  await page.goto('./')
  await page.getByRole('button', { name: '試遊をはじめる' }).click()
  await expect(page.getByRole('heading', { name: '写真を観察' })).toBeVisible()
  await expect.poll(() => page.locator('.photo-panel img').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(1600)
  await page.getByRole('button', { name: '写真を拡大', exact: true }).click()
  await page.getByRole('button', { name: '写真をさらに拡大' }).click()
  await page.getByRole('button', { name: '写真をさらに拡大' }).click()
  await expect(page.getByRole('dialog')).toContainText('200%')
  await page.getByRole('button', { name: '閉じる' }).click()
  await page.getByRole('button', { name: '地図を開く' }).click()
  const map = page.getByRole('region', { name: '撮影地点を選ぶ地図' })
  const confirm = page.getByRole('button', { name: 'ここで回答' })
  await expect(confirm).toBeDisabled()
  await expect(page.getByRole('link', { name: '国土地理院' })).toHaveAttribute('href', 'https://maps.gsi.go.jp/development/ichiran.html')
  await expect(map.locator('.leaflet-tile-loaded').first()).toBeVisible()
  if (testInfo.project.use.hasTouch) {
    await map.tap({ position: { x: 100, y: 100 } })
    await map.tap({ position: { x: 120, y: 120 } })
  } else {
    await map.focus()
    await page.keyboard.press('ArrowRight')
    await page.getByRole('button', { name: '地図の中心に置く' }).click()
  }

  const pin = map.getByTitle('あなたの予想')
  await expect(pin).toHaveCount(1)
  const position = await pinPosition(pin)
  await page.getByRole('button', { name: '写真を見る' }).click()
  await page.getByRole('button', { name: '地図を開く' }).click()
  await expect.poll(async () => {
    const current = await pinPosition(pin)
    return Math.hypot(current.x - position.x, current.y - position.y)
  }).toBeLessThanOrEqual(2)
  await confirm.evaluate((button: HTMLButtonElement) => { button.click(); button.click() })
  await expect(page.getByRole('heading', { name: '答え合わせ' })).toBeVisible()
  await expect(map.getByTitle('実際の撮影地')).toHaveCount(1)
  await expect(map.locator('.leaflet-overlay-pane path')).toHaveCount(1)
  await expect(page.locator('.result-metrics')).toContainText(/撮影地点まで.*(km| m).*得点/)
  await expect(page.locator('.explanation')).toContainText('富士山')
  await page.getByText('写真の出典', { exact: true }).click()
  await expect(page.getByRole('link', { name: 'CC BY 2.0' })).toBeVisible()
  await expect(page.getByText('山頂座標の確認資料')).toBeVisible()
  await page.getByRole('button', { name: '合計を見る' }).click()
  await expect(page.locator('.score-list li')).toHaveCount(1)
  await expect(page.locator('.total')).toContainText('/ 1,000 点')
  await expect.poll(() => page.evaluate(() => {
    const record = JSON.parse(localStorage.getItem('mountain-view:results:prototype-1') ?? '{}')
    return record.last?.length
  })).toBe(1)
  await page.getByRole('button', { name: 'もう一度遊ぶ' }).click()
  await page.getByRole('button', { name: '地図を開く' }).click()
  await expect(confirm).toBeDisabled()
  await page.reload()
  await expect(page.getByText('自己ベスト')).toBeVisible()
})

test('recovers from a tile failure with the same guess', async ({ page }) => {
  let failTiles = true
  await page.route(tiles, route => failTiles ? route.abort() : route.fulfill({ body: tile, contentType: 'image/png' }))
  await page.goto('./')
  await page.getByRole('button', { name: '試遊をはじめる' }).click()
  await page.getByRole('button', { name: '地図を開く' }).click()
  const retry = page.getByRole('button', { name: '地図を再読み込み' })
  await expect(retry).toBeVisible()
  await page.getByRole('button', { name: '地図の中心に置く' }).click()
  const pin = page.getByTitle('あなたの予想')
  const position = await pin.getAttribute('style')
  failTiles = false
  await retry.click()
  await expect(page.locator('.leaflet-tile-loaded').first()).toBeVisible()
  await expect(retry).toBeHidden()
  await expect(pin).toHaveAttribute('style', position ?? '')
  await expect(page.getByRole('button', { name: 'ここで回答' })).toBeEnabled()
})
