# Slackbot 再実装 仕様書（v1）

> 改訂履歴:
> - rev.1: 初期ドラフト（セカンドオピニオン依頼用）
> - rev.2: セカンドオピニオン反映。リポジトリ構成・メソッド管理方式・チャンネル管理方式・処理フロー・DB設計・運用上の注意を変更/補足。
> - rev.3: 管理画面の技術スタック確定（React + React Router + TypeScript + Vite + React Aria Components + TailwindCSS + Hono + Valibot）。リポジトリ構成をadminのSPA構成に更新。
> - rev.4: 未確定項目をすべて決定。DBライブラリ（drizzle-orm + better-sqlite3）、Node.jsバージョン（24）、テスト方針（メソッドロジック + ディスパッチャー）を確定。
> - rev.5: Slack App スコープとイベント購読を確定。Bot Token Scopes（chat:write, channels:history, groups:history, channels:read）、App-Level Token Scopes（connections:write）、Event Subscriptions（message.channels, message.groups, channel_created）を決定。

## 1. 背景・現状

- 現在、SlackbotはGAS（Google Apps Script）上でWebhook受信により動作している。
- Slackイベントを毎回GASの`doPost`にPOSTし、`if`分岐で処理を振り分けている。
- 主な機能:
  - **デデデN連ガチャ**: 「デデデ〇連」でダ行5文字（ダ/ヂ/ヅ/デ/ド）を3文字ランダムに並べ、「デデデ」が揃うか否かを抽選。`ssr確定 デ` の指定でSSR確定あり。20連以上の場合は簡易表示（当選数/N）。
  - **TRPGダイス**: `NdM`形式（例: `3d6`）でダイス目を振る。結果と合計値を出力。
  - **進数変換**: `0x... to HEX/DEC/BIN` 等形式で進数変換。
  - **channel_created通知**: 新規チャンネル作成時に#generalへ通知（`<@creator> makes channel "#name"`）。
  - その他: 翻訳、ping、オウム返し、debugall（**移行対象外**と決定済み）。

## 2. 移行の目的

- GASを排除し、Socket Mode（WebSocket）でSlackと常駐接続するBotへ置き換える。
- TypeScript + Slack Bolt SDK を使用する。
- 管理Webページで「許可チャンネルの登録・監視ON/OFF」「メソッドのON/OFF」を行いたい。

---

## 3. 全体方針（決定済み）

| 項目 | v1での仕様 |
|---|---|
| 接続方式 | Socket Mode（WebSocket）。Webhookは使わない |
| 言語/フレームワーク | TypeScript + Slack Bolt SDK |
| リポジトリ | pnpm workspaces によるモノレポ |
| Bot/Admin | 独立した2アプリケーション・2コンテナ |
| 共通DBアクセス | `packages/db` |
| 共通型定義 | `packages/shared` |
| メソッド登録 | TypeScriptコード |
| メソッド実行順序 | TypeScriptコードで固定 |
| メソッドON/OFF | 管理画面から変更 |
| チャンネル登録・削除 | 管理画面から変更 |
| チャンネル監視ON/OFF | 管理画面から変更 |
| チャンネル別メソッド制御 | v1では実装しない |
| メッセージ処理 | 単一ディスパッチャー |
| 処理方式 | 先勝ち（最初にマッチしたメソッドのみ実行） |
| 設定反映 | 次のメッセージから反映（イベント処理中はスナップショット） |
| DB | SQLite + WAL |
| channel_created | 独立したイベントハンドラー |
| 管理画面の認証 | v1: ローカル限定・Basic認証 / v2以降: Slack OAuth + Cloudflare Tunnel |
| 返信経路 | `chat.postMessage`（Webhook URLは廃止） |
| 管理画面の技術スタック | React + React Router + TypeScript + Vite + React Aria Components + TailwindCSS + Hono + Valibot |
| DBライブラリ | drizzle-orm + better-sqlite3 |
| Node.jsバージョン | 24（現行LTS） |
| テスト方針 | メソッドロジック + ディスパッチャーの単体/統合テスト |

### 3-1. 移行スコープ

- **移行する**: デデデN連ガチャ、TRPGダイス、進数変換、channel_created通知
- **移行しない**: 翻訳（GAS `LanguageApp` 依存）、ping、オウム返し、debugall

