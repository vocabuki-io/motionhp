# TOPICS（お知らせ）管理画面の設定手順

新宿Motionのお知らせを、Motionのメールアドレス（motion2452@gmail.com）でログインして書けるようにするための設定です。
仕組みは vocabuki.com の「お知らせシステム」をもとにしています。違いは「ログイン」と「GitHubへの書き込み」をサーバー側で行う点です。

## 全体の流れ

```
/admin/（管理画面）
  └ Cloudflare Access でログイン（Motionのメールに届くコード or Googleログイン）
      └ 「保存」→ /api/admin/topics（サーバー側で本人確認）
           └ GitHub に data/topics.json（＋写真）を1回のコミットで書き込み
                └ Cloudflare Pages が自動で作り直し → 1〜2分で公開
公開サイト
  ├ トップの TOPICS 欄（新しい順に5件）
  └ /d/topics.html（一覧）・/d/topics.html#<id>（詳細）
     ※ データは /api/topics から取得。下書き・公開前（予約）は出さない
```

- GitHubのトークンはサーバー側の環境変数だけに置き、ブラウザには渡しません。
- 下書きと予約中のお知らせは、公開用の `/api/topics` には含まれません。

## ファイル

| 場所 | 役割 |
|---|---|
| `data/topics.json` | お知らせのデータ（下書き込み）。公開フォルダの外なので直接は見られない |
| `mockups/topics-img/` | お知らせの写真（`/topics-img/…` で公開） |
| `mockups/admin/index.html` | 管理画面 |
| `mockups/assets/topics.js` | 公開サイトでの表示（一覧・詳細・URLのリンク化） |
| `functions/api/topics.js` | 公開用API（下書き・予約を除く） |
| `functions/api/admin/topics.js` | 管理用API（読み込み・保存） |
| `functions/api/admin/blob.js` | 管理用API（写真の先送り） |
| `functions/_lib/` | 本人確認（Cloudflare Access）・GitHub書き込み・共通処理 |

## 設定手順

### 1. GitHubのトークンを作る

1. GitHub → Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → Generate new token
2. Repository access：**Only select repositories** → `vocabuki-io/motionhp`
3. Permissions：**Contents → Read and write**（ほかは不要）
4. 有効期限を決めて作成し、表示されたトークンを控える（期限が来たら作り直して入れ替える）

### 2. Cloudflare Access でログイン画面を付ける

`pages.dev` のドメインは Zero Trust から直接は追加できないので、Pages 側から作ります（2026-12 時点の画面）。

1. Zero Trust → Integrations → Identity providers → Add new identity provider → **One-time PIN**
2. Workers & Pages → `motionhp` → Settings → General の **Preview access** → **Restrict previews**
3. Zero Trust → Access controls → Applications → `motionhp - Cloudflare Pages` を編集
   - Public hostnames を2つにする（**Path を空のまま保存しない**。サイト全体にログインがかかる）
     - Subdomain 空（`*` を消す）／Domain `motionhp.pages.dev`／Path `admin`
     - Subdomain 空／Domain `motionhp.pages.dev`／Path `api/admin`
   - Policies：Allow、Include → Emails → `motion2452@gmail.com` だけにする（書く人を増やすときは、ここと環境変数 `ADMIN_EMAILS` の両方に追加）
   - Login methods：Accept all available identity providers をオン。**Authenticate with Cloudflare One Client はオフ**（オンだと保存エラーになる）
4. 同じアプリの Additional settings にある **Application Audience (AUD) Tag** を控える
5. チームのドメイン（`https://<チーム名>.cloudflareaccess.com`）を控える。ログイン画面のURLの先頭に出ている

独自ドメインに切り替えるときは、そのドメインの `admin` と `api/admin` も Public hostnames に追加する。

### 3. Pages に環境変数を入れる

Cloudflare → Workers & Pages → `motionhp` → Settings → Variables and Secrets（Production）

| 名前 | 値 | 種類 |
|---|---|---|
| `GITHUB_TOKEN` | 1で作ったトークン | Secret |
| `ACCESS_TEAM_DOMAIN` | `https://<チーム名>.cloudflareaccess.com` | Text |
| `ACCESS_AUD` | 2-4のAUDタグ | Text |
| `ADMIN_EMAILS` | `motion2452@gmail.com`（複数ならカンマ区切り） | Text |

- 任意：`GH_REPO`（既定 `vocabuki-io/motionhp`）、`GH_BRANCH`（既定 `main`）
- **`DEV_ADMIN_EMAIL` は本番に入れない**（手元の確認用。localhost のときだけ有効）

入れたあと、もう一度デプロイ（Retry deployment）すると反映されます。

### 4. 確認

- [ ] `/admin/` を開くとログイン画面が出て、Motionのメールでログインできる
- [ ] ほかのメールアドレスでは入れない
- [ ] 「＋ 新しいお知らせ」→ 下書きのまま保存 → 公開サイトに出ない
- [ ] 下書きを外して保存 → 1〜2分後にトップのTOPICS欄と一覧に出る
- [ ] 未来の日時にすると「予約」と出て、時間が来るまで公開サイトに出ない
- [ ] 写真を入れて保存すると `mockups/topics-img/` に入り、詳細に表示される
- [ ] 別の場所で `data/topics.json` が更新されたあとに保存すると、上書きせずエラーになる

## 注意

- 保存のたびに GitHub にコミットされ、サイトが作り直されます（反映まで1〜2分）。
- 複数人が同時に編集すると、あとから保存した人がエラーになります（上書きはしません）。
- 本文に書けるのは文章と写真だけです。URLは自動でリンクになります。
- `/admin/` と `/api/` は検索エンジンに載らない設定です（`robots.txt`・`_headers`）。
