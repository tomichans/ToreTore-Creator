# ToreTore Creator テーブル定義書（簡易版）

`docs/requirements.md`（要件定義書）と対になるファイルです。

- **【確定】**：決定済み。そのとおりに作成する。
- **【未決定】**：まだ決まっていない。第6章に一覧がある。

> MVP では DB を使わず、ブラウザ内に保存します【確定】（要件定義書 8章）。
> 一般公開の準備をするときに、この定義で作成します。

---

## 1. 共通事項

- DB：Supabase PostgreSQL。画像ファイルは Supabase Storage に置き、DB にはパスだけを保存する。
- 主キー `id` は `uuid`（`DEFAULT gen_random_uuid()`）
- 日時の列は `timestamptz`。`created_at` と `updated_at` は `DEFAULT now()`
- パーツの位置や大きさは、元画像の左上を原点とするピクセル単位の数値で持つ。

---

## 2. テーブル一覧（5テーブル）

| テーブル | 役割 |
| --- | --- |
| `users` | ログインユーザー。Supabase Auth の `auth.users` と1対1 |
| `characters` | 読み込んだキャラクター画像と、背景除去の設定 |
| `character_parts` | 各パーツ（目・まぶた・眉・口）の位置、大きさ、見た目の設定。1キャラクターにつきパーツの種類ごとに1行 |
| `exports` | 書き出しの履歴 |
| `api_usage_logs` | AI の使用量の記録。利用回数の上限の判定に使う |

---

## 3. リレーション（外部キー）

| 子テーブル.列 | 参照先 | 必須／任意 | ON DELETE |
| --- | --- | --- | --- |
| `users.id` | `auth.users.id` | 必須 | CASCADE |
| `characters.user_id` | `users.id` | 必須 | CASCADE |
| `character_parts.character_id` | `characters.id` | 必須 | CASCADE |
| `exports.character_id` | `characters.id` | 必須 | CASCADE |
| `api_usage_logs.user_id` | `users.id` | 任意 | SET NULL |
| `api_usage_logs.character_id` | `characters.id` | 任意 | SET NULL |

---

## 4. Enum・値の定義

### 4.1 `part_type`（`character_parts.part_type`）

| 値 | 意味 |
| --- | --- |
| `eyes` | 目（白目と黒目） |
| `eyelids` | まぶた |
| `eyebrows` | 眉 |
| `mouth` | 口 |

### 4.2 `export_format`（`exports.format`）

| 値 | 意味 |
| --- | --- |
| `ymm4` | ゆっくりMovieMaker4 の立ち絵素材 |
| `psdtoolkit` | AviUtl + PSDToolKit 用の素材 |

- `ymm4` の中身（フォルダ構成、ファイル名）は要件定義書 6.1 のとおり【確定】。
- `psdtoolkit` の中身（PSD のレイヤー構成）は【未決定】（要件定義書 6.2）。

### 4.3 `check_status`（`characters.check_status`）

| 値 | 意味 |
| --- | --- |
| `unchecked` | 未確認 |
| `passed` | 条件を満たしている |
| `failed` | 条件を満たしていない（理由は `check_result` に入れる） |

---

## 5. 各テーブル定義

### 5.1 users（ログインユーザー）

| カラム | 型 | 必須 | FK | 説明 |
| --- | --- | --- | --- | --- |
| `id` | uuid | yes | → `auth.users.id` | 主キー |
| `display_name` | text | no |  | 表示名 |
| `created_at` | timestamptz | yes |  | 作成日時 |

### 5.2 characters（キャラクター）