---

## 4. リポジトリ構成

pnpm workspacesによるモノレポ。Botと管理画面は独立したアプリケーションとして管理するが、共通の型定義やDBアクセス層はパッケージとして共有する。

```text
slackbot/
├── apps/
│   ├── bot/
│   │   ├── src/
│   │   ├── package.json
│   │   └── Dockerfile
│   │
│   └── admin/
│       ├── src/                 # Hono APIサーバー（Node.jsで起動）
│       │   └── index.ts
│       ├── client/              # React SPA（Viteでビルド）
│       │   ├── src/
│       │   │   ├── App.tsx
│       │   │   ├── main.tsx
│       │   │   └── routes/
│       │   ├── index.html
│       │   ├── vite.config.ts
│       │   └── package.json
│       ├── package.json
│       └── Dockerfile
│
├── packages/
│   ├── db/
│   │   ├── src/
│   │   │   ├── client.ts
│   │   │   ├── repositories/
│   │   │   └── migrations/
│   │   └── package.json
│   │
│   └── shared/
│       ├── src/
│       │   ├── types/
│       │   └── schemas/
│       └── package.json
│
├── compose.yaml
├── pnpm-workspace.yaml
├── package.json
├── tsconfig.base.json
└── .env
```

### 4-1. 各パッケージの責務

- **`apps/bot`**: Slack接続、イベント受信、メソッド実行。
- **`apps/admin`**: 管理Webページ。Hono APIサーバー（`src/`）とReact SPAクライアント（`client/`）の2構成。
- **`packages/db`**: SQLite接続、Repository、CRUD、マイグレーション。
- **`packages/shared`**: 共通型定義、共通スキーマ、定数。

BotとAdminはそれぞれ独立してビルド・起動できるようにする。DBアクセス処理を各アプリケーションに重複実装せず、`packages/db`で共通化する。

### 4-2. 管理画面（apps/admin）の技術スタック

管理画面は以下の技術スタックで構築する:

| レイヤー | 技術 | 役割 |
|---|---|---|
| **APIサーバー** | Hono (`@hono/node-server`) | Node.js上でHTTPサーバーを起動。REST APIを提供。Valibotでリクエストバリデーション |
| **フロントエンド** | React 19 + React Router v8 | SPAとして構築。React RouterのData ModeでHono APIをfetch |
| **UIコンポーネント** | React Aria Components | アクセシビリティ対応のheadlessコンポーネント。TailwindCSSでスタイリング |
| **スタイリング** | TailwindCSS v4 | `@tailwindcss/vite` プラグインでViteに統合。`tailwind-merge` / `tailwind-variants` でReact Ariaと共存 |
| **ビルド** | Vite 7+ | React SPAのビルド。Honoサーバーはtsxで直接起動（ビルド成果物なし） |
| **バリデーション** | Valibot | Hono側（`@hono/standard-validator` 経由）とReact側（フォームバリデーション）の両方で使用 |
| **言語** | TypeScript | 両側で型安全を維持。`packages/shared` の型を共有 |

#### 管理画面のアーキテクチャ

```
┌─────────────────────────────────────────┐
│  Browser                                │
│  ┌─────────────────────────────────┐    │
│  │  React SPA (Vite build)         │    │
│  │  - React Router v8 (Data Mode)  │    │
│  │  - React Aria Components        │    │
│  │  - TailwindCSS v4               │    │
│  │  - Valibot (form validation)    │    │
│  └──────────────┬──────────────────┘    │
└─────────────────┼───────────────────────┘
                  │ fetch (JSON)
┌─────────────────▼───────────────────────┐
│  Hono API Server (@hono/node-server)    │
│  - REST API (/api/channels, /api/methods, /api/settings) │
│  - Valibot (@hono/standard-validator)   │
│  - Basic Auth middleware (v1)           │
│  - packages/db 経由でSQLiteにアクセス    │
└─────────────────────────────────────────┘
```

- **開発時**: Vite dev server（HMR）とHonoサーバー（tsx watch）を並行起動。Viteのプロキシ設定でHono APIへ転送。
- **本番時**: HonoサーバーがReact SPAのビルド成果物（`client/dist/`）を静的ファイルとして配信。APIとSPAを同一ポートで提供。

---

## 5. Botメソッドの管理方式

