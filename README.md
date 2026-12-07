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
| `DB_PATH` | **絶対パス**で指定（ローカル開発用。Docker では compose が `/data/slackbot.sqlite` で上書き） |
| `NOTIFY_CHANNEL_ID` | 通知先チャンネル ID（`C...`）。DB に値がなければ env が fallback として使用 |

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

### 1. DB マイグレーション（初回のみ）

コンテナ内の SQLite は共有ボリューム（`slackbot-data`）にマウントされますが、
初回はホスト側でマイグレーションを実行してテーブルを作成してください。

```bash
# .env の DB_PATH をコンテナ内のパスに設定した上で実行
# あるいは、一時ファイルにマイグレーションしてボリュームにコピーする
pnpm db:migrate
```

> **注意**: `pnpm db:migrate` は `.env` の `DB_PATH` を使用します。
> Docker の場合、DB はコンテナ内の `/data/slackbot.sqlite`（ボリューム `slackbot-data`）に
> 置かれるため、ホストの `DB_PATH` とは別ファイルになります。
>
> 初回セットアップの手順:
> 1. `docker compose up -d` でコンテナを起動
> 2. bot コンテナ内でマイグレーションを実行:
>    ```bash
>    docker compose exec bot pnpm --filter @slackbot/db db:migrate
>    ```
> 3. コンテナを再起動:
>    ```bash
>    docker compose restart
>    ```

### 2. コンテナ起動

```bash
docker compose up -d --build
```

- bot: Socket Mode で Slack に接続（外部ポートなし）
- admin: `127.0.0.1:3000` で管理 UI（Basic Auth）
- SQLite: 共有ボリューム `/data/slackbot.sqlite`

### 3. 確認

```bash
# ログ確認
docker compose logs -f bot
docker compose logs -f admin

# admin UI アクセス
# http://127.0.0.1:3000 （Basic Auth ログイン）

# 停止
docker compose down
```

## テスト

```bash
pnpm test
```

## ビルド

```bash
pnpm build
```
