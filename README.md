# タクシー売上日報

iPhoneのホーム画面に置いて使う、タクシーの売上日報アプリです。公開先：https://rymannio-debug.github.io/taxi-nippo/

## 中身
| 場所 | 中身 |
| --- | --- |
| `src/app.html` | アプリ本体（Claude版と同じもの） |
| `src/head.html` | ページの頭の部分 |
| `manual/src/*.md` | マニュアルの原稿（かんたん手順書・図解マニュアル・使い方マニュアル）。直すのは Claude だけ |
| `manual/img/` | マニュアルの図 |
| `manual/*.html` | 公開される読むだけのマニュアル（`tools/build.py` で作る） |
| `tools/build.py` | `src` から公開用の `index.html`・`manifest.webmanifest`・`sw.js` を、`manual/src` からマニュアルのページを作る（`pip install markdown==3.11` が要る） |
| `tests/` | 自動テスト（`node tests/run.js`） |
| `index.html` ほか | 公開されるファイル（`tools/build.py` で作る） |
| `CHANGELOG.md` | 変更の記録 |
| `kosoku/` | 別のアプリ「帰路高速 会社負担」（`jogai/` の「高速の管理帳」に統合。記録を移せるように残してある。帰りの高速代の会社負担と自己負担を出して残す）。公開先：https://rymannio-debug.github.io/taxi-nippo/kosoku/（試し版は …/test/kosoku/）。ビルドは要らず、このまま配る。Claude版と同じもの |
| `voice-memo/` | 別のアプリ「ボイスメモ要約」（その場で録音、またはiPhoneのボイスメモの音声を取り込み、Geminiで文字起こし・要約して残す）。公開先：https://rymannio-debug.github.io/taxi-nippo/voice-memo/（試し版は …/test/voice-memo/）。ビルドは要らず、このまま配る。Claude版と同じもの（Claude版は録音・音声ファイルを使えないので、文字の要約だけ） |
| `jogai/` | 別のアプリ「高速の管理帳」（もと「除外高速の管理帳」。帰路高速 会社負担アプリを統合）。除外高速の距離、365kmの上限まであと何km走れるか、乗務記録に書く数字、お客様の分と帰りの分の高速代、会社負担と自己負担、帰りの高速に乗るか乗らないかの判断、領収書の写真、カメラで取り込む（メーター・乗務記録・ETC明細の写真をAIが読む。iPhone版は日報と同じGeminiのキー、Claude版はClaude）、月の一覧。公開先：https://rymannio-debug.github.io/taxi-nippo/jogai/（試し版は …/test/jogai/）。ビルドは要らず、このまま配る。Claude版と同じもの。控除距離の数字は `kosoku/` と同じ（直すときは両方直す。テスト t79 が確かめる。統合した部分は t80、カメラは t81） |

## 更新の流れ
1. `src/app.html` やマニュアルの原稿を直し、`python3 tools/build.py` で公開用のファイルを作る
2. `dev` ブランチに入れる
3. GitHub Actions が自動でテストする（Chromium と WebKit。WebKit は iPhone の Safari と同じしくみ）
4. 全部通ったら、自動で `main` に反映され、GitHub Pages で公開される

手元でテストするとき：`npm ci` → `npx playwright install chromium` → `node tests/run.js`（WebKit は `BROWSER=webkit`）

記録は使う人のiPhoneの中だけにあり、このリポジトリには入りません。
