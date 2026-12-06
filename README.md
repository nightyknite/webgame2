<div align="center">

![山の視点 — この景色、どこから？](docs/banner.svg)

**山の名前の、その先へ。写真を撮った「場所」を探す山岳クイズ。**

関東・甲信越の風景を観察し、地図にピンを置いて答え合わせ。
稜線、裾野、手前の木々。そのひとつひとつが手掛かりになる。

![Vue 3](https://img.shields.io/badge/Vue-3-42b883?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6?style=flat-square)
![Node.js 24](https://img.shields.io/badge/Node.js-24-5fa04e?style=flat-square)
![Prototype](https://img.shields.io/badge/試遊版-実写真1問-d5a451?style=flat-square)
[![Checks and GitHub Pages](https://github.com/nightyknite/webgame2/actions/workflows/check.yml/badge.svg)](https://github.com/nightyknite/webgame2/actions/workflows/check.yml)

[**▶ ブラウザで遊ぶ**](https://nightyknite.github.io/webgame2/) · [遊び方](#遊び方) · [Androidで遊ぶ](#android-chromeで試遊する) · [開発と検証](#検証) · [配信](#github-pagesで公開する)

</div>

> **現在は1問・1,000点満点の試遊版です。** [GitHub Pagesで公開中](https://nightyknite.github.io/webgame2/)。5問版は今後の予定です。

## この景色、どこから？

<img src="public/photos/scene-01.webp" alt="木々の向こうに広がる雪をかぶった山の風景。ゲームで使う実際の出題写真。" width="100%">

<sub>Photo: Raita Futo / “Snowy Mt. Fuji” / <a href="https://www.flickr.com/photos/raita/48412627661/">Original</a> / <a href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a> — 縮小・WebP変換・メタデータ除去。</sub>

| 観察する | 場所を選ぶ | 答えを知る |
| :--- | :--- | :--- |
| 実写真を最大300%まで拡大。景色の細部から推理。 | 国土地理院の地図で撮影者の位置を選択。仮ピンは置き直し可能。 | 実際の撮影地までの距離、得点、景色の手掛かりを確認。 |

ログイン・広告・プレイ中のAI呼び出しはありません。自己ベストはブラウザ内に保存します。保存できない環境でも最後まで遊べます。

## 遊び方

1. **写真を観察** — 山の形や、手前に見える地形を探します。「写真を拡大」で細部を確認できます。
2. **地図で選ぶ** — 「地図を開く」から、撮影者が立っていそうな位置をタップします。
3. **見比べる** — 写真へ戻っても仮ピンは残ります。地図をタップすると置き直せます。
4. **ここで回答** — このボタンを押した時だけ回答が確定します。
5. **答え合わせ** — 2地点を結ぶ線と距離、得点、解説を確認し、合計画面から再挑戦します。

### 得点のしくみ

2地点の球面距離をHaversine式で計算します。100m以内なら満点。離れるほど、なだらかに点数が下がります。

```ts
distanceKm <= 0.1
  ? 1000
  : Math.round(1000 * Math.exp(-(distanceKm - 0.1) / 20))
```

採点には表示用に丸める前の距離を使います。現在は1問で最大1,000点です。

## Android Chromeで試遊する

1. Node.js 24 が入ったMacとAndroidを同じWi-Fiに接続します。
2. Macのターミナルで、このフォルダを開いて実行します。

   ```sh
   npm ci
   npm run build
   npm run preview -- --host 0.0.0.0 --port 4173 --strictPort
   ```

3. サーバーを起動したまま、Android Chromeでターミナルに表示された `Network:` のURLを開きます。例は `http://192.168.1.23:4173/webgame2/` です。表示されるIPアドレスはWi-Fiによって変わります。標準地図の読み込みにはAndroidのインターネット接続が必要です。
4. 「試遊をはじめる」から「写真を拡大」を開き、＋を2回押して200%にします。写真をスクロールして見回し、閉じます。
5. 「地図を開く」で地図をピンチして拡大・縮小し、タップで仮ピンを置きます。「写真を見る」から戻ってピンが残っていることを確認し、タップで置き直します。
6. 「ここで回答」を押すと、予想と実際の撮影地を結ぶ線、距離、得点、解説が出ます。「写真の出典」で作者・原典・ライセンスを確認し、「合計を見る」から再挑戦できます。Chromeのページズームを200%にして、出典と回答ボタンまで操作できることも確認します。

開けない場合は、MacとAndroidが同じWi-Fiにいること、URLがMacのLANアドレスで末尾が `/webgame2/` になっていることを確認します。ゲストWi-Fiなど端末間通信が制限されたネットワークでは、端末間で通信できるWi-Fiを使います。試遊が終わったら、Macのターミナルで Ctrl+C を押してサーバーを止めます。

PCの開発時は `npm run dev` を実行し、表示されるローカルURLを開きます。キーボードで地図にフォーカスし、矢印キーで移動して「地図の中心に置く」で選択できます。

## 検証

| 役割 | 技術 |
| :--- | :--- |
| 画面・状態 | Vue 3 / TypeScript |
| 開発・ビルド | Vite / Node.js 24 / npm lockfile |
| 地図 | Leaflet / 国土地理院 標準地図 |
| 採点・進行の検証 | Vitest |
| ブラウザ検証 | Playwright / Chromium / WebKit |
| 配信 | GitHub Actions / GitHub Pages |

```sh
npm ci
npm run lint
npm run typecheck
npm run validate:data
npm test
npm run build
npx playwright install chromium webkit
npm run test:e2e
```

PlaywrightはPC Chromium、Pixel 7相当のChromium、iPhone 13相当のWebKitでビルド済みの `/webgame2/` を検証します。テストの地図タイルには固定画像を使います。Android Chromeでのピンチ操作、ページズーム、初見試遊は実機で確認します。

Linuxではブラウザ導入に `npx playwright install --with-deps chromium webkit` を使用します。単体テストは距離計算、100m境界、得点の単調性、二重加点防止、問題の重複、最終問、再挑戦、保存失敗、自己ベストを検証します。

### ディレクトリ構成

```text
src/
  App.vue                 開始 → 出題 → 答え合わせ → 合計
  GameMap.vue             地図・ピン・正解までの線
  PhotoCredit.vue         写真のクレジット
  game.ts                 距離・採点・進行・保存
  questions.ts            問題データの型
  data/questions.json     出題・撮影座標・出典
public/photos/            配信用WebP
scripts/                  問題データ検証
tests/                    単体テスト
e2e/                      ブラウザテスト
.github/workflows/        検証・Pages配信
```

## 素材と配信

- 写真は Raita Futo「Snowy Mt. Fuji」（CC BY 2.0）。撮影地点には原画像のGPS座標を使い、山頂の位置と照合しました。詳細と加工内容はゲーム内の「写真の出典」と [問題データ](src/data/questions.json) にあります。 [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Mount_Fuji_from_Mitsutouge_(48412627661).jpg)
- 地図は国土地理院の標準地図を使用しています。 [地理院タイル一覧](https://maps.gsi.go.jp/development/ichiran.html)

### GitHub Pagesで公開する

1. 公開リポジトリの `main` ブランチへソースをpushします。
2. GitHubのリポジトリで **Settings → Pages → Build and deployment → Source** を開き、**GitHub Actions** を選びます。
3. **Actions → Checks and GitHub Pages → Run workflow** で `main` を選んで実行します。GitHub Pagesから取得したパスでビルドし、検証を通過した `dist` を配信します。
4. 実行結果に表示される `github-pages` のURLを開き、写真と国土地理院の地図が表示されること、回答と採点、出典まで操作できることを確認します。

PRと `main` へのpushでは検証が走ります。公開や更新は `main` から手動実行します。復旧時は正常な状態に戻す変更を `main` に入れて再実行します。 [GitHub Pagesの公式手順](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

配信時はPagesから取得したパスをViteとPlaywrightに共通で渡します。テスト済みの同じ `dist` を公式Pagesアクションで配信し、成果物の保持期間は1日です。手元で別のリポジトリ名のパスを検証するときは、両方に同じ値を渡します。

```sh
PAGES_BASE_PATH=/your-repository npm run build
PAGES_BASE_PATH=/your-repository npm run test:e2e
```

### 利用条件

写真の利用条件はコードとは別です。写真を再利用する際は、作品ごとのライセンスと作者表記・加工内容の明記を引き継いでください。コードの再利用ライセンスは現時点では設定していません。

配信用写真からGPS等のメタデータは除いていますが、採点用の撮影座標は問題JSONに含まれます。原画像・生の登山ログ・非公開の許諾記録はリポジトリに含めません。写真を取り下げる場合は、該当写真と問題を取り除いた版を再配信します。

## これから

- [x] 実写真1問で、観察から採点・解説・再挑戦まで
- [x] 写真拡大、仮ピン保持、地図通信失敗時の再試行
- [x] 単体テスト・3種のブラウザ設定・Pagesワークフロー
- [ ] Android実機での試遊とフィードバック反映
- [ ] 撮影位置と利用条件を確認した5問版
- [ ] 次版候補：稜線の重ね表示

---

<div align="center"><sub>景色を眺める時間が、地図を読む楽しさに変わる。</sub></div>