| カラム | 型 | 必須 | FK | 説明 |
| --- | --- | --- | --- | --- |
| `id` | uuid | yes | PK | 主キー |
| `user_id` | uuid | yes | → `users.id` | 所有者 |
| `name` | text | yes |  | キャラクター名 |
| `source_image_path` | text | yes |  | 読み込んだ画像の Storage 上のパス |
| `image_width` | integer | yes |  | 画像の幅（px） |
| `image_height` | integer | yes |  | 画像の高さ（px） |
| `background_color` | text | no |  | 抜く背景色（`#00ff00` 形式） |
| `background_tolerance` | integer | yes |  | 背景色とみなす色の許容幅。`DEFAULT 30`【確定】 |
| `face_box` | jsonb | no |  | 顔の範囲 `{x, y, width, height}` |
| `check_status` | enum | yes |  | 画像の条件チェックの結果（4.3参照）。`DEFAULT 'unchecked'` |
| `check_result` | jsonb | no |  | AI による確認の詳細（不合格の理由など） |
| `created_at` | timestamptz | yes |  | 作成日時 |
| `updated_at` | timestamptz | yes |  | 更新日時 |

- `background_tolerance` の初期値 30【確定】：Gemini の JPEG 画像は背景との境目に圧縮のノイズが出るため、少し広めにする。アプリ内で変えられる。

### 5.3 character_parts（パーツ）

| カラム | 型 | 必須 | FK | 説明 |
| --- | --- | --- | --- | --- |
| `id` | uuid | yes | PK | 主キー |
| `character_id` | uuid | yes | → `characters.id` | キャラクター |
| `part_type` | enum | yes |  | パーツの種類（4.1参照） |
| `x` | real | yes |  | 中心の x 座標（左右対称のパーツは左右の中点） |
| `y` | real | yes |  | 中心の y 座標 |
| `width` | real | yes |  | 幅 |
| `height` | real | yes |  | 高さ |
| `spacing` | real | no |  | 左右のパーツの間隔（目・まぶた・眉） |
| `style` | jsonb | yes |  | 見た目の設定（形の種類 `shape`、線の色 `lineColor`・太さ `lineWidth`、黒目の色 `irisColor`）。`DEFAULT '{}'` |
| `created_at` | timestamptz | yes |  | 作成日時 |
| `updated_at` | timestamptz | yes |  | 更新日時 |

- `style.shape` は形の id（要件定義書 4.1）。まぶた（`eyelids`）は目の形に合わせるので持たない。

**制約**

```sql
-- 1キャラクターにつき、パーツの種類ごとに1行
UNIQUE (character_id, part_type)
```

### 5.4 exports（書き出し履歴）

| カラム | 型 | 必須 | FK | 説明 |
| --- | --- | --- | --- | --- |
| `id` | uuid | yes | PK | 主キー |
| `character_id` | uuid | yes | → `characters.id` | キャラクター |
| `format` | enum | yes |  | 書き出し形式（4.2参照） |
| `settings` | jsonb | yes |  | 書き出したときの段階の数（黒目の位置、まぶた、眉の角度、口） |
| `created_at` | timestamptz | yes |  | 書き出し日時 |

- ZIP ファイル自体は保存しない（ブラウザで作ってそのままダウンロードする）。

### 5.5 api_usage_logs（AI の使用量）

| カラム | 型 | 必須 | FK | 説明 |
| --- | --- | --- | --- | --- |
| `id` | uuid | yes | PK | 主キー |
| `user_id` | uuid | no | → `users.id` | 呼び出したユーザー |
| `character_id` | uuid | no | → `characters.id` | 対象のキャラクター |
| `purpose` | text | yes |  | 用途（`image_check`、`part_suggestion`） |
| `model` | text | yes |  | 使ったモデル名 |
| `input_tokens` | integer | yes |  | 入力トークン数 |
| `output_tokens` | integer | yes |  | 出力トークン数 |
| `estimated_cost_usd` | numeric(10,6) | no |  | 推定費用（ドル） |
| `created_at` | timestamptz | yes |  | 呼び出し日時 |

---

## 6. 未決定事項

- `psdtoolkit` 形式の素材の中身（要件定義書 6.2）
