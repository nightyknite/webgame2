import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { URL } from 'node:url'

const { version, questions } = JSON.parse(readFileSync(new URL('../src/data/questions.json', import.meta.url), 'utf8'))
const prefectures = new Set([
  '東京都', '神奈川県', '千葉県', '埼玉県', '茨城県', '栃木県', '群馬県', '山梨県', '長野県', '新潟県',
])
const ids = new Set()
const hashes = new Set()
const locations = new Set()
const present = value => typeof value === 'string' && value.trim().length > 0
const httpsUrl = value => present(value) && URL.canParse(value) && new URL(value).protocol === 'https:'

assert.ok(present(version), '問題セットの版が必要です')
assert.ok(Array.isArray(questions) && questions.length > 0, '問題が必要です')

for (const question of questions) {
  const { id, image, imageAlt, location, place, prefecture, mountains, explanation, coordinateEvidence, evidenceUrl, credit } = question
  assert.ok(present(id) && !ids.has(id), `IDの欠落または重複: ${id}`)
  ids.add(id)
  assert.ok(/^photos\/[a-z0-9-]+\.webp$/.test(image), `${id}: 写真のパスを確認してください`)
  const binary = readFileSync(new URL(`../public/${image}`, import.meta.url))
  assert.equal(binary.toString('ascii', 0, 4), 'RIFF', `${id}: 画像形式が無効です`)
  assert.equal(binary.toString('ascii', 8, 12), 'WEBP', `${id}: WebP形式が必要です`)
  const hash = createHash('sha256').update(binary).digest('hex')
  assert.ok(!hashes.has(hash), `${id}: 写真が重複しています`)
  hashes.add(hash)

  const { lat, lng } = location ?? {}
  assert.ok(Number.isFinite(lat) && Math.abs(lat) <= 90 && Number.isFinite(lng) && Math.abs(lng) <= 180,
    `${id}: 緯度・経度の範囲が無効です`)
  // Broad bounds catch swapped or unrelated coordinates. The source confirms the actual location.
  assert.ok(prefectures.has(prefecture) && lat >= 34.4 && lat <= 39 && lng >= 137 && lng <= 142,
    `${id}: 対象地域と座標を確認してください`)
  const coordinateKey = `${lat},${lng}`
  assert.ok(!locations.has(coordinateKey), `${id}: 撮影位置が重複しています`)
  locations.add(coordinateKey)
  assert.ok([imageAlt, place, explanation, coordinateEvidence].every(present) && httpsUrl(evidenceUrl),
    `${id}: 説明または座標の確認根拠が不足しています`)
  assert.ok(Array.isArray(mountains) && mountains.length && mountains.every(present), `${id}: 写っている山が必要です`)
  assert.ok([credit?.title, credit?.author, credit?.license?.name, credit?.license?.version, credit?.changes].every(present)
    && [credit?.originalUrl, credit?.recordUrl, credit?.license?.url].every(httpsUrl),
  `${id}: 写真のクレジットが不足しています`)
}
console.log(`${version}: ${questions.length}問のデータと画像を確認しました`)
