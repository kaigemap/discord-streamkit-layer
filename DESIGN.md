# デザイン

アプリの画面（ヘッダー・編集パネル・プレビューの操作帯・ドック・シート・通知）の決まり。土台は `new-app-template` の DESIGN.md（コミット 7c8f85f）。
生成する CSS（`src/css/`）とプレビューの中身（StreamKit の再現）は、このデザインの対象外で、変えない。

## 移植元（new-app-template @ 7c8f85f）

| 移植したもの | 元 | このリポジトリ |
|---|---|---|
| 色・動き・寸法のトークン、明暗の切り替え、各部品の CSS | `src/style.css` | `src/style.css`（必要な部品だけ。`:root` のトークンはそのまま） |
| 明暗の保存・適用、描画前に `data-theme` を付ける | `src/theme.ts`・`public/theme.js` | `src/theme.ts`・`public/theme.js`（保存のキーは `discordpyoko:theme`） |
| `Button`・`IconButton`・`Field`・`Switch`・`Slider`・`ColorField`・`Segmented`・`Tabs`・`Menu`・`Toast`・`Sheet`・`Dock`・`useVisibleArea` | `src/ui/*.tsx`・`visibleArea.ts` | `src/ui/parts/`（React をやめ、素の TypeScript と DOM の関数に書き直した） |
| `TwoPane`（PC は 2 カラム、スマホは Dock） | `src/ui/TwoPane.tsx` | `src/ui/app.ts` と `src/style.css`（左が編集パネル、右がプレビュー。900px 未満は Dock） |
| 部品の直書きの検査 | `scripts/check-parts.mjs` | `scripts/check-parts.mjs`（素の DOM 用。`npm run check` に入っている） |
| サンプルのページ（最悪のデータ対応） | `src/demo/` | `src/ui/parts-demo.ts`（`?parts`） |

移植しなかったもの: 一覧・チェックボックス・ラジオ・選択欄・日付・ページ送りなど、このアプリで使わない部品、PWA、service worker。

元から変えたところ:

- 入力欄の下線・サブのボタンの縁（`--field-line`・`--btn-tonal-line`）を、コントラスト 3:1 になるよう濃くした。placeholder の透明度は 1（コントラスト確保）。
- 無効（ボタン・アイコン・入力欄・スイッチ・スライダー・チップ）と非表示のメンバーの薄さは、元の 0.35〜0.45 から `--disabled: 0.72` に統一した。文字・アイコンが明暗とも背景に対して 3:1 を下回らない値。非表示のメンバーは、入力欄の下線と枠は薄くせず、中身だけ薄くする。
- Dock のバーのボタンは、ラベルの長さに合わせた幅（`flex: 1 1 auto`）。「エクスポート」が省略されないように。
- 確認ダイアログは出さない。「初期化」は、通知の「元に戻す」で取り消す。
- プレビューの空いたところを押すと、Dock のシートが閉じる（プレビューは iframe なので、`PreviewFrame` が通知する）。

## 形

- 主なボタンは塗りで両端が丸い。サブは縁だけ。文字だけのボタンはリンクの色と下線。アイコンだけの操作は `data-tip` の吹き出し。
- 入力欄は下線とごく淡い背景で、角なし。文字は 16px 以上。一覧は罫線で区切る。
- 切り替えても同じ種類（背景・言語・方向）は `segmented`、中身が変わる（メンバー・見た目・エクスポート）は `tabs`。
- 重なる面（ヘッダー・ドック・シート・メニュー・通知）は少し透かして薄い影。グラデーション・濃い影・色の縦帯・600 を超える太字・説明文は使わない。
- 数字は本文と同じ書体（`tabular-nums` だけ）。等幅の書体にしない。

## 色

- `src/style.css` の `:root`（明）と、`prefers-color-scheme: dark`・`[data-theme='dark']`（暗）のトークンだけを使う。黒と灰色は紺寄り。
- 明暗は設定（端末に合わせる / 明るい / 暗い）で選ぶ。`<html data-theme>` に入り、描画前に `public/theme.js` が決める。
- **明暗で変わるのはアプリの画面だけ。** プレビューの下地（市松・暗・明）、プレビューの中のオーバーレイ、生成 CSS は、アプリの明暗とは独立。下地の色は、トークンとは別の `:root` ブロック（`--stage-*`）にある。

## レイアウト

- 900px 以上: 左に編集パネル（上にタブ）、右にプレビュー。Dock は出さない。通知は左下、シートは中央のダイアログ。
- 900px 未満: プレビューが画面の残りいっぱい。下のドック（メンバー / 見た目 / エクスポート）を押すと、その項目が下からシートで出る。
  シートは画面の半分より低くせず、開くとプレビューは上の空きに縮む。つかみ・見出しを下へ動かす、Esc、プレビューを押す、もう一度ドックを押すで閉じる。
  キーボードが出たら、シートは見える範囲の下端に付き、バーは隠れる。

## 動き

`--ease`・`--dur-*` だけ。動かすのは `transform` と `opacity`（一覧の行の開閉だけ高さ）。押すと少し縮む。`prefers-reduced-motion` では止める。

## 確認すること

- `?parts` で、サンプルと最悪のデータを、明暗の両方・390px で見る。
- 390×844 と 1280×800 で、はみ出しが 0、コンソールのエラーが 0。
- `npm run check`・`npm run test`（生成 CSS が変わらない）・`npm run build`・`node ~/.claude/skills/web-tool-safety/check.mjs`。
