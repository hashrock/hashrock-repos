# デプロイ

⚠ Void へ移したので、HonoX 時代の経路 (main への push → Cloudflare の Workers Builds が
`wrangler deploy`) はそのままでは動かない見込み。ルートの `wrangler.jsonc` は無くなり、
設定は `void.config.ts` に移った。切り替え手順は未検証。

Void での手動デプロイは `npx void deploy` (ビルド・マイグレーション適用・アップロードまでやる)。
初回は既存の Worker `hashrock-repos` へのリンクを聞かれ、`void.lock.json` が作られるのでコミットする。

| やりたいこと | すること |
|---|---|
| 本番へ出す | `npx void deploy` |
| 出たか確かめる | `npx void project status` |
| secret を足す | `npx void secret put <NAME>` (`app/env.ts` に名前を宣言してから) |
| ローカルで動かす | `npm run dev`。Node 24.22 以上が要る (`mise.toml`) |

GitHub Actions (`.github/workflows/test.yml`) は `npm test` を回すだけで、デプロイはしない。

公開先は `void.config.ts` の `cloudflare.routes` (`repos.hashrock.info/*`)。DNS レコードと証明書は
ダッシュボードで作る。D1 のマイグレーションは `app/db/migrations` にあり、履歴テーブルは
wrangler と同じ `d1_migrations` を使う (適用済みを流し直さないため)。
