# DiscordPyoko

Discord StreamKit のボイスオーバーレイ用に、OBS のブラウザソースへ貼るカスタム CSS を作る静的 Web ツールです。

## 機能

- StreamKit の URL を貼ると、文字サイズ・色・背景などのパラメーターを初期値として読み取る（省略可）
- メンバー: Discord ユーザー ID で追加し、表示名・色・アバター画像を上書き。並べ替え、非表示、複製、削除（元に戻せる）
- 見た目: プリセット（Default / Circle / Actor / Portrait）、大きさ、角の丸み、間隔、方向、折り返し、揃え、名前の背景・影、話している時の動き
- プレビュー: StreamKit の実際の DOM とスタイルの上に、生成した CSS をそのまま当てて表示。背景切り替え、話している人の切り替え
- エクスポート: CSS のコピー・ダウンロード、設定の保存・読み込み（.json）。設定はこのブラウザに自動保存
- 日本語 / English（ヘッダーのボタンで切り替え）、明るい表示 / 暗い表示 / 端末に合わせる（ヘッダーの設定から切り替え）
- スマホはプレビューが上、下のドック（メンバー / 見た目 / エクスポート）から編集のシートが開く。PC は左に編集パネル、右にプレビュー

## 開発

技術は Vite + TypeScript + 素の DOM です。UI ライブラリは使いません。

```bash
npm install
npm run dev      # 開発サーバー（http://localhost:5173/discord-streamkit-layer/）
npm run check    # 型チェック（tsc --noEmit）と、部品の使い方の検査（scripts/check-parts.mjs）
npm run test     # 生成 CSS のエスケープ・構造の確認
npm run build    # docs/ を再生成（オフライン版の zip も作る）
npm run icons    # アイコンを増やしたとき（scripts/gen-icons.mjs の NAMES に追加してから）
```

`docs/` は生成物です。直接編集せず、`index.html` / `src/` を変更して `npm run build` を実行します。

### 構成

```text
src/
  state/     型付きの設定（version 付き）、検証・正規化、自動保存、履歴、StreamKit URL の解析
  css/       CSS の生成。presets/ にプリセットごとのファイル、escape.ts に CSS のエスケープ
  preview/   StreamKit の DOM を iframe に再現（stock-css.ts は main.css から抜き出した既定スタイル）
  ui/        パネルごとの描画（メンバー / 見た目 / エクスポート）、ダイアログ、アイコン
  ui/parts/  画面の部品（ボタン・入力欄・タブ・シート・通知・メニュー・ドックなど）。画面のコードはここからだけ部品を作る
  theme.ts   明暗の切り替え（描く前の分は public/theme.js）
  i18n/      ja / en の辞書（画面の文字はここだけに書く）
test/        生成 CSS のテスト
reference/   StreamKit の実物（DOM と main.css）、旧 CSS。アプリからは使わない
public/      _headers（Cloudflare Pages 用の CSP など）、theme.js
scripts/     build-offline.js（1 ファイル HTML + zip）、gen-icons.mjs
vendor/      Material Symbols のライセンス
```

部品の見本は、開発サーバーで `?parts` を付けて開きます（長い名前・空・大量のデータも確認できる）。デザインの決まりは [DESIGN.md](DESIGN.md) にあります。

アイコンは Material Symbols Rounded（weight 400）から、使うものだけを `src/ui/icons.generated.ts` に埋め込んでいます。

### 生成する CSS

先頭の `:root` の変数（`--pk-avatar-size` など）を書き換えると、OBS 側でも大きさや色を調整できます。
構成は 変数 → リセット → 土台 → プリセット → レイアウト → メンバー別 → 話している状態 の順です。
メンバーは `data-userid` 属性で指定します。ユーザーの入力（名前・URL・色・ID）は、CSS に入れる前にすべて検証・エスケープします。

### セキュリティ

CSP を `index.html` の meta と `public/_headers` に設定しています（`script-src 'self'`、Trusted Types）。
`innerHTML` は使わず、DOM を `createElement` / `textContent` で組み立てます。
アバター画像の外部 URL を表示するため、`img-src` だけ `https:` を許可しています。
オフライン版は、インラインのスクリプトのハッシュだけを `script-src` に追加します。

## デプロイ

1. `npm run build`
2. 生成された `docs/` をコミットして push
3. GitHub Pages のソースに `docs/` を選択

公開先は https://discordpyoko.pages.dev/ （Cloudflare Pages）です。GitHub とつながっていて、`main` にマージすると自動で公開され、ほかのブランチは試し版になります。同じものを手元で作るには `npm run build:cloudflare`（`dist/` に出力）を使います。オフライン版の zip は `docs/` にコミットしたものを配るので、マージの前に `npm run build` を済ませます。
移る前の URL（https://kaigemap.github.io/discord-streamkit-layer/ ）には、同じ画面に引っ越しの案内（`src/ui/move-notice.ts`）を付けて残しています。

## ライセンス

MIT License