### 5-1. 実行順序はTypeScriptコードで固定する

メソッドの実行順序はマッチ条件の競合や優先順位に関係するため、頻繁に変更する想定がない。したがって:

- メソッドの登録・実行順序はTypeScriptコードで管理する。
- 実行順序を変更する場合はコードを編集する。
- DBには実行順序を保存しない。
- 管理画面に実行順序変更機能は設けない。

```typescript
const methods: BotMethod[] = [
  dededeMethod,
  diceMethod,
  radixMethod,
];
```

この配列の順番が、そのままディスパッチャーでの評価順序となる。

### 5-2. メソッドの有効・無効は管理画面で変更する

- SQLiteに有効状態を保存する。
- 管理画面ではチェックボックスまたはトグルスイッチで変更できるようにする。
- 無効になっているメソッドはマッチ判定自体を行わない。
- 有効になっているメソッドのみ、コード定義順に評価する。
- メソッドの新規追加・削除はTypeScriptコードの編集で対応する。管理画面から任意のメソッドを新規作成する機能は設けない。

### 5-3. 各メソッドの仕様（現行GASの移植）

#### デデデN連ガチャ

- マッチ条件: `/デデデ([1-9]|[1-9]\d+)連/i`
- 引数: 連打数 N
- 挙動:
  - ダ行 `['ダ','ヂ','ヅ','デ','ド']` から3文字をランダムに連結した文字列をN回生成
  - 各生成文字列が `'デデデ'` のとき当選（`:tada: :dedede: デデデ大王 :dedede: :tada:`）、それ以外は `{文字列}大王`
  - テキストに `/ssr確定\s?デ/i` が含まれる場合、N回のうちランダムに1回を当選確定として差し替え
  - N > 20 の場合は簡易表示: `:tada: :dedede: デデデ大王 :dedede: :tada: x {当選数}/{N}`
  - N <= 20 の場合は全生成結果を改行区切りで表示

#### TRPGダイス

- マッチ条件: `/^([1-9]\d*)D([1-9]\d*)$/i`（`NdM` 形式）
- 挙動: `1`〜`M` をN回ランダムに生成し、`{目1},{目2},... \nsum: {合計}` を返す
- 不正入力時は `不正な入力です。`

#### 進数HEX/DEC/BIN変換

- マッチ条件: `/^(0x[\dABCDEF]+|[1-9]\d*|0b[01]+)\sto\s(HEX|DEC|BIN)$/i`
- 挙動: 入力数を10進数として解釈し、指定進数（HEX=16 / DEC=10 / BIN=2）へ変換。HEXは `0x` 接頭辞、BINは `0b` 接頭辞を付与し、大文字に統一
- 不正入力時は `不正な入力です。`

> 注: 現行実装は `Number()` 経由の変換のため、大きな数値や `0b` 入力の扱いに精度上の限界がある。移植時に挙動を一致させるか改善するかは実装フェーズで判断する。

---

## 6. チャンネル管理方式

### 6-1. チャンネルごとの監視ON/OFF

登録済みチャンネルごとに監視の有効・無効を切り替えられるようにする。

管理画面のイメージ:

| チャンネル | 監視状態 |
|---|---|
| #general | ON |
| #雑談 | ON |
| #開発 | OFF |
| #bot-test | ON |

### 6-2. 登録と監視状態を区別する

- **登録**: Botの監視対象としてチャンネルを登録する。
- **有効**: そのチャンネルでメッセージ処理を行う。
- **無効**: 登録情報を保持したまま、そのチャンネルでのメッセージ処理を停止する。
- **削除**: 監視対象の登録自体を取り除く。

一時的に監視を停止したい場合は、削除ではなく無効化を利用する。

チャンネルの識別にはチャンネル名ではなくSlackの `channel_id` を使用する。チャンネル名は管理画面での表示用として扱う。

### 6-3. チャンネル単位のメソッド有効・無効はv1では実装しない

将来的には、チャンネルごとに実行可能なメソッドを制限する機能も考えられる（例: #generalでは全メソッド有効、#雑談では進数変換のみ無効）。ただしv1では実装しない。

v1では以下の2段階の制御に限定する:

1. チャンネル単位の監視ON/OFF
2. メソッド単位の全体ON/OFF

