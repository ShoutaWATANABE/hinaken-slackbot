# Slack Bot (TypeScript + Slack Bolt)

GAS 製 Slack ボットを TypeScript + Slack Bolt SDK (Socket Mode) で再実装したモノレポ。
管理用 Web UI（Hono + React）と SQLite（drizzle-orm + better-sqlite3）を含む。

## 構成

| パッケージ | 説明 |
|---|---|
| `apps/bot` | Slack ボット本体（Bolt Socket Mode、dispatcher、3 メソッド） |
| `apps/admin` | 管理 API（Hono）+ React SPA（channels / methods / settings） |
| `packages/db` | SQLite スキーマ・リポジトリ・マイグレーション |
| `packages/shared` | 共通型定義 |

## 前提

- Node.js >= 24
- pnpm >= 10
- Slack App（Socket Mode 有効化済み、Bot Token / App-Level Token 取得済み）

## セットアップ

```bash
pnpm install
cp .env.example .env
```

`.env` を編集して以下を設定:

| 変数 | 説明 |
|---|---|
| `SLACK_BOT_TOKEN` | `xoxb-...`（Slack App → OAuth & Permissions → OAuth Tokens） |
| `SLACK_APP_TOKEN` | `xapp-...`（Slack App → Basic Information → App-Level Tokens） |
| `ADMIN_USERNAME` | 管理 UI の Basic Auth ユーザー名 |
| `ADMIN_PASSWORD` | 管理 UI の Basic Auth パスワード |
| `DB_PATH` | **絶対パス**で指定（bot と admin が同じ DB を共有するため） |
| `CHANNEL_CREATED_NOTIFY_CHANNEL_ID` | `channel_created` 通知先チャンネル ID（`C...`） |

> **DB_PATH は絶対パスで指定してください。**
> 相対パス（`./slackbot.sqlite`）は各パッケージの cwd（`apps/bot`、`apps/admin`）に対して解決されるため、bot と admin で別々のファイルが作成され、管理 UI での変更が bot に反映されません。
> 例: `DB_PATH=/Users/<you>/repos/slack-bot/slackbot.sqlite`

## ローカル開発手順

```bash
# 1. 依存関係のインストール
pnpm install

# 2. 環境変数の設定
cp .env.example .env
#    → .env を編集（上記の変数を入力）

# 3. DB マイグレーション実行
pnpm db:migrate

# 4. bot を起動（別ターミナルで 5 を起動）
pnpm dev:bot

# 5. 管理 UI を起動（http://127.0.0.1:3000）
pnpm dev:admin
```

### 動作確認

1. Slack の対象チャンネルで `/invite @SlackBotHinaken`
2. チャンネルで以下を入力:
   - `デデデ3` → デデデ 3 連ガチャ
   - `2D6` → 2 個の 6 面サイコロ
   - `10 to HEX` → 10 を 16 進数に変換
3. 管理 UI（`http://127.0.0.1:3000`）で Basic Auth ログイン後、channels / methods / settings を確認・変更

## Docker での起動

```bash
docker compose up -d
```

- bot: Socket Mode で Slack に接続
- admin: `127.0.0.1:3000` で管理 UI（Basic Auth）
- SQLite: 共有ボリューム `/data/slackbot.sqlite`

## テスト

```bash
pnpm test
```

## ビルド

```bash
pnpm build
```
