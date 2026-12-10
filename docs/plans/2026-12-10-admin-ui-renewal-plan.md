# Implementation Plan: 管理画面リニューアル

Design: [2026-12-10-admin-ui-renewal-design.md](./2026-12-10-admin-ui-renewal-design.md)

## Overview

`apps/admin/client` の UI を作り直す。API・認証・DB には触れない。
Issue #15 の 1 PR とし、レビューしやすいように下の順でコミットを分ける。
各コミットの時点でビルドが通り、画面が動く状態を保つ。

| コミット | 内容 | 依存 |
|---|---|---|
| C1 | 依存追加・トークン・テーマ基盤（見た目の変化はフォントと背景色だけ） | — |
| C2 | 共通 UI 部品（どのページもまだ使わない） | C1 |
| C3 | AppShell（サイドバー・テーマ切替・ドロワー） | C2 |
| C4 | チャンネル / メソッド ページ | C3 |
| C5 | 長者番付 / 設定ページ（設定の入力欄の不具合修正を含む） | C3 |

## Prerequisites

- [x] 開発環境が起動済み（bot・admin・Vite・Caddy。https://127.0.0.1:3443 でログイン済み）
- [ ] 依存追加（client）: `react-aria-components`, `lucide-react`, `@fontsource-variable/inter`, `@fontsource-variable/noto-sans-jp`、dev: `tailwindcss-react-aria-components`
- [ ] 確認用データ: 長者番付は DB に残高データが必要。空なら EmptyState の表示確認だけになる（データは作らない。作る場合はユーザーに確認する）
- [ ] 依存追加後は Vite の再起動が必要になることがある（`pnpm dev:admin` のタスクを止めて起動し直す）

## Implementation Steps

### C1: 基盤
- [ ] `apps/admin/client/package.json` — 依存追加（~5 分）
- [ ] `apps/admin/client/src/index.css:1` — `@plugin "tailwindcss-react-aria-components"`、`@custom-variant dark`、`@theme` の意味ベーストークン（bg / surface / border / fg / fg-muted / accent / success / danger）、フォント、`prefers-reduced-motion`（~30 分）
      - トークンをライトとダークの両方で定義し忘れると、片方のテーマで文字が背景に溶ける。型では検出できないので、ブラウザで両テーマを確認する
- [ ] `apps/admin/client/index.html:4-6` — 描画前に localStorage と `prefers-color-scheme` から `.dark` を付けるインラインスクリプト（~10 分）
      - ないとダーク利用者に白画面が一瞬出る
- [ ] `apps/admin/client/src/main.tsx:5` — フォントの import（~2 分）
- [ ] `src/lib/theme.ts`（新規）— `useTheme()`：light / dark / system、localStorage 保存、system のときは OS の変更に追従（~20 分）

### C2: 共通 UI 部品（`src/components/ui/`、新規）
- [ ] `Button.tsx`（primary / secondary / ghost / danger、`isPending`）、`Switch.tsx`、`TextField.tsx`、`Table.tsx`、`Dialog.tsx`（Dialog + AlertDialog）、`Toast.tsx`（queue と `toast.error()` / `toast.success()`）、`Skeleton.tsx`、`EmptyState.tsx`、`Avatar.tsx`、`Badge.tsx`、`Card.tsx`、`PageHeader.tsx`（~2 時間）
      - フォーカスリングを `data-focus-visible` で付け忘れると、キーボード操作で現在位置が見えない
      - Toast の export 名（`UNSTABLE_` 付きかどうか）はインストールしたバージョンで確認する
- [ ] `src/lib/useAsync.ts`（新規）— 各ページで重複している load / loading / error を共通化（~20 分）

### C3: AppShell
- [ ] `src/components/AppShell.tsx`（新規）— サイドバー（RAC の Link と `NavLink` の現在地判定）、折りたたみ（localStorage）、下部のユーザー・テーマ切替・ログアウト、モバイルはヘッダーのメニューボタン + Modal ドロワー（~1.5 時間）
      - ログアウトは `/auth/logout` への通常のリンクのまま（SPA のルーティングに乗せると Vite に送られて 404 になる）
- [ ] `src/App.tsx:15-53` — 既存のヘッダーを AppShell に置き換える。ルートの定義（`/`・`/channels`・`/methods`・`/ranking`・`/settings`）は変えない（~15 分）
      - `/` のルートを落とすと、ログイン後のリダイレクト先が空白になる

### C4: チャンネル / メソッド
- [ ] `src/routes/ChannelsPage.tsx` 全体 — PageHeader + 追加ボタン → Dialog フォーム、Table、Switch は楽観的更新、削除は AlertDialog（~1 時間）
      - 現在の操作は追加（`upsertChannel`、`enabled: true` で作成）、切替、削除。追加時の `enabled: true` を落とすと、追加したチャンネルが監視されない
- [ ] `src/routes/MethodsPage.tsx` 全体 — 名前と Switch のリスト（~20 分）

### C5: 長者番付 / 設定
- [ ] `src/routes/RankingPage.tsx` 全体 — 上位 3 名のカード + 4 位以下の表、`formatBalance` と `tabular-nums` を維持（~45 分）
- [ ] `src/routes/SettingsPage.tsx` 全体 — 通知先チャンネルのカード（現在の値を入力欄の初期値にする）、その他の設定は表 + 編集 / 追加の Dialog（~1 時間）
      - 通知先は `NOTIFY_CHANNEL_KEY = "notify_channel_id"` のキーを維持する。変えると bot が読む値と食い違う（型では検出できない）

## Testing Plan

- 各コミット: `pnpm --filter @slackbot/admin-client build`（`tsc --noEmit` + `vite build`）
- C3 以降: https://127.0.0.1:3443 で、ライト / ダーク / 自動、幅 375px / 768px / 1440px を確認する
- C4・C5: 各操作が API に届くことを確認する
  - チャンネル: 追加 → 切替 → 削除（確認用のダミーチャンネルを作り、最後に削除する）
  - メソッド: 切り替えて元に戻す
  - 設定: 通知先の値を確認する（保存し直すのは、同じ値で行う）
- 仕上げ: `vercel-react-best-practices` で React のパターンを確認する

## Docs to Update

- なし（README・docs は管理画面の見た目に触れていない）

## Notes

- `tailwind-variants@0.3` は `tailwind-merge@2`（Tailwind v3 向け）を使う。v4 固有のクラスの重複解消が効かない可能性がある。問題が出たら、variants 内のクラス衝突を避けて対処し、ライブラリの更新はこの PR では行わない
- 使っていない個別の `@react-aria/*` パッケージは、この PR では残す