将来の拡張を妨げないDB設計にしておくことは望ましいが、現段階で複雑な関連テーブルを追加する必要はない。

---

## 7. メッセージイベントの処理フロー

単一ディスパッチャー（`app.event('message')` 1本）の方針を維持する。

### 7-1. 処理順序

1. Slackからmessageイベントを受信。
2. Bot自身の投稿や対象外のメッセージを除外。
3. チャンネルIDを取得。
4. SQLiteからチャンネルの監視状態を確認。
5. チャンネルが未登録または無効なら処理終了。
6. SQLiteから各メソッドの有効状態を取得。
7. TypeScriptコードで定義された順序に従ってメソッドを評価。
8. 無効なメソッドはスキップ。
9. 最初にマッチしたメソッドを実行。
10. 実行後は後続メソッドを評価せず終了。

### 7-2. 先勝ち方式の例外処理

メソッドがマッチした時点で、そのメソッドを処理対象として確定する。

実行時にエラーが発生した場合も、後続メソッドには進まない。エラーを記録し、そのイベントの処理を終了する。

マッチしたメソッドの実行失敗を理由に、別のメソッドが意図せず実行されることを防ぐ。

### 7-3. 設定の反映タイミング

管理画面で変更した設定は、次に受信するメッセージから反映される。そのため、メッセージイベントの処理開始時にDBから設定を取得する。

ただし、1件のメッセージ処理中に設定が変更された場合でも、処理途中で設定が変化しないようにする。イベント処理開始時点の設定を**スナップショット**として保持し、そのイベントの処理終了まで使用する。

### 7-4. 返信経路

現行はWebhook URLへのPOSTだったが、新設計では `app.client.chat.postMessage` を使用する。Webhook URLの発行・管理は廃止する。

---

## 8. channel_createdイベントの扱い

`channel_created` は messageイベントとは別系統のイベントであるため、単一ディスパッチャーには統合しない。**独立したイベントハンドラー**として実装する。

- 新規チャンネル作成時に#generalへ通知する機能は維持する。
- この通知処理は通常のメッセージ監視設定から**独立**させる。つまり、#generalがメッセージ監視対象として無効になっていても、新規チャンネル作成通知は通常どおり送信できるものとする。
- 通知先のチャンネルIDは**環境変数またはDB設定**で管理し、チャンネル名から毎回検索する方式は避ける。

---

## 9. DB設計（SQLite）

### 9-1. 基本方針

- SQLite + WAL を使用する。
- BotとAdminは同じSQLiteファイルを共有する。
- DBファイルは同一Dockerホスト上のローカルボリュームに置く。
- SMBやNFSなどのネットワーク共有上にDBを置かない。
- `busy_timeout` を設定し、同時書き込み時のロックエラーを軽減する。
- 設定変更など複数レコードを更新する場合はトランザクションを使用する。
- DBマイグレーションは共通パッケージ（`packages/db`）で管理する。
- BotとAdminの起動時に同時にマイグレーションを実行しない。**専用のマイグレーションコマンド**で実行する。

### 9-2. テーブルの想定

| テーブル | 主なカラム | 用途 |
|---|---|---|
| `allowed_channels` | `channel_id`, `channel_name`, `enabled` | チャンネル登録・監視状態 |
| `bot_methods` | `method_id`, `enabled` | メソッドの有効状態 |
| `app_settings` | `key`, `value` | 共通設定 |
| `processed_events` | `event_id`, `processed_at` | 必要に応じた重複イベント対策 |

- `bot_methods` には実行順序を保存しない。
- メソッドの識別子はTypeScript側の実装と対応させる。
- コードに存在しないメソッドIDや、実装が削除されたメソッドIDがDBに残っていても、Botが異常終了しないようにする。

---

## 10. インフラ・運用

### 10-1. Docker Compose

- BotとAdminの**2コンテナ構成**を維持する。
- SQLiteの共有ボリュームを両コンテナにマウントする。
- 必要に応じてヘルスチェック、再起動ポリシー、ログ出力を設定する。
- 将来3つ目として `cloudflared` コンテナを追加予定。
- Slack接続の再接続処理はSlack Bolt SDKの機能を優先して利用し、独自のWebSocket再接続機構は必要な場合に限って実装する。

### 10-2. Bot自身のメッセージ除外

Bot自身の投稿を再度処理して無限ループにならないようにする。必要に応じて以下を除外する:

- `bot_id` が存在するメッセージ
- 自分自身のユーザーIDによる投稿
- 通常メッセージ以外のsubtypeを持つイベント

### 10-3. Slackイベントの重複処理

Socket Modeでもイベントの重複処理が絶対に発生しないとは限らない。Slackイベントの `event_id` を利用した重複排除（`processed_events` テーブル）を検討する。ただし初期段階から複雑なキューシステムなどは導入しない。

### 10-4. 管理画面のアクセス制御

- v1はローカル限定でBasic認証を使用する。
- 管理画面のポートは可能な限りホストの `127.0.0.1` のみにバインドする。
- Botコンテナは外部にポートを公開しない。
- 将来的にCloudflare Tunnelで公開する際は、Cloudflare Accessなどを前段に設ける。

### 10-5. Slackトークンの管理

Socket Mode用App-Level Token（`xapp-...`）とBot User OAuth Token（`xoxb-...`）を区別して管理する。これらは**Botコンテナにのみ**渡し、Adminコンテナには渡さない。

---

## 11. 決定済み項目（実装前に確定）

### 11-1. DBライブラリ

**drizzle-orm + better-sqlite3** を採用する。

- TypeScriptファーストなORMで、`packages/shared` の型定義と統合しやすい。
- drizzle-kit によるマイグレーション自動生成を使用する。
- better-sqlite3 の同期APIを内部で使用しており、パフォーマンス問題はない。
- v1のシンプルCRUD（`allowed_channels`, `bot_methods`, `app_settings`, `processed_events`）に適切な規模。

### 11-2. Node.jsバージョン

**Node.js 24**（現行LTS）を固定する。

- React Router v8のベースライン（Node 22+）を満たす。
- 開発環境（v24.22.1）と本番Dockerイメージを一致させる。
- Dockerベースイメージは `node:24-alpine` を使用する。

### 11-3. テスト方針

**メソッドロジック + ディスパッチャー** のテストを実施する。

- **メソッドロジック**: デデデN連ガチャ、TRPGダイス、進数変換の単体テスト。純粋関数としてテストが容易。
- **ディスパッチャー**: メッセージイベント→ディスパッチ→メソッド実行の統合テスト。
  - 「先勝ち」の挙動
  - 「チャンネル監視OFF」時のスキップ
  - 「メソッドON/OFF」の反映
  - 「設定スナップショット」の挙動
  - エラー時の後続メソッドスキップ
- DBはモックまたは in-memory SQLite（`:memory:`）を使用。
- 管理画面APIのテストはv1では含めない（Hono + Valibotの標準的なテストでカバー可能と判断）。
- E2Eテスト（Slackへの実際送信を伴うテスト）はv1では含めない。

### 11-4. Slack App スコープとイベント購読

#### Bot Token Scopes（`xoxb-...`）

| スコープ | 用途 |
|---|---|
| `chat:write` | メッセージ投稿（`chat.postMessage`） |
| `channels:history` | 公開チャンネルのメッセージ受信（`message.channels` イベント） |
| `groups:history` | 非公開チャンネルのメッセージ受信（`message.groups` イベント） |
| `channels:read` | 公開チャンネル情報の取得（`channel_created` イベントの購読に必要） |

#### App-Level Token Scopes（`xapp-...`）

| スコープ | 用途 |
|---|---|
| `connections:write` | Socket Mode用のWebSocket接続（`apps.connections.open`） |

#### Event Subscriptions（Bot Events）

| イベント | 用途 |
|---|---|
| `message.channels` | 公開チャンネルのメッセージ |
| `message.groups` | 非公開チャンネルのメッセージ |
| `channel_created` | 新規チャンネル作成（#general通知） |

#### 設計メモ

- DM（`message.im`）とグループDM（`message.mpim`）はv1では**対応しない**。チャンネルのみを対象とする。
- `channels:join` は**使用しない**。botは `/invite @botname` でチャンネルに招待して運用する。
- `users:read` は**使用しない**。メッセージ内の `<@user>` メンション表示はSlackが自動解決するため、ユーザー情報取得は不要。
- Socket Modeを有効にするには、App-Level Tokenに `connections:write` スコープが必要。
